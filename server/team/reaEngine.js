// FRAYMUS v9.5.1 — Sovereign REA (Reverse Engineer Anything) Engine
// Abstracted & integrated from morluto/rea (MIT, v7.0.0) into zero-dependency Node.js >=22.5 ESM.
// Design invariants:
//   1. Read-only static inspection — target artifacts are NEVER executed or deserialized.
//   2. Canonical REA Evidence contract: strictly separates observations, derivations, inferences,
//      unknowns, limitations, and explicit coverage scope/status with SHA-256 identity.
//   3. Credential-marker hits in release-exposure audits report check_id + location ONLY (never raw secret values).
//   4. Optional host provider readiness detection (rea CLI, Ghidra, Hopper, IDA, Cutter, JADX, tshark).

import crypto from "node:crypto";
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { resolveWorkspacePath } from "./workspace.js";

const MAX_READ_BYTES = 16 * 1024 * 1024; // 16 MiB admission bound
const MAX_BASE64_CHARS = Math.ceil((MAX_READ_BYTES * 4) / 3) + 16;
const MAX_JS_FILES = 250;
const MAX_JS_FILE_BYTES = 1024 * 1024; // 1 MiB per JS/TS file
const MAX_STRINGS = 120;
const MAX_ARCHIVE_ENTRIES = 250;
const MAX_ASAR_DEPTH = 64;

export const REA_VERSION = "7.0.0-fraymus";
export const REA_UPSTREAM_REPO = "https://github.com/morluto/rea";

// =========================================================================
// 1. Safe Target Resolution (Workspace-Jailed or Explicit Operator Buffer/Path)
// =========================================================================
function isInsideRoot(rootPath, candidatePath) {
  const rel = path.relative(rootPath, candidatePath);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function assertSafeLocalPath(rawPath, { workspaceDir, allowHostPath = false } = {}) {
  const s = String(rawPath || "");
  if (!s.trim() || s.includes("\0")) {
    throw new Error("Target path must be a non-empty string without NUL bytes.");
  }

  if (!allowHostPath) {
    if (!workspaceDir) {
      throw new Error("Workspace directory is required for sandboxed REA inspection.");
    }
    const { fullPath, relPath } = resolveWorkspacePath(workspaceDir, s);
    // Walk up nearest existing ancestor to prevent nested symlink escape
    const realRoot = fs.realpathSync(path.resolve(workspaceDir));
    let probe = fullPath;
    while (!fs.existsSync(probe)) {
      const parent = path.dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
    if (fs.existsSync(probe)) {
      const realProbe = fs.realpathSync(probe);
      if (!isInsideRoot(realRoot, realProbe)) {
        throw new Error("Symlink escape outside /workspace is prohibited.");
      }
    }
    return { fullPath, displayPath: `/workspace/${relPath}`, scope: "workspace" };
  }

  const resolved = path.resolve(s);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Target path does not exist: ${s}`);
  }
  const lstat = fs.lstatSync(resolved);
  if (lstat.isFIFO() || lstat.isSocket() || lstat.isCharacterDevice() || lstat.isBlockDevice()) {
    throw new Error("Refusing to inspect special device, FIFO, or socket entry.");
  }
  const stat = fs.statSync(resolved);
  if (stat.isFIFO() || stat.isSocket() || stat.isCharacterDevice() || stat.isBlockDevice()) {
    throw new Error("Refusing to inspect symlink target pointing to a special device, FIFO, or socket.");
  }
  return { fullPath: resolved, displayPath: resolved, scope: "local_host" };
}

function loadTargetBytes({ workspaceDir, workspacePath, localPath, base64Content, filename, allowHostPath = false }) {
  if (typeof base64Content === "string" && base64Content.trim()) {
    const cleaned = base64Content.replace(/^data:[^;]+;base64,/, "").trim();
    if (cleaned.length > MAX_BASE64_CHARS) {
      const err = new Error(`Uploaded base64 payload exceeds ${MAX_READ_BYTES} byte admission limit.`);
      err.status = 413;
      throw err;
    }
    const buf = Buffer.from(cleaned, "base64");
    if (buf.length > MAX_READ_BYTES) {
      const err = new Error(`Uploaded artifact exceeds ${MAX_READ_BYTES} byte admission limit.`);
      err.status = 413;
      throw err;
    }
    const safeName = path.basename(String(filename || "uploaded_artifact.bin").replace(/\0/g, "")) || "uploaded_artifact.bin";
    return {
      buffer: buf,
      totalSize: buf.length,
      truncated: false,
      label: safeName,
      fullPath: null,
      isDirectory: false,
      scope: "inline_upload",
    };
  }

  const chosenPath = workspacePath || localPath;
  if (!chosenPath) {
    throw new Error("Provide workspace_path, local_path, or base64_content.");
  }
  const target = assertSafeLocalPath(chosenPath, {
    workspaceDir,
    allowHostPath: Boolean(allowHostPath && !workspacePath && localPath),
  });
  const stat = fs.statSync(target.fullPath);
  if (stat.isDirectory()) {
    return {
      buffer: null,
      totalSize: 0,
      truncated: false,
      label: target.displayPath,
      fullPath: target.fullPath,
      isDirectory: true,
      scope: target.scope,
    };
  }
  if (!stat.isFile()) {
    throw new Error("Target must be a regular file or directory.");
  }

  const readLen = Math.min(stat.size, MAX_READ_BYTES);
  const fd = fs.openSync(target.fullPath, "r");
  try {
    const buf = Buffer.alloc(readLen);
    const bytesRead = readLen > 0 ? fs.readSync(fd, buf, 0, readLen, 0) : 0;
    return {
      buffer: buf.subarray(0, bytesRead),
      totalSize: stat.size,
      truncated: stat.size > MAX_READ_BYTES,
      label: target.displayPath,
      fullPath: target.fullPath,
      isDirectory: false,
      scope: target.scope,
    };
  } finally {
    fs.closeSync(fd);
  }
}

// =========================================================================
// 2. Canonical Evidence Record Builder (REA Provenance Contract)
// =========================================================================
function makeEvidenceId(operation, subjectSha256, normalizedResult) {
  const digest = crypto
    .createHash("sha256")
    .update(JSON.stringify({ operation, subjectSha256, normalizedResult }))
    .digest("hex")
    .slice(0, 16);
  return `ev_${digest}`;
}

function buildEvidenceRecord({
  operation,
  subject,
  observations = [],
  derivations = [],
  inferences = [],
  unknowns = [],
  limitations = [],
  coverage = { scope: "root", status: "complete" },
  normalizedResult = {},
}) {
  const evidenceId = makeEvidenceId(operation, subject.sha256 || "none", normalizedResult);
  return {
    evidence_id: evidenceId,
    engine: `fraymus-rea/${REA_VERSION}`,
    operation,
    created_at: new Date().toISOString(),
    subject,
    coverage,
    observations,
    derivations,
    inferences,
    unknowns,
    limitations,
    normalized_result: normalizedResult,
  };
}

// =========================================================================
// 3. Binary Magic & Format Parsers (PE, ELF, Mach-O, WASM, ZIP/APK, ASAR, SQLite, JS)
// =========================================================================
export function detectArtifactFormat(buf, label = "") {
  const ext = path.extname(String(label || "")).toLowerCase();
  if (!buf || buf.length === 0) return { format: "empty", family: "empty", confidence: "observed" };

  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) {
    return { format: "elf", family: "native", confidence: "observed" };
  }
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) {
    return { format: "pe", family: "native", confidence: "observed" };
  }
  if (buf.length >= 4) {
    const u32be = buf.readUInt32BE(0);
    if ([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe, 0xbebafeca].includes(u32be)) {
      if (u32be === 0xcafebabe && buf.length >= 8 && buf.readUInt32BE(4) > 32) {
        return { format: "jvm-class", family: "managed", confidence: "observed" };
      }
      return { format: "mach-o", family: "native", confidence: "observed" };
    }
    if (buf[0] === 0x00 && buf[1] === 0x61 && buf[2] === 0x73 && buf[3] === 0x6d) {
      return { format: "wasm", family: "bytecode", confidence: "observed" };
    }
    if (buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07)) {
      const format = ext === ".apk" ? "apk" : ext === ".jar" ? "jar" : ext === ".vsix" ? "vsix" : "zip";
      return { format, family: "archive", confidence: "observed" };
    }
    if (buf.subarray(0, 4).toString("ascii") === "GGUF") {
      return { format: "gguf", family: "ml-model", confidence: "observed" };
    }
  }
  if (buf.length >= 16 && buf.subarray(0, 16).toString("ascii") === "SQLite format 3\0") {
    return { format: "sqlite3", family: "database", confidence: "observed" };
  }
  // Electron ASAR pickle header: uint32(4), uint32(headerSize), uint32(headerStringSize), uint32(jsonLen), '{'
  if (buf.length >= 20 && buf.readUInt32LE(0) === 4) {
    const jsonLen = buf.readUInt32LE(12);
    if (jsonLen >= 2 && 16 + jsonLen <= buf.length && buf[16] === 0x7b) {
      return { format: "asar", family: "electron-archive", confidence: "observed" };
    }
  }
  if (buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "%PDF") {
    return { format: "pdf", family: "document", confidence: "observed" };
  }
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { format: "png", family: "media", confidence: "observed" };
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { format: "jpeg", family: "media", confidence: "observed" };
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF") {
    const riffKind = buf.subarray(8, 12).toString("ascii");
    if (riffKind === "WAVE") return { format: "wav", family: "media", confidence: "observed" };
    if (riffKind === "WEBP") return { format: "webp", family: "media", confidence: "observed" };
  }
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") {
    return { format: "mp4", family: "media", confidence: "observed" };
  }

  // Heuristic text / JavaScript / polyglot source detection
  const sample = buf.subarray(0, Math.min(buf.length, 4096));
  let nonText = 0;
  for (let i = 0; i < sample.length; i++) {
    const b = sample[i];
    if (b === 0 || (b < 0x09 && b !== 0x00) || (b > 0x0d && b < 0x20)) nonText++;
  }
  if (nonText / Math.max(1, sample.length) < 0.02) {
    if ([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"].includes(ext)) {
      return { format: "javascript", family: "javascript", confidence: "observed" };
    }
    if (ext === ".py") return { format: "python", family: "source", confidence: "observed" };
    if (ext === ".java") return { format: "java", family: "source", confidence: "observed" };
    if (ext === ".ps1") return { format: "powershell", family: "source", confidence: "observed" };
    if (ext === ".sh") return { format: "shell", family: "source", confidence: "observed" };
    if (ext === ".mender") return { format: "mender-scene", family: "source", confidence: "observed" };
    if ([".go", ".rs", ".c", ".cpp", ".h"].includes(ext)) {
      return { format: ext.slice(1), family: "source", confidence: "observed" };
    }
    if (ext === ".json") return { format: "json", family: "text", confidence: "observed" };
    if ([".md", ".txt", ".yml", ".yaml", ".toml", ".html", ".css", ".env", ".xml", ".ini", ".cfg", ".conf"].includes(ext)) {
      return { format: ext.slice(1), family: "text", confidence: "observed" };
    }
    return { format: "utf8-text", family: "text", confidence: "derived" };
  }

  return { format: "unknown-binary", family: "unknown", confidence: "observed" };
}

function parsePeMetadata(buf) {
  if (buf.length < 0x40 || buf[0] !== 0x4d || buf[1] !== 0x5a) return null;
  const peOffset = buf.readUInt32LE(0x3c);
  if (peOffset + 24 > buf.length || buf.subarray(peOffset, peOffset + 4).toString("ascii") !== "PE\0\0") {
    return { valid_pe_header: false, note: "DOS MZ stub present without valid PE\\0\\0 signature in read window." };
  }
  const machine = buf.readUInt16LE(peOffset + 4);
  const numSections = buf.readUInt16LE(peOffset + 6);
  const timestamp = buf.readUInt32LE(peOffset + 8);
  const optHeaderSize = buf.readUInt16LE(peOffset + 20);
  const characteristics = buf.readUInt16LE(peOffset + 22);

  const machineMap = { 0x014c: "x86 (i386)", 0x8664: "x86_64 (AMD64)", 0xaa64: "ARM64 (AArch64)", 0x01c4: "ARMv7" };
  const optStart = peOffset + 24;
  let peKind = "unknown";
  let dllCharacteristics = 0;
  let subsystem = 0;
  let entryPointRva = 0;
  let isDotNet = false;

  if (optHeaderSize >= 2 && optStart + optHeaderSize <= buf.length) {
    const optMagic = buf.readUInt16LE(optStart);
    peKind = optMagic === 0x20b ? "PE32+ (64-bit)" : optMagic === 0x10b ? "PE32 (32-bit)" : `0x${optMagic.toString(16)}`;
    if (optHeaderSize >= 72) {
      entryPointRva = buf.readUInt32LE(optStart + 16);
      subsystem = buf.readUInt16LE(optStart + 68);
      dllCharacteristics = buf.readUInt16LE(optStart + 70);
    }
    // Check CLR Runtime Header Data Directory (#14)
    const ddOffset = optMagic === 0x20b ? optStart + 112 : optStart + 96;
    const clrDirOffset = ddOffset + 14 * 8;
    if (clrDirOffset + 8 <= optStart + optHeaderSize) {
      const clrRva = buf.readUInt32LE(clrDirOffset);
      const clrSize = buf.readUInt32LE(clrDirOffset + 4);
      isDotNet = clrRva > 0 && clrSize > 0;
    }
  }

  const sections = [];
  const secStart = optStart + optHeaderSize;
  for (let i = 0; i < Math.min(numSections, 64); i++) {
    const off = secStart + i * 40;
    if (off + 40 > buf.length) break;
    const name = buf.subarray(off, off + 8).toString("ascii").replace(/\0+$/, "");
    const virtualSize = buf.readUInt32LE(off + 8);
    const virtualAddr = buf.readUInt32LE(off + 12);
    const rawSize = buf.readUInt32LE(off + 16);
    const rawPtr = buf.readUInt32LE(off + 20);
    const secChars = buf.readUInt32LE(off + 36);
    sections.push({
      name,
      virtual_size: virtualSize,
      virtual_address: `0x${virtualAddr.toString(16)}`,
      raw_size: rawSize,
      raw_offset: `0x${rawPtr.toString(16)}`,
      executable: Boolean(secChars & 0x20000000),
      readable: Boolean(secChars & 0x40000000),
      writable: Boolean(secChars & 0x80000000),
    });
  }

  return {
    valid_pe_header: true,
    pe_kind: peKind,
    architecture: machineMap[machine] || `0x${machine.toString(16)}`,
    is_dll: Boolean(characteristics & 0x2000),
    is_dotnet_managed: isDotNet,
    entry_point_rva: `0x${entryPointRva.toString(16)}`,
    compile_timestamp_utc: timestamp ? new Date(timestamp * 1000).toISOString() : null,
    subsystem,
    hardening: {
      aslr_dynamic_base: Boolean(dllCharacteristics & 0x0040),
      high_entropy_va: Boolean(dllCharacteristics & 0x0020),
      dep_nx_compat: Boolean(dllCharacteristics & 0x0100),
      control_flow_guard: Boolean(dllCharacteristics & 0x4000),
      no_seh: Boolean(dllCharacteristics & 0x0400),
      force_integrity: Boolean(dllCharacteristics & 0x0080),
    },
    section_count: numSections,
    sections,
  };
}

function parseElfMetadata(buf) {
  if (buf.length < 52 || buf[0] !== 0x7f || buf[1] !== 0x45 || buf[2] !== 0x4c || buf[3] !== 0x46) return null;
  const eiClass = buf[4]; // 1=32-bit, 2=64-bit
  const eiData = buf[5]; // 1=LE, 2=BE
  const read16 = (off) => (eiData === 2 ? buf.readUInt16BE(off) : buf.readUInt16LE(off));
  const read32 = (off) => (eiData === 2 ? buf.readUInt32BE(off) : buf.readUInt32LE(off));
  const eType = read16(16);
  const eMachine = read16(18);

  const typeMap = { 1: "ET_REL (Relocatable)", 2: "ET_EXEC (Executable)", 3: "ET_DYN (Shared/PIE)", 4: "ET_CORE (Core Dump)" };
  const machMap = { 3: "x86", 40: "ARM", 62: "x86_64", 183: "AArch64", 243: "RISC-V" };
  let entryPoint = "0x0";
  if (eiClass === 2 && buf.length >= 32) {
    const val = eiData === 2 ? buf.readBigUInt64BE(24) : buf.readBigUInt64LE(24);
    entryPoint = `0x${val.toString(16)}`;
  } else if (eiClass === 1 && buf.length >= 28) {
    entryPoint = `0x${read32(24).toString(16)}`;
  }

  return {
    bits: eiClass === 2 ? 64 : eiClass === 1 ? 32 : 0,
    endianness: eiData === 2 ? "big-endian" : "little-endian",
    elf_type: typeMap[eType] || `0x${eType.toString(16)}`,
    architecture: machMap[eMachine] || `0x${eMachine.toString(16)}`,
    entry_point: entryPoint,
    hardening: {
      pie_or_shared: eType === 3,
    },
  };
}

function parseWasmMetadata(buf) {
  if (buf.length < 8) return null;
  const version = buf.readUInt32LE(4);
  const sectionNames = {
    0: "custom", 1: "type", 2: "import", 3: "function", 4: "table", 5: "memory",
    6: "global", 7: "export", 8: "start", 9: "element", 10: "code", 11: "data", 12: "data_count",
  };
  const sections = [];
  let off = 8;
  let malformedSection = false;
  while (off < buf.length && sections.length < 64) {
    const id = buf[off++];
    let size = 0;
    let multiplier = 1;
    let bytesRead = 0;
    let terminated = false;
    while (off < buf.length && bytesRead < 5) {
      const byte = buf[off++];
      bytesRead++;
      size += (byte & 0x7f) * multiplier;
      if ((byte & 0x80) === 0) {
        terminated = true;
        break;
      }
      multiplier *= 128;
    }
    if (!terminated || size < 0 || size > 0x7fffffff || off + size > buf.length) {
      malformedSection = true;
      break;
    }
    sections.push({ id, name: sectionNames[id] || `section_${id}`, size_bytes: size });
    off += size;
  }
  return {
    wasm_version: version,
    malformed_section: malformedSection,
    section_count: sections.length,
    sections,
  };
}

function parseZipCentralDirectory(buf) {
  // Locate End of Central Directory (EOCD) signature 0x06054b50 from tail
  let eocd = -1;
  const minPos = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minPos; i--) {
    if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x05 && buf[i + 3] === 0x06) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) return { valid_zip: false, entries: [], total_entries: 0 };

  const totalEntries = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const entries = [];
  let pos = cdOffset;

  while (pos + 46 <= buf.length && entries.length < Math.min(totalEntries, MAX_ARCHIVE_ENTRIES)) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    entries.push({ path: name, compression_method: method, compressed_bytes: compSize, uncompressed_bytes: uncompSize });
    pos += 46 + nameLen + extraLen + commentLen;
  }

  return {
    valid_zip: true,
    total_entries: totalEntries,
    truncated_listing: totalEntries > entries.length,
    entries,
  };
}

function parseAsarHeader(buf) {
  if (buf.length < 20 || buf.readUInt32LE(0) !== 4) return null;
  const jsonLen = buf.readUInt32LE(12);
  if (16 + jsonLen > buf.length) return null;
  try {
    const header = JSON.parse(buf.subarray(16, 16 + jsonLen).toString("utf8"));
    const entries = [];
    let maxDepthExceeded = false;
    const walk = (node, prefix = "", depth = 0) => {
      if (depth > MAX_ASAR_DEPTH) {
        maxDepthExceeded = true;
        return;
      }
      if (!node || typeof node !== "object" || entries.length >= MAX_ARCHIVE_ENTRIES) return;
      const files = node.files;
      if (!files || typeof files !== "object") return;
      for (const [name, meta] of Object.entries(files)) {
        if (entries.length >= MAX_ARCHIVE_ENTRIES) break;
        const p = prefix ? `${prefix}/${name}` : name;
        if (meta && typeof meta === "object" && meta.files) {
          walk(meta, p, depth + 1);
        } else {
          entries.push({
            path: p,
            size_bytes: Number(meta?.size || 0),
            unpacked: Boolean(meta?.unpacked),
            offset: meta?.offset !== undefined ? String(meta.offset) : null,
          });
        }
      }
    };
    walk(header, "", 0);
    return {
      valid_asar: true,
      header_json_bytes: jsonLen,
      entry_count: entries.length,
      truncated_depth: maxDepthExceeded,
      entries,
    };
  } catch {
    return { valid_asar: false, entries: [] };
  }
}

const SENSITIVE_URL_PARAM_RE = /(?:key|token|secret|auth|pass|pwd|sig|signature|jwt|session|cred|bearer|code|private)/i;

const STRING_SCRUB_PATTERNS = [
  { id: "OPENAI", regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b/g },
  { id: "AWS", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: "GITHUB", regex: /\bgh[pousr]_[A-Za-z0-9]{24,}\b/g },
  { id: "GITHUB_FINE_PAT", regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { id: "GITLAB_PAT", regex: /\bglpat-[A-Za-z0-9_-]{12,}\b/g },
  { id: "STRIPE", regex: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g },
  { id: "SLACK", regex: /\bxox[baprs]-[A-Za-z0-9-]{12,}\b/g },
  { id: "GOOGLE_API", regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  {
    id: "PRIVATE_KEY",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |ED25519 )?PRIVATE KEY-----(?:[\s\S]*?-----END (?:RSA |EC |OPENSSH |ED25519 )?PRIVATE KEY-----|[^\r\n"'`]*)/g,
  },
  { id: "BEARER", regex: /\bBearer\s+[A-Za-z0-9._-]{16,}\b/gi },
  {
    id: "BASIC_AUTH",
    regex: /(?:[Aa]uthorization\s*:\s*)?\b[Bb]asic\s+(?=[A-Za-z0-9+/=]{12,}(?:$|[\s"'`,;)]))(?![a-z]{12,}(?:$|[\s"'`,;)]))(?=[A-Za-z0-9+/=]*(?:[A-Z][a-z]|[a-z][A-Z]|[0-9+/=]))[A-Za-z0-9+/]{10,}={0,2}(?=$|[\s"'`,;)])/g,
  },
  { id: "JWT", regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  { id: "URL_CRED", regex: /\b[a-z][a-z0-9+.-]*:\/\/[^/\s@]+@/gi },
];

function scrubRawSecretPatterns(str) {
  let out = String(str || "");
  let redacted = false;
  for (const pat of STRING_SCRUB_PATTERNS) {
    out = out.replace(pat.regex, () => {
      redacted = true;
      return `[REDACTED_SECRET:${pat.id}]`;
    });
  }
  return { value: out, redacted };
}

function sanitizeExtractedUrl(rawUrl) {
  let candidate = String(rawUrl || "").slice(0, 260);
  let redacted = false;
  try {
    const u = new URL(candidate);
    if (u.username || u.password) {
      u.username = "";
      u.password = "";
      redacted = true;
    }
    if (u.search) {
      const uniqueKeys = [...new Set(u.searchParams.keys())];
      for (const k of uniqueKeys) {
        const vals = u.searchParams.getAll(k);
        const shouldRedact =
          SENSITIVE_URL_PARAM_RE.test(k) || vals.some((v) => scrubRawSecretPatterns(v).redacted);
        if (shouldRedact) {
          u.searchParams.set(k, "[REDACTED]");
          redacted = true;
        }
      }
    }
    if (u.hash && u.hash.length > 1) {
      let nextHash = u.hash.replace(
        /([#?&])([A-Za-z0-9_.-]+)=([^&#\s]+)/g,
        (full, sep, key, val) => {
          if (SENSITIVE_URL_PARAM_RE.test(key) || scrubRawSecretPatterns(val).redacted) {
            redacted = true;
            return `${sep}${key}=[REDACTED]`;
          }
          return full;
        }
      );
      const hashScrub = scrubRawSecretPatterns(nextHash);
      if (hashScrub.redacted) {
        nextHash = hashScrub.value;
        redacted = true;
      }
      u.hash = nextHash;
    }
    candidate = u.toString();
  } catch {
    // Non-URL literal; fall through to regex secret scrub
  }
  const scrubbed = scrubRawSecretPatterns(candidate);
  return { value: scrubbed.value, redacted: redacted || scrubbed.redacted };
}

function scrubExtractedString(str) {
  let out = String(str || "");
  let redacted = false;

  // 1. Scrub embedded URLs (credentials, query params, and OAuth/SPA hash fragments)
  out = out.replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s"'`<>)]{4,260}/gi, (match) => {
    const res = sanitizeExtractedUrl(match);
    if (res.redacted) redacted = true;
    return res.value;
  });

  // 2. Scrub standalone or truncated sensitive query/fragment assignments (?api_key=..., #access_token=...)
  out = out.replace(/([?&#])([A-Za-z0-9_.-]+)=([^&#\s"'`<>]+)/g, (full, sep, key, val) => {
    if (SENSITIVE_URL_PARAM_RE.test(key) && val !== "[REDACTED]" && val !== "%5BREDACTED%5D") {
      redacted = true;
      return `${sep}${key}=[REDACTED]`;
    }
    return full;
  });

  // 3. Scrub token/key/URL credential patterns
  const patRes = scrubRawSecretPatterns(out);
  return { value: patRes.value, redacted: redacted || patRes.redacted };
}

function extractPrintableStrings(buf, minLen = 6, maxCount = MAX_STRINGS) {
  const found = [];
  const seen = new Set();
  let start = -1;
  let redactedCount = 0;
  let inPrivateKeyPem = false;
  const limit = Math.min(buf.length, 2 * 1024 * 1024);

  for (let i = 0; i <= limit; i++) {
    const b = i < limit ? buf[i] : 0;
    const printable = b >= 0x20 && b <= 0x7e;
    if (printable) {
      if (start === -1) start = i;
    } else if (start !== -1) {
      const len = i - start;
      if (len >= minLen) {
        const rawStr = buf.subarray(start, Math.min(i, start + 180)).toString("ascii").trim();
        if (rawStr.length >= minLen) {
          let scrubbed;
          let redacted;
          if (/-----BEGIN (?:RSA |EC |OPENSSH |ED25519 )?PRIVATE KEY-----/.test(rawStr)) {
            inPrivateKeyPem = !/-----END (?:RSA |EC |OPENSSH |ED25519 )?PRIVATE KEY-----/.test(rawStr);
            const res = scrubExtractedString(rawStr);
            scrubbed = res.value;
            redacted = true;
          } else if (inPrivateKeyPem) {
            if (/-----END (?:RSA |EC |OPENSSH |ED25519 )?PRIVATE KEY-----/.test(rawStr)) {
              inPrivateKeyPem = false;
              scrubbed = "[REDACTED_SECRET:PRIVATE_KEY_END]";
              redacted = true;
            } else if (/^[A-Za-z0-9+/=]{12,}$/.test(rawStr)) {
              scrubbed = "[REDACTED_SECRET:PRIVATE_KEY_BODY]";
              redacted = true;
            } else {
              inPrivateKeyPem = false;
              const res = scrubExtractedString(rawStr);
              scrubbed = res.value;
              redacted = res.redacted;
            }
          } else {
            const res = scrubExtractedString(rawStr);
            scrubbed = res.value;
            redacted = res.redacted;
          }
          if (redacted) redactedCount++;
          if (!seen.has(scrubbed)) {
            seen.add(scrubbed);
            found.push({ offset: `0x${start.toString(16)}`, value: scrubbed });
            if (found.length >= maxCount) break;
          }
        }
      }
      start = -1;
    }
  }
  return { strings: found, redactedCount };
}

// =========================================================================
// 4. Byte Entropy Analysis (4 KiB Windowed Shannon Entropy)
// =========================================================================
function shannonEntropy(slice) {
  if (!slice || slice.length === 0) return 0;
  const counts = new Uint32Array(256);
  for (let i = 0; i < slice.length; i++) counts[slice[i]]++;
  let ent = 0;
  const len = slice.length;
  for (let i = 0; i < 256; i++) {
    if (counts[i] === 0) continue;
    const p = counts[i] / len;
    ent -= p * Math.log2(p);
  }
  return Number(ent.toFixed(4));
}

export function inspectByteEntropyCore({
  workspaceDir,
  workspacePath,
  localPath,
  base64Content,
  filename,
  blockSize = 4096,
  allowHostPath = false,
} = {}) {
  const target = loadTargetBytes({ workspaceDir, workspacePath, localPath, base64Content, filename, allowHostPath });
  if (target.isDirectory) {
    throw new Error("Byte entropy requires a single file, not a directory.");
  }
  const buf = target.buffer;
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const safeBlock = Math.max(256, Math.min(65536, Number(blockSize) || 4096));
  const overallEntropy = shannonEntropy(buf);

  const windows = [];
  const highEntropyRanges = [];
  const lowEntropyRanges = [];

  for (let off = 0; off < buf.length && windows.length < 128; off += safeBlock) {
    const end = Math.min(buf.length, off + safeBlock);
    const ent = shannonEntropy(buf.subarray(off, end));
    const entry = {
      offset: off,
      offset_hex: `0x${off.toString(16)}`,
      length: end - off,
      entropy: ent,
    };
    windows.push(entry);
    if (ent >= 7.2) highEntropyRanges.push(entry);
    if (ent <= 1.5) lowEntropyRanges.push(entry);
  }

  const observations = [
    `Computed SHA-256 ${sha256} over ${buf.length} bytes (${target.truncated ? `truncated from ${target.totalSize} bytes` : "complete file"}).`,
    `Overall Shannon entropy is ${overallEntropy} bits/byte across ${windows.length} window(s) of ${safeBlock} bytes.`,
  ];
  const derivations = [
    `Detected ${highEntropyRanges.length} high-entropy window(s) (>= 7.2 bits/byte) and ${lowEntropyRanges.length} low-entropy window(s) (<= 1.5 bits/byte).`,
  ];
  const inferences =
    highEntropyRanges.length > 0
      ? ["High-entropy ranges may contain compressed payloads, media assets, or encrypted blobs; entropy alone does not prove encryption or packing."]
      : ["No high-entropy packed/encrypted windows detected in the inspected byte range."];
  const unknowns = ["Entropy measures byte distribution only; it does not establish file semantics, plaintext structure, or runtime behavior."];
  const limitations = target.truncated
    ? [`Read window capped at ${MAX_READ_BYTES} bytes (file size is ${target.totalSize} bytes).`]
    : [];

  return buildEvidenceRecord({
    operation: "inspect_byte_entropy",
    subject: {
      label: target.label,
      sha256,
      size_bytes: target.totalSize,
      inspected_bytes: buf.length,
      format: detectArtifactFormat(buf, target.label).format,
      leading_bytes_hex: buf.subarray(0, 16).toString("hex"),
    },
    coverage: { scope: "root", status: target.truncated ? "partial" : "complete" },
    observations,
    derivations,
    inferences,
    unknowns,
    limitations,
    normalizedResult: {
      overall_entropy: overallEntropy,
      block_size: safeBlock,
      window_count: windows.length,
      windows,
      high_entropy_ranges: highEntropyRanges,
      low_entropy_ranges: lowEntropyRanges,
    },
  });
}

// =========================================================================
// 5. General Artifact Inspection (open_binary + inspect_artifact)
// =========================================================================
export function inspectArtifactCore({
  workspaceDir,
  workspacePath,
  localPath,
  base64Content,
  filename,
  allowHostPath = false,
} = {}) {
  const target = loadTargetBytes({ workspaceDir, workspacePath, localPath, base64Content, filename, allowHostPath });
  if (target.isDirectory) {
    return analyzeJavascriptApplicationCore({
      workspaceDir,
      workspacePath,
      localPath,
      allowHostPath,
    });
  }

  const buf = target.buffer;
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const formatInfo = detectArtifactFormat(buf, target.label);
  const overallEntropy = shannonEntropy(buf);
  const { strings, redactedCount } = extractPrintableStrings(buf, 6, 60);

  const observations = [
    `Identified format "${formatInfo.format}" (family: ${formatInfo.family}) from magic bytes and structure.`,
    `SHA-256: ${sha256} · Size: ${target.totalSize} bytes · Leading bytes: ${buf.subarray(0, 16).toString("hex") || "(empty)"}.`,
  ];
  const derivations = [`Overall Shannon entropy: ${overallEntropy} bits/byte · Extracted ${strings.length} printable ASCII string(s).`];
  const inferences = [];
  const unknowns = ["Static inspection only — runtime execution, dynamic imports, and decrypted payloads are not observed."];
  const limitations = target.truncated ? [`Inspected first ${MAX_READ_BYTES} bytes of ${target.totalSize}-byte artifact.`] : [];
  if (redactedCount > 0) {
    limitations.push(`Scrubbed ${redactedCount} secret/credential token pattern(s) from extracted strings_sample before return and persistence.`);
  }

  let parsed = null;
  if (formatInfo.format === "pe") {
    parsed = parsePeMetadata(buf);
    if (parsed?.valid_pe_header) {
      observations.push(
        `Parsed ${parsed.pe_kind} (${parsed.architecture}) with ${parsed.section_count} section(s), entry point RVA ${parsed.entry_point_rva}${parsed.is_dotnet_managed ? ", .NET CLR header present" : ""}.`
      );
      if (!parsed.hardening.aslr_dynamic_base || !parsed.hardening.dep_nx_compat) {
        inferences.push("One or more binary hardening flags (ASLR/DEP) are not set in PE DllCharacteristics.");
      }
    }
  } else if (formatInfo.format === "elf") {
    parsed = parseElfMetadata(buf);
    if (parsed) {
      observations.push(
        `Parsed ELF${parsed.bits} (${parsed.architecture}, ${parsed.endianness}, ${parsed.elf_type}), entry ${parsed.entry_point}.`
      );
    }
  } else if (formatInfo.format === "wasm") {
    parsed = parseWasmMetadata(buf);
    if (parsed) {
      observations.push(`Parsed WebAssembly v${parsed.wasm_version} with ${parsed.sections.length} section(s).`);
    }
  } else if (formatInfo.family === "archive") {
    parsed = parseZipCentralDirectory(buf);
    if (parsed.valid_zip) {
      observations.push(`Parsed ZIP/APK central directory with ${parsed.total_entries} member(s).`);
    } else {
      unknowns.push("ZIP End of Central Directory (EOCD) was not found inside the inspected byte window.");
    }
  } else if (formatInfo.format === "asar") {
    parsed = parseAsarHeader(buf);
    if (parsed?.valid_asar) {
      observations.push(`Parsed Electron ASAR archive header (${parsed.header_json_bytes} bytes JSON, ${parsed.entry_count} listed files).`);
    }
  } else if (formatInfo.family === "javascript" || formatInfo.family === "text") {
    const text = buf.toString("utf8");
    parsed = analyzeJsSourceText(text, target.label);
    observations.push(
      `Static JS/text scan found ${parsed.imports.length} import/require reference(s), ${parsed.ipc_channels.length} IPC channel(s), and ${parsed.urls.length} URL literal(s).`
    );
  } else if (formatInfo.format === "sqlite3") {
    const pageSize = buf.length >= 18 ? buf.readUInt16BE(16) : 0;
    parsed = { sqlite_page_size: pageSize === 1 ? 65536 : pageSize };
    observations.push(`Parsed SQLite3 header (page size ${parsed.sqlite_page_size} bytes).`);
  }

  return buildEvidenceRecord({
    operation: "inspect_artifact",
    subject: {
      label: target.label,
      sha256,
      size_bytes: target.totalSize,
      inspected_bytes: buf.length,
      format: formatInfo.format,
      family: formatInfo.family,
      leading_bytes_hex: buf.subarray(0, 16).toString("hex"),
    },
    coverage: { scope: "root", status: target.truncated ? "partial" : "complete" },
    observations,
    derivations,
    inferences,
    unknowns,
    limitations,
    normalizedResult: {
      format: formatInfo.format,
      family: formatInfo.family,
      overall_entropy: overallEntropy,
      redacted_secret_strings: redactedCount,
      parsed,
      strings_sample: strings,
    },
  });
}

// =========================================================================
// 6. JavaScript / Electron Application & Release Exposure Analyzer
// =========================================================================
function analyzeJsSourceText(source, relPath) {
  const imports = new Set();
  const ipcChannels = new Set();
  const urls = new Set();
  const apiOrigins = new Set();
  const exportsList = new Set();
  let redactedTokens = 0;

  const addScrubbed = (set, rawVal) => {
    const s = scrubExtractedString(rawVal);
    if (s.redacted) redactedTokens++;
    set.add(s.value);
  };

  const fromImportRe = /\bfrom\s+["'`]([^"'`\n]{1,180})["'`]/g;
  for (const m of source.matchAll(fromImportRe)) addScrubbed(imports, m[1]);
  const bareImportRe = /\bimport\s+["'`]([^"'`\n]{1,180})["'`]/g;
  for (const m of source.matchAll(bareImportRe)) addScrubbed(imports, m[1]);
  const callImportRe = /\b(?:require|import)\s*\(\s*["'`]([^"'`\n]{1,180})["'`]\s*\)/g;
  for (const m of source.matchAll(callImportRe)) addScrubbed(imports, m[1]);

  const ipcRe = /(?:ipcRenderer|ipcMain|contextBridge)\.(?:invoke|send|sendSync|on|once|handle|handleOnce|exposeInMainWorld)\s*\(\s*["'`]([^"'`\n]{1,120})["'`]/g;
  for (const m of source.matchAll(ipcRe)) addScrubbed(ipcChannels, m[1]);

  const urlRe = /https?:\/\/[^\s"'`<>)]{1,220}/g;
  for (const m of source.matchAll(urlRe)) {
    const sanitized = sanitizeExtractedUrl(m[0]);
    if (sanitized.redacted) redactedTokens++;
    urls.add(sanitized.value);
    try {
      const parsedOrigin = new URL(sanitized.value).origin;
      const scrubbedOrigin = scrubRawSecretPatterns(parsedOrigin);
      if (scrubbedOrigin.redacted) redactedTokens++;
      apiOrigins.add(scrubbedOrigin.value);
    } catch {
      // ignore malformed URL candidate
    }
  }

  const exportRe = /export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g;
  for (const m of source.matchAll(exportRe)) exportsList.add(m[1]);

  const sourceMapMatch = source.match(/\/\/[#@]\s*sourceMappingURL=([^\s]+)/);
  const scrubbedMap = sourceMapMatch ? sanitizeExtractedUrl(sourceMapMatch[1]) : null;
  if (scrubbedMap?.redacted) redactedTokens++;

  return {
    path: relPath,
    bytes: Buffer.byteLength(source, "utf8"),
    lines: source.split(/\r?\n/).length,
    redacted_tokens: redactedTokens,
    imports: [...imports].slice(0, 80),
    exports: [...exportsList].slice(0, 80),
    ipc_channels: [...ipcChannels].slice(0, 50),
    urls: [...urls].slice(0, 40),
    api_origins: [...apiOrigins].slice(0, 30),
    source_map_ref: scrubbedMap ? scrubbedMap.value : null,
  };
}

function collectFilesRecursive(dirPath, baseDir, { extensions = null } = {}) {
  const files = [];
  let truncated = false;
  const walk = (currDir) => {
    const entries = fs.readdirSync(currDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (ent.name === "node_modules" || ent.name === ".git") continue;
      const full = path.join(currDir, ent.name);
      if (ent.isSymbolicLink()) continue;
      if (ent.isDirectory()) {
        walk(full);
        if (truncated) return;
      } else if (ent.isFile()) {
        const lowerName = ent.name.toLowerCase();
        const ext = path.extname(lowerName);
        const matchesExt =
          !extensions ||
          extensions.has(ext) ||
          extensions.has(lowerName) ||
          (extensions.has(".env") && (lowerName === ".env" || lowerName.startsWith(".env.")));
        if (matchesExt) {
          if (files.length >= MAX_JS_FILES) {
            truncated = true;
            return;
          }
          files.push({ fullPath: full, relPath: path.relative(baseDir, full).replace(/\\/g, "/") });
        }
      }
    }
  };
  walk(dirPath);
  return { files, truncated };
}

export function analyzeJavascriptApplicationCore({
  workspaceDir,
  workspacePath,
  localPath,
  base64Content,
  filename,
  allowHostPath = false,
} = {}) {
  const target = loadTargetBytes({ workspaceDir, workspacePath, localPath, base64Content, filename, allowHostPath });
  const jsExts = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx"]);
  const modules = [];
  const allIpc = new Set();
  const allOrigins = new Set();
  const allImports = new Set();
  const sourceMaps = [];
  const hashAccum = crypto.createHash("sha256");
  let skippedLarge = 0;
  let dirCapReached = false;

  if (target.isDirectory && target.fullPath) {
    const collected = collectFilesRecursive(target.fullPath, target.fullPath, { extensions: jsExts });
    dirCapReached = collected.truncated;
    for (const f of collected.files) {
      const stat = fs.statSync(f.fullPath);
      if (stat.size > MAX_JS_FILE_BYTES) {
        skippedLarge++;
        continue;
      }
      const text = fs.readFileSync(f.fullPath, "utf8");
      hashAccum.update(`${f.relPath}:${stat.size}:`).update(text);
      const info = analyzeJsSourceText(text, f.relPath);
      modules.push(info);
      for (const ch of info.ipc_channels) allIpc.add(ch);
      for (const o of info.api_origins) allOrigins.add(o);
      for (const imp of info.imports) allImports.add(imp);
      if (info.source_map_ref) sourceMaps.push({ file: f.relPath, source_map_ref: info.source_map_ref });
    }
  } else {
    const buf = target.buffer;
    hashAccum.update(buf);
    const fmt = detectArtifactFormat(buf, target.label);
    if (fmt.format === "asar") {
      const asar = parseAsarHeader(buf);
      return buildEvidenceRecord({
        operation: "analyze_javascript_application",
        subject: { label: target.label, sha256: hashAccum.digest("hex"), size_bytes: target.totalSize, format: "asar" },
        coverage: { scope: "container-entries", status: asar?.valid_asar ? "complete" : "unknown" },
        observations: [`Parsed Electron ASAR container with ${asar?.entry_count || 0} listed entries.`],
        derivations: [`Found ${(asar?.entries || []).filter((e) => /\.(?:m?js|cjs|json)$/i.test(e.path)).length} JavaScript/JSON members inside ASAR header.`],
        inferences: ["Electron ASAR header parsed statically; unpack or select individual paths for full module graph tracing."],
        unknowns: ["Dynamic runtime requires and native .node addons inside .unpacked are not executed."],
        limitations: [],
        normalizedResult: {
          container: "asar",
          module_count: asar?.entry_count || 0,
          entries: asar?.entries || [],
          ipc_channels: [],
          api_origins: [],
        },
      });
    }
    const text = buf.toString("utf8");
    const info = analyzeJsSourceText(text, target.label);
    modules.push(info);
    for (const ch of info.ipc_channels) allIpc.add(ch);
    for (const o of info.api_origins) allOrigins.add(o);
    for (const imp of info.imports) allImports.add(imp);
    if (info.source_map_ref) sourceMaps.push({ file: target.label, source_map_ref: info.source_map_ref });
  }

  const sha256 = hashAccum.digest("hex");
  const observations = [
    `Analyzed ${modules.length} JavaScript/TypeScript module(s) under ${target.label}.`,
    `Extracted ${allImports.size} unique module specifier(s), ${allIpc.size} Electron IPC channel(s), and ${allOrigins.size} distinct HTTP(S) origin(s).`,
  ];
  const derivations = [
    `Found ${sourceMaps.length} sourceMappingURL declaration(s).`,
    `Total lines examined: ${modules.reduce((acc, m) => acc + m.lines, 0)}.`,
  ];
  const inferences =
    allIpc.size > 0
      ? ["Presence of ipcMain/ipcRenderer/contextBridge calls indicates an Electron main/preload/renderer IPC boundary."]
      : [];
  const unknowns = [
    "Static source scan does not resolve computed require() specifiers, runtime eval(), or dynamically constructed URLs.",
  ];
  const limitations = [];
  if (skippedLarge > 0) {
    limitations.push(`Skipped ${skippedLarge} file(s) exceeding ${MAX_JS_FILE_BYTES} bytes.`);
  }
  if (dirCapReached) {
    limitations.push(`Directory scan exceeded the ${MAX_JS_FILES}-file cap; remaining modules were not analyzed.`);
  }
  const isPartial = skippedLarge > 0 || dirCapReached || Boolean(target.truncated);

  return buildEvidenceRecord({
    operation: "analyze_javascript_application",
    subject: {
      label: target.label,
      sha256,
      size_bytes: target.totalSize,
      format: target.isDirectory ? "javascript-directory" : "javascript",
    },
    coverage: { scope: target.isDirectory ? "container-entries" : "root", status: isPartial ? "partial" : "complete" },
    observations,
    derivations,
    inferences,
    unknowns,
    limitations,
    normalizedResult: {
      module_count: modules.length,
      ipc_channels: [...allIpc],
      api_origins: [...allOrigins],
      unique_imports: [...allImports].slice(0, 120),
      source_maps: sourceMaps,
      modules: modules.slice(0, 60),
    },
  });
}

// =========================================================================
// 7. Shipped Release Exposure Audit (Redacted Credential Markers & Debug Checks)
// =========================================================================
const EXPOSURE_RULES = [
  {
    id: "EXP-CRED-OPENAI",
    severity: "high",
    regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/,
    remediation: "Remove embedded OpenAI/provider key from shipped artifacts and rotate the credential.",
  },
  {
    id: "EXP-CRED-AWS",
    severity: "high",
    regex: /\bAKIA[0-9A-Z]{16}\b/,
    remediation: "Remove embedded AWS Access Key ID from shipped artifacts and rotate via IAM.",
  },
  {
    id: "EXP-CRED-GITHUB",
    severity: "high",
    regex: /\bgh[pousr]_[A-Za-z0-9]{24,}\b/,
    remediation: "Revoke and remove embedded GitHub personal/app token from shipped files.",
  },
  {
    id: "EXP-CRED-GITHUB-FINE-PAT",
    severity: "high",
    regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
    remediation: "Revoke and remove embedded fine-grained GitHub PAT from shipped files.",
  },
  {
    id: "EXP-CRED-GITLAB-PAT",
    severity: "high",
    regex: /\bglpat-[A-Za-z0-9_-]{12,}\b/,
    remediation: "Revoke and remove embedded GitLab personal access token from shipped files.",
  },
  {
    id: "EXP-CRED-STRIPE",
    severity: "high",
    regex: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/,
    remediation: "Rotate and remove embedded Stripe API secret/restricted key from shipped artifacts.",
  },
  {
    id: "EXP-CRED-SLACK",
    severity: "high",
    regex: /\bxox[baprs]-[A-Za-z0-9-]{12,}\b/,
    remediation: "Revoke and remove embedded Slack token from shipped artifacts.",
  },
  {
    id: "EXP-CRED-GOOGLE-API",
    severity: "high",
    regex: /\bAIza[0-9A-Za-z_-]{35}\b/,
    remediation: "Restrict or rotate embedded Google API key and avoid shipping secrets in client files.",
  },
  {
    id: "EXP-CRED-BASIC-AUTH",
    severity: "high",
    regex: /(?:[Aa]uthorization\s*:\s*)?\b[Bb]asic\s+(?=[A-Za-z0-9+/=]{12,}(?:$|[\s"'`,;)]))(?![a-z]{12,}(?:$|[\s"'`,;)]))(?=[A-Za-z0-9+/=]*(?:[A-Z][a-z]|[a-z][A-Z]|[0-9+/=]))[A-Za-z0-9+/]{10,}={0,2}(?=$|[\s"'`,;)])/,
    remediation: "Remove hardcoded HTTP Basic authentication credentials and inject via server-side Vault.",
  },
  {
    id: "EXP-CRED-BEARER",
    severity: "high",
    regex: /\bBearer\s+[A-Za-z0-9._-]{16,}\b/i,
    remediation: "Remove hardcoded Bearer tokens from shipped artifacts and rotate the token.",
  },
  {
    id: "EXP-CRED-JWT",
    severity: "high",
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
    remediation: "Remove hardcoded JWT tokens from shipped files and issue short-lived tokens dynamically.",
  },
  {
    id: "EXP-CRED-URL-OR-DB",
    severity: "high",
    regex: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp|amqps|https?|wss?|s?ftp|ldaps?|smtps?):\/\/[^/\s@]+@/i,
    remediation: "Remove embedded database/service URL credentials and inject via encrypted server-side secrets.",
  },
  {
    id: "EXP-CRED-PRIVATE-KEY",
    severity: "critical",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |ED25519 )?PRIVATE KEY-----/,
    remediation: "Never ship private key material inside client bundles or workspace archives.",
  },
  {
    id: "EXP-ELECTRON-NODEINTEGRATION",
    severity: "high",
    regex: /nodeIntegration\s*:\s*true/,
    remediation: "Disable nodeIntegration and enable contextIsolation + sandbox in Electron BrowserWindow webPreferences.",
  },
  {
    id: "EXP-ELECTRON-WEBSECURITY-OFF",
    severity: "high",
    regex: /webSecurity\s*:\s*false/,
    remediation: "Keep webSecurity enabled in shipped Electron renderers to preserve same-origin isolation.",
  },
  {
    id: "EXP-SOURCEMAP-EXPOSED",
    severity: "medium",
    regex: /\/\/[#@]\s*sourceMappingURL=/,
    remediation: "Strip sourceMappingURL comments or withhold .map files from public production distributions.",
  },
  {
    id: "EXP-DYNAMIC-EVAL",
    severity: "medium",
    regex: /\b(?:eval|new\s+Function)\s*\(/,
    remediation: "Audit dynamic code execution sites and enforce strict CSP without unsafe-eval.",
  },
];

export function auditReleaseExposureCore({
  workspaceDir,
  workspacePath,
  localPath,
  base64Content,
  filename,
  allowHostPath = false,
} = {}) {
  const target = loadTargetBytes({ workspaceDir, workspacePath, localPath, base64Content, filename, allowHostPath });
  const findings = [];
  const hashAccum = crypto.createHash("sha256");
  let filesScanned = 0;
  let skippedLargeFiles = 0;
  let dirCapReached = false;

  const scanText = (text, relPath) => {
    filesScanned++;
    const lines = text.split(/\r?\n/);
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      for (const rule of EXPOSURE_RULES) {
        if (rule.regex.test(line)) {
          // NEVER include matched secret text — report rule id + location + remediation only!
          findings.push({
            check_id: rule.id,
            severity: rule.severity,
            status: "hit",
            file: relPath,
            line: idx + 1,
            remediation: rule.remediation,
          });
        }
      }
    }
  };

  if (target.isDirectory && target.fullPath) {
    const collected = collectFilesRecursive(target.fullPath, target.fullPath, {
      extensions: new Set([
        ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx",
        ".py", ".java", ".ps1", ".sh", ".mender", ".go", ".rs",
        ".json", ".html", ".env", ".yml", ".yaml", ".toml", ".xml", ".ini", ".cfg", ".conf", ".md",
      ]),
    });
    dirCapReached = collected.truncated;
    for (const f of collected.files) {
      const stat = fs.statSync(f.fullPath);
      if (stat.size > MAX_JS_FILE_BYTES) {
        skippedLargeFiles++;
        continue;
      }
      const text = fs.readFileSync(f.fullPath, "utf8");
      hashAccum.update(`${f.relPath}:`).update(text);
      scanText(text, f.relPath);
    }
  } else {
    hashAccum.update(target.buffer);
    scanText(target.buffer.toString("utf8"), target.label);
  }

  const sha256 = hashAccum.digest("hex");
  const isPartial = skippedLargeFiles > 0 || dirCapReached || Boolean(target.truncated);
  const limitations = ["Credential-marker hits report rule ID and file/line location only; raw secret text is never emitted."];
  if (skippedLargeFiles > 0) {
    limitations.push(`Skipped ${skippedLargeFiles} file(s) exceeding ${MAX_JS_FILE_BYTES} byte scan cap.`);
  }
  if (dirCapReached) {
    limitations.push(`Directory scan reached the ${MAX_JS_FILES}-file cap; remaining files were not audited.`);
  }

  return buildEvidenceRecord({
    operation: "audit_release_exposure",
    subject: { label: target.label, sha256, size_bytes: target.totalSize, format: target.isDirectory ? "directory" : "file" },
    coverage: { scope: target.isDirectory ? "container-entries" : "root", status: isPartial ? "partial" : "complete" },
    observations: [
      `Evaluated ${EXPOSURE_RULES.length} static release-exposure checks across ${filesScanned} file(s).`,
      `Recorded ${findings.length} finding(s) with credential values strictly redacted.`,
    ],
    derivations: [
      `Severity breakdown: critical=${findings.filter((f) => f.severity === "critical").length}, high=${findings.filter((f) => f.severity === "high").length}, medium=${findings.filter((f) => f.severity === "medium").length}.`,
    ],
    inferences: [],
    unknowns: [
      "Passing static release-exposure checks does not establish that an application is secure; runtime behavior, compiled native code, and obfuscated secrets are not assessed.",
    ],
    limitations,
    normalizedResult: {
      files_scanned: filesScanned,
      skipped_large_files: skippedLargeFiles,
      checks_count: EXPOSURE_RULES.length,
      finding_count: findings.length,
      findings: findings.slice(0, 100),
    },
  });
}

// =========================================================================
// 8. Evidence-Backed Artifact Comparison (compare_artifacts)
// =========================================================================
export function compareArtifactsCore({ leftEvidence, rightEvidence } = {}) {
  if (!leftEvidence?.subject || !rightEvidence?.subject) {
    throw new Error("Both leftEvidence and rightEvidence records with subject metadata are required.");
  }
  const sameSha = leftEvidence.subject.sha256 === rightEvidence.subject.sha256;
  const sizeDelta = Number(rightEvidence.subject.size_bytes || 0) - Number(leftEvidence.subject.size_bytes || 0);
  const formatChanged = leftEvidence.subject.format !== rightEvidence.subject.format;

  const leftImports = new Set(leftEvidence.normalized_result?.unique_imports || leftEvidence.normalized_result?.parsed?.imports || []);
  const rightImports = new Set(rightEvidence.normalized_result?.unique_imports || rightEvidence.normalized_result?.parsed?.imports || []);
  const addedImports = [...rightImports].filter((x) => !leftImports.has(x));
  const removedImports = [...leftImports].filter((x) => !rightImports.has(x));

  const leftIpc = new Set(leftEvidence.normalized_result?.ipc_channels || leftEvidence.normalized_result?.parsed?.ipc_channels || []);
  const rightIpc = new Set(rightEvidence.normalized_result?.ipc_channels || rightEvidence.normalized_result?.parsed?.ipc_channels || []);
  const addedIpc = [...rightIpc].filter((x) => !leftIpc.has(x));
  const removedIpc = [...leftIpc].filter((x) => !rightIpc.has(x));

  const verdict = sameSha ? "unchanged" : "changed";
  const combinedSha = crypto
    .createHash("sha256")
    .update(`${leftEvidence.evidence_id}:${rightEvidence.evidence_id}`)
    .digest("hex");

  return buildEvidenceRecord({
    operation: "compare_artifacts",
    subject: {
      label: `${leftEvidence.subject.label} <-> ${rightEvidence.subject.label}`,
      sha256: combinedSha,
      left_evidence_id: leftEvidence.evidence_id,
      right_evidence_id: rightEvidence.evidence_id,
      format: "comparison",
    },
    coverage: {
      scope: leftEvidence.coverage?.scope === rightEvidence.coverage?.scope ? leftEvidence.coverage?.scope || "root" : "mixed",
      status:
        leftEvidence.coverage?.status === "complete" && rightEvidence.coverage?.status === "complete"
          ? "complete"
          : "partial",
    },
    observations: [
      `Left SHA-256: ${leftEvidence.subject.sha256} (${leftEvidence.subject.size_bytes} bytes, ${leftEvidence.subject.format}).`,
      `Right SHA-256: ${rightEvidence.subject.sha256} (${rightEvidence.subject.size_bytes} bytes, ${rightEvidence.subject.format}).`,
    ],
    derivations: [
      `Verdict: ${verdict} · Size delta: ${sizeDelta >= 0 ? "+" : ""}${sizeDelta} bytes · Format changed: ${formatChanged}.`,
      `Import delta: +${addedImports.length} / -${removedImports.length} · IPC channel delta: +${addedIpc.length} / -${removedIpc.length}.`,
    ],
    inferences: [],
    unknowns: ["Static artifact equality does not establish identical runtime behavior when external configs or dependencies differ."],
    limitations: [],
    normalizedResult: {
      verdict,
      same_sha256: sameSha,
      size_delta_bytes: sizeDelta,
      format_changed: formatChanged,
      added_imports: addedImports.slice(0, 50),
      removed_imports: removedImports.slice(0, 50),
      added_ipc_channels: addedIpc.slice(0, 50),
      removed_ipc_channels: removedIpc.slice(0, 50),
    },
  });
}

// =========================================================================
// 9. Host Deep-Analysis Provider Readiness Probe (Async, Cached, Non-Blocking)
// =========================================================================
const PROVIDER_CACHE_TTL_MS = 60_000;
let cachedProviderProbes = null;
let cachedProviderAt = 0;
let inflightProviderProbe = null;

function probeCommandAsync(cmd, args = ["--version"]) {
  return new Promise((resolve) => {
    try {
      execFile(cmd, args, { encoding: "utf8", timeout: 2500, windowsHide: true }, (error, stdout, stderr) => {
        if (error) {
          resolve({ available: false, detail: error.code || "not_found" });
          return;
        }
        const line = String(stdout || stderr || "").trim().split(/\r?\n/)[0] || "detected";
        resolve({ available: true, detail: line.slice(0, 100) });
      });
    } catch {
      resolve({ available: false, detail: "unavailable" });
    }
  });
}

function buildCapabilitiesPayload(probes = {}) {
  const unknown = { available: false, detail: "probing" };
  const reaCli = probes.reaCli || unknown;
  const ghidra = process.env.GHIDRA_INSTALL_DIR
    ? { available: fs.existsSync(process.env.GHIDRA_INSTALL_DIR), detail: process.env.GHIDRA_INSTALL_DIR }
    : probes.ghidra || unknown;
  const tshark = probes.tshark || unknown;
  const jadx = probes.jadx || unknown;
  const cutter = probes.cutter || unknown;
  const ida = process.env.IDA_PATH
    ? { available: fs.existsSync(process.env.IDA_PATH), detail: process.env.IDA_PATH }
    : { available: false, detail: "Set IDA_PATH or configure ida-pro-mcp" };

  return {
    engine: "FRAYMUS Sovereign REA Engine",
    version: REA_VERSION,
    upstream: REA_UPSTREAM_REPO,
    upstream_package: "rea-agents@7.0.0",
    built_in_capabilities: [
      "Binary Magic & Format Fingerprinting (PE/ELF/Mach-O/WASM/ZIP/APK/ASAR/SQLite/GGUF/JS)",
      "PE Hardening Audit (ASLR, DEP/NX, CFG, HighEntropyVA, .NET CLR detection, section table)",
      "Windowed Shannon Byte Entropy Mapping (4 KiB blocks, high/low entropy ranges)",
      "JavaScript / Electron / ASAR Static Graph (imports, exports, IPC channels, API origins, source maps)",
      "Shipped Release Exposure Audit (redacted credential markers, Electron webPreferences checks)",
      "Evidence-Backed Artifact Comparison (SHA-256, size, imports, IPC deltas)",
    ],
    external_providers: {
      rea_cli: { label: "morluto/rea CLI (rea-agents)", ...reaCli, install_hint: "npx -y rea-agents@7.0.0 setup" },
      ghidra: { label: "Ghidra Headless Decompiler", ...ghidra, install_hint: "Set GHIDRA_INSTALL_DIR for native decompilation" },
      ida: { label: "IDA Pro / Hex-Rays", ...ida, install_hint: "Bring-your-own licensed IDA + ida-pro-mcp" },
      cutter: { label: "Cutter / Rizin", ...cutter, install_hint: "Install Cutter/Rizin for open-source native disassembly" },
      jadx: { label: "JADX Android Decompiler", ...jadx, install_hint: "Install JADX for APK class/method decompilation" },
      tshark: { label: "Wireshark TShark 4.x", ...tshark, install_hint: "Install Wireshark/TShark for PCAP packet analysis" },
    },
  };
}

export async function getReaCapabilitiesAsync({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedProviderProbes && now - cachedProviderAt < PROVIDER_CACHE_TTL_MS) {
    return buildCapabilitiesPayload(cachedProviderProbes);
  }
  if (!inflightProviderProbe) {
    const isWin = process.platform === "win32";
    inflightProviderProbe = Promise.all([
      probeCommandAsync(isWin ? "rea.cmd" : "rea", ["--version"]),
      process.env.GHIDRA_INSTALL_DIR
        ? Promise.resolve({ available: fs.existsSync(process.env.GHIDRA_INSTALL_DIR), detail: process.env.GHIDRA_INSTALL_DIR })
        : probeCommandAsync("analyzeHeadless", ["-help"]),
      probeCommandAsync("tshark", ["--version"]),
      probeCommandAsync(isWin ? "jadx.bat" : "jadx", ["--version"]),
      probeCommandAsync("cutter", ["--version"]),
    ])
      .then(([reaCli, ghidra, tshark, jadx, cutter]) => {
        cachedProviderProbes = { reaCli, ghidra, tshark, jadx, cutter };
        cachedProviderAt = Date.now();
        return cachedProviderProbes;
      })
      .finally(() => {
        inflightProviderProbe = null;
      });
  }
  const probes = await inflightProviderProbe;
  return buildCapabilitiesPayload(probes);
}

export function getReaCapabilitiesCore() {
  if (!cachedProviderProbes && !inflightProviderProbe) {
    getReaCapabilitiesAsync().catch(() => {});
  }
  return buildCapabilitiesPayload(cachedProviderProbes || {});
}

// =========================================================================
// 10. Persist & Retrieve Retained REA Evidence in SQLite
// =========================================================================
export function saveReaEvidence(db, evidence) {
  if (!db?.getSetting || !db?.setSetting || !evidence?.evidence_id) return evidence;
  const existing = db.getSetting("rea_evidence_ledger_v95", []);
  const list = Array.isArray(existing) ? existing : [];
  const next = [evidence, ...list.filter((e) => e && e.evidence_id !== evidence.evidence_id)].slice(0, 60);
  db.setSetting("rea_evidence_ledger_v95", next);
  return evidence;
}

export function listReaEvidence(db, limit = 30) {
  if (!db?.getSetting) return [];
  const existing = db.getSetting("rea_evidence_ledger_v95", []);
  const list = Array.isArray(existing) ? existing : [];
  return list.slice(0, Math.max(1, Math.min(60, Number(limit) || 30)));
}

export function getReaEvidenceById(db, evidenceId) {
  const list = listReaEvidence(db, 60);
  return list.find((e) => e && e.evidence_id === evidenceId) || null;
}

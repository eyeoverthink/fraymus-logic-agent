// Shared /workspace Sandbox Filesystem + AES-256-GCM Encrypted Vault Helpers
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getOrCreateAgencyKeypair } from "../sva.js";

function normalizeRelWorkspacePath(rawPath) {
  const raw = String(rawPath || "");
  if (raw.includes("\0")) {
    throw new Error("Invalid NUL byte in workspace path.");
  }
  const normalizedSlashes = raw.trim().replace(/\\/g, "/");
  if (
    /^[a-zA-Z]:/.test(normalizedSlashes) ||
    normalizedSlashes.startsWith("//") ||
    (normalizedSlashes.startsWith("/") && !normalizedSlashes.startsWith("/workspace/"))
  ) {
    throw new Error("Absolute paths outside /workspace are prohibited.");
  }
  const cleaned = normalizedSlashes
    .replace(/^\/workspace\/+/, "")
    .replace(/^\.\/+/, "")
    .replace(/\/+/g, "/")
    .replace(/\/+$/, "");
  if (!cleaned || cleaned === ".") {
    throw new Error("A valid relative file path inside /workspace is required.");
  }
  const segments = cleaned.split("/");
  if (segments.some((seg) => seg === ".." || seg === ".")) {
    throw new Error("Path traversal segments are prohibited in /workspace.");
  }
  const WIN_INVALID_CHAR_RE = /[<>:"|?*]/;
  const hasControlChar = (seg) => {
    for (let i = 0; i < seg.length; i += 1) {
      if (seg.charCodeAt(i) < 0x20) return true;
    }
    return false;
  };
  const WIN_RESERVED_RE = /^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9]|CONIN\$|CONOUT\$)(?:\s*\.|$)/i;
  if (segments.some((seg) => WIN_INVALID_CHAR_RE.test(seg) || hasControlChar(seg))) {
    throw new Error("Invalid filename characters (including colons and NTFS alternate data streams) are prohibited in /workspace.");
  }
  if (segments.some((seg) => /[. ]$/.test(seg) || WIN_RESERVED_RE.test(seg))) {
    throw new Error("Trailing dots, trailing spaces, and reserved device names are prohibited in /workspace.");
  }
  return cleaned;
}

export function resolveWorkspacePath(rootDir, relPath) {
  const resolvedRoot = fs.realpathSync(path.resolve(rootDir));
  const cleaned = normalizeRelWorkspacePath(relPath);
  const target = path.resolve(resolvedRoot, cleaned);
  const relative = path.relative(resolvedRoot, target);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Access outside /workspace is prohibited.");
  }

  // Walk up to the nearest existing ancestor so nested paths under a symlink/junction cannot escape /workspace
  let ancestor = path.dirname(target);
  while (!fs.existsSync(ancestor)) {
    const up = path.dirname(ancestor);
    if (up === ancestor) break;
    ancestor = up;
  }
  if (fs.existsSync(ancestor)) {
    const realAncestor = fs.realpathSync(ancestor);
    const ancRel = path.relative(resolvedRoot, realAncestor);
    if (ancRel.startsWith("..") || path.isAbsolute(ancRel)) {
      throw new Error("Symlink escape outside /workspace is prohibited.");
    }
  }
  if (fs.existsSync(target)) {
    const realTarget = fs.realpathSync(target);
    const targetRel = path.relative(resolvedRoot, realTarget);
    if (!targetRel || targetRel.startsWith("..") || path.isAbsolute(targetRel)) {
      throw new Error("Target symlink escape outside /workspace is prohibited.");
    }
  }
  return { fullPath: target, relPath: relative.split(path.sep).join("/"), root: resolvedRoot };
}

export function ensureWorkspaceSeeded(rootDir) {
  fs.mkdirSync(rootDir, { recursive: true });
  const blueprintPath = path.join(rootDir, "engineering", "system-blueprint.md");
  if (!fs.existsSync(blueprintPath)) {
    fs.mkdirSync(path.dirname(blueprintPath), { recursive: true });
    fs.writeFileSync(
      blueprintPath,
      [
        "# FRAYMUS Sovereign Team Cognitive Architecture",
        "",
        "## Core Primitives",
        "1. **Per-Agent Sequential Queue + Parallel Team Execution**: Zero memory race conditions.",
        "2. **Two-Tier Persistent Memory**: Private agent memory + shared `USER.md`.",
        "3. **Shared `/workspace` Computer**: Unified path-jailed artifact directory.",
        "4. **Auto-Review Policy Gate**: `Ask first` overrides `Allow automatically` + Ed25519 approval receipts.",
        "5. **Encrypted Write-Only Vault**: AES-256-GCM at rest; server-side injection only.",
        "",
      ].join("\n"),
      "utf8"
    );
  }

  const auditPath = path.join(rootDir, "ops", "audit-log.md");
  if (!fs.existsSync(auditPath)) {
    fs.mkdirSync(path.dirname(auditPath), { recursive: true });
    fs.writeFileSync(
      auditPath,
      [
        "# Workspace Operational Audit Log",
        "",
        "| Event | Agent | Artifact |",
        "| :--- | :--- | :--- |",
        "| Workspace initialized | Integrator | engineering/system-blueprint.md |",
        "",
      ].join("\n"),
      "utf8"
    );
  }
}

export function listWorkspaceFiles(rootDir) {
  ensureWorkspaceSeeded(rootDir);
  const resolvedRoot = fs.realpathSync(path.resolve(rootDir));
  const results = [];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const stat = fs.statSync(full);
        const rel = path.relative(resolvedRoot, full).split(path.sep).join("/");
        results.push({
          path: rel,
          size: stat.size,
          updated_at: Math.round(stat.mtimeMs),
        });
      }
    }
  };
  walk(resolvedRoot);
  return results.sort((a, b) => b.updated_at - a.updated_at);
}

export function readWorkspaceFile(rootDir, relPath) {
  ensureWorkspaceSeeded(rootDir);
  const { fullPath } = resolveWorkspacePath(rootDir, relPath);
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    throw new Error(`File not found in /workspace: ${relPath}`);
  }
  return fs.readFileSync(fullPath, "utf8");
}

export function writeWorkspaceFile(rootDir, relPath, content) {
  ensureWorkspaceSeeded(rootDir);
  const { fullPath, relPath: normalizedRel } = resolveWorkspacePath(rootDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, String(content || ""), "utf8");
  const stat = fs.statSync(fullPath);
  return {
    path: normalizedRel,
    size: stat.size,
    updated_at: Math.round(stat.mtimeMs),
  };
}

export function deleteWorkspaceFile(rootDir, relPath) {
  ensureWorkspaceSeeded(rootDir);
  const { fullPath, relPath: normalizedRel } = resolveWorkspacePath(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not found in /workspace: ${relPath}`);
  }
  fs.rmSync(fullPath, { force: true });
  return { deleted: true, path: normalizedRel };
}

// ---------------------------------------------------------------------------
// AES-256-GCM Encrypted Vault Helpers
// ---------------------------------------------------------------------------

export function canonicalVaultKeyName(keyName) {
  return String(keyName || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, "_");
}

export function deriveVaultKey(db, { saltHex = "", legacyAccessKey = false, legacyEmptyAccessKey = false } = {}) {
  const kp = getOrCreateAgencyKeypair(db);
  // Decoupled from HTTP auth key (FRAYMUS_ACCESS_KEY) rotation so enabling/rotating LAN auth never bricks Vault rows
  const master = String(process.env.FRAYMUS_VAULT_MASTER_KEY || "").trim() || kp.seedHex || kp.fxId;
  if (saltHex) {
    return crypto.scryptSync(`${master}|fraymus-vault-v2`, Buffer.from(String(saltHex), "hex"), 32);
  }
  if (legacyEmptyAccessKey) {
    return crypto.scryptSync(`|${kp.seedHex || kp.fxId}|fraymus-vault-v1`, "fraymus-sovereign-vault-salt", 32);
  }
  const rootSecret = legacyAccessKey
    ? `${process.env.FRAYMUS_ACCESS_KEY || ""}|${kp.seedHex || kp.fxId}|fraymus-vault-v1`
    : `${process.env.FRAYMUS_VAULT_MASTER_KEY || ""}|${kp.seedHex || kp.fxId}|fraymus-vault-v2`;
  const salt = legacyAccessKey
    ? "fraymus-sovereign-vault-salt"
    : `fraymus-sovereign-vault-v2:${kp.fxId || "local"}`;
  return crypto.scryptSync(rootSecret, salt, 32);
}

export function maskSecretHint(rawValue) {
  const s = String(rawValue || "");
  if (s.length <= 4) return "••••••••";
  return `••••••••${s.slice(-4)}`;
}

export function encryptVaultSecret(db, rawValue, keyName = "") {
  const cleanKey = canonicalVaultKeyName(keyName);
  const saltHex = crypto.randomBytes(16).toString("hex");
  const key = deriveVaultKey(db, { saltHex });
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  if (cleanKey) {
    cipher.setAAD(Buffer.from(`vault:${cleanKey}`, "utf8"));
  }
  const enc = Buffer.concat([cipher.update(String(rawValue || ""), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encrypted_value: enc.toString("base64"),
    iv_hex: iv.toString("hex"),
    tag_hex: tag.toString("hex"),
    salt_hex: saltHex,
    masked_hint: maskSecretHint(rawValue),
  };
}

export function decryptVaultSecret(db, rec, expectedKeyName = "") {
  if (!rec || !rec.encrypted_value || !rec.iv_hex || !rec.tag_hex) {
    throw new Error("Corrupted or missing encrypted Vault record.");
  }
  const tryDecrypt = (key, aadStr) => {
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(rec.iv_hex, "hex"));
    if (aadStr) {
      decipher.setAAD(Buffer.from(aadStr, "utf8"));
    }
    decipher.setAuthTag(Buffer.from(rec.tag_hex, "hex"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(rec.encrypted_value, "base64")),
      decipher.final(),
    ]);
    return dec.toString("utf8");
  };

  const cleanKey = canonicalVaultKeyName(expectedKeyName || rec.key_name || "");

  // Per-row salted rows (v9.4.1 and v9.5.1+) enforce strict canonical key AAD binding (no AAD stripping)
  if (rec.salt_hex) {
    const saltedKey = deriveVaultKey(db, { saltHex: rec.salt_hex });
    if (cleanKey) {
      try {
        return tryDecrypt(saltedKey, `vault:${cleanKey}`);
      } catch (errV951) {
        try {
          return tryDecrypt(saltedKey, cleanKey);
        } catch {
          throw errV951;
        }
      }
    }
    return tryDecrypt(saltedKey, "");
  }

  // Legacy unsalted rows (v9.5.0 static salt or v9.4.0 access-key-bound salt)
  const keyV2 = deriveVaultKey(db);
  const rawKey = String(rec.key_name || "").trim();
  const aadCandidates = [];
  if (cleanKey) aadCandidates.push(`vault:${cleanKey}`);
  if (rawKey && rawKey !== cleanKey) aadCandidates.push(`vault:${rawKey}`);
  for (const aad of aadCandidates) {
    try {
      return tryDecrypt(keyV2, aad);
    } catch {
      // Try remaining unsalted legacy formats
    }
  }
  try {
    return tryDecrypt(keyV2, "");
  } catch (errV2) {
    for (const legacyOpts of [{ legacyAccessKey: true }, { legacyEmptyAccessKey: true }]) {
      try {
        return tryDecrypt(deriveVaultKey(db, legacyOpts), "");
      } catch {
        // Try next legacy v9.4.0 key derivation
      }
    }
    throw errV2;
  }
}

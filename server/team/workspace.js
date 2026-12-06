// Shared /workspace Sandbox Filesystem + AES-256-GCM Encrypted Vault Helpers
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getOrCreateAgencyKeypair } from "../sva.js";

export function normalizeRelWorkspacePath(rawPath) {
  const raw = String(rawPath || "");
  if (raw.includes("\0")) {
    throw new Error("Invalid NUL byte in workspace path.");
  }
  const normalizedSlashes = raw.trim().replace(/\\/g, "/").replace(/\/+/g, "/");
  if (
    /^[a-zA-Z]:/.test(normalizedSlashes) ||
    normalizedSlashes.startsWith("//") ||
    (normalizedSlashes.startsWith("/") && !normalizedSlashes.startsWith("/workspace/"))
  ) {
    throw new Error("Absolute paths outside /workspace are prohibited.");
  }
  const cleaned = normalizedSlashes
    .replace(/^\/workspace\/+/, "")
    .replace(/^(?:\.\/)+/, "")
    .replace(/\/+/g, "/");
  if (!cleaned || cleaned === ".") {
    throw new Error("A valid relative file path inside /workspace is required.");
  }
  if (cleaned.split("/").some((seg) => seg === ".." || seg === ".")) {
    throw new Error("Path traversal segments are prohibited in /workspace.");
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

  // [P0 #1] Walk up to nearest existing ancestor so nested paths under an existing symlink/junction
  // (e.g. "link_out/new_sub/pwned.txt" before new_sub exists) are still resolved via realpathSync!
  let cursor = path.dirname(target);
  while (!fs.existsSync(cursor)) {
    const next = path.dirname(cursor);
    if (next === cursor) break;
    cursor = next;
  }
  const realAncestor = fs.realpathSync(cursor);
  const ancestorRel = path.relative(resolvedRoot, realAncestor);
  if (ancestorRel.startsWith("..") || path.isAbsolute(ancestorRel)) {
    throw new Error("Symlink escape outside /workspace is prohibited.");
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
// AES-256-GCM Encrypted Vault Helpers ([P1 #4]: Decoupled Root KEK + Per-Row Salt + AAD)
// ---------------------------------------------------------------------------

function canonicalVaultKeyName(rawKeyName) {
  return String(rawKeyName || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
}

export function deriveVaultKey(db, saltHex = "") {
  const kp = getOrCreateAgencyKeypair(db);
  // Decoupled from FRAYMUS_ACCESS_KEY so rotating HTTP bearer auth never bricks sealed secrets
  const master = String(process.env.FRAYMUS_VAULT_MASTER_KEY || "").trim() || kp.seedHex || kp.fxId;
  const material = `${master}|fraymus-vault-v2`;
  const salt = saltHex ? Buffer.from(String(saltHex), "hex") : "fraymus-sovereign-vault-salt";
  return crypto.scryptSync(material, salt, 32);
}

export function maskSecretHint(rawValue) {
  const s = String(rawValue || "");
  if (s.length <= 4) return "••••••••";
  return `••••••••${s.slice(-4)}`;
}

export function encryptVaultSecret(db, rawValue, keyName = "") {
  const cleanKey = canonicalVaultKeyName(keyName);
  const saltHex = crypto.randomBytes(16).toString("hex");
  const key = deriveVaultKey(db, saltHex);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  if (cleanKey) {
    cipher.setAAD(Buffer.from(cleanKey, "utf8"));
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
  const cleanKey = canonicalVaultKeyName(expectedKeyName || rec.key_name || "");
  const key = deriveVaultKey(db, rec.salt_hex || "");
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(rec.iv_hex, "hex")
  );
  if (cleanKey && rec.salt_hex) {
    decipher.setAAD(Buffer.from(cleanKey, "utf8"));
  }
  decipher.setAuthTag(Buffer.from(rec.tag_hex, "hex"));
  const dec = Buffer.concat([
    decipher.update(Buffer.from(rec.encrypted_value, "base64")),
    decipher.final(),
  ]);
  return dec.toString("utf8");
}

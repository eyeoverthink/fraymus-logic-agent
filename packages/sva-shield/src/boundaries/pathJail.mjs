// Walk-up realpath path jail extracted from fraymus-logic-agent/server/team/workspace.js.
// Case-folded comparison is applied on case-insensitive platforms (darwin/win32).
import fs from "node:fs";
import path from "node:path";

const CASE_FOLD = process.platform === "win32" || process.platform === "darwin";

export function foldPathForCompare(p) {
  const resolved = path.resolve(String(p || ""));
  return CASE_FOLD ? resolved.toLowerCase() : resolved;
}

function isOutsideRoot(root, candidate) {
  const rel = path.relative(foldPathForCompare(root), foldPathForCompare(candidate));
  return !rel || rel.startsWith("..") || path.isAbsolute(rel);
}

function isEscape(root, candidate) {
  const rel = path.relative(foldPathForCompare(root), foldPathForCompare(candidate));
  return rel.startsWith("..") || path.isAbsolute(rel);
}

function jailError(message) {
  const err = new Error(message);
  err.code = "EACCES_PATH_JAIL";
  return err;
}

function rejectUnsafeSymlink(resolvedRoot, target) {
  const rel = path.relative(resolvedRoot, target);
  if (!rel) return;
  if (isEscape(resolvedRoot, target)) {
    throw jailError("Access outside /workspace is prohibited.");
  }
  const parts = rel.split(path.sep).filter(Boolean);
  let current = resolvedRoot;
  for (const part of parts) {
    current = path.join(current, part);
    let st;
    try {
      st = fs.lstatSync(current);
    } catch (err) {
      if (err.code === "ENOENT") return;
      throw jailError("Access outside /workspace is prohibited.");
    }
    if (!st.isSymbolicLink()) continue;
    let linkTarget;
    try {
      linkTarget = fs.realpathSync(current);
    } catch (err) {
      if (err.code === "ENOENT") {
        throw jailError("Unresolved symlink inside /workspace is prohibited.");
      }
      throw jailError("Symlink escape outside /workspace is prohibited.");
    }
    if (isEscape(resolvedRoot, linkTarget)) {
      throw jailError("Target symlink escape outside /workspace is prohibited.");
    }
    current = linkTarget;
  }
}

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
  if (isOutsideRoot(resolvedRoot, target) && foldPathForCompare(target) !== foldPathForCompare(resolvedRoot)) {
    const relative = path.relative(resolvedRoot, target);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
      throw new Error("Access outside /workspace is prohibited.");
    }
  }
  const relative = path.relative(resolvedRoot, target);
  if (!relative || isEscape(resolvedRoot, target)) {
    throw new Error("Access outside /workspace is prohibited.");
  }

  rejectUnsafeSymlink(resolvedRoot, target);
  return { fullPath: target, relPath: relative.split(path.sep).join("/"), root: resolvedRoot };
}

export function assertInsidePathJail(rootDir, targetPath) {
  const resolvedRoot = fs.realpathSync(path.resolve(rootDir));
  const raw = String(targetPath || "");
  if (raw.includes("\0")) {
    const err = new Error("EACCES_PATH_JAIL");
    err.code = "EACCES_PATH_JAIL";
    throw err;
  }
  try {
    if (!path.isAbsolute(raw) && !/^[a-zA-Z]:/.test(raw)) {
      return resolveWorkspacePath(resolvedRoot, raw);
    }
    const resolved = path.resolve(raw);
    rejectUnsafeSymlink(resolvedRoot, resolved);
    return { fullPath: resolved, relPath: path.relative(resolvedRoot, resolved).split(path.sep).join("/"), root: resolvedRoot };
  } catch (err) {
    if (err.code === "EACCES_PATH_JAIL") throw err;
    const wrapped = new Error("EACCES_PATH_JAIL");
    wrapped.code = "EACCES_PATH_JAIL";
    wrapped.cause = err;
    throw wrapped;
  }
}

export function pathJailOk(rootDir, targetPath) {
  try {
    assertInsidePathJail(rootDir, targetPath);
    return true;
  } catch {
    return false;
  }
}

// Pre-tokenizer L0 byte gate: null bytes, C0/C1 controls, ANSI escapes, unpaired surrogates.
// Distinct from the live sva_scan_l0_exploits CVE pattern scanner.

const ESC = String.fromCharCode(0x1b);
const BEL = String.fromCharCode(0x07);
const ANSI_RE = new RegExp(`${ESC}(?:\\[[0-9;?]*[ -/]*[@-~]|\\][^${BEL}]*(?:${BEL}|${ESC}\\\\)|[@-Z\\\\-_])`, "g");

function isAllowedWhitespace(code) {
  return code === 0x09 || code === 0x0a || code === 0x0d;
}

function isControlCode(code) {
  if (isAllowedWhitespace(code)) return false;
  return code <= 0x1f || (code >= 0x7f && code <= 0x9f);
}

function utf8IndexMap(raw) {
  const map = new Array(raw.length + 1);
  let byte = 0;
  for (let i = 0; i < raw.length; i += 1) {
    map[i] = byte;
    const code = raw.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = raw.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        map[i + 1] = byte;
        byte += 4;
        i += 1;
        continue;
      }
      byte += 3;
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      byte += 3;
      continue;
    }
    if (code <= 0x7f) byte += 1;
    else if (code <= 0x7ff) byte += 2;
    else byte += 3;
  }
  map[raw.length] = byte;
  return map;
}

export function scanL0Exploits({ rawBuffer = "", maxControlRatio = 0.005 } = {}) {
  const raw = String(rawBuffer ?? "");
  const utf8At = utf8IndexMap(raw);
  const exploitClass = [];
  const byteOffsets = [];
  let nullByteCount = 0;
  let ansiSequenceCount = 0;
  let controlCount = 0;
  let surrogateCount = 0;

  const ansiSpans = [];
  for (const m of raw.matchAll(ANSI_RE)) {
    ansiSequenceCount += 1;
    ansiSpans.push([m.index, m.index + m[0].length]);
    byteOffsets.push(utf8At[m.index]);
  }
  if (ansiSequenceCount > 0) exploitClass.push("ANSI_ESCAPE");

  const inAnsi = (i) => ansiSpans.some(([s, e]) => i >= s && i < e);

  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code === 0) {
      nullByteCount += 1;
      byteOffsets.push(utf8At[i]);
    }
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = raw.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        surrogateCount += 1;
        byteOffsets.push(utf8At[i]);
      } else {
        i += 1;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      surrogateCount += 1;
      byteOffsets.push(utf8At[i]);
      continue;
    }
    if (!inAnsi(i) && isControlCode(code)) {
      controlCount += 1;
      byteOffsets.push(utf8At[i]);
    }
  }

  if (nullByteCount > 0) exploitClass.push("NULL_BYTE");
  if (surrogateCount > 0) exploitClass.push("UNPAIRED_SURROGATE");

  const denom = Math.max(raw.length, 1);
  const controlRatio = (controlCount + ansiSequenceCount + nullByteCount) / denom;
  if (controlCount > 0 && (controlRatio > maxControlRatio || controlCount >= 8)) {
    exploitClass.push("CONTROL_SMUSH");
  } else if (controlCount > 0) {
    exploitClass.push("CONTROL_CHAR");
  }

  const uniqueOffsets = [...new Set(byteOffsets)].sort((a, b) => a - b);
  const safe = exploitClass.length === 0;

  let sanitized = "";
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code === 0) continue;
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = raw.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        sanitized += raw[i] + raw[i + 1];
        i += 1;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) continue;
    if (isControlCode(code) && code !== 0x1b) continue;
    sanitized += raw[i];
  }
  sanitized = sanitized.replace(ANSI_RE, "");
  sanitized = sanitized.replaceAll(ESC, "");

  return {
    safe,
    exploitClass,
    byteOffsets: uniqueOffsets,
    sanitizedBuffer: sanitized,
    nullByteCount,
    ansiSequenceCount,
    controlCount,
    controlRatio,
    verdict: safe ? "clean" : "blocked",
  };
}

export const scanL0ByteGate = scanL0Exploits;

// Redacted error report builder: secrets, tokens, and home/workspace paths.
import crypto from "node:crypto";

const SECRET_PATTERNS = [
  { re: /(Authorization:\s*Bearer\s+|Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, repl: "$1[REDACTED_BEARER]" },
  { re: /\bwhsec_[A-Za-z0-9_-]{8,}\b/g, repl: "[REDACTED_WEBHOOK_SECRET]" },
  { re: /\bsk-[A-Za-z0-9_-]{12,}\b/g, repl: "[REDACTED_API_KEY]" },
  { re: /\bAIza[0-9A-Za-z_-]{20,}\b/g, repl: "[REDACTED_GCP_KEY]" },
  { re: /\b(ghp_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,})\b/g, repl: "[REDACTED_GITHUB_TOKEN]" },
  { re: /([?&](?:token|key|access_key|secret)=)[^&\s]+/gi, repl: "$1[REDACTED_TOKEN]" },
  { re: /((?:FRAYMUS_ACCESS_KEY|x-fraymus-key|api_key)\s*[=:]\s*["']?)[^\s"';,]+(["']?)/gi, repl: "$1[REDACTED_KEY]$2" },
];

const PATH_PATTERNS = [
  /\/Users\/[^\s"'`]+/g,
  /\/home\/[^\s"'`]+/g,
  /\/root\/[^\s"'`]+/g,
  /[A-Za-z]:\\(?:Users|Documents and Settings)\\[^\s"'`]+/g,
  /\\\\[^\s"'`]+/g,
];

function applyStringReplacer(template, args) {
  return String(template).replace(/\$(\$|&|`|'|\d{1,2})/g, (_full, token) => {
    if (token === "$") return "$";
    if (token === "&") return String(args[0] ?? "");
    if (token === "`" || token === "'") return "";
    const value = args[Number(token)];
    return value == null ? "" : String(value);
  });
}

function countReplace(text, re, replacer) {
  let count = 0;
  const next = text.replace(re, (...args) => {
    count += 1;
    return typeof replacer === "function" ? replacer(...args) : applyStringReplacer(replacer, args);
  });
  return { text: next, count };
}

export function buildRedactedErrorReport({
  rawStack = "",
  envKeys = [],
  workspaceRoot = "",
} = {}) {
  let sanitized = String(rawStack ?? "");
  let redactedSecrets = 0;
  let redactedPaths = 0;

  for (const rule of SECRET_PATTERNS) {
    const { text, count } = countReplace(sanitized, rule.re, rule.repl);
    sanitized = text;
    redactedSecrets += count;
  }

  const keys = Array.isArray(envKeys) ? envKeys : [];
  for (const key of keys) {
    const name = String(key || "").trim();
    if (!name) continue;
    const re = new RegExp(
      `(${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[=:]\\s*)(?:"[^"]*"|'[^']*'|[^\\s"']+)`,
      "gi",
    );
    const { text, count } = countReplace(sanitized, re, "$1[REDACTED_ENV]");
    sanitized = text;
    redactedSecrets += count;
  }

  if (workspaceRoot) {
    const root = String(workspaceRoot).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const { text, count } = countReplace(sanitized, new RegExp(`${root}[^\\s"'\`]*`, "g"), "[REDACTED_PATH]");
    sanitized = text;
    redactedPaths += count;
  }

  for (const re of PATH_PATTERNS) {
    const { text, count } = countReplace(sanitized, re, "[REDACTED_PATH]");
    sanitized = text;
    redactedPaths += count;
  }

  const ipv4 = countReplace(
    sanitized,
    /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
    "[REDACTED_IP]",
  );
  sanitized = ipv4.text;
  redactedPaths += ipv4.count;

  const reportDigest = crypto.createHash("sha256").update(sanitized, "utf8").digest("hex");
  return {
    sanitizedStack: sanitized,
    redactedPaths,
    redactedSecrets,
    reportDigest,
  };
}

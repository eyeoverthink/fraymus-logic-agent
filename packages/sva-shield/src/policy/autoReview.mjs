// Stateless auto-review evaluator. ALLOW / REQUIRE_HUMAN_VETO / DENY.
// No bindings to later-product tools (PRD-06 / PRD-08).
import { pathJailOk } from "../boundaries/pathJail.mjs";
import { isPrivateOrReservedIp } from "../boundaries/ssrfGuard.mjs";

const DESTRUCTIVE_OPS = [
  /\bfs\.delete\b/i,
  /\bworkspace_delete\b/i,
  /\bdrop\s+table\b/i,
  /\bdrop\s+database\b/i,
  /\brm\s+-rf\b/i,
  /\bsecret[_-]?write\b/i,
  /\bvault[_-]?write\b/i,
];

const DENY_OPS = [
  /\bpostinstall\b/i,
  /\bcurl\b.+\|\s*(?:ba)?sh\b/i,
  /\bwget\b.+\|\s*(?:ba)?sh\b/i,
];

function looksLikeMetadataUrl(text) {
  return /https?:\/\/(?:169\.254\.169\.254|metadata\.google\.internal|metadata\.goog)/i.test(String(text || ""));
}

const MUTATION_TOKENS = new Set(["write", "delete", "drop", "dispatch", "fetch", "exec", "execute"]);

function tokensOf(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function hasMutationToken(text) {
  return tokensOf(text).some((token) => MUTATION_TOKENS.has(token));
}

function isAutoRead(operation) {
  const tokens = tokensOf(operation);
  if (tokens.some((token) => MUTATION_TOKENS.has(token))) return false;
  return tokens.some((token) => token === "read" || token === "list");
}

export function evaluateAutoReview({
  operation = "",
  targetPath = "",
  diffSummary = "",
  policyMode = "ask_first",
  workspaceRoot = "",
} = {}) {
  const op = String(operation || "");
  const diff = String(diffSummary || "");
  const target = String(targetPath || "");
  const blob = `${op}\n${target}\n${diff}`;

  let jailOk = true;
  if (workspaceRoot && target) {
    jailOk = pathJailOk(workspaceRoot, target);
    if (!jailOk) {
      return { decision: "DENY", matchedRule: "path_jail_escape", pathJailOk: false };
    }
  }

  if (DENY_OPS.some((re) => re.test(blob))) {
    return { decision: "DENY", matchedRule: "lifecycle_or_pipe_shell", pathJailOk: jailOk };
  }

  if (/(?:^|[\\/])\.\.(?:[\\/]|$)/.test(target) || /(?:^|[\\/\s])\.\.(?:[\\/]|$)/.test(diff)) {
    return { decision: "DENY", matchedRule: "path_traversal", pathJailOk: false };
  }

  if (looksLikeMetadataUrl(blob)) {
    return { decision: "DENY", matchedRule: "ssrf_metadata", pathJailOk: jailOk };
  }

  const ipMatch = blob.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
  if (ipMatch && isPrivateOrReservedIp(ipMatch[0]) && /https?:\/\//i.test(blob)) {
    return { decision: "DENY", matchedRule: "ssrf_private_ip", pathJailOk: jailOk };
  }

  if (DESTRUCTIVE_OPS.some((re) => re.test(blob))) {
    return { decision: "REQUIRE_HUMAN_VETO", matchedRule: "destructive_mutation", pathJailOk: jailOk };
  }

  if (policyMode === "allow_auto" && isAutoRead(op) && !hasMutationToken(diff)) {
    return { decision: "ALLOW", matchedRule: "allow_auto_read", pathJailOk: jailOk };
  }

  if (policyMode === "allow_auto" && !hasMutationToken(op) && !hasMutationToken(diff)) {
    return { decision: "ALLOW", matchedRule: "allow_auto_default", pathJailOk: jailOk };
  }

  if (policyMode === "ask_first") {
    if (hasMutationToken(op) || hasMutationToken(diff)) {
      return { decision: "REQUIRE_HUMAN_VETO", matchedRule: "ask_first_mutation", pathJailOk: jailOk };
    }
    return { decision: "ALLOW", matchedRule: "ask_first_read", pathJailOk: jailOk };
  }

  return { decision: "REQUIRE_HUMAN_VETO", matchedRule: "default_fail_closed", pathJailOk: jailOk };
}

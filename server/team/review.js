// Auto-Review Policy Engine + Durable SQLite Approvals + Ed25519 Signed Decision Receipts
import crypto from "node:crypto";
import { getOrCreateAgencyKeypair } from "../sva.js";
import { readWorkspaceFile } from "./workspace.js";

const BUILTIN_GATED_TOOLS = new Set(["workspace_delete", "external_dispatch"]);
const READ_ONLY_TOOLS = new Set([
  "workspace_list",
  "workspace_read",
  "fetch_url",
  "batch_fetch_urls",
  "scan_security",
  "check_rights_clearance",
  "rea_inspect_artifact",
  "rea_byte_entropy",
  "rea_analyze_javascript",
  "rea_audit_release_exposure",
]);

export function canonicalizeUrlForProvenance(raw) {
  try {
    return new URL(String(raw || "").trim()).toString();
  } catch {
    return String(raw || "").trim();
  }
}

function normalizeRelWorkspacePath(raw) {
  return String(raw || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^workspace\/+/, "")
    .replace(/^\.\/+/, "")
    .replace(/\/+/g, "/")
    .replace(/\/+$/, "")
    .split("/")
    .map((seg) => seg.replace(/:[^/]*$/, "").trim())
    .filter(Boolean)
    .join("/")
    .toLowerCase();
}

function extractRulePathCandidates(rl) {
  const candidates = [];
  const re = /(?:^|[\s`"'(])(\/?(?:[a-z0-9_.-]+\/)*(?:\.[a-z0-9][a-z0-9._-]*|[a-z0-9_-]+(?:\.[a-z0-9_-]+)+))(?=$|[\s`"'(),;:!?])/gi;
  for (const m of String(rl || "").matchAll(re)) {
    const clean = normalizeRelWorkspacePath(m[1]);
    if (clean) candidates.push(clean);
  }
  return candidates;
}

export function signApprovalDecisionReceipt(db, card, decision) {
  const kp = getOrCreateAgencyKeypair(db);
  const payload = {
    protocol: "SVA-AP/1",
    approval_id: card.id,
    agent_id: card.agent_id,
    tool_name: card.tool_name,
    action_summary: card.action_summary,
    decision,
    decided_at: new Date().toISOString(),
    fx_id: kp.fxId,
    public_key_hex: kp.publicKeyHex,
  };
  const digest = crypto.createHash("sha256").update(JSON.stringify(payload), "utf8").digest("hex");
  const privKey =
    kp.privateKey ||
    crypto.createPrivateKey({
      key: Buffer.concat([
        Buffer.from("302e020100300506032b657004220420", "hex"),
        Buffer.from(String(kp.seedHex || ""), "hex"),
      ]),
      format: "der",
      type: "pkcs8",
    });
  const sig = crypto.sign(null, Buffer.from(digest, "utf8"), privKey).toString("hex");
  return { ...payload, payload_sha256: digest, signature_hex: sig };
}

export function verifyApprovalDecisionReceipt(receipt) {
  if (!receipt || !receipt.payload_sha256 || !receipt.signature_hex || !receipt.public_key_hex) {
    return false;
  }
  const { payload_sha256, signature_hex, ...base } = receipt;
  const recomputed = crypto.createHash("sha256").update(JSON.stringify(base), "utf8").digest("hex");
  if (recomputed !== payload_sha256) return false;
  const rawPub = Buffer.from(String(receipt.public_key_hex || ""), "hex");
  const spki =
    rawPub.length === 32
      ? Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), rawPub])
      : rawPub;
  const pub = crypto.createPublicKey({ key: spki, format: "der", type: "spki" });
  return crypto.verify(
    null,
    Buffer.from(payload_sha256, "utf8"),
    pub,
    Buffer.from(signature_hex, "hex")
  );
}

/**
 * Approval wait that always settles.
 * The timer stays referenced (no unref) so Windows and node:test still run the
 * expiry. Database and hook errors are isolated, and resolve("deny") runs in
 * finally so a thrown callback cannot leave the caller pending.
 * Callers compare the decision to the string "deny", which is the engine contract.
 */
export function createSafeApprovalPromise({
  approvalId,
  expiresAtMs,
  pendingMap,
  card,
  markExpiredInDb,
  onCardExpired,
}) {
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;

    const finish = (decision) => {
      if (settled) return;
      settled = true;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      const entry = pendingMap.get(approvalId);
      if (entry) entry.timer = null;
      pendingMap.delete(approvalId);
      resolve(decision);
    };

    if (typeof expiresAtMs === "number" && Number.isFinite(expiresAtMs)) {
      const delayMs = Math.max(0, expiresAtMs - Date.now());
      timer = setTimeout(() => {
        try {
          if (typeof markExpiredInDb === "function") markExpiredInDb(approvalId);
        } catch (dbErr) {
          console.error(`[review] Failed to persist approval expiry (${approvalId}):`, dbErr);
        }
        try {
          if (typeof onCardExpired === "function") onCardExpired(card);
        } catch (cbErr) {
          console.error(`[review] onCardExpired hook threw (${approvalId}):`, cbErr);
        } finally {
          finish("deny");
        }
      }, delayMs);
    }

    pendingMap.set(approvalId, { card, resolve: finish, timer });
  });
}

export class AutoReviewEngine {
  constructor({ db, workspaceDir, routineExpiryMs = 30 * 60 * 1000, interactiveExpiryMs = 10 * 60 * 1000 }) {
    this.db = db;
    this.workspaceDir = workspaceDir;
    this.routineExpiryMs = routineExpiryMs;
    this.interactiveExpiryMs = interactiveExpiryMs;
    this.pending = new Map();
  }

  isAutoReviewEnabled() {
    const val = this.db.getSetting("team_auto_review_enabled", true);
    return val !== false && val !== "false" && val !== 0;
  }

  evaluateAction(toolName, args = {}, actionSummary = "", { authorizedUrls = null } = {}) {
    const rules = this.db.listReviewRules();
    const askRules = rules.filter((r) => r.kind === "ask_first");
    const allowRules = rules.filter((r) => r.kind === "allow_auto");

    const isUrlFetchTool = toolName === "fetch_url" || toolName === "batch_fetch_urls";

    // 1. Explicit "Always allow" rules saved from prior cards, unless superseded by a newer ask_first rule
    // NEVER match fetch_url / batch_fetch_urls via lossy/truncated actionSummary (prevents slice(0,3) & 90-char prefix bypasses)
    const explicitAllow = isUrlFetchTool ? null : this.findExplicitAlwaysAllow(allowRules, toolName, actionSummary);
    if (explicitAllow) {
      const newerAsk = askRules
        .filter((r) => r.created_at > explicitAllow.created_at)
        .find((r) => this.doesRuleMatchAction(r, toolName, args));
      if (!newerAsk) {
        return {
          requires_approval: false,
          risk_note: "",
          matched_rule: explicitAllow.rule,
        };
      }
    }

    // 2. Built-in irreversible gates always enforce human confirmation even if Auto-Review is toggled off
    if (BUILTIN_GATED_TOOLS.has(toolName)) {
      return {
        requires_approval: true,
        risk_note:
          toolName === "workspace_delete"
            ? "Permanent file deletion in shared /workspace cannot be undone."
            : "External webhook dispatch leaves the sandbox.",
        matched_rule: "Built-in irreversible action safeguard",
      };
    }

    // 2b. Built-in untrusted-URL provenance gate (prevents indirect prompt-injection exfiltration via fetched pages)
    // Validates EVERY requested canonical URL individually against operator-provided URLs ∪ exact full-URL allow rules.
    if (isUrlFetchTool && authorizedUrls instanceof Set) {
      const explicitlyAllowedUrls = this.extractExplicitlyAllowedCanonicalUrls(allowRules, askRules, toolName, args);
      const requestedUrls =
        toolName === "fetch_url"
          ? [args.url].filter(Boolean)
          : Array.isArray(args.urls)
          ? args.urls.filter(Boolean)
          : [];
      const untrusted = requestedUrls
        .map(canonicalizeUrlForProvenance)
        .filter((u) => u && !authorizedUrls.has(u) && !explicitlyAllowedUrls.has(u));
      if (untrusted.length > 0) {
        return {
          requires_approval: true,
          risk_note: `URL not explicitly provided by operator (${untrusted[0].slice(0, 90)}); approval required to block indirect prompt-injection exfiltration.`,
          matched_rule: "Built-in untrusted-URL provenance gate",
        };
      }
    }

    if (!this.isAutoReviewEnabled()) {
      return { requires_approval: false, risk_note: "" };
    }

    // 3. Deterministic workspace overwrite check on existing files
    if (toolName === "workspace_write") {
      const targetPath = normalizeRelWorkspacePath(args.path);
      let existing = false;
      if (targetPath) {
        try {
          readWorkspaceFile(this.workspaceDir, targetPath);
          existing = true;
        } catch {
          existing = false;
        }
      }
      if (existing) {
        const overwriteRule = askRules.find((r) => this.doesRuleMatchWorkspaceOverwrite(r, targetPath));
        if (overwriteRule) {
          return {
            requires_approval: true,
            risk_note: `Overwriting existing workspace file (${targetPath}).`,
            matched_rule: overwriteRule.rule,
          };
        }
      }
    }

    // 4. Plain-English policy matching: ask_first always overrides allow_auto
    const directAsk = askRules.find((r) => this.doesRuleMatchAction(r, toolName, args));
    if (directAsk) {
      return {
        requires_approval: true,
        risk_note: 'Action matched an active "Ask first" policy rule.',
        matched_rule: directAsk.rule,
      };
    }

    const directAllow = allowRules.find((r) => this.doesRuleMatchAction(r, toolName, args));
    if (directAllow) {
      return {
        requires_approval: false,
        risk_note: "",
        matched_rule: directAllow.rule,
      };
    }

    return { requires_approval: false, risk_note: "" };
  }

  extractExplicitlyAllowedCanonicalUrls(allowRules, askRules, toolName, args) {
    const allowed = new Set();
    const urlRuleRe = /^allow\s+automatically\s+\[(?:url|fetch_url)\]:\s*(https?:\/\/\S+)$/i;
    for (const r of allowRules) {
      const m = String(r.rule || "").trim().match(urlRuleRe);
      if (!m) continue;
      const newerAsk = askRules
        .filter((a) => a.created_at > r.created_at)
        .find((a) => this.doesRuleMatchAction(a, toolName, args));
      if (newerAsk) continue;
      const canon = canonicalizeUrlForProvenance(m[1]);
      if (/^https?:\/\//i.test(canon)) {
        allowed.add(canon);
      }
    }
    return allowed;
  }

  findExplicitAlwaysAllow(allowRules, toolName, actionSummary) {
    const exactStructured = `Allow automatically [${toolName}]: ${actionSummary}`.toLowerCase();
    const exactLegacy = `Allow automatically: ${actionSummary}`.toLowerCase();
    const toolWide = `Allow automatically [${toolName}]: *`.toLowerCase();
    const allowWildcard =
      !BUILTIN_GATED_TOOLS.has(toolName) && toolName !== "fetch_url" && toolName !== "batch_fetch_urls";

    return allowRules.find((r) => {
      const rl = r.rule.trim().toLowerCase();
      if (rl === exactStructured || rl === exactLegacy) return true;
      return allowWildcard && rl === toolWide;
    });
  }

  doesRuleMatchWorkspaceOverwrite(rule, normalizedTargetPath) {
    const rl = rule.rule.toLowerCase();
    const mentionsOverwriteOrModify =
      rl.includes("overwrit") || rl.includes("modif") || rl.includes("replace");
    if (!mentionsOverwriteOrModify) return false;

    const pathCandidates = extractRulePathCandidates(rl);
    for (const cleanRulePath of pathCandidates) {
      if (cleanRulePath && normalizedTargetPath === cleanRulePath) {
        return true;
      }
    }

    if (
      rl.includes("production") &&
      (normalizedTargetPath.includes("prod") || normalizedTargetPath.endsWith(".env"))
    ) {
      return true;
    }

    return false;
  }

  doesRuleMatchAction(rule, toolName, args = {}) {
    const rl = rule.rule.toLowerCase();

    if (READ_ONLY_TOOLS.has(toolName)) {
      if ((toolName === "workspace_read" || toolName === "workspace_list") && /\b(read|reading|list|listing)\b/.test(rl)) {
        return true;
      }
      if (toolName === "fetch_url" && /\b(fetch url|external url|browse)\b/.test(rl)) {
        return true;
      }
      return false;
    }

    if (toolName === "workspace_delete") return rl.includes("delet") || rl.includes("remov");
    if (toolName === "external_dispatch") return rl.includes("webhook") || rl.includes("dispatch") || rl.includes("external");
    if (toolName === "update_memory") {
      const target = String(args.target || "agent").toLowerCase();
      if (target === "user" && (rl.includes("user.md") || rl.includes("user memory"))) return true;
      return rl.includes("memory") || rl.includes("memory.md");
    }
    if (toolName === "workspace_write") {
      const targetPath = normalizeRelWorkspacePath(args.path);
      const pathCandidates = extractRulePathCandidates(rl);
      for (const cleanRulePath of pathCandidates) {
        if (cleanRulePath && targetPath === cleanRulePath) {
          if (rl.includes("overwrit")) continue;
          return true;
        }
      }
      if (/\b(all file writes|writing any file|create any file)\b/.test(rl)) return true;
      return false;
    }
    if (toolName === "manage_routine") {
      const action = String(args.action || "").toLowerCase();
      if (action === "list") return false;
      if (action === "delete" && rl.includes("routine") && rl.includes("delet")) return true;
      return /\b(routine|routines|cron|schedule)\b/.test(rl);
    }
    if (toolName === "ask_agent") {
      return /\b(delegate|delegating|ask_agent|teammate)\b/.test(rl);
    }
    return false;
  }

  requestApproval({
    agentId,
    toolName,
    actionSummary,
    args = {},
    riskNote = "",
    matchedRule = "",
    isRoutineRun = false,
    onCardCreated,
    onCardExpired,
  }) {
    const now = Date.now();
    const ttlMs = isRoutineRun ? this.routineExpiryMs : this.interactiveExpiryMs;
    const expiresAt = ttlMs > 0 ? now + ttlMs : undefined;
    const card = {
      id: `ap_${crypto.randomBytes(5).toString("hex")}`,
      agent_id: agentId,
      tool_name: toolName,
      action_summary: actionSummary,
      arguments_json: JSON.stringify(args, null, 2),
      risk_note: riskNote,
      matched_rule: matchedRule || undefined,
      status: "pending",
      created_at: now,
      expires_at: expiresAt,
    };

    this.db.upsertAgentApproval(card);

    const promise = createSafeApprovalPromise({
      approvalId: card.id,
      expiresAtMs: expiresAt,
      pendingMap: this.pending,
      card,
      markExpiredInDb: () => {
        const item = this.pending.get(card.id);
        if (!item) return;
        item.card.status = "expired";
        this.db.upsertAgentApproval(item.card);
      },
      onCardExpired,
    });
    try {
      const createdMsg = onCardCreated ? onCardCreated(card) : null;
      if (createdMsg?.id) {
        card.message_id = createdMsg.id;
        this.db.upsertAgentApproval(card);
      }
    } catch (err) {
      const entry = this.pending.get(card.id);
      if (entry?.timer) clearTimeout(entry.timer);
      this.pending.delete(card.id);
      throw err;
    }
    return promise;
  }

  decide(approvalId, decision) {
    const entry = this.pending.get(approvalId);
    if (!entry) return null;
    if (entry.timer) clearTimeout(entry.timer);
    this.pending.delete(approvalId);

    if (decision === "allow_once") {
      entry.card.status = "allowed";
    } else if (decision === "always_allow") {
      entry.card.status = "always_allowed";
      if (entry.card.tool_name === "fetch_url" || entry.card.tool_name === "batch_fetch_urls") {
        let parsedArgs = {};
        try {
          parsedArgs = JSON.parse(entry.card.arguments_json || "{}");
        } catch {
          parsedArgs = {};
        }
        const rawUrls =
          entry.card.tool_name === "fetch_url"
            ? [parsedArgs.url].filter(Boolean)
            : Array.isArray(parsedArgs.urls)
            ? parsedArgs.urls.filter(Boolean)
            : [];
        const existingRules = new Set(
          this.db
            .listReviewRules()
            .filter((r) => r.kind === "allow_auto")
            .map((r) => String(r.rule || "").trim().toLowerCase())
        );
        for (const u of rawUrls) {
          const canon = canonicalizeUrlForProvenance(u);
          if (!/^https?:\/\//i.test(canon)) continue;
          const exactRule = `Allow automatically [url]: ${canon}`;
          if (!existingRules.has(exactRule.toLowerCase())) {
            this.db.addReviewRule("allow_auto", exactRule);
            existingRules.add(exactRule.toLowerCase());
          }
        }
      } else {
        this.db.addReviewRule(
          "allow_auto",
          `Allow automatically [${entry.card.tool_name}]: ${entry.card.action_summary}`
        );
      }
    } else {
      entry.card.status = "denied";
    }

    entry.card.receipt = signApprovalDecisionReceipt(this.db, entry.card, decision);
    this.db.upsertAgentApproval(entry.card);
    entry.resolve(decision);
    return entry.card;
  }

  cancelAgentApprovals(agentId) {
    const cancelled = [];
    for (const [id, entry] of this.pending.entries()) {
      if (entry.card.agent_id === agentId) {
        if (entry.timer) clearTimeout(entry.timer);
        this.pending.delete(id);
        entry.card.status = "denied";
        this.db.upsertAgentApproval(entry.card);
        cancelled.push(entry.card);
        entry.resolve("deny");
      }
    }
    return cancelled;
  }

  shutdown() {
    for (const [id, entry] of this.pending.entries()) {
      if (entry.timer) clearTimeout(entry.timer);
      this.pending.delete(id);
      entry.card.status = "denied";
      entry.resolve("deny");
    }
  }
}

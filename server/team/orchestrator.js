// FRAYMUS v9.4.0 — Sovereign Team Orchestrator
// Per-slot sequential queues + parallel cross-team execution, P2P ask_agent delegation
// with circular deadlock guard & async follow-up fallback, timezone cron scheduler,
// Auto-Review inline approvals, static-prefix cache discipline, and unified SSE bus.

import crypto from "node:crypto";
import path from "node:path";
import { invokeToolLoopLLM, resolveProviderConfig, resolveSlotProviderConfig } from "../llm.js";
import { auditRightsClearanceCore } from "../media/agencyOs.js";
import { runUnifiedSecurityScanCore } from "../media/svaSecurityHub.js";
import { fetchSafePinnedText, postSafePinnedJsonWebhook } from "../media/webhookSecurity.js";
import { describeCron, matchesCron, parseCron } from "./cron.js";
import {
  analyzeJavascriptApplicationCore,
  auditReleaseExposureCore,
  inspectArtifactCore,
  inspectByteEntropyCore,
  saveReaEvidence,
} from "./reaEngine.js";
import { AutoReviewEngine, canonicalizeUrlForProvenance } from "./review.js";
import {
  decryptVaultSecret,
  deleteWorkspaceFile,
  ensureWorkspaceSeeded,
  listWorkspaceFiles,
  readWorkspaceFile,
  writeWorkspaceFile,
} from "./workspace.js";

export function splitQuestion(rawText) {
  const trimmed = String(rawText || "").trimEnd();
  const marker = "```question";
  const start = trimmed.lastIndexOf(marker);
  if (start === -1) return { text: String(rawText || ""), question: null };

  const afterMarker = trimmed.slice(start + marker.length);
  if (!afterMarker.endsWith("```")) return { text: String(rawText || ""), question: null };

  const jsonBody = afterMarker.slice(0, -3).trim();
  try {
    const parsed = JSON.parse(jsonBody);
    if (typeof parsed?.title !== "string" || !Array.isArray(parsed?.options)) {
      return { text: String(rawText || ""), question: null };
    }
    const options = parsed.options
      .slice(0, 6)
      .map((o) => (typeof o === "string" ? o.trim() : String(o)))
      .filter((o) => o.length > 0);
    if (options.length < 2) return { text: String(rawText || ""), question: null };
    return {
      text: trimmed.slice(0, start).trimEnd(),
      question: { title: parsed.title.trim(), options },
    };
  } catch {
    return { text: String(rawText || ""), question: null };
  }
}

export function extractAuthorizedUrls(text = "") {
  const urls = new Set();
  const re = /https?:\/\/[^\s"'<>`]+/gi;
  for (const m of String(text || "").matchAll(re)) {
    const cleaned = m[0].replace(/[.,;:!?)'"\]]+$/g, "");
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        urls.add(canonicalizeUrlForProvenance(parsed.toString()));
      }
    } catch {
      /* ignore invalid url tokens */
    }
  }
  return urls;
}

export function toolLabel(name, detail = "") {
  const n = String(name || "").toLowerCase();
  let verb = `Using ${name}`;
  if (n === "fetch_url") verb = "Reading URL";
  else if (n === "batch_fetch_urls") verb = "Batch reading URLs";
  else if (n.includes("read") || n.includes("list")) verb = "Reading";
  else if (n.includes("write") || n.includes("memory")) verb = "Editing";
  else if (n.includes("delete")) verb = "Deleting";
  else if (n.includes("ask_agent")) verb = "Asking teammate";
  else if (n.includes("routine")) verb = "Scheduling";
  else if (n.includes("dispatch")) verb = "Dispatching";
  else if (n.includes("scan")) verb = "Scanning security";
  else if (n.includes("rights")) verb = "Checking rights";
  else if (n === "rea_inspect_artifact") verb = "REA inspecting";
  else if (n === "rea_byte_entropy") verb = "REA entropy";
  else if (n === "rea_analyze_javascript") verb = "REA JS analysis";
  else if (n === "rea_audit_release_exposure") verb = "REA exposure audit";

  const cleanDetail = String(detail || "").replace(/\s+/g, " ").trim().slice(0, 90);
  return cleanDetail ? `${verb}: ${cleanDetail}` : verb;
}

export function buildTeamToolDefinitions({ enablePeerDelegation = true } = {}) {
  const tools = [
    {
      name: "update_memory",
      description: 'Update either persistent agent MEMORY.md ("agent") or shared USER.md ("user"). Never store secrets.',
      inputSchema: {
        type: "object",
        properties: {
          target: { type: "string", description: '"agent" or "user"' },
          content: { type: "string", description: "Complete updated Markdown contents." },
        },
        required: ["target", "content"],
      },
    },
    {
      name: "workspace_list",
      description: "List all files stored in shared /workspace.",
      inputSchema: { type: "object", properties: { reason: { type: "string" } } },
    },
    {
      name: "workspace_read",
      description: "Read a text/code/JSON/Markdown file inside /workspace.",
      inputSchema: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
    {
      name: "workspace_write",
      description: "Create or update a file inside /workspace.",
      inputSchema: {
        type: "object",
        properties: { path: { type: "string" }, content: { type: "string" } },
        required: ["path", "content"],
      },
    },
    {
      name: "workspace_delete",
      description: "Permanently delete a file inside /workspace. Subject to Auto-Review approval.",
      inputSchema: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
    {
      name: "manage_routine",
      description: "List, add, pause, resume, or delete scheduled 5-field cron routines.",
      inputSchema: {
        type: "object",
        properties: {
          action: { type: "string", description: "list | add | pause | resume | delete" },
          id: { type: "string" },
          name: { type: "string" },
          cron: { type: "string" },
          instruction: { type: "string" },
        },
        required: ["action"],
      },
    },
    {
      name: "fetch_url",
      description: "Safely fetch a public HTTP/HTTPS URL through pinned-IP SSRF validation.",
      inputSchema: {
        type: "object",
        properties: { url: { type: "string" } },
        required: ["url"],
      },
    },
    {
      name: "batch_fetch_urls",
      description:
        "Fetch 1 to 5 public HTTP/HTTPS URLs in parallel via pinned-IP SSRF validation with partial-failure resilience and grounded 【index†source】 citations.",
      inputSchema: {
        type: "object",
        properties: {
          urls: {
            type: "array",
            items: { type: "string" },
            description: "1 to 5 public http(s) URLs to fetch in parallel.",
          },
        },
        required: ["urls"],
      },
    },
    {
      name: "external_dispatch",
      description: "Send an audited webhook payload using an encrypted Vault key name without exposing raw credentials.",
      inputSchema: {
        type: "object",
        properties: {
          destination: { type: "string" },
          payload_summary: { type: "string" },
          secret_key_name: { type: "string" },
        },
        required: ["destination", "payload_summary"],
      },
    },
    {
      name: "scan_security",
      description: "Run SVA v2.1 Privacy Membrane & exploit scan on text.",
      inputSchema: {
        type: "object",
        properties: { text: { type: "string" } },
        required: ["text"],
      },
    },
    {
      name: "check_rights_clearance",
      description: "Evaluate commercial rights, TTS licensing, and consent clearance.",
      inputSchema: {
        type: "object",
        properties: {
          title: { type: "string" },
          commercial_use: { type: "boolean" },
        },
      },
    },
    {
      name: "rea_inspect_artifact",
      description: "REA (Reverse Engineer Anything): statically inspect a binary, archive, ASAR, SQLite, or JS file inside /workspace with SHA-256 & Evidence ID provenance.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path inside /workspace." },
        },
        required: ["path"],
      },
    },
    {
      name: "rea_byte_entropy",
      description: "REA: compute windowed Shannon byte entropy and high/low entropy ranges for a file inside /workspace.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path inside /workspace." },
          block_size: { type: "number", description: "Window size in bytes (default 4096)." },
        },
        required: ["path"],
      },
    },
    {
      name: "rea_analyze_javascript",
      description: "REA: analyze a JavaScript/Electron file, ASAR, or directory inside /workspace for imports, IPC channels, API origins, and source maps.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file or directory path inside /workspace." },
        },
        required: ["path"],
      },
    },
    {
      name: "rea_audit_release_exposure",
      description: "REA: audit shipped files inside /workspace for redacted credential markers, Electron webPreferences flags, and source-map exposure.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file or directory path inside /workspace." },
        },
        required: ["path"],
      },
    },
  ];

  if (enablePeerDelegation) {
    tools.push({
      name: "ask_agent",
      description: "Delegate a focused sub-task to another FRAYMUS teammate by slot name, slot_code, or ID.",
      inputSchema: {
        type: "object",
        properties: {
          target_agent: { type: "string" },
          message: { type: "string" },
        },
        required: ["target_agent", "message"],
      },
    });
  }

  return tools;
}

function htmlToText(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr|br)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 12_000);
}

const MAX_SSE_CLIENTS = 64;
const MAX_MEMORY_CHARS = 16_000;

export function createTeamOrchestrator({
  db,
  workspaceDir,
  peerWaitTimeoutMs = 120_000,
  routineExpiryMs = 30 * 60 * 1000,
  interactiveApprovalTimeoutMs = 10 * 60 * 1000,
  headlessDenyApprovals = false,
  allowLoopbackDispatch = false,
  mockTurnHandler = null,
} = {}) {
  const resolvedWorkspace =
    workspaceDir ||
    path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(process.cwd(), "data", "fraymus.db")), "team-workspace");
  ensureWorkspaceSeeded(resolvedWorkspace);

  const review = new AutoReviewEngine({
    db,
    workspaceDir: resolvedWorkspace,
    routineExpiryMs,
    interactiveExpiryMs: interactiveApprovalTimeoutMs,
  });
  const queues = new Map();
  const peerWaiters = new Map();
  const activePeerEdges = new Set();
  const sseClients = new Set();
  const unreadAgents = new Set();
  const agentTurnWaiters = new Map();
  let cronTimer = null;
  let isShutDown = false;

  const isPrimarySlot = (slot) => slot?.slot_code === "Chandra-Arch-01" || slot?.role === "Architect";

  const getTeamSettings = () => ({
    userName: String(db.getSetting("team_user_name", "Operator") || "Operator"),
    timeZone: String(
      db.getSetting("team_time_zone", Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles")
    ),
    autoReviewEnabled: review.isAutoReviewEnabled(),
  });

  const updateTeamSettings = (patch = {}) => {
    if (typeof patch.userName === "string" && patch.userName.trim()) {
      db.setSetting("team_user_name", patch.userName.trim().slice(0, 60));
    }
    if (typeof patch.timeZone === "string" && patch.timeZone.trim()) {
      const candidateTz = patch.timeZone.trim().slice(0, 80);
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: candidateTz }).format(new Date());
      } catch {
        const err = new Error(`Invalid IANA timeZone: "${candidateTz}"`);
        err.status = 400;
        throw err;
      }
      db.setSetting("team_time_zone", candidateTz);
    }
    if (typeof patch.autoReviewEnabled === "boolean") {
      db.setSetting("team_auto_review_enabled", patch.autoReviewEnabled);
    }
    const next = getTeamSettings();
    broadcast({ type: "rulesChanged", reviewRules: db.listReviewRules(), settings: next });
    return next;
  };

  const resolveAgentSlot = (key) => {
    const slots = db.listAgentSlots();
    const clean = String(key || "").trim().toLowerCase();
    if (!clean) return null;
    return (
      slots.find((a) => a.id.toLowerCase() === clean) ||
      slots.find((a) => String(a.slot_code || "").toLowerCase() === clean) ||
      slots.find((a) => a.name.toLowerCase() === clean) ||
      slots.find((a) => a.name.toLowerCase().includes(clean) || String(a.slot_code || "").toLowerCase().includes(clean)) ||
      null
    );
  };

  const toAgentView = (slot) => {
    if (!slot) return null;
    const q = queues.get(slot.id);
    const last = db.lastTeamMessage(slot.id);
    let preview = "";
    if (last) {
      preview = String(last.text || "").replace(/\s+/g, " ").trim().slice(0, 90);
      if (!preview && last.approval) preview = `Approval: ${last.approval.action_summary}`;
      if (!preview && last.question) preview = last.question.title;
    }
    return {
      id: slot.id,
      slot_code: slot.slot_code,
      name: slot.name,
      role: slot.role,
      domain: slot.domain,
      role_summary: slot.system_prompt || `${slot.role} (${slot.domain})`,
      model: slot.model_name || "local",
      provider: slot.provider || "local",
      primary: isPrimarySlot(slot),
      unread: unreadAgents.has(slot.id),
      preview,
      working: Boolean(q?.run),
      status: q?.run?.status || "",
      draft: q?.run?.draft || "",
      runs_completed: slot.runs_completed || 0,
    };
  };

  const listAgentViews = () => {
    const slots = db.listAgentSlots();
    return [...slots]
      .sort((a, b) => {
        const ap = isPrimarySlot(a) ? 0 : 1;
        const bp = isPrimarySlot(b) ? 0 : 1;
        if (ap !== bp) return ap - bp;
        return String(a.slot_code || "").localeCompare(String(b.slot_code || ""));
      })
      .map(toAgentView);
  };

  const addSseClient = (res) => {
    if (sseClients.size >= MAX_SSE_CLIENTS) {
      return false;
    }
    sseClients.add(res);
    res.on("close", () => {
      sseClients.delete(res);
    });
    return true;
  };

  const removeSseClient = (res) => {
    sseClients.delete(res);
  };

  const broadcast = (event) => {
    const payload = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  const pushAgent = (agentId) => {
    const slot = db.getAgentSlot(agentId);
    if (slot) broadcast({ type: "agent", agent: toAgentView(slot) });
  };

  const pushMessage = (msg) => {
    const slot = db.getAgentSlot(msg.agent_id);
    broadcast({ type: "message", message: msg, agent: slot ? toAgentView(slot) : null });
  };

  const markRead = (agentId) => {
    unreadAgents.delete(agentId);
    pushAgent(agentId);
  };

  const getBootstrapState = () => {
    ensureWorkspaceSeeded(resolvedWorkspace);
    return {
      settings: getTeamSettings(),
      agents: listAgentViews(),
      routines: db.listAgentRoutines().map((r) => ({ ...r, description: describeCron(r.cron) })),
      reviewRules: db.listReviewRules(),
      approvals: db.listAgentApprovals({ status: "pending" }),
      vaultSecrets: db.listVaultSecretsPublic(),
      workspaceFiles: listWorkspaceFiles(resolvedWorkspace),
    };
  };

  // Static-prefix prompt assembly: NEVER put live dates, timestamps, or turn counters here!
  const buildSystemPrompt = (agentId) => {
    const slot = db.getAgentSlot(agentId);
    if (!slot) return "";
    const settings = getTeamSettings();
    const agentMem = db.readTeamAgentMemory(slot.id, slot.name, slot.system_prompt).trim();
    const userMem = db.readTeamUserMemory().trim();

    const peers = db
      .listAgentSlots()
      .filter((a) => a.id !== slot.id)
      .slice(0, 12)
      .map((a) => `- **${a.name}** (${a.slot_code}, id: \`${a.id}\`) — ${a.role} / ${a.domain}`);

    const vaultSecrets = db.listVaultSecretsPublic();
    const vaultBlock =
      vaultSecrets.length > 0
        ? vaultSecrets.map((v) => `- \`${v.key_name}\` (${v.label})`).join("\n")
        : "No Vault keys stored yet.";

    const rules = db.listReviewRules();
    const rulesBlock =
      rules.length > 0
        ? rules.map((r) => `- [${r.kind === "ask_first" ? "Ask first" : "Allow auto"}] ${r.rule}`).join("\n")
        : "Standard irreversible safeguards active.";

    return [
      `You are **${slot.name}** (${slot.role}, domain: ${slot.domain}), an autonomous teammate inside FRAYMUS working for ${settings.userName}.`,
      isPrimarySlot(slot)
        ? "You are the Primary Orchestrator. Delegate focused tasks across specialist teammates via `ask_agent` when depth helps."
        : "",
      "",
      "## Shared Computer (/workspace) & Safe Networking",
      "- All agents share `/workspace`. Read/list/write files safely and keep artifacts under `research/`, `engineering/`, or `ops/`.",
      "- Use `fetch_url` or `batch_fetch_urls` (1-5 URLs in parallel) only on public URLs; SSRF pinning blocks private/metadata hosts.",
      "- URLs not explicitly supplied by the operator require Auto-Review approval before fetching. Cite fetched facts inline with `【index†source】`.",
      "",
      "## Two-Tier Persistent Memory",
      "<memory>",
      agentMem,
      "</memory>",
      "",
      "<user>",
      userMem,
      "</user>",
      "",
      "## Teammate Directory",
      peers.join("\n") || "No peer agents available.",
      "- Never call `ask_agent` on a teammate who is currently waiting on you.",
      "",
      "## Vault Keys (Identifiers Only) & Auto-Review Policy",
      vaultBlock,
      rulesBlock,
      "",
      "## Communication & Interactive Choice Cards",
      "- Write concise, structured prose. End with a trailing ```question JSON block when offering 2-5 next steps.",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const askPeer = async (fromAgentId, targetKey, messageText) => {
    const from = db.getAgentSlot(fromAgentId);
    const target = resolveAgentSlot(targetKey);
    if (!from) throw new Error("Asking agent no longer exists.");
    if (!target) {
      throw new Error(`No teammate found matching "${targetKey}".`);
    }
    if (target.id === from.id) {
      throw new Error("An agent cannot call ask_agent on itself.");
    }

    // Transitive DFS cycle detection across activePeerEdges (blocks 2-hop A<->B and N-hop A->B->C->A)
    const hasPathToOrigin = (startId, goalId) => {
      const visited = new Set([startId]);
      const stack = [startId];
      while (stack.length > 0) {
        const curr = stack.pop();
        for (const e of activePeerEdges) {
          const [src, dst] = e.split("->");
          if (src !== curr) continue;
          if (dst === goalId) return true;
          if (!visited.has(dst)) {
            visited.add(dst);
            stack.push(dst);
          }
        }
      }
      return false;
    };
    if (hasPathToOrigin(target.id, from.id)) {
      throw new Error(`Circular delegation prevented: ${target.name} is already waiting in a cycle involving ${from.name}.`);
    }

    const edge = `${from.id}->${target.id}`;
    activePeerEdges.add(edge);

    const peerMsg = db.addTeamMessage({
      agent_id: target.id,
      role: "peer",
      text: String(messageText || "").trim(),
      status: "queued",
      from_agent_id: from.id,
    });
    pushMessage(peerMsg);

    try {
      const replyPromise = new Promise((resolve) => {
        const timer = setTimeout(() => {
          if (peerWaiters.has(peerMsg.id)) {
            peerWaiters.delete(peerMsg.id);
            resolve({
              timedOut: true,
              text: `${target.name} is still working on this task. Their reply will arrive asynchronously as a follow-up message.`,
            });
          }
        }, peerWaitTimeoutMs);
        if (typeof timer.unref === "function") timer.unref();

        peerWaiters.set(peerMsg.id, (replyText) => {
          clearTimeout(timer);
          resolve({ timedOut: false, text: replyText });
        });
      });

      enqueue(peerMsg);
      const outcome = await replyPromise;
      return outcome.text;
    } finally {
      activePeerEdges.delete(edge);
    }
  };

  const answerPeer = (msg, beforeId) => {
    const replies = db
      .listTeamRepliesAfter(msg.agent_id, beforeId)
      .map((m) => String(m.text || "").trim())
      .filter(Boolean);
    const replyText = replies.length > 0 ? replies.join("\n\n") : "(Completed with no text output.)";

    const waiter = peerWaiters.get(msg.id);
    if (waiter) {
      peerWaiters.delete(msg.id);
      waiter(replyText);
      return;
    }

    if (msg.from_agent_id && db.getAgentSlot(msg.from_agent_id)) {
      const followUp = db.addTeamMessage({
        agent_id: msg.from_agent_id,
        role: "reply",
        text: replyText,
        status: "queued",
        from_agent_id: msg.agent_id,
      });
      pushMessage(followUp);
      enqueue(followUp);
    }
  };

  const gateAndExecuteTool = async ({
    agentId,
    slot,
    isRoutineRun,
    isPeerRun = false,
    authorizedUrls = null,
    signal,
    stateRun,
    toolSteps,
    toolName,
    args = {},
  }) => {
    if (signal?.aborted || isShutDown) throw new Error("ABORTED");
    if (toolName === "ask_agent" && isPeerRun) {
      return { ok: false, error: "Nested peer delegation (ask_agent inside a peer turn) is prohibited." };
    }

    const detail = String(
      args.path ||
        args.url ||
        (Array.isArray(args.urls) ? args.urls.slice(0, 3).join(", ") : "") ||
        args.target_agent ||
        args.targetAgent ||
        args.destination ||
        args.name ||
        args.target ||
        ""
    );
    const label = toolLabel(toolName, detail);
    const stepItem = {
      id: `ts_${crypto.randomBytes(4).toString("hex")}`,
      name: toolName,
      label,
      detail,
      status: "running",
      output_preview: "",
    };
    toolSteps.push(stepItem);
    broadcast({ type: "status", agentId, working: true, status: label });
    broadcast({ type: "draft", agentId, text: stateRun?.draft || "", toolSteps: [...toolSteps] });

    const verdict = review.evaluateAction(toolName, args, label, { authorizedUrls });
    if (verdict.requires_approval) {
      if (headlessDenyApprovals) {
        stepItem.status = "denied";
        stepItem.output_preview = "Auto-denied gated action in headless MCP execution.";
        broadcast({ type: "draft", agentId, text: stateRun?.draft || "", toolSteps: [...toolSteps] });
        return {
          ok: false,
          denied: true,
          error: `Action requires interactive human approval and was auto-denied in headless mode: ${label}`,
        };
      }
      if (stateRun) stateRun.status = "Waiting for approval";
      broadcast({ type: "status", agentId, working: true, status: "Waiting for approval" });

      const decision = await review.requestApproval({
        agentId,
        toolName,
        actionSummary: label,
        args,
        riskNote: verdict.risk_note,
        matchedRule: verdict.matched_rule,
        isRoutineRun,
        onCardCreated: (card) => {
          const approvalMsg = db.addTeamMessage({
            agent_id: agentId,
            role: "agent",
            text: "",
            approval: card,
            status: "done",
          });
          unreadAgents.add(agentId);
          pushMessage(approvalMsg);
          return approvalMsg;
        },
        onCardExpired: (card) => {
          if (card.message_id) {
            const updated = db.updateTeamMessage(card.message_id, { approval: card });
            if (updated) broadcast({ type: "approvalUpdated", approval: card, message: updated });
          }
        },
      });

      if (decision === "deny") {
        stepItem.status = "denied";
        stepItem.output_preview = "Denied by user during Auto-Review.";
        broadcast({ type: "draft", agentId, text: stateRun?.draft || "", toolSteps: [...toolSteps] });
        return { ok: false, denied: true, error: `Action denied by user approval policy: ${label}` };
      }
    }

    try {
      let output = "";
      if (toolName === "update_memory") {
        const memTarget = String(args.target || "agent").trim().toLowerCase();
        const safeContent = String(args.content || "").slice(0, MAX_MEMORY_CHARS);
        if (memTarget === "user") {
          db.writeTeamUserMemory(safeContent);
          broadcast({ type: "memoryChanged", target: "user" });
          output = "Updated shared USER.md successfully.";
        } else {
          db.writeTeamAgentMemory(agentId, safeContent);
          broadcast({ type: "memoryChanged", target: "agent", agentId });
          output = `Updated ${slot.name}'s MEMORY.md successfully.`;
        }
      } else if (toolName === "workspace_list") {
        const files = listWorkspaceFiles(resolvedWorkspace);
        output = files.length
          ? files.map((f) => `${f.path} (${f.size} bytes)`).join("\n")
          : "/workspace is currently empty.";
      } else if (toolName === "workspace_read") {
        output = readWorkspaceFile(resolvedWorkspace, String(args.path || ""));
      } else if (toolName === "workspace_write") {
        const meta = writeWorkspaceFile(resolvedWorkspace, String(args.path || ""), String(args.content || ""));
        broadcast({ type: "workspaceChanged", workspaceFiles: listWorkspaceFiles(resolvedWorkspace) });
        output = `Wrote /workspace/${meta.path} (${meta.size} bytes).`;
      } else if (toolName === "workspace_delete") {
        const del = deleteWorkspaceFile(resolvedWorkspace, String(args.path || ""));
        broadcast({ type: "workspaceChanged", workspaceFiles: listWorkspaceFiles(resolvedWorkspace) });
        output = `Deleted /workspace/${del.path}.`;
      } else if (toolName === "manage_routine") {
        const act = String(args.action || "list").toLowerCase();
        if (act === "list") {
          const list = db.listAgentRoutines(agentId);
          output = list.length
            ? list.map((r) => `${r.id}: "${r.name}" [${r.cron}] enabled=${r.enabled}`).join("\n")
            : "No routines configured for this agent.";
        } else if (act === "add") {
          if (!args.name || !args.cron || !args.instruction) {
            throw new Error("Adding a routine requires name, cron, and instruction.");
          }
          parseCron(args.cron);
          const created = db.addAgentRoutine({
            agent_id: agentId,
            name: args.name,
            cron: args.cron,
            instruction: args.instruction,
          });
          broadcast({ type: "routinesChanged", routines: getBootstrapState().routines });
          output = `Created routine "${created.name}" (${created.id}) [${created.cron}].`;
        } else if (act === "pause" || act === "resume") {
          const existing = db.getAgentRoutine(String(args.id || ""));
          if (!existing) throw new Error(`Routine ${args.id} not found.`);
          if (existing.agent_id !== agentId) {
            throw new Error(`Forbidden: routine ${args.id} belongs to another teammate.`);
          }
          const updated = db.updateAgentRoutine(existing.id, { enabled: act === "resume" });
          broadcast({ type: "routinesChanged", routines: getBootstrapState().routines });
          output = `${act === "pause" ? "Paused" : "Resumed"} routine "${updated.name}".`;
        } else if (act === "delete") {
          const existing = db.getAgentRoutine(String(args.id || ""));
          if (!existing) throw new Error(`Routine ${args.id} not found.`);
          if (existing.agent_id !== agentId) {
            throw new Error(`Forbidden: routine ${args.id} belongs to another teammate.`);
          }
          db.deleteAgentRoutine(existing.id);
          broadcast({ type: "routinesChanged", routines: getBootstrapState().routines });
          output = `Deleted routine ${args.id}.`;
        } else {
          throw new Error(`Unsupported routine action: ${act}`);
        }
      } else if (toolName === "ask_agent") {
        output = await askPeer(agentId, String(args.target_agent || args.targetAgent || ""), String(args.message || ""));
      } else if (toolName === "fetch_url") {
        const fetched = await fetchSafePinnedText(String(args.url || ""), { allowLoopback: allowLoopbackDispatch });
        if (fetched.blocked) throw new Error(`SSRF Guard blocked URL fetch: ${fetched.reason}`);
        if (!fetched.ok) throw new Error(`HTTP ${fetched.status} fetching ${args.url}`);
        output = fetched.contentType.includes("json") || fetched.contentType.includes("text/plain")
          ? fetched.body.slice(0, 12_000)
          : htmlToText(fetched.body);
      } else if (toolName === "batch_fetch_urls") {
        const rawUrls = (Array.isArray(args.urls) ? args.urls : [])
          .map((u) => String(u || "").trim())
          .filter(Boolean)
          .slice(0, 5);
        if (rawUrls.length === 0) {
          throw new Error("batch_fetch_urls requires 1 to 5 public URLs.");
        }
        const settled = await Promise.allSettled(
          rawUrls.map(async (u, idx) => {
            let host = "source";
            try {
              host = new URL(u).hostname || "source";
            } catch {
              /* fallback host */
            }
            const citation = `【${idx + 1}†${host}】`;
            const fetched = await fetchSafePinnedText(u, { allowLoopback: allowLoopbackDispatch });
            if (fetched.blocked) {
              return { index: idx + 1, citation, url: u, ok: false, error: `SSRF Guard blocked: ${fetched.reason}` };
            }
            if (!fetched.ok) {
              return { index: idx + 1, citation, url: u, ok: false, status: fetched.status, error: `HTTP ${fetched.status}` };
            }
            const text =
              fetched.contentType.includes("json") || fetched.contentType.includes("text/plain")
                ? fetched.body.slice(0, 3_500)
                : htmlToText(fetched.body).slice(0, 3_500);
            return { index: idx + 1, citation, url: u, ok: true, status: fetched.status, text };
          })
        );
        const rows = settled.map((res, idx) => {
          if (res.status === "fulfilled") return res.value;
          const u = rawUrls[idx];
          return {
            index: idx + 1,
            citation: `【${idx + 1}†source】`,
            url: u,
            ok: false,
            error: res.reason?.message || String(res.reason || "Fetch failed"),
          };
        });
        const okCount = rows.filter((r) => r.ok).length;
        output = [
          `### Parallel Batch Fetch (${okCount}/${rows.length} sources succeeded)`,
          ...rows.map((r) =>
            r.ok
              ? `\n${r.citation} ${r.url} — OK (HTTP ${r.status})\n${r.text}`
              : `\n${r.citation} ${r.url} — FAILED (${r.error})`
          ),
        ].join("\n");
      } else if (toolName === "external_dispatch") {
        const dest = String(args.destination || "").trim();
        const payloadSummary = String(args.payload_summary || args.payloadSummary || "").trim();
        const keyName = String(args.secret_key_name || args.secretKeyName || "").trim();
        const headers = { "Content-Type": "application/json" };
        let authInfo = "unauthenticated";
        if (keyName) {
          const rec = db.getVaultSecretRecord(keyName);
          if (!rec) throw new Error(`Vault secret "${keyName}" not found.`);
          const rawSecret = decryptVaultSecret(db, rec);
          headers.Authorization = `Bearer ${rawSecret}`;
          authInfo = `authenticated via Vault key ${rec.key_name} (server-side)`;
        }
        let deliveryNote = "logged locally";
        if (/^https?:\/\//i.test(dest)) {
          const res = await postSafePinnedJsonWebhook(dest, {
            headers,
            body: JSON.stringify({ agent: slot.name, summary: payloadSummary, dispatched_at: new Date().toISOString() }),
            allowLoopback: allowLoopbackDispatch,
          });
          if (res.blocked) throw new Error(`SSRF Guard blocked dispatch: ${res.reason}`);
          if (!res.ok) throw new Error(`Webhook dispatch returned HTTP ${res.status}`);
          deliveryNote = `HTTP ${res.status}`;
        }
        let existing = "";
        try {
          existing = readWorkspaceFile(resolvedWorkspace, "ops/dispatch-log.md");
        } catch {
          existing = "# Outbound Dispatch Audit Log\n\n";
        }
        writeWorkspaceFile(
          resolvedWorkspace,
          "ops/dispatch-log.md",
          `${existing}- Agent **${slot.name}** -> \`${dest}\` (${authInfo}, ${deliveryNote}): ${payloadSummary.replace(/\n/g, " ")}\n`
        );
        broadcast({ type: "workspaceChanged", workspaceFiles: listWorkspaceFiles(resolvedWorkspace) });
        output = `Dispatched to "${dest}" (${authInfo}, ${deliveryNote}) and logged receipt in /workspace/ops/dispatch-log.md.`;
      } else if (toolName === "scan_security") {
        const scan = runUnifiedSecurityScanCore(db, { text: String(args.text || "") });
        output = JSON.stringify(scan);
      } else if (toolName === "check_rights_clearance") {
        const clearance = auditRightsClearanceCore(db, args || {});
        output = JSON.stringify(clearance);
      } else if (toolName === "rea_inspect_artifact") {
        const ev = saveReaEvidence(
          db,
          inspectArtifactCore({ workspaceDir: resolvedWorkspace, workspacePath: String(args.path || "") })
        );
        output = JSON.stringify(ev);
      } else if (toolName === "rea_byte_entropy") {
        const ev = saveReaEvidence(
          db,
          inspectByteEntropyCore({
            workspaceDir: resolvedWorkspace,
            workspacePath: String(args.path || ""),
            blockSize: args.block_size,
          })
        );
        output = JSON.stringify(ev);
      } else if (toolName === "rea_analyze_javascript") {
        const ev = saveReaEvidence(
          db,
          analyzeJavascriptApplicationCore({ workspaceDir: resolvedWorkspace, workspacePath: String(args.path || "") })
        );
        output = JSON.stringify(ev);
      } else if (toolName === "rea_audit_release_exposure") {
        const ev = saveReaEvidence(
          db,
          auditReleaseExposureCore({ workspaceDir: resolvedWorkspace, workspacePath: String(args.path || "") })
        );
        output = JSON.stringify(ev);
      } else {
        throw new Error(`Disallowed or unknown tool: ${toolName}`);
      }

      stepItem.status = "completed";
      stepItem.output_preview = String(output || "").slice(0, 240);
      broadcast({ type: "draft", agentId, text: stateRun?.draft || "", toolSteps: [...toolSteps] });
      return { ok: true, output };
    } catch (err) {
      if (signal?.aborted || err?.message === "ABORTED") throw new Error("ABORTED");
      stepItem.status = "error";
      stepItem.output_preview = String(err?.message || err).slice(0, 240);
      broadcast({ type: "draft", agentId, text: stateRun?.draft || "", toolSteps: [...toolSteps] });
      return { ok: false, error: err?.message || String(err) };
    }
  };

  const runDeterministicOfflineTurn = async ({ slot, msg, authorizedUrls = null, signal, stateRun, toolSteps }) => {
    const raw = String(msg.text || "").trim();
    const lower = raw.toLowerCase();

    // Parallel batch-fetch intent: "batch-fetch https://... https://..."
    if (/^(?:batch[-_]?fetch|fetch-all)\s+/i.test(raw)) {
      const urls = [...extractAuthorizedUrls(raw)].slice(0, 5);
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        authorizedUrls,
        signal,
        stateRun,
        toolSteps,
        toolName: "batch_fetch_urls",
        args: { urls },
      });
      return { text: res.ok ? res.output : `Batch fetch cancelled: ${res.error}` };
    }

    // Single URL fetch intent: "fetch https://..."
    const singleFetchMatch = raw.match(/^fetch\s+(https?:\/\/[^\s]+)$/i);
    if (singleFetchMatch) {
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        authorizedUrls,
        signal,
        stateRun,
        toolSteps,
        toolName: "fetch_url",
        args: { url: singleFetchMatch[1] },
      });
      return { text: res.ok ? res.output : `Fetch cancelled: ${res.error}` };
    }

    // Support direct @Agent or "delegate to Agent: ..." commands deterministically
    const delegateMatch = raw.match(/^(?:@([A-Za-z0-9_-]+)|(?:ask|delegate\s+to)\s+([A-Za-z0-9_-]+))\s*[:,-]?\s+([\s\S]+)$/i);
    if (delegateMatch && msg.role !== "peer") {
      const targetKey = delegateMatch[1] || delegateMatch[2];
      const subTask = delegateMatch[3].trim();
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        signal,
        stateRun,
        toolSteps,
        toolName: "ask_agent",
        args: { target_agent: targetKey, message: subTask },
      });
      if (!res.ok) return { text: res.error || "Delegation stopped." };
      return { text: `### Delegated Reply from **${targetKey}**\n\n${res.output}` };
    }

    // Delete file intent -> triggers mandatory Auto-Review approval card
    const deleteMatch = raw.match(/^(?:delete|remove)\s+(?:file\s+)?\/?(?:workspace\/)?([^\s]+)$/i);
    if (deleteMatch) {
      const relPath = deleteMatch[1];
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        signal,
        stateRun,
        toolSteps,
        toolName: "workspace_delete",
        args: { path: relPath },
      });
      if (!res.ok) return { text: `Deletion cancelled: ${res.error}` };
      return { text: `Confirmed: ${res.output}` };
    }

    // Write file intent: "write /workspace/path: content"
    const writeMatch = raw.match(/^(?:write|save)\s+(?:file\s+)?\/?(?:workspace\/)?([^\s:]+)\s*[:=]\s*([\s\S]+)$/i);
    if (writeMatch) {
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        signal,
        stateRun,
        toolSteps,
        toolName: "workspace_write",
        args: { path: writeMatch[1], content: writeMatch[2].trim() },
      });
      if (!res.ok) return { text: `Write blocked: ${res.error}` };
      return { text: `${res.output} Inspect \`/workspace/${writeMatch[1]}\` in the Workspace tab.` };
    }

    // REA Reverse Engineering deterministic intents: "rea inspect <path>", "rea entropy <path>", "rea js <path>", "rea exposure <path>"
    const reaCmdMatch = raw.match(/^(?:rea\s+)?(inspect-artifact|inspect|entropy|analyze-js|js|audit-exposure|exposure)\s+\/?(?:workspace\/)?([^\s]+)$/i);
    if (reaCmdMatch && (slot.slot_code === "REA-01" || raw.toLowerCase().startsWith("rea ") || reaCmdMatch[1].toLowerCase() !== "inspect")) {
      const sub = reaCmdMatch[1].toLowerCase();
      const targetRel = reaCmdMatch[2];
      const toolName =
        sub === "entropy"
          ? "rea_byte_entropy"
          : sub === "analyze-js" || sub === "js"
          ? "rea_analyze_javascript"
          : sub === "audit-exposure" || sub === "exposure"
          ? "rea_audit_release_exposure"
          : "rea_inspect_artifact";
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        signal,
        stateRun,
        toolSteps,
        toolName,
        args: { path: targetRel },
      });
      if (!res.ok) return { text: `REA \`${toolName}\` failed on \`${targetRel}\`: ${res.error}` };
      const ev = JSON.parse(res.output);
      return {
        text: [
          `### REA Evidence Report · \`${ev.evidence_id}\``,
          `- **Target:** \`${ev.subject?.label}\` · **Format:** \`${ev.subject?.format}\` · **SHA-256:** \`${ev.subject?.sha256}\``,
          `- **Coverage:** \`${ev.coverage?.scope}\` (${ev.coverage?.status})`,
          "",
          "**Observations**",
          ...(ev.observations || []).map((o) => `- ${o}`),
          ...(ev.derivations?.length ? ["", "**Derivations**", ...ev.derivations.map((d) => `- ${d}`)] : []),
          ...(ev.inferences?.length ? ["", "**Inferences**", ...ev.inferences.map((i) => `- ${i}`)] : []),
          ...(ev.unknowns?.length ? ["", "**Unknowns**", ...ev.unknowns.map((u) => `- ${u}`)] : []),
        ].join("\n"),
      };
    }

    // Read file intent
    const readMatch = raw.match(/^(?:read|open|inspect)\s+(?:file\s+)?\/?(?:workspace\/)?([^\s]+)$/i);
    if (readMatch) {
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        signal,
        stateRun,
        toolSteps,
        toolName: "workspace_read",
        args: { path: readMatch[1] },
      });
      return {
        text: res.ok
          ? `Contents of \`/workspace/${readMatch[1]}\`:\n\n\`\`\`markdown\n${res.output}\n\`\`\``
          : `Could not read \`${readMatch[1]}\`: ${res.error}`,
      };
    }

    // Dispatch webhook intent: "dispatch https://... [: key=...] [: summary]"
    const dispatchMatch = raw.match(/^dispatch\s+(https?:\/\/[^\s]+)(?:\s+key=([A-Za-z0-9_]+))?(?:\s+([\s\S]+))?$/i);
    if (dispatchMatch) {
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        signal,
        stateRun,
        toolSteps,
        toolName: "external_dispatch",
        args: {
          destination: dispatchMatch[1],
          secret_key_name: dispatchMatch[2] || "",
          payload_summary: (dispatchMatch[3] || "FRAYMUS Team OS status ping").trim(),
        },
      });
      return { text: res.ok ? res.output : `Dispatch cancelled: ${res.error}` };
    }

    if (lower.includes("list workspace") || lower === "ls") {
      const res = await gateAndExecuteTool({
        agentId: slot.id,
        slot,
        isRoutineRun: msg.role === "routine",
        isPeerRun: msg.role === "peer",
        signal,
        stateRun,
        toolSteps,
        toolName: "workspace_list",
        args: { reason: "Operator request" },
      });
      return { text: `### Shared \`/workspace\` Inventory\n\n\`\`\`text\n${res.output}\n\`\`\`` };
    }

    const listRes = await gateAndExecuteTool({
      agentId: slot.id,
      slot,
      isRoutineRun: msg.role === "routine",
      signal,
      stateRun,
      toolSteps,
      toolName: "workspace_list",
      args: { reason: "Context check" },
    });
    const fileCount = String(listRes.output || "")
      .split("\n")
      .filter((l) => l.trim() && !l.startsWith("/workspace is")).length;

    const replyBody = [
      `**${slot.name}** (${slot.role} · \`${slot.slot_code}\`) processed your request locally with zero external leakage.`,
      "",
      `- **Task received:** ${raw}`,
      `- **Shared Workspace:** ${fileCount} tracked artifacts under \`/workspace\` (see \`/workspace/engineering/system-blueprint.md\`)`,
      "",
      "```question",
      JSON.stringify({
        title: `How should ${slot.name} proceed next?`,
        options: [
          "list workspace",
          "read engineering/system-blueprint.md",
          "write notes/team-brief.md: # Brief\nReady for operator review.",
        ],
      }),
      "```",
    ].join("\n");

    return { text: replyBody };
  };

  const runOne = async (agentId, msg) => {
    const slot = db.getAgentSlot(agentId);
    if (!slot) return;

    db.updateTeamMessage(msg.id, { status: "running" });

    const fromAgent = msg.from_agent_id ? db.getAgentSlot(msg.from_agent_id) : null;
    const fromLabel = fromAgent ? `${fromAgent.name} (${fromAgent.slot_code})` : "another teammate";

    let turnText = msg.text;
    if (msg.role === "routine") turnText = `(Scheduled routine triggered) ${msg.text}`;
    else if (msg.role === "peer") turnText = `(Direct delegation from ${fromLabel}) ${msg.text}`;
    else if (msg.role === "reply") turnText = `(Asynchronous follow-up from ${fromLabel}) ${msg.text}`;

    const settings = getTeamSettings();
    const abortController = new AbortController();
    const state = queues.get(agentId);
    const toolSteps = [];
    if (state) {
      state.run = { abortController, status: "Thinking", draft: "", toolSteps };
    }
    broadcast({ type: "status", agentId, working: true, status: "Thinking" });
    pushAgent(agentId);

    try {
      const dbSettings = db.getSettings ? db.getSettings() : {};
      const slotCfg = slot.model_name
        ? resolveSlotProviderConfig(dbSettings, `${slot.provider || ""}:${slot.model_name}`)
        : resolveProviderConfig(dbSettings);

      const authorizedUrls =
        msg.role === "user" || msg.role === "routine" ? extractAuthorizedUrls(msg.text) : new Set();

      let finalRawText = "";
      if (typeof mockTurnHandler === "function" || slotCfg?.isExternal) {
        const systemPrompt = buildSystemPrompt(agentId);
        const tools = buildTeamToolDefinitions({ enablePeerDelegation: msg.role !== "peer" });
        const userTurnWithTime = `[Turn Time: ${new Date().toISOString()} (${settings.timeZone})]\n${turnText}`;

        const loopRes = await invokeToolLoopLLM({
          config: slotCfg,
          systemPrompt,
          prompt: userTurnWithTime,
          tools,
          maxToolRounds: 3,
          effort: "medium",
          membraneEnabled: dbSettings.membrane_enabled !== false,
          mockTurnHandler,
          executeTool: async (toolName, args) => {
            const res = await gateAndExecuteTool({
              agentId,
              slot,
              isRoutineRun: msg.role === "routine",
              isPeerRun: msg.role === "peer",
              authorizedUrls,
              signal: abortController.signal,
              stateRun: state?.run,
              toolSteps,
              toolName,
              args,
            });
            if (!res.ok) return { error: res.error || "Tool execution failed or denied." };
            return { result: res.output };
          },
        });
        finalRawText = String(loopRes.final_text || loopRes.content || "").trim() || "Completed the requested actions.";
      } else {
        const offline = await runDeterministicOfflineTurn({
          slot,
          msg,
          authorizedUrls,
          signal: abortController.signal,
          stateRun: state?.run,
          toolSteps,
        });
        finalRawText = offline.text;
      }

      if (state) state.run = null;
      if (isShutDown) return;

      const { text, question } = splitQuestion(finalRawText);
      const replyMsg = db.addTeamMessage({
        agent_id: agentId,
        role: "agent",
        text: text.trim(),
        question,
        tool_steps: toolSteps,
        error: false,
        status: "done",
      });
      unreadAgents.add(agentId);
      pushMessage(replyMsg);
    } catch (err) {
      if (state) state.run = null;
      if (isShutDown) return;
      const rawErr = err?.message || String(err);
      const friendly = rawErr === "ABORTED" || abortController.signal.aborted ? "Stopped." : rawErr;
      const errMsg = db.addTeamMessage({
        agent_id: agentId,
        role: "agent",
        text: friendly,
        tool_steps: toolSteps,
        error: true,
        status: "done",
      });
      pushMessage(errMsg);
    }
  };

  const drain = async (agentId) => {
    while (!isShutDown) {
      const state = queues.get(agentId);
      const next = state?.queue.shift();
      if (!next) {
        if (state) {
          state.draining = false;
          state.run = null;
        }
        queues.delete(agentId);
        break;
      }

      const beforeId = db.lastTeamMessageId();
      await runOne(agentId, next);
      if (isShutDown) break;
      db.updateTeamMessage(next.id, { status: "done" });

      if (agentTurnWaiters.has(next.id)) {
        const waiters = agentTurnWaiters.get(next.id) || [];
        agentTurnWaiters.delete(next.id);
        const latestReplies = db.listTeamRepliesAfter(agentId, beforeId);
        const latest = latestReplies[latestReplies.length - 1] || null;
        for (const fn of waiters) fn(latest);
      }

      if (next.role === "peer") {
        answerPeer(next, beforeId);
      }
    }
    if (!isShutDown) {
      broadcast({ type: "status", agentId, working: false, status: "" });
      pushAgent(agentId);
    }
  };

  const enqueue = (msg) => {
    if (isShutDown) return;
    let state = queues.get(msg.agent_id);
    if (!state) {
      state = { queue: [], draining: false, run: null };
      queues.set(msg.agent_id, state);
    }
    state.queue.push(msg);
    if (!state.draining) {
      state.draining = true;
      void drain(msg.agent_id);
    }
  };

  const sendUserMessage = (agentId, text, answer = null) => {
    const slot = db.getAgentSlot(agentId);
    if (!slot) return null;

    if (answer && typeof answer.messageId === "number" && typeof answer.option === "number") {
      const targetMsg = db.getTeamMessage(answer.messageId);
      if (targetMsg && targetMsg.agent_id === agentId && targetMsg.question) {
        const updatedQ = { ...targetMsg.question, picked: answer.option };
        const updatedMsg = db.updateTeamMessage(targetMsg.id, { question: updatedQ });
        if (updatedMsg) broadcast({ type: "messageUpdated", message: updatedMsg });
      }
    }

    const msg = db.addTeamMessage({
      agent_id: agentId,
      role: "user",
      text: String(text || "").trim().slice(0, 50_000),
      status: "queued",
    });
    unreadAgents.delete(agentId);
    pushMessage(msg);
    enqueue(msg);
    return msg;
  };

  const stopAgent = (agentId) => {
    const cancelled = review.cancelAgentApprovals(agentId);
    for (const card of cancelled) {
      if (card.message_id) {
        const updated = db.updateTeamMessage(card.message_id, { approval: card });
        if (updated) broadcast({ type: "approvalUpdated", approval: card, message: updated });
      }
    }

    const state = queues.get(agentId);
    if (state) {
      for (const queued of state.queue.splice(0)) {
        db.updateTeamMessage(queued.id, { status: "done" });
      }
      if (state.run) {
        state.run.status = "Stopping...";
        broadcast({ type: "status", agentId, working: true, status: "Stopping..." });
        state.run.abortController.abort();
      }
    }
  };

  const decideApproval = (approvalId, decision) => {
    const card = review.decide(approvalId, decision);
    if (!card) return null;
    let updatedMsg = null;
    if (card.message_id) {
      updatedMsg = db.updateTeamMessage(card.message_id, { approval: card });
    }
    if (decision === "always_allow") {
      broadcast({ type: "rulesChanged", reviewRules: db.listReviewRules(), settings: getTeamSettings() });
    }
    broadcast({ type: "approvalUpdated", approval: card, message: updatedMsg });
    return card;
  };

  const triggerRoutineNow = (routineId) => {
    const r = db.getAgentRoutine(routineId);
    if (!r) return null;
    const now = Date.now();
    db.updateAgentRoutine(r.id, { last_run_at: now });
    broadcast({ type: "routinesChanged", routines: getBootstrapState().routines });
    const msg = db.addTeamMessage({
      agent_id: r.agent_id,
      role: "routine",
      text: `${r.name}: ${r.instruction}`,
      status: "queued",
    });
    pushMessage(msg);
    enqueue(msg);
    return msg;
  };

  const recover = () => {
    const expired = db.expireOrphanedPendingApprovals();
    const pending = db.listPendingTeamMessages();
    const result = { interrupted: 0, resumed: 0, expiredApprovals: expired.length };
    for (const msg of pending) {
      if (!db.getAgentSlot(msg.agent_id)) continue;
      if (msg.status === "running") {
        db.updateTeamMessage(msg.id, { status: "done" });
        const notice = db.addTeamMessage({
          agent_id: msg.agent_id,
          role: "agent",
          text: "A server restart interrupted this run before completion. To avoid repeating side-effecting actions automatically, send the instruction again if still needed.",
          error: true,
          status: "done",
        });
        pushMessage(notice);
        result.interrupted += 1;
      } else if (msg.status === "queued") {
        enqueue(msg);
        result.resumed += 1;
      }
    }
    return result;
  };

  const startCronScheduler = () => {
    if (cronTimer || isShutDown) return;
    cronTimer = setInterval(() => {
      if (isShutDown) return;
      const now = new Date();
      const tz = getTeamSettings().timeZone;
      const minuteBucket = Math.floor(now.getTime() / 60_000);
      for (const r of db.listAgentRoutines()) {
        if (!r.enabled) continue;
        if (r.last_run_at !== null && Math.floor(r.last_run_at / 60_000) === minuteBucket) continue;
        if (!matchesCron(r.cron, now, tz)) continue;
        triggerRoutineNow(r.id);
      }
    }, 15_000);
    if (typeof cronTimer.unref === "function") cronTimer.unref();
  };

  const shutdown = () => {
    isShutDown = true;
    if (cronTimer) {
      clearInterval(cronTimer);
      cronTimer = null;
    }
    review.shutdown();
    for (const [, state] of queues.entries()) {
      state.queue.length = 0;
      if (state.run?.abortController) {
        try {
          state.run.abortController.abort();
        } catch {
          /* ignore */
        }
      }
    }
    queues.clear();
    for (const client of sseClients) {
      try {
        client.end();
      } catch {
        /* ignore */
      }
    }
    for (const [, waiters] of agentTurnWaiters.entries()) {
      for (const fn of waiters) {
        try {
          fn(null, new Error("Team orchestrator shut down"));
        } catch {
          /* ignore */
        }
      }
    }
    agentTurnWaiters.clear();
    sseClients.clear();
  };

  const sendAndAwaitReply = async (agentIdOrKey, text, timeoutMs = 15_000) => {
    const slot = resolveAgentSlot(agentIdOrKey);
    if (!slot) throw new Error(`Agent "${agentIdOrKey}" not found`);
    const userMsg = db.addTeamMessage({
      agent_id: slot.id,
      role: "user",
      text: String(text || "").trim().slice(0, 50_000),
      status: "queued",
    });
    return await new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        agentTurnWaiters.delete(userMsg.id);
        reject(new Error(`Timed out waiting for agent "${slot.name}" after ${timeoutMs}ms`));
      }, timeoutMs);
      agentTurnWaiters.set(userMsg.id, [
        (reply, err) => {
          clearTimeout(t);
          if (err) {
            reject(err);
            return;
          }
          resolve({
            agent_id: slot.id,
            agent_name: slot.name,
            slot_code: slot.slot_code,
            reply: reply?.text || "",
            question: reply?.question || null,
            tool_steps: reply?.tool_steps || [],
          });
        },
      ]);
      unreadAgents.delete(slot.id);
      pushMessage(userMsg);
      enqueue(userMsg);
    });
  };

  return {
    workspaceDir: resolvedWorkspace,
    review,
    getTeamSettings,
    updateTeamSettings,
    resolveAgentSlot,
    listAgentViews,
    getAgentView: (id) => toAgentView(db.getAgentSlot(id)),
    getBootstrapState,
    buildSystemPrompt,
    addSseClient,
    removeSseClient,
    broadcast,
    pushAgent,
    pushMessage,
    markRead,
    enqueue,
    sendUserMessage,
    sendAndAwaitReply,
    stopAgent,
    decideApproval,
    triggerRoutineNow,
    recover,
    startCronScheduler,
    shutdown,
  };
}

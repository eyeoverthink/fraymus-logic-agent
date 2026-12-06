// FRAYMUS v9.4.0 — Modular Team OS Router (/api/team/*)
// Handles multi-agent SSE stream, P2P messages, two-tier memory, sandboxed /workspace CRUD,
// timezone cron routines, Auto-Review rules/approvals, and AES-256-GCM encrypted Vault.

import { describeCron, parseCron } from "../team/cron.js";
import {
  canonicalVaultKeyName,
  deleteWorkspaceFile,
  encryptVaultSecret,
  listWorkspaceFiles,
  readWorkspaceFile,
  writeWorkspaceFile,
} from "../team/workspace.js";
import { issueSseTicket, readJsonBody, sendJson } from "./shared.js";

export async function handleTeamRoutes(req, res, { db, teamOrchestrator, sseTicketStore, urlObj, pathname, method }) {
  if (!pathname.startsWith("/api/team")) return false;
  if (!teamOrchestrator) {
    sendJson(res, 503, { error: "Team orchestrator unavailable" });
    return true;
  }

  // Bootstrap Team OS state
  if (method === "GET" && pathname === "/api/team/state") {
    sendJson(res, 200, teamOrchestrator.getBootstrapState());
    return true;
  }

  // Issue short-lived single-use SSE ticket (keeps master FRAYMUS_ACCESS_KEY out of URLs/logs)
  if (method === "POST" && pathname === "/api/team/events/ticket") {
    const issued = sseTicketStore ? sseTicketStore.issue() : issueSseTicket();
    sendJson(res, 200, { ok: true, ...issued });
    return true;
  }

  // Unified real-time SSE stream (capped at MAX_SSE_CLIENTS to prevent connection exhaustion)
  if (method === "GET" && pathname === "/api/team/events") {
    if (!teamOrchestrator.addSseClient(res)) {
      sendJson(res, 429, { error: "Too many concurrent SSE connections" });
      return true;
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);

    const heartbeat = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(heartbeat);
        teamOrchestrator.removeSseClient?.(res);
      }
    }, 20_000);
    if (typeof heartbeat.unref === "function") heartbeat.unref();

    req.on("close", () => {
      clearInterval(heartbeat);
      teamOrchestrator.removeSseClient?.(res);
    });
    return true;
  }

  // Team Settings (userName, timeZone, autoReviewEnabled)
  if (method === "PATCH" && pathname === "/api/team/settings") {
    const body = await readJsonBody(req);
    sendJson(res, 200, teamOrchestrator.updateTeamSettings(body || {}));
    return true;
  }

  // User Memory (USER.md)
  if (method === "GET" && pathname === "/api/team/user-memory") {
    sendJson(res, 200, { content: db.readTeamUserMemory() });
    return true;
  }
  if (method === "PUT" && pathname === "/api/team/user-memory") {
    const body = await readJsonBody(req);
    const content = typeof body?.content === "string" ? body.content.slice(0, 16_000) : "";
    db.writeTeamUserMemory(content);
    teamOrchestrator.broadcast({ type: "memoryChanged", target: "user" });
    sendJson(res, 200, { ok: true, content });
    return true;
  }

  // Agent conversation, read state, stop & per-agent MEMORY.md
  const agentMsgMatch = pathname.match(/^\/api\/team\/agents\/([^/]+)\/messages$/);
  if (agentMsgMatch) {
    const agentId = decodeURIComponent(agentMsgMatch[1]);
    const slot = db.getAgentSlot(agentId);
    if (!slot) {
      sendJson(res, 404, { error: "Agent not found" });
      return true;
    }
    if (method === "GET") {
      sendJson(res, 200, { items: db.listTeamMessages(agentId, 200) });
      return true;
    }
    if (method === "POST") {
      const body = await readJsonBody(req);
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      if (!text) {
        sendJson(res, 400, { error: "Message text is required" });
        return true;
      }
      const msg = teamOrchestrator.sendUserMessage(agentId, text, body?.answer || null);
      sendJson(res, 202, msg);
      return true;
    }
    if (method === "DELETE") {
      teamOrchestrator.stopAgent(agentId);
      db.clearTeamMessages(agentId);
      teamOrchestrator.pushAgent(agentId);
      sendJson(res, 200, { ok: true });
      return true;
    }
  }

  const agentReadMatch = pathname.match(/^\/api\/team\/agents\/([^/]+)\/read$/);
  if (method === "POST" && agentReadMatch) {
    const agentId = decodeURIComponent(agentReadMatch[1]);
    if (!db.getAgentSlot(agentId)) {
      sendJson(res, 404, { error: "Agent not found" });
      return true;
    }
    teamOrchestrator.markRead(agentId);
    sendJson(res, 200, { ok: true });
    return true;
  }

  const agentStopMatch = pathname.match(/^\/api\/team\/agents\/([^/]+)\/stop$/);
  if (method === "POST" && agentStopMatch) {
    const agentId = decodeURIComponent(agentStopMatch[1]);
    if (!db.getAgentSlot(agentId)) {
      sendJson(res, 404, { error: "Agent not found" });
      return true;
    }
    teamOrchestrator.stopAgent(agentId);
    sendJson(res, 200, { ok: true });
    return true;
  }

  const agentMemMatch = pathname.match(/^\/api\/team\/agents\/([^/]+)\/memory$/);
  if (agentMemMatch) {
    const agentId = decodeURIComponent(agentMemMatch[1]);
    const slot = db.getAgentSlot(agentId);
    if (!slot) {
      sendJson(res, 404, { error: "Agent not found" });
      return true;
    }
    if (method === "GET") {
      sendJson(res, 200, { content: db.readTeamAgentMemory(slot.id, slot.name, slot.system_prompt) });
      return true;
    }
    if (method === "PUT") {
      const body = await readJsonBody(req);
      const content = typeof body?.content === "string" ? body.content.slice(0, 16_000) : "";
      db.writeTeamAgentMemory(slot.id, content);
      teamOrchestrator.broadcast({ type: "memoryChanged", target: "agent", agentId: slot.id });
      sendJson(res, 200, { ok: true, content });
      return true;
    }
  }

  // Shared /workspace computer endpoints (path-jailed)
  if (method === "GET" && pathname === "/api/team/workspace") {
    sendJson(res, 200, { items: listWorkspaceFiles(teamOrchestrator.workspaceDir) });
    return true;
  }
  if (pathname === "/api/team/workspace/file") {
    if (method === "GET") {
      const relPath = String(urlObj.searchParams.get("path") || "");
      if (!relPath) {
        sendJson(res, 400, { error: "File path query parameter is required" });
        return true;
      }
      try {
        const content = readWorkspaceFile(teamOrchestrator.workspaceDir, relPath);
        sendJson(res, 200, { path: relPath, content });
      } catch (err) {
        sendJson(res, 404, { error: err?.message || "File not found" });
      }
      return true;
    }
    if (method === "PUT") {
      const body = await readJsonBody(req);
      if (typeof body?.path !== "string" || !body.path.trim() || typeof body?.content !== "string") {
        sendJson(res, 400, { error: "path and content are required" });
        return true;
      }
      try {
        const meta = writeWorkspaceFile(teamOrchestrator.workspaceDir, body.path, body.content);
        teamOrchestrator.broadcast({
          type: "workspaceChanged",
          workspaceFiles: listWorkspaceFiles(teamOrchestrator.workspaceDir),
        });
        sendJson(res, 200, meta);
      } catch (err) {
        sendJson(res, 400, { error: err?.message || "Workspace write failed" });
      }
      return true;
    }
    if (method === "DELETE") {
      const relPath = String(urlObj.searchParams.get("path") || "");
      if (!relPath) {
        sendJson(res, 400, { error: "File path query parameter is required" });
        return true;
      }
      try {
        const out = deleteWorkspaceFile(teamOrchestrator.workspaceDir, relPath);
        teamOrchestrator.broadcast({
          type: "workspaceChanged",
          workspaceFiles: listWorkspaceFiles(teamOrchestrator.workspaceDir),
        });
        sendJson(res, 200, out);
      } catch (err) {
        sendJson(res, 404, { error: err?.message || "Workspace delete failed" });
      }
      return true;
    }
  }

  // Cron Routines
  if (method === "GET" && pathname === "/api/team/routines") {
    const agentId = urlObj.searchParams.get("agentId") || undefined;
    sendJson(res, 200, {
      items: db.listAgentRoutines(agentId).map((r) => ({ ...r, description: describeCron(r.cron) })),
    });
    return true;
  }

  const agentRoutinePost = pathname.match(/^\/api\/team\/agents\/([^/]+)\/routines$/);
  if (method === "POST" && agentRoutinePost) {
    const agentId = decodeURIComponent(agentRoutinePost[1]);
    if (!db.getAgentSlot(agentId)) {
      sendJson(res, 404, { error: "Agent not found" });
      return true;
    }
    const body = await readJsonBody(req);
    const { name, cron, instruction } = body || {};
    if (!name || !cron || !instruction) {
      sendJson(res, 400, { error: "name, cron, and instruction are required" });
      return true;
    }
    try {
      parseCron(cron);
    } catch (err) {
      sendJson(res, 400, { error: err?.message || "Invalid cron expression" });
      return true;
    }
    const created = db.addAgentRoutine({ agent_id: agentId, name, cron, instruction });
    teamOrchestrator.broadcast({ type: "routinesChanged", routines: teamOrchestrator.getBootstrapState().routines });
    sendJson(res, 201, { ...created, description: describeCron(created.cron) });
    return true;
  }

  const routineRunMatch = pathname.match(/^\/api\/team\/routines\/([^/]+)\/run$/);
  if (method === "POST" && routineRunMatch) {
    const msg = teamOrchestrator.triggerRoutineNow(decodeURIComponent(routineRunMatch[1]));
    if (!msg) {
      sendJson(res, 404, { error: "Routine not found" });
      return true;
    }
    sendJson(res, 200, { ok: true, message: msg });
    return true;
  }

  const routineIdMatch = pathname.match(/^\/api\/team\/routines\/([^/]+)$/);
  if (routineIdMatch) {
    const id = decodeURIComponent(routineIdMatch[1]);
    if (method === "PATCH") {
      if (!db.getAgentRoutine(id)) {
        sendJson(res, 404, { error: "Routine not found" });
        return true;
      }
      const body = await readJsonBody(req);
      if (typeof body?.cron === "string") {
        try {
          parseCron(body.cron);
        } catch (err) {
          sendJson(res, 400, { error: err?.message || "Invalid cron expression" });
          return true;
        }
      }
      const updated = db.updateAgentRoutine(id, {
        ...(typeof body?.name === "string" ? { name: body.name } : {}),
        ...(typeof body?.cron === "string" ? { cron: body.cron } : {}),
        ...(typeof body?.instruction === "string" ? { instruction: body.instruction } : {}),
        ...(typeof body?.enabled === "boolean" ? { enabled: body.enabled } : {}),
      });
      teamOrchestrator.broadcast({ type: "routinesChanged", routines: teamOrchestrator.getBootstrapState().routines });
      sendJson(res, 200, { ...updated, description: describeCron(updated.cron) });
      return true;
    }
    if (method === "DELETE") {
      if (!db.deleteAgentRoutine(id)) {
        sendJson(res, 404, { error: "Routine not found" });
        return true;
      }
      teamOrchestrator.broadcast({ type: "routinesChanged", routines: teamOrchestrator.getBootstrapState().routines });
      sendJson(res, 200, { ok: true });
      return true;
    }
  }

  // Auto-Review Rules & Approvals
  if (pathname === "/api/team/rules") {
    if (method === "GET") {
      sendJson(res, 200, { items: db.listReviewRules() });
      return true;
    }
    if (method === "POST") {
      const body = await readJsonBody(req);
      const { kind, rule } = body || {};
      if ((kind !== "ask_first" && kind !== "allow_auto") || typeof rule !== "string" || !rule.trim()) {
        sendJson(res, 400, { error: 'Valid kind ("ask_first" or "allow_auto") and rule text are required' });
        return true;
      }
      const created = db.addReviewRule(kind, rule);
      teamOrchestrator.broadcast({
        type: "rulesChanged",
        reviewRules: db.listReviewRules(),
        settings: teamOrchestrator.getTeamSettings(),
      });
      sendJson(res, 201, created);
      return true;
    }
  }

  const ruleIdMatch = pathname.match(/^\/api\/team\/rules\/([^/]+)$/);
  if (method === "DELETE" && ruleIdMatch) {
    if (!db.deleteReviewRule(decodeURIComponent(ruleIdMatch[1]))) {
      sendJson(res, 404, { error: "Rule not found" });
      return true;
    }
    teamOrchestrator.broadcast({
      type: "rulesChanged",
      reviewRules: db.listReviewRules(),
      settings: teamOrchestrator.getTeamSettings(),
    });
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (method === "GET" && pathname === "/api/team/approvals") {
    const status = urlObj.searchParams.get("status") || undefined;
    sendJson(res, 200, { items: db.listAgentApprovals({ status }) });
    return true;
  }

  const approvalDecideMatch = pathname.match(/^\/api\/team\/approvals\/([^/]+)\/decide$/);
  if (method === "POST" && approvalDecideMatch) {
    const body = await readJsonBody(req);
    const decision = body?.decision;
    if (decision !== "allow_once" && decision !== "always_allow" && decision !== "deny") {
      sendJson(res, 400, { error: "Invalid decision (expected allow_once, always_allow, or deny)" });
      return true;
    }
    const card = teamOrchestrator.decideApproval(decodeURIComponent(approvalDecideMatch[1]), decision);
    if (!card) {
      sendJson(res, 404, { error: "Approval card is no longer pending" });
      return true;
    }
    sendJson(res, 200, card);
    return true;
  }

  // Write-only Encrypted Vault Secrets (AES-256-GCM at rest)
  if (pathname === "/api/team/vault") {
    if (method === "GET") {
      sendJson(res, 200, { items: db.listVaultSecretsPublic() });
      return true;
    }
    if (method === "POST") {
      const body = await readJsonBody(req);
      const { label, key_name, keyName, raw_value, rawValue } = body || {};
      const key = String(key_name || keyName || "").trim();
      const raw = String(raw_value || rawValue || "");
      const cleanKey = canonicalVaultKeyName(key);
      if (!label || !cleanKey || !raw) {
        sendJson(res, 400, { error: "label, key_name, and raw_value are required" });
        return true;
      }
      const sealed = encryptVaultSecret(db, raw, cleanKey);
      const pub = db.upsertVaultSecret({ label, key_name: cleanKey, ...sealed });
      teamOrchestrator.broadcast({ type: "vaultChanged", vaultSecrets: db.listVaultSecretsPublic() });
      sendJson(res, 201, pub);
      return true;
    }
  }

  const vaultIdMatch = pathname.match(/^\/api\/team\/vault\/([^/]+)$/);
  if (method === "DELETE" && vaultIdMatch) {
    if (!db.deleteVaultSecret(decodeURIComponent(vaultIdMatch[1]))) {
      sendJson(res, 404, { error: "Vault secret not found" });
      return true;
    }
    teamOrchestrator.broadcast({ type: "vaultChanged", vaultSecrets: db.listVaultSecretsPublic() });
    sendJson(res, 200, { ok: true });
    return true;
  }

  return false;
}

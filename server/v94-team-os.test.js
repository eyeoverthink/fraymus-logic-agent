import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./db.js";
import { createAppServer } from "./index.js";
import { auditRulesCacheStabilityCore } from "./media/promptCacheDoctor.js";
import { describeCron, matchesCron, parseCron } from "./team/cron.js";
import { createTeamOrchestrator, splitQuestion } from "./team/orchestrator.js";
import { AutoReviewEngine, verifyApprovalDecisionReceipt } from "./team/review.js";
import {
  decryptVaultSecret,
  encryptVaultSecret,
  resolveWorkspacePath,
  writeWorkspaceFile,
} from "./team/workspace.js";
import { TOOLS } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function makeTempEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v94-"));
  const dbPath = path.join(dir, "test.db");
  const mediaDir = path.join(dir, "media");
  const workspaceDir = path.join(dir, "workspace");
  fs.mkdirSync(mediaDir, { recursive: true });
  fs.mkdirSync(workspaceDir, { recursive: true });
  return { dir, dbPath, mediaDir, workspaceDir };
}

async function waitFor(fn, { timeoutMs = 4000, intervalMs = 25 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const val = await fn();
    if (val) return val;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`waitFor timed out after ${timeoutMs}ms`);
}

test("v9.4 Cron, Workspace Sandbox, AES-256-GCM Vault, Static-Prefix Cache & Auto-Review Policy", () => {
  const env = makeTempEnv();
  const db = createDatabase(env.dbPath);
  db.seedWorkspaceIfEmpty();

  try {
    // 1. Timezone-aware 5-field cron parsing, matching (weekday 7=Sun), and descriptions
    const grid = parseCron("0 9 * * 1-5");
    assert.equal(grid[0][0], true);
    assert.equal(grid[1][9], true);
    assert.equal(describeCron("0 */6 * * *"), "Every 6 hours");
    assert.throws(() => parseCron("0 25 * * *"));

    // Sunday morning check in America/Los_Angeles (weekday 7 maps to 0)
    const sunUtc = new Date("2026-12-06T17:00:00Z"); // 09:00 PST on Sunday
    assert.equal(matchesCron("0 9 * * 7", sunUtc, "America/Los_Angeles"), true);
    assert.equal(matchesCron("0 9 * * 1-5", sunUtc, "America/Los_Angeles"), false);

    // 2. Shared /workspace sandbox path-traversal blocking
    assert.throws(() => resolveWorkspacePath(env.workspaceDir, "../secret.txt"));
    assert.throws(() => resolveWorkspacePath(env.workspaceDir, "/etc/passwd"));
    writeWorkspaceFile(env.workspaceDir, "research/v94-brief.md", "# Brief\nReady.");

    // 3. Encrypted Vault at rest: raw plaintext MUST NOT appear in DB column, public list, or export
    const rawToken = "eov_live_ultra_secret_token_98765";
    const sealed = encryptVaultSecret(db, rawToken);
    assert.equal(sealed.masked_hint, "••••••••8765");
    assert.equal(sealed.encrypted_value.includes(rawToken), false);
    db.upsertVaultSecret({ label: "Prod Hook", key_name: "PROD_HOOK", ...sealed });

    const pubList = db.listVaultSecretsPublic();
    assert.equal(pubList.length, 1);
    assert.equal(JSON.stringify(pubList).includes(rawToken), false);
    assert.equal(JSON.stringify(db.exportWorkspace()).includes(rawToken), false);
    const decrypted = decryptVaultSecret(db, db.getVaultSecretRecord("PROD_HOOK"));
    assert.equal(decrypted, rawToken);

    // 4. Static-Prefix Prompt Cache invariant: buildSystemPrompt has NO timestamps & no leaked secrets
    const orch = createTeamOrchestrator({ db, workspaceDir: env.workspaceDir });
    const lead = orch.listAgentViews()[0];
    const sysPrompt = orch.buildSystemPrompt(lead.id);
    assert.equal(sysPrompt.includes(rawToken), false);
    assert.ok(sysPrompt.includes("PROD_HOOK"));
    const cacheCheck = auditRulesCacheStabilityCore({ rules_text: sysPrompt });
    const hasDynamicDate = cacheCheck.issues.some(
      (i) => i.code === "DYNAMIC_TIMESTAMP" || i.code === "TURN_COUNTER"
    );
    assert.equal(hasDynamicDate, false, "Team system prompt must stay timestamp-free for prompt caching");
    orch.shutdown();

    // 5. Auto-Review precedence: irreversible gates always active, ask_first > allow_auto, overwrite detection
    const review = new AutoReviewEngine({ db, workspaceDir: env.workspaceDir });
    assert.equal(review.evaluateAction("workspace_delete", { path: "a.md" }, "Deleting: a.md").requires_approval, true);
    assert.equal(review.evaluateAction("external_dispatch", { destination: "https://x.test" }, "Dispatching").requires_approval, true);
    assert.equal(
      review.evaluateAction("workspace_write", { path: "ops/audit-log.md" }, "Editing: ops/audit-log.md").requires_approval,
      true
    );

    // Even when autoReviewEnabled is toggled off, irreversible gates stay protected
    db.setSetting("team_auto_review_enabled", false);
    assert.equal(review.evaluateAction("workspace_delete", { path: "a.md" }, "Deleting: a.md").requires_approval, true);
    db.setSetting("team_auto_review_enabled", true);

    // Split Question card parser
    const parsedQ = splitQuestion('Done!\n```question\n{"title":"Next?","options":["One","Two"]}\n```');
    assert.equal(parsedQ.text, "Done!");
    assert.deepEqual(parsedQ.question, { title: "Next?", options: ["One", "Two"] });
    review.shutdown();
  } finally {
    db.raw.close();
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test("v9.4 Crash Recovery, Interactive Approvals + Ed25519 Receipt, P2P Delegation + Deadlock/Timeout & 26-Tool MCP", async () => {
  const env = makeTempEnv();

  // Pre-seed crash state before server boots: 1 running message, 1 orphaned approval
  const preDb = createDatabase(env.dbPath);
  preDb.seedWorkspaceIfEmpty();
  const slots = preDb.listAgentSlots();
  const lead = slots.find((s) => s.slot_code === "Chandra-Arch-01") || slots[0];
  const partner = slots.find((s) => s.id !== lead.id);
  const crashedMsg = preDb.addTeamMessage({
    agent_id: lead.id,
    role: "user",
    text: "Run interrupted operation",
    status: "running",
  });
  const orphanMsg = preDb.addTeamMessage({
    agent_id: lead.id,
    role: "agent",
    text: "",
    approval: {
      id: "ap_orphan_1",
      agent_id: lead.id,
      tool_name: "workspace_delete",
      action_summary: "Deleting: stale.md",
      status: "pending",
      created_at: Date.now(),
    },
    status: "done",
  });
  preDb.upsertAgentApproval({
    id: "ap_orphan_1",
    agent_id: lead.id,
    message_id: orphanMsg.id,
    tool_name: "workspace_delete",
    action_summary: "Deleting: stale.md",
    status: "pending",
    created_at: Date.now(),
  });
  preDb.raw.close();

  // Start local webhook receiver to verify real SSRF-safe Vault-authenticated dispatch
  const webhookHits = [];
  const hookSrv = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      webhookHits.push({
        auth: req.headers.authorization || "",
        body: Buffer.concat(chunks).toString("utf8"),
      });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"received":true}');
    });
  });
  await new Promise((resolve) => hookSrv.listen(0, "127.0.0.1", resolve));
  const hookPort = hookSrv.address().port;

  const srv = createAppServer({
    dbPath: env.dbPath,
    mediaDir: env.mediaDir,
    workspaceDir: env.workspaceDir,
    distDir: path.join(env.dir, "missing"),
    startCron: false,
    allowLoopbackDispatch: true,
    peerWaitTimeoutMs: 120,
  });
  await new Promise((resolve) => srv.server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;
  const jsonHeaders = { "Content-Type": "application/json" };

  try {
    // 1. Verify boot recovery handled crashed running task safely + expired orphaned approval
    assert.equal(srv.db.getTeamMessage(crashedMsg.id).status, "done");
    const msgsAfterRecover = srv.db.listTeamMessages(lead.id, 50);
    assert.ok(msgsAfterRecover.some((m) => m.error && m.text.includes("server restart interrupted")));
    assert.equal(srv.db.getAgentApproval("ap_orphan_1").status, "expired");

    // 2. Verify /api/team/state + /api/health (9.4.0 / 26 tools)
    const state = await (await fetch(`${baseUrl}/api/team/state`)).json();
    assert.ok(state.agents.length >= 29);
    assert.ok(state.routines.length >= 2);
    assert.ok(state.reviewRules.length >= 3);

    // 3. P2P Delegation (@Partner) & shared workspace write
    writeWorkspaceFile(env.workspaceDir, "tmp/delete-me.md", "Delete target");
    const p2pPost = await fetch(`${baseUrl}/api/team/agents/${lead.id}/messages`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text: `@${partner.name} write notes/peer-output.md: Hello from peer` }),
    });
    assert.equal(p2pPost.status, 202);

    const peerReply = await waitFor(() => {
      const list = srv.db.listTeamMessages(lead.id, 50);
      return list.find((m) => m.role === "agent" && m.text.includes("Delegated Reply"));
    });
    assert.ok(peerReply.text.includes("Wrote /workspace/notes/peer-output.md"));

    // 4. Interactive Auto-Review Pause + Ed25519 Signed Decision -> Completes Deletion
    await fetch(`${baseUrl}/api/team/agents/${lead.id}/messages`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text: "delete tmp/delete-me.md" }),
    });

    const pendingApproval = await waitFor(() => {
      const list = srv.db.listAgentApprovals({ status: "pending", agentId: lead.id });
      return list.find((a) => a.tool_name === "workspace_delete");
    });

    const decideRes = await (
      await fetch(`${baseUrl}/api/team/approvals/${pendingApproval.id}/decide`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ decision: "allow_once" }),
      })
    ).json();
    assert.equal(decideRes.status, "allowed");
    assert.equal(verifyApprovalDecisionReceipt(decideRes.receipt), true);

    const delDone = await waitFor(() => {
      const list = srv.db.listTeamMessages(lead.id, 50);
      return list.find((m) => m.role === "agent" && m.text.includes("Deleted /workspace/tmp/delete-me.md"));
    });
    assert.ok(delDone);
    assert.equal(fs.existsSync(path.join(env.workspaceDir, "tmp/delete-me.md")), false);

    // 5. Encrypted Vault + Real SSRF-safe Pinned Dispatch Webhook + Auto-Review Approval
    const secretVal = "secret_hook_token_abc123";
    const vaultRes = await (
      await fetch(`${baseUrl}/api/team/vault`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ label: "Local Test Hook", key_name: "LOCAL_HOOK", raw_value: secretVal }),
      })
    ).json();
    assert.equal(vaultRes.key_name, "LOCAL_HOOK");
    assert.equal(JSON.stringify(vaultRes).includes(secretVal), false);

    await fetch(`${baseUrl}/api/team/agents/${lead.id}/messages`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text: `dispatch http://127.0.0.1:${hookPort}/hook key=LOCAL_HOOK Ping test` }),
    });
    const dispatchApproval = await waitFor(() => {
      const list = srv.db.listAgentApprovals({ status: "pending", agentId: lead.id });
      return list.find((a) => a.tool_name === "external_dispatch");
    });
    await fetch(`${baseUrl}/api/team/approvals/${dispatchApproval.id}/decide`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ decision: "allow_once" }),
    });
    await waitFor(() => webhookHits.length >= 1);
    assert.equal(webhookHits[0].auth, `Bearer ${secretVal}`);

    // 6. Piped Stdio 26-Tool MCP Check for new v9.4 tools
    assert.equal(TOOLS.length, 29);
    const mcpIn =
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "fraymus_manage_routine",
            arguments: { action: "add", agent_id: lead.id, name: "MCP Job", cron: "0 8 * * 1-5", instruction: "Status check" },
          },
        }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "fraymus_evaluate_auto_review",
            arguments: { tool_name: "workspace_delete", action_summary: "Delete test.md" },
          },
        }),
      ].join("\n") + "\n";

    const mcpOut = execFileSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
      input: mcpIn,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: env.dbPath },
    });
    const mcpLines = mcpOut.trim().split(/\r?\n/).map((l) => JSON.parse(l));
    assert.equal(mcpLines[0].result.serverInfo.version, "9.5.0");
    assert.equal(mcpLines[1].result.tools.length, 29);
    assert.equal(mcpLines[2].result.structuredContent.ok, true);
    assert.equal(mcpLines[3].result.structuredContent.requires_approval, true);
  } finally {
    await new Promise((resolve) => srv.server.close(resolve));
    await new Promise((resolve) => hookSrv.close(resolve));
    try { srv.db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

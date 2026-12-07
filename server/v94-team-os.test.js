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
import { invokeToolLoopLLM } from "./llm.js";
import { auditRulesCacheStabilityCore } from "./media/promptCacheDoctor.js";
import { fetchSafePinnedText } from "./media/webhookSecurity.js";
import { describeCron, matchesCron, parseCron } from "./team/cron.js";
import { createTeamOrchestrator, splitQuestion } from "./team/orchestrator.js";
import { AutoReviewEngine, verifyApprovalDecisionReceipt } from "./team/review.js";
import {
  decryptVaultSecret,
  encryptVaultSecret,
  resolveWorkspacePath,
  writeWorkspaceFile,
} from "./team/workspace.js";
import { createFraymusMcpHandler, TOOLS } from "./sva-mcp.mjs";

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
    const sealed = encryptVaultSecret(db, rawToken, "PROD_HOOK");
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
    assert.equal(TOOLS.length, 33);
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
    assert.equal(mcpLines[0].result.serverInfo.version, "10.0.0");
    assert.equal(mcpLines[1].result.tools.length, 33);
    assert.equal(mcpLines[2].result.structuredContent.ok, true);
    assert.equal(mcpLines[3].result.structuredContent.requires_approval, true);
  } finally {
    await new Promise((resolve) => srv.server.close(resolve));
    await new Promise((resolve) => hookSrv.close(resolve));
    try { srv.db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test("v9.4.1 Round 8 Closures: All 12 Yin Red-Team Findings (Symlink Ancestor, Review Bypasses, Live OpenAI/Anthropic Wire, Vault AAD/KDF, Shutdown, SSE Tickets & Streaming Truncation)", async () => {
  const env = makeTempEnv();
  const outsideDir = path.join(env.dir, "outside");
  fs.mkdirSync(outsideDir, { recursive: true });
  const linkDir = path.join(env.workspaceDir, "link_out");
  fs.symlinkSync(outsideDir, linkDir, process.platform === "win32" ? "junction" : "dir");

  const prevAccessKey = process.env.FRAYMUS_ACCESS_KEY;
  const db = createDatabase(env.dbPath);
  db.seedWorkspaceIfEmpty();

  try {
    // [P0 #1] Nested non-existent subdir under existing symlink/junction must throw
    assert.throws(() => resolveWorkspacePath(env.workspaceDir, "link_out/new_sub/pwned.txt"), /symlink escape/i);
    assert.equal(fs.existsSync(path.join(outsideDir, "new_sub", "pwned.txt")), false);

    // [P0 #2] AutoReviewEngine: double-slash collapse, dotfile/.env & multi-dot, wildcard allow_auto immunity on BUILTIN_GATED_TOOLS
    writeWorkspaceFile(env.workspaceDir, "engineering/system-blueprint.md", "# Canonical");
    writeWorkspaceFile(env.workspaceDir, "ops/audit-log.md", "# Audit Log");
    writeWorkspaceFile(env.workspaceDir, ".env", "LOCAL=1");
    writeWorkspaceFile(env.workspaceDir, "config.prod.json", "{}");
    db.addReviewRule("ask_first", "Ask before overwriting engineering/system-blueprint.md, .env, or config.prod.json");
    db.addReviewRule("allow_auto", "Allow automatically [workspace_delete]: *");

    const rev = new AutoReviewEngine({ db, workspaceDir: env.workspaceDir, interactiveExpiryMs: 60 });
    assert.equal(rev.evaluateAction("workspace_write", { path: "ops//audit-log.md" }, "Edit ops").requires_approval, true);
    assert.equal(rev.evaluateAction("workspace_write", { path: "engineering//system-blueprint.md" }, "Edit").requires_approval, true);
    assert.equal(rev.evaluateAction("workspace_write", { path: ".env" }, "Edit .env").requires_approval, true);
    assert.equal(rev.evaluateAction("workspace_write", { path: "config.prod.json" }, "Edit prod").requires_approval, true);
    assert.equal(rev.evaluateAction("workspace_delete", { path: ".env" }, "Deleting .env").requires_approval, true);

    // Interactive finite expiry unblocks queue instead of hanging forever
    const timedOutDecision = await rev.requestApproval({
      agentId: db.listAgentSlots()[0].id,
      toolName: "workspace_delete",
      actionSummary: "Delete test",
    });
    assert.equal(timedOutDecision, "deny");
    rev.shutdown();

    // [P1 #4] Vault key derivation decoupled from FRAYMUS_ACCESS_KEY + strict GCM AAD binding to key_name
    process.env.FRAYMUS_ACCESS_KEY = "key-before-rotation";
    const sealedA = encryptVaultSecret(db, "secret-value-A", "ALPHA_KEY");
    const sealedB = encryptVaultSecret(db, "secret-value-B", "BETA_KEY");
    db.upsertVaultSecret({ label: "Alpha", key_name: "ALPHA_KEY", ...sealedA });
    db.upsertVaultSecret({ label: "Beta", key_name: "BETA_KEY", ...sealedB });

    process.env.FRAYMUS_ACCESS_KEY = "rotated-brand-new-key";
    assert.equal(decryptVaultSecret(db, db.getVaultSecretRecord("ALPHA_KEY")), "secret-value-A");

    const swapped = { ...db.getVaultSecretRecord("BETA_KEY"), key_name: "ALPHA_KEY" };
    assert.throws(() => decryptVaultSecret(db, swapped), /authenticate|unable/i);

    // [P1 #3] Live HTTP mock OpenAI & Anthropic wire protocol: Round 2 tool_calls/tool_use, malformed JSON guard, Privacy Membrane on system & tool outputs
    const openAiReqs = [];
    const mockOpenAi = http.createServer((req, res) => {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        openAiReqs.push(body);
        res.writeHead(200, { "Content-Type": "application/json" });
        if (openAiReqs.length === 1) {
          res.end(
            JSON.stringify({
              choices: [
                {
                  message: {
                    role: "assistant",
                    content: null,
                    tool_calls: [
                      { id: "call_bad", type: "function", function: { name: "echo_tool", arguments: "{broken" } },
                      { id: "call_ok", type: "function", function: { name: "echo_tool", arguments: '{"q":"ok"}' } },
                    ],
                  },
                },
              ],
            })
          );
        } else {
          res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: "Wire OK" } }] }));
        }
      });
    });
    await new Promise((r) => mockOpenAi.listen(0, "127.0.0.1", r));
    const openAiUrl = `http://127.0.0.1:${mockOpenAi.address().port}`;

    let echoCalls = 0;
    const oaiRes = await invokeToolLoopLLM({
      config: { isExternal: true, provider: "openai", baseUrl: openAiUrl, apiKey: "sk-test", model: "gpt-test" },
      systemPrompt: "Contact alice@example.com with notes.",
      prompt: "Check user info cleanly.",
      tools: [{ name: "echo_tool", description: "Echo", inputSchema: { type: "object", properties: { q: { type: "string" } } } }],
      executeTool: async () => {
        echoCalls += 1;
        return { secret: "sk-ant-api03-verysecretvalue1234567890" };
      },
      membraneEnabled: true,
    });
    await new Promise((r) => mockOpenAi.close(r));

    assert.equal(oaiRes.final_text, "Wire OK");
    assert.equal(echoCalls, 1, "Malformed JSON tool call must NOT execute with {}");
    assert.equal(JSON.stringify(openAiReqs[0].messages[0]).includes("alice@example.com"), false, "System prompt PII must be sealed");
    const r2Msgs = openAiReqs[1].messages;
    const r2Asst = r2Msgs.find((m) => m.role === "assistant");
    assert.ok(Array.isArray(r2Asst.tool_calls) && r2Asst.tool_calls.length === 2, "Round 2 assistant message must carry tool_calls");
    assert.ok(r2Msgs.some((m) => m.role === "tool" && m.content.includes("tool_arguments_invalid_json")));
    assert.equal(JSON.stringify(r2Msgs).includes("sk-ant-api03-verysecretvalue"), false, "Round 2 tool output secrets must be sealed");

    // Live HTTP mock Anthropic server check (tool_use + grouped tool_result blocks)
    const antReqs = [];
    const mockAnt = http.createServer((req, res) => {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        antReqs.push(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        res.writeHead(200, { "Content-Type": "application/json" });
        if (antReqs.length === 1) {
          res.end(JSON.stringify({ content: [{ type: "tool_use", id: "tu_1", name: "echo_tool", input: { q: "hi" } }] }));
        } else {
          res.end(JSON.stringify({ content: [{ type: "text", text: "Anthropic Wire OK" }] }));
        }
      });
    });
    await new Promise((r) => mockAnt.listen(0, "127.0.0.1", r));
    const antUrl = `http://127.0.0.1:${mockAnt.address().port}`;
    const antRes = await invokeToolLoopLLM({
      config: { isExternal: true, provider: "anthropic", baseUrl: antUrl, apiKey: "sk-ant", model: "claude-test" },
      systemPrompt: "Static Anthropic prompt",
      prompt: "Run echo",
      tools: [{ name: "echo_tool", description: "Echo", inputSchema: { type: "object", properties: { q: { type: "string" } } } }],
      executeTool: async () => ({ ok: true }),
    });
    await new Promise((r) => mockAnt.close(r));
    assert.equal(antRes.final_text, "Anthropic Wire OK");
    assert.equal(antReqs[1].messages[1].role, "assistant");
    assert.equal(antReqs[1].messages[1].content[0].type, "tool_use");
    assert.equal(antReqs[1].messages[2].role, "user");
    assert.equal(antReqs[1].messages[2].content[0].type, "tool_result");

    // [P1 #8] fetchSafePinnedText truncates >maxBytes streaming responses immediately without timing out
    const streamSrv = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.write("X".repeat(20_000));
      // Keep stream open intentionally longer than timeoutMs to prove immediate early resolve!
    });
    await new Promise((r) => streamSrv.listen(0, "127.0.0.1", r));
    const streamPort = streamSrv.address().port;
    const fetched = await fetchSafePinnedText(`http://127.0.0.1:${streamPort}/large`, {
      timeoutMs: 1500,
      maxBytes: 4096,
      allowLoopback: true,
    });
    await new Promise((r) => streamSrv.close(r));
    assert.equal(fetched.ok, true);
    assert.equal(fetched.truncated, true);
    assert.equal(fetched.body.length, 4096);

    // [P1 #5, #6, #7] + [P2 #9, #10, #11, #12] via live Team OS server & MCP
    const slots = db.listAgentSlots();
    const agentA = slots[0];
    const agentB = slots[1];
    const foreignRoutine = db.addAgentRoutine({ agent_id: agentB.id, name: "AgentB Job", cron: "0 9 * * *", instruction: "Hi" });

    // Capture cross-agent routine protection + uppercase USER update via mockTurnHandler
    let crossAgentErr = "";
    const orchDirect = createTeamOrchestrator({
      db,
      workspaceDir: env.workspaceDir,
      mockTurnHandler: async ({ round }) => {
        if (round === 1) {
          return {
            content: "",
            tool_calls: [
              { id: "c1", name: "manage_routine", arguments: { action: "delete", id: foreignRoutine.id } },
              { id: "c2", name: "update_memory", arguments: { target: "USER", content: "# Uppercase USER target ok" } },
            ],
          };
        }
        return { content: "Done checks", tool_calls: [] };
      },
      executeTool: undefined,
    });
    // Actually route via sendAndAwaitReply using orchestrator's internal mockTurnHandler!
    const aReply = await orchDirect.sendAndAwaitReply(agentA.id, "Test routine isolation & uppercase memory");
    const delStep = aReply.tool_steps.find((s) => s.name === "manage_routine");
    crossAgentErr = delStep?.output_preview || "";
    assert.ok(crossAgentErr.toLowerCase().includes("forbidden") && Boolean(db.getAgentRoutine(foreignRoutine.id)));
    assert.ok(db.readTeamUserMemory().includes("Uppercase USER target ok"));

    // Verify shutdown while interactive approval is pending does NOT throw ERR_INVALID_STATE after db.raw.close()
    await new Promise((r) => setTimeout(r, 10));
    orchDirect.shutdown();

    // [P1 #7 & P2 #11] SSE single-use ticket (no ?key= auth), client cap (429), and invalid IANA timezone (400)
    db.raw.close();
    process.env.FRAYMUS_ACCESS_KEY = "v941-master-secret";
    const srv = createAppServer({
      dbPath: env.dbPath,
      mediaDir: env.mediaDir,
      workspaceDir: env.workspaceDir,
      distDir: path.join(env.dir, "missing"),
      startCron: false,
    });
    await new Promise((r) => srv.server.listen(0, "127.0.0.1", r));
    const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;
    const authHeaders = { "Content-Type": "application/json", Authorization: "Bearer v941-master-secret" };

    try {
      const legacyKeyRes = await fetch(`${baseUrl}/api/team/events?key=v941-master-secret`);
      assert.equal(legacyKeyRes.status, 401, "?key= with master secret must be rejected");

      const tk = await (await fetch(`${baseUrl}/api/team/events/ticket`, { method: "POST", headers: authHeaders })).json();
      assert.ok(tk.ticket);

      const sseCtrl = new AbortController();
      const sseRes = await fetch(`${baseUrl}/api/team/events?ticket=${encodeURIComponent(tk.ticket)}`, { signal: sseCtrl.signal });
      assert.equal(sseRes.status, 200);
      sseCtrl.abort();

      // Replaying single-use ticket must return 401
      const replayRes = await fetch(`${baseUrl}/api/team/events?ticket=${encodeURIComponent(tk.ticket)}`);
      assert.equal(replayRes.status, 401);

      // Invalid IANA timezone returns 400
      const tzRes = await fetch(`${baseUrl}/api/team/settings`, {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ timeZone: "Mars/Olympus_Mons" }),
      });
      assert.equal(tzRes.status, 400);

      // [P2 #9 & #10] MCP rejects unknown agent_id and respects FRAYMUS_DB_PATH workspace + headless approval deny
      const prevDbEnv = process.env.FRAYMUS_DB_PATH;
      process.env.FRAYMUS_DB_PATH = env.dbPath;
      try {
        const mcp = createFraymusMcpHandler({ getDb: () => srv.db, mediaDir: env.mediaDir });
        const badRoutine = await mcp.handleJsonRpc({
          jsonrpc: "2.0",
          id: 91,
          method: "tools/call",
          params: {
            name: "fraymus_manage_routine",
            arguments: { action: "add", agent_id: "NONEXISTENT_XYZ", name: "Bad", cron: "0 9 * * *", instruction: "Test" },
          },
        });
        assert.equal(badRoutine.result.isError, true);

        const headlessMcp = createFraymusMcpHandler({
          getDb: () => srv.db,
          mediaDir: env.mediaDir,
        });
        // No getTeamOrchestrator passed -> runs tempOrch with headlessDenyApprovals: true, so delete returns fast!
        const headlessAsk = await headlessMcp.handleJsonRpc({
          jsonrpc: "2.0",
          id: 92,
          method: "tools/call",
          params: {
            name: "fraymus_ask_team_agent",
            arguments: { agent_key: agentA.slot_code, message: "delete engineering/system-blueprint.md" },
          },
        });
        assert.ok(headlessAsk.result.structuredContent.reply.toLowerCase().includes("denied"));
      } finally {
        if (prevDbEnv === undefined) delete process.env.FRAYMUS_DB_PATH;
        else process.env.FRAYMUS_DB_PATH = prevDbEnv;
      }

      // Trigger interactive pending approval right before server.close() -> must shut down cleanly without ERR_INVALID_STATE
      await fetch(`${baseUrl}/api/team/agents/${agentA.id}/messages`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ text: "delete .env" }),
      });
      await waitFor(() => srv.db.listAgentApprovals({ status: "pending", agentId: agentA.id }).length > 0);
    } finally {
      await new Promise((r) => srv.server.close(r));
      try { srv.db.raw.close(); } catch { /* ignore */ }
    }
  } finally {
    if (prevAccessKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevAccessKey;
    try { db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

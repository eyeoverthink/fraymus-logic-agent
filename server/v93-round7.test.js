import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runChainCore } from "./chain/engine.js";
import { createDatabase } from "./db.js";
import { createAppServer } from "./index.js";
import { compileDirectorCraftPackCore, lintDirectorPrompt } from "./media/directorCraftCompiler.js";
import { publishPremierePortalCore, signPremiereClientToken, verifyPremiereClientToken } from "./media/premierePortal.js";
import {
  auditRulesCacheStabilityCore,
  cleanRulesFileCore,
  estimateCachePrefixMetrics,
} from "./media/promptCacheDoctor.js";
import { postSafePinnedJsonWebhook } from "./media/webhookSecurity.js";
import { verifyStoredRunReceipt } from "./sva.js";
import { createFraymusMcpHandler, TOOLS } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function makeTempEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v93-"));
  const dbPath = path.join(dir, "test.db");
  const mediaDir = path.join(dir, "media");
  fs.mkdirSync(mediaDir, { recursive: true });
  return { dir, dbPath, mediaDir };
}

test("v9.3 Round 7 Part A Closures: Token Redaction in MCP List, Expiring/Revocable Tokens & Webhook Hard Deadline", async () => {
  const env = makeTempEnv();
  const db = createDatabase(env.dbPath);
  db.seedWorkspaceIfEmpty();

  // Create a hanging HTTP server to prove hard deadline terminates trickle/stalled responses
  const slowServer = http.createServer((_req, _res) => {
    // Intentionally never respond or end socket
  });
  await new Promise((r) => slowServer.listen(0, "127.0.0.1", r));
  const slowPort = slowServer.address().port;

  try {
    // Seed a premiere portal with a token
    db.upsertPremierePortalTable({
      id: "prem_sec_1",
      slug: "sec-audit-slug",
      title: "Secret Launch",
      client_name: "Audit Co",
      client_token: "super_secret_token_should_not_leak",
      signed_client_url: "/premiere/sec-audit-slug?token=super_secret_token_should_not_leak",
      client_status: "awaiting_client_signoff",
      files: [],
      feedback: [],
      published_at: new Date().toISOString(),
    });

    // 1. fraymus_list_premieres must strip client_token and signed_client_url
    const mcp = createFraymusMcpHandler({ getDb: () => db, mediaDir: env.mediaDir });
    const listRes = await mcp.handleJsonRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "fraymus_list_premieres", arguments: {} },
    });
    const item = listRes.result.structuredContent.items[0];
    assert.equal(item.slug, "sec-audit-slug");
    assert.equal(item.client_token, undefined);
    assert.equal(item.signed_client_url, undefined);

    // 2. Expiring & revocable Premiere capability tokens
    const tok = signPremiereClientToken(db, "sec-audit-slug", { ttlDays: 7 });
    assert.ok(tok.includes("."));
    assert.equal(verifyPremiereClientToken(db, "sec-audit-slug", tok), true);

    const expMs = Number(tok.split(".")[0]);
    // Revoked before future epoch -> fails closed
    assert.equal(verifyPremiereClientToken(db, "sec-audit-slug", tok, { revokedBeforeMs: expMs + 1000 }), false);
    // Tampered expiry -> HMAC mismatch
    assert.equal(verifyPremiereClientToken(db, "sec-audit-slug", `9999999999999.${tok.split(".")[1]}`), false);

    // Also verify publishPremierePortalCore works cleanly with db + mediaDir if needed
    assert.equal(typeof publishPremierePortalCore, "function");

    // 3. Hard deadline rejects hanging webhook cleanly without stalling forever
    await assert.rejects(
      () =>
        postSafePinnedJsonWebhook(`http://127.0.0.1:${slowPort}/hook`, {
          timeoutMs: 120,
          allowLoopback: true,
          body: JSON.stringify({ ping: true }),
        }),
      /deadline|timed out/i
    );
  } finally {
    await new Promise((r) => slowServer.close(r));
    try { db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test("v9.3 Part B & Prompt Cache Doctor: Modular Routers, Native Tool Loop, Director Craft, Cache Doctor & 26-Tool MCP", async () => {
  const env = makeTempEnv();
  const srv = createAppServer({ dbPath: env.dbPath, mediaDir: env.mediaDir, distDir: path.join(env.dir, "missing") });
  await new Promise((resolve) => srv.server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;
  const jsonHeaders = { "Content-Type": "application/json" };

  try {
    // 1. Modular Router Parity + Health (9.4.0 / 26 tools) + Manifest + Card
    const health = await (await fetch(`${baseUrl}/api/health`)).json();
    assert.equal(health.version, "10.1.1");
    assert.equal(health.mcp_tools, 36);

    const manifest = await (await fetch(`${baseUrl}/agent-manifest.json`)).json();
    assert.equal(manifest.version, "10.1.1");
    assert.equal(manifest.tools.length, 36);

    const card = await (await fetch(`${baseUrl}/.well-known/agent-card.json`)).json();
    assert.equal(card.version, "10.1.1");
    assert.ok(card.endpoints.director_craft);
    assert.ok(card.endpoints.cache_doctor);

    // 2. Native Fail-Closed Tool-Calling Loop (2 allowed rounds + 1 blocked unknown tool + Ledger + Ed25519 receipt)
    let turnCount = 0;
    const chainRes = await runChainCore(srv.db, {
      prompt: "Audit production security and commercial clearance before premiere release.",
      task_mode: "media",
      enable_tool_loop: true,
      max_tool_rounds: 3,
      effort: "medium",
      mock_tool_turn: async ({ round }) => {
        turnCount = round;
        if (round === 1) {
          return {
            content: "Running security scan and unknown probe check.",
            tool_calls: [
              { id: "c1", name: "scan_security", arguments: { text: "Key sk-test-1234567890abcdef" } },
              { id: "c2", name: "exec_shell_evil", arguments: { cmd: "rm -rf /" } },
            ],
          };
        }
        if (round === 2) {
          return {
            content: "Checking commercial rights clearance.",
            tool_calls: [
              {
                id: "c3",
                name: "check_rights_clearance",
                arguments: { title: "Launch Cut", commercial_use: true, voice_engine: "piper", c2pa_ready: true },
              },
            ],
          };
        }
        return {
          content: "Tool checks verified cleanly.",
          tool_calls: [],
        };
      },
    });

    assert.equal(turnCount, 3);
    const trail = chainRes.sva.tool_audit_trail;
    assert.ok(trail);
    assert.equal(trail.max_rounds_cap, 3);
    assert.equal(trail.tool_trace.length, 3);
    assert.equal(trail.tool_trace[0].tool, "scan_security");
    assert.equal(trail.tool_trace[0].blocked, false);
    assert.equal(trail.tool_trace[1].tool, "exec_shell_evil");
    assert.equal(trail.tool_trace[1].blocked, true);
    assert.equal(trail.tool_trace[2].tool, "check_rights_clearance");
    assert.equal(verifyStoredRunReceipt(chainRes.run).ok, true);
    assert.equal(verifyStoredRunReceipt(chainRes.run).receiptCheck.outcome, "verified");
    assert.ok(chainRes.ledger_entries.some((e) => String(e.provenance).startsWith("ToolLoop:")));

    // HTTP /api/runs/tool-loop route check
    const httpToolLoop = await (
      await fetch(`${baseUrl}/api/runs/tool-loop`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ prompt: "Recall constraints", requested_tools: ["recall_memory"] }),
      })
    ).json();
    assert.equal(httpToolLoop.ok, true);
    assert.deepEqual(httpToolLoop.allowed_tools, ["recall_memory"]);

    // 3. Director Craft Compiler (Typed Ref Isolation + Semantic Disambiguation Linter + LOOK A/B Vector Match-Cuts)
    const badPrompt =
      "Wide crane over the marsh bird sanctuary, then pan across the kitchen skillet during the bar shot before a gun shoot.";
    const lintOut = lintDirectorPrompt(badPrompt);
    assert.equal(lintOut.clean, false);
    assert.ok(lintOut.finding_count >= 4);
    assert.ok(lintOut.bans.some((b) => b.includes("[Bans] Fail if")));
    assert.ok(lintOut.rewritten_prompt.includes("mechanical cinema jib crane"));

    const craftRes = await (
      await fetch(`${baseUrl}/api/media/director-craft/compile`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({
          title: "Solar Noir Teaser",
          prompt: badPrompt,
          references: [
            { role: "style_only", tag: "ref1", url: "/api/media-files/look.png" },
            { role: "place_only", tag: "ref2", url: "/api/media-files/alley.png" },
          ],
        }),
      })
    ).json();
    assert.equal(craftRes.ok, true);
    assert.ok(craftRes.reference_locks[0].forbid.includes("NOT framing"));
    assert.ok(craftRes.reference_locks[1].forbid.includes("NEVER use as a start frame"));
    assert.equal(craftRes.looks.look_a.id, "LOOK_A");
    assert.equal(craftRes.looks.look_b.id, "LOOK_B");
    assert.equal(craftRes.cuts.length, 2);
    assert.ok(craftRes.cuts[1].outgoing_frame_handoff.handoff_directive.includes("Match incoming vector"));

    const unitCraft = compileDirectorCraftPackCore({ prompt: "Simple portrait push-in." });
    assert.equal(unitCraft.lint.clean, true);

    // 4. Prompt Cache Doctor (https://youtu.be/zcYMmRc5Mgs) & Live Cache Meter
    const messyGeminiMd = [
      "Last updated: 2026-12-06 08:00 turn #4",
      "Status: shipping checkout fix",
      "- [ ] Fix cart webhook bug",
      "Always use UK spelling.",
      "Always use US spelling.",
      "## Ad Copy Rules",
      "Keep headlines under 40 chars.",
      "# Core Identity",
      "You are the FRAYMUS Studio operator. Cite exact file paths.",
    ].join("\n");

    const rawAudit = auditRulesCacheStabilityCore({ rules_text: messyGeminiMd, skills_tokens: 12000 });
    assert.equal(rawAudit.ok, false);
    assert.ok(rawAudit.issues.some((i) => i.type === "dynamic_timestamp"));
    assert.ok(rawAudit.issues.some((i) => i.type === "volatile_todo_status"));
    assert.ok(rawAudit.conflicts.some((c) => c.topic === "spelling_locale"));

    const cleanedDoc = cleanRulesFileCore({ rules_text: messyGeminiMd });
    assert.equal(cleanedDoc.after_issues, 0);
    assert.ok(cleanedDoc.extracted_domain_rules.length >= 1);
    assert.ok(cleanedDoc.extracted_todo_md.includes("2026-12-06"));
    assert.equal(cleanedDoc.conflicts_resolved.length, 1);

    const docHttp = await (
      await fetch(`${baseUrl}/api/system/cache-doctor`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ rules_text: messyGeminiMd, auto_clean: true }),
      })
    ).json();
    assert.equal(docHttp.cleaned.after_issues, 0);

    const meterHttp = await (await fetch(`${baseUrl}/api/system/cache-meter`)).json();
    assert.equal(meterHttp.ok, true);
    assert.ok(meterHttp.turns_recorded >= 1);

    const mediaMeterHttp = await (await fetch(`${baseUrl}/api/media/cache-meter/summary`)).json();
    assert.equal(mediaMeterHttp.workspace_doctor.audit.cache_safe, true);

    const hitMetric = estimateCachePrefixMetrics({
      systemPrompt: "STATIC_SYS",
      toolsJson: "[]",
      userPrompt: "Step 2 ask",
      previousPrefixHash: estimateCachePrefixMetrics({ systemPrompt: "STATIC_SYS", toolsJson: "[]" }).prefix_hash,
      model: "gemini-2.5-flash",
      previousModel: "gemini-2.5-flash",
    });
    assert.equal(hitMetric.cache_hit, true);

    const bustedMetric = estimateCachePrefixMetrics({
      systemPrompt: "STATIC_SYS\nLast updated: 2026-12-06",
      toolsJson: "[]",
      userPrompt: "Step 2 ask",
      previousPrefixHash: hitMetric.prefix_hash,
      model: "gemini-2.5-flash",
      previousModel: "gemini-2.5-flash",
    });
    assert.equal(bustedMetric.cache_hit, false);
    assert.equal(bustedMetric.cache_broken_reason, "prefix_mutation");

    // 5. Piped Stdio 26-Tool MCP Verification on new v9.3 tools
    assert.equal(TOOLS.length, 36);
    const mcpIn =
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "fraymus_compile_director_craft",
            arguments: { prompt: "Wide crane over bird sanctuary" },
          },
        }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "fraymus_audit_prompt_cache_doctor",
            arguments: { rules_text: messyGeminiMd, auto_clean: true },
          },
        }),
      ].join("\n") + "\n";

    const mcpOut = execFileSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
      input: mcpIn,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: env.dbPath },
    });
    const mcpLines = mcpOut.trim().split(/\r?\n/).map((l) => JSON.parse(l));
    assert.equal(mcpLines[0].result.serverInfo.version, "10.1.1");
    assert.equal(mcpLines[1].result.tools.length, 36);
    assert.ok(mcpLines[2].result.structuredContent.lint.finding_count >= 1);
    assert.equal(mcpLines[3].result.structuredContent.cleaned.after_issues, 0);
  } finally {
    await new Promise((resolve) => srv.server.close(resolve));
    try { srv.db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

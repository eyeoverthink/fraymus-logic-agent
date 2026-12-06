import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDatabase } from "./db.js";
import { createAppServer } from "./index.js";
import { invokeToolLoopLLM } from "./llm.js";
import { fetchSafePinnedText } from "./media/webhookSecurity.js";
import { createFraymusMcpHandler, TOOLS } from "./sva-mcp.mjs";
import { createTeamOrchestrator } from "./team/orchestrator.js";
import {
  analyzeJavascriptApplicationCore,
  auditReleaseExposureCore,
  compareArtifactsCore,
  inspectArtifactCore,
  inspectByteEntropyCore,
} from "./team/reaEngine.js";
import { AutoReviewEngine } from "./team/review.js";
import { decryptVaultSecret, encryptVaultSecret, writeWorkspaceFile } from "./team/workspace.js";

function buildSyntheticPe64() {
  const buf = Buffer.alloc(512, 0);
  buf.write("MZ", 0, "ascii");
  const peOff = 0x80;
  buf.writeUInt32LE(peOff, 0x3c);
  buf.write("PE\0\0", peOff, "ascii");
  buf.writeUInt16LE(0x8664, peOff + 4); // AMD64
  buf.writeUInt16LE(1, peOff + 6); // 1 section
  buf.writeUInt32LE(1700000000, peOff + 8); // compile timestamp
  const optSize = 112 + 16 * 8;
  buf.writeUInt16LE(optSize, peOff + 20);
  buf.writeUInt16LE(0x0022, peOff + 22); // Executable
  const optStart = peOff + 24;
  buf.writeUInt16LE(0x20b, optStart); // PE32+
  buf.writeUInt32LE(0x1000, optStart + 16); // EntryPoint RVA
  buf.writeUInt16LE(3, optStart + 68); // CUI subsystem
  // ASLR (0x40) | DEP (0x100) | CFG (0x4000) | HighEntropyVA (0x20)
  buf.writeUInt16LE(0x4160, optStart + 70);
  const secStart = optStart + optSize;
  buf.write(".text", secStart, "ascii");
  buf.writeUInt32LE(0x200, secStart + 8);
  buf.writeUInt32LE(0x1000, secStart + 12);
  buf.writeUInt32LE(0x200, secStart + 16);
  buf.writeUInt32LE(0x200, secStart + 20);
  buf.writeUInt32LE(0x60000020, secStart + 36); // RX
  return buf;
}

function buildSyntheticAsar(headerObj) {
  const jsonBuf = Buffer.from(JSON.stringify(headerObj), "utf8");
  const headerBuf = Buffer.alloc(16 + jsonBuf.length);
  headerBuf.writeUInt32LE(4, 0);
  headerBuf.writeUInt32LE(8 + jsonBuf.length, 4);
  headerBuf.writeUInt32LE(4 + jsonBuf.length, 8);
  headerBuf.writeUInt32LE(jsonBuf.length, 12);
  jsonBuf.copy(headerBuf, 16);
  return headerBuf;
}

test("v9.5 REA Engine: PE64/ELF/ASAR parsing, windowed entropy, JS IPC/origin extraction, redacted exposure & symlink guard", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-rea-unit-"));
  const wsDir = path.join(tmpDir, "workspace");
  const outsideDir = path.join(tmpDir, "outside");
  fs.mkdirSync(wsDir, { recursive: true });
  fs.mkdirSync(outsideDir, { recursive: true });

  try {
    // 1. PE64 binary inspection (in-memory base64)
    const peBuf = buildSyntheticPe64();
    const peEv = inspectArtifactCore({
      base64Content: peBuf.toString("base64"),
      filename: "sample_app.exe",
    });
    assert.ok(peEv.evidence_id.startsWith("ev_"));
    assert.equal(peEv.subject.format, "pe");
    assert.equal(peEv.normalized_result.parsed.architecture, "x86_64 (AMD64)");
    assert.equal(peEv.normalized_result.parsed.hardening.aslr_dynamic_base, true);
    assert.equal(peEv.normalized_result.parsed.hardening.dep_nx_compat, true);
    assert.equal(peEv.normalized_result.parsed.hardening.control_flow_guard, true);
    assert.ok(peEv.unknowns.some((u) => /static inspection/i.test(u)));

    // 2. Electron ASAR container inspection
    const asarBuf = buildSyntheticAsar({
      files: {
        "package.json": { size: 120, offset: "0" },
        main: { files: { "index.js": { size: 4200, offset: "120" } } },
      },
    });
    const asarEv = inspectArtifactCore({
      base64Content: asarBuf.toString("base64"),
      filename: "app.asar",
    });
    assert.equal(asarEv.subject.format, "asar");
    assert.equal(asarEv.normalized_result.parsed.valid_asar, true);
    assert.equal(asarEv.normalized_result.parsed.entry_count, 2);

    // 3. Windowed Byte Entropy (zero-padded block + random high-entropy block)
    const mixedBuf = Buffer.concat([Buffer.alloc(4096, 0x00), crypto.randomBytes(4096)]);
    const entEv = inspectByteEntropyCore({
      base64Content: mixedBuf.toString("base64"),
      filename: "mixed.bin",
      blockSize: 4096,
    });
    assert.equal(entEv.normalized_result.window_count, 2);
    assert.equal(entEv.normalized_result.low_entropy_ranges.length, 1);
    assert.equal(entEv.normalized_result.high_entropy_ranges.length, 1);

    // 4. JavaScript/Electron IPC + API origin + Redacted Exposure Audit
    const fakeSecret = "sk-proj-NEVERLEAKTHISRAWSECRET1234567890ABCD";
    writeWorkspaceFile(
      wsDir,
      "electron/preload.js",
      [
        'import { contextBridge, ipcRenderer } from "electron";',
        'contextBridge.exposeInMainWorld("api", { copy: (t) => ipcRenderer.invoke("notion:clipboard:write", t) });',
        'const endpoint = "https://api.example.com/v1/sync";',
        `const leaked = "${fakeSecret}";`,
        "const badCfg = { webPreferences: { nodeIntegration: true } };",
        "//# sourceMappingURL=preload.js.map",
      ].join("\n")
    );
    const jsEv = analyzeJavascriptApplicationCore({ workspaceDir: wsDir, workspacePath: "electron/preload.js" });
    assert.ok(jsEv.normalized_result.ipc_channels.includes("notion:clipboard:write"));
    assert.ok(jsEv.normalized_result.api_origins.includes("https://api.example.com"));
    assert.equal(jsEv.normalized_result.source_maps.length, 1);

    const expEv = auditReleaseExposureCore({ workspaceDir: wsDir, workspacePath: "electron/preload.js" });
    const serialized = JSON.stringify(expEv);
    assert.ok(!serialized.includes(fakeSecret), "Exposure audit must NEVER emit raw secret value");
    assert.ok(expEv.normalized_result.findings.some((f) => f.check_id === "EXP-CRED-OPENAI"));
    assert.ok(expEv.normalized_result.findings.some((f) => f.check_id === "EXP-ELECTRON-NODEINTEGRATION"));

    // 5. Evidence-backed Artifact Comparison
    writeWorkspaceFile(
      wsDir,
      "electron/preload_v2.js",
      [
        'import { contextBridge, ipcRenderer } from "electron";',
        'import crypto from "node:crypto";',
        'ipcRenderer.invoke("notion:clipboard:write", "x");',
        'ipcRenderer.invoke("notion:vault:sign", "y");',
      ].join("\n")
    );
    const jsEv2 = analyzeJavascriptApplicationCore({ workspaceDir: wsDir, workspacePath: "electron/preload_v2.js" });
    const cmp = compareArtifactsCore({ leftEvidence: jsEv, rightEvidence: jsEv2 });
    assert.equal(cmp.normalized_result.verdict, "changed");
    assert.ok(cmp.normalized_result.added_ipc_channels.includes("notion:vault:sign"));
    assert.ok(cmp.normalized_result.added_imports.includes("node:crypto"));

    // 6. Symlink Escape Guard inside /workspace
    fs.writeFileSync(path.join(outsideDir, "host_secret.txt"), "OUTSIDE", "utf8");
    fs.symlinkSync(outsideDir, path.join(wsDir, "escape_link"), "junction");
    assert.throws(
      () => inspectArtifactCore({ workspaceDir: wsDir, workspacePath: "escape_link/host_secret.txt" }),
      /Symlink escape/i
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v9.5 REA HTTP Routes, Auth Gate, Team OS REA-01 Chat & 29-Tool Stdio MCP", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-rea-e2e-"));
  const dbPath = path.join(tmpDir, "rea.db");
  const wsDir = path.join(tmpDir, "workspace");
  const prevKey = process.env.FRAYMUS_ACCESS_KEY;
  process.env.FRAYMUS_ACCESS_KEY = "rea-test-key-95";

  const { server, db, teamOrchestrator } = createAppServer({
    dbPath,
    workspaceDir: wsDir,
    startCron: false,
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const authHeaders = { "X-Fraymus-Key": "rea-test-key-95", "Content-Type": "application/json" };

  try {
    // 1. Auth guard blocks unauthenticated /api/rea/status
    const unauth = await fetch(`${baseUrl}/api/rea/status`);
    assert.equal(unauth.status, 401);

    // 2. Authenticated /api/rea/status exposes REA-01 agent slot + capabilities
    const stRes = await fetch(`${baseUrl}/api/rea/status`, { headers: authHeaders });
    assert.equal(stRes.status, 200);
    const st = await stRes.json();
    assert.equal(st.ok, true);
    assert.equal(st.agent.slot_code, "REA-01");
    assert.equal(st.agent.name, "REA-Reverse-Engineer");

    // 3. Inspect + Entropy + Compare over HTTP
    const peB64 = buildSyntheticPe64().toString("base64");
    const i1Res = await fetch(`${baseUrl}/api/rea/inspect`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ base64_content: peB64, filename: "demo.exe" }),
    });
    assert.equal(i1Res.status, 200);
    const i1 = await i1Res.json();
    assert.equal(i1.evidence.subject.format, "pe");

    const i2Res = await fetch(`${baseUrl}/api/rea/inspect`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ workspace_path: "engineering/system-blueprint.md" }),
    });
    assert.equal(i2Res.status, 200);
    const i2 = await i2Res.json();

    const cmpRes = await fetch(`${baseUrl}/api/rea/compare`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        left_evidence_id: i1.evidence.evidence_id,
        right_evidence_id: i2.evidence.evidence_id,
      }),
    });
    assert.equal(cmpRes.status, 200);
    const cmp = await cmpRes.json();
    assert.equal(cmp.evidence.normalized_result.verdict, "changed");

    // 4. Deterministic Team OS chat directly with REA-01
    const reply = await teamOrchestrator.sendAndAwaitReply("REA-01", "rea inspect engineering/system-blueprint.md");
    assert.equal(reply.slot_code, "REA-01");
    assert.ok(reply.reply.includes("REA Evidence Report"));
    assert.ok(reply.reply.includes("ev_"));

    // 5. Piped Stdio 29-Tool MCP check for new REA tools
    assert.equal(TOOLS.length, 29);
    const rpcInput = [
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
      JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "fraymus_rea_inspect_artifact",
          arguments: { base64_content: peB64, filename: "mcp_sample.exe" },
        },
      }),
    ].join("\n") + "\n";

    const mcpRun = spawnSync(process.execPath, [path.resolve("server/sva-mcp.mjs")], {
      input: rpcInput,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: dbPath },
      timeout: 15_000,
    });
    assert.equal(mcpRun.status, 0, mcpRun.stderr);
    const lines = mcpRun.stdout
      .trim()
      .split(/\r?\n/)
      .map((l) => JSON.parse(l));
    assert.equal(lines[1].result.tools.length, 29);
    assert.equal(lines[2].result.structuredContent.subject.format, "pe");
    assert.ok(lines[2].result.structuredContent.evidence_id.startsWith("ev_"));
  } finally {
    if (prevKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevKey;
    await new Promise((resolve) => server.close(resolve));
    db.raw.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v9.5 Round 8 Hardening Closures (P0 #1-#2, P1 #3-#8, P2 #9-#12)", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-r8-closures-"));
  const wsDir = path.join(tmpDir, "ws");
  const outsideDir = path.join(tmpDir, "outside");
  const dbPath = path.join(tmpDir, "r8.db");
  fs.mkdirSync(wsDir, { recursive: true });
  fs.mkdirSync(outsideDir, { recursive: true });

  const db = createDatabase(dbPath);
  db.seedWorkspaceIfEmpty();

  const prevKey = process.env.FRAYMUS_ACCESS_KEY;

  try {
    // [P0 #1] Nested symlink / junction escape inside /workspace must throw
    fs.symlinkSync(outsideDir, path.join(wsDir, "link_out"), "junction");
    assert.throws(
      () => writeWorkspaceFile(wsDir, "link_out/new_sub/pwned.txt", "NOPE"),
      /Symlink escape/i
    );
    assert.equal(fs.existsSync(path.join(outsideDir, "new_sub", "pwned.txt")), false);

    // [P0 #2] AutoReviewEngine: double-slash, dotfiles (.env), multi-dot (config.prod.json) & builtin wildcard protection
    for (const r of db.listReviewRules()) db.deleteReviewRule(r.id);
    writeWorkspaceFile(wsDir, "engineering/system-blueprint.md", "# Protected");
    writeWorkspaceFile(wsDir, ".env", "SECRET=1");
    writeWorkspaceFile(wsDir, "config.prod.json", '{"prod":true}');
    db.addReviewRule("ask_first", "Ask before overwriting engineering/system-blueprint.md");
    db.addReviewRule("ask_first", "Ask before overwriting .env");
    db.addReviewRule("ask_first", "Ask before overwriting config.prod.json");
    db.addReviewRule("allow_auto", "Allow automatically [workspace_delete]: *");

    const eng = new AutoReviewEngine({ db, workspaceDir: wsDir });
    assert.equal(eng.evaluateAction("workspace_write", { path: "engineering//system-blueprint.md", content: "x" }, "write").requires_approval, true);
    assert.equal(eng.evaluateAction("workspace_write", { path: ".env", content: "x" }, "write").requires_approval, true);
    assert.equal(eng.evaluateAction("workspace_write", { path: "config.prod.json", content: "x" }, "write").requires_approval, true);
    assert.equal(eng.evaluateAction("workspace_delete", { path: "engineering/system-blueprint.md" }, "Delete blueprint").requires_approval, true);

    // [P1 #4] Vault KEK survives FRAYMUS_ACCESS_KEY rotation + AES-GCM AAD blocks cross-row swap
    delete process.env.FRAYMUS_ACCESS_KEY;
    const sA = encryptVaultSecret(db, "val-A", "KEY_A");
    const sB = encryptVaultSecret(db, "val-B", "KEY_B");
    db.upsertVaultSecret({ label: "A", key_name: "KEY_A", ...sA });
    db.upsertVaultSecret({ label: "B", key_name: "KEY_B", ...sB });
    process.env.FRAYMUS_ACCESS_KEY = "rotated-prod-key-95";
    assert.equal(decryptVaultSecret(db, db.getVaultSecretRecord("KEY_A")), "val-A");
    const recA = db.getVaultSecretRecord("KEY_A");
    const recB = db.getVaultSecretRecord("KEY_B");
    assert.throws(
      () => decryptVaultSecret(db, { ...recA, encrypted_value: recB.encrypted_value, iv_hex: recB.iv_hex, tag_hex: recB.tag_hex }),
      /authenticate/i
    );

    // [P1 #3] Live local HTTP mock OpenAI tool loop: Round 2 carries assistant.tool_calls, malformed JSON fails closed, membrane seals system & tool outputs
    const captured = [];
    const mockOpenAi = http.createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const parsed = JSON.parse(body);
        captured.push(parsed);
        if (captured.length === 1) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              choices: [
                {
                  message: {
                    role: "assistant",
                    content: null,
                    tool_calls: [
                      { id: "call_bad", type: "function", function: { name: "echo_tool", arguments: '{"broken":' } },
                      { id: "call_ok", type: "function", function: { name: "echo_tool", arguments: '{"q":"hi"}' } },
                    ],
                  },
                },
              ],
            })
          );
        } else {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: "Wire OK" } }] }));
        }
      });
    });
    await new Promise((r) => mockOpenAi.listen(0, "127.0.0.1", r));
    let executedCalls = 0;
    const loopRes = await invokeToolLoopLLM({
      config: {
        isExternal: true,
        provider: "openai",
        baseUrl: `http://127.0.0.1:${mockOpenAi.address().port}`,
        apiKey: "sk-test",
        model: "gpt-4o-mini",
      },
      systemPrompt: "System prompt mentioning owner@secretcorp.com",
      prompt: "Run tool",
      tools: [{ name: "echo_tool", description: "echo", inputSchema: { type: "object", properties: { q: { type: "string" } } } }],
      executeTool: async (_name, args) => {
        executedCalls++;
        return { echoed: args.q, secret: "sk-proj-1234567890abcdefghijklmnopqrstuvwxyz" };
      },
      maxToolRounds: 2,
      membraneEnabled: true,
    });
    await new Promise((r) => mockOpenAi.close(r));
    assert.equal(loopRes.final_text, "Wire OK");
    assert.equal(executedCalls, 1, "Malformed JSON tool call must NOT execute");
    const r2Msgs = captured[1].messages;
    const r2Sys = r2Msgs.find((m) => m.role === "system");
    const r2Asst = r2Msgs.find((m) => m.role === "assistant");
    const r2Tools = r2Msgs.filter((m) => m.role === "tool");
    assert.ok(!r2Sys.content.includes("owner@secretcorp.com"), "System prompt must be Privacy-Membrane sealed");
    assert.ok(Array.isArray(r2Asst.tool_calls) && r2Asst.tool_calls.length === 2, "Assistant turn must carry structured tool_calls");
    assert.ok(r2Tools[0].content.includes("tool_arguments_invalid_json"));
    assert.ok(!r2Tools[1].content.includes("sk-proj-1234567890"), "Round 2 tool output must be Privacy-Membrane sealed");

    // [P1 #5, #6, #11] Cross-agent routine isolation, uppercase USER memory fix, invalid TZ rejection & clean approval expiry/shutdown
    const slots = db.listAgentSlots();
    const [agentA, agentB] = slots;
    const routineB = db.addAgentRoutine({ agent_id: agentB.id, name: "B Job", cron: "0 9 * * *", instruction: "Keep" });
    const orch = createTeamOrchestrator({
      db,
      workspaceDir: wsDir,
      interactiveApprovalTimeoutMs: 120,
      mockTurnHandler: async ({ round, messages }) => {
        const last = messages[messages.length - 1]?.content || "";
        if (round === 1 && last.includes("DEL_B")) {
          return { content: "", tool_calls: [{ id: "d1", name: "manage_routine", arguments: { action: "delete", id: routineB.id } }] };
        }
        if (round === 1 && last.includes("UPPER_USER")) {
          return { content: "", tool_calls: [{ id: "u1", name: "update_memory", arguments: { target: "USER", content: "# Shared User Updated" } }] };
        }
        return { content: "done", tool_calls: [] };
      },
    });
    assert.throws(() => orch.updateTeamSettings({ timeZone: "Mars/Olympus_Mons" }), /Invalid IANA timeZone/i);
    await orch.sendAndAwaitReply(agentA.id, "DEL_B");
    assert.ok(db.getAgentRoutine(routineB.id), "Agent A must NOT delete Agent B's routine");
    await orch.sendAndAwaitReply(agentA.id, "UPPER_USER");
    assert.equal(db.readTeamUserMemory(), "# Shared User Updated");
    orch.shutdown();

    // [P1 #8] fetchSafePinnedText resolves immediately with truncated: true on >maxBytes stream
    const streamSrv = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.write("X".repeat(70_000));
      const iv = setInterval(() => {
        if (!res.destroyed) res.write("Y".repeat(1024));
      }, 100);
      res.on("close", () => clearInterval(iv));
    });
    await new Promise((r) => streamSrv.listen(0, "127.0.0.1", r));
    const fetched = await fetchSafePinnedText(`http://127.0.0.1:${streamSrv.address().port}/big`, {
      timeoutMs: 2000,
      maxBytes: 64_000,
      allowLoopback: true,
    });
    await new Promise((r) => streamSrv.close(r));
    assert.equal(fetched.ok, true);
    assert.equal(fetched.truncated, true);
    assert.equal(fetched.body.length, 64_000);

    // [P1 #7] Ephemeral SSE ticket auth replaces master ?key= query string
    process.env.FRAYMUS_ACCESS_KEY = "sse-master-secret";
    const srv = createAppServer({ dbPath, workspaceDir: wsDir, startCron: false });
    await new Promise((r) => srv.server.listen(0, "127.0.0.1", r));
    const sseBase = `http://127.0.0.1:${srv.server.address().port}`;
    try {
      const legacyKeyRes = await fetch(`${sseBase}/api/team/events?key=sse-master-secret`);
      assert.equal(legacyKeyRes.status, 401, "Master FRAYMUS_ACCESS_KEY must NOT be accepted in SSE query string");

      const ticketRes = await fetch(`${sseBase}/api/team/events/ticket`, {
        method: "POST",
        headers: { "X-Fraymus-Key": "sse-master-secret" },
      });
      assert.equal(ticketRes.status, 200);
      const { ticket } = await ticketRes.json();
      assert.ok(ticket.startsWith("sse_"));

      const ac = new AbortController();
      const sseRes = await fetch(`${sseBase}/api/team/events?ticket=${encodeURIComponent(ticket)}`, { signal: ac.signal });
      assert.equal(sseRes.status, 200);
      ac.abort();

      // Single-use ticket cannot be replayed
      const replayRes = await fetch(`${sseBase}/api/team/events?ticket=${encodeURIComponent(ticket)}`);
      assert.equal(replayRes.status, 401);
    } finally {
      await new Promise((r) => srv.server.close(r));
      srv.db.raw.close();
    }

    // [P2 #10] MCP fraymus_manage_routine rejects unknown agent_id instead of attaching to slots[0]
    const mcp = createFraymusMcpHandler({ getDb: () => db });
    await assert.rejects(
      () =>
        mcp.callTool("fraymus_manage_routine", {
          action: "add",
          agent_id: "NONEXISTENT_AGENT_XYZ",
          name: "Bad",
          cron: "0 9 * * *",
          instruction: "Nope",
        }),
      /not found/i
    );
  } finally {
    if (prevKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevKey;
    db.raw.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

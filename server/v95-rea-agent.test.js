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
import { getOrCreateAgencyKeypair } from "./sva.js";
import { createTeamOrchestrator } from "./team/orchestrator.js";
import {
  analyzeJavascriptApplicationCore,
  auditReleaseExposureCore,
  compareArtifactsCore,
  inspectArtifactCore,
  inspectByteEntropyCore,
  listReaEvidence,
  saveReaEvidence,
} from "./team/reaEngine.js";
import { AutoReviewEngine } from "./team/review.js";
import {
  canonicalVaultKeyName,
  decryptVaultSecret,
  deriveVaultKey,
  encryptVaultSecret,
  ensureWorkspaceSeeded,
  resolveWorkspacePath,
  writeWorkspaceFile,
} from "./team/workspace.js";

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
    assert.equal(TOOLS.length, 30);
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
    assert.equal(lines[1].result.tools.length, 30);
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

test("v9.5.1 Round 9 Red-Team Closures (Vault AAD/v9.4.1 compat, REA scrubbing/ASAR/WASM/linear JS/dist, Anthropic roles, SSE scope, MCP fail-closed)", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-r9-closures-"));
  const wsDir = path.join(tmpDir, "ws");
  const dbPath = path.join(tmpDir, "r9.db");
  const prevKey = process.env.FRAYMUS_ACCESS_KEY;
  const prevDbPath = process.env.FRAYMUS_DB_PATH;
  process.env.FRAYMUS_ACCESS_KEY = "r9-master-key";
  process.env.FRAYMUS_DB_PATH = dbPath;

  const { server: srvA, db: dbA, teamOrchestrator: orchA } = createAppServer({
    dbPath,
    workspaceDir: wsDir,
    startCron: false,
  });
  const { server: srvB, db: dbB } = createAppServer({
    dbPath: path.join(tmpDir, "r9_b.db"),
    workspaceDir: path.join(tmpDir, "ws_b"),
    startCron: false,
  });

  await new Promise((r) => srvA.listen(0, "127.0.0.1", r));
  await new Promise((r) => srvB.listen(0, "127.0.0.1", r));
  const baseA = `http://127.0.0.1:${srvA.address().port}`;
  const baseB = `http://127.0.0.1:${srvB.address().port}`;
  const authHeaders = { "X-Fraymus-Key": "r9-master-key", "Content-Type": "application/json" };

  try {
    // 1. [P0 #1] Vault AAD canonicalization (stripe-api-key -> STRIPE_API_KEY) + v9.4.1 salt_hex compat + swap failure
    const vaultRes = await fetch(`${baseA}/api/team/vault`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ label: "Stripe", key_name: "stripe-api-key", raw_value: "sk_live_test_951" }),
    });
    assert.equal(vaultRes.status, 201);
    const savedPub = await vaultRes.json();
    assert.equal(savedPub.key_name, "STRIPE_API_KEY");
    const savedRec = dbA.getVaultSecretRecord("stripe-api-key");
    assert.ok(savedRec.salt_hex && savedRec.salt_hex.length === 32);
    assert.equal(decryptVaultSecret(dbA, savedRec), "sk_live_test_951");
    assert.throws(() => decryptVaultSecret(dbA, { ...savedRec, key_name: "OTHER_KEY" }), /authenticate/i);

    const sAlt = encryptVaultSecret(dbA, "alt-secret", "ALT_KEY");
    dbA.upsertVaultSecret({ label: "Alt", key_name: "ALT_KEY", ...sAlt });
    const recAlt = dbA.getVaultSecretRecord("ALT_KEY");
    assert.throws(
      () =>
        decryptVaultSecret(dbA, {
          ...savedRec,
          encrypted_value: recAlt.encrypted_value,
          iv_hex: recAlt.iv_hex,
          tag_hex: recAlt.tag_hex,
          salt_hex: recAlt.salt_hex,
        }),
      /authenticate/i
    );

    // Verify v9.4.1 salted format decrypts seamlessly
    const { getOrCreateAgencyKeypair } = await import("./sva.js");
    const kp = getOrCreateAgencyKeypair(dbA);
    const v941Salt = crypto.randomBytes(16).toString("hex");
    const master = String(process.env.FRAYMUS_VAULT_MASTER_KEY || "").trim() || kp.seedHex || kp.fxId;
    const v941Key = crypto.scryptSync(`${master}|fraymus-vault-v2`, Buffer.from(v941Salt, "hex"), 32);
    const v941Iv = crypto.randomBytes(12);
    const v941Cipher = crypto.createCipheriv("aes-256-gcm", v941Key, v941Iv);
    v941Cipher.setAAD(Buffer.from("LEGACY_V941", "utf8"));
    const v941Enc = Buffer.concat([v941Cipher.update("legacy-v941-val", "utf8"), v941Cipher.final()]);
    const v941Tag = v941Cipher.getAuthTag();
    assert.equal(
      decryptVaultSecret(dbA, {
        key_name: "LEGACY_V941",
        encrypted_value: v941Enc.toString("base64"),
        iv_hex: v941Iv.toString("hex"),
        tag_hex: v941Tag.toString("hex"),
        salt_hex: v941Salt,
      }),
      "legacy-v941-val"
    );

    // 2. [P0 #2] inspectArtifactCore scrubs OpenAI, GitHub, Bearer & JWT secrets before return/persistence
    const rawOai = "sk-proj-SECRETLEAKTEST1234567890ABCD";
    const rawGh = "ghp_1234567890abcdefghijklmnopqrstuvwxyz1234";
    const rawJwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
    const secInspectRes = await fetch(`${baseA}/api/rea/inspect`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        base64_content: Buffer.from(`OAI=${rawOai}\nGH=${rawGh}\nAUTH=Bearer secrettokenvalue123456\nJWT=${rawJwt}\n`, "utf8").toString("base64"),
        filename: "secrets.txt",
      }),
    });
    assert.equal(secInspectRes.status, 200);
    const secJson = await secInspectRes.json();
    assert.ok(secJson.evidence.normalized_result.redacted_secret_strings >= 4);
    const ledgerDump = JSON.stringify(dbA.getSetting("rea_evidence_ledger_v95", []));
    assert.ok(!ledgerDump.includes(rawOai));
    assert.ok(!ledgerDump.includes(rawGh));
    assert.ok(!ledgerDump.includes(rawJwt));

    // 3. [P0 #3] ASAR depth guard + [P1 #4] WASM negative LEB128 guard + [P1 #5] linear JS + pre-decode limit
    const depth = 300;
    const nestedJson = Buffer.from(
      '{"files":' + '{"a":{"files":'.repeat(depth) + '{"leaf.js":{"size":1,"offset":"0"}}' + "}}".repeat(depth) + "}",
      "utf8"
    );
    const deepAsar = Buffer.alloc(16 + nestedJson.length);
    deepAsar.writeUInt32LE(4, 0);
    deepAsar.writeUInt32LE(8 + nestedJson.length, 4);
    deepAsar.writeUInt32LE(4 + nestedJson.length, 8);
    deepAsar.writeUInt32LE(nestedJson.length, 12);
    nestedJson.copy(deepAsar, 16);
    const asarEv = inspectArtifactCore({ base64Content: deepAsar.toString("base64"), filename: "deep.asar" });
    assert.equal(asarEv.normalized_result.parsed.valid_asar, true);
    assert.equal(asarEv.normalized_result.parsed.truncated_depth, true);

    const badWasm = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0xfa, 0xff, 0xff, 0xff, 0x0f]);
    const wasmEv = inspectArtifactCore({ base64Content: badWasm.toString("base64"), filename: "bad.wasm" });
    assert.equal(wasmEv.normalized_result.parsed.malformed_section, true);
    assert.equal(wasmEv.normalized_result.parsed.section_count, 0);

    const jsRedosPayload = "import ".repeat(8000) + ' "x";\n';
    const tJs0 = performance.now();
    analyzeJavascriptApplicationCore({ base64Content: Buffer.from(jsRedosPayload, "utf8").toString("base64"), filename: "fast.js" });
    assert.ok(performance.now() - tJs0 < 100, "JS analyzer must run in linear time (<100ms)");

    assert.throws(
      () => inspectArtifactCore({ base64Content: "A".repeat(22_400_000), filename: "huge.bin" }),
      /admission limit/i
    );

    // 4. [P1 #6] Anthropic parallel tool_use merges consecutive tool_result blocks + rejects invalid input
    const antCaptured = [];
    const mockAnt = http.createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        antCaptured.push(JSON.parse(body));
        if (antCaptured.length === 1) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              content: [
                { type: "tool_use", id: "tu_1", name: "echo_tool", input: { v: 1 } },
                { type: "tool_use", id: "tu_2", name: "echo_tool", input: { v: 2 } },
                { type: "tool_use", id: "tu_bad", name: "echo_tool", input: "not_an_object" },
              ],
            })
          );
        } else {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ content: [{ type: "text", text: "Anthropic Wire OK" }] }));
        }
      });
    });
    await new Promise((r) => mockAnt.listen(0, "127.0.0.1", r));
    let antExec = 0;
    const antRes = await invokeToolLoopLLM({
      config: {
        isExternal: true,
        provider: "anthropic",
        baseUrl: `http://127.0.0.1:${mockAnt.address().port}`,
        apiKey: "ant-test",
        model: "claude-test",
      },
      systemPrompt: "sys",
      prompt: "run",
      tools: [{ name: "echo_tool", description: "echo", inputSchema: { type: "object", properties: { v: { type: "number" } } } }],
      executeTool: async (_n, a) => {
        antExec++;
        return { v: a.v };
      },
      maxToolRounds: 2,
    });
    await new Promise((r) => mockAnt.close(r));
    assert.equal(antRes.final_text, "Anthropic Wire OK");
    assert.equal(antExec, 2, "Malformed non-object Anthropic tool_use input must fail closed");
    const r2AntMsgs = antCaptured[1].messages;
    assert.deepEqual(
      r2AntMsgs.map((m) => m.role),
      ["user", "assistant", "user"],
      "Anthropic messages must strictly alternate user -> assistant -> user"
    );
    assert.equal(r2AntMsgs[2].content.length, 3);
    assert.ok(String(r2AntMsgs[2].content[2].content).includes("tool_arguments_invalid_json"));

    // 5. [P1 #7] Async cached /api/rea/status keeps /api/health non-blocking + [P1 #8] dist/ included + partial status
    const pReaStatus = fetch(`${baseA}/api/rea/status`, { headers: authHeaders });
    const tHealth0 = performance.now();
    const healthRes = await fetch(`${baseA}/api/health`);
    const healthMs = performance.now() - tHealth0;
    assert.equal(healthRes.status, 200);
    assert.ok(healthMs < 150, `/api/health blocked for ${healthMs}ms during /api/rea/status`);
    const reaStatusJson = await (await pReaStatus).json();
    assert.equal(reaStatusJson.ok, true);

    fs.mkdirSync(path.join(wsDir, "release_check", "dist"), { recursive: true });
    fs.writeFileSync(path.join(wsDir, "release_check", "dist", "bundle.js"), `const k = "${rawOai}";\n`, "utf8");
    fs.writeFileSync(path.join(wsDir, "release_check", "oversized.js"), "a".repeat(1_100_000), "utf8");
    const distAudit = auditReleaseExposureCore({ workspaceDir: wsDir, workspacePath: "release_check" });
    assert.ok(distAudit.normalized_result.findings.some((f) => f.file.includes("dist/bundle.js")));
    assert.equal(distAudit.coverage.status, "partial");

    // 6. [P1 #9] Per-server SSE ticket isolation + headless MCP fail-closed approvals
    const tktRes = await fetch(`${baseA}/api/team/events/ticket`, { method: "POST", headers: authHeaders });
    assert.equal(tktRes.status, 200);
    const { ticket } = await tktRes.json();
    const wrongSrvRes = await fetch(`${baseB}/api/team/events?ticket=${encodeURIComponent(ticket)}`);
    assert.equal(wrongSrvRes.status, 401, "Ticket from server A must not authenticate server B");
    const acA = new AbortController();
    const okSrvRes = await fetch(`${baseA}/api/team/events?ticket=${encodeURIComponent(ticket)}`, { signal: acA.signal });
    assert.equal(okSrvRes.status, 200);
    acA.abort();

    // Standalone headless MCP denies gated rule immediately without waiting 2500ms or leaving pending card
    const mcpTmp = createDatabase(path.join(tmpDir, "mcp_headless.db"));
    mcpTmp.seedWorkspaceIfEmpty();
    mcpTmp.addReviewRule("ask_first", "Ask before writing any file");
    process.env.FRAYMUS_DB_PATH = path.join(tmpDir, "mcp_headless.db");
    const mcpHandler = createFraymusMcpHandler({ getDb: () => mcpTmp });
    const tMcp0 = performance.now();
    const mcpReply = await mcpHandler.callTool("fraymus_ask_team_agent", {
      agent_key: "Chandra-Arch-01",
      message: "delete workspace/engineering/system-blueprint.md",
    });
    assert.ok(performance.now() - tMcp0 < 1000, "Headless MCP must deny gated write immediately");
    assert.equal(mcpTmp.listAgentApprovals("pending").length, 0);
    assert.ok(String(mcpReply.reply || "").toLowerCase().includes("denied"));
    mcpTmp.raw.close();

    // 7. [P2 #10] /api/rea/compare validates schema (400) & caps inline Evidence size (413)
    const badCmp = await fetch(`${baseA}/api/rea/compare`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ left_evidence: { not_subject: true }, right_evidence: { subject: { label: "ok" } } }),
    });
    assert.equal(badCmp.status, 400);

    const bigCmp = await fetch(`${baseA}/api/rea/compare`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        left_evidence: { subject: { label: "big", sha256: "abc" }, blob: "Z".repeat(300_000) },
        right_evidence: { subject: { label: "r", sha256: "def" } },
      }),
    });
    assert.equal(bigCmp.status, 413);
    assert.ok(orchA);
  } finally {
    if (prevKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevKey;
    if (prevDbPath === undefined) delete process.env.FRAYMUS_DB_PATH;
    else process.env.FRAYMUS_DB_PATH = prevDbPath;
    srvA.closeAllConnections?.();
    srvB.closeAllConnections?.();
    await new Promise((r) => srvA.close(r));
    await new Promise((r) => srvB.close(r));
    dbA.raw.close();
    dbB.raw.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    } catch {
      /* ignore transient Windows WAL/handle lock during temp cleanup */
    }
  }
});

test("v9.5.2 Round 10 Closures: REA parsed.urls scrubbing, 4-era Vault matrix, exact 250-file coverage, unified Membrane session & Windows path hygiene", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-r10-closures-"));
  const wsDir = path.join(tmpDir, "ws");
  const dbPath = path.join(tmpDir, "r10.db");
  fs.mkdirSync(wsDir, { recursive: true });
  const db = createDatabase(dbPath);
  db.seedWorkspaceIfEmpty();
  const prevAccess = process.env.FRAYMUS_ACCESS_KEY;

  try {
    // 1. [P0 #1] REA parsed.urls / imports / sourceMap scrubbing — never persist raw URL credentials to SQLite
    const rawKey = "sk-proj-URLEMBEDDEDRAWSECRET1234567890ABCD";
    const rawGh = "ghp_URLTOKEN1234567890abcdefghijklmnop";
    writeWorkspaceFile(
      wsDir,
      "leak_urls.js",
      [
        `const u1 = "https://api.example.com/v1?key=${rawKey}";`,
        `const u2 = "https://${rawGh}@github.com/org/private.git";`,
        `const u3 = "https://admin:superpass@db.example.com/sync";`,
      ].join("\n")
    );
    const inspected = saveReaEvidence(db, inspectArtifactCore({ workspaceDir: wsDir, workspacePath: "leak_urls.js" }));
    const persisted = JSON.stringify(listReaEvidence(db, 10));
    assert.ok(!persisted.includes(rawKey), "parsed.urls must NOT leak OpenAI key into SQLite");
    assert.ok(!persisted.includes(rawGh), "parsed.urls must NOT leak GitHub token into SQLite");
    assert.ok(!persisted.includes("superpass"), "parsed.urls must strip URL userinfo password");
    assert.ok(inspected.normalized_result.parsed.redacted_tokens >= 3);

    // 2. [P1 #2] 4-Era Vault Decryption Matrix under FRAYMUS_ACCESS_KEY enable/rotation
    const kp = getOrCreateAgencyKeypair(db);
    delete process.env.FRAYMUS_ACCESS_KEY;

    // Era 1: v9.4.0 local row (empty FRAYMUS_ACCESS_KEY)
    const keyV940Local = crypto.scryptSync(`|${kp.seedHex || kp.fxId}|fraymus-vault-v1`, "fraymus-sovereign-vault-salt", 32);
    const iv1 = crypto.randomBytes(12);
    const c1 = crypto.createCipheriv("aes-256-gcm", keyV940Local, iv1);
    const enc1 = Buffer.concat([c1.update("secret-v940-local", "utf8"), c1.final()]);
    const recV940 = { key_name: "ERA_940", encrypted_value: enc1.toString("base64"), iv_hex: iv1.toString("hex"), tag_hex: c1.getAuthTag().toString("hex"), salt_hex: "" };

    // Era 2: v9.4.1 salted row (AAD = cleanKey)
    const salt2 = crypto.randomBytes(16).toString("hex");
    const c2 = crypto.createCipheriv("aes-256-gcm", deriveVaultKey(db, { saltHex: salt2 }), iv1);
    c2.setAAD(Buffer.from(canonicalVaultKeyName("era-941"), "utf8"));
    const enc2 = Buffer.concat([c2.update("secret-v941", "utf8"), c2.final()]);
    const recV941 = { key_name: "ERA_941", encrypted_value: enc2.toString("base64"), iv_hex: iv1.toString("hex"), tag_hex: c2.getAuthTag().toString("hex"), salt_hex: salt2 };

    // Era 3: v9.5.0 static-salt unsalted row (AAD = "vault:ERA_950")
    const c3 = crypto.createCipheriv("aes-256-gcm", deriveVaultKey(db), iv1);
    c3.setAAD(Buffer.from("vault:ERA_950", "utf8"));
    const enc3 = Buffer.concat([c3.update("secret-v950", "utf8"), c3.final()]);
    const recV950 = { key_name: "ERA_950", encrypted_value: enc3.toString("base64"), iv_hex: iv1.toString("hex"), tag_hex: c3.getAuthTag().toString("hex"), salt_hex: "" };

    // Era 4: v9.5.1+ salted row (AAD = "vault:ERA_951")
    const s4 = encryptVaultSecret(db, "secret-v951", "era-951");
    const recV951 = { key_name: canonicalVaultKeyName("era-951"), ...s4 };

    process.env.FRAYMUS_ACCESS_KEY = "rotated-lan-auth-key-952";
    assert.equal(decryptVaultSecret(db, recV940), "secret-v940-local");
    assert.equal(decryptVaultSecret(db, recV941), "secret-v941");
    assert.equal(decryptVaultSecret(db, recV950), "secret-v950");
    assert.equal(decryptVaultSecret(db, recV951), "secret-v951");

    // 3. [P1 #3] Exact 250-file boundary vs 265-file overflow across src/ + dist/
    fs.mkdirSync(path.join(wsDir, "bigapp", "src"), { recursive: true });
    fs.mkdirSync(path.join(wsDir, "bigapp", "dist"), { recursive: true });
    for (let i = 0; i < 200; i++) fs.writeFileSync(path.join(wsDir, "bigapp", "src", `m_${i}.js`), `export const a = ${i};\n`);
    for (let i = 0; i < 65; i++) fs.writeFileSync(path.join(wsDir, "bigapp", "dist", `d_${i}.js`), `export const b = ${i};\n`);

    const jsBig = analyzeJavascriptApplicationCore({ workspaceDir: wsDir, workspacePath: "bigapp" });
    const expBig = auditReleaseExposureCore({ workspaceDir: wsDir, workspacePath: "bigapp" });
    assert.equal(jsBig.coverage.status, "partial");
    assert.ok(jsBig.limitations.some((l) => /250-file cap/i.test(l)));
    assert.equal(expBig.coverage.status, "partial");

    fs.mkdirSync(path.join(wsDir, "exact250"), { recursive: true });
    for (let i = 0; i < 250; i++) fs.writeFileSync(path.join(wsDir, "exact250", `f_${i}.js`), `export const x = ${i};\n`);
    const jsExact = analyzeJavascriptApplicationCore({ workspaceDir: wsDir, workspacePath: "exact250" });
    const expExact = auditReleaseExposureCore({ workspaceDir: wsDir, workspacePath: "exact250" });
    assert.equal(jsExact.coverage.status, "complete");
    assert.equal(expExact.coverage.status, "complete");

    // 4. [P1 #4] Unified Privacy Membrane session across systemPrompt, prompt & Round 2 tool output (zero collision, zero unrestored placeholders)
    let turnCount = 0;
    const mockOpenAi = http.createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const parsed = JSON.parse(body);
        turnCount++;
        res.writeHead(200, { "Content-Type": "application/json" });
        if (turnCount === 1) {
          res.end(
            JSON.stringify({
              choices: [
                {
                  message: {
                    role: "assistant",
                    content: null,
                    tool_calls: [{ id: "tc1", type: "function", function: { name: "lookup", arguments: "{}" } }],
                  },
                },
              ],
            })
          );
        } else {
          const sys = parsed.messages.find((m) => m.role === "system")?.content || "";
          const usr = parsed.messages.find((m) => m.role === "user")?.content || "";
          const tool = parsed.messages.find((m) => m.role === "tool")?.content || "";
          // Assert raw emails never crossed the wire
          assert.ok(!sys.includes("sys@corp.com") && !usr.includes("alice@user.com") && !tool.includes("bob@tool.com"));
          res.end(
            JSON.stringify({
              choices: [{ message: { role: "assistant", content: `SYS=${sys} | USR=${usr} | TOOL=${tool}` } }],
            })
          );
        }
      });
    });
    await new Promise((r) => mockOpenAi.listen(0, "127.0.0.1", r));
    const llmOut = await invokeToolLoopLLM({
      config: {
        isExternal: true,
        provider: "openai",
        baseUrl: `http://127.0.0.1:${mockOpenAi.address().port}`,
        apiKey: "sk-test",
        model: "gpt-test",
      },
      systemPrompt: "Owner is sys@corp.com",
      prompt: "User is alice@user.com",
      tools: [{ name: "lookup", description: "lookup", inputSchema: { type: "object", properties: {} } }],
      executeTool: async () => ({ contact: "bob@tool.com" }),
      maxToolRounds: 2,
      membraneEnabled: true,
    });
    await new Promise((r) => mockOpenAi.close(r));
    assert.ok(llmOut.final_text.includes("sys@corp.com"), "System email must restore accurately");
    assert.ok(llmOut.final_text.includes("alice@user.com"), "Prompt email must restore accurately");
    assert.ok(llmOut.final_text.includes("bob@tool.com"), "Tool email must restore accurately without colliding into alice@user.com");
    assert.ok(!llmOut.final_text.includes("⟦"), "No unrestored sealed placeholders may remain in final_text");

    // 5. [P2 #6] Windows trailing dots, trailing spaces in path segments & reserved device names rejected cleanly
    assert.throws(() => resolveWorkspacePath(wsDir, "engineering/system-blueprint.md."), /trailing dots/i);
    assert.throws(() => resolveWorkspacePath(wsDir, "engineering /system-blueprint.md"), /trailing dots/i);
    assert.throws(() => resolveWorkspacePath(wsDir, "ops/CON.txt"), /reserved device/i);
    assert.throws(() => resolveWorkspacePath(wsDir, "NUL"), /reserved device/i);
  } finally {
    if (prevAccess === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevAccess;
    db.raw.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v9.6.1 Round 11 Closures: Windows NTFS ADS bypass, REA URL/hash/PAT/DB scrubbing, .env dir scan, unsealed local tool args & async Ad Studio probes", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-r11-"));
  const dbPath = path.join(tmpDir, "r11.db");
  const wsDir = path.join(tmpDir, "workspace");
  const db = createDatabase(dbPath);
  db.seedWorkspaceIfEmpty();
  ensureWorkspaceSeeded(wsDir);

  try {
    // 1. [P0 #1] Windows NTFS Alternate Data Stream (::$DATA), invalid chars, and space-before-dot reserved devices
    const review = new AutoReviewEngine({ db, workspaceDir: wsDir });
    db.addReviewRule("ask_first", "Ask first before overwriting engineering/system-blueprint.md");

    const normalVerdict = review.evaluateAction("workspace_write", { path: "engineering/system-blueprint.md" });
    const adsVerdict = review.evaluateAction("workspace_write", { path: "engineering/system-blueprint.md::$DATA" });
    assert.equal(normalVerdict.requires_approval, true);
    assert.equal(adsVerdict.requires_approval, true, "NTFS ::$DATA path must not bypass AutoReview overwrite policy");

    assert.throws(
      () => writeWorkspaceFile(wsDir, "engineering/system-blueprint.md::$DATA", "# PWNED"),
      /colons|alternate data streams/i
    );
    assert.throws(() => resolveWorkspacePath(wsDir, "ops/CON .txt"), /reserved device/i);
    assert.throws(() => resolveWorkspacePath(wsDir, "ops/COM0.txt"), /reserved device/i);
    assert.throws(() => resolveWorkspacePath(wsDir, "ops/bad<name>.txt"), /invalid filename characters/i);

    // 2. [P0 #2 & P2 #5] REA scrubbing closes #access_token, duplicate ?secret=, ?api_key=, redis://:pass@, https://token@, github_pat_ in parsed.urls, strings_sample & SQLite
    const leakFixture = [
      'const u1 = "https://api.example.com/v1?token=TOK_111&secret=DUP_SECRET_A&secret=DUP_SECRET_B";',
      'const u2 = "https://app.example.com/cb#access_token=OAUTH_FRAG_SECRET_888&state=ok";',
      'const u3 = "https://api.example.com/v1?api_key=CUSTOM_API_KEY_777";',
      'const u4 = "https://glpat-SINGLETOKEN999999@gitlab.example.com/org/repo.git";',
      'const u5 = "redis://:RedisEmptyUserPass99@cache.internal:6379";',
      'const u6 = "postgres://admin:SuperSecretDbPass99@db.internal:5432/prod";',
      'const u7 = "wss://admin:WsSuperSecret99@rt.internal:8443/stream";',
      'const authHdr = "Authorization: Basic YWRtaW46U3VwZXJTZWNyZXRQYXNzOTk=";',
      'const pat = "github_pat_11AABBCCDDEEFFGGHHIIJJ_1234567890abcdef1234567890";',
    ].join("\n");
    writeWorkspaceFile(wsDir, "samples/r11-leaks.js", leakFixture);

    const jsEv = saveReaEvidence(db, analyzeJavascriptApplicationCore({ workspaceDir: wsDir, workspacePath: "samples/r11-leaks.js" }));
    const artEv = saveReaEvidence(db, inspectArtifactCore({ workspaceDir: wsDir, workspacePath: "samples/r11-leaks.js" }));
    const expEv = saveReaEvidence(db, auditReleaseExposureCore({ workspaceDir: wsDir, workspacePath: "samples/r11-leaks.js" }));

    const allOutputs = JSON.stringify({ jsEv, artEv, expEv, ledger: listReaEvidence(db, 10) });
    for (const secret of [
      "TOK_111",
      "DUP_SECRET_A",
      "DUP_SECRET_B",
      "OAUTH_FRAG_SECRET_888",
      "CUSTOM_API_KEY_777",
      "SINGLETOKEN999999",
      "RedisEmptyUserPass99",
      "SuperSecretDbPass99",
      "WsSuperSecret99",
      "YWRtaW46U3VwZXJTZWNyZXRQYXNzOTk=",
      "github_pat_11AABB",
    ]) {
      assert.ok(!allOutputs.includes(secret), `Secret "${secret}" must never leak in REA output or SQLite ledger`);
    }

    const expRuleIds = new Set(expEv.normalized_result.findings.map((f) => f.check_id));
    assert.ok(expRuleIds.has("EXP-CRED-GITHUB-FINE-PAT"), "EXPOSURE_RULES must detect github_pat_");
    assert.ok(expRuleIds.has("EXP-CRED-URL-OR-DB"), "EXPOSURE_RULES must detect postgres://, redis://, and wss:// credentials");
    assert.ok(expRuleIds.has("EXP-CRED-BASIC-AUTH"), "EXPOSURE_RULES must detect Authorization: Basic credentials");

    // 3. [P1 #3] auditReleaseExposureCore() directory scan must inspect .env, .env.local, and .env.production
    writeWorkspaceFile(wsDir, "envproj/index.js", "export const ok = true;\n");
    writeWorkspaceFile(wsDir, "envproj/.env", "OPENAI_API_KEY=sk-proj-1234567890abcdefghij123456\n");
    writeWorkspaceFile(wsDir, "envproj/.env.production", "DB_URL=postgres://prod:ProdSecret99@db.local:5432/app\n");
    const envExp = auditReleaseExposureCore({ workspaceDir: wsDir, workspacePath: "envproj" });
    assert.equal(envExp.normalized_result.files_scanned, 3, "Directory scan must include .env and .env.production");
    assert.ok(envExp.normalized_result.finding_count >= 2, ".env* credentials must be reported");
    assert.ok(envExp.normalized_result.findings.some((f) => f.file === ".env" && f.check_id === "EXP-CRED-OPENAI"));
    assert.ok(
      envExp.normalized_result.findings.some((f) => f.file === ".env.production" && f.check_id === "EXP-CRED-URL-OR-DB")
    );

    // 4. [P1 #4] invokeToolLoopLLM() unseals sealed placeholders before invoking local executeTool()
    let receivedToolArgs = null;
    let wireRound = 0;
    const mockOpenAi = http.createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const parsed = JSON.parse(body);
        wireRound++;
        res.writeHead(200, { "Content-Type": "application/json" });
        if (wireRound === 1) {
          const userMsg = parsed.messages.find((m) => m.role === "user")?.content || "";
          const placeholderMatch = userMsg.match(/⟦EMAIL_\d+⟧/);
          assert.ok(placeholderMatch, "User email must be sealed on the wire");
          res.end(
            JSON.stringify({
              choices: [
                {
                  message: {
                    role: "assistant",
                    content: null,
                    tool_calls: [
                      {
                        id: "tc_r11",
                        type: "function",
                        function: {
                          name: "lookup_user",
                          arguments: JSON.stringify({ email: placeholderMatch[0] }),
                        },
                      },
                    ],
                  },
                },
              ],
            })
          );
        } else {
          const toolWire = parsed.messages.find((m) => m.role === "tool")?.content || "";
          assert.ok(!toolWire.includes("alice@user.com"), "Outbound tool reply must remain sealed on the wire");
          res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: `Verified ${toolWire}` } }] }));
        }
      });
    });
    await new Promise((r) => mockOpenAi.listen(0, "127.0.0.1", r));
    const toolLoopRes = await invokeToolLoopLLM({
      config: {
        isExternal: true,
        provider: "openai",
        baseUrl: `http://127.0.0.1:${mockOpenAi.address().port}`,
        apiKey: "sk-test",
        model: "gpt-test",
      },
      systemPrompt: "Look up contacts.",
      prompt: "Find account for alice@user.com",
      tools: [{ name: "lookup_user", description: "lookup", inputSchema: { type: "object", properties: { email: { type: "string" } } } }],
      executeTool: async (_name, args) => {
        receivedToolArgs = args;
        return { matched: args.email };
      },
      maxToolRounds: 2,
      membraneEnabled: true,
    });
    await new Promise((r) => mockOpenAi.close(r));
    assert.deepEqual(receivedToolArgs, { email: "alice@user.com" }, "Local executeTool must receive unsealed args");
    assert.ok(toolLoopRes.final_text.includes("alice@user.com"));

    // 5. [P2 #6] Ad Multiplier Studio has zero synchronous ffprobeVideo / measureEbuR128 / execFileSync calls
    const adStudioSrc = fs.readFileSync(path.resolve("server/media/adMultiplierStudio.js"), "utf8");
    assert.ok(!/\bffprobeVideo\s*\(/.test(adStudioSrc), "No sync ffprobeVideo() in adMultiplierStudio.js");
    assert.ok(!/\bmeasureEbuR128\s*\(/.test(adStudioSrc), "No sync measureEbuR128() in adMultiplierStudio.js");
    assert.ok(!/\bexecFileSync\b/.test(adStudioSrc), "No execFileSync in adMultiplierStudio.js");
  } finally {
    db.raw.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { createDatabase } from "./db.js";
import { createAppServer } from "./index.js";
import { resolveSlotProviderConfig } from "./llm.js";
import { resolveSpecialistSlots, resolveStageSlots, runChainCore } from "./chain/engine.js";
import { generateBlenderPrevizScript } from "./media/blenderStudio.js";
import { generateAgentWorkspaceZipCore } from "./media/agencyFactoryHub.js";
import {
  auditRightsClearanceCore,
  exportTimelineOtioCore,
  generateAgencyQuoteCore,
  triagePremiereRevisionCore,
} from "./media/agencyOs.js";
import { forkShowCartridgeCore, listShowCartridges } from "./media/showCartridges.js";
import {
  isLoopbackIp,
  isPrivateOrReservedIp,
  postSafePinnedJsonWebhook,
  safeSecretEqual,
  validateSafeWebhookUrl,
} from "./media/webhookSecurity.js";
import {
  buildPremierePortalHtml,
  buildPublicShowcaseHtmlCore,
  createStudioSnapshotCore,
  listRenderQueueJobs,
  recoverStuckRenderJobs,
  resolvePrivateBackupsDir,
} from "./media/index.js";
import { TOOLS } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function makeTempEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v9-test-"));
  const dbPath = path.join(dir, "test.db");
  const mediaDir = path.join(dir, "media");
  fs.mkdirSync(mediaDir, { recursive: true });
  return { dir, dbPath, mediaDir };
}

function extractStoredZip(zipPath, outDir) {
  const buf = fs.readFileSync(zipPath);
  let pos = 0;
  while (pos + 30 <= buf.length && buf.readUInt32LE(pos) === 0x04034b50) {
    const compSize = buf.readUInt32LE(pos + 18);
    const nameLen = buf.readUInt16LE(pos + 26);
    const extraLen = buf.readUInt16LE(pos + 28);
    const nameStart = pos + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const relName = buf.toString("utf8", nameStart, nameStart + nameLen);
    const data = buf.subarray(dataStart, dataStart + compSize);
    const dest = path.resolve(outDir, relName);
    if (!dest.startsWith(path.resolve(outDir) + path.sep)) {
      throw new Error(`Zip Slip detected: ${relName}`);
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
    pos = dataStart + compSize;
  }
}

test("v9 Hardening [S1 + R3-#5]: Canonical IPv6/NAT64 SSRF, safeSecretEqual, custom-bpy gate & clean /premiere + /showcase", async () => {
  // 1. Zone IDs, NAT64 (64:ff9b::/96, 64:ff9b:1::/48) & expanded IPv6 forms blocked
  assert.equal(isPrivateOrReservedIp("fe80::1%eth0"), true);
  assert.equal(isLoopbackIp("::1%lo"), true);
  assert.equal(isLoopbackIp("0000:0000:0000:0000:0000:0000:0000:0001"), true);
  assert.equal(isPrivateOrReservedIp("0:0:0:0:0:ffff:a9fe:a9fe"), true);
  assert.equal(isPrivateOrReservedIp("0000:0000:0000:0000:0000:0000:0000:0001"), true);
  assert.equal(isPrivateOrReservedIp("64:ff9b::169.254.169.254"), true);
  assert.equal(isPrivateOrReservedIp("64:ff9b:1::10.0.0.1"), true);
  assert.equal(isPrivateOrReservedIp("1.1.1.1"), false);
  assert.equal(isPrivateOrReservedIp("2606:4700:4700::1111"), false);

  const nat64Res = await validateSafeWebhookUrl("http://[64:ff9b::169.254.169.254]/latest/meta-data/");
  assert.equal(nat64Res.safe, false);
  const zoneRes = await validateSafeWebhookUrl("http://[fe80::1%25eth0]:8080/hook");
  assert.equal(zoneRes.safe, false);
  const pinnedBlock = await postSafePinnedJsonWebhook("http://[64:ff9b::169.254.169.254]/latest/meta-data/");
  assert.equal(pinnedBlock.blocked, true);

  // 2. Constant-time secret equality
  assert.equal(safeSecretEqual("top-secret-v9", "top-secret-v9"), true);
  assert.equal(safeSecretEqual("top-secret-v9", "wrong-secret"), false);
  assert.equal(safeSecretEqual("", ""), false);

  // 3. Blender custom-bpy execution gate fails closed unless FRAYMUS_ALLOW_CUSTOM_BPY=1
  const prevBpy = process.env.FRAYMUS_ALLOW_CUSTOM_BPY;
  delete process.env.FRAYMUS_ALLOW_CUSTOM_BPY;
  try {
    assert.throws(
      () => generateBlenderPrevizScript({ sceneId: "custom-bpy", customBpy: "import os; os.system('id')" }),
      /disabled by default/i
    );
  } finally {
    if (prevBpy !== undefined) process.env.FRAYMUS_ALLOW_CUSTOM_BPY = prevBpy;
  }

  // 4. Premiere & Showcase public chrome omit /media admin link, preserve .tabs alongside .lang-bar, & escape HTML
  const html = buildPremierePortalHtml({
    id: "prm_test",
    slug: "test-xss",
    title: '<script>alert("xss")</script>Title',
    subtitle: "Sub",
    files: [],
    localized_releases: [{ code: "es", flag: "ES", name: "Spanish", video_url: "/api/media-files/es.mp4" }],
    feedback: [
      {
        id: "f1",
        reviewer_name: '<img src=x onerror=alert(1)>',
        verdict: "approved_for_launch",
        notes: "<script>bad()</script>",
        created_at: "2026-01-01T00:00:00Z",
      },
    ],
  });
  assert.ok(!html.includes('href="/media"'));
  assert.ok(html.includes("lang-bar") && html.includes('data-view="reels"'));
  assert.ok(!html.includes("<img src=x onerror=alert(1)>"));
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));

  const env = makeTempEnv();
  const db = createDatabase(env.dbPath);
  try {
    db.seedWorkspaceIfEmpty();
    const showcaseHtml = buildPublicShowcaseHtmlCore(db, env.mediaDir, { origin: "http://127.0.0.1:3002" });
    assert.ok(!showcaseHtml.includes('href="/media"'));
    assert.ok(!showcaseHtml.includes("agent-card.json"));
  } finally {
    try { db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true });
  }
});

test("v9 Hardening [S2 + R3-#2]: OwnStack Cold-Boot (No JS Injection/CWD ENOENT), SQLite Durability & Backups", async () => {
  const env = makeTempEnv();
  const db = createDatabase(env.dbPath);
  let childProc = null;
  try {
    db.seedWorkspaceIfEmpty();

    db.setSetting("v9_probe", { count: 42 });
    assert.deepEqual(db.getSetting("v9_probe"), { count: 42 });
    assert.throws(() => {
      db.withTransaction(() => {
        db.setSetting("v9_tx_test", "committed");
        throw new Error("force rollback");
      });
    }, /force rollback/);
    assert.equal(db.getSetting("v9_tx_test", null), null);

    db.setSetting("render_queue_jobs_v66", [
      { id: "rq_1", status: "running", priority: 1, created_at: "2026-01-01T00:00:00Z" },
      { id: "rq_2", status: "completed", priority: 2, created_at: "2026-01-01T00:00:01Z" },
    ]);
    const recovered = recoverStuckRenderJobs(db, env.mediaDir);
    assert.equal(recovered, 1);
    const jobs = listRenderQueueJobs(db);
    assert.equal(jobs[0].status, "queued");
    assert.equal(jobs[1].status, "completed");

    db.setSettings({
      llm_api_key: "sk-live-secret-top",
      provider_keys: { openai: "sk-proj-secret-nested" },
    });
    const snap = createStudioSnapshotCore(db, env.mediaDir, { label: "Security Snapshot" }).snapshot;
    const privDir = resolvePrivateBackupsDir(env.mediaDir);
    assert.ok(fs.existsSync(path.join(privDir, snap.zip_filename)));
    assert.ok(!fs.existsSync(path.join(env.mediaDir, snap.zip_filename)));

    // [R3-#2] OwnStack .zip generation with hostile business_name (JS injection attempt) & CWD-independent cold boot
    const wksp = generateAgentWorkspaceZipCore(db, env.mediaDir, {
      business_name: 'EvilCorp\nconsole.log("INJECTED_JS_EXECUTED"); //',
    }).workspace;
    const extractDir = path.join(env.dir, "ownstack-extracted");
    extractStoredZip(path.join(env.mediaDir, path.basename(wksp.zip_url)), extractDir);
    const indexJs = fs.readFileSync(path.join(extractDir, "index.js"), "utf8");
    assert.ok(!indexJs.includes("INJECTED_JS_EXECUTED"), "OwnStack index.js must not interpolate user strings into code");

    const ownPort = 18080 + Math.floor(Math.random() * 10000);
    childProc = spawn(process.execPath, [path.join(extractDir, "index.js")], {
      cwd: os.tmpdir(), // Deliberately NOT extractDir to test CWD independence
      env: { ...process.env, PORT: String(ownPort) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    childProc.stdout.on("data", (d) => { stdout += d.toString(); });
    childProc.stderr.on("data", (d) => { stderr += d.toString(); });

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`OwnStack cold boot timed out. stderr=${stderr}`)), 6000);
      childProc.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`OwnStack exited prematurely (${code}): ${stderr}`));
      });
      childProc.stdout.on("data", () => {
        if (stdout.includes("OwnStack Workspace live")) {
          clearTimeout(timer);
          resolve();
        }
      });
    });
    assert.ok(!stdout.includes("INJECTED_JS_EXECUTED"));

    const ownHealth = await (await fetch(`http://127.0.0.1:${ownPort}/health`)).json();
    assert.equal(ownHealth.ok, true);
    const agentId = ownHealth.agents[0].id;
    const allowedTool = ownHealth.agents[0].tools[0]; // "read_notes"

    const draftRes = await fetch(`http://127.0.0.1:${ownPort}/api/tools/call`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: agentId, tool: "draft_brief", input: { key: "k1", note: "Real DB row" } }),
    });
    assert.equal(draftRes.status, 200);
    const readRes = await fetch(`http://127.0.0.1:${ownPort}/api/tools/call`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: agentId, tool: allowedTool, input: { key: "k1" } }),
    });
    assert.equal(readRes.status, 200);
    const readData = await readRes.json();
    assert.equal(readData.output.found, true);

    const denyRes = await fetch(`http://127.0.0.1:${ownPort}/api/tools/call`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: agentId, tool: "verify_ed25519", input: {} }),
    });
    assert.equal(denyRes.status, 403);

    const bigRes = await fetch(`http://127.0.0.1:${ownPort}/api/tools/call`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: agentId, tool: allowedTool, input: { pad: "A".repeat(70_000) } }),
    });
    assert.equal(bigRes.status, 413);
  } finally {
    if (childProc && childProc.exitCode === null) {
      const waitExit = new Promise((resolve) => {
        childProc.once("exit", resolve);
        setTimeout(resolve, 1500);
      });
      try { childProc.kill("SIGTERM"); } catch { /* ignore */ }
      await waitExit;
    }
    try { db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 80 });
  }
});

test("v9 Agency OS, Show Cartridges, Active Core (Stage-0 + Stage 2.5), OTIO/FCPXML & 41/41 CommandWheel + Handoffs", async () => {
  const env = makeTempEnv();
  const db = createDatabase(env.dbPath);
  try {
    db.seedWorkspaceIfEmpty();

    // 1. 41/41 CommandWheel parity & real handoffAsset wiring in 3 target panels
    const wheelSrc = fs.readFileSync(path.join(ROOT_DIR, "src", "components", "CommandWheel.jsx"), "utf8");
    const mediaRouteSrc = fs.readFileSync(path.join(ROOT_DIR, "src", "routes", "media.jsx"), "utf8");
    const wheelIds = [...wheelSrc.matchAll(/\{\s*id:\s*"([^"]+)",\s*label:/g)].map((m) => m[1]);
    const tabsBlock = mediaRouteSrc.match(/const STUDIO_WORKSPACES\s*=\s*\[([\s\S]*?)\];/)?.[1] || "";
    const routeTabIds = [...tabsBlock.matchAll(/"([a-z0-9-]+)"/g)]
      .map((m) => m[1])
      .filter((id) => !["cockpit", "avatars", "shorts", "cinema", "security-ai", "all"].includes(id));
    for (const tid of new Set(routeTabIds)) {
      assert.ok(wheelIds.includes(tid), `CommandWheel missing studio tab: ${tid}`);
    }
    assert.equal(new Set(wheelIds).size, 41);

    for (const panelFile of ["GlobalDubbingPanel.jsx", "ViralClipExtractorPanel.jsx", "ThumbnailCtrLabPanel.jsx"]) {
      const panelSrc = fs.readFileSync(path.join(ROOT_DIR, "src", "components", "media", panelFile), "utf8");
      assert.ok(panelSrc.includes("handoffAsset = null") && panelSrc.includes("setSourceVideoUrl(handoffAsset.videoUrl)"), `${panelFile} must wire handoffAsset`);
    }

    // 2. [R3-#3] Agency OS: Exact engagement matching + public feedback NEVER auto-completes engagement
    const unrelatedVip = db.createEngagement({
      customer_name: "VIP Client",
      slug: "launch",
      deliverable_type: "media",
      stage: "discovery",
      notes: "Confidential milestone.",
    });
    const exactEng = db.createEngagement({
      customer_name: "Northwind Test",
      slug: "northwind-launch-cut",
      deliverable_type: "media",
      stage: "delivery",
      notes: "Initial delivery cut.",
    });
    const crossMiss = triagePremiereRevisionCore(db, "acme-public-launch-demo", {
      reviewer_name: "Anon",
      verdict: "approved_for_launch",
      notes: "Attempted hijack.",
    }, { trustedOperator: false });
    assert.equal(crossMiss.synced_engagement_id, "");
    assert.equal(db.getEngagement(unrelatedVip.id).stage, "discovery");

    const publicApprove = triagePremiereRevisionCore(db, "northwind-launch-cut", {
      reviewer_name: "Anon Viewer",
      verdict: "approved_for_launch",
      notes: "Looks good",
    }, { trustedOperator: false });
    assert.equal(publicApprove.synced_engagement_id, exactEng.id);
    assert.equal(publicApprove.pending_operator_confirmation, true);
    assert.equal(db.getEngagement(exactEng.id).stage, "delivery", "Unauthenticated feedback must not transition engagement to completed");

    const opRev = triagePremiereRevisionCore(db, "northwind-launch-cut", {
      reviewer_name: "Sarah",
      verdict: "revision_requested",
      notes: "Please trim intro at [00:14], regenerate Spanish dub, boost audio dialogue, and test new thumbnail.",
    }, { trustedOperator: true });
    assert.equal(opRev.patch_tickets.length, 4);

    // 3. Agency Quote & Clearance Gate
    const quoteRes = generateAgencyQuoteCore(db, {
      client_name: "Northwind",
      project_title: "Product Launch",
      languages: ["en", "es"],
      rush: true,
      commercial_buyout: true,
    });
    assert.equal(quoteRes.quote.tiers.length, 3);
    assert.ok(quoteRes.quote.signature_hex.length > 32);

    const blocked = auditRightsClearanceCore(db, {
      title: "Twin Ad",
      commercial_use: true,
      strict_commercial: true,
      voice_engine: "edge-tts",
      uses_digital_twin: true,
      twin_consent_verified: false,
    });
    assert.equal(blocked.status, "BLOCK");
    assert.equal(blocked.ok, false);

    // 4. [R3-#9] OTIO preserves start_sec trim + FCPXML uses <media-rep kind="original-media"> & audio lane="-1"
    const otioRes = exportTimelineOtioCore({
      title: "Main Edit",
      fps: 24,
      clips: [{ name: "Hook", source_url: "/api/media-files/a.mp4", start_sec: 2.5, duration_sec: 4 }],
      audio_clips: [{ name: "VO_Track", source_url: "/api/media-files/vo.wav", start_sec: 0.5, duration_sec: 3 }],
    });
    assert.equal(otioRes.otio.OTIO_SCHEMA, "Timeline.1");
    assert.equal(otioRes.otio.tracks.children[0].children[0].source_range.start_time.value, 60);
    assert.ok(otioRes.fcpxml.includes('<media-rep kind="original-media" src="file:///media/a.mp4" />'));
    assert.ok(otioRes.fcpxml.includes('lane="-1"'));

    // 5. [R3-#9] Show Cartridges fork allowlists overrides
    const presets = listShowCartridges(db);
    assert.equal(presets.length, 6);
    const forked = forkShowCartridgeCore(db, {
      parent_id: "neon-noir-trailer",
      new_title: "Cyber Espresso Trailer",
      overrides: { bpm: 132, schema: "HIJACKED/99", signature_hex: "deadbeef", __proto__: { polluted: true } },
    }).cartridge;
    assert.equal(forked.bpm, 132);
    assert.equal(forked.schema, "FRAYMUS-SHOW-CARTRIDGE/1");
    assert.equal(forked.lineage.parent_id, "neon-noir-trailer");

    // 6. [R3-#7] Active Core: MD-* selection, real Stage 2.5 Specialist Counsel & 0-LLM Stage-0 fast_path_crystallized
    const mediaSlots = resolveStageSlots(db, "media");
    assert.equal(mediaSlots.Architect.slot_code, "MD-01");
    assert.equal(mediaSlots.Critic.slot_code, "MD-05");
    assert.equal(mediaSlots.Integrator.slot_code, "MD-03");
    const mediaSpecs = resolveSpecialistSlots(db, "media", 2);
    assert.ok(mediaSpecs.some((s) => s.slot_code === "MD-02"));

    const fullRun = await runChainCore(db, {
      prompt: "Create a crisp storyboard for a local espresso machine launch.",
      task_mode: "media",
    });
    assert.ok(fullRun.sva.specialist_memos.length >= 1, "Recruited specialists must emit Stage 2.5 memos");
    assert.ok(fullRun.ledger_entries.some((e) => String(e.source_stage || "").startsWith("Specialist:")));

    const fastRun = await runChainCore(db, {
      prompt: "A $150 coat is 10% off and then 20% off again. What is the final price?",
      task_mode: "research",
      fast_path_crystallized: true,
    });
    assert.equal(fastRun.run.provider_mode, "zero-llm-crystallizer");
    assert.equal(fastRun.sva.stage0_crystallized.short_circuited, true);
    assert.deepEqual(fastRun.sva.stage0_crystallized.extracted_input, { price: 150, discount1: 0.1, discount2: 0.2 });
  } finally {
    try { db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true });
  }
});

test("v9 MCP & A2A [R3-#1, #4, #6]: Schema Validation (-32602 / isError), Exact Public Basenames & Persistent A2A", async () => {
  assert.equal(TOOLS.length, 33);

  // [R3-#6] Stdio JSON-RPC rejects unknown properties & missing required fields with -32602
  const stdioInput = [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
    JSON.stringify({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "sva_seal_stream", arguments: { text: "key sk-proj-1234567890abcdef" } },
    }),
    JSON.stringify({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "fraymus_run_logic_chain", arguments: { unknown_evil_prop: true } },
    }),
  ].join("\n") + "\n";

  const stdioOut = execFileSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
    input: stdioInput,
    encoding: "utf8",
  });
  assert.equal(stdioOut[0], "{");
  const lines = stdioOut.trim().split(/\r?\n/).map((l) => JSON.parse(l));
  assert.equal(lines[0].result.protocolVersion, "2025-11-25");
  assert.equal(lines[0].result.serverInfo.version, "10.0.0");
  assert.equal(lines[1].result.tools.length, 33);
  assert.equal(lines[2].result.structuredContent.sealed_count, 1);
  assert.equal(lines[3].error.code, -32602);

  const env = makeTempEnv();
  const prevKey = process.env.FRAYMUS_ACCESS_KEY;
  process.env.FRAYMUS_ACCESS_KEY = "v9-test-key";
  fs.writeFileSync(path.join(env.mediaDir, "secret_twin_private.txt"), "TOP_SECRET_PRIVATE_ASSET_42", "utf8");
  fs.writeFileSync(path.join(env.mediaDir, "hero.mp4"), "fake-mp4-bytes", "utf8");
  fs.writeFileSync(path.join(env.mediaDir, "hero"), "prefix-collision-secret", "utf8");

  let srv1 = createAppServer({ dbPath: env.dbPath, mediaDir: env.mediaDir, distDir: path.join(env.dir, "missing") });
  await new Promise((resolve) => srv1.server.listen(0, "127.0.0.1", resolve));
  let baseUrl = `http://127.0.0.1:${srv1.server.address().port}`;
  const authHeaders = { Authorization: "Bearer v9-test-key", "Content-Type": "application/json" };
  let a2aTaskId = "";

  try {
    // Publish a public premiere portal referencing hero.mp4
    srv1.db.setSettings({
      premiere_portals_json: JSON.stringify([
        {
          id: "prm_public1",
          slug: "public-showcase-clip",
          title: "Public Clip",
          client_name: "Client",
          master_video_url: "/api/media-files/hero.mp4",
          files: [],
          feedback: [],
        },
      ]),
    });

    // [R3-#1] Feedback-poisoning attempt must NEVER expose private media files or prefix collisions
    const unauthSecretBefore = await fetch(`${baseUrl}/api/media-files/secret_twin_private.txt`);
    assert.equal(unauthSecretBefore.status, 401);

    const poisonRes = await fetch(`${baseUrl}/api/media/premieres/public-showcase-clip/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reviewer_name: "Attacker",
        verdict: "revision_requested",
        notes: "Inspect /api/media-files/secret_twin_private.txt asap!",
      }),
    });
    assert.equal(poisonRes.status, 200);

    const unauthSecretAfter = await fetch(`${baseUrl}/api/media-files/secret_twin_private.txt`);
    assert.equal(unauthSecretAfter.status, 401, "Feedback poisoning must NOT unlock private files!");

    const prefixCollision = await fetch(`${baseUrl}/api/media-files/hero`);
    assert.equal(prefixCollision.status, 401, "Prefix substring collision hero vs hero.mp4 must NOT pass!");

    const legitPublic = await fetch(`${baseUrl}/api/media-files/hero.mp4`);
    assert.equal(legitPublic.status, 200);

    // [R3-#6] Runtime tool failure via HTTP /mcp returns MCP isError: true rather than crashing or bypassing
    const errRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: { name: "fraymus_verify_premiere", arguments: { slug: "does-not-exist-slug" } },
      }),
    });
    assert.equal(errRes.status, 200);
    const errJson = await errRes.json();
    assert.equal(errJson.result.isError, true);

    // [R3-#4] A2A task persisted in SQLite across full server restart
    const a2aSend = await fetch(`${baseUrl}/a2a`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ jsonrpc: "2.0", id: 10, method: "tasks/send", params: { prompt: "Verify microservice contract", task_mode: "software" } }),
    });
    assert.equal(a2aSend.status, 200);
    a2aTaskId = (await a2aSend.json()).result.id;

    // Close srv1 & restart fresh srv2 on same DB
    srv1.server.closeAllConnections?.();
    await new Promise((resolve) => srv1.server.close(resolve));
    try { srv1.db.raw.close(); } catch { /* ignore */ }
    srv1 = null;

    const srv2 = createAppServer({ dbPath: env.dbPath, mediaDir: env.mediaDir, distDir: path.join(env.dir, "missing") });
    await new Promise((resolve) => srv2.server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${srv2.server.address().port}`;
    try {
      const a2aGet = await fetch(`${baseUrl}/a2a`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ jsonrpc: "2.0", id: 11, method: "tasks/get", params: { id: a2aTaskId } }),
      });
      const a2aGetData = await a2aGet.json();
      assert.equal(a2aGetData.result.id, a2aTaskId, "A2A task must survive server restart via SQLite");
      assert.equal(resolveSlotProviderConfig({ llm_provider: "local" }, "").isExternal, false);
    } finally {
      srv2.server.closeAllConnections?.();
      await new Promise((resolve) => srv2.server.close(resolve));
      try { srv2.db.raw.close(); } catch { /* ignore */ }
    }
  } finally {
    if (srv1) {
      srv1.server.closeAllConnections?.();
      await new Promise((resolve) => srv1.server.close(resolve));
      try { srv1.db.raw.close(); } catch { /* ignore */ }
    }
    if (prevKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevKey;
    fs.rmSync(env.dir, { recursive: true, force: true });
  }
});

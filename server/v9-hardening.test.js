import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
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

test("v9 Hardening [S1]: IPv6 zone-ID SSRF check, safeSecretEqual, custom-bpy fail-closed & clean /premiere + /showcase", async () => {
  // 1. IPv6 zone-ID + private/loopback classifier
  assert.equal(isPrivateOrReservedIp("fe80::1%eth0"), true);
  assert.equal(isLoopbackIp("::1%lo"), true);
  assert.equal(isPrivateOrReservedIp("1.1.1.1"), false);
  const zoneRes = await validateSafeWebhookUrl("http://[fe80::1%25eth0]:8080/hook");
  assert.equal(zoneRes.safe, false);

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

test("v9 Hardening [S2]: SQLite durability (getSetting/setSetting/withTransaction), private backup dir & stuck-job recovery", () => {
  const env = makeTempEnv();
  const db = createDatabase(env.dbPath);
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
  } finally {
    try { db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true });
  }
});

test("v9 Agency OS, Show Cartridges, Active Agentic Core, OwnStack Server & 41/41 CommandWheel Parity", async () => {
  const env = makeTempEnv();
  const db = createDatabase(env.dbPath);
  try {
    db.seedWorkspaceIfEmpty();

    // 1. 41/41 CommandWheel parity against STUDIO_WORKSPACES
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

    // 2. Agency OS: Revision Triage + Engagement Sync
    const eng = db.createEngagement({
      customer_name: "Northwind Test",
      slug: "northwind-launch",
      deliverable_type: "media",
      stage: "delivery",
      notes: "Initial delivery cut.",
    });
    const triage = triagePremiereRevisionCore(db, "northwind-launch-cut", {
      reviewer_name: "Sarah",
      verdict: "revision_requested",
      notes: "Please trim intro at [00:14], regenerate Spanish dub, boost audio dialogue, and test new thumbnail.",
    });
    assert.equal(triage.patch_tickets.length, 4);
    assert.equal(triage.synced_engagement_id, eng.id);
    const updatedEng = db.getEngagement(eng.id);
    assert.ok(updatedEng.notes.includes("REVISION_REQUESTED"));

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

    // 4. OTIO + FCPXML Export
    const otioRes = exportTimelineOtioCore({
      title: "Main Edit",
      fps: 24,
      clips: [{ name: "Hook", source_url: "/api/media-files/a.mp4", duration_sec: 4 }],
    });
    assert.equal(otioRes.otio.OTIO_SCHEMA, "Timeline.1");
    assert.ok(otioRes.fcpxml.includes('<fcpxml version="1.10">'));

    // 5. Show Cartridges & Ed25519 Fork Lineage
    const presets = listShowCartridges(db);
    assert.equal(presets.length, 6);
    const forked = forkShowCartridgeCore(db, {
      parent_id: "neon-noir-trailer",
      new_title: "Cyber Espresso Trailer",
    }).cartridge;
    assert.equal(forked.lineage.parent_id, "neon-noir-trailer");
    assert.ok(forked.signature_hex.length > 32);

    // 6. OwnStack runnable .zip generated
    const wksp = generateAgentWorkspaceZipCore(db, env.mediaDir, { business_name: "Northwind Goods" }).workspace;
    assert.ok(fs.existsSync(path.join(env.mediaDir, path.basename(wksp.zip_url))));

    // 7. Active Agentic Core: MD-* media slot selection + Specialists + Stage-0 Crystallizer
    const mediaSlots = resolveStageSlots(db, "media");
    assert.equal(mediaSlots.Architect.slot_code, "MD-01");
    assert.equal(mediaSlots.Critic.slot_code, "MD-05");
    assert.equal(mediaSlots.Integrator.slot_code, "MD-03");
    const mediaSpecs = resolveSpecialistSlots(db, "media", 2);
    assert.ok(mediaSpecs.some((s) => s.slot_code === "MD-02"));

    const cskRun = await runChainCore(db, {
      prompt: "A $150 coat is 10% off and then 20% off again. What is the final price?",
      task_mode: "research",
    });
    assert.ok(cskRun.sva.stage0_crystallized);
    assert.equal(cskRun.sva.stage0_crystallized.skill_name, "stacked-discount-router");
    assert.ok(cskRun.sva.specialists_recruited.length >= 1);
  } finally {
    try { db.raw.close(); } catch { /* ignore */ }
    fs.rmSync(env.dir, { recursive: true, force: true });
  }
});

test("v9 MCP & A2A: 16-Tool Stdio JSON-RPC 2.0 + Streamable HTTP /mcp, /a2a & Rate-Limited Public Endpoints", async () => {
  assert.equal(TOOLS.length, 16);
  for (const t of TOOLS) {
    assert.ok(t.title && t.description, `tool ${t.name} missing title/description`);
    assert.ok(t.annotations && typeof t.annotations.readOnlyHint === "boolean");
    assert.equal(t.inputSchema.additionalProperties, false, `tool ${t.name} must set additionalProperties: false`);
    assert.equal(t.outputSchema?.type, "object", `tool ${t.name} missing outputSchema`);
  }

  const stdioInput = [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
    JSON.stringify({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "sva_seal_stream", arguments: { text: "key sk-proj-1234567890abcdef" } },
    }),
  ].join("\n") + "\n";

  const stdioOut = execFileSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
    input: stdioInput,
    encoding: "utf8",
  });
  assert.equal(stdioOut[0], "{", "stdio MCP stdout byte 0 must be '{'");
  const lines = stdioOut.trim().split(/\r?\n/).map((l) => JSON.parse(l));
  assert.equal(lines[0].result.protocolVersion, "2025-11-25");
  assert.equal(lines[0].result.serverInfo.version, "9.0.0");
  assert.equal(lines[1].result.tools.length, 16);
  assert.equal(lines[2].result.structuredContent.sealed_count, 1);

  const env = makeTempEnv();
  const prevKey = process.env.FRAYMUS_ACCESS_KEY;
  process.env.FRAYMUS_ACCESS_KEY = "v9-test-key";
  const { server, db } = createAppServer({ dbPath: env.dbPath, mediaDir: env.mediaDir, distDir: path.join(env.dir, "missing") });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const authHeaders = { Authorization: "Bearer v9-test-key", "Content-Type": "application/json" };

  try {
    const unauthMcp = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(unauthMcp.status, 401);

    const mcpList = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpList.status, 200);
    const mcpListData = await mcpList.json();
    assert.equal(mcpListData.result.tools.length, 16);

    const mcpHealth = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "fraymus_health_summary", arguments: {} } }),
    });
    const mcpHealthData = await mcpHealth.json();
    assert.equal(mcpHealthData.result.structuredContent.version, "9.0.0");

    const a2aSend = await fetch(`${baseUrl}/a2a`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ jsonrpc: "2.0", id: 10, method: "tasks/send", params: { prompt: "Verify microservice contract", task_mode: "software" } }),
    });
    assert.equal(a2aSend.status, 200);
    const a2aSendData = await a2aSend.json();
    assert.equal(a2aSendData.result.status.state, "completed");
    const taskId = a2aSendData.result.id;

    const a2aGet = await fetch(`${baseUrl}/a2a`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ jsonrpc: "2.0", id: 11, method: "tasks/get", params: { id: taskId } }),
    });
    const a2aGetData = await a2aGet.json();
    assert.equal(a2aGetData.result.id, taskId);

    const quoteRes = await fetch(`${baseUrl}/api/agency/quote`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ client_name: "ACME", project_title: "Launch Reel" }),
    });
    assert.equal(quoteRes.status, 201);

    assert.equal(resolveSlotProviderConfig({ llm_provider: "local" }, "").isExternal, false);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    try { db.raw.close(); } catch { /* ignore */ }
    if (prevKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevKey;
    fs.rmSync(env.dir, { recursive: true, force: true });
  }
});

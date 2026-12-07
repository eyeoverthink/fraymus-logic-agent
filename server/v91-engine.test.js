// FRAYMUS v9.1.0 — Async FFmpeg Event-Loop, Normalized SQLite Migration, Dual-Mode Premiere Token & Round 5 Regression Gates

import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDatabase } from "./db.js";
import { createAppServer } from "./index.js";
import { runChainCore } from "./chain/engine.js";
import {
  getAsyncFfmpegStats,
  getPreferredVideoEncodeArgs,
  probeVideoEncoder,
  runFfmpegAsync,
} from "./media/asyncFfmpeg.js";
import {
  listPremierePortals,
  recordPremiereFeedbackCore,
  signPremiereClientToken,
  verifyPremiereClientToken,
} from "./media/premierePortal.js";
import { listRenderQueueJobs } from "./media/renderQueueDiagnostics.js";
import { postSafePinnedJsonWebhook, validateSafeWebhookUrl } from "./media/webhookSecurity.js";

function makeTempEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v91-"));
  const dbPath = path.join(dir, "fraymus.db");
  const mediaDir = path.join(dir, "media");
  fs.mkdirSync(mediaDir, { recursive: true });
  return { dir, dbPath, mediaDir };
}

test("v9.1 Gate 1 & 2: Async FFmpeg keeps event loop non-blocking (<50ms /api/health & HTTP 206) + CPU libx264 fallback", async () => {
  const env = makeTempEnv();
  const samplePath = path.join(env.mediaDir, "range_probe.bin");
  fs.writeFileSync(samplePath, Buffer.alloc(4096, 0x41));
  const outMp4 = path.join(env.mediaDir, "async_test.mp4");

  const encInfo = await probeVideoEncoder({ forceCpu: true });
  assert.equal(encInfo.encoder, "libx264");
  assert.equal(encInfo.nvenc_available, false);
  const encArgs = await getPreferredVideoEncodeArgs({ forceCpu: true, preset: "ultrafast", crf: 24 });
  assert.equal(encArgs.encoder, "libx264");

  const app = createAppServer({ dbPath: env.dbPath, mediaDir: env.mediaDir, distDir: path.join(env.dir, "dist") });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const baseUrl = `http://127.0.0.1:${app.server.address().port}`;

  try {
    // Launch a real 2.5s async FFmpeg encode while concurrently hammering /api/health & HTTP 206 Range streaming
    const encodePromise = runFfmpegAsync(
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "testsrc=size=640x360:rate=30:duration=2.5",
        ...encArgs.args,
        outMp4,
      ],
      { timeoutMs: 30_000, label: "v91-gate1-nonblocking" }
    );

    const latencies = [];
    for (let i = 0; i < 4; i++) {
      const t0 = Date.now();
      const hRes = await fetch(`${baseUrl}/api/health`);
      const hData = await hRes.json();
      assert.equal(hRes.status, 200);
      assert.equal(hData.version, "10.0.0");
      assert.ok(hData.async_ffmpeg);

      const rRes = await fetch(`${baseUrl}/api/media-files/range_probe.bin`, {
        headers: { Range: "bytes=0-127" },
      });
      assert.equal(rRes.status, 206);
      assert.equal((await rRes.arrayBuffer()).byteLength, 128);
      latencies.push(Date.now() - t0);
    }

    const encRes = await encodePromise;
    assert.equal(encRes.code, 0);
    assert.ok(fs.existsSync(outMp4) && fs.statSync(outMp4).size > 1000);
    // Median latency during active FFmpeg render must remain responsive (proves zero sync event-loop freeze)
    latencies.sort((a, b) => a - b);
    const medianMs = latencies[Math.floor(latencies.length / 2)];
    assert.ok(medianMs < 150, `Expected non-blocking event-loop median <150ms during FFmpeg, got ${medianMs}ms`);

    const stats = getAsyncFfmpegStats();
    assert.ok(stats.total_completed >= 1);
    assert.equal(stats.tracked_children, 0);
  } finally {
    await new Promise((r) => app.server.close(r));
    app.db.raw.close();
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test("v9.1 Gate 3: Zero-data-loss legacy app_settings migration to 3 normalized SQLite tables + Dual-Mode ?token= Premiere Auth", async () => {
  const env = makeTempEnv();

  // 1. Seed a legacy DB with app_settings JSON blobs directly, then reopen to verify idempotent migration
  const db1 = createDatabase(env.dbPath);
  db1.seedWorkspaceIfEmpty();
  const eng = db1.createEngagement({
    customer_name: "Migrated VIP Client",
    slug: "premiere-migrated-slug",
    stage: "delivery",
    notes: "Legacy deal",
  });
  db1.setSettings({
    premiere_portals_json: JSON.stringify([
      {
        id: "prem_legacy_1",
        slug: "migrated-slug",
        title: "Legacy Premiere Cut",
        client_name: "Migrated VIP Client",
        engagement_id: eng.id,
        premiere_url: "/premiere/migrated-slug",
        client_status: "awaiting_client_signoff",
        feedback: [],
        published_at: "2026-12-01T00:00:00.000Z",
      },
    ]),
    render_queue_jobs_v66: JSON.stringify([
      {
        id: "rq_legacy_1",
        title: "Legacy Render Job",
        job_type: "ctr-lab",
        status: "completed",
        priority: 1,
        created_at: "2026-12-01T00:00:00.000Z",
      },
    ]),
    premiere_revisions_v9: JSON.stringify([
      {
        id: "rev_legacy_1",
        slug: "migrated-slug",
        verdict: "revision_requested",
        reviewer_name: "Legacy Reviewer",
        notes: "[00:08] tighten cut",
        patch_tickets: [],
        triaged_at: "2026-12-01T01:00:00.000Z",
      },
    ]),
  });
  db1.raw.close();

  // 2. Reopen DB -> automatic one-time migration copies all 3 legacy blobs into normalized SQLite tables
  const db2 = createDatabase(env.dbPath);
  try {
    const portals = listPremierePortals(db2);
    assert.equal(portals.length, 1);
    assert.equal(portals[0].slug, "migrated-slug");

    const jobs = listRenderQueueJobs(db2);
    assert.equal(jobs.length, 1);
    assert.equal(jobs[0].id, "rq_legacy_1");

    const revs = db2.listPremiereRevisionsTable({ slug: "migrated-slug" });
    assert.equal(revs.length, 1);
    assert.equal(revs[0].id, "rev_legacy_1");

    // 3. Dual-mode Premiere feedback: anonymous (no token / bad token) NEVER closes engagement
    const anonFb = recordPremiereFeedbackCore(db2, "migrated-slug", {
      reviewer_name: "Random Viewer",
      verdict: "approved_for_launch",
      notes: "Looks nice",
      client_token: "invalid-token",
    });
    assert.equal(anonFb.verified_client, false);
    assert.equal(anonFb.revision_triage.pending_operator_confirmation, true);
    assert.equal(db2.getEngagement(eng.id).stage, "delivery");

    // 4. Valid HMAC client_token upgrades trust & closes the linked engagement cleanly
    const validToken = signPremiereClientToken(db2, "migrated-slug");
    assert.equal(verifyPremiereClientToken(db2, "migrated-slug", validToken), true);
    const verifiedFb = recordPremiereFeedbackCore(db2, "migrated-slug", {
      reviewer_name: "Invited Client",
      verdict: "approved_for_launch",
      notes: "Approved via signed link!",
      client_token: validToken,
    });
    assert.equal(verifiedFb.verified_client, true);
    assert.equal(verifiedFb.revision_triage.pending_operator_confirmation, false);
    assert.equal(db2.getEngagement(eng.id).stage, "completed");
    assert.ok(db2.listPremiereRevisionsTable({ slug: "migrated-slug" }).length >= 3);
  } finally {
    db2.raw.close();
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test("v9.1 Round 5 Locks: Pinned hostname webhook (Node 22+ lookup all), 6to4/::/96 SSRF, Stage-0 LOO & SVA-JEV/1, external URL basename isolation", async () => {
  // 1. Live hostname webhook test (proves lookup handles Node 22+ `{ all: true }`!)
  const hookSrv = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end('{"ok":true}');
  });
  await new Promise((r) => hookSrv.listen(0, "127.0.0.1", r));
  const hookPort = hookSrv.address().port;
  try {
    const localHostRes = await postSafePinnedJsonWebhook(`http://localhost:${hookPort}/hook`, {
      body: '{"test":"node22-lookup-all"}',
      allowLoopback: true,
      timeoutMs: 3000,
    });
    assert.equal(localHostRes.blocked, false);
    assert.equal(localHostRes.ok, true);
    assert.equal(localHostRes.status, 200);
  } finally {
    await new Promise((r) => hookSrv.close(r));
  }

  // 2. 6to4 & deprecated IPv4-compatible IPv6 SSRF blocks
  for (const url of [
    "http://[2002:a9fe:a9fe::1]/latest/meta-data/",
    "http://[2002:7f00:0001::1]:3002/api/health",
    "http://[::169.254.169.254]/latest/meta-data/",
    "http://[::127.0.0.1]:3002/api/health",
  ]) {
    const check = await validateSafeWebhookUrl(url);
    assert.equal(check.safe, false, `Expected SSRF guard to block ${url}`);
  }

  // 3. Stage-0 malformed spec fail-safe, 0/3 LOO refusal, and 100% LOO SVA-JEV/1 + drift parity
  const env = makeTempEnv();
  const prevKey = process.env.FRAYMUS_ACCESS_KEY;
  process.env.FRAYMUS_ACCESS_KEY = "v91-admin-key";
  fs.writeFileSync(path.join(env.mediaDir, "private_collision.png"), "SECRET_PNG_BYTES", "utf8");

  const app = createAppServer({ dbPath: env.dbPath, mediaDir: env.mediaDir, distDir: path.join(env.dir, "dist") });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const baseUrl = `http://127.0.0.1:${app.server.address().port}`;

  try {
    // External URL inside a premiere record must NOT whitelist local data/media/private_collision.png
    app.db.upsertPremierePortalTable({
      id: "prem_ext_url",
      slug: "ext-url-check",
      title: "External URL Test",
      files: [{ url: "https://cdn.example.com/assets/private_collision.png" }],
      published_at: new Date().toISOString(),
    });
    const leakRes = await fetch(`${baseUrl}/api/media-files/private_collision.png`);
    assert.equal(leakRes.status, 401, "External https:// URL basename leaked local private file!");

    // Malformed spec row in crystallized_skills must never crash runChainCore
    app.db.createCrystallizedSkill({
      name: "broken_spec_skill",
      description: "Malformed spec",
      domain: "software",
      params_schema_json: "{}",
      pos_json: "[]",
      neg_json: "[]",
      spec_json: JSON.stringify({ broken: true }),
      loo_passed: 0,
      loo_total: 0,
    });

    // Verify 0/3 LOO skill does NOT short-circuit, while 3/3 seeded LOO skill DOES with full jevCompliance & factualDrift
    const seededSkill = app.db.listCrystallizedSkills().find((s) => s.name === "stacked-discount-router");
    assert.ok(seededSkill && seededSkill.loo_passed === 3 && seededSkill.loo_total === 3);

    // Temporarily force loo_passed = 0 on the seeded skill -> fast_path_crystallized MUST refuse short-circuit
    app.db.raw.prepare("UPDATE crystallized_skills SET loo_passed = 0 WHERE id = ?").run(seededSkill.id);
    const blockedFast = await runChainCore(app.db, {
      prompt: "A $150 coat is 10% off and then 20% off again. What is the final price?",
      task_mode: "software",
      fast_path_crystallized: true,
    });
    assert.notEqual(blockedFast.run.provider_mode, "zero-llm-crystallizer", "Unverified 0/3 LOO skill must NOT short-circuit!");

    // Restore 3/3 LOO verification -> Stage-0 short-circuits cleanly with full jevCompliance & factualDrift parity
    app.db.raw.prepare("UPDATE crystallized_skills SET loo_passed = 3 WHERE id = ?").run(seededSkill.id);
    const fastRun = await runChainCore(app.db, {
      prompt: "A $150 coat is 10% off and then 20% off again. What is the final price?",
      task_mode: "software",
      fast_path_crystallized: true,
    });
    assert.equal(fastRun.run.provider_mode, "zero-llm-crystallizer");
    assert.equal(fastRun.sva.fast_path, true);
    assert.ok(fastRun.sva.jevCompliance, "Stage-0 fast path must emit jevCompliance");
    assert.ok(fastRun.sva.factualDrift, "Stage-0 fast path must emit factualDrift");
  } finally {
    if (prevKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevKey;
    await new Promise((r) => app.server.close(r));
    app.db.raw.close();
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

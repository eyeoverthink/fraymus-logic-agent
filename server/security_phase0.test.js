// FRAYMUS v8.3.1 — Phase 0 Hardening, Security & Fabrication Regression Tests
// Locks every confirmed Round 1 Yin/Yang blind-audit finding so none can ever regress.

import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDatabase } from "./db.js";
import { createAppServer } from "./index.js";
import { generateBlenderPrevizScript } from "./media/blenderStudio.js";
import { buildReliefStlAscii, buildVinylCutSvg } from "./media/creativeForgeExpansion.js";
import { buildLiveBlenderAddonScript } from "./media/phoneCamBridge.js";
import { buildPremierePortalHtml } from "./media/premierePortal.js";
import { listRenderQueueJobs, recoverStuckRenderJobs } from "./media/renderQueueDiagnostics.js";
import { createStudioSnapshotCore, resolvePrivateBackupsDir } from "./media/studioBackupSync.js";
import { signWebhookPayloadHmac, validateSafeWebhookUrl } from "./media/webhookSecurity.js";
import { getOrCreateAgencyKeypair } from "./sva.js";

function makeTempEnv() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-phase0-"));
  const dbPath = path.join(root, "fraymus.db");
  const mediaDir = path.join(root, "media");
  fs.mkdirSync(mediaDir, { recursive: true });
  return { root, dbPath, mediaDir };
}

test("Phase 0 [S1]: Studio Backup redacts provider_keys & writes outside public mediaDir", () => {
  const { root, dbPath, mediaDir } = makeTempEnv();
  const db = createDatabase(dbPath);
  try {
    db.seedWorkspaceIfEmpty();
    db.setSettings({
      provider_keys: {
        openai: "sk-proj-LEAKTEST-OPENAI-9999",
        anthropic: "sk-ant-LEAKTEST-ANTHROPIC-8888",
      },
      webhook_secret: "whsec_TOPSECRET_SHOULD_REDACT_7777",
      safe_label: "Eyeoverthink Sovereign Studio",
    });

    const { snapshot } = createStudioSnapshotCore(db, mediaDir, { label: "Phase0 Audit Backup" });
    assert.ok(snapshot.zip_url.startsWith("/api/media/backup-sync/download/"));
    assert.ok(!snapshot.zip_url.startsWith("/api/media-files/"));

    const privDir = resolvePrivateBackupsDir(mediaDir);
    assert.ok(fs.existsSync(path.join(privDir, snapshot.zip_filename)));
    assert.ok(!fs.existsSync(path.join(mediaDir, snapshot.zip_filename)));

    const exportedState = fs.readFileSync(path.join(privDir, snapshot.state_filename), "utf8");
    assert.ok(!exportedState.includes("sk-proj-LEAKTEST-OPENAI-9999"), "OpenAI key leaked into backup!");
    assert.ok(!exportedState.includes("sk-ant-LEAKTEST-ANTHROPIC-8888"), "Anthropic key leaked into backup!");
    assert.ok(!exportedState.includes("whsec_TOPSECRET_SHOULD_REDACT_7777"), "Webhook secret leaked into backup!");
    assert.ok(!exportedState.includes('"provider_keys"'), "provider_keys key should be stripped!");
    assert.ok(exportedState.includes("Eyeoverthink Sovereign Studio"));
    assert.ok(snapshot.redacted_secret_keys >= 2);
  } finally {
    db.raw?.close?.();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("Phase 0 [S2]: /api/media-files/* guards auth, blocks backups, rejects dirs/bad Range, sets CSP/attachment", async () => {
  const { root, dbPath, mediaDir } = makeTempEnv();
  const prevKey = process.env.FRAYMUS_ACCESS_KEY;
  process.env.FRAYMUS_ACCESS_KEY = "phase0-admin-secret-key";

  fs.mkdirSync(path.join(mediaDir, "nested-dir"), { recursive: true });
  fs.writeFileSync(path.join(mediaDir, "private_note.html"), "<script>alert(1)</script>", "utf8");
  fs.writeFileSync(path.join(mediaDir, "sample.txt"), "0123456789abcdef", "utf8");

  const app = createAppServer({ dbPath, mediaDir, distDir: path.join(root, "dist") });
  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  const { port } = app.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Backup filename always blocked (403) on /api/media-files/*
    const bkRes = await fetch(`${baseUrl}/api/media-files/snap_1234_fraymus_backup.zip`);
    assert.equal(bkRes.status, 403);

    // 2. Private unshared file blocked (401) when FRAYMUS_ACCESS_KEY is active
    const unauthRes = await fetch(`${baseUrl}/api/media-files/private_note.html`);
    assert.equal(unauthRes.status, 401);

    // 3. Authorized request for .html gets sandbox CSP + nosniff + Content-Disposition: attachment
    const authHtml = await fetch(`${baseUrl}/api/media-files/private_note.html`, {
      headers: { "X-Fraymus-Key": "phase0-admin-secret-key" },
    });
    assert.equal(authHtml.status, 200);
    assert.ok((authHtml.headers.get("content-security-policy") || "").includes("sandbox"));
    assert.equal(authHtml.headers.get("x-content-type-options"), "nosniff");
    assert.ok((authHtml.headers.get("content-disposition") || "").includes("attachment"));

    // 4. Requesting a directory under mediaDir returns 404 (never crashes Node)
    const dirRes = await fetch(`${baseUrl}/api/media-files/nested-dir`, {
      headers: { "X-Fraymus-Key": "phase0-admin-secret-key" },
    });
    assert.equal(dirRes.status, 404);

    // 5. Malformed Range header returns 416 (never Content-Length: NaN)
    const badRange = await fetch(`${baseUrl}/api/media-files/sample.txt`, {
      headers: { "X-Fraymus-Key": "phase0-admin-secret-key", Range: "bytes=0-abc" },
    });
    assert.equal(badRange.status, 416);

    // 6. Valid Range header returns 206 with exact bytes
    const goodRange = await fetch(`${baseUrl}/api/media-files/sample.txt`, {
      headers: { "X-Fraymus-Key": "phase0-admin-secret-key", Range: "bytes=2-5" },
    });
    assert.equal(goodRange.status, 206);
    assert.equal(await goodRange.text(), "2345");
  } finally {
    if (prevKey === undefined) delete process.env.FRAYMUS_ACCESS_KEY;
    else process.env.FRAYMUS_ACCESS_KEY = prevKey;
    await new Promise((resolve) => app.server.close(resolve));
    app.db?.raw?.close?.();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("Phase 0 [S3]: Premiere Portal eliminates stored DOM XSS in review timestamps & live submit", () => {
  const html = buildPremierePortalHtml({
    slug: "xss-test-slug",
    title: "XSS Test Premiere",
    client_name: "Client",
    summary: "Summary",
    fx_id: "fx_test",
    glyph_stamp: "🎬",
    published_at: new Date().toISOString(),
    files: [],
    feedback: [
      {
        reviewer_name: '<b>Evil</b>',
        verdict: "revision_requested",
        notes: '[00:05] <img src=x onerror="alert(localStorage.fraymus_access_key)">',
        created_at: new Date().toISOString(),
      },
    ],
  });

  // SSR output must escape raw tags
  assert.ok(!html.includes('<img src=x onerror='), "Raw unescaped XSS payload in SSR HTML!");
  // Client script must NOT assign p.innerHTML or div.innerHTML with untrusted feedback
  assert.ok(!html.includes("p.innerHTML ="), "Unsafe p.innerHTML still present in enhanceReviewTimestamps!");
  assert.ok(!html.includes("div.innerHTML ="), "Unsafe div.innerHTML still present in feedback submit handler!");
  assert.ok(html.includes("document.createTextNode("));
});

test("Phase 0 [S4 & S5]: Blender custom_bpy is opt-in gated & Phone-Cam addon sanitizes host/sid", () => {
  const prev = process.env.FRAYMUS_ALLOW_CUSTOM_BPY;
  delete process.env.FRAYMUS_ALLOW_CUSTOM_BPY;
  try {
    assert.throws(
      () =>
        generateBlenderPrevizScript({
          sceneId: "custom-bpy",
          customBpy: "import os; os.system('echo PWNED_SHOULD_BLOCK')",
        }),
      (err) => err.status === 403 && /disabled by default/i.test(err.message)
    );
  } finally {
    if (prev !== undefined) process.env.FRAYMUS_ALLOW_CUSTOM_BPY = prev;
  }

  const py = buildLiveBlenderAddonScript({
    baseUrl: 'http://127.0.0.1:3002"\nimport os; os.system("pwn")#',
    sessionId: 'sess_1";rm -rf /',
  });
  assert.ok(!py.includes('os.system("pwn")'));
  assert.ok(!py.includes("rm -rf"));
  assert.ok(py.includes('FRAYMUS_SESSION_URL = "http://127.0.0.1:3002/api/media/blender/phone/sess_1rm-rf"'));
});

test("Phase 0 [S6]: Webhook SSRF blocks private/metadata/IPv6/file targets & HMAC uses private secret", async () => {
  const blockedTargets = [
    "http://169.254.169.254/latest/meta-data/",
    "http://127.0.0.1:3002/api/health",
    "http://10.0.0.1/internal",
    "http://192.168.1.1/router",
    "http://172.16.0.5/private",
    "http://[::1]:3002/api/health",
    "http://[::ffff:169.254.169.254]/latest/meta-data/",
    "http://metadata.google.internal/computeMetadata/v1/",
    "file:///etc/passwd",
    "https://user:pass@example.com/hook",
  ];
  for (const url of blockedTargets) {
    const res = await validateSafeWebhookUrl(url, { allowLoopback: false });
    assert.equal(res.safe, false, `Expected SSRF guard to block ${url}`);
  }

  const { root, dbPath } = makeTempEnv();
  const db = createDatabase(dbPath);
  try {
    const kp = getOrCreateAgencyKeypair(db);
    const payload = '{"event":"test"}';
    const sig = signWebhookPayloadHmac(db, payload);
    const forgedWithPublicFxId = crypto.createHmac("sha256", kp.fxId).update(payload, "utf8").digest("hex");
    assert.notEqual(sig, forgedWithPublicFxId, "HMAC must NOT be signed with public kp.fxId!");
    assert.equal(sig.length, 64);
  } finally {
    db.raw?.close?.();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("Phase 0 [B5 & R1]: STL is mathematically watertight 2-manifold (V-E+F=2), SVG uses merged paths, stuck jobs recover", () => {
  // 1. Watertight 2-manifold topology verification on an 8x8 relief pattern
  const w = 8;
  const h = 8;
  const grid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Dark inner ring + bright center to test relief islands & height steps
      const isRing = x >= 2 && x <= 5 && y >= 2 && y <= 5 && !(x >= 3 && x <= 4 && y >= 3 && y <= 4);
      grid[y * w + x] = isRing ? 20 : 240;
    }
  }
  const stl = buildReliefStlAscii(grid, w, h, { widthMm: 80, heightMm: 80, baseMm: 2.0, reliefMm: 3.0 });
  const vertexLines = [...stl.matchAll(/vertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/g)].map(
    (m) => `${m[1]},${m[2]},${m[3]}`
  );
  assert.equal(vertexLines.length % 3, 0);
  const triCount = vertexLines.length / 3;
  const uniqueVerts = new Set(vertexLines);
  const directedEdges = new Map();
  const undirectedEdges = new Map();
  for (let i = 0; i < vertexLines.length; i += 3) {
    const tri = [vertexLines[i], vertexLines[i + 1], vertexLines[i + 2]];
    for (let e = 0; e < 3; e++) {
      const a = tri[e];
      const b = tri[(e + 1) % 3];
      const dk = `${a}->${b}`;
      directedEdges.set(dk, (directedEdges.get(dk) || 0) + 1);
      const uk = a < b ? `${a}|${b}` : `${b}|${a}`;
      undirectedEdges.set(uk, (undirectedEdges.get(uk) || 0) + 1);
    }
  }

  let openEdges = 0;
  let nonManifoldEdges = 0;
  for (const cnt of undirectedEdges.values()) {
    if (cnt === 1) openEdges += 1;
    else if (cnt !== 2) nonManifoldEdges += 1;
  }
  let oppositeMismatches = 0;
  for (const [dk, cnt] of directedEdges.entries()) {
    const [a, b] = dk.split("->");
    if (cnt !== 1 || directedEdges.get(`${b}->${a}`) !== 1) oppositeMismatches += 1;
  }

  assert.equal(openEdges, 0, `STL has ${openEdges} open boundary edges (non-watertight)!`);
  assert.equal(nonManifoldEdges, 0, `STL has ${nonManifoldEdges} non-manifold edges!`);
  assert.equal(oppositeMismatches, 0, `STL has ${oppositeMismatches} inconsistently wound half-edges!`);
  const euler = uniqueVerts.size - undirectedEdges.size + triCount;
  assert.equal(euler, 2, `Expected genus-0 closed solid Euler characteristic V-E+F=2, got ${euler}`);
  // Verify computed normals include non-Z wall directions (not hardcoded 0 0 1)
  assert.ok(stl.includes("facet normal 0.0000 0.0000 -1.0000"), "Missing -Z bottom normal");
  assert.ok(stl.includes("facet normal -1.0000 0.0000 0.0000"), "Missing -X West wall normal");

  // 2. Plotter-ready continuous vector contour SVG (zero pixel <rect> grid)
  const svg = buildVinylCutSvg(grid, w, h, { tones: 2, mirrored: false, title: "Manifold Test" });
  assert.ok(svg.includes('<path d="M'), "SVG should emit continuous merged <path> contours");
  assert.ok(svg.includes('fill-rule="evenodd"'));
  assert.ok(!svg.includes("<rect"), "SVG must not emit disconnected pixel-grid <rect> elements!");

  // 3. Stuck render-queue job recovery on restart
  const { root, dbPath, mediaDir } = makeTempEnv();
  const db = createDatabase(dbPath);
  try {
    db.setSettings({
      render_queue_jobs_v66: JSON.stringify([
        { id: "rq_crashed", title: "Interrupted Job", status: "running", priority: 1 },
      ]),
    });
    const recovered = recoverStuckRenderJobs(db, mediaDir);
    assert.equal(recovered, 1);
    const jobs = listRenderQueueJobs(db);
    assert.equal(jobs[0].status, "queued");
    assert.equal(jobs[0].recovered_from_crash, true);
  } finally {
    db.raw?.close?.();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

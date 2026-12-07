import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createAppServer } from "./index.js";
import {
  checkMotionSwapMaskCore,
  compileParallelTaskDagCore,
  recommendLocalModelFitCore,
} from "./media/studioV91Engine.js";
import { TOOLS } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function makeTempEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v92-"));
  const dbPath = path.join(dir, "test.db");
  const mediaDir = path.join(dir, "media");
  fs.mkdirSync(mediaDir, { recursive: true });
  return { dir, dbPath, mediaDir };
}

test("v9.2 Studio Modules: Motion Swap, Custom Vocab, Annotations + DAG, Watchdog + Error Scrub, Model Fit, AG-UI SSE & 20-Tool MCP", async () => {
  const env = makeTempEnv();
  const srv = createAppServer({ dbPath: env.dbPath, mediaDir: env.mediaDir, distDir: path.join(env.dir, "missing") });
  await new Promise((resolve) => srv.server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;
  const jsonHeaders = { "Content-Type": "application/json" };

  try {
    // 0. Health + /api/system/ffmpeg-pool + OAW manifest 20 tools
    const health = await (await fetch(`${baseUrl}/api/health`)).json();
    assert.equal(health.version, "10.1.0");
    assert.equal(health.mcp_tools, 36);
    assert.ok(health.async_ffmpeg);

    const poolInfo = await (await fetch(`${baseUrl}/api/system/ffmpeg-pool`)).json();
    assert.equal(poolInfo.ok, true);
    assert.ok(poolInfo.encoder_probe?.encoder);

    const oawMan = await (await fetch(`${baseUrl}/agent-manifest.json`)).json();
    assert.equal(oawMan.version, "10.1.0");
    assert.equal(oawMan.tools.length, 36);

    // 1. Two-stage Motion Swap (blocked on nc_only, succeeds on commercial via async FFmpeg)
    const blockedMask = await checkMotionSwapMaskCore(srv.db, { license_tier: "nc_only", target_region: "US" });
    assert.equal(blockedMask.ready, false);
    assert.ok(blockedMask.blocked_reasons.length >= 1);

    const maskRes = await fetch(`${baseUrl}/api/media/swap/check-mask`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        subject_id: "host-a",
        target_region: "US",
        license_tier: "commercial",
        allow_real_person_consent: true,
      }),
    });
    assert.equal(maskRes.status, 200);
    const maskJson = await maskRes.json();
    assert.equal(maskJson.ready, true);

    const swapRes = await fetch(`${baseUrl}/api/media/swap/generate`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        preflight_id: maskJson.preflight_id,
        subject_id: "host-a",
        fix_faces: true,
        no_lip_sync: true,
        duration_sec: 0.6,
      }),
    });
    assert.equal(swapRes.status, 201);
    const swapJson = await swapRes.json();
    assert.equal(swapJson.ok, true);
    assert.equal(swapJson.fix_faces, true);
    assert.equal(swapJson.no_lip_sync, true);
    assert.ok(swapJson.output_url.startsWith("/api/media-files/"));

    // 2. Offline Custom Vocabulary (PUT + POST /api/media/vocab/apply)
    await fetch(`${baseUrl}/api/media/vocab`, {
      method: "PUT",
      headers: jsonHeaders,
      body: JSON.stringify({ entries: [{ spoken: "chandra grid", replacement: "Chandra-Grid v9.2", tag: "brand" }] }),
    });
    const vocabRes = await fetch(`${baseUrl}/api/media/vocab/apply`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ text: "Deploy fraymus on chandra grid using sva gate.", normalize_pii: false }),
    });
    const vocabJson = await vocabRes.json();
    assert.equal(vocabJson.rewritten_text, "Deploy FRAYMUS on Chandra-Grid v9.2 using SVA-Gate.");
    assert.equal(vocabJson.replacements_applied, 3);

    // 3. Inline Plan Annotations CRUD + Parallel Task DAG Compiler
    const annPost = await fetch(`${baseUrl}/api/runs/draft/annotations`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({ section: "stages", severity: "tweak", comment: "Keep EBU R128 at -14 LUFS" }),
    });
    assert.equal(annPost.status, 201);
    const annCreated = await annPost.json();
    const annList = await (await fetch(`${baseUrl}/api/runs/draft/annotations`)).json();
    assert.equal(annList.items.length, 1);
    assert.equal(annList.items[0].id, annCreated.annotation.id);

    const annPatch = await fetch(`${baseUrl}/api/runs/draft/annotations/${annCreated.annotation.id}`, {
      method: "PATCH",
      headers: jsonHeaders,
      body: JSON.stringify({ status: "resolved" }),
    });
    assert.equal(annPatch.status, 200);
    assert.equal((await annPatch.json()).annotation.status, "resolved");

    const dagRes = await fetch(`${baseUrl}/api/planner/compile-dag`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        max_concurrency: 4,
        tasks: [
          { id: "a", title: "Architect", deps: [], estimated_ms: 500 },
          { id: "b", title: "Algo", deps: ["a"], estimated_ms: 800 },
          { id: "c", title: "Counsel", deps: ["a"], estimated_ms: 600 },
          { id: "d", title: "Sign", deps: ["b", "c"], estimated_ms: 400 },
        ],
      }),
    });
    const dagJson = await dagRes.json();
    assert.equal(dagJson.ok, true);
    assert.equal(dagJson.wave_count, 3);
    assert.equal(dagJson.critical_path_ms, 1700);
    assert.ok(dagJson.speedup_factor > 1.3);

    const cycleDag = compileParallelTaskDagCore({
      tasks: [
        { id: "x", deps: ["y"] },
        { id: "y", deps: ["x"] },
      ],
    });
    assert.equal(cycleDag.ok, false);
    assert.equal(cycleDag.error, "cycle_detected");

    // 4. Watchdog recovering stale jobs + Secret-Scrubbed Error Report + Model Fit Recommender
    srv.db.replaceRenderQueueJobsTable([
      {
        id: "stale_1",
        status: "running",
        created_at: "2025-01-01T00:00:00.000Z",
        updated_at: "2025-01-01T00:00:00.000Z",
      },
    ]);
    const wdJson = await (
      await fetch(`${baseUrl}/api/system/watchdog`, { method: "POST", headers: jsonHeaders, body: "{}" })
    ).json();
    assert.equal(wdJson.ok, true);
    assert.equal(wdJson.recovered_jobs, 1);

    const errJson = await (
      await fetch(`${baseUrl}/api/system/error-report`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({
          error_message:
            "Auth failed Bearer topsecret123456 at /premiere/x?token=999.abcd with key sk-proj-abcdef1234567890",
        }),
      })
    ).json();
    assert.equal(errJson.safe_to_share, true);
    assert.equal(errJson.scrubbed_markdown.includes("topsecret123456"), false);
    assert.equal(errJson.scrubbed_markdown.includes("999.abcd"), false);
    assert.equal(errJson.scrubbed_markdown.includes("sk-proj-abcdef1234567890"), false);

    const fitHttp = await (
      await fetch(`${baseUrl}/api/system/model-fit?task_type=motion_swap&target_region=EU&license_requirement=commercial&ram_gb=32&vram_gb=8`)
    ).json();
    const ncHttp = fitHttp.candidates.find((c) => c.id === "research-swap-nc");
    assert.equal(ncHttp.fit, "blocked");
    assert.ok(ncHttp.blocked_reasons.length >= 2);

    const fitEu = await recommendLocalModelFitCore(srv.db, {
      task_type: "motion_swap",
      target_region: "EU",
      license_requirement: "commercial",
      ram_gb: 32,
      vram_gb: 8,
    });
    assert.equal(fitEu.recommended.commercial_allowed, true);

    // 5. AG-UI SSE Stream
    const sseRes = await fetch(`${baseUrl}/api/ag-ui/stream`, {
      method: "POST",
      headers: jsonHeaders,
      body: JSON.stringify({
        prompt: "Check fraymus sva gate status",
        tasks: [{ id: "step1", title: "Scan", deps: [] }],
      }),
    });
    assert.equal(sseRes.status, 200);
    assert.ok(sseRes.headers.get("content-type").includes("text/event-stream"));
    const sseBody = await sseRes.text();
    assert.ok(sseBody.includes("event: RUN_STARTED"));
    assert.ok(sseBody.includes("event: STATE_SNAPSHOT"));
    assert.ok(sseBody.includes("event: RUN_FINISHED"));
    assert.ok(sseBody.includes("FRAYMUS SVA-Gate"));

    // 6. Piped Stdio 26-Tool MCP Check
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
            name: "fraymus_compile_task_dag",
            arguments: { tasks: [{ id: "t1" }, { id: "t2", deps: ["t1"] }] },
          },
        }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "fraymus_build_redacted_error_report",
            arguments: { error_message: "leaked whsec_abcdefghijklmnopqrstuvwxyz12" },
          },
        }),
      ].join("\n") + "\n";

    const mcpOut = execFileSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
      input: mcpIn,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: env.dbPath },
    });
    const mcpLines = mcpOut.trim().split(/\r?\n/).map((l) => JSON.parse(l));
    assert.equal(mcpLines[0].result.serverInfo.version, "10.1.0");
    assert.equal(mcpLines[1].result.tools.length, 36);
    assert.equal(mcpLines[2].result.structuredContent.wave_count, 2);
    assert.equal(mcpLines[3].result.structuredContent.scrubbed_markdown.includes("whsec_"), false);
  } finally {
    await new Promise((resolve) => srv.server.close(resolve));
    try {
      srv.db.raw.close();
    } catch {
      /* ignore */
    }
    fs.rmSync(env.dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

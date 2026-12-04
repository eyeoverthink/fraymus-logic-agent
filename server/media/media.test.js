import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDatabase } from "../db.js";
import {
  analyzeGraphWithREA,
  assertNotPaidHost,
  assertPublicImageUrl,
  buildCantorArrangement,
  buildComfySdxlWorkflow,
  checkFrameMetrics,
  checkScript,
  composeHyperFramesPackage,
  DEFAULT_ENHANCE_GRAPH,
  DEFAULT_RULES,
  detectImageFormat,
  detectMediaCapabilities,
  redactSecrets,
  repairHyperFramesHtml,
  resolveImageProviderOrder,
  runFreeFirstImageCascade,
  runStoryShortsPlanner,
  runVisualDag,
  topoSort,
  validateHyperFramesHtml,
} from "./index.js";

test("imageCascade: SSRF guard, paid-host guard, magic bytes, secret redaction, strict vs fallback", async () => {
  await assert.rejects(() => assertPublicImageUrl("http://127.0.0.1/secret.png"), /SSRF|private/i);
  await assert.rejects(() => assertPublicImageUrl("http://localhost:8080/a.png"), /SSRF|private/i);
  await assert.rejects(() => assertPublicImageUrl("http://169.254.169.254/latest/meta-data"), /SSRF|private/i);
  await assert.rejects(() => assertPublicImageUrl("ftp://example.com/a.png"), /protocol/i);

  assert.throws(() => assertNotPaidHost("https://api.openai.com/v1/images"), /paid host/i);
  assert.throws(() => assertNotPaidHost("https://api.replicate.com/v1/predictions"), /paid host/i);
  assert.doesNotThrow(() => assertNotPaidHost("http://127.0.0.1:8188"));

  // Magic-byte verification
  assert.equal(detectImageFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])), "png");
  assert.equal(detectImageFormat(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "jpg");
  assert.equal(detectImageFormat(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>")), "svg");
  assert.equal(detectImageFormat(Buffer.from("not-an-image")), null);

  // Secret redaction
  const redacted = redactSecrets("Error with sk-proj-1234567890abcdef and r8_1234567890abcdef");
  assert.ok(!redacted.includes("1234567890"));
  assert.ok(redacted.includes("[REDACTED]"));

  // Free-first provider order puts local GPU first and excludes paid by default
  const defaultOrder = resolveImageProviderOrder({ allowPaid: false });
  assert.equal(defaultOrder[0], "local");
  assert.ok(defaultOrder.includes("hfspace"));
  assert.ok(!defaultOrder.includes("openai"));

  // ComfyUI SDXL workflow template
  const wf = buildComfySdxlWorkflow("Warm studio light", 1024, 1024);
  assert.equal(wf["6"].inputs.text, "Warm studio light");

  // Offline fallback vs strict failure
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-cascade-"));
  try {
    const ok = await runFreeFirstImageCascade({
      prompt: "Warm espresso machine still",
      aspect: "16:9",
      offlineOnly: true,
      strict: false,
      mediaDir: tmpDir,
      assetId: "test_asset",
    });
    assert.equal(ok.provider, "local-svg-storyboard");
    assert.equal(ok.cost_tier, "free-local");
    assert.ok(fs.existsSync(path.join(tmpDir, "test_asset.svg")));

    await assert.rejects(
      () =>
        runFreeFirstImageCascade({
          prompt: "Strict buyer run",
          offlineOnly: true,
          strict: true,
          mediaDir: tmpDir,
          assetId: "strict_fail",
        }),
      /Strict mode/i
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("visualDag & REA: topological sort, cycle detection, 5-node DAG execution, and REA audit", async () => {
  const ordered = topoSort(DEFAULT_ENHANCE_GRAPH.nodes, DEFAULT_ENHANCE_GRAPH.edges);
  assert.deepEqual(
    ordered.map((n) => n.type),
    ["llama-brain", "flux-schnell", "remover-birefnet", "upscaler-realesrgan", "html-preview"]
  );

  // Cycle detection fails closed
  assert.throws(
    () =>
      topoSort(
        [
          { id: "a", type: "llama-brain" },
          { id: "b", type: "flux-schnell" },
        ],
        [
          { from: "a", to: "b" },
          { from: "b", to: "a" },
        ]
      ),
    /cycle/i
  );

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-dag-"));
  try {
    const res = await runVisualDag({
      prompt: "Matte black studio camera on amber oak desk",
      aspect: "16:9",
      offlineOnly: true,
      mediaDir: tmpDir,
    });
    assert.equal(res.node_results.length, 5);
    assert.ok(res.before_url.startsWith("/api/media-files/"));
    assert.ok(res.after_url.startsWith("/api/media-files/"));
    assert.notEqual(res.before_url, res.after_url);

    const rea = await analyzeGraphWithREA({
      graph: { nodes: [{ id: "n1", type: "flux-schnell" }], edges: [] },
      goal: "Add prompt expansion",
    });
    assert.equal(rea.freeRegistryCompliant, true);
    assert.equal(rea.nextNodeType, "llama-brain");
    assert.ok(rea.codePatch.includes("llama-brain"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("shortsFactory: 18 rules, zero-cost script QA, word-exact shot split, quantitative QC & ASS captions", () => {
  assert.equal(DEFAULT_RULES.length, 18);
  const script =
    "Stop renting your own creative tools every single month. Right now your scripts and storyboards are trapped in five different cloud portals. With FRAYMUS you plan every shot offline, check your hook and pacing before spending anything, and render warm cinematic frames you actually own on disk.";

  const qa = checkScript(script);
  assert.equal(qa.has_second_person, true);
  assert.ok(qa.est_hook_sec <= 3.5);

  // Quantitative frame QC rejects flat backgrounds (stdev < 12) and cool lighting (R < B)
  assert.equal(checkFrameMetrics({ width: 720, height: 1280, meanRgb: [170, 120, 80], stdev: 30 }).passed, true);
  assert.equal(checkFrameMetrics({ width: 720, height: 1280, meanRgb: [170, 120, 80], stdev: 4 }).passed, false);
  assert.equal(checkFrameMetrics({ width: 720, height: 1280, meanRgb: [60, 100, 180], stdev: 30 }).passed, false);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-shorts-"));
  try {
    const out = runStoryShortsPlanner({
      title: "Own Your Studio",
      script,
      aspect: "9:16",
      targetShots: 6,
      mediaDir: tmpDir,
    });
    assert.equal(out.plan_qa.ok, true);
    assert.equal(out.plan_qa.exact_words_match, true);
    assert.ok(out.plan.shots.length >= 4);
    assert.ok(out.plan.shots.every((s) => s.qc && s.qc.passed));
    assert.ok(out.ass_captions.includes("Style: LowerThird"));
    assert.equal(out.hybrid_swap_manifest.until_stage, "images");
    assert.equal(out.hybrid_swap_manifest.resume_from_stage, "clips");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("hyperframes, cantor, 5 MD-01..MD-05 agents, and media_jobs approval gating", () => {
  // Broken HyperFrames HTML triggers deterministic 1x self-repair
  const badCheck = validateHyperFramesHtml("<html><body>broken</body></html>");
  assert.equal(badCheck.valid, false);
  const repaired = repairHyperFramesHtml("<html><body>broken</body></html>", { title: "Recovered Reel" });
  assert.equal(repaired.repaired, true);
  assert.equal(repaired.validation.valid, true);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-hf-"));
  try {
    const pkg = composeHyperFramesPackage({
      title: "Launch Reel",
      preset: "landscape",
      format: "mp4",
      mediaDir: tmpDir,
    });
    assert.equal(pkg.validation.valid, true);
    assert.equal(pkg.risk_tier, "approval");
    assert.ok(pkg.preview_url.endsWith(".html"));

    const stems = buildCantorArrangement({ brief: "Warm synth anthem with alto lead", tempoBpm: 118 });
    assert.equal(stems.sections.length, 4);
    assert.equal(stems.tempo_bpm, 118);
    assert.ok(stems.generator_prompt.includes("-14 LUFS"));

    // Verify DB seeds all 5 Media & Design agents (MD-01..MD-05) and supports approval-gated media_jobs
    const db = createDatabase(":memory:");
    db.seedWorkspaceIfEmpty();
    const agents = db.listAgentSlots();
    const mdCodes = agents.filter((a) => a.slot_code.startsWith("MD-")).map((a) => a.slot_code);
    assert.deepEqual(mdCodes, ["MD-01", "MD-02", "MD-03", "MD-04", "MD-05"]);

    const job = db.createMediaJob({
      job_type: "hyperframes",
      title: "Launch Reel Render",
      risk_tier: "approval",
    });
    assert.equal(job.approval_status, "pending_approval");
    const approved = db.updateMediaJob(job.id, { approval_status: "approved", rationale: "Looks crisp" });
    assert.equal(approved.approval_status, "approved");

    const caps = detectMediaCapabilities();
    assert.ok(caps.tool_registry.some((t) => t.tool === "hyperframes_render" && t.risk === "approval"));
    assert.ok(caps.mcp_bridges.some((b) => b.id === "voicestudio"));
    assert.ok(caps.mcp_bridges.some((b) => b.id === "photocraft"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

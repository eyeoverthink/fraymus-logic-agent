// FRAYMUS v9.7.0 — Dan Kieft Cinema Craft Library Test Suite
// Verifies:
// 1. All 46 camera movements across 7 categories + One-Move-Per-Shot Linter + Style-Block integration.
// 2. Multi-Angle B-Cam/C-Cam Edit Planner (>=4s full-sentence markers, Editor-Instruction Adjustment Layers,
//    Master-Angle Consistency Lock, Premiere Pro XML export) + Centisecond V2V SFX-Only Compiler.
// 3. Acting & Realism 12-Section Scene Compiler (want/obstacle/reaction, Anti-Twin-Sync guard,
//    location plate hazard linter, 50% split-frame V2V graphics reservation).
// 4. HTTP endpoints (/api/media/cinema-craft/*) & 33-tool stdio MCP JSON-RPC.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createAppServer } from "./index.js";
import { stitchAsciiBoardCore, verifyAsciiBoardChainCore } from "./media/asciiVideoEditor.js";
import { tellBandMemberCore } from "./media/bandRoster.js";
import {
  CAMERA_MOVEMENT_LIBRARY,
  CINEMA_STYLE_BLOCKS,
  buildCameraMovePromptCore,
  compileActingRealismSceneCore,
  compileCentisecondSfxPromptCore,
  getCinemaCraftCatalogCore,
  planMultiAngleEditCore,
} from "./media/cinemaCraftLibrary.js";
import { processStereoPcmWithWasm, renderAsciiVuMeter } from "./media/wasmAudioDsp.js";
import { TOOLS } from "./sva-mcp.mjs";
import { auditReleaseExposureCore, detectArtifactFormat, inspectArtifactCore } from "./team/reaEngine.js";

test("v10.1.0 Cinema Craft: 46 Camera Moves (7 Categories), One-Move Linter, Multi-Angle B/C-Cam XML, Acting Realism & 36-Tool MCP", async () => {
  // 1. Complete 46-move, 7-category cinematography dictionary
  const catalog = getCinemaCraftCatalogCore();
  assert.equal(catalog.ok, true);
  assert.equal(CAMERA_MOVEMENT_LIBRARY.length, 46);
  assert.equal(catalog.total_camera_moves, 46);
  assert.equal(catalog.categories.length, 7);
  assert.equal(CINEMA_STYLE_BLOCKS.length, 4);

  // Every move follows the 4-part formula (Movement / Speed / Framing / End)
  for (const m of CAMERA_MOVEMENT_LIBRARY) {
    assert.ok(m.prompt.includes("Movement:"), `${m.id} missing Movement`);
    assert.ok(m.prompt.includes("Speed:"), `${m.id} missing Speed`);
    assert.ok(m.prompt.includes("Framing:"), `${m.id} missing Framing`);
    assert.ok(m.prompt.includes("End:"), `${m.id} missing End`);
  }

  // Clean single-move prompt passes One-Move-Per-Shot linter
  const cleanCam = buildCameraMovePromptCore({
    move_id: "orbit-clockwise",
    subject: "A watchmaker inspecting a brass tourbillon",
    location: "a quiet timber workshop",
    action: "adjusts the balance wheel with fine tweezers",
    style_block_id: "warm-interior-239",
  });
  assert.equal(cleanCam.ok, true);
  assert.equal(cleanCam.move.code, "15");
  assert.equal(cleanCam.one_move_per_shot_ok, true);
  assert.ok(cleanCam.separated_prompt.includes("Camera: clockwise orbit."));
  assert.ok(cleanCam.prompt_builder_output.includes("2.39:1"));

  // Smuggling a second conflicting camera move triggers One-Move-Per-Shot warning
  const conflictCam = buildCameraMovePromptCore({
    move_id: "orbit-clockwise",
    subject: "A hero standing on a roof",
    location: "downtown skyline",
    action: "camera does a fast zoom in while he turns",
  });
  assert.equal(conflictCam.one_move_per_shot_ok, false);
  assert.ok(conflictCam.one_move_warnings.some((w) => /zoom/i.test(w)));

  // 2. Multi-Angle B-Cam / C-Cam Edit Planner + Editor Instructions + Premiere XML + Centisecond SFX
  const editPlan = planMultiAngleEditCore({
    title: "AI Editing Masterclass",
    fps: 30,
  });
  assert.equal(editPlan.ok, true);
  assert.ok(editPlan.adjustment_layers.length >= 1, "Editor instruction must be preserved as Adjustment Layer");
  assert.equal(editPlan.adjustment_layers[0].label, "Show Website First Right Here While");
  assert.ok(editPlan.markers.length >= 2);
  for (const m of editPlan.markers) {
    assert.ok(m.duration_sec >= 4.0, `Marker ${m.marker_num} must be >= 4.0s`);
    assert.ok(m.generation_seconds >= Math.ceil(m.duration_sec));
    assert.ok(m.seedance_v2v_prompt.includes("Replace @Video1"));
  }
  assert.ok(editPlan.markers.some((m) => m.is_master_angle_anchor && m.angle === "B-Cam"));
  assert.ok(editPlan.premiere_xml.includes("<xmeml version=\"4\">"));
  assert.ok(editPlan.premiere_xml.includes("Potential B Cam"));

  const sfx = compileCentisecondSfxPromptCore({
    video_ref: "@Video 1",
    runtime_sec: 4.4,
    cues: [
      { start_sec: 0.0, end_sec: 0.17, description: "crisp metallic click" },
      { start_sec: 1.54, end_sec: 1.59, description: "tactile snap lock" },
    ],
  });
  assert.equal(sfx.ok, true);
  assert.ok(sfx.prompt.includes("0.00-0.17s: crisp metallic click"));
  assert.ok(sfx.prompt.includes("1.54-1.59s: tactile snap lock"));
  assert.ok(sfx.prompt.includes("Strictly NO music, NO speech"));

  // 3. Acting & Realism 12-Section Scene Compiler + Plate Hazard Linter + Anti-Twin-Sync
  const hazardScene = compileActingRealismSceneCore({
    scene_title: "Alpine Taxi Ad",
    location_description: "Mountain pass with dramatic sunbeams and pure white background behind the sign.",
    camera_move_id: "dolly-in",
    split_frame_v2v_graphics: true,
    split_frame_side: "right",
    split_frame_percent: 50,
    characters: [
      { ref: "@char_a", name: "Alex", want: "hail cab", obstacle: "wind", reaction: "waves hand" },
      { ref: "@char_b", name: "Sam", want: "stay warm", obstacle: "wind", reaction: "waves hand" },
    ],
  });
  assert.equal(hazardScene.plate_clean, false, "Banned sunbeams & pure white background must be flagged");
  assert.ok(hazardScene.plate_warnings.some((w) => w.id === "BANNED_SUNBEAMS"));
  assert.ok(hazardScene.plate_warnings.some((w) => w.id === "BANNED_OVEREXPOSURE"));
  assert.equal(hazardScene.anti_twin_sync_ok, false, "Identical simultaneous reactions must flag twin-sync");
  assert.equal(hazardScene.split_frame_v2v_reserved, true);
  assert.ok(hazardScene.compiled_prompt.includes("Reserve the right 50% of the frame"));
  assert.ok(hazardScene.compiled_prompt.includes("ACTING TASK"));
  assert.ok(hazardScene.compiled_prompt.includes("WANT: hail cab | OBSTACLE: wind"));

  // 4. Live HTTP routes & 33-tool stdio MCP check
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v97-"));
  const dbPath = path.join(tmpDir, "v97.db");
  const app = createAppServer({ dbPath, workspaceDir: path.join(tmpDir, "ws"), startCron: false });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const baseUrl = `http://127.0.0.1:${app.server.address().port}`;
  try {
    const catRes = await fetch(`${baseUrl}/api/media/cinema-craft/catalog`);
    assert.equal(catRes.status, 200);
    const catJson = await catRes.json();
    assert.equal(catJson.total_camera_moves, 46);

    const camRes = await fetch(`${baseUrl}/api/media/cinema-craft/camera-prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ move_id: "S1", subject: "Runner", location: "neon alley", action: "opens door" }),
    });
    assert.equal(camRes.status, 200);
    const camJson = await camRes.json();
    assert.equal(camJson.move.id, "first-person-view");

    const editRes = await fetch(`${baseUrl}/api/media/cinema-craft/multi-angle-edit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "HTTP Edit Check" }),
    });
    assert.equal(editRes.status, 200);
    const editJson = await editRes.json();
    assert.ok(editJson.premiere_xml.includes("HTTP Edit Check"));

    const actRes = await fetch(`${baseUrl}/api/media/cinema-craft/acting-scene`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scene_title: "HTTP Commercial", include_sfx: true }),
    });
    assert.equal(actRes.status, 200);
    const actJson = await actRes.json();
    assert.equal(actJson.plate_clean, true);
    assert.equal(actJson.anti_twin_sync_ok, true);
    assert.ok(actJson.sfx_prompt?.prompt?.includes("SYNCHRONIZED CUE SEQUENCE"));

    // Stdio 36-Tool MCP verification
    assert.equal(TOOLS.length, 36);
    const mcpInput = [
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
      JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "fraymus_build_camera_move_prompt",
          arguments: { move_id: "08", subject: "Pilot", location: "cockpit", action: "flips toggle switches" },
        },
      }),
    ].join("\n") + "\n";

    const mcpRun = spawnSync(process.execPath, [path.resolve("server/sva-mcp.mjs")], {
      input: mcpInput,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: dbPath },
    });
    assert.equal(mcpRun.status, 0, mcpRun.stderr);
    const mcpLines = mcpRun.stdout.trim().split(/\r?\n/).map((l) => JSON.parse(l));
    assert.equal(mcpLines[0].result.serverInfo.version, "10.1.1");
    assert.equal(mcpLines[1].result.tools.length, 36);
    const callOut = JSON.parse(mcpLines[2].result.content[0].text);
    assert.equal(callOut.move.id, "dolly-in");
    assert.equal(callOut.one_move_per_shot_ok, true);
  } finally {
    app.teamOrchestrator.shutdown();
    await new Promise((r) => app.server.close(r));
    app.db.raw?.close?.();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("v10.1.1 Adversarial Audit Closures: Band Jail Escape, ASCII clip_rel_path Traversal, WASM 0dB/Infinity, Typo Guard, REA PEM/Basic/JWT/Polyglot & BT.709/OTIO", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v1011-"));
  const wsDir = path.join(tmpDir, "workspace");
  const outsideDir = path.join(tmpDir, "outside-jail");
  fs.mkdirSync(wsDir, { recursive: true });
  fs.mkdirSync(outsideDir, { recursive: true });

  try {
    // 1. [P0] Band Jam jail escape via { workspaceDir: outsideDir } blocked in tellBandMemberCore & HTTP /api/band/jam
    await tellBandMemberCore({
      workspaceDir: wsDir,
      member: "producer",
      request: "jam",
      args: { workspaceDir: outsideDir, outputDir: "pwn_check", bars: 1, bpm: 120 },
    });
    assert.equal(fs.readdirSync(outsideDir).length, 0, "tellBandMemberCore must NEVER write outside workspaceDir");
    assert.ok(fs.existsSync(path.join(wsDir, "pwn_check")), "Jam artifacts must stay strictly inside workspaceDir");

    // 2. [P1] Typo in explicit Band member rejects cleanly instead of silently running a Band Jam
    await assert.rejects(
      () => tellBandMemberCore({ workspaceDir: wsDir, member: "drummmer_typo", request: "list" }),
      /Unknown Band member/i
    );

    // 3. [P0] Unjailed clip_rel_path traversal rejected in verifyAsciiBoardChainCore & stitchAsciiBoardCore
    const boardsDir = path.join(wsDir, "ascii-lib", "boards");
    fs.mkdirSync(boardsDir, { recursive: true });
    fs.writeFileSync(
      path.join(boardsDir, "evil_board.json"),
      JSON.stringify({
        board_id: "evil_board",
        width: 320,
        height: 180,
        fps: 24,
        chain_root: "0".repeat(64),
        slots: [
          {
            slot: 1,
            status: "active",
            media_type: "video",
            clip_rel_path: "../../outside-jail/secret.mp4",
            clip_sha256: "a".repeat(64),
            clip_sha_short: "aaaaaaaa",
            duration_sec: 1.0,
          },
        ],
      })
    );
    const verifyEvil = verifyAsciiBoardChainCore({ workspaceDir: wsDir, boardId: "evil_board" });
    assert.equal(verifyEvil.ok, false);
    assert.ok(verifyEvil.disk_mismatches.some((m) => m.reason === "clip_path_outside_workspace"));
    await assert.rejects(
      () => stitchAsciiBoardCore({ workspaceDir: wsDir, boardId: "evil_board", outputPath: "out.mp4" }),
      /traversal|outside/i
    );

    // 4. [P1] WASM DSP 0 dBFS VU meter & gain: "Infinity" safety
    const vuZero = renderAsciiVuMeter(0, 16);
    assert.equal(vuZero, "[################ 0.0 dB]", "0 dBFS must render full scale, not -60.0 dB silence");
    const stereoPcm = Buffer.alloc(64 * 4);
    for (let i = 0; i < 64; i += 1) {
      stereoPcm.writeInt16LE(12000, i * 4);
      stereoPcm.writeInt16LE(-12000, i * 4 + 2);
    }
    const infRes = await processStereoPcmWithWasm(stereoPcm, { gain: "Infinity" });
    assert.equal(infRes.frames, 64, 'gain: "Infinity" must not trap WASM');

    // 5. [P0/P1] REA PEM body redaction, "Basic authentication" false-positive fix, Bearer/JWT exposure, polyglot .py scan & media magic
    const pemAndTokens = [
      "-----BEGIN PRIVATE KEY-----",
      "MC4CAQAwBQYDK2VwBCIEIK9SECRETKEYBODY1234567890ABCDEFGH==",
      "-----END PRIVATE KEY-----",
      "Docs: Basic authentication is disabled on public endpoints.",
      "Header: Authorization: Basic YWRtaW46U3VwZXJTZWNyZXRQYXNzOTk=",
      "Token: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
    ].join("\n");
    fs.mkdirSync(path.join(wsDir, "polyglot"), { recursive: true });
    fs.writeFileSync(path.join(wsDir, "polyglot", "secrets.py"), pemAndTokens);

    const art = inspectArtifactCore({ workspaceDir: wsDir, workspacePath: "polyglot/secrets.py" });
    assert.equal(art.subject.format, "python");
    const artDump = JSON.stringify(art.normalized_result.strings_sample);
    assert.ok(!artDump.includes("MC4CAQAwBQYDK2Vw"), "PKCS#8 PEM private key body must NEVER leak in strings_sample");
    assert.ok(!artDump.includes("YWRtaW46U3VwZXJTZWNyZXRQYXNzOTk="), "Real Basic base64 credential must be scrubbed");
    assert.ok(artDump.includes("Basic authentication is disabled"), '"Basic authentication" prose must not false-positive');

    const exp = auditReleaseExposureCore({ workspaceDir: wsDir, workspacePath: "polyglot" });
    assert.equal(exp.normalized_result.files_scanned, 1, "Polyglot .py files must be scanned in directory audits");
    const ruleIds = new Set(exp.normalized_result.findings.map((f) => f.check_id));
    assert.ok(ruleIds.has("EXP-CRED-PRIVATE-KEY"));
    assert.ok(ruleIds.has("EXP-CRED-BASIC-AUTH"));
    assert.ok(ruleIds.has("EXP-CRED-BEARER"));
    assert.ok(ruleIds.has("EXP-CRED-JWT"));
    // Verify "Basic authentication" line (line 4) did NOT fire EXP-CRED-BASIC-AUTH
    assert.ok(
      !exp.normalized_result.findings.some((f) => f.check_id === "EXP-CRED-BASIC-AUTH" && f.line === 4),
      'Line 4 ("Basic authentication") must not false-positive'
    );

    // Media magic bytes detection (PNG, WAV, MP4)
    assert.equal(detectArtifactFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "a.bin").format, "png");
    assert.equal(detectArtifactFormat(Buffer.from("RIFF\x00\x00\x00\x00WAVEfmt "), "a.bin").format, "wav");
    assert.equal(detectArtifactFormat(Buffer.from([0, 0, 0, 20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]), "a.bin").format, "mp4");

    // 6. [P1] BT.709 real matrix conversion & Audio track A1 present in asciiVideoEditor.js
    const asciiSrc = fs.readFileSync(path.resolve("server/media/asciiVideoEditor.js"), "utf8");
    assert.ok(asciiSrc.includes("out_color_matrix=bt709:out_range=tv"));
    assert.ok(asciiSrc.includes('kind: "Audio"'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

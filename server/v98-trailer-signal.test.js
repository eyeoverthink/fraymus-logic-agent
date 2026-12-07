import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createAppServer } from "./index.js";
import { compileConvergingCinemaScriptCore, compileTrailerSequenceCore } from "./media/index.js";
import { TOOLS } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

test("v9.8.0 Trailer Architect + Signal 120s Converging Cinema: Live Skills, 3-Stage UE5 Lock, Async FFmpeg & 32-Tool MCP", async () => {
  // 1. Live .agents/skills/ installed on disk
  const seedanceSkillPath = path.join(ROOT_DIR, ".agents", "skills", "seedance-2-5-prompter", "SKILL.md");
  const signalSkillPath = path.join(ROOT_DIR, ".agents", "skills", "converging-cinema-sequencer", "SKILL.md");
  assert.equal(fs.existsSync(seedanceSkillPath), true, "seedance-2-5-prompter SKILL.md should exist");
  assert.equal(fs.existsSync(signalSkillPath), true, "converging-cinema-sequencer SKILL.md should exist");
  const seedanceMd = fs.readFileSync(seedanceSkillPath, "utf8");
  const signalMd = fs.readFileSync(signalSkillPath, "utf8");
  assert.match(seedanceMd, /\[MAINTAIN CONSISTENCY\]/);
  assert.match(seedanceMd, /No music at all/i);
  assert.match(signalMd, /120\.0/);
  assert.match(signalMd, /0:18–0:24/);

  // 2. Trailer Architect v9.8.0 compiler emits all 9 prompt stages + Suno lyrics + generation_settings
  const compiled = compileTrailerSequenceCore({
    soundtrack_id: "vice-synthwave-110",
    title: "VICE HORIZON VI — Director Cut",
    prop_name: "Candy-Red Convertible Roadster",
    char_a_name: "Vaughn",
    char_b_name: "Bruiser",
  });
  assert.equal(compiled.bpm, 110);
  assert.match(compiled.suno_lyrics, /\[Intro/);
  assert.match(compiled.suno_lyrics, /\[Drop/);
  assert.match(compiled.suno_lyrics, /\[Final Hit/);
  assert.match(compiled.prompts.trailer_look_analysis, /Unreal Engine 5/i);
  assert.match(compiled.prompts.ue5_face_shot_3x4, /3:4/);
  assert.match(compiled.prompts.ue5_face_shot_3x4, /wide-angle selfie distortion/i);
  assert.match(compiled.prompts.ue5_character_sheet_3panel, /LEFT PANEL.*FRONT/i);
  assert.match(compiled.prompts.ue5_character_sheet_3panel, /CENTER PANEL.*BACK/i);
  assert.match(compiled.prompts.ue5_character_sheet_3panel, /RIGHT PANEL.*CLOSE-UP/i);
  assert.match(compiled.prompts.ue5_video_character_element, /anti-voice-swap lock/i);
  assert.match(compiled.prompts.prop_sheet_18gray, /18% neutral gray/i);
  assert.match(compiled.prompts.location_without_ref, /SOLE IMAGE REF = @image1/i);
  assert.match(compiled.prompts.eight_block_sequence, /\[GOAL\]/);
  assert.match(compiled.prompts.eight_block_sequence, /\[EXCLUSIONS\]/);
  assert.match(compiled.prompts.eight_block_sequence, /\[MAINTAIN CONSISTENCY\]/);
  assert.match(compiled.prompts.eight_block_sequence, /No music at all/i);
  assert.equal(compiled.generation_settings.ue5_face_shot_3x4.aspect, "3:4");
  assert.equal(compiled.generation_settings.draft_video.resolution, "480p");

  // 3. Static audit: zero synchronous execFileSync / ffprobeVideo( / measureEbuR128( left in trailerArchitect.js
  const trailerSrc = fs.readFileSync(path.join(ROOT_DIR, "server", "media", "trailerArchitect.js"), "utf8");
  assert.equal(/\bexecFileSync\b/.test(trailerSrc), false, "trailerArchitect.js must not use execFileSync");
  assert.equal(/\bffprobeVideo\s*\(/.test(trailerSrc), false, "trailerArchitect.js must use ffprobeVideoAsync");
  assert.equal(/\bmeasureEbuR128\s*\(/.test(trailerSrc), false, "trailerArchitect.js must use measureEbuR128Async");
  assert.match(trailerSrc, /from "\.\/asyncFfmpeg\.js"/);

  // 4. Signal 120.0s Converging Dual-Vector Cinema Script Compiler (default + custom)
  const signalDefault = compileConvergingCinemaScriptCore({});
  assert.equal(signalDefault.ok, true);
  assert.equal(signalDefault.title, "Signal");
  assert.equal(signalDefault.total_duration_sec, 120);
  assert.equal(signalDefault.shot_count, 15);
  assert.deepEqual(signalDefault.cadence_sec, [12, 12, 10, 10, 8, 8, 6, 6, 4, 4, 3, 3, 2, 2, 30]);
  assert.equal(signalDefault.shots[0].actor, "DRONE");
  assert.equal(signalDefault.shots[0].direction_lock, "LEFT TO RIGHT");
  assert.equal(signalDefault.shots[1].actor, "KEEPER");
  assert.equal(signalDefault.shots[1].direction_lock, "RIGHT TO LEFT");
  assert.equal(signalDefault.shots[1].is_v2v_continuation, true);
  assert.equal(signalDefault.shots[1].v2v_timecode, "0:18–0:24");
  assert.equal(signalDefault.shots[1].parts.length, 2);
  assert.equal(signalDefault.shots[1].parts[1].is_v2v, true);
  assert.equal(signalDefault.shots[14].is_meeting_shot, true);
  assert.equal(signalDefault.shots[14].parts.length, 3);
  assert.match(signalDefault.markdown_script, /Shot 2 continued via video-to-video at 0:18–0:24/);

  const customConv = compileConvergingCinemaScriptCore({
    title: "Bridge of Embers",
    actor_a_name: "COURIER",
    actor_b_name: "WATCHMAN",
    world_a: "a brass clockwork canal district",
    world_b: "a volcanic glass spire above dark tides",
    meeting_location: "the iron drawbridge arch at twilight",
  });
  assert.equal(customConv.total_duration_sec, 120);
  assert.equal(customConv.actors.actor_a.name, "COURIER");
  assert.equal(customConv.actors.actor_b.name, "WATCHMAN");
  assert.match(customConv.shots[0].full_prompt, /COURIER/);
  assert.match(customConv.shots[0].full_prompt, /LEFT TO RIGHT/);
  assert.match(customConv.shots[1].full_prompt, /WATCHMAN/);
  assert.match(customConv.shots[1].full_prompt, /RIGHT TO LEFT/);

  // 5. Live server: HTTP converging-script route + async trailer draft/finalize non-blocking /api/health
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v98-"));
  const dbPath = path.join(tmpDir, "test.db");
  const mediaDir = path.join(tmpDir, "media");
  const srv = createAppServer({ dbPath, mediaDir, workspaceDir: path.join(tmpDir, "ws"), startCron: false });
  await new Promise((resolve) => srv.server.listen(0, "127.0.0.1", resolve));
  const { port } = srv.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const convRes = await fetch(`${baseUrl}/api/media/cinema-sequencer/converging-script`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Signal" }),
    });
    assert.equal(convRes.status, 200);
    const convJson = await convRes.json();
    assert.equal(convJson.script.total_duration_sec, 120);
    assert.equal(convJson.script.shot_count, 15);

    // Concurrent async trailer draft over HTTP + /api/health latency check
    const draftPromise = fetch(`${baseUrl}/api/media/trailer/draft`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ soundtrack_id: "vice-synthwave-110", offline_only: true }),
    });
    await new Promise((r) => setTimeout(r, 80));
    const t0 = performance.now();
    const hRes = await fetch(`${baseUrl}/api/health`);
    const healthMs = performance.now() - t0;
    assert.equal(hRes.status, 200);
    const hJson = await hRes.json();
    assert.equal(hJson.version, "10.0.1");
    assert.equal(hJson.mcp_tools, 33);
    assert.equal(healthMs < 200, true, `/api/health stayed responsive (${healthMs.toFixed(1)}ms) during async trailer draft`);

    const draftRes = await draftPromise;
    assert.equal(draftRes.status, 201);
    const draftOut = await draftRes.json();
    assert.equal(draftOut.run.status, "draft_480p");

    // Async finalize over HTTP (verifies route awaits finalizeTrailer1080pCore)
    const finRes = await fetch(`${baseUrl}/api/media/trailer/${encodeURIComponent(draftOut.run.id)}/finalize`, {
      method: "POST",
    });
    assert.equal(finRes.status, 200);
    const finOut = await finRes.json();
    assert.equal(finOut.run.status, "finalized_1080p");
    assert.equal(finOut.run.de_ai_finish_applied, true);
    assert.match(finOut.run.zip_url, /_trailer_master_kit\.zip$/);

    // 6. Piped stdio MCP verification: 32 tools, version 9.8.0, live fraymus_compile_converging_cinema_script call
    assert.equal(TOOLS.length, 33);
    const mcpInput = [
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
      JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "fraymus_compile_converging_cinema_script", arguments: { title: "Signal" } },
      }),
    ].join("\n") + "\n";

    const mcpRun = spawnSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
      input: mcpInput,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: dbPath, FRAYMUS_MEDIA_DIR: mediaDir },
      timeout: 20_000,
    });
    assert.equal(mcpRun.status, 0, mcpRun.stderr);
    const lines = mcpRun.stdout
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((l) => JSON.parse(l));
    assert.equal(lines[0].result.serverInfo.version, "10.0.1");
    assert.equal(lines[1].result.tools.length, 33);
    assert.equal(lines[2].result.isError, undefined);
    assert.equal(lines[2].result.structuredContent.total_duration_sec, 120);
    assert.equal(lines[2].result.structuredContent.shot_count, 15);
  } finally {
    srv.server.closeAllConnections?.();
    await new Promise((resolve) => srv.server.close(resolve));
    srv.db.raw.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
    } catch {
      // ignore Windows handle release race
    }
  }
});

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createAppServer } from "./index.js";
import {
  ffprobeVideoAsync,
  isWasmAudioDspLoaded,
  resetWasmAudioDspForTest,
  runFfmpegAsync,
  runFfmpegBinaryAsync,
} from "./media/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

async function makeTestImage(outPath, { bgHex = "#2E2E2E", subjectHex = "#E11D48", w = 160, h = 120 } = {}) {
  await runFfmpegAsync([
    "-y",
    "-f", "lavfi",
    "-i", `color=c=${bgHex}:s=${w}x${h}:d=0.1`,
    "-vf", `drawbox=x=${Math.round(w * 0.25)}:y=${Math.round(h * 0.2)}:w=${Math.round(w * 0.5)}:h=${Math.round(h * 0.6)}:color=${subjectHex}@1:t=fill`,
    "-frames:v", "1",
    outPath,
  ]);
}

async function makeSolidCanvas(outPath, { hex = "#0F172A", w = 320, h = 240 } = {}) {
  await runFfmpegAsync([
    "-y",
    "-f", "lavfi",
    "-i", `color=c=${hex}:s=${w}x${h}:d=0.1`,
    "-frames:v", "1",
    outPath,
  ]);
}

function runMcpScript(scriptPath, requests, env) {
  const input = requests.map((r) => JSON.stringify(r)).join("\n") + "\n";
  const res = spawnSync(process.execPath, [scriptPath], {
    input,
    encoding: "utf8",
    env: { ...process.env, ...env },
    timeout: 30_000,
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  return res.stdout
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

test("v9.9.0 The Band Suite: fray-scrape (Vector SVG + 1-9 Grid CLI/MCP), fray-tape (Lazy WASM Stereo Split + Screenshot CLI/MCP) & Band Roster", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v99-"));
  const wsDir = path.join(tmpDir, "ws");
  fs.mkdirSync(wsDir, { recursive: true });

  const heroJpg = path.join(wsDir, "hero.jpg");
  const baseBg = path.join(wsDir, "stage.png");
  await makeTestImage(heroJpg, { bgHex: "#2E2E2E", subjectHex: "#EF4444" });
  await makeSolidCanvas(baseBg, { hex: "#0F172A", w: 320, h: 240 });

  try {
    // ------------------------------------------------------------------ PHASE 1: fray-scrape CLI (Interactive 1..9 Grid) + MCP #2
    const interactiveRun = spawnSync(
      process.execPath,
      [path.join(ROOT_DIR, "server", "fray-scrape-cli.mjs"), "*.jpg", "./layered.png"],
      {
        cwd: wsDir,
        input: "2\nstage.png\n4\n",
        encoding: "utf8",
        timeout: 25_000,
      }
    );
    assert.equal(interactiveRun.status, 0, interactiveRun.stderr || interactiveRun.stdout);
    assert.match(interactiveRun.stdout, /\|1, 2, 3\|/);
    assert.match(interactiveRun.stdout, /\|X, 5, 6\|/);
    assert.match(interactiveRun.stdout, /Save at position : 4 : \(25, 0\)/);
    assert.equal(fs.existsSync(path.join(wsDir, "layered.png")), true);

    // Verify slot 4 (middle-left: center X ~ 64, Y ~ 120) actually received the red subject while slot 6 (right: X ~ 256) stayed dark navy!
    const decComp = await runFfmpegBinaryAsync(
      ["-v", "error", "-i", path.join(wsDir, "layered.png"), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
      { captureStdout: true }
    );
    const leftOff = (120 * 320 + 64) * 4;
    const rightOff = (120 * 320 + 260) * 4;
    assert.ok(decComp.stdoutBuffer[leftOff] > 180, `Slot 4 pixel should contain red subject, got R=${decComp.stdoutBuffer[leftOff]}`);
    assert.ok(decComp.stdoutBuffer[rightOff] < 40, `Slot 6 pixel should remain dark canvas, got R=${decComp.stdoutBuffer[rightOff]}`);

    // Dedicated MCP #2: fray-scrape-mcp (vectorize + layer_grid)
    const scrapeLines = runMcpScript(
      path.join(ROOT_DIR, "server", "fray-scrape-mcp.mjs"),
      [
        { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
        { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
        {
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: { name: "fray_scrape_vectorize", arguments: { input_pattern: "*.jpg", output_path: "vec/hero.png" } },
        },
        {
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "fray_scrape_layer_grid",
            arguments: { input_pattern: "*.jpg", base_layer_path: "stage.png", output_path: "mcp_pos4.png", position: 4 },
          },
        },
      ],
      { FRAYMUS_WORKSPACE_DIR: wsDir }
    );
    assert.equal(scrapeLines[0].result.serverInfo.name, "fray-scrape-mcp");
    assert.equal(scrapeLines[1].result.tools.length, 4);
    const vecOut = scrapeLines[2].result.structuredContent;
    assert.equal(vecOut.ok, true);
    const svgFile = path.join(wsDir, vecOut.results[0].svg_path);
    assert.equal(fs.existsSync(svgFile), true);
    const svgText = fs.readFileSync(svgFile, "utf8");
    assert.match(svgText, /<svg[^>]+viewBox="0 0 160 120"/);
    assert.match(svgText, /<path d="M/);
    assert.equal(scrapeLines[3].result.structuredContent.occupied_slots[0], 4);
    assert.match(scrapeLines[3].result.structuredContent.ascii_grid, /\|X, 5, 6\|/);

    // ------------------------------------------------------------------ PHASE 2: Lazy-Loading WASM DSP + fray-tape MCP #3
    resetWasmAudioDspForTest();
    assert.equal(isWasmAudioDspLoaded(), false, "WASM audio DSP must start strictly unloaded (lazy)");

    const tapeLines = runMcpScript(
      path.join(ROOT_DIR, "server", "fray-tape-mcp.mjs"),
      [
        { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
        { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
        {
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "fray_tape_record_loop",
            arguments: { source: "test_tone", bpm: 120, bars: 1, split_stereo: true, take_name: "groove", output_dir: "takes" },
          },
        },
        {
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "fray_tape_screenshot",
            arguments: { output_dir: "takes", filename: "snap1.png", synthetic_fallback: true },
          },
        },
      ],
      { FRAYMUS_WORKSPACE_DIR: wsDir }
    );
    assert.equal(tapeLines[0].result.serverInfo.name, "fray-tape-mcp");
    assert.equal(tapeLines[1].result.tools.length, 4);
    const recOut = tapeLines[2].result.structuredContent;
    assert.equal(recOut.ok, true);
    assert.equal(recOut.wasm_dsp_loaded, true);
    assert.ok(recOut.wasm_bytes > 100 && recOut.wasm_bytes < 4096, `Expected compact real WASM binary, got ${recOut.wasm_bytes}B`);
    assert.ok(Math.abs(recOut.duration_sec - 2.0) < 0.05, `1 bar @ 120 BPM = 2.0s, got ${recOut.duration_sec}s`);
    assert.ok(recOut.telemetry.rms_l_dbfs > recOut.telemetry.rms_r_dbfs, "Left channel (0.35 amp) should meter hotter than Right (0.25 amp)");
    assert.equal(fs.existsSync(path.join(wsDir, recOut.outputs.stereo_wav)), true);
    assert.equal(fs.existsSync(path.join(wsDir, recOut.outputs.left_wav)), true);
    assert.equal(fs.existsSync(path.join(wsDir, recOut.outputs.right_wav)), true);

    const probeL = await ffprobeVideoAsync(path.join(wsDir, recOut.outputs.left_wav));
    assert.equal(probeL.streams[0].sample_rate, "48000");

    const snapOut = tapeLines[3].result.structuredContent;
    assert.equal(snapOut.ok, true);
    assert.equal(fs.existsSync(path.join(wsDir, snapOut.output_path)), true);

    // ------------------------------------------------------------------ PHASE 3: The Band Roster MCP #4 + HTTP Routes
    const bandLines = runMcpScript(
      path.join(ROOT_DIR, "server", "fray-band-mcp.mjs"),
      [
        { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
        { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
        { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "band_meet_members", arguments: {} } },
        {
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: { name: "band_tell_member", arguments: { member: "my drum player", request: "lock 110 bpm" } },
        },
        {
          jsonrpc: "2.0",
          id: 5,
          method: "tools/call",
          params: {
            name: "band_run_jam",
            arguments: { bpm: 120, bars: 1, output_dir: "jam1", base_layer_path: "stage.png", grid_position: 4 },
          },
        },
      ],
      { FRAYMUS_WORKSPACE_DIR: wsDir }
    );
    assert.equal(bandLines[0].result.serverInfo.name, "fray-band-mcp");
    assert.equal(bandLines[1].result.tools.length, 4);
    assert.equal(bandLines[2].result.structuredContent.member_count, 6);
    assert.equal(bandLines[3].result.structuredContent.member, "drummer");
    assert.equal(bandLines[3].result.structuredContent.tempo.bpm, 110);
    const jamOut = bandLines[4].result.structuredContent;
    assert.equal(jamOut.ok, true);
    assert.equal(jamOut.band_cues.sound_engineer.audio.wasm_dsp_loaded, true);
    assert.equal(jamOut.band_cues.stage_designer.occupied_slots[0], 4);
    assert.equal(fs.existsSync(path.join(wsDir, "jam1", "jam_composite.png")), true);

    // Live HTTP /api/band/roster + /api/band/tell
    const dbPath = path.join(tmpDir, "v99.db");
    const mediaDir = path.join(tmpDir, "media");
    const srv = createAppServer({ dbPath, mediaDir, workspaceDir: wsDir, startCron: false });
    await new Promise((r) => srv.server.listen(0, "127.0.0.1", r));
    const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;
    try {
      const rRes = await fetch(`${baseUrl}/api/band/roster`);
      assert.equal(rRes.status, 200);
      const rJson = await rRes.json();
      assert.equal(rJson.member_count, 6);

      const tRes = await fetch(`${baseUrl}/api/band/tell`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ member: "guitarist", request: "preview grid", args: { position: 4 } }),
      });
      assert.equal(tRes.status, 200);
      const tJson = await tRes.json();
      assert.equal(tJson.member, "stage_designer");
      assert.match(tJson.result.ascii_grid, /\|X, 5, 6\|/);
    } finally {
      srv.server.closeAllConnections?.();
      await new Promise((r) => srv.server.close(r));
      srv.db.raw.close();
    }
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
    } catch {
      // ignore Windows cleanup lock
    }
  }
});

// FRAYMUS v9.9.0 — fray-tape Engine (Sound Engineer)
// Terminal audio-card capture (Windows dshow / virtual loopback / test tone),
// bar-exact BPM loop recording, real-time lazy-loaded WASM stereo L/R channel splitting,
// and instant timestamped desktop screenshot capture (gdigrab).

import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { resolveWorkspacePath } from "../team/workspace.js";
import { runFfmpegAsync, runFfmpegBinaryAsync } from "./asyncFfmpeg.js";
import { encodePcmToWavBuffer, isWasmAudioDspLoaded, processStereoPcmWithWasm } from "./wasmAudioDsp.js";

function resolveSafeFolder(workspaceDir, relDir = "takes") {
  fs.mkdirSync(workspaceDir, { recursive: true });
  const raw = String(relDir || "takes").trim();
  if (!raw || raw === "." || raw === "/workspace") {
    const root = fs.realpathSync(path.resolve(workspaceDir));
    return { fullPath: root, relPath: ".", root };
  }
  const res = resolveWorkspacePath(workspaceDir, raw);
  fs.mkdirSync(res.fullPath, { recursive: true });
  return res;
}

/**
 * List local audio capture devices (Windows DirectShow audio inputs / Stereo Mix / virtual loopback drivers).
 */
export async function listAudioCaptureDevicesCore() {
  if (process.platform !== "win32") {
    return {
      ok: true,
      platform: process.platform,
      devices: [],
      note: "Use source: 'test_tone' or supply a platform FFmpeg input device.",
    };
  }

  return new Promise((resolve) => {
    const child = spawn("ffmpeg", ["-hide_banner", "-list_devices", "true", "-f", "dshow", "-i", "dummy"], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stderr = "";
    const timer = setTimeout(() => {
      try { child.kill("SIGTERM"); } catch { /* ignore */ }
      resolve({ ok: true, platform: "win32", devices: [], note: "Device probe timed out" });
    }, 8_000);
    if (typeof timer.unref === "function") timer.unref();

    child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
    child.on("error", () => {
      clearTimeout(timer);
      resolve({ ok: false, platform: "win32", devices: [], note: "ffmpeg not available" });
    });
    child.on("close", () => {
      clearTimeout(timer);
      const devices = [];
      const lines = stderr.split(/\r?\n/);
      for (const line of lines) {
        const m = line.match(/"([^"]+)"\s*\(audio\)/i);
        if (m) {
          const name = m[1];
          const isLoopbackLike = /stereo mix|loopback|cable|vb-audio|voicemeeter|what u hear/i.test(name);
          devices.push({
            name,
            dshow_spec: `audio=${name}`,
            kind: isLoopbackLike ? "loopback_or_virtual" : "input_or_mic",
          });
        }
      }
      resolve({
        ok: true,
        platform: "win32",
        device_count: devices.length,
        devices,
        tip: devices.some((d) => d.kind === "loopback_or_virtual")
          ? "Loopback / virtual driver detected — pass its name to fray_tape_record_loop!"
          : "Enable 'Stereo Mix' in Windows Sound Recording settings or install VB-Cable for direct sound-card loopback; any mic device above works right away.",
      });
    });
  });
}

/**
 * Record an audio loop (straight from audio card / mic via dshow, or synthetic dual-channel test_tone)
 * streaming 48kHz stereo PCM through the lazy-loaded WASM DSP into stereo + split L/R .wav files.
 */
export async function recordAudioLoopCore({
  workspaceDir,
  outputDir = "takes",
  takeName = "",
  source = "dshow", // "dshow" | "test_tone"
  deviceName = "",
  durationSec = 4,
  bpm = 0,
  bars = 0,
  splitStereo = true,
  gain = 1.0,
  sampleRate = 48_000,
} = {}) {
  const outFolder = resolveSafeFolder(workspaceDir, outputDir);
  const safeRate = Number(sampleRate) === 44_100 ? 44_100 : 48_000;
  const safeBpm = Number(bpm) > 0 ? Math.max(40, Math.min(240, Number(bpm))) : 0;
  const safeBars = Number(bars) > 0 ? Math.max(1, Math.min(32, Math.round(Number(bars)))) : 0;

  let effectiveDuration = Math.max(0.5, Math.min(120, Number(durationSec) || 4));
  if (safeBpm > 0 && safeBars > 0) {
    effectiveDuration = Number(((60 / safeBpm) * 4 * safeBars).toFixed(3));
  }

  const stamp = crypto.randomBytes(3).toString("hex");
  const baseName = String(takeName || `take_${stamp}`).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48) || `take_${stamp}`;

  let ffmpegInputArgs;
  let actualSource = source;
  if (source === "test_tone") {
    // Distinct stereo channels: 220Hz pulse on Left, 440Hz harmonic on Right so L/R split is verifiable!
    ffmpegInputArgs = [
      "-f", "lavfi",
      "-i", `aevalsrc='0.35*sin(2*PI*220*t)|0.25*sin(2*PI*440*t)':s=${safeRate}:d=${effectiveDuration}`,
    ];
  } else {
    let targetDevice = String(deviceName || "").trim();
    if (!targetDevice) {
      const probed = await listAudioCaptureDevicesCore();
      const loopback = probed.devices.find((d) => d.kind === "loopback_or_virtual");
      targetDevice = loopback?.name || probed.devices[0]?.name || "";
    }
    if (!targetDevice) {
      throw new Error('No Windows audio capture device found. Pass source: "test_tone" or specify device_name.');
    }
    actualSource = `dshow:audio=${targetDevice}`;
    ffmpegInputArgs = ["-f", "dshow", "-i", `audio=${targetDevice}`, "-t", String(effectiveDuration)];
  }

  // Stream raw 48kHz stereo s16le PCM directly into memory -> lazy-loaded WASM DSP
  const rec = await runFfmpegBinaryAsync(
    [
      "-v", "error",
      ...ffmpegInputArgs,
      "-ar", String(safeRate),
      "-ac", "2",
      "-f", "s16le",
      "-",
    ],
    { captureStdout: true, timeoutMs: Math.max(30_000, Math.round(effectiveDuration * 1000) + 15_000), label: "fray-tape-rec" }
  );

  const safeGain = gain === undefined || gain === null || Number.isNaN(Number(gain)) ? 1.0 : Number(gain);
  const stereoPcm = rec.stdoutBuffer;
  const wasmOut = await processStereoPcmWithWasm(stereoPcm, { gain: safeGain });

  // Interleave post-gain clamped WASM L/R channels so stereo_wav matches _L.wav/_R.wav gain parity!
  const postGainStereo = Buffer.allocUnsafe(wasmOut.frames * 4);
  for (let i = 0; i < wasmOut.frames; i += 1) {
    postGainStereo[i * 4] = wasmOut.left_pcm[i * 2];
    postGainStereo[i * 4 + 1] = wasmOut.left_pcm[i * 2 + 1];
    postGainStereo[i * 4 + 2] = wasmOut.right_pcm[i * 2];
    postGainStereo[i * 4 + 3] = wasmOut.right_pcm[i * 2 + 1];
  }
  const stereoPath = path.join(outFolder.fullPath, `${baseName}_stereo.wav`);
  fs.writeFileSync(stereoPath, encodePcmToWavBuffer(postGainStereo, { sampleRate: safeRate, channels: 2 }));

  let leftRel = "";
  let rightRel = "";
  if (splitStereo) {
    const leftPath = path.join(outFolder.fullPath, `${baseName}_L.wav`);
    const rightPath = path.join(outFolder.fullPath, `${baseName}_R.wav`);
    fs.writeFileSync(leftPath, encodePcmToWavBuffer(wasmOut.left_pcm, { sampleRate: safeRate, channels: 1 }));
    fs.writeFileSync(rightPath, encodePcmToWavBuffer(wasmOut.right_pcm, { sampleRate: safeRate, channels: 1 }));
    leftRel = path.relative(outFolder.root, leftPath).split(path.sep).join("/");
    rightRel = path.relative(outFolder.root, rightPath).split(path.sep).join("/");
  }

  return {
    ok: true,
    source: actualSource,
    sample_rate: safeRate,
    duration_sec: Number((wasmOut.frames / safeRate).toFixed(3)),
    bpm: safeBpm || null,
    bars: safeBars || null,
    frames: wasmOut.frames,
    wasm_dsp_loaded: isWasmAudioDspLoaded(),
    wasm_bytes: wasmOut.wasm_bytes,
    telemetry: wasmOut.telemetry,
    outputs: {
      stereo_wav: path.relative(outFolder.root, stereoPath).split(path.sep).join("/"),
      left_wav: leftRel,
      right_wav: rightRel,
    },
  };
}

/**
 * Split any existing stereo audio file inside /workspace into separate mono _L.wav and _R.wav stems
 * using the lazy-loaded WASM DSP kernel.
 */
export async function splitStereoAudioFileCore({
  workspaceDir,
  workspacePath,
  outputDir = "",
  gain = 1.0,
  sampleRate = 48_000,
} = {}) {
  const src = resolveWorkspacePath(workspaceDir, workspacePath);
  if (!fs.existsSync(src.fullPath)) {
    throw new Error(`Audio file not found in /workspace: ${workspacePath}`);
  }
  const safeRate = Number(sampleRate) === 44_100 ? 44_100 : 48_000;
  const outFolder = outputDir
    ? resolveSafeFolder(workspaceDir, outputDir)
    : { fullPath: path.dirname(src.fullPath), root: src.root };

  const dec = await runFfmpegBinaryAsync(
    ["-v", "error", "-i", src.fullPath, "-ar", String(safeRate), "-ac", "2", "-f", "s16le", "-"],
    { captureStdout: true, timeoutMs: 60_000, label: "fray-tape-split" }
  );

  const wasmOut = await processStereoPcmWithWasm(dec.stdoutBuffer, { gain });
  const base = path.basename(src.fullPath, path.extname(src.fullPath));
  const leftPath = path.join(outFolder.fullPath, `${base}_L.wav`);
  const rightPath = path.join(outFolder.fullPath, `${base}_R.wav`);
  fs.writeFileSync(leftPath, encodePcmToWavBuffer(wasmOut.left_pcm, { sampleRate: safeRate, channels: 1 }));
  fs.writeFileSync(rightPath, encodePcmToWavBuffer(wasmOut.right_pcm, { sampleRate: safeRate, channels: 1 }));

  return {
    ok: true,
    source_path: src.relPath,
    sample_rate: safeRate,
    duration_sec: Number((wasmOut.frames / safeRate).toFixed(3)),
    frames: wasmOut.frames,
    wasm_dsp_loaded: isWasmAudioDspLoaded(),
    wasm_bytes: wasmOut.wasm_bytes,
    telemetry: wasmOut.telemetry,
    outputs: {
      left_wav: path.relative(outFolder.root, leftPath).split(path.sep).join("/"),
      right_wav: path.relative(outFolder.root, rightPath).split(path.sep).join("/"),
    },
  };
}

/**
 * Instant terminal/MCP Screenshot Button (Windows gdigrab desktop snap, or headless test slate).
 */
export async function captureDesktopScreenshotCore({
  workspaceDir,
  outputDir = "takes",
  filename = "",
  syntheticFallback = false,
} = {}) {
  const outFolder = resolveSafeFolder(workspaceDir, outputDir);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const safeName =
    String(filename || `snap_${stamp}.png`).replace(/[^a-zA-Z0-9._-]/g, "_").replace(/\.png$/i, "") + ".png";
  const outFull = path.join(outFolder.fullPath, safeName);

  let modeUsed = "gdigrab";
  if (!syntheticFallback && process.platform === "win32") {
    try {
      await runFfmpegAsync(
        ["-y", "-v", "error", "-f", "gdigrab", "-framerate", "1", "-i", "desktop", "-frames:v", "1", outFull],
        { timeoutMs: 12_000, label: "fray-tape-snap" }
      );
    } catch {
      modeUsed = "synthetic_fallback";
    }
  } else {
    modeUsed = "synthetic_fallback";
  }

  if (modeUsed === "synthetic_fallback") {
    await runFfmpegAsync(
      [
        "-y", "-v", "error",
        "-f", "lavfi",
        "-i", "color=c=#1e293b:s=640x360:d=0.1",
        "-vf", "drawbox=x=192:y=90:w=256:h=180:color=#38bdf8@1:t=fill",
        "-frames:v", "1",
        outFull,
      ],
      { timeoutMs: 10_000, label: "fray-tape-snap-fb" }
    );
  }

  return {
    ok: true,
    capture_mode: modeUsed,
    output_path: path.relative(outFolder.root, outFull).split(path.sep).join("/"),
    bytes: fs.statSync(outFull).size,
    captured_at: new Date().toISOString(),
  };
}

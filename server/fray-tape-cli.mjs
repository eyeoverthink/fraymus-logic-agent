#!/usr/bin/env node
// FRAYMUS v9.9.0 — fray-tape Interactive Terminal Audio Loopback Recorder & Screenshot CLI (Sound Engineer)
// Usage:
//   fray-tape --list-devices
//   fray-tape --duration 4 --bpm 110 --bars 2 --split-lr --out ./takes
//   fray-tape --split ./song.wav
//   fray-tape --screenshot --out ./takes

import {
  captureDesktopScreenshotCore,
  listAudioCaptureDevicesCore,
  recordAudioLoopCore,
  splitStereoAudioFileCore,
} from "./media/frayTapeEngine.js";

function parseArgs(argv) {
  const flags = {
    listDevices: false,
    screenshot: false,
    splitFile: "",
    source: "dshow",
    device: "",
    duration: 4,
    bpm: 0,
    bars: 0,
    splitLr: true,
    gain: 1.0,
    out: "takes",
    name: "",
    synthetic: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "-h" || a === "--help") flags.help = true;
    else if (a === "--list-devices") flags.listDevices = true;
    else if (a === "--screenshot" || a === "-p") flags.screenshot = true;
    else if (a === "--split-lr") flags.splitLr = true;
    else if (a === "--no-split-lr") flags.splitLr = false;
    else if (a === "--synthetic") flags.synthetic = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--split" && argv[i + 1]) flags.splitFile = argv[++i];
    else if (a === "--source" && argv[i + 1]) flags.source = argv[++i];
    else if (a === "--device" && argv[i + 1]) flags.device = argv[++i];
    else if (a === "--duration" && argv[i + 1]) flags.duration = Number(argv[++i]) || 4;
    else if (a === "--bpm" && argv[i + 1]) flags.bpm = Number(argv[++i]) || 0;
    else if (a === "--bars" && argv[i + 1]) flags.bars = Number(argv[++i]) || 0;
    else if (a === "--gain" && argv[i + 1]) flags.gain = Number(argv[++i]) || 1.0;
    else if ((a === "--out" || a === "-o") && argv[i + 1]) flags.out = argv[++i];
    else if (a === "--name" && argv[i + 1]) flags.name = argv[++i];
  }
  return flags;
}

function printHelp() {
  console.log([
    "fray-tape (FRAYMUS Sound Engineer v9.9.0)",
    "Stream audio from your sound card / mic into a lazy-loaded WASM stereo L/R splitter + instant screenshot button.",
    "",
    "Examples:",
    "  fray-tape --list-devices",
    "  fray-tape --duration 4 --bpm 110 --bars 2 --split-lr --out ./takes",
    "  fray-tape --source test_tone --bpm 110 --bars 1 --split-lr",
    "  fray-tape --split ./takes/jam_stereo.wav",
    "  fray-tape --screenshot --out ./takes",
  ].join("\n"));
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help) {
    printHelp();
    return;
  }
  const cwd = process.cwd();

  if (flags.listDevices) {
    const res = await listAudioCaptureDevicesCore();
    if (flags.json) console.log(JSON.stringify(res, null, 2));
    else {
      console.log(`Audio capture devices (${res.device_count || 0}):`);
      for (const d of res.devices) console.log(`  - [${d.kind}] ${d.name}`);
      if (res.tip) console.log(`\nTip: ${res.tip}`);
    }
    return;
  }

  if (flags.screenshot && !flags.splitFile && flags.source === "dshow" && !flags.device && !flags.bpm && !flags.bars) {
    const snap = await captureDesktopScreenshotCore({
      workspaceDir: cwd,
      outputDir: flags.out,
      filename: flags.name,
      syntheticFallback: flags.synthetic,
    });
    if (flags.json) console.log(JSON.stringify(snap, null, 2));
    else console.log(`Screenshot captured (${snap.capture_mode}) -> ${snap.output_path} (${snap.bytes} bytes)`);
    return;
  }

  if (flags.splitFile) {
    const res = await splitStereoAudioFileCore({
      workspaceDir: cwd,
      workspacePath: flags.splitFile,
      outputDir: flags.out === "takes" ? "" : flags.out,
      gain: flags.gain,
    });
    if (flags.json) console.log(JSON.stringify(res, null, 2));
    else {
      console.log(`Split stereo via lazy WASM (${res.wasm_bytes}B) -> L: ${res.outputs.left_wav} | R: ${res.outputs.right_wav}`);
      console.log(`  L ${res.telemetry.vu_l}   R ${res.telemetry.vu_r}`);
    }
    return;
  }

  const rec = await recordAudioLoopCore({
    workspaceDir: cwd,
    outputDir: flags.out,
    takeName: flags.name,
    source: flags.source,
    deviceName: flags.device,
    durationSec: flags.duration,
    bpm: flags.bpm,
    bars: flags.bars,
    splitStereo: flags.splitLr,
    gain: flags.gain,
  });

  let snap = null;
  if (flags.screenshot) {
    snap = await captureDesktopScreenshotCore({
      workspaceDir: cwd,
      outputDir: flags.out,
      syntheticFallback: flags.synthetic,
    });
  }

  if (flags.json) {
    console.log(JSON.stringify({ ...rec, screenshot: snap }, null, 2));
  } else {
    console.log(`FRAY-TAPE · Sound Engineer [${rec.source} · ${rec.sample_rate}Hz · ${rec.duration_sec}s · WASM ${rec.wasm_bytes}B]`);
    console.log(`  L ${rec.telemetry.vu_l}   R ${rec.telemetry.vu_r}`);
    console.log(`  Stereo -> ${rec.outputs.stereo_wav}`);
    if (rec.outputs.left_wav) {
      console.log(`  Split  -> L: ${rec.outputs.left_wav}  |  R: ${rec.outputs.right_wav}`);
    }
    if (snap) console.log(`  Snap   -> ${snap.output_path}`);
  }
}

main().catch((err) => {
  console.error(`[fray-tape] ${err?.message || err}`);
  process.exit(1);
});

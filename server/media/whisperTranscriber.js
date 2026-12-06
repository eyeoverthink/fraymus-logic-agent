// FRAYMUS v8.1.0 — Local Neural Speech-to-Text Bridge (faster-whisper, $0.00 local)
// Auto-discovers local Python runtime with faster_whisper installed, runs local neural STT
// on any vault MP4/MP3/WAV, and produces timestamped segments + WebVTT (.vtt) + SubRip (.srt).

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUNNER_PATH = path.join(__dirname, "whisper_runner.py");

let cachedProbe = null;

function candidatePythons() {
  const list = [];
  if (process.env.FRAYMUS_WHISPER_PYTHON) list.push(process.env.FRAYMUS_WHISPER_PYTHON);
  if (process.platform === "win32") {
    const userProfile = process.env.USERPROFILE || "C:\\Users\\eyeov";
    list.push(
      path.join(userProfile, "AppData", "Local", "Programs", "Python", "Python312", "python.exe"),
      path.join(userProfile, "AppData", "Local", "Programs", "Python", "Python311", "python.exe"),
      "python"
    );
  } else {
    list.push("python3", "python");
  }
  return [...new Set(list)];
}

export function probeLocalWhisper(force = false) {
  if (cachedProbe && !force) return cachedProbe;
  for (const bin of candidatePythons()) {
    if (path.isAbsolute(bin) && !fs.existsSync(bin)) continue;
    try {
      const res = spawnSync(bin, ["-c", "import faster_whisper; print(faster_whisper.__version__)"], {
        encoding: "utf8",
        timeout: 6000,
        windowsHide: true,
      });
      if (res.status === 0 && res.stdout.trim()) {
        cachedProbe = {
          available: true,
          version: res.stdout.trim(),
          python_bin: bin,
          default_model: "tiny.en",
        };
        return cachedProbe;
      }
    } catch {
      // try next
    }
  }
  cachedProbe = { available: false, version: null, python_bin: null, default_model: "tiny.en" };
  return cachedProbe;
}

export function transcribeWithLocalWhisper(absMediaPath, { model_size = "tiny.en" } = {}) {
  const probe = probeLocalWhisper();
  if (!probe.available || !probe.python_bin) {
    return { ok: false, error: "faster-whisper not available locally" };
  }
  if (!fs.existsSync(absMediaPath)) {
    return { ok: false, error: `Media file not found: ${absMediaPath}` };
  }
  const safeModel = ["tiny.en", "base.en", "small.en", "tiny", "base"].includes(model_size)
    ? model_size
    : "tiny.en";

  const res = spawnSync(probe.python_bin, [RUNNER_PATH, absMediaPath, safeModel], {
    encoding: "utf8",
    timeout: 180_000,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });

  if (res.status !== 0) {
    return {
      ok: false,
      error: (res.stderr || res.stdout || "whisper execution failed").slice(0, 320),
    };
  }

  const lines = String(res.stdout || "")
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(lines[i]);
      if (parsed && parsed.ok) return parsed;
    } catch {
      // keep scanning backwards for JSON line
    }
  }
  return { ok: false, error: "Could not parse Whisper JSON output" };
}

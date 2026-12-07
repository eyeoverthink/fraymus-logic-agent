// Neural Voiceover + Exact Word-Level Timestamp Engine.
// Uses Microsoft Neural Voices (edge-tts) with exact WordBoundary timings for
// frame-accurate burned-in karaoke captions, falling back cleanly to Windows SAPI offline.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PYTHON_TTS_SCRIPT = `
import asyncio, json, sys, edge_tts

async def main():
    text = sys.argv[1]
    voice = sys.argv[2]
    rate = sys.argv[3]
    out_mp3 = sys.argv[4]
    out_json = sys.argv[5]
    comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    timings = []
    with open(out_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start_s = chunk["offset"] / 10_000_000.0
                dur_s = chunk["duration"] / 10_000_000.0
                timings.append({
                    "word": chunk["text"],
                    "start": round(start_s, 3),
                    "end": round(start_s + dur_s, 3),
                })
    with open(out_json, "w", encoding="utf-8") as jf:
        json.dump(timings, jf, ensure_ascii=False, indent=2)

asyncio.run(main())
`;

export const MAX_CADENCE_FALLBACK_SEC = 60;
export const MAX_CADENCE_WORDS = 400;

function probeAudioDuration(audioPath) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", audioPath],
    { encoding: "utf8", windowsHide: true }
  ).trim();
  const duration = Number(out);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`ffprobe returned no duration for ${audioPath}`);
  }
  return duration;
}

/**
 * Missing or failed ffprobe must not discard a speech file that was already written.
 */
export function safeProbeDurationOrFallback(audioPath, probeFn, fallbackDurationSec) {
  try {
    const probed = probeFn(audioPath);
    if (typeof probed === "number" && Number.isFinite(probed) && probed > 0) return probed;
  } catch {
    // Keep the planned duration. The audio file itself stays in place.
  }
  return fallbackDurationSec;
}

export function isSyntheticVoiceoverAllowed(explicitAllow = false) {
  return Boolean(
    explicitAllow ||
      process.env.FRAYMUS_ALLOW_SYNTHETIC_VOICEOVER === "1" ||
      process.env.NODE_TEST_CONTEXT ||
      process.env.CI === "true"
  );
}

export function buildBoundedCadencePlan(text) {
  const rawWords = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const truncated = rawWords.length > MAX_CADENCE_WORDS;
  const safeWords = rawWords.length > 0 ? rawWords.slice(0, MAX_CADENCE_WORDS) : ["silence"];
  const durationSec = Math.min(
    MAX_CADENCE_FALLBACK_SEC,
    Math.max(0.8, Number((safeWords.length * 0.18).toFixed(3)))
  );
  const step = durationSec / safeWords.length;
  const timings = safeWords.map((word, i) => ({
    word,
    start: Number((i * step).toFixed(3)),
    end: Number(((i + 1) * step).toFixed(3)),
  }));
  return { durationSec, timings, truncated };
}

export function encodeBoundedCadenceWav(durationSec, sampleRate = 16000) {
  const clampedSec = Math.min(MAX_CADENCE_FALLBACK_SEC, Math.max(0.1, Number(durationSec) || 0.8));
  const clampedRate = Math.min(48000, Math.max(8000, Math.floor(sampleRate)));
  const frames = Math.max(1, Math.floor(clampedSec * clampedRate));
  const dataBytes = frames * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(clampedRate, 24);
  buf.writeUInt32LE(clampedRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataBytes, 40);
  const amp = 0.08 * 32767;
  for (let i = 0; i < frames; i += 1) {
    const sample = Math.round(Math.sin((2 * Math.PI * 210 * i) / clampedRate) * amp);
    buf.writeInt16LE(sample, 44 + i * 2);
  }
  return buf;
}

export function toWavFallbackPath(outAudioPath) {
  const parsed = path.parse(outAudioPath);
  if (parsed.ext.toLowerCase() === ".wav") return outAudioPath;
  return path.join(parsed.dir, `${parsed.name}.wav`);
}

function readTimingsOrPlan(timingsPath, plan) {
  try {
    if (fs.existsSync(timingsPath)) {
      const parsed = JSON.parse(fs.readFileSync(timingsPath, "utf8"));
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // A bad timings file must not discard the audio that was already synthesized.
  }
  return plan.timings;
}

function writeCadenceResult(outAudioPath, timingsPath, engine, voice, durationSec, timings, extra = {}) {
  fs.writeFileSync(timingsPath, JSON.stringify(timings, null, 2), "utf8");
  const ext = path.extname(outAudioPath).toLowerCase();
  return {
    engine,
    voice,
    audioPath: outAudioPath,
    timingsPath,
    timings,
    durationSec,
    isSpeech: extra.isSpeech !== false,
    syntheticFallback: Boolean(extra.syntheticFallback),
    mimeType: extra.mimeType || (ext === ".wav" ? "audio/wav" : "audio/mpeg"),
    truncated: Boolean(extra.truncated),
  };
}

function speechResult(outAudioPath, timingsPath, engine, voice, text) {
  const plan = buildBoundedCadencePlan(text);
  const timings = readTimingsOrPlan(timingsPath, plan);
  const lastEnd = Number(timings[timings.length - 1]?.end);
  const fallback = Number.isFinite(lastEnd) && lastEnd > 0 ? lastEnd : plan.durationSec;
  const durationSec = safeProbeDurationOrFallback(outAudioPath, probeAudioDuration, fallback);
  return writeCadenceResult(outAudioPath, timingsPath, engine, voice, durationSec, timings, {
    isSpeech: true,
    syntheticFallback: false,
  });
}

function writeSyntheticCadence(outAudioPath, timingsPath, text) {
  if (!isSyntheticVoiceoverAllowed()) {
    const err = new Error(
      "Neural voiceover is unavailable. Set FRAYMUS_ALLOW_SYNTHETIC_VOICEOVER=1 to allow a labeled cadence bed."
    );
    err.status = 503;
    throw err;
  }
  const plan = buildBoundedCadencePlan(text);
  const wavPath = toWavFallbackPath(outAudioPath);
  fs.writeFileSync(wavPath, encodeBoundedCadenceWav(plan.durationSec));
  let audioPath = wavPath;
  let mimeType = "audio/wav";
  if (path.extname(outAudioPath).toLowerCase() === ".mp3" && wavPath !== outAudioPath) {
    try {
      execFileSync(
        "ffmpeg",
        ["-y", "-hide_banner", "-loglevel", "error", "-i", wavPath, "-c:a", "libmp3lame", "-b:a", "128k", outAudioPath],
        { stdio: "pipe", timeout: 20_000, windowsHide: true }
      );
      audioPath = outAudioPath;
      mimeType = "audio/mpeg";
      try {
        fs.unlinkSync(wavPath);
      } catch {
        // The mp3 is the published file. A leftover wav is unused.
      }
    } catch {
      audioPath = wavPath;
      mimeType = "audio/wav";
    }
  }
  const durationSec = safeProbeDurationOrFallback(audioPath, probeAudioDuration, plan.durationSec);
  return writeCadenceResult(audioPath, timingsPath, "procedural-cadence", "offline-cadence", durationSec, plan.timings, {
    isSpeech: false,
    syntheticFallback: true,
    mimeType,
    truncated: plan.truncated,
  });
}

/**
 * Synthesizes studio-grade neural voiceover + exact word timings.
 * Default voice: en-US-AndrewMultilingualNeural (warm, expressive documentary narrator).
 */
export function synthesizeNeuralVoiceover({
  text,
  voice = "en-US-AndrewMultilingualNeural",
  rate = "+4%",
  outAudioPath,
  outTimingsPath = "",
}) {
  fs.mkdirSync(path.dirname(outAudioPath), { recursive: true });
  const timingsPath = outTimingsPath || `${outAudioPath}.timings.json`;

  try {
    execFileSync("python", ["-c", PYTHON_TTS_SCRIPT, text, voice, rate, outAudioPath, timingsPath], {
      stdio: "pipe",
      timeout: 45_000,
      windowsHide: true,
    });
  } catch {
    // edge-tts is optional. A missing interpreter must not erase a file written earlier.
  }
  if (fs.existsSync(outAudioPath) && fs.statSync(outAudioPath).size > 2000) {
    return speechResult(outAudioPath, timingsPath, "edge-tts-neural", voice, text);
  }

  // Offline fallback: Windows System.Speech WAV -> MP3 (env-var passed; immune to smart-quote / PS injection)
  const sapiWav = `${outAudioPath}.sapi.wav`;
  try {
    const ps = [
      "Add-Type -AssemblyName System.Speech",
      "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer",
      "$s.Rate = 1",
      "$s.SetOutputToWaveFile($env:FRAYMUS_TTS_WAV)",
      "$s.Speak($env:FRAYMUS_TTS_TEXT)",
      "$s.Dispose()",
    ].join("; ");
    execFileSync("powershell", ["-NoProfile", "-Command", ps], {
      stdio: "pipe",
      timeout: 30_000,
      windowsHide: true,
      env: { ...process.env, FRAYMUS_TTS_WAV: sapiWav, FRAYMUS_TTS_TEXT: String(text || "") },
    });
    execFileSync(
      "ffmpeg",
      ["-y", "-i", sapiWav, "-c:a", "libmp3lame", "-b:a", "192k", outAudioPath],
      { stdio: "pipe", windowsHide: true }
    );
  } catch {
    // powershell or ffmpeg is absent. Fall through without treating that as a bad speech file.
  }
  if (fs.existsSync(outAudioPath) && fs.statSync(outAudioPath).size > 500) {
    return speechResult(outAudioPath, timingsPath, "windows-sapi-offline", "Microsoft SAPI", text);
  }

  return writeSyntheticCadence(outAudioPath, timingsPath, text);
}

function fmtAssTime(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.floor((safe - Math.floor(safe)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export const CAPTION_STYLES = [
  { id: "gold-karaoke", label: "Gold Pop Karaoke (Word-by-Word)" },
  { id: "minimal-editorial", label: "Minimal Editorial (Clean Film)" },
  { id: "bold-box", label: "Bold Box Social (High Contrast)" },
  { id: "none", label: "Off (Clean Cinema Frame)" },
];

/**
 * Generates broadcast-grade ASS captions supporting 4 selectable styles:
 *   - "gold-karaoke": active spoken word pops 110% in warm gold
 *   - "minimal-editorial": crisp clean film subtitles in lower third
 *   - "bold-box": opaque high-contrast social caption box
 *   - "none": returns empty string
 */
export function buildKaraokeAssCaptions(
  timings = [],
  { width = 720, height = 1280, wordsPerChunk = 3, style = "gold-karaoke" } = {}
) {
  if (style === "none") return "";

  const isWide = width > height;
  const fontSize = Math.round((isWide ? height : width) * (style === "minimal-editorial" ? 0.048 : 0.068));
  const marginV = Math.round(height * (isWide ? 0.08 : 0.13));
  const chunkSize = style === "minimal-editorial" ? Math.max(4, wordsPerChunk + 2) : wordsPerChunk;

  let styleLine = `Style: PopCaption,Arial Black,${fontSize},&H00FFFFFF,&H0066D1FF,&H000D0D14,&H90000000,-1,0,0,0,100,100,0,0,1,5,3,2,42,42,${marginV},1`;
  if (style === "minimal-editorial") {
    styleLine = `Style: PopCaption,Segoe UI,${fontSize},&H00F8FAFC,&H00F8FAFC,&H000B1020,&H70000000,-1,0,0,0,100,100,1,0,1,2.5,2,2,56,56,${marginV},1`;
  } else if (style === "bold-box") {
    styleLine = `Style: PopCaption,Arial Black,${fontSize},&H00FFFFFF,&H0000D4FF,&H0012121A,&HD80B1020,-1,0,0,0,100,100,0,0,3,10,0,2,40,40,${marginV},1`;
  }

  const lines = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 2",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    styleLine,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  for (let i = 0; i < timings.length; i += chunkSize) {
    const chunk = timings.slice(i, i + chunkSize);
    if (chunk.length === 0) continue;

    if (style === "minimal-editorial") {
      const start = chunk[0].start;
      const end = Math.max(start + 0.2, chunk[chunk.length - 1].end + 0.12);
      const phrase = chunk.map((c) => String(c.word || "").replace(/[{}]/g, "")).join(" ");
      lines.push(`Dialogue: 0,${fmtAssTime(start)},${fmtAssTime(end)},PopCaption,,0,0,0,,${phrase}`);
      continue;
    }

    // Word-by-word pop highlight for gold-karaoke and bold-box
    const highlightColor = style === "bold-box" ? "&H0038BDF8&" : "&H0055CCFF&";
    for (let activeIdx = 0; activeIdx < chunk.length; activeIdx++) {
      const start = chunk[activeIdx].start;
      const nextWordStart =
        activeIdx + 1 < chunk.length
          ? chunk[activeIdx + 1].start
          : timings[i + chunkSize]?.start ?? chunk[activeIdx].end + 0.15;
      const end = Math.max(start + 0.08, Math.min(chunk[activeIdx].end + 0.25, nextWordStart));

      const styledText = chunk
        .map((item, idx) => {
          const clean = String(item.word || "").replace(/[{}]/g, "").toUpperCase();
          if (idx === activeIdx) {
            return `{\\c${highlightColor}\\fscx110\\fscy110}${clean}{\\c&H00FFFFFF&\\fscx100\\fscy100}`;
          }
          return clean;
        })
        .join(" ");

      lines.push(`Dialogue: 0,${fmtAssTime(start)},${fmtAssTime(end)},PopCaption,,0,0,0,,${styledText}`);
    }
  }

  return lines.join("\n");
}

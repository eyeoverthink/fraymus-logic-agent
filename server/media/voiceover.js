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

function probeAudioDuration(audioPath) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", audioPath],
    { encoding: "utf8" }
  ).trim();
  return Number(out) || 0;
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
    });
    if (fs.existsSync(outAudioPath) && fs.statSync(outAudioPath).size > 2000) {
      const timings = fs.existsSync(timingsPath) ? JSON.parse(fs.readFileSync(timingsPath, "utf8")) : [];
      const durationSec = probeAudioDuration(outAudioPath);
      return {
        engine: "edge-tts-neural",
        voice,
        audioPath: outAudioPath,
        timingsPath,
        timings,
        durationSec,
      };
    }
  } catch {
    // Fall back to offline Windows SAPI below
  }

  // Offline fallback: Windows System.Speech WAV -> MP3 (env-var passed; immune to smart-quote / PS injection)
  const wavPath = `${outAudioPath}.wav`;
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
    env: { ...process.env, FRAYMUS_TTS_WAV: wavPath, FRAYMUS_TTS_TEXT: String(text || "") },
  });
  execFileSync("ffmpeg", ["-y", "-i", wavPath, "-c:a", "libmp3lame", "-b:a", "192k", outAudioPath], { stdio: "pipe" });
  const durationSec = probeAudioDuration(outAudioPath);
  const words = text.trim().split(/\s+/).filter(Boolean);
  const step = words.length > 0 ? durationSec / words.length : 0;
  const timings = words.map((w, i) => ({
    word: w,
    start: Number((i * step).toFixed(3)),
    end: Number(((i + 1) * step).toFixed(3)),
  }));
  fs.writeFileSync(timingsPath, JSON.stringify(timings, null, 2), "utf8");
  return {
    engine: "windows-sapi-offline",
    voice: "Microsoft SAPI",
    audioPath: outAudioPath,
    timingsPath,
    timings,
    durationSec,
  };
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

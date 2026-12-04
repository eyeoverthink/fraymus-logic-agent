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

  // Offline fallback: Windows System.Speech WAV -> MP3
  const wavPath = `${outAudioPath}.wav`;
  const ps = `
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.Rate = 1
$s.SetOutputToWaveFile('${wavPath.replace(/'/g, "''")}')
$s.Speak('${text.replace(/'/g, "''")}')
$s.Dispose()
`;
  execFileSync("powershell", ["-NoProfile", "-Command", ps], { stdio: "pipe", timeout: 30_000 });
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

/**
 * Generates broadcast-grade Word-Highlighted Karaoke ASS captions (3 words per chunk,
 * active spoken word pops in warm gold #FFD166 with crisp dark stroke in lower-third safe zone).
 */
export function buildKaraokeAssCaptions(timings = [], { width = 720, height = 1280, wordsPerChunk = 3 } = {}) {
  const fontSize = Math.round(width * 0.072);
  const marginV = Math.round(height * 0.14);

  const lines = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 2",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: PopCaption,Arial Black,${fontSize},&H00FFFFFF,&H0066D1FF,&H000D0D14,&H90000000,-1,0,0,0,100,100,0,0,1,5,3,2,42,42,${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  for (let i = 0; i < timings.length; i += wordsPerChunk) {
    const chunk = timings.slice(i, i + wordsPerChunk);
    if (chunk.length === 0) continue;

    // Emit one crisp highlight event per active word in the 3-word phrase so the active word pops in gold!
    for (let activeIdx = 0; activeIdx < chunk.length; activeIdx++) {
      const start = chunk[activeIdx].start;
      const nextWordStart =
        activeIdx + 1 < chunk.length
          ? chunk[activeIdx + 1].start
          : timings[i + wordsPerChunk]?.start ?? chunk[activeIdx].end + 0.15;
      const end = Math.max(start + 0.08, Math.min(chunk[activeIdx].end + 0.25, nextWordStart));

      const styledText = chunk
        .map((item, idx) => {
          const clean = String(item.word || "").replace(/[{}]/g, "").toUpperCase();
          if (idx === activeIdx) {
            return `{\\c&H0055CCFF&\\fscx110\\fscy110}${clean}{\\c&H00FFFFFF&\\fscx100\\fscy100}`;
          }
          return clean;
        })
        .join(" ");

      lines.push(`Dialogue: 0,${fmtAssTime(start)},${fmtAssTime(end)},PopCaption,,0,0,0,,${styledText}`);
    }
  }

  return lines.join("\n");
}

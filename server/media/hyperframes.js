// Deterministic Programmatic Video Composition (HyperFrames) + Cantor Stem Arranger.
// Abstracted from fraymus-fly-io/server/agent/media.ts, agents/video_director.md,
// and agents/cantor.md.

import fs from "node:fs";
import path from "node:path";
import { newId } from "../db.js";

export const HYPERFRAMES_PRESETS = {
  landscape: { width: 1920, height: 1080, label: "16:9 Landscape (1080p)" },
  portrait: { width: 1080, height: 1920, label: "9:16 Portrait (1080x1920)" },
  square: { width: 1080, height: 1080, label: "1:1 Square (1080x1080)" },
  "4k-landscape": { width: 3840, height: 2160, label: "16:9 4K UHD" },
  "4k-portrait": { width: 2160, height: 3840, label: "9:16 4K Vertical" },
};

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Generates a single-file, frame-accurate HyperFrames HTML composition with
 * declarative data-* attributes, clip tracks, and window.__timelines["main"].
 * Also runs interactively in any browser iframe for instant studio preview.
 */
export function generateHyperFramesHtml({
  title = "FRAYMUS Launch Reel",
  subtitle = "Deterministic HTML + Timeline Video Composition",
  beats = [
    { heading: "01 · Problem", body: "Cloud lock-in & unpredictable video drift" },
    { heading: "02 · Architecture", body: "Free-first local studio + Ed25519 receipts" },
    { heading: "03 · Ship", body: "Frame-accurate MP4/WebM straight from HTML" },
  ],
  palette = ["#0b1020", "#4f46e5", "#f59e0b"],
  preset = "landscape",
  fps = 30,
  durationSec = 12,
}) {
  const dims = HYPERFRAMES_PRESETS[preset] || HYPERFRAMES_PRESETS.landscape;
  const safeBeats = Array.isArray(beats) && beats.length > 0 ? beats : [{ heading: title, body: subtitle }];
  const segDur = Number((durationSec / safeBeats.length).toFixed(2));
  const [c1 = "#0b1020", c2 = "#4f46e5", c3 = "#f59e0b"] = palette;

  const clipMarkup = safeBeats
    .map((beat, i) => {
      const start = Number((i * segDur).toFixed(2));
      return `    <div class="clip" data-start="${start}" data-duration="${segDur}" data-track-index="0" data-beat-index="${i}">
      <div class="kicker">${escapeHtml(beat.heading || `Beat ${i + 1}`)}</div>
      <h1>${escapeHtml(i === 0 ? title : beat.heading || title)}</h1>
      <p>${escapeHtml(beat.body || subtitle)}</p>
    </div>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} · HyperFrames</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: ${c1}; color: #fff; font-family: system-ui, -apple-system, sans-serif; }
    #stage {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at 75% 25%, ${c3}44, transparent 55%), linear-gradient(135deg, ${c1}, ${c2}aa 65%, #070b14);
    }
    .clip {
      position: absolute;
      inset: 8%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 14px;
      padding: 40px;
      border-radius: 24px;
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(11,16,32,0.55);
      backdrop-filter: blur(12px);
      opacity: 0;
      transform: translateY(18px) scale(0.98);
      transition: opacity 0.35s ease, transform 0.35s ease;
    }
    .clip.active { opacity: 1; transform: translateY(0) scale(1); }
    .kicker { font-family: monospace; font-size: 14px; letter-spacing: 0.16em; text-transform: uppercase; color: ${c3}; }
    h1 { font-size: clamp(26px, 4.5vw, 58px); line-height: 1.08; letter-spacing: -0.02em; }
    p { font-size: clamp(14px, 2vw, 24px); color: rgba(255,255,255,0.82); max-width: 44ch; line-height: 1.45; }
    #hud {
      position: absolute;
      left: 24px; right: 24px; bottom: 20px;
      display: flex; align-items: center; gap: 12px;
      font-family: monospace; font-size: 12px; color: rgba(255,255,255,0.75);
    }
    #bar-wrap { flex: 1; height: 5px; background: rgba(255,255,255,0.18); border-radius: 99px; overflow: hidden; }
    #bar { height: 100%; width: 0%; background: ${c3}; }
  </style>
</head>
<body>
  <div id="stage" data-composition-id="main" data-start="0" data-duration="${durationSec}" data-width="${dims.width}" data-height="${dims.height}" data-fps="${fps}">
${clipMarkup}
    <div id="hud">
      <span>HYPERFRAMES · ${dims.width}x${dims.height} @ ${fps}fps</span>
      <div id="bar-wrap"><div id="bar"></div></div>
      <span id="tc">0.0s / ${durationSec}s</span>
    </div>
  </div>
  <script>
    (function () {
      const stage = document.getElementById("stage");
      const total = Number(stage.dataset.duration) || ${durationSec};
      const clips = Array.from(document.querySelectorAll(".clip"));
      const bar = document.getElementById("bar");
      const tc = document.getElementById("tc");
      let currentTime = 0;

      function seek(t) {
        currentTime = Math.max(0, Math.min(total, Number(t) || 0));
        clips.forEach((el) => {
          const s = Number(el.dataset.start) || 0;
          const d = Number(el.dataset.duration) || total;
          const on = currentTime >= s && (currentTime < s + d || (currentTime >= total && s + d >= total));
          el.classList.toggle("active", on);
        });
        bar.style.width = ((currentTime / total) * 100).toFixed(2) + "%";
        tc.textContent = currentTime.toFixed(1) + "s / " + total + "s";
      }

      // Paused deterministic timeline hook expected by HyperFrames renderer
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = {
        paused: true,
        duration: () => total,
        time: (t) => (t === undefined ? currentTime : (seek(t), window.__timelines["main"])),
        seek,
      };

      seek(0);
      // Lightweight live preview loop when opened interactively in studio iframe
      if (!navigator.webdriver) {
        let last = performance.now();
        function tick(now) {
          const dt = (now - last) / 1000;
          last = now;
          seek((currentTime + dt) % total);
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
    })();
  </script>
</body>
</html>`;
}

export function validateHyperFramesHtml(html) {
  const src = String(html || "");
  const errors = [];
  if (!src.includes('data-composition-id="main"')) errors.push('Missing data-composition-id="main"');
  if (!src.includes("data-duration=")) errors.push("Missing data-duration attribute");
  if (!src.includes("data-width=") || !src.includes("data-height=")) errors.push("Missing data-width/data-height");
  if (!src.includes('class="clip"') && !src.includes("data-track-index=")) errors.push("Missing .clip timeline tracks");
  if (!src.includes('window.__timelines["main"]')) errors.push('Missing window.__timelines["main"] controller');
  return { valid: errors.length === 0, errors };
}

/**
 * Single deterministic self-repair pass (mirrors video_director.md 1x repair rule).
 */
export function repairHyperFramesHtml(html, fallbackOpts = {}) {
  const check = validateHyperFramesHtml(html);
  if (check.valid) return { html, repaired: false, validation: check };
  const rebuilt = generateHyperFramesHtml(fallbackOpts);
  return {
    html: rebuilt,
    repaired: true,
    original_errors: check.errors,
    validation: validateHyperFramesHtml(rebuilt),
  };
}

export function composeHyperFramesPackage({
  title,
  subtitle,
  beats,
  palette,
  preset = "landscape",
  format = "mp4",
  fps = 30,
  quality = "looks",
  durationSec = 12,
  customHtml = "",
  mediaDir,
}) {
  const compId = newId("hf");
  const rawHtml = customHtml?.trim()
    ? customHtml
    : generateHyperFramesHtml({ title, subtitle, beats, palette, preset, fps, durationSec });

  const { html, repaired, original_errors, validation } = repairHyperFramesHtml(rawHtml, {
    title,
    subtitle,
    beats,
    palette,
    preset,
    fps,
    durationSec,
  });

  const dims = HYPERFRAMES_PRESETS[preset] || HYPERFRAMES_PRESETS.landscape;
  let previewUrl = "";
  let htmlPath = "";
  if (mediaDir) {
    fs.mkdirSync(mediaDir, { recursive: true });
    const filename = `${compId}.html`;
    htmlPath = path.join(mediaDir, filename);
    fs.writeFileSync(htmlPath, html, "utf8");
    previewUrl = `/api/media-files/${filename}`;
  }

  return {
    composition_id: compId,
    title: title || "HyperFrames Composition",
    preset,
    dimensions: dims,
    format,
    fps,
    quality,
    duration_sec: durationSec,
    risk_tier: "approval",
    repaired,
    original_errors: original_errors || [],
    validation,
    preview_url: previewUrl,
    render_command: `npx hyperframes render "${htmlPath || `${compId}.html`}" --format ${format} --fps ${fps} --quality ${quality} --out "${compId}.${format}"`,
    html,
  };
}

/**
 * Cantor (MD-04) — Multi-Voice Musical & Vocal Stem Arranger.
 * Produces structured section/stem blueprints ready for music/voice generation models.
 */
export function buildCantorArrangement({
  brief,
  tempoBpm = 112,
  musicalKey = "D minor",
  mood = "cinematic-warm",
  voices = ["Lead Vocal (Alto)", "Counter-Harmony (Tenor)", "Sub-Bass Pulse", "Tactile Percussion"],
}) {
  const clean = String(brief || "Atmospheric product anthem").trim();
  const sections = [
    {
      name: "Intro",
      bars: 4,
      energy: 0.35,
      stems: [voices[2], voices[3]],
      direction: "Sparse warm analog pad with soft room percussion opening space for narration.",
      lyrics_cue: "[Instrumental swell — breathy vocal texture]",
    },
    {
      name: "Verse 1",
      bars: 8,
      energy: 0.6,
      stems: [voices[0], voices[2], voices[3]],
      direction: "Close-mic lead vocal delivering crisp rhythmic phrasing over locked sub-bass.",
      lyrics_cue: `Focus motif around: "${clean.slice(0, 72)}"`,
    },
    {
      name: "Chorus / Lift",
      bars: 8,
      energy: 0.92,
      stems: voices,
      direction: "Full 4-stem stack; tenor counter-harmony opens thirds on downbeats; wide stereo shimmer.",
      lyrics_cue: "Anthemic hook repeating core thesis in 4-syllable cadence.",
    },
    {
      name: "Outro / Tail",
      bars: 4,
      energy: 0.28,
      stems: [voices[0], voices[2]],
      direction: "Strip percussion cleanly at bar 21; sustain root chord for 1.5s brand lockup tail.",
      lyrics_cue: "[Soft vocal resolve on root note]",
    },
  ];

  return {
    agent: "MD-04 · Cantor",
    title: clean.slice(0, 64),
    tempo_bpm: tempoBpm,
    key: musicalKey,
    mood,
    time_signature: "4/4",
    voices,
    sections,
    generator_prompt: `[Style: ${mood}, ${tempoBpm} BPM, ${musicalKey}, 4/4] [Stems: ${voices.join(", ")}] [Brief: ${clean}] [Structure: Intro(4) -> Verse(8) -> Chorus(8) -> Outro(4)] [Mix: -14 LUFS broadcast headroom, clear vocal pocket]`,
  };
}

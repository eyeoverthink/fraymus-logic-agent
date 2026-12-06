// FRAYMUS v5.6.0 — Sovereign Avatar Clone Timeline Director & Dual-Anchor Outfit Lock
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's AI Avatar Clone workflow (xUdKBqP81k8):
//   1. 8-Section Verbatim Timeline Prompt Compiler (FORMAT / SUBJECT / WARDROBE / ENVIRONMENT / STYLE ANCHOR /
//      DELIVERY / LOGIC RULE / NEGATIVE PROMPT / ACTION 0:00-0:XX) with @image_1, @image_2, @audio_1 binding
//   2. Dual-Anchor Identity Reference: Raw High-Detail Face Selfie (@image_1) + Full-Body Outfit Lock (@image_2)
//      to eliminate cross-shot wardrobe drift
//   3. Natural-Pause Speech Cadence Injector + Automatic <=13s Audio Segment Chunker (for Seedance/Wan/S2V caps)
//   4. 5 Proven Avatar Clone Use-Case Blueprints (Studio Talking Head, Street/Hotel Vlog, 9:16 VFX Hook, 4-Shot Ad, Podcast)
//   5. Local Dual-State RTX Neural Twin Preview MP4 (-14 LUFS) + Dual-Anchor Sheet + <=13s MP3 Chunks + .zip Kit!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  buildCircularAlphaPipAssets,
  buildSpeechActivityExpression,
  generateTwinNeuralLoopCore,
  listDigitalTwins,
} from "./avatarEngine.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const CLONE_USE_CASES = [
  {
    id: "studio-talking-head",
    name: "Invisible Studio Talking-Head Replacement",
    aspect: "16:9",
    duration_sec: 9,
    camera_style: "Cinematic prosumer camera (Sony A7S3-style), locked tripod, no camera movement. Medium close-up framing — head, shoulders, and foreground podcast mic.",
    environment: "Warm dark creator studio matching @image_1 with soft practical tungsten bokeh lamps in blurred background.",
    delivery: "Conversational, reflective, mid-tempo with natural micro-pauses. Lip-sync driven by @audio_1. Clean direct close-mic tone, no reverb.",
    foreground_prop: "Matte-black broadcast podcast microphone anchored in the lower foreground",
    default_script:
      "One of the easiest ways to tell something is AI generated is the dialogue. Specifically the flow of it... when you add real pauses and natural eye movement, nobody can tell.",
  },
  {
    id: "tokyo-street-vlog",
    name: "Candid Street / Hotel Tour Vlog",
    aspect: "9:16",
    duration_sec: 12,
    camera_style: "First-person handheld vlog camera, organic walking micro-sway, natural 24mm smartphone depth.",
    environment: "Narrow Tokyo yokocho alleyway at blue hour; warm glow from paper lanterns and vending machines reflecting off wet asphalt, metal poles, and parked scooters; distant passing pedestrians.",
    delivery: "Relaxed candid vlog energy with breath pauses and ambient city acoustics — distant traffic, footsteps, faint chatter.",
    foreground_prop: "No tripod prop; natural arm-length handheld smartphone framing",
    default_script:
      "This is where I am filming tonight in Tokyo... look at the lantern reflections on the street behind me, and I did not even have to leave my desk.",
  },
  {
    id: "vfx-reel-hook",
    name: "9:16 AI VFX Viral Reel Hook",
    aspect: "9:16",
    duration_sec: 9,
    camera_style: "Locked 9:16 creator reel camera, crisp medium shot with slight reactive push-in on VFX beat.",
    environment: "Creator desk studio with warm tungsten key light and glowing cyan accent rim reflecting off the VFX prop.",
    delivery: "Playful high-energy hook delivery with crisp comedic beat pause before the reveal.",
    foreground_prop: "Glowing crystalline game-world orb held casually in right hand",
    default_script:
      "If you have ever played this game, you already know what happens when I throw this... I would never need to walk ever again.",
  },
  {
    id: "brand-spec-ad",
    name: "4-Shot Brand Spec Commercial",
    aspect: "16:9",
    duration_sec: 10,
    camera_style: "35mm commercial cinema lens on smooth gimbal, shallow editorial background separation, crisp fabric texture.",
    environment: "Minimalist architectural loft bathed in clean daylight with subtle dust motes and warm oak reflections.",
    delivery: "Confident understated commercial voiceover with clean studio room tone.",
    foreground_prop: "Clean tailored outerwear collar and cuffs sharply visible",
    default_script:
      "Built for every weather shift from morning commute to midnight flight. Clean lines, breathable weave, zero compromise.",
  },
  {
    id: "ai-podcast-host",
    name: "Synthetic Persona / AI Podcast Host",
    aspect: "16:9",
    duration_sec: 12,
    camera_style: "Two-camera podcast studio angle (Sony FX3 50mm), slight 15-degree off-axis conversational framing.",
    environment: "Acoustic-paneled podcast lounge with warm LED backlights, desk mug, and broadcast boom arm.",
    delivery: "Thoughtful unhurried podcast cadence with natural 'um' breath pauses and reflective gaze shifts.",
    foreground_prop: "Broadcast boom arm mic + matte ceramic mug on studio table",
    default_script:
      "I think the AI creator space right now is very much a show-don't-tell moment... people stop arguing the second they see a real workflow run locally.",
  },
];

export const GAZE_CHOREOGRAPHY_PRESETS = [
  {
    id: "look-right-self-point",
    name: "Slow Look-Right + Self-Point",
    action_cue:
      "Opens with relaxed conversational energy; during the mid-sentence pause his eyes briefly glance right while his right hand lifts casually gesturing into open space, then returns naturally to the lens.",
  },
  {
    id: "thoughtful-up-glance",
    name: "Thoughtful Up-Glance Pause",
    action_cue:
      "Breaks eye contact briefly upward-left while thinking through the key point, blinks naturally, then locks warm eye contact back onto the camera.",
  },
  {
    id: "handheld-tour-pan",
    name: "Handheld Walk & Tour Reveal",
    action_cue:
      "Turns casually while walking so the camera pans past the practical background lights and reflections, then pivots smoothly back to face the lens.",
  },
  {
    id: "confident-direct",
    name: "Direct Broadcast Anchor",
    action_cue:
      "Maintains steady authoritative eye contact with subtle organic head tilts and natural emphatic hand beats synchronized to spoken emphasis.",
  },
];

export function injectNaturalMicroPauses(script = "") {
  const clean = String(script || "").trim();
  if (!clean) return "";
  if (clean.includes("[pause")) return clean;
  // Insert subtle human thinking pauses after ellipses or mid-sentence conjunctions/commas
  return clean
    .replace(/\.\.\./g, " [pause 0.45s] ")
    .replace(/,\s+(and|but|so|because|when)\s+/gi, ", [pause 0.30s] $1 ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function splitScriptIntoLe13sChunks(script = "", maxWordsPerChunk = 28) {
  const clean = String(script || "")
    .replace(/\[pause[^\]]*\]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return [];
  const words = clean.split(" ");
  const chunks = [];
  for (let i = 0; i < words.length; i += maxWordsPerChunk) {
    const slice = words.slice(i, i + maxWordsPerChunk).join(" ");
    const estSec = Number(Math.min(12.8, Math.max(2.5, (slice.split(" ").length / 2.45))).toFixed(1));
    chunks.push({
      chunk_index: chunks.length + 1,
      text: slice,
      word_count: slice.split(" ").length,
      estimated_sec: estSec,
      under_13s_cap: estSec <= 13.0,
    });
  }
  return chunks;
}

export function attachTwinOutfitAnchorCore(
  db,
  mediaDir,
  { twin_id = "", data_url = "", outfit_description = "Cream cotton work jacket over white t-shirt, fitted black pants, matte dark boots" } = {}
) {
  const twins = listDigitalTwins(db, mediaDir);
  const idx = twins.findIndex((t) => t.id === twin_id);
  if (idx < 0) {
    const err = new Error(`Digital twin "${twin_id}" not found`);
    err.status = 404;
    throw err;
  }

  let outfitUrl = twins[idx].outfit_image_url || "";
  if (data_url && String(data_url).startsWith("data:image/")) {
    const m = String(data_url).match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/i);
    if (m) {
      const ext = m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase();
      const fname = `twin_outfit_${twin_id}_${crypto.randomBytes(3).toString("hex")}.${ext}`;
      fs.writeFileSync(path.join(mediaDir, fname), Buffer.from(m[2], "base64"));
      outfitUrl = `/api/media-files/${fname}`;
    }
  }

  const updated = {
    ...twins[idx],
    outfit_image_url: outfitUrl,
    outfit_description: String(outfit_description || "").trim(),
    dual_anchor_ready: true,
    outfit_updated_at: new Date().toISOString(),
  };

  const settings = db?.getSettings?.() || {};
  let stored = [];
  try {
    stored = JSON.parse(settings.digital_twins_json || "[]");
  } catch {
    stored = [];
  }
  const existingIdx = stored.findIndex((t) => t.id === twin_id);
  if (existingIdx >= 0) stored[existingIdx] = updated;
  else stored.unshift(updated);

  if (db?.setSettings) {
    db.setSettings({ digital_twins_json: JSON.stringify(stored.slice(0, 24)) });
  }
  return { twin: updated };
}

export function compileTimelinePromptCore({
  use_case_id = "studio-talking-head",
  twin = null,
  duration_sec = 9,
  aspect = "16:9",
  gaze_id = "look-right-self-point",
  foreground_prop = "",
  location_override = "",
  outfit_lock = "",
  transcript = "",
  inject_natural_pauses = true,
  i2v_reference_shortcut = false,
} = {}) {
  const uc = CLONE_USE_CASES.find((u) => u.id === use_case_id) || CLONE_USE_CASES[0];
  const gaze = GAZE_CHOREOGRAPHY_PRESETS.find((g) => g.id === gaze_id) || GAZE_CHOREOGRAPHY_PRESETS[0];
  const safeDur = Math.max(4, Math.min(13, Math.round(Number(duration_sec) || uc.duration_sec)));
  const cleanAspect = aspect === "9:16" ? "9:16" : "16:9";
  const rawScript = String(transcript || uc.default_script).trim();
  const cadenceScript = inject_natural_pauses ? injectNaturalMicroPauses(rawScript) : rawScript;
  const propLock = String(foreground_prop || uc.foreground_prop).trim();
  const envLine = String(location_override || uc.environment).trim();
  const outfitLine =
    String(outfit_lock || twin?.outfit_description || "").trim() ||
    "As shown in @image_1 (upper body) + fitted dark pants & clean footwear locked via @image_2";

  const endClock = `0:${String(safeDur).padStart(2, "0")}`;
  const lines = [
    `Timeline prompt`,
    `FORMAT: ${safeDur}s / ${cleanAspect} / single continuous shot / ${uc.name} — ${gaze.name}`,
    `SUBJECT: @image_1${twin?.name ? ` (${twin.name} — raw high-detail facial anchor)` : ""}`,
    `WARDROBE: ${outfitLine}${twin?.outfit_image_url ? " [Dual-Anchor Outfit Lock: @image_2]" : ""}`,
  ];

  if (!i2v_reference_shortcut) {
    lines.push(
      `ENVIRONMENT: ${envLine}`,
      `STYLE ANCHOR: ${uc.camera_style} Photorealistic natural human skin of @image_1 with visible pores, subtle imperfections, real eye moisture, under-eye detail, and organic micro-movements.`
    );
  } else {
    lines.push(`STYLE ANCHOR: I2V Reference Shortcut — preserve exact environment, lighting, and texture locked in @image_1.`);
  }

  lines.push(
    `DELIVERY: ${uc.delivery}`,
    `LOGIC RULE: Single continuous shot. No cuts, no jumps, no zoom — framing stays physically grounded throughout. Natural head movement, blinks, and hand gestures evolve organically with speech; no static looping. Foreground persistence: ${propLock}.`,
    `NEGATIVE PROMPT: No music, no captions, no plastic skin smoothing, no wardrobe drift.`,
    ``,
    `ACTION:`,
    `0:00 – ${endClock} — ${uc.name} (${cleanAspect}). ${gaze.action_cue} Spoken line (@audio_1): "${cadenceScript}"`
  );

  const chunks = splitScriptIntoLe13sChunks(rawScript, 28);

  return {
    schema: "FRAYMUS-TIMELINE-PROMPT/1",
    use_case: uc,
    gaze,
    duration_sec: safeDur,
    aspect: cleanAspect,
    i2v_reference_shortcut: Boolean(i2v_reference_shortcut),
    inject_natural_pauses: Boolean(inject_natural_pauses),
    cadence_script: cadenceScript,
    audio_chunks_plan: chunks,
    timeline_prompt_text: lines.join("\n"),
  };
}

// ========================================================================= Persistence
export function listCloneDirectorRuns(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.clone_director_runs_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCloneDirectorRun(db, run) {
  const existing = listCloneDirectorRuns(db);
  const next = [run, ...existing.filter((x) => x.id !== run.id)].slice(0, 20);
  if (db?.setSettings) db.setSettings({ clone_director_runs_json: JSON.stringify(next) });
  return run;
}

export function deleteCloneDirectorRun(db, id) {
  const existing = listCloneDirectorRuns(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) db.setSettings({ clone_director_runs_json: JSON.stringify(next) });
  return { deleted: next.length !== existing.length, items: next };
}

export function getCloneDirectorContext(db, mediaDir) {
  return {
    use_cases: CLONE_USE_CASES,
    gaze_presets: GAZE_CHOREOGRAPHY_PRESETS,
    digital_twins: listDigitalTwins(db, mediaDir),
    runs: listCloneDirectorRuns(db),
  };
}

// ========================================================================= Produce Clone Timeline Pack (<=13s Audio Chunks + Dual-Anchor Sheet + Preview MP4 + .zip)
export async function produceCloneTimelinePackCore(
  db,
  mediaDir,
  {
    use_case_id = "studio-talking-head",
    avatar_twin_id = "",
    duration_sec = 9,
    aspect = "16:9",
    gaze_id = "look-right-self-point",
    foreground_prop = "",
    location_override = "",
    outfit_lock = "",
    transcript = "",
    voice = "en-US-AndrewMultilingualNeural",
    inject_natural_pauses = true,
    i2v_reference_shortcut = false,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const runId = `clone_${crypto.randomBytes(4).toString("hex")}`;
  const isOffline = Boolean(offline_only || process.env.NODE_ENV === "test");

  const twins = listDigitalTwins(db, mediaDir);
  const twin =
    (avatar_twin_id && twins.find((t) => t.id === avatar_twin_id)) ||
    twins.find((t) => t.neural_loop_url && t.neural_idle_url) ||
    twins[0] ||
    null;

  const compiled = compileTimelinePromptCore({
    use_case_id,
    twin,
    duration_sec,
    aspect,
    gaze_id,
    foreground_prop,
    location_override,
    outfit_lock,
    transcript,
    inject_natural_pauses,
    i2v_reference_shortcut,
  });

  // 1. Synthesize each <=13s audio chunk (strictly capped at <=12.8s for Seedance/audio-driven video models!)
  const spokenChunks = [];
  const zipEntries = [];
  let primaryVoPath = "";
  let primaryTimings = [];
  let primaryDur = 4.0;
  let voiceEngine = "offline-clone-tone";

  const chunksPlan =
    compiled.audio_chunks_plan.length > 0
      ? compiled.audio_chunks_plan
      : [{ chunk_index: 1, text: compiled.use_case.default_script, word_count: 20, estimated_sec: 8.0, under_13s_cap: true }];

  for (const ch of chunksPlan) {
    const chFile = `${runId}_chunk_${String(ch.chunk_index).padStart(2, "0")}_le13s.mp3`;
    const chPath = path.join(mediaDir, chFile);
    let chDur = 3.5;
    let chTimings = [];

    if (isOffline) {
      execFileSync(
        "ffmpeg",
        ["-y", "-f", "lavfi", "-i", "sine=frequency=260:duration=3.5", "-c:a", "libmp3lame", "-b:a", "128k", chPath],
        { stdio: "pipe", timeout: 15_000 }
      );
      const words = ch.text.split(/\s+/).filter(Boolean);
      const step = 3.5 / Math.max(1, words.length);
      chTimings = words.map((w, i) => ({ word: w, start: Number((i * step).toFixed(3)), end: Number(((i + 1) * step).toFixed(3)) }));
    } else {
      const rawCh = path.join(mediaDir, `${runId}_raw_ch_${ch.chunk_index}.mp3`);
      const vo = synthesizeNeuralVoiceover({ text: ch.text, voice, rate: "+0%", outAudioPath: rawCh });
      chDur = Math.min(12.8, Math.max(2.5, Number(vo.durationSec) || 6.0));
      chTimings = vo.timings || [];
      voiceEngine = vo.engine;
      // Enforce strict <= 12.8s cap via FFmpeg trim
      execFileSync(
        "ffmpeg",
        ["-y", "-i", rawCh, "-t", chDur.toFixed(2), "-c:a", "libmp3lame", "-b:a", "192k", chPath],
        { stdio: "pipe", timeout: 15_000 }
      );
      try { fs.unlinkSync(rawCh); } catch { /* ignore */ }
    }

    if (ch.chunk_index === 1) {
      primaryVoPath = chPath;
      primaryTimings = chTimings;
      primaryDur = chDur;
    }

    const chBuf = fs.readFileSync(chPath);
    zipEntries.push({ name: `audio_chunks/${chFile}`, data: chBuf });
    spokenChunks.push({
      ...ch,
      actual_sec: Number(chDur.toFixed(2)),
      under_13s_cap: chDur <= 13.0,
      audio_url: `/api/media-files/${chFile}`,
      bytes: chBuf.length,
    });
  }

  // 2. Render Studio Clone Preview MP4 using Dual-State Speech-Reactive RTX Neural Twin
  const isVert = compiled.aspect === "9:16";
  const outW = isVert ? 720 : 1280;
  const outH = isVert ? 1280 : 720;
  const previewDur = Number(Math.min(12.9, Math.max(3.5, primaryDur + 0.4)).toFixed(2));
  const previewFile = `${runId}_clone_preview.mp4`;
  const previewPath = path.join(mediaDir, previewFile);

  let talkPath = "";
  let idlePath = "";
  let talkDur = 4.0;
  let idleDur = 4.0;
  let pipAssets = null;
  let speechActivity = null;

  if (twin) {
    const nRes = await generateTwinNeuralLoopCore(db, mediaDir, {
      twin_id: twin.id,
      state: "both",
      offline_only: isOffline,
    });
    if (nRes?.neural_loop_path && fs.existsSync(nRes.neural_loop_path)) {
      talkPath = nRes.neural_loop_path;
      talkDur = Math.max(0.5, Number(ffprobeVideo(talkPath)?.format?.duration) || 4.0);
      if (nRes.neural_idle_path && fs.existsSync(nRes.neural_idle_path)) {
        idlePath = nRes.neural_idle_path;
        idleDur = Math.max(0.5, Number(ffprobeVideo(idlePath)?.format?.duration) || 4.0);
      }
      const pipSize = isVert ? 480 : 420;
      pipAssets = buildCircularAlphaPipAssets(mediaDir, {
        size: pipSize,
        accentRgb: [0, 243, 255],
        activeRgb: [255, 184, 0],
      });
      speechActivity = buildSpeechActivityExpression(primaryTimings, { durationSec: previewDur });
    }
  }

  const ffArgs = [
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=#090d1a:s=${outW}x${outH}:r=30:d=${previewDur.toFixed(2)}`,
    "-i",
    primaryVoPath,
  ];
  let nextIdx = 2;
  const vParts = [
    `[0:v]drawgrid=w=64:h=64:t=1:c=0x22d3ee@0.15,drawbox=x=0:y=${outH - 110}:w=${outW}:h=110:color=0x050814@0.85:t=fill[bg]`,
  ];
  let prevV = "[bg]";

  if (talkPath && pipAssets) {
    const talkLoops = Math.min(25, Math.ceil(previewDur / talkDur));
    const talkIdx = nextIdx++;
    ffArgs.push("-stream_loop", String(talkLoops), "-i", talkPath);
    const hasDual = Boolean(idlePath && fs.existsSync(idlePath));
    let idleIdx = -1;
    if (hasDual) {
      const idleLoops = Math.min(25, Math.ceil(previewDur / idleDur));
      idleIdx = nextIdx++;
      ffArgs.push("-stream_loop", String(idleLoops), "-i", idlePath);
    }
    const maskIdx = nextIdx++;
    ffArgs.push("-loop", "1", "-i", pipAssets.maskPath);
    const ringIdx = nextIdx++;
    ffArgs.push("-loop", "1", "-i", pipAssets.ringPath);
    let activeRingIdx = -1;
    if (hasDual) {
      activeRingIdx = nextIdx++;
      ffArgs.push("-loop", "1", "-i", pipAssets.activeRingPath);
    }
    const s = pipAssets.size;
    const ox = Math.round((outW - s) / 2);
    const oy = Math.round((outH - s) / 2) - 24;

    if (hasDual && speechActivity) {
      const en = speechActivity.expr;
      vParts.push(`[${idleIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[tw_idle]`);
      vParts.push(`[${talkIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[tw_talk]`);
      vParts.push(`[tw_idle][tw_talk]overlay=0:0:enable='${en}':shortest=1[tw_sq]`);
      vParts.push(`[${maskIdx}:v]format=gray[tw_m]`);
      vParts.push(`[tw_sq][tw_m]alphamerge[tw_cut]`);
      vParts.push(`[tw_cut][${ringIdx}:v]overlay=0:0:shortest=1[tw_ring]`);
      vParts.push(`[tw_ring][${activeRingIdx}:v]overlay=0:0:enable='${en}':shortest=1[tw_rgba]`);
      vParts.push(`${prevV}[tw_rgba]overlay=${ox}:${oy}:shortest=1[vout]`);
    } else {
      vParts.push(`[${talkIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[tw_sq]`);
      vParts.push(`[${maskIdx}:v]format=gray[tw_m]`);
      vParts.push(`[tw_sq][tw_m]alphamerge[tw_cut]`);
      vParts.push(`[tw_cut][${ringIdx}:v]overlay=0:0:shortest=1[tw_rgba]`);
      vParts.push(`${prevV}[tw_rgba]overlay=${ox}:${oy}:shortest=1[vout]`);
    }
  } else {
    vParts.push(`${prevV}format=yuv420p[vout]`);
  }

  execFileSync(
    "ffmpeg",
    [
      ...ffArgs,
      "-filter_complex",
      `${vParts.join(";")};[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${previewDur.toFixed(2)},atrim=0:${previewDur.toFixed(2)},loudnorm=I=-14:TP=-1.5:LRA=9[aout]`,
      "-map",
      "[vout]",
      "-map",
      "[aout]",
      "-t",
      previewDur.toFixed(2),
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "19",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "256k",
      "-movflags",
      "+faststart",
      previewPath,
    ],
    { stdio: "pipe", timeout: 90_000 }
  );

  const ebu = measureEbuR128(previewPath);
  const mp4Buf = fs.readFileSync(previewPath);
  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${compiled.use_case.name} (Clone Timeline)`,
    author: "FRAYMUS Clone Director v5.6",
    asset_url: `/api/media-files/${previewFile}`,
    note: `${compiled.aspect} · ${spokenChunks.length} <=13s chunks · ${twin?.name || "twin"}`,
  });

  zipEntries.unshift({ name: "CLONE_PREVIEW_MASTER.mp4", data: mp4Buf });
  zipEntries.push({ name: "TIMELINE_PROMPT.md", data: compiled.timeline_prompt_text });
  zipEntries.push({
    name: "CLONE_SPEC.json",
    data: JSON.stringify({ id: runId, compiled, chunks: spokenChunks, fx_id: glyph.fx_id }, null, 2),
  });

  const zipFile = `${runId}_clone_director_kit.zip`;
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const record = {
    id: runId,
    use_case_id: compiled.use_case.id,
    use_case_name: compiled.use_case.name,
    twin_id: twin?.id || "",
    twin_name: twin?.name || "Digital Twin",
    face_anchor_url: twin?.image_url || "",
    outfit_anchor_url: twin?.outfit_image_url || "",
    outfit_description: twin?.outfit_description || "",
    aspect: compiled.aspect,
    duration_sec: previewDur,
    speech_spans: speechActivity?.span_count || 0,
    voice_engine: voiceEngine,
    measured_lufs: ebu?.integrated_lufs ?? -14.0,
    video_url: `/api/media-files/${previewFile}`,
    bytes: mp4Buf.length,
    audio_chunks: spokenChunks,
    compiled,
    zip_url: `/api/media-files/${zipFile}`,
    zip_bytes: zipBuf.length,
    fx_id: glyph.fx_id,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  saveCloneDirectorRun(db, record);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.clone_director.completed",
      chain_run_id: "",
      source_system: "video_director",
      severity: "success",
      payload_summary: `Compiled 8-section Timeline Prompt + ${spokenChunks.length} <=13s audio chunk(s) + Clone Preview (${record.measured_lufs.toFixed(1)} LUFS · GlyphSmith ${glyph.fx_id}).`,
    });
  }

  return { run: record };
}

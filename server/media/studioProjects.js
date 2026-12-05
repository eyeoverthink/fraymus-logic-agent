// Pro Interactive Media Studio Engine (v2.6.0)
// - 5 Curated Cinema Look Presets (SDXL 1.0 + Animagine XL 4.0 multi-checkpoint routing)
// - Multi-Aspect Geometry (9:16 Shorts/Reels, 16:9 YouTube, 1:1 Social)
// - Interactive Shot-by-Shot Storyboard (edit prompts, reroll individual shots, upload custom images, toggle Wan 2.2 per shot)
// - Live SSE Progress Event Bus per project
// - Broadcast Audio Mastering: FFmpeg sidechaincompress ducking + cut-synced transition whooshes & sub-hit + EBU R128 (-14 LUFS)

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import {
  generateAceStepMusic,
  generateComfyImage,
  generateWan22Video,
  probeComfyUI,
} from "./comfyClient.js";
import {
  buildCircularAlphaPipAssets,
  buildSpeechActivityExpression,
  generateTwinNeuralLoopCore,
  listDigitalTwins,
  renderAvatarPipClip,
} from "./avatarEngine.js";
import { jamFraymusBand } from "./fraymusBand.js";
import { createStoryboardSvg, detectImageFormat } from "./imageCascade.js";
import { directShotPromptsFromScript, ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { buildKaraokeAssCaptions, synthesizeNeuralVoiceover } from "./voiceover.js";

export const VIDEO_TRANSITIONS = [
  { id: "fade", label: "Cinema Dissolve (Fade)" },
  { id: "smoothleft", label: "Whip Pan Left" },
  { id: "smoothright", label: "Whip Pan Right" },
  { id: "wipeleft", label: "Editorial Wipe" },
  { id: "circleopen", label: "Iris Reveal" },
  { id: "zoomin", label: "Kinetic Zoom Cut" },
  { id: "radial", label: "Clock Sweep" },
  { id: "pixelize", label: "Cyber Glitch Cut" },
];

export const CAMERA_MOTIONS = [
  { id: "push-in", label: "Push-In (Slow Zoom)" },
  { id: "pull-out", label: "Pull-Out (Reveal)" },
  { id: "pan-right", label: "Dolly Pan Right" },
  { id: "pan-left", label: "Dolly Pan Left" },
  { id: "orbit-drift", label: "Handheld Cinema Drift" },
  { id: "dramatic-punch", label: "Dramatic Hook Punch-In" },
  { id: "tilt-up", label: "Hero Tilt-Up Reveal" },
  { id: "hold", label: "Locked Tripod Hold" },
];

// Per-project live SSE progress bus
const projectBus = new EventEmitter();
projectBus.setMaxListeners(100);

export function subscribeProjectProgress(projectId, listener) {
  const ch = `proj:${projectId}`;
  projectBus.on(ch, listener);
  return () => projectBus.off(ch, listener);
}

export function emitProjectProgress(projectId, payload) {
  projectBus.emit(`proj:${projectId}`, {
    ts: new Date().toISOString(),
    project_id: projectId,
    ...payload,
  });
}

export const CINEMA_LOOK_PRESETS = [
  {
    id: "a24-warm-35mm",
    name: "A24 Warm Tungsten 35mm",
    checkpoint: "sd_xl_base_1.0.safetensors",
    palette: ["#24140d", "#d97706", "#f59e0b"],
    style_suffix:
      "35mm anamorphic cinema still, warm tungsten practical desk light, Kodak Portra 400 film grain, shallow depth of field, rich dark shadows, ultra detailed photorealistic photography, no text, no watermark",
    negative_prompt:
      "text, watermark, logo, blurry, cartoon, plastic skin, flat lighting, low quality, deformed hands, ugly",
    ffmpeg_grade: "eq=contrast=1.05:saturation=1.09:gamma_r=1.03,vignette=PI/6",
    music_tags:
      "warm cinematic indie documentary underscore, analog felt piano and warm synth pads, subtle deep pulse, emotional and crisp, instrumental, no vocals",
    default_caption_style: "gold-karaoke",
  },
  {
    id: "neon-rain-anamorphic",
    name: "Neon Rain Anamorphic",
    checkpoint: "sd_xl_base_1.0.safetensors",
    palette: ["#090d1f", "#6366f1", "#f59e0b"],
    style_suffix:
      "cinematic cyberpunk neo-noir anamorphic film still, rain-slicked reflections, warm amber key light against deep indigo neon bokeh, atmospheric mist, 35mm cinema lens, photorealistic, no text, no watermark",
    negative_prompt:
      "text, watermark, logo, daytime flat sun, cartoon, blurry, noisy artifacts, deformed, low quality",
    ffmpeg_grade: "eq=contrast=1.08:saturation=1.14,vignette=PI/5.5",
    music_tags:
      "sleek nocturnal electronic synthwave underscore, lush atmospheric pads, crisp rhythmic sub bass, modern sci-fi cinema, instrumental, no vocals",
    default_caption_style: "bold-box",
  },
  {
    id: "editorial-anime",
    name: "Editorial Anime Cinema (Animagine XL 4.0)",
    checkpoint: "animagine-xl-4.0-opt.safetensors",
    palette: ["#1e1b4b", "#ec4899", "#fbbf24"],
    style_suffix:
      "masterpiece, best quality, cinematic anime film still, Makoto Shinkai golden hour volumetric lighting, ultra detailed architectural background, expressive framing, clean cel shading, dramatic depth of field, no text, no watermark",
    negative_prompt:
      "lowres, bad anatomy, bad hands, text, error, missing fingers, cropped, worst quality, low quality, watermark, signature, blurry",
    ffmpeg_grade: "eq=contrast=1.06:saturation=1.16,vignette=PI/7",
    music_tags:
      "uplifting cinematic anime orchestral electronic score, sparkling piano arpeggios, warm strings, crisp modern drums, inspiring, instrumental, no vocals",
    default_caption_style: "gold-karaoke",
  },
  {
    id: "luxury-product-macro",
    name: "Luxury Product Macro",
    checkpoint: "sd_xl_base_1.0.safetensors",
    palette: ["#111827", "#374151", "#fbbf24"],
    style_suffix:
      "ultra luxury commercial studio product photography, dramatic chiaroscuro rim lighting on matte obsidian and brushed metal, warm golden specular highlights, 100mm macro cinema lens, razor sharp focus, dark minimalist set, no text, no watermark",
    negative_prompt:
      "text, logo, watermark, cluttered background, flat lighting, low quality, cheap plastic, blurry",
    ffmpeg_grade: "eq=contrast=1.09:saturation=1.05,vignette=PI/5.5",
    music_tags:
      "minimalist luxury tech commercial soundtrack, deep resonant sub bass, crisp percussive clicks, sleek modern elegance, instrumental, no vocals",
    default_caption_style: "minimal-editorial",
  },
  {
    id: "documentary-natural",
    name: "Documentary Natural Film",
    checkpoint: "sd_xl_base_1.0.safetensors",
    palette: ["#1c1917", "#78716c", "#f59e0b"],
    style_suffix:
      "authentic high-craft documentary cinematography, soft natural directional window light, warm earthy tones, 50mm prime cinema lens, realistic skin textures, subtle organic grain, no text, no watermark",
    negative_prompt:
      "text, watermark, cgi, over-saturated, neon, plastic, distorted face, blurry, low quality",
    ffmpeg_grade: "eq=contrast=1.03:saturation=1.04,vignette=PI/7",
    music_tags:
      "modern tech documentary ambient underscore, warm acoustic harmonics blended with subtle pulsing synth, focused and intelligent, instrumental, no vocals",
    default_caption_style: "minimal-editorial",
  },
];

export const ASPECT_GEOMETRY = {
  "9:16": {
    outW: 720,
    outH: 1280,
    sdxlW: 768,
    sdxlH: 1344,
    wanW: 480,
    wanH: 832,
    kbScaleW: 1440,
    kbScaleH: 2560,
    label: "9:16 Vertical (Reels / TikTok / Shorts)",
  },
  "16:9": {
    outW: 1280,
    outH: 720,
    sdxlW: 1344,
    sdxlH: 768,
    wanW: 832,
    wanH: 480,
    kbScaleW: 2560,
    kbScaleH: 1440,
    label: "16:9 Widescreen (YouTube / Cinema)",
  },
  "1:1": {
    outW: 960,
    outH: 960,
    sdxlW: 1024,
    sdxlH: 1024,
    wanW: 640,
    wanH: 640,
    kbScaleW: 1920,
    kbScaleH: 1920,
    label: "1:1 Square (LinkedIn / Feed)",
  },
};

export function getLookPreset(lookId) {
  return CINEMA_LOOK_PRESETS.find((p) => p.id === lookId) || CINEMA_LOOK_PRESETS[0];
}

export function getAspectGeometry(aspect) {
  return ASPECT_GEOMETRY[aspect] || ASPECT_GEOMETRY["9:16"];
}

function escapeFfmpegSubPath(p) {
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

function splitScriptIntoBeats(script, count) {
  const words = String(script || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const n = Math.max(3, Math.min(8, Number(count) || 6));
  const base = Math.floor(words.length / n);
  const rem = words.length % n;
  const beats = [];
  let cursor = 0;
  for (let i = 0; i < n; i++) {
    const len = base + (i < rem ? 1 : 0);
    beats.push(words.slice(cursor, cursor + len).join(" "));
    cursor += len;
  }
  return beats;
}

/**
 * Step 1: Draft & Direct an interactive shot-by-shot Studio Project.
 * Creates editable shot cards with look-locked SDXL prompts, Wan 2.2 motion prompts, seeds, and motions.
 */
export async function draftStudioProjectCore(
  db,
  {
    title = "Untitled Studio Film",
    script,
    look_id = "a24-warm-35mm",
    aspect = "9:16",
    voice = "en-US-AndrewMultilingualNeural",
    caption_style = "",
    shot_count = 6,
  }
) {
  const look = getLookPreset(look_id);
  const count = Math.max(3, Math.min(8, Number(shot_count) || 6));
  const directed = await directShotPromptsFromScript({ title, script, shotCount: count, db });
  const narrations = splitScriptIntoBeats(script, count);
  const motions = ["dramatic-punch", "pan-right", "orbit-drift", "push-in", "tilt-up", "pull-out"];

  const shots = directed.map((d, i) => ({
    index: i + 1,
    narration: narrations[i] || "",
    image_prompt: `${d.image_prompt.replace(/,?\s*no (embedded )?text.*$/i, "")}, ${look.style_suffix}`,
    motion_prompt: d.motion_prompt,
    motion: motions[i % motions.length],
    seed: Math.floor(100000 + Math.random() * 900000000),
    use_wan22: false,
    image_url: "",
    clip_url: "",
    provider: "",
    status: "draft",
  }));

  const project = db.createStudioProject({
    title: String(title || "Untitled Studio Film").trim(),
    script: String(script || "").trim(),
    look_id: look.id,
    aspect: ASPECT_GEOMETRY[aspect] ? aspect : "9:16",
    voice,
    caption_style: caption_style || look.default_caption_style || "gold-karaoke",
    music_tags: look.music_tags,
    shots_json: JSON.stringify(shots),
    status: "draft",
  });

  return { project: hydrateProject(project), look };
}

export function hydrateProject(row) {
  if (!row) return null;
  let shots = [];
  let meta = {};
  try {
    shots = JSON.parse(row.shots_json || "[]");
  } catch {
    shots = [];
  }
  try {
    meta = JSON.parse(row.meta_json || "{}");
  } catch {
    meta = {};
  }
  return { ...row, shots, meta };
}

/**
 * Step 2a: Render (or reroll) a single shot still on local ComfyUI RTX GPU using the Look Preset's checkpoint
 * (SDXL 1.0 or Animagine XL 4.0), falling back cleanly to a look-styled SVG if ComfyUI is offline.
 */
export async function renderStudioShotCore(
  db,
  mediaDir,
  { projectId, shotIndex, promptOverride, seedOverride, animateWan22 = false, allowOfflineSvg = true }
) {
  const raw = db.getStudioProject(projectId);
  if (!raw) {
    const err = new Error("Studio project not found");
    err.status = 404;
    throw err;
  }
  const project = hydrateProject(raw);
  const idx = project.shots.findIndex((s) => Number(s.index) === Number(shotIndex));
  if (idx === -1) {
    const err = new Error(`Shot ${shotIndex} not found`);
    err.status = 404;
    throw err;
  }

  fs.mkdirSync(mediaDir, { recursive: true });
  const look = getLookPreset(project.look_id);
  const geom = getAspectGeometry(project.aspect);
  const shot = { ...project.shots[idx] };
  if (promptOverride && promptOverride.trim()) shot.image_prompt = promptOverride.trim();
  const seed = Number(seedOverride) || Math.floor(100000 + Math.random() * 900000000);
  shot.seed = seed;

  emitProjectProgress(project.id, {
    stage: "shot_rendering",
    shot_index: shot.index,
    message: `Rendering Shot ${shot.index}/${project.shots.length} (${look.checkpoint})...`,
  });

  const comfy = await probeComfyUI();
  const useWan = Boolean(animateWan22 || shot.use_wan22) && comfy.online && comfy.hasWan22;
  const stamp = crypto.randomBytes(3).toString("hex");

  let imageFilePath = "";
  if (comfy.online && comfy.checkpoints.length > 0) {
    const ckpt = comfy.checkpoints.includes(look.checkpoint) ? look.checkpoint : comfy.checkpoints[0];
    const filename = `${project.id}_s${shot.index}_${stamp}.png`;
    imageFilePath = path.join(mediaDir, filename);
    await generateComfyImage({
      prompt: shot.image_prompt,
      negativePrompt: look.negative_prompt,
      width: useWan ? Math.round(geom.wanW / 64) * 64 : geom.sdxlW,
      height: useWan ? Math.round(geom.wanH / 64) * 64 : geom.sdxlH,
      steps: ckpt.includes("animagine") ? 26 : 24,
      cfg: ckpt.includes("animagine") ? 6.5 : 7.0,
      seed,
      checkpoint: ckpt,
      outPath: imageFilePath,
    });
    shot.image_url = `/api/media-files/${filename}`;
    shot.provider = ckpt;
    shot.status = "rendered";
    shot.clip_url = ""; // Clear old motion clip if image was rerolled
  } else if (allowOfflineSvg) {
    const filename = `${project.id}_s${shot.index}_${stamp}.svg`;
    imageFilePath = path.join(mediaDir, filename);
    const svg = createStoryboardSvg({
      title: `Shot ${shot.index} · ${project.title}`,
      logline: shot.narration || shot.image_prompt.slice(0, 80),
      palette: look.palette,
      aspect: project.aspect,
      badge: look.name.toUpperCase(),
    });
    fs.writeFileSync(imageFilePath, svg, "utf8");
    shot.image_url = `/api/media-files/${filename}`;
    shot.provider = "local-svg-offline";
    shot.status = "rendered";
  } else {
    throw new Error("Local ComfyUI is offline");
  }

  // Optional Wan 2.2 TI2V 5B AI Motion right on this single shot!
  if (animateWan22 && comfy.online && comfy.hasWan22 && imageFilePath.endsWith(".png")) {
    emitProjectProgress(project.id, {
      stage: "wan22_animating",
      shot_index: shot.index,
      image_url: shot.image_url,
      message: `Animating Shot ${shot.index} via Wan 2.2 TI2V 5B (73 frames @ 24fps)...`,
    });
    const wanFile = `${project.id}_s${shot.index}_wan_${stamp}.mp4`;
    const wanPath = path.join(mediaDir, wanFile);
    await generateWan22Video({
      prompt: shot.motion_prompt || "smooth cinematic camera movement, warm atmospheric light, 24fps film motion",
      startImagePath: imageFilePath,
      width: geom.wanW,
      height: geom.wanH,
      length: 73, // ~3.04s @ 24fps
      fps: 24,
      steps: 18,
      cfg: 5.0,
      seed: seed + 77,
      outPath: wanPath,
    });
    shot.clip_url = `/api/media-files/${wanFile}`;
    shot.use_wan22 = true;
    shot.status = "animated";
  }

  const nextShots = [...project.shots];
  nextShots[idx] = shot;
  const updated = db.updateStudioProject(project.id, {
    shots_json: JSON.stringify(nextShots),
    status: "storyboard_ready",
  });

  emitProjectProgress(project.id, {
    stage: "shot_done",
    shot_index: shot.index,
    image_url: shot.image_url,
    clip_url: shot.clip_url,
    provider: shot.provider,
    message: `Shot ${shot.index} ready (${shot.clip_url ? "Wan 2.2 AI Video" : shot.provider})`,
  });

  return { project: hydrateProject(updated), shot };
}

/**
 * Step 2b: Upload/swap a custom user image (data URL / base64 PNG/JPG/WebP) onto any shot.
 */
export function uploadStudioShotImageCore(db, mediaDir, { projectId, shotIndex, dataUrl }) {
  const raw = db.getStudioProject(projectId);
  if (!raw) {
    const err = new Error("Studio project not found");
    err.status = 404;
    throw err;
  }
  const project = hydrateProject(raw);
  const idx = project.shots.findIndex((s) => Number(s.index) === Number(shotIndex));
  if (idx === -1) {
    const err = new Error(`Shot ${shotIndex} not found`);
    err.status = 404;
    throw err;
  }
  const b64 = String(dataUrl || "").replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
  const buf = Buffer.from(b64, "base64");
  const fmt = detectImageFormat(buf);
  if (!fmt) {
    const err = new Error("Uploaded file failed image magic-byte validation (PNG/JPG/WebP/GIF/SVG required)");
    err.status = 400;
    throw err;
  }
  fs.mkdirSync(mediaDir, { recursive: true });
  const filename = `${project.id}_s${shotIndex}_upload_${crypto.randomBytes(3).toString("hex")}.${fmt}`;
  fs.writeFileSync(path.join(mediaDir, filename), buf);

  const nextShots = [...project.shots];
  nextShots[idx] = {
    ...nextShots[idx],
    image_url: `/api/media-files/${filename}`,
    clip_url: "",
    provider: "user-upload",
    status: "rendered",
  };
  const updated = db.updateStudioProject(project.id, {
    shots_json: JSON.stringify(nextShots),
    status: "storyboard_ready",
  });
  return { project: hydrateProject(updated), shot: nextShots[idx] };
}

/**
 * Step 2c: Render ALL unrendered (or all) shots sequentially, streaming SSE progress after every shot.
 */
export async function renderAllStudioShotsCore(db, mediaDir, { projectId, forceReroll = false }) {
  const raw = db.getStudioProject(projectId);
  if (!raw) {
    const err = new Error("Studio project not found");
    err.status = 404;
    throw err;
  }
  let project = hydrateProject(raw);
  const total = project.shots.length;

  emitProjectProgress(project.id, {
    stage: "batch_start",
    percent: 5,
    message: `Starting ${total}-shot RTX storyboard render (${getLookPreset(project.look_id).name})...`,
  });

  for (let i = 0; i < total; i++) {
    const s = project.shots[i];
    if (!forceReroll && s.image_url && (!s.use_wan22 || s.clip_url)) continue;
    const res = await renderStudioShotCore(db, mediaDir, {
      projectId: project.id,
      shotIndex: s.index,
      animateWan22: Boolean(s.use_wan22),
    });
    project = res.project;
    emitProjectProgress(project.id, {
      stage: "batch_progress",
      percent: Math.round(((i + 1) / total) * 100),
      shot_index: s.index,
      image_url: res.shot.image_url,
      clip_url: res.shot.clip_url,
      message: `Completed Shot ${i + 1}/${total}`,
    });
  }

  emitProjectProgress(project.id, {
    stage: "batch_done",
    percent: 100,
    done: true,
    message: `All ${total} shots ready in storyboard — review, reroll, or click Assemble Master MP4!`,
  });
  return { project };
}

/**
 * Step 3: Assemble Final Broadcast Master MP4 (~5-12s) with:
 *   - Neural Voiceover + exact WordBoundary timestamps
 *   - Original ACE-Step 1.5 Turbo soundtrack (cached per project!)
 *   - True FFmpeg sidechaincompress ducking (music swells in pauses, ducks cleanly under speech)
 *   - Cut-synced procedural whoosh SFX + opening sub-hit
 *   - Selectable Caption Style (gold-karaoke / minimal-editorial / bold-box / none)
 *   - Multi-Aspect export (9:16, 16:9, 1:1) mastered to EBU R128 (-14.0 LUFS)
 */
export async function assembleStudioProjectCore(
  db,
  mediaDir,
  {
    projectId,
    regenerateMusic = false,
    transition = "fade",
    musicSource = "ace-step", // "ace-step" | "band-shuffle" | "band-laid-back" | "band-on-top" | "none"
    avatarPip = "off", // "off" | "bottom-right" | "bottom-left"
    avatarRig = "cyber-host",
    avatarEmotion = "neutral",
    avatarTwinId = "",
    avatarMotion = "jaw-warp", // "jaw-warp" | "wan22-neural" | "wan22-reactive"
  }
) {
  const validTransition = VIDEO_TRANSITIONS.some((t) => t.id === transition) ? transition : "fade";
  const raw = db.getStudioProject(projectId);
  if (!raw) {
    const err = new Error("Studio project not found");
    err.status = 404;
    throw err;
  }
  let project = hydrateProject(raw);
  const look = getLookPreset(project.look_id);
  const geom = getAspectGeometry(project.aspect);
  fs.mkdirSync(mediaDir, { recursive: true });

  emitProjectProgress(project.id, {
    stage: "assemble_start",
    percent: 8,
    message: "Ensuring all storyboard shots are rendered...",
  });

  // Ensure every shot has an image before assembly
  if (project.shots.some((s) => !s.image_url)) {
    const rendered = await renderAllStudioShotsCore(db, mediaDir, { projectId: project.id, forceReroll: false });
    project = rendered.project;
  }

  // 1. Neural Voiceover + Word Timings
  emitProjectProgress(project.id, {
    stage: "voiceover",
    percent: 22,
    message: `Synthesizing neural voiceover (${project.voice})...`,
  });
  const stamp = crypto.randomBytes(3).toString("hex");
  const voiceFile = `${project.id}_vo_${stamp}.mp3`;
  const voicePath = path.join(mediaDir, voiceFile);
  const vo = synthesizeNeuralVoiceover({
    text: project.script,
    voice: project.voice || "en-US-AndrewMultilingualNeural",
    rate: "+3%",
    outAudioPath: voicePath,
  });
  const totalDur = Math.max(8, Number((vo.durationSec + 0.7).toFixed(2)));

  // 2. Soundtrack Selection (ACE-Step 1.5 AI Score, Instant Fraymus-Band Groove Bed, or Voice+Foley Only)
  let musicPath = "";
  if (musicSource === "none") {
    musicPath = "";
  } else if (String(musicSource || "").startsWith("band-")) {
    const bandLesson = String(musicSource).replace(/^band-/, "") || "shuffle";
    emitProjectProgress(project.id, {
      stage: "music",
      percent: 42,
      message: `Jamming live Fraymus-Band groove bed (${bandLesson})...`,
    });
    const barsNeeded = Math.max(4, Math.min(16, Math.ceil(totalDur / 2.2 + 1)));
    const jam = jamFraymusBand(mediaDir, { lessonId: bandLesson, bars: barsNeeded });
    musicPath = jam.wav_path;
    project.music_url = jam.wav_url;
  } else {
    musicPath =
      !regenerateMusic && project.music_url
        ? path.join(mediaDir, path.basename(project.music_url))
        : "";
    if (!musicPath || !fs.existsSync(musicPath)) {
      const comfy = await probeComfyUI();
      if (comfy.online && comfy.hasAceStep) {
        emitProjectProgress(project.id, {
          stage: "music",
          percent: 42,
          message: `Generating original ACE-Step 1.5 Turbo soundtrack (${look.name})...`,
        });
        const musicFile = `${project.id}_music_${stamp}.mp3`;
        musicPath = path.join(mediaDir, musicFile);
        await generateAceStepMusic({
          tags: project.music_tags || look.music_tags,
          lyrics: "[inst]",
          bpm: 110,
          keyscale: "D minor",
          duration: Math.ceil(totalDur + 2),
          outPath: musicPath,
        });
        project.music_url = `/api/media-files/${musicFile}`;
      } else {
        musicPath = "";
      }
    }
  }

  // 3. Build per-shot 30fps graded motion clips (either Wan 2.2 AI clip or supersampled Ken Burns)
  emitProjectProgress(project.id, {
    stage: "clips",
    percent: 62,
    message: `Grading & animating ${project.shots.length} shots (${project.aspect} @ 30fps)...`,
  });
  const shotCount = project.shots.length;
  const shotDur = Number((totalDur / shotCount).toFixed(2));
  const xfadeDur = 0.28;
  const clipPaths = [];

  for (let i = 0; i < shotCount; i++) {
    const shot = project.shots[i];
    const clipDur = shotDur + 0.35;
    const clipPath = path.join(mediaDir, `${project.id}_tmpclip_${i + 1}_${stamp}.mp4`);

    const existingWanPath = shot.clip_url ? path.join(mediaDir, path.basename(shot.clip_url)) : "";
    if (existingWanPath && fs.existsSync(existingWanPath)) {
      const wanDur = Number(ffprobeVideo(existingWanPath).format?.duration || 3.0);
      const padSec = Math.max(0, clipDur - wanDur);
      const vf =
        padSec > 0.05
          ? `scale=${geom.outW}:${geom.outH}:force_original_aspect_ratio=increase,crop=${geom.outW}:${geom.outH},fps=30,tpad=stop_mode=clone:stop_duration=${padSec.toFixed(2)},${look.ffmpeg_grade},format=yuv420p`
          : `scale=${geom.outW}:${geom.outH}:force_original_aspect_ratio=increase,crop=${geom.outW}:${geom.outH},fps=30,${look.ffmpeg_grade},format=yuv420p`;
      execFileSync(
        "ffmpeg",
        ["-y", "-i", existingWanPath, "-vf", vf, "-t", clipDur.toFixed(2), "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", clipPath],
        { stdio: "pipe", timeout: 120_000 }
      );
    } else {
      const imgPath = path.join(mediaDir, path.basename(shot.image_url));
      const frames = Math.max(30, Math.round(clipDur * 30));
      const m = shot.motion || "push-in";
      const zoomExpr =
        m === "pull-out"
          ? `z='max(1.0,1.12-0.12*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
          : m === "pan-right"
          ? `z='1.10':x='(iw-iw/zoom)*on/${frames}':y='ih/2-(ih/zoom/2)'`
          : m === "pan-left"
          ? `z='1.10':x='(iw-iw/zoom)*(1-on/${frames})':y='ih/2-(ih/zoom/2)'`
          : m === "orbit-drift"
          ? `z='1.08+0.03*sin(2*PI*on/${frames})':x='iw/2-(iw/zoom/2)+(iw*0.025)*sin(2*PI*on/${frames})':y='ih/2-(ih/zoom/2)+(ih*0.018)*cos(2*PI*on/${frames})'`
          : m === "dramatic-punch"
          ? `z='min(1.18,1.0+0.18*min(1,pow(on/(${Math.max(10, Math.round(frames * 0.45))}),0.65)))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
          : m === "tilt-up"
          ? `z='1.12':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*(1-on/${frames})'`
          : m === "hold"
          ? `z='1.02':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
          : `z='min(1.12,1.0+0.12*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;

      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loop",
          "1",
          "-i",
          imgPath,
          "-vf",
          `scale=${geom.kbScaleW}:${geom.kbScaleH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${geom.kbScaleW}:${geom.kbScaleH},zoompan=${zoomExpr}:d=${frames}:s=${geom.outW}x${geom.outH}:fps=30,${look.ffmpeg_grade},format=yuv420p`,
          "-t",
          clipDur.toFixed(2),
          "-c:v",
          "libx264",
          "-preset",
          "fast",
          "-crf",
          "18",
          "-pix_fmt",
          "yuv420p",
          clipPath,
        ],
        { stdio: "pipe", timeout: 120_000 }
      );
    }
    clipPaths.push(clipPath);
  }

  // 4. Generate Cut-Synced Transition SFX track (opening sub-hit + soft pink-noise whoosh at every xfade cut)
  emitProjectProgress(project.id, {
    stage: "mastering",
    percent: 82,
    message: "Mixing sidechain-ducked soundtrack, cut-synced foley SFX & mastering -14 LUFS...",
  });

  const sfxParts = [
    // Opening warm cinematic sub-hit at t=0.0s
    "aevalsrc='0.35*sin(2*PI*68*t)*exp(-5*t)':s=48000:d=0.65[hit0]",
  ];
  const sfxLabels = ["[hit0]"];
  for (let i = 1; i < shotCount; i++) {
    const delayMs = Math.max(50, Math.round((i * shotDur - 0.14) * 1000));
    sfxParts.push(
      `anoisesrc=c=pink:r=48000:d=0.38,bandpass=f=850:w=550,afade=t=in:st=0:d=0.14,afade=t=out:st=0.20:d=0.18,volume=0.16,adelay=${delayMs}|${delayMs}[w${i}]`
    );
    sfxLabels.push(`[w${i}]`);
  }
  const sfxTrackPath = path.join(mediaDir, `${project.id}_sfx_${stamp}.wav`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-filter_complex",
      `${sfxParts.join(";")};${sfxLabels.join("")}amix=inputs=${sfxLabels.length}:duration=longest:normalize=0,apad=whole_dur=${totalDur.toFixed(2)}[sfxout]`,
      "-map",
      "[sfxout]",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-t",
      totalDur.toFixed(2),
      sfxTrackPath,
    ],
    { stdio: "pipe", timeout: 30_000 }
  );

  // 5. Captions ASS file
  const assText = buildKaraokeAssCaptions(vo.timings, {
    width: geom.outW,
    height: geom.outH,
    wordsPerChunk: project.aspect === "16:9" ? 4 : 3,
    style: project.caption_style || "gold-karaoke",
  });
  let assPath = "";
  if (assText) {
    assPath = path.join(mediaDir, `${project.id}_cap_${stamp}.ass`);
    fs.writeFileSync(assPath, assText, "utf8");
  }

  // 5b. Optional Lip-Synced Animated Avatar / Real-Face Digital Twin Picture-in-Picture (PiP) Badge
  let pipClipPath = "";
  let neuralLoopPath = "";
  let neuralIdlePath = "";
  let neuralLoopCount = 0;
  let neuralIdleLoopCount = 0;
  let neuralPipAssets = null;
  let speechActivity = null;
  let activePipMotion = "jaw-warp";
  const usePip = avatarPip === "bottom-right" || avatarPip === "bottom-left";
  let pipTwin = null;
  if (usePip) {
    if (avatarRig === "digital-twin" || avatarTwinId) {
      const twins = listDigitalTwins(db, mediaDir);
      pipTwin = twins.find((t) => t.id === avatarTwinId) || twins[0] || null;
    }
    const pipSize = Math.max(190, Math.min(270, Math.round(Math.min(geom.outW, geom.outH) * 0.28)));

    if ((avatarMotion === "wan22-neural" || avatarMotion === "wan22-reactive") && pipTwin) {
      const wantDual = avatarMotion === "wan22-reactive";
      emitProjectProgress(project.id, {
        stage: "avatar_pip",
        percent: 86,
        message: wantDual
          ? `Compositing Speech-Reactive Dual-State RTX Wan 2.2 Twin PiP (${pipTwin.name} · Talking + Idle/Blink + Speaking Halo)...`
          : pipTwin.neural_loop_url
          ? `Loading cached RTX Wan 2.2 Neural Moving Twin PiP (${pipTwin.name})...`
          : `Generating RTX Wan 2.2 Neural Talking Loop for ${pipTwin.name} (cached for instant reuse)...`,
      });
      const nRes = await generateTwinNeuralLoopCore(db, mediaDir, {
        twin_id: pipTwin.id,
        state: wantDual ? "both" : "talking",
      });
      neuralLoopPath = nRes.neural_loop_path;
      const nProbe = ffprobeVideo(neuralLoopPath);
      const nDur = Number(nProbe?.format?.duration) || 4.0;
      neuralLoopCount = Math.min(25, Math.ceil(totalDur / Math.max(0.5, nDur)));

      if (wantDual && nRes.neural_idle_path && fs.existsSync(nRes.neural_idle_path)) {
        neuralIdlePath = nRes.neural_idle_path;
        const iProbe = ffprobeVideo(neuralIdlePath);
        const iDur = Number(iProbe?.format?.duration) || 4.0;
        neuralIdleLoopCount = Math.min(25, Math.ceil(totalDur / Math.max(0.5, iDur)));
        speechActivity = buildSpeechActivityExpression(vo.timings, { durationSec: totalDur });
        activePipMotion = `wan22-reactive (${nRes.provider} · ${speechActivity.span_count} spans)`;
      } else {
        activePipMotion = `wan22-neural (${nRes.provider})`;
      }
      neuralPipAssets = buildCircularAlphaPipAssets(mediaDir, {
        size: pipSize,
        accentRgb: [0, 243, 255],
        activeRgb: [255, 184, 0],
      });
    } else {
      const effectivePipRig = pipTwin ? "digital-twin" : avatarRig;
      emitProjectProgress(project.id, {
        stage: "avatar_pip",
        percent: 86,
        message: `Rendering 30fps lip-synced ${pipTwin ? pipTwin.name : effectivePipRig} PiP (${avatarPip})...`,
      });
      pipClipPath = await renderAvatarPipClip(mediaDir, {
        timings: vo.timings,
        durationSec: totalDur,
        rig: effectivePipRig,
        emotion: avatarEmotion,
        portrait_url: pipTwin?.image_url || "",
        landmarks: pipTwin?.landmarks || null,
        nameplate: pipTwin ? { name: pipTwin.name, role: pipTwin.role } : null,
        size: pipSize,
        fps: 30,
      });
    }
  }

  // 6. Final Master Assembly: Cinema xfade transitions + optional Avatar PiP overlay + ASS burn + Sidechain + SFX + EBU R128 -14 LUFS
  const vFilters = [];
  let prevV = "[0:v]";
  let offset = shotDur;
  for (let i = 1; i < clipPaths.length; i++) {
    const outV = i === clipPaths.length - 1 ? "[vcat]" : `[vx${i}]`;
    vFilters.push(`${prevV}[${i}:v]xfade=transition=${validTransition}:duration=${xfadeDur}:offset=${offset.toFixed(2)}${outV}`);
    prevV = outV;
    offset += shotDur;
  }

  const voIdx = clipPaths.length;
  const sfxIdx = clipPaths.length + 1;
  let nextIdx = clipPaths.length + 2;
  const hasMusic = Boolean(musicPath && fs.existsSync(musicPath));
  const musicIdx = hasMusic ? nextIdx++ : -1;
  const hasNeuralPip = Boolean(neuralLoopPath && neuralPipAssets && fs.existsSync(neuralLoopPath));
  const hasDualReactive = Boolean(hasNeuralPip && neuralIdlePath && fs.existsSync(neuralIdlePath) && speechActivity);
  const pipIdx = !hasNeuralPip && pipClipPath && fs.existsSync(pipClipPath) ? nextIdx++ : -1;
  const neuralVidIdx = hasNeuralPip ? nextIdx++ : -1;
  const neuralIdleIdx = hasDualReactive ? nextIdx++ : -1;
  const neuralMaskIdx = hasNeuralPip ? nextIdx++ : -1;
  const neuralRingIdx = hasNeuralPip ? nextIdx++ : -1;
  const neuralActiveRingIdx = hasDualReactive ? nextIdx++ : -1;

  if (hasDualReactive) {
    const padX = Math.round(geom.outW * 0.04);
    const padY = Math.round(geom.outH * (project.aspect === "9:16" ? 0.22 : 0.05));
    const ovX = avatarPip === "bottom-left" ? `${padX}` : `main_w-overlay_w-${padX}`;
    const ovY = `main_h-overlay_h-${padY}`;
    const s = neuralPipAssets.size;
    const en = speechActivity.expr;
    vFilters.push(
      `[${neuralIdleIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[npip_idle]`
    );
    vFilters.push(
      `[${neuralVidIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[npip_talk]`
    );
    vFilters.push(`[npip_idle][npip_talk]overlay=0:0:enable='${en}':shortest=1[npip_sq]`);
    vFilters.push(`[${neuralMaskIdx}:v]format=gray[npip_m]`);
    vFilters.push(`[npip_sq][npip_m]alphamerge[npip_cut]`);
    vFilters.push(`[npip_cut][${neuralRingIdx}:v]overlay=0:0:shortest=1[npip_ringed]`);
    vFilters.push(`[npip_ringed][${neuralActiveRingIdx}:v]overlay=0:0:enable='${en}':shortest=1[pip_rgba]`);
    vFilters.push(`${prevV}[pip_rgba]overlay=${ovX}:${ovY}:shortest=1[vpip]`);
    prevV = "[vpip]";
  } else if (hasNeuralPip) {
    const padX = Math.round(geom.outW * 0.04);
    const padY = Math.round(geom.outH * (project.aspect === "9:16" ? 0.22 : 0.05));
    const ovX = avatarPip === "bottom-left" ? `${padX}` : `main_w-overlay_w-${padX}`;
    const ovY = `main_h-overlay_h-${padY}`;
    const s = neuralPipAssets.size;
    vFilters.push(
      `[${neuralVidIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[npip_sq]`
    );
    vFilters.push(`[${neuralMaskIdx}:v]format=gray[npip_m]`);
    vFilters.push(`[npip_sq][npip_m]alphamerge[npip_cut]`);
    vFilters.push(`[npip_cut][${neuralRingIdx}:v]overlay=0:0:shortest=1[pip_rgba]`);
    vFilters.push(`${prevV}[pip_rgba]overlay=${ovX}:${ovY}:shortest=1[vpip]`);
    prevV = "[vpip]";
  } else if (pipIdx >= 0) {
    const padX = Math.round(geom.outW * 0.04);
    const padY = Math.round(geom.outH * (project.aspect === "9:16" ? 0.22 : 0.05));
    const ovX = avatarPip === "bottom-left" ? `${padX}` : `main_w-overlay_w-${padX}`;
    const ovY = `main_h-overlay_h-${padY}`;
    vFilters.push(`[${pipIdx}:v]colorkey=0x00ff00:0.28:0.10,despill=type=green[pip_rgba]`);
    vFilters.push(`${prevV}[pip_rgba]overlay=${ovX}:${ovY}:shortest=1[vpip]`);
    prevV = "[vpip]";
  }

  if (assPath) {
    vFilters.push(`${prevV}ass='${escapeFfmpegSubPath(assPath)}',format=yuv420p[vfinal]`);
  } else {
    vFilters.push(`${prevV}format=yuv420p[vfinal]`);
  }

  let aFilter = "";
  if (hasMusic) {
    // True sidechaincompress: voice triggers ducking on the music bed so music swells naturally in pauses!
    aFilter = [
      `[${voIdx}:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[vo_main][vo_sc]`,
      `[${musicIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.34,afade=t=in:st=0:d=0.5,afade=t=out:st=${Math.max(1, totalDur - 1.1).toFixed(2)}:d=1.1[mus_raw]`,
      `[mus_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=320:makeup=1[mus_ducked]`,
      `[${sfxIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.85[sfx_clean]`,
      `[vo_main][mus_ducked][sfx_clean]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[afinal]`,
    ].join(";");
  } else {
    aFilter = `[${voIdx}:a]aresample=48000,aformat=channel_layouts=stereo[vo_main];[${sfxIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.7[sfx_clean];[vo_main][sfx_clean]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[afinal]`;
  }

  const finalFile = `${project.id}_master_${stamp}.mp4`;
  const finalPath = path.join(mediaDir, finalFile);

  execFileSync(
    "ffmpeg",
    [
      "-y",
      ...clipPaths.flatMap((c) => ["-i", c]),
      "-i",
      voicePath,
      "-i",
      sfxTrackPath,
      ...(hasMusic ? ["-i", musicPath] : []),
      ...(pipIdx >= 0 ? ["-i", pipClipPath] : []),
      ...(hasNeuralPip
        ? [
            "-stream_loop",
            String(neuralLoopCount),
            "-i",
            neuralLoopPath,
            ...(hasDualReactive
              ? ["-stream_loop", String(neuralIdleLoopCount), "-i", neuralIdlePath]
              : []),
            "-loop",
            "1",
            "-t",
            totalDur.toFixed(2),
            "-i",
            neuralPipAssets.maskPath,
            "-loop",
            "1",
            "-t",
            totalDur.toFixed(2),
            "-i",
            neuralPipAssets.ringPath,
            ...(hasDualReactive
              ? ["-loop", "1", "-t", totalDur.toFixed(2), "-i", neuralPipAssets.activeRingPath]
              : []),
          ]
        : []),
      "-filter_complex",
      `${vFilters.join(";")};${aFilter}`,
      "-map",
      "[vfinal]",
      "-map",
      "[afinal]",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      "48000",
      "-b:a",
      "192k",
      "-t",
      totalDur.toFixed(2),
      finalPath,
    ],
    { stdio: "pipe", timeout: 180_000 }
  );

  // Clean up temporary per-shot clip files (keep reusable stills, voice, music, cached neural twin loop & final master MP4!)
  for (const tmp of [
    ...clipPaths,
    sfxTrackPath,
    pipClipPath,
    neuralPipAssets?.maskPath,
    neuralPipAssets?.ringPath,
    neuralPipAssets?.activeRingPath,
  ].filter(Boolean)) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // ignore
    }
  }

  const probe = ffprobeVideo(finalPath);
  const lufs = measureEbuR128(finalPath);
  const videoUrl = `/api/media-files/${finalFile}`;
  const voiceUrl = `/api/media-files/${voiceFile}`;

  const updated = db.updateStudioProject(project.id, {
    voice_url: voiceUrl,
    music_url: project.music_url || "",
    video_url: videoUrl,
    status: "assembled",
    meta_json: JSON.stringify({
      duration_sec: Number(probe.format?.duration || totalDur),
      bytes: Number(probe.format?.size || 0),
      width: geom.outW,
      height: geom.outH,
      ebur128: lufs,
      sidechain_ducking: hasMusic,
      music_source: musicSource,
      transition: validTransition,
      avatar_pip: usePip ? `${avatarPip} (${avatarRig} · ${activePipMotion})` : "off",
      speech_activity: speechActivity
        ? {
            span_count: speechActivity.span_count,
            speaking_sec: speechActivity.speaking_sec,
            idle_sec: speechActivity.idle_sec,
          }
        : null,
      sfx_cuts: shotCount,
      look_name: look.name,
      caption_style: project.caption_style,
      assembled_at: new Date().toISOString(),
    }),
  });

  db.createBusEvent({
    event_type: "studio.master.assembled",
    chain_run_id: "",
    source_system: "forge",
    severity: "success",
    payload_summary: `Assembled Pro Master "${project.title}" (${project.aspect}, ${lufs.integrated_lufs ?? -14} LUFS, sidechain ducked + cut SFX).`,
  });

  emitProjectProgress(project.id, {
    stage: "assembled",
    percent: 100,
    done: true,
    video_url: videoUrl,
    message: `Master MP4 assembled (${lufs.integrated_lufs ?? -14} LUFS · ${geom.outW}x${geom.outH})!`,
  });

  return { project: hydrateProject(updated), video_url: videoUrl, probe, ebur128: lufs };
}

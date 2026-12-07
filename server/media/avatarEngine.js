// Sovereign Avatar Lip-Sync & Broadcast MP4 Engine (v2.9.0)
// - Compiles exact Microsoft Neural Voiceover WordBoundary timings into 7-shape Viseme keyframes
// - Synthesizes real neural host speech for live WebAudio playback + phoneme lip-sync
// - Generates 1-click AI Host Portraits via local RTX GPU / free-first image cascade
// - Renders deterministic 30fps Broadcast Avatar MP4s via Chrome CDP + FFmpeg (16:9 / 9:16 / 1:1)
//   with optional Fraymus-Band groove bed (sidechain-ducked) & burned-in Karaoke ASS captions (-14 LUFS)
// - Also renders circular Picture-in-Picture (PiP) Avatar Host badges for Pro Video Studio!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { AVATAR_EMOTIONS, AVATAR_RIGS, AVATAR_STAGES, DEFAULT_FACE_LANDMARKS } from "../../src/lib/avatarRig.js";
import { generateComfyImage, generateWan22Video, inpaintBackdropComfyImage, probeComfyUI, stylizeComfyImage } from "./comfyClient.js";
import { jamFraymusBand } from "./fraymusBand.js";
import { renderHyperFramesToMp4 } from "./hyperframesRenderer.js";
import { detectImageFormat, runFreeFirstImageCascade } from "./imageCascade.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { buildKaraokeAssCaptions, synthesizeNeuralVoiceover } from "./voiceover.js";

export { AVATAR_EMOTIONS, AVATAR_RIGS, AVATAR_STAGES, DEFAULT_FACE_LANDMARKS };

export const TWIN_STYLE_PRESETS = [
  {
    id: "executive-studio",
    name: "Executive Studio Keylight",
    checkpoint: "sd_xl_base_1.0.safetensors",
    denoise: 0.34,
    prompt:
      "photorealistic luxury broadcast studio portrait of the exact same man, preserving his exact face, hat, glasses, beard and expression, warm tungsten key light, subtle cyan edge rim light, shallow depth of field dark modern broadcast studio backdrop, 85mm cinema lens, sharp focus",
    description: "Preserves ~95% of your real face while upgrading lighting & dark studio backdrop.",
  },
  {
    id: "cyber-host",
    name: "Cyberpunk Broadcast Host",
    checkpoint: "sd_xl_base_1.0.safetensors",
    denoise: 0.44,
    prompt:
      "cinematic neo-noir cyberpunk broadcast host portrait of the exact same man, keeping his real face, signature fedora hat, glasses and beard, crisp neon cyan and warm amber studio rim lighting, sleek dark futuristic control room bokeh, ultra detailed 35mm cinema still",
    description: "Converts your real face into a neon cyan/amber FRAYMUS Studio host.",
  },
  {
    id: "anime-twin",
    name: "Editorial Anime Twin (Animagine XL)",
    checkpoint: "animagine-xl-4.0-opt.safetensors",
    denoise: 0.50,
    prompt:
      "masterpiece, best quality, editorial cinematic anime portrait of the exact same bearded man wearing his fedora hat and glasses, clean cel shading, expressive warm eyes, glowing studio rim light, Makoto Shinkai cinematic color grade, dark modern studio bokeh",
    description: "Transforms your real face into a crisp Animagine XL 4.0 anime digital twin.",
  },
  {
    id: "3d-character",
    name: "Stylized 3D Broadcast Twin",
    checkpoint: "sd_xl_base_1.0.safetensors",
    denoise: 0.46,
    prompt:
      "stylized high-craft 3D animated cinema character portrait of the exact same man, preserving his exact facial structure, fedora hat, eyewear and salt-and-pepper beard, warm subsurface skin scattering, soft rim lighting, clean studio portrait, Pixar and Unreal Engine 5 cinematic render",
    description: "Converts your real face into a stylized 3D animated character twin.",
  },
];

function buildDefaultSeedTwins(mediaDir) {
  const seeds = [];
  if (mediaDir && fs.existsSync(path.join(mediaDir, "twin_stylized_vaughn_signature.jpg"))) {
    seeds.push({
      id: "twin_stylized_vaughn_signature",
      name: "Vaughn Scott · Stylized Signature Twin",
      role: "SOVEREIGN AI DIRECTOR",
      image_url: "/api/media-files/twin_stylized_vaughn_signature.jpg",
      source: "stylized:signature",
      landmarks: {
        cropY: 0.5,
        faceCenterX: 0.535,
        faceCenterY: 0.565,
        eyesY: 0.555,
        eyeSpan: 0.2,
        mouthX: 0.545,
        mouthY: 0.722,
        mouthW: 0.172,
        jawDrop: 1.12,
        eyewearMode: true,
      },
      created_at: new Date().toISOString(),
    });
  }
  if (mediaDir && fs.existsSync(path.join(mediaDir, "twin_vaughn_studio.jpg"))) {
    seeds.push({
      id: "twin_vaughn_studio",
      name: "Vaughn Scott · Studio Fedora",
      role: "SOVEREIGN AI ARCHITECT",
      image_url: "/api/media-files/twin_vaughn_studio.jpg",
      source: "real-photo",
      landmarks: {
        cropY: 0.45,
        faceCenterX: 0.5,
        faceCenterY: 0.54,
        eyesY: 0.54,
        eyeSpan: 0.22,
        mouthX: 0.5,
        mouthY: 0.71,
        mouthW: 0.175,
        jawDrop: 0.88,
        eyewearMode: true,
      },
      created_at: new Date().toISOString(),
    });
  }
  if (mediaDir && fs.existsSync(path.join(mediaDir, "twin_vaughn_golden.jpg"))) {
    seeds.push({
      id: "twin_vaughn_golden",
      name: "Vaughn Scott · Golden Hour Shades",
      role: "FOUNDER · EYEOVERTHINK",
      image_url: "/api/media-files/twin_vaughn_golden.jpg",
      source: "real-photo",
      landmarks: {
        cropY: 0.32,
        eyesY: 0.42,
        eyeSpan: 0.26,
        mouthX: 0.5,
        mouthY: 0.615,
        mouthW: 0.24,
        jawDrop: 1.0,
        eyewearMode: true,
      },
      created_at: new Date().toISOString(),
    });
  }
  return seeds;
}

export function listDigitalTwins(db, mediaDir) {
  const settings = db?.getSettings?.() || {};
  let stored = [];
  try {
    stored = JSON.parse(settings.digital_twins_json || "[]");
    if (!Array.isArray(stored)) stored = [];
  } catch {
    stored = [];
  }

  // Merge auto-seeded real/stylized twins (put primary stylized signature twin at front when newly added!)
  const seeds = buildDefaultSeedTwins(mediaDir);
  let changed = false;
  for (const s of seeds) {
    if (!stored.some((item) => item.id === s.id)) {
      if (s.id === "twin_stylized_vaughn_signature") stored.unshift(s);
      else stored.push(s);
      changed = true;
    }
  }
  // Filter out entries whose underlying media file was deleted
  const valid = stored.filter((item) => {
    if (!item?.image_url || !mediaDir) return true;
    const fname = path.basename(item.image_url);
    return fs.existsSync(path.join(mediaDir, fname));
  });
  if ((changed || valid.length !== stored.length) && db?.setSettings) {
    db.setSettings({ digital_twins_json: JSON.stringify(valid) });
  }
  return valid;
}

export function saveDigitalTwin(
  db,
  mediaDir,
  { id = "", name = "My Digital Twin", role = "SOVEREIGN HOST", data_url = "", image_url = "", source = "real-photo", landmarks = null } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  let finalUrl = image_url;

  if (data_url && String(data_url).startsWith("data:image/")) {
    const match = String(data_url).match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
    if (!match) throw new Error("Invalid base64 image data_url");
    const buf = Buffer.from(match[1], "base64");
    if (buf.length > 15 * 1024 * 1024) throw new Error("Face photo exceeds 15 MB limit");
    const fmt = detectImageFormat(buf);
    if (!fmt || !["png", "jpg", "webp"].includes(fmt)) {
      throw new Error("Unsupported face photo format (use PNG, JPG, or WebP)");
    }
    const ext = fmt === "jpg" ? "jpg" : fmt;
    const filename = `twin_${crypto.randomBytes(5).toString("hex")}.${ext}`;
    fs.writeFileSync(path.join(mediaDir, filename), buf);
    finalUrl = `/api/media-files/${filename}`;
  }

  if (!finalUrl) throw new Error("Provide either a face photo upload (data_url) or image_url");

  const existing = listDigitalTwins(db, mediaDir);
  const twinId = id || `twin_${crypto.randomBytes(4).toString("hex")}`;
  const entry = {
    id: twinId,
    name: String(name || "My Digital Twin").trim().slice(0, 64),
    role: String(role || "SOVEREIGN HOST").trim().slice(0, 48),
    image_url: finalUrl,
    source,
    landmarks: { ...DEFAULT_FACE_LANDMARKS, ...(landmarks || {}) },
    created_at: new Date().toISOString(),
  };

  const next = existing.some((t) => t.id === twinId)
    ? existing.map((t) => (t.id === twinId ? { ...t, ...entry } : t))
    : [entry, ...existing];

  if (db?.setSettings) {
    db.setSettings({ digital_twins_json: JSON.stringify(next) });
  }
  return { twin: entry, items: next };
}

export function deleteDigitalTwin(db, mediaDir, twinId) {
  const existing = listDigitalTwins(db, mediaDir);
  const next = existing.filter((t) => t.id !== twinId);
  if (db?.setSettings) {
    db.setSettings({ digital_twins_json: JSON.stringify(next) });
  }
  return { deleted: existing.length !== next.length, items: next };
}

/**
 * Converts a real uploaded face photo into a stylized Digital Twin via local RTX 5070 ComfyUI img2img
 * while preserving facial identity, hat, eyewear, and pose.
 */
export async function stylizeFaceToDigitalTwin(
  db,
  mediaDir,
  {
    source_url = "",
    style_id = "cyber-host",
    custom_prompt = "",
    name = "",
    denoise = null,
    landmarks = null,
    offlineOnly = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const preset = TWIN_STYLE_PRESETS.find((p) => p.id === style_id) || TWIN_STYLE_PRESETS[0];
  const srcPath = source_url ? path.join(mediaDir, path.basename(source_url)) : "";
  if (!srcPath || !fs.existsSync(srcPath)) {
    throw new Error("Select or upload a real face photo first before converting to a Digital Twin");
  }

  const prompt = custom_prompt?.trim() ? `${custom_prompt.trim()}, ${preset.prompt}` : preset.prompt;
  const stamp = crypto.randomBytes(4).toString("hex");
  const outFile = `twin_stylized_${preset.id}_${stamp}.png`;
  const outPath = path.join(mediaDir, outFile);

  let provider = "local-pass-through";
  let usedDenoise = Number(denoise) || preset.denoise;

  if (!offlineOnly && process.env.NODE_ENV !== "test" && process.env.FRAYMUS_OFFLINE_MEDIA !== "1") {
    const comfy = await probeComfyUI();
    if (comfy.online && comfy.hasSdxl) {
      const ckpt = comfy.checkpoints?.includes(preset.checkpoint)
        ? preset.checkpoint
        : "sd_xl_base_1.0.safetensors";
      const styled = await stylizeComfyImage({
        sourceImagePath: srcPath,
        prompt,
        checkpoint: ckpt,
        width: 768,
        height: 960,
        denoise: usedDenoise,
        steps: 24,
        cfg: 6.5,
        outPath,
      });
      provider = `comfyui-img2img:${styled.checkpoint}`;
    } else {
      fs.copyFileSync(srcPath, outPath);
    }
  } else {
    fs.copyFileSync(srcPath, outPath);
  }

  const saved = saveDigitalTwin(db, mediaDir, {
    name: name?.trim() || `${preset.name}`,
    role: preset.id.toUpperCase().replace(/-/g, " "),
    image_url: `/api/media-files/${outFile}`,
    source: `stylized:${preset.id}`,
    landmarks: landmarks || DEFAULT_FACE_LANDMARKS,
  });

  if (db) {
    db.createBusEvent({
      event_type: "studio.twin.stylized",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Converted real face into "${saved.twin.name}" via ${provider} (denoise ${usedDenoise}).`,
    });
  }

  return {
    twin: saved.twin,
    items: saved.items,
    provider,
    style: preset.id,
    denoise: usedDenoise,
  };
}

const VISEME_SHAPES = {
  SIL: { open: 0.0, wide: 0.5, round: 0.0 },
  PP: { open: 0.06, wide: 0.45, round: 0.0 },
  FF: { open: 0.24, wide: 0.72, round: 0.0 },
  TH: { open: 0.32, wide: 0.65, round: 0.0 },
  AA: { open: 0.92, wide: 0.78, round: 0.15 },
  EE: { open: 0.48, wide: 1.0, round: 0.0 },
  OO: { open: 0.62, wide: 0.28, round: 0.95 },
  OH: { open: 0.78, wide: 0.35, round: 0.85 },
};

function charPairToViseme(word, idx) {
  const pair = word.slice(idx, idx + 2);
  const ch = word[idx];
  if (pair === "th") return "TH";
  if (pair === "oo" || pair === "ou" || pair === "ow") return "OO";
  if (pair === "ee" || pair === "ea" || pair === "ie") return "EE";
  if ("mbp".includes(ch)) return "PP";
  if ("fv".includes(ch)) return "FF";
  if ("a".includes(ch)) return "AA";
  if ("ei".includes(ch)) return "EE";
  if ("o".includes(ch)) return "OH";
  if ("uw".includes(ch)) return "OO";
  if ("tdnlrskgzcj".includes(ch)) return "TH";
  return "AA";
}

/**
 * Compiles word-level speech timings ([{ word, start, end }]) into frame-accurate
 * 7-shape Viseme keyframes with co-articulation and word-stress emphasis markers.
 */
export function buildVisemeTimeline(timings = []) {
  const visemes = [];
  for (const item of timings) {
    const clean = String(item?.word || "")
      .toLowerCase()
      .replace(/[^a-z]/g, "");
    const start = Math.max(0, Number(item?.start) || 0);
    const end = Math.max(start + 0.06, Number(item?.end) || start + 0.22);
    const dur = end - start;
    if (!clean) continue;

    // Extract 2-4 salient phoneme anchors across the word
    const rawSeq = [];
    for (let i = 0; i < clean.length; i++) {
      const shape = charPairToViseme(clean, i);
      if (rawSeq[rawSeq.length - 1] !== shape) rawSeq.push(shape);
      if (clean.slice(i, i + 2) === "th" || clean.slice(i, i + 2) === "oo" || clean.slice(i, i + 2) === "ee") {
        i++;
      }
    }
    const seq = rawSeq.slice(0, Math.min(5, Math.max(1, Math.round(dur / 0.065))));
    const step = dur / seq.length;
    const isEmphatic = clean.length >= 6 || /[!A-Z]/.test(String(item?.word || ""));

    for (let k = 0; k < seq.length; k++) {
      const shape = seq[k];
      const spec = VISEME_SHAPES[shape] || VISEME_SHAPES.AA;
      visemes.push({
        word: item.word,
        shape,
        start: Number((start + k * step).toFixed(3)),
        end: Number((start + (k + 1) * step).toFixed(3)),
        open: spec.open,
        wide: spec.wide,
        round: spec.round,
        emphasis: isEmphatic && k === 0,
      });
    }
  }
  return visemes;
}

/**
 * Synthesizes a real Neural Voiceover MP3 + exact WordBoundary timings + compiled Viseme timeline
 * for live interactive browser playback & phoneme-accurate Avatar lip-sync.
 */
export function synthesizeAvatarSpeech(
  mediaDir,
  {
    text = "Welcome to FRAYMUS Sovereign Studio.",
    voice = "en-US-AndrewMultilingualNeural",
    rate = "+3%",
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(4).toString("hex");
  const audioFile = `avatar_vo_${stamp}.mp3`;
  const audioPath = path.join(mediaDir, audioFile);
  const vo = synthesizeNeuralVoiceover({
    text: String(text || "").trim() || "Welcome to FRAYMUS Studio.",
    voice,
    rate,
    outAudioPath: audioPath,
  });
  const visemes = buildVisemeTimeline(vo.timings);
  const publishedName = path.basename(vo.audioPath || audioFile);

  return {
    audio_url: `/api/media-files/${publishedName}`,
    audio_path: vo.audioPath || audioPath,
    engine: vo.engine,
    voice: vo.voice,
    is_speech: vo.isSpeech !== false,
    synthetic_fallback: Boolean(vo.syntheticFallback),
    mime_type: vo.mimeType || "audio/mpeg",
    duration_sec: Number(vo.durationSec.toFixed(2)),
    timings: vo.timings,
    visemes,
    viseme_count: visemes.length,
  };
}

/**
 * Generates a high-craft custom studio host portrait via local RTX GPU / free-first image cascade
 * for the AI Portrait Avatar Rig.
 */
export async function generateAvatarPortrait(
  mediaDir,
  {
    prompt = "stylized cyberpunk broadcast studio host wearing dark olive tactical cap and headphones, neon cyan rim light, warm amber studio bokeh, clean centered head-and-shoulders portrait, ultra crisp, no text",
    style = "cyber-portrait",
    offlineOnly = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const styleBoost =
    style === "anime-host"
      ? "masterpiece cinematic anime studio host portrait, clean cel shading, luminous neon cyan rim light, warm studio bokeh, centered bust"
      : style === "editorial-photo"
      ? "editorial 85mm studio portrait photography, warm tungsten key light, subtle cyan edge rim light, centered head and shoulders, dark sleek studio"
      : "stylized broadcast studio host portrait, sharp neon cyan rim light, subtle amber accent, centered bust, ultra detailed";

  const fullPrompt = `${String(prompt || "").trim()}, ${styleBoost}, no text, no watermark`;
  const stamp = crypto.randomBytes(4).toString("hex");
  const assetId = `avatar_portrait_${stamp}`;

  // Prefer local RTX ComfyUI GPU (Animagine XL / SDXL 1.0) when live outside unit tests
  if (!offlineOnly && process.env.NODE_ENV !== "test" && process.env.FRAYMUS_OFFLINE_MEDIA !== "1") {
    try {
      const comfy = await probeComfyUI();
      if (comfy.online && comfy.hasSdxl) {
        const ckpt =
          style === "anime-host" && comfy.checkpoints?.includes("animagine-xl-4.0-opt.safetensors")
            ? "animagine-xl-4.0-opt.safetensors"
            : "sd_xl_base_1.0.safetensors";
        const outFile = `${assetId}.png`;
        await generateComfyImage({
          prompt: fullPrompt,
          negativePrompt: "text, watermark, logo, blurry, deformed, extra limbs, low quality",
          checkpoint: ckpt,
          width: 768,
          height: 768,
          steps: 22,
          cfg: 7.0,
          seed: Math.floor(100000 + Math.random() * 900000000),
          outPath: path.join(mediaDir, outFile),
        });
        return {
          portrait_url: `/api/media-files/${outFile}`,
          provider: `comfyui:${ckpt}`,
          width: 768,
          height: 768,
          prompt: fullPrompt,
        };
      }
    } catch {
      // Fall through to free-first cascade
    }
  }

  const res = await runFreeFirstImageCascade({
    prompt: fullPrompt,
    aspect: "1:1",
    width: 768,
    height: 768,
    offlineOnly,
    mediaDir,
    assetId,
    blueprint: { title: "AI Studio Host Portrait", style },
  });

  return {
    portrait_url: res.image_url,
    provider: res.provider,
    width: 768,
    height: 768,
    prompt: fullPrompt,
  };
}

function escapeFfmpegSubPath(p) {
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

/**
 * Builds a deterministic, self-contained HTML5 Canvas composition exposing
 * `window.__timelines["main"].seek(t)` for 30fps Chrome CDP rendering!
 * Uses the exact same visual rigs, 4D Tesseract, stages, emotions, and 7-shape Viseme Lip-Sync.
 */
export const BACKDROP_PRESETS = [
  {
    id: "podcast-studio",
    name: "Luxury Podcast Studio (Warm Tungsten)",
    prompt:
      "luxury modern dark oak acoustic broadcast podcast studio background, warm amber Edison practical shelf lights, subtle glowing teal rim bokeh, 85mm shallow depth of field, cinematic studio interior, photorealistic, empty background behind centered speaker",
  },
  {
    id: "cyber-command",
    name: "FRAYMUS Cyber Command Center",
    prompt:
      "sleek dark futuristic AI engineering command room background, soft out-of-focus neon cyan and amber telemetry light accents, architectural dark obsidian glass panels, shallow depth of field 85mm cinema bokeh, photorealistic",
  },
  {
    id: "architectural-loft",
    name: "Golden-Hour Architectural Loft",
    prompt:
      "modern minimalist glass loft interior at golden hour overlooking a soft-focus city skyline, warm sunlight streaks, tasteful wood and concrete architecture, 85mm cinema bokeh, photorealistic",
  },
  {
    id: "obsidian-keylight",
    name: "Dark Obsidian Keylight Cyclorama",
    prompt:
      "clean luxury matte dark slate photography studio cyclorama backdrop with soft radial warm-amber and cool-cyan studio rim light falloff, ultra clean minimalist commercial portrait background",
  },
];

/**
 * 100% Face-Locked RTX Studio Backdrop Replacer (v3.1.0):
 * Generates a soft-feathered head+shoulders silhouette mask via FFmpeg `geq`+`gblur`,
 * inpaints ONLY the background via ComfyUI SetLatentNoiseMask, and composites the original
 * real-face pixels back untouched via ImageCompositeMasked!
 */
export async function replaceTwinStudioBackdrop(
  db,
  mediaDir,
  {
    source_url = "",
    backdrop_id = "podcast-studio",
    custom_prompt = "",
    name = "",
    landmarks = null,
    offlineOnly = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const preset = BACKDROP_PRESETS.find((b) => b.id === backdrop_id) || BACKDROP_PRESETS[0];
  const srcPath = source_url ? path.join(mediaDir, path.basename(source_url)) : "";
  if (!srcPath || !fs.existsSync(srcPath)) {
    throw new Error("Select or upload a real face photo first before replacing the studio backdrop");
  }

  const stamp = crypto.randomBytes(4).toString("hex");
  const w = 768;
  const h = 960;
  const prepPath = path.join(mediaDir, `bg_prep_${stamp}.png`);
  const maskPath = path.join(mediaDir, `bg_mask_${stamp}.png`);
  const outFile = `twin_backdrop_${preset.id}_${stamp}.png`;
  const outPath = path.join(mediaDir, outFile);

  // 1. Crop portrait cleanly to 768x960 anchored by cropY
  const cropY = Math.max(0, Math.min(1, Number(landmarks?.cropY ?? 0.45)));
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcPath,
      "-vf",
      `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}:(iw-${w})/2:(ih-${h})*${cropY.toFixed(2)}`,
      "-frames:v",
      "1",
      prepPath,
    ],
    { stdio: "pipe", timeout: 20_000 }
  );

  // 2. Build feathered silhouette mask: 0 (black = protected face+hat+shoulders), 255 (white = inpaint new studio!)
  const faceCy = Math.round(h * 0.50);
  const faceRx = Math.round(w * 0.30);
  const faceRy = Math.round(h * 0.27);
  const shoulderY = Math.round(h * 0.72);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=white:s=${w}x${h}:d=1`,
      "-vf",
      `format=gray,geq=lum='if(lte(pow((X-${w / 2})/${faceRx},2)+pow((Y-${faceCy})/${faceRy},2),1) + gte(Y,${shoulderY})*lte(abs(X-${w / 2}),${Math.round(w * 0.44)}+(Y-${shoulderY})*0.35), 0, 255)',gblur=sigma=20`,
      "-frames:v",
      "1",
      maskPath,
    ],
    { stdio: "pipe", timeout: 20_000 }
  );

  let provider = "local-pass-through";
  const prompt = custom_prompt?.trim() ? `${custom_prompt.trim()}, ${preset.prompt}` : preset.prompt;

  try {
    if (!offlineOnly && process.env.NODE_ENV !== "test" && process.env.FRAYMUS_OFFLINE_MEDIA !== "1") {
      const comfy = await probeComfyUI();
      if (comfy.online && comfy.hasSdxl) {
        const res = await inpaintBackdropComfyImage({
          sourceImagePath: prepPath,
          maskImagePath: maskPath,
          prompt,
          width: w,
          height: h,
          denoise: 0.92,
          steps: 24,
          cfg: 7.0,
          outPath,
        });
        provider = `comfyui-backdrop-inpaint:${res.checkpoint}`;
      } else {
        fs.copyFileSync(prepPath, outPath);
      }
    } else {
      fs.copyFileSync(prepPath, outPath);
    }
  } finally {
    for (const tmp of [prepPath, maskPath]) {
      try {
        fs.unlinkSync(tmp);
      } catch {
        // ignore
      }
    }
  }

  const saved = saveDigitalTwin(db, mediaDir, {
    name: name?.trim() || `${preset.name.split("(")[0].trim()} Twin`,
    role: "STUDIO BACKDROP TWIN",
    image_url: `/api/media-files/${outFile}`,
    source: `backdrop:${preset.id}`,
    landmarks: { ...DEFAULT_FACE_LANDMARKS, ...(landmarks || {}), cropY: 0.5 },
  });

  if (db) {
    db.createBusEvent({
      event_type: "studio.twin.backdrop.swapped",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Replaced real-face studio backdrop -> "${preset.name}" (face 100% pixel-locked via ${provider}).`,
    });
  }

  return { twin: saved.twin, items: saved.items, backdrop: preset.id, provider };
}

/**
 * Pure-Node + FFmpeg Acoustic Formant Viseme Extractor (v3.1.0):
 * Reads ANY real recorded voice file (mic WebM, WAV, MP3, M4A) as 16kHz mono PCM,
 * computes 50ms RMS energy + Zero-Crossing Rate (ZCR) spectral brightness, and emits
 * a live 7-shape Viseme timeline (SIL/PP/FF/TH/AA/EE/OH/OO) synced to your ACTUAL voice!
 */
export function extractVisemesFromAudioPath(audioPath) {
  const pcm = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", audioPath, "-ac", "1", "-ar", "16000", "-f", "s16le", "pipe:1"],
    { maxBuffer: 64 * 1024 * 1024, timeout: 30_000 }
  );
  const sampleRate = 16000;
  const totalSamples = Math.floor(pcm.length / 2);
  const durationSec = Number((totalSamples / sampleRate).toFixed(2));
  const winSamples = Math.floor(sampleRate * 0.05); // 50ms frames (20Hz)

  // First pass: measure peak RMS to auto-normalize quiet or loud microphones
  const frames = [];
  let maxRms = 0.001;
  for (let start = 0; start < totalSamples; start += winSamples) {
    const end = Math.min(totalSamples, start + winSamples);
    const len = end - start;
    if (len < 160) break;
    let sumSq = 0;
    let zc = 0;
    let prev = pcm.readInt16LE(start * 2);
    for (let i = start; i < end; i++) {
      const s = pcm.readInt16LE(i * 2);
      const norm = s / 32768;
      sumSq += norm * norm;
      if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) zc++;
      prev = s;
    }
    const rms = Math.sqrt(sumSq / len);
    const zcr = zc / len;
    if (rms > maxRms) maxRms = rms;
    frames.push({ t0: start / sampleRate, t1: end / sampleRate, rms, zcr });
  }

  const visemes = [];
  for (const f of frames) {
    const level = f.rms / maxRms;
    let shape = "SIL";
    if (level < 0.09) shape = "SIL";
    else if (level < 0.17) shape = "PP";
    else if (f.zcr > 0.24) shape = "FF";
    else if (f.zcr > 0.17) shape = "EE";
    else if (f.zcr > 0.12) shape = "TH";
    else if (level > 0.62) shape = "AA";
    else if (f.zcr < 0.065) shape = "OO";
    else shape = "OH";

    if (shape === "SIL") continue;
    const spec = VISEME_SHAPES[shape] || VISEME_SHAPES.AA;
    visemes.push({
      word: "",
      shape,
      start: Number(f.t0.toFixed(3)),
      end: Number(f.t1.toFixed(3)),
      open: Number(Math.min(1, spec.open * (0.45 + 0.65 * level)).toFixed(3)),
      wide: spec.wide,
      round: spec.round,
      emphasis: level > 0.72,
    });
  }

  return { duration_sec: durationSec, visemes, viseme_count: visemes.length };
}

/**
 * Ingests a browser microphone recording or uploaded MP3/WAV voice file, normalizes it to 48kHz stereo MP3,
 * and extracts frame-accurate acoustic visemes for Real-Voice Digital Twin lip-sync!
 */
export function ingestCustomAvatarVoice(mediaDir, { data_url = "", filename = "voice.webm" } = {}) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const match = String(data_url || "").match(/^data:audio\/[a-zA-Z0-9.+_-]+(?:;[^,]+)?;base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid audio data_url (record from microphone or upload WAV/MP3/WebM)");
  }
  const rawBuf = Buffer.from(match[1], "base64");
  if (rawBuf.length > 25 * 1024 * 1024) throw new Error("Voice recording exceeds 25 MB limit");

  const stamp = crypto.randomBytes(4).toString("hex");
  const safeExt = (path.extname(filename) || ".webm").replace(/[^a-zA-Z0-9.]/g, "").slice(0, 8) || ".webm";
  const rawPath = path.join(mediaDir, `avatar_rawvoice_${stamp}${safeExt}`);
  const outFile = `avatar_myvoice_${stamp}.mp3`;
  const outPath = path.join(mediaDir, outFile);

  fs.writeFileSync(rawPath, rawBuf);
  try {
    execFileSync(
      "ffmpeg",
      ["-y", "-i", rawPath, "-ar", "48000", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k", outPath],
      { stdio: "pipe", timeout: 30_000 }
    );
  } finally {
    try {
      fs.unlinkSync(rawPath);
    } catch {
      // ignore
    }
  }

  const analysis = extractVisemesFromAudioPath(outPath);
  return {
    audio_url: `/api/media-files/${outFile}`,
    audio_path: outPath,
    engine: "real-voice-acoustic-viseme",
    voice: "My Recorded Voice",
    duration_sec: analysis.duration_sec,
    visemes: analysis.visemes,
    viseme_count: analysis.viseme_count,
  };
}

export function buildAvatarBroadcastHtml({
  width = 1280,
  height = 720,
  durationSec = 8,
  rig = "cyber-host",
  emotion = "neutral",
  stage = "fraymus-portal",
  label = "FRAYMUS // SOVEREIGN AVATAR BROADCAST",
  visemes = [],
  portraitDataUrl = "",
  landmarks = null,
  nameplate = null,
  pipMode = false,
} = {}) {
  const cfgJson = JSON.stringify({
    width,
    height,
    durationSec,
    rig,
    emotion,
    stage,
    label,
    visemes,
    portraitDataUrl,
    landmarks: { ...DEFAULT_FACE_LANDMARKS, ...(landmarks || {}) },
    nameplate: nameplate || { name: "DIGITAL TWIN", role: "FRAYMUS STUDIO" },
    pipMode,
  });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${width}px; height: ${height}px; overflow: hidden; background: ${pipMode ? "#00ff00" : "#05070c"}; }
  canvas { display: block; width: ${width}px; height: ${height}px; }
</style>
</head>
<body>
<canvas id="c" width="${width}" height="${height}"></canvas>
<script>
const CFG = ${cfgJson};
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = CFG.width, H = CFG.height;

const EMO_ACCENT = {
  neutral: '#00f3ff',
  hyped: '#ffb800',
  focused: '#818cf8',
  skeptical: '#f97316',
  celebrating: '#10b981',
};
const accent = EMO_ACCENT[CFG.emotion] || '#00f3ff';

let portraitImg = null;
if (CFG.portraitDataUrl) {
  portraitImg = new Image();
  portraitImg.src = CFG.portraitDataUrl;
}

const TESS_VERTS = [];
for (let i = 0; i < 16; i++) TESS_VERTS.push([i&1?1:-1, i&2?1:-1, i&4?1:-1, i&8?1:-1]);
const TESS_EDGES = [];
for (let i = 0; i < 16; i++) for (let j = i+1; j < 16; j++) { const d = i^j; if (d && (d&(d-1))===0) TESS_EDGES.push([i,j]); }

const RAIN = Array.from({length: 48}, (_, i) => ({ x: ((i*73.13)%100)/100, speed: 0.45+((i*19)%10)*0.08, len: 16+(i%5)*8, phase: ((i*37.7)%100)/100 }));
const BOKEH = Array.from({length: 14}, (_, i) => ({ x: ((i*29.7+7)%94)/100, y: ((i*41.3+11)%72)/100, r: 22+(i%5)*16, color: i%3===0?'rgba(0,243,255,0.16)':i%3===1?'rgba(255,184,0,0.14)':'rgba(236,72,153,0.13)', drift: 0.3+(i%4)*0.15 }));
const NODES = Array.from({length: 24}, (_, i) => { const p = Math.acos(1-(2*(i+0.5))/24), th = Math.PI*(1+Math.sqrt(5))*i; return [Math.sin(p)*Math.cos(th), Math.cos(p), Math.sin(p)*Math.sin(th)]; });

function sampleViseme(t) {
  const list = CFG.visemes || [];
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    if (t >= v.start && t <= v.end) {
      const span = Math.max(0.02, v.end - v.start);
      const env = Math.sin(Math.min(1, (t - v.start) / span) * Math.PI);
      return { shape: v.shape, open: (v.open||0.5)*(0.45+0.55*env), wide: v.wide||0.5, round: v.round||0, emphasis: v.emphasis ? env : 0 };
    }
  }
  return { shape: 'SIL', open: 0, wide: 0.5, round: 0, emphasis: 0 };
}

function drawStage(t, energy) {
  if (CFG.pipMode) {
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(0, 0, W, H);
    // Circular studio badge backdrop (outer ring is drawn AFTER clip closes so zero green edge bleeds!)
    const r = Math.min(W, H) * 0.455;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W/2, H/2, r, 0, Math.PI*2);
    ctx.fillStyle = '#070b14';
    ctx.fill();
    ctx.clip();
    const bg = ctx.createRadialGradient(W/2, H*0.42, 10, W/2, H*0.42, r);
    bg.addColorStop(0, accent + '30');
    bg.addColorStop(1, '#05070e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    return;
  }

  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, W, H);

  if (CFG.stage === 'tokyo-rain') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#090d1f'); bg.addColorStop(0.55, '#15112e'); bg.addColorStop(1, '#070912');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (const orb of BOKEH) {
      const ox = ((orb.x + Math.sin(t*orb.drift + orb.r)*0.02 + 1)%1)*W;
      ctx.fillStyle = orb.color; ctx.beginPath(); ctx.arc(ox, orb.y*H, orb.r*(1+energy*0.25), 0, Math.PI*2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(148,224,255,0.3)'; ctx.lineWidth = 1.4;
    for (const d of RAIN) {
      const py = ((d.phase + t*d.speed)%1.15)*H - 20;
      const px = d.x*W - (py/H)*36;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px-5, py+d.len); ctx.stroke();
    }
    return;
  }

  if (CFG.stage === 'neural-constellation') {
    const bg = ctx.createRadialGradient(W/2, H*0.45, 20, W/2, H*0.45, W*0.65);
    bg.addColorStop(0, '#101830'); bg.addColorStop(1, '#04060c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const ry = t*0.35, rx = Math.sin(t*0.25)*0.35;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const rad = Math.min(W, H)*(0.32 + energy*0.06);
    const pts = NODES.map(([x,y,z]) => {
      const x1=x*cy-z*sy, z1=x*sy+z*cy, y2=y*cx-z1*sx, z2=y*sx+z1*cx, sc=2.4/(3.1-z2);
      return [W*(W>H?0.24:0.5)+x1*rad*sc, H*0.4+y2*rad*sc, z2];
    });
    for (let i=0; i<pts.length; i++) for (let j=i+1; j<pts.length; j++) {
      const dist = Math.hypot(pts[i][0]-pts[j][0], pts[i][1]-pts[j][1]);
      if (dist < rad*0.8) { ctx.strokeStyle='rgba(99,102,241,0.38)'; ctx.beginPath(); ctx.moveTo(pts[i][0],pts[i][1]); ctx.lineTo(pts[j][0],pts[j][1]); ctx.stroke(); }
    }
    for (const [px,py,z] of pts) { ctx.fillStyle=z>0?accent:'rgba(148,163,184,0.6)'; ctx.beginPath(); ctx.arc(px,py,z>0?4:2.5,0,Math.PI*2); ctx.fill(); }
    return;
  }

  const bgGrad = ctx.createRadialGradient(W/2, H*0.44, 24, W/2, H*0.44, W*0.58);
  bgGrad.addColorStop(0, accent + '26'); bgGrad.addColorStop(0.55, 'rgba(45,62,46,0.14)'); bgGrad.addColorStop(1, '#05070a');
  ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, W, H);
  const horizonY = H * 0.57;
  ctx.strokeStyle = accent + '36'; ctx.lineWidth = 1.2;
  for (let i=-8; i<=8; i++) { ctx.beginPath(); ctx.moveTo(W/2+i*32, horizonY); ctx.lineTo(W/2+i*220, H); ctx.stroke(); }
  for (let r=0; r<9; r++) {
    const p = (r/9 + t*0.36)%1, y = horizonY + Math.pow(p, 1.9)*(H - horizonY);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  const a1 = t*0.68, a2 = t*0.44, c1=Math.cos(a1), s1=Math.sin(a1), c2=Math.cos(a2), s2=Math.sin(a2);
  const ts = Math.min(W,H)*0.34;
  const tx = W > H ? W * 0.25 : W * 0.5;
  const ty = W > H ? H * 0.43 : H * 0.24;
  const proj = TESS_VERTS.map(([x,y,z,w]) => {
    const x1=x*c1-w*s1, w1=x*s1+w*c1, y1=y*c2-z*s2, z1=y*s2+z*c2, d4=2.55/(3.35-w1), d3=(ts+energy*44)/(3.6-z1*d4);
    return [tx + x1*d4*d3, ty + y1*d4*d3];
  });
  ctx.strokeStyle = 'rgba(255,184,0,0.52)'; ctx.lineWidth = 1.8;
  for (const [u,v] of TESS_EDGES) { ctx.beginPath(); ctx.moveTo(proj[u][0],proj[u][1]); ctx.lineTo(proj[v][0],proj[v][1]); ctx.stroke(); }
}

function drawAvatar(t, energy, viseme) {
  const cx = CFG.pipMode ? W/2 : (W > H ? W*0.64 : W*0.5);
  const cy = CFG.pipMode ? H*0.50 : (W > H ? H*0.44 : H*0.48);
  const scale = CFG.pipMode ? 1.0 : Math.min(W,H)/350;
  const blinkPhase = t % 3.9;
  const blink = blinkPhase > 3.74 && blinkPhase < 3.87;
  const gazeX = Math.sin(t*0.7)*3.2 + Math.sin(t*2.1)*1.1;
  const gazeY = Math.cos(t*0.55)*1.6;
  const bobY = Math.sin(t*2.2)*(CFG.pipMode ? 2.4 : 3.5) - energy*(CFG.pipMode ? 4.2 : 7) - (viseme.emphasis||0)*(CFG.pipMode ? 3.0 : 5);
  const swayX = CFG.pipMode ? Math.sin(t*1.15)*2.2 : Math.sin(t*1.15)*3.2;
  const tilt = Math.sin(t*1.35)*0.028 + (viseme.emphasis||0)*0.014 + (CFG.emotion==='skeptical'?0.065:0);
  const openAmt = viseme.shape !== 'SIL' ? Math.max(viseme.open, energy*0.85) : Math.min(1, energy*1.4);
  const wideAmt = viseme.wide || 0.6;
  const roundAmt = viseme.round || 0;

  ctx.save();
  ctx.translate(cx + swayX*scale, cy + bobY*scale);
  ctx.rotate(tilt);
  const breathZoom = 1 + Math.sin(t*2.1)*0.011 + energy*0.022;
  ctx.scale(scale * breathZoom, scale * breathZoom);

  if (CFG.rig === 'digital-twin' && portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
    const lm = CFG.landmarks || {};
    const iw = portraitImg.naturalWidth, ih = portraitImg.naturalHeight;
    let drawW, drawH, x0, y0, sx, sy, sw, sh;

    if (CFG.pipMode) {
      // Edge-to-edge circular PiP framing centered directly on the Twin's face!
      const pipSide = Math.min(W, H) * 0.96;
      drawW = pipSide;
      drawH = pipSide;
      x0 = -pipSide / 2;
      y0 = -pipSide / 2;
      const faceCx = (lm.faceCenterX ?? lm.mouthX ?? 0.535) * iw;
      const faceCy = (lm.faceCenterY ?? 0.565) * ih;
      const cropSpan = Math.min(iw, ih) * 0.86;
      sw = cropSpan;
      sh = cropSpan;
      sx = Math.max(0, Math.min(iw - sw, faceCx - sw * 0.5));
      sy = Math.max(0, Math.min(ih - sh, faceCy - sh * 0.5));
    } else {
      drawW = 196;
      drawH = 248;
      x0 = -drawW / 2;
      y0 = -drawH / 2 - 4;
      const targetAspect = drawW / drawH, srcAspect = iw / ih;
      sx = 0; sy = 0; sw = iw; sh = ih;
      if (srcAspect > targetAspect) { sw = ih * targetAspect; sx = (iw - sw) / 2; }
      else { sh = iw / targetAspect; sy = Math.max(0, Math.min(ih - sh, (ih - sh) * (lm.cropY ?? 0.5))); }

      ctx.save();
      ctx.shadowColor = accent; ctx.shadowBlur = 24 + energy*26;
      ctx.fillStyle = '#080c16'; ctx.strokeStyle = accent; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(x0-3, y0-3, drawW+6, drawH+6, 22); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (!CFG.pipMode) {
      ctx.beginPath(); ctx.roundRect(x0, y0, drawW, drawH, 19); ctx.clip();
    }
    ctx.drawImage(portraitImg, sx, sy, sw, sh, x0, y0, drawW, drawH);

    // Pixel-locked landmark projection (stays 100% locked across card mode & circular PiP!)
    const mx = x0 + (((lm.mouthX ?? 0.545) * iw - sx) / sw) * drawW;
    const my = y0 + (((lm.mouthY ?? 0.722) * ih - sy) / sh) * drawH;
    const mw = (((lm.mouthW ?? 0.172) * iw) / sw) * drawW * (0.86 + wideAmt*0.24 - roundAmt*0.24);
    const halfW = mw * 0.5;
    const dropPx = openAmt * (drawH * 0.056) * (lm.jawDrop ?? 1.12);

    if (dropPx > 0.9) {
      // 1. 16-Strip Continuous Feathered Jaw / Chin / Goatee Mesh Warp (zero hard cut seams!)
      const jawSpanW = mw * 2.15;
      const jawDepthH = drawH * 0.20;
      const strips = 16;
      const stripDstW = jawSpanW / strips;
      const srcMouthY = sy + ((my - y0) / drawH) * sh;
      const srcJawH = (jawDepthH / drawH) * sh;

      for (let s = 0; s < strips; s++) {
        const u = ((s + 0.5) / strips) * 2 - 1;
        const weight = Math.pow(Math.cos(u * Math.PI * 0.5), 1.55);
        const d = dropPx * weight;
        if (d < 0.25) continue;
        const dstX = mx - jawSpanW*0.5 + s*stripDstW;
        const srcX = sx + ((dstX - x0) / drawW) * sw;
        const srcW = (stripDstW / drawW) * sw;
        if (srcX < 0 || srcX + srcW > iw || srcMouthY >= ih - 4) continue;
        ctx.drawImage(
          portraitImg,
          srcX, srcMouthY,
          Math.max(1, srcW), Math.max(2, Math.min(ih - srcMouthY, srcJawH)),
          dstX - 0.35, my + d*0.88, stripDstW + 0.7, Math.max(4, jawDepthH - d*0.12)
        );
      }

      // 2. Anatomically Curved Lip-Parting Cavity (tucked strictly under mustache / inside lip corners!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(mx - halfW, my + 0.5);
      ctx.quadraticCurveTo(mx, my - Math.min(2.0, dropPx*0.14), mx + halfW, my + 0.5);
      ctx.quadraticCurveTo(mx, my + dropPx*1.15, mx - halfW, my + 0.5);
      ctx.closePath();
      ctx.clip();

      const cavGrad = ctx.createLinearGradient(mx, my - 1, mx, my + dropPx*1.15);
      cavGrad.addColorStop(0, 'rgba(18,6,9,0.96)');
      cavGrad.addColorStop(0.65, 'rgba(44,15,20,0.92)');
      cavGrad.addColorStop(1, 'rgba(74,28,30,0.85)');
      ctx.fillStyle = cavGrad;
      ctx.fillRect(mx - halfW - 2, my - 4, mw + 4, dropPx*1.35 + 6);

      if (openAmt > 0.22 && roundAmt < 0.72) {
        ctx.fillStyle = 'rgba(244,236,224,0.82)';
        ctx.beginPath();
        ctx.ellipse(mx, my + Math.min(2.4, dropPx*0.22), halfW*0.68, Math.min(2.4, dropPx*0.24), 0, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(196,128,102,0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx - halfW*0.8, my + 0.8);
      ctx.quadraticCurveTo(mx, my + dropPx*1.1, mx + halfW*0.8, my + 0.8);
      ctx.stroke();
      ctx.restore();
    }

    if (lm.eyewearMode) {
      const ey = y0 + (((lm.eyesY ?? 0.555) * ih - sy) / sh) * drawH;
      const eOff = (((lm.eyeSpan ?? 0.2) * iw) / sw) * drawW * 0.5;
      const glintAlpha = 0.08 + 0.12 * Math.max(0, Math.sin(t*1.8));
      ctx.fillStyle = 'rgba(255,245,220,' + glintAlpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(mx - eOff + Math.sin(t*0.9)*3, ey - 2, 7, 2.2, -0.35, 0, Math.PI*2);
      ctx.ellipse(mx + eOff + Math.sin(t*0.9)*3, ey - 2, 7, 2.2, -0.35, 0, Math.PI*2);
      ctx.fill();
    }

    if (blink && !lm.eyewearMode) {
      const ey = y0 + (((lm.eyesY ?? 0.555) * ih - sy) / sh) * drawH;
      const eOff = (((lm.eyeSpan ?? 0.2) * iw) / sw) * drawW * 0.5;
      ctx.fillStyle = 'rgba(74,48,36,0.88)';
      for (const ex of [mx - eOff, mx + eOff]) {
        ctx.beginPath(); ctx.ellipse(ex, ey, drawW*0.085, drawH*0.022, 0, 0, Math.PI*2); ctx.fill();
      }
    }

    if (!CFG.pipMode) {
      const vig = ctx.createLinearGradient(0, y0 + drawH*0.72, 0, y0 + drawH);
      vig.addColorStop(0, 'rgba(5,8,16,0)'); vig.addColorStop(1, 'rgba(5,8,16,0.88)');
      ctx.fillStyle = vig; ctx.fillRect(x0, y0 + drawH*0.72, drawW, drawH*0.28);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Consolas, monospace';
      ctx.fillText(((CFG.nameplate && CFG.nameplate.name) || 'DIGITAL TWIN').toUpperCase().slice(0,22), x0+12, y0+drawH-22);
      ctx.fillStyle = accent; ctx.font = '10px Consolas, monospace';
      ctx.fillText(((CFG.nameplate && CFG.nameplate.role) || ('LIVE VISEME · ' + viseme.shape)).slice(0,26), x0+12, y0+drawH-9);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (CFG.rig === 'ai-portrait' && portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
    const r = 78 + energy*6;
    ctx.shadowColor = accent; ctx.shadowBlur = 24 + energy*26;
    ctx.strokeStyle = accent; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, r+5, 0, Math.PI*2); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2); ctx.clip();
    const s = r*2*(1 + Math.sin(t*2.2)*0.018 + energy*0.04);
    ctx.drawImage(portraitImg, -s/2, -s/2, s, s);
    ctx.restore();
    ctx.fillStyle = 'rgba(5,8,18,0.86)'; ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-42, r-10, 84, 22, 11); ctx.fill(); ctx.stroke();
    for (let i=0; i<9; i++) {
      const n = 1-Math.abs(i-4)/4.5;
      const bh = Math.max(3, (3+openAmt*13*n)*(0.7+0.3*Math.sin(t*16+i)));
      ctx.fillStyle = openAmt>0.35?'#ff2a6d':accent;
      ctx.fillRect(-30+i*7.2, r+1-bh/2, 4.2, bh);
    }
    ctx.restore();
    return;
  }

  if (CFG.rig === 'holo-oracle') {
    ctx.shadowColor = accent; ctx.shadowBlur = 24 + energy*26;
    for (let ring=0; ring<3; ring++) {
      ctx.save(); ctx.rotate(t*(0.6+ring*0.35)*(ring%2===0?1:-1));
      ctx.strokeStyle = ring===1?'#ffb800':accent; ctx.globalAlpha = 0.72-ring*0.14; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 0, 74-ring*10, 26+ring*12, ring*0.8, 0, Math.PI*2); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(10,18,36,0.88)'; ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i=0; i<6; i++) { const a=(i*Math.PI)/3-Math.PI/6; const rx=Math.cos(a)*52, ry=Math.sin(a)*56; if(i===0)ctx.moveTo(rx,ry); else ctx.lineTo(rx,ry); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    const eyeRy = blink?2:16;
    ctx.fillStyle = '#040814'; ctx.beginPath(); ctx.ellipse(0, -10, 26, eyeRy, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    if (!blink) {
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(gazeX*1.4, -10+gazeY, 8.5+energy*3, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gazeX*1.4-2.5, -12.5+gazeY, 2.6, 0, Math.PI*2); ctx.fill();
    }
    ctx.strokeStyle = openAmt>0.32?'#ff2a6d':accent; ctx.lineWidth = 2.8; ctx.beginPath();
    for (let x=-28; x<=28; x+=4) { const y=24+Math.sin(x*0.35+t*18)*(2+openAmt*14)*(1-Math.abs(x)/30); if(x===-28)ctx.moveTo(x,y); else ctx.lineTo(x,y); }
    ctx.stroke(); ctx.restore(); return;
  }

  if (CFG.rig === 'pixel-retro') {
    const px=8, ox=-8*px, oy=-8.5*px;
    ctx.shadowColor = accent; ctx.shadowBlur = 20+energy*24;
    ctx.fillStyle='#2d3e2e'; ctx.fillRect(ox+2*px,oy,12*px,4*px); ctx.fillRect(ox+px,oy+3*px,15*px,2*px);
    ctx.fillStyle='#ffb800'; ctx.fillRect(ox+7*px,oy+px,2*px,2*px);
    ctx.fillStyle='#121822'; ctx.fillRect(ox+3*px,oy+5*px,10*px,9*px); ctx.strokeStyle=accent; ctx.lineWidth=2; ctx.strokeRect(ox+3*px,oy+5*px,10*px,9*px);
    ctx.fillStyle=accent; const eh=blink?2:2*px; ctx.fillRect(ox+4.5*px+gazeX*0.4,oy+7.5*px,2.5*px,eh); ctx.fillRect(ox+9*px+gazeX*0.4,oy+7.5*px,2.5*px,eh);
    const mw=Math.round((3.4+wideAmt*2.6-roundAmt*1.4)*px), mh=Math.max(4,Math.round((0.4+openAmt*2.2)*px));
    ctx.fillStyle=openAmt>0.35?'#ff2a6d':accent; ctx.fillRect(-mw/2,oy+11*px,mw,mh);
    ctx.fillStyle='#0c1017'; ctx.fillRect(ox+px,oy+14*px,14*px,3*px); ctx.strokeRect(ox+px,oy+14*px,14*px,3*px);
    ctx.restore(); return;
  }

  // Default: Cyber-Host
  ctx.shadowColor = accent; ctx.shadowBlur = 22 + energy*24;
  ctx.save(); ctx.translate(0, -bobY*0.35);
  ctx.fillStyle='#0d1320'; ctx.strokeStyle=accent+'aa'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(-78,86); ctx.quadraticCurveTo(-68,52,-26,48); ctx.lineTo(26,48); ctx.quadraticCurveTo(68,52,78,86); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle='#ffb800'; ctx.beginPath(); ctx.moveTo(-16,66); ctx.lineTo(0,76); ctx.lineTo(16,66); ctx.stroke();
  ctx.restore();
  ctx.fillStyle='#111827'; ctx.fillRect(-14,34,28,18);
  ctx.fillStyle='#1e293b'; ctx.strokeStyle=accent; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.roundRect(-62,-14,14,34,6); ctx.roundRect(48,-14,14,34,6); ctx.fill(); ctx.stroke();
  const hg=ctx.createLinearGradient(-46,-42,46,42); hg.addColorStop(0,'#172033'); hg.addColorStop(1,'#0b101b');
  ctx.fillStyle=hg; ctx.strokeStyle=accent; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.roundRect(-48,-42,96,84,22); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#2d3e2e'; ctx.strokeStyle='#4b684d'; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.roundRect(-52,-74,104,38,[24,24,6,6]); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#1f2e20'; ctx.beginPath(); ctx.roundRect(-60,-44,126,12,6); ctx.fill();
  ctx.fillStyle='#ffb800'; ctx.fillRect(-10,-64,20,12); ctx.fillStyle='#0b101b'; ctx.fillRect(-4,-60,8,4);
  const browLift = (CFG.emotion==='hyped'||CFG.emotion==='celebrating'?-5:CFG.emotion==='focused'?3:0) - (viseme.emphasis||0)*5;
  ctx.strokeStyle=accent; ctx.lineWidth=3.2; ctx.lineCap='round'; ctx.beginPath();
  ctx.moveTo(-32,-20+browLift); ctx.lineTo(-10,-20+browLift); ctx.moveTo(10,-20+browLift); ctx.lineTo(32,-20+browLift); ctx.stroke();
  const eh = blink?2.5:15;
  for (const ex of [-21,21]) {
    ctx.fillStyle='#050914'; ctx.strokeStyle=accent; ctx.lineWidth=1.8;
    ctx.beginPath(); ctx.roundRect(ex-13,-12+(15-eh)/2,26,eh,6); ctx.fill(); ctx.stroke();
    if (!blink) {
      ctx.fillStyle=accent; ctx.beginPath(); ctx.arc(ex+gazeX,-4.5+gazeY,5.2,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(ex+gazeX-1.8,-6.4+gazeY,1.8,0,Math.PI*2); ctx.fill();
    }
  }
  const mw = 14 + wideAmt*26 - roundAmt*12;
  const mh = Math.max(3.5, 3.5 + openAmt*18);
  if (viseme.shape === 'PP') {
    ctx.strokeStyle=accent; ctx.lineWidth=3.2; ctx.beginPath(); ctx.moveTo(-18,20); ctx.lineTo(18,20); ctx.stroke();
  } else if (roundAmt > 0.55) {
    ctx.fillStyle='#180a16'; ctx.strokeStyle=openAmt>0.3?'#ff2a6d':accent; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.ellipse(0,20,Math.max(8,mw*0.52),Math.max(7,mh*0.72),0,0,Math.PI*2); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle=openAmt>0.25?'#290d1f':'#0a1628'; ctx.strokeStyle=openAmt>0.34?'#ff2a6d':accent; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.roundRect(-mw/2,20-mh/2,mw,mh,Math.min(10,mh/2)); ctx.fill(); ctx.stroke();
    if (openAmt>0.25) { ctx.fillStyle='rgba(240,249,255,0.88)'; ctx.fillRect(-mw*0.34,20-mh/2+1.5,mw*0.68,Math.min(4.2,mh*0.32)); }
  }
  ctx.restore();
}

function renderAt(t) {
  const viseme = sampleViseme(t);
  const energy = viseme.shape === 'SIL' ? 0.14 + 0.05*Math.sin(t*3) : 0.25 + viseme.open*0.62;
  drawStage(t, energy);
  drawAvatar(t, energy, viseme);

  if (!CFG.pipMode) {
    // 64-band reactive spectrum along bottom
    const barW = W / 64;
    for (let i=0; i<64; i++) {
      const env = Math.max(0.08, energy * (1 - i/78) * (0.55 + 0.45*Math.abs(Math.sin(t*9 + i*0.42))));
      const bh = Math.max(4, env * H * 0.2);
      ctx.fillStyle = i<20 ? accent : i<44 ? '#ffb800' : '#ff2a6d';
      ctx.fillRect(i*barW + 2, H - bh - 16, Math.max(2, barW - 4), bh);
    }
    // Broadcast HUD bar
    ctx.fillStyle = 'rgba(5,7,12,0.75)'; ctx.fillRect(24, 20, W-48, 38);
    ctx.strokeStyle = accent + '55'; ctx.lineWidth = 1.4; ctx.strokeRect(24, 20, W-48, 38);
    ctx.fillStyle = accent; ctx.font = 'bold 15px Consolas, monospace';
    ctx.fillText((CFG.label || 'FRAYMUS BROADCAST').slice(0, 62), 38, 44);
    ctx.fillStyle = '#ffb800';
    ctx.fillText('30FPS LIP-SYNC · ' + viseme.shape, W - 210, 44);
  } else {
    ctx.restore(); // close pip circular clip
    // Draw crisp dark hairline + audio-reactive outer studio ring AFTER closing clip (zero green edge bleed!)
    const r = Math.min(W, H) * 0.455;
    ctx.save();
    ctx.beginPath();
    ctx.arc(W/2, H/2, r + 1.5, 0, Math.PI*2);
    ctx.lineWidth = 4.5 + energy * 2.2;
    ctx.strokeStyle = '#070b14';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W/2, H/2, r, 0, Math.PI*2);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.restore();
  }
}

window.__timelines = {
  main: {
    duration: () => CFG.durationSec,
    seek(t) { renderAt(Math.max(0, Number(t) || 0)); }
  }
};
renderAt(0);
</script>
</body>
</html>`;
}

/**
 * Renders a circular Picture-in-Picture (PiP) Avatar Host overlay MP4 synced to exact voice timings.
 * Chromakeyed green exterior (#00ff00) so FFmpeg `colorkey` composites it cleanly over any cinema video!
 */
export async function renderAvatarPipClip(
  mediaDir,
  {
    timings = [],
    durationSec = 8,
    rig = "cyber-host",
    emotion = "neutral",
    portrait_url = "",
    landmarks = null,
    nameplate = null,
    size = 220,
    fps = 30,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(3).toString("hex");
  const visemes = buildVisemeTimeline(timings);

  let portraitDataUrl = "";
  if ((rig === "digital-twin" || rig === "ai-portrait") && portrait_url) {
    const pFile = path.join(mediaDir, path.basename(portrait_url));
    if (fs.existsSync(pFile)) {
      const ext = path.extname(pFile).toLowerCase();
      const mime = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : "image/png";
      portraitDataUrl = `data:${mime};base64,${fs.readFileSync(pFile).toString("base64")}`;
    }
  }

  const html = buildAvatarBroadcastHtml({
    width: size,
    height: size,
    durationSec,
    rig,
    emotion,
    visemes,
    portraitDataUrl,
    landmarks,
    nameplate,
    pipMode: true,
  });
  const htmlPath = path.join(mediaDir, `avatar_pip_${stamp}.html`);
  const mp4Path = path.join(mediaDir, `avatar_pip_${stamp}.mp4`);
  fs.writeFileSync(htmlPath, html, "utf8");

  try {
    await renderHyperFramesToMp4({
      htmlPath,
      outMp4Path: mp4Path,
      width: size,
      height: size,
      fps,
      durationSec,
    });
  } finally {
    try {
      fs.unlinkSync(htmlPath);
    } catch {
      // ignore
    }
  }
  return mp4Path;
}

/**
 * Renders a FULL Broadcast-Grade Avatar MP4 Video:
 *  - Microsoft Neural Voiceover + exact WordBoundary timestamps -> 7-shape Viseme Lip-Sync
 *  - Deterministic 30fps Chrome CDP Avatar Canvas (16:9 / 9:16 / 1:1)
 *  - Optional Fraymus-Band listening-clock groove bed with FFmpeg sidechaincompress ducking
 *  - Optional burned-in Karaoke ASS Captions
 *  - EBU R128 (-14.0 LUFS) Broadcast Mastering
 */
export async function renderAvatarBroadcastMp4(
  db,
  mediaDir,
  {
    title = "FRAYMUS Avatar Broadcast",
    script = "Welcome to FRAYMUS Sovereign Studio. Local avatar animation, listening-clock grooves, and Ed25519 verified cinema.",
    rig = "cyber-host",
    emotion = "neutral",
    stage = "fraymus-portal",
    aspect = "16:9",
    voice = "en-US-AndrewMultilingualNeural",
    caption_style = "gold-karaoke",
    band_lesson = "shuffle", // "shuffle" | "laid-back" | "on-top" | "first" | "none"
    portrait_url = "",
    custom_audio_url = "",
    landmarks = null,
    nameplate = null,
    fps = 30,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(4).toString("hex");
  const dims =
    aspect === "9:16"
      ? { width: 720, height: 1280 }
      : aspect === "1:1"
      ? { width: 720, height: 720 }
      : { width: 1280, height: 720 };

  // 1. Either user's OWN recorded voice (acoustic visemes) OR Microsoft Neural Voiceover
  let speech;
  const customAudioPath = custom_audio_url ? path.join(mediaDir, path.basename(custom_audio_url)) : "";
  if (customAudioPath && fs.existsSync(customAudioPath)) {
    const analysis = extractVisemesFromAudioPath(customAudioPath);
    speech = {
      audio_url: `/api/media-files/${path.basename(customAudioPath)}`,
      audio_path: customAudioPath,
      engine: "real-voice-acoustic-viseme",
      voice: "My Recorded Voice",
      duration_sec: analysis.duration_sec,
      timings: [],
      visemes: analysis.visemes,
      viseme_count: analysis.viseme_count,
    };
  } else {
    speech = synthesizeAvatarSpeech(mediaDir, { text: script, voice });
  }
  const durationSec = Math.max(3, Number((speech.duration_sec + 0.65).toFixed(2)));

  // Inline local portrait image as data URL for digital-twin or ai-portrait rig
  let portraitDataUrl = "";
  if ((rig === "ai-portrait" || rig === "digital-twin") && portrait_url) {
    const pFile = path.join(mediaDir, path.basename(portrait_url));
    if (fs.existsSync(pFile)) {
      const ext = path.extname(pFile).toLowerCase();
      const mime = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : "image/png";
      portraitDataUrl = `data:${mime};base64,${fs.readFileSync(pFile).toString("base64")}`;
    }
  }

  // 2. Render deterministic 30fps Avatar Broadcast Video via Chrome CDP
  const html = buildAvatarBroadcastHtml({
    width: dims.width,
    height: dims.height,
    durationSec,
    rig,
    emotion,
    stage,
    label: `LOOSESCREW // ${String(title || "AVATAR BROADCAST").toUpperCase()}`,
    visemes: speech.visemes,
    portraitDataUrl,
    landmarks,
    nameplate,
    pipMode: false,
  });
  const htmlPath = path.join(mediaDir, `avatar_cast_${stamp}.html`);
  const silentMp4Path = path.join(mediaDir, `avatar_silent_${stamp}.mp4`);
  fs.writeFileSync(htmlPath, html, "utf8");

  await renderHyperFramesToMp4({
    htmlPath,
    outMp4Path: silentMp4Path,
    width: dims.width,
    height: dims.height,
    fps,
    durationSec,
  });

  // 3. Optional Fraymus-Band Listening-Clock Groove Bed
  let bandWavPath = "";
  let bandUrl = "";
  if (band_lesson && band_lesson !== "none") {
    const barsNeeded = Math.max(4, Math.min(16, Math.ceil((durationSec / 2.2) + 1)));
    const jam = jamFraymusBand(mediaDir, { lessonId: band_lesson, bars: barsNeeded });
    bandWavPath = jam.wav_path;
    bandUrl = jam.wav_url;
  }

  // 4. Optional Karaoke ASS Captions
  const assText = buildKaraokeAssCaptions(speech.timings, {
    width: dims.width,
    height: dims.height,
    wordsPerChunk: aspect === "16:9" ? 4 : 3,
    style: caption_style || "gold-karaoke",
  });
  let assPath = "";
  if (assText) {
    assPath = path.join(mediaDir, `avatar_cap_${stamp}.ass`);
    fs.writeFileSync(assPath, assText, "utf8");
  }

  // 5. Final Broadcast Mastering: Optional Captions + Sidechain-Ducked Groove Bed + -14 LUFS
  const finalFile = `avatar_broadcast_${stamp}.mp4`;
  const finalPath = path.join(mediaDir, finalFile);

  const vFilter = assPath
    ? `[0:v]ass='${escapeFfmpegSubPath(assPath)}',format=yuv420p[vout]`
    : `[0:v]format=yuv420p[vout]`;

  let aFilter = "";
  const inputs = ["-i", silentMp4Path, "-i", speech.audio_path];
  if (bandWavPath && fs.existsSync(bandWavPath)) {
    inputs.push("-i", bandWavPath);
    aFilter = [
      `[1:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[vo_main][vo_sc]`,
      `[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.28,afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(1, durationSec - 0.9).toFixed(2)}:d=0.9[mus]`,
      `[mus][vo_sc]sidechaincompress=threshold=0.03:ratio=5:attack=35:release=280:makeup=1[mus_ducked]`,
      `[vo_main][mus_ducked]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
    ].join(";");
  } else {
    aFilter = `[1:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`;
  }

  execFileSync(
    "ffmpeg",
    [
      "-y",
      ...inputs,
      "-filter_complex",
      `${vFilter};${aFilter}`,
      "-map",
      "[vout]",
      "-map",
      "[aout]",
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
      durationSec.toFixed(2),
      finalPath,
    ],
    { stdio: "pipe", timeout: 120_000 }
  );

  // Clean up scratch artifacts
  for (const tmp of [htmlPath, silentMp4Path, assPath].filter(Boolean)) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // ignore
    }
  }

  const probe = ffprobeVideo(finalPath);
  const ebur128 = measureEbuR128(finalPath);

  if (db) {
    db.createBusEvent({
      event_type: "studio.avatar.rendered",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Rendered 30fps Avatar Broadcast MP4 (${rig} · ${emotion} · ${stage} · ${dims.width}x${dims.height} · ${ebur128.integrated_lufs ?? -14} LUFS).`,
    });
  }

  return {
    video_url: `/api/media-files/${finalFile}`,
    audio_url: speech.audio_url,
    band_url: bandUrl,
    rig,
    emotion,
    stage,
    aspect,
    width: dims.width,
    height: dims.height,
    fps,
    duration_sec: Number(probe.format?.duration || durationSec),
    bytes: Number(probe.format?.size || 0),
    viseme_count: speech.viseme_count,
    ebur128,
  };
}
/**
 * TRUE LOCAL GPU NEURAL TALKING-HEAD DIGITAL TWIN (v3.0.0)
 * Feeds the user's ACTUAL face photo (or stylized digital twin) into local RTX 5070 Wan 2.2 TI2V 5B I2V,
 * generating photorealistic talking-head motion (speaking lips, blinking eyes, authentic head gestures),
 * ping-pong-fitting seamlessly to the Microsoft Neural Voiceover duration, burning gold karaoke captions,
 * mixing optional sidechain-ducked Fraymus-Band groove bed, and mastering to -14.0 LUFS H.264 MP4!
 */
export async function renderWan22TalkingTwinMp4(
  db,
  mediaDir,
  {
    source_url = "",
    title = "Vaughn Scott · Digital Twin",
    script = "Welcome to FRAYMUS Sovereign Studio. This is my local digital twin running directly on my own RTX GPU with zero cloud rent.",
    voice = "en-US-AndrewMultilingualNeural",
    aspect = "9:16",
    caption_style = "gold-karaoke",
    band_lesson = "shuffle",
    motion_prompt = "",
    custom_audio_url = "",
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const srcPath = source_url ? path.join(mediaDir, path.basename(source_url)) : "";
  if (!srcPath || !fs.existsSync(srcPath)) {
    throw new Error("Select or upload a real face photo before rendering a Wan 2.2 Neural Talking Twin");
  }

  const comfy = await probeComfyUI();
  if (!comfy.online || !comfy.hasWan22) {
    throw new Error("Local ComfyUI with Wan 2.2 TI2V 5B is required for Neural Talking Twin video");
  }

  const stamp = crypto.randomBytes(4).toString("hex");
  const isVert = aspect === "9:16";
  const dims = isVert
    ? { wanW: 480, wanH: 832, outW: 720, outH: 1280 }
    : aspect === "1:1"
    ? { wanW: 640, wanH: 640, outW: 720, outH: 720 }
    : { wanW: 832, wanH: 480, outW: 1280, outH: 720 };

  // 1. Either user's OWN recorded voice OR Microsoft Neural Voiceover
  let speech;
  const customAudioPath = custom_audio_url ? path.join(mediaDir, path.basename(custom_audio_url)) : "";
  if (customAudioPath && fs.existsSync(customAudioPath)) {
    const analysis = extractVisemesFromAudioPath(customAudioPath);
    speech = {
      audio_url: `/api/media-files/${path.basename(customAudioPath)}`,
      audio_path: customAudioPath,
      engine: "real-voice-acoustic-viseme",
      voice: "My Recorded Voice",
      duration_sec: analysis.duration_sec,
      timings: [],
      visemes: analysis.visemes,
      viseme_count: analysis.viseme_count,
    };
  } else {
    speech = synthesizeAvatarSpeech(mediaDir, { text: script, voice });
  }
  const durationSec = Math.max(3, Number((speech.duration_sec + 0.65).toFixed(2)));

  // 2. Prepare clean aspect-matched portrait start image for Wan 2.2 I2V
  const preparedImg = path.join(mediaDir, `twin_prep_${stamp}.png`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcPath,
      "-vf",
      `scale=${dims.wanW}:${dims.wanH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${dims.wanW}:${dims.wanH}:(iw-${dims.wanW})/2:(ih-${dims.wanH})*0.28`,
      "-frames:v",
      "1",
      preparedImg,
    ],
    { stdio: "pipe", timeout: 20_000 }
  );

  // 3. Generate authentic 24fps Wan 2.2 TI2V 5B neural talking-head clip (73 frames = ~3.0s smooth loopable anchor)
  const wanRawPath = path.join(mediaDir, `twin_wan_raw_${stamp}.mp4`);
  const talkingPrompt =
    String(motion_prompt || "").trim() ||
    "natural photorealistic talking head portrait of the exact same man speaking warmly and confidently directly to camera, subtle realistic mouth movement as he speaks, natural blinking eyes, gentle authentic head nods and breathing, locked studio camera, crisp sharp focus preserving exact facial identity, hat, eyewear, and beard, 24fps cinema";

  await generateWan22Video({
    prompt: talkingPrompt,
    negativePrompt:
      "morphed face, identity change, distorted mouth, extra teeth, blurry, melting skin, camera shake, panning away, watermark, text, glitch, artifacts",
    startImagePath: preparedImg,
    width: dims.wanW,
    height: dims.wanH,
    length: 73,
    fps: 24,
    steps: 20,
    cfg: 5.0,
    outPath: wanRawPath,
  });

  // 4. Optional Fraymus-Band groove bed
  let bandWavPath = "";
  let bandUrl = "";
  if (band_lesson && band_lesson !== "none") {
    const barsNeeded = Math.max(4, Math.min(16, Math.ceil(durationSec / 2.2 + 1)));
    const jam = jamFraymusBand(mediaDir, { lessonId: band_lesson, bars: barsNeeded });
    bandWavPath = jam.wav_path;
    bandUrl = jam.wav_url;
  }

  // 5. Gold Word-Synced Karaoke ASS Captions
  const assText = buildKaraokeAssCaptions(speech.timings, {
    width: dims.outW,
    height: dims.outH,
    wordsPerChunk: isVert ? 3 : 4,
    style: caption_style || "gold-karaoke",
  });
  let assPath = "";
  if (assText) {
    assPath = path.join(mediaDir, `twin_cap_${stamp}.ass`);
    fs.writeFileSync(assPath, assText, "utf8");
  }

  // 6. Seamless forward+reverse ping-pong loop -> crisp upscale -> ASS captions -> sidechain-ducked -14 LUFS master!
  const finalFile = `digital_twin_wan22_${stamp}.mp4`;
  const finalPath = path.join(mediaDir, finalFile);

  const vChain = [
    `[0:v]split=2[vfwd][vrev0]`,
    `[vrev0]reverse[vrev]`,
    `[vfwd][vrev]concat=n=2:v=1:a=0,loop=loop=-1:size=300:start=0,scale=${dims.outW}:${dims.outH}:flags=lanczos,fps=24,eq=contrast=1.04:saturation=1.06,vignette=PI/7${
      assPath ? `,ass='${escapeFfmpegSubPath(assPath)}'` : ""
    },format=yuv420p[vout]`,
  ].join(";");

  const inputs = ["-i", wanRawPath, "-i", speech.audio_path];
  let aChain = "";
  if (bandWavPath && fs.existsSync(bandWavPath)) {
    inputs.push("-i", bandWavPath);
    aChain = [
      `[1:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[vo_main][vo_sc]`,
      `[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.26,afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(1, durationSec - 0.9).toFixed(2)}:d=0.9[mus]`,
      `[mus][vo_sc]sidechaincompress=threshold=0.03:ratio=5:attack=35:release=280:makeup=1[mus_ducked]`,
      `[vo_main][mus_ducked]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
    ].join(";");
  } else {
    aChain = `[1:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`;
  }

  execFileSync(
    "ffmpeg",
    [
      "-y",
      ...inputs,
      "-filter_complex",
      `${vChain};${aChain}`,
      "-map",
      "[vout]",
      "-map",
      "[aout]",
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
      durationSec.toFixed(2),
      finalPath,
    ],
    { stdio: "pipe", timeout: 120_000 }
  );

  for (const tmp of [preparedImg, wanRawPath, assPath].filter(Boolean)) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // ignore
    }
  }

  const probe = ffprobeVideo(finalPath);
  const ebur128 = measureEbuR128(finalPath);

  if (db) {
    db.createBusEvent({
      event_type: "studio.twin.wan22.rendered",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Rendered RTX Wan 2.2 Neural Talking-Head Twin "${title}" (${dims.outW}x${dims.outH} · ${ebur128.integrated_lufs ?? -14} LUFS).`,
    });
  }

  return {
    video_url: `/api/media-files/${finalFile}`,
    audio_url: speech.audio_url,
    band_url: bandUrl,
    engine: "wan2.2_ti2v_5B_fp16",
    aspect,
    width: dims.outW,
    height: dims.outH,
    fps: 24,
    duration_sec: Number(probe.format?.duration || durationSec),
    bytes: Number(probe.format?.size || 0),
    viseme_count: speech.viseme_count,
    ebur128,
  };
}

/**
 * Compiles word-level speech timings ([{ word, start, end }]) into contiguous speaking spans
 * and an FFmpeg `enable` expression so a Dual-State Neural Twin switches cleanly between
 * Active Talking (speech spans) and Calm Idle/Blink (pauses, intro, outro)! (v4.6.0)
 */
export function buildSpeechActivityExpression(
  timings = [],
  { padSec = 0.12, bridgeGapSec = 0.28, durationSec = 0 } = {}
) {
  const raw = (Array.isArray(timings) ? timings : [])
    .map((w) => ({
      start: Math.max(0, (Number(w?.start) || 0) - padSec),
      end: Math.max(0.05, (Number(w?.end) || 0) + padSec),
    }))
    .filter((s) => s.end > s.start)
    .sort((a, b) => a.start - b.start);

  const merged = [];
  for (const s of raw) {
    const prev = merged[merged.length - 1];
    if (prev && s.start <= prev.end + bridgeGapSec) {
      prev.end = Math.max(prev.end, s.end);
    } else {
      merged.push({ ...s });
    }
  }

  // Cap to max 24 spans for crisp FFmpeg expression size
  const spans = merged.slice(0, 24).map((s) => ({
    start: Number(s.start.toFixed(2)),
    end: Number(s.end.toFixed(2)),
  }));
  const speakingSec = Number(spans.reduce((acc, s) => acc + (s.end - s.start), 0).toFixed(2));
  const totalSec = Math.max(speakingSec, Number(durationSec) || 0);
  const idleSec = Number(Math.max(0, totalSec - speakingSec).toFixed(2));
  const expr =
    spans.length > 0
      ? spans.map((s) => `between(t,${s.start.toFixed(2)},${s.end.toFixed(2)})`).join("+")
      : "gte(t,0)";

  return { spans, span_count: spans.length, speaking_sec: speakingSec, idle_sec: idleSec, expr };
}

/**
 * Generates (and caches per Digital Twin in SQLite) seamless 6-second forward+reverse boomerang
 * neural motion loops using local RTX 5070 Wan 2.2 TI2V 5B!
 * Supports state: "talking" (active speech), "idle" (closed-mouth calm blink/listening), or "both"! (v4.5.0 - v4.6.0)
 */
export async function generateTwinNeuralLoopCore(
  db,
  mediaDir,
  { twin_id = "", state = "talking", motion_prompt = "", force_regenerate = false, offline_only = false } = {}
) {
  if (state === "both") {
    const talkingRes = await generateTwinNeuralLoopCore(db, mediaDir, {
      twin_id,
      state: "talking",
      motion_prompt,
      force_regenerate,
      offline_only,
    });
    const idleRes = await generateTwinNeuralLoopCore(db, mediaDir, {
      twin_id: talkingRes.twin.id,
      state: "idle",
      motion_prompt: "",
      force_regenerate,
      offline_only,
    });
    return {
      twin: idleRes.twin,
      items: idleRes.items,
      state: "both",
      neural_loop_url: talkingRes.neural_loop_url,
      neural_loop_path: talkingRes.neural_loop_path,
      neural_idle_url: idleRes.neural_idle_url,
      neural_idle_path: idleRes.neural_idle_path,
      provider: talkingRes.provider,
      cached: Boolean(talkingRes.cached && idleRes.cached),
    };
  }

  const isIdle = state === "idle";
  const urlField = isIdle ? "neural_idle_url" : "neural_loop_url";
  const provField = isIdle ? "neural_idle_provider" : "neural_loop_provider";
  const tsField = isIdle ? "neural_idle_updated_at" : "neural_loop_updated_at";

  fs.mkdirSync(mediaDir, { recursive: true });
  const twins = listDigitalTwins(db, mediaDir);
  const twin = (twin_id ? twins.find((t) => t.id === twin_id) : twins[0]) || null;
  if (!twin) {
    const err = new Error(`Digital Twin "${twin_id || "default"}" not found`);
    err.status = 404;
    throw err;
  }

  // Return cached loop instantaneously if already generated and still on disk
  if (!force_regenerate && twin[urlField]) {
    const cachedPath = path.join(mediaDir, path.basename(twin[urlField]));
    if (fs.existsSync(cachedPath) && fs.statSync(cachedPath).size > 2000) {
      return {
        twin,
        items: twins,
        state: isIdle ? "idle" : "talking",
        neural_loop_url: twin.neural_loop_url || "",
        neural_idle_url: twin.neural_idle_url || "",
        [urlField]: twin[urlField],
        [isIdle ? "neural_idle_path" : "neural_loop_path"]: cachedPath,
        provider: twin[provField] || "cached",
        cached: true,
      };
    }
  }

  const srcPath = twin.image_url ? path.join(mediaDir, path.basename(twin.image_url)) : "";
  if (!srcPath || !fs.existsSync(srcPath)) {
    const err = new Error("Digital Twin portrait image file is missing on disk");
    err.status = 404;
    throw err;
  }

  const stamp = crypto.randomBytes(4).toString("hex");
  const lm = { ...DEFAULT_FACE_LANDMARKS, ...(twin.landmarks || {}) };
  const prepImg = path.join(mediaDir, `twin_nloop_prep_${stamp}.png`);
  const rawClip = path.join(mediaDir, `twin_nloop_raw_${stamp}.mp4`);
  const finalFile = `twin_neural_${isIdle ? "idle" : "loop"}_${twin.id}_${stamp}.mp4`;
  const finalPath = path.join(mediaDir, finalFile);

  // 1. Face-centered 640x640 square crop anchored on (faceCenterX, faceCenterY)
  let iw = 768;
  let ih = 960;
  try {
    const dimOut = execFileSync(
      "ffprobe",
      ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", srcPath],
      { encoding: "utf8" }
    ).trim();
    const parts = dimOut.split(",").map(Number);
    if (parts[0] > 0 && parts[1] > 0) {
      iw = parts[0];
      ih = parts[1];
    }
  } catch {
    // keep default dims
  }
  const faceCx = Math.round((lm.faceCenterX ?? lm.mouthX ?? 0.535) * iw);
  const faceCy = Math.round((lm.faceCenterY ?? 0.565) * ih);
  const cropSpan = Math.round(Math.min(iw, ih) * 0.88);
  const cropX = Math.max(0, Math.min(iw - cropSpan, Math.round(faceCx - cropSpan * 0.5)));
  const cropY = Math.max(0, Math.min(ih - cropSpan, Math.round(faceCy - cropSpan * 0.5)));

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcPath,
      "-vf",
      `crop=${cropSpan}:${cropSpan}:${cropX}:${cropY},scale=640:640:flags=lanczos`,
      "-frames:v",
      "1",
      prepImg,
    ],
    { stdio: "pipe", timeout: 20_000 }
  );

  let provider = isIdle ? "offline-idle-portrait" : "offline-animated-portrait";
  const comfy =
    !offline_only && process.env.NODE_ENV !== "test" && process.env.FRAYMUS_OFFLINE_MEDIA !== "1"
      ? await probeComfyUI()
      : { online: false, hasWan22: false };

  try {
    if (comfy.online && comfy.hasWan22) {
      const twinDesc = String(twin.description || twin.visual_prompt || twin.name || "the exact subject shown in the reference portrait").trim();
      const styleDesc = String(twin.style_name || twin.style || "exact visual art style, lighting, and background of the reference portrait").trim();
      const defaultPrompt = isIdle
        ? `calm listening portrait of ${twinDesc}, preserving exact facial identity, wardrobe, and accessories from the reference image, mouth gently closed in a relaxed confident expression, natural subtle eye blinking, slow gentle breathing shoulders and tiny attentive head micro-nods, locked studio camera, preserving ${styleDesc}, sharp focus, 24fps`
        : `smooth animated talking-head portrait of ${twinDesc}, preserving exact facial identity, wardrobe, and accessories from the reference image, speaking warmly and naturally directly to camera, subtle realistic mouth movement and jaw articulation while talking, natural eye blinking, gentle expressive head nods and breathing shoulders, locked studio camera, preserving ${styleDesc}, sharp focus, 24fps`;
      const prompt = String(motion_prompt || "").trim() || defaultPrompt;
      await generateWan22Video({
        prompt,
        negativePrompt: isIdle
          ? "open mouth, talking, shouting, morphed face, identity change, blurry, melting skin, camera pan, zoom out, watermark, text, glitch"
          : "morphed face, identity change, distorted mouth, extra teeth, blurry, melting skin, camera pan, zoom out, watermark, text, glitch, artifacts",
        startImagePath: prepImg,
        width: 640,
        height: 640,
        length: 73,
        fps: 24,
        steps: 20,
        cfg: 5.0,
        outPath: rawClip,
      });
      provider = "comfyui-wan22-ti2v-5b";
    } else {
      // Deterministic offline animated motion loop for unit/E2E tests or GPU-offline machines
      const cropExpr = isIdle
        ? "scale=660:660,crop=640:640:'10+sin(t*1.4)*3':'10+cos(t*1.2)*2',fps=24,format=yuv420p"
        : "scale=680:680,crop=640:640:'20+sin(t*3)*8':'20+cos(t*2.4)*6',fps=24,format=yuv420p";
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loop",
          "1",
          "-t",
          "2",
          "-i",
          prepImg,
          "-vf",
          cropExpr,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-crf",
          "20",
          "-pix_fmt",
          "yuv420p",
          rawClip,
        ],
        { stdio: "pipe", timeout: 25_000 }
      );
    }

    // 2. Build seamless forward + reverse boomerang MP4 (zero jump cuts when looped over long videos!)
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        rawClip,
        "-filter_complex",
        "[0:v]split=2[f][r0];[r0]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[r];[f][r]concat=n=2:v=1:a=0,fps=30,format=yuv420p[out]",
        "-map",
        "[out]",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        finalPath,
      ],
      { stdio: "pipe", timeout: 60_000 }
    );
  } finally {
    for (const tmp of [prepImg, rawClip]) {
      try {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      } catch {
        // ignore
      }
    }
  }

  const loopUrl = `/api/media-files/${finalFile}`;
  const updatedTwin = {
    ...twin,
    [urlField]: loopUrl,
    [provField]: provider,
    [tsField]: new Date().toISOString(),
  };
  const nextList = twins.map((t) => (t.id === twin.id ? updatedTwin : t));
  if (db?.setSettings) {
    db.setSettings({ digital_twins_json: JSON.stringify(nextList) });
  }

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.twin.neural_loop_ready",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Cached seamless neural ${isIdle ? "idle/blink" : "talking"} loop for "${twin.name}" (${provider}) -> ${loopUrl}.`,
    });
  }

  return {
    twin: updatedTwin,
    items: nextList,
    state: isIdle ? "idle" : "talking",
    neural_loop_url: updatedTwin.neural_loop_url || "",
    neural_idle_url: updatedTwin.neural_idle_url || "",
    [urlField]: loopUrl,
    [isIdle ? "neural_idle_path" : "neural_loop_path"]: finalPath,
    provider,
    cached: false,
  };
}

/**
 * Generates 1-frame anti-aliased circular alpha mask + Idle (cyan) & Speaking (gold halo) broadcast ring PNGs (~40ms)
 * for pure-RGBA FFmpeg `alphamerge` PiP compositing (zero green screen, zero halo!). (v4.5.0 - v4.6.0)
 */
export function buildCircularAlphaPipAssets(
  mediaDir,
  { size = 240, accentRgb = [0, 243, 255], activeRgb = [255, 184, 0] } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const s = Math.max(120, Math.min(480, Math.round(size / 2) * 2));
  const c = (s / 2).toFixed(1);
  const r = s * 0.455;
  const stamp = crypto.randomBytes(3).toString("hex");
  const maskPath = path.join(mediaDir, `pip_alpha_mask_${stamp}.png`);
  const ringPath = path.join(mediaDir, `pip_alpha_ring_${stamp}.png`);
  const activeRingPath = path.join(mediaDir, `pip_alpha_active_${stamp}.png`);
  const [ar, ag, ab] = accentRgb;
  const [sr, sg, sb] = activeRgb;

  // 1. Smooth anti-aliased circular grayscale alpha mask
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=black:s=${s}x${s}:d=0.1`,
      "-vf",
      `format=gray,geq=lum='clip(255*(${(r - 1.5).toFixed(1)}-hypot(X-${c},Y-${c}))/1.8,0,255)'`,
      "-frames:v",
      "1",
      maskPath,
    ],
    { stdio: "pipe", timeout: 15_000 }
  );

  // 2. Calm Idle/Listening Ring: crisp dark obsidian outer hairline + cyan inner studio ring (RGBA)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=black@0.0:s=${s}x${s}:d=0.1`,
      "-vf",
      `format=rgba,geq=r='if(gt(hypot(X-${c},Y-${c}),${(r - 4.4).toFixed(1)})*lte(hypot(X-${c},Y-${c}),${(r - 1.2).toFixed(1)}),${ar},7)':g='if(gt(hypot(X-${c},Y-${c}),${(r - 4.4).toFixed(1)})*lte(hypot(X-${c},Y-${c}),${(r - 1.2).toFixed(1)}),${ag},11)':b='if(gt(hypot(X-${c},Y-${c}),${(r - 4.4).toFixed(1)})*lte(hypot(X-${c},Y-${c}),${(r - 1.2).toFixed(1)}),${ab},20)':a='if(gt(hypot(X-${c},Y-${c}),${(r - 4.8).toFixed(1)})*lte(hypot(X-${c},Y-${c}),${(r + 0.8).toFixed(1)}),255,0)'`,
      "-frames:v",
      "1",
      ringPath,
    ],
    { stdio: "pipe", timeout: 15_000 }
  );

  // 3. Active Speaking Halo Ring: luminous gold/amber rim + soft outer glow aura (RGBA, toggled on speech!)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=black@0.0:s=${s}x${s}:d=0.1`,
      "-vf",
      `format=rgba,geq=r='${sr}':g='${sg}':b='${sb}':a='if(gt(hypot(X-${c},Y-${c}),${(r - 5.2).toFixed(1)})*lte(hypot(X-${c},Y-${c}),${(r - 0.6).toFixed(1)}),255,if(gt(hypot(X-${c},Y-${c}),${(r - 0.6).toFixed(1)})*lte(hypot(X-${c},Y-${c}),${(r + 5.5).toFixed(1)}),clip(185*(1-(hypot(X-${c},Y-${c})-${(r - 0.6).toFixed(1)})/6.1),0,185),0))'`,
      "-frames:v",
      "1",
      activeRingPath,
    ],
    { stdio: "pipe", timeout: 15_000 }
  );

  return { size: s, maskPath, ringPath, activeRingPath };
}

/**
 * Composites a cached RTX Wan 2.2 Neural Moving Digital Twin in a pure-RGBA circular corner PiP
 * directly onto ANY mastered MP4 (used by Autonomous Film Director v4.6!).
 */
export async function overlayNeuralTwinPipOnVideoCore(
  db,
  mediaDir,
  { source_video_url = "", twin_id = "", position = "bottom-right", offline_only = false } = {}
) {
  const srcFile = source_video_url ? path.basename(String(source_video_url)) : "";
  const srcPath = srcFile ? path.join(mediaDir, srcFile) : "";
  if (!srcPath || !fs.existsSync(srcPath)) {
    throw new Error("Source video not found for Neural Twin PiP overlay");
  }
  const nRes = await generateTwinNeuralLoopCore(db, mediaDir, { twin_id, state: "talking", offline_only });
  const loopPath = nRes.neural_loop_path;
  const vProbe = ffprobeVideo(srcPath);
  const vDur = Math.max(1, Number(vProbe?.format?.duration) || 4);
  const vStream = (vProbe?.streams || []).find((s) => s.codec_type === "video") || {};
  const outW = Number(vStream.width) || 1280;
  const outH = Number(vStream.height) || 720;
  const nProbe = ffprobeVideo(loopPath);
  const nDur = Math.max(0.5, Number(nProbe?.format?.duration) || 4);
  const loops = Math.min(25, Math.ceil(vDur / nDur));

  const pipSize = Math.max(160, Math.min(240, Math.round(Math.min(outW, outH) * 0.28)));
  const assets = buildCircularAlphaPipAssets(mediaDir, { size: pipSize });
  const stamp = crypto.randomBytes(4).toString("hex");
  const outFile = `neural_pip_${stamp}.mp4`;
  const outPath = path.join(mediaDir, outFile);
  const padX = Math.round(outW * 0.035);
  const padY = Math.round(outH * 0.045);
  const ovX = position === "bottom-left" ? `${padX}` : `main_w-overlay_w-${padX}`;
  const ovY = `main_h-overlay_h-${padY}`;

  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        srcPath,
        "-stream_loop",
        String(loops),
        "-i",
        loopPath,
        "-loop",
        "1",
        "-t",
        vDur.toFixed(2),
        "-i",
        assets.maskPath,
        "-loop",
        "1",
        "-t",
        vDur.toFixed(2),
        "-i",
        assets.ringPath,
        "-filter_complex",
        `[1:v]fps=30,scale=${assets.size}:${assets.size}:force_original_aspect_ratio=increase,crop=${assets.size}:${assets.size},format=rgba[sq];[2:v]format=gray[m];[sq][m]alphamerge[cut];[cut][3:v]overlay=0:0:shortest=1[pip];[0:v][pip]overlay=${ovX}:${ovY}:shortest=1,format=yuv420p[out]`,
        "-map",
        "[out]",
        "-map",
        "0:a?",
        "-t",
        vDur.toFixed(2),
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
        outPath,
      ],
      { stdio: "pipe", timeout: 90_000 }
    );
  } finally {
    for (const tmp of [assets.maskPath, assets.ringPath, assets.activeRingPath]) {
      try {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
      } catch {
        // ignore
      }
    }
  }

  return {
    video_url: `/api/media-files/${outFile}`,
    twin_id: nRes.twin.id,
    twin_name: nRes.twin.name,
    provider: nRes.provider,
  };
}


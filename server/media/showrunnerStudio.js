// Sovereign Showrunner, Master Style DNA, Green-Screen Moving-Video Avatar & Anti-AI Broadcast Finish Engine (v3.8.0)
// Abstracts Dan Kieft's (@Dankieft) remaining channel breakthroughs 100% FREE & LOCAL:
//   1. Master Style DNA Vault & Synthesizer (ZRUpbbZF0_A + GOR4Fn0GGes): reusable show-wide linework, lighting, exclusions & picture finish
//   2. Pure #00FF00 Green-Screen Real-Face Digital Twin + Moving Video Backdrop Compositor (s2HM4W1QCTw Ch. 6: chromakey + despill over any MP4!)
//   3. Multi-Character Dialogue Showrunner (ZRUpbbZF0_A): per-speaker voice locking (Neural + Robot DSP), auto multi-angle cuts,
//      silenceremove tight sitcom pacing, 3-second tail continuity clip extraction & -14 LUFS mastering
//   4. Anti-AI Broadcast Picture Finish Filters + Beat-Synced Cut Grid Helpers

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { invokeStructuredLLM, resolveSlotProviderConfig } from "../llm.js";
import { listDigitalTwins, renderAvatarPipClip } from "./avatarEngine.js";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { buildKaraokeAssCaptions, synthesizeNeuralVoiceover } from "./voiceover.js";

export const BROADCAST_FINISH_FILTERS = [
  {
    id: "none",
    name: "Clean Digital (No Finish)",
    ffmpeg: "",
    summary: "Direct crisp digital pass-through without film softness or grain.",
  },
  {
    id: "35mm-kodak-halation",
    name: "35mm Kodak Halation & Grain",
    ffmpeg: "eq=contrast=1.06:saturation=1.07:gamma_r=1.03,unsharp=3:3:-0.32:3:3:0.0,noise=alls=6:allf=t+u,vignette=PI/6",
    summary: "Subtle optical softness, warm Kodak halation tint, and organic 35mm fine grain to kill plastic AI sheen.",
  },
  {
    id: "90s-broadcast-cartoon",
    name: "90s Broadcast Sitcom Finish",
    ffmpeg: "eq=contrast=1.03:saturation=1.08:brightness=0.01,unsharp=5:5:-0.42:5:5:0.0,noise=alls=4:allf=t+u",
    summary: "Intentional broadcast softness, gentle contrast, and subtle low-luminance grain (Dan Kieft Cartoon Show finish).",
  },
  {
    id: "gta-sunset-hdr",
    name: "Vice Sunset HDR Trailer Grade",
    ffmpeg: "eq=contrast=1.10:saturation=1.18:gamma_r=1.06:gamma_b=0.96,noise=alls=4:allf=t+u,vignette=PI/5.5",
    summary: "Golden-hour sunset warmth, saturated neon reflections, and punchy theatrical trailer contrast.",
  },
  {
    id: "neo-noir-anamorphic",
    name: "Neo-Noir Anamorphic Film",
    ffmpeg: "eq=contrast=1.12:saturation=1.06:gamma_b=1.04,unsharp=3:3:-0.25:3:3:0.0,noise=alls=7:allf=t+u,vignette=PI/5",
    summary: "Deep cyan shadows, moody highlights, and gritty 35mm night texture.",
  },
];

export const STYLE_DNA_PRESETS = [
  {
    id: "broadcast-2d-sitcom",
    name: "2D Broadcast Animated Sitcom",
    checkpoint: "animagine-xl-4.0-opt.safetensors",
    finish_id: "90s-broadcast-cartoon",
    drawing_treatment:
      "masterpiece, best quality, anime screencap, single continuous 2D animated television comedy scene, bold clean ink outlines, flat cel-shaded colors, expressive animated face, hand-painted cozy interior background",
    palette_lighting:
      "warm inviting amber lamp lighting, rich cozy room palette, crisp foreground-to-background separation",
    camera_grammar:
      "eye-level 16:9 widescreen television show frame, medium shot of one main scene",
    exclusions:
      "character sheet, reference sheet, multiple views, turnaround, grid, collage, sprites, outfit catalog, comic panels, split screen, 4koma, realistic 3d, photographic skin, text, watermark, speech bubbles, lowres, worst quality",
  },
  {
    id: "vice-sunset-gta",
    name: "Vice Sunset Action Trailer",
    checkpoint: "sd_xl_base_1.0.safetensors",
    finish_id: "gta-sunset-hdr",
    drawing_treatment:
      "Hyper-detailed next-gen open-world action cinematic keyframe, stylized photorealism with dramatic silhouette clarity, glossy automotive reflections and realistic fabrics",
    palette_lighting:
      "Tropical golden-hour sunset sky melting from warm amber into violet-magenta dusk, neon cyan reflections on coastal asphalt and chrome",
    camera_grammar:
      "Dynamic low-angle hero tracking shots, sweeping helicopter aerials, rapid beat-synced montage cuts",
    exclusions:
      "no dull flat grey lighting, no cartoon outlines, no UI HUD overlays, no text, no watermark",
  },
  {
    id: "90s-hand-painted-anime",
    name: "90s Hand-Painted OVA Anime",
    checkpoint: "animagine-xl-4.0-opt.safetensors",
    finish_id: "35mm-kodak-halation",
    drawing_treatment:
      "Classic 1990s hand-inked cel anime film still, crisp expressive character linework, detailed gouache architectural backgrounds, subtle celluloid glow",
    palette_lighting:
      "Deep twilight indigo shadows balanced against warm tungsten interior lamps and glowing CRT cyan screens",
    camera_grammar:
      "Dramatic 35mm anime film framing, expressive close-ups, slow atmospheric camera pushes",
    exclusions:
      "no 3D CGI plastic sheen, no modern generic airbrushed look, no text, no subtitles, no watermark",
  },
  {
    id: "pixar-craft-3d",
    name: "Stylized 3D Feature Animation",
    checkpoint: "sd_xl_base_1.0.safetensors",
    finish_id: "35mm-kodak-halation",
    drawing_treatment:
      "High-craft stylized 3D animated cinema film still, tactile cloth and brushed metal shaders, soft subsurface skin scattering, charming expressive character proportions",
    palette_lighting:
      "Warm storybook key light with crisp cool rim bounce and floating atmospheric dust motes",
    camera_grammar:
      "50mm cinematic animated feature depth-of-field, clean 3-point staging, expressive character acting",
    exclusions:
      "no uncanny valley realism, no flat clay viewport blocks, no text, no watermark",
  },
  {
    id: "a24-35mm-doc",
    name: "A24 35mm Live-Action Cinema",
    checkpoint: "sd_xl_base_1.0.safetensors",
    finish_id: "35mm-kodak-halation",
    drawing_treatment:
      "Authentic live-action 35mm cinema still, real human skin pores, matte tailored fabrics, genuine tungsten practical lamps, natural imperfect lens character",
    palette_lighting:
      "Rich dark walnut shadows, warm practical tungsten key light, subtle cool window fill, Kodak Portra 400 tonal roll-off",
    camera_grammar:
      "Handheld eye-level documentary framing, 35mm wide masters cut into intimate 85mm close-ups",
    exclusions:
      "no plastic AI skin, no oversaturated HDR, no cartoon style, no CGI sheen, no text, no watermark",
  },
];

export const SAMPLE_DIALOGUE_SCRIPT = `VAUGHN: Bruiser, tell me you didn't touch my old 2010 laptop in the attic.
BRUISER: Relax, Vaughn. I optimized your square footage and sold it on Tuesday.
VAUGHN: You sold a laptop with forty Bitcoin on it just to declutter the room?!
BRUISER: A tidy studio reduces cortisol by thirty percent. You are welcome.`;

export function getFinishFilter(finishId) {
  return BROADCAST_FINISH_FILTERS.find((f) => f.id === finishId) || BROADCAST_FINISH_FILTERS[0];
}

export function listStyleBibles(db) {
  const settings = db?.getSettings?.() || {};
  let custom = [];
  try {
    custom = JSON.parse(settings.style_bibles_json || "[]");
    if (!Array.isArray(custom)) custom = [];
  } catch {
    custom = [];
  }
  return [...custom, ...STYLE_DNA_PRESETS];
}

function saveCustomStyleBible(db, entry) {
  const settings = db?.getSettings?.() || {};
  let custom = [];
  try {
    custom = JSON.parse(settings.style_bibles_json || "[]");
    if (!Array.isArray(custom)) custom = [];
  } catch {
    custom = [];
  }
  const next = [entry, ...custom.filter((x) => x.id !== entry.id)].slice(0, 20);
  if (db?.setSettings) {
    db.setSettings({ style_bibles_json: JSON.stringify(next) });
  }
  return entry;
}

export function listShowrunnerEpisodes(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.showrunner_episodes_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveShowrunnerEpisode(db, entry) {
  const existing = listShowrunnerEpisodes(db);
  const next = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 24);
  if (db?.setSettings) {
    db.setSettings({ showrunner_episodes_json: JSON.stringify(next) });
  }
  return entry;
}

export function listAvailableBackdropVideos(mediaDir) {
  if (!mediaDir || !fs.existsSync(mediaDir)) return [];
  const files = fs
    .readdirSync(mediaDir)
    .filter((f) => f.endsWith(".mp4") && !f.includes("_tmpclip_") && !f.includes("_pip_"))
    .map((f) => {
      const st = fs.statSync(path.join(mediaDir, f));
      return {
        filename: f,
        url: `/api/media-files/${f}`,
        size_kb: Math.round(st.size / 1024),
        mtime: st.mtimeMs,
      };
    })
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, 20);
  return files;
}

export function getShowrunnerContext(db, mediaDir) {
  return {
    style_bibles: listStyleBibles(db),
    finish_filters: BROADCAST_FINISH_FILTERS,
    digital_twins: listDigitalTwins(db, mediaDir),
    backdrop_videos: listAvailableBackdropVideos(mediaDir),
    episodes: listShowrunnerEpisodes(db),
    sample_script: SAMPLE_DIALOGUE_SCRIPT,
  };
}

/**
 * Step 1: Master Style DNA Synthesizer (`ZRUpbbZF0_A` + `GOR4Fn0GGes`)
 * Compiles inspiration notes into a reusable, source-free Master Style Bible with explicit drawing treatment,
 * palette/lighting, camera grammar, exclusions & anti-AI broadcast finish.
 */
export async function synthesizeStyleDnaCore(
  db,
  {
    name = "Custom Sovereign Show Style",
    inspiration_notes = "Warm 90s animated comedy with bold ink lines, rich tungsten interiors, expressive silhouettes, and subtle vintage TV softness.",
    base_preset_id = "broadcast-2d-sitcom",
    finish_id = "",
  } = {}
) {
  const base = STYLE_DNA_PRESETS.find((p) => p.id === base_preset_id) || STYLE_DNA_PRESETS[0];
  let style = {
    id: `style_${crypto.randomBytes(4).toString("hex")}`,
    name: String(name || "Custom Show Style").trim(),
    custom: true,
    checkpoint: base.checkpoint,
    finish_id: finish_id || base.finish_id,
    drawing_treatment: `${base.drawing_treatment}; tailored for: ${String(inspiration_notes || "").trim()}`,
    palette_lighting: base.palette_lighting,
    camera_grammar: base.camera_grammar,
    exclusions: base.exclusions,
    created_at: new Date().toISOString(),
  };

  if (db && process.env.NODE_ENV !== "test") {
    try {
      const settings = db.getSettings();
      const director = db.listAgentSlots().find((s) => s.slot_code === "MD-01");
      const cfg = resolveSlotProviderConfig(settings, director?.model_hint || "");
      if (cfg?.isExternal) {
        const res = await invokeStructuredLLM({
          config: cfg,
          systemPrompt:
            "You are a Master Visual Style Director. Synthesize a coherent, source-free visual style guide without naming copyrighted shows or studios. Include drawing_treatment, palette_lighting, camera_grammar, and exclusions.",
          prompt: `Style name: ${style.name}\nInspiration notes: ${inspiration_notes}\nBase archetype: ${base.name}`,
          schemaHint:
            '{"drawing_treatment":"string","palette_lighting":"string","camera_grammar":"string","exclusions":"string"}',
          temperature: 0.4,
          timeoutMs: 25_000,
        });
        if (res?.drawing_treatment && res?.palette_lighting) {
          style = {
            ...style,
            drawing_treatment: res.drawing_treatment,
            palette_lighting: res.palette_lighting,
            camera_grammar: res.camera_grammar || style.camera_grammar,
            exclusions: res.exclusions || style.exclusions,
          };
        }
      }
    } catch {
      // deterministic synthesis preserved
    }
  }

  saveCustomStyleBible(db, style);
  return { style };
}

function escapeFfmpegSubPath(p) {
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

/**
 * Step 2: Pure #00FF00 Green-Screen Digital Twin + Moving Video Backdrop Compositor (`s2HM4W1QCTw` Ch. 6)
 * Keys a lip-synced Real-Face Digital Twin seamlessly over ANY moving MP4 video background (Blender sweep,
 * Cinema Director's Cut, Wan 2.2 AI clip, or procedural animated cyber/aquarium studio) with despill & -14 LUFS mastering!
 */
export async function renderGreenScreenTwinVideoCore(
  db,
  mediaDir,
  {
    twin_id = "",
    script = "Welcome to FRAYMUS Sovereign Studio. Right behind me is a live moving video backdrop composited cleanly through our pure green-screen Real-Face Digital Twin pipeline — zero cloud fees, zero studio rent.",
    voice = "en-US-AndrewMultilingualNeural",
    background_video_url = "procedural-cyber-studio",
    position = "center", // "center" | "bottom-right" | "bottom-left"
    scale_pct = 62,
    finish_id = "35mm-kodak-halation",
    aspect = "16:9",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(4).toString("hex");
  const twins = listDigitalTwins(db, mediaDir);
  const twin = twins.find((t) => t.id === twin_id) || twins[0] || null;
  const finish = getFinishFilter(finish_id);
  const outW = aspect === "9:16" ? 720 : aspect === "1:1" ? 960 : 1280;
  const outH = aspect === "9:16" ? 1280 : aspect === "1:1" ? 960 : 720;

  // 1. Voiceover + Visemes
  let voicePath = "";
  let timings = [];
  let durationSec = 6.0;
  if (!offline_only && process.env.NODE_ENV !== "test" && String(script || "").trim().length >= 5) {
    try {
      const vo = await synthesizeNeuralVoiceover({
        text: String(script).trim(),
        voice,
        outDir: mediaDir,
        prefix: `gs_vo_${stamp}`,
      });
      if (vo?.audioPath && fs.existsSync(vo.audioPath)) {
        voicePath = vo.audioPath;
        timings = vo.timings || [];
        durationSec = Math.max(4.0, Number(vo.durationSec || 6.0) + 0.5);
      }
    } catch {
      // fallback below
    }
  }
  if (!voicePath) {
    voicePath = path.join(mediaDir, `gs_vo_fb_${stamp}.wav`);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        `aevalsrc='0.02*sin(2*PI*240*t)*exp(-0.2*t)':s=48000:d=${durationSec.toFixed(2)}`,
        "-ar",
        "48000",
        "-ac",
        "2",
        voicePath,
      ],
      { stdio: "pipe", timeout: 20_000 }
    );
  }

  // 2. Render pure #00FF00 Green-Screen Digital Twin talking-head clip (even dimensions required for libx264 yuv420p!)
  const rawFg = Math.max(240, Math.min(540, Math.round(Math.min(outW, outH) * (Math.max(35, Math.min(85, Number(scale_pct) || 62)) / 100))));
  const fgSize = rawFg - (rawFg % 2);
  let greenClipPath = "";
  if (!offline_only && process.env.NODE_ENV !== "test") {
    greenClipPath = await renderAvatarPipClip(mediaDir, {
      timings,
      durationSec,
      rig: twin ? "digital-twin" : "sovereign-host",
      emotion: "confident",
      portrait_url: twin?.image_url || "",
      landmarks: twin?.landmarks || null,
      nameplate: null,
      size: fgSize,
      fps: 30,
    });
  } else {
    // Fast offline test synthetic green-screen talking badge
    greenClipPath = path.join(mediaDir, `gs_fg_fb_${stamp}.mp4`);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        `color=c=0x00ff00:s=${fgSize}x${fgSize}:r=30:d=${durationSec.toFixed(2)}`,
        "-vf",
        `drawbox=x=${Math.round(fgSize * 0.25)}:y=${Math.round(fgSize * 0.2)}:w=${Math.round(fgSize * 0.5)}:h=${Math.round(fgSize * 0.6)}:color=#e2b89b:t=fill`,
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-pix_fmt",
        "yuv420p",
        greenClipPath,
      ],
      { stdio: "pipe", timeout: 20_000 }
    );
  }

  // 3. Resolve or synthesize moving video background
  let bgPath = "";
  let bgCleanup = false;
  if (background_video_url && background_video_url.startsWith("/api/media-files/")) {
    const candidate = path.join(mediaDir, path.basename(background_video_url));
    if (fs.existsSync(candidate)) bgPath = candidate;
  }
  if (!bgPath) {
    bgPath = path.join(mediaDir, `gs_bg_${stamp}.mp4`);
    bgCleanup = true;
    const isAquarium = background_video_url === "procedural-aquarium";
    const bgExpr = isAquarium
      ? `geq=r='20+18*sin(X/48+T*1.6)':g='95+40*sin(Y/34-T*1.2)+20*cos(X/60+T)':b='165+55*sin((X+Y)/55+T*1.5)'`
      : `geq=r='18+24*sin(X/65+T*1.2)':g='28+28*cos(Y/45-T*1.4)':b='56+48*sin((X-Y)/70+T*1.8)'`;
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        `color=c=#081226:s=640x360:r=24:d=${durationSec.toFixed(2)}`,
        "-vf",
        `${bgExpr},scale=${outW}:${outH}:flags=bicubic,format=yuv420p`,
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-pix_fmt",
        "yuv420p",
        bgPath,
      ],
      { stdio: "pipe", timeout: 45_000 }
    );
  }

  // 4. Optional Karaoke Captions
  let assPath = "";
  if (timings.length > 0) {
    const assText = buildKaraokeAssCaptions(timings, {
      width: outW,
      height: outH,
      wordsPerChunk: aspect === "16:9" ? 5 : 3,
      style: "gold-karaoke",
    });
    if (assText) {
      assPath = path.join(mediaDir, `gs_cap_${stamp}.ass`);
      fs.writeFileSync(assPath, assText, "utf8");
    }
  }

  // 5. ChromaKey (#00FF00) + Green Despill + Overlay over Moving Video Background + Broadcast Finish + -14 LUFS
  const ovX =
    position === "bottom-left"
      ? `${Math.round(outW * 0.04)}`
      : position === "bottom-right"
      ? `main_w-overlay_w-${Math.round(outW * 0.04)}`
      : `(main_w-overlay_w)/2`;
  const ovY = position === "center" ? `main_h-overlay_h-${Math.round(outH * 0.03)}` : `main_h-overlay_h-${Math.round(outH * 0.04)}`;

  const filters = [
    `[0:v]scale=${outW}:${outH}:force_original_aspect_ratio=increase,crop=${outW}:${outH},fps=30[bg]`,
    `[1:v]chromakey=0x00ff00:0.24:0.12,despill=type=green[fg]`,
    `[bg][fg]overlay=${ovX}:${ovY}:shortest=1[comp]`,
  ];
  let prev = "[comp]";
  if (finish.ffmpeg) {
    filters.push(`${prev}${finish.ffmpeg}[graded]`);
    prev = "[graded]";
  }
  if (assPath) {
    filters.push(`${prev}ass='${escapeFfmpegSubPath(assPath)}',format=yuv420p[vout]`);
  } else {
    filters.push(`${prev}format=yuv420p[vout]`);
  }

  const outFile = `twin_greenscreen_composite_${stamp}.mp4`;
  const outPath = path.join(mediaDir, outFile);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-stream_loop",
      "-1",
      "-i",
      bgPath,
      "-i",
      greenClipPath,
      "-i",
      voicePath,
      "-filter_complex",
      `${filters.join(";")};[2:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
      "-map",
      "[vout]",
      "-map",
      "[aout]",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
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
      outPath,
    ],
    { stdio: "pipe", timeout: 120_000 }
  );

  for (const tmp of [greenClipPath, bgCleanup ? bgPath : "", assPath].filter(Boolean)) {
    try { fs.unlinkSync(tmp); } catch { /* ignore */ }
  }

  const probe = ffprobeVideo(outPath);
  const lufs = measureEbuR128(outPath);

  if (db) {
    db.createBusEvent({
      event_type: "studio.avatar.greenscreen_composite",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Composited Green-Screen Digital Twin "${twin?.name || "Host"}" over live video backdrop (${outW}x${outH} · ${lufs?.integrated_lufs ?? -14} LUFS).`,
    });
  }

  return {
    video_url: `/api/media-files/${outFile}`,
    twin_name: twin?.name || "Sovereign Host",
    background_source: background_video_url,
    finish_id: finish.id,
    resolution: `${outW}x${outH}`,
    duration_sec: Number(Number(probe.format?.duration || durationSec).toFixed(2)),
    integrated_lufs: lufs?.integrated_lufs ?? -14.0,
  };
}

/**
 * Parses a multi-character screenplay script (`SPEAKER: dialogue line`) into structured episode beats.
 */
export function parseDialogueScript(scriptText = SAMPLE_DIALOGUE_SCRIPT) {
  const lines = String(scriptText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const beats = [];
  const angles = [
    "wide two-shot establishing the room and both characters",
    "expressive medium close-up on the speaking character",
    "over-the-shoulder reverse angle focused on the replying character",
    "tight comic reaction close-up with lively facial expression",
  ];

  for (const raw of lines) {
    const m = raw.match(/^([A-Za-z0-9 _-]{2,24})\s*:\s*(.+)$/);
    const speaker = (m ? m[1] : "VAUGHN").trim().toUpperCase();
    const line = (m ? m[2] : raw).trim();
    if (!line) continue;
    beats.push({
      index: beats.length + 1,
      speaker,
      line,
      angle: angles[beats.length % angles.length],
    });
    if (beats.length >= 8) break;
  }

  if (beats.length === 0) {
    return parseDialogueScript(SAMPLE_DIALOGUE_SCRIPT);
  }
  return beats;
}

/**
 * Step 3: Multi-Character Voice-Locked Dialogue Episode Showrunner (`ZRUpbbZF0_A`)
 * Produces a complete style-locked cartoon/anime/live-action multi-speaker episode with:
 *   - Per-character locked voices (Neural TTS + optional Robot formant DSP for Co-Host/Bruiser!)
 *   - Style DNA–locked per-beat visuals (Animagine XL 4.0 / SDXL on local RTX 5070)
 *   - Tight sitcom pacing (`silenceremove` dead-pause trim) + speaker-colored captions
 *   - Anti-AI Broadcast Finish + EBU R128 `-14 LUFS`
 *   - Auto-extracted 3-second Tail Continuity Clip ready to seed Part 2!
 */
export async function produceDialogueEpisodeCore(
  db,
  mediaDir,
  {
    title = "The 2010 Bitcoin Laptop",
    style_id = "broadcast-2d-sitcom",
    finish_id = "",
    setting_desc = "cluttered cozy wooden attic and retro home studio filled with vintage tech boxes and warm tungsten lamps",
    script = SAMPLE_DIALOGUE_SCRIPT,
    speaker_a_name = "VAUGHN",
    speaker_a_desc = "charismatic Black creative director in a vintage brown fedora, round spectacles, goatee, and retro bowling shirt",
    speaker_a_voice = "en-US-AndrewMultilingualNeural",
    speaker_b_name = "BRUISER",
    speaker_b_desc = "compact expressive brushed-steel and cyan-eyed sarcastic household robot sidekick holding a feather duster",
    speaker_b_voice = "en-US-GuyNeural",
    speaker_b_robot_fx = true,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(4).toString("hex");
  const styles = listStyleBibles(db);
  const style = styles.find((s) => s.id === style_id) || STYLE_DNA_PRESETS[0];
  const finish = getFinishFilter(finish_id || style.finish_id);
  const beats = parseDialogueScript(script);

  const outW = 1280;
  const outH = 720;
  const speakerAKey = String(speaker_a_name || "VAUGHN").trim().toUpperCase();
  const comfy = !offline_only && process.env.NODE_ENV !== "test" ? await probeComfyUI() : { online: false };

  const segmentPaths = [];
  const beatMeta = [];
  const tempFiles = [];

  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const isA = b.speaker === speakerAKey || (i === 0 && b.speaker !== String(speaker_b_name || "BRUISER").toUpperCase());
    const voiceId = isA ? speaker_a_voice : speaker_b_voice;
    const activeDesc = isA ? speaker_a_desc : speaker_b_desc;
    const otherDesc = isA ? speaker_b_desc : speaker_a_desc;
    const speakerColor = isA ? "#fbbf24" : "#38bdf8";

    // 1. Per-beat Voice Synthesis + Tight Sitcom Silence Trim (`silenceremove`)
    let rawAudio = "";
    let beatDur = Math.max(2.2, Math.min(6.0, b.line.split(/\s+/).length * 0.38));

    if (!offline_only && process.env.NODE_ENV !== "test") {
      try {
        const vo = await synthesizeNeuralVoiceover({
          text: b.line,
          voice: voiceId,
          outDir: mediaDir,
          prefix: `ep_vo_${stamp}_${i + 1}`,
        });
        if (vo?.audioPath && fs.existsSync(vo.audioPath)) {
          rawAudio = vo.audioPath;
          tempFiles.push(rawAudio);
        }
      } catch {
        // fallback below
      }
    }

    const cleanAudio = path.join(mediaDir, `ep_aud_${stamp}_${i + 1}.wav`);
    tempFiles.push(cleanAudio);
    if (rawAudio) {
      const robotChain =
        !isA && speaker_b_robot_fx
          ? ",aecho=0.8:0.7:16:0.26,highpass=f=180,treble=g=3"
          : "";
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-i",
          rawAudio,
          "-af",
          `silenceremove=start_periods=1:start_silence=0.06:start_threshold=-42dB${robotChain},aresample=48000,aformat=channel_layouts=stereo`,
          cleanAudio,
        ],
        { stdio: "pipe", timeout: 25_000 }
      );
      const aProbe = ffprobeVideo(cleanAudio);
      beatDur = Math.max(1.8, Number(aProbe.format?.duration || beatDur) + 0.22);
    } else {
      const freq = isA ? 210 : 340;
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "lavfi",
          "-i",
          `aevalsrc='0.025*sin(2*PI*${freq}*t)*exp(-0.25*t)':s=48000:d=${beatDur.toFixed(2)}`,
          "-ar",
          "48000",
          "-ac",
          "2",
          cleanAudio,
        ],
        { stdio: "pipe", timeout: 15_000 }
      );
    }

    // 2. Style-DNA Locked Frame Generation (RTX Animagine XL / SDXL or clean offline color plate)
    const imgFile = `ep_beat_${stamp}_${i + 1}.png`;
    const imgPath = path.join(mediaDir, imgFile);
    const framePrompt = `${style.drawing_treatment}, single continuous scene, ${b.angle}, ${activeDesc} talking with ${otherDesc} in ${setting_desc}, ${style.palette_lighting}, ${style.camera_grammar}`;
    const negPrompt = `${style.exclusions}, character sheet, reference sheet, multiple views, grid, collage, split screen, comic panels, turnaround, catalog, text, watermark`;

    let imgProvider = "offline-episode-plate";
    if (comfy.online && comfy.hasSdxl) {
      const ckpt = comfy.checkpoints?.includes(style.checkpoint) ? style.checkpoint : "sd_xl_base_1.0.safetensors";
      await generateComfyImage({
        prompt: framePrompt,
        negativePrompt: negPrompt,
        checkpoint: ckpt,
        width: 1280,
        height: 768,
        steps: 22,
        cfg: 7.0,
        outPath: imgPath,
      });
      imgProvider = `comfyui:${ckpt}`;
    } else {
      const bgHex = isA ? "#1e1b4b" : "#0c2233";
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "lavfi",
          "-i",
          `color=c=${bgHex}:s=${outW}x${outH}:d=0.1`,
          "-vf",
          `drawbox=x=40:y=40:w=1200:h=640:color=${speakerColor}@0.25:t=4`,
          "-frames:v",
          "1",
          imgPath,
        ],
        { stdio: "pipe", timeout: 15_000 }
      );
    }

    // 3. Render Beat Segment with subtle camera motion + Speaker Subtitle Bar
    const segPath = path.join(mediaDir, `ep_seg_${stamp}_${i + 1}.mp4`);
    tempFiles.push(segPath);
    const frames = Math.max(30, Math.round(beatDur * 30));
    const zoomExpr =
      i % 2 === 0
        ? `z='min(1.08,1.0+0.08*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
        : `z='max(1.0,1.07-0.07*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;

    // Build clean per-beat ASS subtitle with speaker color coding
    const assColor = isA ? "&H0024BFFB" : "&H00F8BD38"; // BGR hex for Gold / Cyan
    const beatAssPath = path.join(mediaDir, `ep_sub_${stamp}_${i + 1}.ass`);
    tempFiles.push(beatAssPath);
    const safeLine = b.line.replace(/\{|\}/g, "");
    const endTs = `0:00:${String(Math.floor(beatDur)).padStart(2, "0")}.${String(Math.floor((beatDur % 1) * 100)).padStart(2, "0")}`;
    fs.writeFileSync(
      beatAssPath,
      `[Script Info]\nScriptType: v4.00+\nPlayResX: ${outW}\nPlayResY: ${outH}\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,36,&H00FFFFFF,&H00FFFFFF,&H000F172A,&H90000000,1,0,0,0,100,100,0,0,1,3,1,2,60,60,34,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: 0,0:00:00.00,${endTs},Default,,0,0,0,,{\\c${assColor}}${b.speaker}: {\\c&H00FFFFFF}${safeLine}\n`,
      "utf8"
    );

    const vChain = [
      `scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos`,
      `crop=1920:1080`,
      `zoompan=${zoomExpr}:d=${frames}:s=${outW}x${outH}:fps=30`,
      ...(finish.ffmpeg ? [finish.ffmpeg] : []),
      `ass='${escapeFfmpegSubPath(beatAssPath)}'`,
      `format=yuv420p`,
    ].join(",");

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-loop",
        "1",
        "-i",
        imgPath,
        "-i",
        cleanAudio,
        "-vf",
        vChain,
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-b:a",
        "192k",
        "-t",
        beatDur.toFixed(2),
        segPath,
      ],
      { stdio: "pipe", timeout: 120_000 }
    );

    segmentPaths.push(segPath);
    beatMeta.push({
      index: b.index,
      speaker: b.speaker,
      line: b.line,
      angle: b.angle,
      duration_sec: Number(beatDur.toFixed(2)),
      image_url: `/api/media-files/${imgFile}`,
      provider: imgProvider,
    });
  }

  // 4. Concatenate all dialogue beats + master audio to -14 LUFS
  const concatListPath = path.join(mediaDir, `ep_concat_${stamp}.txt`);
  tempFiles.push(concatListPath);
  fs.writeFileSync(
    concatListPath,
    segmentPaths.map((p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
    "utf8"
  );

  const epFile = `episode_${style.id}_${stamp}.mp4`;
  const epPath = path.join(mediaDir, epFile);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      concatListPath,
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-af",
      "loudnorm=I=-14:TP=-1.5:LRA=11",
      "-c:a",
      "aac",
      "-ar",
      "48000",
      "-b:a",
      "192k",
      epPath,
    ],
    { stdio: "pipe", timeout: 120_000 }
  );

  const epProbe = ffprobeVideo(epPath);
  const epDur = Number(epProbe.format?.duration || 8.0);
  const lufs = measureEbuR128(epPath);

  // 5. Extract Last-3-Second Tail Continuity Clip (Dan Kieft ZRUpbbZF0_A Ch. 9 trick for multi-part episodes!)
  const tailFile = `episode_tail3s_${stamp}.mp4`;
  const tailPath = path.join(mediaDir, tailFile);
  const tailStart = Math.max(0, epDur - 3.0);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss",
      tailStart.toFixed(2),
      "-i",
      epPath,
      "-t",
      "3.0",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-c:a",
      "aac",
      tailPath,
    ],
    { stdio: "pipe", timeout: 30_000 }
  );

  for (const tmp of tempFiles) {
    try { fs.unlinkSync(tmp); } catch { /* ignore */ }
  }

  const episode = {
    id: `ep_${crypto.randomBytes(4).toString("hex")}`,
    title: String(title || "Untitled Episode").trim(),
    style_id: style.id,
    style_name: style.name,
    finish_id: finish.id,
    finish_name: finish.name,
    speakers: [
      { name: speakerAKey, voice: speaker_a_voice, robot_fx: false },
      { name: String(speaker_b_name || "BRUISER").trim().toUpperCase(), voice: speaker_b_voice, robot_fx: Boolean(speaker_b_robot_fx) },
    ],
    beats: beatMeta,
    video_url: `/api/media-files/${epFile}`,
    tail_continuity_url: `/api/media-files/${tailFile}`,
    duration_sec: Number(epDur.toFixed(2)),
    resolution: `${outW}x${outH}`,
    integrated_lufs: lufs?.integrated_lufs ?? -14.0,
    created_at: new Date().toISOString(),
  };

  saveShowrunnerEpisode(db, episode);

  if (db) {
    db.createBusEvent({
      event_type: "studio.showrunner.episode",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Produced ${episode.beats.length}-beat Dialogue Episode "${episode.title}" (${episode.style_name} · ${episode.duration_sec}s · ${episode.integrated_lufs} LUFS + 3s tail continuity clip).`,
    });
  }

  return { episode };
}

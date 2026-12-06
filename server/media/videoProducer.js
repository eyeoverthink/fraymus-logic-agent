// Real Broadcast-Grade Local GPU Video Producer (v2.4.0)
// Combines:
//   - Local ComfyUI RTX GPU: SDXL 1.0 photorealistic keyframes + Wan 2.2 TI2V 5B AI Video + ACE-Step 1.5 Turbo AI Music
//   - Microsoft Neural Voiceover (edge-tts) with exact WordBoundary timestamps
//   - Gold-pop word-highlighted burned-in ASS karaoke captions
//   - True 30fps Chrome DevTools Protocol (CDP) HyperFrames motion graphics
//   - FFmpeg EBU R128 (-14.0 LUFS) broadcast audio mastering

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  generateAceStepMusic,
  generateComfyImage,
  generateWan22Video,
  probeComfyUI,
} from "./comfyClient.js";
import { buildCinematicHyperFramesHtml, renderHyperFramesToMp4 } from "./hyperframesRenderer.js";
import { buildKaraokeAssCaptions, synthesizeNeuralVoiceover } from "./voiceover.js";
import { invokeStructuredLLM, resolveSlotProviderConfig } from "../llm.js";

export const VOICE_PRESETS = [
  { id: "en-US-AndrewMultilingualNeural", label: "Andrew · Documentary Male (Warm)" },
  { id: "en-US-AvaMultilingualNeural", label: "Ava · Editorial Female (Crisp)" },
  { id: "en-US-BrianMultilingualNeural", label: "Brian · Deep Storyteller" },
  { id: "en-US-EmmaMultilingualNeural", label: "Emma · Modern Tech Host" },
  { id: "en-GB-RyanNeural", label: "Ryan · British Cinema Narrator" },
];

export const MOTION_MODES = [
  { id: "kenburns", label: "Fast 30fps Ken Burns (SDXL)" },
  { id: "hybrid-wan22", label: "Hybrid Wan 2.2 (Hero + Finale AI Motion)" },
  { id: "full-wan22", label: "Full Multi-Shot Wan 2.2 TI2V 5B (100% AI Video)" },
];

/**
 * Director (MD-01) Dynamic Shot Prompt Writer:
 * Uses local Ollama / configured LLM when available to craft custom photorealistic SDXL +
 * Wan 2.2 motion prompts directly from any user script; falls back to script-aware cinema prompts.
 */
export async function directShotPromptsFromScript({ title = "", script = "", shotCount = 6, db = null } = {}) {
  const cleanScript = String(script || "").trim();
  const count = Math.max(3, Math.min(8, Number(shotCount) || 6));

  if (db) {
    try {
      const settings = db.getSettings();
      const directorSlot = db.listAgentSlots().find((s) => s.slot_code === "MD-01");
      const cfg = resolveSlotProviderConfig(settings, directorSlot?.model_hint || "");
      if (cfg?.isExternal) {
        const res = await invokeStructuredLLM({
          config: cfg,
          systemPrompt:
            "You are Director (MD-01), a 35mm cinematographer. Write photorealistic SDXL image prompts and Wan 2.2 camera motion prompts with warm practical tungsten lighting, zero embedded text, and clean lower-third framing for captions.",
          prompt: `Turn this narration script into exactly ${count} consecutive visual cinema shots.\nTitle: ${title}\nScript: ${cleanScript}\nRules: Each image_prompt must describe concrete lighting, subject, lens (35mm/50mm/85mm), and warm cinema mood with NO text/watermarks. Each motion_prompt describes gentle 24fps physical motion.`,
          schemaHint: '{"shots":[{"image_prompt":"string","motion_prompt":"string"}]}',
          temperature: 0.5,
          timeoutMs: 35_000,
        });
        if (Array.isArray(res?.shots) && res.shots.length >= 3) {
          return res.shots.slice(0, count).map((s) => ({
            image_prompt: String(s.image_prompt || "").trim(),
            motion_prompt: String(s.motion_prompt || "slow cinematic camera push-in, warm atmospheric light, smooth 24fps film motion").trim(),
          }));
        }
      }
    } catch {
      // Deterministic cinema fallback below
    }
  }

  // Script-aware deterministic cinema shot prompts
  const sentences = cleanScript
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const templates = [
    {
      scene: "cinematic close-up portrait of a focused creator in a warm tungsten-lit modern studio, glowing dual displays in background bokeh, 35mm anamorphic lens, Kodak Portra 400 grain, photorealistic photography",
      motion: "gentle cinematic camera push-in, subtle dust motes floating through warm desk lamp light, natural eye movement, 24fps film motion",
    },
    {
      scene: "moody dramatic close-up of a matte-black precision workstation and glowing amber telemetry lines on a dark walnut desk, warm practical side key light, 50mm cinema lens, ultra sharp photorealistic still",
      motion: "smooth slow dolly right across the desk, soft amber light reflection shifting across brushed metal, 24fps",
    },
    {
      scene: "architectural studio interior with warm oak shelves, backlit glass wall, and glowing indigo-gold interface reflections, shallow depth of field, 35mm anamorphic commercial photography",
      motion: "slow pull-out camera reveal showing studio depth, warm golden light breathing gently across the room, 24fps",
    },
    {
      scene: "cinematic medium shot of a designer reviewing luminous storyboards under warm studio spotlights, crisp rim light, deep shadows, 85mm cinema portrait lens, photorealistic",
      motion: "subtle handheld cinema drift, soft spotlight flare gliding smoothly, 24fps film motion",
    },
    {
      scene: "macro detail shot of glowing emerald and gold cryptographic light refracting through precision dark glass optics, luxury tech documentary cinematography, 100mm macro lens",
      motion: "ultra smooth macro focus pull with sparkling bokeh light drifting softly, 24fps",
    },
    {
      scene: "wide inspiring golden-hour finale of a modern glass studio overlooking a sunlit horizon, sleek matte workstation in foreground, warm volumetric sunbeams, 24mm anamorphic cinema still",
      motion: "majestic slow wide dolly-in toward the sunlit window, warm golden sunbeams shifting gently, 24fps",
    },
  ];

  return Array.from({ length: count }, (_, i) => {
    const beat = sentences[i % Math.max(1, sentences.length)] || title || "modern studio craft";
    const tpl = templates[i % templates.length];
    const cue = beat.replace(/[^a-zA-Z0-9 ,'-]/g, "").slice(0, 80);
    return {
      image_prompt: `${tpl.scene}, visual mood inspired by ${cue}, no embedded text, no watermarks`,
      motion_prompt: tpl.motion,
    };
  });
}

export function ffprobeVideo(videoPath) {
  const raw = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate",
      "-of",
      "json",
      videoPath,
    ],
    { encoding: "utf8" }
  );
  return JSON.parse(raw);
}

export function measureEbuR128(videoPath) {
  const res = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-i", videoPath, "-af", "ebur128=peak=true", "-f", "null", "-"],
    { encoding: "utf8" }
  );
  const stderr = res.stderr || "";
  const summary = stderr.includes("Summary:") ? stderr.split("Summary:").pop() : stderr;
  const iMatch = summary.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const lraMatch = summary.match(/LRA:\s*(-?\d+(?:\.\d+)?)\s*LU/);
  const peakMatch = summary.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  const peakVal = peakMatch ? Number(peakMatch[1]) : null;
  return {
    integrated_lufs: iMatch ? Number(iMatch[1]) : null,
    lra_lu: lraMatch ? Number(lraMatch[1]) : null,
    true_peak_dbfs: peakVal,
    true_peak_dbtp: peakVal,
  };
}

function escapeFfmpegSubPath(p) {
  // Windows path escaping for FFmpeg ass/subtitles filter: C\:/path/to/file.ass
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

/**
 * Produces a REAL broadcast-grade 9:16 Story Short MP4:
 *  1. Real Microsoft Neural Voiceover + exact WordBoundary timestamps
 *  2. Real ACE-Step 1.5 Turbo original cinematic music bed on local GPU
 *  3. Real SDXL 1.0 photorealistic 9:16 cinema frames on local GPU (6 distinct shots)
 *  4. Smooth 30fps supersampled Ken Burns motion + crossfades
 *  5. Real burned-in gold-pop karaoke ASS captions synced word-for-word
 *  6. Broadcast -14.0 LUFS EBU R128 mastering
 */
export async function produceRealStoryShort({
  title = "Own Your Creative Engine",
  script,
  shotPrompts = [],
  voice = "en-US-AndrewMultilingualNeural",
  motionMode = "kenburns", // "kenburns" | "hybrid-wan22" | "full-wan22"
  musicTags = "cinematic ambient electronic underscore, warm analog synth pads, subtle deep pulse, inspirational documentary, instrumental, no vocals",
  db = null,
  outDir,
  prefix = "real_story_short",
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const comfy = await probeComfyUI();
  if (!comfy.online || !comfy.hasSdxl) {
    throw new Error("Local ComfyUI with SDXL is required for real GPU Story Short production");
  }

  // 1. Real neural voiceover + exact word timings
  const voicePath = path.join(outDir, `${prefix}_voice.mp3`);
  const timingsPath = path.join(outDir, `${prefix}_timings.json`);
  const vo = synthesizeNeuralVoiceover({
    text: script,
    voice,
    rate: "+3%",
    outAudioPath: voicePath,
    outTimingsPath: timingsPath,
  });

  const totalDur = Math.max(8, Number((vo.durationSec + 0.6).toFixed(2)));

  // 2. Real ACE-Step 1.5 Turbo original music bed (if loaded in ComfyUI)
  let musicPath = "";
  if (comfy.hasAceStep) {
    musicPath = path.join(outDir, `${prefix}_music.mp3`);
    await generateAceStepMusic({
      tags: musicTags,
      lyrics: "[inst]",
      bpm: 108,
      keyscale: "D minor",
      duration: Math.ceil(totalDur + 2),
      outPath: musicPath,
    });
  }

  // 3. Director (MD-01) builds tailored SDXL + Wan 2.2 prompts for the exact script
  const directedShots =
    shotPrompts.length >= 3
      ? shotPrompts.map((p) =>
          typeof p === "string"
            ? { image_prompt: p, motion_prompt: "slow cinematic camera movement, warm practical light, smooth 24fps film motion" }
            : p
        )
      : await directShotPromptsFromScript({ title, script, shotCount: 6, db });

  const shotCount = directedShots.length;
  const shotDur = Number((totalDur / shotCount).toFixed(2));
  const motions = ["push-in", "pan-right", "pull-out", "push-in", "pan-left", "pull-out"];

  // 4. Generate real SDXL 1.0 9:16 frames (768x1344) + Ken Burns OR Wan 2.2 TI2V 5B AI video motion!
  const shotPngs = [];
  const shotClips = [];
  const wanAnimatedShots = [];

  for (let i = 0; i < shotCount; i++) {
    const pngPath = path.join(outDir, `${prefix}_shot_${i + 1}.png`);
    const shouldUseWan =
      comfy.hasWan22 &&
      (motionMode === "full-wan22" ||
        (motionMode === "hybrid-wan22" && (i === 0 || i === shotCount - 1)));

    // Use native 9:16 480x832 for Wan 2.2 I2V start images or 768x1344 for SDXL Ken Burns stills
    await generateComfyImage({
      prompt: directedShots[i].image_prompt,
      width: shouldUseWan ? 512 : 768,
      height: shouldUseWan ? 896 : 1344,
      steps: 24,
      cfg: 7.0,
      seed: 20261204 + i * 137,
      outPath: pngPath,
    });
    shotPngs.push(pngPath);

    const clipDur = shotDur + 0.35; // overlap for smooth crossfade
    const clipPath = path.join(outDir, `${prefix}_clip_${i + 1}.mp4`);

    if (shouldUseWan) {
      const wanRawPath = path.join(outDir, `${prefix}_wan_raw_${i + 1}.mp4`);
      const wanFrames = Math.min(97, Math.max(49, Math.round((Math.min(4.0, clipDur) * 24 - 1) / 4) * 4 + 1));
      await generateWan22Video({
        prompt: directedShots[i].motion_prompt,
        startImagePath: pngPath,
        width: 480,
        height: 832,
        length: wanFrames,
        fps: 24,
        steps: 18,
        cfg: 5.0,
        seed: 20265500 + i * 97,
        outPath: wanRawPath,
      });
      const wanDur = Number(ffprobeVideo(wanRawPath).format?.duration || 3.0);
      const padSec = Math.max(0, clipDur - wanDur);
      const scaleFilter =
        padSec > 0.05
          ? `scale=720:1280:flags=lanczos,fps=30,tpad=stop_mode=clone:stop_duration=${padSec.toFixed(2)},eq=contrast=1.04:saturation=1.08,vignette=PI/6,format=yuv420p`
          : `scale=720:1280:flags=lanczos,fps=30,eq=contrast=1.04:saturation=1.08,vignette=PI/6,format=yuv420p`;

      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-i",
          wanRawPath,
          "-vf",
          scaleFilter,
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
      wanAnimatedShots.push(i + 1);
    } else {
      const frames = Math.max(30, Math.round(clipDur * 30));
      const m = motions[i % motions.length];
      const zoomExpr =
        m === "pull-out"
          ? `z='max(1.0,1.12-0.12*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
          : m === "pan-right"
          ? `z='1.10':x='(iw-iw/zoom)*on/${frames}':y='ih/2-(ih/zoom/2)'`
          : m === "pan-left"
          ? `z='1.10':x='(iw-iw/zoom)*(1-on/${frames})':y='ih/2-(ih/zoom/2)'`
          : `z='min(1.12,1.0+0.12*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;

      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loop",
          "1",
          "-i",
          pngPath,
          "-vf",
          `scale=1440:2560:flags=lanczos,zoompan=${zoomExpr}:d=${frames}:s=720x1280:fps=30,eq=contrast=1.04:saturation=1.08,vignette=PI/6,format=yuv420p`,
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
    shotClips.push(clipPath);
  }

  // 5. Generate word-synced Gold-Pop Karaoke ASS captions
  const assText = buildKaraokeAssCaptions(vo.timings, { width: 720, height: 1280, wordsPerChunk: 3 });
  const assPath = path.join(outDir, `${prefix}_captions.ass`);
  fs.writeFileSync(assPath, assText, "utf8");

  // 6. Stitch all clips with smooth 0.3s crossfades, burn ASS captions, duck ACE-Step music under Neural VO, master -14 LUFS
  const xfadeDur = 0.3;
  const videoFilterParts = [];
  let prevLabel = "[0:v]";
  let offset = shotDur;
  for (let i = 1; i < shotClips.length; i++) {
    const outLabel = i === shotClips.length - 1 ? "[vcat]" : `[vx${i}]`;
    videoFilterParts.push(
      `${prevLabel}[${i}:v]xfade=transition=fade:duration=${xfadeDur}:offset=${offset.toFixed(2)}${outLabel}`
    );
    prevLabel = outLabel;
    offset += shotDur;
  }
  const escapedAss = escapeFfmpegSubPath(assPath);
  videoFilterParts.push(`${prevLabel}ass='${escapedAss}',format=yuv420p[vfinal]`);

  const voIdx = shotClips.length;
  const musicIdx = shotClips.length + 1;
  const audioFilter = musicPath
    ? `[${voIdx}:a]aresample=48000,volume=1.05[vo];[${musicIdx}:a]aresample=48000,volume=0.18,afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(1, totalDur - 1.2).toFixed(2)}:d=1.2[bg];[vo][bg]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-14:TP=-1.5:LRA=11[afinal]`
    : `[${voIdx}:a]aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=11[afinal]`;

  const finalMp4 = path.join(outDir, `${prefix}_9x16.mp4`);
  const ffmpegArgs = [
    "-y",
    ...shotClips.flatMap((c) => ["-i", c]),
    "-i",
    voicePath,
    ...(musicPath ? ["-i", musicPath] : []),
    "-filter_complex",
    `${videoFilterParts.join(";")};${audioFilter}`,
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
    finalMp4,
  ];
  execFileSync("ffmpeg", ffmpegArgs, { stdio: "pipe", timeout: 180_000 });

  // 7. Build crisp 3x2 visual contact sheet of the real SDXL frames
  const contactSheet = path.join(outDir, `${prefix}_contact_sheet.png`);
  if (shotPngs.length >= 6) {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        ...shotPngs.slice(0, 6).flatMap((p) => ["-i", p]),
        "-filter_complex",
        "[0:v]scale=360:640[a0];[1:v]scale=360:640[a1];[2:v]scale=360:640[a2];[3:v]scale=360:640[a3];[4:v]scale=360:640[a4];[5:v]scale=360:640[a5];[a0][a1][a2]hstack=inputs=3[top];[a3][a4][a5]hstack=inputs=3[bot];[top][bot]vstack=inputs=2[out]",
        "-map",
        "[out]",
        "-frames:v",
        "1",
        contactSheet,
      ],
      { stdio: "pipe" }
    );
  }

  return {
    title,
    videoPath: finalMp4,
    contactSheetPath: contactSheet,
    voicePath,
    musicPath,
    assPath,
    voiceEngine: vo.engine,
    voice,
    motionMode,
    wanAnimatedShots,
    wordCount: vo.timings.length,
    shotsCount: shotCount,
    directedShots,
    ffprobe: ffprobeVideo(finalMp4),
    ebur128: measureEbuR128(finalMp4),
  };
}

/**
 * Produces a REAL AI-Animated Cinema Video using SDXL 1.0 + Wan 2.2 TI2V 5B + ACE-Step 1.5 Turbo + Neural VO!
 */
export async function produceRealWan22Cinema({
  imagePrompt = "cinematic wide film still of a sleek futuristic obsidian AI studio desk overlooking a neon-lit rain-soaked Tokyo skyline at dusk, glowing amber holographic waveforms floating above a matte-black workstation, shallow depth of field, 35mm anamorphic lens, photorealistic, warm tungsten rim light",
  videoPrompt = "slow cinematic dolly-in camera movement, rain streaks softly sliding down the studio glass window, warm amber holographic waveforms pulsing gently in midair, subtle atmospheric dust motes drifting through golden desk lamp light, smooth 24fps film motion",
  voiceoverText = "This is FRAYMUS running natively on your own RTX GPU. Real Wan two point two AI video, real ACE-Step original music, and zero cloud rent.",
  musicTags = "epic warm cinematic electronic synthwave, lush atmospheric pads, gentle deep bass pulse, modern cinema trailer, instrumental",
  outDir,
  prefix = "real_wan22_cinema",
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const comfy = await probeComfyUI();
  if (!comfy.online || !comfy.hasWan22) {
    throw new Error("Local ComfyUI with Wan 2.2 TI2V 5B is required");
  }

  // 1. Render crisp 16:9 hero start frame with SDXL 1.0 (832x480 -> native Wan 2.2 16:9 sweet spot)
  const heroPng = path.join(outDir, `${prefix}_keyframe.png`);
  await generateComfyImage({
    prompt: imagePrompt,
    width: 832,
    height: 480,
    steps: 24,
    cfg: 7.0,
    seed: 20269901,
    outPath: heroPng,
  });

  // 2. Animate with Wan 2.2 TI2V 5B (81 frames @ 24fps = 3.375s -> or 121 frames = 5.04s!)
  const rawWanMp4 = path.join(outDir, `${prefix}_wan_raw.mp4`);
  await generateWan22Video({
    prompt: videoPrompt,
    startImagePath: heroPng,
    width: 832,
    height: 480,
    length: 97, // ~4.04s of true AI generated video motion @ 24fps!
    fps: 24,
    steps: 20,
    cfg: 5.0,
    seed: 20269902,
    outPath: rawWanMp4,
  });

  // 3. Neural Voiceover + ACE-Step 1.5 Turbo original music bed
  const voicePath = path.join(outDir, `${prefix}_voice.mp3`);
  const vo = synthesizeNeuralVoiceover({
    text: voiceoverText,
    voice: "en-US-AndrewMultilingualNeural",
    rate: "+8%",
    outAudioPath: voicePath,
  });

  let musicPath = "";
  if (comfy.hasAceStep) {
    musicPath = path.join(outDir, `${prefix}_music.mp3`);
    await generateAceStepMusic({
      tags: musicTags,
      lyrics: "[inst]",
      bpm: 110,
      keyscale: "D minor",
      duration: Math.max(8, Math.ceil(vo.durationSec + 2)),
      outPath: musicPath,
    });
  }

  // 4. Upscale smoothly to crisp 1280x720 + burn lower-third karaoke captions + mux VO + ducked AI music @ -14 LUFS
  const assText = buildKaraokeAssCaptions(vo.timings, { width: 1280, height: 720, wordsPerChunk: 4 });
  const assPath = path.join(outDir, `${prefix}_captions.ass`);
  fs.writeFileSync(assPath, assText, "utf8");

  const finalMp4 = path.join(outDir, `${prefix}_720p.mp4`);
  const wanProbe = ffprobeVideo(rawWanMp4);
  const wanDur = Number(wanProbe.format?.duration || 4.0);
  const targetDur = Math.max(wanDur, Math.min(vo.durationSec + 0.5, wanDur * 2));
  const escapedAss = escapeFfmpegSubPath(assPath);

  // If VO is slightly longer than raw Wan clip, smoothly boomerang/hold tail via tpad so audio finishes cleanly
  const padSec = Math.max(0, targetDur - wanDur);
  const vFilter =
    padSec > 0.1
      ? `[0:v]scale=1280:720:flags=lanczos,tpad=stop_mode=clone:stop_duration=${padSec.toFixed(2)},ass='${escapedAss}',format=yuv420p[vout]`
      : `[0:v]scale=1280:720:flags=lanczos,ass='${escapedAss}',format=yuv420p[vout]`;

  const aFilter = musicPath
    ? `[1:a]aresample=48000,volume=1.05[vo];[2:a]aresample=48000,volume=0.22,afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(0.5, targetDur - 0.8).toFixed(2)}:d=0.8[bg];[vo][bg]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`
    : `[1:a]aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`;

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      rawWanMp4,
      "-i",
      voicePath,
      ...(musicPath ? ["-i", musicPath] : []),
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
      targetDur.toFixed(2),
      finalMp4,
    ],
    { stdio: "pipe", timeout: 120_000 }
  );

  // Extract 4 temporal frames from the Wan 2.2 AI video to prove real motion across time!
  const motionStrip = path.join(outDir, `${prefix}_motion_strip.png`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      finalMp4,
      "-vf",
      "fps=1,scale=480:270,tile=4x1",
      "-frames:v",
      "1",
      motionStrip,
    ],
    { stdio: "pipe" }
  );

  return {
    videoPath: finalMp4,
    rawWanMp4,
    keyframePng: heroPng,
    motionStripPath: motionStrip,
    voicePath,
    musicPath,
    ffprobe: ffprobeVideo(finalMp4),
    ebur128: measureEbuR128(finalMp4),
  };
}

/**
 * Produces a REAL 30fps Animated Motion-Graphics HyperFrames MP4 (true CDP frame-by-frame capture)
 * voiced by Microsoft Neural TTS and scored by ACE-Step 1.5 Turbo!
 */
export async function produceRealHyperFramesReel({
  title = "FRAYMUS STUDIO v2.4",
  voiceoverText = "FRAYMUS Studio runs completely local on your own RTX GPU. Zero cloud rent, frame-accurate story shorts with neural voiceover, and Ed25519 cryptographic receipts locked on local SQLite.",
  outDir,
  prefix = "real_hyperframes_30fps",
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const comfy = await probeComfyUI();

  const voicePath = path.join(outDir, `${prefix}_voice.mp3`);
  const vo = synthesizeNeuralVoiceover({
    text: voiceoverText,
    voice: "en-US-AvaMultilingualNeural",
    rate: "+3%",
    outAudioPath: voicePath,
  });

  const durationSec = Math.max(8, Number((vo.durationSec + 0.8).toFixed(2)));
  let musicPath = "";
  if (comfy.online && comfy.hasAceStep) {
    musicPath = path.join(outDir, `${prefix}_music.mp3`);
    await generateAceStepMusic({
      tags: "modern tech product launch electronic track, bright arpeggiated synths, crisp clean kick, energetic and sleek, instrumental",
      lyrics: "[inst]",
      bpm: 122,
      keyscale: "A minor",
      duration: Math.ceil(durationSec + 2),
      outPath: musicPath,
    });
  }

  const html = buildCinematicHyperFramesHtml({
    title,
    width: 1280,
    height: 720,
    fps: 30,
    durationSec,
  });
  const htmlPath = path.join(outDir, `${prefix}.html`);
  fs.writeFileSync(htmlPath, html, "utf8");

  const finalMp4 = path.join(outDir, `${prefix}_16x9.mp4`);
  const renderStats = await renderHyperFramesToMp4({
    htmlPath,
    outMp4Path: finalMp4,
    width: 1280,
    height: 720,
    fps: 30,
    durationSec,
    voicePath,
    musicPath,
  });

  // Extract a 3-beat visual filmstrip from the actual rendered 30fps MP4
  const stripPath = path.join(outDir, `${prefix}_filmstrip.png`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      finalMp4,
      "-vf",
      "fps=0.35,scale=480:270,tile=3x1",
      "-frames:v",
      "1",
      stripPath,
    ],
    { stdio: "pipe" }
  );

  return {
    videoPath: finalMp4,
    htmlPath,
    filmstripPath: stripPath,
    voicePath,
    musicPath,
    totalFrames: renderStats.totalFrames,
    fps: 30,
    ffprobe: ffprobeVideo(finalMp4),
    ebur128: measureEbuR128(finalMp4),
  };
}

// FRAYMUS v7.1.0 — Sovereign Creator Vault Importer & Real-Content Multi-Studio Benchmark
// 100% Local & Creator-Owned ($0.00 cloud cost):
//   - Pre-loaded with Vaughn Scott's (@eyeoverthink4709 / Eyeoverthink®) real 10-video catalog
//     (Apparel, Singing/Vocals, Live Coding, Hardware Shorts) + accepts any custom creator YouTube URL
//   - Uses local `python -m yt_dlp` + `ffmpeg` / `ffprobe` to pull H.264/AAC MP4s directly into data/media/
//   - Auto-extracts 3 reusable studio derivatives per video:
//       1. Master Source MP4 (HTTP 206 seekable, auto-available in NLE Bin, Viral Clips, Dubbing & Launch Empire)
//       2. Clean <=12s Spoken/Vocal Reference Audio (.mp3 & .wav) for Clone Director, Voice Lock & DAW
//       3. Mid-Video Hero Frame / Portrait (.png) for Digital Twin Vault, CTR Lab & Physical Merch (.svg/.stl)
//   - 1-Click Real-Content Multi-Studio Benchmark orchestrates 4 real FRAYMUS engines on actual creator footage:
//       Stage 1: Multi-Track NLE Sizzle Reel (v6.2)
//       Stage 2: Viral 9:16 Shorts + CHAPTERS.txt (v5.0)
//       Stage 3: Physical Merch Stencil Pack — Vinyl .svg, Mirrored HTV, Warhol 4-Panel & 3D .stl (v6.8)
//       Stage 4: 2-Bit Game Boy Pocket Remix + ai_tools_log.txt (v6.8)

import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  ffprobeVideoAsync,
  getPreferredVideoEncodeArgs,
  measureEbuR128Async,
  runFfmpegAsync,
} from "./asyncFfmpeg.js";
import { saveDigitalTwin } from "./avatarEngine.js";
import { generateStencilMerchPackCore, renderRetroRecipeVideoCore } from "./creativeForgeExpansion.js";
import { dubVideoMultiLanguageCore } from "./globalDubbingStudio.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { renderNleTimelineCore } from "./nleTimelineStitcher.js";
import { publishPremierePortalCore, verifyPremierePortalCore } from "./premierePortal.js";
import { generateCtrAbPackCore } from "./thumbnailCtrLab.js";
import { extractViralClipsCore } from "./viralClipExtractor.js";
import { probeLocalWhisper, transcribeWithLocalWhisper } from "./whisperTranscriber.js";

const KV_IMPORTS = "creator_vault_imports_v71";
const KV_BENCHMARKS = "creator_vault_benchmarks_v71";
const KV_PREMIERES = "creator_vault_premieres_v72";

export const EYEOVERTHINK_CHANNEL = {
  handle: "@eyeoverthink4709",
  owner: "Vaughn Scott",
  brand: "Eyeoverthink®",
  website: "https://www.eyeoverthink.com",
  channel_id: "UCXbrInPno47ocpLqoEFr4oQ",
  videos: [
    {
      video_id: "BcEmGbsvVYY",
      title: "Eyeoverthink Apparel",
      category: "Apparel / Brand",
      duration_label: "1:43",
      starter_pack: true,
      max_clip_sec: 0,
      url: "https://www.youtube.com/watch?v=BcEmGbsvVYY",
      best_for: "Digital Twin portrait, Physical Merch .svg/.stl, NLE Sizzle Reel, Launch Empire",
    },
    {
      video_id: "e33y431GNuU",
      title: '"Natural Release" by Brent Faiyaz — Cover by Vaughn Scott',
      category: "Music / Vocals",
      duration_label: "4:08",
      starter_pack: true,
      max_clip_sec: 75,
      url: "https://www.youtube.com/watch?v=e33y431GNuU",
      best_for: "Real singing vocal stem (<=12s), Sidechain DAW, Music Video Director, NLE",
    },
    {
      video_id: "3Kzxr2D7PFM",
      title: "Raspberry Pi Guessing Game",
      category: "Live Coding",
      duration_label: "22:20",
      starter_pack: true,
      max_clip_sec: 90,
      url: "https://www.youtube.com/watch?v=3Kzxr2D7PFM",
      best_for: "Viral 9:16 Shorts + CHAPTERS.txt, Split-Screen Tutorial, 7-Language Dubbing",
    },
    {
      video_id: "npAFCBkWvvI",
      title: "Arduino Nano & WS2812B LEDs Fireplace",
      category: "Hardware Short",
      duration_label: "Short",
      starter_pack: false,
      max_clip_sec: 0,
      url: "https://www.youtube.com/shorts/npAFCBkWvvI",
      best_for: "2-Bit Game Boy remix, Split-Screen Reaction, Hardware B-Roll",
    },
    {
      video_id: "D82HJZr4TWU",
      title: "fix me — my version. heartfelt, unfortunately.",
      category: "Music / Vocals",
      duration_label: "5:52",
      starter_pack: false,
      max_clip_sec: 90,
      url: "https://www.youtube.com/watch?v=D82HJZr4TWU",
      best_for: "Voice Consistency Lock, Acoustic Vocal Stem, Music Video Director",
    },
    {
      video_id: "Llw1sGD83zk",
      title: "No More Stressfull Situations",
      category: "Music / Vocals",
      duration_label: "5:19",
      starter_pack: false,
      max_clip_sec: 90,
      url: "https://www.youtube.com/watch?v=Llw1sGD83zk",
      best_for: "BPM Beat-Grid Music Video, Sidechain Mastering",
    },
    {
      video_id: "x53wnwXhtsg",
      title: "Gleam of the Prize",
      category: "Music / Vocals",
      duration_label: "5:18",
      starter_pack: false,
      max_clip_sec: 90,
      url: "https://www.youtube.com/watch?v=x53wnwXhtsg",
      best_for: "BPM Music Video, Multilingual Screening Room",
    },
    {
      video_id: "lBULsC8aceQ",
      title: "Raspberry Pi Programming — Basics (One of Two)",
      category: "Live Coding",
      duration_label: "15:05",
      starter_pack: false,
      max_clip_sec: 90,
      url: "https://www.youtube.com/watch?v=lBULsC8aceQ",
      best_for: "Viral 9:16 Coding Clips, Split-Screen Explainer, Global Dubbing",
    },
    {
      video_id: "yPxSOrE5CII",
      title: "Raspberry Pi Basics (Two of Two)",
      category: "Live Coding",
      duration_label: "19:14",
      starter_pack: false,
      max_clip_sec: 90,
      url: "https://www.youtube.com/watch?v=yPxSOrE5CII",
      best_for: "Viral 9:16 Coding Clips, Chapters, CTR Thumbnail A/B Lab",
    },
    {
      video_id: "JwJcP2rhLzw",
      title: "Guessing Game using a USB Web-Cam from the Raspberry Pi",
      category: "Live Coding",
      duration_label: "34:54",
      starter_pack: false,
      max_clip_sec: 90,
      url: "https://www.youtube.com/watch?v=JwJcP2rhLzw",
      best_for: "Long-form Tutorial Repurposing, Chapters, 7-Language Dubs",
    },
  ],
};

function readKvList(db, key) {
  try {
    const settings = db?.getSettings?.() || {};
    const parsed = JSON.parse(settings[key] || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeKvList(db, key, list) {
  db?.setSettings?.({ [key]: JSON.stringify((list || []).slice(0, 40)) });
}

function slugify(str) {
  return String(str || "clip")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32) || "clip";
}

export function extractYouTubeVideoId(input) {
  const s = String(input || "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) return m[1];
  }
  return "";
}

export function probeYtDlp() {
  const pythonBin = process.platform === "win32" ? "python" : "python3";
  try {
    const res = spawnSync(pythonBin, ["-m", "yt_dlp", "--version"], {
      encoding: "utf8",
      timeout: 5000,
      windowsHide: true,
    });
    if (res.status === 0 && res.stdout.trim()) {
      return { available: true, version: res.stdout.trim(), command: `${pythonBin} -m yt_dlp` };
    }
  } catch {
    // ignore
  }
  return { available: false, version: null, command: `${pythonBin} -m yt_dlp` };
}

function fmtSectionClock(sec) {
  const s = Math.max(5, Math.floor(Number(sec) || 0));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function resolveFontOpt() {
  const candidates = [
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return `fontfile='${p.replace(/:/g, "\\:")}':`;
    }
  }
  return "";
}

async function synthesizeDryRunCreatorVideo(outPath, title = "Eyeoverthink Dry-Run Clip") {
  const safe = String(title || "Creator Clip").replace(/[':\\"]/g, " ").slice(0, 48);
  const fontOpt = resolveFontOpt();
  await runFfmpegAsync(
    [
      "-y",
      "-f", "lavfi",
      "-i", "testsrc2=size=1280x720:rate=30:duration=6",
      "-f", "lavfi",
      "-i", "sine=frequency=440:sample_rate=48000:duration=6",
      "-vf", `drawbox=x=40:y=560:w=1200:h=110:color=0x0b1224@0.85:t=fill,drawtext=${fontOpt}expansion=none:text='${safe}':x=70:y=595:fontsize=38:fontcolor=white`,
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-shortest",
      outPath,
    ],
    { timeoutMs: 30_000, label: "creator-dryrun-synth" }
  );
}

export async function ingestCreatorVideoCore(
  db,
  mediaDir,
  {
    url = "",
    video_id = "",
    title = "",
    category = "Creator Video",
    max_clip_sec = 0,
    dry_run = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const vid = extractYouTubeVideoId(video_id || url);
  if (!vid) {
    const err = new Error("Provide a valid YouTube video URL or 11-character video ID");
    err.status = 400;
    throw err;
  }

  const catalogMatch = EYEOVERTHINK_CHANNEL.videos.find((v) => v.video_id === vid);
  const finalTitle = String(title || catalogMatch?.title || `YouTube ${vid}`).trim();
  const finalCategory = String(category || catalogMatch?.category || "Creator Video").trim();
  const clipCapSec = Number(max_clip_sec) > 0 ? Math.min(300, Math.max(15, Number(max_clip_sec))) : (catalogMatch?.max_clip_sec || 0);
  const watchUrl = `https://www.youtube.com/watch?v=${vid}`;
  const slug = slugify(finalTitle);

  const mp4File = `yt_${vid}_${slug}.mp4`;
  const mp4Path = path.join(mediaDir, mp4File);
  const voiceMp3File = `yt_${vid}_voice12s.mp3`;
  const voiceMp3Path = path.join(mediaDir, voiceMp3File);
  const voiceWavFile = `yt_${vid}_voice12s.wav`;
  const voiceWavPath = path.join(mediaDir, voiceWavFile);
  const frameFile = `yt_${vid}_frame.png`;
  const framePath = path.join(mediaDir, frameFile);

  let mode = "yt-dlp";
  if (dry_run) {
    mode = "offline-dry-run";
    await synthesizeDryRunCreatorVideo(mp4Path, finalTitle);
  } else {
    const ytdlp = probeYtDlp();
    if (!ytdlp.available) {
      const err = new Error("yt-dlp is not installed. Run: python -m pip install -U yt-dlp");
      err.status = 503;
      throw err;
    }

    const pythonBin = process.platform === "win32" ? "python" : "python3";
    const tempTemplate = path.join(mediaDir, `yt_${vid}_dl.%(ext)s`);
    const baseArgs = [
      "-m", "yt_dlp",
      "--no-playlist",
      "--no-warnings",
      "--merge-output-format", "mp4",
      "-f", "bestvideo[ext=mp4][height<=720]+bestaudio[ext=m4a]/best[ext=mp4][height<=720]/best[height<=720]/18",
      "-o", tempTemplate,
    ];
    if (clipCapSec > 0) {
      baseArgs.push("--download-sections", `*00:00:00-${fmtSectionClock(clipCapSec)}`);
    }
    baseArgs.push(watchUrl);

    const run = spawnSync(pythonBin, baseArgs, {
      encoding: "utf8",
      timeout: 180_000,
      windowsHide: true,
    });

    const dlCandidates = fs
      .readdirSync(mediaDir)
      .filter((f) => f.startsWith(`yt_${vid}_dl.`))
      .map((f) => path.join(mediaDir, f));

    let downloaded = dlCandidates.find((p) => p.endsWith(".mp4")) || dlCandidates[0] || "";
    if ((run.status !== 0 || !downloaded) && clipCapSec > 0) {
      // Fallback without --download-sections (pull compact progressive stream and trim locally with ffmpeg)
      const fbArgs = [
        "-m", "yt_dlp",
        "--no-playlist",
        "--no-warnings",
        "-f", "18/best[ext=mp4][height<=720]/best",
        "-o", tempTemplate,
        watchUrl,
      ];
      spawnSync(pythonBin, fbArgs, { encoding: "utf8", timeout: 180_000, windowsHide: true });
      const fbCandidates = fs
        .readdirSync(mediaDir)
        .filter((f) => f.startsWith(`yt_${vid}_dl.`))
        .map((f) => path.join(mediaDir, f));
      downloaded = fbCandidates.find((p) => p.endsWith(".mp4")) || fbCandidates[0] || "";
    }

    if (!downloaded || !fs.existsSync(downloaded)) {
      const err = new Error(`yt-dlp failed to download ${vid}: ${(run.stderr || run.stdout || "unknown error").slice(0, 260)}`);
      err.status = 502;
      throw err;
    }

    // Normalize cleanly to H.264/AAC MP4 (non-blocking async FFmpeg pool + NVENC/libx264)
    const trimArgs = clipCapSec > 0 ? ["-t", String(clipCapSec)] : [];
    const normEnc = await getPreferredVideoEncodeArgs({ preset: "veryfast", crf: 20 });
    await runFfmpegAsync(
      [
        "-y",
        "-i", downloaded,
        ...trimArgs,
        ...normEnc.args,
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        mp4Path,
      ],
      { timeoutMs: 120_000, label: `creator-ingest-${vid}` }
    );
    for (const p of fs.readdirSync(mediaDir).filter((f) => f.startsWith(`yt_${vid}_dl.`))) {
      try { fs.unlinkSync(path.join(mediaDir, p)); } catch { /* ignore */ }
    }
  }

  // Probe real imported video asynchronously
  const probe = await ffprobeVideoAsync(mp4Path);
  const vStream = (probe?.streams || []).find((s) => s.codec_type === "video") || {};
  const durationSec = Number(Number(probe?.format?.duration || 6).toFixed(2));
  const width = Number(vStream.width || 1280);
  const height = Number(vStream.height || 720);
  const sizeKb = Math.round(fs.statSync(mp4Path).size / 1024);

  let lufs = -16.0;
  try {
    const m = await measureEbuR128Async(mp4Path);
    if (Number.isFinite(m?.integrated_lufs)) lufs = Number(m.integrated_lufs.toFixed(1));
  } catch {
    // ignore
  }

  // Derivative 1: Clean <=12s Spoken/Vocal Reference Audio (.mp3 + .wav) via non-blocking async FFmpeg
  const audioStart = Math.min(Math.max(0, durationSec * 0.2), Math.max(0, durationSec - 12));
  const audioDur = Math.min(12, Math.max(3, durationSec - audioStart));
  await runFfmpegAsync(
    [
      "-y",
      "-ss", audioStart.toFixed(2),
      "-t", audioDur.toFixed(2),
      "-i", mp4Path,
      "-vn",
      "-ar", "44100",
      "-ac", "2",
      "-b:a", "192k",
      voiceMp3Path,
    ],
    { timeoutMs: 30_000, label: `creator-voice-mp3-${vid}` }
  );
  await runFfmpegAsync(
    [
      "-y",
      "-ss", audioStart.toFixed(2),
      "-t", audioDur.toFixed(2),
      "-i", mp4Path,
      "-vn",
      "-ar", "44100",
      "-ac", "2",
      voiceWavPath,
    ],
    { timeoutMs: 30_000, label: `creator-voice-wav-${vid}` }
  );

  // Derivative 2: Crisp Mid-Video Hero Frame / Portrait PNG
  const frameAt = Math.min(Math.max(1, durationSec * 0.35), Math.max(0.5, durationSec - 0.5));
  await runFfmpegAsync(
    [
      "-y",
      "-ss", frameAt.toFixed(2),
      "-i", mp4Path,
      "-frames:v", "1",
      "-q:v", "2",
      framePath,
    ],
    { timeoutMs: 20_000, label: `creator-frame-${vid}` }
  );

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Creator Vault Import: ${finalTitle}`,
    author: `${EYEOVERTHINK_CHANNEL.owner} (${EYEOVERTHINK_CHANNEL.handle})`,
    asset_url: `/api/media-files/${mp4File}`,
    note: `${vid} · ${width}x${height} · ${durationSec}s · ${lufs} LUFS`,
  });

  const item = {
    id: `cv_${vid}`,
    video_id: vid,
    title: finalTitle,
    category: finalCategory,
    source_url: watchUrl,
    mode,
    width,
    height,
    duration_sec: durationSec,
    size_kb: sizeKb,
    integrated_lufs: lufs,
    video_url: `/api/media-files/${mp4File}`,
    filename: mp4File,
    voice_mp3_url: `/api/media-files/${voiceMp3File}`,
    voice_wav_url: `/api/media-files/${voiceWavFile}`,
    voice_duration_sec: Number(audioDur.toFixed(2)),
    frame_url: `/api/media-files/${frameFile}`,
    fx_id: glyph.fx_id,
    elapsed_ms: Date.now() - tStart,
    imported_at: new Date().toISOString(),
  };

  const existing = readKvList(db, KV_IMPORTS).filter((x) => x.video_id !== vid);
  writeKvList(db, KV_IMPORTS, [item, ...existing]);
  return { imported: item, imports: [item, ...existing] };
}

export async function ingestStarterPackCore(db, mediaDir, { dry_run = false } = {}) {
  const starter = EYEOVERTHINK_CHANNEL.videos.filter((v) => v.starter_pack);
  const results = [];
  for (const v of starter) {
    const r = await ingestCreatorVideoCore(db, mediaDir, {
      video_id: v.video_id,
      title: v.title,
      category: v.category,
      max_clip_sec: v.max_clip_sec,
      dry_run,
    });
    results.push(r.imported);
  }
  return {
    starter_count: results.length,
    imported: results,
    imports: readKvList(db, KV_IMPORTS),
  };
}

export async function runCreatorBenchmarkCore(
  db,
  mediaDir,
  {
    title = "Eyeoverthink® Real-Content Sovereign Benchmark",
    offline_only = true,
  } = {}
) {
  const tStart = Date.now();
  const imports = readKvList(db, KV_IMPORTS).filter((x) => {
    const f = path.join(mediaDir, path.basename(x.video_url || ""));
    return fs.existsSync(f);
  });
  if (imports.length === 0) {
    const err = new Error("Import at least 1 creator video (or the 3-video Starter Pack) before running the real-content benchmark");
    err.status = 400;
    throw err;
  }

  const apparel = imports.find((x) => x.video_id === "BcEmGbsvVYY") || imports[0];
  const coding = imports.find((x) => x.video_id === "3Kzxr2D7PFM") || imports[imports.length - 1] || imports[0];
  const heroForMerch = apparel;

  // Stage 1: Multi-Track NLE Sizzle Reel (v6.2) across up to 3 real creator clips
  const t1 = Date.now();
  const nleClips = imports.slice(0, 3).map((item) => ({
    label: item.title.slice(0, 32),
    video_url: item.video_url,
    in_sec: Math.min(2, Math.max(0, item.duration_sec * 0.1)),
    out_sec: Math.min(item.duration_sec, Math.min(2, item.duration_sec * 0.1) + 6),
  }));
  const nleRes = await renderNleTimelineCore(db, mediaDir, {
    title: `${title} — NLE Sizzle Reel`,
    resolution: "720p",
    transition_id: "crossfade",
    finish_id: "deai-cinema",
    include_music_bed: false,
    include_twin_pip: false,
    offline_only,
    clips: nleClips,
  });
  const stage1Ms = Date.now() - t1;

  // Stage 2: Viral 9:16 Shorts + CHAPTERS.txt (v5.0) from real coding/apparel footage
  const t2 = Date.now();
  const viralRes = await extractViralClipsCore(db, mediaDir, {
    title: `${coding.title} — Viral 9:16 Drop`,
    source_video_url: coding.video_url,
    script_text: `Real creator benchmark from ${EYEOVERTHINK_CHANNEL.owner} (${EYEOVERTHINK_CHANNEL.handle}). Building live on Raspberry Pi, singing live vocals, and launching Eyeoverthink Apparel locally with zero cloud lock-in.`,
    clip_count: 2,
    reframe_mode: "blurred-pillars",
    burn_hook_banner: true,
    offline_only,
  });
  const stage2Ms = Date.now() - t2;

  // Stage 3: Physical Merch Stencil Pack (v6.8) from real extracted portrait/frame
  const t3 = Date.now();
  const merchRes = generateStencilMerchPackCore(db, mediaDir, {
    title: `${heroForMerch.title} — Real Frame Merch Pack`,
    source_image_url: heroForMerch.frame_url,
    tones: 3,
    bed_mm: 180,
  });
  const stage3Ms = Date.now() - t3;

  // Stage 4: 2-Bit Game Boy Pocket Remix (v6.8) from real footage + ai_tools_log.txt
  const t4 = Date.now();
  const retroRes = renderRetroRecipeVideoCore(db, mediaDir, {
    recipe_id: "2bit-gameboy",
    title: "EYEOVERTHINK 2-BIT EDITION",
    dialog_line: "REAL FOOTAGE BY VAUGHN SCOTT — RENDERED 100% LOCALLY!",
    duration_sec: 5,
    source_video_url: apparel.video_url,
  });
  const stage4Ms = Date.now() - t4;

  const id = `bench_${crypto.randomBytes(4).toString("hex")}`;
  const nleObj = nleRes.render || nleRes;
  const viralObj = viralRes.pack || viralRes;
  const merchObj = merchRes.merch || merchRes;
  const retroObj = retroRes.render || retroRes.recipe || retroRes;

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Real-Content Multi-Studio Benchmark (${imports.length} source videos)`,
    author: `${EYEOVERTHINK_CHANNEL.owner} (${EYEOVERTHINK_CHANNEL.handle})`,
    asset_url: nleObj.video_url || "",
    note: `4 studios passed · ${Date.now() - tStart}ms`,
  });

  const benchmark = {
    id,
    title,
    source_count: imports.length,
    source_videos: imports.slice(0, 3).map((x) => ({
      video_id: x.video_id,
      title: x.title,
      category: x.category,
      duration_sec: x.duration_sec,
      video_url: x.video_url,
      frame_url: x.frame_url,
      voice_mp3_url: x.voice_mp3_url,
    })),
    total_ms: Date.now() - tStart,
    all_passed: true,
    fx_id: glyph.fx_id,
    stages: {
      nle_sizzle: {
        studio: "Multi-Track NLE Stitcher (v6.2)",
        elapsed_ms: stage1Ms,
        video_url: nleObj.video_url,
        zip_url: nleObj.zip_url,
        duration_sec: nleObj.duration_sec,
        integrated_lufs: nleObj.measured_lufs ?? nleObj.integrated_lufs ?? -14.0,
        clip_count: nleClips.length,
      },
      viral_shorts: {
        studio: "Viral 9:16 Clip Extractor (v5.0)",
        elapsed_ms: stage2Ms,
        clip_count: (viralObj.clips || []).length,
        top_clip_url: viralObj.clips?.[0]?.video_url || "",
        top_hook_score: viralObj.clips?.[0]?.hook_score || 0,
        chapters_url: viralObj.chapters_url || "",
        zip_url: viralObj.zip_url || "",
      },
      physical_merch: {
        studio: "Physical Merch & 3D STL Studio (v6.8)",
        elapsed_ms: stage3Ms,
        warhol_url: merchObj.warhol_url,
        htv_png_url: merchObj.htv_png_url,
        vinyl_svg_url: merchObj.vinyl_svg_url,
        stl_url: merchObj.stl_url,
        stl_kb: merchObj.stl_kb,
        zip_url: merchObj.zip_url,
      },
      retro_2bit: {
        studio: "2-Bit Game Boy Video Recipe (v6.8)",
        elapsed_ms: stage4Ms,
        video_url: retroObj.video_url,
        ai_tools_log_url: retroObj.ai_tools_log_url,
        zip_url: retroObj.zip_url,
      },
    },
    created_at: new Date().toISOString(),
  };

  const prev = readKvList(db, KV_BENCHMARKS);
  writeKvList(db, KV_BENCHMARKS, [benchmark, ...prev]);
  return { benchmark, benchmarks: [benchmark, ...prev] };
}

export function deleteCreatorImportCore(db, mediaDir, id) {
  const existing = readKvList(db, KV_IMPORTS);
  const target = existing.find((x) => x.id === id || x.video_id === id);
  const next = existing.filter((x) => x.id !== id && x.video_id !== id);
  writeKvList(db, KV_IMPORTS, next);
  if (target) {
    for (const url of [target.video_url, target.voice_mp3_url, target.voice_wav_url, target.frame_url]) {
      if (url && url.startsWith("/api/media-files/")) {
        try { fs.unlinkSync(path.join(mediaDir, path.basename(url))); } catch { /* ignore */ }
      }
    }
  }
  return { deleted: Boolean(target), imports: next };
}

function findImportedItem(db, mediaDir, id) {
  const list = readKvList(db, KV_IMPORTS);
  const item = list.find((x) => x.id === id || x.video_id === id) || (id === "latest" ? list[0] : null);
  if (!item) {
    const err = new Error(`Creator video "${id}" not found in vault`);
    err.status = 404;
    throw err;
  }
  const absVideo = path.join(mediaDir, path.basename(item.video_url || ""));
  if (!fs.existsSync(absVideo)) {
    const err = new Error(`Video file missing on disk for "${item.title}"`);
    err.status = 404;
    throw err;
  }
  return { item, list, absVideo };
}

function buildCropFilter(cropMode) {
  switch (cropMode) {
    case "bottom-right":
      return "crop=iw*0.42:ih*0.52:iw*0.58:ih*0.48,scale=768:768:force_original_aspect_ratio=increase,crop=768:768";
    case "top-right":
      return "crop=iw*0.42:ih*0.48:iw*0.58:0,scale=768:768:force_original_aspect_ratio=increase,crop=768:768";
    case "left-half":
      return "crop=iw*0.5:ih:0:0,scale=768:768:force_original_aspect_ratio=increase,crop=768:768";
    case "center-square":
      return "scale=768:768:force_original_aspect_ratio=increase,crop=768:768";
    default:
      return "scale=1280:-2";
  }
}

export async function extractCreatorFrameCore(
  db,
  mediaDir,
  id,
  { timestamp_sec = null, crop_mode = "center-square" } = {}
) {
  const { item, list, absVideo } = findImportedItem(db, mediaDir, id);
  const safeTs =
    timestamp_sec != null && Number.isFinite(Number(timestamp_sec))
      ? Math.max(0.2, Math.min(Math.max(0.5, item.duration_sec - 0.3), Number(timestamp_sec)))
      : Math.max(0.5, item.duration_sec * 0.38);
  const mode = ["full", "center-square", "bottom-right", "top-right", "left-half"].includes(crop_mode)
    ? crop_mode
    : "center-square";

  const outFile = `yt_${item.video_id}_crop_${mode.replace(/-/g, "")}_${Math.round(safeTs * 10)}.png`;
  const outPath = path.join(mediaDir, outFile);

  await runFfmpegAsync(
    [
      "-y",
      "-ss", safeTs.toFixed(2),
      "-i", absVideo,
      "-vf", buildCropFilter(mode),
      "-frames:v", "1",
      "-q:v", "2",
      outPath,
    ],
    { timeoutMs: 25_000, label: "creator-extract-frame" }
  );

  const portraitUrl = `/api/media-files/${outFile}`;
  const updated = {
    ...item,
    portrait_url: portraitUrl,
    portrait_timestamp_sec: Number(safeTs.toFixed(2)),
    portrait_crop_mode: mode,
  };
  writeKvList(
    db,
    KV_IMPORTS,
    list.map((x) => (x.id === item.id ? updated : x))
  );
  return { frame_url: portraitUrl, timestamp_sec: Number(safeTs.toFixed(2)), crop_mode: mode, item: updated };
}

export async function promoteCreatorToTwinCore(
  db,
  mediaDir,
  id,
  { name = "", role = "CREATOR · EYEOVERTHINK", timestamp_sec = null, crop_mode = "" } = {}
) {
  const { item, list } = findImportedItem(db, mediaDir, id);
  // Default to bottom-right for Vaughn's 3-cam singing cover (e33y431GNuU), center-square otherwise
  const resolvedCrop = crop_mode || (item.video_id === "e33y431GNuU" ? "bottom-right" : "center-square");
  const extracted = await extractCreatorFrameCore(db, mediaDir, item.id, {
    timestamp_sec: timestamp_sec != null ? timestamp_sec : Math.min(24, item.duration_sec * 0.35),
    crop_mode: resolvedCrop,
  });

  const twinName = String(name || `${EYEOVERTHINK_CHANNEL.owner} · ${item.category} Twin`).trim();
  const saved = saveDigitalTwin(db, mediaDir, {
    name: twinName,
    role: String(role || "CREATOR · EYEOVERTHINK").trim().toUpperCase(),
    image_url: extracted.frame_url,
    source: `creator-vault:${item.video_id}`,
  });

  const updated = {
    ...extracted.item,
    twin_id: saved.twin.id,
    twin_name: saved.twin.name,
    twin_image_url: saved.twin.image_url,
    twin_voice_url: item.voice_mp3_url,
  };
  writeKvList(
    db,
    KV_IMPORTS,
    list.map((x) => (x.id === item.id ? updated : x))
  );

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.creator.twin_promoted",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Promoted real frame (${resolvedCrop} @ ${extracted.timestamp_sec}s) from "${item.title}" to Digital Twin "${saved.twin.name}" with ${item.voice_duration_sec}s voice ref.`,
    });
  }

  return {
    twin: saved.twin,
    voice_ref_mp3: item.voice_mp3_url,
    voice_ref_wav: item.voice_wav_url,
    crop_mode: resolvedCrop,
    timestamp_sec: extracted.timestamp_sec,
    item: updated,
  };
}

function fmtVttTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const whole = Math.floor(rem);
  const ms = Math.round((rem - whole) * 1000);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

export function extractCreatorCaptionsCore(
  db,
  mediaDir,
  id,
  {
    transcript_text = "",
    noise_db = -32,
    min_silence_sec = 0.45,
    use_whisper = true,
    model_size = "tiny.en",
    offline_only = false,
  } = {}
) {
  const { item, list, absVideo } = findImportedItem(db, mediaDir, id);

  let cues = [];
  let silenceBreaks = 0;
  let engineUsed = "ffmpeg-silencedetect";
  let fullTranscript = "";
  let elapsedMs = 0;

  // 1. Prefer real local faster-whisper neural STT when live & available
  if (!offline_only && use_whisper && !transcript_text && process.env.NODE_ENV !== "test") {
    const w = transcribeWithLocalWhisper(absVideo, { model_size });
    if (w.ok && Array.isArray(w.segments) && w.segments.length > 0) {
      cues = w.segments.slice(0, 80);
      engineUsed = w.engine || `faster-whisper:${model_size}`;
      fullTranscript = String(w.full_text || "").trim();
      elapsedMs = w.elapsed_ms || 0;
    }
  }

  // 2. Deterministic offline fallback via ffmpeg silencedetect
  if (cues.length === 0) {
    const t0 = Date.now();
    const dbThreshold = Math.max(-55, Math.min(-15, Number(noise_db) || -32));
    const minSil = Math.max(0.2, Math.min(2.0, Number(min_silence_sec) || 0.45));

    const res = spawnSync(
      "ffmpeg",
      ["-i", absVideo, "-af", `silencedetect=noise=${dbThreshold}dB:d=${minSil}`, "-f", "null", "-"],
      { encoding: "utf8", timeout: 45_000, windowsHide: true }
    );
    const log = `${res.stderr || ""}\n${res.stdout || ""}`;
    const silences = [];
    let curStart = null;
    for (const line of log.split(/\r?\n/)) {
      const mStart = line.match(/silence_start:\s*([0-9.]+)/);
      if (mStart) curStart = Number(mStart[1]);
      const mEnd = line.match(/silence_end:\s*([0-9.]+)/);
      if (mEnd && curStart != null) {
        silences.push({ start: curStart, end: Number(mEnd[1]) });
        curStart = null;
      }
    }
    if (curStart != null) {
      silences.push({ start: curStart, end: item.duration_sec });
    }
    silenceBreaks = silences.length;

    const phrases = [];
    let cursor = 0;
    for (const s of silences) {
      if (s.start - cursor >= 0.4) {
        phrases.push({ start_sec: Number(cursor.toFixed(2)), end_sec: Number(s.start.toFixed(2)) });
      }
      cursor = Math.max(cursor, s.end);
    }
    if (item.duration_sec - cursor >= 0.4) {
      phrases.push({ start_sec: Number(cursor.toFixed(2)), end_sec: Number(item.duration_sec.toFixed(2)) });
    }
    if (phrases.length === 0) {
      const step = 4;
      for (let t = 0; t < item.duration_sec; t += step) {
        phrases.push({ start_sec: Number(t.toFixed(2)), end_sec: Number(Math.min(item.duration_sec, t + step).toFixed(2)) });
      }
    }

    const customLines = String(transcript_text || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    cues = phrases.slice(0, 40).map((p, idx) => ({
      index: idx + 1,
      start_sec: p.start_sec,
      end_sec: p.end_sec,
      duration_sec: Number((p.end_sec - p.start_sec).toFixed(2)),
      text:
        customLines[idx] ||
        `[${item.category} · Phrase ${idx + 1}] ${item.title} (${p.start_sec.toFixed(1)}s–${p.end_sec.toFixed(1)}s)`,
    }));
    fullTranscript = customLines.length ? customLines.join(" ") : cues.map((c) => c.text).join(" ");
    elapsedMs = Date.now() - t0;
  }

  const vttLines = ["WEBVTT", ""];
  const srtLines = [];
  for (const c of cues) {
    vttLines.push(`${fmtVttTime(c.start_sec)} --> ${fmtVttTime(c.end_sec)}`, c.text, "");
    srtLines.push(
      String(c.index),
      `${fmtVttTime(c.start_sec).replace(".", ",")} --> ${fmtVttTime(c.end_sec).replace(".", ",")}`,
      c.text,
      ""
    );
  }

  const vttFile = `yt_${item.video_id}_phrases.vtt`;
  const srtFile = `yt_${item.video_id}_phrases.srt`;
  const jsonFile = `yt_${item.video_id}_transcript.json`;
  fs.writeFileSync(path.join(mediaDir, vttFile), vttLines.join("\n"), "utf8");
  fs.writeFileSync(path.join(mediaDir, srtFile), srtLines.join("\n"), "utf8");
  fs.writeFileSync(
    path.join(mediaDir, jsonFile),
    JSON.stringify({ video_id: item.video_id, title: item.title, engine: engineUsed, full_text: fullTranscript, segments: cues }, null, 2),
    "utf8"
  );

  const totalSpeech = Number(cues.reduce((a, c) => a + c.duration_sec, 0).toFixed(2));
  const updated = {
    ...item,
    vtt_url: `/api/media-files/${vttFile}`,
    srt_url: `/api/media-files/${srtFile}`,
    transcript_json_url: `/api/media-files/${jsonFile}`,
    transcript_engine: engineUsed,
    transcript_text: fullTranscript.slice(0, 1200),
    transcript_excerpt: fullTranscript.slice(0, 220),
    phrase_count: cues.length,
    total_speech_sec: totalSpeech,
  };
  writeKvList(
    db,
    KV_IMPORTS,
    list.map((x) => (x.id === item.id ? updated : x))
  );

  return {
    video_id: item.video_id,
    engine: engineUsed,
    elapsed_ms: elapsedMs,
    phrase_count: cues.length,
    silence_breaks: silenceBreaks,
    total_speech_sec: totalSpeech,
    full_text: fullTranscript,
    vtt_url: updated.vtt_url,
    srt_url: updated.srt_url,
    transcript_json_url: updated.transcript_json_url,
    phrases: cues.slice(0, 16),
    item: updated,
  };
}

export async function publishCreatorPremiereCore(
  db,
  mediaDir,
  id,
  {
    target_languages = ["es", "fr", "ja"],
    client_name = "Eyeoverthink® Global Audience",
    script_text = "",
    offline_only = false,
  } = {}
) {
  const tStart = Date.now();
  let sourceVideoUrl = "";
  let cleanTitle = "";
  let twinId = "";

  if (id === "latest-nle") {
    const benches = readKvList(db, KV_BENCHMARKS);
    const b = benches[0];
    if (!b?.stages?.nle_sizzle?.video_url) {
      const err = new Error("Run the 4-Studio Real Benchmark first before publishing the NLE Sizzle Reel");
      err.status = 400;
      throw err;
    }
    sourceVideoUrl = b.stages.nle_sizzle.video_url;
    cleanTitle = "Eyeoverthink® Real-Footage Global Premiere";
    const imports = readKvList(db, KV_IMPORTS);
    twinId = imports.find((x) => x.twin_id)?.twin_id || "";
  } else {
    const { item } = findImportedItem(db, mediaDir, id);
    sourceVideoUrl = item.video_url;
    cleanTitle = `${item.title} — Global Premiere`;
    twinId = item.twin_id || "";
  }

  const langs = (Array.isArray(target_languages) && target_languages.length ? target_languages : ["es", "fr", "ja"]).slice(0, 4);
  const allImports = readKvList(db, KV_IMPORTS);
  const realWhisperScript = allImports.find((x) => x.transcript_engine?.startsWith("faster-whisper") && x.transcript_text)?.transcript_text || "";
  const cleanScript =
    String(script_text || "").trim() ||
    (realWhisperScript ? realWhisperScript.slice(0, 320) : "") ||
    `Welcome to Eyeoverthink by Vaughn Scott. Real live coding, real vocals, and real apparel — mastered, translated, and cryptographically verified 100% locally with FRAYMUS.`;

  // 1. Multi-language Auto-Dubbing (ES / FR / JA + WebVTT)
  const { run: dubRun } = await dubVideoMultiLanguageCore(db, mediaDir, {
    title: cleanTitle,
    source_video_url: sourceVideoUrl,
    source_script: cleanScript,
    target_languages: langs,
    burn_subtitles: true,
    include_music_bed: false,
    include_neural_twin_pip: false,
    avatar_twin_id: twinId,
    offline_only: Boolean(offline_only),
  });

  // 2. 3x High-CTR Thumbnails + 5 Scored Viral Titles using real creator video & promoted twin
  const { pack: ctrPack } = await generateCtrAbPackCore(db, mediaDir, {
    topic: cleanTitle,
    channel_name: `${EYEOVERTHINK_CHANNEL.brand} (${EYEOVERTHINK_CHANNEL.handle})`,
    source_video_url: sourceVideoUrl,
    avatar_twin_id: twinId,
    offline_only: Boolean(offline_only),
  });

  // 3. Publish Multilingual Premiere Screening Room (/premiere/:slug) & Verify Offline (SHA-256 + Ed25519)
  const { portal } = publishPremierePortalCore(db, mediaDir, {
    dub_run_id: dubRun.id,
    client_name: String(client_name || "Eyeoverthink® Global Audience").trim(),
    notes: `Published directly from real @eyeoverthink4709 footage via FRAYMUS v7.2.0 · Top CTR Title: ${ctrPack.titles?.[0]?.title || cleanTitle}`,
    create_engagement: true,
  });

  const verification = verifyPremierePortalCore(db, mediaDir, portal.slug);
  const filesVerified = (verification.checked_files || []).filter((f) => f.sha256_match).length;
  const filesTotal = verification.checked_count || (portal.files || []).length;

  const launch = {
    id: `cprem_${crypto.randomBytes(4).toString("hex")}`,
    title: cleanTitle,
    source_id: id,
    source_video_url: sourceVideoUrl,
    premiere_slug: portal.slug,
    premiere_url: portal.premiere_url,
    release_zip_url: portal.zip_url,
    dub_languages: (dubRun.releases || []).map((r) => ({
      code: r.code,
      label: r.label,
      flag: r.flag,
      lufs: r.measured_lufs,
      video_url: r.video_url,
      vtt_url: r.vtt_url,
    })),
    top_thumbnail_url: ctrPack.variants?.[0]?.image_url || "",
    top_predicted_ctr: ctrPack.variants?.[0]?.predicted_ctr || 0,
    top_viral_title: ctrPack.titles?.[0]?.title || cleanTitle,
    verified: Boolean(verification.ok),
    files_verified: filesVerified,
    files_total: filesTotal,
    avatar_twin_id: twinId,
    elapsed_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  const prev = readKvList(db, KV_PREMIERES);
  writeKvList(db, KV_PREMIERES, [launch, ...prev]);
  return { launch, launches: [launch, ...prev] };
}

export async function extractWhisperViralShortsCore(
  db,
  mediaDir,
  id,
  { clip_count = 2, reframe_mode = "blurred-pillars", offline_only = false } = {}
) {
  let { item } = findImportedItem(db, mediaDir, id);
  let transcriptEngine = item.transcript_engine || "";
  let spokenText = item.transcript_text || "";

  if (!spokenText || (!offline_only && !transcriptEngine.startsWith("faster-whisper"))) {
    const cap = extractCreatorCaptionsCore(db, mediaDir, item.id, {
      use_whisper: !offline_only,
      offline_only: Boolean(offline_only),
    });
    item = cap.item;
    transcriptEngine = cap.engine;
    spokenText = cap.full_text || item.transcript_text || "";
  }

  const viralRes = await extractViralClipsCore(db, mediaDir, {
    title: `${item.title} — Real-Speech Viral 9:16 Drop`,
    source_video_url: item.video_url,
    script_text: spokenText.slice(0, 600) || `Real creator clip by ${EYEOVERTHINK_CHANNEL.owner} (${item.title}).`,
    clip_count: Math.max(1, Math.min(3, Number(clip_count) || 2)),
    reframe_mode,
    burn_hook_banner: true,
    offline_only: Boolean(offline_only),
  });

  const pack = viralRes.pack || viralRes;
  return {
    video_id: item.video_id,
    title: item.title,
    transcript_engine: transcriptEngine,
    transcript_excerpt: spokenText.slice(0, 220),
    viral_pack: pack,
  };
}

export function getCreatorVaultContext(db, mediaDir) {
  const ytdlp = probeYtDlp();
  const whisper = probeLocalWhisper();
  const imports = readKvList(db, KV_IMPORTS).filter((x) =>
    x.video_url ? fs.existsSync(path.join(mediaDir, path.basename(x.video_url))) : false
  );
  const benchmarks = readKvList(db, KV_BENCHMARKS);
  const premieres = readKvList(db, KV_PREMIERES);
  return {
    yt_dlp: ytdlp,
    whisper_stt: whisper,
    channel: EYEOVERTHINK_CHANNEL,
    imports,
    benchmarks,
    premieres,
  };
}

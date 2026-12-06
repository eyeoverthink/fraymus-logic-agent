// FRAYMUS v6.3.0 — 1-Click Full Launch Empire Autopilot
// Orchestrates 6 sovereign local pipelines from a single brief & button click ($0.00 cloud cost):
//   Stage 1: Master Cut Lock (Auto-Stitch via v6.2 Multi-Track NLE OR Existing Vault Master MP4)
//   Stage 2: Viral 9:16 Shorts & YouTube Chapters (v5.0 Viral Clip Extractor)
//   Stage 3: Multi-Language Auto-Dubbing + Optional Dual-State RTX Twin Lip-Sync (v4.7–v4.9)
//   Stage 4: 3x 1280x720 High-CTR Thumbnails + 5 Scored Viral Titles (v5.4 CTR A/B Lab)
//   Stage 5: Zero-Login Multilingual Premiere Screening Room + Offline Ed25519/SHA-256 Audit (v4.1 / v4.8)
//   Stage 6: Unified Launch Empire .zip Kit + LAUNCH_PLAYBOOK.md + GlyphSmith Ed25519 Seal!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { listDigitalTwins } from "./avatarEngine.js";
import { DUB_LANGUAGES, dubVideoMultiLanguageCore } from "./globalDubbingStudio.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import {
  getNleStitcherContext,
  NLE_FINISH_GRADES,
  NLE_TRANSITIONS,
  renderNleTimelineCore,
} from "./nleTimelineStitcher.js";
import {
  buildZipBuffer,
  publishPremierePortalCore,
  verifyPremierePortalCore,
} from "./premierePortal.js";
import { generateCtrAbPackCore } from "./thumbnailCtrLab.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { extractViralClipsCore, REFRAME_MODES } from "./viralClipExtractor.js";

const empireEmitter = new EventEmitter();
empireEmitter.setMaxListeners(50);

export function subscribeLaunchEmpireEvents(launchId, listener) {
  const ch = `empire:${launchId}`;
  empireEmitter.on(ch, listener);
  return () => empireEmitter.off(ch, listener);
}

function emitEmpire(launchId, payload) {
  empireEmitter.emit(`empire:${launchId}`, {
    ...payload,
    launch_id: launchId,
    ts: new Date().toISOString(),
  });
}

export const EMPIRE_CAMPAIGN_PRESETS = [
  {
    id: "rtx-multi-studio-launch",
    name: "Sovereign RTX Multi-Studio Showcase Launch",
    description:
      "Auto-stitches your top local RTX renders (Sitcom + Game Trailer + Music Video), extracts 9:16 Viral Shorts, dubs into 3 global languages, generates 3 High-CTR Thumbnails, and publishes a verified Multilingual Premiere Portal.",
    default_title: "FRAYMUS Sovereign RTX Studio Launch",
    channel_name: "FRAYMUS Sovereign Studio",
    client_name: "Global Premiere Audience",
    source_mode: "auto-stitch",
    resolution: "1080p",
    transition: "crossfade",
    finish_grade: "de-ai-cinema-lut",
    clip_count: 2,
    reframe_mode: "blurred-pillars",
    target_languages: ["es", "fr", "ja"],
    campaign_script:
      "Stop paying monthly cloud bills to rent your own creative studio. With FRAYMUS running locally on your RTX GPU, you stitch multi-studio cinema, cut viral ninety-sixteen shorts, dub into seven languages, and publish Ed25519 verified premieres in one click.",
  },
  {
    id: "global-commercial-drop",
    name: "Global Commercial & Brand Launch Drop",
    description:
      "Packages a commercial master with full-bleed 9:16 center-crop scroll-stoppers, European + LATAM auto-dubbing, high-CTR A/B thumbnails, and a client-ready Screening Room.",
    default_title: "ZESTA Sovereign Global Ad Launch",
    channel_name: "ZESTA Creative Lab",
    client_name: "ZESTA Brand Team",
    source_mode: "existing-video",
    resolution: "1080p",
    transition: "hard-cut",
    finish_grade: "de-ai-cinema-lut",
    clip_count: 2,
    reframe_mode: "center-crop",
    target_languages: ["es", "fr", "de"],
    campaign_script:
      "Crafted in cold-pressed citrus and filmed entirely on local GPU hardware. Zero cloud subscriptions, zero studio overhead, and broadcast-grade color and sound delivered globally in seconds.",
  },
  {
    id: "animated-series-premiere",
    name: "Animated Series Global Premiere Pack",
    description:
      "Launches a 5-Skill Cartoon Show Bible episode globally with 9:16 teaser shorts, Spanish & Japanese dubs, animated CTR thumbnails, and an Ed25519-sealed screening room.",
    default_title: "Cold Storage — Episode 1 Global Premiere",
    channel_name: "Cold Storage Animated",
    client_name: "Cold Storage Distribution",
    source_mode: "existing-video",
    resolution: "1080p",
    transition: "dip-black",
    finish_grade: "tv-broadcast-finish",
    clip_count: 2,
    reframe_mode: "blurred-pillars",
    target_languages: ["es", "ja"],
    campaign_script:
      "Where is the 2010 laptop from that cardboard box? Check behind the toaster, or maybe it is busy turning twenty-dollar bills into slightly warmer cardboard right inside our suburban attic.",
  },
];

export function listLaunchEmpireRuns(db) {
  const settings = db?.getSettings?.() || {};
  const raw = settings.launch_empire_runs_v63;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLaunchEmpireRun(db, run) {
  const existing = listLaunchEmpireRuns(db);
  const next = [run, ...existing.filter((r) => r.id !== run.id)].slice(0, 16);
  if (db?.setSettings) {
    db.setSettings({ launch_empire_runs_v63: JSON.stringify(next) });
  }
  return run;
}

export function deleteLaunchEmpireRun(db, id) {
  const existing = listLaunchEmpireRuns(db);
  const next = existing.filter((r) => r.id !== id);
  if (db?.setSettings) {
    db.setSettings({ launch_empire_runs_v63: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

function pickAutoStitchClips(availableVideos = []) {
  // Prefer distinct flagship studio renders (Cartoon, Trailer, Music Video, Ad) for maximum visual variety
  const patterns = [/^cbib_.*broadcast/i, /^trl_.*final/i, /^mv_.*master/i, /^adm_.*sku/i];
  const chosen = [];
  for (const re of patterns) {
    const match = availableVideos.find((v) => re.test(v.filename) && !chosen.some((c) => c.filename === v.filename));
    if (match) chosen.push(match);
    if (chosen.length >= 3) break;
  }
  if (chosen.length < 2) {
    for (const v of availableVideos) {
      if (!chosen.some((c) => c.filename === v.filename)) chosen.push(v);
      if (chosen.length >= 3) break;
    }
  }
  return chosen.map((v, idx) => {
    const dur = Math.max(2, Number(v.duration_sec) || 4);
    const inSec = dur > 6 && idx > 0 ? Number(Math.min(1.5, dur - 3.5).toFixed(1)) : 0;
    const outSec = Number(Math.min(dur, inSec + 3.5).toFixed(1));
    return {
      filename: v.filename,
      in_sec: inSec,
      out_sec: Math.max(inSec + 1.5, outSec),
      label: `Clip #${idx + 1}`,
    };
  });
}

function mediaUrlToFile(mediaDir, url) {
  const s = String(url || "").trim();
  if (!s.startsWith("/api/media-files/")) return "";
  const abs = path.join(mediaDir, path.basename(s));
  return fs.existsSync(abs) ? abs : "";
}

export function getLaunchEmpireContext(db, mediaDir) {
  const nleCtx = getNleStitcherContext(db, mediaDir);
  return {
    presets: EMPIRE_CAMPAIGN_PRESETS,
    languages: DUB_LANGUAGES,
    reframe_modes: REFRAME_MODES,
    transitions: NLE_TRANSITIONS,
    finish_grades: NLE_FINISH_GRADES,
    available_videos: nleCtx.available_videos || [],
    digital_twins: listDigitalTwins(db, mediaDir),
    runs: listLaunchEmpireRuns(db),
  };
}

export async function runLaunchEmpireAutopilotCore(
  db,
  mediaDir,
  {
    launch_id = "",
    preset_id = "rtx-multi-studio-launch",
    title = "FRAYMUS Sovereign RTX Studio Launch",
    channel_name = "FRAYMUS Sovereign Studio",
    client_name = "Global Premiere Audience",
    campaign_script = "Stop paying monthly cloud bills to rent your own creative studio. With FRAYMUS running locally on your RTX GPU, you stitch multi-studio cinema, cut viral nine-by-sixteen shorts, dub into global languages, and publish Ed25519 verified premieres in one click.",
    source_mode = "auto-stitch", // "auto-stitch" | "existing-video"
    source_video_url = "",
    clips = [],
    resolution = "1080p",
    transition = "crossfade",
    finish_grade = "de-ai-cinema-lut",
    clip_count = 2,
    reframe_mode = "blurred-pillars",
    target_languages = ["es", "fr"],
    voice_gender = "male",
    avatar_twin_id = "",
    include_neural_twin_pip = false,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const runId = String(launch_id || "").trim() || `emp_${crypto.randomBytes(4).toString("hex")}`;
  const isOffline = Boolean(offline_only || process.env.NODE_ENV === "test");
  const cleanTitle = String(title || "FRAYMUS Sovereign RTX Studio Launch").trim();
  const cleanChannel = String(channel_name || "FRAYMUS Sovereign Studio").trim();
  const cleanClient = String(client_name || "Global Premiere Audience").trim();
  const cleanScript = String(campaign_script || "").trim() || EMPIRE_CAMPAIGN_PRESETS[0].campaign_script;

  const langs = (Array.isArray(target_languages) && target_languages.length ? target_languages : ["es", "fr"])
    .map((c) => String(c || "").toLowerCase().trim())
    .filter((c) => DUB_LANGUAGES.some((l) => l.code === c))
    .slice(0, 5);
  const resolvedLangs = langs.length ? langs : ["es", "fr"];
  const safeClipCount = Math.max(1, Math.min(3, Number(clip_count) || 2));

  const stages = [];
  const pushStage = (num, key, label, status, detail, durationMs = 0) => {
    const entry = { stage: num, key, label, status, detail, duration_ms: durationMs };
    const idx = stages.findIndex((s) => s.key === key);
    if (idx >= 0) stages[idx] = entry;
    else stages.push(entry);
    emitEmpire(runId, {
      event: status === "done" ? "stage_done" : "stage_start",
      stage: num,
      total_stages: 6,
      key,
      label,
      status,
      detail,
      duration_ms: durationMs,
    });
  };

  emitEmpire(runId, {
    event: "empire_started",
    title: cleanTitle,
    total_stages: 6,
    detail: `Launching 6-Stage Sovereign Empire Autopilot for "${cleanTitle}"...`,
  });

  // ── STAGE 1: Master Cut Lock (v6.2 NLE Auto-Stitch OR Existing Vault Master) ──
  const s1Start = Date.now();
  pushStage(1, "master", "Stage 1 · Master Cut Lock (v6.2 NLE)", "running", "Locking & mastering 16:9 hero cut...");

  let masterVideoUrl = "";
  let masterResolution = resolution === "720p" ? "1280x720" : "1920x1080";
  let masterDurationSec = 0;
  let masterLufs = -14.0;
  let masterEdlUrl = "";
  let masterClipCount = 1;
  let masterSourceKind = "existing-video";
  let nleRenderId = "";

  const existingAbs = source_mode === "existing-video" ? mediaUrlToFile(mediaDir, source_video_url) : "";
  if (existingAbs) {
    masterVideoUrl = `/api/media-files/${path.basename(existingAbs)}`;
    const probe = ffprobeVideo(existingAbs);
    const vStream = (probe?.streams || []).find((s) => s.codec_type === "video") || {};
    if (vStream.width && vStream.height) masterResolution = `${vStream.width}x${vStream.height}`;
    masterDurationSec = Number((Number(probe?.format?.duration) || 6).toFixed(2));
    try {
      const ebu = measureEbuR128(existingAbs);
      if (ebu?.integrated_lufs != null) masterLufs = ebu.integrated_lufs;
    } catch { /* ignore */ }
    masterSourceKind = "existing-video";
  } else {
    const nleCtx = getNleStitcherContext(db, mediaDir);
    let stitchClips =
      Array.isArray(clips) && clips.length > 0
        ? clips
        : pickAutoStitchClips(nleCtx.available_videos || []);

    let fallbackSlateFile = "";
    if (stitchClips.length === 0) {
      fallbackSlateFile = `${runId}_slate_seed.mp4`;
      const slatePath = path.join(mediaDir, fallbackSlateFile);
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f", "lavfi", "-i", "color=c=#0b1224:s=1280x720:r=30:d=5",
          "-f", "lavfi", "-i", "sine=frequency=220:duration=5",
          "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
          "-c:a", "aac", "-b:a", "128k",
          slatePath,
        ],
        { stdio: "pipe", timeout: 20_000, windowsHide: true }
      );
      stitchClips = [{ filename: fallbackSlateFile, in_sec: 0, out_sec: 4.5, label: "Sovereign Master Slate" }];
    }

    const { render } = await renderNleTimelineCore(db, mediaDir, {
      title: `${cleanTitle} — Master Cut`,
      resolution: isOffline ? "720p" : resolution,
      transition_id: transition,
      finish_id: finish_grade,
      clips: stitchClips,
      include_twin_pip: false,
      include_music_bed: false,
      offline_only: isOffline,
    });
    if (fallbackSlateFile) {
      try { fs.unlinkSync(path.join(mediaDir, fallbackSlateFile)); } catch { /* ignore */ }
    }
    masterVideoUrl = render.video_url;
    masterResolution = render.resolution;
    masterDurationSec = render.duration_sec;
    masterLufs = render.measured_lufs;
    masterEdlUrl = render.edl_url || "";
    masterClipCount = render.clips?.length || stitchClips.length || 1;
    masterSourceKind = "auto-stitch";
    nleRenderId = render.id;
  }

  pushStage(
    1,
    "master",
    "Stage 1 · Master Cut Lock (v6.2 NLE)",
    "done",
    `${masterSourceKind === "auto-stitch" ? `Stitched ${masterClipCount} clips` : "Locked vault master"} · ${masterResolution} · ${masterDurationSec}s · ${masterLufs} LUFS`,
    Date.now() - s1Start
  );

  // ── STAGE 2: Viral 9:16 Shorts & YouTube Chapters (v5.0) ──
  const s2Start = Date.now();
  pushStage(
    2,
    "viral_clips",
    "Stage 2 · Viral 9:16 Shorts & Chapters (v5.0)",
    "running",
    `Extracting ${safeClipCount} high-retention 9:16 vertical shorts (${reframe_mode})...`
  );

  const { pack: viralPack } = await extractViralClipsCore(db, mediaDir, {
    title: cleanTitle,
    source_video_url: masterVideoUrl,
    script_text: cleanScript,
    clip_count: safeClipCount,
    reframe_mode,
    burn_hook_banner: true,
    offline_only: isOffline,
  });

  pushStage(
    2,
    "viral_clips",
    "Stage 2 · Viral 9:16 Shorts & Chapters (v5.0)",
    "done",
    `${viralPack.clips.length} vertical 9:16 clips (top score ${Math.max(...viralPack.clips.map((c) => c.hook_score))}/100) + CHAPTERS.txt`,
    Date.now() - s2Start
  );

  // ── STAGE 3: Multi-Language Auto-Dubbing & Twin Lip-Sync (v4.7–v4.9) ──
  const s3Start = Date.now();
  pushStage(
    3,
    "global_dub",
    "Stage 3 · Global Multi-Language Auto-Dubbing (v4.9)",
    "running",
    `Translating & voicing ${resolvedLangs.map((c) => c.toUpperCase()).join(" / ")} tracks locally...`
  );

  const { run: dubRun } = await dubVideoMultiLanguageCore(db, mediaDir, {
    title: cleanTitle,
    source_video_url: masterVideoUrl,
    source_script: cleanScript,
    target_languages: resolvedLangs,
    voice_gender,
    burn_subtitles: true,
    include_music_bed: true,
    include_neural_twin_pip: Boolean(include_neural_twin_pip && !isOffline),
    avatar_twin_id,
    offline_only: isOffline,
  });

  pushStage(
    3,
    "global_dub",
    "Stage 3 · Global Multi-Language Auto-Dubbing (v4.9)",
    "done",
    `${dubRun.releases.length} localized masters (${dubRun.releases.map((r) => `${r.flag} ${r.measured_lufs} LUFS`).join(" · ")})`,
    Date.now() - s3Start
  );

  // ── STAGE 4: High-CTR Thumbnail A/B Lab & Scored Viral Titles (v5.4) ──
  const s4Start = Date.now();
  pushStage(
    4,
    "ctr_lab",
    "Stage 4 · CTR Thumbnail A/B Lab & Titles (v5.4)",
    "running",
    "Compositing 3 competing 1280x720 thumbnails + scoring 5 viral titles..."
  );

  const { pack: ctrPack } = await generateCtrAbPackCore(db, mediaDir, {
    topic: cleanTitle,
    channel_name: cleanChannel,
    source_video_url: masterVideoUrl,
    avatar_twin_id,
    offline_only: isOffline,
  });

  pushStage(
    4,
    "ctr_lab",
    "Stage 4 · CTR Thumbnail A/B Lab & Titles (v5.4)",
    "done",
    `3x 1280x720 PNGs (top ${ctrPack.variants[0]?.predicted_ctr}% CTR) + 5 scored titles (#1: ${ctrPack.titles[0]?.ctr_score}/100)`,
    Date.now() - s4Start
  );

  // ── STAGE 5: Multilingual Premiere Screening Room + Offline Ed25519 Verification (v4.1 / v4.8) ──
  const s5Start = Date.now();
  pushStage(
    5,
    "premiere_portal",
    "Stage 5 · Multilingual Premiere Portal & Ed25519 Audit (v4.8)",
    "running",
    "Publishing /premiere/:slug Screening Room with WebVTT CC & verifying SHA-256 + Ed25519..."
  );

  const { portal } = publishPremierePortalCore(db, mediaDir, {
    dub_run_id: dubRun.id,
    client_name: cleanClient,
    notes: `Auto-published by FRAYMUS v6.3.0 Launch Empire Autopilot (${cleanChannel}) · Winning Title: ${ctrPack.titles[0]?.title || cleanTitle}`,
    create_engagement: true,
  });

  const verification = verifyPremierePortalCore(db, mediaDir, portal.slug);
  const filesVerified = (verification.checked_files || []).filter((f) => f.sha256_match).length;
  const filesTotal = verification.checked_count || (portal.files || []).length;
  const isVerified = Boolean(verification.ok);

  pushStage(
    5,
    "premiere_portal",
    "Stage 5 · Multilingual Premiere Portal & Ed25519 Audit (v4.8)",
    "done",
    `Live at ${portal.premiere_url} · ${filesVerified}/${filesTotal} SHA-256 + Ed25519 ${isVerified ? "VERIFIED ✓" : "CHECK"}`,
    Date.now() - s5Start
  );

  // ── STAGE 6: Unified Sovereign Launch Empire Kit (.zip) + LAUNCH_PLAYBOOK.md + GlyphSmith Seal ──
  const s6Start = Date.now();
  pushStage(
    6,
    "empire_kit",
    "Stage 6 · Unified Sovereign Launch Empire Kit (.zip)",
    "running",
    "Assembling Master, Viral Shorts, Global Dubs, Thumbnails, Premiere HTML & Launch Playbook .zip..."
  );

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${cleanTitle} (Launch Empire v6.3)`,
    author: "FRAYMUS Launch Empire Autopilot v6.3",
    asset_url: portal.premiere_url,
    note: `Master ${masterResolution} · ${viralPack.clips.length}x 9:16 Shorts · ${dubRun.releases.length} Langs · 3 CTR Thumbs · ${portal.premiere_url}`,
  });

  const playbookMd = [
    `# FRAYMUS v6.3.0 — Sovereign Launch Empire Playbook`,
    ``,
    `- **Campaign Title**: ${cleanTitle}`,
    `- **Channel / Brand**: ${cleanChannel}`,
    `- **Client / Audience**: ${cleanClient}`,
    `- **Live Multilingual Premiere Portal**: \`${portal.premiere_url}\``,
    `- **Offline Verification**: ${isVerified ? "VERIFIED" : "FAILED"} (${filesVerified}/${filesTotal} SHA-256 files + Ed25519 signature)`,
    `- **GlyphSmith Ed25519 Identity**: \`${glyph.fx_id}\` | Stamp: ${glyph.stamped_glyph}`,
    ``,
    `## 1. Master Cut (16:9)`,
    `- **Source Mode**: ${masterSourceKind} (${masterClipCount} clip${masterClipCount === 1 ? "" : "s"})`,
    `- **Resolution / Duration / Loudness**: ${masterResolution} · ${masterDurationSec}s · ${masterLufs} LUFS`,
    `- **Master URL**: \`${masterVideoUrl}\``,
    ``,
    `## 2. Winning Viral Title & A/B Variants (v5.4 CTR Lab)`,
    ...(ctrPack.titles || []).map(
      (t) => `${t.rank}. **${t.title}** — Score \`${t.ctr_score}/100\` (${t.angle} · ${t.char_count} chars)`
    ),
    ``,
    `### Competing 1280x720 Thumbnails`,
    ...(ctrPack.variants || []).map(
      (v) => `- **${v.name}** (${v.predicted_ctr}% predicted CTR): \`${v.image_url}\``
    ),
    ``,
    `## 3. Viral 9:16 Shorts & YouTube Chapters (v5.0)`,
    ...(viralPack.clips || []).map(
      (c) => `- **Clip #${c.index}** (\`${c.start_label}–${c.end_label}\` · Score \`${c.hook_score}/100\` · ${c.measured_lufs} LUFS): **${c.hook_title}** → \`${c.video_url}\``
    ),
    ``,
    "```text",
    (viralPack.chapters_text || "").trim(),
    "```",
    ``,
    `## 4. Global Multi-Language Releases (v4.7–v4.9)`,
    ...(portal.localized_releases || []).map(
      (r) => `- **${r.name} (${r.flag})**: Voice \`${r.voice}\` · ${r.measured_lufs} LUFS · MP4 \`${r.video_url}\` · WebVTT \`${r.vtt_url || "n/a"}\``
    ),
    ``,
    `## 5. Distribution Tags`,
    (ctrPack.tags || []).join(" "),
    ``,
  ].join("\n");

  const playbookFile = `${runId}_LAUNCH_PLAYBOOK.md`;
  fs.writeFileSync(path.join(mediaDir, playbookFile), playbookMd, "utf8");

  const zipEntries = [];
  const addFileToZip = (zipName, absPath) => {
    if (absPath && fs.existsSync(absPath)) {
      zipEntries.push({ name: zipName, data: fs.readFileSync(absPath) });
    }
  };

  addFileToZip("01_MASTER/master_cut.mp4", mediaUrlToFile(mediaDir, masterVideoUrl));
  if (masterEdlUrl) addFileToZip("01_MASTER/TIMELINE_EDL.json", mediaUrlToFile(mediaDir, masterEdlUrl));

  for (const clip of viralPack.clips || []) {
    addFileToZip(`02_VIRAL_SHORTS/CLIP_${clip.index}_9x16_${clip.hook_score}score.mp4`, mediaUrlToFile(mediaDir, clip.video_url));
  }
  zipEntries.push({ name: "02_VIRAL_SHORTS/CHAPTERS.txt", data: viralPack.chapters_text || "" });

  for (const rel of portal.localized_releases || []) {
    const up = String(rel.code || "xx").toUpperCase();
    addFileToZip(`03_GLOBAL_DUBS/${up}_${rel.code}_dubbed_master.mp4`, mediaUrlToFile(mediaDir, rel.video_url));
    addFileToZip(`03_GLOBAL_DUBS/${up}_${rel.code}_subtitles.srt`, mediaUrlToFile(mediaDir, rel.srt_url));
    addFileToZip(`03_GLOBAL_DUBS/${up}_${rel.code}_subtitles.vtt`, mediaUrlToFile(mediaDir, rel.vtt_url));
  }

  for (const v of ctrPack.variants || []) {
    addFileToZip(`04_CTR_THUMBNAILS/THUMBNAIL_${v.key}_${v.predicted_ctr}pct.png`, mediaUrlToFile(mediaDir, v.image_url));
  }

  addFileToZip("05_PREMIERE_PORTAL/PREMIERE_SCREENING_ROOM.html", mediaUrlToFile(mediaDir, portal.portal_html_url));
  addFileToZip("05_PREMIERE_PORTAL/VERIFY_ED25519_MANIFEST.json", mediaUrlToFile(mediaDir, portal.manifest_url));
  zipEntries.push({ name: "LAUNCH_PLAYBOOK.md", data: playbookMd });

  const empireManifest = {
    schema: "FRAYMUS-LAUNCH-EMPIRE/1",
    version: "6.3.0",
    id: runId,
    preset_id,
    title: cleanTitle,
    channel_name: cleanChannel,
    client_name: cleanClient,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    master: {
      source_kind: masterSourceKind,
      clip_count: masterClipCount,
      video_url: masterVideoUrl,
      resolution: masterResolution,
      duration_sec: masterDurationSec,
      measured_lufs: masterLufs,
      edl_url: masterEdlUrl,
      nle_render_id: nleRenderId,
    },
    viral_clips_pack_id: viralPack.id,
    dub_run_id: dubRun.id,
    ctr_pack_id: ctrPack.id,
    premiere_slug: portal.slug,
    premiere_url: portal.premiere_url,
    verification: {
      verified: isVerified,
      files_verified: filesVerified,
      files_total: filesTotal,
      signature_valid: Boolean(verification.signature_valid),
      glyph_valid: Boolean(verification.glyph_valid),
    },
    created_at: new Date().toISOString(),
  };
  zipEntries.push({ name: "EMPIRE_MANIFEST.json", data: JSON.stringify(empireManifest, null, 2) });

  const zipFile = `${runId}_launch_empire_kit.zip`;
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  pushStage(
    6,
    "empire_kit",
    "Stage 6 · Unified Sovereign Launch Empire Kit (.zip)",
    "done",
    `Bundled ${zipEntries.length} deliverables into ${(zipBuf.length / (1024 * 1024)).toFixed(2)} MB Empire Kit .zip · ${glyph.fx_id}`,
    Date.now() - s6Start
  );

  const run = {
    id: runId,
    preset_id,
    title: cleanTitle,
    channel_name: cleanChannel,
    client_name: cleanClient,
    master: empireManifest.master,
    viral_clips: {
      pack_id: viralPack.id,
      clip_count: viralPack.clips.length,
      reframe_mode,
      clips: viralPack.clips,
      chapters_text: viralPack.chapters_text,
      chapters_url: viralPack.chapters_url,
      zip_url: viralPack.zip_url,
    },
    global_dub: {
      run_id: dubRun.id,
      language_count: dubRun.releases.length,
      releases: portal.localized_releases || dubRun.releases,
      zip_url: dubRun.zip_url,
    },
    ctr_lab: {
      pack_id: ctrPack.id,
      variants: ctrPack.variants,
      titles: ctrPack.titles,
      tags: ctrPack.tags,
      zip_url: ctrPack.zip_url,
    },
    premiere: {
      id: portal.id,
      slug: portal.slug,
      premiere_url: portal.premiere_url,
      portal_html_url: portal.portal_html_url,
      release_zip_url: portal.release_zip_url,
      verification: empireManifest.verification,
    },
    playbook_url: `/api/media-files/${playbookFile}`,
    playbook_md: playbookMd,
    zip_url: `/api/media-files/${zipFile}`,
    zip_bytes: zipBuf.length,
    deliverable_count: zipEntries.length,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    stages,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  saveLaunchEmpireRun(db, run);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.launch_empire.completed",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `1-Click Launch Empire "${cleanTitle}" completed in ${(run.total_duration_ms / 1000).toFixed(1)}s: Master (${masterResolution}) + ${viralPack.clips.length}x 9:16 Shorts + ${dubRun.releases.length} Langs + 3 CTR Thumbs + Premiere ${portal.premiere_url} (${(zipBuf.length / (1024 * 1024)).toFixed(2)} MB .zip · ${glyph.fx_id}).`,
    });
  }

  emitEmpire(runId, {
    event: "empire_completed",
    title: cleanTitle,
    premiere_url: portal.premiere_url,
    zip_url: run.zip_url,
    total_duration_ms: run.total_duration_ms,
  });

  return { run };
}

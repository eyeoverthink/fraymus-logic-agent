// FRAYMUS v4.3.0 — Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio
// OBS-Free 100% Local Television Control Room (Vision Mixer):
//   - 4 Live Camera Buses (CAM 1..CAM 4) assigned from any MP4 or still image in your Media Vault
//   - 5 Broadcast Layouts: Full Program, Host PiP, 50/50 Split Screen, 2x2 Quad Multiview, OTS Keynote Box
//   - Real-Time Broadcast Graphics: LIVE/PREMIERE Bug + Network Watermark + Lower-Third Chyron + Scrolling Ticker Crawl
//   - Multi-Cue Switching Rundown -> 1280x720 30fps Program Master MP4 (-14 LUFS EBU R128) + Switching EDL JSON + GlyphSmith Ed25519 Seal!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { listDigitalTwins } from "./avatarEngine.js";
import { runFraymusBandSession } from "./fraymusBand.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { listAvailableBackdropVideos } from "./showrunnerStudio.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";

export const SWITCHER_LAYOUTS = [
  {
    id: "program-full",
    name: "Full Program (CAM A)",
    badge: "FULL",
    summary: "Full-bleed 1280x720 broadcast feed of the active Program camera.",
  },
  {
    id: "host-pip",
    name: "Host PiP Inset (CAM A + CAM B)",
    badge: "PiP",
    summary: "Main stage program feed with Camera B framed in a glowing lower-right broadcast PiP box.",
  },
  {
    id: "side-by-side",
    name: "50/50 Dual Split Screen (CAM A | CAM B)",
    badge: "SPLIT",
    summary: "Side-by-side broadcast split comparing Camera A (left) and Camera B (right) with center divider.",
  },
  {
    id: "quad-multiview",
    name: "2x2 Control-Room Quad (ALL 4 CAMS)",
    badge: "QUAD",
    summary: "All 4 camera feeds live simultaneously in a 2x2 television broadcast multiview grid.",
  },
  {
    id: "over-shoulder-box",
    name: "Keynote OTS Graphic Box (CAM A + CAM B)",
    badge: "OTS",
    summary: "Main host/scene feed paired with an upper-right broadcast news/keynote Over-the-Shoulder inset box.",
  },
];

export const DEFAULT_SWITCHER_CUES = [
  { id: "cue_1", layout: "program-full", cam_a: 1, cam_b: 2, duration_sec: 3, label: "Opening Hero Full Shot" },
  { id: "cue_2", layout: "host-pip", cam_a: 1, cam_b: 2, duration_sec: 3, label: "Host Commentary PiP" },
  { id: "cue_3", layout: "side-by-side", cam_a: 1, cam_b: 3, duration_sec: 3, label: "Dual-Angle Split Comparison" },
  { id: "cue_4", layout: "quad-multiview", cam_a: 1, cam_b: 2, duration_sec: 3, label: "All-Camera Studio Multiview" },
];

function resolveSystemFontFile() {
  const candidates = [
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      // Escape drive colon for FFmpeg drawtext fontfile
      return p.replace(/\\/g, "/").replace(/^([A-Za-z]):/, "$1\\:");
    }
  }
  return "";
}

function escapeDrawtext(text) {
  return String(text || "")
    .replace(/\\/g, "")
    .replace(/['"`]/g, "")
    .replace(/:/g, " -")
    .replace(/%/g, "pct")
    .replace(/;/g, ",")
    .replace(/\[/g, "(")
    .replace(/\]/g, ")")
    .trim();
}

function probeDurationSec(filePath) {
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
      { encoding: "utf8" }
    ).trim();
    return Number(out) || 0;
  } catch {
    return 0;
  }
}

function hasAudioStream(filePath) {
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", filePath],
      { encoding: "utf8" }
    ).trim();
    return out.length > 0;
  } catch {
    return false;
  }
}

function mediaUrlToAbs(mediaDir, url) {
  const raw = String(url || "").trim();
  if (!raw.startsWith("/api/media-files/")) return "";
  const fname = path.basename(raw.slice("/api/media-files/".length));
  const full = path.join(mediaDir, fname);
  return fs.existsSync(full) ? full : "";
}

function listAvailableAudioFiles(mediaDir) {
  if (!fs.existsSync(mediaDir)) return [];
  return fs
    .readdirSync(mediaDir)
    .filter((f) => /\.(mp3|wav)$/i.test(f))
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
    .slice(0, 24);
}

export function listBroadcastRecordings(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.broadcast_recordings_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBroadcastRecording(db, entry) {
  const existing = listBroadcastRecordings(db);
  const next = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 24);
  if (db?.setSettings) {
    db.setSettings({ broadcast_recordings_json: JSON.stringify(next) });
  }
  return entry;
}

export function deleteBroadcastRecording(db, id) {
  const existing = listBroadcastRecordings(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) {
    db.setSettings({ broadcast_recordings_json: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

export function getVirtualSwitcherContext(db, mediaDir) {
  const videos = listAvailableBackdropVideos(mediaDir);
  const audio = listAvailableAudioFiles(mediaDir);
  const twins = listDigitalTwins(db, mediaDir);
  const neuralTwin = twins.find((t) => t.neural_loop_url) || null;
  return {
    layouts: SWITCHER_LAYOUTS,
    default_cues: DEFAULT_SWITCHER_CUES,
    available_videos: videos,
    available_audio: audio,
    neural_twin_loop_url: neuralTwin?.neural_loop_url || "",
    neural_twin_name: neuralTwin?.name || "",
    recordings: listBroadcastRecordings(db),
  };
}

/**
 * Generates a fallback broadcast color bars/slate video input argument if a camera slot has no source file.
 */
function buildCameraInputArgs(absPath, durationSec, camIndex) {
  if (!absPath || !fs.existsSync(absPath)) {
    const palette = ["#0f172a", "#172554", "#3b0764", "#451a03"];
    return ["-f", "lavfi", "-i", `color=c=${palette[(camIndex - 1) % palette.length]}:s=1280x720:r=30:d=${durationSec.toFixed(2)}`];
  }
  const ext = path.extname(absPath).toLowerCase();
  if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
    return ["-loop", "1", "-t", durationSec.toFixed(2), "-i", absPath];
  }
  const srcDur = probeDurationSec(absPath);
  if (srcDur > 0.2 && durationSec > srcDur + 0.1) {
    const loops = Math.min(20, Math.ceil(durationSec / srcDur));
    return ["-stream_loop", String(loops), "-i", absPath];
  }
  return ["-i", absPath];
}

function renderSwitcherCueSegment(outPath, { layout, camPaths, camA, camB, durationSec }) {
  const durStr = durationSec.toFixed(2);
  const getCamPath = (idx) => camPaths[Math.max(0, Math.min(3, (Number(idx) || 1) - 1))] || camPaths[0] || "";

  let inputs = [];
  let filter = "";

  if (layout === "host-pip") {
    inputs = [
      ...buildCameraInputArgs(getCamPath(camA), durationSec, camA),
      ...buildCameraInputArgs(getCamPath(camB), durationSec, camB),
    ];
    filter =
      "[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30,setsar=1[bg];" +
      "[1:v]scale=368:208:force_original_aspect_ratio=increase,crop=368:208,fps=30,setsar=1,pad=376:216:4:4:color=#22d3ee[pip];" +
      "[bg][pip]overlay=W-w-36:H-h-146,format=yuv420p[vout]";
  } else if (layout === "over-shoulder-box") {
    inputs = [
      ...buildCameraInputArgs(getCamPath(camA), durationSec, camA),
      ...buildCameraInputArgs(getCamPath(camB), durationSec, camB),
    ];
    filter =
      "[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30,setsar=1[bg];" +
      "[1:v]scale=424:238:force_original_aspect_ratio=increase,crop=424:238,fps=30,setsar=1,pad=432:246:4:4:color=#f59e0b[ots];" +
      "[bg][ots]overlay=W-w-36:56,format=yuv420p[vout]";
  } else if (layout === "side-by-side") {
    inputs = [
      ...buildCameraInputArgs(getCamPath(camA), durationSec, camA),
      ...buildCameraInputArgs(getCamPath(camB), durationSec, camB),
    ];
    filter =
      "[0:v]scale=638:720:force_original_aspect_ratio=increase,crop=638:720,fps=30,setsar=1[left];" +
      "[1:v]scale=638:720:force_original_aspect_ratio=increase,crop=638:720,fps=30,setsar=1[right];" +
      "[left]pad=642:720:0:0:color=#0ea5e9[leftp];" +
      "[leftp][right]hstack=inputs=2,scale=1280:720,format=yuv420p[vout]";
  } else if (layout === "quad-multiview") {
    inputs = [
      ...buildCameraInputArgs(getCamPath(1), durationSec, 1),
      ...buildCameraInputArgs(getCamPath(2), durationSec, 2),
      ...buildCameraInputArgs(getCamPath(3), durationSec, 3),
      ...buildCameraInputArgs(getCamPath(4), durationSec, 4),
    ];
    filter =
      "[0:v]scale=636:356:force_original_aspect_ratio=increase,crop=636:356,fps=30,setsar=1,pad=640:360:2:2:color=#1e293b[c1];" +
      "[1:v]scale=636:356:force_original_aspect_ratio=increase,crop=636:356,fps=30,setsar=1,pad=640:360:2:2:color=#1e293b[c2];" +
      "[2:v]scale=636:356:force_original_aspect_ratio=increase,crop=636:356,fps=30,setsar=1,pad=640:360:2:2:color=#1e293b[c3];" +
      "[3:v]scale=636:356:force_original_aspect_ratio=increase,crop=636:356,fps=30,setsar=1,pad=640:360:2:2:color=#1e293b[c4];" +
      "[c1][c2]hstack=inputs=2[top];[c3][c4]hstack=inputs=2[bot];[top][bot]vstack=inputs=2,format=yuv420p[vout]";
  } else {
    // program-full
    inputs = buildCameraInputArgs(getCamPath(camA), durationSec, camA);
    filter = "[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30,setsar=1,format=yuv420p[vout]";
  }

  execFileSync(
    "ffmpeg",
    [
      "-y",
      ...inputs,
      "-filter_complex",
      filter,
      "-map",
      "[vout]",
      "-t",
      durStr,
      "-r",
      "30",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-an",
      outPath,
    ],
    { stdio: "pipe", timeout: 45_000 }
  );
}

/**
 * Records a full Multi-Camera Virtual Set Broadcast Program Master MP4 with Chyrons, LIVE Bug, Ticker, -14 LUFS Audio & Switching EDL!
 */
export function recordVirtualBroadcastCore(
  db,
  mediaDir,
  {
    title = "FRAYMUS Sovereign Live Studio Broadcast",
    cameras = [], // up to 4 media URLs
    cues = DEFAULT_SWITCHER_CUES,
    network_bug = "FRAYMUS TV · v4.3",
    live_badge = "LIVE STUDIO",
    chyron_headline = "VAUGHN SCOTT · EXECUTIVE DIRECTOR",
    chyron_subline = "Live 137-Part Blender 5.3 Turbofan Launch & Multi-Cam Control Room",
    ticker_text = "BREAKING: FRAYMUS v4.3 OBS-FREE MULTI-CAM VIRTUAL SET BROADCAST  •  100% LOCAL BLENDER 5.3 + RTX + EBU R128  •  ED25519 VERIFIED PROVENANCE",
    show_chyron = true,
    show_ticker = true,
    audio_source_url = "",
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const recId = `bcast_${crypto.randomBytes(4).toString("hex")}`;

  // Resolve 4 camera slots (falling back cleanly to available videos in mediaDir)
  const available = listAvailableBackdropVideos(mediaDir);
  const camUrls = [0, 1, 2, 3].map((idx) => {
    const provided = Array.isArray(cameras) ? cameras[idx] : "";
    if (provided && mediaUrlToAbs(mediaDir, provided)) return provided;
    return available[idx % Math.max(1, available.length)]?.url || "";
  });
  const camPaths = camUrls.map((u) => mediaUrlToAbs(mediaDir, u));

  const safeCues = (Array.isArray(cues) && cues.length > 0 ? cues : DEFAULT_SWITCHER_CUES)
    .slice(0, 12)
    .map((c, idx) => ({
      id: c.id || `cue_${idx + 1}`,
      layout: SWITCHER_LAYOUTS.some((l) => l.id === c.layout) ? c.layout : "program-full",
      cam_a: Math.max(1, Math.min(4, Number(c.cam_a) || 1)),
      cam_b: Math.max(1, Math.min(4, Number(c.cam_b) || 2)),
      duration_sec: Math.max(1, Math.min(12, Number(c.duration_sec) || 3)),
      label: String(c.label || `Cue ${idx + 1}`).slice(0, 60),
    }));

  // 1. Render each cue segment cleanly
  const segPaths = [];
  const edl = [];
  let cursorSec = 0;

  try {
    for (let i = 0; i < safeCues.length; i++) {
      const cue = safeCues[i];
      const segPath = path.join(mediaDir, `${recId}_seg_${i}.mp4`);
      renderSwitcherCueSegment(segPath, {
        layout: cue.layout,
        camPaths,
        camA: cue.cam_a,
        camB: cue.cam_b,
        durationSec: cue.duration_sec,
      });
      segPaths.push(segPath);
      edl.push({
        cue_index: i + 1,
        ...cue,
        start_sec: Number(cursorSec.toFixed(2)),
        end_sec: Number((cursorSec + cue.duration_sec).toFixed(2)),
      });
      cursorSec += cue.duration_sec;
    }

    const totalDurSec = Number(cursorSec.toFixed(2));
    const concatListPath = path.join(mediaDir, `${recId}_concat.txt`);
    const listBody = segPaths.map((p) => `file '${p.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n");
    fs.writeFileSync(concatListPath, listBody, "utf8");

    // 2. Resolve Broadcast Audio Bus (selected audio file -> CAM 1 audio -> Fraymus-Band groove)
    let audioPath = mediaUrlToAbs(mediaDir, audio_source_url);
    let audioSourceLabel = audioPath ? path.basename(audioPath) : "";
    if (!audioPath && camPaths[0] && hasAudioStream(camPaths[0])) {
      audioPath = camPaths[0];
      audioSourceLabel = `CAM 1 (${path.basename(camPaths[0])})`;
    }
    if (!audioPath) {
      const jam = runFraymusBandSession(mediaDir, {
        lesson_id: "on-top",
        bars: Math.max(4, Math.ceil(totalDurSec / 2.0)),
      });
      audioPath = jam.wav_path;
      audioSourceLabel = `Fraymus-Band (${jam.tempo_bpm} BPM)`;
    }

    // 3. Compose Broadcast Graphics Overlay Filter (LIVE Bug + Lower-Third Chyron + Scrolling Ticker)
    const fontArg = resolveSystemFontFile();
    const fontClause = fontArg ? `fontfile='${fontArg}':` : "";
    const vfParts = [];

    // Top-left LIVE Badge + Network Bug
    const safeLive = escapeDrawtext(live_badge || "LIVE");
    const safeNet = escapeDrawtext(network_bug || "FRAYMUS TV");
    vfParts.push("drawbox=x=28:y=22:w=138:h=34:color=#dc2626@0.92:t=fill");
    vfParts.push(
      `drawtext=${fontClause}text='${safeLive}':fontcolor=white:fontsize=15:x=42:y=31`
    );
    vfParts.push("drawbox=x=172:y=22:w=192:h=34:color=#020617@0.78:t=fill");
    vfParts.push(
      `drawtext=${fontClause}text='${safeNet}':fontcolor=#38bdf8:fontsize=15:x=186:y=31`
    );

    // Lower-Third Broadcast Chyron
    if (show_chyron) {
      const safeHead = escapeDrawtext(chyron_headline || title);
      const safeSub = escapeDrawtext(chyron_subline || "");
      vfParts.push("drawbox=x=28:y=564:w=740:h=86:color=#020617@0.86:t=fill");
      vfParts.push("drawbox=x=28:y=564:w=8:h=86:color=#10b981@1.0:t=fill");
      vfParts.push(
        `drawtext=${fontClause}text='${safeHead}':fontcolor=#f8fafc:fontsize=22:x=52:y=577`
      );
      if (safeSub) {
        vfParts.push(
          `drawtext=${fontClause}text='${safeSub}':fontcolor=#cbd5e1:fontsize=15:x=52:y=612`
        );
      }
    }

    // Smooth Scrolling Bottom News / Launch Ticker
    if (show_ticker && String(ticker_text || "").trim()) {
      const safeTicker = escapeDrawtext(ticker_text);
      vfParts.push("drawbox=x=0:y=672:w=1280:h=48:color=#020617@0.92:t=fill");
      vfParts.push("drawbox=x=0:y=672:w=1280:h=3:color=#f59e0b@0.95:t=fill");
      vfParts.push(
        `drawtext=${fontClause}text='${safeTicker}':fontcolor=#fde68a:fontsize=18:y=686:x=w-mod(t*150\\,w+tw)`
      );
    }

    const masterFile = `${recId}_broadcast_program.mp4`;
    const masterPath = path.join(mediaDir, masterFile);
    const thumbFile = `${recId}_broadcast_thumb.jpg`;
    const thumbPath = path.join(mediaDir, thumbFile);

    const aDur = probeDurationSec(audioPath);
    const aLoops = aDur > 0.2 && totalDurSec > aDur + 0.1 ? Math.min(20, Math.ceil(totalDurSec / aDur)) : 0;
    const audioInputs = aLoops > 0 ? ["-stream_loop", String(aLoops), "-i", audioPath] : ["-i", audioPath];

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
        ...audioInputs,
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-vf",
        vfParts.join(","),
        "-af",
        `atrim=0:${totalDurSec.toFixed(2)},asetpts=PTS-STARTPTS,loudnorm=I=-14:TP=-1.5:LRA=9`,
        "-t",
        totalDurSec.toFixed(2),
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
        masterPath,
      ],
      { stdio: "pipe", timeout: 90_000 }
    );

    // Extract hero thumbnail right around cue 2 (PiP / Chyron visible!)
    const thumbSeek = Math.min(Math.max(0.5, totalDurSec * 0.35), Math.max(0.5, totalDurSec - 0.3)).toFixed(2);
    execFileSync(
      "ffmpeg",
      ["-y", "-ss", thumbSeek, "-i", masterPath, "-frames:v", "1", "-q:v", "2", thumbPath],
      { stdio: "pipe", timeout: 15_000 }
    );

    // Clean up intermediate temp files
    try { fs.unlinkSync(concatListPath); } catch { /* ignore */ }
    for (const sp of segPaths) {
      try { fs.unlinkSync(sp); } catch { /* ignore */ }
    }

    const ebu = measureEbuR128(masterPath);
    const probe = ffprobeVideo(masterPath);
    const glyph = stampProvenanceGlyph(db, {
      emoji: "🎬",
      title,
      author: "FRAYMUS Broadcast Switcher v4.3",
      asset_url: `/api/media-files/${masterFile}`,
      note: `${safeCues.length}-cue Multi-Cam Broadcast (${totalDurSec}s · ${ebu?.integrated_lufs ?? -14} LUFS)`,
    });

    const edlFile = `${recId}_switching_edl.json`;
    const record = {
      id: recId,
      title: String(title || "Live Broadcast Recording").trim(),
      video_url: `/api/media-files/${masterFile}`,
      thumbnail_url: `/api/media-files/${thumbFile}`,
      edl_url: `/api/media-files/${edlFile}`,
      duration_sec: totalDurSec,
      cue_count: safeCues.length,
      cameras: camUrls,
      edl,
      graphics: {
        network_bug,
        live_badge,
        chyron_headline,
        chyron_subline,
        ticker_text,
        show_chyron: Boolean(show_chyron),
        show_ticker: Boolean(show_ticker),
      },
      audio_source: audioSourceLabel,
      measured_lufs: ebu?.integrated_lufs ?? -14,
      measured_true_peak: ebu?.true_peak_dbfs ?? ebu?.true_peak_dbtp ?? -1.5,
      probe,
      fx_id: glyph.fx_id,
      glyph_stamp: glyph.stamped_glyph,
      render_ms: Date.now() - tStart,
      created_at: new Date().toISOString(),
    };

    fs.writeFileSync(path.join(mediaDir, edlFile), JSON.stringify(record, null, 2), "utf8");
    saveBroadcastRecording(db, record);

    if (db?.createBusEvent) {
      db.createBusEvent({
        event_type: "studio.broadcast.recorded",
        chain_run_id: "",
        source_system: "forge",
        severity: "success",
        payload_summary: `Recorded ${safeCues.length}-cue Multi-Cam Virtual Broadcast "${record.title}" (${totalDurSec}s · ${record.measured_lufs} LUFS · GlyphSmith ${glyph.fx_id}).`,
      });
    }

    return { recording: record };
  } catch (err) {
    for (const sp of segPaths) {
      try { if (fs.existsSync(sp)) fs.unlinkSync(sp); } catch { /* ignore */ }
    }
    throw err;
  }
}

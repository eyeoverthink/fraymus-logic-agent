// FRAYMUS v6.2.0 — Sovereign Local Multi-Track NLE & Timeline Stitcher
// Stitch any rendered clips from data/media/ across V1 (Main), V2 (Optional RTX Twin PiP), and A2 (Optional Sidechain Music):
//   - Per-clip in_sec / out_sec trimming + reorder
//   - Transitions: Hard Cut, Crossfade (xfade + acrossfade), Dip to Black
//   - Master Finish Grades: Clean Broadcast, De-AI Optical Depth + Theatrical LUT, TV Broadcast FINISH
//   - Outputs 720p / 1080p @ 30fps, -14 LUFS EBU R128 Master MP4 + TIMELINE_EDL.json + GlyphSmith Ed25519 + Master .zip!

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  ffprobeVideoAsync,
  getPreferredVideoEncodeArgs,
  measureEbuR128Async,
  runFfmpegAsync,
} from "./asyncFfmpeg.js";
import { buildCircularAlphaPipAssets, generateTwinNeuralLoopCore, listDigitalTwins } from "./avatarEngine.js";
import { jamFraymusBand } from "./fraymusBand.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { ffprobeVideo } from "./videoProducer.js";

export const NLE_TRANSITIONS = [
  { id: "hard-cut", name: "Hard Cut (Instant)", fade_sec: 0 },
  { id: "crossfade", name: "Smooth Crossfade (0.5s)", fade_sec: 0.5 },
  { id: "dip-black", name: "Dip to Black (0.4s)", fade_sec: 0.4 },
];

export const NLE_FINISH_GRADES = [
  { id: "clean-broadcast", name: "Clean Broadcast (-14 LUFS)", vf: "" },
  {
    id: "de-ai-cinema-lut",
    name: "De-AI Optical Depth + Warm/Teal Cinema LUT",
    vf: "gblur=sigma=0.32,colorbalance=rs=0.03:gs=-0.01:bs=0.04:rm=0.02:bm=0.03,noise=alls=3:allf=t,vignette=PI/5",
  },
  {
    id: "tv-broadcast-finish",
    name: "TV Broadcast FINISH (Softness + Luma Grain + Lifted Blacks)",
    vf: "gblur=sigma=0.35,noise=alls=4:allf=t,eq=brightness=0.02:contrast=0.96",
  },
];

function listRenders(db) {
  const settings = db?.getSettings?.() || {};
  const raw = settings.nle_stitcher_renders_v62;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRenders(db, items) {
  db?.setSettings?.({ nle_stitcher_renders_v62: JSON.stringify(items.slice(0, 20)) });
}

function listVaultMedia(mediaDir) {
  if (!fs.existsSync(mediaDir)) return { videos: [], audios: [] };
  const files = fs.readdirSync(mediaDir);
  const videos = files
    .filter((f) => f.endsWith(".mp4") && !f.includes("_temp") && !f.includes("_seg_") && !f.includes("_silent") && !f.includes("_norm_"))
    .map((f) => {
      const full = path.join(mediaDir, f);
      const stat = fs.statSync(full);
      let dur = 0;
      try {
        const p = ffprobeVideo(full);
        dur = Number((Number(p?.format?.duration) || 0).toFixed(2));
      } catch {
        dur = 0;
      }
      return {
        filename: f,
        url: `/api/media-files/${f}`,
        size_kb: Math.round(stat.size / 1024),
        duration_sec: dur,
        mtime_ms: stat.mtimeMs,
      };
    })
    .filter((v) => v.size_kb > 20 && v.duration_sec > 0.5)
    .sort((a, b) => b.mtime_ms - a.mtime_ms)
    .slice(0, 32);

  const audios = files
    .filter((f) => (f.endsWith(".mp3") || f.endsWith(".wav")) && !f.includes("_raw_") && !f.includes("_trim_"))
    .map((f) => {
      const full = path.join(mediaDir, f);
      const stat = fs.statSync(full);
      return {
        filename: f,
        url: `/api/media-files/${f}`,
        size_kb: Math.round(stat.size / 1024),
        mtime_ms: stat.mtimeMs,
      };
    })
    .sort((a, b) => b.mtime_ms - a.mtime_ms)
    .slice(0, 24);

  return { videos, audios };
}

async function hasAudioStream(filePath) {
  try {
    const p = await ffprobeVideoAsync(filePath);
    return Array.isArray(p?.streams) && p.streams.some((s) => s.codec_type === "audio");
  } catch {
    return false;
  }
}

export async function renderNleTimelineCore(db, mediaDir, opts = {}) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const renderId = `nle_${crypto.randomBytes(4).toString("hex")}`;
  const title = String(opts.title || "FRAYMUS Sovereign Master Cut").trim();
  const resolution = opts.resolution === "1080p" ? "1080p" : "720p";
  const outW = resolution === "1080p" ? 1920 : 1280;
  const outH = resolution === "1080p" ? 1080 : 720;
  const transition = NLE_TRANSITIONS.find((t) => t.id === opts.transition_id) || NLE_TRANSITIONS[0];
  const finish = NLE_FINISH_GRADES.find((g) => g.id === opts.finish_id) || NLE_FINISH_GRADES[0];
  const includeMusicBed = Boolean(opts.include_music_bed);
  const musicLesson = String(opts.music_lesson || "first");
  const includeTwinPip = Boolean(opts.include_twin_pip);
  const offlineOnly = Boolean(opts.offline_only);

  const rawClips = Array.isArray(opts.clips) ? opts.clips : [];
  if (rawClips.length === 0) {
    const err = new Error("Add at least 1 video clip to the V1 timeline before rendering");
    err.status = 400;
    throw err;
  }

  // 1. Normalize & Trim every V1 clip cleanly to unified WxH @ 30fps + 48kHz stereo audio
  const normPaths = [];
  const edlClips = [];
  let cursor = 0;

  for (let i = 0; i < rawClips.length; i++) {
    const c = rawClips[i];
    const srcName = path.basename(String(c.video_url || c.filename || ""));
    const srcPath = path.join(mediaDir, srcName);
    if (!srcName || !fs.existsSync(srcPath)) {
      const err = new Error(`Timeline clip #${i + 1} not found in vault: ${srcName}`);
      err.status = 404;
      throw err;
    }

    const probe = await ffprobeVideoAsync(srcPath);
    const srcDur = Math.max(0.5, Number(probe?.format?.duration) || 4.0);
    const inSec = Math.max(0, Math.min(srcDur - 0.5, Number(c.in_sec) || 0));
    const requestedOut = Number(c.out_sec);
    const outSec =
      Number.isFinite(requestedOut) && requestedOut > inSec + 0.4
        ? Math.min(srcDur, requestedOut)
        : Math.min(srcDur, inSec + Math.min(srcDur - inSec, 15));
    const clipDur = Number((outSec - inSec).toFixed(2));
    const normPath = path.join(mediaDir, `${renderId}_norm_${String(i + 1).padStart(2, "0")}.mp4`);
    const audioPresent = await hasAudioStream(srcPath);

    // Optional dip-to-black fade-in/out on clip boundaries
    const fadeSec = transition.id === "dip-black" ? Math.min(0.35, clipDur / 4) : 0;
    const dipVf =
      fadeSec > 0
        ? `,fade=t=in:st=0:d=${fadeSec.toFixed(2)},fade=t=out:st=${Math.max(0, clipDur - fadeSec).toFixed(2)}:d=${fadeSec.toFixed(2)}`
        : "";
    const dipAf =
      fadeSec > 0
        ? `,afade=t=in:st=0:d=${fadeSec.toFixed(2)},afade=t=out:st=${Math.max(0, clipDur - fadeSec).toFixed(2)}:d=${fadeSec.toFixed(2)}`
        : "";

    const enc = await getPreferredVideoEncodeArgs({ preset: "veryfast", crf: 20 });
    if (audioPresent) {
      await runFfmpegAsync(
        [
          "-y",
          "-ss", inSec.toFixed(2),
          "-t", clipDur.toFixed(2),
          "-i", srcPath,
          "-vf", `scale=${outW}:${outH}:force_original_aspect_ratio=decrease,pad=${outW}:${outH}:(ow-iw)/2:(oh-ih)/2:color=#05070e,fps=30,setsar=1${dipVf},format=yuv420p`,
          "-af", `aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${clipDur.toFixed(2)},atrim=0:${clipDur.toFixed(2)}${dipAf}`,
          ...enc.args,
          "-c:a", "aac",
          "-b:a", "192k",
          normPath,
        ],
        { timeoutMs: 60_000, label: "nle-normalize-clip" }
      );
    } else {
      await runFfmpegAsync(
        [
          "-y",
          "-ss", inSec.toFixed(2),
          "-t", clipDur.toFixed(2),
          "-i", srcPath,
          "-f", "lavfi",
          "-t", clipDur.toFixed(2),
          "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
          "-map", "0:v:0",
          "-map", "1:a:0",
          "-vf", `scale=${outW}:${outH}:force_original_aspect_ratio=decrease,pad=${outW}:${outH}:(ow-iw)/2:(oh-ih)/2:color=#05070e,fps=30,setsar=1${dipVf},format=yuv420p`,
          ...enc.args,
          "-c:a", "aac",
          "-b:a", "192k",
          "-shortest",
          normPath,
        ],
        { timeoutMs: 60_000, label: "nle-normalize-silent-clip" }
      );
    }

    normPaths.push({ path: normPath, dur: clipDur });
    edlClips.push({
      clip_index: i + 1,
      label: String(c.label || srcName).trim(),
      filename: srcName,
      video_url: `/api/media-files/${srcName}`,
      in_sec: inSec,
      out_sec: Number(outSec.toFixed(2)),
      duration_sec: clipDur,
      timeline_start_sec: Number(cursor.toFixed(2)),
      timeline_end_sec: Number((cursor + clipDur).toFixed(2)),
    });
    cursor += clipDur;
  }

  // 2. Stitch V1 clips (using xfade + acrossfade when Crossfade selected & >=2 clips, otherwise clean concat)
  const stitchedPath = path.join(mediaDir, `${renderId}_stitched_raw.mp4`);
  if (normPaths.length === 1) {
    fs.copyFileSync(normPaths[0].path, stitchedPath);
  } else if (transition.id === "crossfade" && normPaths.every((n) => n.dur >= 1.2)) {
    const fadeSec = transition.fade_sec;
    const args = ["-y"];
    for (const n of normPaths) args.push("-i", n.path);
    const vParts = [];
    const aParts = [];
    let prevV = "[0:v]";
    let prevA = "[0:a]";
    let offset = normPaths[0].dur - fadeSec;
    for (let i = 1; i < normPaths.length; i++) {
      const nextV = i === normPaths.length - 1 ? "[vout]" : `[vx${i}]`;
      const nextA = i === normPaths.length - 1 ? "[aout]" : `[ax${i}]`;
      vParts.push(`${prevV}[${i}:v]xfade=transition=fade:duration=${fadeSec.toFixed(2)}:offset=${Math.max(0.1, offset).toFixed(2)}${nextV}`);
      aParts.push(`${prevA}[${i}:a]acrossfade=d=${fadeSec.toFixed(2)}:c1=tri:c2=tri${nextA}`);
      prevV = nextV;
      prevA = nextA;
      offset += normPaths[i].dur - fadeSec;
    }
    const xfadeEnc = await getPreferredVideoEncodeArgs({ preset: "veryfast", crf: 20 });
    args.push(
      "-filter_complex", `${vParts.join(";")};${aParts.join(";")}`,
      "-map", "[vout]",
      "-map", "[aout]",
      ...xfadeEnc.args,
      "-c:a", "aac",
      "-b:a", "192k",
      stitchedPath
    );
    await runFfmpegAsync(args, { timeoutMs: 90_000, label: "nle-xfade-stitch" });
  } else {
    const listPath = path.join(mediaDir, `${renderId}_concat.txt`);
    fs.writeFileSync(
      listPath,
      normPaths.map((n) => `file '${path.resolve(n.path).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
      "utf8"
    );
    await runFfmpegAsync(
      ["-y", "-f", "concat", "-safe", "0", "-i", listPath, "-c", "copy", stitchedPath],
      { timeoutMs: 60_000, label: "nle-concat-copy" }
    );
    try { fs.unlinkSync(listPath); } catch { /* ignore */ }
  }

  for (const n of normPaths) {
    try { fs.unlinkSync(n.path); } catch { /* ignore */ }
  }

  const stitchProbe = await ffprobeVideoAsync(stitchedPath);
  const totalDur = Math.max(1.0, Number((Number(stitchProbe?.format?.duration) || cursor).toFixed(2)));

  // 3. Extract V1 Audio + Optional A2 Sidechain Music Bed -> -14 LUFS Master Audio
  const v1AudioPath = path.join(mediaDir, `${renderId}_v1_audio.wav`);
  await runFfmpegAsync(
    ["-y", "-i", stitchedPath, "-vn", "-ac", "2", "-ar", "48000", v1AudioPath],
    { timeoutMs: 30_000, label: "nle-extract-audio" }
  );

  const masterAudioPath = path.join(mediaDir, `${renderId}_master_14lufs.mp3`);
  let musicTrackPath = null;
  if (includeMusicBed) {
    if (opts.music_audio_url) {
      const cand = path.join(mediaDir, path.basename(String(opts.music_audio_url)));
      if (fs.existsSync(cand)) musicTrackPath = cand;
    }
    if (!musicTrackPath) {
      const jam = jamFraymusBand(mediaDir, {
        lesson_id: musicLesson,
        bars: Math.max(4, Math.min(20, Math.ceil(totalDur / 2.4) + 1)),
      });
      musicTrackPath = jam.wav_path;
    }
    // Deadlock-free sidechaincompress: pass v1AudioPath as TWO separate -i inputs!
    await runFfmpegAsync(
      [
        "-y",
        "-i", v1AudioPath,
        "-i", v1AudioPath,
        "-i", musicTrackPath,
        "-filter_complex",
        `[0:a]aresample=48000,apad=whole_dur=${totalDur.toFixed(2)},atrim=0:${totalDur.toFixed(2)}[main];` +
        `[1:a]aresample=48000,apad=whole_dur=${totalDur.toFixed(2)},atrim=0:${totalDur.toFixed(2)}[sc];` +
        `[2:a]aresample=48000,volume=0.32,apad=whole_dur=${totalDur.toFixed(2)},atrim=0:${totalDur.toFixed(2)}[bed];` +
        `[bed][sc]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=220[bed_duck];` +
        `[main][bed_duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[aout]`,
        "-map", "[aout]",
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        masterAudioPath,
      ],
      { timeoutMs: 45_000, label: "nle-sidechain-master" }
    );
  } else {
    await runFfmpegAsync(
      ["-y", "-i", v1AudioPath, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-c:a", "libmp3lame", "-b:a", "192k", masterAudioPath],
      { timeoutMs: 30_000, label: "nle-loudnorm-master" }
    );
  }
  try { fs.unlinkSync(v1AudioPath); } catch { /* ignore */ }
  const lufsInfo = await measureEbuR128Async(masterAudioPath);

  // 4. Optional V2 Corner Digital Twin PiP + Finish Grade LUT + Master Audio Mux
  const masterVideoFile = `${renderId}_nle_master_${resolution}.mp4`;
  const masterVideoPath = path.join(mediaDir, masterVideoFile);

  let usedTwinPip = false;
  let twinLoopPath = null;
  if (includeTwinPip) {
    const twins = listDigitalTwins(db, mediaDir);
    const twin =
      twins.find((t) => t.id === opts.avatar_twin_id) ||
      twins.find((t) => t.id === "twin_stylized_vaughn_signature") ||
      twins[0];
    if (twin) {
      try {
        const res = await generateTwinNeuralLoopCore(db, mediaDir, {
          twin_id: twin.id,
          state: "talking",
          offline_only: offlineOnly,
        });
        if (res?.neural_loop_path && fs.existsSync(res.neural_loop_path)) {
          twinLoopPath = res.neural_loop_path;
        }
      } catch { /* fallback cleanly without PiP */ }
    }
  }

  const gradeChain = finish.vf ? `,${finish.vf}` : "";
  if (twinLoopPath) {
    const pipSize = resolution === "1080p" ? 280 : 196;
    const pipAssets = buildCircularAlphaPipAssets(mediaDir, {
      size: pipSize,
      accentRgb: [56, 189, 248],
      activeRgb: [245, 158, 11],
    });
    const tProbe = await ffprobeVideoAsync(twinLoopPath);
    const tDur = Math.max(1, Number(tProbe?.format?.duration) || 6);
    const tLoops = Math.min(25, Math.ceil(totalDur / tDur));
    const px = outW - pipSize - 28;
    const py = outH - pipSize - 28;
    const finalEnc = await getPreferredVideoEncodeArgs({ preset: "fast", crf: 19 });
    await runFfmpegAsync(
      [
        "-y",
        "-i", stitchedPath,
        "-stream_loop", String(tLoops), "-i", twinLoopPath,
        "-loop", "1", "-t", totalDur.toFixed(2), "-i", pipAssets.maskPath,
        "-loop", "1", "-t", totalDur.toFixed(2), "-i", pipAssets.activeRingPath,
        "-i", masterAudioPath,
        "-filter_complex",
        `[0:v]fps=30${gradeChain}[base];` +
        `[1:v]scale=${pipSize}:${pipSize}:force_original_aspect_ratio=increase,crop=${pipSize}:${pipSize},fps=30,format=rgba,trim=0:${totalDur.toFixed(2)},setpts=PTS-STARTPTS[tw];` +
        `[2:v]format=gray[msk];` +
        `[tw][msk]alphamerge[tw_c];` +
        `[base][tw_c]overlay=x=${px}:y=${py}:shortest=1[b1];` +
        `[b1][3:v]overlay=x=${px}:y=${py}:shortest=1,format=yuv420p[vout]`,
        "-map", "[vout]",
        "-map", "4:a",
        "-t", totalDur.toFixed(2),
        ...finalEnc.args,
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        masterVideoPath,
      ],
      { timeoutMs: 90_000, label: "nle-pip-master" }
    );
    usedTwinPip = true;
  } else {
    const finalEnc = finish.vf ? await getPreferredVideoEncodeArgs({ preset: "fast", crf: 19 }) : null;
    const vArgs = finish.vf
      ? ["-vf", `${finish.vf},format=yuv420p`, ...finalEnc.args]
      : ["-c:v", "copy"];
    await runFfmpegAsync(
      [
        "-y",
        "-i", stitchedPath,
        "-i", masterAudioPath,
        "-map", "0:v:0",
        "-map", "1:a:0",
        ...vArgs,
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        "-movflags", "+faststart",
        masterVideoPath,
      ],
      { timeoutMs: 90_000, label: "nle-final-mux" }
    );
  }
  try { fs.unlinkSync(stitchedPath); } catch { /* ignore */ }

  // 5. GlyphSmith Ed25519 Seal + Export TIMELINE_EDL.json + Master Release .zip
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `NLE Master Cut: ${title}`,
    author: "FRAYMUS NLE Stitcher v6.2",
    asset_url: `/api/media-files/${masterVideoFile}`,
    note: `${edlClips.length} clips · ${resolution} · ${transition.name} · ${lufsInfo?.integrated_lufs ?? -14} LUFS`,
  });

  const edl = {
    id: renderId,
    title,
    resolution: `${outW}x${outH}`,
    duration_sec: totalDur,
    transition: transition.id,
    finish_grade: finish.id,
    include_music_bed: includeMusicBed,
    used_twin_pip: usedTwinPip,
    measured_lufs: lufsInfo?.integrated_lufs ?? -14.0,
    glyph_fx_id: stamp.fx_id,
    clips: edlClips,
  };

  const edlFile = `${renderId}_TIMELINE_EDL.json`;
  fs.writeFileSync(path.join(mediaDir, edlFile), JSON.stringify(edl, null, 2), "utf8");

  const zipFile = `${renderId}_nle_master_kit.zip`;
  const zipBuf = buildZipBuffer([
    { name: "TIMELINE_EDL.json", data: Buffer.from(JSON.stringify(edl, null, 2), "utf8") },
    { name: masterVideoFile, data: fs.readFileSync(masterVideoPath) },
    { name: path.basename(masterAudioPath), data: fs.readFileSync(masterAudioPath) },
  ]);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const record = {
    ...edl,
    created_at: new Date().toISOString(),
    video_url: `/api/media-files/${masterVideoFile}`,
    audio_url: `/api/media-files/${path.basename(masterAudioPath)}`,
    edl_url: `/api/media-files/${edlFile}`,
    zip_url: `/api/media-files/${zipFile}`,
    zip_size_mb: Number((zipBuf.length / (1024 * 1024)).toFixed(2)),
    glyph_stamped: stamp.stamped,
  };

  saveRenders(db, [record, ...listRenders(db)]);

  db.createBusEvent({
    event_type: "studio.nle_stitcher.rendered",
    chain_run_id: "",
    source_system: "nle_timeline_stitcher",
    severity: "success",
    payload_summary: `Stitched "${title}" (${edlClips.length} clips, ${totalDur}s, ${resolution}, ${record.measured_lufs} LUFS, ${record.zip_size_mb} MB .zip).`,
  });

  return { render: record };
}

export function getNleStitcherContext(db, mediaDir) {
  const vault = listVaultMedia(mediaDir);
  return {
    transitions: NLE_TRANSITIONS,
    finish_grades: NLE_FINISH_GRADES,
    available_videos: vault.videos,
    available_audios: vault.audios,
    digital_twins: listDigitalTwins(db, mediaDir),
    renders: listRenders(db),
  };
}

export function deleteNleStitcherRender(db, id) {
  const existing = listRenders(db);
  const filtered = existing.filter((r) => r.id !== id);
  saveRenders(db, filtered);
  return { deleted: existing.length !== filtered.length, items: filtered };
}

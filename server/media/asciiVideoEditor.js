// FRAYMUS v10.0.0 — "ascii" SHA-Chained 9-Square Terminal Video Editor & Content-Addressed Clip Library
// 1. First run ("eval"): splits any video into 9 numbered timed sections (|1,2,3| |4,5,6| |7,8,9|),
//    normalizes to clean Rec.709 + 48kHz stereo mezzanine blocks, SHA-256 hash-chains every slot,
//    and banks every block into a deduplicated reusable library (ascii-lib/clips/<sha16>.mp4).
// 2. Edit via 1..9 ASCII grid: cut/drop slots (|X, 5, 6|), restore slots, or insert ANY media type
//    (reusable library SHA, image/cutout PNG/JPG, fray-tape WAV audio, or another video) into any slot.
// 3. Stitch clean master MP4 (zero debug burn-ins, Rec.709 bt709 tags, 48kHz audio) + .otio timeline + verifiable SHA chain.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { resolveWorkspacePath } from "../team/workspace.js";
import { ffprobeVideoAsync, runFfmpegAsync } from "./asyncFfmpeg.js";

const GENESIS_HASH = "0".repeat(64);
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".bmp"]);
const AUDIO_EXTS = new Set([".wav", ".mp3", ".flac", ".m4a", ".aac", ".ogg"]);
const VIDEO_EXTS = new Set([".mp4", ".mov", ".mkv", ".webm", ".avi"]);

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function sha256Str(str) {
  return crypto.createHash("sha256").update(str, "utf8").digest("hex");
}

function resolveLibPaths(workspaceDir, libDir = "ascii-lib") {
  fs.mkdirSync(workspaceDir, { recursive: true });
  const root = fs.realpathSync(path.resolve(workspaceDir));
  const resolvedLib = resolveWorkspacePath(workspaceDir, libDir);
  const clipsDir = path.join(resolvedLib.fullPath, "clips");
  const boardsDir = path.join(resolvedLib.fullPath, "boards");
  fs.mkdirSync(clipsDir, { recursive: true });
  fs.mkdirSync(boardsDir, { recursive: true });
  return {
    root,
    libDirFull: resolvedLib.fullPath,
    libDirRel: resolvedLib.relPath,
    clipsDir,
    boardsDir,
    indexPath: path.join(resolvedLib.fullPath, "library.json"),
  };
}

function loadLibraryIndex(indexPath) {
  if (!fs.existsSync(indexPath)) return { clips: {}, boards: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8"));
    return {
      clips: parsed?.clips && typeof parsed.clips === "object" ? parsed.clips : {},
      boards: Array.isArray(parsed?.boards) ? parsed.boards : [],
    };
  } catch {
    return { clips: {}, boards: [] };
  }
}

function saveLibraryIndex(indexPath, index) {
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2), "utf8");
}

function loadBoard(boardsDir, boardId) {
  const safeId = String(boardId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) throw new Error("board_id is required.");
  const p = path.join(boardsDir, `${safeId}.json`);
  if (!fs.existsSync(p)) throw new Error(`ASCII storyboard not found: ${safeId}`);
  return { boardPath: p, board: JSON.parse(fs.readFileSync(p, "utf8")) };
}

function saveBoard(boardsDir, board) {
  const p = path.join(boardsDir, `${board.board_id}.json`);
  fs.writeFileSync(p, JSON.stringify(board, null, 2), "utf8");
  return p;
}

export function renderAsciiBoardGrid(slots = []) {
  const byNum = new Map(slots.map((s) => [Number(s.slot), s]));
  const cell = (n) => {
    const item = byNum.get(n);
    if (!item) return String(n);
    if (item.status === "cut") return "X";
    if (item.status === "inserted") return `${n}*`;
    return String(n);
  };
  return [
    `|${cell(1)}, ${cell(2)}, ${cell(3)}|`,
    `|${cell(4)}, ${cell(5)}, ${cell(6)}|`,
    `|${cell(7)}, ${cell(8)}, ${cell(9)}|`,
  ].join("\n");
}

/**
 * Compute deterministic 9-link SHA-256 hash chain over every slot in sequence.
 */
export function computeBoardShaChain(slots = []) {
  let prev = GENESIS_HASH;
  const updated = slots.map((s) => {
    const payload = `${prev}|${s.slot}|${s.status}|${s.status === "cut" ? "0" : s.clip_sha256 || "0"}`;
    const linkHash = sha256Str(payload);
    const next = { ...s, prev_chain_hash: prev, chain_hash: linkHash };
    prev = linkHash;
    return next;
  });
  return { slots: updated, chain_root: prev };
}

function buildOtioForBoard(board, stitchedRelPath) {
  const fps = board.fps || 24;
  const activeSlots = board.slots.filter((s) => s.status !== "cut");
  const buildClipItems = (kind) =>
    activeSlots.map((s) => ({
      OTIO_SCHEMA: "Clip.1",
      name: `Slot ${s.slot} (${kind === "Audio" ? "A1" : s.media_type} · ${s.clip_sha_short})`,
      media_reference: {
        OTIO_SCHEMA: "ExternalReference.1",
        target_url: s.clip_rel_path,
      },
      source_range: {
        OTIO_SCHEMA: "TimeRange.1",
        start_time: { OTIO_SCHEMA: "RationalTime.1", value: 0, rate: fps },
        duration: {
          OTIO_SCHEMA: "RationalTime.1",
          value: Math.max(1, Math.round((s.duration_sec || 1) * fps)),
          rate: fps,
        },
      },
      metadata: {
        slot: s.slot,
        clip_sha256: s.clip_sha256,
        chain_hash: s.chain_hash,
      },
    }));
  return {
    OTIO_SCHEMA: "Timeline.1",
    name: `ASCII Storyboard ${board.board_id} (SHA ${board.chain_root.slice(0, 12)})`,
    metadata: {
      fraymus_version: "10.1.1",
      board_id: board.board_id,
      chain_root: board.chain_root,
      stitched_output: stitchedRelPath,
    },
    tracks: {
      OTIO_SCHEMA: "Stack.1",
      name: "tracks",
      children: [
        {
          OTIO_SCHEMA: "Track.1",
          name: "V1 · ASCII 9-Square Storyboard",
          kind: "Video",
          children: buildClipItems("Video"),
        },
        {
          OTIO_SCHEMA: "Track.1",
          name: "A1 · ASCII 9-Square Audio",
          kind: "Audio",
          children: buildClipItems("Audio"),
        },
      ],
    },
  };
}

function detectMediaType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (IMAGE_EXTS.has(ext)) return "image";
  if (AUDIO_EXTS.has(ext)) return "audio";
  if (VIDEO_EXTS.has(ext)) return "video";
  throw new Error(`Unsupported media file extension "${ext}". Supported: video, image, or audio.`);
}

async function normalizeMediaToMezzanine({
  srcFullPath,
  mediaType,
  outTmpPath,
  width,
  height,
  fps,
  durationSec,
  startSec = null,
  sliceDurSec = null,
}) {
  const commonVideoOut = [
    "-r", String(fps),
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "20",
    "-pix_fmt", "yuv420p",
    "-colorspace", "bt709",
    "-color_primaries", "bt709",
    "-color_trc", "bt709",
    "-color_range", "tv",
    "-c:a", "aac",
    "-ar", "48000",
    "-ac", "2",
    "-b:a", "192k",
    "-movflags", "+faststart",
    outTmpPath,
  ];

  const vfScale = `scale=${width}:${height}:force_original_aspect_ratio=decrease:out_color_matrix=bt709:out_range=tv,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=#0b0f19,setsar=1`;

  if (mediaType === "image") {
    const dur = Math.max(0.5, Math.min(30, Number(durationSec) || 2.0));
    await runFfmpegAsync(
      [
        "-y", "-v", "error",
        "-loop", "1", "-t", dur.toFixed(3), "-i", srcFullPath,
        "-f", "lavfi", "-t", dur.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo",
        "-vf", vfScale,
        "-map", "0:v:0", "-map", "1:a:0",
        "-t", dur.toFixed(3),
        ...commonVideoOut,
      ],
      { timeoutMs: 45_000, label: "ascii-norm-img" }
    );
    return;
  }

  if (mediaType === "audio") {
    const probe = await ffprobeVideoAsync(srcFullPath);
    const audioDur = Math.max(0.5, Math.min(30, Number(durationSec) || Number(probe?.format?.duration) || 2.0));
    await runFfmpegAsync(
      [
        "-y", "-v", "error",
        "-f", "lavfi", "-t", audioDur.toFixed(3), "-i", `color=c=#0f172a:s=${width}x${height}:r=${fps}`,
        "-i", srcFullPath,
        "-map", "0:v:0", "-map", "1:a:0",
        "-af", `aresample=48000,afade=t=in:st=0:d=0.015,afade=t=out:st=${Math.max(0, audioDur - 0.02).toFixed(3)}:d=0.02`,
        "-t", audioDur.toFixed(3),
        ...commonVideoOut,
      ],
      { timeoutMs: 45_000, label: "ascii-norm-aud" }
    );
    return;
  }

  // Video (with optional slice window + safe silent audio fallback if source has no audio stream)
  const probe = await ffprobeVideoAsync(srcFullPath);
  const hasAudio = (probe?.streams || []).some((s) => s.codec_type === "audio");
  const args = ["-y", "-v", "error"];
  if (startSec !== null) args.push("-ss", Number(startSec).toFixed(3));
  args.push("-i", srcFullPath);
  if (sliceDurSec !== null) args.push("-t", Number(sliceDurSec).toFixed(3));
  else if (durationSec) args.push("-t", Number(durationSec).toFixed(3));

  if (!hasAudio) {
    const silentDur = Number(sliceDurSec || durationSec || probe?.format?.duration || 2.0);
    args.push("-f", "lavfi", "-t", silentDur.toFixed(3), "-i", "anullsrc=r=48000:cl=stereo");
    args.push("-vf", vfScale, "-map", "0:v:0", "-map", "1:a:0", "-shortest");
  } else {
    args.push("-vf", vfScale, "-map", "0:v:0", "-map", "0:a:0");
  }
  args.push(...commonVideoOut);
  await runFfmpegAsync(args, { timeoutMs: 60_000, label: "ascii-norm-vid" });
}

function bankClipIntoLibrary({ root, clipsDir, index, tmpClipPath, mediaType, sourceName, width, height, durationSec }) {
  const fullSha = sha256File(tmpClipPath);
  const shortSha = fullSha.slice(0, 16);
  const finalClipPath = path.join(clipsDir, `${shortSha}.mp4`);
  if (!fs.existsSync(finalClipPath)) {
    fs.copyFileSync(tmpClipPath, finalClipPath);
  }
  try { fs.unlinkSync(tmpClipPath); } catch { /* ignore */ }

  const bytes = fs.statSync(finalClipPath).size;
  const relPath = path.relative(root, finalClipPath).split(path.sep).join("/");
  index.clips[shortSha] = {
    clip_sha256: fullSha,
    clip_sha_short: shortSha,
    clip_rel_path: relPath,
    media_type: mediaType,
    source_name: sourceName,
    width,
    height,
    duration_sec: Number(durationSec.toFixed(3)),
    bytes,
    banked_at: index.clips[shortSha]?.banked_at || new Date().toISOString(),
  };
  return index.clips[shortSha];
}

/**
 * Step 1 ("eval"): Break a source video into 9 numbered ASCII grid sections, SHA-256 chain them,
 * and store every section in the reusable content-addressed clip library.
 */
export async function evalVideoToAsciiGridCore({
  workspaceDir,
  videoPath,
  boardId = "",
  libDir = "ascii-lib",
  fps = 24,
} = {}) {
  const src = resolveWorkspacePath(workspaceDir, videoPath);
  if (!fs.existsSync(src.fullPath)) {
    throw new Error(`Video not found in /workspace: ${videoPath}`);
  }
  const lib = resolveLibPaths(workspaceDir, libDir);
  const index = loadLibraryIndex(lib.indexPath);

  const probe = await ffprobeVideoAsync(src.fullPath);
  const vStream = (probe?.streams || []).find((s) => s.codec_type === "video") || probe?.streams?.[0];
  const totalDur = Math.max(0.9, Number(probe?.format?.duration) || 9.0);
  // Keep mezzanine dimensions even and bounded for snappy terminal iteration
  const rawW = Number(vStream?.width) || 640;
  const rawH = Number(vStream?.height) || 360;
  const scale = Math.min(1, 1280 / Math.max(rawW, rawH));
  const width = Math.max(160, Math.floor((rawW * scale) / 2) * 2);
  const height = Math.max(90, Math.floor((rawH * scale) / 2) * 2);
  const safeFps = Math.max(12, Math.min(60, Number(fps) || 24));

  const id =
    String(boardId || `board_${crypto.randomBytes(3).toString("hex")}`).replace(/[^a-zA-Z0-9_-]/g, "") ||
    `board_${crypto.randomBytes(3).toString("hex")}`;

  const slotDur = totalDur / 9;
  const rawSlots = [];
  for (let i = 0; i < 9; i += 1) {
    const slotNum = i + 1;
    const tStart = i * slotDur;
    const tEnd = i === 8 ? totalDur : (i + 1) * slotDur;
    const dur = Math.max(0.1, tEnd - tStart);
    const tmpPath = path.join(lib.clipsDir, `.tmp_${id}_s${slotNum}_${process.pid}.mp4`);

    await normalizeMediaToMezzanine({
      srcFullPath: src.fullPath,
      mediaType: "video",
      outTmpPath: tmpPath,
      width,
      height,
      fps: safeFps,
      startSec: tStart,
      sliceDurSec: dur,
    });

    const banked = bankClipIntoLibrary({
      root: lib.root,
      clipsDir: lib.clipsDir,
      index,
      tmpClipPath: tmpPath,
      mediaType: "video",
      sourceName: `${path.basename(src.relPath)}#slot${slotNum}`,
      width,
      height,
      durationSec: dur,
    });

    rawSlots.push({
      slot: slotNum,
      status: "active", // "active" | "cut" | "inserted"
      t_start_sec: Number(tStart.toFixed(3)),
      t_end_sec: Number(tEnd.toFixed(3)),
      duration_sec: banked.duration_sec,
      bytes: banked.bytes,
      media_type: banked.media_type,
      source_name: banked.source_name,
      clip_sha256: banked.clip_sha256,
      clip_sha_short: banked.clip_sha_short,
      clip_rel_path: banked.clip_rel_path,
    });
  }

  const chained = computeBoardShaChain(rawSlots);
  const board = {
    board_id: id,
    source_video: src.relPath,
    width,
    height,
    fps: safeFps,
    total_source_sec: Number(totalDur.toFixed(3)),
    chain_root: chained.chain_root,
    slots: chained.slots,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  saveBoard(lib.boardsDir, board);
  if (!index.boards.includes(id)) index.boards.unshift(id);
  saveLibraryIndex(lib.indexPath, index);

  return {
    ok: true,
    board_id: board.board_id,
    source_video: board.source_video,
    resolution: `${width}x${height}`,
    fps: safeFps,
    chain_root: board.chain_root,
    ascii_grid: renderAsciiBoardGrid(board.slots),
    slots: board.slots,
    library_clip_count: Object.keys(index.clips).length,
  };
}

/**
 * Step 2: Edit a slot (1..9) on an existing ASCII board:
 * - action="cut": marks slot X (dropped from stitch, hash-chained)
 * - action="restore": restores a cut slot
 * - action="insert": inserts a reusable library SHA, image, audio, or video clip into the slot!
 */
export async function editAsciiGridSlotCore({
  workspaceDir,
  boardId,
  action = "cut", // "cut" | "restore" | "insert"
  slot,
  mediaPath = "",
  clipSha = "",
  durationSec = 0,
  libDir = "ascii-lib",
} = {}) {
  const slotNum = Number(slot);
  if (!Number.isInteger(slotNum) || slotNum < 1 || slotNum > 9) {
    throw new Error(`Invalid slot "${slot}". Choose an integer 1..9.`);
  }
  const lib = resolveLibPaths(workspaceDir, libDir);
  const index = loadLibraryIndex(lib.indexPath);
  const { board } = loadBoard(lib.boardsDir, boardId);
  const idx = board.slots.findIndex((s) => Number(s.slot) === slotNum);
  if (idx < 0) throw new Error(`Slot ${slotNum} missing from board ${boardId}`);

  const safeAction = String(action || "cut").toLowerCase();
  const targetSlot = { ...board.slots[idx] };

  if (safeAction === "cut" || safeAction === "drop" || safeAction === "remove") {
    targetSlot.status = "cut";
  } else if (safeAction === "restore" || safeAction === "keep") {
    targetSlot.status = "active";
  } else if (safeAction === "insert" || safeAction === "swap") {
    const cleanSha = String(clipSha || "").trim().replace(/^sha:/i, "");
    if (cleanSha) {
      const matchKey = Object.keys(index.clips).find((k) => k.startsWith(cleanSha) || index.clips[k].clip_sha256.startsWith(cleanSha));
      if (!matchKey) throw new Error(`Reusable clip SHA not found in library: ${cleanSha}`);
      let clip = index.clips[matchKey];
      const resolvedReusable = resolveWorkspacePath(workspaceDir, clip.clip_rel_path);
      if (!fs.existsSync(resolvedReusable.fullPath)) {
        throw new Error(`Reusable clip file missing on disk: ${clip.clip_rel_path}`);
      }
      // Conform cross-board clips if dimensions differ from target board so -f concat never crashes
      if ((clip.width && clip.width !== board.width) || (clip.height && clip.height !== board.height)) {
        const tmpPath = path.join(lib.clipsDir, `.tmp_conform_${board.board_id}_s${slotNum}_${process.pid}.mp4`);
        await normalizeMediaToMezzanine({
          srcFullPath: resolvedReusable.fullPath,
          mediaType: "video",
          outTmpPath: tmpPath,
          width: board.width,
          height: board.height,
          fps: board.fps,
          durationSec: clip.duration_sec || targetSlot.duration_sec || 2.0,
        });
        const probeConf = await ffprobeVideoAsync(tmpPath);
        clip = bankClipIntoLibrary({
          root: lib.root,
          clipsDir: lib.clipsDir,
          index,
          tmpClipPath: tmpPath,
          mediaType: clip.media_type,
          sourceName: clip.source_name,
          width: board.width,
          height: board.height,
          durationSec: Number(probeConf?.format?.duration) || clip.duration_sec || 2.0,
        });
      }
      targetSlot.status = "inserted";
      targetSlot.media_type = clip.media_type;
      targetSlot.source_name = clip.source_name;
      targetSlot.duration_sec = clip.duration_sec;
      targetSlot.bytes = clip.bytes;
      targetSlot.clip_sha256 = clip.clip_sha256;
      targetSlot.clip_sha_short = clip.clip_sha_short;
      targetSlot.clip_rel_path = clip.clip_rel_path;
    } else if (mediaPath) {
      const resolvedMedia = resolveWorkspacePath(workspaceDir, mediaPath);
      if (!fs.existsSync(resolvedMedia.fullPath)) {
        throw new Error(`Media file not found in /workspace: ${mediaPath}`);
      }
      const mediaType = detectMediaType(resolvedMedia.fullPath);
      const dur = Number(durationSec) > 0 ? Number(durationSec) : targetSlot.duration_sec || 2.0;
      const tmpPath = path.join(lib.clipsDir, `.tmp_ins_${board.board_id}_s${slotNum}_${process.pid}.mp4`);
      await normalizeMediaToMezzanine({
        srcFullPath: resolvedMedia.fullPath,
        mediaType,
        outTmpPath: tmpPath,
        width: board.width,
        height: board.height,
        fps: board.fps,
        durationSec: dur,
      });
      const probeNew = await ffprobeVideoAsync(tmpPath);
      const actualDur = Number(probeNew?.format?.duration) || dur;
      const banked = bankClipIntoLibrary({
        root: lib.root,
        clipsDir: lib.clipsDir,
        index,
        tmpClipPath: tmpPath,
        mediaType,
        sourceName: path.basename(resolvedMedia.relPath),
        width: board.width,
        height: board.height,
        durationSec: actualDur,
      });
      targetSlot.status = "inserted";
      targetSlot.media_type = banked.media_type;
      targetSlot.source_name = banked.source_name;
      targetSlot.duration_sec = banked.duration_sec;
      targetSlot.bytes = banked.bytes;
      targetSlot.clip_sha256 = banked.clip_sha256;
      targetSlot.clip_sha_short = banked.clip_sha_short;
      targetSlot.clip_rel_path = banked.clip_rel_path;
    } else {
      throw new Error("insert requires either media_path or clip_sha.");
    }
  } else {
    throw new Error(`Unsupported slot action "${action}". Use "cut", "restore", or "insert".`);
  }

  board.slots[idx] = targetSlot;
  const chained = computeBoardShaChain(board.slots);
  board.slots = chained.slots;
  board.chain_root = chained.chain_root;
  board.updated_at = new Date().toISOString();

  saveBoard(lib.boardsDir, board);
  saveLibraryIndex(lib.indexPath, index);

  return {
    ok: true,
    board_id: board.board_id,
    action: safeAction,
    slot: slotNum,
    chain_root: board.chain_root,
    ascii_grid: renderAsciiBoardGrid(board.slots),
    active_slots: board.slots.filter((s) => s.status !== "cut").map((s) => s.slot),
    cut_slots: board.slots.filter((s) => s.status === "cut").map((s) => s.slot),
    updated_slot: board.slots[idx],
  };
}

/**
 * Step 3: Stitch all active (non-cut) squares into a clean Rec.709 + 48kHz master MP4 + optional .otio timeline!
 */
export async function stitchAsciiBoardCore({
  workspaceDir,
  boardId,
  outputPath = "ascii_cut.mp4",
  exportOtio = true,
  libDir = "ascii-lib",
} = {}) {
  const lib = resolveLibPaths(workspaceDir, libDir);
  const { board } = loadBoard(lib.boardsDir, boardId);
  const active = board.slots.filter((s) => s.status !== "cut");
  if (active.length === 0) {
    throw new Error("Cannot stitch: all 9 slots are cut. Restore or insert at least 1 slot.");
  }

  const outTarget = resolveWorkspacePath(workspaceDir, outputPath);
  fs.mkdirSync(path.dirname(outTarget.fullPath), { recursive: true });

  const concatPath = path.join(lib.boardsDir, `.concat_${board.board_id}_${process.pid}.txt`);
  const lines = active.map((s) => {
    const resolvedClip = resolveWorkspacePath(workspaceDir, s.clip_rel_path);
    if (!fs.existsSync(resolvedClip.fullPath)) {
      throw new Error(`Missing banked clip for slot ${s.slot}: ${s.clip_rel_path}`);
    }
    return `file '${resolvedClip.fullPath.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
  });
  fs.writeFileSync(concatPath, lines.join("\n"), "utf8");

  try {
    await runFfmpegAsync(
      [
        "-y", "-v", "error",
        "-f", "concat", "-safe", "0", "-i", concatPath,
        "-vf", "scale=out_color_matrix=bt709:out_range=tv",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "19",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709",
        "-color_primaries", "bt709",
        "-color_trc", "bt709",
        "-color_range", "tv",
        "-c:a", "aac",
        "-ar", "48000",
        "-ac", "2",
        "-b:a", "192k",
        "-movflags", "+faststart",
        outTarget.fullPath,
      ],
      { timeoutMs: 90_000, label: "ascii-stitch" }
    );
  } finally {
    try { fs.unlinkSync(concatPath); } catch { /* ignore */ }
  }

  const probe = await ffprobeVideoAsync(outTarget.fullPath);
  const outSha = sha256File(outTarget.fullPath);

  let otioRelPath = "";
  if (exportOtio) {
    const otioFullPath = outTarget.fullPath.replace(/\.mp4$/i, "") + ".otio";
    const otioObj = buildOtioForBoard(board, outTarget.relPath);
    fs.writeFileSync(otioFullPath, JSON.stringify(otioObj, null, 2), "utf8");
    otioRelPath = path.relative(lib.root, otioFullPath).split(path.sep).join("/");
  }

  return {
    ok: true,
    board_id: board.board_id,
    chain_root: board.chain_root,
    ascii_grid: renderAsciiBoardGrid(board.slots),
    stitched_slots: active.map((s) => s.slot),
    cut_slots: board.slots.filter((s) => s.status === "cut").map((s) => s.slot),
    output_path: outTarget.relPath,
    output_sha256: outSha,
    otio_path: otioRelPath,
    duration_sec: Number(Number(probe?.format?.duration || 0).toFixed(3)),
    resolution: `${board.width}x${board.height}`,
    fps: board.fps,
  };
}

export function listAsciiLibraryCore({ workspaceDir, libDir = "ascii-lib" } = {}) {
  const lib = resolveLibPaths(workspaceDir, libDir);
  const index = loadLibraryIndex(lib.indexPath);
  const clips = Object.values(index.clips);
  return {
    ok: true,
    lib_dir: lib.libDirRel,
    clip_count: clips.length,
    board_count: index.boards.length,
    boards: index.boards,
    clips,
  };
}

export function verifyAsciiBoardChainCore({ workspaceDir, boardId, libDir = "ascii-lib" } = {}) {
  const lib = resolveLibPaths(workspaceDir, libDir);
  const { board } = loadBoard(lib.boardsDir, boardId);
  const diskMismatches = [];

  for (const s of board.slots) {
    if (s.status === "cut") continue;
    let absClip;
    try {
      absClip = resolveWorkspacePath(workspaceDir, s.clip_rel_path).fullPath;
    } catch {
      diskMismatches.push({ slot: s.slot, reason: "clip_path_outside_workspace" });
      continue;
    }
    if (!fs.existsSync(absClip)) {
      diskMismatches.push({ slot: s.slot, reason: "clip_file_missing" });
      continue;
    }
    const actualSha = sha256File(absClip);
    if (actualSha !== s.clip_sha256) {
      diskMismatches.push({ slot: s.slot, reason: "clip_sha_mismatch", expected: s.clip_sha256, actual: actualSha });
    }
  }

  const recomputed = computeBoardShaChain(board.slots);
  const chainValid = recomputed.chain_root === board.chain_root;

  return {
    ok: chainValid && diskMismatches.length === 0,
    board_id: board.board_id,
    chain_valid: chainValid,
    chain_root: board.chain_root,
    disk_mismatches: diskMismatches,
    ascii_grid: renderAsciiBoardGrid(board.slots),
  };
}

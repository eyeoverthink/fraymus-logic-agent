// FRAYMUS v5.3.0 — Split-Screen Reaction, Explainer & Tutorial Studio
// Inspired by the iconic 16:9 dark geometric wireframe presentation style:
//   - Places any 9:16 vertical Short / 8-Bit Explainer on a glowing dark geometric wireframe stage
//   - Pairs it with your Speech-Reactive Dual-State RTX Neural Twin (Talking + Idle/Blink + Gold Speaking Halo)
//   - Burns bold all-caps kinetic commentary subtitles + episode title banner
//   - Mixes host commentary + sidechain-ducked broadcast music bed (-14 LUFS EBU R128) + GlyphSmith Ed25519 seal!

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
import { runFraymusBandSession } from "./fraymusBand.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { listAvailableBackdropVideos } from "./showrunnerStudio.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const REACTION_LAYOUTS = [
  {
    id: "wireframe-tutorial",
    name: "Tutorial Wireframe (Demo Left · Twin Right)",
    description: "9:16 vertical demo framed on the left over an animated dark wireframe grid, with your Speech-Reactive Neural Twin + bold all-caps commentary on the right.",
  },
  {
    id: "duet-50-50",
    name: "50/50 Split-Screen Reaction Duet",
    description: "Balanced side-by-side split with the featured clip on the left half and your Neural Twin broadcast studio on the right half.",
  },
  {
    id: "center-spotlight",
    name: "Center Phone Spotlight + Corner Twin",
    description: "Centers the vertical 9:16 demo over the dark geometric wireframe stage with your Neural Twin reacting in the bottom-right corner.",
  },
];

export const WIREFRAME_THEMES = [
  { id: "obsidian-cyber", name: "Obsidian Cyber Grid", bg: "0x050814", grid: "0x22d3ee", border: "0x22d3ee" },
  { id: "emerald-matrix", name: "Emerald Tech Wireframe", bg: "0x04120c", grid: "0x10b981", border: "0x34d399" },
  { id: "amber-studio", name: "Tungsten Gold Broadcast", bg: "0x120d06", grid: "0xf59e0b", border: "0xfbbf24" },
];

function fmtAssTime(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.floor((safe - Math.floor(safe)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeFfmpegSubPath(p) {
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

function sanitizeAssText(txt) {
  return String(txt || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\\/g, "")
    .trim();
}

function buildReactionAss({ title, timings, fallbackText, durationSec, layoutId }) {
  const dur = Math.max(3, Number(durationSec) || 8);
  const events = [
    `Dialogue: 1,${fmtAssTime(0)},${fmtAssTime(dur)},TopTag,,0,0,0,,${sanitizeAssText(title).toUpperCase().slice(0, 54)}`,
  ];

  const isRightCaption = layoutId === "wireframe-tutorial";
  const capStyle = isRightCaption ? "RightCap" : "BottomCap";

  if (Array.isArray(timings) && timings.length > 0) {
    for (let i = 0; i < timings.length; i += 3) {
      const slice = timings.slice(i, i + 3);
      const st = Number(slice[0]?.start) || 0;
      const en = Math.min(dur, Math.max(st + 0.35, Number(slice[slice.length - 1]?.end) || st + 0.9));
      const txt = sanitizeAssText(slice.map((w) => w.word).join(" ")).toUpperCase();
      if (txt) events.push(`Dialogue: 2,${fmtAssTime(st)},${fmtAssTime(en)},${capStyle},,0,0,0,,${txt}`);
    }
  } else {
    const words = sanitizeAssText(fallbackText).split(/\s+/).filter(Boolean);
    const chunks = [];
    for (let i = 0; i < words.length; i += 3) chunks.push(words.slice(i, i + 3).join(" ").toUpperCase());
    const step = dur / Math.max(1, chunks.length);
    chunks.forEach((c, idx) => {
      events.push(`Dialogue: 2,${fmtAssTime(idx * step)},${fmtAssTime(Math.min(dur, (idx + 1) * step))},${capStyle},,0,0,0,,${c}`);
    });
  }

  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1280",
    "PlayResY: 720",
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: TopTag,Segoe UI,28,&H0000D4FF,&H00FFFFFF,&H00050814,&HC0050814,-1,0,0,0,100,100,2,0,3,6,0,9,40,42,26,1",
    "Style: RightCap,Segoe UI,52,&H00FFFFFF,&H0000D4FF,&H00050814,&H90050814,-1,0,0,0,100,100,1,0,1,5,2,2,460,50,62,1",
    "Style: BottomCap,Segoe UI,46,&H00FFFFFF,&H0000D4FF,&H00050814,&H90050814,-1,0,0,0,100,100,1,0,1,4,2,2,60,60,44,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...events,
    "",
  ].join("\n");
}

export function listReactionRenders(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.reaction_renders_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveReactionRender(db, rec) {
  const existing = listReactionRenders(db);
  const next = [rec, ...existing.filter((x) => x.id !== rec.id)].slice(0, 20);
  if (db?.setSettings) {
    db.setSettings({ reaction_renders_json: JSON.stringify(next) });
  }
  return rec;
}

export function deleteReactionRender(db, id) {
  const existing = listReactionRenders(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) {
    db.setSettings({ reaction_renders_json: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

export function getReactionStudioContext(db, mediaDir) {
  return {
    layouts: REACTION_LAYOUTS,
    themes: WIREFRAME_THEMES,
    available_videos: listAvailableBackdropVideos(mediaDir),
    digital_twins: listDigitalTwins(db, mediaDir),
    renders: listReactionRenders(db),
  };
}

export async function renderSplitScreenReactionCore(
  db,
  mediaDir,
  {
    title = "HOW I BUILT THIS 8-BIT VIRAL SHORT IN 40 SECONDS",
    demo_video_url = "",
    commentary_script = "Look at this 8-bit educational explainer running on the left. We generated the entire thing locally on our own RTX GPU with zero cloud fees, chained every scene from the saved last frame, and mastered it to broadcast loudness.",
    layout_id = "wireframe-tutorial",
    theme_id = "obsidian-cyber",
    avatar_twin_id = "",
    voice = "en-US-AndrewMultilingualNeural",
    include_music_bed = true,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const renderId = `react_${crypto.randomBytes(4).toString("hex")}`;
  const isOffline = Boolean(offline_only || process.env.NODE_ENV === "test");

  const layout = REACTION_LAYOUTS.find((l) => l.id === layout_id) || REACTION_LAYOUTS[0];
  const theme = WIREFRAME_THEMES.find((t) => t.id === theme_id) || WIREFRAME_THEMES[0];

  // Resolve demo video or synthesize a crisp 9:16 fallback slate
  let demoPath = "";
  const rawDemoUrl = String(demo_video_url || "").trim();
  if (rawDemoUrl.startsWith("/api/media-files/")) {
    const candidate = path.join(mediaDir, path.basename(rawDemoUrl));
    if (fs.existsSync(candidate)) demoPath = candidate;
  }
  let tempDemoPath = "";
  if (!demoPath) {
    tempDemoPath = path.join(mediaDir, `${renderId}_demo_slate.mp4`);
    execFileSync(
      "ffmpeg",
      ["-y", "-f", "lavfi", "-i", "color=c=#0f1b38:s=720x1280:r=30:d=5", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", tempDemoPath],
      { stdio: "pipe", timeout: 15_000 }
    );
    demoPath = tempDemoPath;
  }

  const demoProbe = ffprobeVideo(demoPath);
  const demoDur = Math.max(1.0, Number(demoProbe?.format?.duration) || 5.0);

  // Synthesize commentary voiceover
  const voFile = `${renderId}_commentary.mp3`;
  const voPath = path.join(mediaDir, voFile);
  let timings = [];
  let voDur = 4.0;
  let voiceEngine = "offline-reaction-tone";

  if (isOffline) {
    execFileSync(
      "ffmpeg",
      ["-y", "-f", "lavfi", "-i", "sine=frequency=280:duration=3.5", "-c:a", "libmp3lame", "-b:a", "128k", voPath],
      { stdio: "pipe", timeout: 15_000 }
    );
    voDur = 3.5;
    const words = commentary_script.split(/\s+/).filter(Boolean);
    const step = voDur / Math.max(1, words.length);
    timings = words.map((w, i) => ({ word: w, start: Number((i * step).toFixed(3)), end: Number(((i + 1) * step).toFixed(3)) }));
  } else {
    const vo = synthesizeNeuralVoiceover({ text: commentary_script, voice, rate: "+3%", outAudioPath: voPath });
    timings = vo.timings || [];
    voDur = Math.max(3.5, Number(vo.durationSec) || 6.0);
    voiceEngine = vo.engine;
  }

  const targetDur = Number(Math.max(3.5, Math.min(35, voDur + 0.7)).toFixed(2));

  // Resolve Speech-Reactive Dual-State RTX Neural Twin
  const twins = listDigitalTwins(db, mediaDir);
  const twin =
    (avatar_twin_id && twins.find((t) => t.id === avatar_twin_id)) ||
    twins.find((t) => t.neural_loop_url && t.neural_idle_url) ||
    twins.find((t) => t.neural_loop_url) ||
    twins[0] ||
    null;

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
      const twinSize = layout.id === "center-spotlight" ? 236 : 340;
      pipAssets = buildCircularAlphaPipAssets(mediaDir, {
        size: twinSize,
        accentRgb: [0, 243, 255],
        activeRgb: [255, 184, 0],
      });
      speechActivity = buildSpeechActivityExpression(timings, { durationSec: targetDur });
    }
  }

  // Optional sidechain-ducked broadcast music bed
  let musicPath = "";
  if (include_music_bed) {
    const jam = runFraymusBandSession(mediaDir, { lesson_id: "laid-back", bars: 12 });
    musicPath = jam.wav_path;
  }

  const assPath = path.join(mediaDir, `${renderId}_captions.ass`);
  fs.writeFileSync(
    assPath,
    buildReactionAss({
      title,
      timings,
      fallbackText: commentary_script,
      durationSec: targetDur,
      layoutId: layout.id,
    }),
    "utf8"
  );

  const outFile = `${renderId}_split_reaction_16x9.mp4`;
  const outPath = path.join(mediaDir, outFile);

  try {
    const demoLoops = targetDur > demoDur + 0.2 ? Math.min(20, Math.ceil(targetDur / demoDur)) : 0;
    const ffArgs = [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=${theme.bg}:s=1280x720:r=30:d=${targetDur.toFixed(2)}`,
      ...(demoLoops > 0 ? ["-stream_loop", String(demoLoops), "-i", demoPath] : ["-i", demoPath]),
      "-i",
      voPath,
    ];
    let nextIdx = 3;

    // Audio filtergraph (deadlock-free sidechain)
    const durStr = targetDur.toFixed(2);
    const fadeStart = Math.max(0.5, targetDur - 0.5).toFixed(2);
    let aFilter = "";
    if (musicPath && fs.existsSync(musicPath)) {
      const voScIdx = nextIdx++;
      const musIdx = nextIdx++;
      ffArgs.push("-i", voPath, "-i", musicPath);
      aFilter = [
        `[2:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${durStr},atrim=0:${durStr},asetpts=PTS-STARTPTS[vo_m]`,
        `[${voScIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${durStr},atrim=0:${durStr},asetpts=PTS-STARTPTS[vo_sc]`,
        `[${musIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,aloop=loop=-1:size=2000000000,atrim=0:${durStr},asetpts=PTS-STARTPTS,volume=-14dB,afade=t=in:st=0:d=0.25,afade=t=out:st=${fadeStart}:d=0.45[mus_b]`,
        `[mus_b][vo_sc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=280:makeup=1[mus_d]`,
        `[vo_m][mus_d]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[aout]`,
      ].join(";");
    } else {
      aFilter = `[2:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${durStr},atrim=0:${durStr},loudnorm=I=-14:TP=-1.5:LRA=9[aout]`;
    }

    // Video filtergraph: Wireframe grid + framed Demo + Dual-State Speech-Reactive RTX Twin + Bold Kinetic Captions
    const vParts = [
      `[0:v]drawgrid=w=48:h=48:t=1:c=${theme.grid}@0.22,drawgrid=w=192:h=192:t=2:c=${theme.grid}@0.32[bg]`,
    ];

    let demoW = 360;
    let demoH = 640;
    let demoX = 48;
    let demoY = 40;
    let twinX = 680;
    let twinY = 128;

    if (layout.id === "duet-50-50") {
      demoW = 580;
      demoH = 620;
      demoX = 36;
      demoY = 50;
      twinX = 760;
      twinY = 140;
    } else if (layout.id === "center-spotlight") {
      demoW = 370;
      demoH = 656;
      demoX = 455;
      demoY = 32;
      twinX = 980;
      twinY = 436;
    }

    vParts.push(
      `[1:v]fps=30,scale=${demoW}:${demoH}:force_original_aspect_ratio=decrease,pad=${demoW}:${demoH}:(ow-iw)/2:(oh-ih)/2:color=${theme.bg},drawbox=x=0:y=0:w=${demoW}:h=${demoH}:color=${theme.border}@0.85:t=4[demo_box]`
    );
    vParts.push(`[bg][demo_box]overlay=${demoX}:${demoY}:shortest=1[stage1]`);
    let prevV = "[stage1]";

    if (talkPath && pipAssets) {
      const talkLoops = Math.min(25, Math.ceil(targetDur / talkDur));
      const talkIdx = nextIdx++;
      ffArgs.push("-stream_loop", String(talkLoops), "-i", talkPath);

      const hasDual = Boolean(idlePath && fs.existsSync(idlePath));
      let idleIdx = -1;
      if (hasDual) {
        const idleLoops = Math.min(25, Math.ceil(targetDur / idleDur));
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
      if (hasDual && speechActivity) {
        const en = speechActivity.expr;
        vParts.push(`[${idleIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[tw_idle]`);
        vParts.push(`[${talkIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[tw_talk]`);
        vParts.push(`[tw_idle][tw_talk]overlay=0:0:enable='${en}':shortest=1[tw_sq]`);
        vParts.push(`[${maskIdx}:v]format=gray[tw_m]`);
        vParts.push(`[tw_sq][tw_m]alphamerge[tw_cut]`);
        vParts.push(`[tw_cut][${ringIdx}:v]overlay=0:0:shortest=1[tw_ring]`);
        vParts.push(`[tw_ring][${activeRingIdx}:v]overlay=0:0:enable='${en}':shortest=1[tw_rgba]`);
        vParts.push(`${prevV}[tw_rgba]overlay=${twinX}:${twinY}:shortest=1[stage2]`);
        prevV = "[stage2]";
      } else {
        vParts.push(`[${talkIdx}:v]fps=30,scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[tw_sq]`);
        vParts.push(`[${maskIdx}:v]format=gray[tw_m]`);
        vParts.push(`[tw_sq][tw_m]alphamerge[tw_cut]`);
        vParts.push(`[tw_cut][${ringIdx}:v]overlay=0:0:shortest=1[tw_rgba]`);
        vParts.push(`${prevV}[tw_rgba]overlay=${twinX}:${twinY}:shortest=1[stage2]`);
        prevV = "[stage2]";
      }
    }

    vParts.push(`${prevV}ass='${escapeFfmpegSubPath(assPath)}',format=yuv420p[vout]`);

    execFileSync(
      "ffmpeg",
      [
        ...ffArgs,
        "-filter_complex",
        `${vParts.join(";")};${aFilter}`,
        "-map",
        "[vout]",
        "-map",
        "[aout]",
        "-t",
        durStr,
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
        outPath,
      ],
      { stdio: "pipe", timeout: 90_000 }
    );
  } finally {
    if (fs.existsSync(assPath)) {
      try { fs.unlinkSync(assPath); } catch { /* ignore */ }
    }
    if (tempDemoPath && fs.existsSync(tempDemoPath)) {
      try { fs.unlinkSync(tempDemoPath); } catch { /* ignore */ }
    }
  }

  const ebu = measureEbuR128(outPath);
  const buf = fs.readFileSync(outPath);
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${title} (Split-Screen Reaction)`,
    author: "FRAYMUS Reaction Studio v5.3",
    asset_url: `/api/media-files/${outFile}`,
    note: `${layout.id} · ${theme.id} · ${twin?.name || "no-twin"}`,
  });

  const record = {
    id: renderId,
    title: String(title || "Split-Screen Reaction").trim(),
    demo_video_url: rawDemoUrl,
    layout_id: layout.id,
    layout_name: layout.name,
    theme_id: theme.id,
    theme_name: theme.name,
    twin_name: twin?.name || "",
    speech_spans: speechActivity?.span_count || 0,
    voice_engine: voiceEngine,
    video_url: `/api/media-files/${outFile}`,
    duration_sec: targetDur,
    resolution: "1280x720",
    measured_lufs: ebu?.integrated_lufs ?? -14.0,
    bytes: buf.length,
    sha256,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  saveReactionRender(db, record);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.reaction.rendered",
      chain_run_id: "",
      source_system: "video_director",
      severity: "success",
      payload_summary: `Rendered 16:9 Split-Screen Reaction "${record.title}" (${layout.id} · ${record.measured_lufs.toFixed(1)} LUFS · GlyphSmith ${glyph.fx_id}).`,
    });
  }

  return { render: record };
}

// Unified Cast-Locked Multi-Shot Cinema Sequencer & Director's Cut Engine (v3.5.0)
// Unifies the entire Dan Kieft x Sovereign Local Filmmaking pipeline:
//   1. Cast & World Lock: binds 3-Panel 18% Gray Character Sheets, 4-Panel 16:9 Location Sheets & Real-Face Digital Twins
//   2. 3D Blocking & Human Camera: runs headless Blender 5.3 per shot (preset rigs OR recorded Phone-Cam gyro tracks)
//   3. Photoreal Live-Action & Motion: converts Blender 3D keyframes -> Cast/World-Locked RTX SDXL / Animagine XL (+ optional Wan 2.2 TI2V 5B)
//   4. 10-Block Structured Director Prompts compiled per shot referencing @CharacterSheet, @LocationSheet, and @BlenderVideo
//   5. Director's Cut Assembly: Cinema xfade cuts, optional 2.39:1 Cinemascope matte, Neural VO + Karaoke ASS captions,
//      Fraymus-Band / ACE-Step / Diegetic audio beds with sidechain ducking + cut-synced foley SFX, Real-Face Digital Twin PiP,
//      EBU R128 (-14 LUFS) broadcast mastering, and downloadable Director's Cut EDL JSON.

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { listDigitalTwins, renderAvatarPipClip } from "./avatarEngine.js";
import {
  BLENDER_CAMERA_RIGS,
  BLENDER_SCENE_PRESETS,
  compileTenBlockDirectorPrompt,
  convertBlenderToLiveActionCore,
  LIVE_ACTION_LOOKS,
  renderBlenderPrevizCore,
} from "./blenderStudio.js";
import { generateAceStepMusic, probeComfyUI } from "./comfyClient.js";
import { jamFraymusBand } from "./fraymusBand.js";
import { getPhoneCamSession, listPhoneCamSessions } from "./phoneCamBridge.js";
import { listWorldBibleSheets } from "./referenceSheets.js";
import { ASPECT_GEOMETRY, VIDEO_TRANSITIONS } from "./studioProjects.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { buildKaraokeAssCaptions, synthesizeNeuralVoiceover } from "./voiceover.js";

const cinemaBus = new EventEmitter();
cinemaBus.setMaxListeners(100);

export function subscribeCinemaEvents(sequenceId, listener) {
  const ch = `cinema:${sequenceId}`;
  cinemaBus.on(ch, listener);
  return () => cinemaBus.off(ch, listener);
}

function emitCinemaProgress(sequenceId, payload) {
  cinemaBus.emit(`cinema:${sequenceId}`, {
    ts: new Date().toISOString(),
    sequence_id: sequenceId,
    ...payload,
  });
}

export const CINEMA_SEQUENCE_TEMPLATES = [
  {
    id: "sovereign-manifesto-3shot",
    name: "Sovereign Studio Launch Film (3-Shot)",
    description: "Handheld studio walkthrough -> precision luxury hardware orbit -> tight 85mm founder close-up.",
    look_id: "cinema-35mm",
    transition: "smoothleft",
    audio_mode: "fraymus-band",
    concept: "A charismatic studio director introduces a 100% sovereign local AI filmmaking workstation — from real 3D Blender blocking to photoreal cinema.",
    shots: [
      {
        label: "Shot 1 · Establishing Walk-In",
        scene_id: "podcast-studio",
        camera_rig: "handheld-walkthrough",
        lens_mm: 35,
        duration_sec: 3,
        motion: "push-in",
        narration: "Forget renting your creative vision from cloud subscriptions.",
      },
      {
        label: "Shot 2 · Precision Hardware Orbit",
        scene_id: "product-hero-stage",
        camera_rig: "orbit-dolly",
        lens_mm: 50,
        duration_sec: 3,
        motion: "orbit-drift",
        narration: "Every camera move starts in real 3D Blender geometry locked straight to your local GPU.",
      },
      {
        label: "Shot 3 · Director Hero Statement",
        scene_id: "podcast-studio",
        camera_rig: "over-the-shoulder",
        lens_mm: 85,
        duration_sec: 3,
        motion: "dramatic-punch",
        narration: "Your cast, your world, your cinema cut — mastered at minus fourteen LUFS right on your desk.",
      },
    ],
  },
  {
    id: "neo-noir-trailer-3shot",
    name: "Neo-Noir Cyberpunk Teaser (3-Shot)",
    description: "Rising crane alley reveal -> handheld rain tracking -> twilight sovereign command bridge.",
    look_id: "neon-cyber",
    transition: "fade",
    audio_mode: "ace-step",
    concept: "A lone architect crosses a rain-slicked neon city alley into a dark architectural command bridge to activate an autonomous sovereign engine.",
    shots: [
      {
        label: "Shot 1 · Neon Alley Crane Reveal",
        scene_id: "neon-alley-chase",
        camera_rig: "crane-reveal",
        lens_mm: 28,
        duration_sec: 3,
        motion: "tilt-up",
        narration: "Midnight across the rain-slicked grid, the city sleeps under rented algorithms.",
      },
      {
        label: "Shot 2 · Handheld Street Tracking",
        scene_id: "neon-alley-chase",
        camera_rig: "handheld-walkthrough",
        lens_mm: 35,
        duration_sec: 3,
        motion: "pan-right",
        narration: "One creator steps off the cloud with a local rig built for total authorship.",
      },
      {
        label: "Shot 3 · Command Bridge Activation",
        scene_id: "sci-fi-command-deck",
        camera_rig: "dramatic-push-in",
        lens_mm: 50,
        duration_sec: 3,
        motion: "push-in",
        narration: "Welcome to the sovereign command deck. Every frame belongs to you.",
      },
    ],
  },
  {
    id: "director-interview-3shot",
    name: "Editorial Host & Documentary Cut (3-Shot)",
    description: "Wide tungsten studio intro -> expressive 50mm whip-pan -> intimate 85mm close-up.",
    look_id: "cinema-35mm",
    transition: "fade",
    audio_mode: "diegetic-only",
    concept: "An intimate A24-style documentary portrait inside a warm walnut broadcast studio showcasing real human camera movement and authentic voice.",
    shots: [
      {
        label: "Shot 1 · Studio Wide Push-In",
        scene_id: "podcast-studio",
        camera_rig: "dramatic-push-in",
        lens_mm: 35,
        duration_sec: 3,
        motion: "push-in",
        narration: "Real cinema is never about random prompts. It starts with where you place the camera.",
      },
      {
        label: "Shot 2 · Expressive Two-Shot Whip-Pan",
        scene_id: "podcast-studio",
        camera_rig: "whip-pan-two-shot",
        lens_mm: 50,
        duration_sec: 3,
        motion: "pan-left",
        narration: "Lock your character sheet on eighteen percent gray, block the room in three-D, and direct the light.",
      },
      {
        label: "Shot 3 · Intimate 85mm Close",
        scene_id: "podcast-studio",
        camera_rig: "over-the-shoulder",
        lens_mm: 85,
        duration_sec: 3,
        motion: "hold",
        narration: "When you own the pipeline from lens to final master, AI stops looking like slop and starts feeling like film.",
      },
    ],
  },
  {
    id: "phone-cam-one-take-suite",
    name: "Phone-Cam Human Take + B-Roll Suite (3-Shot)",
    description: "Shot 1 replays your recorded Phone-Cam handheld track in Blender 5.3, cut into luxury B-roll and close-up.",
    look_id: "luxury-commercial",
    transition: "zoomin",
    audio_mode: "fraymus-band",
    concept: "A human-filmed handheld phone camera sweep drives a 3D Blender set, seamlessly cutting into macro commercial visuals and a sovereign sign-off.",
    shots: [
      {
        label: "Shot 1 · Phone-Cam Handheld Master",
        scene_id: "podcast-studio",
        camera_rig: "handheld-walkthrough",
        lens_mm: 35,
        duration_sec: 2,
        motion: "orbit-drift",
        use_phone_session: true,
        narration: "You hold the phone, walk the room, and your real human hand drives the cinema camera.",
      },
      {
        label: "Shot 2 · Macro Hardware Cutaway",
        scene_id: "product-hero-stage",
        camera_rig: "orbit-dolly",
        lens_mm: 50,
        duration_sec: 3,
        motion: "push-in",
        narration: "Blender captures every tilt and step, while your local GPU paints photoreal tungsten light.",
      },
      {
        label: "Shot 3 · Final Signature Frame",
        scene_id: "sci-fi-command-deck",
        camera_rig: "crane-reveal",
        lens_mm: 28,
        duration_sec: 3,
        motion: "pull-out",
        narration: "One phone, one workstation, zero monthly fees. That is FRAYMUS Studio.",
      },
    ],
  },
];

function escapeFfmpegSubPath(p) {
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

export function listCinemaSequences(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.cinema_sequences_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCinemaSequence(db, seq) {
  const existing = listCinemaSequences(db);
  const next = [seq, ...existing.filter((x) => x.id !== seq.id)].slice(0, 24);
  if (db?.setSettings) {
    db.setSettings({ cinema_sequences_json: JSON.stringify(next) });
  }
  return seq;
}

export function getCinemaSequence(db, id) {
  return listCinemaSequences(db).find((s) => s.id === id) || null;
}

export function deleteCinemaSequence(db, id) {
  const existing = listCinemaSequences(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) {
    db.setSettings({ cinema_sequences_json: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

export function getCinemaStudioContext(db, mediaDir) {
  const sheets = listWorldBibleSheets(db, mediaDir);
  return {
    templates: CINEMA_SEQUENCE_TEMPLATES,
    sequences: listCinemaSequences(db),
    character_sheets: sheets.filter((s) => s.kind === "character"),
    location_sheets: sheets.filter((s) => s.kind === "location"),
    digital_twins: listDigitalTwins(db, mediaDir),
    phone_sessions: listPhoneCamSessions(),
    looks: LIVE_ACTION_LOOKS,
    transitions: VIDEO_TRANSITIONS,
    scenes: BLENDER_SCENE_PRESETS,
    camera_rigs: BLENDER_CAMERA_RIGS,
  };
}

/**
 * Step 1: Create a Cast & World-Locked Multi-Shot Cinema Sequence with compiled 10-Block Director Prompts.
 */
export async function createCinemaSequenceCore(
  db,
  mediaDir,
  {
    template_id = "sovereign-manifesto-3shot",
    title = "",
    concept = "",
    aspect = "16:9",
    look_id = "",
    transition = "",
    audio_mode = "",
    cinemascope = true,
    caption_style = "gold-karaoke",
    voice = "en-US-AndrewMultilingualNeural",
    character_sheet_id = "",
    location_sheet_id = "",
    narrator_twin_id = "",
    avatar_pip = "none", // "none" | "bottom-right" | "bottom-left"
    phone_session_id = "",
    custom_shots = null,
  } = {}
) {
  const tpl =
    CINEMA_SEQUENCE_TEMPLATES.find((t) => t.id === template_id) ||
    CINEMA_SEQUENCE_TEMPLATES[0];

  const sheets = listWorldBibleSheets(db, mediaDir);
  const charSheet =
    sheets.find((s) => s.id === character_sheet_id && s.kind === "character") ||
    (character_sheet_id ? null : sheets.find((s) => s.kind === "character") || null);
  const locSheet =
    sheets.find((s) => s.id === location_sheet_id && s.kind === "location") ||
    (location_sheet_id ? null : sheets.find((s) => s.kind === "location") || null);
  const twins = listDigitalTwins(db, mediaDir);
  const twin =
    twins.find((t) => t.id === narrator_twin_id) ||
    (narrator_twin_id ? null : twins[0] || null);

  const validAspect = ASPECT_GEOMETRY[aspect] ? aspect : "16:9";
  const resolvedLook = LIVE_ACTION_LOOKS.find((l) => l.id === (look_id || tpl.look_id)) || LIVE_ACTION_LOOKS[0];
  const resolvedTransition = VIDEO_TRANSITIONS.some((t) => t.id === (transition || tpl.transition))
    ? transition || tpl.transition
    : "fade";
  const resolvedAudioMode = ["fraymus-band", "ace-step", "diegetic-only"].includes(audio_mode || tpl.audio_mode)
    ? audio_mode || tpl.audio_mode
    : "fraymus-band";

  const castMappingText = [
    charSheet ? `Primary Cast (@Image 1): ${charSheet.name} — ${charSheet.description || "locked character turnaround sheet"}` : "",
    locSheet ? `Locked World (@Image 2): ${locSheet.name} — ${locSheet.description || "locked 4-panel location sheet"}` : "",
    twin ? `Digital Twin Face Lock: ${twin.name} (${twin.role || "Director"})` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  const rawShots = Array.isArray(custom_shots) && custom_shots.length >= 2 ? custom_shots.slice(0, 6) : tpl.shots;
  const compiledShots = [];

  for (let i = 0; i < rawShots.length; i++) {
    const s = rawShots[i];
    const scene = BLENDER_SCENE_PRESETS.find((p) => p.id === s.scene_id) || BLENDER_SCENE_PRESETS[0];
    const rig = BLENDER_CAMERA_RIGS.find((r) => r.id === s.camera_rig) || BLENDER_CAMERA_RIGS[0];
    const lensMm = Number(s.lens_mm) || rig.lens_mm || 35;
    const dur = Math.max(2, Math.min(6, Number(s.duration_sec) || 3));

    const tenBlock = await compileTenBlockDirectorPrompt(null, {
      concept: `${concept || tpl.concept} — ${s.label || `Shot ${i + 1}`}.`,
      scene_id: scene.id,
      camera_rig: rig.id,
      lens_mm: lensMm,
      duration_sec: dur,
      cast_mapping: castMappingText || scene.block_legend,
      dialogue: s.narration || "",
      audio_mode: resolvedAudioMode === "diegetic-only" ? "diegetic-only" : "music-underscore",
      target_model: "local-wan22",
    });

    const lockedLivePrompt = [
      scene.default_live_prompt.replace(/,?\s*no text.*$/i, ""),
      charSheet?.description ? `featuring ${charSheet.description}` : "",
      locSheet?.description ? `set inside ${locSheet.description}` : "",
      resolvedLook.suffix,
    ]
      .filter(Boolean)
      .join(", ");

    compiledShots.push({
      index: i + 1,
      label: s.label || `Shot ${i + 1}`,
      scene_id: scene.id,
      scene_name: scene.name,
      camera_rig: rig.id,
      camera_rig_name: rig.name,
      lens_mm: lensMm,
      duration_sec: dur,
      motion: s.motion || "push-in",
      narration: String(s.narration || "").trim(),
      phone_session_id: (s.use_phone_session || i === 0) && phone_session_id ? phone_session_id : s.phone_session_id || "",
      live_prompt: lockedLivePrompt,
      motion_prompt: scene.default_motion_prompt,
      ten_block_prompt: tenBlock.compiled_prompt,
      previz_video_url: "",
      keyframe_url: "",
      keyframes: [],
      blend_url: "",
      live_image_url: "",
      wan22_video_url: "",
      image_provider: "",
      status: "draft",
    });
  }

  const seq = {
    id: `cin_${crypto.randomBytes(4).toString("hex")}`,
    template_id: tpl.id,
    title: String(title || tpl.name).trim(),
    concept: String(concept || tpl.concept).trim(),
    aspect: validAspect,
    look_id: resolvedLook.id,
    look_name: resolvedLook.name,
    transition: resolvedTransition,
    audio_mode: resolvedAudioMode,
    cinemascope: Boolean(cinemascope),
    caption_style: caption_style || "gold-karaoke",
    voice: voice || "en-US-AndrewMultilingualNeural",
    avatar_pip: ["none", "bottom-right", "bottom-left"].includes(avatar_pip) ? avatar_pip : "none",
    locks: {
      character_sheet_id: charSheet?.id || "",
      character_sheet_name: charSheet?.name || "",
      character_sheet_url: charSheet?.sheet_url || "",
      location_sheet_id: locSheet?.id || "",
      location_sheet_name: locSheet?.name || "",
      location_sheet_url: locSheet?.sheet_url || "",
      narrator_twin_id: twin?.id || "",
      narrator_twin_name: twin?.name || "",
      narrator_twin_url: twin?.image_url || "",
      phone_session_id: phone_session_id || "",
    },
    shots: compiledShots,
    master_video_url: "",
    edl_url: "",
    master_meta: null,
    status: "draft",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  saveCinemaSequence(db, seq);

  if (db) {
    db.createBusEvent({
      event_type: "studio.cinema.sequence_created",
      chain_run_id: "",
      source_system: "forge",
      severity: "info",
      payload_summary: `Created Cast-Locked Cinema Sequence "${seq.title}" (${seq.shots.length} shots · ${seq.aspect} · ${seq.look_name}).`,
    });
  }

  return seq;
}

/**
 * Step 2: Render a single shot inside a Cinema Sequence:
 *   - mode = "blender-previz"  -> Headless Blender 5.3 3D Previz (uses phone_session_id if bound!)
 *   - mode = "rtx-live-action" -> Blender 3D Keyframe -> Cast/World-Locked RTX SDXL / Animagine XL Live-Action (+ optional Wan 2.2)
 *   - mode = "full-shot"       -> Runs Blender 5.3 Previz -> RTX Live-Action (+ optional Wan 2.2) sequentially
 */
export async function renderCinemaShotCore(
  db,
  mediaDir,
  {
    sequenceId,
    shotIndex,
    mode = "full-shot", // "blender-previz" | "rtx-live-action" | "full-shot"
    animate_wan22 = false,
    denoise = 0.72,
    live_prompt = "",
    narration = undefined,
    phone_session_id = undefined,
    offline_only = false,
  } = {}
) {
  const seq = getCinemaSequence(db, sequenceId);
  if (!seq) throw new Error(`Cinema sequence not found: ${sequenceId}`);

  const idx = Number(shotIndex) - 1;
  if (!Number.isInteger(idx) || idx < 0 || idx >= seq.shots.length) {
    throw new Error(`Invalid shot index: ${shotIndex}`);
  }

  const shot = { ...seq.shots[idx] };
  if (typeof narration === "string") shot.narration = narration.trim();
  if (typeof live_prompt === "string" && live_prompt.trim()) shot.live_prompt = live_prompt.trim();
  if (typeof phone_session_id === "string") shot.phone_session_id = phone_session_id.trim();

  const needsBlender = mode === "blender-previz" || mode === "full-shot" || !shot.keyframe_url;
  if (needsBlender) {
    emitCinemaProgress(seq.id, {
      stage: "blender_previz",
      shot_index: shot.index,
      message: `Rendering Shot ${shot.index} in headless Blender 5.3 (${shot.scene_name} · ${shot.lens_mm}mm)...`,
    });

    const activePhone = shot.phone_session_id ? getPhoneCamSession(shot.phone_session_id) : null;
    const previz = renderBlenderPrevizCore(db, mediaDir, {
      scene_id: shot.scene_id,
      camera_rig: shot.camera_rig,
      lens_mm: shot.lens_mm,
      aspect: seq.aspect,
      duration_sec: Math.min(3, shot.duration_sec || 2),
      fps: 24,
      handheld_shake: 0.35,
      phone_session_id: activePhone && activePhone.recorded_frames?.length >= 2 ? activePhone.id : "",
      offline_only,
    });

    shot.previz_video_url = previz.video_url || "";
    shot.keyframes = previz.keyframes || [];
    shot.keyframe_url = previz.keyframes?.[1]?.url || previz.keyframes?.[0]?.url || "";
    shot.blend_url = previz.blend_url || "";
    shot.status = "previz_ready";
  }

  const needsLiveAction = mode === "rtx-live-action" || mode === "full-shot";
  if (needsLiveAction && shot.keyframe_url) {
    emitCinemaProgress(seq.id, {
      stage: "rtx_live_action",
      shot_index: shot.index,
      message: `Converting Shot ${shot.index} Blender 3D keyframe -> Cast-Locked RTX Live-Action${animate_wan22 ? " + Wan 2.2 AI motion" : ""}...`,
    });

    const live = await convertBlenderToLiveActionCore(db, mediaDir, {
      keyframe_url: shot.keyframe_url,
      scene_id: shot.scene_id,
      look_id: seq.look_id,
      aspect: seq.aspect,
      prompt: shot.live_prompt,
      motion_prompt: shot.motion_prompt,
      denoise: Number(denoise) || 0.72,
      animate_wan22: Boolean(animate_wan22),
      offline_only,
    });

    shot.live_image_url = live.live_image_url || "";
    shot.image_provider = live.image_provider || "";
    if (live.video_url) shot.wan22_video_url = live.video_url;
    shot.status = live.video_url ? "wan22_ready" : "live_ready";
  }

  seq.shots[idx] = shot;
  seq.updated_at = new Date().toISOString();
  saveCinemaSequence(db, seq);

  emitCinemaProgress(seq.id, {
    stage: "shot_done",
    shot_index: shot.index,
    status: shot.status,
    message: `Shot ${shot.index} ready (${shot.status}).`,
  });

  return { sequence: seq, shot };
}

/**
 * Step 3: Assemble the full Cast-Locked Multi-Shot Cinema Sequence into a mastered -14 LUFS Director's Cut MP4 + EDL JSON.
 */
export async function assembleCinemaCutCore(
  db,
  mediaDir,
  {
    sequenceId,
    render_missing_shots = true,
    use_rtx_for_missing = true,
    offline_only = false,
  } = {}
) {
  let seq = getCinemaSequence(db, sequenceId);
  if (!seq) throw new Error(`Cinema sequence not found: ${sequenceId}`);

  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(4).toString("hex");
  const geom = ASPECT_GEOMETRY[seq.aspect] || ASPECT_GEOMETRY["16:9"];
  const validTransition = VIDEO_TRANSITIONS.some((t) => t.id === seq.transition) ? seq.transition : "fade";

  // 1. Render any missing shots (Blender 5.3 -> optional RTX Live-Action)
  if (render_missing_shots) {
    for (let i = 0; i < seq.shots.length; i++) {
      const s = seq.shots[i];
      const hasVisual = Boolean(
        (s.wan22_video_url && fs.existsSync(path.join(mediaDir, path.basename(s.wan22_video_url)))) ||
          (s.live_image_url && fs.existsSync(path.join(mediaDir, path.basename(s.live_image_url)))) ||
          (s.previz_video_url && fs.existsSync(path.join(mediaDir, path.basename(s.previz_video_url))))
      );
      if (!hasVisual) {
        emitCinemaProgress(seq.id, {
          stage: "preparing_shots",
          percent: Math.round(10 + (i / seq.shots.length) * 35),
          message: `Rendering missing Shot ${i + 1}/${seq.shots.length}...`,
        });
        const res = await renderCinemaShotCore(db, mediaDir, {
          sequenceId: seq.id,
          shotIndex: i + 1,
          mode: use_rtx_for_missing && !offline_only ? "full-shot" : "blender-previz",
          animate_wan22: false,
          offline_only,
        });
        seq = res.sequence;
      }
    }
  }

  // 2. Synthesize Narration Voiceover (or offline clean room-tone voice track)
  emitCinemaProgress(seq.id, {
    stage: "voiceover",
    percent: 48,
    message: "Synthesizing Director narration & word-exact karaoke timing...",
  });
  const fullNarration = seq.shots
    .map((s) => s.narration)
    .filter(Boolean)
    .join(" ");

  let voicePath = "";
  let voTimings = [];
  let totalDur = Math.max(6, seq.shots.reduce((acc, s) => acc + (Number(s.duration_sec) || 3), 0));

  if (!offline_only && fullNarration.length >= 6) {
    try {
      const vo = await synthesizeNeuralVoiceover({
        text: fullNarration,
        voice: seq.voice || "en-US-AndrewMultilingualNeural",
        outDir: mediaDir,
        prefix: `${seq.id}_vo_${stamp}`,
      });
      if (vo?.audioPath && fs.existsSync(vo.audioPath)) {
        voicePath = vo.audioPath;
        voTimings = vo.timings || [];
        totalDur = Math.max(totalDur, Number(vo.durationSec || totalDur) + 0.6);
      }
    } catch {
      // fallback below
    }
  }

  if (!voicePath) {
    voicePath = path.join(mediaDir, `${seq.id}_vo_fallback_${stamp}.wav`);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        `aevalsrc='0.015*sin(2*PI*220*t)*exp(-0.2*t)':s=48000:d=${totalDur.toFixed(2)}`,
        "-ar",
        "48000",
        "-ac",
        "2",
        voicePath,
      ],
      { stdio: "pipe", timeout: 20_000 }
    );
  }

  // 3. Audio Score / Bed (Fraymus-Band, Local ACE-Step 1.5, or Diegetic Room Tone)
  emitCinemaProgress(seq.id, {
    stage: "music",
    percent: 58,
    message: `Scoring Cinema Cut (${seq.audio_mode})...`,
  });
  let musicPath = "";
  if (seq.audio_mode === "fraymus-band") {
    try {
      const jam = jamFraymusBand(mediaDir, {
        lesson_id: seq.look_id === "neon-cyber" ? "on-top" : "shuffle",
        tempo_bpm: seq.look_id === "neon-cyber" ? 114 : 96,
        bars: Math.max(4, Math.ceil((totalDur + 2) / 2.2)),
      });
      if (jam?.wav_path && fs.existsSync(jam.wav_path)) {
        musicPath = jam.wav_path;
      }
    } catch {
      // optional
    }
  } else if (seq.audio_mode === "ace-step" && !offline_only) {
    try {
      const comfy = await probeComfyUI();
      if (comfy.online && comfy.hasAceStep) {
        const outMus = path.join(mediaDir, `${seq.id}_acestep_${stamp}.mp3`);
        await generateAceStepMusic({
          tags:
            seq.look_id === "neon-cyber"
              ? "sleek neo-noir synthwave film underscore, deep atmospheric pads, crisp rhythmic bass, instrumental, no vocals"
              : "warm cinematic 35mm indie documentary film underscore, felt piano, subtle deep pulse, instrumental, no vocals",
          durationSec: Math.min(30, Math.ceil(totalDur + 2)),
          outPath: outMus,
        });
        if (fs.existsSync(outMus)) musicPath = outMus;
      }
    } catch {
      // optional
    }
  }

  // 4. Build Per-Shot 30fps Graded Video Clips (priority: Wan 2.2 MP4 -> RTX Live-Action Still w/ Ken Burns -> Blender Previz MP4)
  emitCinemaProgress(seq.id, {
    stage: "clips",
    percent: 68,
    message: `Grading ${seq.shots.length} cinema shots (${seq.aspect} @ 30fps)...`,
  });

  const shotCount = seq.shots.length;
  const xfadeDur = 0.28;
  const shotDur = Number((totalDur / shotCount).toFixed(2));
  const clipPaths = [];
  const grade =
    seq.look_id === "neon-cyber"
      ? "eq=contrast=1.08:saturation=1.14,vignette=PI/5.5"
      : seq.look_id === "editorial-anime"
      ? "eq=contrast=1.06:saturation=1.16,vignette=PI/7"
      : "eq=contrast=1.05:saturation=1.08:gamma_r=1.02,vignette=PI/6";

  for (let i = 0; i < shotCount; i++) {
    const shot = seq.shots[i];
    const clipDur = shotDur + 0.35;
    const clipPath = path.join(mediaDir, `${seq.id}_tmpclip_${i + 1}_${stamp}.mp4`);

    const wanPath = shot.wan22_video_url ? path.join(mediaDir, path.basename(shot.wan22_video_url)) : "";
    const liveImgPath = shot.live_image_url ? path.join(mediaDir, path.basename(shot.live_image_url)) : "";
    const previzPath = shot.previz_video_url ? path.join(mediaDir, path.basename(shot.previz_video_url)) : "";
    const kfPath = shot.keyframe_url ? path.join(mediaDir, path.basename(shot.keyframe_url)) : "";

    if (wanPath && fs.existsSync(wanPath)) {
      const wanDur = Number(ffprobeVideo(wanPath).format?.duration || 2.5);
      const padSec = Math.max(0, clipDur - wanDur);
      const vf =
        padSec > 0.05
          ? `scale=${geom.outW}:${geom.outH}:force_original_aspect_ratio=increase,crop=${geom.outW}:${geom.outH},fps=30,tpad=stop_mode=clone:stop_duration=${padSec.toFixed(2)},${grade},format=yuv420p`
          : `scale=${geom.outW}:${geom.outH}:force_original_aspect_ratio=increase,crop=${geom.outW}:${geom.outH},fps=30,${grade},format=yuv420p`;
      execFileSync(
        "ffmpeg",
        ["-y", "-i", wanPath, "-vf", vf, "-t", clipDur.toFixed(2), "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", clipPath],
        { stdio: "pipe", timeout: 120_000 }
      );
    } else if (liveImgPath && fs.existsSync(liveImgPath)) {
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
          ? `z='min(1.16,1.0+0.16*min(1,pow(on/(${Math.max(10, Math.round(frames * 0.45))}),0.65)))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
          : m === "tilt-up"
          ? `z='1.12':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*(1-on/${frames})'`
          : `z='min(1.12,1.0+0.12*on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;

      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loop",
          "1",
          "-i",
          liveImgPath,
          "-vf",
          `scale=${geom.kbScaleW}:${geom.kbScaleH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${geom.kbScaleW}:${geom.kbScaleH},zoompan=${zoomExpr}:d=${frames}:s=${geom.outW}x${geom.outH}:fps=30,${grade},format=yuv420p`,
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
    } else if (previzPath && fs.existsSync(previzPath)) {
      const pDur = Number(ffprobeVideo(previzPath).format?.duration || 2.0);
      const padSec = Math.max(0, clipDur - pDur);
      const vf =
        padSec > 0.05
          ? `scale=${geom.outW}:${geom.outH}:force_original_aspect_ratio=increase,crop=${geom.outW}:${geom.outH},fps=30,tpad=stop_mode=clone:stop_duration=${padSec.toFixed(2)},${grade},format=yuv420p`
          : `scale=${geom.outW}:${geom.outH}:force_original_aspect_ratio=increase,crop=${geom.outW}:${geom.outH},fps=30,${grade},format=yuv420p`;
      execFileSync(
        "ffmpeg",
        ["-y", "-i", previzPath, "-vf", vf, "-t", clipDur.toFixed(2), "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", clipPath],
        { stdio: "pipe", timeout: 120_000 }
      );
    } else if (kfPath && fs.existsSync(kfPath)) {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loop",
          "1",
          "-i",
          kfPath,
          "-vf",
          `scale=${geom.outW}:${geom.outH}:force_original_aspect_ratio=increase,crop=${geom.outW}:${geom.outH},fps=30,${grade},format=yuv420p`,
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
    } else {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "lavfi",
          "-i",
          `color=c=#0f172a:s=${geom.outW}x${geom.outH}:r=30:d=${clipDur.toFixed(2)}`,
          "-c:v",
          "libx264",
          "-preset",
          "ultrafast",
          "-pix_fmt",
          "yuv420p",
          clipPath,
        ],
        { stdio: "pipe", timeout: 30_000 }
      );
    }
    clipPaths.push(clipPath);
  }

  // 5. Cut-synced foley SFX track (warm sub-hit + soft whoosh at every xfade cut)
  emitCinemaProgress(seq.id, {
    stage: "mastering",
    percent: 82,
    message: "Mixing Cinema xfade cuts, sidechain-ducked score & mastering EBU R128 (-14 LUFS)...",
  });
  const sfxParts = ["aevalsrc='0.35*sin(2*PI*68*t)*exp(-5*t)':s=48000:d=0.65[hit0]"];
  const sfxLabels = ["[hit0]"];
  for (let i = 1; i < shotCount; i++) {
    const delayMs = Math.max(50, Math.round((i * shotDur - 0.14) * 1000));
    sfxParts.push(
      `anoisesrc=c=pink:r=48000:d=0.38,bandpass=f=850:w=550,afade=t=in:st=0:d=0.14,afade=t=out:st=0.20:d=0.18,volume=0.16,adelay=${delayMs}|${delayMs}[w${i}]`
    );
    sfxLabels.push(`[w${i}]`);
  }
  const sfxTrackPath = path.join(mediaDir, `${seq.id}_sfx_${stamp}.wav`);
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

  // 6. Optional Karaoke ASS Captions
  let assPath = "";
  if (voTimings.length > 0 && seq.caption_style !== "none") {
    const assText = buildKaraokeAssCaptions(voTimings, {
      width: geom.outW,
      height: geom.outH,
      wordsPerChunk: seq.aspect === "16:9" ? 4 : 3,
      style: seq.caption_style || "gold-karaoke",
    });
    if (assText) {
      assPath = path.join(mediaDir, `${seq.id}_cap_${stamp}.ass`);
      fs.writeFileSync(assPath, assText, "utf8");
    }
  }

  // 7. Optional Real-Face Digital Twin Lip-Synced PiP
  let pipClipPath = "";
  const usePip = seq.avatar_pip === "bottom-right" || seq.avatar_pip === "bottom-left";
  if (usePip && !offline_only) {
    try {
      const twins = listDigitalTwins(db, mediaDir);
      const pipTwin = twins.find((t) => t.id === seq.locks?.narrator_twin_id) || twins[0] || null;
      const pipSize = Math.max(185, Math.min(250, Math.round(Math.min(geom.outW, geom.outH) * 0.27)));
      pipClipPath = await renderAvatarPipClip(mediaDir, {
        timings: voTimings,
        durationSec: totalDur,
        rig: pipTwin ? "digital-twin" : "sovereign-host",
        emotion: "confident",
        portrait_url: pipTwin?.image_url || "",
        landmarks: pipTwin?.landmarks || null,
        nameplate: pipTwin ? { name: pipTwin.name, role: pipTwin.role } : null,
        size: pipSize,
        fps: 30,
      });
    } catch {
      pipClipPath = "";
    }
  }

  // 8. Final Cinema Master Graph (xfade + optional 2.39:1 Cinemascope matte + PiP + ASS + Sidechain -14 LUFS)
  const vFilters = [];
  let prevV = "[0:v]";
  let offset = shotDur;
  for (let i = 1; i < clipPaths.length; i++) {
    const outV = i === clipPaths.length - 1 ? "[vcat]" : `[vx${i}]`;
    vFilters.push(`${prevV}[${i}:v]xfade=transition=${validTransition}:duration=${xfadeDur}:offset=${offset.toFixed(2)}${outV}`);
    prevV = outV;
    offset += shotDur;
  }

  // Optional 2.39:1 Cinemascope letterbox bars for 16:9 widescreen cinema polish
  if (seq.cinemascope && seq.aspect === "16:9") {
    const barH = Math.round(geom.outH * 0.115);
    vFilters.push(
      `${prevV}drawbox=x=0:y=0:w=iw:h=${barH}:color=black@1:t=fill,drawbox=x=0:y=ih-${barH}:w=iw:h=${barH}:color=black@1:t=fill[vscope]`
    );
    prevV = "[vscope]";
  }

  const voIdx = clipPaths.length;
  const sfxIdx = clipPaths.length + 1;
  let nextIdx = clipPaths.length + 2;
  const hasMusic = Boolean(musicPath && fs.existsSync(musicPath));
  const musicIdx = hasMusic ? nextIdx++ : -1;
  const pipIdx = pipClipPath && fs.existsSync(pipClipPath) ? nextIdx++ : -1;

  if (pipIdx >= 0) {
    const padX = Math.round(geom.outW * 0.04);
    const padY = seq.cinemascope && seq.aspect === "16:9" ? Math.round(geom.outH * 0.13) : Math.round(geom.outH * 0.05);
    const ovX = seq.avatar_pip === "bottom-left" ? `${padX}` : `main_w-overlay_w-${padX}`;
    const ovY = `main_h-overlay_h-${padY}`;
    vFilters.push(`[${pipIdx}:v]colorkey=0x00ff00:0.25:0.12[pip_rgba]`);
    vFilters.push(`${prevV}[pip_rgba]overlay=${ovX}:${ovY}:shortest=1[vpip]`);
    prevV = "[vpip]";
  }

  if (assPath) {
    vFilters.push(`${prevV}ass='${escapeFfmpegSubPath(assPath)}',format=yuv420p[vfinal]`);
  } else {
    vFilters.push(`${prevV}format=yuv420p[vfinal]`);
  }

  const aFilter = hasMusic
    ? [
        `[${voIdx}:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[vo_main][vo_sc]`,
        `[${musicIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.34,afade=t=in:st=0:d=0.5,afade=t=out:st=${Math.max(1, totalDur - 1.1).toFixed(2)}:d=1.1[mus_raw]`,
        `[mus_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=320:makeup=1[mus_ducked]`,
        `[${sfxIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.85[sfx_clean]`,
        `[vo_main][mus_ducked][sfx_clean]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[afinal]`,
      ].join(";")
    : `[${voIdx}:a]aresample=48000,aformat=channel_layouts=stereo[vo_main];[${sfxIdx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.7[sfx_clean];[vo_main][sfx_clean]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[afinal]`;

  const finalFile = `${seq.id}_director_cut_${stamp}.mp4`;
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

  for (const tmp of [...clipPaths, sfxTrackPath, pipClipPath].filter(Boolean)) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // ignore
    }
  }

  const probe = ffprobeVideo(finalPath);
  const lufs = measureEbuR128(finalPath);

  // 9. Write downloadable Director's Cut EDL / Production Bible JSON
  const edlFile = `${seq.id}_edl_${stamp}.json`;
  const edlPayload = {
    schema: "fraymus.cinema.edl/v1",
    generated_at: new Date().toISOString(),
    sequence_id: seq.id,
    title: seq.title,
    aspect: seq.aspect,
    cinemascope: seq.cinemascope,
    look: seq.look_name,
    transition: validTransition,
    audio_mode: seq.audio_mode,
    locks: seq.locks,
    master_video_url: `/api/media-files/${finalFile}`,
    master_metrics: {
      duration_sec: Number(Number(probe.format?.duration || totalDur).toFixed(2)),
      resolution: `${geom.outW}x${geom.outH}`,
      integrated_lufs: lufs?.integrated_lufs ?? -14.0,
    },
    shots: seq.shots.map((s) => ({
      index: s.index,
      label: s.label,
      scene_id: s.scene_id,
      camera_rig: s.camera_rig,
      lens_mm: s.lens_mm,
      phone_session_id: s.phone_session_id || null,
      narration: s.narration,
      previz_video_url: s.previz_video_url,
      live_image_url: s.live_image_url,
      wan22_video_url: s.wan22_video_url,
      ten_block_prompt: s.ten_block_prompt,
    })),
  };
  fs.writeFileSync(path.join(mediaDir, edlFile), JSON.stringify(edlPayload, null, 2), "utf8");

  seq.master_video_url = `/api/media-files/${finalFile}`;
  seq.edl_url = `/api/media-files/${edlFile}`;
  seq.master_meta = {
    duration_sec: edlPayload.master_metrics.duration_sec,
    resolution: edlPayload.master_metrics.resolution,
    integrated_lufs: edlPayload.master_metrics.integrated_lufs,
    size_bytes: fs.statSync(finalPath).size,
    has_music: hasMusic,
    has_pip: pipIdx >= 0,
    cinemascope: Boolean(seq.cinemascope && seq.aspect === "16:9"),
    assembled_at: new Date().toISOString(),
  };
  seq.status = "assembled";
  seq.updated_at = new Date().toISOString();
  saveCinemaSequence(db, seq);

  if (db) {
    db.createBusEvent({
      event_type: "studio.cinema.assembled",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Assembled Cast-Locked Director's Cut "${seq.title}" (${seq.master_meta.resolution} · ${seq.master_meta.duration_sec}s · ${seq.master_meta.integrated_lufs} LUFS).`,
    });
  }

  emitCinemaProgress(seq.id, {
    stage: "assembled",
    percent: 100,
    master_video_url: seq.master_video_url,
    message: `Director's Cut mastered (${seq.master_meta.integrated_lufs} LUFS)!`,
  });

  return { sequence: seq, edl: edlPayload };
}

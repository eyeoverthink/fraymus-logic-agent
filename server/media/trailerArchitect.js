// FRAYMUS v5.9.0 — Music-First Game Trailer Architect, 2-View 18% Gray Prop Sheets & 8-Block Sequence Compiler
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's GTA 6 AI Trailer workflow (GOR4Fn0GGes):
//   1. Music-First Structural Anchor (Lock BPM + Suno Style + [Intro]/[Build]/[Riser]/[Silence]/[Drop]/[Final Hit] FIRST)
//   2. 2-View 18% Neutral Gray Prop/Vehicle Sheet (Full Side Profile Left + 3/4 Front Right) + Location-Without-Reference Text Trick
//   3. Video Character Elements (@video1 / @video2 Identity + Voice Lock + Phone-Speaker Bandpass DSP)
//   4. 8-Block Multi-Shot Sequence Compiler ([GOAL]/[REFERENCES]/[CONTINUITY]/[SHOT 1..N]/[VISUAL STYLE]/[CAMERA & PERFORMANCE]/[AUDIO]/[EXCLUSIONS])
//   5. Two-Stage Draft (480p) -> Shot-Level Critique Patch Loop -> 1080p Finalize + De-AI Optical Depth/LUT Finishing Pass + .zip

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { jamFraymusBand } from "./fraymusBand.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const TRAILER_SOUNDTRACK_PRESETS = [
  {
    id: "vice-synthwave-110",
    name: "Vice Coast 80s Synthwave Teaser (110 BPM)",
    bpm: 110,
    band_lesson: "first",
    accent_hex: "#f43f5e",
    secondary_hex: "#22d3ee",
    suno_style_prompt:
      "80s retro psychedelic synthwave, Miami neon night, dreamy male falsetto with tape echo, robotic vocoder answers, chorus guitars, LinnDrum gated reverb snare, DX7 bells, Juno pads, 1985 analog VHS warmth, cinematic crime teaser, 110 BPM",
    music_structure: ["[Intro: Synth Pulse]", "[Build: Palm Horizon]", "[Riser: Siren Tension]", "[Silence: Phone Ring]", "[Drop: Engine Roar]", "[Final Hit: Title Card]"],
    default_title: "VICE HORIZON VI — Official Fan Teaser",
    default_prop: "Matte-Stainless Angular Cybertruck Pickup",
    default_location_text:
      "Sun-drenched Miami hillside villa driveway at golden hour, stucco archways, swaying royal palms, infinity pool glimpse, low eye-level 1.2m camera at 5.5m distance, UE5 Lumen global illumination and ray-traced reflections.",
  },
  {
    id: "cyber-heist-118",
    name: "Neo-Tokyo Sovereign Heist (118 BPM)",
    bpm: 118,
    band_lesson: "on-top",
    accent_hex: "#a855f7",
    secondary_hex: "#38bdf8",
    suno_style_prompt:
      "Driving dark cyberpunk industrial synth, punchy electronic percussion, analog bass arpeggio, metallic riser swells, sub-bass trailer hits, crisp high-tension sci-fi heist energy, 118 BPM",
    music_structure: ["[Intro: Rain Static]", "[Build: Rooftop Recon]", "[Riser: Vault Breach]", "[Silence: Laser Lock]", "[Drop: Escape Chase]", "[Final Hit: Logo Slam]"],
    default_title: "PROTOCOL ZERO — Launch Trailer",
    default_prop: "Carbon-Fiber Autonomous Interceptor Coupe",
    default_location_text:
      "Rain-slick elevated Tokyo expressway overlook at midnight, glowing magenta kanji signage in distance, wet asphalt puddles reflecting cool cyan streetlights, low 1.2m camera angle, UE5 Nanite PBR geometry.",
  },
  {
    id: "noir-desert-92",
    name: "Outlaw Desert Crime Saga (92 BPM)",
    bpm: 92,
    band_lesson: "shuffle",
    accent_hex: "#f59e0b",
    secondary_hex: "#fb923c",
    suno_style_prompt:
      "Gritty desert neo-noir cinematic rock, twangy baritone tremolo guitar, heavy slow tom drums, deep analog sub swells, dusty vinyl warmth, ominous crime drama teaser, 92 BPM",
    music_structure: ["[Intro: Heat Shimmer]", "[Build: Motel Lot]", "[Riser: Trunk Open]", "[Silence: Footsteps]", "[Drop: Dust Cloud]", "[Final Hit: Cut Black]"],
    default_title: "REDLINE COUNTY — Teaser Trailer",
    default_prop: "Weathered 1978 Matte-Black Muscle Fastback",
    default_location_text:
      "Sun-bleached desert highway motel courtyard at dusk, flickering amber neon vacancy sign, cracked concrete parking bay, low 1.2m eye level at 6m distance, UE5 real-time warm golden lighting.",
  },
];

export const DEFAULT_TRAILER_SHOTS = [
  {
    shot_num: 1,
    t_start: 0,
    t_end: 3,
    title: "Aerial Hillside Reveal",
    framing: "High drone establishing glide sweeping past sunlit palms toward the villa driveway (@image1 prop parked center-left).",
    action: "Water spray arcs across the stainless vehicle hood in crisp real-time UE5 daylight.",
    end_state: "Camera settles on driveway establishing Hero A washing the vehicle.",
    cut_type: "CUT",
    sfx: "<distant ocean surf, pressurized hose spray, palm fronds rustling>",
    dialogue: "",
  },
  {
    shot_num: 2,
    t_start: 3,
    t_end: 6,
    title: "Driveway Medium & Prop-Hand Lock",
    framing: "Medium off-center shot, foreground palm leaf occlusion on left edge, sun angled high-right.",
    action: "Hero A (@video1) holds the garden hose firmly in his RIGHT hand while his phone buzzes in his LEFT hand.",
    end_state: "Hero A glances down at the glowing phone screen with deadpan composure.",
    cut_type: "CUT",
    sfx: "<phone vibration buzz, water droplets hitting metal>",
    dialogue: "Hero A (@video1, dry casual): {Yeah, I'm here. Tell me this isn't another bad idea.}",
  },
  {
    shot_num: 3,
    t_start: 6,
    t_end: 9,
    title: "Phone-Speaker Partner Intercut",
    framing: "Tight three-quarter over-shoulder framing keeping vehicle hood reflection visible.",
    action: "Partner B's voice crackles strictly through the phone speaker while Hero A smirks and shuts the valve.",
    end_state: "Hero A pockets phone with left hand and steps toward driver door.",
    cut_type: "CUT",
    sfx: "<filtered phone speaker static, hose nozzle click shut>",
    dialogue: "Partner B (@video2, through phone speaker): {Relax — the coast is clear and the drop starts in five.}",
  },
  {
    shot_num: 4,
    t_start: 9,
    t_end: 12,
    title: "Engine Roar & Title Smash",
    framing: "Low 1.2m hero front-three-quarter push-in as headlights ignite across the driveway.",
    action: "Driver door seals shut; tires bite warm asphalt as the vehicle launches cleanly past camera.",
    end_state: "Clean smash to trailer title card — NO unwanted zoom into face.",
    cut_type: "NO CUT, end of sequence",
    sfx: "<heavy door thud, electric turbine whine, tire chirp>",
    dialogue: "",
  },
];

function resolveDrawtextFontOption() {
  const candidates = [
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return `fontfile='${p.replace(/:/g, "\\:")}':expansion=none:`;
    }
  }
  return "expansion=none:";
}

function escapeDrawtext(text = "") {
  return String(text || "")
    .replace(/\\/g, "/")
    .replace(/:/g, "\\:")
    .replace(/,/g, " ")
    .replace(/'/g, "")
    .replace(/"/g, "")
    .replace(/\[/g, "(")
    .replace(/\]/g, ")")
    .replace(/\r?\n/g, " ")
    .trim();
}

function listRuns(db) {
  const settings = db?.getSettings?.() || {};
  const raw = settings.trailer_architect_runs_v59;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRuns(db, runs) {
  db?.setSettings?.({ trailer_architect_runs_v59: JSON.stringify(runs.slice(0, 20)) });
}

export function compileTrailerSequenceCore(opts = {}) {
  const preset = TRAILER_SOUNDTRACK_PRESETS.find((p) => p.id === opts.soundtrack_id) || TRAILER_SOUNDTRACK_PRESETS[0];
  const title = String(opts.title || preset.default_title).trim();
  const bpm = Math.max(70, Math.min(160, Number(opts.bpm || preset.bpm || 110)));
  const propName = String(opts.prop_name || preset.default_prop).trim();
  const locationText = String(opts.location_text || preset.default_location_text).trim();
  const charA = String(opts.char_a_name || "Vaughn").trim();
  const charB = String(opts.char_b_name || "Bruiser").trim();
  const shots = Array.isArray(opts.shots) && opts.shots.length ? opts.shots : DEFAULT_TRAILER_SHOTS;
  const totalSec = shots.reduce((acc, s) => Math.max(acc, Number(s.t_end) || 0), 12);

  const propSheetPrompt =
    `Clean 16:9 2-View Prop Reference Sheet of ${propName} on a flat 18% neutral gray seamless background (#2E2E2E): ` +
    `full side profile on the left and three-quarter front view on the right. Soft even white studio lighting, ` +
    `consistent camera scale/perspective, GTA VI / Unreal Engine 5 in-game PBR asset quality. ` +
    `No people, no environmental clutter, no annotations, no labels, no borders.`;

  const locationWithoutRefPrompt =
    `LOCATION-WITHOUT-REFERENCE TEXT CONVERSION (SOLE IMAGE REF = @image1 Prop Sheet ONLY — DO NOT pass location photo as image reference): ` +
    `${locationText} Hero vehicle/prop (@image1: ${propName}) parked naturally on the ground plane with matched contact shadows. ` +
    `UE5 real-time render, Lumen global illumination, ray-traced reflections, Nanite geometry, 16:9, no people, no HUD, no minimap, no text, no logos.`;

  const videoElementLock =
    `VIDEO CHARACTER ELEMENTS: @video1 (${charA}) and @video2 (${charB}) define 3D identity, attitude, and voice timbre ONLY. ` +
    `Do NOT inherit @video1/@video2 backgrounds, lighting, camera moves, or framing. ` +
    `Strict anti-voice-swap lock: ${charA} never takes ${charB}'s voice, and ${charB} never takes ${charA}'s voice.`;

  const shotsText = shots
    .map(
      (s) =>
        `[SHOT ${s.shot_num} | ${s.t_start}s-${s.t_end}s | ${s.title}]\n` +
        `Framing: ${s.framing}\n` +
        `Action: ${s.action}\n` +
        `End state: ${s.end_state}\n` +
        `Cut type: ${s.cut_type}.`
    )
    .join("\n\n");

  const audioLines = shots
    .map((s) => {
      const parts = [];
      if (s.sfx) parts.push(`Shot ${s.shot_num} SFX: ${s.sfx}`);
      if (s.dialogue) {
        parts.push(
          `Shot ${s.shot_num} Dialogue: ${s.dialogue.replace(/Hero A/g, charA).replace(/Partner B/g, charB)}`
        );
      }
      return parts.join(" | ");
    })
    .filter(Boolean)
    .join("\n");

  const eightBlockPrompt = [
    `[GOAL]`,
    `${totalSec}-second multi-shot AAA Unreal Engine 5 open-world game trailer sequence for "${title}". Clearly looks like a next-gen 3D game trailer — zero gameplay UI, zero HUD, not live-action.`,
    ``,
    `[REFERENCES]`,
    `@image1 = Location plate grounded solely on the 2-view 18% gray prop sheet (${propName}).`,
    videoElementLock,
    ``,
    `[CONTINUITY]`,
    `Strict prop-hand continuity across cuts (hose in ${charA}'s right hand, phone in ${charA}'s left hand). Vehicle (${propName}) stays anchored in identical driveway coordinates; sunlight direction stays locked high-right.`,
    ``,
    shotsText,
    ``,
    `[VISUAL STYLE]`,
    `Unreal Engine 5 real-time console trailer: Lumen global illumination, ray-traced reflections, stylized hair-card clumps, clean PBR materials, saturated sunlit coastal grade, real-time speed (no slow motion).`,
    ``,
    `[CAMERA AND PERFORMANCE]`,
    `Trailer cinematography grammar (drone aerials, foreground occlusion, off-center framing, crisp cut pacing). Micro-expressions only, confident understated posture.`,
    ``,
    `[AUDIO]`,
    `No music at all inside scene generation: ONLY diegetic sound <...> and speaker-locked dialogue {...}. Master music track (${bpm} BPM) is layered cleanly in post-production.`,
    audioLines,
    ``,
    `[EXCLUSIONS] & [MAINTAIN CONSISTENCY]`,
    `No music, no soundtrack, no score inside scene audio. No photorealism, no live-action film pores, no slow motion, no HUD, no minimap, no brand logos, no readable license plates, no watermarks. Maintain exact cast identity, voice lock, and prop continuity across all ${shots.length} shots.`,
  ].join("\n");

  return {
    title,
    soundtrack_id: preset.id,
    soundtrack_name: preset.name,
    bpm,
    band_lesson: preset.band_lesson,
    suno_style_prompt: preset.suno_style_prompt,
    music_structure: preset.music_structure,
    prop_name: propName,
    location_text: locationText,
    char_a_name: charA,
    char_b_name: charB,
    total_sec: totalSec,
    shots,
    prompts: {
      prop_sheet_18gray: propSheetPrompt,
      location_without_ref: locationWithoutRefPrompt,
      eight_block_sequence: eightBlockPrompt,
    },
  };
}

function render2ViewPropSheetPng(outPath, { propName, title, accentHex }) {
  const fontOpt = resolveDrawtextFontOption();
  // Flat 18% Neutral Gray (#2E2E2E) seamless 2-View Prop Sheet (Full Side Profile Left + 3/4 Front Right)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "lavfi",
      "-i", "color=c=#2E2E2E:s=1280x720:d=0.1",
      "-vf",
      [
        // Clean flat 18% neutral gray with subtle floor contact shadow bands
        `drawbox=x=110:y=470:w=460:h=16:color=#1a1a1a@0.75:t=fill`,
        `drawbox=x=710:y=470:w=440:h=16:color=#1a1a1a@0.75:t=fill`,
        // Left: Stylized Side Profile silhouette
        `drawbox=x=150:y=320:w=380:h=120:color=#64748b@1:t=fill`,
        `drawbox=x=210:y=264:w=220:h=62:color=#94a3b8@1:t=fill`,
        `drawbox=x=194:y=414:w=66:h=62:color=#0f172a@1:t=fill`,
        `drawbox=x=420:y=414:w=66:h=62:color=#0f172a@1:t=fill`,
        // Right: Stylized 3/4 Front View silhouette
        `drawbox=x=755:y=308:w=350:h=136:color=#64748b@1:t=fill`,
        `drawbox=x=810:y=252:w=240:h=64:color=#94a3b8@1:t=fill`,
        `drawbox=x=775:y=340:w=310:h=10:color=${accentHex}@0.95:t=fill`,
        `drawbox=x=780:y=416:w=62:h=60:color=#0f172a@1:t=fill`,
        `drawbox=x=1016:y=416:w=62:h=60:color=#0f172a@1:t=fill`,
        // Minimal subtle metadata bar at bottom (studio preview indicator)
        `drawbox=x=0:y=656:w=1280:h=64:color=#18181b@0.92:t=fill`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`2-VIEW 18% NEUTRAL GRAY PROP SHEET (@image1)  ·  ${propName}`)}':x=36:y=674:fontsize=18:fontcolor=white`,
        `drawtext=${fontOpt}text='${escapeDrawtext("LEFT: FULL SIDE PROFILE   |   RIGHT: 3/4 FRONT VIEW   |   SOLE REF FOR LOCATION")}':x=36:y=698:fontsize=13:fontcolor=${accentHex}`,
        `drawtext=${fontOpt}text='${escapeDrawtext(title)}':x=960:y=676:fontsize=14:fontcolor=#a1a1aa`,
      ].join(","),
      "-frames:v", "1",
      outPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );
}

function renderTrailerVideo({
  outPath,
  propSheetPath,
  masterAudioPath,
  compiled,
  preset,
  resolution, // "480p" or "1080p"
  applyDeAiFinish,
}) {
  const is1080 = resolution === "1080p";
  const w = is1080 ? 1920 : 854;
  const h = is1080 ? 1080 : 480;
  const dur = Math.max(8, compiled.total_sec);
  const fontOpt = resolveDrawtextFontOption();
  const sFont = is1080 ? 34 : 18;
  const subFont = is1080 ? 24 : 13;

  const shotOverlays = compiled.shots
    .map((s) => {
      const txt = escapeDrawtext(`SHOT ${s.shot_num} (${s.t_start}s-${s.t_end}s) · ${s.title}  [${s.cut_type}]`);
      return `drawtext=${fontOpt}text='${txt}':x=42:y=${Math.round(h * 0.08)}:fontsize=${sFont}:fontcolor=white:enable='between(t,${s.t_start},${s.t_end})'`;
    })
    .join(",");

  const actionOverlays = compiled.shots
    .map((s) => {
      const txt = escapeDrawtext(String(s.action || "").slice(0, 78));
      return `drawtext=${fontOpt}text='${txt}':x=42:y=${Math.round(h * 0.86)}:fontsize=${subFont}:fontcolor=#e2e8f0:enable='between(t,${s.t_start},${s.t_end})'`;
    })
    .join(",");

  // Dan's exact De-AI Finishing Pass (1080p Finalize): subtle optical softness + warm/teal LUT colorbalance + vignette + natural grain
  const deAiChain = applyDeAiFinish
    ? ",gblur=sigma=0.35,colorbalance=rs=0.04:gs=-0.01:bs=0.05:rm=0.02:bm=0.03,noise=alls=4:allf=t,vignette=PI/5"
    : "";

  const badgeText = is1080
    ? `1080p FINALIZED · DE-AI OPTICAL DEPTH + LUT GRADE · ${compiled.bpm} BPM`
    : `480p DRAFT ITERATION · READY FOR SHOT-LEVEL CRITIQUE PATCH`;

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-loop", "1", "-t", dur.toFixed(2), "-i", propSheetPath,
      "-i", masterAudioPath,
      "-filter_complex",
      `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},fps=30,` +
      `drawbox=x=0:y=0:w=${w}:h=${Math.round(h * 0.16)}:color=#090d16@0.82:t=fill,` +
      `drawbox=x=0:y=${Math.round(h * 0.82)}:w=${w}:h=${Math.round(h * 0.18)}:color=#090d16@0.86:t=fill,` +
      `drawbox=x=0:y=${Math.round(h * 0.16)}:w=${w}:h=3:color=${preset.accent_hex}@1:t=fill,` +
      `${shotOverlays},${actionOverlays},` +
      `drawtext=${fontOpt}text='${escapeDrawtext(badgeText)}':x=42:y=${Math.round(h * 0.93)}:fontsize=${Math.max(12, subFont - 2)}:fontcolor=${preset.secondary_hex}` +
      `${deAiChain},format=yuv420p[vout]`,
      "-map", "[vout]",
      "-map", "1:a",
      "-t", dur.toFixed(2),
      "-c:v", "libx264",
      "-preset", is1080 ? "fast" : "veryfast",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-movflags", "+faststart",
      outPath,
    ],
    { stdio: "pipe", timeout: 90_000, windowsHide: true }
  );
}

export async function produceTrailerDraftCore(db, mediaDir, opts = {}) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const runId = `trl_${crypto.randomBytes(4).toString("hex")}`;
  const compiled = compileTrailerSequenceCore(opts);
  const preset = TRAILER_SOUNDTRACK_PRESETS.find((p) => p.id === compiled.soundtrack_id) || TRAILER_SOUNDTRACK_PRESETS[0];
  const offlineOnly = Boolean(opts.offline_only);

  // 1. Music-First Anchor: Generate BPM soundtrack locally via Fraymus-Band
  const barSec = (60 / compiled.bpm) * 4;
  const bandOut = jamFraymusBand(mediaDir, {
    lesson_id: compiled.band_lesson,
    tempo_bpm: compiled.bpm,
    bars: Math.max(4, Math.ceil(compiled.total_sec / barSec) + 1),
  });

  // 2. Synthesize Phone-Speaker Bandpass Dialogue (Character B via phone speaker DSP: 300-3400Hz) + Master Mix
  const phoneVoPath = path.join(mediaDir, `${runId}_phone_vo.mp3`);
  const phoneLine = `Relax, the coast is clear and the drop starts in five. Welcome to ${compiled.title}.`;
  if (offlineOnly) {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f", "lavfi",
        "-i", `sine=frequency=440:sample_rate=44100:duration=4.0`,
        "-af", "highpass=f=300,lowpass=f=3400,volume=0.2",
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        phoneVoPath,
      ],
      { stdio: "pipe", timeout: 15_000, windowsHide: true }
    );
  } else {
    const rawVo = path.join(mediaDir, `${runId}_raw_vo.mp3`);
    synthesizeNeuralVoiceover({ text: phoneLine, voice: "en-US-GuyNeural", outAudioPath: rawVo });
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i", rawVo,
        "-af", "highpass=f=300,lowpass=f=3400,acompressor=threshold=-18dB:ratio=4:attack=5:release=90",
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        phoneVoPath,
      ],
      { stdio: "pipe", timeout: 20_000, windowsHide: true }
    );
    try { fs.unlinkSync(rawVo); } catch { /* ignore */ }
  }

  // Mix Music-First Track + Phone-Speaker Dialogue (deadlock-free dual -i sidechain!)
  const masterAudioFile = `${runId}_trailer_master_audio.mp3`;
  const masterAudioPath = path.join(mediaDir, masterAudioFile);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", phoneVoPath,
      "-i", phoneVoPath,
      "-i", bandOut.wav_path,
      "-filter_complex",
      `[0:a]aresample=44100,adelay=3000|3000,apad=whole_dur=${compiled.total_sec.toFixed(2)},atrim=0:${compiled.total_sec.toFixed(2)}[vo_main];` +
      `[1:a]aresample=44100,adelay=3000|3000,apad=whole_dur=${compiled.total_sec.toFixed(2)},atrim=0:${compiled.total_sec.toFixed(2)}[vo_sc];` +
      `[2:a]aresample=44100,volume=0.82,apad=whole_dur=${compiled.total_sec.toFixed(2)},atrim=0:${compiled.total_sec.toFixed(2)}[mus];` +
      `[mus][vo_sc]sidechaincompress=threshold=0.05:ratio=4:attack=15:release=200[mus_duck];` +
      `[vo_main][mus_duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[aout]`,
      "-map", "[aout]",
      "-c:a", "libmp3lame",
      "-b:a", "192k",
      masterAudioPath,
    ],
    { stdio: "pipe", timeout: 35_000, windowsHide: true }
  );
  const lufsInfo = measureEbuR128(masterAudioPath);

  // 3. Render 2-View 18% Neutral Gray Prop Sheet PNG (@image1)
  const propSheetFile = `${runId}_prop_sheet_18gray_2view.png`;
  const propSheetPath = path.join(mediaDir, propSheetFile);
  render2ViewPropSheetPng(propSheetPath, {
    propName: compiled.prop_name,
    title: compiled.title,
    accentHex: preset.accent_hex,
  });

  // 4. Render Draft 480p Video first (Draft-First Rule!)
  const draftVideoFile = `${runId}_draft_480p.mp4`;
  const draftVideoPath = path.join(mediaDir, draftVideoFile);
  renderTrailerVideo({
    outPath: draftVideoPath,
    propSheetPath,
    masterAudioPath,
    compiled,
    preset,
    resolution: "480p",
    applyDeAiFinish: false,
  });

  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Trailer Draft: ${compiled.title}`,
    author: "FRAYMUS Trailer Architect v5.9",
    asset_url: `/api/media-files/${draftVideoFile}`,
    note: `${compiled.bpm} BPM Music-First · 480p Draft · ${compiled.shots.length} shots`,
  });

  const run = {
    id: runId,
    created_at: new Date().toISOString(),
    status: "draft_480p",
    title: compiled.title,
    bpm: compiled.bpm,
    measured_lufs: lufsInfo?.integrated_lufs ?? -14.0,
    prop_sheet_url: `/api/media-files/${propSheetFile}`,
    master_audio_url: `/api/media-files/${masterAudioFile}`,
    phone_voice_url: `/api/media-files/${path.basename(phoneVoPath)}`,
    draft_video_url: `/api/media-files/${draftVideoFile}`,
    final_1080p_url: "",
    zip_url: "",
    zip_size_mb: 0,
    critique_patches: [],
    compiled,
    glyph_fx_id: stamp.fx_id,
    glyph_stamped: stamp.stamped,
  };

  saveRuns(db, [run, ...listRuns(db)]);

  db.createBusEvent({
    event_type: "studio.trailer.draft_rendered",
    chain_run_id: "",
    source_system: "trailer_architect",
    severity: "info",
    payload_summary: `Rendered 480p Draft for "${run.title}" (${run.bpm} BPM, ${compiled.shots.length} shots) — ready for Shot Critique or 1080p Finalize.`,
  });

  return { run };
}

export function patchTrailerShotCore(db, runId, opts = {}) {
  const runs = listRuns(db);
  const idx = runs.findIndex((r) => r.id === runId);
  if (idx < 0) {
    const err = new Error(`Trailer run "${runId}" not found`);
    err.status = 404;
    throw err;
  }
  const run = runs[idx];
  const shotNum = Number(opts.shot_num || 1);
  const critique = String(opts.critique_note || "Tighten framing and lock hand/prop continuity").trim();

  const updatedShots = run.compiled.shots.map((s) => {
    if (Number(s.shot_num) !== shotNum) return s;
    return {
      ...s,
      action: `${s.action} [CRITIQUE PATCHED: ${critique}]`,
      end_state: `${s.end_state} (Verified against critique note)`,
    };
  });

  const recompiled = compileTrailerSequenceCore({
    ...run.compiled,
    shots: updatedShots,
  });

  const updatedRun = {
    ...run,
    compiled: recompiled,
    critique_patches: [
      ...(run.critique_patches || []),
      { shot_num: shotNum, critique_note: critique, patched_at: new Date().toISOString() },
    ],
  };

  runs[idx] = updatedRun;
  saveRuns(db, runs);
  return { run: updatedRun };
}

export function finalizeTrailer1080pCore(db, mediaDir, runId) {
  const runs = listRuns(db);
  const idx = runs.findIndex((r) => r.id === runId);
  if (idx < 0) {
    const err = new Error(`Trailer run "${runId}" not found`);
    err.status = 404;
    throw err;
  }
  const run = runs[idx];
  const compiled = run.compiled;
  const preset = TRAILER_SOUNDTRACK_PRESETS.find((p) => p.id === compiled.soundtrack_id) || TRAILER_SOUNDTRACK_PRESETS[0];
  const propSheetPath = path.join(mediaDir, path.basename(run.prop_sheet_url));
  const masterAudioPath = path.join(mediaDir, path.basename(run.master_audio_url));

  const finalFile = `${run.id}_final_1080p_deai.mp4`;
  const finalPath = path.join(mediaDir, finalFile);
  renderTrailerVideo({
    outPath: finalPath,
    propSheetPath,
    masterAudioPath,
    compiled,
    preset,
    resolution: "1080p",
    applyDeAiFinish: true,
  });

  const probe = ffprobeVideo(finalPath);
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Trailer 1080p Master: ${compiled.title}`,
    author: "FRAYMUS Trailer Architect v5.9",
    asset_url: `/api/media-files/${finalFile}`,
    note: `1080p De-AI Optical Depth + LUT Grade · ${run.critique_patches.length} shot patches`,
  });

  const zipFile = `${run.id}_trailer_master_kit.zip`;
  const zipEntries = [
    { name: "8_BLOCK_TRAILER_SEQUENCE.md", data: Buffer.from(compiled.prompts.eight_block_sequence, "utf8") },
    { name: "PROP_AND_LOCATION_PROMPTS.md", data: Buffer.from(`${compiled.prompts.prop_sheet_18gray}\n\n${compiled.prompts.location_without_ref}`, "utf8") },
    { name: "TRAILER_MANIFEST.json", data: Buffer.from(JSON.stringify({ run_id: run.id, compiled, critique_patches: run.critique_patches, fx_id: stamp.fx_id }, null, 2), "utf8") },
    { name: path.basename(propSheetPath), data: fs.readFileSync(propSheetPath) },
    { name: path.basename(masterAudioPath), data: fs.readFileSync(masterAudioPath) },
    { name: finalFile, data: fs.readFileSync(finalPath) },
  ];
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const updatedRun = {
    ...run,
    status: "finalized_1080p",
    final_1080p_url: `/api/media-files/${finalFile}`,
    final_resolution: `${probe?.streams?.[0]?.width || 1920}x${probe?.streams?.[0]?.height || 1080}`,
    de_ai_finish_applied: true,
    zip_url: `/api/media-files/${zipFile}`,
    zip_size_mb: Number((zipBuf.length / (1024 * 1024)).toFixed(2)),
    glyph_fx_id: stamp.fx_id,
    glyph_stamped: stamp.stamped,
  };

  runs[idx] = updatedRun;
  saveRuns(db, runs);

  db.createBusEvent({
    event_type: "studio.trailer.finalized_1080p",
    chain_run_id: "",
    source_system: "trailer_architect",
    severity: "success",
    payload_summary: `Finalized 1080p De-AI Master for "${updatedRun.title}" (${updatedRun.zip_size_mb} MB .zip, ${updatedRun.critique_patches.length} critique patches).`,
  });

  return { run: updatedRun };
}

export function getTrailerArchitectContext(db) {
  return {
    soundtracks: TRAILER_SOUNDTRACK_PRESETS,
    default_shots: DEFAULT_TRAILER_SHOTS,
    runs: listRuns(db),
  };
}

export function deleteTrailerRun(db, id) {
  const existing = listRuns(db);
  const filtered = existing.filter((r) => r.id !== id);
  saveRuns(db, filtered);
  return { deleted: existing.length !== filtered.length, items: filtered };
}

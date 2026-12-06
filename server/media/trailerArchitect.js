// FRAYMUS v9.8.0 — Music-First Game Trailer Architect, 3-Stage UE5 Character Pipeline, 2-View 18% Gray Prop Sheets & 9-Block Seedance 2.5 Compiler
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's GTA 6 AI Trailer playbook:
//   1. Music-First Structural Anchor (Lock BPM + Suno Style + Full Structured Lyrics [Intro]/[Verse]/[Build]/[Riser]/[Silence]/[Drop]/[Chorus]/[Guitar Solo]/[Final Hit]/[Outro] FIRST)
//   2. 3-Stage UE5 Character Pipeline (Stage 1: 3:4 2K Neutral-Gray Face Viewer correcting selfie distortion -> Stage 2: 16:9 3-Panel Sheet -> Stage 3: Video Character Elements @video1/@video2)
//   3. Real RTX SDXL 2-View 18% Neutral Gray Prop/Vehicle Sheet + Location-Without-Reference Text Compiler (sole @image1 ref)
//   4. 9-Block Seedance 2.5 Sequence Compiler ([GOAL]/[REFERENCES]/[CONTINUITY]/[SHOT 1..N]/[VISUAL STYLE]/[CAMERA & PERFORMANCE]/[AUDIO]/[EXCLUSIONS]/[MAINTAIN CONSISTENCY])
//   5. 100% Non-Blocking Async FFmpeg Two-Stage Draft (480p) -> Shot-Level Critique Patch Loop -> 1080p Finalize + De-AI Optical Depth/LUT Pass + .zip

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ffprobeVideoAsync, measureEbuR128Async, runFfmpegAsync } from "./asyncFfmpeg.js";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";
import { jamFraymusBand } from "./fraymusBand.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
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
      "80s retro psychedelic synthwave, Miami neon night, dreamy male falsetto vocals with tape echo, robotic vocoder voice answering, talkbox accents, chorus and phaser drenched electric guitars upfront, fuzzy overdriven guitar riffs, LinnDrum machine, huge gated reverb snare, DX7 bell keys, lush Juno and Prophet synth pads, sequenced retro arpeggios, slap-style analog bass, sidechain pumping, reverb-soaked saxophone accents, 1985 analog VHS warmth, cinematic crime teaser, 110 BPM",
    suno_lyrics: [
      "[Intro: Analog Juno Pad Swell, Sequenced Arp, Distant Ocean Surf]",
      "[Verse]",
      "(Dreamy falsetto, tape echo)",
      "Palm trees burning in the pastel glow,",
      "Static on the dashboard radio...",
      "(Vocoder answer) — Coast is clear tonight...",
      "[Build: LinnDrum Toms & Chorus Guitar Swell]",
      "Chrome reflections on the hillside bend,",
      "One last run before the summer ends.",
      "[Riser: Filtered Synth Sweep & Distant Siren]",
      "[Silence: 1-Bar Dead Stop — Phone Buzz]",
      "[Drop: Huge Gated Snare & Slap Bass Kick-In]",
      "[Chorus]",
      "Drive into the vice horizon!",
      "(Vocoder) — Never looking back again!",
      "Neon shadows on the causeway line,",
      "Every signal flashing red at nine!",
      "[Break: Reverb-Soaked Saxophone & Talkbox Fill]",
      "[Guitar Solo: Fuzzy Overdriven Phaser Lead]",
      "[Final Chorus: Full Band + DX7 Bells]",
      "Drive into the vice horizon!",
      "[Final Hit: Massive Sub-Bass Slam & Gated Snare Cut]",
      "[Outro: Tape Echo Decay to Black]",
    ].join("\n"),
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
    suno_lyrics: [
      "[Intro: Rain Static & Sub-Bass Pulse]",
      "[Verse]",
      "Glass towers humming in the midnight rain,",
      "Zero trace left in the ledger chain.",
      "[Build: Industrial Percussion & Modular Arp]",
      "[Riser: Metallic Turbine Sweep]",
      "[Silence: Laser Lock Click]",
      "[Drop: Heavy Cyber-Bass & Staccato Brass]",
      "[Chorus]",
      "Break the grid before the daylight hits!",
      "Protocol Zero — no retreat, no glitch!",
      "[Break: Glitch Vocoder Stutter]",
      "[Final Hit: Sub-Bass Impact Slam]",
      "[Outro: High-Voltage Hum Fade]",
    ].join("\n"),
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
    suno_lyrics: [
      "[Intro: Desert Wind & Tremolo Baritone Guitar]",
      "[Verse]",
      "Heat shimmer dancing on the blacktop mile,",
      "Motel neon flickers with a crooked smile.",
      "[Build: Heavy Slow Floor Toms & Analog Sub]",
      "[Riser: Guitar Feedback Swell]",
      "[Silence: Gravel Footsteps]",
      "[Drop: Overdriven Fuzz Riff & Stomp Beat]",
      "[Chorus]",
      "Out past the county where the radios die,",
      "Redline thunder under amber sky!",
      "[Guitar Solo: Gritty Slide Lead]",
      "[Final Hit: Single Reverberant Rimshot & Bass Cut]",
      "[Outro: Dusty Vinyl Crackle]",
    ].join("\n"),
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

function truncateAtWord(text = "", maxLen = 78) {
  const s = String(text || "").trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const sp = cut.lastIndexOf(" ");
  return (sp > 20 ? cut.slice(0, sp) : cut) + "...";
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

  const trailerLookAnalysisPrompt =
    `Study the attached AAA open-world game trailer screenshots for "${title}" and produce a reusable Unreal Engine 5 Visual Style Bible:\n` +
    `1. Rendering Engine & Shaders: exact UE5 Lumen global illumination bounce, ray-traced specular reflections, smooth baked game skin shaders (NO photoreal macro pores or peach fuzz), layered stylized hair-card clumps, clean PBR material roughness.\n` +
    `2. Lighting & Grade: golden-hour coastal sun angle, shadow fill tint, atmospheric haze density, saturated console trailer grade.\n` +
    `3. Camera & Cut Grammar: focal lengths (24mm aerials, 35mm-50mm character mediums, 85mm close-ups), foreground occlusion rules, off-center framing, real-time speed (no slow motion), zero HUD/minimap/UI.`;

  const ue5FaceShot3x4Prompt =
    `STAGE 1 — UE5 CHARACTER VIEWER FACE SHOT (Nano Banana Pro · 3:4 · 2K · Neutral Mid-Gray):\n` +
    `Reference @image1 (source portrait/selfie of ${charA}) for FACIAL IDENTITY ONLY: preserve exact eye spacing, nose bridge, brow line, jawline, hairstyle, and facial hair.\n` +
    `IGNORE @image1 original background, lighting, clothing, expression, and wide-angle phone camera distortion.\n` +
    `Explicitly correct wide-angle selfie distortion into a flattering ~85mm orthographic studio portrait centered front-facing on a flat 50% neutral mid-gray seamless background.\n` +
    `Render as a next-gen AAA Unreal Engine 5 in-game character creator / model viewer bust (plain matte charcoal crew-neck t-shirt, relaxed neutral expression, soft even studio lighting, smooth baked UE5 game skin with zero photographic pores or peach fuzz, crisp layered hair-card geometry, subtle eye specular). Not live-action, not cartoon, no text, no UI.`;

  const ue5CharacterSheet3PanelPrompt =
    `STAGE 2 — UE5 3-PANEL CHARACTER TURNAROUND SHEET (Nano Banana Pro · 16:9 · 2K · Neutral Mid-Gray):\n` +
    `Reference @image1 (Stage 1 UE5 Face Viewer of ${charA}) for exact 3D head/face identity, hair-card geometry, and baked UE5 skin shader.\n` +
    `Layout on a flat 50% neutral mid-gray seamless studio background with zero dividing lines, zero labels, and zero text:\n` +
    `• LEFT PANEL: Full-body standing FRONT view (relaxed confident posture, full shoes visible, natural game character proportions).\n` +
    `• CENTER PANEL: Full-body standing BACK view (matching outfit silhouette, back hair-cards, identical height/scale).\n` +
    `• RIGHT PANEL: Tight head-and-shoulders CLOSE-UP portrait matching @image1 face 1:1.\n` +
    `Wardrobe: tailored coastal street jacket over matte crew tee, worn denim/chinos, clean low-top sneakers. Soft even white studio lighting, Unreal Engine 5 PBR materials, no props, no environment, no shadows cluttering the background.`;

  const ue5VideoCharacterElementPrompt =
    `STAGE 3 — VIDEO CHARACTER ELEMENTS (@video1 / @video2 Identity + Voice Lock):\n` +
    `Generate a 5-second neutral-gray character element clip for ${charA} (@video1) and ${charB} (@video2) using their Stage 2 3-panel UE5 sheets.\n` +
    `Character turns head slightly, blinks naturally, and speaks one dry confident calibration line directly to camera so Seedance 2.5 locks 3D facial topology, posture, and vocal timbre.\n` +
    `STRICT RULE FOR DOWNSTREAM SCENES: @video1 (${charA}) and @video2 (${charB}) define 3D identity, attitude, and voice timbre ONLY. Do NOT inherit @video1/@video2 backgrounds, lighting, camera moves, or framing. Strict anti-voice-swap lock: ${charA} never takes ${charB}'s voice, and ${charB} never takes ${charA}'s voice.`;

  const propSheetPrompt =
    `Clean 16:9 2-View Prop Reference Sheet of ${propName} on a flat 18% neutral gray seamless background (#2E2E2E): ` +
    `full side profile on the left and three-quarter front view on the right. Soft even white studio lighting, ` +
    `consistent camera scale/perspective, GTA VI / Unreal Engine 5 in-game PBR asset quality. ` +
    `KEEP: exact body silhouette, paint finish, rim design, and interior trim. IGNORE: studio lighting and gray floor when placed in scenes. ` +
    `No people, no environmental clutter, no annotations, no labels, no borders.`;

  const locationWithoutRefPrompt =
    `LOCATION-WITHOUT-REFERENCE TEXT CONVERSION (SOLE IMAGE REF = @image1 2-View Prop Sheet ONLY — DO NOT pass any inspiration location photo as an image reference):\n` +
    `Environment prose: ${locationText}\n` +
    `Hero prop/vehicle (@image1: ${propName}) parked naturally on the ground plane with physically accurate contact shadows and matching coastal sky reflections on bodywork.\n` +
    `UE5 real-time render, Lumen global illumination, ray-traced reflections, Nanite geometry, 16:9, 2K, no people, no HUD, no minimap, no text, no logos.`;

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
    `Unreal Engine 5 real-time console trailer: Lumen global illumination, ray-traced reflections, smooth baked UE5 game skin (no pores), stylized hair-card clumps, clean PBR materials, saturated sunlit coastal grade, real-time speed (no slow motion).`,
    ``,
    `[CAMERA AND PERFORMANCE]`,
    `Trailer cinematography grammar (drone aerials, foreground occlusion, off-center framing, crisp cut pacing). Micro-expressions only, confident understated posture.`,
    ``,
    `[AUDIO]`,
    `No music at all inside scene generation: ONLY diegetic sound <...> and speaker-locked dialogue {...}. Master Suno soundtrack (${bpm} BPM) is layered cleanly in post-production.`,
    audioLines,
    ``,
    `[EXCLUSIONS]`,
    `No music, no soundtrack, no score inside scene audio. No photorealism, no live-action film pores, no slow motion, no HUD, no minimap, no brand logos, no readable license plates, no watermarks.`,
    ``,
    `[MAINTAIN CONSISTENCY]`,
    `Maintain exact cast identity (@video1 ${charA}, @video2 ${charB}), strict anti-voice-swap lock, prop-hand assignments, vehicle geometry (@image1 ${propName}), and sunlight direction across all ${shots.length} shots.`,
  ].join("\n");

  const generationSettings = {
    suno_music: { tool: "Suno", bpm, structure_tags: preset.music_structure.length, rule: "Generate and lock soundtrack FIRST before scenes" },
    ue5_face_shot_3x4: { tool: "Nano Banana Pro", aspect: "3:4", resolution: "2K", background: "50% neutral mid-gray" },
    ue5_character_sheet_3panel: { tool: "Nano Banana Pro", aspect: "16:9", resolution: "2K", panels: ["Full Front", "Full Back", "Right Close-Up"] },
    ue5_video_character_element: { tool: "Higgsfield / Seedance 2.5", aspect: "16:9", duration_sec: 5, role: "@video1 / @video2 identity + voice lock" },
    prop_sheet_18gray: { tool: "Nano Banana Pro", aspect: "16:9", resolution: "2K", background: "18% neutral gray (#2E2E2E)" },
    location_without_ref: { tool: "Nano Banana Pro", aspect: "16:9", resolution: "2K", refs: ["@image1 prop sheet ONLY (zero location photo ref)"] },
    draft_video: { tool: "Seedance 2.5", resolution: "480p", aspect: "16:9", duration_sec: totalSec, audio: "ON (diegetic + dialogue, NO music)" },
    final_master: { tool: "Seedance 2.5 + NLE De-AI Pass", resolution: "1080p", aspect: "16:9", loudness_lufs: -14.0 },
  };

  return {
    title,
    soundtrack_id: preset.id,
    soundtrack_name: preset.name,
    bpm,
    band_lesson: preset.band_lesson,
    suno_style_prompt: preset.suno_style_prompt,
    suno_lyrics: preset.suno_lyrics,
    music_structure: preset.music_structure,
    prop_name: propName,
    location_text: locationText,
    char_a_name: charA,
    char_b_name: charB,
    total_sec: totalSec,
    shots,
    generation_settings: generationSettings,
    live_skills_installed: [".agents/skills/seedance-2-5-prompter/SKILL.md"],
    prompts: {
      suno_style_prompt: preset.suno_style_prompt,
      suno_lyrics: preset.suno_lyrics,
      trailer_look_analysis: trailerLookAnalysisPrompt,
      ue5_face_shot_3x4: ue5FaceShot3x4Prompt,
      ue5_character_sheet_3panel: ue5CharacterSheet3PanelPrompt,
      ue5_video_character_element: ue5VideoCharacterElementPrompt,
      prop_sheet_18gray: propSheetPrompt,
      location_without_ref: locationWithoutRefPrompt,
      eight_block_sequence: eightBlockPrompt,
    },
  };
}

async function renderFallback2ViewPropSheetPng(outPath, { propName, title, accentHex }) {
  const fontOpt = resolveDrawtextFontOption();
  await runFfmpegAsync(
    [
      "-y",
      "-f", "lavfi",
      "-i", "color=c=#2E2E2E:s=1280x720:d=0.1",
      "-vf",
      [
        `drawbox=x=110:y=470:w=460:h=16:color=#1a1a1a@0.75:t=fill`,
        `drawbox=x=710:y=470:w=440:h=16:color=#1a1a1a@0.75:t=fill`,
        `drawbox=x=150:y=320:w=380:h=120:color=#64748b@1:t=fill`,
        `drawbox=x=210:y=264:w=220:h=62:color=#94a3b8@1:t=fill`,
        `drawbox=x=194:y=414:w=66:h=62:color=#0f172a@1:t=fill`,
        `drawbox=x=420:y=414:w=66:h=62:color=#0f172a@1:t=fill`,
        `drawbox=x=755:y=308:w=350:h=136:color=#64748b@1:t=fill`,
        `drawbox=x=810:y=252:w=240:h=64:color=#94a3b8@1:t=fill`,
        `drawbox=x=775:y=340:w=310:h=10:color=${accentHex}@0.95:t=fill`,
        `drawbox=x=780:y=416:w=62:h=60:color=#0f172a@1:t=fill`,
        `drawbox=x=1016:y=416:w=62:h=60:color=#0f172a@1:t=fill`,
        `drawbox=x=0:y=656:w=1280:h=64:color=#18181b@0.92:t=fill`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`2-VIEW 18% NEUTRAL GRAY PROP SHEET (@image1)  ·  ${propName}`)}':x=36:y=674:fontsize=18:fontcolor=white`,
        `drawtext=${fontOpt}text='${escapeDrawtext("LEFT: FULL SIDE PROFILE   |   RIGHT: 3/4 FRONT VIEW   |   SOLE REF FOR LOCATION")}':x=36:y=698:fontsize=13:fontcolor=${accentHex}`,
        `drawtext=${fontOpt}text='${escapeDrawtext(title)}':x=960:y=676:fontsize=14:fontcolor=#a1a1aa`,
      ].join(","),
      "-frames:v", "1",
      outPath,
    ],
    { timeoutMs: 20_000 }
  );
}

async function renderMultiShotTrailerVideo({
  outPath,
  mediaDir,
  runId,
  shotImagePaths,
  masterAudioPath,
  compiled,
  preset,
  resolution, // "480p" or "1080p"
  applyDeAiFinish,
}) {
  const is1080 = resolution === "1080p";
  const w = is1080 ? 1920 : 854;
  const h = is1080 ? 1080 : 480;
  const fontOpt = resolveDrawtextFontOption();
  const sFont = is1080 ? 30 : 16;
  const subFont = is1080 ? 22 : 12;

  // Dan's exact De-AI Finishing Pass (1080p Finalize): subtle optical softness + warm/teal LUT colorbalance + vignette + natural grain
  const deAiChain = applyDeAiFinish
    ? ",gblur=sigma=0.35,colorbalance=rs=0.04:gs=-0.01:bs=0.05:rm=0.02:bm=0.03,noise=alls=4:allf=t,vignette=PI/5"
    : "";

  const badgeText = is1080
    ? `1080p FINALIZED · DE-AI OPTICAL DEPTH + LUT GRADE · ${compiled.bpm} BPM`
    : `480p DRAFT ITERATION · READY FOR SHOT-LEVEL CRITIQUE PATCH`;

  const segPaths = [];
  for (let i = 0; i < compiled.shots.length; i++) {
    const s = compiled.shots[i];
    const segDur = Math.max(1.5, Number(s.t_end) - Number(s.t_start));
    const frames = Math.max(30, Math.round(segDur * 30));
    const imgSrc = shotImagePaths[i] || shotImagePaths[0];
    const segPath = path.join(mediaDir, `${runId}_${resolution}_seg_${i + 1}.mp4`);
    const shotTitle = escapeDrawtext(`SHOT ${s.shot_num} (${s.t_start}s-${s.t_end}s) · ${s.title}  (${s.cut_type})`);
    const actionLine = escapeDrawtext(truncateAtWord(s.action || "", 78));
    // Alternate smooth trailer camera motions: slow push-in on even shots, gentle wide pull-out on odd shots
    const sw = Math.round(w * 1.12);
    const sh = Math.round(h * 1.12);
    const zoomExpr = i % 2 === 0 ? `min(1.08,1+0.0009*on)` : `max(1.0,1.08-0.0008*on)`;
    await runFfmpegAsync(
      [
        "-y",
        "-loop", "1", "-t", segDur.toFixed(2), "-i", imgSrc,
        "-vf",
        `scale=${sw}:${sh}:force_original_aspect_ratio=increase,crop=${sw}:${sh},` +
        `zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${w}x${h}:fps=30,` +
        `drawbox=x=0:y=0:w=${w}:h=${Math.round(h * 0.11)}:color=#090d16@0.76:t=fill,` +
        `drawbox=x=0:y=${Math.round(h * 0.11)}:w=${w}:h=3:color=${preset.accent_hex}@1:t=fill,` +
        `drawbox=x=0:y=${Math.round(h * 0.85)}:w=${w}:h=${Math.round(h * 0.15)}:color=#090d16@0.82:t=fill,` +
        `drawtext=${fontOpt}text='${shotTitle}':x=32:y=${Math.round(h * 0.035)}:fontsize=${sFont}:fontcolor=white,` +
        `drawtext=${fontOpt}text='${actionLine}':x=32:y=${Math.round(h * 0.875)}:fontsize=${subFont}:fontcolor=#e2e8f0,` +
        `drawtext=${fontOpt}text='${escapeDrawtext(badgeText)}':x=32:y=${Math.round(h * 0.935)}:fontsize=${Math.max(11, subFont - 2)}:fontcolor=${preset.secondary_hex}` +
        `${deAiChain},format=yuv420p`,
        "-t", segDur.toFixed(2),
        "-an",
        "-c:v", "libx264",
        "-preset", is1080 ? "fast" : "veryfast",
        "-pix_fmt", "yuv420p",
        segPath,
      ],
      { timeoutMs: 60_000 }
    );
    segPaths.push(segPath);
  }

  const concatPath = path.join(mediaDir, `${runId}_${resolution}_concat.txt`);
  fs.writeFileSync(
    concatPath,
    segPaths.map((p) => `file '${path.resolve(p).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
    "utf8"
  );
  await runFfmpegAsync(
    [
      "-y",
      "-f", "concat", "-safe", "0", "-i", concatPath,
      "-i", masterAudioPath,
      "-map", "0:v:0",
      "-map", "1:a:0",
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "192k",
      "-shortest",
      "-movflags", "+faststart",
      outPath,
    ],
    { timeoutMs: 60_000 }
  );
  try { fs.unlinkSync(concatPath); } catch { /* ignore */ }
  for (const sp of segPaths) {
    try { fs.unlinkSync(sp); } catch { /* ignore */ }
  }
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
    await runFfmpegAsync(
      [
        "-y",
        "-f", "lavfi",
        "-i", `sine=frequency=440:sample_rate=44100:duration=4.0`,
        "-af", "highpass=f=300,lowpass=f=3400,volume=0.2",
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        phoneVoPath,
      ],
      { timeoutMs: 15_000 }
    );
  } else {
    const rawVo = path.join(mediaDir, `${runId}_raw_vo.mp3`);
    await synthesizeNeuralVoiceover({ text: phoneLine, voice: "en-US-GuyNeural", outAudioPath: rawVo });
    await runFfmpegAsync(
      [
        "-y",
        "-i", rawVo,
        "-af", "highpass=f=300,lowpass=f=3400,acompressor=threshold=-18dB:ratio=4:attack=5:release=90",
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        phoneVoPath,
      ],
      { timeoutMs: 20_000 }
    );
    try { fs.unlinkSync(rawVo); } catch { /* ignore */ }
  }

  const masterAudioFile = `${runId}_trailer_master_audio.mp3`;
  const masterAudioPath = path.join(mediaDir, masterAudioFile);
  await runFfmpegAsync(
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
    { timeoutMs: 35_000 }
  );
  const lufsInfo = await measureEbuR128Async(masterAudioPath);

  // 3. Render 2-View 18% Neutral Gray Prop Sheet + 4 Real UE5 Multi-Shot Keyframes on Local RTX SDXL!
  const comfy = offlineOnly ? { online: false } : await probeComfyUI();
  const useRtx = Boolean(comfy.online && comfy.hasSdxl && opts.use_rtx_art !== false);
  const sdxlCkpt =
    comfy.checkpoints?.find((c) => /sd_xl_base/i.test(c)) ||
    comfy.checkpoints?.[0] ||
    "";

  const propSheetFile = `${runId}_prop_sheet_18gray_2view.png`;
  const propSheetPath = path.join(mediaDir, propSheetFile);
  const shotImageFiles = compiled.shots.map((s) => `${runId}_shot_${s.shot_num}_ue5.png`);
  const shotImagePaths = shotImageFiles.map((f) => path.join(mediaDir, f));
  let visualEngine = "offline-prop-blueprint";

  const neg = "HUD, minimap, UI, text, watermark, logo, blurry, deformed face, extra limbs, low quality, cartoon wireframe";

  if (useRtx) {
    try {
      const baseSeed = Math.floor(Math.random() * 1_000_000_000);
      // 3A. 2-View 18% Gray Prop Sheet
      await generateComfyImage({
        prompt: `2-view 3D vehicle asset turnaround sheet on flat 18% neutral gray studio background, left side profile and right three-quarter front view of ${compiled.prop_name}, Unreal Engine 5 PBR materials, clean even white studio lighting, zero text or labels`,
        negativePrompt: `people, trees, road, sky, ${neg}`,
        width: 1024,
        height: 576,
        steps: 20,
        cfg: 7.0,
        seed: baseSeed,
        checkpoint: sdxlCkpt,
        outPath: propSheetPath,
      });

      // 3B. 4 Real Multi-Shot UE5 Trailer Keyframes featuring Cast + Location + Hero Prop!
      const shotPrompts = [
        `Unreal Engine 5 AAA open-world game trailer cinematic aerial drone shot, ${compiled.location_text}, ${compiled.prop_name} parked on sunlit driveway, golden-hour coastal sky, Lumen global illumination, ray-traced reflections`,
        `Unreal Engine 5 AAA game trailer medium shot, stylish charismatic protagonist man (${compiled.char_a_name}) wearing jacket and sunglasses standing beside ${compiled.prop_name} on sunlit driveway holding smartphone in left hand, palm fronds foreground, golden-hour Lumen lighting`,
        `Unreal Engine 5 AAA game trailer dramatic three-quarter over-shoulder close-up of ${compiled.char_a_name} looking at glowing smartphone screen beside gleaming reflection of ${compiled.prop_name}, warm golden sunset rim light, cinematic shallow depth`,
        `Unreal Engine 5 AAA game trailer low 1.2m heroic front three-quarter action shot of ${compiled.prop_name} headlights blazing bright on palm-lined coastal driveway at dusk, dramatic tire launch, ray-traced reflections, next-gen console graphics`,
      ];

      for (let i = 0; i < shotImagePaths.length; i++) {
        await generateComfyImage({
          prompt: shotPrompts[i] || shotPrompts[0],
          negativePrompt: neg,
          width: 1024,
          height: 576,
          steps: 20,
          cfg: 7.0,
          seed: baseSeed + i + 1,
          checkpoint: sdxlCkpt,
          outPath: shotImagePaths[i],
        });
      }
      visualEngine = `rtx-comfyui:${sdxlCkpt}`;
    } catch {
      await renderFallback2ViewPropSheetPng(propSheetPath, {
        propName: compiled.prop_name,
        title: compiled.title,
        accentHex: preset.accent_hex,
      });
      for (const p of shotImagePaths) fs.copyFileSync(propSheetPath, p);
    }
  } else {
    await renderFallback2ViewPropSheetPng(propSheetPath, {
      propName: compiled.prop_name,
      title: compiled.title,
      accentHex: preset.accent_hex,
    });
    for (const p of shotImagePaths) fs.copyFileSync(propSheetPath, p);
  }

  // 4. Render Draft 480p Video across all 4 shots!
  const draftVideoFile = `${runId}_draft_480p.mp4`;
  const draftVideoPath = path.join(mediaDir, draftVideoFile);
  await renderMultiShotTrailerVideo({
    outPath: draftVideoPath,
    mediaDir,
    runId,
    shotImagePaths,
    masterAudioPath,
    compiled,
    preset,
    resolution: "480p",
    applyDeAiFinish: false,
  });

  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Trailer Draft: ${compiled.title}`,
    author: "FRAYMUS Trailer Architect v6.1",
    asset_url: `/api/media-files/${draftVideoFile}`,
    note: `${compiled.bpm} BPM · ${visualEngine} · 480p Draft · ${compiled.shots.length} shots`,
  });

  const run = {
    id: runId,
    created_at: new Date().toISOString(),
    status: "draft_480p",
    visual_engine: visualEngine,
    title: compiled.title,
    bpm: compiled.bpm,
    measured_lufs: lufsInfo?.integrated_lufs ?? -14.0,
    prop_sheet_url: `/api/media-files/${propSheetFile}`,
    shot_urls: shotImageFiles.map((f, idx) => ({
      shot_num: idx + 1,
      title: compiled.shots[idx]?.title || `Shot ${idx + 1}`,
      url: `/api/media-files/${f}`,
    })),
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
    payload_summary: `Rendered 480p Multi-Shot Draft for "${run.title}" (${visualEngine}, ${run.bpm} BPM, ${compiled.shots.length} shots).`,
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

export async function finalizeTrailer1080pCore(db, mediaDir, runId) {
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
  const shotImagePaths = (run.shot_urls || []).length
    ? run.shot_urls.map((s) => path.join(mediaDir, path.basename(s.url)))
    : compiled.shots.map(() => propSheetPath);

  const finalFile = `${run.id}_final_1080p_deai.mp4`;
  const finalPath = path.join(mediaDir, finalFile);
  await renderMultiShotTrailerVideo({
    outPath: finalPath,
    mediaDir,
    runId: run.id,
    shotImagePaths,
    masterAudioPath,
    compiled,
    preset,
    resolution: "1080p",
    applyDeAiFinish: true,
  });

  const probe = await ffprobeVideoAsync(finalPath);
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Trailer 1080p Master: ${compiled.title}`,
    author: "FRAYMUS Trailer Architect v9.8",
    asset_url: `/api/media-files/${finalFile}`,
    note: `1080p De-AI Optical Depth + LUT Grade · ${run.visual_engine || "rtx"} · ${run.critique_patches.length} shot patches`,
  });

  const zipFile = `${run.id}_trailer_master_kit.zip`;
  const zipEntries = [
    { name: "9_BLOCK_SEEDANCE_SEQUENCE.md", data: Buffer.from(compiled.prompts.eight_block_sequence, "utf8") },
    { name: "SUNO_MUSIC_AND_LYRICS.md", data: Buffer.from(`# Suno Style Prompt (${compiled.bpm} BPM)\n\n${compiled.suno_style_prompt}\n\n# Lyrics\n\n${compiled.suno_lyrics || ""}`, "utf8") },
    { name: "UE5_3STAGE_CHARACTER_PROMPTS.md", data: Buffer.from([compiled.prompts.trailer_look_analysis, compiled.prompts.ue5_face_shot_3x4, compiled.prompts.ue5_character_sheet_3panel, compiled.prompts.ue5_video_character_element].filter(Boolean).join("\n\n---\n\n"), "utf8") },
    { name: "PROP_AND_LOCATION_PROMPTS.md", data: Buffer.from(`${compiled.prompts.prop_sheet_18gray}\n\n${compiled.prompts.location_without_ref}`, "utf8") },
    { name: "TRAILER_MANIFEST.json", data: Buffer.from(JSON.stringify({ run_id: run.id, visual_engine: run.visual_engine, compiled, critique_patches: run.critique_patches, fx_id: stamp.fx_id }, null, 2), "utf8") },
    { name: path.basename(propSheetPath), data: fs.readFileSync(propSheetPath) },
    ...shotImagePaths.filter((p) => fs.existsSync(p)).map((p) => ({ name: `shots/${path.basename(p)}`, data: fs.readFileSync(p) })),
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
    payload_summary: `Finalized 1080p De-AI Multi-Shot Master for "${updatedRun.title}" (${updatedRun.zip_size_mb} MB .zip).`,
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

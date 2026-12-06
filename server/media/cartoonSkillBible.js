// FRAYMUS v6.0.0 — Sovereign 5-Skill Modular Cartoon Show Bible & Voice-Timed Multi-Shot Episode Engine
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's AI Cartoon Show pipeline (ZRUpbbZF0_A + cartoon-show-site.vercel.app):
//   1. 5-Skill Portable Show Bible Pack (SKILL.md + references/visual-style.md strictly separating STYLE vs FINISH, zero source show names)
//      -> cartoon-master-style, cartoon-character-sheet, cartoon-location-plate, cartoon-prop-sheet, cartoon-animation-prompt
//   2. Outfit-Only Turnaround Sheet Editor (locks @image1 head shape, height in head-heights, layout & scale — changes ONLY wardrobe)
//   3. Empty Location Plates with Open Acting Area, Horizon Spec & Architectural 2.0m Doorway Scale Anchoring
//   4. Voice-Timed Hard-Cut Episode Compiler (auto-timestamps 0.0s, 2.7s... directly from ffprobe'd edge-tts durations + Mouthless Robot Lock)
//   5. Deterministic Broadcast FINISH FFmpeg Post-Processor (softness + low-luma grain + lifted blacks) + 3s Tail Continuity + Next-Part Frame + .zip

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const SHOW_BIBLE_PRESETS = [
  {
    id: "adult-sitcom-2d",
    name: "Prime-Time Adult 2D Sitcom (Broadcast Cel)",
    accent_hex: "#f59e0b",
    bg_hex: "#d9d6d0",
    style_block:
      "Grounded adult sitcom cartoon, flat 2D TV animation. Monoline near-black outlines of even medium weight with rounded ends and slight hand-drawn wobble, every shape fully closed; thinner interior lines only at bends, folds and seams. Simple rounded shapes: large simple head mass, soft sack body, smooth tube limbs with no anatomy detail. Eyes of living characters are large pure-white circles set close together touching at the bridge, outlined in black, with small solid black dot pupils, no iris and no highlight; attitude comes from a flat upper lid line. Robot visors are flat dark shapes showing simple solid light-colored eye shapes, never white eyes or pupils. Hands have three rounded fingers and a thumb, no nails. Flat single-color fills in clear midtones, no gradients, no modeling, no shine; faces are never shaded; very dark garments use deep charcoal so outlines stay visible.",
    finish_block:
      "Looks like a frame captured from a TV broadcast: very slight overall softness, a faint pale halo where dark lines meet bright fills, fine low luminance grain most visible on flat areas, restrained compression in large flat fills only, gentle contrast with blacks lifted just above pure black, neutral to slightly warm balance. Faces, eyes, hands and lines stay fully readable.",
  },
  {
    id: "retro-saturday-scifi",
    name: "Retro Saturday-Morning Sci-Fi Ink",
    accent_hex: "#38bdf8",
    bg_hex: "#cfd6df",
    style_block:
      "Classic 2D Saturday-morning sci-fi animation with crisp tapering ink outlines, bold geometric silhouettes, clean cel-block shadow step (maximum one hard shadow shape per limb), expressive angular brows, simplified four-fingered hands, rich teal-slate and warm ochre flat fills, matte painted architectural backgrounds separated in lower saturation behind clean foreground figures.",
    finish_block:
      "Authentic broadcast transfer finish: gentle optical gate softness, subtle warm film-stock grain across flat sky and wall areas, lifted shadow floor above pure black, mild chroma warmth without digital over-sharpening.",
  },
  {
    id: "indie-midnight-comic",
    name: "Midnight Indie Sitcom Line-Art",
    accent_hex: "#a855f7",
    bg_hex: "#d5d1dc",
    style_block:
      "Deadpan indie adult animated comedy, slightly imperfect monoline charcoal ink outlines, minimalist oval eyes with heavy relaxed lids, muted pastel and dusty terracotta midtone fills, zero glossy highlights, clean architectural perspective lines for apartment interiors, props drawn at consistent real-world scale.",
    finish_block:
      "Warm late-night broadcast finish: light luminance film grain, softened line anti-aliasing with subtle pale line edge, gentle contrast curve preserving readability of eyes and props.",
  },
];

export const DEFAULT_CARTOON_CAST = [
  {
    name: "Dan",
    species: "human",
    height_m: 1.9,
    head_heights: 5,
    voice: "en-US-AndrewMultilingualNeural",
    robot_dsp: false,
    mouthless_lock: false,
    outfit: "Faded olive chore overshirt over heather tee, charcoal trousers, simple dark sneakers",
    asymmetry_notes: "Small wrist watch on his own left wrist; clean short moustache; hands empty in neutral pose.",
  },
  {
    name: "Bruiser",
    species: "robot",
    height_m: 0.9,
    head_heights: 3,
    voice: "en-US-GuyNeural",
    robot_dsp: true,
    mouthless_lock: true,
    outfit: "Matte steel-blue cylindrical chassis with brushed dark-grey joints and flat visor",
    asymmetry_notes: "Stenciled '07' and straight antenna on his own RIGHT; winged gear emblem and gooseneck antenna on his own LEFT.",
  },
];

export const DEFAULT_EPISODE_SCRIPT = `DAN: Where is the 2010 laptop from that cardboard box?
BRUISER: Sold it yesterday for thirty dollars and a clean attic floor.
DAN: That drive had forty bitcoin sitting on the desktop.
BRUISER: Good news — the attic now meets fire code.`;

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
  const raw = settings.cartoon_skill_bible_runs_v60;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRuns(db, runs) {
  db?.setSettings?.({ cartoon_skill_bible_runs_v60: JSON.stringify(runs.slice(0, 20)) });
}

export function parseEpisodeDialogueLines(script = "", cast = DEFAULT_CARTOON_CAST) {
  const rawLines = String(script || DEFAULT_EPISODE_SCRIPT)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed = [];
  for (const raw of rawLines) {
    const m = raw.match(/^([A-Za-z0-9_ -]{2,24}):\s*(.+)$/);
    const speakerName = m ? m[1].trim() : cast[0]?.name || "Dan";
    const lineText = m ? m[2].trim() : raw;
    const matched =
      cast.find((c) => c.name.toLowerCase() === speakerName.toLowerCase()) ||
      (speakerName.toLowerCase().includes("bot") || speakerName.toLowerCase().includes("bruiser")
        ? cast[1] || cast[0]
        : cast[0]);
    parsed.push({
      beat_index: parsed.length + 1,
      speaker: matched?.name || speakerName,
      audio_ref: matched?.robot_dsp ? "@audio2" : "@audio1",
      voice: matched?.voice || "en-US-AndrewMultilingualNeural",
      robot_dsp: Boolean(matched?.robot_dsp),
      mouthless_lock: Boolean(matched?.mouthless_lock),
      camera_shot: parsed.length === 0 ? "Wide Attic Establishing (@image2)" : parsed.length % 2 === 1 ? "Close-Up Reaction (@image1)" : "Medium Two-Shot",
      text: lineText,
    });
  }
  return parsed.length ? parsed : parseEpisodeDialogueLines(DEFAULT_EPISODE_SCRIPT, cast);
}

export function compileCartoonShowBibleCore(opts = {}) {
  const preset = SHOW_BIBLE_PRESETS.find((p) => p.id === opts.preset_id) || SHOW_BIBLE_PRESETS[0];
  const showTitle = String(opts.show_title || "Cold Storage").trim();
  const locationName = String(opts.location_name || "Suburban Attic Storage Room").trim();
  const doorwayHeightM = Number(opts.doorway_height_m || 2.0);
  const outfitEditTarget = String(
    opts.outfit_edit || "Deep charcoal utility hoodie, worn denim jeans, matte canvas sneakers"
  ).trim();
  const cast = Array.isArray(opts.cast) && opts.cast.length ? opts.cast : DEFAULT_CARTOON_CAST;
  const styleBlock = String(opts.custom_style_block || preset.style_block).trim();
  const finishBlock = String(opts.custom_finish_block || preset.finish_block).trim();
  const dialogueBeats = parseEpisodeDialogueLines(opts.script_text || DEFAULT_EPISODE_SCRIPT, cast);

  // Build the 5 Portable Skill Files (verbatim SKILL.md + references/visual-style.md architecture)
  const visualStyleMd = `# Visual Style Bible — ${showTitle}\n\n## STYLE (Drawing Treatment — Copy Verbatim)\n${styleBlock}\n\n## FINISH (Broadcast Picture Finish — Copy Verbatim)\n${finishBlock}\n`;

  const skills = [
    {
      skill_id: "cartoon-master-style",
      path: "skills/cartoon-master-style/SKILL.md",
      summary: "Master Show Bible separating Drawing Treatment (STYLE) from Broadcast Picture Finish (FINISH) with zero source-show names.",
      content: `---\nname: cartoon-master-style\ndescription: Master 2D cartoon visual style bible for ${showTitle}. Read references/visual-style.md in full before authoring any asset or animation prompt.\n---\n\n# Master Style Rules\n1. Always read \`references/visual-style.md\` completely before preparing any prompt.\n2. Copy both \`STYLE\` and \`FINISH\` blocks VERBATIM — never polish away broadcast softness or grain.\n3. Identity references control likeness, anatomy, outfits, proportions, relative heights, and mechanical details; this style guide controls HOW those subjects are drawn.\n4. Keep generation settings (aspect, resolution, 480p draft vs 1080p upscale) separate from creative prompts.\n`,
    },
    {
      skill_id: "cartoon-character-sheet",
      path: "skills/cartoon-character-sheet/SKILL.md",
      summary: "Multi-view neutral turnaround sheets on warm light-grey (#D9D6D0) with head-height guide lines + Outfit-Only Edit lock.",
      content: `---\nname: cartoon-character-sheet\ndescription: Generate multi-view character turnaround sheets and Outfit-Only edits for ${showTitle}.\n---\n\n# Character Sheet Rules\n- Plain flat warm light-grey background (#D9D6D0) with horizontal head-height guide lines.\n- Specify real metric height + head heights (e.g. ${cast[0].name}: ${cast[0].height_m}m / ${cast[0].head_heights} head heights; ${cast[1]?.name || "Robot"}: ${cast[1]?.height_m || 0.9}m / ${cast[1]?.head_heights || 3} head heights).\n- Disambiguate left/right asymmetries using "his own right/left" vs "image-left/right".\n- OUTFIT-ONLY EDIT RULE: Upload locked sheet as @image1; change ONLY clothing while locking head shape, face length, hair height, layout, and scale.\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
    {
      skill_id: "cartoon-location-plate",
      path: "skills/cartoon-location-plate/SKILL.md",
      summary: "Strictly EMPTY background plates with Open Acting Area, Horizon Line & 2.0m Architectural Doorway scale anchor.",
      content: `---\nname: cartoon-location-plate\ndescription: Generate strictly empty reusable 2D cartoon location plates for ${showTitle}.\n---\n\n# Location Plate Rules\n- ALWAYS EMPTY: zero characters, zero people, zero animals, zero readable text or logos.\n- Define an explicit Open Acting Area (front half of floor) and exact Camera Eye-Level / Horizon Line.\n- Architectural Scale Anchor: include a ${doorwayHeightM.toFixed(1)}m open adult doorway so character heights anchor to architecture, never crouching actors.\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
    {
      skill_id: "cartoon-prop-sheet",
      path: "skills/cartoon-prop-sheet/SKILL.md",
      summary: "Front + 3/4 identical-scale prop sheets on warm light-grey with real cm dimensions and state locks.",
      content: `---\nname: cartoon-prop-sheet\ndescription: Generate front and 3/4 identical-scale prop sheets for ${showTitle}.\n---\n\n# Prop Sheet Rules\n- Two views (front + 3/4) at identical scale on flat warm light-grey (#D9D6D0).\n- State exact real-world dimensions (e.g., 40x40x45 cm) and physical state (e.g., open and rummaged).\n- Explicitly ban unintended text, barcodes, logos, or forbidden objects.\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
    {
      skill_id: "cartoon-animation-prompt",
      path: "skills/cartoon-animation-prompt/SKILL.md",
      summary: "Timestamped hard-cut multi-shot prompts with @audioN voice locks, Mouthless Robot freeze rules & 3s tail continuity.",
      content: `---\nname: cartoon-animation-prompt\ndescription: Compile voice-timed multi-shot animation prompts for ${showTitle}.\n---\n\n# Animation Prompt Rules\n- Bind every speaker to a locked <10s voice reference (@audio1, @audio2) across all clips.\n- Use timestamped hard cuts (0.0s, 2.7s, 4.6s...) measured directly from synthesized dialogue durations.\n- MOUTHLESS ROBOT LOCK: While a mouthless robot speaks, helmet and eye lights stay frozen (no nod, tilt, bob, or wobble).\n- Always generate 480p Draft first -> approve -> finalize 1080p -> extract 3s tail clip for Part 2 continuity.\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
  ];

  const outfitOnlyEditPrompt = [
    `Flat 2D TV cartoon character sheet OUTFIT-ONLY EDIT of ${cast[0].name}, in the master style.`,
    `REFERENCES: @image1 is the locked turnaround sheet of ${cast[0].name}. Preserve EXACT head shape, face length, facial hair, hair height, 3-view layout, head-height guide lines, and figure scale in frame.`,
    `OUTFIT CHANGE ONLY: Replace clothing with: ${outfitEditTarget}. Do NOT regenerate from selfie or alter facial proportions.`,
    `STYLE: ${styleBlock}`,
    `FINISH: ${finishBlock}`,
    `EXCLUSIONS: No face drift, no scale shift, no extra views, no readable text or logos.`,
  ].join("\n\n");

  const emptyLocationPlatePrompt = [
    `Flat 2D TV cartoon background plate of ${locationName}, in the master style.`,
    `LOCATION: Empty interior with wide open acting area across the front half of the floor. Camera eye level at standing chest height; horizon line aligned to mid-shelf height. Architectural scale anchor: ${doorwayHeightM.toFixed(1)}m open adult doorway clearly visible on the rear-left wall.`,
    `STRICT EMPTY PLATE RULE: Zero characters, zero people, zero animals, zero readable text, labels, or brand logos.`,
    `STYLE: ${styleBlock}`,
    `FINISH: ${finishBlock}`,
  ].join("\n\n");

  return {
    show_title: showTitle,
    preset_id: preset.id,
    preset_name: preset.name,
    location_name: locationName,
    doorway_height_m: doorwayHeightM,
    cast,
    style_block: styleBlock,
    finish_block: finishBlock,
    visual_style_md: visualStyleMd,
    skills,
    dialogue_beats: dialogueBeats,
    prompts: {
      outfit_only_edit: outfitOnlyEditPrompt,
      empty_location_plate: emptyLocationPlatePrompt,
    },
  };
}

function renderEmptyLocationPlatePng(outPath, { showTitle, locationName, doorwayHeightM, cast, accentHex }) {
  const fontOpt = resolveDrawtextFontOption();
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "lavfi",
      "-i", "color=c=#d9d6d0:s=1280x720:d=0.1",
      "-vf",
      [
        // Wall + floor plane separation (Horizon Line at y=380)
        `drawbox=x=0:y=0:w=1280:h=380:color=#c8c3b8@1:t=fill`,
        `drawbox=x=0:y=380:w=1280:h=340:color=#a89f91@1:t=fill`,
        // Architectural 2.0m Open Adult Doorway Scale Anchor (left wall)
        `drawbox=x=110:y=110:w=170:h=290:color=#27272a@1:t=fill`,
        `drawbox=x=118:y=118:w=154:h=274:color=#3f3f46@1:t=fill`,
        // Horizon Guide Line + Head-Height Guide Lines
        `drawbox=x=0:y=380:w=1280:h=2:color=${accentHex}@0.85:t=fill`,
        `drawbox=x=460:y=440:w=740:h=210:color=#18181b@0.12:t=fill`,
        // Top & Bottom clean spec bars
        `drawbox=x=0:y=0:w=1280:h=62:color=#18181b@0.92:t=fill`,
        `drawbox=x=0:y=660:w=1280:h=60:color=#18181b@0.92:t=fill`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`${showTitle.toUpperCase()} · EMPTY LOCATION PLATE & ARCHITECTURAL SCALE ANCHOR`)}':x=32:y=18:fontsize=21:fontcolor=white`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`ZERO CHARACTERS · ZERO TEXT · ${locationName}`)}':x=900:y=22:fontsize=14:fontcolor=${accentHex}`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`${doorwayHeightM.toFixed(1)}m ADULT DOORWAY`)}':x=122:y=90:fontsize=15:fontcolor=#18181b`,
        `drawtext=${fontOpt}text='HORIZON LINE (STANDING CHEST EYE-LEVEL)':x=310:y=356:fontsize=14:fontcolor=#18181b`,
        `drawtext=${fontOpt}text='OPEN ACTING AREA (FRONT FLOOR PLANE — EMPTY)':x=585:y=536:fontsize=18:fontcolor=#18181b`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`CAST SCALE LOCK: ${cast[0]?.name || "Dan"} (${cast[0]?.height_m || 1.9}m / 5 Heads) vs ${cast[1]?.name || "Bruiser"} (${cast[1]?.height_m || 0.9}m / 3 Heads · Under Half Door)`)}':x=32:y=680:fontsize=15:fontcolor=#e4e4e7`,
      ].join(","),
      "-frames:v", "1",
      outPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );
}

export async function produceCartoonEpisodePackCore(db, mediaDir, opts = {}) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const runId = `cbib_${crypto.randomBytes(4).toString("hex")}`;
  const bible = compileCartoonShowBibleCore(opts);
  const preset = SHOW_BIBLE_PRESETS.find((p) => p.id === bible.preset_id) || SHOW_BIBLE_PRESETS[0];
  const offlineOnly = Boolean(opts.offline_only);
  const fontOpt = resolveDrawtextFontOption();

  // 1. Synthesize each dialogue line with locked per-character voice + Robot Speaker Bandpass DSP,
  //    then probe EXACT duration via ffprobe to auto-calculate timestamped hard-cut beats!
  const timedBeats = [];
  const linePaths = [];
  let cursorSec = 0;

  for (const beat of bible.dialogue_beats) {
    const lineFile = `${runId}_line_${String(beat.beat_index).padStart(2, "0")}.mp3`;
    const linePath = path.join(mediaDir, lineFile);
    if (offlineOnly) {
      const est = Math.max(2.0, Math.min(4.2, beat.text.split(/\s+/).length * 0.28));
      const freq = beat.robot_dsp ? 190 : 310 + beat.beat_index * 20;
      const af = beat.robot_dsp
        ? "highpass=f=300,lowpass=f=3000,acompressor=threshold=-16dB:ratio=4,volume=0.22"
        : "volume=0.22";
      execFileSync(
        "ffmpeg",
        ["-y", "-f", "lavfi", "-i", `sine=frequency=${freq}:sample_rate=44100:duration=${est.toFixed(2)}`, "-af", af, "-c:a", "libmp3lame", "-b:a", "192k", linePath],
        { stdio: "pipe", timeout: 15_000, windowsHide: true }
      );
    } else {
      const rawLinePath = path.join(mediaDir, `${runId}_raw_line_${beat.beat_index}.mp3`);
      synthesizeNeuralVoiceover({ text: beat.text, voice: beat.voice, outAudioPath: rawLinePath });
      const af = beat.robot_dsp
        ? "highpass=f=300,lowpass=f=3000,acompressor=threshold=-16dB:ratio=4:attack=5:release=80"
        : "highpass=f=85,acompressor=threshold=-18dB:ratio=2.5";
      execFileSync(
        "ffmpeg",
        ["-y", "-i", rawLinePath, "-af", af, "-c:a", "libmp3lame", "-b:a", "192k", linePath],
        { stdio: "pipe", timeout: 25_000, windowsHide: true }
      );
      try { fs.unlinkSync(rawLinePath); } catch { /* ignore */ }
    }

    const p = ffprobeVideo(linePath);
    const dur = Math.max(1.5, Number((Number(p?.format?.duration) || 2.5).toFixed(2)));
    const startSec = Number(cursorSec.toFixed(2));
    const endSec = Number((cursorSec + dur).toFixed(2));
    cursorSec = endSec;
    linePaths.push(linePath);
    timedBeats.push({
      ...beat,
      start_sec: startSec,
      end_sec: endSec,
      duration_sec: dur,
      audio_url: `/api/media-files/${lineFile}`,
    });
  }

  const totalDur = Math.max(4.0, Number(cursorSec.toFixed(2)));

  // Concat dialogue lines into one episode voice track at -14 LUFS
  const masterAudioFile = `${runId}_episode_dialogue_14lufs.mp3`;
  const masterAudioPath = path.join(mediaDir, masterAudioFile);
  if (linePaths.length === 1) {
    execFileSync(
      "ffmpeg",
      ["-y", "-i", linePaths[0], "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-c:a", "libmp3lame", "-b:a", "192k", masterAudioPath],
      { stdio: "pipe", timeout: 25_000, windowsHide: true }
    );
  } else {
    const concatListPath = path.join(mediaDir, `${runId}_concat.txt`);
    fs.writeFileSync(
      concatListPath,
      linePaths.map((p) => `file '${path.resolve(p).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
      "utf8"
    );
    execFileSync(
      "ffmpeg",
      ["-y", "-f", "concat", "-safe", "0", "-i", concatListPath, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-c:a", "libmp3lame", "-b:a", "192k", masterAudioPath],
      { stdio: "pipe", timeout: 30_000, windowsHide: true }
    );
    try { fs.unlinkSync(concatListPath); } catch { /* ignore */ }
  }
  const lufsInfo = measureEbuR128(masterAudioPath);

  // 2. Compile exact Voice-Timed Multi-Shot Animation Prompt using real measured timestamps!
  const robotCast = bible.cast.find((c) => c.mouthless_lock);
  const voiceTimedPrompt = [
    `Flat 2D TV cartoon clip, master style (${bible.show_title} — ${bible.location_name}).`,
    ``,
    `REFERENCES:`,
    `@image1 = Scene start frame anchored to ${bible.doorway_height_m.toFixed(1)}m doorway.`,
    `@image2 = Empty Location Plate (${bible.location_name}) for spatial poses & scale.`,
    `@image3 / @image4 = Locked character turnaround sheets (${bible.cast.map((c) => c.name).join(" & ")}).`,
    `@audio1 / @audio2 = Canonical locked voice reference samples (same files across every episode).`,
    ``,
    `CAMERA:`,
    `Static sitcom framing with voice-timed hard cuts (${timedBeats.map((b) => `${b.start_sec.toFixed(1)}s ${b.camera_shot}`).join(" -> ")}).`,
    ``,
    `ACTION (VOICE-TIMED FROM MEASURED DIALOGUE DURATIONS):`,
    ...timedBeats.map(
      (b) => `${b.beat_index}. [${b.start_sec.toFixed(1)}s – ${b.end_sec.toFixed(1)}s | ${b.camera_shot}] ${b.speaker} (${b.audio_ref}) delivers line ${b.beat_index}${b.mouthless_lock ? " — MOUTHLESS ROBOT LOCK: helmet & eye lights stay completely frozen, at most one stiff arm gesture" : " — deadpan delivery, no fidget"}.`
    ),
    ``,
    `PERFORMANCE:`,
    robotCast
      ? `Quick sitcom pickups, no fidget. ${robotCast.name} is a mouthless robot; voice emanates from an internal speaker. While ${robotCast.name} talks, helmet and eye lights stay frozen: no nod, tilt, bob or wobble.`
      : `Quick deadpan sitcom pickups, minimal crisp gestures, steady eye-lines.`,
    ``,
    `DIALOGUE:`,
    ...timedBeats.map((b) => `${b.beat_index}. ${b.speaker} (${b.audio_ref}): "${b.text}"`),
    ``,
    `STYLE:`,
    bible.style_block,
    ``,
    `FINISH:`,
    bible.finish_block,
    ``,
    `MAINTAIN CONSISTENCY & EXCLUSIONS:`,
    `Maintain exact doorway scale, outfit folds, and asymmetric character marks. No music, no glossy 3D shading, no face shading, no mouth or helmet motion on mouthless robots while speaking.`,
  ].join("\n");

  // 3. Render Empty Location Plate PNG
  const plateFile = `${runId}_empty_location_plate.png`;
  const platePath = path.join(mediaDir, plateFile);
  renderEmptyLocationPlatePng(platePath, {
    showTitle: bible.show_title,
    locationName: bible.location_name,
    doorwayHeightM: bible.doorway_height_m,
    cast: bible.cast,
    accentHex: preset.accent_hex,
  });

  // 4. Render Episode Master MP4 with Deterministic Broadcast FINISH Post-Processor
  //    (gblur=sigma=0.35 intentional TV softness + noise=alls=4 low-luma grain + lifted blacks eq=brightness=0.02:contrast=0.96)
  const episodeFile = `${runId}_episode_broadcast_finish.mp4`;
  const episodePath = path.join(mediaDir, episodeFile);
  const beatDrawtexts = timedBeats
    .map((b) => {
      const header = escapeDrawtext(
        `[${b.start_sec.toFixed(1)}s-${b.end_sec.toFixed(1)}s] ${b.speaker.toUpperCase()} (${b.audio_ref}) · ${b.camera_shot}${b.mouthless_lock ? " · FROZEN VISOR LOCK" : ""}`
      );
      const caption = escapeDrawtext(b.text.slice(0, 74));
      return (
        `drawtext=${fontOpt}text='${header}':x=42:y=76:fontsize=19:fontcolor=${b.robot_dsp ? "#38bdf8" : preset.accent_hex}:enable='between(t,${b.start_sec},${b.end_sec})',` +
        `drawtext=${fontOpt}text='${caption}':x=42:y=600:fontsize=24:fontcolor=white:enable='between(t,${b.start_sec},${b.end_sec})'`
      );
    })
    .join(",");

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-loop", "1", "-t", totalDur.toFixed(2), "-i", platePath,
      "-i", masterAudioPath,
      "-filter_complex",
      `[0:v]scale=1280:720,fps=30,` +
      `drawbox=x=24:y=66:w=1232:h=44:color=#121216@0.86:t=fill,` +
      `drawbox=x=24:y=582:w=1232:h=64:color=#121216@0.9:t=fill,` +
      `${beatDrawtexts},` +
      // Deterministic Broadcast FINISH Post-Processor (softness + low-luma grain + lifted blacks)
      `gblur=sigma=0.35,noise=alls=4:allf=t,eq=brightness=0.02:contrast=0.96,format=yuv420p[vout]`,
      "-map", "[vout]",
      "-map", "1:a",
      "-t", totalDur.toFixed(2),
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-movflags", "+faststart",
      episodePath,
    ],
    { stdio: "pipe", timeout: 60_000, windowsHide: true }
  );

  // 5. Extract 3-Second Tail Continuity Clip (-sseof -3) + Next-Part Close-Up Start Frame PNG
  const tail3sFile = `${runId}_tail3s_continuity.mp4`;
  const tail3sPath = path.join(mediaDir, tail3sFile);
  execFileSync(
    "ffmpeg",
    ["-y", "-sseof", "-3", "-i", episodePath, "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-movflags", "+faststart", tail3sPath],
    { stdio: "pipe", timeout: 25_000, windowsHide: true }
  );

  const nextStartFrameFile = `${runId}_part2_start_frame.png`;
  const nextStartFramePath = path.join(mediaDir, nextStartFrameFile);
  execFileSync(
    "ffmpeg",
    ["-y", "-sseof", "-0.2", "-i", episodePath, "-frames:v", "1", nextStartFramePath],
    { stdio: "pipe", timeout: 15_000, windowsHide: true }
  );

  // 6. Stamp GlyphSmith Ed25519 + package ALL 5 Portable Skills + Visual Style + Episode + 3s Tail into .zip
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `5-Skill Show Bible: ${bible.show_title}`,
    author: "FRAYMUS 5-Skill Show Bible v6.0",
    asset_url: `/api/media-files/${episodeFile}`,
    note: `5 Portable SKILL.md files · ${timedBeats.length} voice-timed beats · Broadcast FINISH + 3s Tail`,
  });

  const zipEntries = [
    { name: "skills/cartoon-master-style/references/visual-style.md", data: Buffer.from(bible.visual_style_md, "utf8") },
    ...bible.skills.map((sk) => ({ name: sk.path, data: Buffer.from(sk.content, "utf8") })),
    { name: "VOICE_TIMED_ANIMATION_PROMPT.md", data: Buffer.from(voiceTimedPrompt, "utf8") },
    { name: "OUTFIT_ONLY_EDIT_PROMPT.md", data: Buffer.from(bible.prompts.outfit_only_edit, "utf8") },
    { name: "EMPTY_LOCATION_PLATE_PROMPT.md", data: Buffer.from(bible.prompts.empty_location_plate, "utf8") },
    { name: "SHOW_BIBLE_MANIFEST.json", data: Buffer.from(JSON.stringify({ run_id: runId, show_title: bible.show_title, timed_beats: timedBeats, fx_id: stamp.fx_id }, null, 2), "utf8") },
    { name: plateFile, data: fs.readFileSync(platePath) },
    { name: nextStartFrameFile, data: fs.readFileSync(nextStartFramePath) },
    { name: episodeFile, data: fs.readFileSync(episodePath) },
    { name: tail3sFile, data: fs.readFileSync(tail3sPath) },
  ];
  const zipFile = `${runId}_5skill_cartoon_show_bible.zip`;
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const run = {
    id: runId,
    created_at: new Date().toISOString(),
    show_title: bible.show_title,
    preset_name: bible.preset_name,
    location_name: bible.location_name,
    duration_sec: totalDur,
    measured_lufs: lufsInfo?.integrated_lufs ?? -14.0,
    skills_count: bible.skills.length,
    broadcast_finish_applied: true,
    mouthless_robot_lock: Boolean(robotCast),
    timed_beats: timedBeats,
    voice_timed_prompt: voiceTimedPrompt,
    location_plate_url: `/api/media-files/${plateFile}`,
    episode_video_url: `/api/media-files/${episodeFile}`,
    tail_3s_video_url: `/api/media-files/${tail3sFile}`,
    next_start_frame_url: `/api/media-files/${nextStartFrameFile}`,
    zip_url: `/api/media-files/${zipFile}`,
    zip_size_mb: Number((zipBuf.length / (1024 * 1024)).toFixed(2)),
    bible,
    glyph_fx_id: stamp.fx_id,
    glyph_stamped: stamp.stamped,
  };

  saveRuns(db, [run, ...listRuns(db)]);

  db.createBusEvent({
    event_type: "studio.cartoon_bible.produced",
    chain_run_id: "",
    source_system: "cartoon_skill_bible",
    severity: "success",
    payload_summary: `Exported 5-Skill Cartoon Show Bible "${run.show_title}" (${run.timed_beats.length} voice-timed beats, Broadcast FINISH, 3s tail continuity, ${run.zip_size_mb} MB .zip).`,
  });

  return { run };
}

export function getCartoonSkillBibleContext(db) {
  return {
    presets: SHOW_BIBLE_PRESETS,
    default_cast: DEFAULT_CARTOON_CAST,
    default_script: DEFAULT_EPISODE_SCRIPT,
    runs: listRuns(db),
  };
}

export function deleteCartoonSkillBibleRun(db, id) {
  const existing = listRuns(db);
  const filtered = existing.filter((r) => r.id !== id);
  saveRuns(db, filtered);
  return { deleted: existing.length !== filtered.length, items: filtered };
}

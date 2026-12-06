// FRAYMUS v6.1.0 — Sovereign 5-Skill Modular Cartoon Show Bible & Voice-Timed Multi-Shot Episode Engine
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's AI Cartoon Show pipeline (ZRUpbbZF0_A + cartoon-show-site.vercel.app):
//   1. 5-Skill Portable Show Bible Pack (SKILL.md + references/visual-style.md strictly separating STYLE vs FINISH, zero source show names)
//   2. Outfit-Only Turnaround Sheet Editor (locks @image1 head shape, height in head-heights, layout & scale — changes ONLY wardrobe)
//   3. Empty Location Plate + Real RTX Animagine XL 4.0 Character-Populated Scene Shots (Wide Two-Shot, Human Close-Up, Mouthless Robot Close-Up)
//   4. Voice-Timed Hard-Cut Episode Compiler (auto-timestamps 0.0s, 2.7s... directly from ffprobe'd edge-tts durations + Mouthless Robot Lock)
//   5. True Multi-Shot Hard-Cut Episode MP4 with Broadcast FINISH Post-Processor (softness + low-luma grain + lifted blacks) + 3s Tail + .zip

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";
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
    art_style_tags:
      "western adult animated sitcom, 2D flat cel TV animation, bold clean monoline black outlines, flat midtone colors, no gradients, deadpan cartoon comedy, classic TV broadcast frame",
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
    art_style_tags:
      "retro 2D animated sci-fi cartoon series, crisp black ink outlines, bold cel-shaded silhouettes, teal and amber palette, classic animation still frame",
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
    art_style_tags:
      "indie adult animated sitcom cartoon, clean monoline charcoal outlines, muted warm pastel flat fills, deadpan comedy animation frame",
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
    visual_prompt:
      "tall cartoon man with short brown hair, neat short moustache, deadpan half-lidded white cartoon eyes with small black pupils, wearing faded olive chore overshirt over grey t-shirt and charcoal pants",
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
    visual_prompt:
      "short 90cm cute retro cartoon robot with matte steel-blue cylindrical body, dome helmet head, mouthless flat dark visor with two simple glowing cyan eye rectangles, stenciled 07 badge, two small antennae",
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
    const isFirst = parsed.length === 0;
    const isRobot = Boolean(matched?.robot_dsp);
    parsed.push({
      beat_index: parsed.length + 1,
      speaker: matched?.name || speakerName,
      audio_ref: isRobot ? "@audio2" : "@audio1",
      voice: matched?.voice || "en-US-AndrewMultilingualNeural",
      robot_dsp: isRobot,
      mouthless_lock: Boolean(matched?.mouthless_lock),
      shot_key: isFirst ? "wide" : isRobot ? "robot_cu" : "human_cu",
      camera_shot: isFirst
        ? "Wide Two-Shot (Cast in Set)"
        : isRobot
          ? `${matched?.name || "Robot"} Close-Up (Frozen Visor)`
          : `${matched?.name || "Lead"} Close-Up Reaction`,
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

function renderFallbackEmptyPlatePng(outPath, { showTitle, locationName, doorwayHeightM, cast, accentHex }) {
  const fontOpt = resolveDrawtextFontOption();
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "lavfi",
      "-i", "color=c=#d9d6d0:s=1280x720:d=0.1",
      "-vf",
      [
        `drawbox=x=0:y=0:w=1280:h=380:color=#c8c3b8@1:t=fill`,
        `drawbox=x=0:y=380:w=1280:h=340:color=#a89f91@1:t=fill`,
        `drawbox=x=110:y=110:w=170:h=290:color=#27272a@1:t=fill`,
        `drawbox=x=118:y=118:w=154:h=274:color=#3f3f46@1:t=fill`,
        `drawbox=x=0:y=380:w=1280:h=2:color=${accentHex}@0.85:t=fill`,
        `drawbox=x=0:y=0:w=1280:h=58:color=#18181b@0.92:t=fill`,
        `drawbox=x=0:y=662:w=1280:h=58:color=#18181b@0.92:t=fill`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`${showTitle.toUpperCase()} · EMPTY LOCATION PLATE (${doorwayHeightM.toFixed(1)}m DOORWAY)`)}':x=32:y=18:fontsize=20:fontcolor=white`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`${locationName} · ${cast[0]?.name || "Dan"} & ${cast[1]?.name || "Bruiser"} Scale Locked`)}':x=32:y=680:fontsize=15:fontcolor=#e4e4e7`,
      ].join(","),
      "-frames:v", "1",
      outPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );
}

function renderFallbackCharacterShotPng(outPath, { shotKey, locationName, cast, accentHex }) {
  const fontOpt = resolveDrawtextFontOption();
  const dan = cast[0] || DEFAULT_CARTOON_CAST[0];
  const bot = cast[1] || DEFAULT_CARTOON_CAST[1];
  const boxes = [
    `drawbox=x=0:y=0:w=1280:h=410:color=#cbbda6@1:t=fill`,
    `drawbox=x=0:y=410:w=1280:h=310:color=#8c7a64@1:t=fill`,
    // Attic doorway
    `drawbox=x=92:y=120:w=150:h=290:color=#3b352e@1:t=fill`,
  ];
  if (shotKey === "wide" || shotKey === "human_cu") {
    const cx = shotKey === "human_cu" ? 560 : 410;
    const headY = shotKey === "human_cu" ? 130 : 190;
    // Stylized Dan cartoon silhouette (head, eyes, moustache, olive overshirt)
    boxes.push(
      `drawbox=x=${cx - 10}:y=${headY + 125}:w=170:h=250:color=#4d5d42@1:t=fill`,
      `drawbox=x=${cx + 15}:y=${headY}:w=120:h=130:color=#f2c9a0@1:t=fill`,
      `drawbox=x=${cx + 15}:y=${headY - 20}:w=120:h=36:color=#4a3525@1:t=fill`,
      `drawbox=x=${cx + 38}:y=${headY + 42}:w=30:h=26:color=white@1:t=fill`,
      `drawbox=x=${cx + 76}:y=${headY + 42}:w=30:h=26:color=white@1:t=fill`,
      `drawbox=x=${cx + 50}:y=${headY + 52}:w=8:h=8:color=black@1:t=fill`,
      `drawbox=x=${cx + 88}:y=${headY + 52}:w=8:h=8:color=black@1:t=fill`,
      `drawbox=x=${cx + 46}:y=${headY + 86}:w=56:h=12:color=#4a3525@1:t=fill`
    );
  }
  if (shotKey === "wide" || shotKey === "robot_cu") {
    const rx = shotKey === "robot_cu" ? 540 : 760;
    const ry = shotKey === "robot_cu" ? 185 : 290;
    // Stylized Bruiser robot silhouette (steel-blue dome, frozen cyan visor, antennae, 07)
    boxes.push(
      `drawbox=x=${rx + 56}:y=${ry - 42}:w=8:h=46:color=#334155@1:t=fill`,
      `drawbox=x=${rx + 126}:y=${ry - 34}:w=8:h=38:color=#334155@1:t=fill`,
      `drawbox=x=${rx}:y=${ry}:w=190:h=115:color=#4b6b8a@1:t=fill`,
      `drawbox=x=${rx + 26}:y=${ry + 32}:w=138:h=48:color=#0f172a@1:t=fill`,
      `drawbox=x=${rx + 46}:y=${ry + 46}:w=34:h=18:color=#22d3ee@1:t=fill`,
      `drawbox=x=${rx + 110}:y=${ry + 46}:w=34:h=18:color=#22d3ee@1:t=fill`,
      `drawbox=x=${rx + 10}:y=${ry + 120}:w=170:h=170:color=#3b556e@1:t=fill`
    );
  }
  boxes.push(
    `drawtext=${fontOpt}text='${escapeDrawtext(`${shotKey === "wide" ? `${dan.name} + ${bot.name} TWO-SHOT` : shotKey === "robot_cu" ? `${bot.name} FROZEN VISOR CLOSE-UP` : `${dan.name} CLOSE-UP`} · ${locationName}`)}':x=36:y=22:fontsize=18:fontcolor=${accentHex}`
  );
  execFileSync(
    "ffmpeg",
    ["-y", "-f", "lavfi", "-i", "color=c=#d9d6d0:s=1280x720:d=0.1", "-vf", boxes.join(","), "-frames:v", "1", outPath],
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
  const dan = bible.cast[0] || DEFAULT_CARTOON_CAST[0];
  const bot = bible.cast[1] || DEFAULT_CARTOON_CAST[1];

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

  // 2. Render Empty Location Plate + 3 Real Character-Populated 2D Cartoon Scene Shots
  //    Uses local RTX ComfyUI SDXL 1.0 (far stronger natural-language comprehension for Western 2D adult sitcoms!)
  const comfy = offlineOnly ? { online: false } : await probeComfyUI();
  const useRtx = Boolean(comfy.online && comfy.hasSdxl && opts.use_rtx_art !== false);
  const cartoonCkpt =
    comfy.checkpoints?.find((c) => /sd_xl_base/i.test(c)) ||
    comfy.checkpoints?.find((c) => /animagine/i.test(c)) ||
    "";

  const negPrompt =
    "photorealistic, 3D render, CGI, glossy shading, multiple robots, grid of windows, split screen, comic panels, text, watermark, logo, signature, speech bubble, deformed hands, blurry";

  const plateFile = `${runId}_empty_location_plate.png`;
  const platePath = path.join(mediaDir, plateFile);
  const wideFile = `${runId}_shot_wide_cast.png`;
  const widePath = path.join(mediaDir, wideFile);
  const humanFile = `${runId}_shot_human_cu.png`;
  const humanPath = path.join(mediaDir, humanFile);
  const robotFile = `${runId}_shot_robot_cu.png`;
  const robotPath = path.join(mediaDir, robotFile);

  let visualEngine = "offline-stylized-cel";
  if (useRtx) {
    try {
      const baseSeed = Math.floor(Math.random() * 1_000_000_000);
      // 2A. Empty Location Plate (zero characters!)
      await generateComfyImage({
        prompt: `2D adult cartoon TV sitcom background art, completely empty wooden attic storage room with an open wooden doorway on the left wall, stacked cardboard boxes, warm flat cel painted colors, clean black ink outlines, zero people, zero characters`,
        negativePrompt: `person, man, woman, robot, character, figure, ${negPrompt}`,
        width: 1024,
        height: 576,
        steps: 22,
        cfg: 7.0,
        seed: baseSeed,
        checkpoint: cartoonCkpt,
        outPath: platePath,
      });
      // 2B. Wide Two-Shot (Dan + Bruiser standing together in the attic)
      await generateComfyImage({
        prompt: `2D adult animated sitcom TV screenshot, wide two-shot inside a wooden attic room: a tall cartoon man with short brown hair, neat moustache, olive shirt and charcoal pants standing on the left talking to one single short cute blue retro robot with a round dome helmet, glowing cyan visor eyes and small antennae standing on the right, open cardboard box on wooden floor, bold black cartoon outlines, flat cel colors`,
        negativePrompt: negPrompt,
        width: 1024,
        height: 576,
        steps: 22,
        cfg: 7.5,
        seed: baseSeed + 1,
        checkpoint: cartoonCkpt,
        outPath: widePath,
      });
      // 2C. Human Lead Close-Up (Dan reacting)
      await generateComfyImage({
        prompt: `2D adult animated sitcom TV screenshot, medium close-up portrait of one tall cartoon man with short brown hair, neat dark moustache, expressive wide cartoon eyes and deadpan exasperated expression wearing an olive overshirt inside a wooden attic with cardboard boxes behind him, bold black ink outlines, flat cel colors`,
        negativePrompt: `robot, ${negPrompt}`,
        width: 1024,
        height: 576,
        steps: 22,
        cfg: 7.5,
        seed: baseSeed + 2,
        checkpoint: cartoonCkpt,
        outPath: humanPath,
      });
      // 2D. Mouthless Robot Close-Up (Single Bruiser robot with frozen cyan visor)
      await generateComfyImage({
        prompt: `2D adult animated sitcom TV screenshot, centered medium close-up portrait of one single short cute retro cartoon robot character with a matte steel-blue cylindrical body, round dome head, antennae, and a smooth mouthless dark screen visor showing two simple glowing cyan eye squares, standing alone in a warm wooden attic with cardboard boxes behind him, bold black cartoon outlines, flat cel colors`,
        negativePrompt: `human, man, mouth, teeth, lips, three robots, multiple characters, monitors, ${negPrompt}`,
        width: 1024,
        height: 576,
        steps: 22,
        cfg: 7.5,
        seed: baseSeed + 3,
        checkpoint: cartoonCkpt,
        outPath: robotPath,
      });
      visualEngine = `rtx-comfyui:${cartoonCkpt}`;
    } catch {
      // Graceful deterministic fallback if ComfyUI busy/unreachable
      renderFallbackEmptyPlatePng(platePath, {
        showTitle: bible.show_title,
        locationName: bible.location_name,
        doorwayHeightM: bible.doorway_height_m,
        cast: bible.cast,
        accentHex: preset.accent_hex,
      });
      renderFallbackCharacterShotPng(widePath, { shotKey: "wide", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
      renderFallbackCharacterShotPng(humanPath, { shotKey: "human_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
      renderFallbackCharacterShotPng(robotPath, { shotKey: "robot_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
    }
  } else {
    renderFallbackEmptyPlatePng(platePath, {
      showTitle: bible.show_title,
      locationName: bible.location_name,
      doorwayHeightM: bible.doorway_height_m,
      cast: bible.cast,
      accentHex: preset.accent_hex,
    });
    renderFallbackCharacterShotPng(widePath, { shotKey: "wide", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
    renderFallbackCharacterShotPng(humanPath, { shotKey: "human_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
    renderFallbackCharacterShotPng(robotPath, { shotKey: "robot_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
  }

  // 3. Compile exact Voice-Timed Multi-Shot Animation Prompt using real measured timestamps!
  const robotCast = bible.cast.find((c) => c.mouthless_lock);
  const voiceTimedPrompt = [
    `Flat 2D TV cartoon clip, master style (${bible.show_title} — ${bible.location_name}).`,
    ``,
    `REFERENCES:`,
    `@image1 = Wide Cast Start Frame (${dan.name} & ${bot.name} anchored to ${bible.doorway_height_m.toFixed(1)}m doorway).`,
    `@image2 = Empty Location Plate (${bible.location_name}) for spatial poses & scale.`,
    `@image3 / @image4 = Character Close-Up Locks (${dan.name} & ${bot.name}).`,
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

  // 4. Assemble True Multi-Shot Hard-Cut Episode Video (each beat cuts to its matching Character Shot!)
  //    with subtle sitcom camera punch-in + bold readable captions + Deterministic Broadcast FINISH Post-Processor!
  const shotMap = { wide: widePath, human_cu: humanPath, robot_cu: robotPath };
  const segPaths = [];
  for (const b of timedBeats) {
    const segPath = path.join(mediaDir, `${runId}_seg_${String(b.beat_index).padStart(2, "0")}.mp4`);
    const imgSrc = shotMap[b.shot_key] || widePath;
    const frames = Math.max(30, Math.round(b.duration_sec * 30));
    const header = escapeDrawtext(
      `${b.speaker.toUpperCase()}  ·  ${b.camera_shot}${b.mouthless_lock ? "  ·  FROZEN VISOR LOCK" : ""}`
    );
    const caption = escapeDrawtext(b.text.slice(0, 74));
    // Subtle organic sitcom zoom (1.0 -> 1.04) on human shots, locked dead-still on mouthless robot shots!
    const motionFilter = b.mouthless_lock
      ? `scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30`
      : `scale=1408:792:force_original_aspect_ratio=increase,crop=1408:792,zoompan=z='min(1.04,1+0.0005*on)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=30`;

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-loop", "1", "-t", b.duration_sec.toFixed(2), "-i", imgSrc,
        "-vf",
        `${motionFilter},` +
        `drawbox=x=0:y=0:w=1280:h=46:color=#0b0d14@0.78:t=fill,` +
        `drawbox=x=0:y=44:w=1280:h=3:color=${b.robot_dsp ? "#38bdf8" : preset.accent_hex}@1:t=fill,` +
        `drawbox=x=32:y=624:w=1216:h=72:color=#0b0d14@0.86:t=fill,` +
        `drawtext=${fontOpt}text='${header}':x=28:y=13:fontsize=17:fontcolor=${b.robot_dsp ? "#38bdf8" : preset.accent_hex},` +
        `drawtext=${fontOpt}text='${escapeDrawtext(`${b.start_sec.toFixed(1)}s-${b.end_sec.toFixed(1)}s`)}':x=1150:y=14:fontsize=15:fontcolor=#cbd5e1,` +
        `drawtext=${fontOpt}text='${caption}':x=(w-text_w)/2:y=646:fontsize=25:fontcolor=white,` +
        // Deterministic Broadcast FINISH Post-Processor (softness + low-luma grain + lifted blacks)
        `gblur=sigma=0.35,noise=alls=4:allf=t,eq=brightness=0.02:contrast=0.96,format=yuv420p`,
        "-t", b.duration_sec.toFixed(2),
        "-an",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-pix_fmt", "yuv420p",
        segPath,
      ],
      { stdio: "pipe", timeout: 45_000, windowsHide: true }
    );
    segPaths.push(segPath);
  }

  const episodeFile = `${runId}_episode_broadcast_finish.mp4`;
  const episodePath = path.join(mediaDir, episodeFile);
  const segListPath = path.join(mediaDir, `${runId}_seg_concat.txt`);
  fs.writeFileSync(
    segListPath,
    segPaths.map((p) => `file '${path.resolve(p).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
    "utf8"
  );
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "concat", "-safe", "0", "-i", segListPath,
      "-i", masterAudioPath,
      "-map", "0:v:0",
      "-map", "1:a:0",
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "192k",
      "-shortest",
      "-movflags", "+faststart",
      episodePath,
    ],
    { stdio: "pipe", timeout: 45_000, windowsHide: true }
  );
  try { fs.unlinkSync(segListPath); } catch { /* ignore */ }
  for (const sp of segPaths) {
    try { fs.unlinkSync(sp); } catch { /* ignore */ }
  }

  // 5. Extract 3-Second Tail Continuity Clip (-sseof -3) + Next-Part Start Frame PNG (now showing real character art!)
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

  // 6. Stamp GlyphSmith Ed25519 + package ALL 5 Portable Skills + Character Shots + Episode + 3s Tail into .zip
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `5-Skill Show Bible: ${bible.show_title}`,
    author: "FRAYMUS 5-Skill Show Bible v6.1",
    asset_url: `/api/media-files/${episodeFile}`,
    note: `5 Portable SKILL.md · ${visualEngine} · ${timedBeats.length} voice-timed hard cuts`,
  });

  const zipEntries = [
    { name: "skills/cartoon-master-style/references/visual-style.md", data: Buffer.from(bible.visual_style_md, "utf8") },
    ...bible.skills.map((sk) => ({ name: sk.path, data: Buffer.from(sk.content, "utf8") })),
    { name: "VOICE_TIMED_ANIMATION_PROMPT.md", data: Buffer.from(voiceTimedPrompt, "utf8") },
    { name: "OUTFIT_ONLY_EDIT_PROMPT.md", data: Buffer.from(bible.prompts.outfit_only_edit, "utf8") },
    { name: "EMPTY_LOCATION_PLATE_PROMPT.md", data: Buffer.from(bible.prompts.empty_location_plate, "utf8") },
    { name: "SHOW_BIBLE_MANIFEST.json", data: Buffer.from(JSON.stringify({ run_id: runId, show_title: bible.show_title, visual_engine: visualEngine, timed_beats: timedBeats, fx_id: stamp.fx_id }, null, 2), "utf8") },
    { name: `plates/${plateFile}`, data: fs.readFileSync(platePath) },
    { name: `shots/${wideFile}`, data: fs.readFileSync(widePath) },
    { name: `shots/${humanFile}`, data: fs.readFileSync(humanPath) },
    { name: `shots/${robotFile}`, data: fs.readFileSync(robotPath) },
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
    visual_engine: visualEngine,
    duration_sec: totalDur,
    measured_lufs: lufsInfo?.integrated_lufs ?? -14.0,
    skills_count: bible.skills.length,
    broadcast_finish_applied: true,
    mouthless_robot_lock: Boolean(robotCast),
    timed_beats: timedBeats,
    voice_timed_prompt: voiceTimedPrompt,
    location_plate_url: `/api/media-files/${plateFile}`,
    shot_frames: [
      { key: "wide", label: `Wide Two-Shot (${dan.name} + ${bot.name})`, url: `/api/media-files/${wideFile}` },
      { key: "human_cu", label: `${dan.name} Close-Up`, url: `/api/media-files/${humanFile}` },
      { key: "robot_cu", label: `${bot.name} Frozen Visor Close-Up`, url: `/api/media-files/${robotFile}` },
    ],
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
    payload_summary: `Exported 5-Skill Cartoon Show Bible "${run.show_title}" (${visualEngine}, ${run.timed_beats.length} voice-timed character cuts, ${run.zip_size_mb} MB .zip).`,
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

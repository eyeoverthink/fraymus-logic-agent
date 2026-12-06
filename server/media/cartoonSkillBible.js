// FRAYMUS v9.7.0 — Sovereign 5-Skill Modular Cartoon Show Bible & Voice-Timed Multi-Shot Episode Engine
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's AI Cartoon Show pipeline (ZRUpbbZF0_A + cartoon-show-site.vercel.app):
//   1. 5-Skill Portable Show Bible Pack + Live .agents/skills/cartoon-* Skills (strictly separating STYLE vs FINISH, zero source show names)
//   2. Full 8-Stage / 6-Block Prompt Compiler (REFERENCES Keep/Ignore, 3-View Human, Outfit-Only @image1 Edit, 4-View Robot Rear, Dual-Mode Photo/Text Location Plate, 2-View Prop Sheet, 4-Ref Scene Start Frame, Part 1 -> Part 2 Video Continuity)
//   3. Empty Location Plate + Real RTX SDXL / Offline Cel Character-Populated Scene Shots
//   4. Voice-Timed Hard-Cut Episode Compiler (auto-timestamps directly from async ffprobe'd durations + Mouthless Robot Lock)
//   5. 100% Non-Blocking Async FFmpeg Multi-Shot Hard-Cut Episode MP4 with Broadcast FINISH Post-Processor + 3s Tail + .zip

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ffprobeVideoAsync, measureEbuR128Async, runFfmpegAsync } from "./asyncFfmpeg.js";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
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
  const locationMode = String(opts.location_mode || "photo").toLowerCase() === "text_only" ? "text_only" : "photo";
  const doorwayHeightM = Number(opts.doorway_height_m || 2.0);
  const outfitEditTarget = String(
    opts.outfit_edit ||
      "Retro 1970s bowling league shirt (cream body, teal yoke, red-orange flame sleeve trim, embroidered name on left chest), high-waisted mustard-yellow flared slacks, two-tone bowling shoes, oversized chunky gold wristwatch on his own left wrist"
  ).trim();
  const propName = String(opts.prop_name || "Open Cardboard Box of Old Computer Wires & Cables").trim();
  const propDimensionsCm = String(opts.prop_dimensions_cm || "40 cm wide, 40 cm deep, 45 cm tall").trim();
  const propState = String(
    opts.prop_state ||
      "open and rummaged with all four top flaps angled outward, ribbed conduit hoses and segmented cable loops hanging over the front rim and trailing to chunky metal connector plugs"
  ).trim();
  const forbiddenProp = String(opts.forbidden_prop || "laptop").trim();
  const premise = String(
    opts.premise ||
      "A man searches his attic for an old laptop holding Bitcoin he bought back in 2010 and forgot about. His robot tells him it knows exactly where it is, then explains it sold the laptop months ago to clear out clutter, and it should be somewhere on the other side of the world by now."
  ).trim();
  const characterHasPhoto = opts.character_has_photo !== false;
  const propHasPhoto = opts.prop_has_photo !== false;

  const cast = Array.isArray(opts.cast) && opts.cast.length ? opts.cast : DEFAULT_CARTOON_CAST;
  const lead = cast[0] || DEFAULT_CARTOON_CAST[0];
  const companion = cast[1] || DEFAULT_CARTOON_CAST[1];
  const styleBlock = String(opts.custom_style_block || preset.style_block).trim();
  const finishBlock = String(opts.custom_finish_block || preset.finish_block).trim();
  const dialogueBeats = parseEpisodeDialogueLines(opts.script_text || DEFAULT_EPISODE_SCRIPT, cast);

  const visualStyleMd = `# Visual Style Bible — ${showTitle}\n\n## STYLE (Drawing Treatment — Copy Verbatim)\n${styleBlock}\n\n## FINISH (Broadcast Picture Finish — Copy Verbatim)\n${finishBlock}\n`;

  const skills = [
    {
      skill_id: "cartoon-master-style",
      path: "skills/cartoon-master-style/SKILL.md",
      workspace_skill_path: ".agents/skills/cartoon-master-style/SKILL.md",
      summary: "Master Show Bible separating Drawing Treatment (STYLE) from Broadcast Picture Finish (FINISH) with zero source-show names.",
      content: `---\nname: cartoon-master-style\ndescription: Master 2D cartoon visual style bible for ${showTitle}. Read references/visual-style.md in full before authoring any asset or animation prompt.\n---\n\n# Master Style Rules\n1. Always read \`references/visual-style.md\` completely before preparing any prompt.\n2. Copy both \`STYLE\` and \`FINISH\` blocks VERBATIM — never polish away broadcast softness, pale line halo, low-luminance grain, or lifted blacks.\n3. Identity references (\`@imageN\`) control likeness, anatomy, outfits, proportions, relative heights, and mechanical details; this style guide controls HOW those subjects are drawn.\n4. State both what each \`@imageN\` preserves AND what it must ignore (photo lighting, skin texture, realism, rulers, labels).\n5. Keep generation settings (aspect, 4K stills vs 480p draft video, duration, audio) separate from creative prompts.\n`,
    },
    {
      skill_id: "cartoon-character-sheet",
      path: "skills/cartoon-character-sheet/SKILL.md",
      workspace_skill_path: ".agents/skills/cartoon-character-sheet/SKILL.md",
      summary: "3-view human / 4-view robot (+rear) neutral turnaround sheets on warm light-grey (#D9D6D0) + Outfit-Only @image1 Edit lock.",
      content: `---\nname: cartoon-character-sheet\ndescription: Generate multi-view character turnaround sheets (3-view human, 4-view mechanical with rear) and Outfit-Only edits for ${showTitle}.\n---\n\n# Character Sheet Rules\n- Plain flat warm light-grey background (#D9D6D0) with horizontal head-height guide lines.\n- Humans: Front, three-quarter, and side views. Robots/asymmetric designs: Front, three-quarter, side, and REAR views.\n- Specify real metric height + head heights (e.g. ${lead.name}: ${lead.height_m}m / ${lead.head_heights} head heights; ${companion.name}: ${companion.height_m}m / ${companion.head_heights} head heights).\n- Disambiguate left/right asymmetries using "his own right/left" vs "image-left/right".\n- OUTFIT-ONLY EDIT RULE: Upload locked sheet as @image1; change ONLY clothing while locking head shape, face length, hair height, layout, and scale.\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
    {
      skill_id: "cartoon-location-plate",
      path: "skills/cartoon-location-plate/SKILL.md",
      workspace_skill_path: ".agents/skills/cartoon-location-plate/SKILL.md",
      summary: "Strictly EMPTY dual-mode (photo or text-only) background plates with Open Acting Area, Horizon Line & 2.0m Architectural Doorway scale anchor.",
      content: `---\nname: cartoon-location-plate\ndescription: Generate strictly empty reusable 2D cartoon location plates (photo or text-only) for ${showTitle}.\n---\n\n# Location Plate Rules\n- ALWAYS EMPTY: zero characters, zero people, zero animals, zero readable text or logos.\n- Dual-mode: extract Layout Only from optional @image1 (ignoring realism/texture/labels) OR build from text brief and lock landmarks across camera angles.\n- Define an explicit Open Acting Area (front half of floor) and exact Camera Eye-Level / Horizon Line.\n- Architectural Scale Anchor: include a ${doorwayHeightM.toFixed(1)}m open adult doorway so character heights anchor to architecture, never crouching actors.\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
    {
      skill_id: "cartoon-prop-sheet",
      path: "skills/cartoon-prop-sheet/SKILL.md",
      workspace_skill_path: ".agents/skills/cartoon-prop-sheet/SKILL.md",
      summary: "Front + 3/4 identical-scale 2-view prop sheets on warm light-grey with real cm dimensions, physical state & anti-drift exclusions.",
      content: `---\nname: cartoon-prop-sheet\ndescription: Generate front and 3/4 identical-scale prop sheets for ${showTitle}.\n---\n\n# Prop Sheet Rules\n- Two views (front + 3/4) at identical scale on flat warm light-grey (#D9D6D0).\n- State exact real-world dimensions (${propDimensionsCm}) and physical state (${propState}).\n- Optional @image1 controls design/proportions only (ignore photo lighting, texture, shadows, background).\n- Explicitly ban unintended text, barcodes, logos, or forbidden story objects (e.g. no ${forbiddenProp}).\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
    {
      skill_id: "cartoon-animation-prompt",
      path: "skills/cartoon-animation-prompt/SKILL.md",
      workspace_skill_path: ".agents/skills/cartoon-animation-prompt/SKILL.md",
      summary: "4-reference scene start frames + 2-part timestamped hard-cut video prompts with @audioN voice locks, Mouthless Robot freeze rules & Part 1 -> Part 2 frame chaining.",
      content: `---\nname: cartoon-animation-prompt\ndescription: Compile 4-reference scene stills and 2-part voice-timed multi-shot animation prompts for ${showTitle}.\n---\n\n# Animation Prompt Rules\n- Build a 4-reference Scene Start Frame first (@image1 lead sheet, @image2 companion sheet, @image3 empty location plate, @image4 prop sheet) anchored to the ${doorwayHeightM.toFixed(1)}m doorway.\n- Bind every speaker to a locked voice reference (@audio1, @audio2) unchanged across every clip.\n- Chain Part 2 from a Part 1 close-up frame (@image1) + Part 1 wide (@image2) + identical character sheets (@image3/@image4) & voices.\n- Use timestamped hard cuts (0.0s, 2.7s, 4.6s...) and deliberate silence holds.\n- MOUTHLESS ROBOT LOCK: While a mouthless robot speaks, helmet and eye lights stay frozen (no nod, tilt, bob, or wobble).\n- Draft pass first (17s, 16:9, 480p, audio on) -> review -> upscale 1080p.\n- Always append verbatim STYLE and FINISH blocks from cartoon-master-style.\n`,
    },
  ];

  const masterStyleExtractorPrompt = [
    `Study the attached reference screenshots and describe one coherent, original 2D cartoon sitcom style that combines their visual characteristics for "${showTitle}".`,
    `Give each source equal weight, combine compatible features, and resolve differences into one consistent visual language covering linework, shape language, proportions, silhouettes, faces and expressions, colour relationships, shading, lighting, background perspective, materials, detail density, props, composition, and staging.`,
    `Separately describe the picture finish: intentional broadcast softness, pale line halo, subtle low-luminance grain, and restrained compression in large flat fills — without sharpening or polishing away those imperfections.`,
    `Distinguish drawing treatment (STYLE) from picture finish (FINISH). Identity references will control likeness, outfits, relative heights, and mechanical details; this guide controls how they are drawn.`,
    `Return ONLY the detailed style description with headings, without naming any source shows, studios, or artists.`,
  ].join("\n\n");

  const storyBeatsPrompt = [
    `PREMISE: ${premise}`,
    `TASK: Develop this premise into a tightly paced short animated comedy sketch (~36 seconds, split cleanly into Part 1 and Part 2) with visual comedy, crisp deadpan dialogue, a deliberate silence beat, and a clear payoff.`,
    `CONSTRAINTS: Keep all characters unnamed by role (e.g., "the man", "the robot") so the locked story remains reusable across any cast sheets. Keep the unseen McGuffin (${forbiddenProp}) completely off-screen.`,
    `OUTPUT FORMAT: Start with numbered Story Beats (Part 1 setup + Part 2 payoff), followed by a Shot List specifying camera framing, ordered actions, silence holds, and speaker dialogue lines.`,
  ].join("\n\n");

  const humanCharacterSheetPrompt = [
    `Flat 2D TV cartoon character sheet of ${lead.name}, an original character, in the master style.`,
    characterHasPhoto
      ? `REFERENCES @image1: ${lead.name}'s face photo. Identity only: head shape, hair shape and direction, brows, nose, ears, facial hair size. Ignore photo lighting, skin texture, eye colour, background, and room.`
      : `REFERENCES None (text-only brief — lock every silhouette, facial proportion, hair direction, and clothing invariant below for reuse across all episodes).`,
    `CHARACTER ${lead.name}, ${lead.height_m.toFixed(2)} m tall, about ${lead.head_heights} head heights, ${lead.visual_prompt}. Outfit: ${lead.outfit}. Asymmetries & invariants: ${lead.asymmetry_notes}`,
    `SHEET LAYOUT Front, three-quarter and side views at identical scale, side by side, standing in a neutral pose, arms relaxed, hands empty, deadpan expression. Simple horizontal head-height guide lines behind the figures. Plain flat warm light-grey background (#D9D6D0).`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `EXCLUSIONS No realistic face, no coloured irises, no skin shading or gradients. No enlarged or altered facial hair. No held objects, no text or labels, exactly one figure per view.`,
  ].join("\n\n");

  const outfitOnlyEditPrompt = [
    `Flat 2D TV cartoon character sheet OUTFIT-ONLY EDIT of the exact same cartoon character from @image1 (${lead.name}), in the same flat adult-animated-sitcom style, line weight, colours, and proportions.`,
    `REFERENCES @image1: ${lead.name}'s locked turnaround sheet. Preserve EXACT head shape, face length, hair height and direction, facial hair, big round eyes, build, height (${lead.height_m.toFixed(2)} m / ${lead.head_heights} head heights), 3-view layout (front, three-quarter, side), horizontal head-height guide lines, warm light-grey background, and figure size in frame. Ignore nothing about identity; change ONLY the clothing.`,
    `OUTFIT CHANGE ONLY Replace clothing exclusively with: ${outfitEditTarget}. Do NOT regenerate from a selfie or alter facial proportions.`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `EXCLUSIONS No face drift, no scale shift, no shading gradients, no extra views or characters, no unintended text or logos.`,
  ].join("\n\n");

  const robotCharacterSheetPrompt = [
    `Flat 2D TV cartoon character sheet of ${companion.name}, an original ${companion.species || "robot"}, in the master style.`,
    characterHasPhoto
      ? `REFERENCES @image1: ${companion.name}'s original sheet. Identity only: construction, proportions, parts, colours, markings, antenna sides, back details. Ignore 3D rendering, rust, grime, lighting, ruler, and expression panels.`
      : `REFERENCES None (text-only brief — lock every silhouette, seam line, joint ring, visor rule, and rear detail below).`,
    `CHARACTER ${companion.name}, ${Math.round((companion.height_m || 0.9) * 100)} cm to dome top, about ${companion.head_heights} head heights, ${companion.visual_prompt}. Chassis & finish: ${companion.outfit}. Asymmetries (character-relative): ${companion.asymmetry_notes} Back: collar band, high rectangular vent grille, lower dark service hatch, waist band.`,
    `SHEET LAYOUT Front, three-quarter, side, and REAR views (4 views) at identical scale, side by side, standing in a neutral pose, arms relaxed, hands empty, neutral visor eyes. Simple horizontal head-height guide lines behind the figures. Plain flat warm light-grey background (#D9D6D0).`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `EXCLUSIONS No face, pupils, or mouth on the visor. No mirrored or extra antennae, no rust, grime, or gloss. No held objects, no rulers or text labels, exactly one figure per view.`,
  ].join("\n\n");

  const emptyLocationPlatePrompt = [
    `Flat 2D TV cartoon background plate, empty ${locationName}, in the master style.`,
    locationMode === "photo"
      ? `REFERENCES @image1: ${locationName} photo. Layout only: ceiling slope, beams, shelving, furniture/box placement, floorboards, and light direction. Ignore photo realism, surface texture detail, and readable box or label writing.`
      : `REFERENCES None (text-only set design — lock every landmark, wall colour, furniture position, and lighting direction below so subsequent camera angles match).`,
    `LOCATION ${locationName}, daytime. Camera: master, medium-wide, eye level at standing chest height, facing the back wall. Horizon line locked to mid-shelf / backrest height near frame centre. Architectural scale anchor: open adult doorway (${doorwayHeightM.toFixed(1)} m tall) clearly visible on the end wall. Open acting area: front half of the floor kept completely clear for character staging. Light: soft directional daylight from frame left with one hard shadow tone under shelves and furniture; muted background palette so foreground characters read crisply.`,
    `STRICT EMPTY PLATE RULE Zero characters, zero people, zero animals, zero readable text, numbers, or brand logos.`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `EXCLUSIONS No characters, people, or animals. No faces in framed pictures or drawings. No text, numbers, or logos. No photographic texture or oversaturated orange.`,
  ].join("\n\n");

  const propSheetPrompt = [
    `Flat 2D TV cartoon prop sheet of ${propName}, in the master style.`,
    propHasPhoto
      ? `REFERENCES @image1: ${propName} photo. Design only: overall proportions, open flap/hinge angles, plain flat surfaces. Ignore photo lighting, corrugated/paper texture, shadows, and white background.`
      : `REFERENCES None (text-only prop brief — lock dimensions, colour fills, and silhouette details below across both views).`,
    `PROP ${propName}, real-world size ${propDimensionsCm}. Built from clean flat planes with muted flat midtone fills and at most one hard shadow tone on the shaded side. State: ${propState}.`,
    `SHEET LAYOUT Front view and three-quarter view at identical scale side by side, with identical contents and shape in both views. Plain flat warm light-grey background (#D9D6D0).`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `EXCLUSIONS No text, numbers, logos, tape, or barcodes. No paper/corrugated photographic texture, no gradients or gloss. No ${forbiddenProp} or extraneous objects, exactly one prop per view.`,
  ].join("\n\n");

  const sceneCompositorPrompt = [
    `Flat 2D TV cartoon scene still (video start frame), master style, ${locationName}.`,
    `REFERENCES @image1: ${lead.name}'s locked character sheet (Identity only: face, hair, facial hair, build, outfit, left-wrist accessories). @image2: ${companion.name}'s locked character sheet (Identity only: construction, proportions, markings, antennae, visor eyes; ignore ruler). @image3: empty ${locationName} location plate (Setting, architectural layout, materials, muted palette). @image4: ${propName} prop sheet (Prop design only, exactly one prop).`,
    `SCENE Medium-wide master framing at standing chest height matching @image3 (${locationName}), with the open ${doorwayHeightM.toFixed(1)} m adult doorway visible on frame right as the architectural scale anchor. Both characters occupy one midground floor plane. ${lead.name} stands/kneels frame-left, angled three-quarter toward frame-right, interacting with the @image4 prop (knee-high to ${lead.name}; upright ${lead.name} at ${lead.height_m.toFixed(2)} m nearly reaches the ${doorwayHeightM.toFixed(1)} m doorway top). ${companion.name} stands frame-right a few steps inside the doorway, feet flat, angled three-quarter toward frame-left, hands empty, dome top (${Math.round((companion.height_m || 0.9) * 100)} cm) under half the doorway height — anchored strictly to the doorway rather than ${lead.name}'s crouching posture. Preserve exact character-relative asymmetries (${lead.asymmetry_notes} ${companion.asymmetry_notes}). Foreground figures and prop read slightly cleaner and more saturated than the textured set.`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `EXCLUSIONS No ${forbiddenProp}, no second prop, no unintended text or logos. No mirrored antennae, markings, or wrist accessories. No mouth or white pupils on ${companion.name}'s visor. No extra characters.`,
  ].join("\n\n");

  const splitIdx = Math.max(1, Math.ceil(dialogueBeats.length / 2));
  const part1Beats = dialogueBeats.slice(0, splitIdx);
  const part2Beats = dialogueBeats.slice(splitIdx).length ? dialogueBeats.slice(splitIdx) : dialogueBeats.slice(-1);

  const animationPart1Prompt = [
    `Flat 2D TV cartoon clip (Part 1 — Setup), master style, static ${locationName} wide.`,
    `REFERENCES @image1: starting scene still (keep set, colours, prop, starting hand position). @image2: ${companion.name} height/wide scale anchor. @image3: ${lead.name}'s character sheet. @image4: ${companion.name}'s character sheet. @audio1: ${lead.name}'s voice sample. @audio2: ${companion.name}'s voice sample.`,
    `CAMERA Static wide matching @image1.`,
    `ACTION ${part1Beats
      .map(
        (b, i) =>
          `${i + 1}. ${b.speaker} (${b.audio_ref}) delivers line ${i + 1}${
            b.mouthless_lock ? "; helmet & eye lights stay completely frozen" : "; crisp deadpan sitcom posture"
          }.`
      )
      .join(" ")} Both hold at beat end for Part 2 handoff.`,
    `PERFORMANCE Quick pickups, no fidget. ${companion.name} is a mouthless robot; voice emanates from an internal speaker. While ${companion.name} speaks, helmet and eye lights stay frozen: no nod, tilt, bob, or wobble. At most one small stiff robotic arm gesture per line, then still.`,
    `DIALOGUE ${part1Beats.map((b, i) => `${i + 1}. ${b.speaker} (${b.audio_ref}): "${b.text}"`).join(" ")}`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `MAINTAIN CONSISTENCY ${lead.name} matches @image3 every frame (${lead.asymmetry_notes}). ${companion.name} matches @image4 every frame (${companion.asymmetry_notes}); no mouth, helmet and eye lights still whenever speaking.`,
    `EXCLUSIONS No ${forbiddenProp}, no extra characters, no music, no mouth/helmet/eye motion on ${companion.name} while speaking.`,
  ].join("\n\n");

  let p2Cursor = 0;
  const p2TimedActions = part2Beats.map((b, i) => {
    const ts = p2Cursor.toFixed(1);
    p2Cursor += Math.max(2.2, Math.min(3.4, b.text.split(/\s+/).length * 0.28));
    const shot = i === 0 ? "close-up (@image1)" : i === 1 ? "wide (@image2)" : `medium on ${b.speaker}`;
    return `${i + 1}. ${ts} s, ${shot}: ${b.speaker} delivers line ${i + 1}${
      b.mouthless_lock ? " (helmet frozen)" : " (deadpan reaction)"
    }.`;
  });
  p2TimedActions.push(`${part2Beats.length + 1}. ${p2Cursor.toFixed(1)} s: 1.6 s deadpan silence hold before payoff reaction.`);

  const animationPart2Prompt = [
    `Flat 2D TV cartoon clip (Part 2 — Payoff), master style.`,
    `REFERENCES @image1: start frame (${companion.name} close-up extracted from Part 1). @image2: Part 1 wide (spatial poses & doorway scale). @image3: ${lead.name}'s character sheet. @image4: ${companion.name}'s character sheet. @audio1: ${lead.name}'s voice sample. @audio2: ${companion.name}'s voice sample.`,
    `CAMERA Static shots, hard cuts: close-up as @image1, wide as @image2, medium on ${lead.name}.`,
    `ACTION ${p2TimedActions.join(" ")}`,
    `PERFORMANCE Quick pickups; hold only the silence beat. ${companion.name} is a mouthless robot; voice from an internal speaker. While speaking, helmet and eye lights stay frozen: no nod, tilt, bob, or wobble. At most one small stiff robotic arm gesture, then still.`,
    `DIALOGUE ${part2Beats.map((b, i) => `${i + 1}. ${b.speaker} (${b.audio_ref}): "${b.text}"`).join(" ")}`,
    `STYLE ${styleBlock}`,
    `FINISH ${finishBlock}`,
    `MAINTAIN CONSISTENCY ${lead.name} matches @image3 every frame (${lead.asymmetry_notes}). ${companion.name} matches @image4 every frame (${companion.asymmetry_notes}); no mouth.`,
    `EXCLUSIONS No ${forbiddenProp}, no visor swirl or mouth/helmet motion on ${companion.name} while speaking, no face colour shift on ${lead.name}, no music.`,
  ].join("\n\n");

  const generationSettings = {
    sheets_and_stills: {
      recommended_model: "Nano Banana 2.1 (or local RTX SDXL)",
      aspect_ratio: "16:9",
      resolution: "4K (local fallback 1024x576)",
    },
    video_clips: {
      recommended_model: "Seedance 2.5 Draft (or local FFmpeg Broadcast FINISH)",
      clip_duration_sec: 17,
      aspect_ratio: "16:9",
      draft_resolution: "480p",
      audio_enabled: true,
      upscale_target: "1080p after timing & consistency approval",
    },
    voices: {
      recommended_provider: "Fish Audio / Recorded Voice / Local Edge-TTS",
      bindings: [
        { token: "@audio1", speaker: lead.name, voice: lead.voice },
        { token: "@audio2", speaker: companion.name, voice: companion.voice },
      ],
    },
  };

  return {
    show_title: showTitle,
    preset_id: preset.id,
    preset_name: preset.name,
    location_name: locationName,
    location_mode: locationMode,
    doorway_height_m: doorwayHeightM,
    prop_name: propName,
    prop_dimensions_cm: propDimensionsCm,
    forbidden_prop: forbiddenProp,
    cast,
    style_block: styleBlock,
    finish_block: finishBlock,
    visual_style_md: visualStyleMd,
    skills,
    live_skills_installed: skills.map((s) => s.workspace_skill_path),
    dialogue_beats: dialogueBeats,
    generation_settings: generationSettings,
    prompts: {
      master_style_extractor: masterStyleExtractorPrompt,
      story_beats_prompt: storyBeatsPrompt,
      human_character_sheet: humanCharacterSheetPrompt,
      outfit_only_edit: outfitOnlyEditPrompt,
      robot_character_sheet: robotCharacterSheetPrompt,
      empty_location_plate: emptyLocationPlatePrompt,
      prop_sheet: propSheetPrompt,
      scene_compositor: sceneCompositorPrompt,
      animation_part1: animationPart1Prompt,
      animation_part2: animationPart2Prompt,
    },
  };
}

async function renderFallbackEmptyPlatePng(outPath, { showTitle, locationName, doorwayHeightM, cast, accentHex }) {
  const fontOpt = resolveDrawtextFontOption();
  await runFfmpegAsync(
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
    { timeoutMs: 25_000, label: "cartoon-empty-plate" }
  );
}

async function renderFallbackCharacterShotPng(outPath, { shotKey, locationName, cast, accentHex }) {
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
  await runFfmpegAsync(
    ["-y", "-f", "lavfi", "-i", "color=c=#d9d6d0:s=1280x720:d=0.1", "-vf", boxes.join(","), "-frames:v", "1", outPath],
    { timeoutMs: 25_000, label: `cartoon-shot-${shotKey}` }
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
      await runFfmpegAsync(
        ["-y", "-f", "lavfi", "-i", `sine=frequency=${freq}:sample_rate=44100:duration=${est.toFixed(2)}`, "-af", af, "-c:a", "libmp3lame", "-b:a", "192k", linePath],
        { timeoutMs: 20_000, label: `cartoon-line-offline-${beat.beat_index}` }
      );
    } else {
      const rawLinePath = path.join(mediaDir, `${runId}_raw_line_${beat.beat_index}.mp3`);
      synthesizeNeuralVoiceover({ text: beat.text, voice: beat.voice, outAudioPath: rawLinePath });
      const af = beat.robot_dsp
        ? "highpass=f=300,lowpass=f=3000,acompressor=threshold=-16dB:ratio=4:attack=5:release=80"
        : "highpass=f=85,acompressor=threshold=-18dB:ratio=2.5";
      await runFfmpegAsync(
        ["-y", "-i", rawLinePath, "-af", af, "-c:a", "libmp3lame", "-b:a", "192k", linePath],
        { timeoutMs: 30_000, label: `cartoon-line-dsp-${beat.beat_index}` }
      );
      try { fs.unlinkSync(rawLinePath); } catch { /* ignore */ }
    }

    const p = await ffprobeVideoAsync(linePath);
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
    await runFfmpegAsync(
      ["-y", "-i", linePaths[0], "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-c:a", "libmp3lame", "-b:a", "192k", masterAudioPath],
      { timeoutMs: 30_000, label: "cartoon-audio-loudnorm" }
    );
  } else {
    const concatListPath = path.join(mediaDir, `${runId}_concat.txt`);
    fs.writeFileSync(
      concatListPath,
      linePaths.map((p) => `file '${path.resolve(p).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
      "utf8"
    );
    await runFfmpegAsync(
      ["-y", "-f", "concat", "-safe", "0", "-i", concatListPath, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-c:a", "libmp3lame", "-b:a", "192k", masterAudioPath],
      { timeoutMs: 35_000, label: "cartoon-audio-concat" }
    );
    try { fs.unlinkSync(concatListPath); } catch { /* ignore */ }
  }
  const lufsInfo = await measureEbuR128Async(masterAudioPath);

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
      await renderFallbackEmptyPlatePng(platePath, {
        showTitle: bible.show_title,
        locationName: bible.location_name,
        doorwayHeightM: bible.doorway_height_m,
        cast: bible.cast,
        accentHex: preset.accent_hex,
      });
      await renderFallbackCharacterShotPng(widePath, { shotKey: "wide", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
      await renderFallbackCharacterShotPng(humanPath, { shotKey: "human_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
      await renderFallbackCharacterShotPng(robotPath, { shotKey: "robot_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
    }
  } else {
    await renderFallbackEmptyPlatePng(platePath, {
      showTitle: bible.show_title,
      locationName: bible.location_name,
      doorwayHeightM: bible.doorway_height_m,
      cast: bible.cast,
      accentHex: preset.accent_hex,
    });
    await renderFallbackCharacterShotPng(widePath, { shotKey: "wide", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
    await renderFallbackCharacterShotPng(humanPath, { shotKey: "human_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
    await renderFallbackCharacterShotPng(robotPath, { shotKey: "robot_cu", locationName: bible.location_name, cast: bible.cast, accentHex: preset.accent_hex });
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

    await runFfmpegAsync(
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
      { timeoutMs: 60_000, label: `cartoon-seg-${b.beat_index}` }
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
  await runFfmpegAsync(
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
    { timeoutMs: 60_000, label: "cartoon-episode-mux" }
  );
  try { fs.unlinkSync(segListPath); } catch { /* ignore */ }
  for (const sp of segPaths) {
    try { fs.unlinkSync(sp); } catch { /* ignore */ }
  }

  // 5. Extract 3-Second Tail Continuity Clip (-sseof -3) + Next-Part Start Frame PNG (now showing real character art!)
  const tail3sFile = `${runId}_tail3s_continuity.mp4`;
  const tail3sPath = path.join(mediaDir, tail3sFile);
  await runFfmpegAsync(
    ["-y", "-sseof", "-3", "-i", episodePath, "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-movflags", "+faststart", tail3sPath],
    { timeoutMs: 30_000, label: "cartoon-tail-3s" }
  );

  const nextStartFrameFile = `${runId}_part2_start_frame.png`;
  const nextStartFramePath = path.join(mediaDir, nextStartFrameFile);
  await runFfmpegAsync(
    ["-y", "-sseof", "-0.2", "-i", episodePath, "-frames:v", "1", nextStartFramePath],
    { timeoutMs: 20_000, label: "cartoon-part2-frame" }
  );

  // 6. Stamp GlyphSmith Ed25519 + package ALL 5 Portable Skills + 10 Stage Prompts + Character Shots + Episode + 3s Tail into .zip
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `5-Skill Show Bible: ${bible.show_title}`,
    author: "FRAYMUS 5-Skill Show Bible v9.7",
    asset_url: `/api/media-files/${episodeFile}`,
    note: `5 Portable SKILL.md · ${visualEngine} · ${timedBeats.length} voice-timed hard cuts`,
  });

  const zipEntries = [
    { name: "skills/cartoon-master-style/references/visual-style.md", data: Buffer.from(bible.visual_style_md, "utf8") },
    ...bible.skills.map((sk) => ({ name: sk.path, data: Buffer.from(sk.content, "utf8") })),
    { name: "prompts/01_MASTER_STYLE_EXTRACTOR.md", data: Buffer.from(bible.prompts.master_style_extractor, "utf8") },
    { name: "prompts/02_STORY_BEATS_AND_SHOTS.md", data: Buffer.from(bible.prompts.story_beats_prompt, "utf8") },
    { name: "prompts/03_HUMAN_3VIEW_SHEET.md", data: Buffer.from(bible.prompts.human_character_sheet, "utf8") },
    { name: "prompts/04_OUTFIT_ONLY_EDIT.md", data: Buffer.from(bible.prompts.outfit_only_edit, "utf8") },
    { name: "prompts/05_ROBOT_4VIEW_SHEET.md", data: Buffer.from(bible.prompts.robot_character_sheet, "utf8") },
    { name: "prompts/06_EMPTY_LOCATION_PLATE.md", data: Buffer.from(bible.prompts.empty_location_plate, "utf8") },
    { name: "prompts/07_PROP_2VIEW_SHEET.md", data: Buffer.from(bible.prompts.prop_sheet, "utf8") },
    { name: "prompts/08_4REF_SCENE_START_FRAME.md", data: Buffer.from(bible.prompts.scene_compositor, "utf8") },
    { name: "prompts/09_VIDEO_PART1_SETUP.md", data: Buffer.from(bible.prompts.animation_part1, "utf8") },
    { name: "prompts/10_VIDEO_PART2_PAYOFF.md", data: Buffer.from(bible.prompts.animation_part2, "utf8") },
    { name: "VOICE_TIMED_ANIMATION_PROMPT.md", data: Buffer.from(voiceTimedPrompt, "utf8") },
    { name: "OUTFIT_ONLY_EDIT_PROMPT.md", data: Buffer.from(bible.prompts.outfit_only_edit, "utf8") },
    { name: "EMPTY_LOCATION_PLATE_PROMPT.md", data: Buffer.from(bible.prompts.empty_location_plate, "utf8") },
    {
      name: "SHOW_BIBLE_MANIFEST.json",
      data: Buffer.from(
        JSON.stringify(
          {
            run_id: runId,
            show_title: bible.show_title,
            visual_engine: visualEngine,
            generation_settings: bible.generation_settings,
            timed_beats: timedBeats,
            fx_id: stamp.fx_id,
          },
          null,
          2
        ),
        "utf8"
      ),
    },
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

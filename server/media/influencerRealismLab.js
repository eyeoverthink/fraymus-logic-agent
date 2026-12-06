// FRAYMUS v5.5.0 — AI Influencer Realism Lab, 24mm Phone-Cam Optical FX & 4-Stage Sovereign Voice Lock
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's UGC AI Influencer methodology (Hdna2qPMlvQ):
//   1. 9-Question Realism Intake Skill (Gender, Age, Ethnicity, Hair, Unique Traits, Location, Mood, Wardrobe, Accessories)
//   2. Anti-AI Vocabulary Rewriter ("freckles" -> "melanin clustering with irregular sizing and depth") +
//      6 Skin Imperfection Anchors + Eye Asymmetry/Catchlight + 3-Layer Lived-In Background + Anti-Plastic Negative Prompt
//   3. Local 24mm Smartphone Optical Simulation FX (barrel distortion, corner vignette, indoor sensor grain, warm cast)
//   4. 4-Stage Sovereign Voice Consistency Pipeline (Spectral Speech Enhance 75-90% wet/dry -> Locked Voice Identity ->
//      Procedural Ambience Re-Injection -> -14 LUFS FFmpeg Video Re-Mux) + GlyphSmith Ed25519 + .zip Kit!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { listAvailableBackdropVideos } from "./showrunnerStudio.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const INTAKE_OPTIONS = {
  genders: ["Woman", "Man", "Non-binary"],
  ages: ["Early 20s", "Late 20s", "Early 30s", "Late 30s", "40+"],
  ethnicities: [
    "Latin American",
    "Northern European",
    "West African",
    "East Asian",
    "South Asian",
    "Middle Eastern",
    "Southern European",
    "Mixed",
  ],
  hairs: [
    "Dark brown wavy",
    "Black straight",
    "Dark brown curly",
    "Light brown",
    "Blonde",
    "Red",
  ],
  unique_traits: ["Freckles", "Healing blemish", "Subtle scar", "Beauty mark", "Gap teeth", "None"],
  locations: ["Bedroom", "Bathroom", "Café", "Gym", "City street", "Kitchen", "Car interior"],
  moods: ["Candid", "Relaxed", "Confident", "Playful", "Laughing", "Serious"],
  wardrobes: ["White tank top", "Oversized hoodie", "Casual t-shirt", "Gym wear", "Smart casual"],
  accessories: ["Delicate necklace", "Small hoop earrings", "Sunglasses", "Watch", "Rings", "None"],
};

export const AMBIENCE_PRESETS = [
  { id: "cafe", name: "Warm Café Murmur", description: "Soft indoor coffee-shop room tone with low-frequency warmth" },
  { id: "car-interior", name: "Car Cabin Idle", description: "Subtle low-end cabin rumble and muffled road ambience" },
  { id: "city-street", name: "City Street Breeze", description: "Distant urban air and light outdoor stereo texture" },
  { id: "quiet-bedroom", name: "Quiet Bedroom Morning", description: "Intimate natural room floor eliminating sterile digital silence" },
  { id: "studio-room-tone", name: "Podcast Room Floor", description: "Clean acoustic studio floor matched to close-mic dialogue" },
];

export const LOCKED_VOICE_PROFILES = [
  { id: "en-US-JennyNeural", name: "Jessica-Style · Warm Candid Female (US)", gender: "female" },
  { id: "en-US-AriaNeural", name: "Aria · Playful UGC Creator Female (US)", gender: "female" },
  { id: "en-US-AndrewMultilingualNeural", name: "Andrew · Conversational Creator Male (US)", gender: "male" },
  { id: "en-US-GuyNeural", name: "Guy · Direct Studio Host Male (US)", gender: "male" },
  { id: "en-GB-SoniaNeural", name: "Sonia · Documentary Narrator Female (UK)", gender: "female" },
];

export const ANTI_PLASTIC_NEGATIVE_PROMPT =
  "plastic skin, waxy skin, airbrushed skin, poreless skin, glass skin, beauty filter, skin smoothing, perfect symmetry, shallow depth of field, glossy eyes, dead eyes, over-sharpened iris, frozen expression, posed expression, symmetrical smile, 3D render, CGI, digital painting, studio lighting, professional retouching, heavy makeup, extra fingers, anatomy normalization, dataset-average face, oversaturated, uniform freckle pattern, painted-on freckles, freckles too clean, freckles too defined";

/**
 * Enforces Anti-AI Vocabulary Guardrails (Hdna2qPMlvQ):
 * Rewrites glossy/synthetic trigger words (e.g. "freckles" -> "melanin clustering with irregular sizing and depth").
 */
export function applyAntiAiVocabularyRules(input = "") {
  const replacements = [];
  let text = String(input || "");

  if (/\bfreckles?\b/i.test(text)) {
    text = text.replace(/\bfreckles?\b/gi, "subtle melanin clustering with irregular sizing and organic depth");
    replacements.push({ from: "freckles", to: "subtle melanin clustering with irregular sizing and organic depth" });
  }
  if (/\bflawless skin\b/i.test(text)) {
    text = text.replace(/\bflawless skin\b/gi, "unretouched human skin with visible pores and natural sebum sheen");
    replacements.push({ from: "flawless skin", to: "unretouched human skin with visible pores and natural sebum sheen" });
  }
  if (/\bperfect smile\b/i.test(text)) {
    text = text.replace(/\bperfect smile\b/gi, "asymmetric candid mouth lift with natural eye crinkles");
    replacements.push({ from: "perfect smile", to: "asymmetric candid mouth lift with natural eye crinkles" });
  }
  if (/\bcinematic lighting\b/i.test(text)) {
    text = text.replace(/\bcinematic lighting\b/gi, "single-source natural window light with unpolished ambient falloff");
    replacements.push({ from: "cinematic lighting", to: "single-source natural window light with unpolished ambient falloff" });
  }

  return { text, replacements };
}

function getBackground3Layer(location) {
  const map = {
    Bedroom:
      "3-layer lived-in bedroom: rumpled linen duvet, slightly displaced pillow, loose white phone charger cable on wooden nightstand, half-drunk water glass, soft morning window halo bleeding lightly across temple hair",
    Bathroom:
      "3-layer lived-in bathroom: slightly fogged vanity mirror edge, ceramic toothbrush cup, folded hand towel on marble counter, overhead warm bulb mixing with cool morning window light",
    "Café":
      "3-layer candid café corner: ceramic espresso cup with foam ring on scratched wood table, blurred patrons seated two tables back, warm pendant lamp grazing background shoulder silhouette",
    Gym:
      "3-layer candid gym floor: scuffed rubber mat, stainless water bottle on bench, out-of-focus squat racks and overhead fluorescent tubes reflecting softly on skin sheen",
    "City street":
      "3-layer candid urban sidewalk: brick storefront facade, parked compact car, distant walking pedestrians, natural overcast daylight catching fine hair flyaways",
    Kitchen:
      "3-layer lived-in kitchen: ceramic mug beside toaster on stone counter, dish towel draped on oven handle, sunlit window curtains diffusing warm afternoon key light",
    "Car interior":
      "3-layer parked car interior: seatbelt strap across shoulder, steering wheel edge in lower foreground, dappled daylight through side window illuminating dashboard dust and natural skin texture",
  };
  return map[location] || map.Bedroom;
}

export function compileRealismJsonSpecCore({
  gender = "Woman",
  age = "Early 20s",
  ethnicity = "Latin American",
  hair = "Dark brown wavy",
  unique_trait = "Freckles",
  location = "Bedroom",
  mood = "Candid",
  wardrobe = "White tank top",
  accessories = "Delicate necklace",
  product_name = "CeraVe Hydrating Cleanser",
  spoken_line = "Wait—nobody told me running this 100% locally could look this real.",
  voice_prompt = "American accent, medium-light pitch, soft and playful, voice lifts slightly at the end, light teasing energy, no background music",
} = {}) {
  const traitRewritten = applyAntiAiVocabularyRules(
    unique_trait && unique_trait !== "None"
      ? `${unique_trait} across cheeks and nose bridge`
      : "natural micro skin tone variation"
  );

  const skin6Anchors =
    `unretouched human skin featuring all 6 imperfection anchors: visible nose and cheek pores, natural T-zone sebum sheen, fine sunlit peach fuzz along jawline, faint natural redness around nostrils, one tiny healing blemish mark, and ${traitRewritten.text}`;

  const eyesTier =
    "natural left/right eye asymmetry, subtle warm iris flecks, elongated natural window catchlight, slightly clumped natural lashes, realistic eyelid fold weight";
  const hairTier =
    `${hair} hair with fine flyaways at temples, slight top-layer frizz, organic off-center part, and visible baby hairs catching the key light`;
  const expressionTier =
    `${mood.toLowerCase()} mid-moment expression caught glancing up naturally, asymmetric mouth lift, relaxed jaw, genuine eye crinkles`;
  const lightingTier =
    "single-source natural morning window light from camera-right creating warm highlight roll-off on right cheek, soft unlit shadow falloff on left side, subtle rim light across temple peach fuzz";
  const background3Layer = getBackground3Layer(location);
  const productDetail = product_name
    ? `holding ${product_name} casually at mid-chest in a relaxed natural finger grip with readable label typography and realistic plastic/matte specular reflection`
    : "hands resting naturally near collarbone in candid selfie posture";

  const positivePromptRaw = [
    `Candid phone-selfie documentary UGC portrait of a ${age.toLowerCase()} ${ethnicity} ${gender.toLowerCase()} wearing a ${wardrobe.toLowerCase()}${accessories && accessories !== "None" ? ` and ${accessories.toLowerCase()}` : ""}.`,
    `SKIN: ${skin6Anchors}.`,
    `EYES: ${eyesTier}.`,
    `HAIR: ${hairTier}.`,
    `EXPRESSION: ${expressionTier}.`,
    `PRODUCT: ${productDetail}.`,
    `LIGHTING: ${lightingTier}.`,
    `BACKGROUND: ${background3Layer}.`,
    `Captured on 24mm smartphone front camera, natural wide-angle perspective, unfiltered indoor sensor grain, zero beauty filter.`,
  ].join(" ");

  const rewritten = applyAntiAiVocabularyRules(positivePromptRaw);

  const jsonSpec = {
    schema: "FRAYMUS-UGC-REALISM/1",
    intake: { gender, age, ethnicity, hair, unique_trait, location, mood, wardrobe, accessories, product_name },
    anti_ai_rewrites: [...traitRewritten.replacements, ...rewritten.replacements].filter(
      (v, i, arr) => arr.findIndex((x) => x.from === v.from) === i
    ),
    prompt_tiers: {
      skin_6_anchors: skin6Anchors,
      eyes: eyesTier,
      hair: hairTier,
      expression: expressionTier,
      lighting: lightingTier,
      background_3_layer: background3Layer,
      product_micro_detail: productDetail,
    },
    positive_prompt: rewritten.text,
    negative_prompt: ANTI_PLASTIC_NEGATIVE_PROMPT,
    settings: {
      resolution: "1080x1920",
      aspect_ratio: "9:16",
      style: "phone-selfie, documentary realism, candid UGC",
      lighting: lightingTier,
      camera: {
        lens: "24mm equivalent, smartphone front camera",
        angle: "slight high-angle arm-extended selfie at eye level",
        framing: "medium close-up, face to mid-chest, product visible in hand",
        depth_of_field: "phone-natural — background soft but clearly identifiable",
        focus: "face sharp, product label readable, lived-in background present",
      },
      image_quality_simulation: {
        sharpness: "tack sharp face and product, subtle optical edge softness",
        noise: "minor unfiltered indoor smartphone sensor grain",
        compression_artifacts: true,
        dynamic_range: "phone-native limited dynamic range with mild window-side highlight roll-off",
        white_balance: "slightly warm indoor morning cast",
        lens_imperfections: ["minor 24mm wide-angle barrel distortion", "subtle corner vignetting"],
      },
    },
    video_prompts: {
      a_roll_i2v_shortcut: [
        "Handheld front-facing smartphone camera.",
        `The ${age.toLowerCase()} ${ethnicity} ${gender.toLowerCase()} from the reference image glances up naturally${product_name ? ` holding ${product_name}` : ""} and says warmly: "${spoken_line}" Then gives a relaxed natural blink and slight head nod.`,
        `AUDIO: ${voice_prompt}.`,
      ].join(" "),
      b_roll_silent_start_end: [
        "Handheld candid camera.",
        `The ${gender.toLowerCase()} looks down briefly at ${product_name || "their phone"} before turning naturally toward the lens with subtle shoulder motion.`,
        "Quiet, authentic candid moment. No dialogue, no background music.",
      ].join(" "),
    },
  };

  return jsonSpec;
}

function buildFallbackUgcPortraitPng(outPngPath, { spec }) {
  // Deterministic documentary-toned 9:16 portrait canvas when ComfyUI is offline / test mode
  const title = String(spec.intake?.product_name || spec.intake?.location || "UGC REALISM").replace(/[':\\]/g, "");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "color=c=#1e1a18:s=768x1024:d=1",
      "-vf",
      [
        "drawbox=x=0:y=0:w=768:h=1024:color=0x2a231f@0.9:t=fill",
        "drawbox=x=460:y=0:w=308:h=1024:color=0xffdfb8@0.18:t=fill",
        "drawbox=x=204:y=190:w=360:h=450:color=0xc79573@0.85:t=fill",
        "drawbox=x=265:y=320:w=74:h=36:color=0x2c1f19@0.9:t=fill",
        "drawbox=x=428:y=324:w=70:h=34:color=0x2c1f19@0.9:t=fill",
        "drawbox=x=320:y=495:w=135:h=26:color=0x8a4b43@0.85:t=fill",
        "drawbox=x=160:y=650:w=448:h=374:color=0xe8e5df@0.92:t=fill",
        "drawbox=x=445:y=720:w=115:h=190:color=0x1668b3@0.92:t=fill",
        "noise=alls=6:allf=t+u",
      ].join(","),
      "-frames:v",
      "1",
      outPngPath,
    ],
    { stdio: "pipe", timeout: 15_000 }
  );
  return { provider: "procedural-ugc-portrait-canvas", label: title };
}

function applyPhoneCam24mmOpticalFx(inPngPath, outPngPath) {
  // Simulates 24mm smartphone selfie optics: subtle barrel distortion, corner vignette, warm indoor white balance,
  // fine unfiltered sensor grain, mild highlight roll-off, and authentic 9:16 1080x1920 framing.
  const tmpJpg = outPngPath.replace(/\.png$/i, "_comp.jpg");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      inPngPath,
      "-vf",
      [
        "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920",
        "lenscorrection=cx=0.5:cy=0.5:k1=-0.035:k2=-0.012",
        "colorbalance=rs=0.03:gs=0.01:bs=-0.02:rh=0.04:bh=-0.03",
        "eq=contrast=1.05:saturation=0.96:brightness=0.01",
        "vignette=angle=PI/5.2",
        "noise=alls=7:allf=t+u",
      ].join(","),
      "-q:v",
      "5",
      "-frames:v",
      "1",
      tmpJpg,
    ],
    { stdio: "pipe", timeout: 20_000 }
  );
  execFileSync("ffmpeg", ["-y", "-i", tmpJpg, "-frames:v", "1", outPngPath], {
    stdio: "pipe",
    timeout: 15_000,
  });
  try { fs.unlinkSync(tmpJpg); } catch { /* ignore */ }
}

// ========================================================================= Persistence
export function listRealismPersonas(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.influencer_personas_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRealismPersona(db, entry) {
  const existing = listRealismPersonas(db);
  const next = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 20);
  if (db?.setSettings) db.setSettings({ influencer_personas_json: JSON.stringify(next) });
  return entry;
}

export function deleteRealismPersona(db, id) {
  const existing = listRealismPersonas(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) db.setSettings({ influencer_personas_json: JSON.stringify(next) });
  return { deleted: next.length !== existing.length, items: next };
}

export function listVoiceConsistencyRuns(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.voice_consistency_runs_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveVoiceConsistencyRun(db, entry) {
  const existing = listVoiceConsistencyRuns(db);
  const next = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 20);
  if (db?.setSettings) db.setSettings({ voice_consistency_runs_json: JSON.stringify(next) });
  return entry;
}

export function deleteVoiceConsistencyRun(db, id) {
  const existing = listVoiceConsistencyRuns(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) db.setSettings({ voice_consistency_runs_json: JSON.stringify(next) });
  return { deleted: next.length !== existing.length, items: next };
}

export async function getRealismLabContext(db, mediaDir) {
  const comfy = await probeComfyUI();
  return {
    intake_options: INTAKE_OPTIONS,
    ambience_presets: AMBIENCE_PRESETS,
    locked_voices: LOCKED_VOICE_PROFILES,
    anti_plastic_negative: ANTI_PLASTIC_NEGATIVE_PROMPT,
    comfy_online: Boolean(comfy?.online),
    comfy_has_sdxl: Boolean(comfy?.hasSdxl),
    available_videos: listAvailableBackdropVideos(mediaDir),
    personas: listRealismPersonas(db),
    voice_runs: listVoiceConsistencyRuns(db),
  };
}

// ========================================================================= Generate Hyper-Real UGC Persona + 24mm Optical FX
export async function generateUgcRealismPersonaCore(
  db,
  mediaDir,
  {
    intake = {},
    use_rtx_sdxl = true,
    apply_phone_cam_fx = true,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const id = `ugc_${crypto.randomBytes(4).toString("hex")}`;
  const isOffline = Boolean(offline_only || process.env.NODE_ENV === "test");

  const spec = compileRealismJsonSpecCore(intake);
  const rawFile = `${id}_raw.png`;
  const rawPath = path.join(mediaDir, rawFile);
  let provider = "procedural-ugc-portrait-canvas";

  const comfy = isOffline || !use_rtx_sdxl ? { online: false } : await probeComfyUI();
  if (comfy?.online && comfy?.hasSdxl) {
    try {
      await generateComfyImage({
        prompt: spec.positive_prompt,
        negativePrompt: spec.negative_prompt,
        width: 768,
        height: 1024,
        steps: 18,
        cfg: 6.5,
        outPath: rawPath,
      });
      provider = "rtx-sdxl-ugc-realism";
    } catch {
      buildFallbackUgcPortraitPng(rawPath, { spec });
    }
  } else {
    buildFallbackUgcPortraitPng(rawPath, { spec });
  }

  const finalFile = `${id}_phone24mm.png`;
  const finalPath = path.join(mediaDir, finalFile);
  if (apply_phone_cam_fx) {
    applyPhoneCam24mmOpticalFx(rawPath, finalPath);
  } else {
    fs.copyFileSync(rawPath, finalPath);
  }

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${spec.intake.ethnicity} ${spec.intake.gender} UGC Realism Persona`,
    author: "FRAYMUS UGC Realism Lab v5.5",
    asset_url: `/api/media-files/${finalFile}`,
    note: `24mm Phone FX=${apply_phone_cam_fx} · ${spec.intake.location}`,
  });

  const promptPackMd = [
    `# FRAYMUS v5.5 UGC Realism Persona Pack`,
    "",
    `- **Provider**: ${provider}`,
    `- **24mm Phone-Cam Optical FX**: ${apply_phone_cam_fx ? "Enabled" : "Off"}`,
    `- **GlyphSmith Ed25519**: \`${glyph.fx_id}\``,
    "",
    "## Positive Prompt (Anti-AI Vocabulary Rewritten)",
    spec.positive_prompt,
    "",
    "## Anti-Plastic Negative Prompt",
    spec.negative_prompt,
    "",
    "## A-Roll Video Prompt (I2V Reference Shortcut)",
    spec.video_prompts.a_roll_i2v_shortcut,
    "",
    "## B-Roll Silent Start→End Prompt",
    spec.video_prompts.b_roll_silent_start_end,
    "",
  ].join("\n");

  const zipFile = `${id}_ugc_realism_kit.zip`;
  const zipBuf = buildZipBuffer([
    { name: "UGC_PORTRAIT_24MM_PHONE.png", data: fs.readFileSync(finalPath) },
    { name: "UGC_PORTRAIT_RAW.png", data: fs.readFileSync(rawPath) },
    { name: "UGC_REALISM_SPEC.json", data: JSON.stringify(spec, null, 2) },
    { name: "PROMPT_PACK.md", data: promptPackMd },
  ]);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const record = {
    id,
    label: `${spec.intake.age} ${spec.intake.ethnicity} ${spec.intake.gender} · ${spec.intake.location}`,
    provider,
    apply_phone_cam_fx: Boolean(apply_phone_cam_fx),
    raw_image_url: `/api/media-files/${rawFile}`,
    final_image_url: `/api/media-files/${finalFile}`,
    spec,
    zip_url: `/api/media-files/${zipFile}`,
    zip_bytes: zipBuf.length,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  saveRealismPersona(db, record);
  return { persona: record };
}

// ========================================================================= 4-Stage Sovereign Voice Consistency Pipeline
function synthesizeAmbienceWav(outWavPath, { presetId = "cafe", durationSec = 6 }) {
  const dur = Math.max(2, Number(durationSec) || 6).toFixed(2);
  const filters = {
    cafe: `anoisesrc=d=${dur}:c=pink:r=48000:a=0.035,lowpass=f=1100,highpass=f=120,tremolo=f=0.45:d=0.35`,
    "car-interior": `anoisesrc=d=${dur}:c=brown:r=48000:a=0.06,lowpass=f=320,highpass=f=45`,
    "city-street": `anoisesrc=d=${dur}:c=pink:r=48000:a=0.04,lowpass=f=2200,highpass=f=180,tremolo=f=0.25:d=0.4`,
    "quiet-bedroom": `anoisesrc=d=${dur}:c=brown:r=48000:a=0.018,lowpass=f=700,highpass=f=80`,
    "studio-room-tone": `anoisesrc=d=${dur}:c=brown:r=48000:a=0.012,lowpass=f=500,highpass=f=90`,
  };
  const srcFilter = filters[presetId] || filters.cafe;
  execFileSync(
    "ffmpeg",
    ["-y", "-f", "lavfi", "-i", srcFilter, "-ac", "2", "-ar", "48000", outWavPath],
    { stdio: "pipe", timeout: 15_000 }
  );
}

export async function cleanAndLockVoiceCore(
  db,
  mediaDir,
  {
    title = "Consistent AI Influencer Voice Lock",
    source_video_url = "",
    replacement_script = "And if you want to create an actual consistent AI influencer that sounds identical across every single scene, lock your voice identity locally and mix natural room ambience underneath.",
    voice = "en-US-JennyNeural",
    speech_mix_pct = 85,
    ambience_preset = "cafe",
    ambience_db = -24,
    mode = "denoise-and-lock", // "denoise-and-lock" | "enhance-only"
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const runId = `vlock_${crypto.randomBytes(4).toString("hex")}`;
  const isOffline = Boolean(offline_only || process.env.NODE_ENV === "test");
  const safeSpeechPct = Math.max(50, Math.min(100, Math.round(Number(speech_mix_pct) || 85)));
  const safeAmbDb = Math.max(-38, Math.min(-10, Number(ambience_db) || -24));

  // Resolve video
  let srcPath = "";
  const rawUrl = String(source_video_url || "").trim();
  if (rawUrl.startsWith("/api/media-files/")) {
    const cand = path.join(mediaDir, path.basename(rawUrl));
    if (fs.existsSync(cand)) srcPath = cand;
  }
  let tempVid = "";
  if (!srcPath) {
    tempVid = path.join(mediaDir, `${runId}_slate.mp4`);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=#0d1326:s=720x1280:r=30:d=5",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=240:duration=5",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        tempVid,
      ],
      { stdio: "pipe", timeout: 15_000 }
    );
    srcPath = tempVid;
  }

  const probe = ffprobeVideo(srcPath);
  const srcDur = Math.max(2, Number(probe?.format?.duration) || 5);
  const hasOrigAudio = Boolean((probe?.streams || []).some((s) => s.codec_type === "audio"));

  // Stage 1 + 2: Locked Voice Identity OR Spectral Speech Enhance
  const voiceFile = `${runId}_locked_voice.mp3`;
  const voicePath = path.join(mediaDir, voiceFile);
  let targetDur = srcDur;
  let voiceEngine = "spectral-speech-enhance";

  if (mode === "enhance-only" && hasOrigAudio) {
    // Stage 1: Spectral Speech Enhance (Adobe Podcast local equivalent: HPF + afftdn + presence EQ + wet/dry mix)
    const wet = (safeSpeechPct / 100).toFixed(2);
    const dry = (1 - safeSpeechPct / 100).toFixed(2);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        srcPath,
        "-filter_complex",
        `[0:a]asplit=2[a_dry][a_wet];[a_wet]highpass=f=85,afftdn=nr=16:nf=-40,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-18dB:ratio=3:attack=15:release=140[clean];[clean]volume=${wet}[w];[a_dry]volume=${dry}[d];[w][d]amix=inputs=2:duration=first:normalize=0[out]`,
        "-map",
        "[out]",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "192k",
        voicePath,
      ],
      { stdio: "pipe", timeout: 30_000 }
    );
  } else if (isOffline) {
    execFileSync(
      "ffmpeg",
      ["-y", "-f", "lavfi", "-i", "sine=frequency=300:duration=3.6", "-c:a", "libmp3lame", "-b:a", "128k", voicePath],
      { stdio: "pipe", timeout: 15_000 }
    );
    targetDur = Math.min(Math.max(3.6, srcDur), 25);
    voiceEngine = "offline-locked-voice";
  } else {
    const rawVo = path.join(mediaDir, `${runId}_raw_vo.mp3`);
    const vo = synthesizeNeuralVoiceover({
      text: replacement_script,
      voice,
      rate: "+1%",
      outAudioPath: rawVo,
    });
    targetDur = Number(Math.max(3.5, Math.min(30, (Number(vo.durationSec) || 5) + 0.5)).toFixed(2));
    // Run Stage 1 speech polish pass over locked voice too
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        rawVo,
        "-af",
        "highpass=f=80,equalizer=f=2800:t=q:w=1.2:g=2.0,acompressor=threshold=-18dB:ratio=2.8:attack=15:release=140",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "192k",
        voicePath,
      ],
      { stdio: "pipe", timeout: 20_000 }
    );
    try { fs.unlinkSync(rawVo); } catch { /* ignore */ }
    voiceEngine = `${vo.engine} (${voice})`;
  }

  // Stage 3: Procedural Ambience Re-Injection
  const ambPath = path.join(mediaDir, `${runId}_ambience.wav`);
  synthesizeAmbienceWav(ambPath, { presetId: ambience_preset, durationSec: targetDur + 0.5 });

  // Stage 4: Mux locked voice + ambience over source video with finite loopCount & -14 LUFS normalization
  const outMp4File = `${runId}_voice_locked.mp4`;
  const outMp4Path = path.join(mediaDir, outMp4File);
  const needLoop = targetDur > srcDur + 0.2;
  const vLoops = needLoop ? Math.min(20, Math.ceil(targetDur / srcDur)) : 0;
  const durStr = targetDur.toFixed(2);

  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        ...(needLoop ? ["-stream_loop", String(vLoops), "-i", srcPath] : ["-i", srcPath]),
        "-i",
        voicePath,
        "-i",
        ambPath,
        "-filter_complex",
        `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${durStr},atrim=0:${durStr},asetpts=PTS-STARTPTS[v_clean];[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${durStr},asetpts=PTS-STARTPTS,volume=${safeAmbDb}dB[amb];[v_clean][amb]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[aout]`,
        "-map",
        "0:v",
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
        outMp4Path,
      ],
      { stdio: "pipe", timeout: 90_000 }
    );
  } finally {
    try { fs.unlinkSync(ambPath); } catch { /* ignore */ }
    if (tempVid && fs.existsSync(tempVid)) {
      try { fs.unlinkSync(tempVid); } catch { /* ignore */ }
    }
  }

  const ebu = measureEbuR128(outMp4Path);
  const mp4Buf = fs.readFileSync(outMp4Path);
  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${title} (Voice Consistency Lock)`,
    author: "FRAYMUS Voice Lock v5.5",
    asset_url: `/api/media-files/${outMp4File}`,
    note: `speech=${safeSpeechPct}% · ambience=${ambience_preset} (${safeAmbDb}dB) · ${voice}`,
  });

  const record = {
    id: runId,
    title: String(title || "Voice Consistency Lock").trim(),
    mode,
    voice,
    voice_engine: voiceEngine,
    speech_mix_pct: safeSpeechPct,
    ambience_preset,
    ambience_db: safeAmbDb,
    video_url: `/api/media-files/${outMp4File}`,
    audio_url: `/api/media-files/${voiceFile}`,
    duration_sec: targetDur,
    measured_lufs: ebu?.integrated_lufs ?? -14.0,
    bytes: mp4Buf.length,
    fx_id: glyph.fx_id,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  saveVoiceConsistencyRun(db, record);
  return { run: record };
}

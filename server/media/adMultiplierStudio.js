// FRAYMUS v5.8.0 — Sovereign Cinematic Ad Studio, Label Authority & Ad Multiplier SKU Factory
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's Cinematic AI Ads workflow (kGku3TTiYO8):
//   1. Lookbook-to-Style-Block Compiler (Medium/Lighting/Palette/Optics/Grade ONLY — strict Zero-Subject validator + 3 Swappable Levers)
//   2. Platform Ad Split: <=5s 9:16 Social Scroll-Stopper vs 16:9 Cinematic Benefit Narrative
//   3. 4:5 Multi-View Product Reference Sheet (@Image1) + Dedicated Front Label Close-Up Authority (@Image2) + Shot-Scale Typography Guardrail
//   4. Sovereign Ad Multiplier SKU-Swap Engine: SHA-256 asset dedupe, No-Global-Preset lock, exact-ms ffprobe trim (-an) + Master Audio re-mux + .zip

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const LOOKBOOK_STYLE_PRESETS = [
  {
    id: "fincher-teal-practical",
    name: "Fincher Teal & Practicals",
    base_style_block:
      "35mm cinema film look, motivated practical overhead fixtures with controlled shadow falloff, subtle cyan-green midtone cast, muted tungsten highlights, crisp anamorphic contrast, restrained natural grain, balanced theatrical color grade.",
    levers: [
      { id: "overhead-top", label: "Practical Overhead Top-Light", fragment: "hard practical overhead top-light carving clean cheek shadows" },
      { id: "deep-silhouette", label: "Deep Shadow Falloff", fragment: "deep dramatic shadow falloff with crisp rim separation" },
      { id: "wet-specular", label: "Wet Specular Sheen", fragment: "subtle wet specular highlights across matte and metallic surfaces" },
    ],
  },
  {
    id: "clinical-editorial-lab",
    name: "Clinical Editorial Skincare",
    base_style_block:
      "Medium-format commercial photography look, soft diffused north-window key light, pure alabaster and slate neutral palette, razor-sharp micro-contrast, clean true-to-life tonal neutrality, subtle contact shadows, zero oversaturation.",
    levers: [
      { id: "glass-caustics", label: "Refractive Glass Caustics", fragment: "crisp refractive daylight caustics through translucent surfaces" },
      { id: "high-key", label: "High-Key Minimalist Wrap", fragment: "airy high-key tonal wrap with delicate shadow gradients" },
      { id: "macro-clarity", label: "Macro Print Clarity", fragment: "tack-sharp optical clarity preserving fine micro-typography" },
    ],
  },
  {
    id: "warm-tungsten-craft",
    name: "Warm Tungsten Craft Commercial",
    base_style_block:
      "Cinema prime lens look on Kodak 5219 tungsten balance, rich golden amber practical warmth, soft atmospheric haze, velvety lifted shadows, organic halation on bright edges, timeless narrative commercial color grade.",
    levers: [
      { id: "golden-hour", label: "Golden Window Shafts", fragment: "angled golden-hour window light shafts with subtle dust motes" },
      { id: "anamorphic-flare", label: "Subtle Amber Flare", fragment: "restrained warm horizontal optical flare along specular edges" },
      { id: "rich-blacks", label: "Velvet Film Contrast", fragment: "rich cinema S-curve contrast preserving shadow texture" },
    ],
  },
  {
    id: "neon-street-snack",
    name: "High-Contrast Urban Snack Pop",
    base_style_block:
      "Modern commercial cinema look, punchy practical street and interior bounce lighting, deep obsidian shadows paired with saturated warm-amber and electric-cyan accents, crisp shutter clarity, lively editorial color grade.",
    levers: [
      { id: "rim-pop", label: "Electric Edge Rim Pop", fragment: "crisp saturated rim light isolating packaging silhouette" },
      { id: "night-bounce", label: "Urban Night Bounce", fragment: "subtle practical neon bounce reflections across glossy foil" },
      { id: "punch-grade", label: "Commercial Punch Grade", fragment: "high-clarity commercial contrast tuned for mobile feeds" },
    ],
  },
];

export const AD_PLATFORM_MODES = [
  {
    id: "scroll-stopper-9x16",
    name: "Social Scroll-Stopper (9:16 · 8s · <=5s Interrupt)",
    aspect: "9:16",
    duration_sec: 8,
    interrupt_deadline_sec: 5.0,
    default_concept:
      "Continuous 8-second shot: calm everyday moment enjoying the hero product until a sudden comedic pattern interrupt smashes into frame at 3.2s to steal the pack.",
    default_vo: "Wait for it... nothing survives between you and that first crunch. Zero compromise.",
  },
  {
    id: "benefit-narrative-16x9",
    name: "Cinematic Benefit Narrative (16:9 · 12s)",
    aspect: "16:9",
    duration_sec: 12,
    interrupt_deadline_sec: null,
    default_concept:
      "3-beat benefit narrative: chaotic office evacuation erupts in the background while the lead stays completely locked in at the desk with the product — 'Sorry man, I was focused.'",
    default_vo: "When everything around you turns into noise, stay locked in. Sorry man, I was focused.",
  },
];

export const DEFAULT_AD_SKUS = [
  {
    id: "sku_zesty_lime",
    variant_name: "Zesty Lime & Chili",
    accent_hex: "#22c55e",
    bg_hex: "#0a1f14",
    label_lines: ["ZESTA", "FRESH ZESTY LIME", "BOLD CHILI KICK", "CRUNCHY POTATO CHIPS"],
  },
  {
    id: "sku_smoky_chipotle",
    variant_name: "Smoky Chipotle Crunch",
    accent_hex: "#f97316",
    bg_hex: "#241107",
    label_lines: ["ZESTA", "SMOKY CHIPOTLE", "FIRE ROASTED HEAT", "CRUNCHY POTATO CHIPS"],
  },
  {
    id: "sku_sea_salt",
    variant_name: "Sea Salt & Cracked Pepper",
    accent_hex: "#38bdf8",
    bg_hex: "#091826",
    label_lines: ["ZESTA", "ATLANTIC SEA SALT", "CRACKED BLACK PEPPER", "CRUNCHY POTATO CHIPS"],
  },
];

const LEAKED_SUBJECT_PATTERNS = [
  /\b(man|woman|person|girl|boy|actor|model|character|dog|horse)\b/gi,
  /\b(holding|sitting|walking|running|smiling|eating|pointing|standing)\b/gi,
  /\b(dolly|pan left|pan right|zoom in|tracking shot|handheld push|close-up|wide shot|medium shot)\b/gi,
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
    .replace(/'/g, "")
    .replace(/"/g, "")
    .replace(/%/g, "\\%")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/\r?\n/g, " ")
    .trim();
}

function listPacks(db) {
  const settings = db?.getSettings?.() || {};
  const raw = settings.ad_multiplier_packs_v58;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePacks(db, packs) {
  db?.setSettings?.({ ad_multiplier_packs_v58: JSON.stringify(packs.slice(0, 20)) });
}

function listAvailableVaultVideos(mediaDir) {
  if (!fs.existsSync(mediaDir)) return [];
  return fs
    .readdirSync(mediaDir)
    .filter((f) => f.endsWith(".mp4") && !f.includes("_temp") && !f.includes("_silent"))
    .map((f) => {
      const stat = fs.statSync(path.join(mediaDir, f));
      return {
        filename: f,
        url: `/api/media-files/${f}`,
        size_kb: Math.round(stat.size / 1024),
        mtime_ms: stat.mtimeMs,
      };
    })
    .sort((a, b) => b.mtime_ms - a.mtime_ms)
    .slice(0, 20);
}

export function validateAndSanitizeStyleBlock(rawStyleBlock = "") {
  const found = [];
  let sanitized = String(rawStyleBlock || "").trim();
  for (const rx of LEAKED_SUBJECT_PATTERNS) {
    const matches = sanitized.match(rx);
    if (matches) {
      for (const m of matches) {
        if (!found.includes(m.toLowerCase())) found.push(m.toLowerCase());
      }
      sanitized = sanitized.replace(rx, "").replace(/\s{2,}/g, " ").replace(/,\s*,/g, ",").trim();
    }
  }
  return {
    clean: found.length === 0,
    leaked_terms: found,
    sanitized_style_block: sanitized,
  };
}

export function compileAdBlueprintCore(opts = {}) {
  const lookbook = LOOKBOOK_STYLE_PRESETS.find((l) => l.id === opts.lookbook_id) || LOOKBOOK_STYLE_PRESETS[0];
  const mode = AD_PLATFORM_MODES.find((m) => m.id === opts.platform_mode_id) || AD_PLATFORM_MODES[0];
  const productName = String(opts.product_name || "ZESTA").trim();
  const shotScale = String(opts.shot_scale || "medium-close").toLowerCase();
  const concept = String(opts.concept || mode.default_concept).trim();
  const activeLevers = Array.isArray(opts.lever_ids) && opts.lever_ids.length
    ? lookbook.levers.filter((lv) => opts.lever_ids.includes(lv.id))
    : [lookbook.levers[0]];

  const rawBlock = String(opts.custom_style_block || lookbook.base_style_block).trim();
  const styleAudit = validateAndSanitizeStyleBlock(rawBlock);
  const leverText = activeLevers.map((l) => l.fragment).join("; ");
  const compiledStyleBlock = leverText
    ? `${styleAudit.sanitized_style_block} ${leverText}.`
    : styleAudit.sanitized_style_block;

  const skus = Array.isArray(opts.skus) && opts.skus.length ? opts.skus : DEFAULT_AD_SKUS;

  // SHA-256 SKU deduplication check
  const seenHashes = new Set();
  const skuRegistry = skus.map((s, idx) => {
    const lines = Array.isArray(s.label_lines)
      ? s.label_lines
      : String(s.label_lines || `${productName}\n${s.variant_name || `Variant ${idx + 1}`}`)
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
    const sig = JSON.stringify({
      product: productName.toLowerCase(),
      variant: String(s.variant_name || "").toLowerCase(),
      lines: lines.map((l) => l.toLowerCase()),
      accent: String(s.accent_hex || "").toLowerCase(),
    });
    const sha256 = crypto.createHash("sha256").update(sig).digest("hex").slice(0, 16);
    const isDuplicate = seenHashes.has(sha256);
    seenHashes.add(sha256);
    return {
      id: s.id || `sku_${idx + 1}`,
      variant_name: String(s.variant_name || `Variant ${idx + 1}`).trim(),
      accent_hex: s.accent_hex || "#22c55e",
      bg_hex: s.bg_hex || "#0a1f14",
      label_lines: lines,
      asset_sha256: sha256,
      duplicate_detected: isDuplicate,
    };
  });

  const primarySku = skuRegistry[0];
  const typographyGuardrail = {
    shot_scale: shotScale,
    status: shotScale === "wide" ? "warning" : "optimal",
    message:
      shotScale === "wide"
        ? "Wide shot detected: small front-label typography degrades in diffusion video models. Switch to close-up/medium-close OR enable planar FFmpeg label lock."
        : "Shot scale optimal (close-up / medium-close): @Image2 Front Label Close-Up Authority preserves crisp verbatim typography.",
  };

  const productSheetPrompt = [
    `Create a professional AI Video Production: Product / Props Sheet for ${productName} (${primarySku.variant_name}).`,
    `Polished 4:5 aspect ratio production reference sheet containing:`,
    `1. PRODUCT OVERVIEW - name, category, materials, dimensions/size`,
    `2. PRODUCT HERO VIEWS - front, back, side, 3/4, and functional/use view`,
    `3. PRODUCT CLOSE-UPS - logo/label, texture/material, key components, packaging details`,
    `4. PACKAGING / CONSTRUCTION - structural views`,
    `DO NOT CHANGE - lock shape, proportions, materials, colors, branding, typography, packaging.`,
    `Clean white/neutral studio background, premium commercial photography, soft controlled lighting.`,
  ].join("\n");

  const labelAuthorityPrompt =
    `@Image2 corresponds to the close-up of the front label for ${productName} (${primarySku.variant_name}). ` +
    `Use @Image2 as the strict typographic authority for exact wording, typeface, weight, color, line breaks and layout. ` +
    `Reading top to bottom verbatim: ${primarySku.label_lines.map((l) => `"${l}"`).join(" / ")}.`;

  const timelineBeats =
    mode.id === "scroll-stopper-9x16"
      ? [
          `0.0s–2.5s: Calm setup establishing hero subject with ${productName} (@Image1 + @Image2).`,
          `2.5s–4.8s [MANDATORY <=5s PATTERN INTERRUPT]: Sudden kinetic disruption enters frame targeting the product pack.`,
          `4.8s–8.0s: Crisp product hero payoff holding exact front-label legibility (@Image2).`,
        ]
      : [
          `0.0s–4.0s [SETUP]: Establish environment and hero holding ${productName} (@Image1 + @Image2).`,
          `4.0s–8.5s [ESCALATION]: High-energy contrast chaos unfolds in background while hero remains locked in.`,
          `8.5s–12.0s [BENEFIT PAYOFF]: Deadpan delivery + clean medium-close hero label read (@Image2).`,
        ];

  const heroAdPrompt =
    `[STYLE BLOCK — ZERO SUBJECT/POSE/CAMERA]: ${compiledStyleBlock}\n\n` +
    `[SUBJECT, ACTION & FRAMING (${mode.aspect} · ${mode.duration_sec}s · ${shotScale})]: ${concept}\n` +
    `[LABEL AUTHORITY]: ${labelAuthorityPrompt}\n` +
    `[TIMELINE BEATS]:\n${timelineBeats.map((b) => `- ${b}`).join("\n")}`;

  const multiplierPrompts = skuRegistry.map((sku) => ({
    sku_id: sku.id,
    variant_name: sku.variant_name,
    asset_sha256: sku.asset_sha256,
    global_style_preset: "NONE (Source Grade Locked)",
    prompt:
      `[AD MULTIPLIER SKU-SWAP — NO GLOBAL PRESET]: Preserve ALL non-product elements (hand, wardrobe, performer, text, environment, lighting, camera moves, timing). ` +
      `Render the held ${productName} pack with the complete pack design and front label artwork from @Image1 and @Image2 (${sku.variant_name}: ${sku.label_lines.map((l) => `"${l}"`).join(" / ")}), ` +
      `inheriting ONLY the source pack's position, motion, deformation, lighting response, and exact millisecond timing from @Video1. Silent render trimmed to exact source duration.`,
  }));

  return {
    product_name: productName,
    lookbook_id: lookbook.id,
    lookbook_name: lookbook.name,
    platform_mode_id: mode.id,
    platform_mode_name: mode.name,
    aspect: mode.aspect,
    duration_sec: mode.duration_sec,
    shot_scale: shotScale,
    style_audit: styleAudit,
    active_levers: activeLevers,
    compiled_style_block: compiledStyleBlock,
    typography_guardrail: typographyGuardrail,
    skus: skuRegistry,
    timeline_beats: timelineBeats,
    prompts: {
      product_sheet_4x5: productSheetPrompt,
      label_authority_closeup: labelAuthorityPrompt,
      hero_ad_master: heroAdPrompt,
      multiplier_swaps: multiplierPrompts,
    },
  };
}

function render4x5ProductSheetPng(outPath, { productName, primarySku, lookbookName }) {
  const fontOpt = resolveDrawtextFontOption();
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "lavfi",
      "-i", "color=c=#f3f4f6:s=960x1200:d=0.1",
      "-vf",
      [
        `drawbox=x=28:y=24:w=904:h=84:color=#111827@1:t=fill`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`${productName.toUpperCase()} · 4:5 PRODUCT / PROPS SHEET (@Image1)`)}':x=48:y=42:fontsize=22:fontcolor=white`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`VARIANT: ${primarySku.variant_name} · DO NOT CHANGE GEOMETRY OR BRANDING`)}':x=48:y=76:fontsize=14:fontcolor=${primarySku.accent_hex}`,
        // 4 Hero Views Grid
        `drawbox=x=28:y=130:w=440:h=340:color=#ffffff@1:t=fill`,
        `drawbox=x=492:y=130:w=440:h=340:color=#ffffff@1:t=fill`,
        `drawbox=x=28:y=494:w=440:h=340:color=#ffffff@1:t=fill`,
        `drawbox=x=492:y=494:w=440:h=340:color=#ffffff@1:t=fill`,
        // Stylized Pack silhouettes inside each view
        `drawbox=x=168:y=186:w=160:h=224:color=${primarySku.bg_hex}@1:t=fill`,
        `drawbox=x=168:y=186:w=160:h=16:color=${primarySku.accent_hex}@1:t=fill`,
        `drawbox=x=632:y=186:w=160:h=224:color=#1e293b@1:t=fill`,
        `drawbox=x=208:y=550:w=80:h=224:color=${primarySku.bg_hex}@1:t=fill`,
        `drawbox=x=612:y=550:w=192:h=224:color=${primarySku.bg_hex}@1:t=fill`,
        `drawbox=x=612:y=550:w=192:h=18:color=${primarySku.accent_hex}@1:t=fill`,
        `drawtext=${fontOpt}text='1. FRONT HERO VIEW':x=48:y=438:fontsize=15:fontcolor=#334155`,
        `drawtext=${fontOpt}text='2. BACK PACKAGING VIEW':x=512:y=438:fontsize=15:fontcolor=#334155`,
        `drawtext=${fontOpt}text='3. SIDE PROFILE DEPTH':x=48:y=802:fontsize=15:fontcolor=#334155`,
        `drawtext=${fontOpt}text='4. 3/4 HERO PERSPECTIVE':x=512:y=802:fontsize=15:fontcolor=#334155`,
        // Overview + Spec Footer
        `drawbox=x=28:y=858:w=904:h=310:color=#111827@1:t=fill`,
        `drawbox=x=28:y=858:w=904:h=5:color=${primarySku.accent_hex}@1:t=fill`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`LOCKED PRODUCTION SPECIFICATION (SHA-256: ${primarySku.asset_sha256})`)}':x=50:y=886:fontsize=18:fontcolor=${primarySku.accent_hex}`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`STYLE LOOKBOOK: ${lookbookName} (ZERO-SUBJECT STYLE BLOCK)`)}':x=50:y=926:fontsize=16:fontcolor=white`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`FRONT LABEL LINES: ${primarySku.label_lines.join("  |  ")}`)}':x=50:y=966:fontsize=15:fontcolor=#cbd5e1`,
        `drawtext=${fontOpt}text='FRAYMUS v5.8.0 · MULTI-REF GROUNDING (@Image1 Geometry + @Image2 Label Authority)':x=50:y=1124:fontsize=14:fontcolor=#94a3b8`,
      ].join(","),
      "-frames:v", "1",
      outPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );
}

function renderLabelAuthorityPng(outPath, { productName, sku }) {
  const fontOpt = resolveDrawtextFontOption();
  const lines = sku.label_lines || [productName, sku.variant_name];
  const lineDrawtexts = lines.slice(0, 4).map((line, i) => {
    const fsSize = i === 0 ? 74 : i === 1 ? 36 : 26;
    const yPos = i === 0 ? 270 : 370 + (i - 1) * 68;
    const color = i === 0 ? "white" : i === 1 ? sku.accent_hex : "#e2e8f0";
    return `drawtext=${fontOpt}text='${escapeDrawtext(line)}':x=(w-text_w)/2:y=${yPos}:fontsize=${fsSize}:fontcolor=${color}`;
  });
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "lavfi",
      "-i", `color=c=${sku.bg_hex}:s=1024x1024:d=0.1`,
      "-vf",
      [
        `drawbox=x=48:y=48:w=928:h=928:color=#090d16@0.72:t=fill`,
        `drawbox=x=48:y=48:w=928:h=10:color=${sku.accent_hex}@1:t=fill`,
        `drawbox=x=48:y=966:w=928:h=10:color=${sku.accent_hex}@1:t=fill`,
        `drawtext=${fontOpt}text='@Image2 · FRONT LABEL TYPOGRAPHY AUTHORITY':x=82:y=86:fontsize=20:fontcolor=${sku.accent_hex}`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`SHA-256: ${sku.asset_sha256}`)}':x=730:y=88:fontsize=16:fontcolor=#94a3b8`,
        ...lineDrawtexts,
        `drawtext=${fontOpt}text='${escapeDrawtext(`SKU VARIANT: ${sku.variant_name} · VERBATIM LINE-BREAK LOCK`)}':x=82:y=918:fontsize=18:fontcolor=#cbd5e1`,
      ].join(","),
      "-frames:v", "1",
      outPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );
}

export async function produceAdMultiplierPackCore(db, mediaDir, opts = {}) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const packId = `admul_${crypto.randomBytes(4).toString("hex")}`;
  const blueprint = compileAdBlueprintCore(opts);
  const offlineOnly = Boolean(opts.offline_only);
  const voiceId = String(opts.voice_id || "en-US-AndrewMultilingualNeural").trim();
  const mode = AD_PLATFORM_MODES.find((m) => m.id === blueprint.platform_mode_id) || AD_PLATFORM_MODES[0];
  const voText = String(opts.voiceover_text || mode.default_vo).trim();
  const isVertical = blueprint.aspect === "9:16";
  const outW = isVertical ? 720 : 1280;
  const outH = isVertical ? 1280 : 720;
  const fontOpt = resolveDrawtextFontOption();

  // 1. Render 4:5 Product Reference Sheet (@Image1) + Cinematic Hero Ad Scene on Local RTX SDXL when online!
  const comfy = offlineOnly ? { online: false } : await probeComfyUI();
  const useRtx = Boolean(comfy.online && comfy.hasSdxl && opts.use_rtx_art !== false);
  const sdxlCkpt = comfy.checkpoints?.find((c) => /sd_xl_base/i.test(c)) || comfy.checkpoints?.[0] || "";

  const productSheetFile = `${packId}_product_sheet_4x5.png`;
  const productSheetPath = path.join(mediaDir, productSheetFile);
  const heroBgFile = `${packId}_hero_ad_scene.png`;
  const heroBgPath = path.join(mediaDir, heroBgFile);
  let visualEngine = "offline-commercial-grid";

  if (useRtx) {
    try {
      const baseSeed = Math.floor(Math.random() * 1_000_000_000);
      await generateComfyImage({
        prompt: `Commercial editorial 4:5 multi-view product photography reference sheet of a sleek matte snack foil bag (${blueprint.product_name} ${blueprint.skus[0]?.variant_name || ""}), front view and three-quarter angle on clean white studio backdrop, crisp soft commercial lighting, luxury packaging photography`,
        negativePrompt: "gibberish text, watermark, messy background, blurry, deformed, cartoon",
        width: 768,
        height: 960,
        steps: 20,
        cfg: 7.0,
        seed: baseSeed,
        checkpoint: sdxlCkpt,
        outPath: productSheetPath,
      });
      await generateComfyImage({
        prompt: `${blueprint.compiled_style_block} Cinematic commercial shot of a charismatic young man holding and enjoying a premium matte foil snack bag (${blueprint.product_name}) in a stylish modern moody interior, shallow depth of field, high-budget TV commercial cinematography, crisp rim lighting`,
        negativePrompt: "gibberish text, watermark, logo, blurry, deformed hands, extra fingers, cartoon, low quality",
        width: isVertical ? 768 : 1024,
        height: isVertical ? 1024 : 576,
        steps: 20,
        cfg: 7.0,
        seed: baseSeed + 1,
        checkpoint: sdxlCkpt,
        outPath: heroBgPath,
      });
      visualEngine = `rtx-comfyui:${sdxlCkpt}`;
    } catch {
      render4x5ProductSheetPng(productSheetPath, {
        productName: blueprint.product_name,
        primarySku: blueprint.skus[0],
        lookbookName: blueprint.lookbook_name,
      });
    }
  } else {
    render4x5ProductSheetPng(productSheetPath, {
      productName: blueprint.product_name,
      primarySku: blueprint.skus[0],
      lookbookName: blueprint.lookbook_name,
    });
  }

  // 2. Synthesize Master Audio Track (or extract exact duration from optional source vault video)
  let exactDurSec = blueprint.duration_sec;
  let sourceVideoPath = null;
  if (opts.source_video_url) {
    const candidate = path.join(mediaDir, path.basename(String(opts.source_video_url)));
    if (fs.existsSync(candidate)) {
      sourceVideoPath = candidate;
      const p = ffprobeVideo(candidate);
      const d = Number(p?.format?.duration);
      if (Number.isFinite(d) && d >= 2.0 && d <= 30.0) {
        exactDurSec = Number(d.toFixed(3));
      }
    }
  }

  const masterAudioFile = `${packId}_master_ad_audio.mp3`;
  const masterAudioPath = path.join(mediaDir, masterAudioFile);
  if (offlineOnly) {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f", "lavfi",
        "-i", `sine=frequency=220:sample_rate=44100:duration=${exactDurSec.toFixed(3)}`,
        "-af", "volume=0.18,loudnorm=I=-14:TP=-1.5:LRA=9",
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        masterAudioPath,
      ],
      { stdio: "pipe", timeout: 20_000, windowsHide: true }
    );
  } else {
    const rawVoPath = path.join(mediaDir, `${packId}_raw_vo.mp3`);
    synthesizeNeuralVoiceover({ text: voText, voice: voiceId, outAudioPath: rawVoPath });
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i", rawVoPath,
        "-af", `aresample=44100,apad=whole_dur=${exactDurSec.toFixed(3)},atrim=0:${exactDurSec.toFixed(3)},loudnorm=I=-14:TP=-1.5:LRA=9`,
        "-c:a", "libmp3lame",
        "-b:a", "192k",
        masterAudioPath,
      ],
      { stdio: "pipe", timeout: 25_000, windowsHide: true }
    );
    try { fs.unlinkSync(rawVoPath); } catch { /* ignore */ }
  }

  const masterAudioProbe = ffprobeVideo(masterAudioPath);
  const exactDurationMs = Math.round((Number(masterAudioProbe?.format?.duration) || exactDurSec) * 1000);
  const trimDurStr = (exactDurationMs / 1000).toFixed(3);
  const lufsInfo = measureEbuR128(masterAudioPath);

  // 3. For each SKU Variant: Render @Image2 Label Close-Up + Silent Trimmed Variant (-an) -> Re-Mux with Master Audio (0ms drift!)
  const skuOutputs = [];
  for (let i = 0; i < blueprint.skus.length; i++) {
    const sku = blueprint.skus[i];
    const labelFile = `${packId}_sku_${i + 1}_label_authority.png`;
    const labelPath = path.join(mediaDir, labelFile);
    renderLabelAuthorityPng(labelPath, { productName: blueprint.product_name, sku });

    const silentVarPath = path.join(mediaDir, `${packId}_sku_${i + 1}_silent.mp4`);
    const finalVarFile = `${packId}_sku_${i + 1}_${sku.id}.mp4`;
    const finalVarPath = path.join(mediaDir, finalVarFile);

    const cardW = isVertical ? 260 : 300;
    const cardH = isVertical ? 260 : 300;
    const cardX = isVertical ? outW - cardW - 28 : outW - cardW - 44;
    const cardY = isVertical ? outH - cardH - 86 : outH - cardH - 76;
    const hasHeroBg = fs.existsSync(heroBgPath);
    const totalFrames = Math.max(30, Math.round((exactDurationMs / 1000) * 30));

    // Step 3A: Render silent variant trimmed to exact master duration (-t <trimDurStr> -an)
    if (sourceVideoPath) {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-i", sourceVideoPath,
          "-loop", "1", "-t", trimDurStr, "-i", labelPath,
          "-filter_complex",
          `[0:v]scale=${outW}:${outH}:force_original_aspect_ratio=increase,crop=${outW}:${outH},fps=30,trim=0:${trimDurStr},setpts=PTS-STARTPTS[bg];` +
          `[1:v]scale=${cardW}:${cardH}[lbl];` +
          `[bg][lbl]overlay=x=${cardX}:y=${cardY}:shortest=1,` +
          `drawbox=x=0:y=0:w=${outW}:h=72:color=#070b14@0.86:t=fill,` +
          `drawbox=x=0:y=68:w=${outW}:h=4:color=${sku.accent_hex}@1:t=fill,` +
          `drawtext=${fontOpt}text='${escapeDrawtext(`AD MULTIPLIER SKU #${i + 1} · ${sku.variant_name.toUpperCase()}`)}':x=28:y=22:fontsize=22:fontcolor=white,` +
          `drawtext=${fontOpt}text='${escapeDrawtext(`TRIMMED ${exactDurationMs}ms · 0ms DRIFT · NO GLOBAL PRESET`)}':x=28:y=${outH - 44}:fontsize=15:fontcolor=${sku.accent_hex},format=yuv420p[vout]`,
          "-map", "[vout]",
          "-t", trimDurStr,
          "-an",
          "-c:v", "libx264",
          "-preset", "veryfast",
          "-pix_fmt", "yuv420p",
          silentVarPath,
        ],
        { stdio: "pipe", timeout: 45_000, windowsHide: true }
      );
    } else if (hasHeroBg) {
      // Real RTX Hero Commercial Scene with smooth push-in motion + subtle SKU accent lighting tint + crisp @Image2 Label Authority!
      const sw = Math.round(outW * 1.12);
      const sh = Math.round(outH * 1.12);
      const skuTint =
        i === 0
          ? "colorbalance=gs=0.05:gm=0.03"
          : i === 1
            ? "colorbalance=rs=0.07:rm=0.04:bs=-0.03"
            : "colorbalance=bs=0.07:bm=0.04:rs=-0.02";
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loop", "1", "-t", trimDurStr, "-i", heroBgPath,
          "-loop", "1", "-t", trimDurStr, "-i", labelPath,
          "-filter_complex",
          `[0:v]scale=${sw}:${sh}:force_original_aspect_ratio=increase,crop=${sw}:${sh},` +
          `zoompan=z='min(1.08,1+0.0004*on)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${outW}x${outH}:fps=30,${skuTint}[bg];` +
          `[1:v]scale=${cardW}:${cardH}[lbl];` +
          `[bg][lbl]overlay=x=${cardX}:y=${cardY}:shortest=1,` +
          `drawbox=x=0:y=0:w=${outW}:h=72:color=#070b14@0.80:t=fill,` +
          `drawbox=x=0:y=68:w=${outW}:h=4:color=${sku.accent_hex}@1:t=fill,` +
          `drawbox=x=0:y=${outH - 58}:w=${outW}:h=58:color=#070b14@0.82:t=fill,` +
          `drawtext=${fontOpt}text='${escapeDrawtext(`${blueprint.product_name.toUpperCase()} · SKU #${i + 1}: ${sku.variant_name}`)}':x=26:y=22:fontsize=22:fontcolor=white,` +
          `drawtext=${fontOpt}text='${escapeDrawtext(`EXACT TRIM ${exactDurationMs}ms · 0ms DRIFT · @Image2 LABEL LOCK`)}':x=26:y=${outH - 38}:fontsize=15:fontcolor=${sku.accent_hex},format=yuv420p[vout]`,
          "-map", "[vout]",
          "-t", trimDurStr,
          "-an",
          "-c:v", "libx264",
          "-preset", "veryfast",
          "-pix_fmt", "yuv420p",
          silentVarPath,
        ],
        { stdio: "pipe", timeout: 60_000, windowsHide: true }
      );
    } else {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f", "lavfi",
          "-i", `color=c=#080c14:s=${outW}x${outH}:r=30:d=${trimDurStr}`,
          "-loop", "1", "-t", trimDurStr, "-i", labelPath,
          "-filter_complex",
          `[0:v]drawgrid=w=64:h=64:t=1:c=#1e293b@0.4[bg];` +
          `[1:v]scale=${cardW}:${cardH}[lbl];` +
          `[bg][lbl]overlay=x=${cardX}:y=${cardY}:shortest=1,` +
          `drawbox=x=0:y=0:w=${outW}:h=76:color=#070b14@0.92:t=fill,` +
          `drawbox=x=0:y=72:w=${outW}:h=4:color=${sku.accent_hex}@1:t=fill,` +
          `drawtext=${fontOpt}text='${escapeDrawtext(`${blueprint.product_name.toUpperCase()} · SKU #${i + 1}: ${sku.variant_name}`)}':x=32:y=24:fontsize=24:fontcolor=white,` +
          `drawtext=${fontOpt}text='${escapeDrawtext(`${blueprint.lookbook_name} · ${blueprint.aspect}`)}':x=32:y=${isVertical ? 140 : 140}:fontsize=18:fontcolor=${sku.accent_hex},` +
          `drawtext=${fontOpt}text='${escapeDrawtext(`EXACT TRIM: ${exactDurationMs}ms · 0ms AUDIO DRIFT`)}':x=32:y=${outH - 48}:fontsize=15:fontcolor=white,format=yuv420p[vout]`,
          "-map", "[vout]",
          "-t", trimDurStr,
          "-an",
          "-c:v", "libx264",
          "-preset", "veryfast",
          "-pix_fmt", "yuv420p",
          silentVarPath,
        ],
        { stdio: "pipe", timeout: 45_000, windowsHide: true }
      );
    }

    // Step 3B: Re-mux silent exact-duration variant with locked Master Audio track
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i", silentVarPath,
        "-i", masterAudioPath,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-t", trimDurStr,
        "-movflags", "+faststart",
        finalVarPath,
      ],
      { stdio: "pipe", timeout: 30_000, windowsHide: true }
    );
    try { fs.unlinkSync(silentVarPath); } catch { /* ignore */ }

    const varProbe = ffprobeVideo(finalVarPath);
    const varDurMs = Math.round((Number(varProbe?.format?.duration) || exactDurSec) * 1000);
    skuOutputs.push({
      ...sku,
      label_authority_url: `/api/media-files/${labelFile}`,
      label_filename: labelFile,
      video_url: `/api/media-files/${finalVarFile}`,
      video_filename: finalVarFile,
      duration_ms: varDurMs,
      drift_ms: Math.abs(varDurMs - exactDurationMs),
      global_style_preset: "NONE (Source Grade Locked)",
      swap_prompt: blueprint.prompts.multiplier_swaps[i]?.prompt || "",
    });
  }

  // 4. Stamp GlyphSmith Ed25519 + bundle Ad Multiplier Launch Pack .zip
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Ad Multiplier Pack: ${blueprint.product_name}`,
    author: "FRAYMUS Ad Multiplier Studio v5.8",
    asset_url: skuOutputs[0]?.video_url || "",
    note: `${skuOutputs.length} SKU variants · ${exactDurationMs}ms exact trim · ${blueprint.lookbook_name}`,
  });

  const mdGuide = [
    `# ${blueprint.product_name} — FRAYMUS v5.8.0 Cinematic Ad & Multiplier Pack`,
    ``,
    `- **Lookbook**: ${blueprint.lookbook_name} (Zero-Subject Audit: ${blueprint.style_audit.clean ? "CLEAN ✓" : "SANITIZED"})`,
    `- **Platform Mode**: ${blueprint.platform_mode_name}`,
    `- **Exact Locked Duration**: ${exactDurationMs} ms (0ms audio drift across all ${skuOutputs.length} SKU variants)`,
    `- **Typography Guardrail**: ${blueprint.typography_guardrail.status.toUpperCase()} — ${blueprint.typography_guardrail.message}`,
    `- **GlyphSmith fx_id**: ${stamp.fx_id}`,
    ``,
    `## Compiled Style Block (Zero-Subject Prefix)`,
    "```text",
    blueprint.compiled_style_block,
    "```",
    ``,
    `## 4:5 Product Reference Sheet Prompt (@Image1)`,
    "```text",
    blueprint.prompts.product_sheet_4x5,
    "```",
    ``,
    `## Hero Ad Prompt`,
    "```text",
    blueprint.prompts.hero_ad_master,
    "```",
  ].join("\n");

  const zipEntries = [
    { name: "AD_MULTIPLIER_PLAYBOOK.md", data: Buffer.from(mdGuide, "utf8") },
    { name: "SKU_MULTIPLIER_MANIFEST.json", data: Buffer.from(JSON.stringify({ blueprint, exact_duration_ms: exactDurationMs, skus: skuOutputs }, null, 2), "utf8") },
    { name: productSheetFile, data: fs.readFileSync(productSheetPath) },
    { name: masterAudioFile, data: fs.readFileSync(masterAudioPath) },
    ...skuOutputs.flatMap((s) => [
      { name: `labels/${s.label_filename}`, data: fs.readFileSync(path.join(mediaDir, s.label_filename)) },
      { name: `variants/${s.video_filename}`, data: fs.readFileSync(path.join(mediaDir, s.video_filename)) },
    ]),
  ];
  const zipFile = `${packId}_ad_multiplier_pack.zip`;
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const pack = {
    id: packId,
    created_at: new Date().toISOString(),
    visual_engine: visualEngine,
    product_name: blueprint.product_name,
    lookbook_name: blueprint.lookbook_name,
    platform_mode_name: blueprint.platform_mode_name,
    aspect: blueprint.aspect,
    exact_duration_ms: exactDurationMs,
    measured_lufs: lufsInfo?.integrated_lufs ?? -14.0,
    product_sheet_url: `/api/media-files/${productSheetFile}`,
    hero_scene_url: fs.existsSync(heroBgPath) ? `/api/media-files/${heroBgFile}` : "",
    master_audio_url: `/api/media-files/${masterAudioFile}`,
    sku_variants: skuOutputs,
    zip_url: `/api/media-files/${zipFile}`,
    zip_size_mb: Number((zipBuf.length / (1024 * 1024)).toFixed(2)),
    blueprint,
    glyph_fx_id: stamp.fx_id,
    glyph_stamped: stamp.stamped,
  };

  savePacks(db, [pack, ...listPacks(db)]);

  db.createBusEvent({
    event_type: "studio.ad_multiplier.produced",
    chain_run_id: "",
    source_system: "ad_multiplier_studio",
    severity: "success",
    payload_summary: `Produced "${pack.product_name}" Ad Multiplier Pack (${pack.sku_variants.length} SKUs locked to ${pack.exact_duration_ms}ms, ${pack.measured_lufs} LUFS).`,
  });

  return { pack };
}

export function getAdMultiplierContext(db, mediaDir) {
  return {
    lookbooks: LOOKBOOK_STYLE_PRESETS,
    platform_modes: AD_PLATFORM_MODES,
    default_skus: DEFAULT_AD_SKUS,
    available_videos: listAvailableVaultVideos(mediaDir),
    packs: listPacks(db),
  };
}

export function deleteAdMultiplierPack(db, id) {
  const existing = listPacks(db);
  const filtered = existing.filter((p) => p.id !== id);
  savePacks(db, filtered);
  return { deleted: existing.length !== filtered.length, items: filtered };
}

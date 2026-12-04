// Sovereign Cast & World Reference Bible Engine (v3.3.0)
// Abstracts Dan Kieft's (@Dankieft) identity & world locking methodology onto 100% local RTX hardware:
//   1. 3-Panel 18% Neutral Gray Character Turnaround Sheet [Full-Body Front | Full-Body Back | 50mm Face Close-Up]
//      - When seeded from a Real-Face Digital Twin, Panel 3 uses Face-Locked RTX Inpainting onto flat 18% gray (#808080)
//        so the face close-up preserves 100% of the real human face!
//   2. 4-Panel 16:9 Location Reference Sheet [1 Wide Establishing Top | 3 Equal Close-Up Detail Panels Bottom]
//   3. Persistent SQLite Cast & World Bible Vault (`world_bible_json`)

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { listDigitalTwins } from "./avatarEngine.js";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";
import { createStoryboardSvg } from "./imageCascade.js";

export const SHEET_STYLE_PRESETS = [
  {
    id: "photoreal-50mm",
    name: "Photoreal 50mm Live-Action",
    checkpoint: "sd_xl_base_1.0.safetensors",
    suffix: "50mm prime lens live-action photography, fine natural skin pores, matte realistic fabrics, no CGI sheen, no plastic skin, sharp focus, no text, no labels",
  },
  {
    id: "editorial-anime",
    name: "Editorial Anime (Animagine XL 4.0)",
    checkpoint: "animagine-xl-4.0-opt.safetensors",
    suffix: "masterpiece, best quality, clean anime character design sheet art, crisp cel shading, consistent linework, flat neutral lighting, no text, no labels",
  },
  {
    id: "stylized-3d",
    name: "Stylized 3D Film Character",
    checkpoint: "sd_xl_base_1.0.safetensors",
    suffix: "high-craft stylized 3D animated cinema character design, soft subsurface skin scattering, clean studio neutral lighting, sharp materials, no text, no labels",
  },
];

export const LOCATION_SHEET_PRESETS = [
  {
    id: "tungsten-broadcast-studio",
    name: "Warm Tungsten Broadcast Studio",
    description:
      "luxury dark walnut acoustic podcast and AI filmmaking studio, warm amber Edison shelf lamps, matte obsidian control desk, soft cyan monitor reflections, moody shallow depth of field",
    details: [
      "close-up of dark walnut studio desk surface with brushed-brass broadcast condenser microphone and warm tungsten lamp glow",
      "close-up of dark oak acoustic slat wall panels with soft warm amber LED rim strip and matte black studio acoustic diffuser",
      "close-up of dual glowing ultrawide studio displays showing subtle cyan waveform lines reflected on matte black desk glass",
    ],
  },
  {
    id: "neon-tokyo-alley",
    name: "Rain-Slicked Neon Tokyo Alley",
    description:
      "atmospheric neo-noir rain-soaked narrow Tokyo alleyway at night, glowing cyan and warm amber shop signage, wet dark asphalt reflections, soft atmospheric mist, 35mm anamorphic cinema",
    details: [
      "close-up of rain-slicked dark asphalt pavement reflecting glowing cyan and amber neon street light ripples",
      "close-up of weathered corrugated metal shutters and glowing warm paper lantern mounted on damp concrete wall",
      "close-up of steam rising from a street grate illuminated by overhead cyan and magenta neon signs in misty night air",
    ],
  },
  {
    id: "brutalist-golden-loft",
    name: "Golden-Hour Brutalist Loft",
    description:
      "minimalist architectural concrete and warm oak loft interior at golden hour, towering floor-to-ceiling industrial glass windows, warm diagonal sunbeams, sleek modern furniture",
    details: [
      "close-up of raw board-formed architectural concrete wall grazed by warm golden-hour sunlight streaks",
      "close-up of warm oiled oak architectural shelving with matte black ceramics and glass optics",
      "close-up of industrial steel-framed glass window overlooking soft-focus golden city skyline bokeh",
    ],
  },
  {
    id: "sovereign-command-deck",
    name: "Sovereign Sci-Fi Command Deck",
    description:
      "sleek dark brushed-titanium futuristic architectural command bridge, panoramic dark glass bay windows, glowing emerald-cyan holographic central console table, subtle warm practical floor strips",
    details: [
      "close-up of glowing emerald-cyan holographic light refracting over dark brushed titanium console surface",
      "close-up of chamfered matte obsidian structural pillars with recessed warm amber architectural edge lighting",
      "close-up of dark glass panoramic viewport wall with subtle interior reflections and twilight horizon glow",
    ],
  },
];

export function listWorldBibleSheets(db, mediaDir) {
  const settings = db?.getSettings?.() || {};
  let stored = [];
  try {
    stored = JSON.parse(settings.world_bible_json || "[]");
    if (!Array.isArray(stored)) stored = [];
  } catch {
    stored = [];
  }
  const valid = stored.filter((item) => {
    if (!item?.sheet_url || !mediaDir) return true;
    return fs.existsSync(path.join(mediaDir, path.basename(item.sheet_url)));
  });
  if (valid.length !== stored.length && db?.setSettings) {
    db.setSettings({ world_bible_json: JSON.stringify(valid) });
  }
  return valid;
}

function saveWorldBibleSheet(db, mediaDir, entry) {
  const existing = listWorldBibleSheets(db, mediaDir);
  const next = [entry, ...existing.filter((x) => x.id !== entry.id)].slice(0, 40);
  if (db?.setSettings) {
    db.setSettings({ world_bible_json: JSON.stringify(next) });
  }
  return next;
}

export function deleteWorldBibleSheet(db, mediaDir, id) {
  const existing = listWorldBibleSheets(db, mediaDir);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) {
    db.setSettings({ world_bible_json: JSON.stringify(next) });
  }
  return { deleted: existing.length !== next.length, items: next };
}

function writeOfflinePanelPng(outPath, { title, subtitle, width = 512, height = 768, bgHex = "#808080" }) {
  // Fast deterministic flat-gray studio panel PNG via FFmpeg for offline/test mode
  const safeTitle = String(title || "PANEL").replace(/[^a-zA-Z0-9 _.-]/g, "").slice(0, 32);
  const safeSub = String(subtitle || "").replace(/[^a-zA-Z0-9 _.-]/g, "").slice(0, 40);
  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        `color=c=${bgHex}:s=${width}x${height}:d=1`,
        "-frames:v",
        "1",
        outPath,
      ],
      { stdio: "pipe", timeout: 15_000 }
    );
  } catch {
    const svg = createStoryboardSvg({ prompt: `${safeTitle} ${safeSub}`, width, height, title: safeTitle });
    fs.writeFileSync(outPath, svg, "utf8");
  }
}

/**
 * Renders Dan Kieft's exact 3-Panel 18% Neutral Gray Character Turnaround Sheet:
 *   [ Left: Full-Body Front | Center: Full-Body Back | Right: Tight 50mm Face Close-Up ]
 * If `twin_id` is supplied, Panel 3 locks 100% of the real human face onto flat 18% neutral gray (#808080)!
 */
const DEFAULT_CHARACTER_DESC =
  "charismatic Black man in his 40s with salt-and-pepper goatee and mustache, wearing an olive-grey felt fedora hat, classic dark-rimmed eyeglasses, tailored navy blazer over a subtle plaid collared shirt, dark trousers, and clean dress boots";

export async function generateCharacterSheetCore(
  db,
  mediaDir,
  {
    name = "Vaughn Scott",
    description = "",
    style_id = "photoreal-50mm",
    twin_id = "",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const charDesc = String(description || "").trim() || DEFAULT_CHARACTER_DESC;
  const style = SHEET_STYLE_PRESETS.find((s) => s.id === style_id) || SHEET_STYLE_PRESETS[0];
  const stamp = crypto.randomBytes(4).toString("hex");
  const baseSeed = Math.floor(100000 + Math.random() * 800000000);

  const twins = listDigitalTwins(db, mediaDir);
  const matchedTwin = twin_id ? twins.find((t) => t.id === twin_id) : null;
  const twinSrcPath =
    matchedTwin?.image_url && fs.existsSync(path.join(mediaDir, path.basename(matchedTwin.image_url)))
      ? path.join(mediaDir, path.basename(matchedTwin.image_url))
      : "";

  const p1Path = path.join(mediaDir, `cs_p1_${stamp}.png`);
  const p2Path = path.join(mediaDir, `cs_p2_${stamp}.png`);
  const p3Path = path.join(mediaDir, `cs_p3_${stamp}.png`);

  const grayField =
    "single person standing alone centered on a solid flat 18% neutral gray studio background (#808080), zero gradient, zero floor line, zero wall texture, flat shadowless frontal studio lighting, no cast shadows";
  const neg =
    style.id === "photoreal-50mm"
      ? "cartoon, illustration, drawing, anime, vector, comic, cel shaded, painting, sketch, collage, multi-panel, split screen, grid, diptych, multiple people, text, label, watermark, border, swimsuit, swimwear, shirtless, shadows, dark vignette, gradient background, floor texture, deformed hands, extra limbs, cgi plastic skin, blurry"
      : "collage, multi-panel, split screen, grid, diptych, multiple people, text, label, watermark, border, swimsuit, swimwear, shirtless, shadows, dark vignette, gradient background, floor texture, deformed hands, extra limbs, blurry";

  const frontPrompt = `studio fashion photograph of a solo standing man facing camera head to toe, ${charDesc}, ${grayField}, ${style.suffix}`;
  const backPrompt = `studio fashion photograph taken from directly behind a solo standing man facing away from camera head to toe, showing the back of his tailored navy blazer and olive-grey felt fedora hat, ${charDesc}, ${grayField}, ${style.suffix}`;
  const closePrompt = `tight chest-up studio portrait photograph facing camera, 50mm prime portrait lens, ${charDesc}, ${grayField}, ${style.suffix}`;

  const universalPrompt = `Single horizontal 3-panel character reference sheet with thin clean dark-gray gutters, ZERO text or labels, flat 18% neutral gray (#808080) background across all 3 panels, flat shadowless frontal lighting:\n- Left panel: Full-body front view of ${charDesc}.\n- Center panel: Full-body back view of the exact same character (identical skin tone, never darker or tanned, exact matching clothing & hat).\n- Right panel: Tight chest-up 50mm face close-up (${style.suffix}).`;

  let provider = "offline-gray-sheet";
  const useGpu = !offline_only && process.env.NODE_ENV !== "test" && process.env.FRAYMUS_OFFLINE_MEDIA !== "1";

  if (useGpu) {
    const comfy = await probeComfyUI();
    if (comfy.online && comfy.hasSdxl) {
      const ckpt = comfy.checkpoints?.includes(style.checkpoint) ? style.checkpoint : "sd_xl_base_1.0.safetensors";
      provider = `comfyui:${ckpt}`;

      // Panel 1: Full-body Front
      await generateComfyImage({
        prompt: frontPrompt,
        negativePrompt: neg,
        checkpoint: ckpt,
        width: 576,
        height: 896,
        steps: 24,
        cfg: 7.0,
        seed: baseSeed,
        outPath: p1Path,
      });

      // Panel 2: Full-body Back (same seed family & strict skin/wardrobe continuity)
      await generateComfyImage({
        prompt: backPrompt,
        negativePrompt: neg,
        checkpoint: ckpt,
        width: 576,
        height: 896,
        steps: 24,
        cfg: 7.0,
        seed: baseSeed + 1,
        outPath: p2Path,
      });

      // Panel 3: Tight 50mm Face Close-Up — if real-face Twin selected, lock 100% of real face onto pure flat 18% gray (#808080)!
      if (twinSrcPath && style.id === "photoreal-50mm") {
        const cropY = Math.max(0, Math.min(1, Number(matchedTwin?.landmarks?.cropY ?? 0.45)));
        execFileSync(
          "ffmpeg",
          [
            "-y",
            "-f",
            "lavfi",
            "-i",
            "color=c=#808080:s=576x896:d=1",
            "-i",
            twinSrcPath,
            "-f",
            "lavfi",
            "-i",
            "color=c=black:s=576x896:d=1",
            "-filter_complex",
            `[1:v]scale=576:896:force_original_aspect_ratio=increase:flags=lanczos,crop=576:896:(iw-576)/2:(ih-896)*${cropY.toFixed(2)},format=rgba[fg];[2:v]format=gray,geq=lum='if(lte(pow((X-288)/168,2)+pow((Y-490)/220,2),1) + gte(Y,680)*lte(abs(X-288),260+(Y-680)*0.35), 255, 0)',gblur=sigma=18[alpha];[fg][alpha]alphamerge[cut];[0:v][cut]overlay=0:0,format=rgb24`,
            "-frames:v",
            "1",
            p3Path,
          ],
          { stdio: "pipe", timeout: 20_000 }
        );
        provider = `comfyui:${ckpt}+face-locked-18%-gray`;
      } else {
        await generateComfyImage({
          prompt: closePrompt,
          negativePrompt: neg,
          checkpoint: ckpt,
          width: 576,
          height: 896,
          steps: 24,
          cfg: 7.0,
          seed: baseSeed + 2,
          outPath: p3Path,
        });
      }
    } else {
      writeOfflinePanelPng(p1Path, { title: "FRONT", subtitle: name, width: 576, height: 896 });
      writeOfflinePanelPng(p2Path, { title: "BACK", subtitle: name, width: 576, height: 896 });
      writeOfflinePanelPng(p3Path, { title: "CLOSEUP", subtitle: name, width: 576, height: 896 });
    }
  } else {
    writeOfflinePanelPng(p1Path, { title: "FRONT", subtitle: name, width: 576, height: 896 });
    writeOfflinePanelPng(p2Path, { title: "BACK", subtitle: name, width: 576, height: 896 });
    writeOfflinePanelPng(p3Path, { title: "CLOSEUP", subtitle: name, width: 576, height: 896 });
  }

  // Stitch into crisp 3-Panel Horizontal Character Reference Sheet (1524x768) with clean 6px dark gutters
  const sheetFile = `char_sheet_${stamp}.png`;
  const sheetPath = path.join(mediaDir, sheetFile);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      p1Path,
      "-i",
      p2Path,
      "-i",
      p3Path,
      "-filter_complex",
      "[0:v]scale=504:768:force_original_aspect_ratio=increase:flags=lanczos,crop=504:768,pad=510:768:0:0:color=#1a1d24[a];[1:v]scale=504:768:force_original_aspect_ratio=increase:flags=lanczos,crop=504:768,pad=510:768:0:0:color=#1a1d24[b];[2:v]scale=504:768:force_original_aspect_ratio=increase:flags=lanczos,crop=504:768[c];[a][b][c]hstack=inputs=3",
      "-frames:v",
      "1",
      sheetPath,
    ],
    { stdio: "pipe", timeout: 30_000 }
  );

  for (const tmp of [p1Path, p2Path, p3Path]) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // ignore
    }
  }

  const entry = {
    id: `sheet_char_${stamp}`,
    kind: "character",
    name: String(name || "Character Sheet").trim().slice(0, 64),
    style: style.id,
    provider,
    face_locked_twin: matchedTwin?.name || "",
    sheet_url: `/api/media-files/${sheetFile}`,
    dimensions: { width: 1524, height: 768 },
    description: charDesc,
    universal_prompt: universalPrompt,
    created_at: new Date().toISOString(),
  };

  const items = saveWorldBibleSheet(db, mediaDir, entry);
  if (db) {
    db.createBusEvent({
      event_type: "studio.sheet.character",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Generated 3-Panel 18% Neutral Gray Character Sheet "${entry.name}" (${provider}).`,
    });
  }

  return { sheet: entry, items };
}

/**
 * Renders Dan Kieft's exact 4-Panel 16:9 Location Reference Sheet:
 *   [ Top Half: 1 Wide Establishing Shot | Bottom Half: 3 Equal Material & Lighting Detail Close-Ups ]
 */
export async function generateLocationSheetCore(
  db,
  mediaDir,
  {
    name = "Warm Tungsten Broadcast Studio",
    preset_id = "tungsten-broadcast-studio",
    description = "",
    style_id = "photoreal-50mm",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const preset = LOCATION_SHEET_PRESETS.find((p) => p.id === preset_id) || LOCATION_SHEET_PRESETS[0];
  const style = SHEET_STYLE_PRESETS.find((s) => s.id === style_id) || SHEET_STYLE_PRESETS[0];
  const locDesc = String(description || "").trim() || preset.description;
  const stamp = crypto.randomBytes(4).toString("hex");
  const baseSeed = Math.floor(100000 + Math.random() * 800000000);

  const widePath = path.join(mediaDir, `loc_wide_${stamp}.png`);
  const d1Path = path.join(mediaDir, `loc_d1_${stamp}.png`);
  const d2Path = path.join(mediaDir, `loc_d2_${stamp}.png`);
  const d3Path = path.join(mediaDir, `loc_d3_${stamp}.png`);

  const neg =
    "people, person, human, animals, character, text, watermark, labels, grid, collage, blurry, low quality, cartoon wireframe";
  const widePrompt = `24mm wide architectural establishing shot, empty location with zero people, ${locDesc}, ${style.suffix}`;
  const detailPrompts = (preset.details || [
    `close-up material texture detail of ${locDesc}`,
    `close-up practical lighting fixture and surface inside ${locDesc}`,
    `close-up architectural corner and background depth of ${locDesc}`,
  ]).map((d) => `${d}, matching palette and lighting of ${locDesc}, empty scene with zero people, ${style.suffix}`);

  const universalPrompt = `Single 16:9 4-panel location reference sheet on dark-gray background with thin even gutters, zero text/labels, zero people or animals:\n- Top half (wide establishing): ${locDesc}.\n- Bottom 3 panels (equal detail close-ups sharing identical lighting & color palette):\n  1) ${preset.details?.[0] || "Key surface texture"}\n  2) ${preset.details?.[1] || "Practical lighting detail"}\n  3) ${preset.details?.[2] || "Architectural depth detail"}`;

  let provider = "offline-location-sheet";
  const useGpu = !offline_only && process.env.NODE_ENV !== "test" && process.env.FRAYMUS_OFFLINE_MEDIA !== "1";

  if (useGpu) {
    const comfy = await probeComfyUI();
    if (comfy.online && comfy.hasSdxl) {
      const ckpt = comfy.checkpoints?.includes(style.checkpoint) ? style.checkpoint : "sd_xl_base_1.0.safetensors";
      provider = `comfyui:${ckpt}`;

      await generateComfyImage({
        prompt: widePrompt,
        negativePrompt: neg,
        checkpoint: ckpt,
        width: 1280,
        height: 512,
        steps: 24,
        cfg: 7.0,
        seed: baseSeed,
        outPath: widePath,
      });

      const dPaths = [d1Path, d2Path, d3Path];
      for (let i = 0; i < 3; i++) {
        await generateComfyImage({
          prompt: detailPrompts[i],
          negativePrompt: neg,
          checkpoint: ckpt,
          width: 640,
          height: 512,
          steps: 22,
          cfg: 7.0,
          seed: baseSeed + 10 + i,
          outPath: dPaths[i],
        });
      }
    } else {
      writeOfflinePanelPng(widePath, { title: "WIDE", subtitle: name, width: 1280, height: 512, bgHex: "#1e293b" });
      writeOfflinePanelPng(d1Path, { title: "DETAIL 1", subtitle: name, width: 640, height: 512, bgHex: "#1e293b" });
      writeOfflinePanelPng(d2Path, { title: "DETAIL 2", subtitle: name, width: 640, height: 512, bgHex: "#1e293b" });
      writeOfflinePanelPng(d3Path, { title: "DETAIL 3", subtitle: name, width: 640, height: 512, bgHex: "#1e293b" });
    }
  } else {
    writeOfflinePanelPng(widePath, { title: "WIDE", subtitle: name, width: 1280, height: 512, bgHex: "#1e293b" });
    writeOfflinePanelPng(d1Path, { title: "DETAIL 1", subtitle: name, width: 640, height: 512, bgHex: "#1e293b" });
    writeOfflinePanelPng(d2Path, { title: "DETAIL 2", subtitle: name, width: 640, height: 512, bgHex: "#1e293b" });
    writeOfflinePanelPng(d3Path, { title: "DETAIL 3", subtitle: name, width: 640, height: 512, bgHex: "#1e293b" });
  }

  // Stitch into crisp 16:9 4-Panel Location Sheet (1536x864) with 6px dark-gray gutters (#181b22)
  const sheetFile = `loc_sheet_${stamp}.png`;
  const sheetPath = path.join(mediaDir, sheetFile);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      widePath,
      "-i",
      d1Path,
      "-i",
      d2Path,
      "-i",
      d3Path,
      "-filter_complex",
      "[0:v]scale=1536:468:force_original_aspect_ratio=increase:flags=lanczos,crop=1536:468,pad=1536:474:0:0:color=#181b22[top];[1:v]scale=508:390:force_original_aspect_ratio=increase:flags=lanczos,crop=508:390,pad=514:390:0:0:color=#181b22[d1];[2:v]scale=508:390:force_original_aspect_ratio=increase:flags=lanczos,crop=508:390,pad=514:390:0:0:color=#181b22[d2];[3:v]scale=508:390:force_original_aspect_ratio=increase:flags=lanczos,crop=508:390[d3];[d1][d2][d3]hstack=inputs=3[bot];[top][bot]vstack=inputs=2",
      "-frames:v",
      "1",
      sheetPath,
    ],
    { stdio: "pipe", timeout: 30_000 }
  );

  for (const tmp of [widePath, d1Path, d2Path, d3Path]) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      // ignore
    }
  }

  const entry = {
    id: `sheet_loc_${stamp}`,
    kind: "location",
    name: String(name || preset.name).trim().slice(0, 64),
    style: style.id,
    provider,
    sheet_url: `/api/media-files/${sheetFile}`,
    dimensions: { width: 1536, height: 864 },
    description: locDesc,
    universal_prompt: universalPrompt,
    created_at: new Date().toISOString(),
  };

  const items = saveWorldBibleSheet(db, mediaDir, entry);
  if (db) {
    db.createBusEvent({
      event_type: "studio.sheet.location",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Generated 4-Panel 16:9 Location Sheet "${entry.name}" (${provider}).`,
    });
  }

  return { sheet: entry, items };
}

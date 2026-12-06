// FRAYMUS v6.8.0 — Pro Layer Thumbnail Forge, Physical Merch & Stencil Studio, and 2-Bit/Comic Video Recipes
// Unifies creative pipelines from eyeoverthink repos (100% local, $0.00 cloud cost):
//   - thumbnail-forge: Layer-based JSON Thumbnail Engine (proof stat-card + phone mockup, Face Punch FX,
//     honest EXAMPLE-REPLACE guardrail, 16:9 + 9:16 + 1:1 export)
//   - stencil-studio: 1-4 Tone Vinyl Cut SVG, Mirrored HTV T-Shirt PNG/SVG, Warhol 4-Panel Pop-Art PNG,
//     and real watertight 3D-Printable Relief Layer (.stl)
//   - fraymus-video-studio: 2-Bit Game Boy (4-shade olive LCD + pure-Node pulse chiptune), Motion Comic &
//     Flat Explainer recipes + automatic ai_tools_log.txt disclosure receipt!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildCircularAlphaPipAssets, listDigitalTwins } from "./avatarEngine.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { listAvailableBackdropVideos } from "./showrunnerStudio.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";

export const THUMB_TEMPLATES = [
  { id: "proof-stat-phones", name: "Proof Result (Claim + Stat Card + Phone)", accent: "#10b981" },
  { id: "face-punch-clickbait", name: "Face-Punch Clickbait (Sticker Cutout + Huge Words)", accent: "#f59e0b" },
  { id: "comic-pop-burst", name: "Comic Pop Burst (High-Contrast Neon)", accent: "#ec4899" },
];

export const VIDEO_RECIPES = [
  { id: "2bit-gameboy", name: "2-Bit Game Boy (4-Shade Olive LCD + Pulse Chiptune)", duration_default: 6 },
  { id: "motion-comic", name: "Motion Comic (4-Panel Halftone + Speech Boxes)", duration_default: 6 },
  { id: "flat-explainer", name: "Flat Vector Explainer (Kinetic Headlines + Stat Cards)", duration_default: 6 },
];

function escapeDrawtext(txt) {
  return String(txt || "")
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "%%")
    .replace(/[\r\n]+/g, " ")
    .trim();
}

function resolveFontOpt() {
  const winFont = "C:/Windows/Fonts/segoeuib.ttf";
  if (fs.existsSync(winFont)) return "fontfile='C\\:/Windows/Fonts/segoeuib.ttf':expansion=none:";
  return "expansion=none:";
}

function listSaved(db, key) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings[key] || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveList(db, key, items) {
  db?.setSettings?.({ [key]: JSON.stringify(items.slice(0, 16)) });
}

function listVaultImages(mediaDir) {
  if (!fs.existsSync(mediaDir)) return [];
  return fs
    .readdirSync(mediaDir)
    .filter((f) => /\.(png|jpg|jpeg)$/i.test(f) && !f.includes("_temp") && !f.includes("_mask") && !f.includes("_ring"))
    .map((f) => {
      const st = fs.statSync(path.join(mediaDir, f));
      return { filename: f, url: `/api/media-files/${f}`, size_kb: Math.round(st.size / 1024), mtime_ms: st.mtimeMs };
    })
    .filter((x) => x.size_kb >= 8)
    .sort((a, b) => b.mtime_ms - a.mtime_ms)
    .slice(0, 24);
}

// ========================================================================= 1. Pro Layer Thumbnail Forge
export function renderProThumbnailForgeCore(
  db,
  mediaDir,
  {
    template_id = "proof-stat-phones",
    headline_line1 = "NEW LOCAL",
    headline_line2 = "AI STUDIO",
    pill_label = "FULL TUTORIAL",
    stat_label = "",
    stat_value = "",
    theme_hex = "#10b981",
    aspect = "16:9", // "16:9" | "9:16" | "1:1"
    face_punch = true,
    source_video_url = "",
    avatar_twin_id = "",
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const id = `tforge_${crypto.randomBytes(4).toString("hex")}`;
  const dims = aspect === "9:16" ? { w: 1080, h: 1920 } : aspect === "1:1" ? { w: 1080, h: 1080 } : { w: 1280, h: 720 };
  const fontOpt = resolveFontOpt();

  // Honest-numbers guardrail from thumbnail-forge: never fabricate claims
  const hasRealStat = Boolean(String(stat_value || "").trim());
  const displayStatLabel = hasRealStat ? String(stat_label || "RESULT").toUpperCase() : "YOUR LABEL";
  const displayStatValue = hasRealStat ? String(stat_value).trim() : "ADD NUMBER";
  const statWarning = hasRealStat ? "" : "EXAMPLE - REPLACE";

  // Extract hero frame from vault video or synthesize stylized gradient stage
  const basePath = path.join(mediaDir, `${id}_bg.png`);
  const rawUrl = String(source_video_url || "").trim();
  if (rawUrl.startsWith("/api/media-files/")) {
    const srcAbs = path.join(mediaDir, path.basename(rawUrl));
    if (fs.existsSync(srcAbs)) {
      try {
        const probe = ffprobeVideo(srcAbs);
        const dur = Math.max(1, Number(probe?.format?.duration) || 4);
        execFileSync(
          "ffmpeg",
          ["-y", "-ss", Math.min(dur * 0.4, Math.max(0.4, dur - 0.4)).toFixed(2), "-i", srcAbs, "-frames:v", "1", basePath],
          { stdio: "pipe", timeout: 15_000, windowsHide: true }
        );
      } catch { /* fallback below */ }
    }
  }
  if (!fs.existsSync(basePath)) {
    execFileSync(
      "ffmpeg",
      [
        "-y", "-f", "lavfi", "-i", `color=c=#080f1f:s=${dims.w}x${dims.h}:d=1`,
        "-vf", "drawgrid=w=64:h=64:t=2:c=0x10b981@0.22,vignette=PI/4",
        "-frames:v", "1", basePath,
      ],
      { stdio: "pipe", timeout: 15_000, windowsHide: true }
    );
  }

  // Optional Digital Twin subject sticker cutout
  const twins = listDigitalTwins(db, mediaDir);
  const twin = (avatar_twin_id && twins.find((t) => t.id === avatar_twin_id)) || twins[0] || null;
  let twinImgPath = "";
  let pipAssets = null;
  if (twin?.image_url?.startsWith("/api/media-files/")) {
    const cand = path.join(mediaDir, path.basename(twin.image_url));
    if (fs.existsSync(cand)) {
      twinImgPath = cand;
      const stickerSize = Math.round(Math.min(dims.w, dims.h) * 0.52);
      pipAssets = buildCircularAlphaPipAssets(mediaDir, {
        size: stickerSize,
        accentRgb: [255, 255, 255], // thick white sticker stroke!
        activeRgb: [16, 185, 129],
      });
    }
  }

  const cleanHex = /^#[0-9a-f]{6}$/i.test(theme_hex) ? theme_hex : "#10b981";
  const accentFf = `0x${cleanHex.slice(1)}`;
  const outFile = `${id}_thumbnail_${aspect.replace(":", "x")}.png`;
  const outPath = path.join(mediaDir, outFile);

  const l1 = escapeDrawtext(headline_line1 || "NEW LOCAL");
  const l2 = escapeDrawtext(headline_line2 || "AI STUDIO");
  const pill = escapeDrawtext(pill_label || "FULL TUTORIAL");
  const sLab = escapeDrawtext(displayStatLabel);
  const sVal = escapeDrawtext(displayStatValue);
  const sWarn = escapeDrawtext(statWarning);

  const fz1 = Math.round(dims.w * 0.088);
  const fz2 = Math.round(dims.w * 0.095);
  const padX = Math.round(dims.w * 0.05);
  const boxW = Math.round(dims.w * 0.44);
  const boxH = Math.round(dims.h * 0.21);
  const boxY = Math.round(dims.h * 0.68);

  const textChain = [
    `drawbox=x=0:y=0:w=${dims.w}:h=${dims.h}:color=0x040711@0.38:t=fill`,
    `drawbox=x=0:y=0:w=${dims.w}:h=12:color=${accentFf}:t=fill`,
    `drawbox=x=0:y=${dims.h - 12}:w=${dims.w}:h=12:color=${accentFf}:t=fill`,
    `drawbox=x=${padX}:y=${Math.round(dims.h * 0.07)}:w=${Math.round(dims.w * 0.30)}:h=46:color=${accentFf}@0.95:t=fill`,
    `drawtext=${fontOpt}text='${pill}':x=${padX + 18}:y=${Math.round(dims.h * 0.07) + 11}:fontsize=24:fontcolor=0x041016`,
    `drawtext=${fontOpt}text='${l1}':x=${padX}:y=${Math.round(dims.h * 0.21)}:fontsize=${fz1}:fontcolor=white:borderw=7:bordercolor=black`,
    `drawtext=${fontOpt}text='${l2}':x=${padX}:y=${Math.round(dims.h * 0.21) + fz1 + 12}:fontsize=${fz2}:fontcolor=${accentFf}:borderw=7:bordercolor=black`,
    `drawbox=x=${padX}:y=${boxY}:w=${boxW}:h=${boxH}:color=0x0b1224@0.90:t=fill`,
    `drawbox=x=${padX}:y=${boxY}:w=${boxW}:h=${boxH}:color=${accentFf}@0.90:t=4`,
    `drawtext=${fontOpt}text='${sLab}':x=${padX + 20}:y=${boxY + 18}:fontsize=22:fontcolor=0x94a3b8`,
    `drawtext=${fontOpt}text='${sVal}':x=${padX + 20}:y=${boxY + 54}:fontsize=48:fontcolor=white:borderw=3:bordercolor=black`,
    ...(sWarn
      ? [`drawtext=${fontOpt}text='${sWarn}':x=${padX + 20}:y=${boxY + boxH - 32}:fontsize=18:fontcolor=0xf59e0b`]
      : []),
  ].join(",");

  if (twinImgPath && pipAssets) {
    const s = pipAssets.size;
    const punch = face_punch ? ",eq=contrast=1.14:saturation=1.22" : "";
    const ovX = dims.w - s - Math.round(dims.w * 0.05);
    const ovY = Math.round((dims.h - s) * 0.52);
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i", basePath,
        "-i", twinImgPath,
        "-i", pipAssets.maskPath,
        "-i", pipAssets.ringPath,
        "-filter_complex",
        [
          `[0:v]scale=${dims.w}:${dims.h}:force_original_aspect_ratio=increase,crop=${dims.w}:${dims.h},gblur=sigma=2.5,${textChain}[bg]`,
          `[1:v]scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s}${punch},format=rgba[fg]`,
          `[2:v]format=gray[m]`,
          `[fg][m]alphamerge[cut]`,
          `[cut][3:v]overlay=0:0[sticker]`,
          `[bg][sticker]overlay=${ovX}:${ovY}[out]`,
        ].join(";"),
        "-map", "[out]",
        "-frames:v", "1",
        outPath,
      ],
      { stdio: "pipe", timeout: 25_000, windowsHide: true }
    );
  } else {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i", basePath,
        "-vf", `scale=${dims.w}:${dims.h}:force_original_aspect_ratio=increase,crop=${dims.w}:${dims.h},gblur=sigma=2.5,${textChain}`,
        "-frames:v", "1",
        outPath,
      ],
      { stdio: "pipe", timeout: 25_000, windowsHide: true }
    );
  }
  try { fs.unlinkSync(basePath); } catch { /* ignore */ }

  const projectJson = {
    schema: "FRAYMUS-THUMBNAIL-PROJECT/1",
    id,
    template_id,
    aspect,
    resolution: `${dims.w}x${dims.h}`,
    theme_hex: cleanHex,
    honest_numbers_guardrail: !hasRealStat,
    layers: [
      { id: "bg", kind: "backdrop", blur_sigma: 2.5, source: rawUrl || "procedural" },
      { id: "pill", kind: "badge", text: pill_label, fill: cleanHex },
      { id: "headline", kind: "text", lines: [headline_line1, headline_line2], stroke: 7 },
      { id: "stat_card", kind: "proof_card", label: displayStatLabel, value: displayStatValue, placeholder_warning: !hasRealStat },
      ...(twin ? [{ id: "subject", kind: "sticker_cutout", twin_name: twin.name, face_punch: Boolean(face_punch) }] : []),
    ],
  };

  const projFile = `${id}_THUMBNAIL_PROJECT.json`;
  fs.writeFileSync(path.join(mediaDir, projFile), JSON.stringify(projectJson, null, 2), "utf8");

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Thumbnail Forge: ${headline_line1} ${headline_line2}`,
    author: "FRAYMUS Thumbnail Forge v6.8",
    asset_url: `/api/media-files/${outFile}`,
    note: `${template_id} · ${dims.w}x${dims.h} · ${projectJson.layers.length} layers`,
  });

  const zipFile = `${id}_thumbnail_forge_pack.zip`;
  const zipBuf = buildZipBuffer([
    { name: outFile, data: fs.readFileSync(outPath) },
    { name: "THUMBNAIL_PROJECT.json", data: JSON.stringify(projectJson, null, 2) },
  ]);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const item = {
    id,
    template_id,
    aspect,
    resolution: `${dims.w}x${dims.h}`,
    headline: `${headline_line1} ${headline_line2}`,
    honest_placeholder_warning: !hasRealStat,
    image_url: `/api/media-files/${outFile}`,
    project_url: `/api/media-files/${projFile}`,
    zip_url: `/api/media-files/${zipFile}`,
    zip_kb: Math.round(zipBuf.length / 1024),
    layers_count: projectJson.layers.length,
    fx_id: glyph.fx_id,
    created_at: new Date().toISOString(),
  };

  saveList(db, "thumb_forge_v68", [item, ...listSaved(db, "thumb_forge_v68")]);
  return { thumbnail: item };
}

// ========================================================================= 2. Physical Merch & Stencil Studio (Vinyl SVG, Mirrored HTV, Warhol 4-Panel, 3D Relief .stl)
function sampleGrayGrid(imagePath, gridW = 32, gridH = 32) {
  const raw = execFileSync(
    "ffmpeg",
    [
      "-v", "error",
      "-i", imagePath,
      "-vf", `scale=${gridW}:${gridH}:flags=area,format=gray`,
      "-f", "rawvideo",
      "-pix_fmt", "gray",
      "-",
    ],
    { maxBuffer: 1024 * 1024, timeout: 15_000, windowsHide: true }
  );
  return new Uint8Array(raw);
}

export function buildVinylCutSvg(grid, w, h, { tones = 2, mirrored = false, title = "Stencil" } = {}) {
  const cell = 10;
  const palette = tones === 1 ? ["#111111"] : tones === 2 ? ["#111111", "#64748b"] : ["#0f172a", "#475569", "#94a3b8"];

  // Trace closed continuous contour vector paths per tone layer (Cricut/Silhouette plotter-ready, zero pixel <rect> grid)
  const layers = [];
  for (let toneIdx = 0; toneIdx < palette.length; toneIdx++) {
    const inside = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      const gx = mirrored ? w - 1 - x : x;
      const lum = grid[y * w + gx] ?? 255;
      const level = Math.floor((lum / 256) * (palette.length + 1));
      return level === toneIdx;
    };

    const nextMap = new Map();
    const addEdge = (x0, y0, x1, y1) => {
      const k = `${x0},${y0}`;
      if (!nextMap.has(k)) nextMap.set(k, []);
      nextMap.get(k).push([x1, y1]);
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!inside(x, y)) continue;
        if (!inside(x, y - 1)) addEdge(x, y, x + 1, y);
        if (!inside(x + 1, y)) addEdge(x + 1, y, x + 1, y + 1);
        if (!inside(x, y + 1)) addEdge(x + 1, y + 1, x, y + 1);
        if (!inside(x - 1, y)) addEdge(x, y + 1, x, y);
      }
    }

    const pathParts = [];
    for (const [startKey, targets] of nextMap.entries()) {
      while (targets.length > 0) {
        const [sx, sy] = startKey.split(",").map(Number);
        const loop = [[sx, sy]];
        let [cx, cy] = targets.pop();
        let guard = w * h * 4 + 16;
        while ((cx !== sx || cy !== sy) && guard-- > 0) {
          loop.push([cx, cy]);
          const outs = nextMap.get(`${cx},${cy}`);
          if (!outs || outs.length === 0) break;
          [cx, cy] = outs.pop();
        }
        // Collapse collinear intermediate vertices for clean plotter cut lines
        const simplified = [];
        for (let i = 0; i < loop.length; i++) {
          const prev = loop[(i - 1 + loop.length) % loop.length];
          const curr = loop[i];
          const next = loop[(i + 1) % loop.length];
          const collinearX = prev[0] === curr[0] && curr[0] === next[0];
          const collinearY = prev[1] === curr[1] && curr[1] === next[1];
          if (!collinearX && !collinearY) simplified.push(curr);
        }
        if (simplified.length >= 3) {
          const cmds = simplified.map(([px, py], idx) => `${idx === 0 ? "M" : "L"}${px * cell} ${py * cell}`);
          pathParts.push(`${cmds.join(" ")} Z`);
        }
      }
    }

    if (pathParts.length > 0) {
      layers.push(
        `  <g id="tone-layer-${toneIdx + 1}" data-tone="${toneIdx + 1}">\n    <path d="${pathParts.join(" ")}" fill="${palette[toneIdx]}" fill-rule="evenodd"/>\n  </g>`
      );
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * cell} ${h * cell}" width="${w * cell}" height="${h * cell}">
  <title>${title}${mirrored ? " (HTV MIRRORED)" : ""}</title>
${layers.join("\n")}
</svg>`;
}

export function buildReliefStlAscii(grid, w, h, { widthMm = 120, heightMm = 120, baseMm = 1.6, reliefMm = 2.4 } = {}) {
  const dx = widthMm / w;
  const dy = heightMm / h;
  const facets = [];

  const addTri = (a, b, c) => {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    facets.push(
      `  facet normal ${nx.toFixed(4)} ${ny.toFixed(4)} ${nz.toFixed(4)}`,
      `    outer loop`,
      `      vertex ${a[0].toFixed(3)} ${a[1].toFixed(3)} ${a[2].toFixed(3)}`,
      `      vertex ${b[0].toFixed(3)} ${b[1].toFixed(3)} ${b[2].toFixed(3)}`,
      `      vertex ${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)}`,
      `    endloop`,
      `  endfacet`
    );
  };
  const addQuad = (p0, p1, p2, p3) => {
    addTri(p0, p1, p2);
    addTri(p0, p2, p3);
  };

  // Build continuous (w+1) x (h+1) vertex height lattice (genus-0 closed 2-manifold: V - E + F = 2, zero T-junctions)
  const vTop = Array.from({ length: h + 1 }, (_, vy) =>
    Array.from({ length: w + 1 }, (_, vx) => {
      const px = Number((vx * dx).toFixed(3));
      const py = Number(((h - vy) * dy).toFixed(3));
      // Outer border vertices sit cleanly on baseMm; interior vertices sample surrounding grayscale darkness
      let z = baseMm;
      if (vx > 0 && vx < w && vy > 0 && vy < h) {
        const lum =
          ((grid[(vy - 1) * w + (vx - 1)] ?? 255) +
            (grid[(vy - 1) * w + vx] ?? 255) +
            (grid[vy * w + (vx - 1)] ?? 255) +
            (grid[vy * w + vx] ?? 255)) /
          4;
        const darkness = 1 - lum / 255;
        z = baseMm + (darkness > 0.2 ? darkness * reliefMm : 0);
      }
      return [px, py, Number(z.toFixed(3))];
    })
  );
  const vBot = Array.from({ length: h + 1 }, (_, vy) =>
    Array.from({ length: w + 1 }, (_, vx) => [
      Number((vx * dx).toFixed(3)),
      Number(((h - vy) * dy).toFixed(3)),
      0,
    ])
  );

  // Top (+Z) and Bottom (-Z) manifold surfaces
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      addQuad(vTop[y + 1][x], vTop[y + 1][x + 1], vTop[y][x + 1], vTop[y][x]);
      addQuad(vBot[y + 1][x], vBot[y][x], vBot[y][x + 1], vBot[y + 1][x + 1]);
    }
  }
  // 4 watertight perimeter walls sharing exact top & bottom lattice vertices
  for (let x = 0; x < w; x++) {
    addQuad(vBot[h][x], vBot[h][x + 1], vTop[h][x + 1], vTop[h][x]); // South (-Y)
    addQuad(vBot[0][x + 1], vBot[0][x], vTop[0][x], vTop[0][x + 1]); // North (+Y)
  }
  for (let y = 0; y < h; y++) {
    addQuad(vBot[y][0], vBot[y + 1][0], vTop[y + 1][0], vTop[y][0]); // West (-X)
    addQuad(vBot[y + 1][w], vBot[y][w], vTop[y][w], vTop[y + 1][w]); // East (+X)
  }

  return `solid fraymus_stencil_relief\n${facets.join("\n")}\nendsolid fraymus_stencil_relief\n`;
}

export function generateStencilMerchPackCore(
  db,
  mediaDir,
  {
    title = "EyeOverThink Merch Stencil",
    source_image_url = "",
    tones = 3,
    bed_mm = 180,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const id = `merch_${crypto.randomBytes(4).toString("hex")}`;
  const cleanTones = Math.max(1, Math.min(3, Number(tones) || 3));
  const cleanBed = Math.max(60, Math.min(300, Number(bed_mm) || 180));

  let srcPath = "";
  const rawUrl = String(source_image_url || "").trim();
  if (rawUrl.startsWith("/api/media-files/")) {
    const cand = path.join(mediaDir, path.basename(rawUrl));
    if (fs.existsSync(cand)) srcPath = cand;
  }
  if (!srcPath) {
    const twins = listDigitalTwins(db, mediaDir);
    const firstImg = twins.find((t) => t.image_url?.startsWith("/api/media-files/"))?.image_url;
    if (firstImg) {
      const cand = path.join(mediaDir, path.basename(firstImg));
      if (fs.existsSync(cand)) srcPath = cand;
    }
  }
  let tempSeed = "";
  if (!srcPath) {
    tempSeed = path.join(mediaDir, `${id}_seed.png`);
    execFileSync(
      "ffmpeg",
      [
        "-y", "-f", "lavfi", "-i", "color=c=white:s=512x512:d=1",
        "-vf", "drawbox=x=96:y=96:w=320:h=320:color=black:t=fill,drawbox=x=160:y=160:w=192:h=192:color=0x666666:t=fill,drawbox=x=216:y=216:w=80:h=80:color=white:t=fill",
        "-frames:v", "1", tempSeed,
      ],
      { stdio: "pipe", timeout: 15_000, windowsHide: true }
    );
    srcPath = tempSeed;
  }

  // 1. Mirrored HTV Transfer PNG
  const htvPngFile = `${id}_HTV_SHIRT_MIRRORED.png`;
  const htvPngPath = path.join(mediaDir, htvPngFile);
  execFileSync(
    "ffmpeg",
    [
      "-y", "-i", srcPath,
      "-vf", "scale=768:768:force_original_aspect_ratio=increase,crop=768:768,format=gray,eq=contrast=2.2,hflip",
      "-frames:v", "1", htvPngPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );

  // 2. Warhol 4-Panel Pop-Art Canvas Mockup PNG
  const warholFile = `${id}_WARHOL_4PANEL.png`;
  const warholPath = path.join(mediaDir, warholFile);
  execFileSync(
    "ffmpeg",
    [
      "-y", "-i", srcPath,
      "-filter_complex",
      [
        "[0:v]scale=384:384:force_original_aspect_ratio=increase,crop=384:384,eq=contrast=1.6:saturation=1.8,split=4[a][b][c][d]",
        "[a]colorbalance=rs=0.35:gs=-0.15:bs=0.35[q1]",
        "[b]colorbalance=rs=-0.25:gs=0.30:bs=0.40[q2]",
        "[c]colorbalance=rs=0.40:gs=0.30:bs=-0.30[q3]",
        "[d]colorbalance=rs=-0.20:gs=0.40:bs=-0.10[q4]",
        "[q1][q2][q3][q4]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0[out]",
      ].join(";"),
      "-map", "[out]", "-frames:v", "1", warholPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );

  // 3. Vector Vinyl Cut SVG + Mirrored HTV SVG + Real 3D-Printable Relief .stl
  const grid = sampleGrayGrid(srcPath, 32, 32);
  const vinylSvg = buildVinylCutSvg(grid, 32, 32, { tones: cleanTones, mirrored: false, title });
  const htvSvg = buildVinylCutSvg(grid, 32, 32, { tones: 1, mirrored: true, title });
  const reliefStl = buildReliefStlAscii(grid, 32, 32, { widthMm: cleanBed, heightMm: cleanBed });

  const vinylSvgFile = `${id}_VINYL_CUT.svg`;
  const htvSvgFile = `${id}_HTV_SHIRT_MIRRORED.svg`;
  const stlFile = `${id}_RELIEF_LAYER_3D.stl`;
  fs.writeFileSync(path.join(mediaDir, vinylSvgFile), vinylSvg, "utf8");
  fs.writeFileSync(path.join(mediaDir, htvSvgFile), htvSvg, "utf8");
  fs.writeFileSync(path.join(mediaDir, stlFile), reliefStl, "utf8");

  if (tempSeed) {
    try { fs.unlinkSync(tempSeed); } catch { /* ignore */ }
  }

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Stencil Merch Pack: ${title}`,
    author: "FRAYMUS Stencil Studio v6.8",
    asset_url: `/api/media-files/${warholFile}`,
    note: `${cleanTones}-tone Vinyl SVG + Mirrored HTV + Warhol 4-Panel + ${cleanBed}mm 3D Relief STL`,
  });

  const zipFile = `${id}_stencil_merch_pack.zip`;
  const zipBuf = buildZipBuffer([
    { name: "VINYL_CUT.svg", data: vinylSvg },
    { name: "HTV_SHIRT_MIRRORED.svg", data: htvSvg },
    { name: "HTV_SHIRT_MIRRORED.png", data: fs.readFileSync(htvPngPath) },
    { name: "WARHOL_4PANEL.png", data: fs.readFileSync(warholPath) },
    { name: "RELIEF_LAYER_3D.stl", data: reliefStl },
  ]);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const pack = {
    id,
    title: String(title || "Merch Stencil Pack").trim(),
    tones: cleanTones,
    bed_mm: cleanBed,
    warhol_url: `/api/media-files/${warholFile}`,
    htv_png_url: `/api/media-files/${htvPngFile}`,
    vinyl_svg_url: `/api/media-files/${vinylSvgFile}`,
    htv_svg_url: `/api/media-files/${htvSvgFile}`,
    stl_url: `/api/media-files/${stlFile}`,
    stl_kb: Math.round(Buffer.byteLength(reliefStl, "utf8") / 1024),
    zip_url: `/api/media-files/${zipFile}`,
    zip_kb: Math.round(zipBuf.length / 1024),
    fx_id: glyph.fx_id,
    created_at: new Date().toISOString(),
  };

  saveList(db, "stencil_merch_v68", [pack, ...listSaved(db, "stencil_merch_v68")]);
  return { merch: pack };
}

// ========================================================================= 3. 2-Bit Game Boy & Comic Video Recipes + ai_tools_log.txt
function synthesizeGameBoyPulseWav(outWavPath, durationSec = 6) {
  const sr = 44100;
  const totalSamples = Math.floor(sr * durationSec);
  const buf = Buffer.alloc(44 + totalSamples * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + totalSamples * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(totalSamples * 4, 40);

  const notes = [330, 392, 440, 523.25, 440, 392, 493.88, 587.33];
  const bass = [130.81, 146.83, 164.81, 196.0];
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const step = Math.floor(t * 6);
    const freq = notes[step % notes.length];
    const bFreq = bass[Math.floor(t * 2) % bass.length];
    const pulse = (t * freq) % 1 < 0.25 ? 0.22 : -0.22; // 25% duty cycle Game Boy pulse wave
    const tri = (Math.abs(((t * bFreq) % 1) * 4 - 2) - 1) * 0.16;
    const env = Math.max(0.1, 1 - ((t * 6) % 1) * 0.55);
    const s = Math.max(-0.95, Math.min(0.95, (pulse * env + tri) * 0.85));
    const pcm = Math.round(s * 32767);
    buf.writeInt16LE(pcm, 44 + i * 4);
    buf.writeInt16LE(pcm, 44 + i * 4 + 2);
  }
  fs.writeFileSync(outWavPath, buf);
}

export function renderRetroRecipeVideoCore(
  db,
  mediaDir,
  {
    recipe_id = "2bit-gameboy",
    title = "FRAYMUS 2-Bit Pocket Edition",
    dialog_line = "ZERO CLOUD BILLS! RUNNING 100% LOCALLY ON YOUR OWN HARDWARE.",
    duration_sec = 5,
    source_video_url = "",
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const id = `rcp_${crypto.randomBytes(4).toString("hex")}`;
  const dur = Math.max(3, Math.min(12, Number(duration_sec) || 5));
  const fontOpt = resolveFontOpt();

  const wavPath = path.join(mediaDir, `${id}_chiptune.wav`);
  synthesizeGameBoyPulseWav(wavPath, dur);

  const mp4File = `${id}_${recipe_id}.mp4`;
  const mp4Path = path.join(mediaDir, mp4File);
  const safeTitle = escapeDrawtext(title);
  const safeLine = escapeDrawtext(dialog_line);

  let srcAbs = "";
  if (String(source_video_url || "").startsWith("/api/media-files/")) {
    const cand = path.join(mediaDir, path.basename(source_video_url));
    if (fs.existsSync(cand)) srcAbs = cand;
  }

  let vf;
  if (recipe_id === "2bit-gameboy") {
    // Authentic 4-shade olive Game Boy LCD quantization (240x135 -> nearest-neighbor 1280x720) + RPG dialog box
    vf = [
      "scale=240:135:flags=area",
      "format=gray",
      "lut=y='if(lt(val,64),32,if(lt(val,128),96,if(lt(val,192),160,224)))'",
      "format=rgb24",
      "lutrgb=r='if(lt(val,64),15,if(lt(val,128),48,if(lt(val,192),139,155)))':g='if(lt(val,64),56,if(lt(val,128),98,if(lt(val,192),172,188)))':b='if(lt(val,64),15,if(lt(val,128),48,if(lt(val,192),15,15)))'",
      "scale=1280:720:flags=neighbor",
      "drawbox=x=40:y=500:w=1200:h=180:color=0x0f380f@0.95:t=fill",
      "drawbox=x=48:y=508:w=1184:h=164:color=0x9bbc0f:t=6",
      `drawtext=${fontOpt}text='${safeTitle}':x=80:y=530:fontsize=30:fontcolor=0x9bbc0f`,
      `drawtext=${fontOpt}text='${safeLine}':x=80:y=585:fontsize=26:fontcolor=0x8bac0f`,
      "format=yuv420p",
    ].join(",");
  } else if (recipe_id === "motion-comic") {
    vf = [
      "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=contrast=1.5:saturation=1.7",
      "drawbox=x=24:y=24:w=1232:h=672:color=black:t=14",
      "drawbox=x=60:y=46:w=520:h=64:color=0xfacc15:t=fill",
      "drawbox=x=60:y=46:w=520:h=64:color=black:t=5",
      `drawtext=${fontOpt}text='${safeTitle}':x=82:y=63:fontsize=28:fontcolor=black`,
      "drawbox=x=60:y=560:w=1160:h=105:color=white@0.95:t=fill",
      "drawbox=x=60:y=560:w=1160:h=105:color=black:t=6",
      `drawtext=${fontOpt}text='${safeLine}':x=84:y=595:fontsize=26:fontcolor=black`,
      "format=yuv420p",
    ].join(",");
  } else {
    vf = [
      "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,eq=brightness=-0.10:saturation=1.35",
      "drawbox=x=70:y=80:w=1140:h=110:color=0x0f172a@0.88:t=fill",
      `drawtext=${fontOpt}text='${safeTitle}':x=100:y=112:fontsize=42:fontcolor=0x38bdf8`,
      "drawbox=x=70:y=540:w=1140:h=100:color=0x0f172a@0.90:t=fill",
      `drawtext=${fontOpt}text='${safeLine}':x=100:y=575:fontsize=26:fontcolor=white`,
      "format=yuv420p",
    ].join(",");
  }

  const ffInput = srcAbs
    ? ["-stream_loop", "2", "-t", String(dur), "-i", srcAbs]
    : ["-f", "lavfi", "-i", `testsrc2=s=640x360:r=30:d=${dur}`];

  execFileSync(
    "ffmpeg",
    [
      "-y",
      ...ffInput,
      "-i", wavPath,
      "-vf", vf,
      "-af", "loudnorm=I=-14:TP=-1.5:LRA=9",
      "-t", String(dur),
      "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
      mp4Path,
    ],
    { stdio: "pipe", timeout: 45_000, windowsHide: true }
  );

  const ebu = measureEbuR128(mp4Path);
  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Recipe ${recipe_id}: ${title}`,
    author: "FRAYMUS Creative Forge v6.8",
    asset_url: `/api/media-files/${mp4File}`,
    note: `${recipe_id} · ${dur}s · ${ebu?.integrated_lufs ?? -14} LUFS`,
  });

  // Auto-generated AI Tools Disclosure Log (from fraymus-video-studio)
  const aiToolsLog = [
    `# AI Tools & Sovereign Disclosure Log (ai_tools_log.txt)`,
    `Generated: ${new Date().toISOString()}`,
    `Title: ${title}`,
    `Recipe: ${recipe_id}`,
    `Cloud APIs Used: NONE ($0.00)`,
    `Video Pipeline: Local FFmpeg deterministic pixel/comic filtergraph (1280x720 @ 30fps)`,
    `Audio Pipeline: Pure-Node.js 44.1kHz Stereo 25%-Duty Pulse-Wave Chiptune + EBU R128 (${ebu?.integrated_lufs ?? -14} LUFS)`,
    `Cryptographic Provenance (Ed25519): ${glyph.fx_id}`,
    `GlyphSmith Stamp: ${glyph.stamped_glyph}`,
    ``,
  ].join("\n");

  const logFile = `${id}_ai_tools_log.txt`;
  fs.writeFileSync(path.join(mediaDir, logFile), aiToolsLog, "utf8");

  const zipFile = `${id}_${recipe_id}_kit.zip`;
  const zipBuf = buildZipBuffer([
    { name: mp4File, data: fs.readFileSync(mp4Path) },
    { name: "ai_tools_log.txt", data: aiToolsLog },
  ]);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);
  try { fs.unlinkSync(wavPath); } catch { /* ignore */ }

  const rec = {
    id,
    recipe_id,
    title: String(title || "Retro Recipe Video").trim(),
    duration_sec: dur,
    measured_lufs: ebu?.integrated_lufs ?? -14.0,
    video_url: `/api/media-files/${mp4File}`,
    ai_tools_log_url: `/api/media-files/${logFile}`,
    ai_tools_log: aiToolsLog,
    zip_url: `/api/media-files/${zipFile}`,
    zip_kb: Math.round(zipBuf.length / 1024),
    fx_id: glyph.fx_id,
    created_at: new Date().toISOString(),
  };

  saveList(db, "retro_recipes_v68", [rec, ...listSaved(db, "retro_recipes_v68")]);
  return { render: rec };
}

export function getCreativeForgeExpansionContext(db, mediaDir) {
  return {
    thumb_templates: THUMB_TEMPLATES,
    video_recipes: VIDEO_RECIPES,
    available_videos: listAvailableBackdropVideos(mediaDir),
    available_images: listVaultImages(mediaDir),
    digital_twins: listDigitalTwins(db, mediaDir),
    thumbnails: listSaved(db, "thumb_forge_v68"),
    merch_packs: listSaved(db, "stencil_merch_v68"),
    recipe_renders: listSaved(db, "retro_recipes_v68"),
  };
}

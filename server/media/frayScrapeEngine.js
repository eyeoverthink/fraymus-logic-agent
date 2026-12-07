// FRAYMUS v9.9.0 — fray-scrape Core Engine (Stage Designer)
// 1. Native Windows/POSIX glob expansion (*.jpg, folder/*.png) safely jailed inside baseDir/workspaceDir
// 2. Background removal -> transparent RGBA PNG + real Contour-Traced Vector SVG (Marching-Squares + RDP)
// 3. 9-Zone Tactile Placement Grid (|1,2,3| / |4,5,6| / |7,8,9|) alpha-compositing onto a base layer image

import fs from "node:fs";
import path from "node:path";
import { resolveWorkspacePath } from "../team/workspace.js";
import { ffprobeVideoAsync, runFfmpegBinaryAsync } from "./asyncFfmpeg.js";
import { extractImageBackgroundCore } from "./backgroundExtractor.js";

const SUPPORTED_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"]);
const GENERATED_RE = /_(?:fg|bg|bg_clean|mask)\.png$/i;

// 3x3 tactile grid:
// |1, 2, 3|  row 0 (top)
// |4, 5, 6|  row 1 (middle)
// |7, 8, 9|  row 2 (bottom)
// Logical percentage coordinates match the intuitive 9-zone layout:
// col 0 -> 25% X (left-center), col 1 -> 50% X (center), col 2 -> 75% X (right-center)
// row 0 -> +25% Y (top), row 1 -> 0% Y (middle-center), row 2 -> -25% Y (bottom)
export const GRID_POSITIONS = {
  1: { slot: 1, label: "top-left", col: 0, row: 0, normX: 0.2, normY: 0.2, displayCoord: [25, 25] },
  2: { slot: 2, label: "top-center", col: 1, row: 0, normX: 0.5, normY: 0.2, displayCoord: [50, 25] },
  3: { slot: 3, label: "top-right", col: 2, row: 0, normX: 0.8, normY: 0.2, displayCoord: [75, 25] },
  4: { slot: 4, label: "middle-left", col: 0, row: 1, normX: 0.2, normY: 0.5, displayCoord: [25, 0] },
  5: { slot: 5, label: "center", col: 1, row: 1, normX: 0.5, normY: 0.5, displayCoord: [50, 0] },
  6: { slot: 6, label: "middle-right", col: 2, row: 1, normX: 0.8, normY: 0.5, displayCoord: [75, 0] },
  7: { slot: 7, label: "bottom-left", col: 0, row: 2, normX: 0.2, normY: 0.8, displayCoord: [25, -25] },
  8: { slot: 8, label: "bottom-center", col: 1, row: 2, normX: 0.5, normY: 0.8, displayCoord: [50, -25] },
  9: { slot: 9, label: "bottom-right", col: 2, row: 2, normX: 0.8, normY: 0.8, displayCoord: [75, -25] },
};

export function renderAsciiGrid(occupiedSlots = [], activeSlot = null) {
  const occSet = new Set((Array.isArray(occupiedSlots) ? occupiedSlots : [occupiedSlots]).map((n) => Number(n)));
  const cell = (n) => {
    if (activeSlot !== null && Number(activeSlot) === n) return "X";
    if (occSet.has(n)) return "X";
    return String(n);
  };
  return [
    `|${cell(1)}, ${cell(2)}, ${cell(3)}|`,
    `|${cell(4)}, ${cell(5)}, ${cell(6)}|`,
    `|${cell(7)}, ${cell(8)}, ${cell(9)}|`,
  ].join("\n");
}

export function computeGridPlacement({ slot = 5, canvasWidth = 1280, canvasHeight = 720, layerWidth = 320, layerHeight = 240, offsetX = 0, offsetY = 0 } = {}) {
  const s = Number(slot);
  const spec = GRID_POSITIONS[s];
  if (!spec) {
    throw new Error(`Invalid grid position "${slot}". Choose an integer 1..9.`);
  }
  const centerX = Math.round(canvasWidth * spec.normX + Number(offsetX || 0));
  const centerY = Math.round(canvasHeight * spec.normY + Number(offsetY || 0));
  const xPx = Math.max(0, Math.min(Math.max(0, canvasWidth - layerWidth), Math.round(centerX - layerWidth / 2)));
  const yPx = Math.max(0, Math.min(Math.max(0, canvasHeight - layerHeight), Math.round(centerY - layerHeight / 2)));
  return {
    slot: spec.slot,
    label: spec.label,
    display_coord: spec.displayCoord,
    display_coord_str: `(${spec.displayCoord[0]}, ${spec.displayCoord[1]})`,
    center_px: [centerX, centerY],
    top_left_px: [xPx, yPx],
    ascii_grid: renderAsciiGrid([spec.slot], spec.slot),
    summary_line: `Save at position : ${spec.slot} : (${spec.displayCoord[0]}, ${spec.displayCoord[1]})`,
  };
}

function globToRegex(globName) {
  const escaped = globName.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`, "i");
}

function assertInsideRoot(resolvedRoot, candidate) {
  const real = fs.realpathSync(candidate);
  const rel = path.relative(resolvedRoot, real);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error("Path or symlink escape outside workspace root is prohibited.");
  }
  return { fullPath: real, relPath: rel.split(path.sep).join("/") };
}

/**
 * Safely expand single paths, directories, or glob patterns (e.g. "*.jpg", "shots/*.png")
 * inside a workspace root without shell expansion or path traversal.
 */
export function expandWorkspaceGlobs(workspaceDir, inputPattern = "*.jpg", { maxFiles = 25 } = {}) {
  fs.mkdirSync(workspaceDir, { recursive: true });
  const resolvedRoot = fs.realpathSync(path.resolve(workspaceDir));
  const patterns = Array.isArray(inputPattern) ? inputPattern : [String(inputPattern || "*.jpg")];
  const seen = new Set();
  const matched = [];

  for (const rawPat of patterns) {
    const clean = String(rawPat || "").trim().replace(/\\/g, "/");
    if (!clean) continue;
    if (clean.includes("\0") || clean.split("/").some((s) => s === "..")) {
      throw new Error(`Unsafe input pattern rejected: "${rawPat}"`);
    }
    const hasGlob = /[*?]/.test(clean);
    if (!hasGlob) {
      const target =
        clean === "." || clean === "/workspace" || clean === "/workspace/"
          ? { fullPath: resolvedRoot, relPath: "." }
          : resolveWorkspacePath(workspaceDir, clean);
      if (!fs.existsSync(target.fullPath)) {
        throw new Error(`Input file or folder not found: ${clean}`);
      }
      const st = fs.statSync(target.fullPath);
      if (st.isDirectory()) {
        const entries = fs.readdirSync(target.fullPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
        for (const ent of entries) {
          if (!ent.isFile()) continue;
          const ext = path.extname(ent.name).toLowerCase();
          if (!SUPPORTED_EXTS.has(ext) || GENERATED_RE.test(ent.name)) continue;
          const info = assertInsideRoot(resolvedRoot, path.join(target.fullPath, ent.name));
          if (!seen.has(info.fullPath) && matched.length < maxFiles) {
            seen.add(info.fullPath);
            matched.push(info);
          }
        }
      } else {
        const info = assertInsideRoot(resolvedRoot, target.fullPath);
        if (!seen.has(info.fullPath) && matched.length < maxFiles) {
          seen.add(info.fullPath);
          matched.push(info);
        }
      }
      continue;
    }

    // Split directory prefix and wildcard filename (e.g. "shots/*.jpg" or "*.jpg")
    const lastSlash = clean.lastIndexOf("/");
    const dirPart = lastSlash >= 0 ? clean.slice(0, lastSlash) : ".";
    const filePart = lastSlash >= 0 ? clean.slice(lastSlash + 1) : clean;
    if (/[*?]/.test(dirPart)) {
      throw new Error("Wildcards are supported in filenames only (e.g. shots/*.jpg), not parent directories.");
    }
    const dirTarget =
      !dirPart || dirPart === "." || dirPart === "/workspace"
        ? { fullPath: resolvedRoot }
        : resolveWorkspacePath(workspaceDir, dirPart);
    if (!fs.existsSync(dirTarget.fullPath) || !fs.statSync(dirTarget.fullPath).isDirectory()) {
      throw new Error(`Glob directory not found: ${dirPart}`);
    }
    const re = globToRegex(filePart);
    const entries = fs.readdirSync(dirTarget.fullPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (!ent.isFile()) continue;
      if (!re.test(ent.name)) continue;
      const ext = path.extname(ent.name).toLowerCase();
      if (!SUPPORTED_EXTS.has(ext) || GENERATED_RE.test(ent.name)) continue;
      const info = assertInsideRoot(resolvedRoot, path.join(dirTarget.fullPath, ent.name));
      if (!seen.has(info.fullPath) && matched.length < maxFiles) {
        seen.add(info.fullPath);
        matched.push(info);
      }
    }
  }

  return { root: resolvedRoot, files: matched };
}

function rdpSimplify(points, epsilon = 1.4) {
  if (points.length <= 3) return points;
  let maxDist = 0;
  let index = 0;
  const [x1, y1] = points[0];
  const [x2, y2] = points[points.length - 1];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const denom = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i];
    const dist = Math.abs(dy * px - dx * py + x2 * y1 - y2 * x1) / denom;
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, index + 1), epsilon);
    const right = rdpSimplify(points.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [points[0], points[points.length - 1]];
}

/**
 * Trace foreground RGBA image into a real scalable Vector SVG (Marching-Squares edge chains + RDP simplification).
 */
export function traceRgbaToVectorSvg(rgba, width, height, { maxDim = 256, epsilon = 1.35 } = {}) {
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const sw = Math.max(16, Math.round(width * scale));
  const sh = Math.max(16, Math.round(height * scale));
  const invX = width / sw;
  const invY = height / sh;

  // Build binary mask & average foreground color
  const mask = new Uint8Array(sw * sh);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let fgCount = 0;
  for (let y = 0; y < sh; y += 1) {
    const sy = Math.min(height - 1, Math.floor((y / sh) * height));
    for (let x = 0; x < sw; x += 1) {
      const sx = Math.min(width - 1, Math.floor((x / sw) * width));
      const o = (sy * width + sx) * 4;
      if (rgba[o + 3] >= 128) {
        mask[y * sw + x] = 1;
        rSum += rgba[o];
        gSum += rgba[o + 1];
        bSum += rgba[o + 2];
        fgCount += 1;
      }
    }
  }

  const fillHex =
    fgCount > 0
      ? `#${[rSum / fgCount, gSum / fgCount, bSum / fgCount]
          .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
          .join("")}`
      : "#111827";

  // Extract directed boundary segments around filled cells (clockwise outer, counter-clockwise holes)
  const edgeMap = new Map();
  const addEdge = (x0, y0, x1, y1) => {
    const k = `${x0},${y0}`;
    let list = edgeMap.get(k);
    if (!list) {
      list = [];
      edgeMap.set(k, list);
    }
    list.push([x1, y1]);
  };

  for (let y = 0; y < sh; y += 1) {
    for (let x = 0; x < sw; x += 1) {
      if (!mask[y * sw + x]) continue;
      if (y === 0 || !mask[(y - 1) * sw + x]) addEdge(x, y, x + 1, y);
      if (x === sw - 1 || !mask[y * sw + x + 1]) addEdge(x + 1, y, x + 1, y + 1);
      if (y === sh - 1 || !mask[(y + 1) * sw + x]) addEdge(x + 1, y + 1, x, y + 1);
      if (x === 0 || !mask[y * sw + x - 1]) addEdge(x, y + 1, x, y);
    }
  }

  const paths = [];
  for (const [startKey, nextList] of edgeMap.entries()) {
    while (nextList.length > 0) {
      const [sx, sy] = startKey.split(",").map(Number);
      const loop = [[sx, sy]];
      let cur = nextList.pop();
      let guard = 0;
      while (cur && guard < sw * sh * 4) {
        guard += 1;
        loop.push(cur);
        if (cur[0] === sx && cur[1] === sy) break;
        const k = `${cur[0]},${cur[1]}`;
        const list = edgeMap.get(k);
        if (!list || list.length === 0) break;
        cur = list.pop();
      }
      if (loop.length >= 4) {
        // Split closed loop into two open halves before RDP so start===end never collapses the contour
        const mid = Math.floor(loop.length / 2);
        const halfA = rdpSimplify(loop.slice(0, mid + 1), epsilon);
        const halfB = rdpSimplify(loop.slice(mid), epsilon);
        const simplified = halfA.slice(0, -1).concat(halfB.slice(0, -1));
        if (simplified.length >= 3) {
          const d =
            simplified
              .map(([px, py], idx) => `${idx === 0 ? "M" : "L"}${(px * invX).toFixed(1)},${(py * invY).toFixed(1)}`)
              .join(" ") + " Z";
          paths.push(d);
        }
      }
    }
  }

  const combinedD = paths.join(" ");
  const svg = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    `  <!-- Generated by FRAYMUS fray-scrape v9.9.0 (zero-dependency contour vector tracer) -->`,
    combinedD
      ? `  <path d="${combinedD}" fill="${fillHex}" fill-rule="evenodd" stroke="none"/>`
      : `  <!-- Empty foreground mask -->`,
    `</svg>`,
    "",
  ].join("\n");

  return { svg, path_count: paths.length, fill_hex: fillHex };
}

async function decodeImageRgba(imgPath) {
  const probe = await ffprobeVideoAsync(imgPath);
  const vStream = (probe?.streams || []).find((s) => s.width && s.height) || probe?.streams?.[0];
  const width = Number(vStream?.width || 0);
  const height = Number(vStream?.height || 0);
  if (!width || !height) throw new Error(`Unable to read image dimensions: ${path.basename(imgPath)}`);
  const dec = await runFfmpegBinaryAsync(
    ["-v", "error", "-i", imgPath, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
    { captureStdout: true, timeoutMs: 30_000, label: "scrape-decode" }
  );
  return { width, height, rgba: dec.stdoutBuffer.subarray(0, width * height * 4) };
}

async function decodeScaledRgba(imgPath, targetW, targetH) {
  const dec = await runFfmpegBinaryAsync(
    [
      "-v", "error",
      "-i", imgPath,
      "-vf", `scale=${targetW}:${targetH}:flags=lanczos`,
      "-frames:v", "1",
      "-f", "rawvideo",
      "-pix_fmt", "rgba",
      "-",
    ],
    { captureStdout: true, timeoutMs: 30_000, label: "scrape-scale" }
  );
  return dec.stdoutBuffer.subarray(0, targetW * targetH * 4);
}

async function encodeRgbaToPng(rgba, width, height, outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await runFfmpegBinaryAsync(
    [
      "-y", "-v", "error",
      "-f", "rawvideo", "-pix_fmt", "rgba",
      "-s", `${width}x${height}`,
      "-i", "-",
      "-frames:v", "1",
      outPath,
    ],
    { stdinBuffer: rgba, timeoutMs: 30_000, label: "scrape-encode" }
  );
}

function alphaCompositeOver(canvasRgba, canvasW, canvasH, fgRgba, fgW, fgH, offsetX, offsetY) {
  for (let y = 0; y < fgH; y += 1) {
    const cy = offsetY + y;
    if (cy < 0 || cy >= canvasH) continue;
    for (let x = 0; x < fgW; x += 1) {
      const cx = offsetX + x;
      if (cx < 0 || cx >= canvasW) continue;
      const fo = (y * fgW + x) * 4;
      const sa = fgRgba[fo + 3] / 255;
      if (sa <= 0) continue;
      const co = (cy * canvasW + cx) * 4;
      const da = canvasRgba[co + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) continue;
      canvasRgba[co] = Math.round((fgRgba[fo] * sa + canvasRgba[co] * da * (1 - sa)) / outA);
      canvasRgba[co + 1] = Math.round((fgRgba[fo + 1] * sa + canvasRgba[co + 1] * da * (1 - sa)) / outA);
      canvasRgba[co + 2] = Math.round((fgRgba[fo + 2] * sa + canvasRgba[co + 2] * da * (1 - sa)) / outA);
      canvasRgba[co + 3] = Math.round(outA * 255);
    }
  }
}

/**
 * Mode 1 (1 = vector / clear background):
 * Strips background from matched image(s) -> transparent PNG + optional real traced Vector SVG.
 */
export async function scrapeClearOrVectorCore({
  workspaceDir,
  inputPattern = "*.jpg",
  outputPath = "",
  vectorize = true,
  tolerance = 28,
  featherPx = 2,
  bgColorHex = "",
  engine = "auto",
  overwrite = true,
} = {}) {
  const { root, files } = expandWorkspaceGlobs(workspaceDir, inputPattern);
  if (files.length === 0) {
    throw new Error(`No matching images found for pattern "${inputPattern}"`);
  }

  let customSingleOut = "";
  let customOutDir = "";
  if (String(outputPath || "").trim()) {
    const resolvedOut = resolveWorkspacePath(workspaceDir, outputPath);
    if (files.length === 1 && /\.(?:png|svg)$/i.test(resolvedOut.fullPath)) {
      customSingleOut = resolvedOut.fullPath;
      fs.mkdirSync(path.dirname(customSingleOut), { recursive: true });
    } else {
      customOutDir = /\.(?:png|svg)$/i.test(resolvedOut.fullPath) ? path.dirname(resolvedOut.fullPath) : resolvedOut.fullPath;
      fs.mkdirSync(customOutDir, { recursive: true });
    }
  }

  const results = [];
  for (const item of files) {
    const outDirForItem = customOutDir || (customSingleOut ? path.dirname(customSingleOut) : path.dirname(item.fullPath));
    const relOutDir = path.relative(root, outDirForItem).split(path.sep).join("/") || ".";
    const bgRes = await extractImageBackgroundCore({
      workspaceDir: root,
      workspacePath: item.relPath,
      outputDir: relOutDir === "." ? "" : relOutDir,
      mode: "foreground",
      engine,
      tolerance,
      featherPx,
      bgColorHex,
      overwrite,
    });
    const first = bgRes.results[0];
    if (!first || first.error) {
      throw new Error(first?.error || `Background removal failed for ${item.relPath}`);
    }

    let pngFullPath = path.join(root, first.outputs.foreground);
    if (customSingleOut && /\.png$/i.test(customSingleOut) && path.resolve(pngFullPath) !== path.resolve(customSingleOut)) {
      fs.copyFileSync(pngFullPath, customSingleOut);
      try { fs.unlinkSync(pngFullPath); } catch { /* ignore */ }
      pngFullPath = customSingleOut;
    }

    let svgRelPath = "";
    let vectorInfo = null;
    if (vectorize) {
      const { width, height, rgba } = await decodeImageRgba(pngFullPath);
      const traced = traceRgbaToVectorSvg(rgba, width, height);
      const svgFullPath =
        customSingleOut && /\.svg$/i.test(customSingleOut)
          ? customSingleOut
          : pngFullPath.replace(/\.png$/i, ".svg");
      fs.writeFileSync(svgFullPath, traced.svg, "utf8");
      svgRelPath = path.relative(root, svgFullPath).split(path.sep).join("/");
      vectorInfo = { path_count: traced.path_count, fill_hex: traced.fill_hex };
    }

    results.push({
      source_path: item.relPath,
      width: first.width,
      height: first.height,
      detected_bg_hex: first.detected_bg_hex,
      png_path: path.relative(root, pngFullPath).split(path.sep).join("/"),
      svg_path: svgRelPath,
      vector: vectorInfo,
    });
  }

  return {
    ok: true,
    mode: vectorize ? "vector_and_clear_bg" : "clear_bg",
    count: results.length,
    results,
  };
}

/**
 * Mode 2 (2 = layer onto base image using 1..9 tactile grid):
 * Strips backgrounds from matched image(s), places each at its 1..9 grid slot, and alpha-composites onto baseLayerPath.
 */
export async function scrapeLayerGridCore({
  workspaceDir,
  inputPattern = "*.jpg",
  baseLayerPath,
  outputPath = "composite.png",
  positions = [5],
  scale = 0.42,
  offsetX = 0,
  offsetY = 0,
  tolerance = 28,
  featherPx = 2,
  bgColorHex = "",
  engine = "auto",
} = {}) {
  if (!baseLayerPath) {
    throw new Error("base_layer_path is required in layer mode.");
  }
  const { root, files } = expandWorkspaceGlobs(workspaceDir, inputPattern);
  if (files.length === 0) {
    throw new Error(`No matching source images found for pattern "${inputPattern}"`);
  }
  const baseTarget = resolveWorkspacePath(workspaceDir, baseLayerPath);
  if (!fs.existsSync(baseTarget.fullPath)) {
    throw new Error(`Base layer file not found: ${baseLayerPath}`);
  }
  const outTarget = resolveWorkspacePath(workspaceDir, outputPath);
  const safeScale = Math.max(0.08, Math.min(1.0, Number(scale) || 0.42));

  const base = await decodeImageRgba(baseTarget.fullPath);
  const canvasRgba = Buffer.from(base.rgba);
  const posList = Array.isArray(positions) ? positions : [positions];
  const occupiedSlots = [];
  const placements = [];

  for (let i = 0; i < files.length; i += 1) {
    const item = files[i];
    const slot = Number(posList[i] ?? posList[posList.length - 1] ?? 5);

    // Extract transparent foreground in temp buffer (without cluttering user folder)
    const tmpRelOut = `.fray_scrape_tmp_${process.pid}_${Date.now()}_${i}`;
    const tmpFullOut = path.join(root, tmpRelOut);
    let fgCutoutFull = "";
    try {
      const bgRes = await extractImageBackgroundCore({
        workspaceDir: root,
        workspacePath: item.relPath,
        outputDir: tmpRelOut,
        mode: "foreground",
        engine,
        tolerance,
        featherPx,
        bgColorHex,
        overwrite: true,
      });
      const first = bgRes.results[0];
      if (!first || first.error) {
        throw new Error(first?.error || `Failed background removal for ${item.relPath}`);
      }
      fgCutoutFull = path.join(root, first.outputs.foreground);

      const aspect = first.width / Math.max(1, first.height);
      const maxLayerW = Math.max(16, Math.round(base.width * safeScale));
      const maxLayerH = Math.max(16, Math.round(base.height * safeScale));
      let layerW = maxLayerW;
      let layerH = Math.max(16, Math.round(layerW / aspect));
      if (layerH > maxLayerH) {
        layerH = maxLayerH;
        layerW = Math.max(16, Math.round(layerH * aspect));
      }

      const scaledFg = await decodeScaledRgba(fgCutoutFull, layerW, layerH);
      const placement = computeGridPlacement({
        slot,
        canvasWidth: base.width,
        canvasHeight: base.height,
        layerWidth: layerW,
        layerHeight: layerH,
        offsetX,
        offsetY,
      });

      alphaCompositeOver(
        canvasRgba,
        base.width,
        base.height,
        scaledFg,
        layerW,
        layerH,
        placement.top_left_px[0],
        placement.top_left_px[1]
      );

      occupiedSlots.push(placement.slot);
      placements.push({
        layer_index: i + 1,
        source_path: item.relPath,
        layer_size: [layerW, layerH],
        ...placement,
      });
    } finally {
      try {
        fs.rmSync(tmpFullOut, { recursive: true, force: true });
      } catch {
        /* ignore cleanup */
      }
    }
  }

  await encodeRgbaToPng(canvasRgba, base.width, base.height, outTarget.fullPath);

  return {
    ok: true,
    mode: "layer_grid",
    base_layer_path: baseTarget.relPath,
    output_path: outTarget.relPath,
    canvas_size: [base.width, base.height],
    occupied_slots: occupiedSlots,
    ascii_grid: renderAsciiGrid(occupiedSlots),
    placements,
    summary_lines: placements.map((p) => p.summary_line),
  };
}

export function previewScrapeGridCore({ slots = [4], canvasWidth = 1280, canvasHeight = 720, scale = 0.42 } = {}) {
  const list = Array.isArray(slots) ? slots : [slots];
  const layerW = Math.round(canvasWidth * Math.max(0.08, Math.min(1, Number(scale) || 0.42)));
  const layerH = Math.round(canvasHeight * Math.max(0.08, Math.min(1, Number(scale) || 0.42)));
  const items = list.map((s) =>
    computeGridPlacement({ slot: s, canvasWidth, canvasHeight, layerWidth: layerW, layerHeight: layerH })
  );
  return {
    ok: true,
    canvas_size: [canvasWidth, canvasHeight],
    ascii_grid: renderAsciiGrid(items.map((i) => i.slot)),
    placements: items,
  };
}

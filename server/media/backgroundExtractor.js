// FRAYMUS v9.8.1 — In-Folder Sovereign Image Background Extractor & Clean-Plate Engine
// Extracts transparent subject cutouts (*_fg.png), knocked-out backgrounds (*_bg.png),
// seamless inpainted clean background plates (*_bg_clean.png), and soft alpha mattes (*_mask.png)
// directly from a single image or batch folder inside the path-jailed /workspace sandbox.
// Zero npm dependencies: built-in edge-aware multi-cluster CV + harmonic diffusion inpaint via async FFmpeg,
// plus optional local OpenCV GrabCut + Telea inpaint upgrade when requested & installed.

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { resolveWorkspacePath } from "../team/workspace.js";
import { ffprobeVideoAsync, runFfmpegBinaryAsync } from "./asyncFfmpeg.js";

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"]);
const GENERATED_SUFFIX_RE = /_(?:fg|bg|bg_clean|mask)\.png$/i;
const MAX_DIMENSION = 4096;
const MAX_PIXELS = 16_777_216; // 4096x4096 safety cap

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseHexColor(hex) {
  const clean = String(hex || "").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  const h = (v) => clampInt(v, 0, 255, 0).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function assertInsideRoot(resolvedRoot, candidatePath) {
  const realCandidate = fs.realpathSync(candidatePath);
  const rel = path.relative(resolvedRoot, realCandidate);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error("Symlink escape outside /workspace is prohibited.");
  }
  return { realPath: realCandidate, relPath: rel.split(path.sep).join("/") };
}

function resolveSafeTarget(workspaceDir, workspacePath = ".") {
  fs.mkdirSync(workspaceDir, { recursive: true });
  const resolvedRoot = fs.realpathSync(path.resolve(workspaceDir));
  const raw = String(workspacePath ?? ".").trim();
  if (!raw || raw === "." || raw === "/workspace" || raw === "/workspace/") {
    return { fullPath: resolvedRoot, relPath: ".", root: resolvedRoot };
  }
  return resolveWorkspacePath(workspaceDir, raw);
}

function collectWorkspaceImages(resolvedRoot, targetDir, { recursive = false, maxFiles = 25 } = {}) {
  const files = [];
  let truncated = false;

  const walk = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      let realInfo;
      try {
        realInfo = assertInsideRoot(resolvedRoot, full);
      } catch {
        // Explicitly reject symlink escapes during folder scan
        throw new Error(`Symlink escape outside /workspace is prohibited (${ent.name}).`);
      }
      const st = fs.statSync(realInfo.realPath);
      if (st.isDirectory()) {
        if (recursive) walk(realInfo.realPath);
        continue;
      }
      if (!st.isFile()) continue;
      const ext = path.extname(ent.name).toLowerCase();
      if (!IMAGE_EXTENSIONS.has(ext)) continue;
      if (GENERATED_SUFFIX_RE.test(ent.name)) continue;
      if (files.length >= maxFiles) {
        truncated = true;
        return;
      }
      files.push({ fullPath: realInfo.realPath, relPath: realInfo.relPath });
    }
  };

  walk(targetDir);
  return { files, truncated };
}

function estimateBorderPalette(rgba, w, h, explicitRgb = null) {
  if (explicitRgb) {
    return { clusters: [explicitRgb], borderVariance: 0 };
  }
  const samples = [];
  const rim = Math.max(1, Math.min(3, Math.floor(Math.min(w, h) * 0.015)));
  const strideX = Math.max(1, Math.floor(w / 120));
  const strideY = Math.max(1, Math.floor(h / 120));

  for (let y = 0; y < rim; y += 1) {
    for (let x = 0; x < w; x += strideX) {
      const i = (y * w + x) * 4;
      if (rgba[i + 3] > 20) samples.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
      const ib = ((h - 1 - y) * w + x) * 4;
      if (rgba[ib + 3] > 20) samples.push([rgba[ib], rgba[ib + 1], rgba[ib + 2]]);
    }
  }
  for (let x = 0; x < rim; x += 1) {
    for (let y = rim; y < h - rim; y += strideY) {
      const i = (y * w + x) * 4;
      if (rgba[i + 3] > 20) samples.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
      const ir = (y * w + (w - 1 - x)) * 4;
      if (rgba[ir + 3] > 20) samples.push([rgba[ir], rgba[ir + 1], rgba[ir + 2]]);
    }
  }
  if (!samples.length) {
    return { clusters: [[128, 128, 128]], borderVariance: 0 };
  }

  // Greedy quantized palette clustering (up to 4 dominant border colors)
  const buckets = new Map();
  for (const [r, g, b] of samples) {
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    let cur = buckets.get(key);
    if (!cur) {
      cur = { r: 0, g: 0, b: 0, count: 0 };
      buckets.set(key, cur);
    }
    cur.r += r;
    cur.g += g;
    cur.b += b;
    cur.count += 1;
  }

  const sorted = [...buckets.values()].sort((a, b) => b.count - a.count);
  const clusters = [];
  for (const b of sorted) {
    const c = [b.r / b.count, b.g / b.count, b.b / b.count];
    if (clusters.length === 0) {
      clusters.push(c);
      continue;
    }
    const minDist = Math.min(
      ...clusters.map((ex) => Math.hypot(c[0] - ex[0], c[1] - ex[1], c[2] - ex[2]))
    );
    if (minDist > 26 && b.count >= Math.max(3, samples.length * 0.04)) {
      clusters.push(c);
      if (clusters.length >= 4) break;
    }
  }

  // Compute average color dispersion from closest cluster
  let sumDist = 0;
  for (const [r, g, b] of samples) {
    let best = 1e9;
    for (const c of clusters) {
      const d = Math.hypot(r - c[0], g - c[1], b - c[2]);
      if (d < best) best = d;
    }
    sumDist += best;
  }
  return { clusters, borderVariance: sumDist / samples.length };
}

function minClusterDist(r, g, b, clusters) {
  let best = 1e9;
  for (let i = 0; i < clusters.length; i += 1) {
    const dr = r - clusters[i][0];
    const dg = g - clusters[i][1];
    const db = b - clusters[i][2];
    const d = Math.sqrt(dr * dr + dg * dg + db * db);
    if (d < best) best = d;
  }
  return best;
}

function computeSobelMagnitude(rgba, w, h) {
  const n = w * h;
  const luma = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const o = i * 4;
    luma[i] = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
  }
  const grad = new Float32Array(n);
  for (let y = 1; y < h - 1; y += 1) {
    const row = y * w;
    for (let x = 1; x < w - 1; x += 1) {
      const tl = luma[row - w + x - 1];
      const tc = luma[row - w + x];
      const tr = luma[row - w + x + 1];
      const ml = luma[row + x - 1];
      const mr = luma[row + x + 1];
      const bl = luma[row + w + x - 1];
      const bc = luma[row + w + x];
      const br = luma[row + w + x + 1];
      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      grad[row + x] = Math.sqrt(gx * gx + gy * gy) * 0.25;
    }
  }
  return grad;
}

function buildBuiltinAlphaMask(rgba, w, h, { tolerance = 28, featherPx = 2, explicitRgb = null } = {}) {
  const n = w * h;
  const { clusters } = estimateBorderPalette(rgba, w, h, explicitRgb);
  const grad = computeSobelMagnitude(rgba, w, h);

  const visited = new Uint8Array(n);
  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;

  const seedTol = tolerance * 1.18;
  const edgeBarrier = Math.max(26, tolerance * 1.45);
  const stepTol = Math.max(14, tolerance * 0.85);

  const trySeed = (idx) => {
    if (visited[idx]) return;
    const o = idx * 4;
    if (rgba[o + 3] < 16 || minClusterDist(rgba[o], rgba[o + 1], rgba[o + 2], clusters) <= seedTol) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x += 1) {
    trySeed(x);
    trySeed((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y += 1) {
    trySeed(y * w);
    trySeed(y * w + (w - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const co = cur * 4;
    const cr = rgba[co];
    const cg = rgba[co + 1];
    const cb = rgba[co + 2];

    const checkNeighbor = (nx, ny) => {
      const ni = ny * w + nx;
      if (visited[ni]) return;
      const no = ni * 4;
      if (rgba[no + 3] < 16) {
        visited[ni] = 1;
        isBg[ni] = 1;
        queue[tail++] = ni;
        return;
      }
      const nr = rgba[no];
      const ng = rgba[no + 1];
      const nb = rgba[no + 2];
      const dCluster = minClusterDist(nr, ng, nb, clusters);
      const dStep = Math.hypot(nr - cr, ng - cg, nb - cb);
      const matchesBg =
        (dCluster <= tolerance && grad[ni] <= edgeBarrier && dStep <= stepTol) ||
        (dCluster <= tolerance * 0.58 && dStep <= stepTol * 1.15);
      if (matchesBg) {
        visited[ni] = 1;
        isBg[ni] = 1;
        queue[tail++] = ni;
      }
    };

    if (cx > 0) checkNeighbor(cx - 1, cy);
    if (cx + 1 < w) checkNeighbor(cx + 1, cy);
    if (cy > 0) checkNeighbor(cx, cy - 1);
    if (cy + 1 < h) checkNeighbor(cx, cy + 1);
  }

  // Raw foreground alpha (255 = fg, 0 = bg)
  let alpha = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    const origA = rgba[i * 4 + 3];
    alpha[i] = isBg[i] ? 0 : origA;
  }

  // Single-pass morphological despeckle (remove isolated 1px noise)
  const cleaned = new Uint8Array(alpha);
  for (let y = 1; y < h - 1; y += 1) {
    const row = y * w;
    for (let x = 1; x < w - 1; x += 1) {
      const idx = row + x;
      let fgNeighbors = 0;
      if (alpha[idx - w - 1] > 127) fgNeighbors += 1;
      if (alpha[idx - w] > 127) fgNeighbors += 1;
      if (alpha[idx - w + 1] > 127) fgNeighbors += 1;
      if (alpha[idx - 1] > 127) fgNeighbors += 1;
      if (alpha[idx + 1] > 127) fgNeighbors += 1;
      if (alpha[idx + w - 1] > 127) fgNeighbors += 1;
      if (alpha[idx + w] > 127) fgNeighbors += 1;
      if (alpha[idx + w + 1] > 127) fgNeighbors += 1;
      if (alpha[idx] === 0 && fgNeighbors >= 6) cleaned[idx] = 255;
      else if (alpha[idx] > 127 && fgNeighbors <= 1) cleaned[idx] = 0;
    }
  }
  alpha = cleaned;

  // Separable boundary-only feathering for smooth anti-aliased cutout edges
  const radius = clampInt(featherPx, 0, 8, 2);
  if (radius > 0) {
    const temp = new Float32Array(n);
    const blurred = new Uint8Array(n);
    const inv = 1 / (2 * radius + 1);
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        let sum = 0;
        for (let k = -radius; k <= radius; k += 1) {
          const sx = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
          sum += alpha[row + sx];
        }
        temp[row + x] = sum * inv;
      }
    }
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        let sum = 0;
        for (let k = -radius; k <= radius; k += 1) {
          const sy = y + k < 0 ? 0 : y + k >= h ? h - 1 : y + k;
          sum += temp[sy * w + x];
        }
        blurred[row + x] = Math.round(sum * inv);
      }
    }
    alpha = blurred;
  }

  return { alpha, primaryBgRgb: clusters[0] || [128, 128, 128] };
}

function buildCleanBackgroundPlate(rgba, alpha, w, h, fallbackRgb) {
  // Fast coarse-grid harmonic diffusion inpainting across foreground mask (alpha > 48)
  const scale = Math.min(1, 256 / Math.max(w, h));
  const sw = Math.max(16, Math.round(w * scale));
  const sh = Math.max(16, Math.round(h * scale));
  const sn = sw * sh;

  const rGrid = new Float32Array(sn);
  const gGrid = new Float32Array(sn);
  const bGrid = new Float32Array(sn);
  const fixed = new Uint8Array(sn);

  for (let sy = 0; sy < sh; sy += 1) {
    const y = Math.min(h - 1, Math.floor((sy / sh) * h));
    for (let sx = 0; sx < sw; sx += 1) {
      const x = Math.min(w - 1, Math.floor((sx / sw) * w));
      const si = sy * sw + sx;
      const o = (y * w + x) * 4;
      const a = alpha[y * w + x];
      if (a <= 48 && rgba[o + 3] > 20) {
        rGrid[si] = rgba[o];
        gGrid[si] = rgba[o + 1];
        bGrid[si] = rgba[o + 2];
        fixed[si] = 1;
      } else {
        rGrid[si] = fallbackRgb[0];
        gGrid[si] = fallbackRgb[1];
        bGrid[si] = fallbackRgb[2];
      }
    }
  }

  const nextR = new Float32Array(rGrid);
  const nextG = new Float32Array(gGrid);
  const nextB = new Float32Array(bGrid);
  for (let iter = 0; iter < 48; iter += 1) {
    for (let sy = 0; sy < sh; sy += 1) {
      const row = sy * sw;
      for (let sx = 0; sx < sw; sx += 1) {
        const si = row + sx;
        if (fixed[si]) continue;
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let cnt = 0;
        if (sx > 0) {
          sr += rGrid[si - 1];
          sg += gGrid[si - 1];
          sb += bGrid[si - 1];
          cnt += 1;
        }
        if (sx + 1 < sw) {
          sr += rGrid[si + 1];
          sg += gGrid[si + 1];
          sb += bGrid[si + 1];
          cnt += 1;
        }
        if (sy > 0) {
          sr += rGrid[si - sw];
          sg += gGrid[si - sw];
          sb += bGrid[si - sw];
          cnt += 1;
        }
        if (sy + 1 < sh) {
          sr += rGrid[si + sw];
          sg += gGrid[si + sw];
          sb += bGrid[si + sw];
          cnt += 1;
        }
        nextR[si] = sr / cnt;
        nextG[si] = sg / cnt;
        nextB[si] = sb / cnt;
      }
    }
    rGrid.set(nextR);
    gGrid.set(nextG);
    bGrid.set(nextB);
  }

  // Bilinearly composite inpainted background into masked foreground pixels
  const out = Buffer.from(rgba);
  for (let y = 0; y < h; y += 1) {
    const gy = (y / Math.max(1, h - 1)) * (sh - 1);
    const y0 = Math.floor(gy);
    const y1 = Math.min(sh - 1, y0 + 1);
    const ty = gy - y0;
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x;
      const a = alpha[idx];
      const o = idx * 4;
      if (a <= 12) {
        out[o + 3] = 255;
        continue;
      }
      const gx = (x / Math.max(1, w - 1)) * (sw - 1);
      const x0 = Math.floor(gx);
      const x1 = Math.min(sw - 1, x0 + 1);
      const tx = gx - x0;
      const i00 = y0 * sw + x0;
      const i10 = y0 * sw + x1;
      const i01 = y1 * sw + x0;
      const i11 = y1 * sw + x1;
      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;
      const ir = rGrid[i00] * w00 + rGrid[i10] * w10 + rGrid[i01] * w01 + rGrid[i11] * w11;
      const ig = gGrid[i00] * w00 + gGrid[i10] * w10 + gGrid[i01] * w01 + gGrid[i11] * w11;
      const ib = bGrid[i00] * w00 + bGrid[i10] * w10 + bGrid[i01] * w01 + bGrid[i11] * w11;
      const mix = a / 255;
      out[o] = clampInt(out[o] * (1 - mix) + ir * mix, 0, 255, 128);
      out[o + 1] = clampInt(out[o + 1] * (1 - mix) + ig * mix, 0, 255, 128);
      out[o + 2] = clampInt(out[o + 2] * (1 - mix) + ib * mix, 0, 255, 128);
      out[o + 3] = 255;
    }
  }
  return out;
}

async function tryOpenCvGrabCut({ srcPath, fgPath, bgPath, bgCleanPath, maskPath, mode, cleanPlate }) {
  const pyScript = [
    "import sys, json, cv2, numpy as np",
    "cfg = json.loads(sys.argv[1])",
    "img = cv2.imread(cfg['src'], cv2.IMREAD_UNCHANGED)",
    "if img is None: raise RuntimeError('cv2 failed to read image')",
    "if img.ndim == 2: img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)",
    "if img.shape[2] == 4: bgr = img[:, :, :3].copy()",
    "else: bgr = img.copy()",
    "h, w = bgr.shape[:2]",
    "mask = np.zeros((h, w), np.uint8)",
    "margin_x = max(2, int(w * 0.05))",
    "margin_y = max(2, int(h * 0.05))",
    "rect = (margin_x, margin_y, max(4, w - 2 * margin_x), max(4, h - 2 * margin_y))",
    "bgd = np.zeros((1, 65), np.float64)",
    "fgd = np.zeros((1, 65), np.float64)",
    "cv2.grabCut(bgr, mask, rect, bgd, fgd, 4, cv2.GC_INIT_WITH_RECT)",
    "fg_bin = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype('uint8')",
    "alpha = cv2.GaussianBlur(fg_bin, (5, 5), 0)",
    "fg_ratio = float(np.mean(alpha > 127))",
    "if cfg['fg']:",
    "  fg_rgba = np.dstack([bgr, alpha])",
    "  cv2.imwrite(cfg['fg'], fg_rgba)",
    "if cfg['bg']:",
    "  bg_rgba = np.dstack([bgr, 255 - alpha])",
    "  cv2.imwrite(cfg['bg'], bg_rgba)",
    "if cfg['bg_clean']:",
    "  inpaint_mask = cv2.dilate((alpha > 32).astype('uint8') * 255, np.ones((7, 7), np.uint8), iterations=1)",
    "  clean = cv2.inpaint(bgr, inpaint_mask, 5, cv2.INPAINT_TELEA)",
    "  cv2.imwrite(cfg['bg_clean'], clean)",
    "if cfg['mask']:",
    "  cv2.imwrite(cfg['mask'], alpha)",
    "print(json.dumps({'width': int(w), 'height': int(h), 'foreground_ratio': round(fg_ratio, 4)}))",
  ].join("\n");

  const payload = JSON.stringify({
    src: srcPath,
    fg: mode === "foreground" || mode === "both" ? fgPath : "",
    bg: mode === "background" || mode === "both" ? bgPath : "",
    bg_clean: (mode === "background" || mode === "both") && cleanPlate ? bgCleanPath : "",
    mask: mode === "mask" || mode === "both" ? maskPath : "",
  });

  return new Promise((resolve, reject) => {
    const child = spawn("python", ["-c", pyScript, payload], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      try { child.kill("SIGTERM"); } catch { /* ignore */ }
      reject(new Error("opencv_grabcut timed out"));
    }, 30_000);
    if (typeof timer.unref === "function") timer.unref();
    child.stdout.on("data", (d) => { out += d.toString("utf8"); });
    child.stderr.on("data", (d) => { err += d.toString("utf8"); });
    child.on("error", (e) => { clearTimeout(timer); reject(e); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        try {
          resolve(JSON.parse(out.trim().split(/\r?\n/).pop() || "{}"));
        } catch (parseErr) {
          reject(parseErr);
        }
      } else {
        reject(new Error(err.trim().slice(-300) || `python exited ${code}`));
      }
    });
  });
}

async function processSingleImage({
  resolvedRoot,
  srcFullPath,
  srcRelPath,
  outDirFullPath,
  mode,
  engine,
  tolerance,
  featherPx,
  explicitRgb,
  cleanPlate,
  overwrite,
}) {
  const t0 = Date.now();
  const baseName = path.basename(srcFullPath, path.extname(srcFullPath));
  const fgPath = path.join(outDirFullPath, `${baseName}_fg.png`);
  const bgPath = path.join(outDirFullPath, `${baseName}_bg.png`);
  const bgCleanPath = path.join(outDirFullPath, `${baseName}_bg_clean.png`);
  const maskPath = path.join(outDirFullPath, `${baseName}_mask.png`);

  const expectedPaths = [];
  if (mode === "foreground" || mode === "both") expectedPaths.push(fgPath);
  if (mode === "background" || mode === "both") {
    expectedPaths.push(bgPath);
    if (cleanPlate) expectedPaths.push(bgCleanPath);
  }
  if (mode === "mask" || mode === "both") expectedPaths.push(maskPath);

  if (!overwrite && expectedPaths.length > 0 && expectedPaths.every((p) => fs.existsSync(p))) {
    return {
      source_path: srcRelPath,
      skipped: true,
      reason: "Outputs already exist (set overwrite: true to regenerate)",
      outputs: {
        foreground: expectedPaths.includes(fgPath) ? path.relative(resolvedRoot, fgPath).split(path.sep).join("/") : "",
        background: expectedPaths.includes(bgPath) ? path.relative(resolvedRoot, bgPath).split(path.sep).join("/") : "",
        background_clean_plate: expectedPaths.includes(bgCleanPath) ? path.relative(resolvedRoot, bgCleanPath).split(path.sep).join("/") : "",
        mask: expectedPaths.includes(maskPath) ? path.relative(resolvedRoot, maskPath).split(path.sep).join("/") : "",
      },
    };
  }

  let engineUsed = "builtin";
  let fallbackReason = "";

  if (engine === "opencv_grabcut") {
    try {
      const cvRes = await tryOpenCvGrabCut({
        srcPath: srcFullPath,
        fgPath,
        bgPath,
        bgCleanPath,
        maskPath,
        mode,
        cleanPlate,
      });
      engineUsed = "opencv_grabcut";
      return {
        source_path: srcRelPath,
        skipped: false,
        width: cvRes.width,
        height: cvRes.height,
        engine_used: engineUsed,
        foreground_ratio: cvRes.foreground_ratio,
        background_ratio: Number((1 - cvRes.foreground_ratio).toFixed(4)),
        detected_bg_hex: "",
        outputs: {
          foreground: expectedPaths.includes(fgPath) ? path.relative(resolvedRoot, fgPath).split(path.sep).join("/") : "",
          background: expectedPaths.includes(bgPath) ? path.relative(resolvedRoot, bgPath).split(path.sep).join("/") : "",
          background_clean_plate: expectedPaths.includes(bgCleanPath) ? path.relative(resolvedRoot, bgCleanPath).split(path.sep).join("/") : "",
          mask: expectedPaths.includes(maskPath) ? path.relative(resolvedRoot, maskPath).split(path.sep).join("/") : "",
        },
        duration_ms: Math.max(1, Date.now() - t0),
      };
    } catch (err) {
      fallbackReason = err?.message || "opencv_grabcut unavailable";
    }
  }

  const probe = await ffprobeVideoAsync(srcFullPath);
  const vStream = (probe?.streams || []).find((s) => s.width && s.height) || probe?.streams?.[0];
  const width = Number(vStream?.width || 0);
  const height = Number(vStream?.height || 0);
  if (!width || !height) {
    throw new Error(`Could not read image dimensions for ${srcRelPath}`);
  }
  if (width > MAX_DIMENSION || height > MAX_DIMENSION || width * height > MAX_PIXELS) {
    throw new Error(`Image ${srcRelPath} (${width}x${height}) exceeds ${MAX_DIMENSION}px safety limit`);
  }

  const decoded = await runFfmpegBinaryAsync(
    ["-v", "error", "-i", srcFullPath, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
    { captureStdout: true, timeoutMs: 30_000, label: "bg-decode" }
  );
  const expectedBytes = width * height * 4;
  if (decoded.stdoutBuffer.length < expectedBytes) {
    throw new Error(`Decoded RGBA size mismatch for ${srcRelPath}`);
  }
  const rgba = decoded.stdoutBuffer.subarray(0, expectedBytes);

  const { alpha, primaryBgRgb } = buildBuiltinAlphaMask(rgba, width, height, {
    tolerance,
    featherPx,
    explicitRgb,
  });

  const pixelCount = width * height;
  let fgPixels = 0;
  for (let i = 0; i < pixelCount; i += 1) {
    if (alpha[i] > 127) fgPixels += 1;
  }
  const fgRatio = Number((fgPixels / Math.max(1, pixelCount)).toFixed(4));

  const encodePng = async (buf, outPath) => {
    await runFfmpegBinaryAsync(
      [
        "-y",
        "-v",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgba",
        "-s",
        `${width}x${height}`,
        "-i",
        "-",
        "-frames:v",
        "1",
        outPath,
      ],
      { stdinBuffer: buf, timeoutMs: 30_000, label: "bg-encode" }
    );
  };

  if (mode === "foreground" || mode === "both") {
    const fgBuf = Buffer.allocUnsafe(expectedBytes);
    for (let i = 0; i < pixelCount; i += 1) {
      const o = i * 4;
      const a = alpha[i];
      if (a === 0) {
        fgBuf[o] = 0;
        fgBuf[o + 1] = 0;
        fgBuf[o + 2] = 0;
        fgBuf[o + 3] = 0;
      } else if (a < 255) {
        // Gentle fringe decontamination against primary background color
        const inv = 1 - a / 255;
        fgBuf[o] = clampInt(rgba[o] - primaryBgRgb[0] * inv * 0.25, 0, 255, rgba[o]);
        fgBuf[o + 1] = clampInt(rgba[o + 1] - primaryBgRgb[1] * inv * 0.25, 0, 255, rgba[o + 1]);
        fgBuf[o + 2] = clampInt(rgba[o + 2] - primaryBgRgb[2] * inv * 0.25, 0, 255, rgba[o + 2]);
        fgBuf[o + 3] = a;
      } else {
        fgBuf[o] = rgba[o];
        fgBuf[o + 1] = rgba[o + 1];
        fgBuf[o + 2] = rgba[o + 2];
        fgBuf[o + 3] = 255;
      }
    }
    await encodePng(fgBuf, fgPath);
  }

  if (mode === "background" || mode === "both") {
    const bgBuf = Buffer.allocUnsafe(expectedBytes);
    for (let i = 0; i < pixelCount; i += 1) {
      const o = i * 4;
      const ba = 255 - alpha[i];
      if (ba === 0) {
        bgBuf[o] = 0;
        bgBuf[o + 1] = 0;
        bgBuf[o + 2] = 0;
        bgBuf[o + 3] = 0;
      } else {
        bgBuf[o] = rgba[o];
        bgBuf[o + 1] = rgba[o + 1];
        bgBuf[o + 2] = rgba[o + 2];
        bgBuf[o + 3] = ba;
      }
    }
    await encodePng(bgBuf, bgPath);

    if (cleanPlate) {
      const cleanBuf = buildCleanBackgroundPlate(rgba, alpha, width, height, primaryBgRgb);
      await encodePng(cleanBuf, bgCleanPath);
    }
  }

  if (mode === "mask" || mode === "both") {
    const maskBuf = Buffer.allocUnsafe(expectedBytes);
    for (let i = 0; i < pixelCount; i += 1) {
      const o = i * 4;
      const a = alpha[i];
      maskBuf[o] = a;
      maskBuf[o + 1] = a;
      maskBuf[o + 2] = a;
      maskBuf[o + 3] = 255;
    }
    await encodePng(maskBuf, maskPath);
  }

  return {
    source_path: srcRelPath,
    skipped: false,
    width,
    height,
    engine_used: engineUsed,
    ...(fallbackReason ? { fallback_reason: fallbackReason } : {}),
    foreground_ratio: fgRatio,
    background_ratio: Number((1 - fgRatio).toFixed(4)),
    detected_bg_hex: rgbToHex(primaryBgRgb[0], primaryBgRgb[1], primaryBgRgb[2]),
    outputs: {
      foreground: expectedPaths.includes(fgPath) ? path.relative(resolvedRoot, fgPath).split(path.sep).join("/") : "",
      background: expectedPaths.includes(bgPath) ? path.relative(resolvedRoot, bgPath).split(path.sep).join("/") : "",
      background_clean_plate: expectedPaths.includes(bgCleanPath) ? path.relative(resolvedRoot, bgCleanPath).split(path.sep).join("/") : "",
      mask: expectedPaths.includes(maskPath) ? path.relative(resolvedRoot, maskPath).split(path.sep).join("/") : "",
    },
    duration_ms: Math.max(1, Date.now() - t0),
  };
}

/**
 * Extract background / foreground / clean background plate / alpha matte directly in-folder inside /workspace.
 */
export async function extractImageBackgroundCore({
  workspaceDir,
  workspacePath = ".",
  outputDir = "",
  mode = "both", // "both" | "foreground" | "background" | "mask"
  engine = "auto", // "auto" | "builtin" | "opencv_grabcut"
  tolerance = 28,
  featherPx = 2,
  bgColorHex = "",
  cleanPlate = true,
  recursive = false,
  maxFiles = 25,
  overwrite = false,
} = {}) {
  if (!workspaceDir) {
    throw new Error("workspaceDir is required");
  }
  const safeMode = ["both", "foreground", "background", "mask"].includes(mode) ? mode : "both";
  const safeEngine = ["auto", "builtin", "opencv_grabcut"].includes(engine) ? engine : "auto";
  const safeTolerance = clampInt(tolerance, 5, 120, 28);
  const safeFeather = clampInt(featherPx, 0, 8, 2);
  const safeMaxFiles = clampInt(maxFiles, 1, 100, 25);
  const explicitRgb = bgColorHex ? parseHexColor(bgColorHex) : null;
  if (bgColorHex && !explicitRgb) {
    throw new Error('bg_color_hex must be a 6-digit hex color like "#2E2E2E" or "#00FF00"');
  }

  const target = resolveSafeTarget(workspaceDir, workspacePath);
  if (!fs.existsSync(target.fullPath)) {
    throw new Error(`Workspace path not found: ${target.relPath}`);
  }
  const stat = fs.statSync(target.fullPath);
  const isDir = stat.isDirectory();

  let customOutDir = "";
  if (String(outputDir || "").trim()) {
    const resolvedOut = resolveWorkspacePath(workspaceDir, outputDir);
    fs.mkdirSync(resolvedOut.fullPath, { recursive: true });
    customOutDir = resolvedOut.fullPath;
  }

  let files = [];
  let truncated = false;
  if (isDir) {
    const collected = collectWorkspaceImages(target.root, target.fullPath, {
      recursive: Boolean(recursive),
      maxFiles: safeMaxFiles,
    });
    files = collected.files;
    truncated = collected.truncated;
  } else {
    const ext = path.extname(target.fullPath).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(ext)) {
      throw new Error(`Unsupported image extension "${ext}". Supported: ${[...IMAGE_EXTENSIONS].join(", ")}`);
    }
    files = [{ fullPath: target.fullPath, relPath: target.relPath }];
  }

  const results = [];
  let processedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const item of files) {
    const outDirFullPath = customOutDir || path.dirname(item.fullPath);
    fs.mkdirSync(outDirFullPath, { recursive: true });
    try {
      const r = await processSingleImage({
        resolvedRoot: target.root,
        srcFullPath: item.fullPath,
        srcRelPath: item.relPath,
        outDirFullPath,
        mode: safeMode,
        engine: safeEngine,
        tolerance: safeTolerance,
        featherPx: safeFeather,
        explicitRgb,
        cleanPlate: Boolean(cleanPlate),
        overwrite: Boolean(overwrite),
      });
      if (r.skipped) skippedCount += 1;
      else processedCount += 1;
      results.push(r);
    } catch (err) {
      failedCount += 1;
      results.push({
        source_path: item.relPath,
        error: err?.message || "Background extraction failed",
      });
    }
  }

  return {
    ok: failedCount === 0,
    workspace_path: target.relPath,
    target_type: isDir ? "folder" : "file",
    mode: safeMode,
    engine_requested: safeEngine,
    processed_count: processedCount,
    skipped_count: skippedCount,
    failed_count: failedCount,
    truncated,
    results,
  };
}

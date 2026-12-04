// Zero-API client-side HTML5 Canvas pixel editor (PhotoCraft).
// Abstracted from eyeoverthink/creator-nexus/src/components/nexus/studiotools/photocraft/photoOps.js.

export const PHOTO_BASE = {
  width: 0,
  height: 0,
  fit: "cover",
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  unsharp: false,
  unsharpAmount: 80,
  unsharpRadius: 2,
  vignette: 0,
  format: "png",
  quality: 92,
};

export const PHOTO_PRESETS = [
  {
    id: "cinema_punch",
    label: "Cinema Punch",
    desc: "Warm tungsten lift, +14 contrast, unsharp mask, subtle vignette",
    settings: { brightness: 4, contrast: 14, saturation: 12, warmth: 10, unsharp: true, unsharpAmount: 85, vignette: 24, format: "png" },
  },
  {
    id: "cover_ready",
    label: "Cover 1024×1024",
    desc: "1024×1024 square crop, unsharp mask, crisp WebP",
    settings: { width: 1024, height: 1024, fit: "cover", unsharp: true, unsharpAmount: 80, format: "webp", quality: 90 },
  },
  {
    id: "banner_ready",
    label: "Banner 1344×768",
    desc: "1344×768 widescreen crop, +18 contrast, unsharp",
    settings: { width: 1344, height: 768, fit: "cover", brightness: 5, contrast: 18, unsharp: true, unsharpAmount: 75, format: "webp", quality: 90 },
  },
  {
    id: "sharpen_only",
    label: "Crisp Unsharp",
    desc: "Original dimensions, strong unsharp mask, PNG",
    settings: { width: 0, height: 0, brightness: 0, contrast: 6, unsharp: true, unsharpAmount: 105, format: "png" },
  },
];

function clamp(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function boxBlurPass(src, dst, w, h, r, horizontal) {
  const len = horizontal ? w : h;
  const lines = horizontal ? h : w;
  const win = r * 2 + 1;
  for (let l = 0; l < lines; l++) {
    for (let ch = 0; ch < 3; ch++) {
      let sum = 0;
      const at = (p) => (horizontal ? (l * w + p) * 4 : (p * w + l) * 4) + ch;
      for (let p = -r; p <= r; p++) sum += src[at(Math.min(len - 1, Math.max(0, p)))];
      for (let p = 0; p < len; p++) {
        dst[at(p)] = sum / win;
        sum += src[at(Math.min(len - 1, p + r + 1))] - src[at(Math.max(0, p - r))];
      }
    }
  }
}

export async function renderPhotoCraftToDataUrl(src, opts = {}) {
  const s = { ...PHOTO_BASE, ...opts };
  const blob = typeof src === "string" ? await (await fetch(src)).blob() : src;
  const bitmap = await createImageBitmap(blob);

  const sw = bitmap.width;
  const sh = bitmap.height;
  const W = Math.min(2048, Math.max(64, Math.round(s.width || sw)));
  const H = Math.min(2048, Math.max(64, Math.round(s.height || sh)));

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";

  let sx = 0, sy = 0, cw = sw, ch = sh, dx = 0, dy = 0, dw = W, dh = H;
  if (s.fit === "cover") {
    const k = Math.max(W / sw, H / sh);
    cw = W / k;
    ch = H / k;
    sx = (sw - cw) / 2;
    sy = (sh - ch) / 2;
  } else if (s.fit === "contain") {
    const k = Math.min(W / sw, H / sh);
    dw = sw * k;
    dh = sh * k;
    dx = (W - dw) / 2;
    dy = (H - dh) / 2;
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.drawImage(bitmap, sx, sy, cw, ch, dx, dy, dw, dh);
  bitmap.close?.();

  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;

  // Brightness, Contrast, Saturation & Warmth pass
  if (s.brightness || s.contrast || s.saturation || s.warmth) {
    const bb = (s.brightness || 0) * 2.55;
    const cc = (s.contrast || 0) * 2.55;
    const f = (259 * (cc + 255)) / (255 * (259 - cc));
    const sat = 1 + (s.saturation || 0) / 100;
    const warm = (s.warmth || 0) * 1.4;

    for (let i = 0; i < d.length; i += 4) {
      let r = f * (d[i] + bb - 128) + 128 + warm;
      let g = f * (d[i + 1] + bb - 128) + 128 + warm * 0.25;
      let b = f * (d[i + 2] + bb - 128) + 128 - warm * 0.8;
      if (sat !== 1) {
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        r = gray + (r - gray) * sat;
        g = gray + (g - gray) * sat;
        b = gray + (b - gray) * sat;
      }
      d[i] = clamp(r);
      d[i + 1] = clamp(g);
      d[i + 2] = clamp(b);
    }
  }

  // Real 2-pass Unsharp Mask
  if (s.unsharp) {
    const orig = new Uint8ClampedArray(d);
    const tmp = new Uint8ClampedArray(d.length);
    const blurred = new Uint8ClampedArray(d.length);
    const radius = Math.max(1, Math.min(6, Math.round(s.unsharpRadius || 2)));
    boxBlurPass(orig, tmp, W, H, radius, true);
    boxBlurPass(tmp, blurred, W, H, radius, false);
    const amount = (s.unsharpAmount || 80) / 100;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = clamp(orig[i] + (orig[i] - blurred[i]) * amount);
      d[i + 1] = clamp(orig[i + 1] + (orig[i + 1] - blurred[i + 1]) * amount);
      d[i + 2] = clamp(orig[i + 2] + (orig[i + 2] - blurred[i + 2]) * amount);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Radial Cinema Vignette
  if (s.vignette > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${Math.min(0.8, s.vignette / 100)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  const mime = s.format === "webp" ? "image/webp" : "image/png";
  return {
    dataUrl: canvas.toDataURL(mime, (s.quality || 92) / 100),
    width: W,
    height: H,
    format: s.format || "png",
  };
}

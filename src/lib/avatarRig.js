// Shared 60FPS Avatar Rig, Emotion & Stage Canvas Renderer (v2.9.0)
// Used live in BroadcastBandGlyphPanel.jsx (60FPS WebAudio FFT + Visemes)
// AND mirrored inside server/media/avatarEngine.js for deterministic 30fps Chrome CDP MP4 export.

export const AVATAR_RIGS = [
  {
    id: "digital-twin",
    name: "Real-Face Digital Twin",
    tagline: "Your actual face photo with jaw/mouth lip-sync, eye blinks & Wan 2.2 AI video",
  },
  {
    id: "cyber-host",
    name: "EyeOverthink Cyber-Host",
    tagline: "Tactical cap, articulated 7-viseme mouth, eye saccades & breathing spring",
  },
  {
    id: "holo-oracle",
    name: "Chandra Holo-Oracle",
    tagline: "3D gyroscope rings, photonic tracking iris & harmonic viseme ring",
  },
  {
    id: "pixel-retro",
    name: "LooseScrew Retro-8",
    tagline: "Classic crisp pixel broadcast host with reactive viseme glow",
  },
  {
    id: "ai-portrait",
    name: "AI Portrait Rig (SDXL / PNG)",
    tagline: "Local RTX portrait animated with spring bob, halo ring & neon viseme bar",
  },
];

export const DEFAULT_FACE_LANDMARKS = {
  cropY: 0.5,
  faceCenterX: 0.535,
  faceCenterY: 0.565,
  eyesY: 0.555,
  eyeSpan: 0.2,
  mouthX: 0.545,
  mouthY: 0.722,
  mouthW: 0.172,
  jawDrop: 1.12,
  eyewearMode: true,
  showGuides: false,
};

export const AVATAR_EMOTIONS = [
  { id: "neutral", label: "Neutral", accent: "#00f3ff" },
  { id: "hyped", label: "Hyped", accent: "#ffb800" },
  { id: "focused", label: "Focused", accent: "#818cf8" },
  { id: "skeptical", label: "Skeptical", accent: "#f97316" },
  { id: "celebrating", label: "Celebrating", accent: "#10b981" },
];

export const AVATAR_STAGES = [
  { id: "fraymus-portal", label: "Fraymus Portal (4D Tesseract)" },
  { id: "tokyo-rain", label: "Neon Tokyo Rain & Bokeh" },
  { id: "neural-constellation", label: "Neural Constellation 3D" },
  { id: "chroma-alpha", label: "Clean Studio / Chroma" },
];

// 4D Tesseract geometry
const TESS_VERTS = [];
for (let i = 0; i < 16; i++) {
  TESS_VERTS.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
}
const TESS_EDGES = [];
for (let i = 0; i < 16; i++) {
  for (let j = i + 1; j < 16; j++) {
    const diff = i ^ j;
    if (diff && (diff & (diff - 1)) === 0) TESS_EDGES.push([i, j]);
  }
}

// Deterministic seeded particles for rain & constellation stages
const RAIN_DROPS = Array.from({ length: 48 }, (_, i) => ({
  x: ((i * 73.13) % 100) / 100,
  speed: 0.45 + ((i * 19) % 10) * 0.08,
  len: 14 + (i % 5) * 7,
  phase: ((i * 37.7) % 100) / 100,
}));

const BOKEH_ORBS = Array.from({ length: 14 }, (_, i) => ({
  x: ((i * 29.7 + 7) % 94) / 100,
  y: ((i * 41.3 + 11) % 72) / 100,
  r: 18 + (i % 5) * 14,
  color: i % 3 === 0 ? "rgba(0,243,255,0.14)" : i % 3 === 1 ? "rgba(255,184,0,0.13)" : "rgba(236,72,153,0.12)",
  drift: 0.3 + (i % 4) * 0.15,
}));

const CONSTELLATION_NODES = Array.from({ length: 24 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 24);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
});

/**
 * Resolves the active viseme shape from a compiled viseme timeline at playback time `tSec`.
 */
export function sampleVisemeAtTime(visemes = [], tSec = 0) {
  if (!Array.isArray(visemes) || visemes.length === 0) {
    return { shape: "SIL", open: 0, wide: 0.5, round: 0, emphasis: 0 };
  }
  for (let i = 0; i < visemes.length; i++) {
    const v = visemes[i];
    if (tSec >= v.start && tSec <= v.end) {
      const span = Math.max(0.02, v.end - v.start);
      const local = (tSec - v.start) / span;
      const env = Math.sin(Math.min(1, local) * Math.PI);
      return {
        shape: v.shape,
        open: (v.open ?? 0.5) * (0.45 + 0.55 * env),
        wide: v.wide ?? 0.5,
        round: v.round ?? 0,
        emphasis: v.emphasis ? env : 0,
      };
    }
  }
  return { shape: "SIL", open: 0, wide: 0.5, round: 0, emphasis: 0 };
}

/**
 * Draws the selected animated broadcast stage backdrop onto a 2D Canvas.
 */
export function drawBroadcastStage(ctx, W, H, t, { stage = "fraymus-portal", energy = 0.15, accent = "#00f3ff" } = {}) {
  if (stage === "chroma-alpha") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0b1120");
    g.addColorStop(1, "#020617");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Subtle corner studio light halo
    const halo = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.45, W * 0.48);
    halo.addColorStop(0, `${accent}24`);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
    return;
  }

  ctx.fillStyle = "#05070c";
  ctx.fillRect(0, 0, W, H);

  if (stage === "tokyo-rain") {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#090d1f");
    bg.addColorStop(0.55, "#15112e");
    bg.addColorStop(1, "#070912");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Drifting city bokeh orbs
    for (const orb of BOKEH_ORBS) {
      const ox = ((orb.x + Math.sin(t * orb.drift + orb.r) * 0.02 + 1) % 1) * W;
      const oy = orb.y * H;
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.arc(ox, oy, orb.r * (1 + energy * 0.25), 0, Math.PI * 2);
      ctx.fill();
    }

    // Wet neon horizon reflection band
    const refGrad = ctx.createLinearGradient(0, H * 0.65, 0, H);
    refGrad.addColorStop(0, "rgba(236,72,153,0.16)");
    refGrad.addColorStop(0.5, "rgba(0,243,255,0.10)");
    refGrad.addColorStop(1, "rgba(5,7,12,0.95)");
    ctx.fillStyle = refGrad;
    ctx.fillRect(0, H * 0.65, W, H * 0.35);

    // Falling slanted rain streaks
    ctx.strokeStyle = "rgba(148, 224, 255, 0.28)";
    ctx.lineWidth = 1.2;
    for (const d of RAIN_DROPS) {
      const py = ((d.phase + t * d.speed) % 1.15) * H - 20;
      const px = d.x * W - (py / H) * 28;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 4, py + d.len);
      ctx.stroke();
    }
    return;
  }

  if (stage === "neural-constellation") {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.45, W * 0.65);
    bg.addColorStop(0, "#101830");
    bg.addColorStop(1, "#04060c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const rotY = t * 0.35;
    const rotX = Math.sin(t * 0.25) * 0.35;
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const radius = Math.min(W, H) * (0.32 + energy * 0.06);

    const pts = CONSTELLATION_NODES.map(([x, y, z]) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const scale = 2.4 / (3.1 - z2);
      return [W * 0.25 + x1 * radius * scale, H * 0.44 + y2 * radius * scale, z2];
    });

    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i][0] - pts[j][0];
        const dy = pts[i][1] - pts[j][1];
        const dist = Math.hypot(dx, dy);
        if (dist < radius * 0.78) {
          ctx.strokeStyle = `rgba(99, 102, 241, ${(1 - dist / (radius * 0.78)) * 0.42})`;
          ctx.beginPath();
          ctx.moveTo(pts[i][0], pts[i][1]);
          ctx.lineTo(pts[j][0], pts[j][1]);
          ctx.stroke();
        }
      }
    }
    for (const [px, py, z] of pts) {
      ctx.fillStyle = z > 0 ? accent : "rgba(148,163,184,0.6)";
      ctx.beginPath();
      ctx.arc(px, py, z > 0 ? 3.2 + energy * 2 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Default: Fraymus Portal (Horizon grid + Rotating 4D Tesseract)
  const bgGrad = ctx.createRadialGradient(W / 2, H * 0.44, 20, W / 2, H * 0.44, W * 0.56);
  bgGrad.addColorStop(0, `${accent}28`);
  bgGrad.addColorStop(0.55, "rgba(45, 62, 46, 0.14)");
  bgGrad.addColorStop(1, "#05070a");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const horizonY = H * 0.56;
  ctx.strokeStyle = `${accent}36`;
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 24, horizonY);
    ctx.lineTo(W / 2 + i * 175, H);
    ctx.stroke();
  }
  for (let r = 0; r < 9; r++) {
    const p = (r / 9 + t * 0.36) % 1;
    const y = horizonY + Math.pow(p, 1.9) * (H - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // 4D Tesseract projection on stage-left
  const a1 = t * 0.68;
  const a2 = t * 0.44;
  const cos1 = Math.cos(a1), sin1 = Math.sin(a1);
  const cos2 = Math.cos(a2), sin2 = Math.sin(a2);
  const tessScale = Math.min(W, H) * 0.34;
  const projected = TESS_VERTS.map(([x, y, z, w]) => {
    const x1 = x * cos1 - w * sin1;
    const w1 = x * sin1 + w * cos1;
    const y1 = y * cos2 - z * sin2;
    const z1 = y * sin2 + z * cos2;
    const d4 = 2.55 / (3.35 - w1);
    const d3 = (tessScale + energy * 42) / (3.6 - z1 * d4);
    return [W * 0.24 + x1 * d4 * d3, H * 0.42 + y1 * d4 * d3];
  });
  ctx.strokeStyle = "rgba(255, 184, 0, 0.52)";
  ctx.lineWidth = 1.5;
  for (const [u, v] of TESS_EDGES) {
    ctx.beginPath();
    ctx.moveTo(projected[u][0], projected[u][1]);
    ctx.lineTo(projected[v][0], projected[v][1]);
    ctx.stroke();
  }
}

/**
 * Renders any of the 4 Avatar Rigs with spring physics, eye saccades, emotions, and 7-shape Viseme Lip-Sync!
 */
export function drawAvatarRig(
  ctx,
  {
    rig = "cyber-host",
    emotion = "neutral",
    cx = 400,
    cy = 180,
    scale = 1,
    t = 0,
    energy = 0.15,
    viseme = null,
    customImage = null,
    landmarks = null,
    nameplate = null,
  } = {}
) {
  const emo = AVATAR_EMOTIONS.find((e) => e.id === emotion) || AVATAR_EMOTIONS[0];
  const accent = emo.accent;

  // Natural blink cadence (~every 3.8s)
  const blinkPhase = t % 3.9;
  const blink = blinkPhase > 3.74 && blinkPhase < 3.87;

  // Subtle eye saccades (smooth gaze drift)
  const gazeX = Math.sin(t * 0.7) * 3.2 + Math.sin(t * 2.1) * 1.1;
  const gazeY = Math.cos(t * 0.55) * 1.6;

  // Organic breathing & bass-driven spring head bob/tilt
  const breathY = Math.sin(t * 2.2) * 3.5;
  const emphasis = viseme?.emphasis || 0;
  const bobY = breathY - energy * 7 - emphasis * 5;
  const headTilt = Math.sin(t * 1.3) * 0.032 + (emotion === "skeptical" ? 0.065 : 0) + (energy > 0.3 ? Math.sin(t * 7) * 0.025 : 0);

  // Resolve mouth geometry from viseme (or energy fallback)
  const openAmt = viseme && viseme.shape !== "SIL" ? Math.max(viseme.open, energy * 0.9) : Math.min(1, energy * 1.9);
  const wideAmt = viseme ? viseme.wide : 0.6;
  const roundAmt = viseme ? viseme.round : 0;

  // RIG 0: REAL-FACE DIGITAL TWIN (Actual Human Face Photo + Pixel Jaw-Drop Lip-Sync + Natural Blink)
  if (rig === "digital-twin" && customImage && customImage.naturalWidth > 0) {
    const lm = { ...DEFAULT_FACE_LANDMARKS, ...(landmarks || {}) };
    const cardW = 196;
    const cardH = 248;
    const x0 = -cardW / 2;
    const y0 = -cardH / 2 - 4;

    // Cover-crop source rect from real photo anchored around cropY
    const iw = customImage.naturalWidth;
    const ih = customImage.naturalHeight;
    const targetAspect = cardW / cardH;
    const srcAspect = iw / ih;
    let sx = 0, sy = 0, sw = iw, sh = ih;
    if (srcAspect > targetAspect) {
      sw = ih * targetAspect;
      sx = (iw - sw) / 2;
    } else {
      sh = iw / targetAspect;
      sy = Math.max(0, Math.min(ih - sh, (ih - sh) * (lm.cropY ?? 0.45)));
    }

    ctx.save();
    ctx.translate(cx, cy + bobY * 0.55 * scale);
    ctx.rotate(headTilt * 0.65);
    const breathScale = scale * (1 + Math.sin(t * 2.1) * 0.009 + energy * 0.018);
    ctx.scale(breathScale, breathScale);

    // Studio neon rim-light glow card frame
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24 + energy * 26;
    ctx.fillStyle = "#080c16";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(x0 - 3, y0 - 3, cardW + 6, cardH + 6, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Clip to rounded broadcast portrait card
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, y0, cardW, cardH, 19);
    ctx.clip();

    // Base real-face photograph
    ctx.drawImage(customImage, sx, sy, sw, sh, x0, y0, cardW, cardH);

    // Pixel-locked landmark projection (stays 100% aligned across any crop/aspect!)
    const mx = x0 + ((lm.mouthX * iw - sx) / sw) * cardW;
    const my = y0 + ((lm.mouthY * ih - sy) / sh) * cardH;
    const mw = ((lm.mouthW * iw) / sw) * cardW * (0.86 + wideAmt * 0.24 - roundAmt * 0.24);
    const halfW = mw * 0.5;
    const dropPx = openAmt * (cardH * 0.056) * (lm.jawDrop ?? 1.12);

    if (dropPx > 0.9) {
      // 1. 16-Strip Continuous Feathered Jaw / Chin / Goatee Mesh Warp (zero hard seams!)
      const jawSpanW = mw * 2.15;
      const jawDepthH = cardH * 0.2;
      const strips = 16;
      const stripDstW = jawSpanW / strips;
      const srcMouthY = sy + ((my - y0) / cardH) * sh;
      const srcJawH = (jawDepthH / cardH) * sh;

      for (let s = 0; s < strips; s++) {
        const u = ((s + 0.5) / strips) * 2 - 1; // -1..+1 across jaw width
        const weight = Math.pow(Math.cos(u * Math.PI * 0.5), 1.55);
        const d = dropPx * weight;
        if (d < 0.25) continue;
        const dstX = mx - jawSpanW * 0.5 + s * stripDstW;
        const srcX = sx + ((dstX - x0) / cardW) * sw;
        const srcW = (stripDstW / cardW) * sw;
        if (srcX < 0 || srcX + srcW > iw || srcMouthY >= ih - 4) continue;
        ctx.drawImage(
          customImage,
          srcX,
          srcMouthY,
          Math.max(1, srcW),
          Math.max(2, Math.min(ih - srcMouthY, srcJawH)),
          dstX - 0.35,
          my + d * 0.88,
          stripDstW + 0.7,
          Math.max(4, jawDepthH - d * 0.12)
        );
      }

      // 2. Anatomically Curved Lip-Parting Cavity (tucked strictly below mustache / inside lip corners!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(mx - halfW, my + 0.5);
      ctx.quadraticCurveTo(mx, my - Math.min(2.0, dropPx * 0.14), mx + halfW, my + 0.5);
      ctx.quadraticCurveTo(mx, my + dropPx * 1.15, mx - halfW, my + 0.5);
      ctx.closePath();
      ctx.clip();

      const cavGrad = ctx.createLinearGradient(mx, my - 1, mx, my + dropPx * 1.15);
      cavGrad.addColorStop(0, "rgba(18, 6, 9, 0.96)");
      cavGrad.addColorStop(0.65, "rgba(44, 15, 20, 0.92)");
      cavGrad.addColorStop(1, "rgba(74, 28, 30, 0.85)");
      ctx.fillStyle = cavGrad;
      ctx.fillRect(mx - halfW - 2, my - 4, mw + 4, dropPx * 1.35 + 6);

      // Subtle natural upper teeth gleam tucked along upper lip line
      if (openAmt > 0.22 && roundAmt < 0.72) {
        ctx.fillStyle = "rgba(244, 236, 224, 0.82)";
        ctx.beginPath();
        ctx.ellipse(mx, my + Math.min(2.4, dropPx * 0.22), halfW * 0.68, Math.min(2.4, dropPx * 0.24), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle lower-lip rim highlight inside lower edge
      ctx.strokeStyle = "rgba(196, 128, 102, 0.42)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx - halfW * 0.8, my + 0.8);
      ctx.quadraticCurveTo(mx, my + dropPx * 1.1, mx + halfW * 0.8, my + 0.8);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle animated glasses/studio glint sweep for liveliness
    if (lm.eyewearMode) {
      const ey = y0 + ((lm.eyesY * ih - sy) / sh) * cardH;
      const glintAlpha = 0.08 + 0.12 * Math.max(0, Math.sin(t * 1.8));
      const eOff = ((lm.eyeSpan ?? 0.2) * iw / sw) * cardW * 0.5;
      ctx.save();
      ctx.fillStyle = `rgba(255, 245, 220, ${glintAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(mx - eOff + Math.sin(t * 0.9) * 3, ey - 2, 7, 2.2, -0.35, 0, Math.PI * 2);
      ctx.ellipse(mx + eOff + Math.sin(t * 0.9) * 3, ey - 2, 7, 2.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Natural Eyelid Blink Overlay (automatically disabled in sunglasses/eyewearMode)
    if (blink && !lm.eyewearMode) {
      const ey = y0 + ((lm.eyesY * ih - sy) / sh) * cardH;
      const eOff = ((lm.eyeSpan ?? 0.2) * iw / sw) * cardW * 0.5;
      ctx.fillStyle = "rgba(74, 48, 36, 0.88)";
      for (const ex of [mx - eOff, mx + eOff]) {
        ctx.beginPath();
        ctx.ellipse(ex, ey, cardW * 0.085, cardH * 0.022, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(25, 14, 10, 0.75)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ex - cardW * 0.075, ey + 1.5);
        ctx.quadraticCurveTo(ex, ey + 3.5, ex + cardW * 0.075, ey + 1.5);
        ctx.stroke();
      }
    }

    // Optional Landmark Calibration Guides (visible when user toggles Calibrate Face)
    if (lm.showGuides) {
      const ey = y0 + ((lm.eyesY * ih - sy) / sh) * cardH;
      const eOff = ((lm.eyeSpan ?? 0.2) * iw / sw) * cardW * 0.5;
      ctx.strokeStyle = "#00f3ff";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x0, ey);
      ctx.lineTo(x0 + cardW, ey);
      ctx.stroke();
      ctx.strokeStyle = "#ffb800";
      ctx.beginPath();
      ctx.ellipse(mx, my, mw * 0.55, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#00f3ff";
      ctx.beginPath();
      ctx.arc(mx - eOff, ey, 3.5, 0, Math.PI * 2);
      ctx.arc(mx + eOff, ey, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle cinema edge vignette + live audio nameplate at bottom of portrait card
    const vig = ctx.createLinearGradient(0, y0 + cardH * 0.72, 0, y0 + cardH);
    vig.addColorStop(0, "rgba(5, 8, 16, 0)");
    vig.addColorStop(1, "rgba(5, 8, 16, 0.88)");
    ctx.fillStyle = vig;
    ctx.fillRect(x0, y0 + cardH * 0.72, cardW, cardH * 0.28);

    const hostName = (nameplate?.name || "DIGITAL TWIN").toUpperCase();
    const hostRole = nameplate?.role || `LIVE VISEME · ${viseme?.shape || "SIL"}`;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px Consolas, monospace";
    ctx.fillText(hostName.slice(0, 22), x0 + 12, y0 + cardH - 22);
    ctx.fillStyle = accent;
    ctx.font = "10px Consolas, monospace";
    ctx.fillText(hostRole.slice(0, 26), x0 + 12, y0 + cardH - 9);

    ctx.restore(); // end card clip
    ctx.restore(); // end rig transform
    return;
  }

  ctx.save();
  ctx.translate(cx, cy + bobY * scale);
  ctx.rotate(headTilt);
  ctx.scale(scale, scale);

  // Celebratory / hyped subtle orbit sparks
  if (emotion === "celebrating" || emotion === "hyped") {
    for (let i = 0; i < 6; i++) {
      const ang = t * 1.8 + (i * Math.PI) / 3;
      const r = 92 + Math.sin(t * 4 + i) * 10 + energy * 18;
      ctx.fillStyle = i % 2 === 0 ? accent : "#ffffff";
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r * 0.75, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // RIG 4: AI Portrait Rig (SDXL / Animagine XL / Custom PNG)
  if (rig === "ai-portrait" && customImage) {
    const r = 78 + energy * 6;
    // Reactive glowing ring behind portrait
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24 + energy * 28;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.stroke();

    // Circular clipped portrait with gentle breathing scale
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    const imgScale = 1 + Math.sin(t * 2.2) * 0.018 + energy * 0.04;
    const drawS = r * 2 * imgScale;
    ctx.drawImage(customImage, -drawS / 2, -drawS / 2, drawS, drawS);
    ctx.restore();

    // Articulated Neon Voice-Wave Chin Pill synced to viseme openAmt
    ctx.save();
    ctx.fillStyle = "rgba(5, 8, 18, 0.85)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-42, r - 10, 84, 22, 11);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const norm = 1 - Math.abs(i - 4) / 4.5;
      const barH = Math.max(3, (3 + openAmt * 13 * norm) * (0.7 + 0.3 * Math.sin(t * 16 + i)));
      ctx.fillStyle = openAmt > 0.35 ? "#ff2a6d" : accent;
      ctx.fillRect(-30 + i * 7.2, r + 1 - barH / 2, 4.2, barH);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // RIG 2: Chandra Holo-Oracle (3D Gyroscope + Photonic Iris + Harmonic Mouth)
  if (rig === "holo-oracle") {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24 + energy * 26;

    // 3 rotating orbital gyroscope rings
    for (let ring = 0; ring < 3; ring++) {
      ctx.save();
      ctx.rotate(t * (0.6 + ring * 0.35) * (ring % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = ring === 1 ? "#ffb800" : accent;
      ctx.globalAlpha = 0.72 - ring * 0.14;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 74 - ring * 10, 26 + ring * 12, ring * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Translucent hexagonal core
    ctx.fillStyle = "rgba(10, 18, 36, 0.88)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const rx = Math.cos(a) * 52;
      const ry = Math.sin(a) * 56;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Photonic tracking eye iris
    const eyeRy = blink ? 2 : 16;
    ctx.fillStyle = "#040814";
    ctx.beginPath();
    ctx.ellipse(0, -10, 26, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (!blink) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(gazeX * 1.4, -10 + gazeY, 8.5 + energy * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(gazeX * 1.4 - 2.5, -12.5 + gazeY, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Harmonic oscilloscope viseme mouth inside lower hex
    ctx.strokeStyle = openAmt > 0.32 ? "#ff2a6d" : accent;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let x = -28; x <= 28; x += 4) {
      const env = 1 - Math.abs(x) / 30;
      const y = 24 + Math.sin(x * 0.35 + t * 18) * (2 + openAmt * 14) * env;
      if (x === -28) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // RIG 3: LooseScrew Retro-8 (Crisp pixel aesthetic)
  if (rig === "pixel-retro") {
    const px = 8;
    const ox = -8 * px;
    const oy = -8.5 * px;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 20 + energy * 24;

    ctx.fillStyle = "#2d3e2e";
    ctx.fillRect(ox + 2 * px, oy, 12 * px, 4 * px);
    ctx.fillRect(ox + px, oy + 3 * px, 15 * px, 2 * px);
    ctx.fillStyle = "#ffb800";
    ctx.fillRect(ox + 7 * px, oy + px, 2 * px, 2 * px);

    ctx.fillStyle = "#121822";
    ctx.fillRect(ox + 3 * px, oy + 5 * px, 10 * px, 9 * px);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 3 * px, oy + 5 * px, 10 * px, 9 * px);

    ctx.fillStyle = accent;
    const eyeH = blink ? 2 : 2 * px;
    ctx.fillRect(ox + 4.5 * px + gazeX * 0.4, oy + 7.5 * px, 2.5 * px, eyeH);
    ctx.fillRect(ox + 9 * px + gazeX * 0.4, oy + 7.5 * px, 2.5 * px, eyeH);

    const mw = Math.round((3.4 + wideAmt * 2.6 - roundAmt * 1.4) * px);
    const mh = Math.max(4, Math.round((0.4 + openAmt * 2.2) * px));
    ctx.fillStyle = openAmt > 0.35 ? "#ff2a6d" : accent;
    ctx.fillRect(-mw / 2, oy + 11 * px, mw, mh);

    ctx.fillStyle = "#0c1017";
    ctx.fillRect(ox + px, oy + 14 * px, 14 * px, 3 * px);
    ctx.strokeStyle = `${accent}99`;
    ctx.strokeRect(ox + px, oy + 14 * px, 14 * px, 3 * px);
    ctx.restore();
    return;
  }

  // RIG 1 (DEFAULT): Upgraded EyeOverthink Cyber-Host (Layered Vector Broadcast Rig + 7-Viseme Lip Sync)
  ctx.shadowColor = accent;
  ctx.shadowBlur = 22 + energy * 24;

  // Shoulders & Tech Hoodie Collar (anchored slightly counter-bobbed for torso spring feel)
  ctx.save();
  ctx.translate(0, -bobY * 0.35);
  ctx.fillStyle = "#0d1320";
  ctx.strokeStyle = `${accent}aa`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-78, 86);
  ctx.quadraticCurveTo(-68, 52, -26, 48);
  ctx.lineTo(26, 48);
  ctx.quadraticCurveTo(68, 52, 78, 86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing chest telemetry chevron
  ctx.strokeStyle = "#ffb800";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, 66);
  ctx.lineTo(0, 76);
  ctx.lineTo(16, 66);
  ctx.stroke();
  ctx.restore();

  // Neck
  ctx.fillStyle = "#111827";
  ctx.fillRect(-14, 34, 28, 18);

  // Studio Headphones / Comms Earcups
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-62, -14, 14, 34, 6);
  ctx.roundRect(48, -14, 14, 34, 6);
  ctx.fill();
  ctx.stroke();

  // Sculpted Cyber Head Silhouette
  const headGrad = ctx.createLinearGradient(-46, -42, 46, 42);
  headGrad.addColorStop(0, "#172033");
  headGrad.addColorStop(1, "#0b101b");
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-48, -42, 96, 84, 22);
  ctx.fill();
  ctx.stroke();

  // Tactical Green Cap (EyeOverthink Signature)
  ctx.fillStyle = "#2d3e2e";
  ctx.strokeStyle = "#4b684d";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-52, -74, 104, 38, [24, 24, 6, 6]);
  ctx.fill();
  ctx.stroke();
  // Cap Brim with glowing amber trim
  ctx.fillStyle = "#1f2e20";
  ctx.beginPath();
  ctx.roundRect(-60, -44, 126, 12, 6);
  ctx.fill();
  ctx.fillStyle = "#ffb800";
  ctx.fillRect(-10, -64, 20, 12);
  ctx.fillStyle = "#0b101b";
  ctx.fillRect(-4, -60, 8, 4);

  // Expressive Animated Eyebrows (driven by emotion + word stress emphasis)
  const browLift = (emotion === "hyped" || emotion === "celebrating" ? -5 : emotion === "focused" ? 3 : 0) - emphasis * 5;
  const leftTilt = emotion === "focused" ? 4 : emotion === "skeptical" ? -6 : 0;
  const rightTilt = emotion === "focused" ? -4 : emotion === "skeptical" ? 5 : 0;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-32, -20 + browLift - leftTilt);
  ctx.lineTo(-10, -20 + browLift + leftTilt);
  ctx.moveTo(10, -20 + browLift + rightTilt);
  ctx.lineTo(32, -20 + browLift - rightTilt);
  ctx.stroke();

  // Glowing Visor Eyes + Saccading Pupils + Specular Glint
  const eyeHeight = blink ? 2.5 : emotion === "focused" ? 11 : 15;
  for (const ex of [-21, 21]) {
    ctx.fillStyle = "#050914";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(ex - 13, -12 + (15 - eyeHeight) / 2, 26, eyeHeight, 6);
    ctx.fill();
    ctx.stroke();

    if (!blink) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(ex + gazeX, -4.5 + gazeY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex + gazeX - 1.8, -6.4 + gazeY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Articulated 7-Shape Viseme Mouth (SIL / PP / FF / TH / AA / EE / OO)
  const mouthW = 14 + wideAmt * 26 - roundAmt * 12;
  const mouthH = Math.max(3.5, 3.5 + openAmt * 18);
  const mouthY = 20;

  ctx.save();
  if (viseme?.shape === "PP") {
    // Closed bilabial press ("M/B/P")
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-18, mouthY);
    ctx.lineTo(18, mouthY);
    ctx.stroke();
  } else if (roundAmt > 0.55) {
    // Rounded "OO / OH" ellipse
    ctx.fillStyle = "#180a16";
    ctx.strokeStyle = openAmt > 0.3 ? "#ff2a6d" : accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, mouthY, Math.max(8, mouthW * 0.52), Math.max(7, mouthH * 0.72), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Open / Wide "AA / EE / FF / TH" articulated mouth with neon inner glow
    ctx.fillStyle = openAmt > 0.25 ? "#290d1f" : "#0a1628";
    ctx.strokeStyle = openAmt > 0.34 ? "#ff2a6d" : accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-mouthW / 2, mouthY - mouthH / 2, mouthW, mouthH, Math.min(10, mouthH / 2));
    ctx.fill();
    ctx.stroke();

    // Upper teeth glint for FF / TH / EE / wide AA
    if (openAmt > 0.22 && (viseme?.shape === "FF" || viseme?.shape === "EE" || viseme?.shape === "TH" || openAmt > 0.45)) {
      ctx.fillStyle = "rgba(240, 249, 255, 0.88)";
      ctx.fillRect(-mouthW * 0.34, mouthY - mouthH / 2 + 1.5, mouthW * 0.68, Math.min(4.2, mouthH * 0.32));
    }
  }
  ctx.restore();

  ctx.restore();
}

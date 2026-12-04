// Free-first, hardened multi-provider image generation cascade.
// Abstracted from fraymus-fly-io/server/image-generation.ts with zero cloud lock-in.
//
// Cost-protection invariant:
//   Default cascade is strictly FREE-FIRST: hfspace -> freestudio -> local -> pollinations.
//   Paid providers (openai, replicate, gemini) are STRICTLY OPT-IN (must be explicitly
//   listed in IMAGE_PROVIDERS or allowPaid:true AND have credentials configured).

import dns from "node:dns/promises";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { generateComfyImage, probeComfyUI } from "./comfyClient.js";

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_REDIRECTS = 3;

const PAID_HOSTS = [
  "api.openai.com",
  "api.replicate.com",
  "generativelanguage.googleapis.com",
  "api.stability.ai",
  "api.bfl.ml",
  "api.ideogram.ai",
  "fal.run",
  "queue.fal.run",
];

// Serialized queue + cache for Pollinations to avoid 429 bursts
let pollinationsTail = Promise.resolve();
const pollinationsCache = new Map();

export function redactSecrets(message) {
  return String(message || "")
    .replace(/sk-[a-zA-Z0-9_-]{12,}/g, "sk-[REDACTED]")
    .replace(/r8_[a-zA-Z0-9_-]{12,}/g, "r8_[REDACTED]")
    .replace(/AIza[a-zA-Z0-9_-]{16,}/g, "AIza[REDACTED]")
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, "$1[REDACTED]")
    .replace(/([?&](?:key|token|api_key|secret)=)[^&\s]+/gi, "$1[REDACTED]");
}

export function isPrivateIp(ip) {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }
  if (net.isIPv6(ip)) {
    const low = ip.toLowerCase();
    if (low === "::1" || low === "::") return true;
    if (low.startsWith("fc") || low.startsWith("fd")) return true; // ULA
    if (low.startsWith("fe8") || low.startsWith("fe9") || low.startsWith("fea") || low.startsWith("feb")) {
      return true; // Link-local
    }
    if (low.startsWith("::ffff:")) {
      return isPrivateIp(low.slice(7));
    }
    return false;
  }
  return true;
}

export async function assertPublicImageUrl(rawUrl, { skipDns = false } = {}) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid image URL");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Blocked non-HTTP(S) image protocol: ${parsed.protocol}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error(`SSRF guard blocked private hostname: ${host}`);
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error(`SSRF guard blocked private IP: ${host}`);
    }
    return parsed;
  }
  if (!skipDns) {
    const records = await dns.lookup(host, { all: true }).catch(() => []);
    if (records.length === 0) {
      throw new Error(`DNS lookup failed for image host: ${host}`);
    }
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        throw new Error(`SSRF guard blocked hostname resolving to private IP (${rec.address})`);
      }
    }
  }
  return parsed;
}

export function assertNotPaidHost(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid LOCAL_IMAGE_URL");
  }
  const host = parsed.hostname.toLowerCase();
  for (const paid of PAID_HOSTS) {
    if (host === paid || host.endsWith(`.${paid}`)) {
      throw new Error(`Cost-safety guard: LOCAL_IMAGE_URL cannot point to paid host "${host}"`);
    }
  }
  return parsed;
}

export function detectImageFormat(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return null;
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  // GIF: 47 49 46 38
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return "gif";
  // WebP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  const head = buf.subarray(0, 256).toString("utf8").trimStart();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "svg";
  return null;
}

export async function safeFetchImageBuffer(rawUrl, { timeoutMs = 20_000, headers = {} } = {}) {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicImageUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(currentUrl, {
        headers,
        redirect: "manual",
        signal: controller.signal,
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        if (hop === MAX_REDIRECTS) throw new Error("Image fetch exceeded max redirects");
        currentUrl = new URL(res.headers.get("location"), currentUrl).toString();
        continue;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const cl = Number(res.headers.get("content-length") || 0);
      if (cl > MAX_IMAGE_BYTES) throw new Error(`Image exceeds ${MAX_IMAGE_BYTES} byte limit`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_IMAGE_BYTES) throw new Error(`Image exceeds ${MAX_IMAGE_BYTES} byte limit`);
      const format = detectImageFormat(buf);
      if (!format) throw new Error("Response failed magic-byte image validation");
      return { buffer: buf, format };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("Image redirect loop");
}

export function buildComfySdxlWorkflow(prompt, width = 1024, height = 1024, seed = 42) {
  return {
    "3": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps: 20,
        cfg: 7.0,
        sampler_name: "euler",
        scheduler: "normal",
        denoise: 1.0,
        model: ["4", 0],
        positive: ["6", 0],
        negative: ["7", 0],
        latent_image: ["5", 0],
      },
    },
    "4": {
      class_type: "CheckpointLoaderSimple",
      inputs: { ckpt_name: process.env.COMFY_CKPT || "sd_xl_base_1.0.safetensors" },
    },
    "5": {
      class_type: "EmptyLatentImage",
      inputs: { width, height, batch_size: 1 },
    },
    "6": {
      class_type: "CLIPTextEncode",
      inputs: { text: prompt, clip: ["4", 1] },
    },
    "7": {
      class_type: "CLIPTextEncode",
      inputs: { text: "watermark, text overlay, blurry, low quality, deformed", clip: ["4", 1] },
    },
    "8": {
      class_type: "VAEDecode",
      inputs: { samples: ["3", 0], vae: ["4", 2] },
    },
    "9": {
      class_type: "SaveImage",
      inputs: { filename_prefix: "fraymus", images: ["8", 0] },
    },
  };
}

export function aspectToDimensions(aspect = "16:9") {
  if (aspect === "9:16") return { width: 720, height: 1280 };
  if (aspect === "1:1") return { width: 960, height: 960 };
  return { width: 1280, height: 720 };
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function createStoryboardSvg({
  title = "FRAYMUS Media Frame",
  logline = "",
  palette = [],
  aspect = "16:9",
  motif = "",
  badge = "FRAYMUS MEDIA FORGE",
  transparentBg = false,
  upscaledBadge = "",
}) {
  const { width: w, height: h } = aspectToDimensions(aspect);
  const c1 = palette[0] && /^#[0-9a-f]{3,8}$/i.test(palette[0]) ? palette[0] : "#181825";
  const c2 = palette[1] && /^#[0-9a-f]{3,8}$/i.test(palette[1]) ? palette[1] : "#4f46e5";
  const c3 = palette[2] && /^#[0-9a-f]{3,8}$/i.test(palette[2]) ? palette[2] : "#f59e0b";
  const safeTitle = escapeXml(String(title || "FRAYMUS Media Frame").slice(0, 56));
  const safeSub = escapeXml(String(logline || motif || "Deterministic Production Keyframe").slice(0, 96));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="60%" stop-color="${c2}" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#0b1020" />
    </linearGradient>
    <radialGradient id="warmGlow" cx="72%" cy="28%" r="55%">
      <stop offset="0%" stop-color="${c3}" stop-opacity="0.52" />
      <stop offset="100%" stop-color="${c3}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="heroCard" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c2}" />
      <stop offset="100%" stop-color="${c3}" />
    </linearGradient>
  </defs>
  ${transparentBg ? "" : `<rect width="100%" height="100%" fill="url(#bg)" />\n  <rect width="100%" height="100%" fill="url(#warmGlow)" />`}
  <g stroke="rgba(255,255,255,0.14)" stroke-width="1" fill="none">
    <line x1="${Math.round(w / 3)}" y1="0" x2="${Math.round(w / 3)}" y2="${h}" />
    <line x1="${Math.round((w * 2) / 3)}" y1="0" x2="${Math.round((w * 2) / 3)}" y2="${h}" />
    <line x1="0" y1="${Math.round(h / 3)}" x2="${w}" y2="${Math.round(h / 3)}" />
    <line x1="0" y1="${Math.round((h * 2) / 3)}" x2="${w}" y2="${Math.round((h * 2) / 3)}" />
    ${transparentBg ? "" : `<rect x="44" y="44" width="${w - 88}" height="${h - 88}" rx="18" />`}
  </g>
  <g transform="translate(${Math.round(w * 0.5)}, ${Math.round(h * 0.44)})">
    <circle cx="0" cy="0" r="${Math.round(Math.min(w, h) * 0.22)}" fill="url(#heroCard)" opacity="0.92" />
    <circle cx="0" cy="0" r="${Math.round(Math.min(w, h) * 0.15)}" fill="${c1}" opacity="0.72" />
    <polygon points="0,-${Math.round(Math.min(w, h) * 0.1)} ${Math.round(Math.min(w, h) * 0.09)},${Math.round(Math.min(w, h) * 0.07)} -${Math.round(Math.min(w, h) * 0.09)},${Math.round(Math.min(w, h) * 0.07)}" fill="#ffffff" opacity="0.9" />
  </g>
  <text x="72" y="102" fill="${transparentBg ? "#111827" : "rgba(255,255,255,0.78)"}" font-family="monospace" font-size="18" letter-spacing="3">${escapeXml(badge)} · ${escapeXml(aspect)}${upscaledBadge ? ` · ${escapeXml(upscaledBadge)}` : ""}</text>
  <text x="72" y="${h - 148}" fill="${transparentBg ? "#0f172a" : "#ffffff"}" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="40">${safeTitle}</text>
  <text x="72" y="${h - 98}" fill="${transparentBg ? "#334155" : "rgba(255,255,255,0.82)"}" font-family="system-ui, -apple-system, sans-serif" font-size="22">${safeSub}</text>
  <g transform="translate(72, ${h - 72})">
    ${[c1, c2, c3]
      .map((hex, i) => `<rect x="${i * 42}" y="0" width="32" height="14" rx="7" fill="${hex}" stroke="rgba(255,255,255,0.5)" />`)
      .join("")}
  </g>
</svg>`;
}

async function tryHfSpaceFlux(prompt, width, height) {
  const spaceBase = (process.env.HF_FLUX_SPACE_URL || "https://black-forest-labs-flux-1-schnell.hf.space").replace(/\/+$/, "");
  const headers = { "Content-Type": "application/json" };
  if (process.env.HF_TOKEN) headers.Authorization = `Bearer ${process.env.HF_TOKEN}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const startRes = await fetch(`${spaceBase}/gradio_api/call/infer`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        data: [prompt, 0, true, Math.min(1024, width), Math.min(1024, height), 4],
      }),
    });
    if (!startRes.ok) throw new Error(`HF Space init HTTP ${startRes.status}`);
    const { event_id } = await startRes.json();
    if (!event_id) throw new Error("HF Space returned no event_id");

    const sseRes = await fetch(`${spaceBase}/gradio_api/call/infer/${encodeURIComponent(event_id)}`, {
      headers: process.env.HF_TOKEN ? { Authorization: `Bearer ${process.env.HF_TOKEN}` } : {},
      signal: controller.signal,
    });
    if (!sseRes.ok) throw new Error(`HF Space stream HTTP ${sseRes.status}`);
    const text = await sseRes.text();
    const match = text.match(/data:\s*(\[[\s\S]*?\])\s*(?:\n|$)/);
    if (!match) throw new Error("HF Space returned no image payload");
    const payload = JSON.parse(match[1]);
    const imageUrl = payload?.[0]?.url;
    if (!imageUrl) throw new Error("HF Space payload missing image URL");
    return await safeFetchImageBuffer(imageUrl, { timeoutMs: 12_000 });
  } finally {
    clearTimeout(timer);
  }
}

async function tryFreeStudioProxy(prompt, width, height) {
  const baseUrl = (process.env.FREESTUDIO_IMAGE_URL || "").trim();
  if (!baseUrl) return null;
  assertNotPaidHost(baseUrl);
  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, width, height }),
  });
  if (!res.ok) throw new Error(`FreeStudio HTTP ${res.status}`);
  const data = await res.json();
  if (data?.b64) {
    const buf = Buffer.from(data.b64, "base64");
    const format = detectImageFormat(buf);
    if (!format) throw new Error("FreeStudio returned invalid image bytes");
    return { buffer: buf, format };
  }
  if (data?.url) {
    return await safeFetchImageBuffer(data.url, { timeoutMs: 15_000 });
  }
  throw new Error("FreeStudio response missing b64/url");
}

async function tryLocalImageBackend(prompt, width, height) {
  const configuredUrl = (process.env.LOCAL_IMAGE_URL || process.env.COMFY_URL || "").trim();
  const baseUrl = configuredUrl || "http://127.0.0.1:8188";
  assertNotPaidHost(baseUrl);
  const kind = (process.env.LOCAL_IMAGE_KIND || (configuredUrl ? "a1111" : "comfy")).toLowerCase();
  const root = baseUrl.replace(/\/+$/, "");

  if (kind === "comfy") {
    const probe = await probeComfyUI(root);
    if (!probe.online || !probe.hasSdxl) return null;
    const out = await generateComfyImage({ prompt, width, height, baseUrl: root });
    return { buffer: out.buffer, format: "png" };
  }

  if (!configuredUrl) return null;

  if (kind === "a1111") {
    const res = await fetch(`${root}/sdapi/v1/txt2img`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, width, height, steps: 20 }),
    });
    if (!res.ok) throw new Error(`A1111 HTTP ${res.status}`);
    const data = await res.json();
    const b64 = data?.images?.[0];
    if (!b64) throw new Error("A1111 returned no images");
    const buf = Buffer.from(b64, "base64");
    return { buffer: buf, format: detectImageFormat(buf) || "png" };
  }

  // OpenAI-compatible or generic JSON local endpoint
  const res = await fetch(kind === "openai" ? `${root}/v1/images/generations` : root, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, size: `${width}x${height}`, response_format: "b64_json" }),
  });
  if (!res.ok) throw new Error(`Local image backend HTTP ${res.status}`);
  const data = await res.json();
  const b64 = data?.data?.[0]?.b64_json || data?.image_b64 || data?.b64;
  if (!b64) throw new Error("Local image backend returned no image data");
  const buf = Buffer.from(b64, "base64");
  return { buffer: buf, format: detectImageFormat(buf) || "png" };
}

async function tryPollinations(prompt, width, height) {
  const key = `${prompt}|${width}x${height}`;
  if (pollinationsCache.has(key)) return pollinationsCache.get(key);

  const task = pollinationsTail.then(async () => {
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&model=flux`;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await safeFetchImageBuffer(url, { timeoutMs: 12_000 });
        pollinationsCache.set(key, result);
        if (pollinationsCache.size > 32) {
          const oldest = pollinationsCache.keys().next().value;
          pollinationsCache.delete(oldest);
        }
        return result;
      } catch (err) {
        if (String(err?.message || "").includes("429") && attempt === 0) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        throw err;
      }
    }
    throw new Error("Pollinations retries exhausted");
  });
  pollinationsTail = task.catch(() => {});
  return task;
}

async function tryOptInOpenAI(prompt, aspect, config) {
  if (!config?.apiKey || config.provider !== "openai" || !config.imageModel) return null;
  const size = aspect === "9:16" ? "1024x1536" : aspect === "1:1" ? "1024x1024" : "1536x1024";
  const res = await fetch(`${config.baseUrl}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.imageModel,
      prompt: `${prompt}\nComposition: ${aspect}. Cinematic production still, no text overlays, no watermarks.`,
      size,
      n: 1,
    }),
  });
  if (!res.ok) throw new Error(`OpenAI image HTTP ${res.status}`);
  const data = await res.json();
  const item = data?.data?.[0];
  if (item?.b64_json) {
    const buf = Buffer.from(item.b64_json, "base64");
    return { buffer: buf, format: detectImageFormat(buf) || "png" };
  }
  if (item?.url) {
    return await safeFetchImageBuffer(item.url, { timeoutMs: 15_000 });
  }
  throw new Error("OpenAI image response missing payload");
}

export function resolveImageProviderOrder({ allowPaid = false, providers = null } = {}) {
  if (Array.isArray(providers) && providers.length > 0) {
    return providers.map((p) => String(p).trim().toLowerCase()).filter(Boolean);
  }
  const envList = (process.env.IMAGE_PROVIDERS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (envList.length > 0) return envList;
  const freeDefaults = ["local", "hfspace", "freestudio", "pollinations"];
  return allowPaid ? [...freeDefaults, "openai"] : freeDefaults;
}

export async function runFreeFirstImageCascade({
  prompt,
  aspect = "16:9",
  width,
  height,
  strict = false,
  allowPaid = false,
  offlineOnly = false,
  providers = null,
  config = {},
  mediaDir,
  assetId,
  blueprint = {},
}) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const dims = aspectToDimensions(aspect);
  const targetW = width || dims.width;
  const targetH = height || dims.height;

  const cascadeDisabled =
    offlineOnly ||
    process.env.FRAYMUS_OFFLINE_MEDIA === "1" ||
    process.env.NODE_ENV === "test";

  const order = resolveImageProviderOrder({ allowPaid, providers });
  const attempts = [];

  if (!cascadeDisabled) {
    for (const provider of order) {
      try {
        let out = null;
        if (provider === "hfspace") out = await tryHfSpaceFlux(prompt, targetW, targetH);
        else if (provider === "freestudio") out = await tryFreeStudioProxy(prompt, targetW, targetH);
        else if (provider === "local") out = await tryLocalImageBackend(prompt, targetW, targetH);
        else if (provider === "pollinations") out = await tryPollinations(prompt, targetW, targetH);
        else if (provider === "openai" && (allowPaid || process.env.IMAGE_PROVIDERS?.includes("openai"))) {
          out = await tryOptInOpenAI(prompt, aspect, config);
        }

        if (out?.buffer) {
          const ext = out.format || "png";
          const filename = `${assetId}.${ext}`;
          fs.writeFileSync(path.join(mediaDir, filename), out.buffer);
          return {
            image_url: `/api/media-files/${filename}`,
            status: "rendered",
            provider,
            cost_tier: ["openai", "replicate", "gemini"].includes(provider) ? "paid-opt-in" : "free",
            attempts,
          };
        }
      } catch (err) {
        attempts.push({ provider, error: redactSecrets(err?.message || "failed") });
      }
    }
  } else {
    attempts.push({ provider: "remote-cascade", skipped: "offline-local-mode" });
  }

  if (strict) {
    const err = new Error(
      `Strict mode image generation failed across providers (${attempts.map((a) => a.provider).join(", ") || "none"})`
    );
    err.status = 502;
    err.attempts = attempts;
    throw err;
  }

  // Deterministic zero-cost local SVG storyboard frame
  const filename = `${assetId}.svg`;
  const svg = createStoryboardSvg({
    title: blueprint.title || prompt.slice(0, 56),
    logline: blueprint.logline || prompt.slice(0, 96),
    palette: blueprint.style_bible?.palette || [],
    aspect,
    motif: blueprint.style_bible?.motif || "",
    badge: "FRAYMUS FREE-FIRST FORGE",
  });
  fs.writeFileSync(path.join(mediaDir, filename), svg, "utf8");
  return {
    image_url: `/api/media-files/${filename}`,
    status: "rendered",
    provider: "local-svg-storyboard",
    cost_tier: "free-local",
    attempts,
  };
}

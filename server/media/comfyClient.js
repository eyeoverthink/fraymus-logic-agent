// Live Local ComfyUI GPU Engine (SDXL 1.0, Wan 2.2 TI2V 5B Video, ACE-Step 1.5 Turbo Music)
// Zero cloud cost — runs 100% on local GPU (default http://127.0.0.1:8188).

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export function getComfyUrl() {
  return (process.env.COMFY_URL || process.env.LOCAL_IMAGE_URL || "http://127.0.0.1:8188").replace(/\/+$/, "");
}

export async function probeComfyUI(baseUrl = getComfyUrl()) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(`${baseUrl}/object_info/CheckpointLoaderSimple`, { signal: controller.signal });
    if (!res.ok) return { online: false, baseUrl };
    const ckptInfo = await res.json();
    const checkpoints = ckptInfo?.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0] || [];

    const unetRes = await fetch(`${baseUrl}/object_info/UNETLoader`, { signal: controller.signal });
    const unetInfo = unetRes.ok ? await unetRes.json() : {};
    const unets = unetInfo?.UNETLoader?.input?.required?.unet_name?.[0] || [];

    const vaeRes = await fetch(`${baseUrl}/object_info/VAELoader`, { signal: controller.signal });
    const vaeInfo = vaeRes.ok ? await vaeRes.json() : {};
    const vaes = vaeInfo?.VAELoader?.input?.required?.vae_name?.[0] || [];

    const clipRes = await fetch(`${baseUrl}/object_info/CLIPLoader`, { signal: controller.signal });
    const clipInfo = clipRes.ok ? await clipRes.json() : {};
    const clips = clipInfo?.CLIPLoader?.input?.required?.clip_name?.[0] || [];

    return {
      online: true,
      baseUrl,
      checkpoints,
      unets,
      vaes,
      clips,
      hasSdxl: checkpoints.some((c) => /sd_xl|sdxl|animagine/i.test(c)),
      hasWan22: unets.some((u) => /wan2\.2/i.test(u)) && vaes.some((v) => /wan2\.2/i.test(v)),
      hasAceStep: unets.some((u) => /acestep/i.test(u)) && vaes.some((v) => /ace/i.test(v)),
    };
  } catch {
    return { online: false, baseUrl, checkpoints: [], unets: [], vaes: [], clips: [] };
  } finally {
    clearTimeout(timer);
  }
}

async function submitAndWait(baseUrl, workflow, { timeoutMs = 300_000, pollMs = 1000 } = {}) {
  const clientId = `fraymus_${crypto.randomUUID().slice(0, 8)}`;
  const res = await fetch(`${baseUrl}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: workflow, client_id: clientId }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`ComfyUI /prompt HTTP ${res.status}: ${txt.slice(0, 300)}`);
  }
  const { prompt_id, node_errors } = await res.json();
  if (node_errors && Object.keys(node_errors).length > 0) {
    throw new Error(`ComfyUI node validation error: ${JSON.stringify(node_errors).slice(0, 400)}`);
  }
  if (!prompt_id) throw new Error("ComfyUI did not return prompt_id");

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const hRes = await fetch(`${baseUrl}/history/${encodeURIComponent(prompt_id)}`);
    if (hRes.ok) {
      const hist = await hRes.json();
      const entry = hist?.[prompt_id];
      if (entry) {
        if (entry.status?.status_str === "error") {
          throw new Error(`ComfyUI execution error: ${JSON.stringify(entry.status?.messages || []).slice(0, 400)}`);
        }
        if (entry.outputs && Object.keys(entry.outputs).length > 0) {
          return { prompt_id, outputs: entry.outputs };
        }
      }
    }
    await new Promise((r) => setTimeout(r, pollMs));
  }
  throw new Error(`ComfyUI job ${prompt_id} timed out after ${timeoutMs}ms`);
}

async function downloadComfyOutput(baseUrl, fileRef) {
  const params = new URLSearchParams({
    filename: fileRef.filename,
    subfolder: fileRef.subfolder || "",
    type: fileRef.type || "output",
  });
  const res = await fetch(`${baseUrl}/view?${params.toString()}`);
  if (!res.ok) throw new Error(`ComfyUI /view HTTP ${res.status} for ${fileRef.filename}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function uploadComfyImage(baseUrl, imagePath, nameOverride) {
  const filename = nameOverride || path.basename(imagePath);
  const buf = fs.readFileSync(imagePath);
  const ext = path.extname(filename).toLowerCase();
  const mime = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : "image/png";
  const form = new FormData();
  form.append("image", new Blob([buf], { type: mime }), filename);
  form.append("overwrite", "true");
  const res = await fetch(`${baseUrl}/upload/image`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`ComfyUI /upload/image HTTP ${res.status}`);
  const data = await res.json();
  return data.name || filename;
}

/**
 * Real-Face Img2Img Avatar Stylizer using local SDXL 1.0 or Animagine XL 4.0.
 * Preserves the exact human face, pose, eyewear, and hat via low-denoise VAEEncode -> KSampler.
 */
export async function stylizeComfyImage({
  sourceImagePath,
  prompt,
  negativePrompt = "text, watermark, logo, blurry, deformed face, extra limbs, distorted eyes, ugly, low quality",
  width = 768,
  height = 960,
  denoise = 0.44,
  steps = 24,
  cfg = 6.5,
  seed = Math.floor(Math.random() * 2_000_000_000),
  checkpoint = "",
  baseUrl = getComfyUrl(),
  outPath = "",
}) {
  if (!sourceImagePath || !fs.existsSync(sourceImagePath)) {
    throw new Error("Source face image not found for ComfyUI img2img");
  }
  const info = await probeComfyUI(baseUrl);
  if (!info.online) throw new Error(`ComfyUI not reachable at ${baseUrl}`);

  const ckpt =
    checkpoint ||
    process.env.COMFY_CKPT ||
    info.checkpoints.find((c) => /sd_xl_base/i.test(c)) ||
    info.checkpoints[0];
  if (!ckpt) throw new Error("No checkpoint available in ComfyUI");

  const uploadedName = await uploadComfyImage(
    baseUrl,
    sourceImagePath,
    `fraymus_face_${Date.now()}${path.extname(sourceImagePath) || ".png"}`
  );
  const w = Math.max(512, Math.round(width / 64) * 64);
  const h = Math.max(512, Math.round(height / 64) * 64);
  const safeDenoise = Math.max(0.2, Math.min(0.75, Number(denoise) || 0.44));
  const useSdxlVae = info.vaes.includes("sdxl_vae.safetensors") && !/animagine/i.test(ckpt);

  const workflow = {
    "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: ckpt } },
    "11": { class_type: "LoadImage", inputs: { image: uploadedName } },
    "12": {
      class_type: "ImageScale",
      inputs: { image: ["11", 0], upscale_method: "lanczos", width: w, height: h, crop: "center" },
    },
    "13": {
      class_type: "VAEEncode",
      inputs: { pixels: ["12", 0], vae: useSdxlVae ? ["10", 0] : ["4", 2] },
    },
    "6": { class_type: "CLIPTextEncode", inputs: { text: prompt, clip: ["4", 1] } },
    "7": { class_type: "CLIPTextEncode", inputs: { text: negativePrompt, clip: ["4", 1] } },
    "3": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps,
        cfg,
        sampler_name: "dpmpp_2m",
        scheduler: "karras",
        denoise: safeDenoise,
        model: ["4", 0],
        positive: ["6", 0],
        negative: ["7", 0],
        latent_image: ["13", 0],
      },
    },
    "8": {
      class_type: "VAEDecode",
      inputs: { samples: ["3", 0], vae: useSdxlVae ? ["10", 0] : ["4", 2] },
    },
    "9": {
      class_type: "SaveImage",
      inputs: { filename_prefix: "fraymus_twin_img2img", images: ["8", 0] },
    },
  };
  if (useSdxlVae) {
    workflow["10"] = { class_type: "VAELoader", inputs: { vae_name: "sdxl_vae.safetensors" } };
  }

  const { outputs } = await submitAndWait(baseUrl, workflow, { timeoutMs: 180_000, pollMs: 700 });
  const imgRef = outputs["9"]?.images?.[0];
  if (!imgRef) throw new Error("ComfyUI img2img returned no images");
  const buffer = await downloadComfyOutput(baseUrl, imgRef);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buffer);
  }
  return { buffer, format: "png", width: w, height: h, checkpoint: ckpt, denoise: safeDenoise, seed, outPath };
}

/**
 * 100% Face-Locked Background-Only Inpainting on local SDXL 1.0:
 * Uses SetLatentNoiseMask + final ImageCompositeMasked(source=original, mask=InvertMask) so the real human
 * face, eyes, eyewear, hat, and shoulders stay pixel-locked while the background transforms cleanly!
 */
export async function inpaintBackdropComfyImage({
  sourceImagePath,
  maskImagePath,
  prompt,
  negativePrompt = "person, extra head, double face, floating hands, text, watermark, logo, blurry, distorted, ugly, low quality",
  width = 768,
  height = 960,
  denoise = 0.92,
  steps = 24,
  cfg = 7.0,
  seed = Math.floor(Math.random() * 2_000_000_000),
  checkpoint = "",
  baseUrl = getComfyUrl(),
  outPath = "",
}) {
  if (!sourceImagePath || !fs.existsSync(sourceImagePath)) {
    throw new Error("Source portrait not found for backdrop swap");
  }
  if (!maskImagePath || !fs.existsSync(maskImagePath)) {
    throw new Error("Feathered portrait mask not found for backdrop swap");
  }
  const info = await probeComfyUI(baseUrl);
  if (!info.online) throw new Error(`ComfyUI not reachable at ${baseUrl}`);

  const ckpt =
    checkpoint ||
    process.env.COMFY_CKPT ||
    info.checkpoints.find((c) => /sd_xl_base/i.test(c)) ||
    info.checkpoints[0];
  if (!ckpt) throw new Error("No SDXL checkpoint available in ComfyUI");

  const stamp = Date.now();
  const uploadedSrc = await uploadComfyImage(baseUrl, sourceImagePath, `fraymus_bg_src_${stamp}.png`);
  const uploadedMask = await uploadComfyImage(baseUrl, maskImagePath, `fraymus_bg_mask_${stamp}.png`);
  const w = Math.max(512, Math.round(width / 64) * 64);
  const h = Math.max(512, Math.round(height / 64) * 64);
  const useSdxlVae = info.vaes.includes("sdxl_vae.safetensors");

  const workflow = {
    "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: ckpt } },
    "11": { class_type: "LoadImage", inputs: { image: uploadedSrc } },
    "12": {
      class_type: "ImageScale",
      inputs: { image: ["11", 0], upscale_method: "lanczos", width: w, height: h, crop: "center" },
    },
    "14": { class_type: "LoadImageMask", inputs: { image: uploadedMask, channel: "red" } },
    "13": {
      class_type: "VAEEncode",
      inputs: { pixels: ["12", 0], vae: useSdxlVae ? ["10", 0] : ["4", 2] },
    },
    "15": {
      class_type: "SetLatentNoiseMask",
      inputs: { samples: ["13", 0], mask: ["14", 0] },
    },
    "6": { class_type: "CLIPTextEncode", inputs: { text: prompt, clip: ["4", 1] } },
    "7": { class_type: "CLIPTextEncode", inputs: { text: negativePrompt, clip: ["4", 1] } },
    "3": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps,
        cfg,
        sampler_name: "dpmpp_2m",
        scheduler: "karras",
        denoise: Math.max(0.55, Math.min(1.0, Number(denoise) || 0.92)),
        model: ["4", 0],
        positive: ["6", 0],
        negative: ["7", 0],
        latent_image: ["15", 0],
      },
    },
    "8": {
      class_type: "VAEDecode",
      inputs: { samples: ["3", 0], vae: useSdxlVae ? ["10", 0] : ["4", 2] },
    },
    "16": { class_type: "InvertMask", inputs: { mask: ["14", 0] } },
    "17": {
      class_type: "ImageCompositeMasked",
      inputs: {
        destination: ["8", 0],
        source: ["12", 0],
        x: 0,
        y: 0,
        resize_source: false,
        mask: ["16", 0],
      },
    },
    "9": {
      class_type: "SaveImage",
      inputs: { filename_prefix: "fraymus_studio_backdrop", images: ["17", 0] },
    },
  };
  if (useSdxlVae) {
    workflow["10"] = { class_type: "VAELoader", inputs: { vae_name: "sdxl_vae.safetensors" } };
  }

  const { outputs } = await submitAndWait(baseUrl, workflow, { timeoutMs: 180_000, pollMs: 700 });
  const imgRef = outputs["9"]?.images?.[0];
  if (!imgRef) throw new Error("ComfyUI backdrop swap returned no images");
  const buffer = await downloadComfyOutput(baseUrl, imgRef);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buffer);
  }
  return { buffer, format: "png", width: w, height: h, checkpoint: ckpt, seed, outPath };
}

/**
 * Generates a real high-resolution photorealistic/cinematic PNG using local SDXL 1.0 (or Animagine XL).
 */
export async function generateComfyImage({
  prompt,
  negativePrompt = "text, watermark, logo, blurry, deformed hands, extra fingers, low quality, cartoon wireframe, ugly, distorted",
  width = 1024,
  height = 1024,
  steps = 24,
  cfg = 7.0,
  seed = Math.floor(Math.random() * 2_000_000_000),
  checkpoint = "",
  baseUrl = getComfyUrl(),
  outPath = "",
}) {
  const info = await probeComfyUI(baseUrl);
  if (!info.online) throw new Error(`ComfyUI not reachable at ${baseUrl}`);

  const ckpt =
    checkpoint ||
    process.env.COMFY_CKPT ||
    info.checkpoints.find((c) => /sd_xl_base/i.test(c)) ||
    info.checkpoints[0];
  if (!ckpt) throw new Error("No checkpoint available in ComfyUI");

  // Snap to multiple of 64 for SDXL stability
  const w = Math.max(512, Math.round(width / 64) * 64);
  const h = Math.max(512, Math.round(height / 64) * 64);

  const useSdxlVae = info.vaes.includes("sdxl_vae.safetensors");

  const workflow = {
    "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: ckpt } },
    "5": { class_type: "EmptyLatentImage", inputs: { width: w, height: h, batch_size: 1 } },
    "6": { class_type: "CLIPTextEncode", inputs: { text: prompt, clip: ["4", 1] } },
    "7": { class_type: "CLIPTextEncode", inputs: { text: negativePrompt, clip: ["4", 1] } },
    "3": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps,
        cfg,
        sampler_name: "dpmpp_2m",
        scheduler: "karras",
        denoise: 1.0,
        model: ["4", 0],
        positive: ["6", 0],
        negative: ["7", 0],
        latent_image: ["5", 0],
      },
    },
    "8": {
      class_type: "VAEDecode",
      inputs: { samples: ["3", 0], vae: useSdxlVae ? ["10", 0] : ["4", 2] },
    },
    "9": {
      class_type: "SaveImage",
      inputs: { filename_prefix: "fraymus_sdxl", images: ["8", 0] },
    },
  };
  if (useSdxlVae) {
    workflow["10"] = { class_type: "VAELoader", inputs: { vae_name: "sdxl_vae.safetensors" } };
  }

  const { outputs } = await submitAndWait(baseUrl, workflow, { timeoutMs: 180_000, pollMs: 700 });
  const imgRef = outputs["9"]?.images?.[0];
  if (!imgRef) throw new Error("ComfyUI SDXL returned no images");
  const buffer = await downloadComfyOutput(baseUrl, imgRef);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buffer);
  }
  return { buffer, format: "png", width: w, height: h, checkpoint: ckpt, seed, outPath };
}

/**
 * Generates a real AI video clip using local Wan 2.2 TI2V 5B (Text-to-Video or Image-to-Video).
 */
export async function generateWan22Video({
  prompt,
  negativePrompt = "blurry, static, frozen frame, text overlay, watermark, distorted face, low quality, artifacts, jitter",
  startImagePath = "",
  width = 768,
  height = 448,
  length = 49, // ~2.0s @ 24fps (4n+1 rule: 49, 73, 97, 121)
  fps = 24,
  steps = 20,
  cfg = 5.0,
  seed = Math.floor(Math.random() * 2_000_000_000),
  baseUrl = getComfyUrl(),
  outPath = "",
}) {
  const info = await probeComfyUI(baseUrl);
  if (!info.online || !info.hasWan22) {
    throw new Error("ComfyUI Wan 2.2 TI2V 5B model not available");
  }

  const unet = info.unets.find((u) => /wan2\.2/i.test(u));
  const vae = info.vaes.find((v) => /wan2\.2/i.test(v));
  const clip = info.clips.find((c) => /umt5/i.test(c));
  if (!unet || !vae || !clip) throw new Error("Missing Wan 2.2 UNET/VAE/CLIP weights");

  // Wan 2.2 requires multiples of 32 for width/height, and 4n+1 for length
  const w = Math.max(384, Math.round(width / 32) * 32);
  const h = Math.max(384, Math.round(height / 32) * 32);
  const len = Math.max(17, Math.round((length - 1) / 4) * 4 + 1);

  const workflow = {
    "1": {
      class_type: "UNETLoader",
      inputs: { unet_name: unet, weight_dtype: "fp8_e4m3fn_fast" },
    },
    "2": {
      class_type: "CLIPLoader",
      inputs: { clip_name: clip, type: "wan" },
    },
    "3": {
      class_type: "VAELoader",
      inputs: { vae_name: vae },
    },
    "4": {
      class_type: "ModelSamplingSD3",
      inputs: { model: ["1", 0], shift: 8.0 },
    },
    "5": {
      class_type: "CLIPTextEncode",
      inputs: { text: prompt, clip: ["2", 0] },
    },
    "6": {
      class_type: "CLIPTextEncode",
      inputs: { text: negativePrompt, clip: ["2", 0] },
    },
    "7": {
      class_type: "Wan22ImageToVideoLatent",
      inputs: { vae: ["3", 0], width: w, height: h, length: len, batch_size: 1 },
    },
    "8": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps,
        cfg,
        sampler_name: "uni_pc",
        scheduler: "simple",
        denoise: 1.0,
        model: ["4", 0],
        positive: ["5", 0],
        negative: ["6", 0],
        latent_image: ["7", 0],
      },
    },
    "9": {
      class_type: "VAEDecode",
      inputs: { samples: ["8", 0], vae: ["3", 0] },
    },
    "10": {
      class_type: "CreateVideo",
      inputs: { images: ["9", 0], fps },
    },
    "11": {
      class_type: "SaveVideo",
      inputs: {
        video: ["10", 0],
        filename_prefix: "video/fraymus_wan22",
        format: "mp4",
        codec: "h264",
      },
    },
  };

  if (startImagePath && fs.existsSync(startImagePath)) {
    const uploadedName = await uploadComfyImage(baseUrl, startImagePath);
    workflow["12"] = { class_type: "LoadImage", inputs: { image: uploadedName } };
    workflow["7"].inputs.start_image = ["12", 0];
  }

  const { outputs } = await submitAndWait(baseUrl, workflow, { timeoutMs: 420_000, pollMs: 1500 });
  const outBlock = outputs["11"] || {};
  const fileRef = outBlock.images?.[0] || outBlock.videos?.[0] || outBlock.gifs?.[0];
  if (!fileRef) {
    throw new Error(`Wan 2.2 finished but SaveVideo output ref missing: ${JSON.stringify(outputs).slice(0, 300)}`);
  }
  const buffer = await downloadComfyOutput(baseUrl, fileRef);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buffer);
  }
  return { buffer, width: w, height: h, length: len, fps, unet, seed, outPath };
}

/**
 * Generates a real AI stereo music soundtrack MP3 via local ACE-Step v1.5 Turbo (Cantor engine!).
 */
export async function generateAceStepMusic({
  tags = "cinematic electronic soundtrack, warm analog synths, subtle deep pulse, crisp percussion, modern tech documentary, instrumental",
  lyrics = "[inst]",
  bpm = 112,
  keyscale = "D minor",
  duration = 24,
  seed = Math.floor(Math.random() * 2_000_000_000),
  baseUrl = getComfyUrl(),
  outPath = "",
}) {
  const info = await probeComfyUI(baseUrl);
  if (!info.online || !info.hasAceStep) {
    throw new Error("ComfyUI ACE-Step 1.5 Turbo model not available");
  }

  const unet = info.unets.find((u) => /acestep/i.test(u));
  const vae = info.vaes.find((v) => /ace/i.test(v));
  const clip1 = info.clips.find((c) => /qwen_0\.6b_ace/i.test(c)) || info.clips[0];
  const clip2 = info.clips.find((c) => /qwen_1\.7b_ace/i.test(c)) || clip1;

  const workflow = {
    "1": { class_type: "UNETLoader", inputs: { unet_name: unet, weight_dtype: "default" } },
    "2": { class_type: "DualCLIPLoader", inputs: { clip_name1: clip1, clip_name2: clip2, type: "ace" } },
    "3": { class_type: "VAELoader", inputs: { vae_name: vae } },
    "4": {
      class_type: "TextEncodeAceStepAudio1.5",
      inputs: {
        clip: ["2", 0],
        tags,
        lyrics,
        seed,
        bpm,
        duration,
        timesignature: "4",
        language: "en",
        keyscale,
        generate_audio_codes: true,
        cfg_scale: 2.0,
        temperature: 0.85,
        top_p: 0.9,
        top_k: 0,
        min_p: 0.0,
      },
    },
    "5": {
      class_type: "TextEncodeAceStepAudio1.5",
      inputs: {
        clip: ["2", 0],
        tags: "",
        lyrics: "",
        seed,
        bpm,
        duration,
        timesignature: "4",
        language: "en",
        keyscale,
        generate_audio_codes: false,
        cfg_scale: 2.0,
        temperature: 0.85,
        top_p: 0.9,
        top_k: 0,
        min_p: 0.0,
      },
    },
    "6": {
      class_type: "EmptyAceStep1.5LatentAudio",
      inputs: { seconds: duration, batch_size: 1 },
    },
    "7": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps: 8,
        cfg: 1.0,
        sampler_name: "euler",
        scheduler: "simple",
        denoise: 1.0,
        model: ["1", 0],
        positive: ["4", 0],
        negative: ["5", 0],
        latent_image: ["6", 0],
      },
    },
    "8": { class_type: "VAEDecodeAudio", inputs: { samples: ["7", 0], vae: ["3", 0] } },
    "9": {
      class_type: "SaveAudioMP3",
      inputs: { audio: ["8", 0], filename_prefix: "audio/fraymus_cantor", quality: "320k" },
    },
  };

  const { outputs } = await submitAndWait(baseUrl, workflow, { timeoutMs: 180_000, pollMs: 1000 });
  const audioRef = outputs["9"]?.audio?.[0];
  if (!audioRef) {
    throw new Error(`ACE-Step finished but SaveAudioMP3 output missing: ${JSON.stringify(outputs).slice(0, 300)}`);
  }
  const buffer = await downloadComfyOutput(baseUrl, audioRef);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buffer);
  }
  return { buffer, duration, bpm, keyscale, unet, seed, outPath };
}

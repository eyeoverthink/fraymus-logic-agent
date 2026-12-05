// FRAYMUS v5.4.0 — Sovereign CTR Thumbnail A/B Lab & Hook Title Simulator
// 100% Local ($0.00 cloud cost):
//   - Extracts a crisp hero frame from any vault MP4 (or synthesizes a dramatic studio canvas)
//   - Composites 3 competing 1280x720 High-CTR Thumbnail Variants (A: Curiosity Gold, B: Cyan/Crimson Split, C: Arcade Pop)
//     with oversized impact typography, corner pills, and optional circular Digital Twin reaction portrait
//   - Generates & scores 5 competing Viral Titles via local Ollama (with deterministic CTR heuristics fallback)
//   - Bundles all 3 PNG thumbnails + SEO metadata + GlyphSmith Ed25519 seal into a 1-Click CTR Launch Pack .zip!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildCircularAlphaPipAssets, listDigitalTwins } from "./avatarEngine.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { listAvailableBackdropVideos } from "./showrunnerStudio.js";
import { ffprobeVideo } from "./videoProducer.js";

function escapeFfmpegSubPath(p) {
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

function sanitizeAssText(txt) {
  return String(txt || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\\/g, "")
    .trim();
}

async function detectLocalOllamaSeo() {
  const baseUrl = (process.env.OLLAMA_HOST || "http://127.0.0.1:11434").replace(/\/+$/, "");
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(1800) });
    if (!res.ok) return { online: false, model: "", baseUrl };
    const data = await res.json();
    const names = (data?.models || []).map((m) => String(m.name || "")).filter(Boolean);
    const preferred =
      names.find((n) => /^llama3\.1:8b/i.test(n)) ||
      names.find((n) => /^hermes3/i.test(n)) ||
      names.find((n) => /^qwen3:8b/i.test(n)) ||
      names.find((n) => !/embed|nomic|bge|minilm/i.test(n)) ||
      "";
    return { online: Boolean(preferred), model: preferred, baseUrl };
  } catch {
    return { online: false, model: "", baseUrl };
  }
}

function buildFallbackTitles(topic) {
  const clean = String(topic || "Local AI Video Studio").trim();
  const shortTopic = clean.length > 34 ? clean.slice(0, 34).trim() : clean;
  const raw = [
    {
      title: `I Built a $0 ${shortTopic} on My Own GPU (No Cloud!)`,
      angle: "Zero-Cost Authority",
      ctr_score: 97,
      curiosity_gap: 95,
      clarity: 96,
      thumb_line_a: "$0 LOCAL STUDIO",
      thumb_line_b: "NO CLOUD FEES!",
      thumb_line_c: "BUILT IN 40 SEC",
    },
    {
      title: `Stop Renting Cloud AI — Run ${shortTopic} 100% Locally`,
      angle: "Contrarian Myth-Bust",
      ctr_score: 94,
      curiosity_gap: 91,
      clarity: 97,
      thumb_line_a: "STOP PAYING RENT",
      thumb_line_b: "CLOUD VS RTX",
      thumb_line_c: "100% SOVEREIGN",
    },
    {
      title: `The Secret ${shortTopic} Workflow Everyone Is Ignoring`,
      angle: "Curiosity Gap",
      ctr_score: 93,
      curiosity_gap: 98,
      clarity: 89,
      thumb_line_a: "HIDDEN AI NICHE",
      thumb_line_b: "SECRET WORKFLOW",
      thumb_line_c: "TRY THIS NOW",
    },
    {
      title: `From 1 Prompt to Global Release in 40 Seconds (${shortTopic})`,
      angle: "Time Compression",
      ctr_score: 91,
      curiosity_gap: 90,
      clarity: 93,
      thumb_line_a: "1 PROMPT -> FILM",
      thumb_line_b: "40s LOCAL RENDER",
      thumb_line_c: "7 LANGUAGES!",
    },
    {
      title: `Full Tutorial: ${shortTopic} With Ed25519 Provenance`,
      angle: "How-To Blueprint",
      ctr_score: 88,
      curiosity_gap: 84,
      clarity: 98,
      thumb_line_a: "FULL BLUEPRINT",
      thumb_line_b: "STEP BY STEP",
      thumb_line_c: "ED25519 SEALED",
    },
  ];
  return raw.map((item, idx) => ({
    rank: idx + 1,
    ...item,
    char_count: item.title.length,
    mobile_safe: item.title.length <= 62,
    analyzer: "sovereign-ctr-scorer",
  }));
}

async function generateScoredTitles(topic, { ollamaModel = "", baseUrl = "", offlineOnly = false } = {}) {
  const fallback = buildFallbackTitles(topic);
  if (offlineOnly || !ollamaModel || process.env.NODE_ENV === "test") return fallback;

  try {
    const prompt = [
      `You are a top YouTube CTR strategist. For the video topic "${topic}", return ONLY valid JSON with key "titles" containing an array of 5 objects.`,
      `Each object MUST have: "title" (under 60 chars, punchy high-CTR), "angle" (2-3 words), "ctr_score" (integer 85-98), "curiosity_gap" (integer 80-99), "clarity" (integer 85-99), "thumb_line_a" (max 3 uppercase words), "thumb_line_b" (max 3 uppercase words), "thumb_line_c" (max 3 uppercase words).`,
    ].join("\n");

    const res = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: ollamaModel,
        prompt,
        format: "json",
        stream: false,
        options: { temperature: 0.45, num_predict: 650 },
      }),
      signal: AbortSignal.timeout(22_000),
    });

    if (res.ok) {
      const data = await res.json();
      const raw = String(data?.response || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed?.titles) ? parsed.titles : [];
      if (list.length >= 3) {
        return fallback.map((base, idx) => {
          const ai = list[idx] || {};
          const title = String(ai.title || base.title).trim().slice(0, 88);
          return {
            rank: idx + 1,
            title,
            angle: String(ai.angle || base.angle).slice(0, 32),
            ctr_score: Math.max(80, Math.min(99, Math.round(Number(ai.ctr_score) || base.ctr_score))),
            curiosity_gap: Math.max(75, Math.min(99, Math.round(Number(ai.curiosity_gap) || base.curiosity_gap))),
            clarity: Math.max(75, Math.min(99, Math.round(Number(ai.clarity) || base.clarity))),
            thumb_line_a: String(ai.thumb_line_a || base.thumb_line_a).toUpperCase().slice(0, 22),
            thumb_line_b: String(ai.thumb_line_b || base.thumb_line_b).toUpperCase().slice(0, 22),
            thumb_line_c: String(ai.thumb_line_c || base.thumb_line_c).toUpperCase().slice(0, 22),
            char_count: title.length,
            mobile_safe: title.length <= 62,
            analyzer: `ollama:${ollamaModel}`,
          };
        });
      }
    }
  } catch {
    // Graceful fallback
  }
  return fallback;
}

function buildThumbnailAss({ headline, subPill, primaryColor, pillColor }) {
  const h = sanitizeAssText(headline).toUpperCase().slice(0, 24);
  const p = sanitizeAssText(subPill).toUpperCase().slice(0, 26);
  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1280",
    "PlayResY: 720",
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Pill,Segoe UI,40,${pillColor},&H00FFFFFF,&H00050814,&HD0050814,-1,0,0,0,100,100,2,0,3,8,0,7,54,54,48,1`,
    `Style: Hero,Segoe UI,104,${primaryColor},&H00FFFFFF,&H00050814,&H90050814,-1,0,0,0,100,100,0,0,1,9,4,1,52,440,82,1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    `Dialogue: 1,0:00:00.00,0:00:05.00,Pill,,0,0,0,,${p}`,
    `Dialogue: 2,0:00:00.00,0:00:05.00,Hero,,0,0,0,,${h}`,
    "",
  ].join("\n");
}

function renderVariantThumbnail({
  baseFramePath,
  twinImgPath,
  pipAssets,
  outPngPath,
  assPath,
  variantKey,
  headline,
  subPill,
}) {
  const styles = {
    A: {
      grade: "eq=contrast=1.18:saturation=1.28:brightness=-0.04",
      barColor: "0x050814@0.65",
      borderColor: "0xf59e0b@0.95",
      primaryColor: "&H0000D4FF", // bright gold in ASS BGR
      pillColor: "&H00FFFFFF",
    },
    B: {
      grade: "eq=contrast=1.22:saturation=1.35:brightness=-0.05,hue=h=12",
      barColor: "0x071224@0.70",
      borderColor: "0x22d3ee@0.95",
      primaryColor: "&H00FFFF38", // electric cyan in ASS BGR
      pillColor: "&H00552AFF", // crimson-red pill
    },
    C: {
      grade: "eq=contrast=1.24:saturation=1.40:brightness=-0.03",
      barColor: "0x06160e@0.68",
      borderColor: "0x4ade80@0.95",
      primaryColor: "&H004ADE80", // arcade neon green in ASS BGR
      pillColor: "&H0000D4FF",
    },
  };
  const cfg = styles[variantKey] || styles.A;
  fs.writeFileSync(
    assPath,
    buildThumbnailAss({ headline, subPill, primaryColor: cfg.primaryColor, pillColor: cfg.pillColor }),
    "utf8"
  );

  const ffArgs = ["-y", "-i", baseFramePath];
  const vParts = [
    `[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,${cfg.grade},drawbox=x=0:y=460:w=1280:h=260:color=${cfg.barColor}:t=fill,drawbox=x=0:y=0:w=1280:h=720:color=${cfg.borderColor}:t=12[bg]`,
  ];
  let prev = "[bg]";

  if (twinImgPath && fs.existsSync(twinImgPath) && pipAssets) {
    ffArgs.push("-i", twinImgPath, "-i", pipAssets.maskPath, "-i", pipAssets.activeRingPath);
    const s = pipAssets.size;
    vParts.push(
      `[1:v]scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s},format=rgba[tw_sq]`
    );
    vParts.push(`[2:v]format=gray[tw_m]`);
    vParts.push(`[tw_sq][tw_m]alphamerge[tw_cut]`);
    vParts.push(`[tw_cut][3:v]overlay=0:0[tw_ring]`);
    vParts.push(`${prev}[tw_ring]overlay=885:160[with_tw]`);
    prev = "[with_tw]";
  }

  vParts.push(`${prev}ass='${escapeFfmpegSubPath(assPath)}'[out]`);

  execFileSync(
    "ffmpeg",
    [...ffArgs, "-filter_complex", vParts.join(";"), "-map", "[out]", "-frames:v", "1", outPngPath],
    { stdio: "pipe", timeout: 25_000 }
  );
  try { fs.unlinkSync(assPath); } catch { /* ignore */ }
}

export function listCtrAbPacks(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.ctr_ab_packs_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCtrAbPack(db, pack) {
  const existing = listCtrAbPacks(db);
  const next = [pack, ...existing.filter((x) => x.id !== pack.id)].slice(0, 20);
  if (db?.setSettings) {
    db.setSettings({ ctr_ab_packs_json: JSON.stringify(next) });
  }
  return pack;
}

export function deleteCtrAbPack(db, id) {
  const existing = listCtrAbPacks(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) {
    db.setSettings({ ctr_ab_packs_json: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

export async function getCtrLabContext(db, mediaDir) {
  const ollama = await detectLocalOllamaSeo();
  return {
    ollama_online: ollama.online,
    ollama_model: ollama.model,
    available_videos: listAvailableBackdropVideos(mediaDir),
    digital_twins: listDigitalTwins(db, mediaDir),
    packs: listCtrAbPacks(db),
  };
}

export async function generateCtrAbPackCore(
  db,
  mediaDir,
  {
    topic = "8-Bit AI Viral Video Studio",
    channel_name = "FRAYMUS Sovereign Studio",
    source_video_url = "",
    avatar_twin_id = "",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const packId = `ctrlab_${crypto.randomBytes(4).toString("hex")}`;
  const isOffline = Boolean(offline_only || process.env.NODE_ENV === "test");

  const ollama = isOffline ? { online: false, model: "", baseUrl: "" } : await detectLocalOllamaSeo();
  const titles = await generateScoredTitles(topic, {
    ollamaModel: ollama.model,
    baseUrl: ollama.baseUrl,
    offlineOnly: isOffline,
  });
  const topTitle = titles[0];

  // Extract hero frame from source video (or synthesize dramatic dark gradient frame)
  const baseFramePath = path.join(mediaDir, `${packId}_base.png`);
  let extractedFrom = "procedural-studio-backdrop";
  const rawUrl = String(source_video_url || "").trim();
  if (rawUrl.startsWith("/api/media-files/")) {
    const srcVid = path.join(mediaDir, path.basename(rawUrl));
    if (fs.existsSync(srcVid)) {
      const probe = ffprobeVideo(srcVid);
      const dur = Math.max(1, Number(probe?.format?.duration) || 4);
      const seekSec = Math.min(dur * 0.45, Math.max(0.5, dur - 0.5)).toFixed(2);
      execFileSync(
        "ffmpeg",
        ["-y", "-ss", seekSec, "-i", srcVid, "-frames:v", "1", baseFramePath],
        { stdio: "pipe", timeout: 15_000 }
      );
      extractedFrom = path.basename(srcVid);
    }
  }
  if (!fs.existsSync(baseFramePath)) {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=#0b1228:s=1280x720:d=1",
        "-vf",
        "drawgrid=w=64:h=64:t=2:c=0x22d3ee@0.25,drawbox=x=80:y=80:w=740:h=340:color=0x1e293b@0.85:t=fill",
        "-frames:v",
        "1",
        baseFramePath,
      ],
      { stdio: "pipe", timeout: 15_000 }
    );
  }

  // Optional Digital Twin circular reaction badge
  const twins = listDigitalTwins(db, mediaDir);
  const twin = (avatar_twin_id && twins.find((t) => t.id === avatar_twin_id)) || twins[0] || null;
  let twinImgPath = "";
  let pipAssets = null;
  if (twin?.image_url && twin.image_url.startsWith("/api/media-files/")) {
    const candidate = path.join(mediaDir, path.basename(twin.image_url));
    if (fs.existsSync(candidate)) {
      twinImgPath = candidate;
      pipAssets = buildCircularAlphaPipAssets(mediaDir, {
        size: 340,
        accentRgb: [0, 243, 255],
        activeRgb: [255, 184, 0],
      });
    }
  }

  const variantSpecs = [
    {
      key: "A",
      name: "Variant A · Curiosity Gold",
      headline: topTitle.thumb_line_a || "$0 LOCAL STUDIO",
      subPill: "100% LOCAL · NO CLOUD",
      predicted_ctr: Number((9.8 + (topTitle.ctr_score - 90) * 0.14).toFixed(1)),
      rationale: "High-contrast gold impact headline + warm reaction halo maximizes mobile tap-through.",
    },
    {
      key: "B",
      name: "Variant B · Cyan / Crimson Split",
      headline: topTitle.thumb_line_b || "RTX 5070 WORKFLOW",
      subPill: "LIVE BENCHMARK",
      predicted_ctr: Number((9.2 + (topTitle.clarity - 90) * 0.12).toFixed(1)),
      rationale: "Electric cyan typography paired with red urgency badge signals technical proof.",
    },
    {
      key: "C",
      name: "Variant C · Arcade Neon Pop",
      headline: topTitle.thumb_line_c || "BUILT IN 40 SEC",
      subPill: "FREE OPEN STACK",
      predicted_ctr: Number((8.9 + (topTitle.curiosity_gap - 90) * 0.13).toFixed(1)),
      rationale: "Neon arcade emerald framing stands out aggressively in dark-mode YouTube feeds.",
    },
  ];

  const variants = [];
  const zipEntries = [];

  for (const spec of variantSpecs) {
    const outFile = `${packId}_thumb_${spec.key}.png`;
    const outPath = path.join(mediaDir, outFile);
    const assPath = path.join(mediaDir, `${packId}_thumb_${spec.key}.ass`);
    renderVariantThumbnail({
      baseFramePath,
      twinImgPath,
      pipAssets,
      outPngPath: outPath,
      assPath,
      variantKey: spec.key,
      headline: spec.headline,
      subPill: spec.subPill,
    });
    const buf = fs.readFileSync(outPath);
    variants.push({
      ...spec,
      image_url: `/api/media-files/${outFile}`,
      resolution: "1280x720",
      bytes: buf.length,
    });
    zipEntries.push({ name: `THUMBNAIL_${spec.key}_${spec.predicted_ctr}pct.png`, data: buf });
  }

  try { fs.unlinkSync(baseFramePath); } catch { /* ignore */ }

  const tags = [
    "#LocalAI",
    "#AIVideo",
    "#SovereignStudio",
    "#RTXGPU",
    "#YouTubeAutomation",
    "#FRAYMUS",
  ];

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${topic} (CTR A/B Pack)`,
    author: "FRAYMUS CTR Lab v5.4",
    asset_url: variants[0]?.image_url || "",
    note: `3 Thumbnails (1280x720) + 5 Scored Titles · top CTR ${variants[0]?.predicted_ctr}%`,
  });

  const seoMd = [
    `# YouTube CTR A/B Launch Pack — ${topic}`,
    "",
    `- **Channel**: ${channel_name}`,
    `- **Top Predicted CTR**: ${variants[0]?.predicted_ctr}% (${variants[0]?.name})`,
    `- **GlyphSmith Ed25519**: \`${glyph.fx_id}\``,
    "",
    "## 5 Scored Viral Titles",
    ...titles.map((t) => `${t.rank}. **${t.title}** (${t.ctr_score}/100 · ${t.angle} · ${t.char_count} chars)`),
    "",
    "## Tags",
    tags.join(" "),
    "",
  ].join("\n");

  zipEntries.push({ name: "YOUTUBE_SEO_PACK.md", data: seoMd });
  zipEntries.push({
    name: "CTR_AB_MANIFEST.json",
    data: JSON.stringify({ id: packId, topic, channel_name, variants, titles, tags, fx_id: glyph.fx_id }, null, 2),
  });

  const zipFile = `${packId}_ctr_launch_pack.zip`;
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const pack = {
    id: packId,
    topic: String(topic || "8-Bit AI Viral Video Studio").trim(),
    channel_name: String(channel_name || "FRAYMUS Sovereign Studio").trim(),
    extracted_from: extractedFrom,
    twin_name: twin?.name || "",
    variants,
    titles,
    tags,
    zip_url: `/api/media-files/${zipFile}`,
    zip_bytes: zipBuf.length,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  saveCtrAbPack(db, pack);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.ctr_lab.generated",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Generated 3 CTR Thumbnail variants + 5 scored viral titles for "${pack.topic}" (${(zipBuf.length / 1024).toFixed(1)} KB .zip · GlyphSmith ${glyph.fx_id}).`,
    });
  }

  return { pack };
}

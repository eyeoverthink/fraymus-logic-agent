import crypto from "node:crypto";
import { z } from "zod";
import { resolveProviderConfig } from "../llm.js";
import { getOrCreateAgencyKeypair } from "../sva.js";
import { listPremierePortals, safeSecretEqual } from "../media/index.js";

export const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ass": "text/plain; charset=utf-8",
  ".srt": "text/plain; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".blend": "application/octet-stream",
  ".py": "text/x-python; charset=utf-8",
  ".zip": "application/zip",
};

export function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

export async function readJsonBody(req, maxBytes = 2_000_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      const err = new Error("Request body too large");
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error("Invalid JSON body");
    err.status = 400;
    throw err;
  }
}

export function isAuthorized(req) {
  const expected = (process.env.FRAYMUS_ACCESS_KEY || "").trim();
  if (!expected) return true;
  const auth = req.headers.authorization || "";
  const headerKey = String(req.headers["x-fraymus-key"] || "").trim();
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  return safeSecretEqual(bearer, expected) || safeSecretEqual(headerKey, expected);
}

const SSE_TICKET_TTL_MS = 30_000;

export function createSseTicketStore() {
  const tickets = new Map();
  return {
    issue() {
      const now = Date.now();
      for (const [k, exp] of tickets.entries()) {
        if (exp <= now) tickets.delete(k);
      }
      while (tickets.size >= 256) {
        const oldest = tickets.keys().next().value;
        if (oldest === undefined) break;
        tickets.delete(oldest);
      }
      const ticket = `sse_${crypto.randomBytes(24).toString("hex")}`;
      tickets.set(ticket, now + SSE_TICKET_TTL_MS);
      return { ticket, expires_in_ms: SSE_TICKET_TTL_MS };
    },
    consume(rawTicket) {
      const token = String(rawTicket || "").trim();
      if (!token) return false;
      const exp = tickets.get(token);
      if (!exp) return false;
      tickets.delete(token);
      return exp > Date.now();
    },
    clear() {
      tickets.clear();
    },
  };
}

const defaultSseTicketStore = createSseTicketStore();

export function issueSseTicket() {
  return defaultSseTicketStore.issue();
}

export function consumeSseTicket(rawTicket) {
  return defaultSseTicketStore.consume(rawTicket);
}

const feedbackRateMap = new Map();
export function checkFeedbackRateLimit(ip) {
  const now = Date.now();
  if (feedbackRateMap.size >= 2000) {
    for (const [k, v] of feedbackRateMap.entries()) {
      if (now - v.windowStart > 60_000) feedbackRateMap.delete(k);
    }
    while (feedbackRateMap.size >= 2000) {
      const oldestKey = feedbackRateMap.keys().next().value;
      if (oldestKey === undefined) break;
      feedbackRateMap.delete(oldestKey);
    }
  }
  const key = String(ip || "127.0.0.1");
  const entry = feedbackRateMap.get(key);
  if (!entry || now - entry.windowStart > 60_000) {
    feedbackRateMap.set(key, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 20;
}

export function addPublicBasename(set, rawUrlOrName) {
  const s = String(rawUrlOrName || "").trim();
  if (!s) return;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) return;
  const noQuery = s.split("?")[0].split("#")[0].replace(/\\/g, "/");
  let base = "";
  if (noQuery.startsWith("/api/media-files/")) {
    const rest = noQuery.slice("/api/media-files/".length);
    if (!rest || rest.includes("/") || rest.includes("..")) return;
    base = rest;
  } else if (!noQuery.includes("/") && !noQuery.includes("..")) {
    base = noQuery;
  } else {
    return;
  }
  if (base && !base.includes("..")) set.add(base);
}

export function collectPublicMediaBasenames(db) {
  const allowed = new Set();
  for (const p of listPremierePortals(db) || []) {
    addPublicBasename(allowed, p.master_video_url);
    addPublicBasename(allowed, p.release_zip_url);
    addPublicBasename(allowed, p.manifest_url);
    addPublicBasename(allowed, p.portal_html_url);
    if (p.social_pack && typeof p.social_pack === "object") {
      addPublicBasename(allowed, p.social_pack.youtube_16x9_url);
      addPublicBasename(allowed, p.social_pack.shorts_9x16_url);
      addPublicBasename(allowed, p.social_pack.linkedin_1x1_url);
      addPublicBasename(allowed, p.social_pack.thumbnail_url);
    }
    if (p.extra_assets && typeof p.extra_assets === "object") {
      addPublicBasename(allowed, p.extra_assets.standalone_html_url);
    }
    for (const f of Array.isArray(p.files) ? p.files : []) {
      addPublicBasename(allowed, f?.filename);
      addPublicBasename(allowed, f?.url);
    }
    for (const rel of Array.isArray(p.localized_releases) ? p.localized_releases : []) {
      addPublicBasename(allowed, rel?.video_url);
      addPublicBasename(allowed, rel?.audio_url);
      addPublicBasename(allowed, rel?.vtt_url);
      addPublicBasename(allowed, rel?.srt_url);
    }
  }
  const settings = db.getSettings() || {};
  const publicKeys = [
    "creator_vault_items_v71",
    "split_reaction_runs_v53",
    "nle_timelines_v62",
    "merch_stencil_packs_v68",
    "retro_2bit_renders_v68",
    "viral_clips_v50",
  ];
  const urlFields = [
    "video_url", "audio_url", "voice_mp3_url", "frame_url", "thumbnail_url",
    "thumb_url", "image_url", "top_clip_url", "warhol_url", "htv_png_url",
    "vinyl_svg_url", "htv_svg_url", "stl_url", "zip_url", "vtt_url", "srt_url", "url",
  ];
  for (const key of publicKeys) {
    let items = settings[key];
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch { items = []; }
    }
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      for (const f of urlFields) addPublicBasename(allowed, item[f]);
      for (const c of Array.isArray(item.clips) ? item.clips : []) {
        if (c && typeof c === "object") {
          addPublicBasename(allowed, c.video_url);
          addPublicBasename(allowed, c.url);
        }
      }
    }
  }
  return allowed;
}

export function saveA2aTask(db, task) {
  const existing = db.getSetting ? db.getSetting("a2a_tasks_v9", []) : [];
  const list = Array.isArray(existing) ? existing : [];
  const next = [task, ...list.filter((t) => t && t.id !== task.id)].slice(0, 100);
  if (db.setSetting) db.setSetting("a2a_tasks_v9", next);
}

export function loadA2aTask(db, taskId) {
  const existing = db.getSetting ? db.getSetting("a2a_tasks_v9", []) : [];
  const list = Array.isArray(existing) ? existing : [];
  return list.find((t) => t && t.id === taskId) || null;
}

export function getOrCreateWebhookSecret(db) {
  const envSecret = (process.env.FRAYMUS_WEBHOOK_SECRET || "").trim();
  if (envSecret) return envSecret;
  const saved = db.getSettings();
  if (saved.webhook_secret) return saved.webhook_secret;
  const fresh = `whsec_${crypto.randomBytes(18).toString("hex")}`;
  db.setSettings({ webhook_secret: fresh });
  return fresh;
}

export function sanitizeSettingsResponse(db) {
  const saved = db.getSettings();
  const resolved = resolveProviderConfig(saved);
  const kp = getOrCreateAgencyKeypair(db);
  const webhookSecret = getOrCreateWebhookSecret(db);
  const providerKeys = saved.provider_keys || {};
  const providerVault = {};
  for (const p of ["openai", "anthropic", "gemini", "openrouter", "ollama", "custom"]) {
    const raw =
      (providerKeys[p] || "").trim() ||
      (p === "openai" ? process.env.OPENAI_API_KEY || "" : "") ||
      (p === "anthropic" ? process.env.ANTHROPIC_API_KEY || "" : "") ||
      (p === "gemini" ? process.env.GEMINI_API_KEY || "" : "") ||
      (p === "openrouter" ? process.env.OPENROUTER_API_KEY || "" : "");
    providerVault[p] = {
      configured: p === "ollama" ? true : Boolean(raw),
      preview: raw ? `••••${raw.slice(-4)}` : "",
      base_url: saved.provider_urls?.[p] || "",
    };
  }
  return {
    llm_provider: saved.llm_provider || resolved.configuredProvider || "local",
    active_provider: resolved.provider,
    llm_base_url: saved.llm_base_url ?? resolved.baseUrl,
    llm_model: saved.llm_model ?? resolved.model,
    image_model: saved.image_model ?? resolved.imageModel,
    has_api_key: resolved.hasApiKey,
    api_key_preview: resolved.apiKey ? `••••${resolved.apiKey.slice(-4)}` : "",
    is_external: resolved.isExternal,
    reviewer_name: saved.reviewer_name || "Local Reviewer",
    membrane_enabled: saved.membrane_enabled !== false,
    sva_fx_id: kp.fxId,
    sva_public_key_hex: kp.publicKeyHex,
    webhook_secret: webhookSecret,
    provider_vault: providerVault,
    auth_required: Boolean((process.env.FRAYMUS_ACCESS_KEY || "").trim()),
  };
}

export const ExecuteChainSchema = z.object({
  prompt: z.string().trim().min(5).max(4000),
  task_mode: z.enum(["software", "media", "research"]).default("software"),
  workflow_id: z.string().max(120).optional(),
  jev_threshold: z.number().min(0.5).max(0.99).optional(),
  auto_promote_memory: z.boolean().optional(),
  auto_verify_fossil: z.boolean().optional(),
  enable_tool_loop: z.boolean().optional(),
  max_tool_rounds: z.number().int().min(1).max(3).optional(),
  effort: z.enum(["low", "medium", "high"]).optional(),
  slot_overrides: z
    .object({
      Architect: z.string().max(80).optional(),
      Algorithm: z.string().max(80).optional(),
      Critic: z.string().max(80).optional(),
      Integrator: z.string().max(80).optional(),
    })
    .optional(),
});

export const VoteSchema = z.object({
  verdict: z.enum(["approve", "dispute"]),
  rationale: z.string().trim().max(500).optional(),
  reviewer_name: z.string().trim().max(80).optional(),
});

export const ForgeSchema = z.object({
  target: z.enum(["agent", "workflow"]),
});

export const AgentCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.enum(["Architect", "Algorithm", "Critic", "Integrator", "Reviewer", "Specialist"]),
  domain: z.enum(["software", "media", "research", "core"]).default("software"),
  model_hint: z.string().trim().max(80).optional(),
  system_prompt: z.string().trim().max(2000).optional(),
  jev_weight: z.number().min(0.1).max(3.0).optional(),
});

export const WorkflowCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  trigger_type: z.enum(["manual", "chain_event", "schedule"]).default("manual"),
  trigger_event: z.string().trim().max(100).optional(),
  task_mode: z.enum(["software", "media", "research"]).default("software"),
  prompt_template: z.string().trim().min(5).max(4000),
  auto_promote_memory: z.boolean().optional(),
  auto_verify_fossil: z.boolean().optional(),
  jev_threshold: z.number().min(0.5).max(0.99).optional(),
});

export const MediaGenerateSchema = z.object({
  brief: z.string().trim().min(8).max(1200),
  skill_id: z.string().max(60).optional(),
  aspect_ratio: z.enum(["16:9", "9:16", "1:1"]).optional(),
  chain_run_id: z.string().max(120).optional(),
  live_cascade: z.boolean().optional(),
  strict: z.boolean().optional(),
});

export const VisualDagRunSchema = z.object({
  prompt: z.string().trim().min(4).max(1200),
  aspect: z.enum(["16:9", "9:16", "1:1"]).default("16:9"),
  live_cascade: z.boolean().optional(),
  graph: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      nodes: z.array(z.object({ id: z.string(), type: z.string(), label: z.string().optional() })).min(1),
      edges: z
        .array(
          z.object({
            from: z.string().optional(),
            to: z.string().optional(),
            source: z.string().optional(),
            target: z.string().optional(),
          })
        )
        .default([]),
    })
    .optional(),
});

export const ReaAnalyzeSchema = z.object({
  goal: z.string().trim().max(600).optional(),
  graph: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      nodes: z.array(z.any()).min(1),
      edges: z.array(z.any()).default([]),
    })
    .optional(),
});

export const ShortsPlanSchema = z.object({
  title: z.string().trim().min(2).max(100).default("FRAYMUS Story Short"),
  script: z.string().trim().min(20).max(4000),
  aspect: z.enum(["9:16", "16:9", "1:1"]).default("9:16"),
  target_shots: z.number().int().min(3).max(10).default(6),
  style_lock: z.string().trim().max(400).optional(),
  queue_render_approval: z.boolean().optional(),
});

export const HyperFramesComposeSchema = z.object({
  title: z.string().trim().min(2).max(100),
  subtitle: z.string().trim().max(300).optional(),
  preset: z.enum(["landscape", "portrait", "square", "4k-landscape", "4k-portrait"]).default("landscape"),
  format: z.enum(["mp4", "webm", "gif"]).default("mp4"),
  fps: z.number().int().min(1).max(60).default(30),
  quality: z.enum(["draft", "looks", "delivery"]).default("looks"),
  duration_sec: z.number().min(3).max(90).default(12),
  beats: z.array(z.object({ heading: z.string().min(1).max(80), body: z.string().min(1).max(240) })).optional(),
  palette: z.array(z.string()).optional(),
  custom_html: z.string().max(50000).optional(),
});

export const CantorArrangeSchema = z.object({
  brief: z.string().trim().min(6).max(800),
  tempo_bpm: z.number().int().min(50).max(200).default(112),
  musical_key: z.string().trim().max(30).default("D minor"),
  mood: z.string().trim().max(60).default("cinematic-warm"),
  voices: z.array(z.string().min(2).max(60)).min(1).max(8).optional(),
});

export const MediaJobDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  rationale: z.string().trim().max(400).optional(),
});

export const CodeGenerateSchema = z.object({
  brief: z.string().trim().min(8).max(1600),
  language: z.enum(["typescript", "javascript", "python", "sql", "go"]).optional(),
  skill_id: z.string().max(60).optional(),
  chain_run_id: z.string().max(120).optional(),
});

export const EngagementCreateSchema = z.object({
  customer_name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(60),
  contact: z.string().trim().max(160).optional(),
  website_url: z.string().trim().max(300).optional(),
  path: z.enum(["ready_made", "built_for_you", "learn_to_build"]).default("built_for_you"),
  deliverable_type: z.enum(["content", "media", "app", "agent"]).default("app"),
  device: z.enum(["phone", "mac", "pc"]).default("phone"),
  notes: z.string().max(4000).optional(),
});

export const SettingsPatchSchema = z.object({
  llm_provider: z.enum(["local", "openai", "openrouter", "ollama", "gemini", "anthropic", "custom"]).optional(),
  llm_base_url: z.string().trim().max(300).optional(),
  llm_model: z.string().trim().max(120).optional(),
  image_model: z.string().trim().max(120).optional(),
  llm_api_key: z.string().trim().max(300).optional(),
  reviewer_name: z.string().trim().max(80).optional(),
  membrane_enabled: z.boolean().optional(),
  provider_keys: z.record(z.string().max(300)).optional(),
  provider_urls: z.record(z.string().max(300)).optional(),
  rotate_webhook_secret: z.boolean().optional(),
});

export const MembraneTestSchema = z.object({
  text: z.string().min(1).max(8000),
});

export const CrystallizeInduceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).optional(),
  domain: z.enum(["software", "media", "research", "agentic"]).default("agentic"),
  params_schema: z.record(z.any()).optional(),
  pos: z.array(z.object({ task: z.string().min(3), input: z.record(z.any()) })).min(2),
  neg: z.array(z.object({ task: z.string().min(3) })).default([]),
});

export const CrystallizeRouteSchema = z.object({
  task: z.string().trim().min(3).max(2000),
});

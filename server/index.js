import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { loadEnv } from "./env.js";
import { createDatabase } from "./db.js";
import { resolveProviderConfig, testProviderConnection } from "./llm.js";
import {
  castJevVoteCore,
  dispatchEventWorkflows,
  forgeFromChainRunCore,
  promoteLedgerToMemoryCore,
  runChainCore,
  runWorkflowNodeCore,
} from "./chain/engine.js";
import {
  draftEngagementDocsCore,
  generateCodePackCore,
  generateMediaKitCore,
} from "./chain/forges.js";
import {
  crystallizeSkill,
  getOrCreateAgencyKeypair,
  routeWithCrystallizedSkill,
  screenAndSealText,
  verifyStoredRunReceipt,
} from "./sva.js";

loadEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const MIME_TYPES = {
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
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

async function readJsonBody(req, maxBytes = 2_000_000) {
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

function isAuthorized(req) {
  const expected = (process.env.FRAYMUS_ACCESS_KEY || "").trim();
  if (!expected) return true;
  const auth = req.headers.authorization || "";
  const headerKey = req.headers["x-fraymus-key"] || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  return bearer === expected || headerKey === expected;
}

const ExecuteChainSchema = z.object({
  prompt: z.string().trim().min(5).max(4000),
  task_mode: z.enum(["software", "media", "research"]).default("software"),
  workflow_id: z.string().max(120).optional(),
  jev_threshold: z.number().min(0.5).max(0.99).optional(),
  auto_promote_memory: z.boolean().optional(),
  auto_verify_fossil: z.boolean().optional(),
  slot_overrides: z
    .object({
      Architect: z.string().max(80).optional(),
      Algorithm: z.string().max(80).optional(),
      Critic: z.string().max(80).optional(),
      Integrator: z.string().max(80).optional(),
    })
    .optional(),
});

const VoteSchema = z.object({
  verdict: z.enum(["approve", "dispute"]),
  rationale: z.string().trim().max(500).optional(),
  reviewer_name: z.string().trim().max(80).optional(),
});

const ForgeSchema = z.object({
  target: z.enum(["agent", "workflow"]),
});

const AgentCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.enum(["Architect", "Algorithm", "Critic", "Integrator", "Reviewer", "Specialist"]),
  domain: z.enum(["software", "media", "research", "core"]).default("software"),
  model_hint: z.string().trim().max(80).optional(),
  system_prompt: z.string().trim().max(2000).optional(),
  jev_weight: z.number().min(0.1).max(3.0).optional(),
});

const WorkflowCreateSchema = z.object({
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

const MediaGenerateSchema = z.object({
  brief: z.string().trim().min(8).max(1200),
  skill_id: z.string().max(60).optional(),
  aspect_ratio: z.enum(["16:9", "9:16", "1:1"]).optional(),
  chain_run_id: z.string().max(120).optional(),
});

const CodeGenerateSchema = z.object({
  brief: z.string().trim().min(8).max(1600),
  language: z.enum(["typescript", "javascript", "python", "sql", "go"]).optional(),
  skill_id: z.string().max(60).optional(),
  chain_run_id: z.string().max(120).optional(),
});

const EngagementCreateSchema = z.object({
  customer_name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(60),
  contact: z.string().trim().max(160).optional(),
  website_url: z.string().trim().max(300).optional(),
  path: z.enum(["ready_made", "built_for_you", "learn_to_build"]).default("built_for_you"),
  deliverable_type: z.enum(["content", "media", "app", "agent"]).default("app"),
  device: z.enum(["phone", "mac", "pc"]).default("phone"),
  notes: z.string().max(4000).optional(),
});

const SettingsPatchSchema = z.object({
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

const MembraneTestSchema = z.object({
  text: z.string().min(1).max(8000),
});

const CrystallizeInduceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).optional(),
  domain: z.enum(["software", "media", "research", "agentic"]).default("agentic"),
  params_schema: z.record(z.any()).optional(),
  pos: z.array(z.object({ task: z.string().min(3), input: z.record(z.any()) })).min(2),
  neg: z.array(z.object({ task: z.string().min(3) })).default([]),
});

const CrystallizeRouteSchema = z.object({
  task: z.string().trim().min(3).max(2000),
});

function getOrCreateWebhookSecret(db) {
  const envSecret = (process.env.FRAYMUS_WEBHOOK_SECRET || "").trim();
  if (envSecret) return envSecret;
  const saved = db.getSettings();
  if (saved.webhook_secret) return saved.webhook_secret;
  const fresh = `whsec_${crypto.randomBytes(18).toString("hex")}`;
  db.setSettings({ webhook_secret: fresh });
  return fresh;
}

function sanitizeSettingsResponse(db) {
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

export function createAppServer({
  dbPath = process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db"),
  mediaDir = path.join(ROOT_DIR, "data", "media"),
  distDir = path.join(ROOT_DIR, "dist"),
} = {}) {
  const resolvedDistDir = path.resolve(distDir);
  const db = createDatabase(dbPath);
  db.seedWorkspaceIfEmpty();

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = urlObj.pathname;
      const method = req.method || "GET";

      // ------------------------------------------------- Health
      if (method === "GET" && pathname === "/api/health") {
        const saved = db.getSettings();
        const provider = resolveProviderConfig(saved);
        const kp = getOrCreateAgencyKeypair(db);
        return sendJson(res, 200, {
          ok: true,
          app: "fraymus-logic-agent",
          version: "2.2.0",
          sva_gate: "@eyeoverthink/sva-gate",
          fx_id: kp.fxId,
          membrane_enabled: saved.membrane_enabled !== false,
          provider: provider.provider,
          model: provider.model,
          auth_required: Boolean((process.env.FRAYMUS_ACCESS_KEY || "").trim()),
        });
      }

      // ------------------------------------------------- Media Files
      if (method === "GET" && pathname.startsWith("/api/media-files/")) {
        const filename = path.basename(pathname.slice("/api/media-files/".length));
        if (!filename || filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
          return sendJson(res, 400, { error: "Invalid filename" });
        }
        const filePath = path.join(mediaDir, filename);
        if (!fs.existsSync(filePath)) return sendJson(res, 404, { error: "Media file not found" });
        const ext = path.extname(filename).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      // ------------------------------------------------- External Webhook Ingress (Zero-Polling Triggers)
      const webhookMatch = pathname.match(/^\/api\/webhooks\/([a-zA-Z0-9._-]+)$/);
      if (method === "POST" && webhookMatch) {
        const expectedSecret = getOrCreateWebhookSecret(db);
        const suppliedSecret =
          String(req.headers["x-webhook-secret"] || urlObj.searchParams.get("secret") || "").trim();
        if (!suppliedSecret || suppliedSecret !== expectedSecret) {
          return sendJson(res, 401, { error: "Invalid or missing webhook secret (use X-Webhook-Secret header)" });
        }
        const eventType = webhookMatch[1];
        const body = await readJsonBody(req);
        const payloadText =
          typeof body?.summary === "string" && body.summary.trim()
            ? body.summary.trim()
            : JSON.stringify(body).slice(0, 1200);
        const busEvent = db.createBusEvent({
          event_type: eventType,
          chain_run_id: "",
          source_system: "webhook",
          severity: "info",
          payload_summary: `Webhook "${eventType}" received: ${payloadText.slice(0, 260)}`,
        });
        const triggered = await dispatchEventWorkflows(db, [busEvent], 0, payloadText);
        return sendJson(res, 200, {
          ok: true,
          event: busEvent,
          triggered_workflows: triggered,
        });
      }

      // ------------------------------------------------- API Auth Guard
      if (pathname.startsWith("/api/")) {
        if (!isAuthorized(req)) {
          return sendJson(res, 401, { error: "Unauthorized: valid FRAYMUS_ACCESS_KEY required" });
        }

        // Settings
        if (method === "GET" && pathname === "/api/settings") {
          return sendJson(res, 200, sanitizeSettingsResponse(db));
        }
        if (method === "PUT" && pathname === "/api/settings") {
          const body = SettingsPatchSchema.parse(await readJsonBody(req));
          const existing = db.getSettings();
          const patch = { ...body };
          delete patch.rotate_webhook_secret;
          if (patch.llm_api_key === "") delete patch.llm_api_key;
          if (body.provider_keys) {
            const mergedKeys = { ...(existing.provider_keys || {}) };
            for (const [k, v] of Object.entries(body.provider_keys)) {
              if (typeof v === "string" && v.trim()) mergedKeys[k] = v.trim();
            }
            patch.provider_keys = mergedKeys;
          }
          if (body.provider_urls) {
            const mergedUrls = { ...(existing.provider_urls || {}) };
            for (const [k, v] of Object.entries(body.provider_urls)) {
              if (typeof v === "string") mergedUrls[k] = v.trim();
            }
            patch.provider_urls = mergedUrls;
          }
          if (body.rotate_webhook_secret) {
            patch.webhook_secret = `whsec_${crypto.randomBytes(18).toString("hex")}`;
          }
          db.setSettings(patch);
          return sendJson(res, 200, sanitizeSettingsResponse(db));
        }
        if (method === "POST" && pathname === "/api/settings/test") {
          const config = resolveProviderConfig(db.getSettings());
          const result = await testProviderConnection(config);
          return sendJson(res, 200, result);
        }
        if (method === "GET" && pathname === "/api/export") {
          return sendJson(res, 200, db.exportWorkspace());
        }

        // Runs
        if (method === "GET" && pathname === "/api/runs") {
          const limit = Math.min(100, Number(urlObj.searchParams.get("limit")) || 20);
          const status = urlObj.searchParams.get("status") || undefined;
          return sendJson(res, 200, { items: db.listChainRuns({ limit, status }) });
        }
        if (method === "POST" && pathname === "/api/runs/execute") {
          const data = ExecuteChainSchema.parse(await readJsonBody(req));
          const result = await runChainCore(db, data);
          return sendJson(res, 200, result);
        }
        const voteMatch = pathname.match(/^\/api\/runs\/([^/]+)\/vote$/);
        if (method === "POST" && voteMatch) {
          const body = VoteSchema.parse(await readJsonBody(req));
          const saved = db.getSettings();
          const result = castJevVoteCore(db, {
            chain_run_id: decodeURIComponent(voteMatch[1]),
            verdict: body.verdict,
            rationale: body.rationale,
            reviewer_name: body.reviewer_name || saved.reviewer_name || "Local Reviewer",
          });
          return sendJson(res, 200, result);
        }
        const forgeMatch = pathname.match(/^\/api\/runs\/([^/]+)\/forge$/);
        if (method === "POST" && forgeMatch) {
          const body = ForgeSchema.parse(await readJsonBody(req));
          const result = await forgeFromChainRunCore(db, {
            chain_run_id: decodeURIComponent(forgeMatch[1]),
            target: body.target,
          });
          return sendJson(res, 200, result);
        }
        const verifyReceiptMatch = pathname.match(/^\/api\/runs\/([^/]+)\/verify-receipt$/);
        if (method === "POST" && verifyReceiptMatch) {
          const run = db.getChainRun(decodeURIComponent(verifyReceiptMatch[1]));
          if (!run) return sendJson(res, 404, { error: "Chain run not found" });
          return sendJson(res, 200, verifyStoredRunReceipt(run));
        }

        // SVA Privacy Membrane live tester
        if (method === "POST" && pathname === "/api/sva/membrane-test") {
          const { text } = MembraneTestSchema.parse(await readJsonBody(req));
          const sealed = screenAndSealText(text, { enabled: true });
          const restored = sealed.session ? sealed.session.unseal(sealed.sealedText) : sealed.sealedText;
          return sendJson(res, 200, {
            sealed_text: sealed.sealedText,
            restored_text: restored,
            stats: sealed.stats,
          });
        }

        // Zero-LLM Skill Crystallizer (@eyeoverthink/sva-gate/skill)
        if (method === "GET" && pathname === "/api/crystallizer") {
          return sendJson(res, 200, { items: db.listCrystallizedSkills() });
        }
        if (method === "POST" && pathname === "/api/crystallizer/induce") {
          const body = CrystallizeInduceSchema.parse(await readJsonBody(req));
          const resInduce = crystallizeSkill({
            name: body.name,
            description: body.description,
            pos: body.pos,
            neg: body.neg,
            paramsSchema: body.params_schema || {},
          });
          if (!resInduce.ok) {
            return sendJson(res, 400, { error: resInduce.error });
          }
          const created = db.createCrystallizedSkill({
            name: body.name,
            description: body.description || "",
            domain: body.domain,
            params_schema_json: JSON.stringify(body.params_schema || {}),
            pos_json: JSON.stringify(body.pos),
            neg_json: JSON.stringify(body.neg),
            spec_json: JSON.stringify(resInduce.spec),
            loo_passed: resInduce.leaveOneOut.passed,
            loo_total: resInduce.leaveOneOut.total,
          });
          db.createBusEvent({
            event_type: "sva.skill.crystallized",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `Crystallized zero-LLM skill "${created.name}" (${created.loo_passed}/${created.loo_total} LOO verified).`,
          });
          return sendJson(res, 201, { skill: created, leaveOneOut: resInduce.leaveOneOut });
        }
        const routeSkillMatch = pathname.match(/^\/api\/crystallizer\/([^/]+)\/route$/);
        if (method === "POST" && routeSkillMatch) {
          const id = decodeURIComponent(routeSkillMatch[1]);
          const skillRec = db.getCrystallizedSkill(id);
          if (!skillRec) return sendJson(res, 404, { error: "Crystallized skill not found" });
          const { task } = CrystallizeRouteSchema.parse(await readJsonBody(req));
          const outcome = routeWithCrystallizedSkill(skillRec, task);
          const updatedSkill = db.recordCrystallizedSkillStat(id, outcome.matched);
          return sendJson(res, 200, { ...outcome, skill: updatedSkill });
        }
        const delSkillMatch = pathname.match(/^\/api\/crystallizer\/([^/]+)$/);
        if (method === "DELETE" && delSkillMatch) {
          return sendJson(res, 200, db.deleteCrystallizedSkill(decodeURIComponent(delSkillMatch[1])));
        }

        // Ledger
        if (method === "GET" && pathname === "/api/ledger") {
          const chain_run_id = urlObj.searchParams.get("chain_run_id") || undefined;
          const entry_type = urlObj.searchParams.get("entry_type") || undefined;
          const never_drop = urlObj.searchParams.get("never_drop") === "true" ? true : undefined;
          const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 60);
          return sendJson(res, 200, {
            items: db.listLedgerEntries({ chain_run_id, entry_type, never_drop, limit }),
          });
        }
        const promoteMatch = pathname.match(/^\/api\/ledger\/([^/]+)\/promote$/);
        if (method === "POST" && promoteMatch) {
          const result = promoteLedgerToMemoryCore(db, decodeURIComponent(promoteMatch[1]));
          return sendJson(res, 200, result);
        }

        // Fleet (AgentSlot)
        if (method === "GET" && pathname === "/api/fleet") {
          const role = urlObj.searchParams.get("role") || undefined;
          const domain = urlObj.searchParams.get("domain") || undefined;
          return sendJson(res, 200, { items: db.listAgentSlots({ role, domain }) });
        }
        if (method === "POST" && pathname === "/api/fleet") {
          const body = AgentCreateSchema.parse(await readJsonBody(req));
          const created = db.createAgentSlot({
            ...body,
            jev_weight: body.jev_weight ?? 1.0,
            is_active: true,
            is_forged: false,
            runs_completed: 0,
          });
          return sendJson(res, 201, created);
        }
        const fleetItemMatch = pathname.match(/^\/api\/fleet\/([^/]+)$/);
        if (fleetItemMatch) {
          const id = decodeURIComponent(fleetItemMatch[1]);
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const updated = db.updateAgentSlot(id, body);
            if (!updated) return sendJson(res, 404, { error: "Agent slot not found" });
            return sendJson(res, 200, updated);
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteAgentSlot(id));
          }
        }

        // Workflows
        if (method === "GET" && pathname === "/api/workflows") {
          return sendJson(res, 200, { items: db.listWorkflowNodes() });
        }
        if (method === "POST" && pathname === "/api/workflows") {
          const body = WorkflowCreateSchema.parse(await readJsonBody(req));
          const created = db.createWorkflowNode({
            ...body,
            auto_promote_memory: body.auto_promote_memory ?? true,
            auto_verify_fossil: body.auto_verify_fossil ?? true,
            jev_threshold: body.jev_threshold ?? 0.85,
            status: "active",
            run_count: 0,
          });
          return sendJson(res, 201, created);
        }
        const wfRunMatch = pathname.match(/^\/api\/workflows\/([^/]+)\/run$/);
        if (method === "POST" && wfRunMatch) {
          const result = await runWorkflowNodeCore(db, decodeURIComponent(wfRunMatch[1]));
          return sendJson(res, 200, result);
        }
        const wfItemMatch = pathname.match(/^\/api\/workflows\/([^/]+)$/);
        if (wfItemMatch) {
          const id = decodeURIComponent(wfItemMatch[1]);
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const updated = db.updateWorkflowNode(id, body);
            if (!updated) return sendJson(res, 404, { error: "Workflow not found" });
            return sendJson(res, 200, updated);
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteWorkflowNode(id));
          }
        }

        // Bus Events
        if (method === "GET" && pathname === "/api/bus") {
          const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 50);
          return sendJson(res, 200, { items: db.listBusEvents({ limit }) });
        }

        // Intelligence Stack
        if (method === "GET" && pathname === "/api/stack") {
          const stack_type = urlObj.searchParams.get("stack_type") || undefined;
          const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 60);
          return sendJson(res, 200, { items: db.listIntelligenceArtifacts({ stack_type, limit }) });
        }

        // Media Forge
        if (method === "GET" && pathname === "/api/media") {
          return sendJson(res, 200, { items: db.listMediaAssets({ limit: 36 }) });
        }
        if (method === "POST" && pathname === "/api/media/generate") {
          const data = MediaGenerateSchema.parse(await readJsonBody(req));
          const result = await generateMediaKitCore(db, mediaDir, data);
          return sendJson(res, 201, result);
        }
        const mediaItemMatch = pathname.match(/^\/api\/media\/([^/]+)$/);
        if (method === "DELETE" && mediaItemMatch) {
          return sendJson(res, 200, db.deleteMediaAsset(decodeURIComponent(mediaItemMatch[1])));
        }

        // Code Forge
        if (method === "GET" && pathname === "/api/code") {
          return sendJson(res, 200, { items: db.listCodeArtifacts({ limit: 36 }) });
        }
        if (method === "POST" && pathname === "/api/code/generate") {
          const data = CodeGenerateSchema.parse(await readJsonBody(req));
          const result = await generateCodePackCore(db, data);
          return sendJson(res, 201, result);
        }
        const codeItemMatch = pathname.match(/^\/api\/code\/([^/]+)$/);
        if (method === "DELETE" && codeItemMatch) {
          return sendJson(res, 200, db.deleteCodeArtifact(decodeURIComponent(codeItemMatch[1])));
        }

        // Engagements
        if (method === "GET" && pathname === "/api/engagements") {
          return sendJson(res, 200, { items: db.listEngagements({ limit: 60 }) });
        }
        if (method === "POST" && pathname === "/api/engagements") {
          const body = EngagementCreateSchema.parse(await readJsonBody(req));
          const created = db.createEngagement({ ...body, stage: "intake", ownership: "undecided" });
          return sendJson(res, 201, created);
        }
        const engDraftMatch = pathname.match(/^\/api\/engagements\/([^/]+)\/draft$/);
        if (method === "POST" && engDraftMatch) {
          const fields = await draftEngagementDocsCore(db, decodeURIComponent(engDraftMatch[1]));
          return sendJson(res, 200, fields);
        }
        const engItemMatch = pathname.match(/^\/api\/engagements\/([^/]+)$/);
        if (engItemMatch) {
          const id = decodeURIComponent(engItemMatch[1]);
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const updated = db.updateEngagement(id, body);
            if (!updated) return sendJson(res, 404, { error: "Engagement not found" });
            return sendJson(res, 200, updated);
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteEngagement(id));
          }
        }

        return sendJson(res, 404, { error: `Unknown API endpoint: ${method} ${pathname}` });
      }

      // ------------------------------------------------- Static SPA (Production)
      if (fs.existsSync(resolvedDistDir)) {
        const cleanPath = pathname === "/" ? "/index.html" : pathname;
        const candidate = path.resolve(resolvedDistDir, `.${cleanPath}`);
        if (candidate.startsWith(resolvedDistDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
          fs.createReadStream(candidate).pipe(res);
          return;
        }
        const indexHtml = path.join(resolvedDistDir, "index.html");
        if (fs.existsSync(indexHtml)) {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          fs.createReadStream(indexHtml).pipe(res);
          return;
        }
      }

      sendJson(res, 200, {
        service: "FRAYMUS Logic Agent API",
        hint: "Run `npm run dev` for development or `npm run build && npm start` for production.",
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return sendJson(res, 400, {
          error: "Validation failed",
          details: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        });
      }
      const status = Number(err?.status) || 500;
      sendJson(res, status, { error: err?.message || "Internal server error" });
    }
  });

  return { server, db };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || process.env.API_PORT || 3001);
  const host = process.env.HOST || "127.0.0.1";
  const { server } = createAppServer();
  server.listen(port, host, () => {
    console.log(`[FRAYMUS] Standalone server running at http://${host}:${port}`);
  });
}

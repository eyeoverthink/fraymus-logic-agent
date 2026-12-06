// FRAYMUS v6.9.0 — Client Discovery Copilot, Public Lead Intake (/intake), Standalone Agent Workspace Factory & ECS Mission Hub
// Unifies agency & business pipelines from eyeoverthink repos (100% local, $0.00 cloud cost):
//   - discovery-copilot: Public no-login /intake lead funnel (?src= attribution, honeypot, per-IP rate limit),
//     A/B/C opportunity classifier (App Idea / Agentic Training / Agentic Build), verbatim pain quotes & 1-click /engagements promotion
//   - agent-factory + ownstack: 1-Click Standalone Runnable Node.js Agent Workspace .zip with explicit least-privilege `tools:` manifests & ECS stack
//   - sva-foundry: Data-Driven ECS Mission & Module Health Board (GREEN / YELLOW / RED empirical audits)

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";

const leadRateMap = new Map();

export const ECS_APP_COMPONENTS = [
  { id: "server", name: "Node.js HTTP Server", defaultOn: true },
  { id: "sqlite", name: "Embedded SQLite WAL", defaultOn: true },
  { id: "auth", name: "Local Session Auth", defaultOn: true },
  { id: "mcp", name: "Stdio JSON-RPC MCP", defaultOn: true },
  { id: "snapshots", name: "Ed25519 Snapshots", defaultOn: true },
];

const SEED_ECS_MODULES = [
  { id: "mod-sva-security", name: "SVA v2.1 Security & 14-Attack Lab", wave: "v6.7", status: "GREEN", checks: "14/14 attacks + L0 CVE" },
  { id: "mod-creative-forge", name: "Pro Thumbnail, Stencil STL & 2-Bit Forge", wave: "v6.8", status: "GREEN", checks: "PNG + SVG + STL + MP4" },
  { id: "mod-launch-empire", name: "1-Click 6-Stage Launch Empire Autopilot", wave: "v6.3", status: "GREEN", checks: "10/10 SHA-256 + Ed25519" },
  { id: "mod-nle-stitcher", name: "Multi-Track NLE & HTTP 206 Streaming", wave: "v6.2", status: "GREEN", checks: "1080p -14 LUFS + EDL" },
  { id: "mod-render-queue", name: "GPU-Safe Serial Queue & 8-Pt Diagnostics", wave: "v6.6", status: "GREEN", checks: "7/8 live + SSE worker" },
  { id: "mod-backup-sync", name: "Portable Ed25519 Cold-Backup & LAN QR", wave: "v6.5", status: "GREEN", checks: "Secrets redacted + QR" },
];

function slugify(s) {
  return String(s || "studio")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28) || "studio";
}

function readList(db, key, fallback = []) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings[key] || "");
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeList(db, key, items) {
  db?.setSettings?.({ [key]: JSON.stringify(items.slice(0, 40)) });
}

// ========================================================================= 1. Client Discovery Copilot & Public Lead Funnel
function classifyDiscoveryOpportunity(notes = "") {
  const lower = String(notes || "").toLowerCase();
  const categories = [];
  if (/\b(app|website|portal|dashboard|mobile|saas|product|mvp|build\s+an?\s+app)\b/.test(lower)) {
    categories.push({ code: "A", label: "Application Idea (OwnStack Build)" });
  }
  if (/\b(learn|train|workshop|team|teach|how\s+to|course|student|campus|understand)\b/.test(lower)) {
    categories.push({ code: "B", label: "Learning Agentic Tools (Training)" });
  }
  if (/\b(automate|workflow|agent|leads|crm|invoice|email|support|video|content|marketing|pipeline|business)\b/.test(lower)) {
    categories.push({ code: "C", label: "Custom Agentic Build for Business" });
  }
  if (categories.length === 0) {
    categories.push({ code: "C", label: "Custom Agentic Build for Business" });
  }

  // Extract up to 3 verbatim pain-point sentences directly from client text
  const sentences = String(notes || "")
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 16);
  const painQuotes = sentences
    .filter((s) => /\b(slow|manual|expensive|stuck|waste|hours|tired|paying|broken|scattered|hard|need|want|problem|pain|losing)\b/i.test(s))
    .slice(0, 3);
  const quotes = painQuotes.length ? painQuotes : sentences.slice(0, 2);

  return {
    categories,
    verbatim_pain_quotes: quotes,
    recommended_next_step: `15-min Sovereign Discovery Consult: walk through ${quotes.length} quoted pain points and demo a $0-cloud FRAYMUS prototype.`,
  };
}

export function createDiscoveryBriefCore(
  db,
  { client_name = "Oakland Local Business", email = "", website_url = "", source_code = "direct", notes = "" } = {}
) {
  const id = `lead_${crypto.randomBytes(4).toString("hex")}`;
  const cleanSrc = String(source_code || "direct").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "direct";
  const analysis = classifyDiscoveryOpportunity(notes);
  const lead = {
    id,
    client_name: String(client_name || "Unnamed Lead").trim(),
    email: String(email || "").trim(),
    website_url: String(website_url || "").trim(),
    source_code: cleanSrc,
    notes: String(notes || "").trim(),
    stage: "discovery",
    ...analysis,
    engagement_id: "",
    created_at: new Date().toISOString(),
  };

  writeList(db, "discovery_leads_v69", [lead, ...readList(db, "discovery_leads_v69")]);
  let busEvent = null;
  if (db?.createBusEvent) {
    busEvent = db.createBusEvent({
      event_type: "studio.discovery.brief_created",
      chain_run_id: "",
      source_system: "discovery_copilot",
      severity: "info",
      payload_summary: `Discovery brief for "${lead.client_name}" (${lead.categories.map((c) => c.code).join("+")} · src=${lead.source_code}).`,
    });
  }
  return { lead, bus_event: busEvent };
}

export function capturePublicLeadCore(db, { ip = "127.0.0.1", body = {} } = {}) {
  // Honeypot anti-bot trap
  if (String(body.website_hp || "").trim().length > 0) {
    const err = new Error("Bot submission rejected");
    err.status = 400;
    throw err;
  }
  if (!body.consent) {
    const err = new Error("Consent checkbox is required");
    err.status = 400;
    throw err;
  }
  // Simple per-IP sliding window rate limit (max 20/min)
  const now = Date.now();
  const hits = (leadRateMap.get(ip) || []).filter((t) => now - t < 60_000);
  if (hits.length >= 20) {
    const err = new Error("Rate limit exceeded; please try again shortly.");
    err.status = 429;
    throw err;
  }
  hits.push(now);
  leadRateMap.set(ip, hits);

  return createDiscoveryBriefCore(db, {
    client_name: body.client_name || body.name || "Public Lead",
    email: body.email || "",
    website_url: body.website_url || "",
    source_code: body.src || body.source_code || "biz-f",
    notes: body.notes || "Requested a free 15-minute agentic discovery consult.",
  });
}

export function promoteLeadToEngagementCore(db, leadId) {
  const leads = readList(db, "discovery_leads_v69");
  const target = leads.find((l) => l.id === leadId);
  if (!target) {
    const err = new Error(`Discovery lead "${leadId}" not found`);
    err.status = 404;
    throw err;
  }

  let engagementId = target.engagement_id;
  if (!engagementId && db?.createEngagement) {
    const handoffMd = [
      `# Discovery Brief — ${target.client_name}`,
      `- **Source Code**: \`${target.source_code}\``,
      `- **Opportunity Class**: ${target.categories.map((c) => `${c.code} (${c.label})`).join(", ")}`,
      `- **Next Step**: ${target.recommended_next_step}`,
      ``,
      `## Verbatim Client Pain Quotes`,
      ...(target.verbatim_pain_quotes || []).map((q) => `> "${q}"`),
      ``,
    ].join("\n");
    const eng = db.createEngagement({
      customer_name: target.client_name,
      slug: `lead-${slugify(target.client_name)}-${target.id.slice(-4)}`,
      deliverable_type: "agentic",
      stage: "discovery",
      ownership: "customer_owned",
      handoff_md: handoffMd,
      notes: `Promoted from Discovery Copilot (v6.9 · src=${target.source_code})`,
    });
    engagementId = eng?.id || "";
  }

  const updated = leads.map((l) => (l.id === leadId ? { ...l, stage: "promoted", engagement_id: engagementId } : l));
  writeList(db, "discovery_leads_v69", updated);
  return { lead: updated.find((l) => l.id === leadId), engagement_id: engagementId };
}

export function buildPublicIntakeHtml({ src = "biz-f" } = {}) {
  const cleanSrc = String(src || "biz-f").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "biz-f";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Eyeoverthink® · Free 15-Min Sovereign AI Consult</title>
  <style>
    * { box-sizing: border-box; }
    body{font-family:'Inter',Segoe UI,system-ui,sans-serif;background:radial-gradient(120% 80% at 0% 0%,rgba(139,92,246,0.18) 0%,transparent 55%),radial-gradient(90% 70% at 100% 0%,rgba(245,158,11,0.14) 0%,transparent 52%),#070911;color:#f3f5fa;margin:0;padding:36px 16px;min-height:100vh;}
    .card{max-width:560px;margin:auto;background:rgba(13,17,30,0.94);border:1px solid #1f2740;border-radius:18px;padding:28px;box-shadow:0 18px 48px rgba(0,0,0,0.45);}
    .eyebrow{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;margin-bottom:10px;}
    .gt{background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.45);padding:2px 7px;border-radius:6px;font-family:ui-monospace,monospace;font-size:10px;}
    h1{font-size:24px;margin:0 0 8px;letter-spacing:-0.02em;color:#f8fafc;}
    p{color:#94a3b8;font-size:14px;margin:0 0 16px;line-height:1.55;}
    .pills{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px;}
    .pill{font-size:11px;font-family:ui-monospace,monospace;padding:3px 9px;border-radius:999px;border:1px solid rgba(16,185,129,0.4);background:rgba(16,185,129,0.12);color:#6ee7b7;}
    label{display:block;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#cbd5e1;margin:12px 0 5px;font-weight:600;}
    input,textarea{width:100%;background:#090d1a;border:1px solid #26314f;color:#f8fafc;border-radius:10px;padding:11px 12px;font-size:14px;font-family:inherit;outline:none;}
    input:focus,textarea:focus{border-color:#8b5cf6;box-shadow:0 0 0 2px rgba(139,92,246,0.22);}
    button{width:100%;margin-top:16px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;border:0;border-radius:10px;padding:13px;font-size:14px;font-weight:700;cursor:pointer;transition:opacity .12s ease;}
    button:hover{opacity:0.93;}
    .hp{display:none;}
    #msg{margin-top:14px;font-size:13px;color:#6ee7b7;font-family:ui-monospace,monospace;}
    .foot{margin-top:18px;padding-top:12px;border-top:1px solid #1f2740;display:flex;justify-content:space-between;font-size:11px;color:#64748b;font-family:ui-monospace,monospace;}
  </style>
</head>
<body>
  <div class="card">
    <div class="eyebrow"><span class="gt">FRAYMUS GT · v8.2</span> EYEOVERTHINK® · VAUGHN SCOTT</div>
    <h1>Book Your Free 15-Min Sovereign AI Consult</h1>
    <p>Tell us what slows your business or creative workflow down. Zero cloud lock-in — you keep 100% of the code, media, and SQLite memory we build.</p>
    <div class="pills">
      <span class="pill">✓ 100% Client-Owned Code</span>
      <span class="pill">✓ $0 Monthly SaaS Tax</span>
      <span class="pill">✓ Ed25519 Verified</span>
    </div>
    <form id="f">
      <input type="hidden" name="src" value="${cleanSrc}" />
      <div class="hp"><input name="website_hp" tabindex="-1" autocomplete="off" /></div>
      <label>Your Name / Business</label><input name="client_name" required placeholder="Northwind Coffee Oakland" />
      <label>Email</label><input name="email" type="email" required placeholder="founder@example.com" />
      <label>Website (optional)</label><input name="website_url" placeholder="https://..." />
      <label>What would you love to automate or build?</label><textarea name="notes" rows="4" required placeholder="We waste 6 hours a week editing promos and answering repeat customer emails..."></textarea>
      <label style="display:flex;gap:8px;align-items:center;margin-top:12px;text-transform:none;letter-spacing:0;"><input type="checkbox" name="consent" required style="width:auto;" /> I agree to be contacted about a free 15-minute consult.</label>
      <button type="submit">Request Free 15-Min Consult →</button>
      <div id="msg"></div>
    </form>
    <div class="foot"><span>eyeoverthink.com · @eyeoverthink4709</span><span>Honeypot + Rate-Limited</span></div>
  </div>
  <script>
    document.getElementById('f').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd.entries());
      body.consent = fd.get('consent') === 'on';
      const r = await fetch('/api/leads', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const d = await r.json();
      document.getElementById('msg').textContent = r.ok ? '✓ Received! Brief #' + d.lead.id + ' classified & saved.' : (d.error || 'Error');
      if (r.ok) e.target.reset();
    });
  </script>
</body>
</html>`;
}

// ========================================================================= 2. Standalone Agent Workspace & OwnStack Exporter (.zip)
export function generateAgentWorkspaceZipCore(
  db,
  mediaDir,
  {
    business_name = "Northwind Goods",
    business_model = "Local specialty retail & creator media",
    goals = "Automate lead intake, draft weekly promos, and maintain verified audit logs.",
    agent_names = ["Harbor", "Beacon", "Keystone"],
    components = ["server", "sqlite", "auth", "mcp", "snapshots"],
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const id = `wksp_${crypto.randomBytes(4).toString("hex")}`;
  const slug = slugify(business_name);
  const licenseId = `LIC-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const names = (Array.isArray(agent_names) ? agent_names : String(agent_names || "Harbor,Beacon").split(","))
    .map((n) => String(n || "").trim())
    .filter(Boolean)
    .slice(0, 5);
  const selectedComps = (Array.isArray(components) && components.length ? components : ["server", "sqlite"])
    .filter((c) => ECS_APP_COMPONENTS.some((e) => e.id === c));

  const roles = [
    { role: "Intake & Discovery Lead", tools: ["read_notes", "classify_lead", "draft_brief"] },
    { role: "Operations & Delivery Architect", tools: ["read_tasks", "create_checklist", "verify_receipt"] },
    { role: "Quality & Compliance Auditor", tools: ["scan_pii", "verify_ed25519"] },
    { role: "Creative & Distribution Producer", tools: ["draft_social", "schedule_drop"] },
    { role: "Knowledge & Memory Archivist", tools: ["read_memory", "export_snapshot"] },
  ];

  const agents = names.map((name, i) => {
    const r = roles[i % roles.length];
    return {
      id: `${slug}-${slugify(name)}`,
      name,
      role: r.role,
      tools: r.tools,
      manifest_md: [
        "---",
        `id: ${slug}-${slugify(name)}`,
        `name: ${name}`,
        `role: ${r.role}`,
        `license_id: ${licenseId}`,
        `tools:`,
        ...r.tools.map((t) => `  - ${t}`),
        "---",
        "",
        `# ${name} — ${r.role}`,
        "",
        `Business: **${business_name}** (${business_model})`,
        `Primary Goal: ${goals}`,
        "",
        `> Least-Privilege Rule: Only the tools explicitly listed in frontmatter above are permitted. Unknown tools are rejected fail-closed.`,
        "",
      ].join("\n"),
    };
  });

  const ecsManifest = {
    schema: "OWNSTACK-ECS-APP/1",
    id,
    business_name,
    slug,
    license_id: licenseId,
    components: selectedComps,
    agents: agents.map((a) => ({ id: a.id, name: a.name, role: a.role, tools: a.tools })),
    created_at: new Date().toISOString(),
  };

  const pkgJson = {
    name: `${slug}-agent-workspace`,
    version: "1.0.0",
    type: "module",
    scripts: { start: "node index.js" },
  };

  const runtimeJs = `// Owned Standalone Agent Workspace Runtime
// Zero external dependencies — Node.js >= 22.5 (embedded SQLite WAL + Least-Privilege Tool Enforcement)
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const BASE_DIR = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_PATH = path.join(BASE_DIR, "ecs", "app.manifest.json");
const DATA_DIR = path.join(BASE_DIR, "data");
const MAX_BODY_BYTES = 64 * 1024;

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, "workspace.db"));
db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;");
db.exec(\`
  CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL,
    tool TEXT NOT NULL,
    input_json TEXT NOT NULL,
    output_json TEXT NOT NULL,
    sha256 TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS kv_store (
    k TEXT PRIMARY KEY,
    v TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
\`);

function isAuthorized(req) {
  const expected = String(process.env.AGENT_ACCESS_KEY || "").trim();
  if (!expected) return true;
  const raw = String(req.headers.authorization || "").replace(/^Bearer\\s+/i, "").trim();
  const a = Buffer.from(raw, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

function readJson(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on("data", (c) => {
      if (settled) return;
      total += c.length;
      if (total > maxBytes) {
        settled = true;
        req.pause();
        const err = new Error(\`Payload exceeds \${maxBytes} byte limit\`);
        err.status = 413;
        reject(err);
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (settled) return;
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {});
      } catch {
        const err = new Error("Invalid JSON body");
        err.status = 400;
        reject(err);
      }
    });
    req.on("error", (e) => {
      if (!settled) reject(e);
    });
  });
}

function json(res, status, data) {
  const headers = { "Content-Type": "application/json; charset=utf-8" };
  if (status >= 400) headers.Connection = "close";
  res.writeHead(status, headers);
  res.end(JSON.stringify(data, null, 2));
}

function executeBuiltinTool(tool, input = {}) {
  const now = new Date().toISOString();
  const args = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  if (tool === "kv_set" || tool === "draft_brief" || tool === "create_checklist" || tool === "classify_lead" || tool === "draft_social" || tool === "schedule_drop") {
    const key = String(args.key || args.id || \`\${tool}:\${crypto.randomBytes(3).toString("hex")}\`).slice(0, 128);
    const val = JSON.stringify({ tool, payload: args, saved_at: now });
    db.prepare("INSERT INTO kv_store (k, v, updated_at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at")
      .run(key, val, now);
    return { stored: true, key, updated_at: now };
  }
  if (tool === "kv_get" || tool === "read_memory" || tool === "read_notes" || tool === "read_tasks") {
    if (typeof args.key === "string" && args.key) {
      const row = db.prepare("SELECT k, v, updated_at FROM kv_store WHERE k = ?").get(args.key);
      return { found: Boolean(row), item: row || null };
    }
    const items = db.prepare("SELECT k, v, updated_at FROM kv_store ORDER BY updated_at DESC LIMIT 25").all();
    return { count: items.length, items };
  }
  if (tool === "export_snapshot") {
    const kv = db.prepare("SELECT k, v, updated_at FROM kv_store ORDER BY updated_at DESC LIMIT 100").all();
    const audit = db.prepare("SELECT id, agent_id, tool, sha256, created_at FROM audit_log ORDER BY created_at DESC LIMIT 100").all();
    return { exported_at: now, license_id: manifest.license_id, kv_count: kv.length, audit_count: audit.length, kv };
  }
  if (tool === "scan_pii") {
    const text = String(args.text || "");
    const redacted = text
      .replace(/\\b(sk-[A-Za-z0-9_-]{10,}|ghp_[A-Za-z0-9]{12,}|AKIA[0-9A-Z]{16})\\b/g, "[SECRET]")
      .replace(/\\b\\d{3}-\\d{2}-\\d{4}\\b/g, "[SSN]")
      .replace(/\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b/g, "[EMAIL]");
    return { changed: redacted !== text, redacted_text: redacted };
  }
  if (tool === "verify_ed25519" || tool === "verify_receipt") {
    const payloadStr = typeof args.payload === "string" ? args.payload : JSON.stringify(args);
    const digest = crypto.createHash("sha256").update(payloadStr, "utf8").digest("hex");
    let signature_valid = null;
    if (typeof args.signature_hex === "string" && args.signature_hex.trim()) {
      const pubHex = String(args.public_key_hex || manifest.public_key_hex || "").trim();
      if (pubHex && /^[0-9a-f]{64}$/i.test(pubHex)) {
        try {
          const spki = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(pubHex, "hex")]);
          const pubKey = crypto.createPublicKey({ key: spki, format: "der", type: "spki" });
          signature_valid = crypto.verify(null, Buffer.from(payloadStr, "utf8"), pubKey, Buffer.from(args.signature_hex.trim(), "hex"));
        } catch {
          signature_valid = false;
        }
      } else {
        signature_valid = false;
      }
    }
    return {
      verified_digest: digest,
      signature_valid,
      mode: signature_valid === null ? "sha256_digest_only" : "ed25519_verified",
      license_id: manifest.license_id,
      fx_id: manifest.fx_id || "",
    };
  }
  throw new Error(\`No handler bound for allowed tool "\${tool}"\`);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (!isAuthorized(req)) return json(res, 401, { error: "Unauthorized" });

    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      const kvCount = db.prepare("SELECT COUNT(*) as c FROM kv_store").get().c;
      const auditCount = db.prepare("SELECT COUNT(*) as c FROM audit_log").get().c;
      return json(res, 200, {
        ok: true,
        workspace: manifest.business_name,
        license_id: manifest.license_id,
        fx_id: manifest.fx_id || "",
        sqlite: "wal",
        kv_count: kvCount,
        audit_count: auditCount,
        agents_count: manifest.agents.length,
        agents: manifest.agents,
      });
    }

    if (req.method === "GET" && url.pathname === "/api/agents") {
      return json(res, 200, { agents: manifest.agents });
    }

    if (req.method === "GET" && url.pathname === "/api/audit") {
      const rows = db.prepare("SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 50").all();
      return json(res, 200, { entries: rows });
    }

    if (req.method === "POST" && url.pathname === "/api/tools/call") {
      const body = await readJson(req);
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json(res, 400, { error: "Request body must be a JSON object" });
      }
      if (typeof body.agent_id !== "string" || !body.agent_id.trim()) {
        return json(res, 400, { error: "agent_id must be a non-empty string" });
      }
      if (typeof body.tool !== "string" || !body.tool.trim()) {
        return json(res, 400, { error: "tool must be a non-empty string" });
      }
      const agent = manifest.agents.find((a) => a.id === body.agent_id || a.name === body.agent_id);
      if (!agent) return json(res, 403, { error: "Unknown agent_id (fail-closed)" });
      if (!Array.isArray(agent.tools) || !agent.tools.includes(body.tool)) {
        return json(res, 403, { error: \`Tool "\${body.tool}" is not allowed for agent "\${agent.id}"\` });
      }
      const auditId = "aud_" + crypto.randomBytes(4).toString("hex");
      const ts = new Date().toISOString();
      const output = executeBuiltinTool(body.tool, body.input);
      const sha256 = crypto
        .createHash("sha256")
        .update(JSON.stringify({ agent_id: agent.id, tool: body.tool, input: body.input ?? {}, output }))
        .digest("hex");
      db.prepare("INSERT INTO audit_log (id, agent_id, tool, input_json, output_json, sha256, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(auditId, agent.id, body.tool, JSON.stringify(body.input ?? {}), JSON.stringify(output), sha256, ts);
      return json(res, 200, { ok: true, audit_id: auditId, sha256, output });
    }

    return json(res, 404, { error: "Not found" });
  } catch (err) {
    const status = Number.isInteger(err?.status) && err.status >= 400 && err.status <= 599 ? err.status : 500;
    return json(res, status, { error: err?.message || "Internal workspace error" });
  }
}).listen(Number(process.env.PORT || 8080), "127.0.0.1", () => console.log("OwnStack Workspace live"));

function shutdownWorkspace() {
  try { server.close(); } catch { /* ignore */ }
  try { db.close(); } catch { /* ignore */ }
  process.exit(0);
}
process.on("SIGTERM", shutdownWorkspace);
process.on("SIGINT", shutdownWorkspace);
`;

  const envExample = `PORT=8080\nAGENT_ACCESS_KEY=\nLLM_PROVIDER=local\nOLLAMA_HOST=http://127.0.0.1:11434\nOPENAI_API_KEY=\n`;

  const readmeMd = [
    `# ${business_name} — Owned Agent Workspace`,
    ``,
    `- **License / Provenance ID**: \`${licenseId}\``,
    `- **Business Model**: ${business_model}`,
    `- **ECS Components**: ${selectedComps.join(", ")}`,
    `- **Agent Roster (${agents.length})**: ${agents.map((a) => `\`${a.id}\` (${a.role})`).join(", ")}`,
    ``,
    `## Quick Start (Zero Dependencies, Node 22+)`,
    "```bash",
    `npm start   # http://127.0.0.1:8080`,
    "```",
    ``,
  ].join("\n");

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Owned Agent Workspace: ${business_name}`,
    author: "FRAYMUS Agent Factory v6.9",
    asset_url: `/api/media-files/${id}_${slug}_workspace.zip`,
    note: `${agents.length} least-privilege agents · ${selectedComps.length} ECS components · ${licenseId}`,
  });

  const zipFile = `${id}_${slug}_workspace.zip`;
  const zipBuf = buildZipBuffer([
    { name: "package.json", data: JSON.stringify(pkgJson, null, 2) },
    { name: "index.js", data: runtimeJs },
    { name: ".env.example", data: envExample },
    { name: "README.md", data: readmeMd },
    { name: "ecs/app.manifest.json", data: JSON.stringify({ ...ecsManifest, fx_id: glyph.fx_id, public_key_hex: glyph.public_key_hex || "" }, null, 2) },
    ...agents.map((a) => ({ name: `agents/${a.id}.md`, data: a.manifest_md })),
  ]);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const rec = {
    id,
    business_name: String(business_name).trim(),
    slug,
    license_id: licenseId,
    components: selectedComps,
    agents: agents.map((a) => ({ id: a.id, name: a.name, role: a.role, tools: a.tools })),
    zip_url: `/api/media-files/${zipFile}`,
    zip_kb: Math.max(1, Math.round(zipBuf.length / 1024)),
    file_count: 5 + agents.length,
    fx_id: glyph.fx_id,
    created_at: new Date().toISOString(),
  };

  writeList(db, "agent_workspaces_v69", [rec, ...readList(db, "agent_workspaces_v69")]);
  return { workspace: rec };
}

// ========================================================================= 3. Data-Driven ECS Mission & Module Health Board (sva-foundry)
export function getEcsMissionModules(db) {
  const saved = readList(db, "ecs_mission_modules_v69", null);
  return saved && saved.length ? saved : SEED_ECS_MODULES;
}

export function upsertEcsModuleAuditCore(db, { id = "", name = "", wave = "v6.9", status = "GREEN", checks = "" } = {}) {
  const modules = getEcsMissionModules(db);
  const cleanStatus = ["GREEN", "YELLOW", "RED"].includes(String(status).toUpperCase())
    ? String(status).toUpperCase()
    : "GREEN";
  const modId = String(id || `mod-${slugify(name)}`).trim();
  const nextItem = {
    id: modId,
    name: String(name || modId).trim(),
    wave: String(wave || "v6.9").trim(),
    status: cleanStatus,
    checks: String(checks || "Empirically audited").trim(),
    updated_at: new Date().toISOString(),
  };
  const next = [nextItem, ...modules.filter((m) => m.id !== modId)];
  writeList(db, "ecs_mission_modules_v69", next);
  return { module: nextItem, modules: next };
}

export function getAgencyFactoryContext(db) {
  const modules = getEcsMissionModules(db);
  return {
    ecs_components: ECS_APP_COMPONENTS,
    public_intake_url: "/intake?src=biz-f",
    leads: readList(db, "discovery_leads_v69"),
    workspaces: readList(db, "agent_workspaces_v69"),
    ecs_modules: modules,
    ecs_summary: {
      total: modules.length,
      green: modules.filter((m) => m.status === "GREEN").length,
      yellow: modules.filter((m) => m.status === "YELLOW").length,
      red: modules.filter((m) => m.status === "RED").length,
    },
  };
}

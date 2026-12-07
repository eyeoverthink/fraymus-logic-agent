import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { CHANDRA_FLEET_SEEDS, MEDIA_DESIGN_AGENT_SEEDS, REA_AGENT_SEEDS, STARTER_WORKFLOWS } from "../src/lib/fleetSeeds.js";
import { SAMPLE_CHAIN_RUN } from "../src/lib/sampleChainData.js";
import { crystallizeSkill, evaluateSvaJevCompliance, mintRunSvaReceipt, scanArtifactFactualDrift } from "./sva.js";

export function newId(prefix = "id") {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

function toBool(v) {
  return Boolean(v);
}

function fromBool(v) {
  return v ? 1 : 0;
}

export function createDatabase(dbPath) {
  const resolved = dbPath === ":memory:" ? ":memory:" : path.resolve(dbPath);
  if (resolved !== ":memory:") {
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
  }

  const db = new DatabaseSync(resolved);
  if (resolved !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA synchronous = NORMAL;");
    db.exec("PRAGMA busy_timeout = 5000;");
  }
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS chain_runs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      task_mode TEXT NOT NULL,
      status TEXT NOT NULL,
      current_pass INTEGER DEFAULT 2,
      jev_score REAL DEFAULT 0,
      jev_status TEXT DEFAULT 'pending',
      jev_threshold REAL DEFAULT 0.8,
      stages_json TEXT DEFAULT '[]',
      review_votes_json TEXT DEFAULT '[]',
      final_artifact TEXT DEFAULT '',
      workflow_id TEXT DEFAULT '',
      skills_json TEXT DEFAULT '[]',
      media_kit_json TEXT DEFAULT '',
      code_pack_json TEXT DEFAULT '',
      protocol_json TEXT DEFAULT '',
      receipt_json TEXT DEFAULT '',
      opeg_json TEXT DEFAULT '',
      sva_meta_json TEXT DEFAULT '',
      provider_mode TEXT DEFAULT 'local',
      duration_ms INTEGER DEFAULT 0,
      created_date TEXT NOT NULL,
      updated_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crystallized_skills (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      domain TEXT DEFAULT 'agentic',
      params_schema_json TEXT DEFAULT '{}',
      pos_json TEXT DEFAULT '[]',
      neg_json TEXT DEFAULT '[]',
      spec_json TEXT DEFAULT '{}',
      loo_passed INTEGER DEFAULT 0,
      loo_total INTEGER DEFAULT 0,
      hits INTEGER DEFAULT 0,
      refusals INTEGER DEFAULT 0,
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ledger_entries (
      id TEXT PRIMARY KEY,
      chain_run_id TEXT NOT NULL,
      chain_title TEXT DEFAULT '',
      entry_type TEXT NOT NULL,
      source_stage TEXT NOT NULL,
      pass_number INTEGER DEFAULT 2,
      content TEXT NOT NULL,
      provenance TEXT DEFAULT '',
      dedup_key TEXT NOT NULL,
      never_drop INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active',
      created_date TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_ledger_run_dedup
      ON ledger_entries (chain_run_id, dedup_key);
    CREATE INDEX IF NOT EXISTS idx_ledger_created
      ON ledger_entries (created_date DESC);

    CREATE TABLE IF NOT EXISTS agent_slots (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slot_code TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL,
      domain TEXT NOT NULL,
      model_hint TEXT DEFAULT '',
      system_prompt TEXT DEFAULT '',
      jev_weight REAL DEFAULT 1.0,
      is_active INTEGER DEFAULT 1,
      is_forged INTEGER DEFAULT 0,
      runs_completed INTEGER DEFAULT 0,
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workflow_nodes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      trigger_type TEXT NOT NULL,
      trigger_event TEXT DEFAULT '',
      task_mode TEXT NOT NULL,
      prompt_template TEXT NOT NULL,
      auto_promote_memory INTEGER DEFAULT 0,
      auto_verify_fossil INTEGER DEFAULT 1,
      jev_threshold REAL DEFAULT 0.85,
      status TEXT DEFAULT 'active',
      last_run_at TEXT DEFAULT '',
      run_count INTEGER DEFAULT 0,
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bus_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      chain_run_id TEXT DEFAULT '',
      source_system TEXT NOT NULL,
      severity TEXT NOT NULL,
      payload_summary TEXT NOT NULL,
      created_date TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bus_created
      ON bus_events (created_date DESC);

    CREATE TABLE IF NOT EXISTS intelligence_artifacts (
      id TEXT PRIMARY KEY,
      stack_type TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT DEFAULT '',
      content TEXT NOT NULL,
      domain TEXT NOT NULL,
      source_run_id TEXT DEFAULT '',
      source_ledger_id TEXT DEFAULT '',
      jev_score REAL DEFAULT 0,
      provenance TEXT DEFAULT '',
      verified INTEGER DEFAULT 1,
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      brief TEXT NOT NULL,
      skill_id TEXT DEFAULT '',
      skill_name TEXT DEFAULT '',
      aspect_ratio TEXT DEFAULT '16:9',
      hero_prompt TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      blueprint_json TEXT DEFAULT '',
      chain_run_id TEXT DEFAULT '',
      status TEXT DEFAULT 'rendered',
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS code_artifacts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      brief TEXT NOT NULL,
      language TEXT NOT NULL,
      skill_id TEXT DEFAULT '',
      skill_name TEXT DEFAULT '',
      architecture TEXT DEFAULT '',
      entry_file TEXT DEFAULT '',
      files_json TEXT DEFAULT '[]',
      tests_json TEXT DEFAULT '[]',
      risks_json TEXT DEFAULT '[]',
      integration_notes TEXT DEFAULT '',
      chain_run_id TEXT DEFAULT '',
      status TEXT DEFAULT 'generated',
      created_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS engagements (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      slug TEXT NOT NULL,
      contact TEXT DEFAULT '',
      website_url TEXT DEFAULT '',
      path TEXT DEFAULT 'built_for_you',
      deliverable_type TEXT DEFAULT 'app',
      device TEXT DEFAULT 'phone',
      stage TEXT DEFAULT 'intake',
      ownership TEXT DEFAULT 'undecided',
      live_url TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      checklist_json TEXT DEFAULT '{}',
      brief_md TEXT DEFAULT '',
      proposal_md TEXT DEFAULT '',
      handoff_md TEXT DEFAULT '',
      created_date TEXT NOT NULL,
      updated_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_jobs (
      id TEXT PRIMARY KEY,
      job_type TEXT NOT NULL,
      title TEXT NOT NULL,
      risk_tier TEXT DEFAULT 'safe',
      approval_status TEXT DEFAULT 'auto_approved',
      input_json TEXT DEFAULT '{}',
      output_json TEXT DEFAULT '{}',
      before_url TEXT DEFAULT '',
      after_url TEXT DEFAULT '',
      preview_url TEXT DEFAULT '',
      rationale TEXT DEFAULT '',
      created_date TEXT NOT NULL,
      updated_date TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_media_jobs_created
      ON media_jobs (created_date DESC);

    CREATE TABLE IF NOT EXISTS studio_projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      script TEXT NOT NULL,
      look_id TEXT DEFAULT 'a24-warm-35mm',
      aspect TEXT DEFAULT '9:16',
      voice TEXT DEFAULT 'en-US-AndrewMultilingualNeural',
      caption_style TEXT DEFAULT 'gold-karaoke',
      music_tags TEXT DEFAULT '',
      shots_json TEXT DEFAULT '[]',
      voice_url TEXT DEFAULT '',
      music_url TEXT DEFAULT '',
      video_url TEXT DEFAULT '',
      status TEXT DEFAULT 'draft',
      meta_json TEXT DEFAULT '{}',
      created_date TEXT NOT NULL,
      updated_date TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_studio_projects_updated
      ON studio_projects (updated_date DESC);

    -- FRAYMUS v9.1.0: Normalized indexed tables replacing high-churn app_settings JSON blobs
    CREATE TABLE IF NOT EXISTS premiere_portals (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT DEFAULT '',
      client_name TEXT DEFAULT '',
      client_status TEXT DEFAULT 'awaiting_client_signoff',
      engagement_id TEXT DEFAULT '',
      published_at TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_premiere_portals_published
      ON premiere_portals (published_at DESC);

    CREATE TABLE IF NOT EXISTS render_queue_jobs (
      id TEXT PRIMARY KEY,
      title TEXT DEFAULT '',
      job_type TEXT DEFAULT '',
      status TEXT NOT NULL,
      priority INTEGER DEFAULT 2,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS premiere_revisions (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      verdict TEXT NOT NULL,
      reviewer_name TEXT DEFAULT '',
      synced_engagement_id TEXT DEFAULT '',
      triaged_at TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_premiere_revisions_slug
      ON premiere_revisions (slug, triaged_at DESC);

    CREATE TABLE IF NOT EXISTS run_annotations (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      section TEXT DEFAULT 'output',
      comment TEXT NOT NULL,
      severity TEXT DEFAULT 'note',
      author TEXT DEFAULT 'reviewer',
      status TEXT DEFAULT 'open',
      created_date TEXT NOT NULL,
      updated_date TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_run_annotations_run
      ON run_annotations (run_id, created_date DESC);

    CREATE TABLE IF NOT EXISTS team_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id TEXT NOT NULL,
      role TEXT NOT NULL,
      text TEXT DEFAULT '',
      question_json TEXT DEFAULT '',
      approval_json TEXT DEFAULT '',
      grounding_json TEXT DEFAULT '[]',
      tool_steps_json TEXT DEFAULT '[]',
      error INTEGER DEFAULT 0,
      status TEXT DEFAULT 'done',
      from_agent_id TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_team_messages_agent
      ON team_messages (agent_id, id);

    CREATE TABLE IF NOT EXISTS agent_routines (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      name TEXT NOT NULL,
      cron TEXT NOT NULL,
      instruction TEXT NOT NULL,
      enabled INTEGER DEFAULT 1,
      last_run_at INTEGER,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_agent_routines_agent
      ON agent_routines (agent_id, created_at ASC);

    CREATE TABLE IF NOT EXISTS review_rules (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      rule TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agent_approvals (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      message_id INTEGER,
      tool_name TEXT NOT NULL,
      action_summary TEXT NOT NULL,
      arguments_json TEXT DEFAULT '{}',
      risk_note TEXT DEFAULT '',
      matched_rule TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      receipt_json TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      expires_at INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_agent_approvals_status
      ON agent_approvals (status, agent_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS vault_secrets (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      key_name TEXT NOT NULL UNIQUE,
      masked_hint TEXT NOT NULL,
      encrypted_value TEXT NOT NULL,
      iv_hex TEXT NOT NULL,
      tag_hex TEXT NOT NULL,
      salt_hex TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );
  `);

  const vaultCols = new Set(db.prepare("PRAGMA table_info(vault_secrets)").all().map((c) => c.name));
  if (!vaultCols.has("salt_hex")) {
    db.exec("ALTER TABLE vault_secrets ADD COLUMN salt_hex TEXT NOT NULL DEFAULT '';");
  }

  // Ensure normalized studio tables tolerate pre-existing column layouts safely
  const rqCols = new Set(db.prepare("PRAGMA table_info(render_queue_jobs)").all().map((c) => c.name));
  if (!rqCols.has("priority")) db.exec("ALTER TABLE render_queue_jobs ADD COLUMN priority INTEGER DEFAULT 2;");
  if (!rqCols.has("created_at")) db.exec("ALTER TABLE render_queue_jobs ADD COLUMN created_at TEXT DEFAULT '';");
  if (!rqCols.has("updated_at")) db.exec("ALTER TABLE render_queue_jobs ADD COLUMN updated_at TEXT DEFAULT '';");
  if (!rqCols.has("payload_json")) db.exec("ALTER TABLE render_queue_jobs ADD COLUMN payload_json TEXT DEFAULT '{}';");
  if (rqCols.has("data_json")) {
    db.exec("UPDATE render_queue_jobs SET payload_json = data_json WHERE payload_json = '{}' OR payload_json IS NULL OR payload_json = '';");
  }
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_render_queue_status_prio
      ON render_queue_jobs (status, priority ASC, created_at ASC);
  `);

  const ppCols = new Set(db.prepare("PRAGMA table_info(premiere_portals)").all().map((c) => c.name));
  if (!ppCols.has("client_name")) db.exec("ALTER TABLE premiere_portals ADD COLUMN client_name TEXT DEFAULT '';");
  if (!ppCols.has("payload_json")) db.exec("ALTER TABLE premiere_portals ADD COLUMN payload_json TEXT DEFAULT '{}';");
  if (!ppCols.has("updated_at")) db.exec("ALTER TABLE premiere_portals ADD COLUMN updated_at TEXT DEFAULT '';");
  if (ppCols.has("data_json")) {
    db.exec("UPDATE premiere_portals SET payload_json = data_json WHERE payload_json = '{}' OR payload_json IS NULL OR payload_json = '';");
  }

  const prCols = new Set(db.prepare("PRAGMA table_info(premiere_revisions)").all().map((c) => c.name));
  if (!prCols.has("payload_json")) db.exec("ALTER TABLE premiere_revisions ADD COLUMN payload_json TEXT DEFAULT '{}';");
  if (prCols.has("data_json")) {
    db.exec("UPDATE premiere_revisions SET payload_json = data_json WHERE payload_json = '{}' OR payload_json IS NULL OR payload_json = '';");
  }

  // Safe migrations for existing SQLite databases created prior to SVA-Gate integration
  const existingRunCols = new Set(
    db.prepare("PRAGMA table_info(chain_runs)").all().map((c) => c.name)
  );
  for (const col of ["receipt_json", "opeg_json", "sva_meta_json"]) {
    if (!existingRunCols.has(col)) {
      db.exec(`ALTER TABLE chain_runs ADD COLUMN ${col} TEXT DEFAULT '';`);
    }
  }

  function hydrateAgent(row) {
    if (!row) return null;
    return {
      ...row,
      is_active: toBool(row.is_active),
      is_forged: toBool(row.is_forged),
    };
  }

  function hydrateLedger(row) {
    if (!row) return null;
    return { ...row, never_drop: toBool(row.never_drop) };
  }

  function hydrateWorkflow(row) {
    if (!row) return null;
    return {
      ...row,
      auto_promote_memory: toBool(row.auto_promote_memory),
      auto_verify_fossil: toBool(row.auto_verify_fossil),
    };
  }

  function hydrateArtifact(row) {
    if (!row) return null;
    return { ...row, verified: toBool(row.verified) };
  }

  function safeJsonParse(raw, fallback) {
    if (!raw || typeof raw !== "string") return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function hydrateTeamMessage(row) {
    if (!row) return null;
    return {
      id: Number(row.id),
      agent_id: row.agent_id,
      role: row.role,
      text: row.text || "",
      question: row.question_json ? safeJsonParse(row.question_json, null) : null,
      approval: row.approval_json ? safeJsonParse(row.approval_json, null) : null,
      grounding: safeJsonParse(row.grounding_json, []),
      tool_steps: safeJsonParse(row.tool_steps_json, []),
      error: toBool(row.error),
      status: row.status || "done",
      from_agent_id: row.from_agent_id || null,
      created_at: Number(row.created_at),
    };
  }

  function hydrateRoutine(row) {
    if (!row) return null;
    return {
      id: row.id,
      agent_id: row.agent_id,
      name: row.name,
      cron: row.cron,
      instruction: row.instruction,
      enabled: toBool(row.enabled),
      last_run_at: row.last_run_at != null ? Number(row.last_run_at) : null,
      created_at: Number(row.created_at),
    };
  }

  function hydrateApproval(row) {
    if (!row) return null;
    return {
      id: row.id,
      agent_id: row.agent_id,
      message_id: row.message_id != null ? Number(row.message_id) : undefined,
      tool_name: row.tool_name,
      action_summary: row.action_summary,
      arguments_json: row.arguments_json || "{}",
      risk_note: row.risk_note || "",
      matched_rule: row.matched_rule || undefined,
      status: row.status,
      receipt: row.receipt_json ? safeJsonParse(row.receipt_json, null) : null,
      created_at: Number(row.created_at),
      expires_at: row.expires_at != null ? Number(row.expires_at) : undefined,
    };
  }

  const repo = {
    raw: db,

    // --------------------------------------------------------- ChainRun
    listChainRuns({ limit = 20, status } = {}) {
      if (status) {
        return db
          .prepare("SELECT * FROM chain_runs WHERE status = ? ORDER BY created_date DESC LIMIT ?")
          .all(status, limit);
      }
      return db
        .prepare("SELECT * FROM chain_runs ORDER BY created_date DESC LIMIT ?")
        .all(limit);
    },

    getChainRun(id) {
      return db.prepare("SELECT * FROM chain_runs WHERE id = ?").get(id) || null;
    },

    createChainRun(data) {
      const id = data.id || newId("run");
      const ts = data.created_date || nowIso();
      db.prepare(`
        INSERT INTO chain_runs (
          id, title, prompt, task_mode, status, current_pass, jev_score, jev_status, jev_threshold,
          stages_json, review_votes_json, final_artifact, workflow_id, skills_json,
          media_kit_json, code_pack_json, protocol_json, receipt_json, opeg_json, sva_meta_json,
          provider_mode, duration_ms, created_date, updated_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.title,
        data.prompt,
        data.task_mode || "software",
        data.status || "verified",
        data.current_pass ?? 2,
        data.jev_score ?? 0,
        data.jev_status || "pending",
        data.jev_threshold ?? 0.8,
        data.stages_json || "[]",
        data.review_votes_json || "[]",
        data.final_artifact || "",
        data.workflow_id || "",
        data.skills_json || "[]",
        data.media_kit_json || "",
        data.code_pack_json || "",
        data.protocol_json || "",
        data.receipt_json || "",
        data.opeg_json || "",
        data.sva_meta_json || "",
        data.provider_mode || "local",
        data.duration_ms ?? 0,
        ts,
        ts
      );
      return repo.getChainRun(id);
    },

    updateChainRun(id, fields) {
      const allowed = [
        "title", "status", "current_pass", "jev_score", "jev_status", "jev_threshold",
        "stages_json", "review_votes_json", "final_artifact", "skills_json",
        "media_kit_json", "code_pack_json", "protocol_json",
        "receipt_json", "opeg_json", "sva_meta_json",
      ];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (fields[key] !== undefined) {
          sets.push(`${key} = ?`);
          vals.push(fields[key]);
        }
      }
      if (sets.length === 0) return repo.getChainRun(id);
      sets.push("updated_date = ?");
      vals.push(nowIso(), id);
      db.prepare(`UPDATE chain_runs SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
      return repo.getChainRun(id);
    },

    // --------------------------------------------------------- LedgerEntry
    listLedgerEntries({ chain_run_id, entry_type, never_drop, limit = 50 } = {}) {
      const clauses = [];
      const vals = [];
      if (chain_run_id) {
        clauses.push("chain_run_id = ?");
        vals.push(chain_run_id);
      }
      if (entry_type && entry_type !== "all") {
        clauses.push("entry_type = ?");
        vals.push(entry_type);
      }
      if (never_drop === true || never_drop === "true") {
        clauses.push("never_drop = 1");
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      vals.push(limit);
      return db
        .prepare(`SELECT * FROM ledger_entries ${where} ORDER BY created_date DESC LIMIT ?`)
        .all(...vals)
        .map(hydrateLedger);
    },

    getLedgerEntry(id) {
      return hydrateLedger(db.prepare("SELECT * FROM ledger_entries WHERE id = ?").get(id));
    },

    bulkCreateLedgerEntries(entries) {
      const stmt = db.prepare(`
        INSERT INTO ledger_entries (
          id, chain_run_id, chain_title, entry_type, source_stage, pass_number,
          content, provenance, dedup_key, never_drop, status, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const created = [];
      const baseTs = Date.now();
      entries.forEach((e, idx) => {
        const id = e.id || newId("led");
        const ts = new Date(baseTs + idx).toISOString();
        stmt.run(
          id,
          e.chain_run_id,
          e.chain_title || "",
          e.entry_type || "claim",
          e.source_stage || "Architect",
          e.pass_number ?? 2,
          e.content || "",
          e.provenance || "",
          e.dedup_key || "entry",
          fromBool(e.never_drop),
          e.status || "active",
          ts
        );
        created.push(repo.getLedgerEntry(id));
      });
      return created;
    },

    updateLedgerEntry(id, fields) {
      const sets = [];
      const vals = [];
      if (fields.status !== undefined) {
        sets.push("status = ?");
        vals.push(fields.status);
      }
      if (fields.content !== undefined) {
        sets.push("content = ?");
        vals.push(fields.content);
      }
      if (sets.length === 0) return repo.getLedgerEntry(id);
      vals.push(id);
      db.prepare(`UPDATE ledger_entries SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
      return repo.getLedgerEntry(id);
    },

    // --------------------------------------------------------- AgentSlot
    listAgentSlots({ role, domain, activeOnly } = {}) {
      const clauses = [];
      const vals = [];
      if (role && role !== "All") {
        clauses.push("role = ?");
        vals.push(role);
      }
      if (domain) {
        clauses.push("domain = ?");
        vals.push(domain);
      }
      if (activeOnly) {
        clauses.push("is_active = 1");
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      return db
        .prepare(`SELECT * FROM agent_slots ${where} ORDER BY slot_code ASC`)
        .all(...vals)
        .map(hydrateAgent);
    },

    getAgentSlot(id) {
      return hydrateAgent(db.prepare("SELECT * FROM agent_slots WHERE id = ?").get(id));
    },

    nextSlotCode(prefix = "CH") {
      const rows = db.prepare("SELECT slot_code FROM agent_slots").all();
      const pattern = new RegExp(`^${prefix}-(\\d+)$`);
      let maxNum = 0;
      for (const r of rows) {
        const m = pattern.exec(r.slot_code);
        if (m) maxNum = Math.max(maxNum, Number(m[1]));
      }
      return `${prefix}-${String(maxNum + 1).padStart(2, "0")}`;
    },

    createAgentSlot(data) {
      const id = data.id || newId("agt");
      const slotCode = data.slot_code || repo.nextSlotCode(data.is_forged ? "FG" : "CH");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO agent_slots (
          id, name, slot_code, role, domain, model_hint, system_prompt,
          jev_weight, is_active, is_forged, runs_completed, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.name,
        slotCode,
        data.role,
        data.domain || "core",
        data.model_hint || "",
        data.system_prompt || "",
        Number(data.jev_weight ?? 1.0),
        fromBool(data.is_active ?? true),
        fromBool(data.is_forged ?? false),
        Number(data.runs_completed ?? 0),
        ts
      );
      return repo.getAgentSlot(id);
    },

    updateAgentSlot(id, fields) {
      const allowed = [
        "name", "role", "domain", "model_hint", "system_prompt", "jev_weight",
        "is_active", "runs_completed",
      ];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (fields[key] !== undefined) {
          sets.push(`${key} = ?`);
          vals.push(key === "is_active" ? fromBool(fields[key]) : fields[key]);
        }
      }
      if (sets.length === 0) return repo.getAgentSlot(id);
      vals.push(id);
      db.prepare(`UPDATE agent_slots SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
      return repo.getAgentSlot(id);
    },

    deleteAgentSlot(id) {
      db.prepare("DELETE FROM agent_slots WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    incrementAgentRuns(ids) {
      const stmt = db.prepare("UPDATE agent_slots SET runs_completed = runs_completed + 1 WHERE id = ?");
      for (const id of ids) {
        if (id) stmt.run(id);
      }
    },

    // --------------------------------------------------------- WorkflowNode
    listWorkflowNodes({ status, trigger_type } = {}) {
      const clauses = [];
      const vals = [];
      if (status) {
        clauses.push("status = ?");
        vals.push(status);
      }
      if (trigger_type) {
        clauses.push("trigger_type = ?");
        vals.push(trigger_type);
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      return db
        .prepare(`SELECT * FROM workflow_nodes ${where} ORDER BY created_date DESC`)
        .all(...vals)
        .map(hydrateWorkflow);
    },

    getWorkflowNode(id) {
      return hydrateWorkflow(db.prepare("SELECT * FROM workflow_nodes WHERE id = ?").get(id));
    },

    createWorkflowNode(data) {
      const id = data.id || newId("wf");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO workflow_nodes (
          id, name, description, trigger_type, trigger_event, task_mode, prompt_template,
          auto_promote_memory, auto_verify_fossil, jev_threshold, status, last_run_at, run_count, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.name,
        data.description || "",
        data.trigger_type || "manual",
        data.trigger_event || "",
        data.task_mode || "software",
        data.prompt_template,
        fromBool(data.auto_promote_memory ?? false),
        fromBool(data.auto_verify_fossil ?? true),
        Number(data.jev_threshold ?? 0.85),
        data.status || "active",
        data.last_run_at || "",
        Number(data.run_count ?? 0),
        ts
      );
      return repo.getWorkflowNode(id);
    },

    updateWorkflowNode(id, fields) {
      const allowed = [
        "name", "description", "trigger_type", "trigger_event", "task_mode", "prompt_template",
        "auto_promote_memory", "auto_verify_fossil", "jev_threshold", "status", "last_run_at", "run_count",
      ];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (fields[key] !== undefined) {
          sets.push(`${key} = ?`);
          const v =
            key === "auto_promote_memory" || key === "auto_verify_fossil"
              ? fromBool(fields[key])
              : fields[key];
          vals.push(v);
        }
      }
      if (sets.length === 0) return repo.getWorkflowNode(id);
      vals.push(id);
      db.prepare(`UPDATE workflow_nodes SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
      return repo.getWorkflowNode(id);
    },

    deleteWorkflowNode(id) {
      db.prepare("DELETE FROM workflow_nodes WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    // --------------------------------------------------------- BusEvent
    listBusEvents({ limit = 50, chain_run_id } = {}) {
      if (chain_run_id) {
        return db
          .prepare("SELECT * FROM bus_events WHERE chain_run_id = ? ORDER BY created_date DESC LIMIT ?")
          .all(chain_run_id, limit);
      }
      return db
        .prepare("SELECT * FROM bus_events ORDER BY created_date DESC LIMIT ?")
        .all(limit);
    },

    createBusEvent(data) {
      const id = data.id || newId("evt");
      const ts = data.created_date || nowIso();
      db.prepare(`
        INSERT INTO bus_events (id, event_type, chain_run_id, source_system, severity, payload_summary, created_date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.event_type,
        data.chain_run_id || "",
        data.source_system || "chain_engine",
        data.severity || "info",
        data.payload_summary || "",
        ts
      );
      return db.prepare("SELECT * FROM bus_events WHERE id = ?").get(id);
    },

    bulkCreateBusEvents(events) {
      const baseTs = Date.now();
      return events.map((ev, idx) =>
        repo.createBusEvent({ ...ev, created_date: new Date(baseTs + idx).toISOString() })
      );
    },

    // --------------------------------------------------------- IntelligenceArtifact
    listIntelligenceArtifacts({ stack_type, source_run_id, limit = 60 } = {}) {
      const clauses = [];
      const vals = [];
      if (stack_type) {
        clauses.push("stack_type = ?");
        vals.push(stack_type);
      }
      if (source_run_id) {
        clauses.push("source_run_id = ?");
        vals.push(source_run_id);
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      vals.push(limit);
      return db
        .prepare(`SELECT * FROM intelligence_artifacts ${where} ORDER BY created_date DESC LIMIT ?`)
        .all(...vals)
        .map(hydrateArtifact);
    },

    createIntelligenceArtifact(data) {
      const id = data.id || newId("art");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO intelligence_artifacts (
          id, stack_type, title, summary, content, domain, source_run_id,
          source_ledger_id, jev_score, provenance, verified, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.stack_type,
        data.title,
        data.summary || "",
        data.content,
        data.domain || "core",
        data.source_run_id || "",
        data.source_ledger_id || "",
        Number(data.jev_score ?? 0),
        data.provenance || "",
        fromBool(data.verified ?? true),
        ts
      );
      return hydrateArtifact(db.prepare("SELECT * FROM intelligence_artifacts WHERE id = ?").get(id));
    },

    // --------------------------------------------------------- MediaAsset
    listMediaAssets({ limit = 30 } = {}) {
      return db
        .prepare("SELECT * FROM media_assets ORDER BY created_date DESC LIMIT ?")
        .all(limit);
    },

    createMediaAsset(data) {
      const id = data.id || newId("med");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO media_assets (
          id, title, brief, skill_id, skill_name, aspect_ratio, hero_prompt,
          image_url, blueprint_json, chain_run_id, status, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.title,
        data.brief,
        data.skill_id || "",
        data.skill_name || "",
        data.aspect_ratio || "16:9",
        data.hero_prompt || "",
        data.image_url || "",
        data.blueprint_json || "",
        data.chain_run_id || "",
        data.status || "rendered",
        ts
      );
      return db.prepare("SELECT * FROM media_assets WHERE id = ?").get(id);
    },

    deleteMediaAsset(id) {
      db.prepare("DELETE FROM media_assets WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    // --------------------------------------------------------- MediaJob (Studio DAG, Shorts, HyperFrames, Cantor)
    listMediaJobs({ limit = 40, approval_status, job_type } = {}) {
      const clauses = [];
      const vals = [];
      if (approval_status) {
        clauses.push("approval_status = ?");
        vals.push(approval_status);
      }
      if (job_type) {
        clauses.push("job_type = ?");
        vals.push(job_type);
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      vals.push(limit);
      return db
        .prepare(`SELECT * FROM media_jobs ${where} ORDER BY created_date DESC LIMIT ?`)
        .all(...vals);
    },

    getMediaJob(id) {
      return db.prepare("SELECT * FROM media_jobs WHERE id = ?").get(id) || null;
    },

    createMediaJob(data) {
      const id = data.id || newId("mjob");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO media_jobs (
          id, job_type, title, risk_tier, approval_status, input_json, output_json,
          before_url, after_url, preview_url, rationale, created_date, updated_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.job_type,
        data.title,
        data.risk_tier || "safe",
        data.approval_status || (data.risk_tier === "approval" ? "pending_approval" : "auto_approved"),
        typeof data.input_json === "string" ? data.input_json : JSON.stringify(data.input_json || {}),
        typeof data.output_json === "string" ? data.output_json : JSON.stringify(data.output_json || {}),
        data.before_url || "",
        data.after_url || "",
        data.preview_url || "",
        data.rationale || "",
        ts,
        ts
      );
      return repo.getMediaJob(id);
    },

    updateMediaJob(id, fields) {
      const allowed = [
        "title", "approval_status", "output_json", "before_url", "after_url", "preview_url", "rationale",
      ];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (fields[key] !== undefined) {
          sets.push(`${key} = ?`);
          vals.push(
            key === "output_json" && typeof fields[key] !== "string"
              ? JSON.stringify(fields[key])
              : fields[key]
          );
        }
      }
      if (sets.length === 0) return repo.getMediaJob(id);
      sets.push("updated_date = ?");
      vals.push(nowIso(), id);
      db.prepare(`UPDATE media_jobs SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
      return repo.getMediaJob(id);
    },

    deleteMediaJob(id) {
      db.prepare("DELETE FROM media_jobs WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    // --------------------------------------------------------- StudioProject (Pro Interactive Video Studio v2.6)
    listStudioProjects({ limit = 30 } = {}) {
      return db
        .prepare("SELECT * FROM studio_projects ORDER BY updated_date DESC LIMIT ?")
        .all(limit);
    },

    getStudioProject(id) {
      return db.prepare("SELECT * FROM studio_projects WHERE id = ?").get(id) || null;
    },

    createStudioProject(data) {
      const id = data.id || newId("proj");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO studio_projects (
          id, title, script, look_id, aspect, voice, caption_style, music_tags,
          shots_json, voice_url, music_url, video_url, status, meta_json, created_date, updated_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.title,
        data.script,
        data.look_id || "a24-warm-35mm",
        data.aspect || "9:16",
        data.voice || "en-US-AndrewMultilingualNeural",
        data.caption_style || "gold-karaoke",
        data.music_tags || "",
        typeof data.shots_json === "string" ? data.shots_json : JSON.stringify(data.shots_json || []),
        data.voice_url || "",
        data.music_url || "",
        data.video_url || "",
        data.status || "draft",
        typeof data.meta_json === "string" ? data.meta_json : JSON.stringify(data.meta_json || {}),
        ts,
        ts
      );
      return repo.getStudioProject(id);
    },

    updateStudioProject(id, fields) {
      const allowed = [
        "title", "script", "look_id", "aspect", "voice", "caption_style", "music_tags",
        "shots_json", "voice_url", "music_url", "video_url", "status", "meta_json",
      ];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (fields[key] !== undefined) {
          sets.push(`${key} = ?`);
          const v =
            (key === "shots_json" || key === "meta_json") && typeof fields[key] !== "string"
              ? JSON.stringify(fields[key])
              : fields[key];
          vals.push(v);
        }
      }
      if (sets.length === 0) return repo.getStudioProject(id);
      sets.push("updated_date = ?");
      vals.push(nowIso(), id);
      db.prepare(`UPDATE studio_projects SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
      return repo.getStudioProject(id);
    },

    deleteStudioProject(id) {
      db.prepare("DELETE FROM studio_projects WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    // --------------------------------------------------------- CodeArtifact
    listCodeArtifacts({ limit = 30 } = {}) {
      return db
        .prepare("SELECT * FROM code_artifacts ORDER BY created_date DESC LIMIT ?")
        .all(limit);
    },

    createCodeArtifact(data) {
      const id = data.id || newId("cod");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO code_artifacts (
          id, title, brief, language, skill_id, skill_name, architecture,
          entry_file, files_json, tests_json, risks_json, integration_notes,
          chain_run_id, status, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.title,
        data.brief,
        data.language || "typescript",
        data.skill_id || "",
        data.skill_name || "",
        data.architecture || "",
        data.entry_file || "",
        data.files_json || "[]",
        data.tests_json || "[]",
        data.risks_json || "[]",
        data.integration_notes || "",
        data.chain_run_id || "",
        data.status || "generated",
        ts
      );
      return db.prepare("SELECT * FROM code_artifacts WHERE id = ?").get(id);
    },

    deleteCodeArtifact(id) {
      db.prepare("DELETE FROM code_artifacts WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    // --------------------------------------------------------- Engagement
    listEngagements({ limit = 60 } = {}) {
      return db
        .prepare("SELECT * FROM engagements ORDER BY created_date DESC LIMIT ?")
        .all(limit);
    },

    getEngagement(id) {
      return db.prepare("SELECT * FROM engagements WHERE id = ?").get(id) || null;
    },

    createEngagement(data) {
      const id = data.id || newId("eng");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO engagements (
          id, customer_name, slug, contact, website_url, path, deliverable_type,
          device, stage, ownership, live_url, notes, checklist_json,
          brief_md, proposal_md, handoff_md, created_date, updated_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.customer_name,
        data.slug,
        data.contact || "",
        data.website_url || "",
        data.path || "built_for_you",
        data.deliverable_type || "app",
        data.device || "phone",
        data.stage || "intake",
        data.ownership || "undecided",
        data.live_url || "",
        data.notes || "",
        data.checklist_json || "{}",
        data.brief_md || "",
        data.proposal_md || "",
        data.handoff_md || "",
        ts,
        ts
      );
      return repo.getEngagement(id);
    },

    updateEngagement(id, fields) {
      const allowed = [
        "customer_name", "slug", "contact", "website_url", "path", "deliverable_type",
        "device", "stage", "ownership", "live_url", "notes", "checklist_json",
        "brief_md", "proposal_md", "handoff_md",
      ];
      const sets = [];
      const vals = [];
      for (const key of allowed) {
        if (fields[key] !== undefined) {
          sets.push(`${key} = ?`);
          vals.push(fields[key]);
        }
      }
      if (sets.length === 0) return repo.getEngagement(id);
      sets.push("updated_date = ?");
      vals.push(nowIso(), id);
      db.prepare(`UPDATE engagements SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
      return repo.getEngagement(id);
    },

    deleteEngagement(id) {
      db.prepare("DELETE FROM engagements WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    // --------------------------------------------------------- Crystallized Skills
    listCrystallizedSkills() {
      return db
        .prepare("SELECT * FROM crystallized_skills ORDER BY created_date DESC")
        .all();
    },

    getCrystallizedSkill(id) {
      return db.prepare("SELECT * FROM crystallized_skills WHERE id = ?").get(id) || null;
    },

    createCrystallizedSkill(data) {
      const id = data.id || newId("csk");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO crystallized_skills (
          id, name, description, domain, params_schema_json, pos_json, neg_json,
          spec_json, loo_passed, loo_total, hits, refusals, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        data.name,
        data.description || "",
        data.domain || "agentic",
        data.params_schema_json || "{}",
        data.pos_json || "[]",
        data.neg_json || "[]",
        data.spec_json || "{}",
        Number(data.loo_passed ?? 0),
        Number(data.loo_total ?? 0),
        Number(data.hits ?? 0),
        Number(data.refusals ?? 0),
        ts
      );
      return repo.getCrystallizedSkill(id);
    },

    recordCrystallizedSkillStat(id, matched) {
      const col = matched ? "hits" : "refusals";
      db.prepare(`UPDATE crystallized_skills SET ${col} = ${col} + 1 WHERE id = ?`).run(id);
      return repo.getCrystallizedSkill(id);
    },

    deleteCrystallizedSkill(id) {
      db.prepare("DELETE FROM crystallized_skills WHERE id = ?").run(id);
      return { deleted: true, id };
    },

    // --------------------------------------------------------- Settings
    getSetting(key, fallback = undefined) {
      const row = db.prepare("SELECT value FROM app_settings WHERE key = ?").get(key);
      if (!row) return fallback;
      try {
        return JSON.parse(row.value);
      } catch {
        return row.value;
      }
    },

    setSetting(key, value) {
      const ts = nowIso();
      db.prepare(`
        INSERT INTO app_settings (key, value, updated_date)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_date = excluded.updated_date
      `).run(key, JSON.stringify(value), ts);
      return value;
    },

    withTransaction(fn) {
      db.exec("BEGIN IMMEDIATE;");
      try {
        const out = fn();
        db.exec("COMMIT;");
        return out;
      } catch (err) {
        try {
          db.exec("ROLLBACK;");
        } catch {
          /* ignore rollback error */
        }
        throw err;
      }
    },

    getSettings() {
      const rows = db.prepare("SELECT key, value FROM app_settings").all();
      const out = {};
      for (const r of rows) {
        try {
          out[r.key] = JSON.parse(r.value);
        } catch {
          out[r.key] = r.value;
        }
      }
      return out;
    },

    setSettings(patch) {
      const stmt = db.prepare(`
        INSERT INTO app_settings (key, value, updated_date)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_date = excluded.updated_date
      `);
      const ts = nowIso();
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) continue;
        stmt.run(k, JSON.stringify(v), ts);
      }
      return repo.getSettings();
    },

    // --------------------------------------------------------- Normalized v9.1.0 Studio Tables
    listPremierePortalsTable({ limit = 200 } = {}) {
      const rows = db
        .prepare("SELECT payload_json FROM premiere_portals ORDER BY published_at DESC LIMIT ?")
        .all(limit);
      return rows
        .map((r) => {
          try {
            return JSON.parse(r.payload_json);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    },

    getPremierePortalTable(idOrSlug) {
      const clean = String(idOrSlug || "").trim();
      if (!clean) return null;
      const row = db
        .prepare("SELECT payload_json FROM premiere_portals WHERE slug = ? OR id = ? LIMIT 1")
        .get(clean, clean);
      if (!row) return null;
      try {
        return JSON.parse(row.payload_json);
      } catch {
        return null;
      }
    },

    upsertPremierePortalTable(portal) {
      if (!portal || !portal.slug) return portal;
      const id = String(portal.id || newId("prem"));
      const ts = nowIso();
      const publishedAt = String(portal.published_at || ts);
      const normalized = { ...portal, id, published_at: publishedAt };
      db.prepare(`
        INSERT INTO premiere_portals (id, slug, title, client_name, client_status, engagement_id, published_at, payload_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET
          title = excluded.title,
          client_name = excluded.client_name,
          client_status = excluded.client_status,
          engagement_id = excluded.engagement_id,
          published_at = excluded.published_at,
          payload_json = excluded.payload_json,
          updated_at = excluded.updated_at
      `).run(
        id,
        String(portal.slug),
        String(portal.title || ""),
        String(portal.client_name || ""),
        String(portal.client_status || "awaiting_client_signoff"),
        String(portal.engagement_id || ""),
        publishedAt,
        JSON.stringify(normalized),
        ts
      );
      return normalized;
    },

    deletePremierePortalTable(idOrSlug) {
      const clean = String(idOrSlug || "").trim();
      const info = db.prepare("DELETE FROM premiere_portals WHERE slug = ? OR id = ?").run(clean, clean);
      return Number(info.changes || 0) > 0;
    },

    listRenderQueueJobsTable({ limit = 200 } = {}) {
      const rows = db
        .prepare("SELECT payload_json FROM render_queue_jobs ORDER BY rowid ASC LIMIT ?")
        .all(limit);
      return rows
        .map((r) => {
          try {
            return JSON.parse(r.payload_json);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    },

    upsertRenderQueueJobTable(job) {
      if (!job || !job.id) return job;
      const ts = nowIso();
      db.prepare(`
        INSERT INTO render_queue_jobs (id, title, job_type, status, priority, created_at, updated_at, payload_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          job_type = excluded.job_type,
          status = excluded.status,
          priority = excluded.priority,
          updated_at = excluded.updated_at,
          payload_json = excluded.payload_json
      `).run(
        String(job.id),
        String(job.title || ""),
        String(job.job_type || ""),
        String(job.status || "queued"),
        Number(job.priority ?? 2),
        String(job.created_at || ts),
        String(job.updated_at || ts),
        JSON.stringify(job)
      );
      return job;
    },

    replaceRenderQueueJobsTable(jobs = []) {
      const list = Array.isArray(jobs) ? jobs.slice(0, 200) : [];
      repo.withTransaction(() => {
        db.prepare("DELETE FROM render_queue_jobs").run();
        for (const job of list) {
          if (job && job.id) repo.upsertRenderQueueJobTable(job);
        }
      });
      return list;
    },

    listPremiereRevisionsTable({ slug, limit = 100 } = {}) {
      const rows = slug
        ? db
            .prepare("SELECT payload_json FROM premiere_revisions WHERE slug = ? ORDER BY triaged_at DESC LIMIT ?")
            .all(String(slug), limit)
        : db
            .prepare("SELECT payload_json FROM premiere_revisions ORDER BY triaged_at DESC LIMIT ?")
            .all(limit);
      return rows
        .map((r) => {
          try {
            return JSON.parse(r.payload_json);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    },

    insertPremiereRevisionTable(rev) {
      if (!rev) return rev;
      const id = String(rev.id || newId("rev"));
      const ts = String(rev.triaged_at || nowIso());
      const normalized = { ...rev, id, triaged_at: ts };
      db.prepare(`
        INSERT OR REPLACE INTO premiere_revisions (id, slug, verdict, reviewer_name, synced_engagement_id, triaged_at, payload_json)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        String(rev.slug || ""),
        String(rev.verdict || "revision_requested"),
        String(rev.reviewer_name || ""),
        String(rev.synced_engagement_id || ""),
        ts,
        JSON.stringify(normalized)
      );
      return normalized;
    },

    migrateLegacyStudioBlobs() {
      const parseBlob = (raw) => {
        if (!raw) return [];
        if (Array.isArray(raw)) return raw;
        if (typeof raw === "string") {
          try {
            const p = JSON.parse(raw);
            return Array.isArray(p) ? p : [];
          } catch {
            return [];
          }
        }
        return [];
      };
      const migrated = { premiere_portals: 0, render_queue_jobs: 0, premiere_revisions: 0 };
      const premCount = db.prepare("SELECT COUNT(*) as c FROM premiere_portals").get().c;
      if (premCount === 0) {
        const legacy = parseBlob(repo.getSetting("premiere_portals_json", null));
        if (legacy.length > 0) {
          repo.withTransaction(() => {
            for (const p of legacy) {
              if (p && p.slug) {
                repo.upsertPremierePortalTable(p);
                migrated.premiere_portals += 1;
              }
            }
          });
        }
      }
      const rqCount = db.prepare("SELECT COUNT(*) as c FROM render_queue_jobs").get().c;
      if (rqCount === 0) {
        const legacy = parseBlob(repo.getSetting("render_queue_jobs_v66", null));
        if (legacy.length > 0) {
          repo.withTransaction(() => {
            for (const j of legacy) {
              if (j && j.id) {
                repo.upsertRenderQueueJobTable(j);
                migrated.render_queue_jobs += 1;
              }
            }
          });
        }
      }
      const revCount = db.prepare("SELECT COUNT(*) as c FROM premiere_revisions").get().c;
      if (revCount === 0) {
        const legacy = parseBlob(repo.getSetting("premiere_revisions_v9", null));
        if (legacy.length > 0) {
          repo.withTransaction(() => {
            for (const r of legacy) {
              if (r && r.slug) {
                repo.insertPremiereRevisionTable(r);
                migrated.premiere_revisions += 1;
              }
            }
          });
        }
      }
      return migrated;
    },

    listRunAnnotations(runId) {
      return db
        .prepare("SELECT * FROM run_annotations WHERE run_id = ? ORDER BY created_date DESC")
        .all(String(runId || ""));
    },

    createRunAnnotation(data) {
      const id = data.id || newId("ann");
      const ts = nowIso();
      db.prepare(`
        INSERT INTO run_annotations (id, run_id, section, comment, severity, author, status, created_date, updated_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        String(data.run_id || ""),
        String(data.section || "output").slice(0, 64),
        String(data.comment || "").slice(0, 1200),
        String(data.severity || "note").slice(0, 32),
        String(data.author || "reviewer").slice(0, 80),
        String(data.status || "open").slice(0, 32),
        ts,
        ts
      );
      return db.prepare("SELECT * FROM run_annotations WHERE id = ?").get(id);
    },

    updateRunAnnotation(id, patch = {}) {
      const cur = db.prepare("SELECT * FROM run_annotations WHERE id = ?").get(id);
      if (!cur) return null;
      const next = {
        section: patch.section ?? cur.section,
        comment: patch.comment ?? cur.comment,
        severity: patch.severity ?? cur.severity,
        status: patch.status ?? cur.status,
      };
      const ts = nowIso();
      db.prepare(`
        UPDATE run_annotations
        SET section = ?, comment = ?, severity = ?, status = ?, updated_date = ?
        WHERE id = ?
      `).run(
        String(next.section).slice(0, 64),
        String(next.comment).slice(0, 1200),
        String(next.severity).slice(0, 32),
        String(next.status).slice(0, 32),
        ts,
        id
      );
      return db.prepare("SELECT * FROM run_annotations WHERE id = ?").get(id);
    },

    deleteRunAnnotation(id) {
      const info = db.prepare("DELETE FROM run_annotations WHERE id = ?").run(id);
      return { deleted: info.changes > 0, id };
    },

    // --------------------------------------------------------- Team OS Messages
    listTeamMessages(agentId, limit = 200) {
      const rows = db
        .prepare("SELECT * FROM team_messages WHERE agent_id = ? ORDER BY id DESC LIMIT ?")
        .all(agentId, limit);
      return rows.reverse().map(hydrateTeamMessage);
    },

    getTeamMessage(id) {
      return hydrateTeamMessage(db.prepare("SELECT * FROM team_messages WHERE id = ?").get(Number(id)));
    },

    lastTeamMessage(agentId) {
      const row = db
        .prepare("SELECT * FROM team_messages WHERE agent_id = ? AND role != 'routine' ORDER BY id DESC LIMIT 1")
        .get(agentId);
      return hydrateTeamMessage(row);
    },

    lastTeamMessageId() {
      const row = db.prepare("SELECT COALESCE(MAX(id), 0) AS max_id FROM team_messages").get();
      return Number(row?.max_id || 0);
    },

    listTeamRepliesAfter(agentId, afterId) {
      return db
        .prepare(
          "SELECT * FROM team_messages WHERE agent_id = ? AND id > ? AND role = 'agent' AND (approval_json IS NULL OR approval_json = '') ORDER BY id ASC"
        )
        .all(agentId, Number(afterId || 0))
        .map(hydrateTeamMessage);
    },

    listPendingTeamMessages() {
      return db
        .prepare("SELECT * FROM team_messages WHERE status IN ('queued', 'running') ORDER BY id ASC")
        .all()
        .map(hydrateTeamMessage);
    },

    addTeamMessage(input) {
      const now = Number(input.created_at || Date.now());
      const info = db
        .prepare(
          `INSERT INTO team_messages (
            agent_id, role, text, question_json, approval_json, grounding_json,
            tool_steps_json, error, status, from_agent_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          String(input.agent_id || ""),
          String(input.role || "user"),
          String(input.text || ""),
          input.question ? JSON.stringify(input.question) : "",
          input.approval ? JSON.stringify(input.approval) : "",
          JSON.stringify(Array.isArray(input.grounding) ? input.grounding : []),
          JSON.stringify(Array.isArray(input.tool_steps) ? input.tool_steps : []),
          fromBool(Boolean(input.error)),
          String(input.status || "done"),
          input.from_agent_id ? String(input.from_agent_id) : "",
          now
        );
      const id = Number(info.lastInsertRowid);
      if (input.approval && !input.approval.message_id) {
        const syncedApproval = { ...input.approval, message_id: id };
        db.prepare("UPDATE team_messages SET approval_json = ? WHERE id = ?").run(
          JSON.stringify(syncedApproval),
          id
        );
      }
      return repo.getTeamMessage(id);
    },

    updateTeamMessage(id, patch = {}) {
      const existing = db.prepare("SELECT * FROM team_messages WHERE id = ?").get(Number(id));
      if (!existing) return null;
      db.prepare(
        `UPDATE team_messages SET
          text = ?, question_json = ?, approval_json = ?, grounding_json = ?,
          tool_steps_json = ?, error = ?, status = ?
         WHERE id = ?`
      ).run(
        patch.text !== undefined ? String(patch.text) : existing.text,
        patch.question !== undefined ? (patch.question ? JSON.stringify(patch.question) : "") : existing.question_json,
        patch.approval !== undefined ? (patch.approval ? JSON.stringify(patch.approval) : "") : existing.approval_json,
        patch.grounding !== undefined ? JSON.stringify(patch.grounding || []) : existing.grounding_json,
        patch.tool_steps !== undefined ? JSON.stringify(patch.tool_steps || []) : existing.tool_steps_json,
        patch.error !== undefined ? fromBool(Boolean(patch.error)) : existing.error,
        patch.status !== undefined ? String(patch.status) : existing.status,
        Number(id)
      );
      return repo.getTeamMessage(id);
    },

    clearTeamMessages(agentId) {
      const info = db.prepare("DELETE FROM team_messages WHERE agent_id = ?").run(agentId);
      return { cleared: info.changes, agent_id: agentId };
    },

    // --------------------------------------------------------- Agent Routines
    listAgentRoutines(agentId) {
      if (agentId) {
        return db
          .prepare("SELECT * FROM agent_routines WHERE agent_id = ? ORDER BY created_at ASC")
          .all(agentId)
          .map(hydrateRoutine);
      }
      return db.prepare("SELECT * FROM agent_routines ORDER BY created_at ASC").all().map(hydrateRoutine);
    },

    getAgentRoutine(id) {
      return hydrateRoutine(db.prepare("SELECT * FROM agent_routines WHERE id = ?").get(id));
    },

    addAgentRoutine(input) {
      const id = input.id || newId("rt");
      const createdAt = Number(input.created_at || Date.now());
      db.prepare(
        `INSERT INTO agent_routines (id, agent_id, name, cron, instruction, enabled, last_run_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        String(input.agent_id || ""),
        String(input.name || "").trim(),
        String(input.cron || "").trim(),
        String(input.instruction || "").trim(),
        fromBool(input.enabled !== false),
        input.last_run_at != null ? Number(input.last_run_at) : null,
        createdAt
      );
      return repo.getAgentRoutine(id);
    },

    updateAgentRoutine(id, patch = {}) {
      const existing = db.prepare("SELECT * FROM agent_routines WHERE id = ?").get(id);
      if (!existing) return null;
      db.prepare(
        `UPDATE agent_routines SET
          name = ?, cron = ?, instruction = ?, enabled = ?, last_run_at = ?
         WHERE id = ?`
      ).run(
        patch.name !== undefined ? String(patch.name).trim() : existing.name,
        patch.cron !== undefined ? String(patch.cron).trim() : existing.cron,
        patch.instruction !== undefined ? String(patch.instruction).trim() : existing.instruction,
        patch.enabled !== undefined ? fromBool(Boolean(patch.enabled)) : existing.enabled,
        patch.last_run_at !== undefined ? patch.last_run_at : existing.last_run_at,
        id
      );
      return repo.getAgentRoutine(id);
    },

    deleteAgentRoutine(id) {
      const info = db.prepare("DELETE FROM agent_routines WHERE id = ?").run(id);
      return info.changes > 0;
    },

    // --------------------------------------------------------- Auto-Review Rules
    listReviewRules() {
      return db.prepare("SELECT * FROM review_rules ORDER BY created_at ASC").all().map((r) => ({
        id: r.id,
        kind: r.kind === "allow_auto" ? "allow_auto" : "ask_first",
        rule: r.rule,
        created_at: Number(r.created_at),
      }));
    },

    addReviewRule(kind, rule) {
      const id = newId("rl");
      const createdAt = Date.now();
      const safeKind = kind === "allow_auto" ? "allow_auto" : "ask_first";
      const safeRule = String(rule || "").trim().slice(0, 1000);
      db.prepare("INSERT INTO review_rules (id, kind, rule, created_at) VALUES (?, ?, ?, ?)").run(
        id,
        safeKind,
        safeRule,
        createdAt
      );
      return { id, kind: safeKind, rule: safeRule, created_at: createdAt };
    },

    deleteReviewRule(id) {
      const info = db.prepare("DELETE FROM review_rules WHERE id = ?").run(id);
      return info.changes > 0;
    },

    // --------------------------------------------------------- Agent Approvals
    listAgentApprovals({ status, agentId, limit = 100 } = {}) {
      if (status && agentId) {
        return db
          .prepare("SELECT * FROM agent_approvals WHERE status = ? AND agent_id = ? ORDER BY created_at DESC LIMIT ?")
          .all(status, agentId, limit)
          .map(hydrateApproval);
      }
      if (status) {
        return db
          .prepare("SELECT * FROM agent_approvals WHERE status = ? ORDER BY created_at DESC LIMIT ?")
          .all(status, limit)
          .map(hydrateApproval);
      }
      return db
        .prepare("SELECT * FROM agent_approvals ORDER BY created_at DESC LIMIT ?")
        .all(limit)
        .map(hydrateApproval);
    },

    getAgentApproval(id) {
      return hydrateApproval(db.prepare("SELECT * FROM agent_approvals WHERE id = ?").get(id));
    },

    upsertAgentApproval(card) {
      const id = card.id || newId("ap");
      db.prepare(
        `INSERT INTO agent_approvals (
          id, agent_id, message_id, tool_name, action_summary, arguments_json,
          risk_note, matched_rule, status, receipt_json, created_at, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          message_id = excluded.message_id,
          status = excluded.status,
          receipt_json = excluded.receipt_json`
      ).run(
        id,
        String(card.agent_id || ""),
        card.message_id != null ? Number(card.message_id) : null,
        String(card.tool_name || ""),
        String(card.action_summary || ""),
        String(card.arguments_json || "{}"),
        String(card.risk_note || ""),
        String(card.matched_rule || ""),
        String(card.status || "pending"),
        card.receipt ? JSON.stringify(card.receipt) : "",
        Number(card.created_at || Date.now()),
        card.expires_at != null ? Number(card.expires_at) : null
      );
      return repo.getAgentApproval(id);
    },

    expireOrphanedPendingApprovals() {
      const orphaned = db
        .prepare("SELECT * FROM agent_approvals WHERE status = 'pending'")
        .all()
        .map(hydrateApproval);
      if (orphaned.length === 0) return [];
      db.prepare("UPDATE agent_approvals SET status = 'expired' WHERE status = 'pending'").run();
      for (const card of orphaned) {
        if (card.message_id) {
          const updatedCard = { ...card, status: "expired" };
          db.prepare("UPDATE team_messages SET approval_json = ? WHERE id = ?").run(
            JSON.stringify(updatedCard),
            card.message_id
          );
        }
      }
      return orphaned.map((c) => ({ ...c, status: "expired" }));
    },

    // --------------------------------------------------------- Encrypted Vault Secrets
    listVaultSecretsPublic() {
      return db
        .prepare("SELECT id, label, key_name, masked_hint, created_at FROM vault_secrets ORDER BY created_at ASC")
        .all()
        .map((r) => ({
          id: r.id,
          label: r.label,
          key_name: r.key_name,
          masked_hint: r.masked_hint,
          created_at: Number(r.created_at),
        }));
    },

    getVaultSecretRecord(keyName) {
      const cleanKey = String(keyName || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
      return db.prepare("SELECT * FROM vault_secrets WHERE key_name = ?").get(cleanKey) || null;
    },

    upsertVaultSecret({ id, label, key_name, masked_hint, encrypted_value, iv_hex, tag_hex, salt_hex, created_at }) {
      const cleanKey = String(key_name || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
      const finalId = id || newId("vt");
      const ts = Number(created_at || Date.now());
      db.prepare(
        `INSERT INTO vault_secrets (id, label, key_name, masked_hint, encrypted_value, iv_hex, tag_hex, salt_hex, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(key_name) DO UPDATE SET
           label = excluded.label,
           masked_hint = excluded.masked_hint,
           encrypted_value = excluded.encrypted_value,
           iv_hex = excluded.iv_hex,
           tag_hex = excluded.tag_hex,
           salt_hex = excluded.salt_hex`
      ).run(
        finalId,
        String(label || cleanKey).trim(),
        cleanKey,
        String(masked_hint || "••••••••"),
        String(encrypted_value || ""),
        String(iv_hex || ""),
        String(tag_hex || ""),
        String(salt_hex || ""),
        ts
      );
      const row = db
        .prepare("SELECT id, label, key_name, masked_hint, created_at FROM vault_secrets WHERE key_name = ?")
        .get(cleanKey);
      return { ...row, created_at: Number(row.created_at) };
    },

    deleteVaultSecret(id) {
      const info = db.prepare("DELETE FROM vault_secrets WHERE id = ?").run(id);
      return info.changes > 0;
    },

    // --------------------------------------------------------- Two-Tier Markdown Memory
    readTeamUserMemory() {
      const existing = repo.getSetting("team_user_memory_md", null);
      if (typeof existing === "string" && existing.trim()) return existing;
      const starter = [
        "# Shared User Context (USER.md)",
        "",
        "- Operator: Sovereign Studio Lead",
        "- Preference: Direct, structured, zero fluff, concrete trade-offs.",
        "- Workspace convention: Store research in `research/`, specs/code in `engineering/`, and ops in `ops/`.",
        "",
      ].join("\n");
      repo.setSetting("team_user_memory_md", starter);
      return starter;
    },

    writeTeamUserMemory(content) {
      const val = String(content || "");
      repo.setSetting("team_user_memory_md", val);
      return val;
    },

    readTeamAgentMemory(agentId, agentName = "Specialist", roleSummary = "") {
      const key = `team_agent_memory_${String(agentId || "default")}`;
      const existing = repo.getSetting(key, null);
      if (typeof existing === "string" && existing.trim()) return existing;
      const starter = [
        `# ${agentName} — Memory`,
        "",
        "## Job",
        roleSummary || "Focused specialist agent inside the FRAYMUS sovereign team.",
        "",
        "## Rules",
        "- Reply concisely and persist durable deliverables in `/workspace`.",
        "- Never store secrets or API keys in memory.",
        "",
        "## Work log",
        "- Initialized persistent slot memory.",
        "",
      ].join("\n");
      repo.setSetting(key, starter);
      return starter;
    },

    writeTeamAgentMemory(agentId, content) {
      const key = `team_agent_memory_${String(agentId || "default")}`;
      const val = String(content || "");
      repo.setSetting(key, val);
      return val;
    },

    // --------------------------------------------------------- Seed & Export
    seedWorkspaceIfEmpty() {
      let seeded = false;

      const agentCount = db.prepare("SELECT COUNT(*) as c FROM agent_slots").get().c;
      if (agentCount === 0) {
        for (const seed of CHANDRA_FLEET_SEEDS) {
          repo.createAgentSlot(seed);
        }
        seeded = true;
      }

      // Ensure the 5 Media & Design Studio agents (MD-01..MD-05) and REA-01 (Reverse Engineer Anything) are present on existing DBs
      const existingCodes = new Set(
        db.prepare("SELECT slot_code FROM agent_slots").all().map((r) => r.slot_code)
      );
      for (const extraSeed of [...MEDIA_DESIGN_AGENT_SEEDS, ...REA_AGENT_SEEDS]) {
        if (!existingCodes.has(extraSeed.slot_code)) {
          repo.createAgentSlot(extraSeed);
          seeded = true;
        }
      }

      const wfCount = db.prepare("SELECT COUNT(*) as c FROM workflow_nodes").get().c;
      if (wfCount === 0) {
        for (const wf of STARTER_WORKFLOWS) {
          repo.createWorkflowNode(wf);
        }
        seeded = true;
      }

      const runCount = db.prepare("SELECT COUNT(*) as c FROM chain_runs").get().c;
      if (runCount === 0) {
        const createdRun = repo.createChainRun({
          title: SAMPLE_CHAIN_RUN.title,
          prompt: SAMPLE_CHAIN_RUN.prompt,
          task_mode: SAMPLE_CHAIN_RUN.task_mode,
          status: SAMPLE_CHAIN_RUN.status,
          current_pass: 2,
          jev_score: SAMPLE_CHAIN_RUN.jev_score,
          jev_status: SAMPLE_CHAIN_RUN.jev_status,
          jev_threshold: 0.8,
          stages_json: JSON.stringify(SAMPLE_CHAIN_RUN.stages),
          review_votes_json: JSON.stringify(SAMPLE_CHAIN_RUN.review_votes),
          skills_json: JSON.stringify(SAMPLE_CHAIN_RUN.skills || []),
          code_pack_json: JSON.stringify(SAMPLE_CHAIN_RUN.code_pack || null),
          protocol_json: JSON.stringify(SAMPLE_CHAIN_RUN.protocol || null),
          provider_mode: "seed",
          duration_ms: 3410,
          final_artifact: `export interface ChainEventEnvelope {\n  runId: string;\n  sequence: number;\n  type: \`chain.\${string}\`;\n  dedupKey: string;\n  neverDrop?: boolean;\n  provenance: string;\n}\n\nexport async function publishWithLedger(event: ChainEventEnvelope) {\n  // Idempotent append keyed by (runId, dedupKey)\n  return { committed: true, sequence: event.sequence };\n}`,
        });

        const seededLedger = repo.bulkCreateLedgerEntries(
          SAMPLE_CHAIN_RUN.ledger_entries.map((e) => ({
            chain_run_id: createdRun.id,
            chain_title: createdRun.title,
            entry_type: e.entry_type,
            source_stage: e.source_stage,
            pass_number: e.pass_number,
            content: e.content,
            provenance: e.provenance,
            dedup_key: e.dedup_key,
            never_drop: e.never_drop,
            status: e.status,
          }))
        );

        // Mint real Ed25519 SVA-ER/1 execution receipt on seeded run via @eyeoverthink/sva-gate
        const minted = mintRunSvaReceipt(repo, {
          run: createdRun,
          stages: SAMPLE_CHAIN_RUN.stages,
          ledgerEntries: seededLedger,
          reviewVotes: SAMPLE_CHAIN_RUN.review_votes,
        });
        const jevCompliance = evaluateSvaJevCompliance({
          author: "Chandra-Integ-12",
          votes: SAMPLE_CHAIN_RUN.review_votes,
          jevStatus: createdRun.jev_status,
        });
        const factualDrift = scanArtifactFactualDrift(seededLedger, createdRun.final_artifact);
        repo.updateChainRun(createdRun.id, {
          receipt_json: JSON.stringify(minted.receipt),
          opeg_json: JSON.stringify(minted.opegEnvelope),
          sva_meta_json: JSON.stringify({
            fxId: minted.fxId,
            publicKeyHex: minted.publicKeyHex,
            receiptOutcome: minted.verification.outcome,
            opegGate: minted.opegGate.gate,
            jevCompliance,
            factualDrift,
          }),
        });

        repo.createIntelligenceArtifact({
          stack_type: "memory",
          title: "Idempotent Chain Replay Rule",
          summary: "Promoted from Architect Pass 1 · Monotonic sequence log pattern",
          content:
            "Every Chandra live bus event must carry a monotonic sequence keyed by chain_run_id and an idempotency token (run_id, pass, stage) so Pass 2 refinements never emit duplicate commits.",
          domain: "software",
          source_run_id: createdRun.id,
          jev_score: 0.94,
          provenance: "Architect · Pass 1 · #a94f1c",
          verified: true,
        });

        repo.createIntelligenceArtifact({
          stack_type: "fossil",
          title: "EventBusLedgerBridge.ts (Proven Code Fossil)",
          summary: "Verified by 3/3 JEV reviewers (94% agreement)",
          content: `export interface ChainEventEnvelope {\n  runId: string;\n  sequence: number;\n  type: \`chain.\${string}\`;\n  dedupKey: string;\n  neverDrop?: boolean;\n  provenance: string;\n}`,
          domain: "software",
          source_run_id: createdRun.id,
          jev_score: 0.94,
          provenance: "Chandra-Integ-12 · Pass 2 · JEV 94%",
          verified: true,
        });

        repo.bulkCreateBusEvents([
          {
            event_type: "chain.started",
            chain_run_id: createdRun.id,
            source_system: "chain_engine",
            severity: "info",
            payload_summary: `Started 2-pass software chain "${createdRun.title}".`,
          },
          {
            event_type: "chain.warning.locked",
            chain_run_id: createdRun.id,
            source_system: "ledger",
            severity: "warning",
            payload_summary: "Locked never-drop Critic warning W-02 (composite provenance index).",
          },
          {
            event_type: "chain.review.voted",
            chain_run_id: createdRun.id,
            source_system: "jev_review",
            severity: "success",
            payload_summary: "JEV consensus approved at 94% across 3 independent reviewers.",
          },
          {
            event_type: "chain.fossil.verified",
            chain_run_id: createdRun.id,
            source_system: "verifier",
            severity: "success",
            payload_summary: "Verifier Loop locked EventBusLedgerBridge.ts into Chandra stack.",
          },
        ]);
        seeded = true;
      }

      const cskCount = db.prepare("SELECT COUNT(*) as c FROM crystallized_skills").get().c;
      if (cskCount === 0) {
        const starterPos = [
          { task: "A $200 coat is 10% off and then 10% off again. What is the final price?", input: { price: 200, discount1: 0.1, discount2: 0.1 } },
          { task: "A $100 jacket is 20% off and then 25% off again. What is the final price?", input: { price: 100, discount1: 0.2, discount2: 0.25 } },
          { task: "A $80 pair of boots is 15% off and then 10% off again. What is the final price?", input: { price: 80, discount1: 0.15, discount2: 0.1 } },
        ];
        const starterNeg = [
          { task: "A $100 jacket is 20% off and then 8% sales tax is added. What is the total?" },
          { task: "A $50 dinner has 15% off and an 18% tip. What do you pay?" },
        ];
        const starterSchema = {
          price: { type: "number", description: "Original dollar price" },
          discount1: { type: "number", description: "First discount as decimal fraction" },
          discount2: { type: "number", description: "Second discount as decimal fraction" },
        };
        const induced = crystallizeSkill({
          name: "stacked-discount-router",
          description: "Zero-LLM deterministic extractor for stacked percentage discounts (refuses sales tax & tip traps).",
          pos: starterPos,
          neg: starterNeg,
          paramsSchema: starterSchema,
        });
        if (induced.ok) {
          repo.createCrystallizedSkill({
            name: "stacked-discount-router",
            description: "Zero-LLM deterministic extractor for stacked percentage discounts (refuses sales tax & tip traps).",
            domain: "agentic",
            params_schema_json: JSON.stringify(starterSchema),
            pos_json: JSON.stringify(starterPos),
            neg_json: JSON.stringify(starterNeg),
            spec_json: JSON.stringify(induced.spec),
            loo_passed: induced.leaveOneOut.passed,
            loo_total: induced.leaveOneOut.total,
          });
          seeded = true;
        }
      }

      const ruleCount = db.prepare("SELECT COUNT(*) as c FROM review_rules").get().c;
      if (ruleCount === 0) {
        const nowTs = Date.now();
        db.prepare("INSERT INTO review_rules (id, kind, rule, created_at) VALUES (?, ?, ?, ?)").run(
          "rl-ask-delete",
          "ask_first",
          "Ask first before deleting any file in /workspace or dispatching external webhook payloads.",
          nowTs - 3600_000 * 3
        );
        db.prepare("INSERT INTO review_rules (id, kind, rule, created_at) VALUES (?, ?, ?, ?)").run(
          "rl-ask-prod",
          "ask_first",
          "Ask first before overwriting /workspace/ops/audit-log.md or modifying production configuration files.",
          nowTs - 3600_000 * 2
        );
        db.prepare("INSERT INTO review_rules (id, kind, rule, created_at) VALUES (?, ?, ?, ?)").run(
          "rl-allow-read",
          "allow_auto",
          "Allow automatically when reading or listing files in /workspace or updating agent memory.",
          nowTs - 3600_000
        );
        seeded = true;
      }

      const routineCount = db.prepare("SELECT COUNT(*) as c FROM agent_routines").get().c;
      if (routineCount === 0) {
        const allSlots = repo.listAgentSlots();
        const lead = allSlots.find((s) => s.slot_code === "Chandra-Arch-01") || allSlots[0];
        const ops = allSlots.find((s) => s.slot_code === "Chandra-Integ-12") || allSlots[1] || lead;
        if (lead) {
          repo.addAgentRoutine({
            id: "rt-morning-brief",
            agent_id: lead.id,
            name: "Morning Executive Synthesis",
            cron: "0 9 * * 1-5",
            instruction: "Review /workspace updates across research, engineering, and ops, then post a concise daily brief.",
            enabled: true,
          });
          repo.addAgentRoutine({
            id: "rt-ops-index",
            agent_id: ops.id,
            name: "Workspace Integrity & File Index",
            cron: "0 */6 * * *",
            instruction: "List files in /workspace and verify ops/audit-log.md health.",
            enabled: true,
          });
          seeded = true;
        }
      }

      return { seeded };
    },

    exportWorkspace() {
      return {
        exported_at: nowIso(),
        version: "10.0.0",
        powered_by: "@eyeoverthink/sva-gate",
        chain_runs: repo.listChainRuns({ limit: 500 }),
        ledger_entries: repo.listLedgerEntries({ limit: 2000 }),
        agent_slots: repo.listAgentSlots(),
        workflow_nodes: repo.listWorkflowNodes(),
        bus_events: repo.listBusEvents({ limit: 1000 }),
        intelligence_artifacts: repo.listIntelligenceArtifacts({ limit: 500 }),
        media_assets: repo.listMediaAssets({ limit: 500 }),
        media_jobs: repo.listMediaJobs({ limit: 500 }),
        studio_projects: repo.listStudioProjects({ limit: 500 }),
        code_artifacts: repo.listCodeArtifacts({ limit: 500 }),
        engagements: repo.listEngagements({ limit: 500 }),
        crystallized_skills: repo.listCrystallizedSkills(),
        run_annotations: db.prepare("SELECT * FROM run_annotations ORDER BY created_date DESC LIMIT 500").all(),
        agent_routines: repo.listAgentRoutines(),
        review_rules: repo.listReviewRules(),
        vault_secrets: repo.listVaultSecretsPublic(),
      };
    },
  };

  // Idempotent one-time migration of legacy app_settings JSON blobs into normalized v9.1.0 SQLite tables
  try {
    repo.migrateLegacyStudioBlobs();
  } catch {
    /* ignore migration errors on fresh/ephemeral DBs */
  }

  return repo;
}

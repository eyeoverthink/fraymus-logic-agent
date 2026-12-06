// FRAYMUS v9.1.0 — Antigravity Token Cache Meter & GEMINI.md Doctor Engine
// Implements the 11-step prompt-cache preservation playbook:
//   - Cost-weighted token math: new_input + 0.05 * cached_read + thinking + output
//   - Mid-session prefix cache-break detection (timestamp mutation, model hop, mid-chat MCP toggle)
//   - Static GEMINI.md Doctor linter & automatic refactor preview (GEMINI.md + .agents/rules/* + TODO.md)

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const KV_CACHE_TURNS = "token_cache_meter_v91";
const ALWAYS_ON_BUDGET_TOKENS = 20_000;

export const PLAYBOOK_11_STEPS = [
  { step: 1, cmd: "/usage & /context", title: "Audit token breakdown & remove unused skills", impact: "high" },
  { step: 2, cmd: "/effort medium", title: "Use Medium thinking for everyday work (thinking is never cached)", impact: "high" },
  { step: 3, cmd: "/mcp", title: "Toggle unused MCP tool servers BETWEEN chats, never mid-chat", impact: "high" },
  { step: 4, cmd: "1 chat / task", title: "Stay in one chat for related tasks to reuse warm prefix cache (~95% off)", impact: "critical" },
  { step: 5, cmd: "@file / Ctrl+L", title: "Reference files/line ranges instead of pasting large logs into chat", impact: "high" },
  { step: 6, cmd: "/btw <question>", title: "Ask ephemeral side questions without bloating main chat history", impact: "medium" },
  { step: 7, cmd: "/re (Undo)", title: "Rewind bad turns instead of multi-turn arguing that bloats every future turn", impact: "high" },
  { step: 8, cmd: "/compact <keep>", title: "Compact manually between tasks with explicit retention instructions", impact: "medium" },
  { step: 9, cmd: "Single model (<10 turns)", title: "Avoid model-hopping or Orchestrator mode on short (<10-turn) linear jobs", impact: "high" },
  { step: 10, cmd: "Static GEMINI.md", title: "Keep GEMINI.md 100% static (~1 screen); never put dates/counters at top", impact: "critical" },
  { step: 11, cmd: "GEMINI.md Doctor", title: "Split situational rules -> .agents/rules/*.md, routines -> skills, tasks -> TODO.md", impact: "high" },
];

export function estimateTokens(text = "") {
  const s = String(text || "");
  if (!s.trim()) return 0;
  return Math.max(1, Math.ceil(s.length / 4));
}

const CONTRADICTION_PAIRS = [
  {
    id: "spelling-uk-us",
    a: /\b(uk spelling|british spelling|colour|organise)\b/i,
    b: /\b(us spelling|american spelling)\b/i,
    msg: "Contradictory spelling rules detected (UK vs US spelling) — wastes uncached thinking tokens.",
  },
  {
    id: "indent-tabs-spaces",
    a: /\b(always use tabs|indent with tabs)\b/i,
    b: /\b(always use spaces|indent with spaces|2 spaces|4 spaces)\b/i,
    msg: "Contradictory indentation rules detected (tabs vs spaces).",
  },
  {
    id: "verbosity-short-exhaustive",
    a: /\b(always concise|short sentences|keep replies brief)\b/i,
    b: /\b(always exhaustive|write long detailed|never summarize)\b/i,
    msg: "Contradictory verbosity rules detected (short/concise vs exhaustive/long).",
  },
  {
    id: "quotes-single-double",
    a: /\b(always use single quotes)\b/i,
    b: /\b(always use double quotes)\b/i,
    msg: "Contradictory quote-style rules detected (single vs double quotes).",
  },
];

function slugifyRuleName(line) {
  const clean = String(line || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return clean || "situational-rule";
}

// ========================================================================= 1. GEMINI.md Doctor Static Analyzer & Refactorer
export function auditGeminiMdCore(content = "", { filename = "GEMINI.md" } = {}) {
  const raw = String(content || "");
  const lines = raw.split(/\r?\n/);
  const issues = [];
  const keptLines = [];
  const extractedTodos = [];
  const extractedRules = [];

  const timestampRe =
    /(last updated\s*:|updated at\s*:|today'?s date\s*:|current date\s*:|\bturn\s*#?\d+\b|\b20[2-3]\d-\d{2}-\d{2}(?:[T ]\d{2}:\d{2})?|\b\d{1,2}:\d{2}:\d{2}\b)/i;
  const statusRe = /^\s*[-*]?\s*(currently working on|current task\s*:|current status\s*:|sprint status\s*:|status\s*:\s*(in progress|blocked|wip))/i;
  const todoRe = /^\s*([-*]\s*\[[ xX]\]|todo\s*:|meeting notes\b|standup notes\b|changelog\b)/i;
  const situationalRe =
    /^\s*[-*]?\s*(when writing\b|for client emails\b|for ad copy\b|for blog posts\b|when editing\b|if the user asks for\b|step\s*[1-9]\s*:)/i;
  const metaGuardRe = /\b(never put|do not put|avoid putting|don't put|keep this file static)\b/i;

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;
    const trimmed = line.trim();
    if (!trimmed) {
      keptLines.push(line);
      return;
    }

    // Do not false-positive on meta-rules instructing the agent NOT to add timestamps/TODOs
    const isMetaRule = metaGuardRe.test(trimmed);

    if (!isMetaRule && timestampRe.test(trimmed)) {
      issues.push({
        code: "DYNAMIC_TIMESTAMP",
        severity: "critical",
        line: lineNo,
        snippet: trimmed.slice(0, 120),
        message: "Dynamic timestamp, date, or turn counter inside always-on prefix invalidates 100% of Gemini prompt cache on every turn.",
        fix: "Remove from GEMINI.md (if needed for cron/scheduled prompts, append at the very END of the user message).",
      });
      return;
    }

    if (!isMetaRule && statusRe.test(trimmed)) {
      issues.push({
        code: "LIVE_STATUS_LINE",
        severity: "high",
        line: lineNo,
        snippet: trimmed.slice(0, 120),
        message: "Mutable live status / current task line breaks prefix cache whenever work advances.",
        fix: "Move active task tracking into TODO.md (never auto-loaded).",
      });
      extractedTodos.push(trimmed);
      return;
    }

    if (!isMetaRule && todoRe.test(trimmed)) {
      issues.push({
        code: "TODO_OR_MEETING_NOTES",
        severity: "medium",
        line: lineNo,
        snippet: trimmed.slice(0, 120),
        message: "To-do item or meeting note in GEMINI.md wastes prefix tokens on every request.",
        fix: "Move to TODO.md so it is only read on demand via @TODO.md.",
      });
      extractedTodos.push(trimmed);
      return;
    }

    if (!isMetaRule && situationalRe.test(trimmed)) {
      issues.push({
        code: "SITUATIONAL_RULE_OR_ROUTINE",
        severity: "medium",
        line: lineNo,
        snippet: trimmed.slice(0, 120),
        message: "Situational rule or multi-step routine does not belong in always-on GEMINI.md.",
        fix: "Move to lazy .agents/rules/<topic>.md (trigger: model_decision) or .agents/skills/<name>/SKILL.md.",
      });
      extractedRules.push({
        suggested_path: `.agents/rules/${slugifyRuleName(trimmed)}.md`,
        content: trimmed,
      });
      return;
    }

    keptLines.push(line);
  });

  // Detect contradictory directives anywhere in the file
  for (const pair of CONTRADICTION_PAIRS) {
    if (pair.a.test(raw) && pair.b.test(raw)) {
      issues.push({
        code: "CONTRADICTORY_RULES",
        severity: "high",
        line: 0,
        snippet: pair.id,
        message: pair.msg,
        fix: "Keep exactly one authoritative rule so the model stops burning uncached thinking tokens resolving conflicts.",
      });
    }
  }

  const estimatedTokens = estimateTokens(raw);
  const nonEmptyLines = lines.filter((l) => l.trim()).length;

  if (estimatedTokens > ALWAYS_ON_BUDGET_TOKENS) {
    issues.push({
      code: "BUDGET_OVERFLOW",
      severity: "critical",
      line: 0,
      snippet: `~${estimatedTokens} tokens > ${ALWAYS_ON_BUDGET_TOKENS} limit`,
      message: `Exceeds Antigravity's ~20,000-token always-on rules budget (large rule files collapse into pointers).`,
      fix: "Shrink GEMINI.md to ~1 screen and split specialized rules into .agents/rules/*.md.",
    });
  } else if (nonEmptyLines > 40) {
    issues.push({
      code: "RULE_BLOAT",
      severity: "medium",
      line: 0,
      snippet: `${nonEmptyLines} non-empty lines (~${estimatedTokens} tokens)`,
      message: "GEMINI.md exceeds ~1 screen (40 lines); keep only invariant identity and hard global rules.",
      fix: "Move domain-specific rules to .agents/rules/*.md and multi-step routines to .agents/skills/*/SKILL.md.",
    });
  }

  const refactored = keptLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const afterTokens = estimateTokens(refactored);

  let penalty = 0;
  for (const iss of issues) {
    if (iss.severity === "critical") penalty += 35;
    else if (iss.severity === "high") penalty += 20;
    else penalty += 8;
  }
  const score = Math.max(0, 100 - penalty);
  const hasCacheKiller = issues.some((i) => i.code === "DYNAMIC_TIMESTAMP" || i.code === "LIVE_STATUS_LINE");

  return {
    filename,
    score,
    cache_safe: !hasCacheKiller && estimatedTokens <= ALWAYS_ON_BUDGET_TOKENS,
    line_count: lines.length,
    non_empty_lines: nonEmptyLines,
    estimated_tokens: estimatedTokens,
    after_estimated_tokens: afterTokens,
    estimated_savings_pct:
      estimatedTokens > 0 ? Math.max(0, Math.round(((estimatedTokens - afterTokens) / estimatedTokens) * 100)) : 0,
    budget_limit_tokens: ALWAYS_ON_BUDGET_TOKENS,
    issue_count: issues.length,
    issues,
    refactored_gemini_md: refactored,
    extracted_rules: extractedRules,
    extracted_todos: extractedTodos,
  };
}

export function auditWorkspaceGeminiMdCore(rootDir) {
  const safeRoot = path.resolve(rootDir || process.cwd());
  const geminiPath = path.join(safeRoot, "GEMINI.md");
  const exists = fs.existsSync(geminiPath);
  const content = exists ? fs.readFileSync(geminiPath, "utf8") : "";
  const audit = auditGeminiMdCore(content, { filename: "GEMINI.md" });

  const rulesDir = path.join(safeRoot, ".agents", "rules");
  const skillsDir = path.join(safeRoot, ".agents", "skills");
  const ruleFiles = fs.existsSync(rulesDir)
    ? fs.readdirSync(rulesDir).filter((f) => f.endsWith(".md"))
    : [];
  const skillDirs = fs.existsSync(skillsDir)
    ? fs
        .readdirSync(skillsDir)
        .filter((d) => fs.existsSync(path.join(skillsDir, d, "SKILL.md")))
    : [];

  return {
    workspace_root: safeRoot,
    gemini_md_exists: exists,
    lazy_rules: ruleFiles.map((f) => `.agents/rules/${f}`),
    installed_skills: skillDirs.map((d) => `.agents/skills/${d}/SKILL.md`),
    audit,
  };
}

// ========================================================================= 2. Live Cost-Weighted Cache Meter & Break Detection
export function calculateTurnCacheMetrics({
  new_input = 0,
  cached_read = 0,
  thinking = 0,
  output = 0,
} = {}) {
  const newIn = Math.max(0, Number(new_input) || 0);
  const cached = Math.max(0, Number(cached_read) || 0);
  const think = Math.max(0, Number(thinking) || 0);
  const out = Math.max(0, Number(output) || 0);
  const totalInput = newIn + cached;
  const rawTokens = totalInput + think + out;
  // Gemini prompt cache weights cached read tokens at 5% (~95% discount); thinking & output are never cached
  const costWeighted = Math.round(newIn + 0.05 * cached + think + out);
  const cacheHitRatio = totalInput > 0 ? Number((cached / totalInput).toFixed(4)) : 0;
  const savingsMultiplier = costWeighted > 0 ? Number((rawTokens / costWeighted).toFixed(2)) : 1;

  return {
    new_input: newIn,
    cached_read: cached,
    thinking: think,
    output: out,
    raw_tokens: rawTokens,
    cost_weighted_tokens: costWeighted,
    cache_hit_ratio: cacheHitRatio,
    cache_hit_pct: Number((cacheHitRatio * 100).toFixed(1)),
    savings_multiplier: savingsMultiplier,
  };
}

function listCacheMeterTurns(db) {
  if (db?.getSetting) {
    const val = db.getSetting(KV_CACHE_TURNS, []);
    return Array.isArray(val) ? val : [];
  }
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings[KV_CACHE_TURNS] || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordCacheMeterTurnCore(
  db,
  {
    session_id = "default",
    label = "Turn",
    model = "gemini-3-pro",
    effort = "medium",
    mcp_count = 1,
    new_input = 0,
    cached_read = 0,
    thinking = 0,
    output = 0,
    elapsed_ms = 0,
  } = {}
) {
  const metrics = calculateTurnCacheMetrics({ new_input, cached_read, thinking, output });
  const existing = listCacheMeterTurns(db);
  const cleanSession = String(session_id || "default").trim().slice(0, 64) || "default";
  const priorInSession = existing.filter((t) => t.session_id === cleanSession);
  const prevTurn = priorInSession[0] || null;

  const alerts = [];
  if (prevTurn) {
    if (prevTurn.model !== model) {
      alerts.push({
        code: "MODEL_HOP_COLD_CACHE",
        severity: "high",
        message: `Switched model mid-session (${prevTurn.model} -> ${model}); each model keeps a separate cache.`,
      });
    }
    if (Number(prevTurn.mcp_count) !== Number(mcp_count)) {
      alerts.push({
        code: "MCP_TOGGLED_MID_CHAT",
        severity: "high",
        message: `MCP server count changed mid-session (${prevTurn.mcp_count} -> ${mcp_count}), invalidating the top prefix cache.`,
      });
    }
    if (prevTurn.cache_hit_ratio >= 0.4 && metrics.cache_hit_ratio < 0.1 && metrics.new_input > 5000) {
      alerts.push({
        code: "CACHE_BREAK_DETECTED",
        severity: "critical",
        message: `Prompt cache hit ratio collapsed from ${(prevTurn.cache_hit_ratio * 100).toFixed(1)}% to ${metrics.cache_hit_pct}% — check GEMINI.md for timestamps or dynamic top-prefix edits.`,
      });
    }
  }
  if (String(effort).toLowerCase() === "high" && metrics.thinking > 4000) {
    alerts.push({
      code: "HIGH_UNCACHED_THINKING",
      severity: "medium",
      message: `High effort burned ${metrics.thinking.toLocaleString()} uncached thinking tokens; drop to /effort medium for routine edits.`,
    });
  }

  const record = {
    id: `cm_${crypto.randomBytes(4).toString("hex")}`,
    session_id: cleanSession,
    turn_index: priorInSession.length + 1,
    label: String(label || `Turn ${priorInSession.length + 1}`).trim().slice(0, 80),
    model: String(model || "gemini-3-pro").trim().slice(0, 64),
    effort: String(effort || "medium").trim().toLowerCase(),
    mcp_count: Math.max(0, Number(mcp_count) || 0),
    elapsed_ms: Math.max(0, Number(elapsed_ms) || 0),
    ...metrics,
    alerts,
    recorded_at: new Date().toISOString(),
  };

  const next = [record, ...existing].slice(0, 100);
  if (db?.setSetting) {
    db.setSetting(KV_CACHE_TURNS, next);
  } else if (db?.setSettings) {
    db.setSettings({ [KV_CACHE_TURNS]: JSON.stringify(next) });
  }

  return { turn: record, alerts };
}

export function getCacheMeterSummaryCore(db, { rootDir = process.cwd() } = {}) {
  const turns = listCacheMeterTurns(db);
  const totals = turns.reduce(
    (acc, t) => {
      acc.new_input += Number(t.new_input) || 0;
      acc.cached_read += Number(t.cached_read) || 0;
      acc.thinking += Number(t.thinking) || 0;
      acc.output += Number(t.output) || 0;
      acc.alert_count += Array.isArray(t.alerts) ? t.alerts.length : 0;
      return acc;
    },
    { new_input: 0, cached_read: 0, thinking: 0, output: 0, alert_count: 0 }
  );
  const aggregate = calculateTurnCacheMetrics(totals);
  const workspaceAudit = auditWorkspaceGeminiMdCore(rootDir);

  return {
    turn_count: turns.length,
    aggregate: { ...aggregate, alert_count: totals.alert_count },
    recent_turns: turns.slice(0, 20),
    benchmark_reference: {
      old_way_cost_weighted: 272_000,
      playbook_cost_weighted: 88_100,
      savings_multiplier: 3.1,
      orchestrator_rule: "Use single-model single-chat for <10-turn linear jobs; reserve Orchestrator mode for large multi-file sprints.",
    },
    workspace_doctor: workspaceAudit,
    playbook_steps: PLAYBOOK_11_STEPS,
  };
}

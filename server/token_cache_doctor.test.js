// FRAYMUS v9.1.0 — Antigravity Token Cache Meter & GEMINI.md Doctor Tests

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDatabase } from "./db.js";
import {
  auditGeminiMdCore,
  auditWorkspaceGeminiMdCore,
  calculateTurnCacheMetrics,
  getCacheMeterSummaryCore,
  recordCacheMeterTurnCore,
} from "./media/tokenCacheDoctor.js";
import { createFraymusMcpHandler } from "./sva-mcp.mjs";

test("Token Cache Doctor: catches all 5 cache-killing patterns & refactors cleanly", () => {
  const dirty = [
    "# About",
    "Last updated: 2026-12-06 08:00:00 | Turn 14",
    "Currently working on checkout launch page",
    "- [ ] Fix footer links",
    "When writing client emails, sign off with Best regards.",
    "Use UK spelling everywhere.",
    "Always use US spelling.",
    "Plain English. Short sentences.",
  ].join("\n");

  const res = auditGeminiMdCore(dirty);
  assert.equal(res.cache_safe, false);
  const codes = new Set(res.issues.map((i) => i.code));
  assert.ok(codes.has("DYNAMIC_TIMESTAMP"));
  assert.ok(codes.has("LIVE_STATUS_LINE"));
  assert.ok(codes.has("TODO_OR_MEETING_NOTES"));
  assert.ok(codes.has("SITUATIONAL_RULE_OR_ROUTINE"));
  assert.ok(codes.has("CONTRADICTORY_RULES"));
  assert.ok(res.extracted_todos.length >= 2);
  assert.ok(res.extracted_rules.length >= 1);
  assert.ok(!res.refactored_gemini_md.includes("Last updated:"));
  assert.ok(res.refactored_gemini_md.includes("Plain English. Short sentences."));
});

test("Token Cache Doctor: live repository GEMINI.md scores 100/100 cache-safe with lazy .agents rules & Doctor skill", () => {
  const ws = auditWorkspaceGeminiMdCore(process.cwd());
  assert.equal(ws.gemini_md_exists, true);
  assert.equal(ws.audit.cache_safe, true);
  assert.equal(ws.audit.score, 100);
  assert.equal(ws.audit.issue_count, 0);
  assert.ok(ws.lazy_rules.length >= 3);
  assert.ok(ws.installed_skills.includes(".agents/skills/gemini-md-doctor/SKILL.md"));
});

test("Token Cache Meter: exact 5% cached cost-weighted math (3.1x savings) + mid-session cache-break alert + MCP tool", async () => {
  // Verify exact benchmark math from playbook (old: 272k vs playbook: 88.1k => ~3.1x)
  const oldWay = calculateTurnCacheMetrics({ new_input: 248_000, cached_read: 237_000, thinking: 8_600, output: 3_550 });
  const playbook = calculateTurnCacheMetrics({ new_input: 64_000, cached_read: 356_000, thinking: 3_700, output: 2_600 });
  assert.equal(oldWay.cost_weighted_tokens, 272_000);
  assert.equal(playbook.cost_weighted_tokens, 88_100);
  assert.ok(oldWay.cost_weighted_tokens / playbook.cost_weighted_tokens > 3.0);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-cache-"));
  const db = createDatabase(path.join(dir, "f.db"));
  try {
    recordCacheMeterTurnCore(db, {
      session_id: "s1",
      model: "gemini-3-pro",
      effort: "medium",
      mcp_count: 1,
      new_input: 23_000,
      cached_read: 0,
      thinking: 400,
      output: 300,
    });
    const warm = recordCacheMeterTurnCore(db, {
      session_id: "s1",
      model: "gemini-3-pro",
      effort: "medium",
      mcp_count: 1,
      new_input: 5_000,
      cached_read: 45_000,
      thinking: 450,
      output: 350,
    });
    assert.equal(warm.alerts.length, 0);
    assert.equal(warm.turn.cache_hit_pct, 90.0);

    // Trigger mid-session cache break + model hop + MCP toggle
    const broken = recordCacheMeterTurnCore(db, {
      session_id: "s1",
      model: "gemini-3-flash",
      effort: "high",
      mcp_count: 3,
      new_input: 55_000,
      cached_read: 0,
      thinking: 5_200,
      output: 400,
    });
    const alertCodes = new Set(broken.alerts.map((a) => a.code));
    assert.ok(alertCodes.has("MODEL_HOP_COLD_CACHE"));
    assert.ok(alertCodes.has("MCP_TOGGLED_MID_CHAT"));
    assert.ok(alertCodes.has("CACHE_BREAK_DETECTED"));
    assert.ok(alertCodes.has("HIGH_UNCACHED_THINKING"));

    const summary = getCacheMeterSummaryCore(db, { rootDir: process.cwd() });
    assert.equal(summary.turn_count, 3);
    assert.equal(summary.workspace_doctor.audit.score, 100);

    // Verify 17th MCP tool works cleanly
    const mcp = createFraymusMcpHandler({ getDb: () => db });
    const rpc = await mcp.handleJsonRpc({
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: { name: "fraymus_audit_gemini_md", arguments: {} },
    });
    assert.equal(rpc.result.structuredContent.score, 100);
    assert.equal(rpc.result.structuredContent.cache_safe, true);
  } finally {
    db.raw.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

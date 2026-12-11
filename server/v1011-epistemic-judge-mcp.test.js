// FRAYMUS v10.1.1 — sva_epistemic_judge MCP regression (Blueprint Tracker #1)
// Before the fix the MCP handler called runEpistemicJudgeAudit(null, args), so
// every call failed with "Cannot read properties of null (reading 'getSettings')"
// when the judge tried to sign its GlyphSmith provenance receipt.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./db.js";
import { verifyProvenanceGlyph } from "./media/glyphsmith.js";
import { getOrCreateAgencyKeypair } from "./sva.js";
import { createFraymusMcpHandler, TOOLS } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const SOURCE = "Render latency dropped to 42ms after patching CVE-2024-12345 in ticket OPS-4410.";
const GROUNDED_DRAFT = 'The fix: "Render latency dropped to 42ms" after CVE-2024-12345 (OPS-4410).';
const INVENTED_DRAFT = "Latency dropped to 7ms and CVE-2031-77777 is closed.";

function cleanup(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
  } catch {
    // ignore Windows handle release race
  }
}

test("sva_epistemic_judge: in-process MCP handler returns signed SVA-JEV/1 verdicts (no null-db crash)", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-judge-"));
  const db = createDatabase(path.join(dir, "fraymus.db"));
  try {
    const mcp = createFraymusMcpHandler({ getDb: () => db, mediaDir: path.join(dir, "media") });

    const grounded = await mcp.callTool("sva_epistemic_judge", { source_text: SOURCE, draft_text: GROUNDED_DRAFT });
    assert.equal(grounded.schema, "SVA-JEV/1");
    assert.equal(grounded.verdict, "VERIFIED_GROUNDED");
    assert.deepEqual(grounded.invented_terms, []);
    assert.equal(grounded.quote_checks.length, 1);
    assert.equal(grounded.quote_checks[0].verified_verbatim, true);
    assert.equal(grounded.planted_fake_trap.caught, true);
    assert.equal(grounded.passed_checks, grounded.total_checks);

    // Receipt is signed with the persistent agency keypair from SQLite settings
    const kp = getOrCreateAgencyKeypair(db);
    assert.equal(grounded.fx_id, kp.fxId);
    const glyph = verifyProvenanceGlyph(grounded.glyph_stamp);
    assert.equal(glyph.ok, true);
    assert.equal(glyph.signed, true);
    assert.equal(glyph.signature_valid, true);
    assert.equal(glyph.fx_id, kp.fxId);
    assert.equal(glyph.public_key_hex, kp.publicKeyHex);

    const flagged = await mcp.callTool("sva_epistemic_judge", { source_text: SOURCE, draft_text: INVENTED_DRAFT });
    assert.equal(flagged.verdict, "FLAGGED_NEW_TERMS");
    assert.ok(flagged.invented_terms.includes("CVE-2031-77777"));
    assert.ok(flagged.invented_terms.includes("7ms"));
    assert.ok(flagged.wilson_ci_95.high < 1);
    assert.equal(flagged.fx_id, kp.fxId, "same agency key across calls");
  } finally {
    db.raw.close();
    cleanup(dir);
  }
});

test("sva_epistemic_judge: stdio MCP server tools/call succeeds with structuredContent", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-judge-stdio-"));
  try {
    const input =
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: { name: "sva_epistemic_judge", arguments: { source_text: SOURCE, draft_text: GROUNDED_DRAFT } },
        }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: { name: "sva_epistemic_judge", arguments: { source_text: SOURCE, draft_text: INVENTED_DRAFT } },
        }),
      ].join("\n") + "\n";

    const run = spawnSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
      input,
      encoding: "utf8",
      env: {
        ...process.env,
        FRAYMUS_DB_PATH: path.join(dir, "fraymus.db"),
        FRAYMUS_MEDIA_DIR: path.join(dir, "media"),
      },
      timeout: 20_000,
    });
    assert.equal(run.status, 0, run.stderr);
    const lines = run.stdout
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((l) => JSON.parse(l));
    const byId = new Map(lines.map((l) => [l.id, l]));

    const ok = byId.get(2).result;
    assert.equal(ok.isError, undefined, JSON.stringify(ok.content));
    assert.equal(ok.structuredContent.schema, "SVA-JEV/1");
    assert.equal(ok.structuredContent.verdict, "VERIFIED_GROUNDED");
    assert.match(ok.structuredContent.fx_id, /\S/);
    assert.equal(verifyProvenanceGlyph(ok.structuredContent.glyph_stamp).signature_valid, true);

    const flagged = byId.get(3).result;
    assert.equal(flagged.isError, undefined, JSON.stringify(flagged.content));
    assert.equal(flagged.structuredContent.verdict, "FLAGGED_NEW_TERMS");
    assert.equal(flagged.structuredContent.fx_id, ok.structuredContent.fx_id);
  } finally {
    cleanup(dir);
  }
});

test("sva_epistemic_judge: advertised outputSchema and annotations match the real response", async () => {
  const tool = TOOLS.find((t) => t.name === "sva_epistemic_judge");
  assert.ok(tool);
  // First call on a fresh db persists the agency keypair, so the tool must not claim read-only.
  assert.equal(tool.annotations.readOnlyHint, false);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-judge-schema-"));
  const db = createDatabase(path.join(dir, "fraymus.db"));
  try {
    const mcp = createFraymusMcpHandler({ getDb: () => db, mediaDir: path.join(dir, "media") });
    const out = await mcp.callTool("sva_epistemic_judge", { source_text: SOURCE, draft_text: GROUNDED_DRAFT });
    const advertised = Object.keys(tool.outputSchema.properties);
    for (const key of advertised) assert.ok(key in out, `advertised field ${key} missing from response`);
    for (const key of Object.keys(out)) assert.ok(advertised.includes(key), `response field ${key} not advertised`);
    assert.equal(typeof out.wilson_ci_95.low, "number");
  } finally {
    db.raw.close();
    cleanup(dir);
  }
});

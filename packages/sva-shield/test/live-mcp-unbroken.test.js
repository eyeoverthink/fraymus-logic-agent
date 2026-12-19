import assert from "node:assert/strict";
import test from "node:test";
import { TOOLS } from "../../../server/sva-mcp.mjs";

test("live MCP tool schemas remain the original contracts", () => {
  const byName = Object.fromEntries(TOOLS.map((t) => [t.name, t]));
  assert.deepEqual(byName.sva_seal_stream.inputSchema.required, ["text"]);
  assert.deepEqual(byName.sva_scan_unicode_stego.inputSchema.required, ["text"]);
  assert.deepEqual(byName.sva_voice_shield.inputSchema.required, ["text"]);
  assert.deepEqual(byName.sva_scan_l0_exploits.inputSchema.required, ["text"]);
  assert.ok(byName.sva_run_14_attacks.inputSchema.properties.replayProtection);
  assert.deepEqual(byName.fraymus_build_redacted_error_report.inputSchema.required, ["error_message"]);
  assert.deepEqual(byName.fraymus_evaluate_auto_review.inputSchema.required, ["tool_name"]);
  assert.equal(TOOLS.length, 36);
});

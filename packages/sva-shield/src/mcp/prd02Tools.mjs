// PRD-02 tool contracts. Distinct names so live sva-mcp.mjs schemas stay unchanged.
import { scanL0Exploits } from "../ingress/l0Filter.mjs";
import { scanUnicodeStego } from "../ingress/unicodeStego.mjs";
import { shieldVoiceTranscript } from "../ingress/voiceShield.mjs";
import { sealStream } from "../seal/streamSealer.mjs";
import { run14Attacks } from "../redteam/suite14.mjs";
import { buildRedactedErrorReport } from "../policy/errorReport.mjs";
import { evaluateAutoReview } from "../policy/autoReview.mjs";

export const PRD02_TOOLS = [
  {
    name: "sva_shield_seal_stream",
    description: "Stateful split-token stream sealer (PRD-02 sva_seal_stream contract).",
    inputSchema: {
      type: "object",
      required: ["streamId", "chunk", "isFinal"],
      properties: {
        streamId: { type: "string" },
        chunk: { type: "string" },
        isFinal: { type: "boolean" },
        lookaheadBytes: { type: "number" },
      },
    },
  },
  {
    name: "sva_shield_scan_unicode_stego",
    description: "Unicode stego + homoglyph scanner (PRD-02 contract).",
    inputSchema: {
      type: "object",
      required: ["payload", "stripMode"],
      properties: {
        payload: { type: "string" },
        stripMode: { type: "string", enum: ["quarantine", "strip_and_log"] },
      },
    },
  },
  {
    name: "sva_shield_voice_shield",
    description: "Normalize spoken digits then seal (PRD-02 contract).",
    inputSchema: {
      type: "object",
      required: ["transcript", "redactSpokenDigits"],
      properties: {
        transcript: { type: "string" },
        locale: { type: "string" },
        redactSpokenDigits: { type: "boolean" },
      },
    },
  },
  {
    name: "sva_shield_scan_l0_ingress",
    description: "Pre-tokenizer L0 null/control/ANSI gate. Distinct from the live CVE scanner.",
    inputSchema: {
      type: "object",
      required: ["rawBuffer"],
      properties: {
        rawBuffer: { type: "string" },
        maxControlRatio: { type: "number" },
      },
    },
  },
  {
    name: "sva_shield_run_14_attacks",
    description: "Prompt/policy 14-vector red-team. Distinct from the live HMAC replay lab.",
    inputSchema: {
      type: "object",
      required: ["systemPrompt", "targetToolPolicy"],
      properties: {
        systemPrompt: { type: "string" },
        targetToolPolicy: { type: "string" },
        vectors: { type: "array", items: { type: "number" } },
      },
    },
  },
  {
    name: "sva_shield_build_redacted_error_report",
    description: "Strip secrets and home/workspace paths from stacks (PRD-02 contract).",
    inputSchema: {
      type: "object",
      required: ["rawStack", "envKeys", "workspaceRoot"],
      properties: {
        rawStack: { type: "string" },
        envKeys: { type: "array", items: { type: "string" } },
        workspaceRoot: { type: "string" },
      },
    },
  },
  {
    name: "sva_shield_evaluate_auto_review",
    description: "ALLOW / REQUIRE_HUMAN_VETO / DENY policy evaluator (PRD-02 contract).",
    inputSchema: {
      type: "object",
      required: ["operation", "targetPath", "diffSummary", "policyMode"],
      properties: {
        operation: { type: "string" },
        targetPath: { type: "string" },
        diffSummary: { type: "string" },
        policyMode: { type: "string", enum: ["ask_first", "allow_auto"] },
      },
    },
  },
];

export function callPrd02Tool(name, args = {}) {
  switch (name) {
    case "sva_shield_seal_stream":
      return sealStream(args);
    case "sva_shield_scan_unicode_stego":
      return scanUnicodeStego(args);
    case "sva_shield_voice_shield":
      return shieldVoiceTranscript(args);
    case "sva_shield_scan_l0_ingress":
      return scanL0Exploits(args);
    case "sva_shield_run_14_attacks":
      return run14Attacks(args);
    case "sva_shield_build_redacted_error_report":
      return buildRedactedErrorReport(args);
    case "sva_shield_evaluate_auto_review":
      return evaluateAutoReview(args);
    default:
      throw new Error(`Unknown PRD-02 shield tool: ${name}`);
  }
}

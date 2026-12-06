#!/usr/bin/env node
// FRAYMUS v6.7.0 — Zero-Dependency Stdio JSON-RPC 2.0 MCP Server (6 SVA v2.1 Verification Tools)
// Drop into Claude Code, Cursor, Codex, or any MCP client: `node server/sva-mcp.mjs`

import readline from "node:readline";
import {
  normalizeSpokenPii,
  runAll14AdversarialAttacks,
  runEpistemicJudgeAudit,
  runStreamSealScan,
  scanL0Exploits,
  scanUnicodeStego,
} from "./media/svaSecurityHub.js";

const TOOLS = [
  {
    name: "sva_seal_stream",
    description: "Split-token streaming PII & API-key redaction with strict round-trip unseal verification.",
    inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  },
  {
    name: "sva_scan_unicode_stego",
    description: "Detect and strip zero-width, bidi, variation-selector & tag Unicode stego and prompt injections.",
    inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  },
  {
    name: "sva_voice_shield",
    description: "Normalize spoken-word digits into canonical numbers and redact PII before TTS synthesis.",
    inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  },
  {
    name: "sva_scan_l0_exploits",
    description: "NFKC + multi-decode + Log4j lookup folding scanner for CVE-2021-44228, CVE-2024-3400, CVE-2022-22965 & secrets.",
    inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  },
  {
    name: "sva_epistemic_judge",
    description: "Calibrated 2-pass Epistemic Judge verifying verbatim quotes, invented new_terms, planted-fake trap & Wilson CI.",
    inputSchema: {
      type: "object",
      properties: { source_text: { type: "string" }, draft_text: { type: "string" } },
      required: ["source_text", "draft_text"],
    },
  },
  {
    name: "sva_run_14_attacks",
    description: "Run deterministic sequential 14-attack adversarial HMAC-SHA256 & stego verification lab.",
    inputSchema: { type: "object", properties: { replayProtection: { type: "boolean" } } },
  },
];

function send(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function handleCall(name, args = {}) {
  if (name === "sva_seal_stream") return runStreamSealScan(args.text || "");
  if (name === "sva_scan_unicode_stego") return scanUnicodeStego(args.text || "");
  if (name === "sva_voice_shield") {
    const v = normalizeSpokenPii(args.text || "");
    return { ...v, sealed: runStreamSealScan(v.normalized) };
  }
  if (name === "sva_scan_l0_exploits") return scanL0Exploits(args.text || "");
  if (name === "sva_epistemic_judge") return runEpistemicJudgeAudit(null, args);
  if (name === "sva_run_14_attacks") return runAll14AdversarialAttacks({ replayProtection: args.replayProtection !== false });
  throw new Error(`Unknown MCP tool: ${name}`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === "initialize") {
    return send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "fraymus-sva-mcp", version: "6.7.0" },
      },
    });
  }
  if (method === "tools/list") {
    return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  }
  if (method === "tools/call") {
    try {
      const out = handleCall(params?.name, params?.arguments || {});
      return send({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] },
      });
    } catch (err) {
      return send({ jsonrpc: "2.0", id, error: { code: -32000, message: err.message } });
    }
  }
  if (id !== undefined) {
    send({ jsonrpc: "2.0", id, result: {} });
  }
});

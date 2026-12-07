#!/usr/bin/env node
// FRAYMUS v9.9.0 — Dedicated Fourth MCP Server: fray-band-mcp ("The Band" Bandleader)
// Human-first musical persona wrapper over fray-tape (Sound Engineer), fray-scrape (Stage Designer),
// Drummer (BPM/Cadence), Vocalist (Lyrics/Scripts), and Producer (Full-Band Jams).

import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { getBandRosterCore, runBandJamCore, tellBandMemberCore } from "./media/bandRoster.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export const BAND_MCP_TOOLS = [
  {
    name: "band_meet_members",
    title: "Meet The Band (Human-First Agent Roster)",
    description: "Meet your 5 musical bandmates (Sound Engineer, Stage Designer, Drummer, Vocalist, Producer) — easy to remember by role instead of technical MCP names.",
    annotations: { title: "Meet The Band", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
  },
  {
    name: "band_tell_member",
    title: "Tell a Band Member What to Do",
    description: 'Address any band member naturally (e.g. member: "drummer", "sound engineer", "stage designer", "vocalist", "producer") with a plain-English request and optional args.',
    annotations: { title: "Tell a Band Member", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        member: { type: "string", description: 'Band role or nickname (e.g. "drummer", "sound engineer", "stage designer", "guitarist", "vocalist", "producer").' },
        request: { type: "string", description: 'Plain-English instruction (e.g. "lock 110 bpm", "clear *.jpg", "record loop", "snap screenshot").' },
        args: { type: "object", description: "Optional structured parameters forwarded to the member's tool." },
      },
      required: ["member"],
    },
  },
  {
    name: "band_run_jam",
    title: "Cue the Whole Band (Full Multi-Member Jam)",
    description: "Run a synchronized multi-member Band Jam: Drummer locks BPM & bar timing -> Sound Engineer records a stereo WASM-split loop + snaps a screenshot -> Stage Designer cuts out & vectorizes (or composites on the 1..9 grid).",
    annotations: { title: "Cue the Whole Band", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string" },
        bpm: { type: "number" },
        bars: { type: "number" },
        output_dir: { type: "string" },
        source: { type: "string", enum: ["dshow", "test_tone"] },
        synthetic_screenshot: { type: "boolean" },
        base_layer_path: { type: "string" },
        grid_position: { type: "number" },
      },
    },
  },
];

export function createFrayBandMcpHandler({ workspaceDir } = {}) {
  const resolveWs = () =>
    workspaceDir ||
    process.env.FRAYMUS_WORKSPACE_DIR ||
    path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");

  async function callTool(name, args = {}) {
    if (name === "band_meet_members") return getBandRosterCore();
    if (name === "band_tell_member") {
      return await tellBandMemberCore({
        workspaceDir: resolveWs(),
        member: args.member,
        request: args.request || "",
        args: args.args || {},
      });
    }
    if (name === "band_run_jam") {
      return await runBandJamCore({
        workspaceDir: resolveWs(),
        title: args.title,
        bpm: args.bpm,
        bars: args.bars,
        outputDir: args.output_dir || "band_jam",
        source: args.source || "test_tone",
        syntheticScreenshot: args.synthetic_screenshot !== false,
        baseLayerPath: args.base_layer_path || "",
        gridPosition: args.grid_position || 4,
      });
    }
    throw new Error(`Unknown fray-band MCP tool: ${name}`);
  }

  async function handleJsonRpc(req) {
    if (!req || typeof req !== "object") return null;
    const { id, method, params } = req;
    if (method === "notifications/initialized") return null;
    if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2025-11-25",
          capabilities: { tools: {} },
          serverInfo: { name: "fray-band-mcp", version: "9.9.0" },
        },
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: BAND_MCP_TOOLS } };
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      if (!BAND_MCP_TOOLS.some((t) => t.name === toolName)) {
        return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown tool: ${toolName}` } };
      }
      try {
        const out = await callTool(toolName, params?.arguments || {});
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
            structuredContent: out,
          },
        };
      } catch (err) {
        return {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: err?.message || "Tool error" }], isError: true },
        };
      }
    }
    return id !== undefined ? { jsonrpc: "2.0", id, result: {} } : null;
  }

  return { handleJsonRpc, callTool };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const mcp = createFrayBandMcpHandler();
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let q = Promise.resolve();
  rl.on("line", (line) => {
    q = q.then(async () => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let req;
      try { req = JSON.parse(trimmed); } catch { return; }
      const reply = await mcp.handleJsonRpc(req);
      if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
    });
  });
}

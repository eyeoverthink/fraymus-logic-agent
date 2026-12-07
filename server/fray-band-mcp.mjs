#!/usr/bin/env node
// FRAYMUS v10.0.1 — Dedicated Bandleader MCP Server: fray-band-mcp ("The Band")
// Human-first musical persona wrapper over Sound Engineer, Stage Designer, Drummer, Vocalist, Band Manager, and Producer
// — with full user-customizable role & skill reassignment (e.g. let the Drummer be the Manager!).

import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { assignBandRoleCore, getBandRosterCore, runBandJamCore, tellBandMemberCore } from "./media/bandRoster.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export const BAND_MCP_TOOLS = [
  {
    name: "band_meet_members",
    title: "Meet The Band (Customizable 6-Piece Roster)",
    description: "Meet your 6 musical bandmates (Sound Engineer, Stage Designer, Drummer, Vocalist, Band Manager, Producer) and see each member's currently assigned skill.",
    annotations: { title: "Meet The Band", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
  },
  {
    name: "band_assign_role",
    title: "Reassign What Any Band Member Does",
    description: 'Customize any band member: assign them a different skill (e.g. member: "drummer", skill_id: "manager" or "ascii_reels" so the Drummer runs ASCII storyboards), swap two members\' roles, rename stage_name, add nicknames, or reset to defaults.',
    annotations: { title: "Reassign Band Member Role", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        member: { type: "string", description: 'Band member to customize (e.g. "drummer", "manager", "sound_engineer").' },
        skill_id: { type: "string", description: 'Skill or role to assign ("audio_tape", "stage_visuals", "rhythm_bpm", "lyrics_voice", "ascii_reels", "bandleader_jam", or a role alias like "manager").' },
        stage_name: { type: "string", description: 'Optional custom stage name (e.g. "Drummer & Tour Manager").' },
        extra_aliases: { type: "array", items: { type: "string" }, description: "Optional extra nicknames for addressing this member." },
        swap_with: { type: "string", description: 'Optional second member to swap skills with (e.g. "manager").' },
        reset: { type: "boolean", description: "Set true to reset all band members back to default roles." },
      },
    },
  },
  {
    name: "band_tell_member",
    title: "Tell a Band Member What to Do",
    description: 'Address any band member naturally (e.g. member: "drummer", "manager", "sound engineer", "stage designer", "vocalist", "producer") — automatically executes whatever skill is currently assigned to that member!',
    annotations: { title: "Tell a Band Member", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        member: { type: "string", description: 'Band role or nickname (e.g. "drummer", "manager", "sound engineer", "stage designer", "guitarist", "vocalist", "producer").' },
        request: { type: "string", description: 'Plain-English instruction (e.g. "lock 110 bpm", "clear *.jpg", "record loop", "verify chain").' },
        args: { type: "object", description: "Optional structured parameters forwarded to the member's assigned engine." },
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
    if (name === "band_meet_members") return getBandRosterCore({ workspaceDir: resolveWs() });
    if (name === "band_assign_role") {
      return assignBandRoleCore({
        workspaceDir: resolveWs(),
        member: args.member || "",
        skillId: args.skill_id || "",
        stageName: args.stage_name || "",
        extraAliases: args.extra_aliases || [],
        swapWith: args.swap_with || "",
        reset: Boolean(args.reset),
      });
    }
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
          serverInfo: { name: "fray-band-mcp", version: "10.1.1" },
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

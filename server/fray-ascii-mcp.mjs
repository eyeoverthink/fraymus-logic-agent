#!/usr/bin/env node
// FRAYMUS v10.0.0 — Dedicated Fifth MCP Server: fray-ascii-mcp ("ascii" Film Editor)
// SHA-Chained 9-Square ASCII Storyboard Video Editor + Reusable Content-Addressed Clip Library.

import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import {
  editAsciiGridSlotCore,
  evalVideoToAsciiGridCore,
  listAsciiLibraryCore,
  stitchAsciiBoardCore,
  verifyAsciiBoardChainCore,
} from "./media/asciiVideoEditor.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export const ASCII_MCP_TOOLS = [
  {
    name: "ascii_eval_video",
    title: "Eval Video Into 9-Square SHA-Chained ASCII Grid",
    description: "Break any video in /workspace into 9 numbered timed squares (|1,2,3| |4,5,6| |7,8,9|), normalize to Rec.709 48kHz mezzanine clips, SHA-256 hash-chain every slot, and bank all 9 blocks into the reusable content-addressed ascii-lib.",
    annotations: { title: "Eval Video Into 9-Square Grid", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        video_path: { type: "string", description: "Relative video path inside /workspace." },
        board_id: { type: "string", description: "Optional storyboard ID." },
        fps: { type: "number", description: "Mezzanine frame rate (default 24)." },
      },
      required: ["video_path"],
    },
  },
  {
    name: "ascii_edit_slot",
    title: "Edit 9-Square Grid Slot (Cut / Restore / Insert Media or SHA)",
    description: "Drop a square (cut -> |X, 5, 6|), restore a square, or insert ANY media type (reusable library clip_sha, image/cutout PNG/JPG, audio WAV, or another video) into slot 1..9 and recompute the SHA-256 chain root.",
    annotations: { title: "Edit 9-Square Grid Slot", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        board_id: { type: "string", description: "Target storyboard ID." },
        action: { type: "string", enum: ["cut", "restore", "insert"], description: "Operation on the target square." },
        slot: { type: "number", description: "Square number 1..9." },
        media_path: { type: "string", description: "Relative image/audio/video path in /workspace (for insert)." },
        clip_sha: { type: "string", description: "Reusable clip SHA prefix from ascii_list_library (for insert)." },
        duration_sec: { type: "number", description: "Optional clip duration in seconds (for image/audio insert)." },
      },
      required: ["board_id", "action", "slot"],
    },
  },
  {
    name: "ascii_stitch_board",
    title: "Stitch Active ASCII Squares Into Clean Rec.709 MP4 + OTIO",
    description: "Concatenate all non-cut squares (1..9) into a clean broadcast Rec.709 + 48kHz master MP4 (zero debug burn-ins) plus matching OpenTimelineIO (.otio) timeline and verified SHA-256 chain root.",
    annotations: { title: "Stitch ASCII Board to Master MP4 + OTIO", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        board_id: { type: "string", description: "Target storyboard ID." },
        output_path: { type: "string", description: 'Output MP4 path inside /workspace (default "ascii_cut.mp4").' },
        export_otio: { type: "boolean", description: "Write matching .otio timeline alongside MP4 (default true)." },
      },
      required: ["board_id"],
    },
  },
  {
    name: "ascii_list_library",
    title: "List Reusable SHA-Hashed Clip Library",
    description: "List all content-addressed reusable video/image/audio clips banked in ascii-lib along with their SHA-256 hashes and saved storyboards.",
    annotations: { title: "List Reusable Clip Library", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
  },
  {
    name: "ascii_verify_chain",
    title: "Verify Storyboard SHA-256 Chain & Disk Clips",
    description: "Re-hash every active banked clip on disk and cryptographically verify the storyboard's 9-link SHA-256 chain root.",
    annotations: { title: "Verify Storyboard SHA Chain", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        board_id: { type: "string", description: "Storyboard ID to verify." },
      },
      required: ["board_id"],
    },
  },
];

export function createFrayAsciiMcpHandler({ workspaceDir } = {}) {
  const resolveWs = () =>
    workspaceDir ||
    process.env.FRAYMUS_WORKSPACE_DIR ||
    path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");

  async function callTool(name, args = {}) {
    if (name === "ascii_eval_video") {
      return await evalVideoToAsciiGridCore({
        workspaceDir: resolveWs(),
        videoPath: args.video_path,
        boardId: args.board_id || "",
        fps: args.fps,
      });
    }
    if (name === "ascii_edit_slot") {
      return await editAsciiGridSlotCore({
        workspaceDir: resolveWs(),
        boardId: args.board_id,
        action: args.action,
        slot: args.slot,
        mediaPath: args.media_path || "",
        clipSha: args.clip_sha || "",
        durationSec: args.duration_sec,
      });
    }
    if (name === "ascii_stitch_board") {
      return await stitchAsciiBoardCore({
        workspaceDir: resolveWs(),
        boardId: args.board_id,
        outputPath: args.output_path || "ascii_cut.mp4",
        exportOtio: args.export_otio !== false,
      });
    }
    if (name === "ascii_list_library") {
      return listAsciiLibraryCore({ workspaceDir: resolveWs() });
    }
    if (name === "ascii_verify_chain") {
      return verifyAsciiBoardChainCore({ workspaceDir: resolveWs(), boardId: args.board_id });
    }
    throw new Error(`Unknown fray-ascii MCP tool: ${name}`);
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
          serverInfo: { name: "fray-ascii-mcp", version: "10.0.0" },
        },
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: ASCII_MCP_TOOLS } };
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      if (!ASCII_MCP_TOOLS.some((t) => t.name === toolName)) {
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
  const mcp = createFrayAsciiMcpHandler();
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

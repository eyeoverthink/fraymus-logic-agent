#!/usr/bin/env node
// FRAYMUS v9.9.0 — Dedicated Third MCP Server: fray-tape-mcp (Sound Engineer)
// Stdio JSON-RPC 2.0 MCP exposing audio-card loopback/mic recording, lazy-loaded WASM stereo L/R channel splitting,
// and instant desktop screenshot capture.

import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import {
  captureDesktopScreenshotCore,
  listAudioCaptureDevicesCore,
  recordAudioLoopCore,
  splitStereoAudioFileCore,
} from "./media/frayTapeEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export const TAPE_MCP_TOOLS = [
  {
    name: "fray_tape_list_devices",
    title: "List Audio Card & Loopback Capture Devices",
    description: "Discover Windows DirectShow microphones, Stereo Mix, and virtual loopback audio drivers available for fray-tape streaming capture.",
    annotations: { title: "List Audio Capture Devices", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
  },
  {
    name: "fray_tape_record_loop",
    title: "Record Audio Loop + Lazy WASM Stereo L/R Split",
    description: "Stream 48kHz stereo audio directly from your sound card/mic (or test_tone), process through the lazy-loaded WASM DSP kernel, and save stereo + separated Left/Right mono .wav stems (optionally locked to exact BPM & bars).",
    annotations: { title: "Record Audio Loop + Stereo Split", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        output_dir: { type: "string", description: 'Relative output folder inside /workspace (default "takes").' },
        take_name: { type: "string", description: "Optional base filename for the take." },
        source: { type: "string", enum: ["dshow", "test_tone"], description: 'Capture source ("dshow" audio card/mic or "test_tone").' },
        device_name: { type: "string", description: "Audio device name from fray_tape_list_devices." },
        duration_sec: { type: "number", description: "Recording length in seconds (0.5..120, default 4)." },
        bpm: { type: "number", description: "Optional BPM for exact bar-locked loop recording." },
        bars: { type: "number", description: "Optional number of 4/4 bars (overrides duration_sec when paired with bpm)." },
        split_stereo: { type: "boolean", description: "Write separate _L.wav and _R.wav channels via lazy WASM DSP (default true)." },
        gain: { type: "number", description: "Linear DSP gain multiplier (default 1.0)." },
      },
    },
  },
  {
    name: "fray_tape_split_stereo",
    title: "Split Stereo Audio File Into L/R Stems (Lazy WASM)",
    description: "De-interleave any stereo audio file inside /workspace into separate 48kHz mono _L.wav and _R.wav channel files using the lazy-loaded WASM DSP kernel.",
    annotations: { title: "Split Stereo Audio Into L/R Stems", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        workspace_path: { type: "string", description: "Relative path to stereo audio file inside /workspace." },
        output_dir: { type: "string", description: "Optional relative output directory inside /workspace." },
        gain: { type: "number", description: "Optional linear gain multiplier." },
      },
      required: ["workspace_path"],
    },
  },
  {
    name: "fray_tape_screenshot",
    title: "Instant Terminal/Desktop Screenshot Button",
    description: "Snap a timestamped desktop screenshot directly into /workspace (ready to hand to Stage Designer fray-scrape for background removal or layer compositing).",
    annotations: { title: "Instant Screenshot Button", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        output_dir: { type: "string", description: 'Relative output folder inside /workspace (default "takes").' },
        filename: { type: "string", description: "Optional PNG filename." },
        synthetic_fallback: { type: "boolean", description: "Use deterministic synthetic slate instead of live desktop gdigrab (for headless CI)." },
      },
    },
  },
];

export function createFrayTapeMcpHandler({ workspaceDir } = {}) {
  const resolveWs = () =>
    workspaceDir ||
    process.env.FRAYMUS_WORKSPACE_DIR ||
    path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");

  async function callTool(name, args = {}) {
    if (name === "fray_tape_list_devices") {
      return await listAudioCaptureDevicesCore();
    }
    if (name === "fray_tape_record_loop") {
      return await recordAudioLoopCore({
        workspaceDir: resolveWs(),
        outputDir: args.output_dir || "takes",
        takeName: args.take_name || "",
        source: args.source || "dshow",
        deviceName: args.device_name || "",
        durationSec: args.duration_sec,
        bpm: args.bpm,
        bars: args.bars,
        splitStereo: args.split_stereo !== false,
        gain: args.gain,
      });
    }
    if (name === "fray_tape_split_stereo") {
      return await splitStereoAudioFileCore({
        workspaceDir: resolveWs(),
        workspacePath: args.workspace_path,
        outputDir: args.output_dir || "",
        gain: args.gain,
      });
    }
    if (name === "fray_tape_screenshot") {
      return await captureDesktopScreenshotCore({
        workspaceDir: resolveWs(),
        outputDir: args.output_dir || "takes",
        filename: args.filename || "",
        syntheticFallback: Boolean(args.synthetic_fallback),
      });
    }
    throw new Error(`Unknown fray-tape MCP tool: ${name}`);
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
          serverInfo: { name: "fray-tape-mcp", version: "9.9.0" },
        },
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: TAPE_MCP_TOOLS } };
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      if (!TAPE_MCP_TOOLS.some((t) => t.name === toolName)) {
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
  const mcp = createFrayTapeMcpHandler();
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

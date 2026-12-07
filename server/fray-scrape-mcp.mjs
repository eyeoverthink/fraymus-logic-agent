#!/usr/bin/env node
// FRAYMUS v9.9.0 — Dedicated Second MCP Server: fray-scrape-mcp (Stage Designer)
// Stdio JSON-RPC 2.0 MCP exposing background removal, real contour SVG vector tracing,
// and the tactile 1..9 layer-grid compositor.

import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import {
  previewScrapeGridCore,
  scrapeClearOrVectorCore,
  scrapeLayerGridCore,
} from "./media/frayScrapeEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export const SCRAPE_MCP_TOOLS = [
  {
    name: "fray_scrape_clear",
    title: "Remove Background (Clear Cutout PNG)",
    description: "Remove the background from a single image or filename glob (e.g. *.jpg) inside /workspace and save transparent RGBA PNG cutouts.",
    annotations: { title: "Remove Background (Clear Cutout PNG)", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        input_pattern: { type: "string", description: 'Image file, folder, or glob like "*.jpg" or "shots/*.png".' },
        output_path: { type: "string", description: 'Output file (e.g. "new.png") or output folder inside /workspace.' },
        tolerance: { type: "number", description: "Background color distance tolerance (5..120, default 28)." },
        feather_px: { type: "number", description: "Alpha feather radius in pixels (0..8, default 2)." },
        bg_color_hex: { type: "string", description: 'Optional explicit background hex color override (e.g. "#2E2E2E").' },
        engine: { type: "string", enum: ["auto", "builtin", "opencv_grabcut"] },
      },
      required: ["input_pattern"],
    },
  },
  {
    name: "fray_scrape_vectorize",
    title: "Remove Background & Trace Real Vector SVG",
    description: "Mode 1 (vector/clear bkground): strip background from image(s) or glob (*.jpg) and trace the foreground silhouette into a real scalable contour Vector .svg + transparent .png.",
    annotations: { title: "Remove Background & Trace Real Vector SVG", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        input_pattern: { type: "string", description: 'Image file, folder, or glob like "*.jpg".' },
        output_path: { type: "string", description: 'Output file (e.g. "new.png" or "logo.svg") or folder inside /workspace.' },
        tolerance: { type: "number" },
        feather_px: { type: "number" },
        bg_color_hex: { type: "string" },
        engine: { type: "string", enum: ["auto", "builtin", "opencv_grabcut"] },
      },
      required: ["input_pattern"],
    },
  },
  {
    name: "fray_scrape_layer_grid",
    title: "9-Zone Layer Grid Compositor (|1..9|)",
    description: "Mode 2 (layer): strip background from source image(s) (*.jpg) and alpha-composite them onto base_layer_path using the tactile 1..9 grid (|1,2,3| |4,5,6| |7,8,9|), returning the |X, 5, 6| ASCII lock map and exact saved coordinates.",
    annotations: { title: "9-Zone Layer Grid Compositor", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        input_pattern: { type: "string", description: 'Source foreground image(s) or glob (e.g. "*.jpg").' },
        base_layer_path: { type: "string", description: "Base background canvas image path inside /workspace." },
        output_path: { type: "string", description: 'Output composite PNG path (default "composite.png").' },
        positions: { type: "array", items: { type: "number" }, description: "Grid slot(s) 1..9 for each matched image (e.g. [4] or [4, 6])." },
        position: { type: "number", description: "Convenience single grid slot 1..9 (e.g. 4)." },
        scale: { type: "number", description: "Foreground scale fraction of canvas (0.08..1.0, default 0.42)." },
        offset_x: { type: "number", description: "Fine pixel X offset." },
        offset_y: { type: "number", description: "Fine pixel Y offset." },
        tolerance: { type: "number" },
        feather_px: { type: "number" },
        bg_color_hex: { type: "string" },
        engine: { type: "string", enum: ["auto", "builtin", "opencv_grabcut"] },
      },
      required: ["input_pattern", "base_layer_path"],
    },
  },
  {
    name: "fray_scrape_grid_preview",
    title: "Preview 1-9 Placement Grid Coordinates",
    description: "Dry-run preview of the 3x3 ASCII grid (|X, 5, 6|) and exact pixel/percentage anchor coordinates for chosen slots 1..9.",
    annotations: { title: "Preview 1-9 Placement Grid Coordinates", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        slots: { type: "array", items: { type: "number" } },
        canvas_width: { type: "number" },
        canvas_height: { type: "number" },
        scale: { type: "number" },
      },
    },
  },
];

export function createFrayScrapeMcpHandler({ workspaceDir } = {}) {
  const resolveWs = () =>
    workspaceDir ||
    process.env.FRAYMUS_WORKSPACE_DIR ||
    path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");

  async function callTool(name, args = {}) {
    if (name === "fray_scrape_grid_preview") {
      return previewScrapeGridCore({
        slots: args.slots || [4],
        canvasWidth: args.canvas_width || 1280,
        canvasHeight: args.canvas_height || 720,
        scale: args.scale,
      });
    }
    if (name === "fray_scrape_clear") {
      return await scrapeClearOrVectorCore({
        workspaceDir: resolveWs(),
        inputPattern: args.input_pattern,
        outputPath: args.output_path || "",
        vectorize: false,
        tolerance: args.tolerance,
        featherPx: args.feather_px,
        bgColorHex: args.bg_color_hex || "",
        engine: args.engine || "auto",
      });
    }
    if (name === "fray_scrape_vectorize") {
      return await scrapeClearOrVectorCore({
        workspaceDir: resolveWs(),
        inputPattern: args.input_pattern,
        outputPath: args.output_path || "",
        vectorize: true,
        tolerance: args.tolerance,
        featherPx: args.feather_px,
        bgColorHex: args.bg_color_hex || "",
        engine: args.engine || "auto",
      });
    }
    if (name === "fray_scrape_layer_grid") {
      const posArr = Array.isArray(args.positions) && args.positions.length
        ? args.positions
        : [Number(args.position || 5)];
      return await scrapeLayerGridCore({
        workspaceDir: resolveWs(),
        inputPattern: args.input_pattern,
        baseLayerPath: args.base_layer_path,
        outputPath: args.output_path || "composite.png",
        positions: posArr,
        scale: args.scale,
        offsetX: args.offset_x,
        offsetY: args.offset_y,
        tolerance: args.tolerance,
        featherPx: args.feather_px,
        bgColorHex: args.bg_color_hex || "",
        engine: args.engine || "auto",
      });
    }
    throw new Error(`Unknown fray-scrape MCP tool: ${name}`);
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
          serverInfo: { name: "fray-scrape-mcp", version: "9.9.0" },
        },
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: SCRAPE_MCP_TOOLS } };
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      if (!SCRAPE_MCP_TOOLS.some((t) => t.name === toolName)) {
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
  const mcp = createFrayScrapeMcpHandler();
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

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createAppServer } from "./index.js";
import { extractImageBackgroundCore, runFfmpegAsync, runFfmpegBinaryAsync } from "./media/index.js";
import { TOOLS } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

async function makeStudioTestImage(outPath, { bgHex = "#2E2E2E", subjectHex = "#DC2626", w = 160, h = 120 } = {}) {
  await runFfmpegAsync([
    "-y",
    "-f", "lavfi",
    "-i", `color=c=${bgHex}:s=${w}x${h}:d=0.1`,
    "-vf", `drawbox=x=${Math.round(w * 0.3)}:y=${Math.round(h * 0.25)}:w=${Math.round(w * 0.4)}:h=${Math.round(h * 0.5)}:color=${subjectHex}@1:t=fill`,
    "-frames:v", "1",
    outPath,
  ]);
}

async function readRgbaPixel(imgPath, x, y, w = 160) {
  const dec = await runFfmpegBinaryAsync(
    ["-v", "error", "-i", imgPath, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"],
    { captureStdout: true }
  );
  const o = (y * w + x) * 4;
  return [dec.stdoutBuffer[o], dec.stdoutBuffer[o + 1], dec.stdoutBuffer[o + 2], dec.stdoutBuffer[o + 3]];
}

test("v9.8.1 In-Folder Background Extractor MCP: Builtin Cutout + Clean Plate, Batch Folder, Sandbox Guards, HTTP & 33-Tool Stdio MCP", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v981-"));
  const workspaceDir = path.join(tmpDir, "ws");
  const folderDir = path.join(workspaceDir, "shots");
  fs.mkdirSync(folderDir, { recursive: true });

  const img1 = path.join(folderDir, "roadster.png");
  const img2 = path.join(folderDir, "hero.png");
  await makeStudioTestImage(img1, { bgHex: "#2E2E2E", subjectHex: "#DC2626" });
  await makeStudioTestImage(img2, { bgHex: "#00D040", subjectHex: "#1D4ED8" });

  try {
    // 1. Batch folder extraction (mode: "both", clean_plate: true) directly inside shots/
    const batch = await extractImageBackgroundCore({
      workspaceDir,
      workspacePath: "shots",
      mode: "both",
      cleanPlate: true,
    });
    assert.equal(batch.ok, true);
    assert.equal(batch.target_type, "folder");
    assert.equal(batch.processed_count, 2);
    assert.equal(batch.skipped_count, 0);
    assert.equal(batch.failed_count, 0);

    const roadster = batch.results.find((r) => r.source_path === "shots/roadster.png");
    assert.ok(roadster, "roadster result should exist");
    assert.equal(roadster.width, 160);
    assert.equal(roadster.height, 120);
    assert.equal(roadster.detected_bg_hex.toLowerCase(), "#2e2e2e");
    assert.ok(roadster.foreground_ratio > 0.15 && roadster.foreground_ratio < 0.3, `expected ~0.20 fg ratio, got ${roadster.foreground_ratio}`);

    const fgPath = path.join(workspaceDir, roadster.outputs.foreground);
    const bgPath = path.join(workspaceDir, roadster.outputs.background);
    const cleanPath = path.join(workspaceDir, roadster.outputs.background_clean_plate);
    const maskPath = path.join(workspaceDir, roadster.outputs.mask);
    assert.equal(fs.existsSync(fgPath), true);
    assert.equal(fs.existsSync(bgPath), true);
    assert.equal(fs.existsSync(cleanPath), true);
    assert.equal(fs.existsSync(maskPath), true);

    // Verify true alpha separation on corner (background) vs center (subject)
    const fgCorner = await readRgbaPixel(fgPath, 4, 4);
    const fgCenter = await readRgbaPixel(fgPath, 80, 60);
    assert.equal(fgCorner[3], 0, "Foreground cutout corner must be transparent (alpha=0)");
    assert.equal(fgCenter[3], 255, "Foreground cutout center must be opaque (alpha=255)");

    const bgCorner = await readRgbaPixel(bgPath, 4, 4);
    const bgCenter = await readRgbaPixel(bgPath, 80, 60);
    assert.equal(bgCorner[3], 255, "Extracted background corner must be opaque");
    assert.equal(bgCenter[3], 0, "Extracted background center must knock out subject (alpha=0)");

    // Verify clean-plate inpainting fills the knocked-out center with neutral gray background!
    const cleanCenter = await readRgbaPixel(cleanPath, 80, 60);
    assert.equal(cleanCenter[3], 255, "Clean plate center must be opaque");
    assert.ok(Math.abs(cleanCenter[0] - 0x2e) < 12 && Math.abs(cleanCenter[1] - 0x2e) < 12, `Clean plate should inpaint ~#2e2e2e, got ${cleanCenter}`);

    // 2. Re-running on same folder skips generated suffixes (_fg/_bg/_bg_clean/_mask) & existing outputs (no recursion!)
    const rerun = await extractImageBackgroundCore({
      workspaceDir,
      workspacePath: "shots",
      mode: "both",
      overwrite: false,
    });
    assert.equal(rerun.processed_count, 0);
    assert.equal(rerun.skipped_count, 2);

    // 3. Sandbox security guards: path traversal, absolute paths, Windows ADS
    await assert.rejects(
      () => extractImageBackgroundCore({ workspaceDir, workspacePath: "../escape" }),
      /traversal|outside/i
    );
    await assert.rejects(
      () => extractImageBackgroundCore({ workspaceDir, workspacePath: "shots/roadster.png::$DATA" }),
      /invalid filename|alternate data/i
    );

    // 4. Live HTTP route + 33-Tool Piped Stdio MCP verification
    const dbPath = path.join(tmpDir, "v981.db");
    const mediaDir = path.join(tmpDir, "media");
    const srv = createAppServer({ dbPath, mediaDir, workspaceDir, startCron: false });
    await new Promise((r) => srv.server.listen(0, "127.0.0.1", r));
    const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;

    try {
      const httpRes = await fetch(`${baseUrl}/api/media/background-extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace_path: "shots/hero.png",
          output_dir: "cutouts",
          mode: "foreground",
          overwrite: true,
        }),
      });
      assert.equal(httpRes.status, 200);
      const httpJson = await httpRes.json();
      assert.equal(httpJson.ok, true);
      assert.equal(httpJson.processed_count, 1);
      assert.equal(httpJson.results[0].outputs.foreground, "cutouts/hero_fg.png");
      assert.equal(fs.existsSync(path.join(workspaceDir, "cutouts", "hero_fg.png")), true);

      assert.equal(TOOLS.length, 36);
      const mcpInput = [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "fraymus_extract_image_background",
            arguments: {
              workspace_path: "shots",
              output_dir: "mcp_out",
              mode: "background",
              clean_plate: true,
              overwrite: true,
            },
          },
        }),
      ].join("\n") + "\n";

      const mcpRun = spawnSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
        input: mcpInput,
        encoding: "utf8",
        env: { ...process.env, FRAYMUS_DB_PATH: dbPath, FRAYMUS_WORKSPACE_DIR: workspaceDir },
        timeout: 25_000,
      });
      assert.equal(mcpRun.status, 0, mcpRun.stderr);
      const lines = mcpRun.stdout
        .trim()
        .split(/\r?\n/)
        .filter(Boolean)
        .map((l) => JSON.parse(l));
      assert.equal(lines[0].result.serverInfo.version, "10.1.1");
      assert.equal(lines[1].result.tools.length, 36);
      assert.equal(lines[2].result.isError, undefined);
      assert.equal(lines[2].result.structuredContent.ok, true);
      assert.equal(lines[2].result.structuredContent.processed_count, 2);
      assert.equal(fs.existsSync(path.join(workspaceDir, "mcp_out", "roadster_bg_clean.png")), true);
    } finally {
      srv.server.closeAllConnections?.();
      await new Promise((r) => srv.server.close(r));
      srv.db.raw.close();
    }
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
    } catch {
      // ignore Windows cleanup race
    }
  }
});

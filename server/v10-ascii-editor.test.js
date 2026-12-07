import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createAppServer } from "./index.js";
import {
  editAsciiGridSlotCore,
  evalVideoToAsciiGridCore,
  ffprobeVideoAsync,
  listAsciiLibraryCore,
  runFfmpegAsync,
  stitchAsciiBoardCore,
  verifyAsciiBoardChainCore,
} from "./media/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

async function makeSourceVideo(outPath) {
  await runFfmpegAsync([
    "-y", "-v", "error",
    "-f", "lavfi", "-i", "testsrc2=size=320x180:rate=24:duration=4.5",
    "-f", "lavfi", "-i", "sine=frequency=330:sample_rate=48000:duration=4.5",
    "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-ar", "48000", "-ac", "2",
    outPath,
  ]);
}

async function makeCardImage(outPath) {
  await runFfmpegAsync([
    "-y", "-v", "error",
    "-f", "lavfi", "-i", "color=c=#f59e0b:s=320x180:d=0.1",
    "-frames:v", "1",
    outPath,
  ]);
}

async function makeAudioLoop(outPath) {
  await runFfmpegAsync([
    "-y", "-v", "error",
    "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=0.6",
    outPath,
  ]);
}

function runMcpScript(scriptPath, requests, env) {
  const input = requests.map((r) => JSON.stringify(r)).join("\n") + "\n";
  const res = spawnSync(process.execPath, [scriptPath], {
    input,
    encoding: "utf8",
    env: { ...process.env, ...env },
    timeout: 45_000,
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  return res.stdout
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

test("v10.0.0 ascii SHA-Chained 9-Square Terminal Video Editor: Eval, Cut/Insert (Image/Audio/SHA), Rec.709 Stitch + OTIO, Tamper Detection, CLI & 5th MCP", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v10-"));
  const wsDir = path.join(tmpDir, "ws");
  fs.mkdirSync(wsDir, { recursive: true });

  const srcVideo = path.join(wsDir, "raw_take.mp4");
  const titleCard = path.join(wsDir, "title.png");
  const loopWav = path.join(wsDir, "beat.wav");
  await makeSourceVideo(srcVideo);
  await makeCardImage(titleCard);
  await makeAudioLoop(loopWav);

  try {
    // 1. Eval -> breaks source video into 9 SHA-chained squares in reusable ascii-lib
    const ev = await evalVideoToAsciiGridCore({ workspaceDir: wsDir, videoPath: "raw_take.mp4", boardId: "story1", fps: 24 });
    assert.equal(ev.ok, true);
    assert.equal(ev.slots.length, 9);
    assert.match(ev.ascii_grid, /\|1, 2, 3\|\n\|4, 5, 6\|\n\|7, 8, 9\|/);
    assert.equal(ev.chain_root.length, 64);
    assert.equal(ev.library_clip_count, 9);

    const slot1Sha = ev.slots[0].clip_sha_short;

    // 2. Cut slot 4 -> marks X in grid and updates SHA chain root
    const cut4 = await editAsciiGridSlotCore({ workspaceDir: wsDir, boardId: "story1", action: "cut", slot: 4 });
    assert.equal(cut4.ok, true);
    assert.match(cut4.ascii_grid, /\|X, 5, 6\|/);
    assert.notEqual(cut4.chain_root, ev.chain_root);

    // 3. Insert image into slot 2, audio WAV into slot 7, and reuse slot 1's banked SHA clip in slot 9
    const insImg = await editAsciiGridSlotCore({
      workspaceDir: wsDir,
      boardId: "story1",
      action: "insert",
      slot: 2,
      mediaPath: "title.png",
      durationSec: 0.6,
    });
    assert.equal(insImg.updated_slot.media_type, "image");
    assert.match(insImg.ascii_grid, /\|1, 2\*, 3\|/);

    const insAud = await editAsciiGridSlotCore({
      workspaceDir: wsDir,
      boardId: "story1",
      action: "insert",
      slot: 7,
      mediaPath: "beat.wav",
    });
    assert.equal(insAud.updated_slot.media_type, "audio");

    const insSha = await editAsciiGridSlotCore({
      workspaceDir: wsDir,
      boardId: "story1",
      action: "insert",
      slot: 9,
      clipSha: slot1Sha,
    });
    assert.equal(insSha.updated_slot.clip_sha_short, slot1Sha);

    const lib = listAsciiLibraryCore({ workspaceDir: wsDir });
    assert.equal(lib.clip_count, 11, "9 source slices + 1 image card + 1 audio card = 11 unique reusable clips (slot 9 reused slot 1 SHA)");

    // 4. Stitch clean Rec.709 + 48kHz master MP4 + matching .otio
    const stitched = await stitchAsciiBoardCore({ workspaceDir: wsDir, boardId: "story1", outputPath: "final_cut.mp4" });
    assert.equal(stitched.ok, true);
    assert.deepEqual(stitched.stitched_slots, [1, 2, 3, 5, 6, 7, 8, 9]);
    assert.deepEqual(stitched.cut_slots, [4]);
    assert.equal(fs.existsSync(path.join(wsDir, stitched.output_path)), true);
    assert.equal(fs.existsSync(path.join(wsDir, stitched.otio_path)), true);
    const otio = JSON.parse(fs.readFileSync(path.join(wsDir, stitched.otio_path), "utf8"));
    assert.equal(otio.OTIO_SCHEMA, "Timeline.1");
    assert.equal(otio.tracks.children[0].children.length, 8);

    const probeOut = await ffprobeVideoAsync(path.join(wsDir, stitched.output_path));
    const aStream = probeOut.streams.find((s) => s.codec_type === "audio");
    assert.equal(aStream?.sample_rate, "48000");

    // 5. Verify SHA chain passes cleanly, then detect tampering when a clip file is altered
    const verOk = verifyAsciiBoardChainCore({ workspaceDir: wsDir, boardId: "story1" });
    assert.equal(verOk.ok, true);
    assert.equal(verOk.chain_valid, true);

    // 6. Interactive CLI "ascii raw_take.mp4" with piped stdin (4 -> stitch -> q)
    const cliRun = spawnSync(
      process.execPath,
      [path.join(ROOT_DIR, "server", "fray-ascii-cli.mjs"), "raw_take.mp4"],
      {
        cwd: wsDir,
        input: "4\nstitch cli_cut.mp4\nq\n",
        encoding: "utf8",
        timeout: 45_000,
      }
    );
    assert.equal(cliRun.status, 0, cliRun.stderr || cliRun.stdout);
    assert.match(cliRun.stdout, /\|X, 5, 6\|/);
    assert.equal(fs.existsSync(path.join(wsDir, "cli_cut.mp4")), true);

    // 7. Dedicated 5th MCP Server: fray-ascii-mcp (5 tools) + Band #6 "my editor"
    const asciiMcp = runMcpScript(
      path.join(ROOT_DIR, "server", "fray-ascii-mcp.mjs"),
      [
        { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
        { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
        { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "ascii_list_library", arguments: {} } },
        { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "ascii_verify_chain", arguments: { board_id: "story1" } } },
      ],
      { FRAYMUS_WORKSPACE_DIR: wsDir }
    );
    assert.equal(asciiMcp[0].result.serverInfo.name, "fray-ascii-mcp");
    assert.equal(asciiMcp[0].result.serverInfo.version, "10.0.1");
    assert.equal(asciiMcp[1].result.tools.length, 5);
    assert.equal(asciiMcp[2].result.structuredContent.ok, true);
    assert.equal(asciiMcp[3].result.structuredContent.ok, true);

    // 8. HTTP routes + Band #6 ("my editor")
    const dbPath = path.join(tmpDir, "v10.db");
    const mediaDir = path.join(tmpDir, "media");
    const srv = createAppServer({ dbPath, mediaDir, workspaceDir: wsDir, startCron: false });
    await new Promise((r) => srv.server.listen(0, "127.0.0.1", r));
    const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;
    try {
      const libRes = await fetch(`${baseUrl}/api/media/ascii-editor/library`);
      assert.equal(libRes.status, 200);
      const libJson = await libRes.json();
      assert.ok(libJson.clip_count >= 11);

      const bandRes = await fetch(`${baseUrl}/api/band/tell`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ member: "my manager", request: "verify chain", args: { board_id: "story1" } }),
      });
      assert.equal(bandRes.status, 200);
      const bandJson = await bandRes.json();
      assert.equal(bandJson.member, "manager");
      assert.equal(bandJson.skill_id, "ascii_reels");
      assert.equal(bandJson.result.ok, true);

      // Reassign Drummer to be the Manager (ascii_reels) via PUT /api/band/roster!
      const assignRes = await fetch(`${baseUrl}/api/band/roster`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member: "drummer",
          skill_id: "manager",
          stage_name: "Drummer & Tour Manager",
        }),
      });
      assert.equal(assignRes.status, 200);
      const assignJson = await assignRes.json();
      assert.equal(assignJson.updated_member.id, "drummer");
      assert.equal(assignJson.updated_member.skill_id, "ascii_reels");
      assert.equal(assignJson.updated_member.stage_name, "Drummer & Tour Manager");
      assert.equal(assignJson.updated_member.customized, true);

      // Now telling "my drum player" to verify chain executes the Manager's ASCII verifier!
      const drumMgrRes = await fetch(`${baseUrl}/api/band/tell`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ member: "my drum player", request: "verify chain", args: { board_id: "story1" } }),
      });
      assert.equal(drumMgrRes.status, 200);
      const drumMgrJson = await drumMgrRes.json();
      assert.equal(drumMgrJson.member, "drummer");
      assert.equal(drumMgrJson.skill_id, "ascii_reels");
      assert.equal(drumMgrJson.result.ok, true);

      // Reset roster back to defaults
      const resetRes = await fetch(`${baseUrl}/api/band/roster`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      assert.equal(resetRes.status, 200);
      const resetJson = await resetRes.json();
      assert.equal(resetJson.members.find((m) => m.id === "drummer").skill_id, "rhythm_bpm");
    } finally {
      srv.server.closeAllConnections?.();
      await new Promise((r) => srv.server.close(r));
      srv.db.raw.close();
    }

    // Tamper check at the end so earlier verifications stay intact
    const slot5Clip = path.join(wsDir, ev.slots[4].clip_rel_path);
    fs.appendFileSync(slot5Clip, Buffer.from("TAMPER"));
    const verTampered = verifyAsciiBoardChainCore({ workspaceDir: wsDir, boardId: "story1" });
    assert.equal(verTampered.ok, false);
    assert.equal(verTampered.disk_mismatches.length, 1);
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
    } catch {
      // ignore Windows handle release race
    }
  }
});

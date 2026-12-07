#!/usr/bin/env node
// FRAYMUS v10.0.0 — "ascii" (fray-ascii) SHA-Chained 9-Square Terminal Video Editor ("no questions")
// Usage:
//   ascii clip.mp4                         (interactive 9-square eval -> cut/insert -> stitch)
//   ascii eval clip.mp4 --board myboard
//   ascii cut myboard 4
//   ascii insert myboard 4 hero.png --dur 2
//   ascii stitch myboard final.mp4
//   ascii lib
//   ascii verify myboard

import readline from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import {
  editAsciiGridSlotCore,
  evalVideoToAsciiGridCore,
  listAsciiLibraryCore,
  stitchAsciiBoardCore,
  verifyAsciiBoardChainCore,
} from "./media/asciiVideoEditor.js";

function createLinePrompter() {
  const rl = readline.createInterface({ input, output });
  const queued = [];
  const waiters = [];
  let closed = false;
  rl.on("line", (line) => {
    if (waiters.length > 0) waiters.shift()(line);
    else queued.push(line);
  });
  rl.on("close", () => {
    closed = true;
    while (waiters.length > 0) waiters.shift()("q");
  });
  return {
    ask(promptText) {
      output.write(promptText);
      if (queued.length > 0) return Promise.resolve(queued.shift());
      if (closed) return Promise.resolve("q");
      return new Promise((resolve) => waiters.push(resolve));
    },
    close() {
      rl.close();
    },
  };
}

function printHelp() {
  console.log([
    "ascii / fray-ascii (FRAYMUS v10.0.0 — SHA-Chained 9-Square Terminal Video Editor)",
    "",
    "Interactive mode (no questions):",
    "  ascii <video.mp4>",
    "    Inside session: type '4' or 'cut 4' to drop slot 4, 'insert 4 <file|sha:HASH>' to swap media,",
    "    'restore 4' to un-cut, 'lib' to list reusable SHA clips, 'stitch out.mp4' to render, 'q' to quit.",
    "",
    "Direct commands:",
    "  ascii eval <video.mp4> [--board <id>] [--json]",
    "  ascii cut <boardId> <1..9> [--json]",
    "  ascii restore <boardId> <1..9> [--json]",
    "  ascii insert <boardId> <1..9> <mediaPath|sha:HASH> [--dur <sec>] [--json]",
    "  ascii stitch <boardId> [out.mp4] [--json]",
    "  ascii lib [--json]",
    "  ascii verify <boardId> [--json]",
  ].join("\n"));
}

async function runInteractive(cwd, videoPath) {
  const ev = await evalVideoToAsciiGridCore({ workspaceDir: cwd, videoPath });
  console.log(`\nASCII Storyboard: ${ev.board_id}  (${ev.resolution} @ ${ev.fps}fps)`);
  console.log(ev.ascii_grid);
  console.log(`SHA Chain Root: ${ev.chain_root.slice(0, 24)}...  (${ev.library_clip_count} clips banked in ascii-lib)`);
  for (const s of ev.slots) {
    console.log(`  [${s.slot}] ${s.t_start_sec}s-${s.t_end_sec}s · ${(s.bytes / 1024).toFixed(1)} KB · sha:${s.clip_sha_short} (${s.media_type})`);
  }

  const prompter = createLinePrompter();
  try {
    for (;;) {
      const raw = (await prompter.ask("\nascii> ")).trim();
      if (!raw || raw === "q" || raw === "quit" || raw === "exit") break;

      try {
        if (/^[1-9]$/.test(raw)) {
          const res = await editAsciiGridSlotCore({ workspaceDir: cwd, boardId: ev.board_id, action: "cut", slot: Number(raw) });
          console.log(res.ascii_grid);
          console.log(`Cut slot ${raw} -> Chain Root: ${res.chain_root.slice(0, 24)}...`);
          continue;
        }

        const parts = raw.split(/\s+/);
        const verb = parts[0].toLowerCase();
        if (verb === "cut" && parts[1]) {
          const res = await editAsciiGridSlotCore({ workspaceDir: cwd, boardId: ev.board_id, action: "cut", slot: Number(parts[1]) });
          console.log(res.ascii_grid);
          console.log(`Cut slot ${parts[1]} -> Chain Root: ${res.chain_root.slice(0, 24)}...`);
        } else if (verb === "restore" && parts[1]) {
          const res = await editAsciiGridSlotCore({ workspaceDir: cwd, boardId: ev.board_id, action: "restore", slot: Number(parts[1]) });
          console.log(res.ascii_grid);
          console.log(`Restored slot ${parts[1]} -> Chain Root: ${res.chain_root.slice(0, 24)}...`);
        } else if ((verb === "insert" || verb === "swap") && parts[1] && parts[2]) {
          const isSha = /^sha:/i.test(parts[2]);
          const res = await editAsciiGridSlotCore({
            workspaceDir: cwd,
            boardId: ev.board_id,
            action: "insert",
            slot: Number(parts[1]),
            clipSha: isSha ? parts[2] : "",
            mediaPath: isSha ? "" : parts[2],
            durationSec: parts[3] ? Number(parts[3]) : 0,
          });
          console.log(res.ascii_grid);
          console.log(`Inserted into slot ${parts[1]} (${res.updated_slot.media_type} · sha:${res.updated_slot.clip_sha_short}) -> Chain Root: ${res.chain_root.slice(0, 24)}...`);
        } else if (verb === "lib") {
          const lib = listAsciiLibraryCore({ workspaceDir: cwd });
          console.log(`Library (${lib.clip_count} reusable clips):`);
          for (const c of lib.clips) {
            console.log(`  sha:${c.clip_sha_short} · ${c.media_type} · ${c.duration_sec}s · ${c.source_name}`);
          }
        } else if (verb === "stitch" || verb === "save") {
          const outFile = parts[1] || `${ev.board_id}_cut.mp4`;
          const res = await stitchAsciiBoardCore({ workspaceDir: cwd, boardId: ev.board_id, outputPath: outFile });
          console.log(res.ascii_grid);
          console.log(`Stitched -> ${res.output_path} (${res.duration_sec}s, ${res.resolution} Rec.709 48kHz)`);
          console.log(`OTIO     -> ${res.otio_path}`);
          console.log(`SHA Root -> ${res.chain_root}`);
        } else {
          console.log("Commands: <1..9> | cut <1..9> | restore <1..9> | insert <1..9> <file|sha:HASH> [sec] | lib | stitch [out.mp4] | q");
        }
      } catch (cmdErr) {
        console.log(`[ascii] ${cmdErr?.message || cmdErr}`);
      }
    }
  } finally {
    prompter.close();
  }
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("-h") || argv.includes("--help")) {
    printHelp();
    return;
  }
  const cwd = process.cwd();
  const asJson = argv.includes("--json");
  const cmd = argv[0].toLowerCase();

  if (cmd === "lib") {
    const res = listAsciiLibraryCore({ workspaceDir: cwd });
    console.log(JSON.stringify(res, null, 2));
    return;
  }
  if (cmd === "eval") {
    const bIdx = argv.indexOf("--board");
    const res = await evalVideoToAsciiGridCore({
      workspaceDir: cwd,
      videoPath: argv[1],
      boardId: bIdx >= 0 ? argv[bIdx + 1] : "",
    });
    console.log(asJson ? JSON.stringify(res, null, 2) : `${res.ascii_grid}\nBoard: ${res.board_id} · Chain: ${res.chain_root}`);
    return;
  }
  if (cmd === "cut" || cmd === "restore") {
    const res = await editAsciiGridSlotCore({ workspaceDir: cwd, boardId: argv[1], action: cmd, slot: Number(argv[2]) });
    console.log(asJson ? JSON.stringify(res, null, 2) : `${res.ascii_grid}\nChain: ${res.chain_root}`);
    return;
  }
  if (cmd === "insert" || cmd === "swap") {
    const durIdx = argv.indexOf("--dur");
    const target = argv[3] || "";
    const isSha = /^sha:/i.test(target);
    const res = await editAsciiGridSlotCore({
      workspaceDir: cwd,
      boardId: argv[1],
      action: "insert",
      slot: Number(argv[2]),
      clipSha: isSha ? target : "",
      mediaPath: isSha ? "" : target,
      durationSec: durIdx >= 0 ? Number(argv[durIdx + 1]) : 0,
    });
    console.log(asJson ? JSON.stringify(res, null, 2) : `${res.ascii_grid}\nChain: ${res.chain_root}`);
    return;
  }
  if (cmd === "stitch") {
    const res = await stitchAsciiBoardCore({ workspaceDir: cwd, boardId: argv[1], outputPath: argv[2] || "ascii_cut.mp4" });
    console.log(asJson ? JSON.stringify(res, null, 2) : `${res.ascii_grid}\nSaved: ${res.output_path} (${res.duration_sec}s) · OTIO: ${res.otio_path}`);
    return;
  }
  if (cmd === "verify") {
    const res = verifyAsciiBoardChainCore({ workspaceDir: cwd, boardId: argv[1] });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  // Default: "ascii clip.mp4" launches straight into interactive 9-square mode!
  await runInteractive(cwd, argv[0]);
}

main().catch((err) => {
  console.error(`[ascii] ${err?.message || err}`);
  process.exit(1);
});

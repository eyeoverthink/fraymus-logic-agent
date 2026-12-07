#!/usr/bin/env node
// FRAYMUS v9.9.0 — fray-scrape Interactive Terminal CLI (Stage Designer)
// Usage:
//   fray-scrape *.jpg ./new.png
//   fray-scrape hero.jpg ./new.png --mode 1 --vector
//   fray-scrape *.jpg ./new.png --mode 2 --layer ./bg.png --pos 4 --scale 0.45

import path from "node:path";
import readline from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import {
  expandWorkspaceGlobs,
  renderAsciiGrid,
  scrapeClearOrVectorCore,
  scrapeLayerGridCore,
} from "./media/frayScrapeEngine.js";

function parseArgs(argv) {
  const flags = {
    mode: "",
    layer: "",
    pos: "",
    scale: 0.42,
    tolerance: 28,
    feather: 2,
    bgColor: "",
    vector: true,
    json: false,
    help: false,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "-h" || a === "--help") flags.help = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--no-vector") flags.vector = false;
    else if (a === "--vector") flags.vector = true;
    else if (a === "--mode" && argv[i + 1]) flags.mode = argv[++i];
    else if ((a === "--layer" || a === "--base") && argv[i + 1]) flags.layer = argv[++i];
    else if ((a === "--pos" || a === "--position") && argv[i + 1]) flags.pos = argv[++i];
    else if (a === "--scale" && argv[i + 1]) flags.scale = Number(argv[++i]) || 0.42;
    else if (a === "--tolerance" && argv[i + 1]) flags.tolerance = Number(argv[++i]) || 28;
    else if (a === "--feather" && argv[i + 1]) flags.feather = Number(argv[++i]) || 2;
    else if (a === "--bg-color" && argv[i + 1]) flags.bgColor = argv[++i];
    else if (!a.startsWith("-")) positional.push(a);
  }
  return { flags, positional };
}

function printHelp() {
  console.log([
    "fray-scrape (FRAYMUS Stage Designer v9.9.0)",
    "Remove backgrounds, trace real Vector SVGs, or composite onto layers with the 1-9 Grid.",
    "",
    "Usage:",
    "  fray-scrape <input-or-glob> [output.png] [options]",
    "",
    "Examples:",
    "  fray-scrape *.jpg ./new.png",
    "  fray-scrape hero.jpg ./cutout.png --mode 1 --vector",
    "  fray-scrape *.jpg ./scene.png --mode 2 --layer ./studio-bg.png --pos 4",
    "",
    "Options:",
    "  --mode <1|2>         1 = vector/clear bkground, 2 = layer grid compositor",
    "  --layer <path>       Base layer image path (for mode 2)",
    "  --pos <1..9[,...]>   Grid slot(s) 1..9 (e.g. 4 or 4,6)",
    "  --scale <0.08..1.0>  Foreground layer scale ratio (default 0.42)",
    "  --tolerance <5..120> Background color tolerance (default 28)",
    "  --bg-color <#HEX>    Explicit background color override",
    "  --no-vector          Skip SVG vector tracing in mode 1",
    "  --json               Print structured JSON output",
  ].join("\n"));
}

async function main() {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  if (flags.help || positional.length === 0) {
    printHelp();
    process.exit(flags.help ? 0 : 1);
  }

  const cwd = process.cwd();
  const inputPattern = positional[0];
  const outputPath = positional[1] || "new.png";

  const matched = expandWorkspaceGlobs(cwd, inputPattern);
  if (matched.files.length === 0) {
    console.error(`No matching images found for "${inputPattern}" in ${cwd}`);
    process.exit(1);
  }

  let mode = String(flags.mode || "").trim();
  let layerPath = String(flags.layer || "").trim();
  let positions = flags.pos
    ? String(flags.pos)
        .split(",")
        .map((n) => Number(n.trim()))
        .filter((n) => n >= 1 && n <= 9)
    : [];

  let prompter = null;
  const needPrompt = !mode || (mode === "2" && (!layerPath || positions.length === 0));
  if (needPrompt) {
    const rl = readline.createInterface({ input, output });
    const queuedLines = [];
    const waiters = [];
    let closed = false;
    rl.on("line", (line) => {
      if (waiters.length > 0) waiters.shift()(line);
      else queuedLines.push(line);
    });
    rl.on("close", () => {
      closed = true;
      while (waiters.length > 0) waiters.shift()("");
    });
    prompter = {
      ask(questionText) {
        output.write(questionText);
        if (queuedLines.length > 0) return Promise.resolve(queuedLines.shift());
        if (closed) return Promise.resolve("");
        return new Promise((resolve) => waiters.push(resolve));
      },
      close() {
        rl.close();
      },
    };
  }

  try {
    if (!flags.json) {
      console.log(`Matched ${matched.files.length} image(s): ${matched.files.map((f) => f.relPath).join(", ")}`);
    }

    if (!mode) {
      const ans = (await prompter.ask("[1, 2] : 1 = vector/clear bkground  2 = layer : ")).trim();
      mode = ans === "2" ? "2" : "1";
    }

    if (mode === "1") {
      const res = await scrapeClearOrVectorCore({
        workspaceDir: cwd,
        inputPattern,
        outputPath,
        vectorize: flags.vector,
        tolerance: flags.tolerance,
        featherPx: flags.feather,
        bgColorHex: flags.bgColor,
      });
      if (flags.json) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        for (const r of res.results) {
          console.log(`Saved clear cutout : ${r.png_path}${r.svg_path ? `  |  vector SVG : ${r.svg_path} (${r.vector?.path_count || 0} paths)` : ""}`);
        }
      }
      return;
    }

    if (!layerPath) {
      layerPath = (await prompter.ask("enter file name and location and press < ENTER >: ")).trim();
    }

    if (positions.length === 0) {
      const occupied = [];
      for (let i = 0; i < matched.files.length; i += 1) {
        const fname = path.basename(matched.files[i].relPath);
        console.log(`please select layer ${i + 1}'s image location (${fname}):`);
        console.log(renderAsciiGrid(occupied));
        const rawSlot = (await prompter.ask("user: ")).trim();
        const slot = Math.max(1, Math.min(9, Number.parseInt(rawSlot, 10) || 5));
        positions.push(slot);
        occupied.push(slot);
      }
    }

    const res = await scrapeLayerGridCore({
      workspaceDir: cwd,
      inputPattern,
      baseLayerPath: layerPath,
      outputPath,
      positions,
      scale: flags.scale,
      tolerance: flags.tolerance,
      featherPx: flags.feather,
      bgColorHex: flags.bgColor,
    });

    if (flags.json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      const gridLines = res.ascii_grid.split("\n");
      const lastSummary = res.summary_lines[res.summary_lines.length - 1] || "";
      console.log("");
      console.log(gridLines[0]);
      console.log(gridLines[1]);
      console.log(`${gridLines[2]} = ${lastSummary}`);
      console.log(`Saved composite -> ${res.output_path} (${res.canvas_size[0]}x${res.canvas_size[1]})`);
    }
  } finally {
    if (prompter) prompter.close();
  }
}

main().catch((err) => {
  console.error(`[fray-scrape] ${err?.message || err}`);
  process.exit(1);
});

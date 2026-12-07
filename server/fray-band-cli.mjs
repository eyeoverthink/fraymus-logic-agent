#!/usr/bin/env node
// FRAYMUS v9.9.0 — fray-band CLI ("The Band" Human-First Agent & MCP Suite)
// Usage:
//   fray-band roster
//   fray-band ask "drummer" "lock 110 bpm"
//   fray-band ask "stage designer" "preview grid" --pos 4
//   fray-band jam --bpm 110 --bars 1

import { getBandRosterCore, runBandJamCore, tellBandMemberCore } from "./media/bandRoster.js";

async function main() {
  const argv = process.argv.slice(2);
  const cmd = (argv[0] || "roster").toLowerCase();
  const cwd = process.cwd();
  const asJson = argv.includes("--json");

  if (cmd === "roster" || cmd === "list" || cmd === "-h" || cmd === "--help") {
    const roster = getBandRosterCore();
    if (asJson) {
      console.log(JSON.stringify(roster, null, 2));
      return;
    }
    console.log("FRAYMUS — The Band (v9.9.0)");
    console.log("Talk to your tools like musicians, not MCP schemas:\n");
    for (const m of roster.members) {
      console.log(`  * ${m.stage_name}  [${m.cli} / ${m.mcp_server}]`);
      console.log(`    Role: ${m.instrument}`);
      console.log(`    Try : "${m.say_things_like[0]}"\n`);
    }
    return;
  }

  if (cmd === "jam") {
    const bpmIdx = argv.indexOf("--bpm");
    const barsIdx = argv.indexOf("--bars");
    const bpm = bpmIdx >= 0 ? Number(argv[bpmIdx + 1]) || 110 : 110;
    const bars = barsIdx >= 0 ? Number(argv[barsIdx + 1]) || 1 : 1;
    const res = await runBandJamCore({ workspaceDir: cwd, bpm, bars, source: "test_tone", syntheticScreenshot: true });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === "ask" || cmd === "tell") {
    const member = argv[1] || "producer";
    const request = argv[2] || "";
    const res = await tellBandMemberCore({ workspaceDir: cwd, member, request });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  const res = await tellBandMemberCore({ workspaceDir: cwd, member: cmd, request: argv.slice(1).join(" ") });
  console.log(JSON.stringify(res, null, 2));
}

main().catch((err) => {
  console.error(`[fray-band] ${err?.message || err}`);
  process.exit(1);
});

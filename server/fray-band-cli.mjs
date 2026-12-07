#!/usr/bin/env node
// FRAYMUS v10.0.1 — fray-band CLI ("The Band" Customizable 6-Piece Agent & MCP Suite)
// Usage:
//   fray-band roster
//   fray-band assign drummer manager           (make your Drummer run the Band Manager's ASCII reels!)
//   fray-band swap drummer manager             (swap roles between any two band members)
//   fray-band reset                            (restore default band assignments)
//   fray-band ask "drummer" "lock 110 bpm"
//   fray-band jam --bpm 110 --bars 1

import { assignBandRoleCore, getBandRosterCore, runBandJamCore, tellBandMemberCore } from "./media/bandRoster.js";

async function main() {
  const argv = process.argv.slice(2);
  const cmd = (argv[0] || "roster").toLowerCase();
  const cwd = process.cwd();
  const asJson = argv.includes("--json");

  if (cmd === "roster" || cmd === "list" || cmd === "-h" || cmd === "--help") {
    const roster = getBandRosterCore({ workspaceDir: cwd });
    if (asJson) {
      console.log(JSON.stringify(roster, null, 2));
      return;
    }
    console.log("FRAYMUS — The Band (v10.1.0)");
    console.log("Talk to your tools like bandmates — and reassign any member's job with `fray-band assign <member> <skill>`:\n");
    for (const m of roster.members) {
      console.log(`  * ${m.stage_name}  [skill: ${m.skill_id} · ${m.cli} / ${m.mcp_server}]${m.customized ? " (CUSTOM)" : ""}`);
      console.log(`    Role: ${m.instrument}`);
      console.log(`    Try : "${m.say_things_like[0]}"\n`);
    }
    return;
  }

  if (cmd === "assign") {
    const member = argv[1] || "";
    const skillId = argv[2] || "";
    const nameIdx = argv.indexOf("--name");
    const stageName = nameIdx >= 0 ? argv[nameIdx + 1] : "";
    const res = assignBandRoleCore({ workspaceDir: cwd, member, skillId, stageName });
    if (asJson) console.log(JSON.stringify(res, null, 2));
    else console.log(`Updated ${res.updated_member.stage_name} (${res.updated_member.id}) -> skill: ${res.updated_member.skill_id} [${res.updated_member.instrument}]`);
    return;
  }

  if (cmd === "swap") {
    const res = assignBandRoleCore({ workspaceDir: cwd, member: argv[1] || "", swapWith: argv[2] || "" });
    if (asJson) console.log(JSON.stringify(res, null, 2));
    else console.log(`Swapped roles between ${argv[1]} and ${argv[2]} -> saved to band-roster.json`);
    return;
  }

  if (cmd === "reset") {
    const res = assignBandRoleCore({ workspaceDir: cwd, reset: true });
    if (asJson) console.log(JSON.stringify(res, null, 2));
    else console.log("Reset Band roster back to default roles.");
    return;
  }

  if (cmd === "jam") {
    const bpmIdx = argv.indexOf("--bpm");
    const barsIdx = argv.indexOf("--bars");
    const bpm = bpmIdx >= 0 ? Number(argv[bpmIdx + 1]) || 110 : 110;
    const bars = barsIdx >= 0 ? Number(argv[barsIdx + 1]) || 1 : 1;
    const res = await runBandJamCore({ workspaceDir: cwd, bpm, bars, source: "test_tone", syntheticScreenshot: true });
    if (asJson) console.log(JSON.stringify(res, null, 2));
    else console.log(`Band Jam "${res.title}" complete (${bpm} BPM, ${bars} bar) -> audio: ${res.band_cues.sound_engineer.audio.outputs.stereo_wav}`);
    return;
  }

  if (cmd === "ask" || cmd === "tell") {
    const member = argv[1] || "producer";
    const request = argv[2] || "";
    const posIdx = argv.indexOf("--pos");
    const extraArgs = posIdx >= 0 ? { position: Number(argv[posIdx + 1]) || 4 } : {};
    const res = await tellBandMemberCore({ workspaceDir: cwd, member, request, args: extraArgs });
    if (asJson) console.log(JSON.stringify(res, null, 2));
    else console.log(`[${res.stage_name} · ${res.skill_id} -> ${res.action}] OK`);
    return;
  }

  const res = await tellBandMemberCore({ workspaceDir: cwd, member: cmd, request: argv.slice(1).join(" ") });
  console.log(asJson ? JSON.stringify(res, null, 2) : `[${res.stage_name} · ${res.skill_id} -> ${res.action}] OK`);
}

main().catch((err) => {
  console.error(`[fray-band] ${err?.message || err}`);
  process.exit(1);
});

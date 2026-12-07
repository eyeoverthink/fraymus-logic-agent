import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createAppServer } from "./index.js";
import { compileCartoonShowBibleCore } from "./media/cartoonSkillBible.js";
import { TOOLS } from "./sva-mcp.mjs";

test("v9.7.0 5-Skill Cartoon Show Pipeline: Live .agents/skills, 10-Stage 6-Block Compiler, Async FFmpeg & 31-Tool MCP", async () => {
  // 1. Verify all 5 live cartoon skills + visual-style.md reference exist on disk
  const expectedSkillPaths = [
    ".agents/skills/cartoon-master-style/SKILL.md",
    ".agents/skills/cartoon-master-style/references/visual-style.md",
    ".agents/skills/cartoon-character-sheet/SKILL.md",
    ".agents/skills/cartoon-location-plate/SKILL.md",
    ".agents/skills/cartoon-prop-sheet/SKILL.md",
    ".agents/skills/cartoon-animation-prompt/SKILL.md",
  ];
  for (const rel of expectedSkillPaths) {
    const abs = path.resolve(rel);
    assert.ok(fs.existsSync(abs), `Missing live skill file: ${rel}`);
    const content = fs.readFileSync(abs, "utf8");
    assert.ok(content.length > 200, `Skill file ${rel} should contain full instructions`);
  }
  const styleRef = fs.readFileSync(path.resolve(".agents/skills/cartoon-master-style/references/visual-style.md"), "utf8");
  assert.ok(styleRef.includes("## STYLE") && styleRef.includes("## FINISH"));

  // 2. Verify 10-Stage 6-Block Prompt Compiler (photo vs text_only, 3-view human, 4-view robot rear, 2-view prop, 4-ref scene, Part 1 -> Part 2)
  const photoPack = compileCartoonShowBibleCore({
    preset_id: "adult-sitcom-2d",
    show_title: "Cold Storage",
    location_name: "Suburban Attic Storage Room",
    location_mode: "photo",
    doorway_height_m: 2.0,
    prop_name: "Open Cardboard Box of Computer Wires",
    forbidden_prop: "laptop",
  });
  assert.equal(photoPack.skills.length, 5);
  assert.equal(Object.keys(photoPack.prompts).length, 10);
  assert.ok(photoPack.prompts.human_character_sheet.includes("Front, three-quarter and side views"));
  assert.ok(photoPack.prompts.human_character_sheet.includes("Ignore photo lighting"));
  assert.ok(photoPack.prompts.robot_character_sheet.includes("REAR views (4 views)"));
  assert.ok(photoPack.prompts.robot_character_sheet.includes("Ignore 3D rendering, rust, grime"));
  assert.ok(photoPack.prompts.empty_location_plate.includes("@image1"));
  assert.ok(photoPack.prompts.empty_location_plate.includes("Layout only"));
  assert.ok(photoPack.prompts.prop_sheet.includes("Front view and three-quarter view"));
  assert.ok(photoPack.prompts.prop_sheet.includes("No laptop"));
  assert.ok(photoPack.prompts.scene_compositor.includes("@image4"));
  assert.ok(photoPack.prompts.scene_compositor.includes("2.0 m adult doorway"));
  assert.ok(photoPack.prompts.animation_part1.includes("@audio1") && photoPack.prompts.animation_part1.includes("@audio2"));
  assert.ok(photoPack.prompts.animation_part2.includes("close-up extracted from Part 1"));
  assert.ok(photoPack.prompts.animation_part2.includes("silence hold"));
  assert.equal(photoPack.generation_settings.sheets_and_stills.aspect_ratio, "16:9");
  assert.equal(photoPack.generation_settings.video_clips.draft_resolution, "480p");

  const textOnlyPack = compileCartoonShowBibleCore({
    location_name: "Family Living Room with Orange Couch",
    location_mode: "text_only",
    character_has_photo: false,
    prop_has_photo: false,
  });
  assert.ok(textOnlyPack.prompts.empty_location_plate.includes("text-only set design"));
  assert.ok(textOnlyPack.prompts.human_character_sheet.includes("text-only brief"));
  assert.ok(textOnlyPack.prompts.prop_sheet.includes("text-only prop brief"));

  // 3. Verify zero synchronous subprocess calls remain in server/media/cartoonSkillBible.js
  const src = fs.readFileSync(path.resolve("server/media/cartoonSkillBible.js"), "utf8");
  assert.ok(!/\bexecFileSync\b/.test(src), "No execFileSync allowed in cartoonSkillBible.js");
  assert.ok(!/\bffprobeVideo\s*\(/.test(src), "No sync ffprobeVideo() allowed in cartoonSkillBible.js");
  assert.ok(!/\bmeasureEbuR128\s*\(/.test(src), "No sync measureEbuR128() allowed in cartoonSkillBible.js");

  // 4. Live HTTP compile + non-blocking /api/health during offline episode production + 31-Tool Stdio MCP
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-v97-"));
  const dbPath = path.join(tmpDir, "v97.db");
  const mediaDir = path.join(tmpDir, "media");
  const srv = createAppServer({ dbPath, mediaDir, workspaceDir: path.join(tmpDir, "ws"), startCron: false });
  await new Promise((r) => srv.server.listen(0, "127.0.0.1", r));
  const baseUrl = `http://127.0.0.1:${srv.server.address().port}`;

  try {
    const compRes = await fetch(`${baseUrl}/api/media/cartoon-bible/compile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ show_title: "Cold Storage v9.7", location_mode: "text_only" }),
    });
    assert.equal(compRes.status, 200);
    const comp = await compRes.json();
    assert.equal(Object.keys(comp.bible.prompts).length, 10);

    // Non-blocking /api/health while async cartoon FFmpeg render runs
    const prodPromise = fetch(`${baseUrl}/api/media/cartoon-bible/produce`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ show_title: "Async Non-Blocking Test", offline_only: true }),
    });
    await new Promise((r) => setTimeout(r, 80));
    const t0 = performance.now();
    const hRes = await fetch(`${baseUrl}/api/health`);
    const healthMs = performance.now() - t0;
    assert.equal(hRes.status, 200);
    const hJson = await hRes.json();
    assert.equal(hJson.version, "10.1.1");
    assert.equal(hJson.mcp_tools, 36);
    assert.ok(healthMs < 200, `/api/health must stay responsive during async cartoon render (${healthMs.toFixed(1)}ms)`);

    const prodRes = await prodPromise;
    assert.equal(prodRes.status, 201);
    const prodJson = await prodRes.json();
    assert.equal(prodJson.run.skills_count, 5);
    assert.ok(prodJson.run.zip_url.endsWith(".zip"));

    // 5. Piped Stdio 31-Tool MCP verification
    assert.equal(TOOLS.length, 36);
    const mcpIn =
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "fraymus_compile_cartoon_show_bible",
            arguments: { show_title: "MCP Cold Storage", location_mode: "text_only" },
          },
        }),
      ].join("\n") + "\n";

    const mcpRun = spawnSync(process.execPath, [path.resolve("server/sva-mcp.mjs")], {
      input: mcpIn,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: dbPath },
      timeout: 15_000,
    });
    assert.equal(mcpRun.status, 0, mcpRun.stderr);
    const lines = mcpRun.stdout
      .trim()
      .split(/\r?\n/)
      .map((l) => JSON.parse(l));
    assert.equal(lines[0].result.serverInfo.version, "10.1.1");
    assert.equal(lines[1].result.tools.length, 36);
    const out = lines[2].result.structuredContent;
    assert.equal(out.show_title, "MCP Cold Storage");
    assert.equal(Object.keys(out.prompts).length, 10);
    assert.ok(out.prompts.animation_part2.includes("close-up extracted from Part 1"));
  } finally {
    srv.server.closeAllConnections?.();
    await new Promise((r) => srv.server.close(r));
    srv.db.raw.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
    } catch {
      /* ignore transient Windows cleanup lock */
    }
  }
});

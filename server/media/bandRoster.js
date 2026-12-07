// FRAYMUS v10.0.1 — "The Band" Human-First Customizable MCP & Agent Persona Suite
// Most people know music, not code or MCP schemas.
// Tell "my Drummer", "my Sound Engineer", "my Stage Designer", "my Vocalist", "my Manager", or "my Producer" what to do —
// AND let any user reassign what each band member does (e.g. make the Drummer also be the Manager!), persisted in band-roster.json.

import fs from "node:fs";
import path from "node:path";
import {
  editAsciiGridSlotCore,
  evalVideoToAsciiGridCore,
  listAsciiLibraryCore,
  stitchAsciiBoardCore,
  verifyAsciiBoardChainCore,
} from "./asciiVideoEditor.js";
import { compileCartoonShowBibleCore } from "./cartoonSkillBible.js";
import { compileConvergingCinemaScriptCore } from "./cinemaSequencer.js";
import { previewScrapeGridCore, scrapeClearOrVectorCore, scrapeLayerGridCore } from "./frayScrapeEngine.js";
import {
  captureDesktopScreenshotCore,
  listAudioCaptureDevicesCore,
  recordAudioLoopCore,
  splitStereoAudioFileCore,
} from "./frayTapeEngine.js";
import { compileTrailerSequenceCore } from "./trailerArchitect.js";

export const BAND_SKILLS = {
  audio_tape: {
    id: "audio_tape",
    label: "Tape Console, Lazy WASM Stereo Split & Screenshot Trigger",
    mcp_server: "fray-tape-mcp",
    cli: "fray-tape",
    aliases: ["audio_tape", "tape", "audio", "recorder", "loopback", "sound_engineer"],
  },
  stage_visuals: {
    id: "stage_visuals",
    label: "Background Cutouts, Vector SVG & 1-9 Layer Grid",
    mcp_server: "fray-scrape-mcp",
    cli: "fray-scrape",
    aliases: ["stage_visuals", "visuals", "scrape", "cutout", "vector", "stage_designer"],
  },
  rhythm_bpm: {
    id: "rhythm_bpm",
    label: "BPM Beat-Grid, Accelerating Cut Cadence & Timing Lock",
    mcp_server: "fraymus-sva-mcp",
    cli: "fray-band",
    aliases: ["rhythm_bpm", "rhythm", "bpm", "tempo", "beat", "drummer"],
  },
  lyrics_voice: {
    id: "lyrics_voice",
    label: "Suno Lyrics, Dialogue Scripts & Cartoon Show Bibles",
    mcp_server: "fraymus-sva-mcp",
    cli: "fray-band",
    aliases: ["lyrics_voice", "lyrics", "voice", "scripts", "vocalist"],
  },
  ascii_reels: {
    id: "ascii_reels",
    label: "SHA-Chained 9-Square Storyboard, Reusable Clip Library & Rec.709 Stitcher",
    mcp_server: "fray-ascii-mcp",
    cli: "ascii",
    aliases: ["ascii_reels", "ascii", "reels", "storyboard", "manager", "band manager", "editor"],
  },
  bandleader_jam: {
    id: "bandleader_jam",
    label: "Full-Band Cueing & Multi-Member Session Jams",
    mcp_server: "fray-band-mcp",
    cli: "fray-band",
    aliases: ["bandleader_jam", "jam", "bandleader", "producer"],
  },
};

export const DEFAULT_BAND_ROSTER = [
  {
    id: "sound_engineer",
    stage_name: "Sound Engineer",
    skill_id: "audio_tape",
    instrument: BAND_SKILLS.audio_tape.label,
    mcp_server: BAND_SKILLS.audio_tape.mcp_server,
    cli: BAND_SKILLS.audio_tape.cli,
    aliases: ["sound engineer", "sound", "mixer", "tape", "tape op", "audio", "recorder", "loopback"],
    say_things_like: [
      "Record a 2-bar loop at 110 BPM and split L/R channels",
      "List my sound card audio inputs",
      "Split takes/jam_stereo.wav into Left and Right stems",
      "Snap a screenshot right now",
    ],
  },
  {
    id: "stage_designer",
    stage_name: "Stage Designer (Lead Visualist)",
    skill_id: "stage_visuals",
    instrument: BAND_SKILLS.stage_visuals.label,
    mcp_server: BAND_SKILLS.stage_visuals.mcp_server,
    cli: BAND_SKILLS.stage_visuals.cli,
    aliases: ["stage designer", "stage", "visualist", "guitarist", "lead guitarist", "guitar", "scrape", "cutout", "vector", "layer", "designer"],
    say_things_like: [
      "Clear the background on *.jpg and trace vector SVGs",
      "Layer hero.jpg onto studio-bg.png at grid position 4",
      "Preview grid slot 4 on a 1920x1080 canvas",
    ],
  },
  {
    id: "drummer",
    stage_name: "Drummer (Timekeeper)",
    skill_id: "rhythm_bpm",
    instrument: BAND_SKILLS.rhythm_bpm.label,
    mcp_server: BAND_SKILLS.rhythm_bpm.mcp_server,
    cli: BAND_SKILLS.rhythm_bpm.cli,
    aliases: ["drummer", "drum player", "drums", "percussion", "timekeeper", "bpm", "tempo", "rhythm", "beat"],
    say_things_like: [
      "Lock a 120-second Signal converging cut cadence",
      "Compute bar timings at 110 BPM",
      "Compile a 110 BPM trailer rhythm blueprint",
    ],
  },
  {
    id: "vocalist",
    stage_name: "Vocalist (Frontman)",
    skill_id: "lyrics_voice",
    instrument: BAND_SKILLS.lyrics_voice.label,
    mcp_server: BAND_SKILLS.lyrics_voice.mcp_server,
    cli: BAND_SKILLS.lyrics_voice.cli,
    aliases: ["vocalist", "singer", "frontman", "voice", "lyrics", "script", "writer", "cartoon"],
    say_things_like: [
      "Write Suno synthwave trailer lyrics for Vice Horizon",
      "Compile a 5-skill cartoon episode bible",
    ],
  },
  {
    id: "manager",
    stage_name: "Band Manager (ASCII Reels & Library)",
    skill_id: "ascii_reels",
    instrument: BAND_SKILLS.ascii_reels.label,
    mcp_server: BAND_SKILLS.ascii_reels.mcp_server,
    cli: BAND_SKILLS.ascii_reels.cli,
    aliases: ["band manager", "manager", "tour manager", "ascii", "storyboard", "reels", "stitch", "cut", "film editor", "editor"],
    say_things_like: [
      "Eval clip.mp4 into 9 SHA-chained squares",
      "Cut slot 4 and insert hero.png into slot 4",
      "Stitch my storyboard into a clean Rec.709 MP4 + OTIO",
    ],
  },
  {
    id: "producer",
    stage_name: "Producer (Bandleader)",
    skill_id: "bandleader_jam",
    instrument: BAND_SKILLS.bandleader_jam.label,
    mcp_server: BAND_SKILLS.bandleader_jam.mcp_server,
    cli: BAND_SKILLS.bandleader_jam.cli,
    aliases: ["producer", "bandleader", "director", "band", "everyone", "all", "jam"],
    say_things_like: [
      "Cue the whole band: lock 110 BPM, record 1 bar + screenshot, and strip its background into a vector SVG!",
    ],
  },
];

// Backward-compatible export
export const BAND_ROSTER = DEFAULT_BAND_ROSTER;

function getRosterConfigPath(workspaceDir) {
  if (!workspaceDir) return "";
  return path.join(path.resolve(workspaceDir), "band-roster.json");
}

function hydrateMember(baseMember, override = null) {
  const skillId = override?.skill_id && BAND_SKILLS[override.skill_id] ? override.skill_id : baseMember.skill_id;
  const skill = BAND_SKILLS[skillId] || BAND_SKILLS.bandleader_jam;
  const extraAliases = Array.isArray(override?.extra_aliases) ? override.extra_aliases.filter(Boolean) : [];
  const customAliases = Array.isArray(override?.aliases) && override.aliases.length ? override.aliases : null;
  return {
    ...baseMember,
    stage_name: override?.stage_name ? String(override.stage_name).trim() : baseMember.stage_name,
    skill_id: skill.id,
    instrument: override?.instrument ? String(override.instrument).trim() : skill.label,
    mcp_server: skill.mcp_server,
    cli: skill.cli,
    aliases: customAliases || [...new Set([...baseMember.aliases, ...extraAliases])],
    customized: Boolean(override && (override.skill_id !== baseMember.skill_id || override.stage_name || extraAliases.length)),
  };
}

export function loadEffectiveBandRoster(workspaceDir = "") {
  const cfgPath = getRosterConfigPath(workspaceDir);
  let overrides = {};
  if (cfgPath && fs.existsSync(cfgPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      if (parsed?.overrides && typeof parsed.overrides === "object") overrides = parsed.overrides;
    } catch {
      overrides = {};
    }
  }
  return DEFAULT_BAND_ROSTER.map((m) => hydrateMember(m, overrides[m.id] || null));
}

export function resolveSkillId(skillOrRole = "", roster = DEFAULT_BAND_ROSTER) {
  const q = String(skillOrRole || "").trim().toLowerCase();
  if (!q) return "";
  if (BAND_SKILLS[q]) return q;
  for (const sk of Object.values(BAND_SKILLS)) {
    if (sk.aliases.some((a) => a === q)) return sk.id;
  }
  const matchedMember = resolveBandMember(q, roster);
  if (matchedMember && (matchedMember.id === q || matchedMember.aliases.some((a) => new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(q)))) {
    return matchedMember.skill_id;
  }
  return "";
}

export function resolveBandMember(
  query = "",
  roster = DEFAULT_BAND_ROSTER,
  { fallbackToProducer = false } = {}
) {
  const q = String(query || "").trim().toLowerCase();
  const producer = roster.find((m) => m.id === "producer") || roster[roster.length - 1];
  if (!q) return fallbackToProducer ? producer : null;
  for (const m of roster) {
    if (m.id === q || m.stage_name.toLowerCase() === q) return m;
  }
  for (const m of roster) {
    if (
      m.aliases.some((al) => {
        const escaped = al.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`\\b${escaped}\\b`, "i").test(q);
      })
    ) {
      return m;
    }
  }
  return fallbackToProducer ? producer : null;
}

export function getBandRosterCore({ workspaceDir = "" } = {}) {
  const members = loadEffectiveBandRoster(workspaceDir);
  return {
    ok: true,
    concept: "People know music, not MCP jargon — talk to your Band members by role, and reassign any member's job anytime.",
    member_count: members.length,
    available_skills: Object.values(BAND_SKILLS).map((s) => ({
      id: s.id,
      label: s.label,
      mcp_server: s.mcp_server,
      cli: s.cli,
    })),
    members,
  };
}

/**
 * Customize what any Band member does (e.g., assign "manager" / "ascii_reels" to "drummer",
 * rename their stage_name, add nicknames, swap roles with another member, or reset to defaults).
 */
export function assignBandRoleCore({
  workspaceDir,
  member = "",
  skillId = "",
  stageName = "",
  extraAliases = [],
  swapWith = "",
  reset = false,
} = {}) {
  if (!workspaceDir) throw new Error("workspaceDir is required to save Band assignments.");
  fs.mkdirSync(workspaceDir, { recursive: true });
  const cfgPath = getRosterConfigPath(workspaceDir);

  if (reset) {
    try { fs.unlinkSync(cfgPath); } catch { /* ignore */ }
    return {
      ok: true,
      reset: true,
      ...getBandRosterCore({ workspaceDir }),
    };
  }

  let data = { overrides: {} };
  if (fs.existsSync(cfgPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      if (parsed?.overrides && typeof parsed.overrides === "object") data = parsed;
    } catch {
      data = { overrides: {} };
    }
  }

  const currentRoster = loadEffectiveBandRoster(workspaceDir);
  const target = resolveBandMember(member, currentRoster);
  if (!target) throw new Error(`Band member not found: ${member}`);

  if (swapWith) {
    const partner = resolveBandMember(swapWith, currentRoster);
    if (!partner || partner.id === target.id) {
      throw new Error(`Cannot swap "${target.id}" with "${swapWith}"`);
    }
    data.overrides[target.id] = { ...(data.overrides[target.id] || {}), skill_id: partner.skill_id };
    data.overrides[partner.id] = { ...(data.overrides[partner.id] || {}), skill_id: target.skill_id };
  } else {
    const resolvedSkill = skillId ? resolveSkillId(skillId, currentRoster) : target.skill_id;
    if (skillId && !resolvedSkill) {
      throw new Error(
        `Unknown skill or role "${skillId}". Available skills: ${Object.keys(BAND_SKILLS).join(", ")}`
      );
    }
    const prev = data.overrides[target.id] || {};
    data.overrides[target.id] = {
      ...prev,
      skill_id: resolvedSkill,
      ...(stageName ? { stage_name: String(stageName).trim() } : {}),
      ...(Array.isArray(extraAliases) && extraAliases.length
        ? { extra_aliases: [...new Set([...(prev.extra_aliases || []), ...extraAliases.map((a) => String(a).trim().toLowerCase()).filter(Boolean)])] }
        : {}),
    };
  }

  data.updated_at = new Date().toISOString();
  fs.writeFileSync(cfgPath, JSON.stringify(data, null, 2), "utf8");

  const updatedRoster = loadEffectiveBandRoster(workspaceDir);
  const updatedMember = updatedRoster.find((m) => m.id === target.id);
  return {
    ok: true,
    updated_member: updatedMember,
    member_count: updatedRoster.length,
    members: updatedRoster,
  };
}

/**
 * Tell any Band member what to do in plain language or structured args — dispatches by that member's CURRENT assigned skill_id!
 */
export async function tellBandMemberCore({ workspaceDir, member = "", request = "", args = {} } = {}) {
  const roster = loadEffectiveBandRoster(workspaceDir);
  const explicitMember = String(member || "").trim();
  const chosen = explicitMember
    ? resolveBandMember(explicitMember, roster, { fallbackToProducer: false })
    : resolveBandMember(request, roster, { fallbackToProducer: true });
  if (!chosen) {
    throw new Error(
      `Unknown Band member "${explicitMember}". Available members: ${roster.map((m) => m.id).join(", ")}`
    );
  }
  const skillId = chosen.skill_id;
  const reqLower = String(request || "").toLowerCase();

  if (skillId === "audio_tape") {
    if (/list|device|card|mic|input/i.test(reqLower) && !args.workspace_path && !args.duration_sec) {
      const result = await listAudioCaptureDevicesCore();
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "list_devices", result };
    }
    if (/screenshot|snap|screen|grab/i.test(reqLower) && !/record|loop|split/i.test(reqLower)) {
      const result = await captureDesktopScreenshotCore({
        workspaceDir,
        outputDir: args.output_dir || "takes",
        filename: args.filename || "",
        syntheticFallback: Boolean(args.synthetic_fallback),
      });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "screenshot", result };
    }
    if (/split/i.test(reqLower) && args.workspace_path) {
      const result = await splitStereoAudioFileCore({
        workspaceDir,
        workspacePath: args.workspace_path,
        outputDir: args.output_dir || "",
        gain: args.gain,
      });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "split_stereo", result };
    }
    const result = await recordAudioLoopCore({
      workspaceDir,
      outputDir: args.output_dir || "takes",
      takeName: args.take_name || "",
      source: args.source || "test_tone",
      deviceName: args.device_name || "",
      durationSec: args.duration_sec || 2,
      bpm: args.bpm || 0,
      bars: args.bars || 0,
      splitStereo: args.split_stereo !== false,
      gain: args.gain,
    });
    return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "record_loop", result };
  }

  if (skillId === "stage_visuals") {
    if (/preview|grid/i.test(reqLower) && !args.base_layer_path && !args.input_pattern) {
      const result = previewScrapeGridCore({
        slots: args.positions || [args.position || 4],
        canvasWidth: args.canvas_width || 1280,
        canvasHeight: args.canvas_height || 720,
        scale: args.scale,
      });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "grid_preview", result };
    }
    if (args.base_layer_path || /layer|composite|position|slot/i.test(reqLower)) {
      const result = await scrapeLayerGridCore({
        workspaceDir,
        inputPattern: args.input_pattern || "*.jpg",
        baseLayerPath: args.base_layer_path,
        outputPath: args.output_path || "composite.png",
        positions: args.positions || [args.position || 4],
        scale: args.scale,
      });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "layer_grid", result };
    }
    const result = await scrapeClearOrVectorCore({
      workspaceDir,
      inputPattern: args.input_pattern || "*.jpg",
      outputPath: args.output_path || "",
      vectorize: args.vectorize !== false,
    });
    return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "vector_or_clear", result };
  }

  if (skillId === "rhythm_bpm") {
    const bpm = Number(args.bpm || reqLower.match(/(\d{2,3})\s*bpm/)?.[1] || 110);
    const barSec = Number(((60 / bpm) * 4).toFixed(4));
    const beatSec = Number((60 / bpm).toFixed(4));
    if (/signal|120|converg|montage/i.test(reqLower) || args.mode === "signal") {
      const script = compileConvergingCinemaScriptCore(args);
      return {
        ok: true,
        member: chosen.id,
        skill_id: skillId,
        stage_name: chosen.stage_name,
        action: "converging_cadence",
        tempo: { bpm, beat_sec: beatSec, bar_sec: barSec },
        result: script,
      };
    }
    const trailer = compileTrailerSequenceCore({ ...args, bpm });
    return {
      ok: true,
      member: chosen.id,
      skill_id: skillId,
      stage_name: chosen.stage_name,
      action: "bpm_rhythm_lock",
      tempo: { bpm, beat_sec: beatSec, bar_sec: barSec },
      result: {
        title: trailer.title,
        bpm: trailer.bpm,
        music_structure: trailer.music_structure,
        shots: trailer.shots,
      },
    };
  }

  if (skillId === "lyrics_voice") {
    if (/cartoon|episode|show bible/i.test(reqLower) || args.mode === "cartoon") {
      const bible = compileCartoonShowBibleCore(args);
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "cartoon_show_bible", result: bible };
    }
    const trailer = compileTrailerSequenceCore(args);
    return {
      ok: true,
      member: chosen.id,
      skill_id: skillId,
      stage_name: chosen.stage_name,
      action: "suno_lyrics_and_voice",
      result: {
        title: trailer.title,
        suno_style_prompt: trailer.suno_style_prompt,
        suno_lyrics: trailer.suno_lyrics,
      },
    };
  }

  if (skillId === "ascii_reels") {
    if (/lib|library|list/i.test(reqLower) && !args.video_path && !args.board_id) {
      const result = listAsciiLibraryCore({ workspaceDir });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "list_library", result };
    }
    if (/verify|chain/i.test(reqLower) && args.board_id) {
      const result = verifyAsciiBoardChainCore({ workspaceDir, boardId: args.board_id });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "verify_chain", result };
    }
    if (/stitch|render|export/i.test(reqLower) && args.board_id) {
      const result = await stitchAsciiBoardCore({
        workspaceDir,
        boardId: args.board_id,
        outputPath: args.output_path || "ascii_cut.mp4",
      });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "stitch_board", result };
    }
    if (args.board_id && args.slot) {
      const action =
        /insert|swap/i.test(reqLower) || args.media_path || args.clip_sha
          ? "insert"
          : /restore/i.test(reqLower)
          ? "restore"
          : "cut";
      const result = await editAsciiGridSlotCore({
        workspaceDir,
        boardId: args.board_id,
        action: args.action || action,
        slot: args.slot,
        mediaPath: args.media_path || "",
        clipSha: args.clip_sha || "",
        durationSec: args.duration_sec,
      });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "edit_slot", result };
    }
    if (args.video_path) {
      const result = await evalVideoToAsciiGridCore({
        workspaceDir,
        videoPath: args.video_path,
        boardId: args.board_id || "",
      });
      return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "eval_video", result };
    }
    const result = listAsciiLibraryCore({ workspaceDir });
    return { ok: true, member: chosen.id, skill_id: skillId, stage_name: chosen.stage_name, action: "list_library", result };
  }

  // bandleader_jam: run a full Band Jam (allow-listed fields ONLY — never spread caller args over workspaceDir!)
  return await runBandJamCore({
    workspaceDir,
    title: args.title,
    bpm: args.bpm,
    bars: args.bars,
    outputDir: args.outputDir || args.output_dir || "band_jam",
    source: args.source || "test_tone",
    syntheticScreenshot:
      args.syntheticScreenshot !== undefined
        ? Boolean(args.syntheticScreenshot)
        : args.synthetic_screenshot !== false,
    baseLayerPath: args.baseLayerPath || args.base_layer_path || "",
    gridPosition: args.gridPosition ?? args.grid_position ?? 4,
  });
}

/**
 * Producer full-band cue: coordinates Drummer (BPM lock), Sound Engineer (WASM stereo loop + screenshot),
 * and Stage Designer (cutout + SVG vector OR 1-9 grid composite onto base layer) in one shot!
 */
export async function runBandJamCore({
  workspaceDir,
  title = "Midnight Studio Jam",
  bpm = 110,
  bars = 1,
  outputDir = "band_jam",
  source = "test_tone",
  syntheticScreenshot = true,
  baseLayerPath = "",
  gridPosition = 4,
} = {}) {
  const safeBpm = Math.max(60, Math.min(200, Number(bpm) || 110));
  const safeBars = Math.max(1, Math.min(8, Number(bars) || 1));

  const barSec = Number(((60 / safeBpm) * 4).toFixed(3));
  const drummerCue = {
    member: "Drummer",
    bpm: safeBpm,
    bars: safeBars,
    bar_sec: barSec,
    loop_duration_sec: Number((barSec * safeBars).toFixed(3)),
  };

  const tape = await recordAudioLoopCore({
    workspaceDir,
    outputDir,
    takeName: "jam_loop",
    source,
    bpm: safeBpm,
    bars: safeBars,
    splitStereo: true,
  });
  const snap = await captureDesktopScreenshotCore({
    workspaceDir,
    outputDir,
    filename: "jam_snap.png",
    syntheticFallback: Boolean(syntheticScreenshot),
  });

  let stageCue;
  if (baseLayerPath) {
    stageCue = await scrapeLayerGridCore({
      workspaceDir,
      inputPattern: snap.output_path,
      baseLayerPath,
      outputPath: `${outputDir}/jam_composite.png`,
      positions: [Number(gridPosition) || 4],
    });
  } else {
    stageCue = await scrapeClearOrVectorCore({
      workspaceDir,
      inputPattern: snap.output_path,
      outputPath: `${outputDir}/jam_cutout.png`,
      vectorize: true,
    });
  }

  return {
    ok: true,
    member: "producer",
    stage_name: "Producer (Bandleader)",
    title,
    band_cues: {
      drummer: drummerCue,
      sound_engineer: {
        audio: tape,
        screenshot: snap,
      },
      stage_designer: stageCue,
    },
  };
}

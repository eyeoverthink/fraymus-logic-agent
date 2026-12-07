// FRAYMUS v9.9.0 — "The Band" Human-First MCP & Agent Persona Suite
// Most people know music, not code or MCP schemas.
// Tell "my Drummer", "my Sound Engineer", "my Stage Designer", "my Vocalist", or "my Producer" what to do,
// and the Band maps natural musical roles directly onto fray-tape, fray-scrape, and FRAYMUS Studio engines.

import { compileCartoonShowBibleCore } from "./cartoonSkillBible.js";
import { compileConvergingCinemaScriptCore } from "./cinemaSequencer.js";
import {
  editAsciiGridSlotCore,
  evalVideoToAsciiGridCore,
  listAsciiLibraryCore,
  stitchAsciiBoardCore,
  verifyAsciiBoardChainCore,
} from "./asciiVideoEditor.js";
import { previewScrapeGridCore, scrapeClearOrVectorCore, scrapeLayerGridCore } from "./frayScrapeEngine.js";
import {
  captureDesktopScreenshotCore,
  listAudioCaptureDevicesCore,
  recordAudioLoopCore,
  splitStereoAudioFileCore,
} from "./frayTapeEngine.js";
import { compileTrailerSequenceCore } from "./trailerArchitect.js";

export const BAND_ROSTER = [
  {
    id: "sound_engineer",
    stage_name: "Sound Engineer",
    instrument: "Tape Console, WASM Stereo Split & Screenshot Trigger",
    mcp_server: "fray-tape-mcp",
    cli: "fray-tape",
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
    instrument: "Background Cutouts, Vector SVG & 1-9 Layer Grid",
    mcp_server: "fray-scrape-mcp",
    cli: "fray-scrape",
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
    instrument: "BPM Beat-Grid, Accelerating Cut Cadence & Timing Lock",
    mcp_server: "fraymus-sva-mcp",
    cli: "fray-band",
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
    instrument: "Suno Lyrics, Dialogue Scripts & Cartoon Show Bibles",
    mcp_server: "fraymus-sva-mcp",
    cli: "fray-band",
    aliases: ["vocalist", "singer", "frontman", "voice", "lyrics", "script", "writer", "cartoon"],
    say_things_like: [
      "Write Suno synthwave trailer lyrics for Vice Horizon",
      "Compile a 5-skill cartoon episode bible",
    ],
  },
  {
    id: "film_editor",
    stage_name: "Film Editor (ASCII Cut)",
    instrument: "SHA-Chained 9-Square Storyboard, Reusable Clip Library & Rec.709 Stitcher",
    mcp_server: "fray-ascii-mcp",
    cli: "ascii",
    aliases: ["film editor", "editor", "video editor", "ascii", "storyboard", "stitch", "cut"],
    say_things_like: [
      "Eval clip.mp4 into 9 SHA-chained squares",
      "Cut slot 4 and insert hero.png into slot 4",
      "Stitch my storyboard into a clean Rec.709 MP4 + OTIO",
    ],
  },
  {
    id: "producer",
    stage_name: "Producer (Bandleader)",
    instrument: "Full-Band Cueing & Multi-Member Session Jams",
    mcp_server: "fray-band-mcp",
    cli: "fray-band",
    aliases: ["producer", "bandleader", "director", "band", "everyone", "all", "jam"],
    say_things_like: [
      "Cue the whole band: lock 110 BPM, record 1 bar + screenshot, and strip its background into a vector SVG!",
    ],
  },
];

export function resolveBandMember(query = "") {
  const q = String(query || "").trim().toLowerCase();
  const producer = BAND_ROSTER.find((m) => m.id === "producer") || BAND_ROSTER[BAND_ROSTER.length - 1];
  if (!q) return producer;
  for (const m of BAND_ROSTER) {
    if (m.id === q || m.stage_name.toLowerCase() === q) return m;
  }
  for (const m of BAND_ROSTER) {
    if (
      m.aliases.some((al) => {
        const escaped = al.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`\\b${escaped}\\b`, "i").test(q);
      })
    ) {
      return m;
    }
  }
  return producer;
}

export function getBandRosterCore() {
  return {
    ok: true,
    concept: "People know music, not MCP jargon — talk to your Band members by role.",
    member_count: BAND_ROSTER.length,
    members: BAND_ROSTER,
  };
}

/**
 * Tell any Band member what to do in plain language or structured args.
 */
export async function tellBandMemberCore({ workspaceDir, member = "", request = "", args = {} } = {}) {
  const chosen = resolveBandMember(member || request);
  const reqLower = String(request || "").toLowerCase();

  if (chosen.id === "sound_engineer") {
    if (/list|device|card|mic|input/i.test(reqLower) && !args.workspace_path && !args.duration_sec) {
      const result = await listAudioCaptureDevicesCore();
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "list_devices", result };
    }
    if (/screenshot|snap|screen|grab/i.test(reqLower) && !/record|loop|split/i.test(reqLower)) {
      const result = await captureDesktopScreenshotCore({
        workspaceDir,
        outputDir: args.output_dir || "takes",
        filename: args.filename || "",
        syntheticFallback: Boolean(args.synthetic_fallback),
      });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "screenshot", result };
    }
    if (/split/i.test(reqLower) && args.workspace_path) {
      const result = await splitStereoAudioFileCore({
        workspaceDir,
        workspacePath: args.workspace_path,
        outputDir: args.output_dir || "",
        gain: args.gain,
      });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "split_stereo", result };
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
    return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "record_loop", result };
  }

  if (chosen.id === "stage_designer") {
    if (/preview|grid/i.test(reqLower) && !args.base_layer_path && !args.input_pattern) {
      const result = previewScrapeGridCore({
        slots: args.positions || [args.position || 4],
        canvasWidth: args.canvas_width || 1280,
        canvasHeight: args.canvas_height || 720,
        scale: args.scale,
      });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "grid_preview", result };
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
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "layer_grid", result };
    }
    const result = await scrapeClearOrVectorCore({
      workspaceDir,
      inputPattern: args.input_pattern || "*.jpg",
      outputPath: args.output_path || "",
      vectorize: args.vectorize !== false,
    });
    return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "vector_or_clear", result };
  }

  if (chosen.id === "drummer") {
    const bpm = Number(args.bpm || (reqLower.match(/(\d{2,3})\s*bpm/)?.[1]) || 110);
    const barSec = Number(((60 / bpm) * 4).toFixed(4));
    const beatSec = Number((60 / bpm).toFixed(4));
    if (/signal|120|converg|montage/i.test(reqLower) || args.mode === "signal") {
      const script = compileConvergingCinemaScriptCore(args);
      return {
        ok: true,
        member: chosen.id,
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

  if (chosen.id === "vocalist") {
    if (/cartoon|episode|show bible/i.test(reqLower) || args.mode === "cartoon") {
      const bible = compileCartoonShowBibleCore(args);
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "cartoon_show_bible", result: bible };
    }
    const trailer = compileTrailerSequenceCore(args);
    return {
      ok: true,
      member: chosen.id,
      stage_name: chosen.stage_name,
      action: "suno_lyrics_and_voice",
      result: {
        title: trailer.title,
        suno_style_prompt: trailer.suno_style_prompt,
        suno_lyrics: trailer.suno_lyrics,
      },
    };
  }

  if (chosen.id === "film_editor") {
    if (/lib|library|list/i.test(reqLower) && !args.video_path && !args.board_id) {
      const result = listAsciiLibraryCore({ workspaceDir });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "list_library", result };
    }
    if (/verify|chain/i.test(reqLower) && args.board_id) {
      const result = verifyAsciiBoardChainCore({ workspaceDir, boardId: args.board_id });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "verify_chain", result };
    }
    if (/stitch|render|export/i.test(reqLower) && args.board_id) {
      const result = await stitchAsciiBoardCore({
        workspaceDir,
        boardId: args.board_id,
        outputPath: args.output_path || "ascii_cut.mp4",
      });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "stitch_board", result };
    }
    if (args.board_id && args.slot) {
      const action = /insert|swap/i.test(reqLower) || args.media_path || args.clip_sha ? "insert" : /restore/i.test(reqLower) ? "restore" : "cut";
      const result = await editAsciiGridSlotCore({
        workspaceDir,
        boardId: args.board_id,
        action: args.action || action,
        slot: args.slot,
        mediaPath: args.media_path || "",
        clipSha: args.clip_sha || "",
        durationSec: args.duration_sec,
      });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "edit_slot", result };
    }
    if (args.video_path) {
      const result = await evalVideoToAsciiGridCore({ workspaceDir, videoPath: args.video_path, boardId: args.board_id || "" });
      return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "eval_video", result };
    }
    const result = listAsciiLibraryCore({ workspaceDir });
    return { ok: true, member: chosen.id, stage_name: chosen.stage_name, action: "list_library", result };
  }

  // Producer: run a Band Jam!
  return await runBandJamCore({ workspaceDir, ...args });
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

  // 1. Drummer locks tempo & cut rhythm
  const barSec = Number(((60 / safeBpm) * 4).toFixed(3));
  const drummerCue = {
    member: "Drummer",
    bpm: safeBpm,
    bars: safeBars,
    bar_sec: barSec,
    loop_duration_sec: Number((barSec * safeBars).toFixed(3)),
  };

  // 2. Sound Engineer records bar-locked loop via lazy WASM stereo split + snaps screenshot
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

  // 3. Stage Designer scrapes the snapped screenshot -> clear cutout + Vector SVG (or layers on 1..9 grid)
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

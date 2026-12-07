// Unified FRAYMUS Media & Design Subsystem (v2.3.0)
// Exports free-first image cascade, topological Visual DAG + REA,
// 8-stage Story Shorts Factory, HyperFrames Video Composer, Cantor Stem Arranger,
// tool risk classification, and local MCP bridge profiles.

import { spawnSync } from "node:child_process";

export * from "./imageCascade.js";
export * from "./visualDag.js";
export * from "./shortsFactory.js";
export * from "./hyperframes.js";
export * from "./comfyClient.js";
export * from "./voiceover.js";
export * from "./hyperframesRenderer.js";
export * from "./videoProducer.js";
export * from "./studioProjects.js";
export * from "./creativeSuite.js";
export * from "./glyphsmith.js";
export * from "./fraymusBand.js";
export * from "./avatarEngine.js";
export * from "./blenderStudio.js";
export * from "./referenceSheets.js";
export * from "./phoneCamBridge.js";
export * from "./cinemaSequencer.js";
export * from "./blenderByParts.js";
export * from "./showrunnerStudio.js";
export * from "./socialCoverageStudio.js";
export * from "./autonomousFilmAgent.js";
export * from "./premierePortal.js";
export * from "./audioMastering.js";
export * from "./virtualBroadcastSwitcher.js";
export * from "./globalDubbingStudio.js";
export * from "./viralClipExtractor.js";
export * from "./pixelExplainerStudio.js";
export * from "./channelBatchFactory.js";
export * from "./splitScreenReactionStudio.js";
export * from "./thumbnailCtrLab.js";
export * from "./influencerRealismLab.js";
export * from "./avatarCloneDirector.js";
export * from "./musicVideoDirector.js";
export * from "./adMultiplierStudio.js";
export * from "./trailerArchitect.js";
export * from "./cartoonSkillBible.js";
export * from "./nleTimelineStitcher.js";
export * from "./launchEmpireAutopilot.js";
export * from "./distributionCommand.js";
export * from "./studioBackupSync.js";
export * from "./tokenCacheDoctor.js";
export * from "./webhookSecurity.js";
export * from "./renderQueueDiagnostics.js";
export * from "./svaSecurityHub.js";
export * from "./creativeForgeExpansion.js";
export * from "./agencyFactoryHub.js";
export * from "./intelligenceLoopEngine.js";
export * from "./creatorVaultImporter.js";
export * from "./apexCockpitEngine.js";
export * from "./whisperTranscriber.js";
export * from "./agencyOs.js";
export * from "./asyncFfmpeg.js";
export * from "./showCartridges.js";
export * from "./studioV91Engine.js";
export * from "./promptCacheDoctor.js";
export * from "./directorCraftCompiler.js";
export * from "./backgroundExtractor.js";
export * from "./frayScrapeEngine.js";
export * from "./wasmAudioDsp.js";
export * from "./frayTapeEngine.js";
export * from "./asciiVideoEditor.js";
export * from "./bandRoster.js";
export * from "./cinemaCraftLibrary.js";

/**
 * Tool Risk Classification abstracted from fraymus-fly-io/server/agent/tools.ts.
 * Maps directly onto FRAYMUS Logic Agent's /approve 1-tap approval queue.
 */
export const MEDIA_TOOL_REGISTRY = [
  { tool: "generate_image", agent: "Director / Lumen", risk: "safe", cost: "free-first", summary: "Free-first FLUX image cascade with SSRF & magic-byte guard" },
  { tool: "remove_background", agent: "Lumen", risk: "safe", cost: "free-local", summary: "Isolated alpha-matte subject cutout" },
  { tool: "upscale_image", agent: "Lumen", risk: "safe", cost: "free-local", summary: "Local 4x upscale (paid Replicate opt-in only)" },
  { tool: "shorts_plan", agent: "Director / Video Director", risk: "safe", cost: "free-local", summary: "Deterministic 18-rule Story Shorts planner & storyboard QC" },
  { tool: "cantor_arrange", agent: "Cantor", risk: "safe", cost: "free-local", summary: "Structured multi-voice vocal & musical stem blueprint" },
  { tool: "rea_analyze_graph", agent: "REA", risk: "safe", cost: "free-first", summary: "Nodular visual workflow graph critique & patch proposal" },
  { tool: "run_visual_dag", agent: "Lumen / REA", risk: "approval", cost: "free-first", summary: "Full multi-node visual DAG batch run" },
  { tool: "hyperframes_render", agent: "Video Director", risk: "approval", cost: "free-local", summary: "Headless Chrome + FFmpeg deterministic video render" },
  { tool: "shorts_make", agent: "Video Director", risk: "approval", cost: "free-local", summary: "Full FFmpeg motion clip + VoiceStudio + EBU R128 final cut" },
];

/**
 * Local Desktop Media MCP Bridge Profiles abstracted from fraymus-fly-io/config/mcp-servers.json.
 * Read-only inspection tools run freely via safeTools; mutating renders require approval.
 */
export const LOCAL_MEDIA_MCP_BRIDGES = [
  {
    id: "voicestudio",
    name: "VoiceStudio MCP",
    license: "AGPL-3.0 (Local)",
    endpoint: process.env.VOICESTUDIO_URL || "http://127.0.0.1:3900",
    safeTools: ["list_voices", "get_voice_profile", "health_check"],
    approvalTools: ["generate_speech", "clone_voice"],
    summary: "Local neural TTS & voice cloning with per-cast profiles and Whisper WER <= 0.25 re-take gate.",
  },
  {
    id: "photocraft",
    name: "PhotoCraft CLI MCP",
    license: "Apache-2.0 (Local)",
    endpoint: process.env.PHOTOCRAFT_BIN || "photocraft-mcp (stdio)",
    safeTools: ["inspect_image", "list_filters", "measure_histogram"],
    approvalTools: ["apply_grade", "batch_export", "remove_background"],
    summary: "Headless local photo editor CLI bridge for color grading, cropping, and cutout post-processing.",
  },
];

function hasCommand(cmd) {
  try {
    const res = spawnSync(cmd, ["-version"], { stdio: "ignore", timeout: 1500, windowsHide: true });
    return res.status === 0;
  } catch {
    return false;
  }
}

export function detectMediaCapabilities() {
  const ffmpeg = hasCommand("ffmpeg");
  const ffprobe = hasCommand("ffprobe");
  return {
    free_first_cascade: ["hfspace (FLUX.1-schnell)", "freestudio (local proxy)", "local (A1111/ComfyUI)", "pollinations (FLUX)", "local-svg-storyboard"],
    paid_providers_opt_in_only: ["openai", "replicate", "gemini"],
    binaries: {
      ffmpeg,
      ffprobe,
      hyperframes_cli: "npx hyperframes (on-demand)",
    },
    local_backends: {
      freestudio_configured: Boolean((process.env.FREESTUDIO_IMAGE_URL || "").trim()),
      local_image_configured: Boolean((process.env.LOCAL_IMAGE_URL || "").trim()),
      local_image_kind: (process.env.LOCAL_IMAGE_KIND || "a1111").toLowerCase(),
    },
    tool_registry: MEDIA_TOOL_REGISTRY,
    mcp_bridges: LOCAL_MEDIA_MCP_BRIDGES,
  };
}

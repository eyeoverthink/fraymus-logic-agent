import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { loadEnv } from "./env.js";
import { createDatabase } from "./db.js";
import { resolveProviderConfig, testProviderConnection } from "./llm.js";
import { createFraymusMcpHandler } from "./sva-mcp.mjs";
import {
  castJevVoteCore,
  dispatchEventWorkflows,
  forgeFromChainRunCore,
  promoteLedgerToMemoryCore,
  runChainCore,
  runWorkflowNodeCore,
} from "./chain/engine.js";
import {
  draftEngagementDocsCore,
  generateCodePackCore,
  generateMediaKitCore,
} from "./chain/forges.js";
import { generateLaunchPackFromRunCore } from "./chain/launchPack.js";
import { probeOllamaModels, wireLocalOllamaFleet } from "./ollama.js";
import {
  crystallizeSkill,
  getOrCreateAgencyKeypair,
  routeWithCrystallizedSkill,
  screenAndSealText,
  verifyStoredRunReceipt,
} from "./sva.js";
import {
  // Free Agent Node Registry + Creator DNA + Style DNA + Broadcast Switcher (v2.6)
  // Agency OS + Show Cartridges + Async FFmpeg + v9.2 Studio Engine
  addRunAnnotationCore,
  analyzeGraphWithREA,
  analyzeVideoWithHypit,
  applyCustomVocabularyCore,
  ASPECT_GEOMETRY,
  assembleStudioProjectCore,
  attachTwinOutfitAnchorCore,
  auditGeminiMdCore,
  auditRightsClearanceCore,
  auditWorkspaceGeminiMdCore,
  AVATAR_EMOTIONS,
  AVATAR_RIGS,
  AVATAR_STAGES,
  BACKDROP_PRESETS,
  BAND_LESSONS,
  BLENDER_CAMERA_RIGS,
  BLENDER_SCENE_PRESETS,
  buildCantorArrangement,
  buildRedactedErrorReportCore,
  assembleCinemaCutCore,
  auditPartsSpec,
  buildBlenderByPartsCore,
  buildLiveBlenderAddonScript,
  buildPhoneCamMobileHtml,
  buildPremierePortalHtml,
  CAMERA_MOTIONS,
  CAPTION_STYLES,
  checkMotionSwapMaskCore,
  CINEMA_LOOK_PRESETS,
  cleanAndLockVoiceCore,
  compileParallelTaskDagCore,
  compileProductionPlanCore,
  generateMotionSwapCore,
  getCustomVocabulary,
  probeVideoEncoder,
  recommendLocalModelFitCore,
  runEngineWatchdogCore,
  saveCustomVocabularyCore,
  compileRealismJsonSpecCore,
  compileTenBlockDirectorPrompt,
  compileTimelinePromptCore,
  composeHyperFramesPackage,
  convertBlenderToLiveActionCore,
  createCinemaSequenceCore,
  createPhoneCamSession,
  DEFAULT_CAST,
  DEFAULT_ENHANCE_GRAPH,
  DEFAULT_RULES,
  deleteAutonomousFilmRun,
  deleteAudioMaster,
  deleteBroadcastRecording,
  deleteChannelBatch,
  deleteCinemaSequence,
  buildAgentCardJson,
  buildAgentManifestJson,
  buildAndVerifyMerkleVaultCore,
  buildPublicIntakeHtml,
  buildPublicShowcaseHtmlCore,
  cancelRenderJobCore,
  capturePublicLeadCore,
  collectHardwareTelemetry,
  compileAdBlueprintCore,
  compileCartoonShowBibleCore,
  compileMusicVideoBlueprintCore,
  compileTrailerSequenceCore,
  createDiscoveryBriefCore,
  createStudioSnapshotCore,
  deleteAdMultiplierPack,
  deleteCartoonSkillBibleRun,
  deleteCloneDirectorRun,
  deleteCreatorImportCore,
  deleteCtrAbPack,
  deleteDistributionDispatch,
  deleteLaunchEmpireRun,
  deleteMusicVideoRun,
  deleteNleStitcherRender,
  deleteStudioSnapshotCore,
  deleteTrailerRun,
  deleteVaultAssetCore,
  deleteDigitalTwin,
  deleteGlobalDubRun,
  deletePartsBuild,
  deletePixelExplainerRun,
  deletePremierePortal,
  deleteReactionRender,
  deleteRenderJobCore,
  deleteRealismPersona,
  deleteViralClipPack,
  deleteVoiceConsistencyRun,
  deleteWorldBibleSheet,
  detectMediaCapabilities,
  dispatchDistributionCampaignCore,
  draftStudioProjectCore,
  dubVideoMultiLanguageCore,
  enqueueRenderJobCore,
  exportShapedAlphaVideo,
  exportSocialMultiPackCore,
  exportTimelineOtioCore,
  extractCreatorCaptionsCore,
  extractCreatorFrameCore,
  extractViralClipsCore,
  extractWhisperViralShortsCore,
  filmPartsBuildInBlenderCore,
  finalizeTrailer1080pCore,
  forkShowCartridgeCore,
  FREE_NODE_REGISTRY,
  generateAceStepMusic,
  generateAgencyQuoteCore,
  generateAgentWorkspaceZipCore,
  generateAvatarPortrait,
  generateCharacterSheetCore,
  generateCtrAbPackCore,
  generateFoleyPreviewCore,
  generateIdeaMatrixCore,
  generateLocationSheetCore,
  generateMultiAngleCoverageCore,
  generateOrthoFlatSheetCore,
  generateStencilMerchPackCore,
  generateTwinNeuralLoopCore,
  generateUgcRealismPersonaCore,
  getAdMultiplierContext,
  getAgencyFactoryContext,
  getApexCockpitSummaryCore,
  getAudioMasteringContext,
  getAsyncFfmpegStats,
  getAutonomousFilmContext,
  getBackupSyncContext,
  getCacheMeterSummaryCore,
  getCartoonSkillBibleContext,
  getChannelBatchContext,
  getCinemaStudioContext,
  getCloneDirectorContext,
  getCreatorDna,
  getCreatorVaultContext,
  getCreativeForgeExpansionContext,
  getCtrLabContext,
  getDistributionCommandContext,
  getDistributionContext,
  getGlobalDubbingContext,
  getIntelligenceLoopContext,
  getLaunchEmpireContext,
  getMusicVideoContext,
  getNleStitcherContext,
  getPartsStudioContext,
  getPhoneCamSession,
  getPixelExplainerContext,
  getPremierePortalBySlug,
  getReactionStudioContext,
  getRealismLabContext,
  getRenderQueueContext,
  getShowrunnerContext,
  getSvaSecurityHubContext,
  getTrailerArchitectContext,
  getViralClipsContext,
  getVirtualSwitcherContext,
  hydrateProject,
  HYPERFRAMES_PRESETS,
  ingestCustomAvatarVoice,
  ingestCreatorVideoCore,
  ingestKnowledgeNoteCore,
  ingestStarterPackCore,
  listDigitalTwins,
  listPremierePortals,
  listShowCartridges,
  listWorldBibleSheets,
  LIVE_ACTION_LOOKS,
  LOCATION_SHEET_PRESETS,
  masterMultiTrackAudioCore,
  MOTION_MODES,
  patchTrailerShotCore,
  probeBlender,
  probeComfyUI,
  probeModelPoolCore,
  produceAdMultiplierPackCore,
  produceCartoonEpisodePackCore,
  produceCloneTimelinePackCore,
  produceDialogueEpisodeCore,
  produceMusicVideoPackCore,
  producePixelExplainerCore,
  produceTrailerDraftCore,
  pruneVaultTempFilesCore,
  renderNleTimelineCore,
  produceRealHyperFramesReel,
  produceRealStoryShort,
  produceRealWan22Cinema,
  promoteCreatorToTwinCore,
  promoteLeadToEngagementCore,
  publishCreatorPremiereCore,
  publishPremierePortalCore,
  queryOfflineKnowledgeCore,
  recordCacheMeterTurnCore,
  recordPremiereFeedbackCore,
  runCreatorBenchmarkCore,
  runEmissionsPreflightCore,
  runRoadsideAssistanceCore,
  recordVirtualBroadcastCore,
  renderAllStudioShotsCore,
  renderAvatarBroadcastMp4,
  renderBlenderPrevizCore,
  renderCinemaShotCore,
  renderGreenScreenTwinVideoCore,
  renderProductBrollCore,
  renderProThumbnailForgeCore,
  renderRetroRecipeVideoCore,
  renderSplitScreenReactionCore,
  renderStudioShotCore,
  renderWan22TalkingTwinMp4,
  replaceTwinStudioBackdrop,
  resetPhoneCamPose,
  restoreStudioSnapshotCore,
  retryRenderJobCore,
  runAutonomousFilmAgentCore,
  runAll14AdversarialAttacks,
  runBlindJudgeAuditCore,
  runChannelBatchCore,
  runEpistemicJudgeAudit,
  runForgePitchArena,
  runFraymusBandSession,
  recoverStuckRenderJobs,
  resolvePrivateBackupsDir,
  runLaunchEmpireAutopilotCore,
  runReaEvidenceTeardown,
  runSelfDiagnosticsCore,
  runStoryShortsPlanner,
  runThinkSelfRepairLoopCore,
  runUnifiedSecurityScanCore,
  runVisualDag,
  safeSecretEqual,
  sanitizePhoneCamBaseUrl,
  sanitizePhoneCamSessionId,
  saveCreatorDna,
  saveDigitalTwin,
  savePhoneCamTake,
  setRenderQueuePausedCore,
  SHAPED_MASK_PRESETS,
  SHEET_STYLE_PRESETS,
  shutdownActiveFfmpegChildren,
  stampProvenanceGlyph,
  stylizeFaceToDigitalTwin,
  subscribeAutonomousFilmEvents,
  subscribeChannelBatchEvents,
  subscribeCinemaEvents,
  subscribeLaunchEmpireEvents,
  subscribePhoneCamEvents,
  subscribeProjectProgress,
  subscribeRenderQueueEvents,
  synthesizeAvatarSpeech,
  synthesizeStyleDnaCore,
  TWIN_STYLE_PRESETS,
  updateCinemaSequenceShotsCore,
  updatePhoneCamPose,
  uploadStudioShotImageCore,
  upsertEcsModuleAuditCore,
  verifyCinemaSequenceProvenanceCore,
  verifyPremierePortalCore,
  verifyProvenanceGlyph,
  verifyStudioSnapshotCore,
  VIDEO_TRANSITIONS,
  VOICE_PRESETS,
} from "./media/index.js";

loadEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ass": "text/plain; charset=utf-8",
  ".srt": "text/plain; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".blend": "application/octet-stream",
  ".py": "text/x-python; charset=utf-8",
  ".zip": "application/zip",
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

async function readJsonBody(req, maxBytes = 2_000_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      const err = new Error("Request body too large");
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error("Invalid JSON body");
    err.status = 400;
    throw err;
  }
}

function isAuthorized(req) {
  const expected = (process.env.FRAYMUS_ACCESS_KEY || "").trim();
  if (!expected) return true;
  const auth = req.headers.authorization || "";
  const headerKey = String(req.headers["x-fraymus-key"] || "").trim();
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  return safeSecretEqual(bearer, expected) || safeSecretEqual(headerKey, expected);
}

const feedbackRateMap = new Map();
function checkFeedbackRateLimit(ip) {
  const now = Date.now();
  if (feedbackRateMap.size >= 2000) {
    for (const [k, v] of feedbackRateMap.entries()) {
      if (now - v.windowStart > 60_000) feedbackRateMap.delete(k);
    }
    while (feedbackRateMap.size >= 2000) {
      const oldestKey = feedbackRateMap.keys().next().value;
      if (oldestKey === undefined) break;
      feedbackRateMap.delete(oldestKey);
    }
  }
  const key = String(ip || "127.0.0.1");
  const entry = feedbackRateMap.get(key);
  if (!entry || now - entry.windowStart > 60_000) {
    feedbackRateMap.set(key, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 20;
}

function addPublicBasename(set, rawUrlOrName) {
  const s = String(rawUrlOrName || "").trim();
  if (!s) return;
  // Reject external URLs (http://, https://, file://, etc.) so external paths never collide with local data/media/ files
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)) return;
  const noQuery = s.split("?")[0].split("#")[0].replace(/\\/g, "/");
  let base = "";
  if (noQuery.startsWith("/api/media-files/")) {
    const rest = noQuery.slice("/api/media-files/".length);
    if (!rest || rest.includes("/") || rest.includes("..")) return;
    base = rest;
  } else if (!noQuery.includes("/") && !noQuery.includes("..")) {
    base = noQuery;
  } else {
    return;
  }
  if (base && !base.includes("..")) set.add(base);
}

function collectPublicMediaBasenames(db) {
  const allowed = new Set();
  for (const p of listPremierePortals(db) || []) {
    addPublicBasename(allowed, p.master_video_url);
    addPublicBasename(allowed, p.release_zip_url);
    addPublicBasename(allowed, p.manifest_url);
    addPublicBasename(allowed, p.portal_html_url);
    if (p.social_pack && typeof p.social_pack === "object") {
      addPublicBasename(allowed, p.social_pack.youtube_16x9_url);
      addPublicBasename(allowed, p.social_pack.shorts_9x16_url);
      addPublicBasename(allowed, p.social_pack.linkedin_1x1_url);
      addPublicBasename(allowed, p.social_pack.thumbnail_url);
    }
    if (p.extra_assets && typeof p.extra_assets === "object") {
      addPublicBasename(allowed, p.extra_assets.standalone_html_url);
    }
    for (const f of Array.isArray(p.files) ? p.files : []) {
      addPublicBasename(allowed, f?.filename);
      addPublicBasename(allowed, f?.url);
    }
    for (const rel of Array.isArray(p.localized_releases) ? p.localized_releases : []) {
      addPublicBasename(allowed, rel?.video_url);
      addPublicBasename(allowed, rel?.audio_url);
      addPublicBasename(allowed, rel?.vtt_url);
      addPublicBasename(allowed, rel?.srt_url);
    }
  }
  const settings = db.getSettings() || {};
  const publicKeys = [
    "creator_vault_items_v71",
    "split_reaction_runs_v53",
    "nle_timelines_v62",
    "merch_stencil_packs_v68",
    "retro_2bit_renders_v68",
    "viral_clips_v50",
  ];
  const urlFields = [
    "video_url", "audio_url", "voice_mp3_url", "frame_url", "thumbnail_url",
    "thumb_url", "image_url", "top_clip_url", "warhol_url", "htv_png_url",
    "vinyl_svg_url", "htv_svg_url", "stl_url", "zip_url", "vtt_url", "srt_url", "url",
  ];
  for (const key of publicKeys) {
    let items = settings[key];
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch { items = []; }
    }
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      for (const f of urlFields) addPublicBasename(allowed, item[f]);
      for (const c of Array.isArray(item.clips) ? item.clips : []) {
        if (c && typeof c === "object") {
          addPublicBasename(allowed, c.video_url);
          addPublicBasename(allowed, c.url);
        }
      }
    }
  }
  return allowed;
}

function saveA2aTask(db, task) {
  const existing = db.getSetting ? db.getSetting("a2a_tasks_v9", []) : [];
  const list = Array.isArray(existing) ? existing : [];
  const next = [task, ...list.filter((t) => t && t.id !== task.id)].slice(0, 100);
  if (db.setSetting) db.setSetting("a2a_tasks_v9", next);
}

function loadA2aTask(db, taskId) {
  const existing = db.getSetting ? db.getSetting("a2a_tasks_v9", []) : [];
  const list = Array.isArray(existing) ? existing : [];
  return list.find((t) => t && t.id === taskId) || null;
}

const ExecuteChainSchema = z.object({
  prompt: z.string().trim().min(5).max(4000),
  task_mode: z.enum(["software", "media", "research"]).default("software"),
  workflow_id: z.string().max(120).optional(),
  jev_threshold: z.number().min(0.5).max(0.99).optional(),
  auto_promote_memory: z.boolean().optional(),
  auto_verify_fossil: z.boolean().optional(),
  slot_overrides: z
    .object({
      Architect: z.string().max(80).optional(),
      Algorithm: z.string().max(80).optional(),
      Critic: z.string().max(80).optional(),
      Integrator: z.string().max(80).optional(),
    })
    .optional(),
});

const VoteSchema = z.object({
  verdict: z.enum(["approve", "dispute"]),
  rationale: z.string().trim().max(500).optional(),
  reviewer_name: z.string().trim().max(80).optional(),
});

const ForgeSchema = z.object({
  target: z.enum(["agent", "workflow"]),
});

const AgentCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.enum(["Architect", "Algorithm", "Critic", "Integrator", "Reviewer", "Specialist"]),
  domain: z.enum(["software", "media", "research", "core"]).default("software"),
  model_hint: z.string().trim().max(80).optional(),
  system_prompt: z.string().trim().max(2000).optional(),
  jev_weight: z.number().min(0.1).max(3.0).optional(),
});

const WorkflowCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  trigger_type: z.enum(["manual", "chain_event", "schedule"]).default("manual"),
  trigger_event: z.string().trim().max(100).optional(),
  task_mode: z.enum(["software", "media", "research"]).default("software"),
  prompt_template: z.string().trim().min(5).max(4000),
  auto_promote_memory: z.boolean().optional(),
  auto_verify_fossil: z.boolean().optional(),
  jev_threshold: z.number().min(0.5).max(0.99).optional(),
});

const MediaGenerateSchema = z.object({
  brief: z.string().trim().min(8).max(1200),
  skill_id: z.string().max(60).optional(),
  aspect_ratio: z.enum(["16:9", "9:16", "1:1"]).optional(),
  chain_run_id: z.string().max(120).optional(),
  live_cascade: z.boolean().optional(),
  strict: z.boolean().optional(),
});

const VisualDagRunSchema = z.object({
  prompt: z.string().trim().min(4).max(1200),
  aspect: z.enum(["16:9", "9:16", "1:1"]).default("16:9"),
  live_cascade: z.boolean().optional(),
  graph: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      nodes: z.array(z.object({ id: z.string(), type: z.string(), label: z.string().optional() })).min(1),
      edges: z.array(z.object({ from: z.string().optional(), to: z.string().optional(), source: z.string().optional(), target: z.string().optional() })).default([]),
    })
    .optional(),
});

const ReaAnalyzeSchema = z.object({
  goal: z.string().trim().max(600).optional(),
  graph: z.object({
    id: z.string().optional(),
    name: z.string().optional(),
    nodes: z.array(z.any()).min(1),
    edges: z.array(z.any()).default([]),
  }).optional(),
});

const ShortsPlanSchema = z.object({
  title: z.string().trim().min(2).max(100).default("FRAYMUS Story Short"),
  script: z.string().trim().min(20).max(4000),
  aspect: z.enum(["9:16", "16:9", "1:1"]).default("9:16"),
  target_shots: z.number().int().min(3).max(10).default(6),
  style_lock: z.string().trim().max(400).optional(),
  queue_render_approval: z.boolean().optional(),
});

const HyperFramesComposeSchema = z.object({
  title: z.string().trim().min(2).max(100),
  subtitle: z.string().trim().max(300).optional(),
  preset: z.enum(["landscape", "portrait", "square", "4k-landscape", "4k-portrait"]).default("landscape"),
  format: z.enum(["mp4", "webm", "gif"]).default("mp4"),
  fps: z.number().int().min(1).max(60).default(30),
  quality: z.enum(["draft", "looks", "delivery"]).default("looks"),
  duration_sec: z.number().min(3).max(90).default(12),
  beats: z
    .array(z.object({ heading: z.string().min(1).max(80), body: z.string().min(1).max(240) }))
    .optional(),
  palette: z.array(z.string()).optional(),
  custom_html: z.string().max(50000).optional(),
});

const CantorArrangeSchema = z.object({
  brief: z.string().trim().min(6).max(800),
  tempo_bpm: z.number().int().min(50).max(200).default(112),
  musical_key: z.string().trim().max(30).default("D minor"),
  mood: z.string().trim().max(60).default("cinematic-warm"),
  voices: z.array(z.string().min(2).max(60)).min(1).max(8).optional(),
});

const MediaJobDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  rationale: z.string().trim().max(400).optional(),
});

const CodeGenerateSchema = z.object({
  brief: z.string().trim().min(8).max(1600),
  language: z.enum(["typescript", "javascript", "python", "sql", "go"]).optional(),
  skill_id: z.string().max(60).optional(),
  chain_run_id: z.string().max(120).optional(),
});

const EngagementCreateSchema = z.object({
  customer_name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(60),
  contact: z.string().trim().max(160).optional(),
  website_url: z.string().trim().max(300).optional(),
  path: z.enum(["ready_made", "built_for_you", "learn_to_build"]).default("built_for_you"),
  deliverable_type: z.enum(["content", "media", "app", "agent"]).default("app"),
  device: z.enum(["phone", "mac", "pc"]).default("phone"),
  notes: z.string().max(4000).optional(),
});

const SettingsPatchSchema = z.object({
  llm_provider: z.enum(["local", "openai", "openrouter", "ollama", "gemini", "anthropic", "custom"]).optional(),
  llm_base_url: z.string().trim().max(300).optional(),
  llm_model: z.string().trim().max(120).optional(),
  image_model: z.string().trim().max(120).optional(),
  llm_api_key: z.string().trim().max(300).optional(),
  reviewer_name: z.string().trim().max(80).optional(),
  membrane_enabled: z.boolean().optional(),
  provider_keys: z.record(z.string().max(300)).optional(),
  provider_urls: z.record(z.string().max(300)).optional(),
  rotate_webhook_secret: z.boolean().optional(),
});

const MembraneTestSchema = z.object({
  text: z.string().min(1).max(8000),
});

const CrystallizeInduceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).optional(),
  domain: z.enum(["software", "media", "research", "agentic"]).default("agentic"),
  params_schema: z.record(z.any()).optional(),
  pos: z.array(z.object({ task: z.string().min(3), input: z.record(z.any()) })).min(2),
  neg: z.array(z.object({ task: z.string().min(3) })).default([]),
});

const CrystallizeRouteSchema = z.object({
  task: z.string().trim().min(3).max(2000),
});

function getOrCreateWebhookSecret(db) {
  const envSecret = (process.env.FRAYMUS_WEBHOOK_SECRET || "").trim();
  if (envSecret) return envSecret;
  const saved = db.getSettings();
  if (saved.webhook_secret) return saved.webhook_secret;
  const fresh = `whsec_${crypto.randomBytes(18).toString("hex")}`;
  db.setSettings({ webhook_secret: fresh });
  return fresh;
}

function sanitizeSettingsResponse(db) {
  const saved = db.getSettings();
  const resolved = resolveProviderConfig(saved);
  const kp = getOrCreateAgencyKeypair(db);
  const webhookSecret = getOrCreateWebhookSecret(db);
  const providerKeys = saved.provider_keys || {};
  const providerVault = {};
  for (const p of ["openai", "anthropic", "gemini", "openrouter", "ollama", "custom"]) {
    const raw =
      (providerKeys[p] || "").trim() ||
      (p === "openai" ? process.env.OPENAI_API_KEY || "" : "") ||
      (p === "anthropic" ? process.env.ANTHROPIC_API_KEY || "" : "") ||
      (p === "gemini" ? process.env.GEMINI_API_KEY || "" : "") ||
      (p === "openrouter" ? process.env.OPENROUTER_API_KEY || "" : "");
    providerVault[p] = {
      configured: p === "ollama" ? true : Boolean(raw),
      preview: raw ? `••••${raw.slice(-4)}` : "",
      base_url: saved.provider_urls?.[p] || "",
    };
  }
  return {
    llm_provider: saved.llm_provider || resolved.configuredProvider || "local",
    active_provider: resolved.provider,
    llm_base_url: saved.llm_base_url ?? resolved.baseUrl,
    llm_model: saved.llm_model ?? resolved.model,
    image_model: saved.image_model ?? resolved.imageModel,
    has_api_key: resolved.hasApiKey,
    api_key_preview: resolved.apiKey ? `••••${resolved.apiKey.slice(-4)}` : "",
    is_external: resolved.isExternal,
    reviewer_name: saved.reviewer_name || "Local Reviewer",
    membrane_enabled: saved.membrane_enabled !== false,
    sva_fx_id: kp.fxId,
    sva_public_key_hex: kp.publicKeyHex,
    webhook_secret: webhookSecret,
    provider_vault: providerVault,
    auth_required: Boolean((process.env.FRAYMUS_ACCESS_KEY || "").trim()),
  };
}

export function createAppServer({
  dbPath = process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db"),
  mediaDir = path.join(ROOT_DIR, "data", "media"),
  distDir = path.join(ROOT_DIR, "dist"),
} = {}) {
  const resolvedDistDir = path.resolve(distDir);
  const db = createDatabase(dbPath);
  db.seedWorkspaceIfEmpty();
  recoverStuckRenderJobs(db, mediaDir);
  const mcpHandler = createFraymusMcpHandler({ getDb: () => db, mediaDir });

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const pathname = urlObj.pathname;
      const method = req.method || "GET";

      // ------------------------------------------------- Open Agentic Web (MVP Profile 0.3 / MIT NANDA / A2A)
      if (method === "GET" && (pathname === "/.well-known/agent-card.json" || pathname === "/agent-manifest.json")) {
        const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
        const body =
          pathname === "/.well-known/agent-card.json"
            ? buildAgentCardJson(db, { origin })
            : buildAgentManifestJson(db, { origin });
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store",
        });
        res.end(JSON.stringify(body, null, 2));
        return;
      }

      // ------------------------------------------------- Public No-Login Discovery Lead Funnel (v6.9.0) & Sovereign Showcase (v8.3.0)
      if (method === "GET" && pathname === "/showcase") {
        const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(buildPublicShowcaseHtmlCore(db, mediaDir, { origin }));
        return;
      }
      if (method === "GET" && pathname === "/intake") {
        const src = urlObj.searchParams.get("src") || "biz-f";
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(buildPublicIntakeHtml({ src }));
        return;
      }
      if (method === "POST" && pathname === "/api/leads") {
        const body = await readJsonBody(req, 32_000);
        const ip = String(req.socket?.remoteAddress || "127.0.0.1");
        const out = capturePublicLeadCore(db, { ip, body: body || {} });
        if (process.env.FRAYMUS_ALLOW_PUBLIC_WORKFLOW_TRIGGERS === "1" && out?.bus_event) {
          dispatchEventWorkflows(db, [out.bus_event], 0, out.bus_event.payload_summary).catch(() => {});
        }
        return sendJson(res, 201, out);
      }

      // ------------------------------------------------- Streamable HTTP MCP Endpoint (v9.0.0 · 16 Tools)
      if (method === "POST" && pathname === "/mcp") {
        if (!isAuthorized(req)) {
          return sendJson(res, 401, { error: "Unauthorized: valid FRAYMUS_ACCESS_KEY required" });
        }
        const rpcReq = await readJsonBody(req);
        const rpcRes = await mcpHandler.handleJsonRpc(rpcReq);
        if (!rpcRes) {
          res.writeHead(202, { "Cache-Control": "no-store" });
          res.end();
          return;
        }
        return sendJson(res, 200, rpcRes);
      }

      // ------------------------------------------------- A2A JSON-RPC Task Endpoint (v9.0.0)
      if (method === "POST" && pathname === "/a2a") {
        if (!isAuthorized(req)) {
          return sendJson(res, 401, { error: "Unauthorized: valid FRAYMUS_ACCESS_KEY required" });
        }
        const rpcReq = await readJsonBody(req);
        const { id, method: rpcMethod, params } = rpcReq || {};
        if (rpcMethod === "tasks/send") {
          const taskId = String(params?.id || `a2a_${crypto.randomBytes(5).toString("hex")}`);
          const textParts = Array.isArray(params?.message?.parts)
            ? params.message.parts.filter((p) => p && typeof p.text === "string").map((p) => p.text)
            : [];
          const prompt = String(params?.prompt || textParts.join("\n") || "Synthesize FRAYMUS verification brief.");
          const taskMode = ["software", "media", "research"].includes(params?.task_mode) ? params.task_mode : "software";
          const chainRes = await runChainCore(db, { prompt, task_mode: taskMode });
          const task = {
            id: taskId,
            status: { state: "completed", timestamp: new Date().toISOString() },
            artifacts: [
              {
                name: chainRes.run.title,
                parts: [{ type: "text", text: chainRes.run.final_artifact }],
                metadata: {
                  run_id: chainRes.run.id,
                  jev_status: chainRes.run.jev_status,
                  jev_score: chainRes.run.jev_score,
                  fx_id: chainRes.sva?.fxId || "",
                },
              },
            ],
          };
          saveA2aTask(db, task);
          return sendJson(res, 200, { jsonrpc: "2.0", id: id ?? null, result: task });
        }
        if (rpcMethod === "tasks/get") {
          const taskId = String(params?.id || "");
          const task = loadA2aTask(db, taskId);
          if (!task) {
            return sendJson(res, 200, {
              jsonrpc: "2.0",
              id: id ?? null,
              error: { code: -32004, message: `Task "${taskId}" not found` },
            });
          }
          return sendJson(res, 200, { jsonrpc: "2.0", id: id ?? null, result: task });
        }
        return sendJson(res, 200, {
          jsonrpc: "2.0",
          id: id ?? null,
          error: { code: -32601, message: `Unsupported A2A method: ${rpcMethod}` },
        });
      }

      // ------------------------------------------------- Health
      if (method === "GET" && pathname === "/api/health") {
        const saved = db.getSettings();
        const provider = resolveProviderConfig(saved);
        const kp = getOrCreateAgencyKeypair(db);
        return sendJson(res, 200, {
          ok: true,
          app: "fraymus-logic-agent",
          version: "9.2.0",
          sva_gate: "@eyeoverthink/sva-gate",
          fx_id: kp.fxId,
          mcp_tools: 21,
          async_ffmpeg: getAsyncFfmpegStats(),
          membrane_enabled: saved.membrane_enabled !== false,
          provider: provider.provider,
          model: provider.model,
          auth_required: Boolean((process.env.FRAYMUS_ACCESS_KEY || "").trim()),
        });
      }

      // ------------------------------------------------- Media Files (Hardened HTTP 206 Byte-Range Streaming)
      if (method === "GET" && pathname.startsWith("/api/media-files/")) {
        const rawName = pathname.slice("/api/media-files/".length);
        let decodedName = rawName;
        try {
          decodedName = decodeURIComponent(rawName);
        } catch {
          return sendJson(res, 400, { error: "Invalid filename encoding" });
        }
        const filename = path.basename(decodedName);
        if (!filename || filename !== decodedName || filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
          return sendJson(res, 400, { error: "Invalid filename" });
        }
        // Never expose cold-backup archives or database exports on the public media route
        if (/(_fraymus_backup\.zip|_DATABASE_EXPORT\.json|_SNAPSHOT_MANIFEST\.json)$/i.test(filename)) {
          return sendJson(res, 403, { error: "Backup snapshots require authenticated /api/media/backup-sync/download/:filename" });
        }
        // When FRAYMUS_ACCESS_KEY is configured, restrict unauthenticated /api/media-files/* strictly to publisher-owned portal/showcase basenames (never feedback/notes)
        const authConfigured = Boolean((process.env.FRAYMUS_ACCESS_KEY || "").trim());
        if (authConfigured && !isAuthorized(req)) {
          const publicBasenames = collectPublicMediaBasenames(db);
          if (!publicBasenames.has(filename)) {
            return sendJson(res, 401, { error: "Unauthorized: private media file requires valid FRAYMUS_ACCESS_KEY" });
          }
        }
        const filePath = path.join(mediaDir, filename);
        if (!fs.existsSync(filePath)) return sendJson(res, 404, { error: "Media file not found" });
        const stat = fs.statSync(filePath);
        if (!stat.isFile()) return sendJson(res, 404, { error: "Media file not found" });

        const ext = path.extname(filename).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";
        const totalSize = stat.size;
        const safeHeaders = {
          "X-Content-Type-Options": "nosniff",
        };
        const isActiveHtmlOrScript = ext === ".html" || ext === ".htm" || ext === ".js" || ext === ".mjs";
        const isSvgOrXml = ext === ".svg" || ext === ".xml";
        if (isActiveHtmlOrScript || isSvgOrXml) {
          safeHeaders["Content-Security-Policy"] =
            "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'";
        }
        if (isActiveHtmlOrScript) {
          const safeAttachName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
          safeHeaders["Content-Disposition"] = `attachment; filename="${safeAttachName}"`;
        }

        const pipeSafeStream = (opts) => {
          const stream = opts ? fs.createReadStream(filePath, opts) : fs.createReadStream(filePath);
          res.on("close", () => {
            if (!stream.destroyed) stream.destroy();
          });
          stream.on("error", () => {
            if (!res.headersSent) {
              res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
              res.end(JSON.stringify({ error: "Media stream error" }));
            } else {
              res.destroy();
            }
          });
          stream.pipe(res);
        };

        const rangeHeader = req.headers.range;
        if (rangeHeader && typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
          const rm = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
          if (!rm || (!rm[1] && !rm[2]) || totalSize === 0) {
            res.writeHead(416, { "Content-Range": `bytes */${totalSize}`, ...safeHeaders });
            res.end();
            return;
          }
          let start;
          let end;
          if (rm[1] === "") {
            // Suffix range: bytes=-N
            const suffix = Number.parseInt(rm[2], 10);
            if (!Number.isFinite(suffix) || suffix <= 0) {
              res.writeHead(416, { "Content-Range": `bytes */${totalSize}`, ...safeHeaders });
              res.end();
              return;
            }
            start = Math.max(0, totalSize - suffix);
            end = totalSize - 1;
          } else {
            start = Number.parseInt(rm[1], 10);
            end = rm[2] === "" ? totalSize - 1 : Math.min(totalSize - 1, Number.parseInt(rm[2], 10));
          }
          if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
            res.writeHead(416, { "Content-Range": `bytes */${totalSize}`, ...safeHeaders });
            res.end();
            return;
          }
          res.writeHead(206, {
            ...safeHeaders,
            "Content-Range": `bytes ${start}-${end}/${totalSize}`,
            "Accept-Ranges": "bytes",
            "Content-Length": end - start + 1,
            "Content-Type": contentType,
          });
          pipeSafeStream({ start, end });
          return;
        }
        res.writeHead(200, {
          ...safeHeaders,
          "Content-Type": contentType,
          "Content-Length": totalSize,
          "Accept-Ranges": "bytes",
        });
        pipeSafeStream();
        return;
      }

      // ------------------------------------------------- External Webhook Ingress (Zero-Polling Triggers)
      const webhookMatch = pathname.match(/^\/api\/webhooks\/([a-zA-Z0-9._-]+)$/);
      if (method === "POST" && webhookMatch) {
        const expectedSecret = getOrCreateWebhookSecret(db);
        const suppliedSecret =
          String(req.headers["x-webhook-secret"] || urlObj.searchParams.get("secret") || "").trim();
        if (!safeSecretEqual(suppliedSecret, expectedSecret)) {
          return sendJson(res, 401, { error: "Invalid or missing webhook secret (use X-Webhook-Secret header)" });
        }
        const eventType = webhookMatch[1];
        const body = await readJsonBody(req);
        const payloadText =
          typeof body?.summary === "string" && body.summary.trim()
            ? body.summary.trim()
            : JSON.stringify(body).slice(0, 1200);
        const busEvent = db.createBusEvent({
          event_type: eventType,
          chain_run_id: "",
          source_system: "webhook",
          severity: "info",
          payload_summary: `Webhook "${eventType}" received: ${payloadText.slice(0, 260)}`,
        });
        const triggered = await dispatchEventWorkflows(db, [busEvent], 0, payloadText);
        return sendJson(res, 200, {
          ok: true,
          event: busEvent,
          triggered_workflows: triggered,
        });
      }

      // Serve standalone Mobile Phone-to-Blender Cinema Viewfinder (v3.4.0)
      if (method === "GET" && pathname === "/phone-cam") {
        const sid = urlObj.searchParams.get("session") || "";
        const sess = sid ? getPhoneCamSession(sid) : null;
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(buildPhoneCamMobileHtml(sid, sess?.scene_id || "podcast-studio"));
        return;
      }

      // Serve standalone Sovereign Premiere Client Screening Room & Client Sign-Off/Verify (v4.1.0)
      const premiereViewMatch = pathname.match(/^\/premiere\/([^/]+)$/);
      if (method === "GET" && premiereViewMatch) {
        const slug = decodeURIComponent(premiereViewMatch[1]);
        const portal = getPremierePortalBySlug(db, slug);
        if (!portal) {
          res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
          res.end("<h1>404 — Premiere Screening Room not found</h1>");
          return;
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(buildPremierePortalHtml(portal));
        return;
      }
      const premiereVerifyPublic = pathname.match(/^\/api\/media\/premieres\/([^/]+)\/verify$/);
      if (method === "POST" && premiereVerifyPublic) {
        const slug = decodeURIComponent(premiereVerifyPublic[1]);
        return sendJson(res, 200, verifyPremierePortalCore(db, mediaDir, slug));
      }
      const premiereFeedbackPublic = pathname.match(/^\/api\/media\/premieres\/([^/]+)\/feedback$/);
      if (method === "POST" && premiereFeedbackPublic) {
        const ip = String(req.socket?.remoteAddress || "127.0.0.1");
        if (!checkFeedbackRateLimit(ip)) {
          return sendJson(res, 429, { error: "Rate limit exceeded for premiere feedback" });
        }
        const slug = decodeURIComponent(premiereFeedbackPublic[1]);
        const body = await readJsonBody(req, 16_000);
        const clientToken = String(urlObj.searchParams.get("token") || body?.client_token || "").trim();
        const out = recordPremiereFeedbackCore(db, slug, { ...(body || {}), client_token: clientToken });
        if (process.env.FRAYMUS_ALLOW_PUBLIC_WORKFLOW_TRIGGERS === "1" && out?.bus_event) {
          dispatchEventWorkflows(db, [out.bus_event], 0, out.bus_event.payload_summary).catch(() => {});
        }
        return sendJson(res, 200, out);
      }

      // ------------------------------------------------- API Auth Guard
      if (pathname.startsWith("/api/")) {
        if (!isAuthorized(req)) {
          return sendJson(res, 401, { error: "Unauthorized: valid FRAYMUS_ACCESS_KEY required" });
        }

        // Settings
        if (method === "GET" && pathname === "/api/settings") {
          return sendJson(res, 200, sanitizeSettingsResponse(db));
        }
        if (method === "PUT" && pathname === "/api/settings") {
          const body = SettingsPatchSchema.parse(await readJsonBody(req));
          const existing = db.getSettings();
          const patch = { ...body };
          delete patch.rotate_webhook_secret;
          if (patch.llm_api_key === "") delete patch.llm_api_key;
          if (body.provider_keys) {
            const mergedKeys = { ...(existing.provider_keys || {}) };
            for (const [k, v] of Object.entries(body.provider_keys)) {
              if (typeof v === "string" && v.trim()) mergedKeys[k] = v.trim();
            }
            patch.provider_keys = mergedKeys;
          }
          if (body.provider_urls) {
            const mergedUrls = { ...(existing.provider_urls || {}) };
            for (const [k, v] of Object.entries(body.provider_urls)) {
              if (typeof v === "string") mergedUrls[k] = v.trim();
            }
            patch.provider_urls = mergedUrls;
          }
          if (body.rotate_webhook_secret) {
            patch.webhook_secret = `whsec_${crypto.randomBytes(18).toString("hex")}`;
          }
          db.setSettings(patch);
          return sendJson(res, 200, sanitizeSettingsResponse(db));
        }
        if (method === "POST" && pathname === "/api/settings/test") {
          const config = resolveProviderConfig(db.getSettings());
          const result = await testProviderConnection(config);
          return sendJson(res, 200, result);
        }
        if (method === "GET" && pathname === "/api/export") {
          return sendJson(res, 200, db.exportWorkspace());
        }

        // Runs
        if (method === "GET" && pathname === "/api/runs") {
          const limit = Math.min(100, Number(urlObj.searchParams.get("limit")) || 20);
          const status = urlObj.searchParams.get("status") || undefined;
          return sendJson(res, 200, { items: db.listChainRuns({ limit, status }) });
        }
        if (method === "POST" && pathname === "/api/runs/execute") {
          const data = ExecuteChainSchema.parse(await readJsonBody(req));
          const result = await runChainCore(db, data);
          return sendJson(res, 200, result);
        }
        const voteMatch = pathname.match(/^\/api\/runs\/([^/]+)\/vote$/);
        if (method === "POST" && voteMatch) {
          const body = VoteSchema.parse(await readJsonBody(req));
          const saved = db.getSettings();
          const result = castJevVoteCore(db, {
            chain_run_id: decodeURIComponent(voteMatch[1]),
            verdict: body.verdict,
            rationale: body.rationale,
            reviewer_name: body.reviewer_name || saved.reviewer_name || "Local Reviewer",
          });
          return sendJson(res, 200, result);
        }
        const forgeMatch = pathname.match(/^\/api\/runs\/([^/]+)\/forge$/);
        if (method === "POST" && forgeMatch) {
          const body = ForgeSchema.parse(await readJsonBody(req));
          const result = await forgeFromChainRunCore(db, {
            chain_run_id: decodeURIComponent(forgeMatch[1]),
            target: body.target,
          });
          return sendJson(res, 200, result);
        }
        const launchPackMatch = pathname.match(/^\/api\/runs\/([^/]+)\/launch-pack$/);
        if (method === "POST" && launchPackMatch) {
          const body = await readJsonBody(req);
          const result = await generateLaunchPackFromRunCore(db, mediaDir, {
            chain_run_id: decodeURIComponent(launchPackMatch[1]),
            mode: ["instant", "hyperframes-30fps", "gpu-short"].includes(body?.mode) ? body.mode : "instant",
            motion_mode: ["kenburns", "hybrid-wan22", "full-wan22"].includes(body?.motion_mode)
              ? body.motion_mode
              : "kenburns",
            voice: body?.voice || "en-US-AndrewMultilingualNeural",
            customer_name: body?.customer_name || "",
          });
          return sendJson(res, 201, result);
        }
        const verifyReceiptMatch = pathname.match(/^\/api\/runs\/([^/]+)\/verify-receipt$/);
        if (method === "POST" && verifyReceiptMatch) {
          const run = db.getChainRun(decodeURIComponent(verifyReceiptMatch[1]));
          if (!run) return sendJson(res, 404, { error: "Chain run not found" });
          return sendJson(res, 200, verifyStoredRunReceipt(run));
        }

        // FRAYMUS v9.2.0 — Inline Plan Annotations (Plannotator Pattern)
        const annItemMatch = pathname.match(/^\/api\/runs\/([^/]+)\/annotations\/([^/]+)$/);
        if (annItemMatch) {
          const annId = decodeURIComponent(annItemMatch[2]);
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const updated = db.updateRunAnnotation(annId, body || {});
            if (!updated) return sendJson(res, 404, { error: "Annotation not found" });
            return sendJson(res, 200, { ok: true, annotation: updated });
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteRunAnnotation(annId));
          }
        }
        const annRunMatch = pathname.match(/^\/api\/runs\/([^/]+)\/annotations$/);
        if (annRunMatch) {
          const runId = decodeURIComponent(annRunMatch[1]);
          if (method === "GET") {
            return sendJson(res, 200, { ok: true, items: db.listRunAnnotations(runId) });
          }
          if (method === "POST") {
            const body = await readJsonBody(req);
            return sendJson(res, 201, addRunAnnotationCore(db, runId, body || {}));
          }
        }

        // SVA Privacy Membrane live tester
        if (method === "POST" && pathname === "/api/sva/membrane-test") {
          const { text } = MembraneTestSchema.parse(await readJsonBody(req));
          const sealed = screenAndSealText(text, { enabled: true });
          const restored = sealed.session ? sealed.session.unseal(sealed.sealedText) : sealed.sealedText;
          return sendJson(res, 200, {
            sealed_text: sealed.sealedText,
            restored_text: restored,
            stats: sealed.stats,
          });
        }

        // Zero-LLM Skill Crystallizer (@eyeoverthink/sva-gate/skill)
        if (method === "GET" && pathname === "/api/crystallizer") {
          return sendJson(res, 200, { items: db.listCrystallizedSkills() });
        }
        if (method === "POST" && pathname === "/api/crystallizer/induce") {
          const body = CrystallizeInduceSchema.parse(await readJsonBody(req));
          const resInduce = crystallizeSkill({
            name: body.name,
            description: body.description,
            pos: body.pos,
            neg: body.neg,
            paramsSchema: body.params_schema || {},
          });
          if (!resInduce.ok) {
            return sendJson(res, 400, { error: resInduce.error });
          }
          const created = db.createCrystallizedSkill({
            name: body.name,
            description: body.description || "",
            domain: body.domain,
            params_schema_json: JSON.stringify(body.params_schema || {}),
            pos_json: JSON.stringify(body.pos),
            neg_json: JSON.stringify(body.neg),
            spec_json: JSON.stringify(resInduce.spec),
            loo_passed: resInduce.leaveOneOut.passed,
            loo_total: resInduce.leaveOneOut.total,
          });
          db.createBusEvent({
            event_type: "sva.skill.crystallized",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `Crystallized zero-LLM skill "${created.name}" (${created.loo_passed}/${created.loo_total} LOO verified).`,
          });
          return sendJson(res, 201, { skill: created, leaveOneOut: resInduce.leaveOneOut });
        }
        const routeSkillMatch = pathname.match(/^\/api\/crystallizer\/([^/]+)\/route$/);
        if (method === "POST" && routeSkillMatch) {
          const id = decodeURIComponent(routeSkillMatch[1]);
          const skillRec = db.getCrystallizedSkill(id);
          if (!skillRec) return sendJson(res, 404, { error: "Crystallized skill not found" });
          const { task } = CrystallizeRouteSchema.parse(await readJsonBody(req));
          const outcome = routeWithCrystallizedSkill(skillRec, task);
          const updatedSkill = db.recordCrystallizedSkillStat(id, outcome.matched);
          return sendJson(res, 200, { ...outcome, skill: updatedSkill });
        }
        const delSkillMatch = pathname.match(/^\/api\/crystallizer\/([^/]+)$/);
        if (method === "DELETE" && delSkillMatch) {
          return sendJson(res, 200, db.deleteCrystallizedSkill(decodeURIComponent(delSkillMatch[1])));
        }

        // Ledger
        if (method === "GET" && pathname === "/api/ledger") {
          const chain_run_id = urlObj.searchParams.get("chain_run_id") || undefined;
          const entry_type = urlObj.searchParams.get("entry_type") || undefined;
          const never_drop = urlObj.searchParams.get("never_drop") === "true" ? true : undefined;
          const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 60);
          return sendJson(res, 200, {
            items: db.listLedgerEntries({ chain_run_id, entry_type, never_drop, limit }),
          });
        }
        const promoteMatch = pathname.match(/^\/api\/ledger\/([^/]+)\/promote$/);
        if (method === "POST" && promoteMatch) {
          const result = promoteLedgerToMemoryCore(db, decodeURIComponent(promoteMatch[1]));
          return sendJson(res, 200, result);
        }

        // Local Ollama Discovery & Auto-Wire Fleet (v2.5.0)
        if (method === "GET" && pathname === "/api/ollama/models") {
          return sendJson(res, 200, await probeOllamaModels(db.getSettings()));
        }
        if (method === "POST" && pathname === "/api/fleet/wire-ollama") {
          const body = await readJsonBody(req);
          const wired = await wireLocalOllamaFleet(db, {
            setGlobalProvider: Boolean(body?.set_global_provider),
          });
          return sendJson(res, 200, wired);
        }

        // Fleet (AgentSlot)
        if (method === "GET" && pathname === "/api/fleet") {
          const role = urlObj.searchParams.get("role") || undefined;
          const domain = urlObj.searchParams.get("domain") || undefined;
          return sendJson(res, 200, { items: db.listAgentSlots({ role, domain }) });
        }
        if (method === "POST" && pathname === "/api/fleet") {
          const body = AgentCreateSchema.parse(await readJsonBody(req));
          const created = db.createAgentSlot({
            ...body,
            jev_weight: body.jev_weight ?? 1.0,
            is_active: true,
            is_forged: false,
            runs_completed: 0,
          });
          return sendJson(res, 201, created);
        }
        const fleetItemMatch = pathname.match(/^\/api\/fleet\/([^/]+)$/);
        if (fleetItemMatch) {
          const id = decodeURIComponent(fleetItemMatch[1]);
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const updated = db.updateAgentSlot(id, body);
            if (!updated) return sendJson(res, 404, { error: "Agent slot not found" });
            return sendJson(res, 200, updated);
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteAgentSlot(id));
          }
        }

        // Workflows
        if (method === "GET" && pathname === "/api/workflows") {
          return sendJson(res, 200, { items: db.listWorkflowNodes() });
        }
        if (method === "POST" && pathname === "/api/workflows") {
          const body = WorkflowCreateSchema.parse(await readJsonBody(req));
          const created = db.createWorkflowNode({
            ...body,
            auto_promote_memory: body.auto_promote_memory ?? true,
            auto_verify_fossil: body.auto_verify_fossil ?? true,
            jev_threshold: body.jev_threshold ?? 0.85,
            status: "active",
            run_count: 0,
          });
          return sendJson(res, 201, created);
        }
        const wfRunMatch = pathname.match(/^\/api\/workflows\/([^/]+)\/run$/);
        if (method === "POST" && wfRunMatch) {
          const result = await runWorkflowNodeCore(db, decodeURIComponent(wfRunMatch[1]));
          return sendJson(res, 200, result);
        }
        const wfItemMatch = pathname.match(/^\/api\/workflows\/([^/]+)$/);
        if (wfItemMatch) {
          const id = decodeURIComponent(wfItemMatch[1]);
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const updated = db.updateWorkflowNode(id, body);
            if (!updated) return sendJson(res, 404, { error: "Workflow not found" });
            return sendJson(res, 200, updated);
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteWorkflowNode(id));
          }
        }

        // Bus Events
        if (method === "GET" && pathname === "/api/bus") {
          const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 50);
          return sendJson(res, 200, { items: db.listBusEvents({ limit }) });
        }

        // Intelligence Stack
        if (method === "GET" && pathname === "/api/stack") {
          const stack_type = urlObj.searchParams.get("stack_type") || undefined;
          const limit = Math.min(200, Number(urlObj.searchParams.get("limit")) || 60);
          return sendJson(res, 200, { items: db.listIntelligenceArtifacts({ stack_type, limit }) });
        }

        // Media Forge & Pro Interactive Studio (v3.2.0)
        if (method === "GET" && pathname === "/api/media/capabilities") {
          const comfy = await probeComfyUI();
          const blender = probeBlender();
          return sendJson(res, 200, {
            ...detectMediaCapabilities(),
            comfy_gpu: comfy,
            blender,
            blender_scenes: BLENDER_SCENE_PRESETS,
            blender_cameras: BLENDER_CAMERA_RIGS,
            live_action_looks: LIVE_ACTION_LOOKS,
            sheet_styles: SHEET_STYLE_PRESETS,
            location_presets: LOCATION_SHEET_PRESETS,
            voice_presets: VOICE_PRESETS,
            motion_modes: MOTION_MODES,
            look_presets: CINEMA_LOOK_PRESETS,
            aspect_geometry: ASPECT_GEOMETRY,
            caption_styles: CAPTION_STYLES,
            video_transitions: VIDEO_TRANSITIONS,
            camera_motions: CAMERA_MOTIONS,
            avatar_rigs: AVATAR_RIGS,
            avatar_emotions: AVATAR_EMOTIONS,
            avatar_stages: AVATAR_STAGES,
            twin_styles: TWIN_STYLE_PRESETS,
            backdrop_presets: BACKDROP_PRESETS,
            shaped_presets: SHAPED_MASK_PRESETS,
            band_lessons: BAND_LESSONS,
            node_registry: FREE_NODE_REGISTRY,
            default_graph: DEFAULT_ENHANCE_GRAPH,
            shorts_rules: DEFAULT_RULES,
            default_cast: DEFAULT_CAST,
            hyperframes_presets: HYPERFRAMES_PRESETS,
          });
        }

        // Creator DNA Profile (v2.7.0 — from creator-nexus)
        if (method === "GET" && pathname === "/api/creator-dna") {
          return sendJson(res, 200, { dna: getCreatorDna(db) });
        }
        if (method === "PUT" && pathname === "/api/creator-dna") {
          const body = await readJsonBody(req);
          const dna = saveCreatorDna(db, body);
          return sendJson(res, 200, { dna });
        }

        // FORGE Pitch Arena (v2.7.0 — from forge-agentic-studio + sparkEngine)
        if (method === "POST" && pathname === "/api/media/forge/arena") {
          const body = await readJsonBody(req);
          const result = await runForgePitchArena(db, {
            topic: body?.topic || "",
            goal: body?.goal || "",
          });
          db.createBusEvent({
            event_type: "forge.arena.pitched",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `FORGE Arena pitted 3 agents on "${result.topic}" -> winner "${result.winner?.title}" (${Math.round((result.winner?.jev_score || 0.9) * 100)}% JEV).`,
          });
          return sendJson(res, 200, result);
        }

        // Hypit Video Shot-by-Shot Deconstructor & Original Remixer (v2.7.0 — from creator-nexus)
        if (method === "POST" && pathname === "/api/media/hypit/analyze") {
          const body = await readJsonBody(req, 30_000_000);
          const result = await analyzeVideoWithHypit(db, mediaDir, {
            video_url: body?.video_url || "",
            video_data_url: body?.video_data_url || "",
            title: body?.title || "Reference Video",
            goal: body?.goal || "",
            transcript: body?.transcript || "",
          });
          return sendJson(res, 200, result);
        }

        // REA Evidence-Backed Reverse Engineering Workbench (v2.7.0 — from creator-nexus)
        if (method === "POST" && pathname === "/api/media/rea/teardown") {
          const body = await readJsonBody(req);
          const result = await runReaEvidenceTeardown(db, {
            mode: body?.mode || "url",
            target: body?.target || "",
            feature: body?.feature || "",
            question: body?.question || "",
            source_snippet: body?.source_snippet || "",
          });
          return sendJson(res, 200, result);
        }

        // Shaped Video Player Stacked Color+Matte H.264 Exporter (v2.7.0 — from Shaped-player)
        if (method === "POST" && pathname === "/api/media/shaped/export") {
          const body = await readJsonBody(req);
          const result = exportShapedAlphaVideo(mediaDir, {
            video_url: body?.video_url || "",
            shape: body?.shape || "arch-portal",
            title: body?.title || "Shaped Video",
          });
          db.createBusEvent({
            event_type: "studio.shaped.exported",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `Exported <shaped-player> transparent H.264 video (${result.shape}, ${result.dimensions.width}x${result.dimensions.height}).`,
          });
          return sendJson(res, 201, result);
        }

        // GlyphSmith Ed25519 Unicode Variation-Selector Stego Watermarking (v2.8.0)
        if (method === "POST" && pathname === "/api/media/glyphsmith/stamp") {
          const body = await readJsonBody(req);
          const stamped = stampProvenanceGlyph(db, {
            emoji: body?.emoji || "🎬",
            title: body?.title || "FRAYMUS Production",
            author: body?.author || "eyeoverthink",
            asset_url: body?.asset_url || "",
            note: body?.note || "",
          });
          db.createBusEvent({
            event_type: "glyphsmith.seal.stamped",
            chain_run_id: "",
            source_system: "sva_gate",
            severity: "success",
            payload_summary: `GlyphSmith stamped signed Ed25519 seal (${stamped.hidden_bytes} hidden bytes) into ${stamped.emoji}.`,
          });
          return sendJson(res, 200, stamped);
        }
        if (method === "POST" && pathname === "/api/media/glyphsmith/verify") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, verifyProvenanceGlyph(body?.text || ""));
        }

        // Fraymus-Band Autonomous Listening-Clock Groove Engine (v2.8.0)
        if (method === "POST" && pathname === "/api/media/band/jam") {
          const body = await readJsonBody(req);
          const session = runFraymusBandSession(mediaDir, {
            lesson_id: body?.lesson_id || "shuffle",
            tempo_bpm: body?.tempo_bpm,
            bars: body?.bars || 8,
            entrainment: body?.entrainment,
            seed: body?.seed,
          });
          db.createBusEvent({
            event_type: "band.session.recorded",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `Fraymus-Band recorded "${session.lesson_name}" (${session.tempo_bpm} BPM, ${session.bars} bars, 30ms room entrainment).`,
          });
          return sendJson(res, 201, session);
        }

        // Sovereign Avatar Animation & Lip-Sync Broadcast Studio (v2.9.0)
        if (method === "POST" && pathname === "/api/media/avatar/speak") {
          const body = await readJsonBody(req);
          const speech = synthesizeAvatarSpeech(mediaDir, {
            text: body?.text || "Welcome to FRAYMUS Sovereign Studio.",
            voice: body?.voice || "en-US-AndrewMultilingualNeural",
            rate: body?.rate || "+3%",
          });
          return sendJson(res, 200, speech);
        }
        if (method === "POST" && pathname === "/api/media/avatar/portrait") {
          const body = await readJsonBody(req);
          const portrait = await generateAvatarPortrait(mediaDir, {
            prompt: body?.prompt || "",
            style: body?.style || "cyber-portrait",
            offlineOnly: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, portrait);
        }
        if (method === "POST" && pathname === "/api/media/avatar/render") {
          const body = await readJsonBody(req);
          const rendered = await renderAvatarBroadcastMp4(db, mediaDir, {
            title: body?.title || "FRAYMUS Avatar Broadcast",
            script: body?.script || body?.text || "Welcome to FRAYMUS Sovereign Studio.",
            rig: body?.rig || "cyber-host",
            emotion: body?.emotion || "neutral",
            stage: body?.stage || "fraymus-portal",
            aspect: body?.aspect || "16:9",
            voice: body?.voice || "en-US-AndrewMultilingualNeural",
            caption_style: body?.caption_style ?? "gold-karaoke",
            band_lesson: body?.band_lesson ?? "shuffle",
            portrait_url: body?.portrait_url || "",
            custom_audio_url: body?.custom_audio_url || "",
            landmarks: body?.landmarks || null,
            nameplate: body?.nameplate || null,
          });
          return sendJson(res, 201, rendered);
        }

        // Real-Face Digital Twin Vault, RTX Img2Img Face Stylizer & Wan 2.2 Talking-Head Twin (v3.0.0)
        if (method === "GET" && pathname === "/api/media/avatar/twins") {
          return sendJson(res, 200, { items: listDigitalTwins(db, mediaDir), styles: TWIN_STYLE_PRESETS });
        }
        if (method === "POST" && pathname === "/api/media/avatar/twins") {
          const body = await readJsonBody(req, 22_000_000);
          const saved = saveDigitalTwin(db, mediaDir, {
            id: body?.id || "",
            name: body?.name || "My Digital Twin",
            role: body?.role || "SOVEREIGN HOST",
            data_url: body?.data_url || "",
            image_url: body?.image_url || "",
            source: body?.source || "real-photo",
            landmarks: body?.landmarks || null,
          });
          return sendJson(res, 201, saved);
        }
        const twinNeuralLoopMatch = pathname.match(/^\/api\/media\/avatar\/twins\/([^/]+)\/neural-loop$/);
        if (method === "POST" && twinNeuralLoopMatch) {
          const twinId = decodeURIComponent(twinNeuralLoopMatch[1]);
          const body = await readJsonBody(req);
          const out = await generateTwinNeuralLoopCore(db, mediaDir, {
            twin_id: twinId,
            state: body?.state || "talking",
            motion_prompt: body?.motion_prompt || "",
            force_regenerate: Boolean(body?.force_regenerate),
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, out);
        }
        const twinDelMatch = pathname.match(/^\/api\/media\/avatar\/twins\/([^/]+)$/);
        if (method === "DELETE" && twinDelMatch) {
          return sendJson(res, 200, deleteDigitalTwin(db, mediaDir, decodeURIComponent(twinDelMatch[1])));
        }
        if (method === "POST" && pathname === "/api/media/avatar/stylize") {
          const body = await readJsonBody(req);
          const styled = await stylizeFaceToDigitalTwin(db, mediaDir, {
            source_url: body?.source_url || "",
            style_id: body?.style_id || "cyber-host",
            custom_prompt: body?.custom_prompt || "",
            name: body?.name || "",
            denoise: body?.denoise,
            landmarks: body?.landmarks || null,
            offlineOnly: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, styled);
        }
        if (method === "POST" && pathname === "/api/media/avatar/twin-video") {
          const body = await readJsonBody(req);
          const result = await renderWan22TalkingTwinMp4(db, mediaDir, {
            source_url: body?.source_url || "",
            title: body?.title || "Digital Twin Broadcast",
            script: body?.script || "Welcome to FRAYMUS Sovereign Studio.",
            voice: body?.voice || "en-US-AndrewMultilingualNeural",
            aspect: body?.aspect || "9:16",
            caption_style: body?.caption_style ?? "gold-karaoke",
            band_lesson: body?.band_lesson ?? "shuffle",
            motion_prompt: body?.motion_prompt || "",
            custom_audio_url: body?.custom_audio_url || "",
          });
          return sendJson(res, 201, result);
        }
        if (method === "POST" && pathname === "/api/media/avatar/backdrop") {
          const body = await readJsonBody(req);
          const swapped = await replaceTwinStudioBackdrop(db, mediaDir, {
            source_url: body?.source_url || "",
            backdrop_id: body?.backdrop_id || "podcast-studio",
            custom_prompt: body?.custom_prompt || "",
            name: body?.name || "",
            landmarks: body?.landmarks || null,
            offlineOnly: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, swapped);
        }
        if (method === "POST" && pathname === "/api/media/avatar/voice-upload") {
          const body = await readJsonBody(req, 32_000_000);
          const voice = ingestCustomAvatarVoice(mediaDir, {
            data_url: body?.data_url || "",
            filename: body?.filename || "voice.webm",
          });
          return sendJson(res, 201, voice);
        }

        // Blender 5.3 Headless 3D Camera Previz + Blender-to-RTX Live-Action + 10-Block Director Compiler (v3.2.0)
        if (method === "POST" && pathname === "/api/media/blender/previz") {
          const body = await readJsonBody(req);
          const result = renderBlenderPrevizCore(db, mediaDir, {
            scene_id: body?.scene_id || "podcast-studio",
            camera_rig: body?.camera_rig || "handheld-walkthrough",
            lens_mm: body?.lens_mm,
            aspect: body?.aspect || "16:9",
            duration_sec: body?.duration_sec || 3,
            fps: body?.fps || 24,
            handheld_shake: body?.handheld_shake ?? 0.35,
            custom_bpy: body?.custom_bpy || "",
            custom_camera_track: Array.isArray(body?.custom_camera_track) ? body.custom_camera_track : null,
            phone_session_id: body?.phone_session_id || "",
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, result);
        }

        // Live LAN QR-Code Phone Gyro-to-Blender Handheld Camera Bridge (v3.4.0)
        if (method === "POST" && pathname === "/api/media/blender/phone/session") {
          const body = await readJsonBody(req);
          const session = await createPhoneCamSession({
            hostHeader: req.headers.host || "127.0.0.1:3002",
            scene_id: body?.scene_id || "podcast-studio",
            aspect: body?.aspect || "16:9",
            lens_mm: body?.lens_mm || 35,
          });
          return sendJson(res, 201, session);
        }
        const phoneEventsMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/events$/);
        if (method === "GET" && phoneEventsMatch) {
          const sid = decodeURIComponent(phoneEventsMatch[1]);
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          const sess = getPhoneCamSession(sid);
          res.write(`data: ${JSON.stringify({ type: "connected", session_id: sid, pose: sess?.pose || null, frame_count: sess?.recorded_frames?.length || 0 })}\n\n`);
          const unsub = subscribePhoneCamEvents(sid, (evt) => {
            try {
              res.write(`data: ${JSON.stringify(evt)}\n\n`);
            } catch {
              // ignore closed stream
            }
          });
          const keepAlive = setInterval(() => {
            try {
              res.write(": ping\n\n");
            } catch {
              clearInterval(keepAlive);
            }
          }, 15_000);
          req.on("close", () => {
            clearInterval(keepAlive);
            unsub();
          });
          return;
        }
        const phoneAddonMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/addon\.py$/);
        if (method === "GET" && phoneAddonMatch) {
          const sid = sanitizePhoneCamSessionId(decodeURIComponent(phoneAddonMatch[1]));
          const rawHost = String(req.headers.host || "127.0.0.1:3002").replace(/[\r\n"'\\<>]/g, "");
          const safeBase = sanitizePhoneCamBaseUrl(`http://${rawHost}`);
          const py = buildLiveBlenderAddonScript({ baseUrl: safeBase, sessionId: sid });
          res.writeHead(200, {
            "Content-Type": "text/x-python; charset=utf-8",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": `attachment; filename="fraymus_phone_cam_${sid}.py"`,
          });
          res.end(py);
          return;
        }
        const phonePoseMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/pose$/);
        if (method === "POST" && phonePoseMatch) {
          const sid = decodeURIComponent(phonePoseMatch[1]);
          const body = await readJsonBody(req);
          const out = updatePhoneCamPose(sid, body || {});
          if (!out) return sendJson(res, 404, { error: "Phone camera session not found" });
          return sendJson(res, 200, out);
        }
        const phoneTakeMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/take$/);
        if (method === "POST" && phoneTakeMatch) {
          const sid = decodeURIComponent(phoneTakeMatch[1]);
          const body = await readJsonBody(req, 5_000_000);
          const out = savePhoneCamTake(sid, body || {});
          if (!out) return sendJson(res, 404, { error: "Phone camera session not found" });
          db.createBusEvent({
            event_type: "studio.blender.phone_take",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `Captured handheld Phone-Cam take (${out.frame_count} keyframes, ${out.duration_sec}s) for Blender 5.3.`,
          });
          return sendJson(res, 200, out);
        }
        const phoneResetMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/reset$/);
        if (method === "POST" && phoneResetMatch) {
          const sid = decodeURIComponent(phoneResetMatch[1]);
          const out = resetPhoneCamPose(sid);
          if (!out) return sendJson(res, 404, { error: "Phone camera session not found" });
          return sendJson(res, 200, out);
        }
        const phoneGetMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)$/);
        if (method === "GET" && phoneGetMatch) {
          const sid = decodeURIComponent(phoneGetMatch[1]);
          const sess = getPhoneCamSession(sid);
          if (!sess) return sendJson(res, 404, { error: "Phone camera session not found" });
          return sendJson(res, 200, sess);
        }

        // Cast-Locked Multi-Shot Cinema Sequencer & Director's Cut Studio (v3.5.0)
        if (method === "GET" && pathname === "/api/media/cinema/sequences") {
          return sendJson(res, 200, getCinemaStudioContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/cinema/sequences") {
          const body = await readJsonBody(req);
          const seq = await createCinemaSequenceCore(db, mediaDir, body || {});
          return sendJson(res, 201, { sequence: seq });
        }
        const cinemaEventsMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)\/events$/);
        if (method === "GET" && cinemaEventsMatch) {
          const seqId = decodeURIComponent(cinemaEventsMatch[1]);
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write(`data: ${JSON.stringify({ stage: "connected", sequence_id: seqId })}\n\n`);
          const unsub = subscribeCinemaEvents(seqId, (evt) => {
            try {
              res.write(`data: ${JSON.stringify(evt)}\n\n`);
            } catch {
              // ignore closed
            }
          });
          const keepAlive = setInterval(() => {
            try {
              res.write(": ping\n\n");
            } catch {
              // ignore
            }
          }, 15_000);
          req.on("close", () => {
            clearInterval(keepAlive);
            unsub();
          });
          return;
        }
        const cinemaShotRenderMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)\/shots\/(\d+)\/render$/);
        if (method === "POST" && cinemaShotRenderMatch) {
          const seqId = decodeURIComponent(cinemaShotRenderMatch[1]);
          const shotIdx = Number(cinemaShotRenderMatch[2]);
          const body = await readJsonBody(req);
          const out = await renderCinemaShotCore(db, mediaDir, {
            sequenceId: seqId,
            shotIndex: shotIdx,
            mode: body?.mode || "full-shot",
            animate_wan22: Boolean(body?.animate_wan22),
            dual_keyframe: Boolean(body?.dual_keyframe),
            denoise: body?.denoise,
            live_prompt: body?.live_prompt || "",
            narration: body?.narration,
            phone_session_id: body?.phone_session_id,
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 200, out);
        }
        const cinemaShotsEditMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)\/shots$/);
        if (method === "PATCH" && cinemaShotsEditMatch) {
          const seqId = decodeURIComponent(cinemaShotsEditMatch[1]);
          const body = await readJsonBody(req);
          const out = await updateCinemaSequenceShotsCore(db, mediaDir, {
            sequenceId: seqId,
            action: body?.action || "update",
            shotIndex: body?.shot_index ?? body?.shotIndex ?? 1,
            patch: body?.patch || {},
            direction: body?.direction || "left",
          });
          return sendJson(res, 200, out);
        }
        const cinemaVerifyMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)\/verify$/);
        if (method === "POST" && cinemaVerifyMatch) {
          const seqId = decodeURIComponent(cinemaVerifyMatch[1]);
          const out = verifyCinemaSequenceProvenanceCore(db, mediaDir, seqId);
          return sendJson(res, 200, out);
        }
        const cinemaAssembleMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)\/assemble$/);
        if (method === "POST" && cinemaAssembleMatch) {
          const seqId = decodeURIComponent(cinemaAssembleMatch[1]);
          const body = await readJsonBody(req);
          const out = await assembleCinemaCutCore(db, mediaDir, {
            sequenceId: seqId,
            render_missing_shots: body?.render_missing_shots !== false,
            use_rtx_for_missing: body?.use_rtx_for_missing !== false,
            quality_tier: body?.quality_tier || "master-hd",
            finish_id: body?.finish_id || "35mm-kodak-halation",
            beat_sync: body?.beat_sync !== false,
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 200, out);
        }
        const cinemaDeleteMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)$/);
        if (method === "DELETE" && cinemaDeleteMatch) {
          const seqId = decodeURIComponent(cinemaDeleteMatch[1]);
          return sendJson(res, 200, deleteCinemaSequence(db, seqId));
        }

        // Sovereign Blender-by-Parts x Interactive Three.js Web Showcase Studio (v3.7.0)
        if (method === "GET" && pathname === "/api/media/parts/builds") {
          return sendJson(res, 200, getPartsStudioContext(db));
        }
        if (method === "POST" && pathname === "/api/media/parts/ortho-sheet") {
          const body = await readJsonBody(req);
          const out = await generateOrthoFlatSheetCore(db, mediaDir, {
            preset_id: body?.preset_id || "sovereign-turbofan-engine",
            concept: body?.concept || "",
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, out);
        }
        if (method === "POST" && pathname === "/api/media/parts/audit") {
          const body = await readJsonBody(req, 5_000_000);
          const audit = auditPartsSpec(body?.parts_spec || body || {});
          return sendJson(res, 200, audit);
        }
        if (method === "POST" && pathname === "/api/media/parts/build") {
          const body = await readJsonBody(req, 5_000_000);
          const build = buildBlenderByPartsCore(db, mediaDir, {
            preset_id: body?.preset_id || "sovereign-turbofan-engine",
            parts_spec: body?.parts_spec || null,
            ortho_sheet_url: body?.ortho_sheet_url || "",
            render_turntable: Boolean(body?.render_turntable),
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, { build });
        }
        if (method === "POST" && pathname === "/api/media/parts/judge") {
          const body = await readJsonBody(req);
          const out = await runBlindJudgeAuditCore(db, { build_id: body?.build_id || "" });
          return sendJson(res, 200, out);
        }
        const partsDeleteMatch = pathname.match(/^\/api\/media\/parts\/builds\/([^/]+)$/);
        if (method === "DELETE" && partsDeleteMatch) {
          const id = decodeURIComponent(partsDeleteMatch[1]);
          return sendJson(res, 200, deletePartsBuild(db, id));
        }

        // Sovereign Showrunner, Master Style DNA & Pure Green-Screen Moving-Video Avatar Studio (v3.8.0)
        if (method === "GET" && pathname === "/api/media/showrunner/context") {
          return sendJson(res, 200, getShowrunnerContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/showrunner/style") {
          const body = await readJsonBody(req);
          const out = await synthesizeStyleDnaCore(db, body || {});
          return sendJson(res, 201, out);
        }
        if (method === "POST" && pathname === "/api/media/showrunner/episode") {
          const body = await readJsonBody(req);
          const out = await produceDialogueEpisodeCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        if (method === "POST" && pathname === "/api/media/avatar/green-composite") {
          const body = await readJsonBody(req);
          const out = await renderGreenScreenTwinVideoCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }

        // 4-Angle Camera Coverage, 7-Element UGC Product B-Roll, Blender-by-Parts Filming & 1-Click Social Multi-Export (v3.9.0)
        if (method === "GET" && pathname === "/api/media/distribution/context") {
          return sendJson(res, 200, getDistributionContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/coverage/generate") {
          const body = await readJsonBody(req);
          const out = await generateMultiAngleCoverageCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        if (method === "POST" && pathname === "/api/media/broll/generate") {
          const body = await readJsonBody(req, 28_000_000);
          const out = await renderProductBrollCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        if (method === "POST" && pathname === "/api/media/social/export-pack") {
          const body = await readJsonBody(req);
          const out = exportSocialMultiPackCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const partsFilmMatch = pathname.match(/^\/api\/media\/parts\/builds\/([^/]+)\/film$/);
        if (method === "POST" && partsFilmMatch) {
          const id = decodeURIComponent(partsFilmMatch[1]);
          const body = await readJsonBody(req);
          const out = filmPartsBuildInBlenderCore(db, mediaDir, { ...(body || {}), build_id: id });
          return sendJson(res, 201, out);
        }

        // FRAYMUS v4.0.0 — Sovereign Autonomous Film Director Agent (Brief -> Master -> Social Release Kit)
        if (method === "GET" && pathname === "/api/media/director-agent/runs") {
          const out = await getAutonomousFilmContext(db);
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/director-agent/run") {
          const body = await readJsonBody(req);
          const out = await runAutonomousFilmAgentCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const afilmEventsMatch = pathname.match(/^\/api\/media\/director-agent\/runs\/([^/]+)\/events$/);
        if (method === "GET" && afilmEventsMatch) {
          const runId = decodeURIComponent(afilmEventsMatch[1]);
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write(`data: ${JSON.stringify({ stage: "connected", run_id: runId })}\n\n`);
          const unsub = subscribeAutonomousFilmEvents(runId, (evt) => {
            try { res.write(`data: ${JSON.stringify(evt)}\n\n`); } catch { /* ignore */ }
          });
          const keepAlive = setInterval(() => {
            try { res.write(": ping\n\n"); } catch { /* ignore */ }
          }, 15_000);
          req.on("close", () => {
            clearInterval(keepAlive);
            unsub();
          });
          return;
        }
        const afilmDeleteMatch = pathname.match(/^\/api\/media\/director-agent\/runs\/([^/]+)$/);
        if (method === "DELETE" && afilmDeleteMatch) {
          const runId = decodeURIComponent(afilmDeleteMatch[1]);
          return sendJson(res, 200, deleteAutonomousFilmRun(db, runId));
        }

        // FRAYMUS v4.1.0 — Sovereign Premiere Delivery Portals & 1-Click Release Kit .zip
        if (method === "GET" && pathname === "/api/media/premieres") {
          return sendJson(res, 200, { items: listPremierePortals(db) });
        }
        if (method === "POST" && pathname === "/api/media/premieres/publish") {
          const body = await readJsonBody(req);
          const out = publishPremierePortalCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const premiereDelMatch = pathname.match(/^\/api\/media\/premieres\/([^/]+)$/);
        if (method === "DELETE" && premiereDelMatch) {
          const slug = decodeURIComponent(premiereDelMatch[1]);
          return sendJson(res, 200, deletePremierePortal(db, slug));
        }

        // FRAYMUS v4.2.0 — Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley Studio
        if (method === "GET" && pathname === "/api/media/audio-master/context") {
          const out = await getAudioMasteringContext(db, mediaDir);
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/audio-master/foley") {
          const body = await readJsonBody(req);
          const out = generateFoleyPreviewCore(mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        if (method === "POST" && pathname === "/api/media/audio-master/mix") {
          const body = await readJsonBody(req);
          const out = await masterMultiTrackAudioCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const audioMasterDelMatch = pathname.match(/^\/api\/media\/audio-master\/([^/]+)$/);
        if (method === "DELETE" && audioMasterDelMatch) {
          const id = decodeURIComponent(audioMasterDelMatch[1]);
          return sendJson(res, 200, deleteAudioMaster(db, id));
        }

        // FRAYMUS v4.3.0 — Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio
        if (method === "GET" && pathname === "/api/media/switcher/context") {
          return sendJson(res, 200, getVirtualSwitcherContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/switcher/record") {
          const body = await readJsonBody(req);
          const out = recordVirtualBroadcastCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const bcastDelMatch = pathname.match(/^\/api\/media\/switcher\/recordings\/([^/]+)$/);
        if (method === "DELETE" && bcastDelMatch) {
          const id = decodeURIComponent(bcastDelMatch[1]);
          return sendJson(res, 200, deleteBroadcastRecording(db, id));
        }

        // FRAYMUS v4.7.0 — 1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio
        if (method === "GET" && pathname === "/api/media/dubbing/context") {
          const out = await getGlobalDubbingContext(db, mediaDir);
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/dubbing/run") {
          const body = await readJsonBody(req);
          const out = await dubVideoMultiLanguageCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const dubDelMatch = pathname.match(/^\/api\/media\/dubbing\/([^/]+)$/);
        if (method === "DELETE" && dubDelMatch) {
          const id = decodeURIComponent(dubDelMatch[1]);
          return sendJson(res, 200, deleteGlobalDubRun(db, id));
        }

        // FRAYMUS v5.0.0 — 1-Click Viral Clip Extractor, 9:16 Auto-Reframe & YouTube Chapter Splitter
        if (method === "GET" && pathname === "/api/media/clips/context") {
          const out = await getViralClipsContext(db, mediaDir);
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/clips/extract") {
          const body = await readJsonBody(req);
          const out = await extractViralClipsCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const clipDelMatch = pathname.match(/^\/api\/media\/clips\/([^/]+)$/);
        if (method === "DELETE" && clipDelMatch) {
          const id = decodeURIComponent(clipDelMatch[1]);
          return sendJson(res, 200, deleteViralClipPack(db, id));
        }

        // FRAYMUS v5.1.0 — 8-Bit Retro Game Edutainment Studio & Last-Frame I2V Chaining Engine
        if (method === "GET" && pathname === "/api/media/pixel-explainer/context") {
          const out = await getPixelExplainerContext(db);
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/pixel-explainer/ideas") {
          const body = await readJsonBody(req);
          const out = await generateIdeaMatrixCore(body || {});
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/pixel-explainer/plan") {
          const body = await readJsonBody(req);
          const out = compileProductionPlanCore(body || {});
          return sendJson(res, 200, { plan: out });
        }
        if (method === "POST" && pathname === "/api/media/pixel-explainer/produce") {
          const body = await readJsonBody(req);
          const out = await producePixelExplainerCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const pxDelMatch = pathname.match(/^\/api\/media\/pixel-explainer\/([^/]+)$/);
        if (method === "DELETE" && pxDelMatch) {
          const id = decodeURIComponent(pxDelMatch[1]);
          return sendJson(res, 200, deletePixelExplainerRun(db, id));
        }

        // FRAYMUS v5.2.0 — 1-Click Faceless Channel Batch Factory & Content Calendar Autopilot
        if (method === "GET" && pathname === "/api/media/channel-batch/context") {
          return sendJson(res, 200, getChannelBatchContext(db));
        }
        if (method === "POST" && pathname === "/api/media/channel-batch/run") {
          const body = await readJsonBody(req);
          const out = await runChannelBatchCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const batchEvtMatch = pathname.match(/^\/api\/media\/channel-batch\/([^/]+)\/events$/);
        if (method === "GET" && batchEvtMatch) {
          const bId = decodeURIComponent(batchEvtMatch[1]);
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write(`data: ${JSON.stringify({ stage: "connected", batch_id: bId })}\n\n`);
          const unsub = subscribeChannelBatchEvents(bId, (evt) => {
            try { res.write(`data: ${JSON.stringify(evt)}\n\n`); } catch { /* ignore */ }
          });
          const ka = setInterval(() => {
            try { res.write(": ping\n\n"); } catch { /* ignore */ }
          }, 15_000);
          req.on("close", () => { clearInterval(ka); unsub(); });
          return;
        }
        const batchDelMatch = pathname.match(/^\/api\/media\/channel-batch\/([^/]+)$/);
        if (method === "DELETE" && batchDelMatch) {
          const id = decodeURIComponent(batchDelMatch[1]);
          return sendJson(res, 200, deleteChannelBatch(db, id));
        }

        // FRAYMUS v5.3.0 — Split-Screen Reaction, Explainer & Tutorial Studio
        if (method === "GET" && pathname === "/api/media/reaction/context") {
          return sendJson(res, 200, getReactionStudioContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/reaction/render") {
          const body = await readJsonBody(req);
          const out = await renderSplitScreenReactionCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const reactDelMatch = pathname.match(/^\/api\/media\/reaction\/([^/]+)$/);
        if (method === "DELETE" && reactDelMatch) {
          const id = decodeURIComponent(reactDelMatch[1]);
          return sendJson(res, 200, deleteReactionRender(db, id));
        }

        // FRAYMUS v5.4.0 — Sovereign CTR Thumbnail A/B Lab & Hook Title Simulator
        if (method === "GET" && pathname === "/api/media/ctr-lab/context") {
          const out = await getCtrLabContext(db, mediaDir);
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/ctr-lab/generate") {
          const body = await readJsonBody(req);
          const out = await generateCtrAbPackCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const ctrDelMatch = pathname.match(/^\/api\/media\/ctr-lab\/([^/]+)$/);
        if (method === "DELETE" && ctrDelMatch) {
          const id = decodeURIComponent(ctrDelMatch[1]);
          return sendJson(res, 200, deleteCtrAbPack(db, id));
        }

        // FRAYMUS v5.5.0 — AI Influencer Realism Lab, 24mm Phone-Cam Optical FX & 4-Stage Sovereign Voice Lock
        if (method === "GET" && pathname === "/api/media/realism-lab/context") {
          const out = await getRealismLabContext(db, mediaDir);
          return sendJson(res, 200, out);
        }
        if (method === "POST" && pathname === "/api/media/realism-lab/compile") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { spec: compileRealismJsonSpecCore(body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/realism-lab/generate") {
          const body = await readJsonBody(req);
          const out = await generateUgcRealismPersonaCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const realPersDelMatch = pathname.match(/^\/api\/media\/realism-lab\/personas\/([^/]+)$/);
        if (method === "DELETE" && realPersDelMatch) {
          return sendJson(res, 200, deleteRealismPersona(db, decodeURIComponent(realPersDelMatch[1])));
        }
        if (method === "POST" && pathname === "/api/media/realism-lab/voice-lock") {
          const body = await readJsonBody(req);
          const out = await cleanAndLockVoiceCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const vlockDelMatch = pathname.match(/^\/api\/media\/realism-lab\/voice-lock\/([^/]+)$/);
        if (method === "DELETE" && vlockDelMatch) {
          return sendJson(res, 200, deleteVoiceConsistencyRun(db, decodeURIComponent(vlockDelMatch[1])));
        }

        // FRAYMUS v5.6.0 — Sovereign Avatar Clone Timeline Director & Dual-Anchor Outfit Lock
        if (method === "GET" && pathname === "/api/media/clone-director/context") {
          return sendJson(res, 200, getCloneDirectorContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/clone-director/outfit-anchor") {
          const body = await readJsonBody(req, 16_000_000);
          return sendJson(res, 200, attachTwinOutfitAnchorCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/clone-director/compile") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { compiled: compileTimelinePromptCore(body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/clone-director/produce") {
          const body = await readJsonBody(req);
          const out = await produceCloneTimelinePackCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const cloneDelMatch = pathname.match(/^\/api\/media\/clone-director\/([^/]+)$/);
        if (method === "DELETE" && cloneDelMatch) {
          return sendJson(res, 200, deleteCloneDirectorRun(db, decodeURIComponent(cloneDelMatch[1])));
        }

        // FRAYMUS v5.7.0 — Sovereign AI Music Video Director & BPM Beat-Grid Studio
        if (method === "GET" && pathname === "/api/media/music-video/context") {
          return sendJson(res, 200, getMusicVideoContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/music-video/blueprint") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { blueprint: compileMusicVideoBlueprintCore(body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/music-video/produce") {
          const body = await readJsonBody(req);
          const out = await produceMusicVideoPackCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const mvDelMatch = pathname.match(/^\/api\/media\/music-video\/([^/]+)$/);
        if (method === "DELETE" && mvDelMatch) {
          return sendJson(res, 200, deleteMusicVideoRun(db, decodeURIComponent(mvDelMatch[1])));
        }

        // FRAYMUS v5.8.0 — Sovereign Cinematic Ad Studio, Label Authority & Ad Multiplier SKU Factory
        if (method === "GET" && pathname === "/api/media/ad-multiplier/context") {
          return sendJson(res, 200, getAdMultiplierContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/ad-multiplier/blueprint") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { blueprint: compileAdBlueprintCore(body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/ad-multiplier/produce") {
          const body = await readJsonBody(req);
          const out = await produceAdMultiplierPackCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const adDelMatch = pathname.match(/^\/api\/media\/ad-multiplier\/([^/]+)$/);
        if (method === "DELETE" && adDelMatch) {
          return sendJson(res, 200, deleteAdMultiplierPack(db, decodeURIComponent(adDelMatch[1])));
        }

        // FRAYMUS v5.9.0 — Music-First Game Trailer Architect & 8-Block Sequence Compiler
        if (method === "GET" && pathname === "/api/media/trailer/context") {
          return sendJson(res, 200, getTrailerArchitectContext(db));
        }
        if (method === "POST" && pathname === "/api/media/trailer/compile") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { compiled: compileTrailerSequenceCore(body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/trailer/draft") {
          const body = await readJsonBody(req);
          const out = await produceTrailerDraftCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const trlPatchMatch = pathname.match(/^\/api\/media\/trailer\/([^/]+)\/patch-shot$/);
        if (method === "POST" && trlPatchMatch) {
          const body = await readJsonBody(req);
          return sendJson(res, 200, patchTrailerShotCore(db, decodeURIComponent(trlPatchMatch[1]), body || {}));
        }
        const trlFinMatch = pathname.match(/^\/api\/media\/trailer\/([^/]+)\/finalize$/);
        if (method === "POST" && trlFinMatch) {
          return sendJson(res, 200, finalizeTrailer1080pCore(db, mediaDir, decodeURIComponent(trlFinMatch[1])));
        }
        const trlDelMatch = pathname.match(/^\/api\/media\/trailer\/([^/]+)$/);
        if (method === "DELETE" && trlDelMatch) {
          return sendJson(res, 200, deleteTrailerRun(db, decodeURIComponent(trlDelMatch[1])));
        }

        // FRAYMUS v6.0.0 — Sovereign 5-Skill Modular Cartoon Show Bible & Voice-Timed Episode Engine
        if (method === "GET" && pathname === "/api/media/cartoon-bible/context") {
          return sendJson(res, 200, getCartoonSkillBibleContext(db));
        }
        if (method === "POST" && pathname === "/api/media/cartoon-bible/compile") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { bible: compileCartoonShowBibleCore(body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/cartoon-bible/produce") {
          const body = await readJsonBody(req);
          const out = await produceCartoonEpisodePackCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const cbibDelMatch = pathname.match(/^\/api\/media\/cartoon-bible\/([^/]+)$/);
        if (method === "DELETE" && cbibDelMatch) {
          return sendJson(res, 200, deleteCartoonSkillBibleRun(db, decodeURIComponent(cbibDelMatch[1])));
        }

        // FRAYMUS v6.2.0 — Sovereign Multi-Track NLE & Timeline Stitcher
        if (method === "GET" && pathname === "/api/media/nle-stitcher/context") {
          return sendJson(res, 200, getNleStitcherContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/nle-stitcher/render") {
          const body = await readJsonBody(req);
          const out = await renderNleTimelineCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const nleDelMatch = pathname.match(/^\/api\/media\/nle-stitcher\/([^/]+)$/);
        if (method === "DELETE" && nleDelMatch) {
          return sendJson(res, 200, deleteNleStitcherRender(db, decodeURIComponent(nleDelMatch[1])));
        }

        // FRAYMUS v6.3.0 — 1-Click Full Launch Empire Autopilot (Master NLE -> Viral 9:16 -> Global Dub -> CTR Lab -> Premiere Portal -> Empire .zip)
        if (method === "GET" && pathname === "/api/media/launch-empire/context") {
          return sendJson(res, 200, getLaunchEmpireContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/launch-empire/run") {
          const body = await readJsonBody(req);
          const out = await runLaunchEmpireAutopilotCore(db, mediaDir, body || {});
          return sendJson(res, 201, out);
        }
        const empEvtMatch = pathname.match(/^\/api\/media\/launch-empire\/([^/]+)\/events$/);
        if (method === "GET" && empEvtMatch) {
          const lId = decodeURIComponent(empEvtMatch[1]);
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write(`data: ${JSON.stringify({ event: "connected", launch_id: lId })}\n\n`);
          const unsub = subscribeLaunchEmpireEvents(lId, (evt) => {
            try { res.write(`data: ${JSON.stringify(evt)}\n\n`); } catch { /* ignore */ }
          });
          const ka = setInterval(() => {
            try { res.write(": ping\n\n"); } catch { /* ignore */ }
          }, 15_000);
          req.on("close", () => { clearInterval(ka); unsub(); });
          return;
        }
        const empDelMatch = pathname.match(/^\/api\/media\/launch-empire\/([^/]+)$/);
        if (method === "DELETE" && empDelMatch) {
          return sendJson(res, 200, deleteLaunchEmpireRun(db, decodeURIComponent(empDelMatch[1])));
        }

        // FRAYMUS v6.4.0 — Sovereign Distribution Command, Signed Webhook Publisher & Live RTX/Vault Telemetry
        if (method === "GET" && pathname === "/api/media/distribution-command/context") {
          return sendJson(res, 200, await getDistributionCommandContext(db, mediaDir));
        }
        if (method === "GET" && pathname === "/api/media/distribution-command/telemetry") {
          return sendJson(res, 200, { telemetry: await collectHardwareTelemetry(db, mediaDir) });
        }
        if (method === "POST" && pathname === "/api/media/distribution-command/dispatch") {
          const body = await readJsonBody(req);
          const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
          const out = await dispatchDistributionCampaignCore(db, mediaDir, { base_url: origin, ...(body || {}) });
          return sendJson(res, 201, out);
        }
        if (method === "POST" && pathname === "/api/media/distribution-command/vault/prune-temp") {
          return sendJson(res, 200, pruneVaultTempFilesCore(db, mediaDir));
        }
        const vaultDelMatch = pathname.match(/^\/api\/media\/distribution-command\/vault\/([^/]+)$/);
        if (method === "DELETE" && vaultDelMatch) {
          return sendJson(res, 200, deleteVaultAssetCore(db, mediaDir, decodeURIComponent(vaultDelMatch[1])));
        }
        const distDelMatch = pathname.match(/^\/api\/media\/distribution-command\/([^/]+)$/);
        if (method === "DELETE" && distDelMatch) {
          return sendJson(res, 200, deleteDistributionDispatch(db, decodeURIComponent(distDelMatch[1])));
        }

        // FRAYMUS v6.5.0 — Sovereign Portable Studio Snapshots, Cold-Backup / Restore & Multi-Machine LAN Sync
        if (method === "GET" && pathname === "/api/media/backup-sync/context") {
          const portMatch = String(req.headers.host || "").split(":")[1] || process.env.PORT || "3002";
          return sendJson(res, 200, await getBackupSyncContext(db, mediaDir, { port: portMatch }));
        }
        if (method === "POST" && pathname === "/api/media/backup-sync/snapshot") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, createStudioSnapshotCore(db, mediaDir, body || {}));
        }
        const snapDownloadMatch = pathname.match(/^\/api\/media\/backup-sync\/download\/([^/]+)$/);
        if (method === "GET" && snapDownloadMatch) {
          const rawFile = decodeURIComponent(snapDownloadMatch[1]);
          const safeFile = path.basename(rawFile);
          if (!safeFile || safeFile !== rawFile || safeFile.includes("..") || !/\.(zip|json)$/i.test(safeFile)) {
            return sendJson(res, 400, { error: "Invalid snapshot filename" });
          }
          const backupsDir = resolvePrivateBackupsDir(mediaDir);
          let filePath = path.join(backupsDir, safeFile);
          if (!fs.existsSync(filePath)) filePath = path.join(mediaDir, safeFile); // legacy fallback
          if (!fs.existsSync(filePath)) return sendJson(res, 404, { error: "Snapshot file not found" });
          const st = fs.statSync(filePath);
          if (!st.isFile()) return sendJson(res, 404, { error: "Snapshot file not found" });
          const ext = path.extname(safeFile).toLowerCase();
          res.writeHead(200, {
            "Content-Type": ext === ".zip" ? "application/zip" : "application/json; charset=utf-8",
            "Content-Length": st.size,
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": `attachment; filename="${safeFile.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
          });
          const stream = fs.createReadStream(filePath);
          res.on("close", () => {
            if (!stream.destroyed) stream.destroy();
          });
          stream.on("error", () => res.destroy());
          stream.pipe(res);
          return;
        }
        const snapVerMatch = pathname.match(/^\/api\/media\/backup-sync\/([^/]+)\/verify$/);
        if (method === "POST" && snapVerMatch) {
          return sendJson(res, 200, { verification: verifyStudioSnapshotCore(db, mediaDir, decodeURIComponent(snapVerMatch[1])) });
        }
        const snapResMatch = pathname.match(/^\/api\/media\/backup-sync\/([^/]+)\/restore$/);
        if (method === "POST" && snapResMatch) {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { restored: restoreStudioSnapshotCore(db, mediaDir, decodeURIComponent(snapResMatch[1]), body || {}) });
        }
        const snapDelMatch = pathname.match(/^\/api\/media\/backup-sync\/([^/]+)$/);
        if (method === "DELETE" && snapDelMatch) {
          return sendJson(res, 200, deleteStudioSnapshotCore(db, mediaDir, decodeURIComponent(snapDelMatch[1])));
        }

        // FRAYMUS v6.6.0 — Sovereign Render Queue, Background Scheduler & 8-Point Self-Diagnostics
        if (method === "GET" && pathname === "/api/media/render-queue/context") {
          return sendJson(res, 200, await getRenderQueueContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/render-queue/diagnostics") {
          return sendJson(res, 200, { diagnostics: await runSelfDiagnosticsCore(db, mediaDir) });
        }
        if (method === "POST" && pathname === "/api/media/render-queue/enqueue") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, await enqueueRenderJobCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/render-queue/pause") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, setRenderQueuePausedCore(db, mediaDir, Boolean(body?.paused)));
        }
        if (method === "GET" && pathname === "/api/media/render-queue/events") {
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write(`data: ${JSON.stringify({ event: "connected" })}\n\n`);
          const unsub = subscribeRenderQueueEvents((evt) => {
            try { res.write(`data: ${JSON.stringify(evt)}\n\n`); } catch { /* ignore */ }
          });
          const ka = setInterval(() => {
            try { res.write(": ping\n\n"); } catch { /* ignore */ }
          }, 15_000);
          req.on("close", () => { clearInterval(ka); unsub(); });
          return;
        }
        const rqRetryMatch = pathname.match(/^\/api\/media\/render-queue\/([^/]+)\/retry$/);
        if (method === "POST" && rqRetryMatch) {
          return sendJson(res, 200, retryRenderJobCore(db, mediaDir, decodeURIComponent(rqRetryMatch[1])));
        }
        const rqCancelMatch = pathname.match(/^\/api\/media\/render-queue\/([^/]+)\/cancel$/);
        if (method === "POST" && rqCancelMatch) {
          return sendJson(res, 200, cancelRenderJobCore(db, decodeURIComponent(rqCancelMatch[1])));
        }
        const rqDelMatch = pathname.match(/^\/api\/media\/render-queue\/([^/]+)$/);
        if (method === "DELETE" && rqDelMatch) {
          return sendJson(res, 200, deleteRenderJobCore(db, decodeURIComponent(rqDelMatch[1])));
        }

        // FRAYMUS v6.7.0 — SVA v2.1 Security Hub, Calibrated Epistemic Judge, 14-Attack Lab & Open Agentic Web
        if (method === "GET" && pathname === "/api/media/security-hub/context") {
          const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
          return sendJson(res, 200, getSvaSecurityHubContext(db, { origin }));
        }
        if (method === "POST" && pathname === "/api/media/security-hub/scan") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { scan: runUnifiedSecurityScanCore(db, body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/security-hub/judge") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { audit: runEpistemicJudgeAudit(db, body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/security-hub/attacks") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { lab: runAll14AdversarialAttacks({ replayProtection: body?.replayProtection !== false }) });
        }

        // FRAYMUS v6.8.0 — Pro Layer Thumbnail Forge, Physical Merch & Stencil Studio & 2-Bit/Comic Recipes
        if (method === "GET" && pathname === "/api/media/creative-forge/context") {
          return sendJson(res, 200, getCreativeForgeExpansionContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/creative-forge/thumbnail") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, renderProThumbnailForgeCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/creative-forge/merch") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, generateStencilMerchPackCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/creative-forge/recipe") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, renderRetroRecipeVideoCore(db, mediaDir, body || {}));
        }

        // FRAYMUS v6.9.0 — Client Discovery Copilot, Standalone Agent Workspace Factory & ECS Mission Hub
        if (method === "GET" && pathname === "/api/media/agency-factory/context") {
          return sendJson(res, 200, getAgencyFactoryContext(db));
        }
        if (method === "POST" && pathname === "/api/media/agency-factory/discovery") {
          const body = await readJsonBody(req);
          const out = createDiscoveryBriefCore(db, body || {});
          if (out?.bus_event) dispatchEventWorkflows(db, [out.bus_event], 0, out.bus_event.payload_summary).catch(() => {});
          return sendJson(res, 201, out);
        }
        // FRAYMUS v9.0.0 — Sovereign Agency OS, Commercial Clearance, OTIO/FCPXML Export & Show Cartridges
        if (method === "POST" && pathname === "/api/agency/quote") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, generateAgencyQuoteCore(db, body || {}));
        }
        if (method === "POST" && pathname === "/api/agency/clearance") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, auditRightsClearanceCore(db, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/nle/export-otio") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, exportTimelineOtioCore(body || {}));
        }
        if (method === "GET" && pathname === "/api/media/cartridges") {
          return sendJson(res, 200, { cartridges: listShowCartridges(db) });
        }
        if (method === "POST" && pathname === "/api/media/cartridges/fork") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, forkShowCartridgeCore(db, body || {}));
        }
        const leadPromMatch = pathname.match(/^\/api\/media\/agency-factory\/leads\/([^/]+)\/promote$/);
        if (method === "POST" && leadPromMatch) {
          return sendJson(res, 200, promoteLeadToEngagementCore(db, decodeURIComponent(leadPromMatch[1])));
        }
        if (method === "POST" && pathname === "/api/media/agency-factory/workspace") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, generateAgentWorkspaceZipCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/agency-factory/ecs") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, upsertEcsModuleAuditCore(db, body || {}));
        }

        // FRAYMUS v7.0.0 — Self-Repairing "Think" Loop, Measured Model-Pool Router, Offline Cited Knowledge & RFC 6962 Merkle Proofs
        if (method === "GET" && pathname === "/api/media/intelligence-loop/context") {
          return sendJson(res, 200, await getIntelligenceLoopContext(db, mediaDir));
        }
        // FRAYMUS v9.1.0 — Antigravity Token Cache Meter & GEMINI.md Doctor
        if (method === "GET" && pathname === "/api/media/cache-meter/summary") {
          return sendJson(res, 200, getCacheMeterSummaryCore(db, { rootDir: ROOT_DIR }));
        }
        if (method === "POST" && pathname === "/api/media/cache-meter/turn") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, recordCacheMeterTurnCore(db, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/cache-meter/doctor") {
          const body = await readJsonBody(req);
          if (typeof body?.content === "string" && body.content.trim()) {
            return sendJson(res, 200, { audit: auditGeminiMdCore(body.content, { filename: body.filename || "GEMINI.md" }) });
          }
          return sendJson(res, 200, auditWorkspaceGeminiMdCore(ROOT_DIR));
        }
        if (method === "POST" && pathname === "/api/media/intelligence-loop/think") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { think: runThinkSelfRepairLoopCore(db, body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/intelligence-loop/model-pool") {
          return sendJson(res, 200, { model_pool: await probeModelPoolCore() });
        }
        if (method === "POST" && pathname === "/api/media/intelligence-loop/knowledge/query") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { result: queryOfflineKnowledgeCore(db, body || {}) });
        }
        if (method === "POST" && pathname === "/api/media/intelligence-loop/knowledge/ingest") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, ingestKnowledgeNoteCore(db, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/intelligence-loop/merkle") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, { merkle: buildAndVerifyMerkleVaultCore(db, mediaDir, body || {}) });
        }

        // FRAYMUS v9.2.0 — AG-UI SSE Stream, Async Motion Swap, Custom Vocab, Task DAG, Watchdog & Model Fit
        if (method === "POST" && pathname === "/api/ag-ui/stream") {
          const body = await readJsonBody(req);
          const runId = `agui_${crypto.randomBytes(4).toString("hex")}`;
          const threadId = String(body?.thread_id || `thread_${crypto.randomBytes(3).toString("hex")}`);
          res.writeHead(200, {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
          });
          const emitAgUi = (eventName, payload) => {
            res.write(`event: ${eventName}\n`);
            res.write(`data: ${JSON.stringify({ type: eventName, ...payload })}\n\n`);
          };
          emitAgUi("RUN_STARTED", { runId, threadId, timestamp: new Date().toISOString() });
          emitAgUi("STEP_STARTED", { stepName: "compile_dag_and_vocab" });
          const promptText = String(body?.prompt || "");
          const vocabOut = applyCustomVocabularyCore(db, { text: promptText, normalize_pii: true });
          const dagOut = Array.isArray(body?.tasks)
            ? compileParallelTaskDagCore({ tasks: body.tasks, max_concurrency: body.max_concurrency || 4 })
            : null;
          let chainResult = null;
          if (body?.execute_chain && promptText.trim()) {
            chainResult = await runChainCore(db, {
              prompt: vocabOut.rewritten_text,
              task_mode: body?.task_mode || "software",
            });
          }
          emitAgUi("STEP_FINISHED", { stepName: "compile_dag_and_vocab" });
          const msgId = `msg_${crypto.randomBytes(3).toString("hex")}`;
          emitAgUi("TEXT_MESSAGE_START", { messageId: msgId, role: "assistant" });
          emitAgUi("TEXT_MESSAGE_CONTENT", {
            messageId: msgId,
            delta: chainResult?.final_artifact || `Normalized prompt: ${vocabOut.rewritten_text}`,
          });
          emitAgUi("TEXT_MESSAGE_END", { messageId: msgId });
          emitAgUi("STATE_SNAPSHOT", {
            snapshot: {
              vocab: vocabOut,
              dag: dagOut,
              chain_run_id: chainResult?.run_id || null,
            },
          });
          emitAgUi("RUN_FINISHED", { runId, threadId, timestamp: new Date().toISOString() });
          res.end();
          return;
        }
        if (method === "GET" && pathname === "/api/system/model-fit") {
          const ramParam = urlObj.searchParams.get("ram_gb");
          const vramParam = urlObj.searchParams.get("vram_gb");
          const fit = await recommendLocalModelFitCore(db, {
            task_type: urlObj.searchParams.get("task_type") || "video",
            target_region: urlObj.searchParams.get("target_region") || "US",
            license_requirement: urlObj.searchParams.get("license_requirement") || "commercial",
            ram_gb: ramParam !== null ? Number(ramParam) : null,
            vram_gb: vramParam !== null ? Number(vramParam) : null,
          });
          return sendJson(res, 200, fit);
        }
        if (method === "POST" && pathname === "/api/system/watchdog") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, await runEngineWatchdogCore(db, body || {}));
        }
        if (method === "POST" && pathname === "/api/system/error-report") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, buildRedactedErrorReportCore(db, body || {}));
        }
        if (method === "GET" && pathname === "/api/system/ffmpeg-pool") {
          return sendJson(res, 200, {
            ok: true,
            pool: getAsyncFfmpegStats(),
            encoder_probe: await probeVideoEncoder(),
          });
        }
        if (method === "POST" && pathname === "/api/media/swap/check-mask") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, await checkMotionSwapMaskCore(db, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/swap/generate") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, await generateMotionSwapCore(db, mediaDir, body || {}));
        }
        if (method === "GET" && pathname === "/api/media/vocab") {
          return sendJson(res, 200, { ok: true, entries: getCustomVocabulary(db) });
        }
        if (method === "PUT" && pathname === "/api/media/vocab") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, saveCustomVocabularyCore(db, Array.isArray(body) ? body : body?.entries || []));
        }
        if (method === "POST" && pathname === "/api/media/vocab/apply") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, applyCustomVocabularyCore(db, body || {}));
        }
        if (method === "POST" && pathname === "/api/planner/compile-dag") {
          const body = await readJsonBody(req);
          return sendJson(res, 200, compileParallelTaskDagCore(body || {}));
        }

        // FRAYMUS v7.1.0 — Sovereign Creator Vault Importer & Real-Content Multi-Studio Benchmark
        if (method === "GET" && pathname === "/api/media/creator-vault/context") {
          return sendJson(res, 200, getCreatorVaultContext(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/creator-vault/ingest") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, await ingestCreatorVideoCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/creator-vault/ingest-starter") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, await ingestStarterPackCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/creator-vault/benchmark") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, await runCreatorBenchmarkCore(db, mediaDir, body || {}));
        }
        const cvFrameMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/extract-frame$/);
        if (method === "POST" && cvFrameMatch) {
          const body = await readJsonBody(req);
          return sendJson(res, 200, extractCreatorFrameCore(db, mediaDir, decodeURIComponent(cvFrameMatch[1]), body || {}));
        }
        const cvTwinMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/promote-twin$/);
        if (method === "POST" && cvTwinMatch) {
          const body = await readJsonBody(req);
          return sendJson(res, 201, promoteCreatorToTwinCore(db, mediaDir, decodeURIComponent(cvTwinMatch[1]), body || {}));
        }
        const cvCapMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/captions$/);
        if (method === "POST" && cvCapMatch) {
          const body = await readJsonBody(req);
          return sendJson(res, 201, extractCreatorCaptionsCore(db, mediaDir, decodeURIComponent(cvCapMatch[1]), body || {}));
        }
        const cvPremMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/publish-premiere$/);
        if (method === "POST" && cvPremMatch) {
          const body = await readJsonBody(req);
          return sendJson(
            res,
            201,
            await publishCreatorPremiereCore(db, mediaDir, decodeURIComponent(cvPremMatch[1]), body || {})
          );
        }
        const cvViralMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/viral-whisper-shorts$/);
        if (method === "POST" && cvViralMatch) {
          const body = await readJsonBody(req);
          return sendJson(
            res,
            201,
            await extractWhisperViralShortsCore(db, mediaDir, decodeURIComponent(cvViralMatch[1]), body || {})
          );
        }
        const cvDelMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)$/);
        if (method === "DELETE" && cvDelMatch) {
          return sendJson(res, 200, deleteCreatorImportCore(db, mediaDir, decodeURIComponent(cvDelMatch[1])));
        }

        // FRAYMUS v8.0.0 — Grand Touring ("Apex Cockpit") Telemetry, Emissions Gate, Passport, Insurance & Roadside
        if (method === "GET" && pathname === "/api/media/apex-cockpit/summary") {
          const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
          return sendJson(res, 200, await getApexCockpitSummaryCore(db, mediaDir, { origin }));
        }
        if (method === "POST" && pathname === "/api/media/apex-cockpit/emissions") {
          return sendJson(res, 201, runEmissionsPreflightCore(db, mediaDir));
        }
        if (method === "POST" && pathname === "/api/media/apex-cockpit/roadside") {
          const body = await readJsonBody(req);
          return sendJson(res, 201, await runRoadsideAssistanceCore(db, mediaDir, body || {}));
        }
        if (method === "POST" && pathname === "/api/media/blender/live-action") {
          const body = await readJsonBody(req);
          const result = await convertBlenderToLiveActionCore(db, mediaDir, {
            keyframe_url: body?.keyframe_url || "",
            scene_id: body?.scene_id || "podcast-studio",
            look_id: body?.look_id || "cinema-35mm",
            prompt: body?.prompt || "",
            motion_prompt: body?.motion_prompt || "",
            denoise: body?.denoise,
            animate_wan22: Boolean(body?.animate_wan22),
            aspect: body?.aspect || "16:9",
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, result);
        }
        if (method === "POST" && pathname === "/api/media/director/prompt") {
          const body = await readJsonBody(req);
          const compiled = await compileTenBlockDirectorPrompt(db, {
            concept: body?.concept || "",
            scene_id: body?.scene_id || "podcast-studio",
            camera_rig: body?.camera_rig || "handheld-walkthrough",
            lens_mm: body?.lens_mm || 35,
            duration_sec: body?.duration_sec || 12,
            cast_mapping: body?.cast_mapping || "",
            dialogue: body?.dialogue || "",
            audio_mode: body?.audio_mode || "diegetic-only",
            target_model: body?.target_model || "local-wan22",
          });
          return sendJson(res, 200, compiled);
        }

        // Cast & World Reference Bible Sheets (v3.3.0 — 3-Panel 18% Gray Character + 4-Panel 16:9 Location)
        if (method === "GET" && pathname === "/api/media/sheets") {
          return sendJson(res, 200, {
            items: listWorldBibleSheets(db, mediaDir),
            styles: SHEET_STYLE_PRESETS,
            location_presets: LOCATION_SHEET_PRESETS,
          });
        }
        if (method === "POST" && pathname === "/api/media/sheets/character") {
          const body = await readJsonBody(req);
          const result = await generateCharacterSheetCore(db, mediaDir, {
            name: body?.name || "Vaughn Scott",
            description: body?.description || "",
            style_id: body?.style_id || "photoreal-50mm",
            twin_id: body?.twin_id || "",
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, result);
        }
        if (method === "POST" && pathname === "/api/media/sheets/location") {
          const body = await readJsonBody(req);
          const result = await generateLocationSheetCore(db, mediaDir, {
            name: body?.name || "",
            preset_id: body?.preset_id || "tungsten-broadcast-studio",
            description: body?.description || "",
            style_id: body?.style_id || "photoreal-50mm",
            offline_only: Boolean(body?.offline_only),
          });
          return sendJson(res, 201, result);
        }
        const sheetDelMatch = pathname.match(/^\/api\/media\/sheets\/([^/]+)$/);
        if (method === "DELETE" && sheetDelMatch) {
          return sendJson(res, 200, deleteWorldBibleSheet(db, mediaDir, decodeURIComponent(sheetDelMatch[1])));
        }

        // Pro Studio Interactive Projects + Live SSE Progress Stream
        if (method === "GET" && pathname === "/api/media/projects") {
          const items = db.listStudioProjects({ limit: 30 }).map(hydrateProject);
          return sendJson(res, 200, { items });
        }
        if (method === "POST" && pathname === "/api/media/projects") {
          const body = await readJsonBody(req);
          if (!body?.script || String(body.script).trim().length < 20) {
            return sendJson(res, 400, { error: "script must be at least 20 characters" });
          }
          const created = await draftStudioProjectCore(db, body);
          return sendJson(res, 201, created);
        }
        const projEventsMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)\/events$/);
        if (method === "GET" && projEventsMatch) {
          const projectId = decodeURIComponent(projEventsMatch[1]);
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write(`data: ${JSON.stringify({ stage: "connected", project_id: projectId })}\n\n`);
          const unsubscribe = subscribeProjectProgress(projectId, (ev) => {
            try {
              res.write(`data: ${JSON.stringify(ev)}\n\n`);
            } catch {
              // client closed
            }
          });
          const keepAlive = setInterval(() => {
            try {
              res.write(": ping\n\n");
            } catch {
              // ignore
            }
          }, 15_000);
          req.on("close", () => {
            clearInterval(keepAlive);
            unsubscribe();
          });
          return;
        }
        const projShotRenderMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)\/shots\/(\d+)\/render$/);
        if (method === "POST" && projShotRenderMatch) {
          const projectId = decodeURIComponent(projShotRenderMatch[1]);
          const shotIndex = Number(projShotRenderMatch[2]);
          const body = await readJsonBody(req);
          const result = await renderStudioShotCore(db, mediaDir, {
            projectId,
            shotIndex,
            promptOverride: body?.prompt,
            seedOverride: body?.seed,
            animateWan22: Boolean(body?.animate_wan22),
          });
          return sendJson(res, 200, result);
        }
        const projShotUploadMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)\/shots\/(\d+)\/upload$/);
        if (method === "POST" && projShotUploadMatch) {
          const projectId = decodeURIComponent(projShotUploadMatch[1]);
          const shotIndex = Number(projShotUploadMatch[2]);
          const body = await readJsonBody(req, 16_000_000);
          const result = uploadStudioShotImageCore(db, mediaDir, {
            projectId,
            shotIndex,
            dataUrl: body?.data_url,
          });
          return sendJson(res, 200, result);
        }
        const projRenderAllMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)\/render-all$/);
        if (method === "POST" && projRenderAllMatch) {
          const projectId = decodeURIComponent(projRenderAllMatch[1]);
          const body = await readJsonBody(req);
          const result = await renderAllStudioShotsCore(db, mediaDir, {
            projectId,
            forceReroll: Boolean(body?.force_reroll),
          });
          return sendJson(res, 200, result);
        }
        const projAssembleMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)\/assemble$/);
        if (method === "POST" && projAssembleMatch) {
          const projectId = decodeURIComponent(projAssembleMatch[1]);
          const body = await readJsonBody(req);
          const result = await assembleStudioProjectCore(db, mediaDir, {
            projectId,
            regenerateMusic: Boolean(body?.regenerate_music),
            transition: body?.transition || "fade",
            musicSource: body?.music_source || "ace-step",
            avatarPip: body?.avatar_pip || "off",
            avatarRig: body?.avatar_rig || "cyber-host",
            avatarEmotion: body?.avatar_emotion || "neutral",
            avatarTwinId: body?.avatar_twin_id || "",
            avatarMotion: body?.avatar_motion || "jaw-warp",
          });
          return sendJson(res, 200, result);
        }
        const projItemMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)$/);
        if (projItemMatch) {
          const id = decodeURIComponent(projItemMatch[1]);
          if (method === "GET") {
            const p = db.getStudioProject(id);
            if (!p) return sendJson(res, 404, { error: "Studio project not found" });
            return sendJson(res, 200, { project: hydrateProject(p) });
          }
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const patch = { ...body };
            if (Array.isArray(patch.shots)) {
              patch.shots_json = JSON.stringify(patch.shots);
              delete patch.shots;
            }
            const updated = db.updateStudioProject(id, patch);
            if (!updated) return sendJson(res, 404, { error: "Studio project not found" });
            return sendJson(res, 200, { project: hydrateProject(updated) });
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteStudioProject(id));
          }
        }
        if (method === "POST" && pathname === "/api/media/produce/short") {
          const body = await readJsonBody(req);
          const script = String(body?.script || "").trim();
          if (script.length < 20) return sendJson(res, 400, { error: "script must be at least 20 characters" });
          const prefix = `short_${crypto.randomBytes(4).toString("hex")}`;
          const motionMode = ["kenburns", "hybrid-wan22", "full-wan22"].includes(body?.motion_mode)
            ? body.motion_mode
            : "kenburns";
          const out = await produceRealStoryShort({
            title: String(body?.title || "FRAYMUS Story Short"),
            script,
            shotPrompts: Array.isArray(body?.shot_prompts) ? body.shot_prompts : [],
            voice: body?.voice || "en-US-AndrewMultilingualNeural",
            motionMode,
            db,
            outDir: mediaDir,
            prefix,
          });
          const videoUrl = `/api/media-files/${path.basename(out.videoPath)}`;
          const contactUrl = out.contactSheetPath ? `/api/media-files/${path.basename(out.contactSheetPath)}` : "";
          const job = db.createMediaJob({
            job_type: "shorts_make",
            title: `GPU Story Short: ${out.title}`,
            risk_tier: "safe",
            approval_status: "approved",
            output_json: { ...out, video_url: videoUrl, contact_sheet_url: contactUrl },
            preview_url: videoUrl,
          });
          return sendJson(res, 201, { job, video_url: videoUrl, contact_sheet_url: contactUrl, result: out });
        }
        if (method === "POST" && pathname === "/api/media/produce/wan22") {
          const body = await readJsonBody(req);
          const prefix = `wan22_${crypto.randomBytes(4).toString("hex")}`;
          const out = await produceRealWan22Cinema({
            imagePrompt: body?.image_prompt,
            videoPrompt: body?.video_prompt,
            voiceoverText: body?.voiceover_text,
            musicTags: body?.music_tags,
            outDir: mediaDir,
            prefix,
          });
          const videoUrl = `/api/media-files/${path.basename(out.videoPath)}`;
          const job = db.createMediaJob({
            job_type: "wan22_cinema",
            title: `Wan 2.2 AI Cinema`,
            risk_tier: "safe",
            approval_status: "approved",
            output_json: { ...out, video_url: videoUrl },
            preview_url: videoUrl,
          });
          return sendJson(res, 201, { job, video_url: videoUrl, result: out });
        }
        if (method === "POST" && pathname === "/api/media/produce/hyperframes") {
          const body = await readJsonBody(req);
          const prefix = `hf30_${crypto.randomBytes(4).toString("hex")}`;
          const out = await produceRealHyperFramesReel({
            title: body?.title || "FRAYMUS STUDIO",
            voiceoverText: body?.voiceover_text,
            outDir: mediaDir,
            prefix,
          });
          const videoUrl = `/api/media-files/${path.basename(out.videoPath)}`;
          const job = db.createMediaJob({
            job_type: "hyperframes_30fps",
            title: `HyperFrames 30fps: ${body?.title || "Studio Reel"}`,
            risk_tier: "safe",
            approval_status: "approved",
            output_json: { ...out, video_url: videoUrl },
            preview_url: videoUrl,
          });
          return sendJson(res, 201, { job, video_url: videoUrl, result: out });
        }
        if (method === "POST" && pathname === "/api/media/produce/music") {
          const body = await readJsonBody(req);
          const file = `cantor_${crypto.randomBytes(4).toString("hex")}.mp3`;
          const outPath = path.join(mediaDir, file);
          const out = await generateAceStepMusic({
            tags: body?.tags || "cinematic electronic soundtrack, warm analog synths, deep pulse, instrumental",
            lyrics: body?.lyrics || "[inst]",
            bpm: Number(body?.bpm) || 112,
            keyscale: body?.keyscale || "D minor",
            duration: Number(body?.duration) || 20,
            outPath,
          });
          const audioUrl = `/api/media-files/${file}`;
          return sendJson(res, 201, { audio_url: audioUrl, result: out });
        }
        if (method === "GET" && pathname === "/api/media/jobs") {
          const approval_status = urlObj.searchParams.get("approval_status") || undefined;
          const job_type = urlObj.searchParams.get("job_type") || undefined;
          const limit = Math.min(100, Number(urlObj.searchParams.get("limit")) || 40);
          return sendJson(res, 200, {
            items: db.listMediaJobs({ limit, approval_status, job_type }),
          });
        }
        const mediaJobApproveMatch = pathname.match(/^\/api\/media\/jobs\/([^/]+)\/approve$/);
        if (method === "POST" && mediaJobApproveMatch) {
          const id = decodeURIComponent(mediaJobApproveMatch[1]);
          const existing = db.getMediaJob(id);
          if (!existing) return sendJson(res, 404, { error: "Media job not found" });
          const body = MediaJobDecisionSchema.parse(await readJsonBody(req));

          let publishedPremiere = null;
          let nextOutputJson = undefined;
          if (body.decision === "approved" && existing.job_type === "autonomous_film_release") {
            let inputMeta = {};
            let outMeta = {};
            try { inputMeta = JSON.parse(existing.input_json || "{}"); } catch { /* ignore */ }
            try { outMeta = JSON.parse(existing.output_json || "{}"); } catch { /* ignore */ }
            const runId = inputMeta.run_id || outMeta.run_id || "";
            if (runId) {
              try {
                const pub = publishPremierePortalCore(db, mediaDir, {
                  run_id: runId,
                  client_name: "Sovereign Release",
                  notes: body.rationale || "Approved via 1-Tap /approve Gate",
                  create_engagement: true,
                });
                publishedPremiere = pub.portal;
                nextOutputJson = {
                  ...outMeta,
                  premiere_id: pub.portal.id,
                  premiere_slug: pub.portal.slug,
                  premiere_url: pub.portal.premiere_url,
                  release_zip_url: pub.portal.release_zip_url,
                };
              } catch {
                // Keep approval succeeding even if run was previously deleted
              }
            }
          }

          const updated = db.updateMediaJob(id, {
            approval_status: body.decision,
            rationale: body.rationale || "",
            ...(nextOutputJson ? { output_json: nextOutputJson } : {}),
          });
          db.createBusEvent({
            event_type: body.decision === "approved" ? "media.job.approved" : "media.job.rejected",
            chain_run_id: "",
            source_system: "jev_review",
            severity: body.decision === "approved" ? "success" : "warning",
            payload_summary: `Media job "${updated.title}" (${updated.job_type}) ${body.decision}${publishedPremiere ? ` -> Published ${publishedPremiere.premiere_url}` : ""}${body.rationale ? `: ${body.rationale}` : ""}.`,
          });
          return sendJson(res, 200, { job: updated, premiere: publishedPremiere });
        }
        const mediaJobDelMatch = pathname.match(/^\/api\/media\/jobs\/([^/]+)$/);
        if (method === "DELETE" && mediaJobDelMatch) {
          return sendJson(res, 200, db.deleteMediaJob(decodeURIComponent(mediaJobDelMatch[1])));
        }
        if (method === "POST" && pathname === "/api/media/dag/run") {
          const data = VisualDagRunSchema.parse(await readJsonBody(req));
          const result = await runVisualDag({
            graph: data.graph || DEFAULT_ENHANCE_GRAPH,
            prompt: data.prompt,
            aspect: data.aspect,
            offlineOnly: data.live_cascade !== true,
            db,
            mediaDir,
          });
          const job = db.createMediaJob({
            job_type: "visual_dag",
            title: `DAG: ${data.prompt.slice(0, 56)}`,
            risk_tier: "safe",
            approval_status: "auto_approved",
            input_json: data,
            output_json: result,
            before_url: result.before_url,
            after_url: result.after_url,
            preview_url: result.node_results.find((n) => n.output?.preview_url)?.output?.preview_url || "",
          });
          db.createBusEvent({
            event_type: "forge.dag.completed",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `Lumen executed ${result.order.length}-node Visual DAG (${result.provider}) in ${result.duration_ms}ms.`,
          });
          return sendJson(res, 201, { job, result });
        }
        if (method === "POST" && pathname === "/api/media/rea/analyze") {
          const data = ReaAnalyzeSchema.parse(await readJsonBody(req));
          const analysis = await analyzeGraphWithREA({
            graph: data.graph || DEFAULT_ENHANCE_GRAPH,
            goal: data.goal || "",
            db,
          });
          return sendJson(res, 200, analysis);
        }
        if (method === "POST" && pathname === "/api/media/shorts/plan") {
          const data = ShortsPlanSchema.parse(await readJsonBody(req));
          const result = runStoryShortsPlanner({
            title: data.title,
            script: data.script,
            aspect: data.aspect,
            targetShots: data.target_shots,
            styleLock: data.style_lock,
            mediaDir,
          });
          const riskTier = data.queue_render_approval ? "approval" : "safe";
          const job = db.createMediaJob({
            job_type: "shorts_plan",
            title: result.title,
            risk_tier: riskTier,
            approval_status: riskTier === "approval" ? "pending_approval" : "auto_approved",
            input_json: data,
            output_json: result,
            preview_url: result.plan.shots?.[0]?.image_url || "",
          });
          db.createBusEvent({
            event_type: riskTier === "approval" ? "media.approval.requested" : "forge.shorts.planned",
            chain_run_id: "",
            source_system: "forge",
            severity: riskTier === "approval" ? "warning" : "success",
            payload_summary: `Story Shorts planned "${result.title}" (${result.plan.shots.length} shots, ${result.plan.total_duration_sec}s, word-exact=${result.plan_qa.exact_words_match}).`,
          });
          return sendJson(res, 201, { job, result });
        }
        if (method === "POST" && pathname === "/api/media/hyperframes/compose") {
          const data = HyperFramesComposeSchema.parse(await readJsonBody(req));
          const result = composeHyperFramesPackage({
            title: data.title,
            subtitle: data.subtitle,
            preset: data.preset,
            format: data.format,
            fps: data.fps,
            quality: data.quality,
            durationSec: data.duration_sec,
            beats: data.beats,
            palette: data.palette,
            customHtml: data.custom_html,
            mediaDir,
          });
          const job = db.createMediaJob({
            job_type: "hyperframes",
            title: `HyperFrames: ${result.title}`,
            risk_tier: "approval",
            approval_status: "pending_approval",
            input_json: { title: data.title, preset: data.preset, format: data.format, fps: data.fps, quality: data.quality },
            output_json: { ...result, html: undefined },
            preview_url: result.preview_url,
          });
          db.createBusEvent({
            event_type: "media.approval.requested",
            chain_run_id: "",
            source_system: "forge",
            severity: "warning",
            payload_summary: `Video Director composed HyperFrames "${result.title}" (${result.preset}, ${result.format}) — queued for /approve.`,
          });
          return sendJson(res, 201, { job, result });
        }
        if (method === "POST" && pathname === "/api/media/cantor/arrange") {
          const data = CantorArrangeSchema.parse(await readJsonBody(req));
          const result = buildCantorArrangement({
            brief: data.brief,
            tempoBpm: data.tempo_bpm,
            musicalKey: data.musical_key,
            mood: data.mood,
            voices: data.voices,
          });
          const job = db.createMediaJob({
            job_type: "cantor_stem",
            title: `Cantor: ${result.title}`,
            risk_tier: "safe",
            approval_status: "auto_approved",
            input_json: data,
            output_json: result,
          });
          db.createBusEvent({
            event_type: "forge.cantor.arranged",
            chain_run_id: "",
            source_system: "forge",
            severity: "success",
            payload_summary: `Cantor arranged "${result.title}" (${result.tempo_bpm} BPM, ${result.key}, ${result.voices.length} stems).`,
          });
          return sendJson(res, 201, { job, result });
        }
        if (method === "GET" && pathname === "/api/media") {
          return sendJson(res, 200, { items: db.listMediaAssets({ limit: 36 }) });
        }
        if (method === "POST" && pathname === "/api/media/generate") {
          const data = MediaGenerateSchema.parse(await readJsonBody(req));
          const result = await generateMediaKitCore(db, mediaDir, data);
          return sendJson(res, 201, result);
        }
        const mediaItemMatch = pathname.match(/^\/api\/media\/([^/]+)$/);
        if (method === "DELETE" && mediaItemMatch) {
          return sendJson(res, 200, db.deleteMediaAsset(decodeURIComponent(mediaItemMatch[1])));
        }

        // Code Forge
        if (method === "GET" && pathname === "/api/code") {
          return sendJson(res, 200, { items: db.listCodeArtifacts({ limit: 36 }) });
        }
        if (method === "POST" && pathname === "/api/code/generate") {
          const data = CodeGenerateSchema.parse(await readJsonBody(req));
          const result = await generateCodePackCore(db, data);
          return sendJson(res, 201, result);
        }
        const codeItemMatch = pathname.match(/^\/api\/code\/([^/]+)$/);
        if (method === "DELETE" && codeItemMatch) {
          return sendJson(res, 200, db.deleteCodeArtifact(decodeURIComponent(codeItemMatch[1])));
        }

        // Engagements
        if (method === "GET" && pathname === "/api/engagements") {
          return sendJson(res, 200, { items: db.listEngagements({ limit: 60 }) });
        }
        if (method === "POST" && pathname === "/api/engagements") {
          const body = EngagementCreateSchema.parse(await readJsonBody(req));
          const created = db.createEngagement({ ...body, stage: "intake", ownership: "undecided" });
          return sendJson(res, 201, created);
        }
        const engDraftMatch = pathname.match(/^\/api\/engagements\/([^/]+)\/draft$/);
        if (method === "POST" && engDraftMatch) {
          const fields = await draftEngagementDocsCore(db, decodeURIComponent(engDraftMatch[1]));
          return sendJson(res, 200, fields);
        }
        const engItemMatch = pathname.match(/^\/api\/engagements\/([^/]+)$/);
        if (engItemMatch) {
          const id = decodeURIComponent(engItemMatch[1]);
          if (method === "PATCH") {
            const body = await readJsonBody(req);
            const updated = db.updateEngagement(id, body);
            if (!updated) return sendJson(res, 404, { error: "Engagement not found" });
            return sendJson(res, 200, updated);
          }
          if (method === "DELETE") {
            return sendJson(res, 200, db.deleteEngagement(id));
          }
        }

        return sendJson(res, 404, { error: `Unknown API endpoint: ${method} ${pathname}` });
      }

      // ------------------------------------------------- Static SPA (Production)
      if (fs.existsSync(resolvedDistDir)) {
        const cleanPath = pathname === "/" ? "/index.html" : pathname;
        const candidate = path.resolve(resolvedDistDir, `.${cleanPath}`);
        if (candidate.startsWith(resolvedDistDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
          fs.createReadStream(candidate).pipe(res);
          return;
        }
        const indexHtml = path.join(resolvedDistDir, "index.html");
        if (fs.existsSync(indexHtml)) {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          fs.createReadStream(indexHtml).pipe(res);
          return;
        }
      }

      sendJson(res, 200, {
        service: "FRAYMUS Logic Agent API",
        hint: "Run `npm run dev` for development or `npm run build && npm start` for production.",
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return sendJson(res, 400, {
          error: "Validation failed",
          details: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        });
      }
      const rawStatus = Number(err?.status);
      const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
      const stderrTail = err?.stderr ? String(err.stderr).slice(-320) : "";
      sendJson(res, status, { error: stderrTail ? `${err?.message || "Command failed"}: ${stderrTail}` : err?.message || "Internal server error" });
    }
  });

  server.on("close", () => {
    shutdownActiveFfmpegChildren();
  });

  return { server, db };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || process.env.API_PORT || 3001);
  const host = process.env.HOST || "127.0.0.1";
  const { server, db } = createAppServer();
  const gracefulShutdown = () => {
    shutdownActiveFfmpegChildren();
    try { server.close(); } catch { /* ignore */ }
    try { db?.raw?.close?.(); } catch { /* ignore */ }
    process.exit(0);
  };
  process.on("SIGTERM", gracefulShutdown);
  process.on("SIGINT", gracefulShutdown);
  server.listen(port, host, () => {
    console.log(`[FRAYMUS] Standalone server running at http://${host}:${port}`);
  });
}

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dispatchEventWorkflows } from "../chain/engine.js";
import { generateMediaKitCore } from "../chain/forges.js";
import {
  ASPECT_GEOMETRY,
  AVATAR_EMOTIONS,
  AVATAR_RIGS,
  AVATAR_STAGES,
  BACKDROP_PRESETS,
  BAND_LESSONS,
  BLENDER_CAMERA_RIGS,
  BLENDER_SCENE_PRESETS,
  CAMERA_MOTIONS,
  CAPTION_STYLES,
  CINEMA_LOOK_PRESETS,
  DEFAULT_CAST,
  DEFAULT_ENHANCE_GRAPH,
  DEFAULT_RULES,
  FREE_NODE_REGISTRY,
  HYPERFRAMES_PRESETS,
  LIVE_ACTION_LOOKS,
  LOCATION_SHEET_PRESETS,
  MOTION_MODES,
  SHAPED_MASK_PRESETS,
  SHEET_STYLE_PRESETS,
  TWIN_STYLE_PRESETS,
  VIDEO_TRANSITIONS,
  VOICE_PRESETS,
  analyzeGraphWithREA,
  analyzeVideoWithHypit,
  applyCustomVocabularyCore,
  assembleCinemaCutCore,
  assembleStudioProjectCore,
  attachTwinOutfitAnchorCore,
  auditGeminiMdCore,
  auditPartsSpec,
  auditRightsClearanceCore,
  auditWorkspaceGeminiMdCore,
  buildAndVerifyMerkleVaultCore,
  buildBlenderByPartsCore,
  buildCameraMovePromptCore,
  buildCantorArrangement,
  buildLiveBlenderAddonScript,
  cancelRenderJobCore,
  checkMotionSwapMaskCore,
  cleanAndLockVoiceCore,
  collectHardwareTelemetry,
  compileActingRealismSceneCore,
  compileAdBlueprintCore,
  compileCartoonShowBibleCore,
  compileCentisecondSfxPromptCore,
  compileConvergingCinemaScriptCore,
  compileDirectorCraftPackCore,
  compileMusicVideoBlueprintCore,
  compileProductionPlanCore,
  compileRealismJsonSpecCore,
  compileTenBlockDirectorPrompt,
  compileTimelinePromptCore,
  compileTrailerSequenceCore,
  composeHyperFramesPackage,
  convertBlenderToLiveActionCore,
  createCinemaSequenceCore,
  createDiscoveryBriefCore,
  createPhoneCamSession,
  createStudioSnapshotCore,
  deleteAdMultiplierPack,
  deleteAudioMaster,
  deleteAutonomousFilmRun,
  deleteBroadcastRecording,
  deleteCartoonSkillBibleRun,
  deleteChannelBatch,
  deleteCinemaSequence,
  deleteCloneDirectorRun,
  deleteCreatorImportCore,
  deleteCtrAbPack,
  deleteDigitalTwin,
  deleteDistributionDispatch,
  deleteGlobalDubRun,
  deleteLaunchEmpireRun,
  deleteMusicVideoRun,
  deleteNleStitcherRender,
  deletePartsBuild,
  deletePixelExplainerRun,
  deletePremierePortal,
  deleteReactionRender,
  deleteRealismPersona,
  deleteRenderJobCore,
  deleteStudioSnapshotCore,
  deleteTrailerRun,
  deleteVaultAssetCore,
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
  assignBandRoleCore,
  editAsciiGridSlotCore,
  evalVideoToAsciiGridCore,
  extractImageBackgroundCore,
  extractWhisperViralShortsCore,
  getBandRosterCore,
  listAsciiLibraryCore,
  runBandJamCore,
  scrapeClearOrVectorCore,
  scrapeLayerGridCore,
  splitStereoAudioFileCore,
  stitchAsciiBoardCore,
  tellBandMemberCore,
  verifyAsciiBoardChainCore,
  filmPartsBuildInBlenderCore,
  finalizeTrailer1080pCore,
  forkShowCartridgeCore,
  generateAceStepMusic,
  generateAgencyQuoteCore,
  generateAgentWorkspaceZipCore,
  generateAvatarPortrait,
  generateCharacterSheetCore,
  generateCtrAbPackCore,
  generateFoleyPreviewCore,
  generateIdeaMatrixCore,
  generateLocationSheetCore,
  generateMotionSwapCore,
  generateMultiAngleCoverageCore,
  generateOrthoFlatSheetCore,
  generateStencilMerchPackCore,
  generateTwinNeuralLoopCore,
  generateUgcRealismPersonaCore,
  getAdMultiplierContext,
  getAgencyFactoryContext,
  getApexCockpitSummaryCore,
  getAudioMasteringContext,
  getAutonomousFilmContext,
  getBackupSyncContext,
  getCacheMeterSummaryCore,
  getCartoonSkillBibleContext,
  getChannelBatchContext,
  getCinemaCraftCatalogCore,
  getCinemaStudioContext,
  getCloneDirectorContext,
  getCreativeForgeExpansionContext,
  getCreatorDna,
  getCreatorVaultContext,
  getCtrLabContext,
  getCustomVocabulary,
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
  getReactionStudioContext,
  getRealismLabContext,
  getRenderQueueContext,
  getShowrunnerContext,
  getSvaSecurityHubContext,
  getTrailerArchitectContext,
  getViralClipsContext,
  getVirtualSwitcherContext,
  hydrateProject,
  ingestCreatorVideoCore,
  ingestCustomAvatarVoice,
  ingestKnowledgeNoteCore,
  ingestStarterPackCore,
  lintDirectorPrompt,
  listDigitalTwins,
  listPremierePortals,
  listShowCartridges,
  listWorldBibleSheets,
  masterMultiTrackAudioCore,
  patchTrailerShotCore,
  planMultiAngleEditCore,
  probeBlender,
  probeComfyUI,
  probeModelPoolCore,
  produceAdMultiplierPackCore,
  produceCartoonEpisodePackCore,
  produceCloneTimelinePackCore,
  produceDialogueEpisodeCore,
  produceMusicVideoPackCore,
  producePixelExplainerCore,
  produceRealHyperFramesReel,
  produceRealStoryShort,
  produceRealWan22Cinema,
  produceTrailerDraftCore,
  promoteCreatorToTwinCore,
  promoteLeadToEngagementCore,
  pruneVaultTempFilesCore,
  publishCreatorPremiereCore,
  publishPremierePortalCore,
  queryOfflineKnowledgeCore,
  recordCacheMeterTurnCore,
  recordVirtualBroadcastCore,
  renderAllStudioShotsCore,
  renderAvatarBroadcastMp4,
  renderBlenderPrevizCore,
  renderCinemaShotCore,
  renderGreenScreenTwinVideoCore,
  renderNleTimelineCore,
  renderProThumbnailForgeCore,
  renderProductBrollCore,
  renderRetroRecipeVideoCore,
  renderSplitScreenReactionCore,
  renderStudioShotCore,
  renderWan22TalkingTwinMp4,
  replaceTwinStudioBackdrop,
  resetPhoneCamPose,
  resolvePrivateBackupsDir,
  restoreStudioSnapshotCore,
  retryRenderJobCore,
  rewriteRightsSafePromptCore,
  runAll14AdversarialAttacks,
  runAutonomousFilmAgentCore,
  runBlindJudgeAuditCore,
  runChannelBatchCore,
  runCreatorBenchmarkCore,
  runEmissionsPreflightCore,
  runEpistemicJudgeAudit,
  runForgePitchArena,
  runFraymusBandSession,
  runLaunchEmpireAutopilotCore,
  runReaEvidenceTeardown,
  runRoadsideAssistanceCore,
  runSelfDiagnosticsCore,
  runStoryShortsPlanner,
  runThinkSelfRepairLoopCore,
  runUnifiedSecurityScanCore,
  runVisualDag,
  sanitizePhoneCamBaseUrl,
  sanitizePhoneCamSessionId,
  saveCreatorDna,
  saveCustomVocabularyCore,
  saveDigitalTwin,
  savePhoneCamTake,
  setRenderQueuePausedCore,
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
  updateCinemaSequenceShotsCore,
  updatePhoneCamPose,
  uploadStudioShotImageCore,
  upsertEcsModuleAuditCore,
  verifyCinemaSequenceProvenanceCore,
  verifyProvenanceGlyph,
  verifyStudioSnapshotCore,
} from "../media/index.js";
import { getOrCreateAgencyKeypair } from "../sva.js";
import {
  CantorArrangeSchema,
  HyperFramesComposeSchema,
  MediaGenerateSchema,
  MediaJobDecisionSchema,
  ReaAnalyzeSchema,
  readJsonBody,
  sendJson,
  ShortsPlanSchema,
  VisualDagRunSchema,
} from "./shared.js";

const __routesMediaDir = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__routesMediaDir, "../..");

export async function handleMediaRoutes(req, res, { db, mediaDir, teamOrchestrator, urlObj, pathname, method }) {
  // Media Forge & Pro Interactive Studio (v3.2.0)
  if (method === "GET" && pathname === "/api/media/capabilities") {
    const comfy = await probeComfyUI();
    const blender = probeBlender();
    sendJson(res, 200, {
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
    return true;
  }

  // Creator DNA Profile (v2.7.0 — from creator-nexus)
  if (method === "GET" && pathname === "/api/creator-dna") {
    sendJson(res, 200, { dna: getCreatorDna(db) });
    return true;
  }
  if (method === "PUT" && pathname === "/api/creator-dna") {
    const body = await readJsonBody(req);
    const dna = saveCreatorDna(db, body);
    sendJson(res, 200, { dna });
    return true;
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
    sendJson(res, 200, result);
    return true;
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
    sendJson(res, 200, result);
    return true;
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
    sendJson(res, 200, result);
    return true;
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
    sendJson(res, 201, result);
    return true;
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
    sendJson(res, 200, stamped);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/glyphsmith/verify") {
    const body = await readJsonBody(req);
    sendJson(res, 200, verifyProvenanceGlyph(body?.text || ""));
    return true;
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
    sendJson(res, 201, session);
    return true;
  }

  // Sovereign Avatar Animation & Lip-Sync Broadcast Studio (v2.9.0)
  if (method === "POST" && pathname === "/api/media/avatar/speak") {
    const body = await readJsonBody(req);
    const speech = synthesizeAvatarSpeech(mediaDir, {
      text: body?.text || "Welcome to FRAYMUS Sovereign Studio.",
      voice: body?.voice || "en-US-AndrewMultilingualNeural",
      rate: body?.rate || "+3%",
    });
    sendJson(res, 200, speech);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/avatar/portrait") {
    const body = await readJsonBody(req);
    const portrait = await generateAvatarPortrait(mediaDir, {
      prompt: body?.prompt || "",
      style: body?.style || "cyber-portrait",
      offlineOnly: Boolean(body?.offline_only),
    });
    sendJson(res, 201, portrait);
    return true;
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
    sendJson(res, 201, rendered);
    return true;
  }

  // Real-Face Digital Twin Vault, RTX Img2Img Face Stylizer & Wan 2.2 Talking-Head Twin (v3.0.0)
  if (method === "GET" && pathname === "/api/media/avatar/twins") {
    sendJson(res, 200, { items: listDigitalTwins(db, mediaDir), styles: TWIN_STYLE_PRESETS });
    return true;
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
    sendJson(res, 201, saved);
    return true;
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
    sendJson(res, 201, out);
    return true;
  }
  const twinDelMatch = pathname.match(/^\/api\/media\/avatar\/twins\/([^/]+)$/);
  if (method === "DELETE" && twinDelMatch) {
    sendJson(res, 200, deleteDigitalTwin(db, mediaDir, decodeURIComponent(twinDelMatch[1])));
    return true;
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
    sendJson(res, 201, styled);
    return true;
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
    sendJson(res, 201, result);
    return true;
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
    sendJson(res, 201, swapped);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/avatar/voice-upload") {
    const body = await readJsonBody(req, 32_000_000);
    const voice = ingestCustomAvatarVoice(mediaDir, {
      data_url: body?.data_url || "",
      filename: body?.filename || "voice.webm",
    });
    sendJson(res, 201, voice);
    return true;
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
    sendJson(res, 201, result);
    return true;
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
    sendJson(res, 201, session);
    return true;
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
    return true;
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
    return true;
  }
  const phonePoseMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/pose$/);
  if (method === "POST" && phonePoseMatch) {
    const sid = decodeURIComponent(phonePoseMatch[1]);
    const body = await readJsonBody(req);
    const out = updatePhoneCamPose(sid, body || {});
    if (!out) { sendJson(res, 404, { error: "Phone camera session not found" }); return true; }
    sendJson(res, 200, out);
    return true;
  }
  const phoneTakeMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/take$/);
  if (method === "POST" && phoneTakeMatch) {
    const sid = decodeURIComponent(phoneTakeMatch[1]);
    const body = await readJsonBody(req, 5_000_000);
    const out = savePhoneCamTake(sid, body || {});
    if (!out) { sendJson(res, 404, { error: "Phone camera session not found" }); return true; }
    db.createBusEvent({
      event_type: "studio.blender.phone_take",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Captured handheld Phone-Cam take (${out.frame_count} keyframes, ${out.duration_sec}s) for Blender 5.3.`,
    });
    sendJson(res, 200, out);
    return true;
  }
  const phoneResetMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)\/reset$/);
  if (method === "POST" && phoneResetMatch) {
    const sid = decodeURIComponent(phoneResetMatch[1]);
    const out = resetPhoneCamPose(sid);
    if (!out) { sendJson(res, 404, { error: "Phone camera session not found" }); return true; }
    sendJson(res, 200, out);
    return true;
  }
  const phoneGetMatch = pathname.match(/^\/api\/media\/blender\/phone\/([^/]+)$/);
  if (method === "GET" && phoneGetMatch) {
    const sid = decodeURIComponent(phoneGetMatch[1]);
    const sess = getPhoneCamSession(sid);
    if (!sess) { sendJson(res, 404, { error: "Phone camera session not found" }); return true; }
    sendJson(res, 200, sess);
    return true;
  }

  // Cast-Locked Multi-Shot Cinema Sequencer & Director's Cut Studio (v3.5.0)
  if (method === "GET" && pathname === "/api/media/cinema/sequences") {
    sendJson(res, 200, getCinemaStudioContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cinema/sequences") {
    const body = await readJsonBody(req);
    const seq = await createCinemaSequenceCore(db, mediaDir, body || {});
    sendJson(res, 201, { sequence: seq });
    return true;
  }
  // FRAYMUS v9.8.0 — "Signal" Converging-Vector 120s Cinema Script Compiler
  if (method === "POST" && pathname === "/api/media/cinema-sequencer/converging-script") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { script: compileConvergingCinemaScriptCore(body || {}) });
    return true;
  }
  // FRAYMUS v9.8.1 — In-Folder Image Background Extractor & Clean-Plate Engine
  if (method === "POST" && pathname === "/api/media/background-extract") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await extractImageBackgroundCore({
      workspaceDir,
      workspacePath: body?.workspace_path ?? ".",
      outputDir: body?.output_dir || "",
      mode: body?.mode || "both",
      engine: body?.engine || "auto",
      tolerance: body?.tolerance,
      featherPx: body?.feather_px,
      bgColorHex: body?.bg_color_hex || "",
      cleanPlate: body?.clean_plate !== false,
      recursive: Boolean(body?.recursive),
      maxFiles: body?.max_files,
      overwrite: Boolean(body?.overwrite),
    });
    sendJson(res, 200, out);
    return true;
  }
  // FRAYMUS v9.9.0 / v10.0.1 — The Band Suite: fray-scrape, fray-tape & Customizable Band Roster HTTP routes
  if (method === "GET" && pathname === "/api/band/roster") {
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    sendJson(res, 200, getBandRosterCore({ workspaceDir }));
    return true;
  }
  if ((method === "PUT" || method === "POST") && pathname === "/api/band/roster") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = assignBandRoleCore({
      workspaceDir,
      member: body?.member || "",
      skillId: body?.skill_id || "",
      stageName: body?.stage_name || "",
      extraAliases: body?.extra_aliases || [],
      swapWith: body?.swap_with || "",
      reset: Boolean(body?.reset),
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/band/tell") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await tellBandMemberCore({
      workspaceDir,
      member: body?.member || "",
      request: body?.request || "",
      args: body?.args || {},
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/band/jam") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await runBandJamCore({
      workspaceDir,
      title: body?.title,
      bpm: body?.bpm,
      bars: body?.bars,
      outputDir: body?.outputDir || body?.output_dir || "band_jam",
      source: body?.source || "test_tone",
      syntheticScreenshot:
        body?.syntheticScreenshot !== undefined
          ? Boolean(body.syntheticScreenshot)
          : body?.synthetic_screenshot !== false,
      baseLayerPath: body?.baseLayerPath || body?.base_layer_path || "",
      gridPosition: body?.gridPosition ?? body?.grid_position ?? 4,
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/fray-scrape/clear") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await scrapeClearOrVectorCore({
      workspaceDir,
      inputPattern: body?.input_pattern || "*.jpg",
      outputPath: body?.output_path || "",
      vectorize: body?.vectorize !== false,
      tolerance: body?.tolerance,
      featherPx: body?.feather_px,
      bgColorHex: body?.bg_color_hex || "",
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/fray-scrape/layer") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await scrapeLayerGridCore({
      workspaceDir,
      inputPattern: body?.input_pattern || "*.jpg",
      baseLayerPath: body?.base_layer_path || "",
      outputPath: body?.output_path || "composite.png",
      positions: body?.positions || [body?.position || 4],
      scale: body?.scale,
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/fray-tape/split-stereo") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await splitStereoAudioFileCore({
      workspaceDir,
      workspacePath: body?.workspace_path || "",
      outputDir: body?.output_dir || "",
      gain: body?.gain,
    });
    sendJson(res, 200, out);
    return true;
  }
  // FRAYMUS v10.0.0 — "ascii" SHA-Chained 9-Square Terminal Video Editor HTTP Routes
  if (method === "GET" && pathname === "/api/media/ascii-editor/library") {
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    sendJson(res, 200, listAsciiLibraryCore({ workspaceDir }));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/ascii-editor/eval") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await evalVideoToAsciiGridCore({
      workspaceDir,
      videoPath: body?.video_path || "",
      boardId: body?.board_id || "",
      fps: body?.fps,
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/ascii-editor/slot") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await editAsciiGridSlotCore({
      workspaceDir,
      boardId: body?.board_id || "",
      action: body?.action || "cut",
      slot: body?.slot,
      mediaPath: body?.media_path || "",
      clipSha: body?.clip_sha || "",
      durationSec: body?.duration_sec,
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/ascii-editor/stitch") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    const out = await stitchAsciiBoardCore({
      workspaceDir,
      boardId: body?.board_id || "",
      outputPath: body?.output_path || "ascii_cut.mp4",
      exportOtio: body?.export_otio !== false,
    });
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/ascii-editor/verify") {
    const body = await readJsonBody(req);
    const workspaceDir =
      teamOrchestrator?.workspaceDir ||
      process.env.FRAYMUS_WORKSPACE_DIR ||
      path.join(path.dirname(mediaDir), "team-workspace");
    sendJson(res, 200, verifyAsciiBoardChainCore({ workspaceDir, boardId: body?.board_id || "" }));
    return true;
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
    return true;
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
    sendJson(res, 200, out);
    return true;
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
    sendJson(res, 200, out);
    return true;
  }
  const cinemaVerifyMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)\/verify$/);
  if (method === "POST" && cinemaVerifyMatch) {
    const seqId = decodeURIComponent(cinemaVerifyMatch[1]);
    const out = verifyCinemaSequenceProvenanceCore(db, mediaDir, seqId);
    sendJson(res, 200, out);
    return true;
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
    sendJson(res, 200, out);
    return true;
  }
  const cinemaDeleteMatch = pathname.match(/^\/api\/media\/cinema\/sequences\/([^/]+)$/);
  if (method === "DELETE" && cinemaDeleteMatch) {
    const seqId = decodeURIComponent(cinemaDeleteMatch[1]);
    sendJson(res, 200, deleteCinemaSequence(db, seqId));
    return true;
  }

  // Sovereign Blender-by-Parts x Interactive Three.js Web Showcase Studio (v3.7.0)
  if (method === "GET" && pathname === "/api/media/parts/builds") {
    sendJson(res, 200, getPartsStudioContext(db));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/parts/ortho-sheet") {
    const body = await readJsonBody(req);
    const out = await generateOrthoFlatSheetCore(db, mediaDir, {
      preset_id: body?.preset_id || "sovereign-turbofan-engine",
      concept: body?.concept || "",
      offline_only: Boolean(body?.offline_only),
    });
    sendJson(res, 201, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/parts/audit") {
    const body = await readJsonBody(req, 5_000_000);
    const audit = auditPartsSpec(body?.parts_spec || body || {});
    sendJson(res, 200, audit);
    return true;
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
    sendJson(res, 201, { build });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/parts/judge") {
    const body = await readJsonBody(req);
    const out = await runBlindJudgeAuditCore(db, { build_id: body?.build_id || "" });
    sendJson(res, 200, out);
    return true;
  }
  const partsDeleteMatch = pathname.match(/^\/api\/media\/parts\/builds\/([^/]+)$/);
  if (method === "DELETE" && partsDeleteMatch) {
    const id = decodeURIComponent(partsDeleteMatch[1]);
    sendJson(res, 200, deletePartsBuild(db, id));
    return true;
  }

  // Sovereign Showrunner, Master Style DNA & Pure Green-Screen Moving-Video Avatar Studio (v3.8.0)
  if (method === "GET" && pathname === "/api/media/showrunner/context") {
    sendJson(res, 200, getShowrunnerContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/showrunner/style") {
    const body = await readJsonBody(req);
    const out = await synthesizeStyleDnaCore(db, body || {});
    sendJson(res, 201, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/showrunner/episode") {
    const body = await readJsonBody(req);
    const out = await produceDialogueEpisodeCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/avatar/green-composite") {
    const body = await readJsonBody(req);
    const out = await renderGreenScreenTwinVideoCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }

  // 4-Angle Camera Coverage, 7-Element UGC Product B-Roll, Blender-by-Parts Filming & 1-Click Social Multi-Export (v3.9.0)
  if (method === "GET" && pathname === "/api/media/distribution/context") {
    sendJson(res, 200, getDistributionContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/coverage/generate") {
    const body = await readJsonBody(req);
    const out = await generateMultiAngleCoverageCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/broll/generate") {
    const body = await readJsonBody(req, 28_000_000);
    const out = await renderProductBrollCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/social/export-pack") {
    const body = await readJsonBody(req);
    const out = exportSocialMultiPackCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const partsFilmMatch = pathname.match(/^\/api\/media\/parts\/builds\/([^/]+)\/film$/);
  if (method === "POST" && partsFilmMatch) {
    const id = decodeURIComponent(partsFilmMatch[1]);
    const body = await readJsonBody(req);
    const out = filmPartsBuildInBlenderCore(db, mediaDir, { ...(body || {}), build_id: id });
    sendJson(res, 201, out);
    return true;
  }

  // FRAYMUS v4.0.0 — Sovereign Autonomous Film Director Agent (Brief -> Master -> Social Release Kit)
  if (method === "GET" && pathname === "/api/media/director-agent/runs") {
    const out = await getAutonomousFilmContext(db);
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/director-agent/run") {
    const body = await readJsonBody(req);
    const out = await runAutonomousFilmAgentCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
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
    return true;
  }
  const afilmDeleteMatch = pathname.match(/^\/api\/media\/director-agent\/runs\/([^/]+)$/);
  if (method === "DELETE" && afilmDeleteMatch) {
    const runId = decodeURIComponent(afilmDeleteMatch[1]);
    sendJson(res, 200, deleteAutonomousFilmRun(db, runId));
    return true;
  }

  // FRAYMUS v4.1.0 — Sovereign Premiere Delivery Portals & 1-Click Release Kit .zip
  if (method === "GET" && pathname === "/api/media/premieres") {
    sendJson(res, 200, { items: listPremierePortals(db) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/premieres/publish") {
    const body = await readJsonBody(req);
    const out = publishPremierePortalCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const premiereDelMatch = pathname.match(/^\/api\/media\/premieres\/([^/]+)$/);
  if (method === "DELETE" && premiereDelMatch) {
    const slug = decodeURIComponent(premiereDelMatch[1]);
    sendJson(res, 200, deletePremierePortal(db, slug));
    return true;
  }

  // FRAYMUS v4.2.0 — Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley Studio
  if (method === "GET" && pathname === "/api/media/audio-master/context") {
    const out = await getAudioMasteringContext(db, mediaDir);
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/audio-master/foley") {
    const body = await readJsonBody(req);
    const out = generateFoleyPreviewCore(mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/audio-master/mix") {
    const body = await readJsonBody(req);
    const out = await masterMultiTrackAudioCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const audioMasterDelMatch = pathname.match(/^\/api\/media\/audio-master\/([^/]+)$/);
  if (method === "DELETE" && audioMasterDelMatch) {
    const id = decodeURIComponent(audioMasterDelMatch[1]);
    sendJson(res, 200, deleteAudioMaster(db, id));
    return true;
  }

  // FRAYMUS v4.3.0 — Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio
  if (method === "GET" && pathname === "/api/media/switcher/context") {
    sendJson(res, 200, getVirtualSwitcherContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/switcher/record") {
    const body = await readJsonBody(req);
    const out = recordVirtualBroadcastCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const bcastDelMatch = pathname.match(/^\/api\/media\/switcher\/recordings\/([^/]+)$/);
  if (method === "DELETE" && bcastDelMatch) {
    const id = decodeURIComponent(bcastDelMatch[1]);
    sendJson(res, 200, deleteBroadcastRecording(db, id));
    return true;
  }

  // FRAYMUS v4.7.0 — 1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio
  if (method === "GET" && pathname === "/api/media/dubbing/context") {
    const out = await getGlobalDubbingContext(db, mediaDir);
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/dubbing/run") {
    const body = await readJsonBody(req);
    const out = await dubVideoMultiLanguageCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const dubDelMatch = pathname.match(/^\/api\/media\/dubbing\/([^/]+)$/);
  if (method === "DELETE" && dubDelMatch) {
    const id = decodeURIComponent(dubDelMatch[1]);
    sendJson(res, 200, deleteGlobalDubRun(db, id));
    return true;
  }

  // FRAYMUS v5.0.0 — 1-Click Viral Clip Extractor, 9:16 Auto-Reframe & YouTube Chapter Splitter
  if (method === "GET" && pathname === "/api/media/clips/context") {
    const out = await getViralClipsContext(db, mediaDir);
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/clips/extract") {
    const body = await readJsonBody(req);
    const out = await extractViralClipsCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const clipDelMatch = pathname.match(/^\/api\/media\/clips\/([^/]+)$/);
  if (method === "DELETE" && clipDelMatch) {
    const id = decodeURIComponent(clipDelMatch[1]);
    sendJson(res, 200, deleteViralClipPack(db, id));
    return true;
  }

  // FRAYMUS v5.1.0 — 8-Bit Retro Game Edutainment Studio & Last-Frame I2V Chaining Engine
  if (method === "GET" && pathname === "/api/media/pixel-explainer/context") {
    const out = await getPixelExplainerContext(db);
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/pixel-explainer/ideas") {
    const body = await readJsonBody(req);
    const out = await generateIdeaMatrixCore(body || {});
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/pixel-explainer/plan") {
    const body = await readJsonBody(req);
    const out = compileProductionPlanCore(body || {});
    sendJson(res, 200, { plan: out });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/pixel-explainer/produce") {
    const body = await readJsonBody(req);
    const out = await producePixelExplainerCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const pxDelMatch = pathname.match(/^\/api\/media\/pixel-explainer\/([^/]+)$/);
  if (method === "DELETE" && pxDelMatch) {
    const id = decodeURIComponent(pxDelMatch[1]);
    sendJson(res, 200, deletePixelExplainerRun(db, id));
    return true;
  }

  // FRAYMUS v5.2.0 — 1-Click Faceless Channel Batch Factory & Content Calendar Autopilot
  if (method === "GET" && pathname === "/api/media/channel-batch/context") {
    sendJson(res, 200, getChannelBatchContext(db));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/channel-batch/run") {
    const body = await readJsonBody(req);
    const out = await runChannelBatchCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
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
    return true;
  }
  const batchDelMatch = pathname.match(/^\/api\/media\/channel-batch\/([^/]+)$/);
  if (method === "DELETE" && batchDelMatch) {
    const id = decodeURIComponent(batchDelMatch[1]);
    sendJson(res, 200, deleteChannelBatch(db, id));
    return true;
  }

  // FRAYMUS v5.3.0 — Split-Screen Reaction, Explainer & Tutorial Studio
  if (method === "GET" && pathname === "/api/media/reaction/context") {
    sendJson(res, 200, getReactionStudioContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/reaction/render") {
    const body = await readJsonBody(req);
    const out = await renderSplitScreenReactionCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const reactDelMatch = pathname.match(/^\/api\/media\/reaction\/([^/]+)$/);
  if (method === "DELETE" && reactDelMatch) {
    const id = decodeURIComponent(reactDelMatch[1]);
    sendJson(res, 200, deleteReactionRender(db, id));
    return true;
  }

  // FRAYMUS v5.4.0 — Sovereign CTR Thumbnail A/B Lab & Hook Title Simulator
  if (method === "GET" && pathname === "/api/media/ctr-lab/context") {
    const out = await getCtrLabContext(db, mediaDir);
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/ctr-lab/generate") {
    const body = await readJsonBody(req);
    const out = await generateCtrAbPackCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const ctrDelMatch = pathname.match(/^\/api\/media\/ctr-lab\/([^/]+)$/);
  if (method === "DELETE" && ctrDelMatch) {
    const id = decodeURIComponent(ctrDelMatch[1]);
    sendJson(res, 200, deleteCtrAbPack(db, id));
    return true;
  }

  // FRAYMUS v5.5.0 — AI Influencer Realism Lab, 24mm Phone-Cam Optical FX & 4-Stage Sovereign Voice Lock
  if (method === "GET" && pathname === "/api/media/realism-lab/context") {
    const out = await getRealismLabContext(db, mediaDir);
    sendJson(res, 200, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/realism-lab/compile") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { spec: compileRealismJsonSpecCore(body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/realism-lab/generate") {
    const body = await readJsonBody(req);
    const out = await generateUgcRealismPersonaCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const realPersDelMatch = pathname.match(/^\/api\/media\/realism-lab\/personas\/([^/]+)$/);
  if (method === "DELETE" && realPersDelMatch) {
    sendJson(res, 200, deleteRealismPersona(db, decodeURIComponent(realPersDelMatch[1])));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/realism-lab/voice-lock") {
    const body = await readJsonBody(req);
    const out = await cleanAndLockVoiceCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const vlockDelMatch = pathname.match(/^\/api\/media\/realism-lab\/voice-lock\/([^/]+)$/);
  if (method === "DELETE" && vlockDelMatch) {
    sendJson(res, 200, deleteVoiceConsistencyRun(db, decodeURIComponent(vlockDelMatch[1])));
    return true;
  }

  // FRAYMUS v5.6.0 — Sovereign Avatar Clone Timeline Director & Dual-Anchor Outfit Lock
  if (method === "GET" && pathname === "/api/media/clone-director/context") {
    sendJson(res, 200, getCloneDirectorContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/clone-director/outfit-anchor") {
    const body = await readJsonBody(req, 16_000_000);
    sendJson(res, 200, attachTwinOutfitAnchorCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/clone-director/compile") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { compiled: compileTimelinePromptCore(body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/clone-director/produce") {
    const body = await readJsonBody(req);
    const out = await produceCloneTimelinePackCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const cloneDelMatch = pathname.match(/^\/api\/media\/clone-director\/([^/]+)$/);
  if (method === "DELETE" && cloneDelMatch) {
    sendJson(res, 200, deleteCloneDirectorRun(db, decodeURIComponent(cloneDelMatch[1])));
    return true;
  }

  // FRAYMUS v5.7.0 — Sovereign AI Music Video Director & BPM Beat-Grid Studio
  if (method === "GET" && pathname === "/api/media/music-video/context") {
    sendJson(res, 200, getMusicVideoContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/music-video/blueprint") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { blueprint: compileMusicVideoBlueprintCore(body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/music-video/produce") {
    const body = await readJsonBody(req);
    const out = await produceMusicVideoPackCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const mvDelMatch = pathname.match(/^\/api\/media\/music-video\/([^/]+)$/);
  if (method === "DELETE" && mvDelMatch) {
    sendJson(res, 200, deleteMusicVideoRun(db, decodeURIComponent(mvDelMatch[1])));
    return true;
  }

  // FRAYMUS v5.8.0 — Sovereign Cinematic Ad Studio, Label Authority & Ad Multiplier SKU Factory
  if (method === "GET" && pathname === "/api/media/ad-multiplier/context") {
    sendJson(res, 200, getAdMultiplierContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/ad-multiplier/blueprint") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { blueprint: compileAdBlueprintCore(body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/ad-multiplier/produce") {
    const body = await readJsonBody(req);
    const out = await produceAdMultiplierPackCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const adDelMatch = pathname.match(/^\/api\/media\/ad-multiplier\/([^/]+)$/);
  if (method === "DELETE" && adDelMatch) {
    sendJson(res, 200, deleteAdMultiplierPack(db, decodeURIComponent(adDelMatch[1])));
    return true;
  }

  // FRAYMUS v5.9.0 — Music-First Game Trailer Architect & 8-Block Sequence Compiler
  if (method === "GET" && pathname === "/api/media/trailer/context") {
    sendJson(res, 200, getTrailerArchitectContext(db));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/trailer/compile") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { compiled: compileTrailerSequenceCore(body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/trailer/draft") {
    const body = await readJsonBody(req);
    const out = await produceTrailerDraftCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const trlPatchMatch = pathname.match(/^\/api\/media\/trailer\/([^/]+)\/patch-shot$/);
  if (method === "POST" && trlPatchMatch) {
    const body = await readJsonBody(req);
    sendJson(res, 200, patchTrailerShotCore(db, decodeURIComponent(trlPatchMatch[1]), body || {}));
    return true;
  }
  const trlFinMatch = pathname.match(/^\/api\/media\/trailer\/([^/]+)\/finalize$/);
  if (method === "POST" && trlFinMatch) {
    sendJson(res, 200, await finalizeTrailer1080pCore(db, mediaDir, decodeURIComponent(trlFinMatch[1])));
    return true;
  }
  const trlDelMatch = pathname.match(/^\/api\/media\/trailer\/([^/]+)$/);
  if (method === "DELETE" && trlDelMatch) {
    sendJson(res, 200, deleteTrailerRun(db, decodeURIComponent(trlDelMatch[1])));
    return true;
  }

  // FRAYMUS v6.0.0 — Sovereign 5-Skill Modular Cartoon Show Bible & Voice-Timed Episode Engine
  if (method === "GET" && pathname === "/api/media/cartoon-bible/context") {
    sendJson(res, 200, getCartoonSkillBibleContext(db));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cartoon-bible/compile") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { bible: compileCartoonShowBibleCore(body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cartoon-bible/produce") {
    const body = await readJsonBody(req);
    const out = await produceCartoonEpisodePackCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const cbibDelMatch = pathname.match(/^\/api\/media\/cartoon-bible\/([^/]+)$/);
  if (method === "DELETE" && cbibDelMatch) {
    sendJson(res, 200, deleteCartoonSkillBibleRun(db, decodeURIComponent(cbibDelMatch[1])));
    return true;
  }

  // FRAYMUS v6.2.0 — Sovereign Multi-Track NLE & Timeline Stitcher
  if (method === "GET" && pathname === "/api/media/nle-stitcher/context") {
    sendJson(res, 200, getNleStitcherContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/nle-stitcher/render") {
    const body = await readJsonBody(req);
    const out = await renderNleTimelineCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
  }
  const nleDelMatch = pathname.match(/^\/api\/media\/nle-stitcher\/([^/]+)$/);
  if (method === "DELETE" && nleDelMatch) {
    sendJson(res, 200, deleteNleStitcherRender(db, decodeURIComponent(nleDelMatch[1])));
    return true;
  }

  // FRAYMUS v6.3.0 — 1-Click Full Launch Empire Autopilot (Master NLE -> Viral 9:16 -> Global Dub -> CTR Lab -> Premiere Portal -> Empire .zip)
  if (method === "GET" && pathname === "/api/media/launch-empire/context") {
    sendJson(res, 200, getLaunchEmpireContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/launch-empire/run") {
    const body = await readJsonBody(req);
    const out = await runLaunchEmpireAutopilotCore(db, mediaDir, body || {});
    sendJson(res, 201, out);
    return true;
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
    return true;
  }
  const empDelMatch = pathname.match(/^\/api\/media\/launch-empire\/([^/]+)$/);
  if (method === "DELETE" && empDelMatch) {
    sendJson(res, 200, deleteLaunchEmpireRun(db, decodeURIComponent(empDelMatch[1])));
    return true;
  }

  // FRAYMUS v6.4.0 — Sovereign Distribution Command, Signed Webhook Publisher & Live RTX/Vault Telemetry
  if (method === "GET" && pathname === "/api/media/distribution-command/context") {
    sendJson(res, 200, await getDistributionCommandContext(db, mediaDir));
    return true;
  }
  if (method === "GET" && pathname === "/api/media/distribution-command/telemetry") {
    sendJson(res, 200, { telemetry: await collectHardwareTelemetry(db, mediaDir) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/distribution-command/dispatch") {
    const body = await readJsonBody(req);
    const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
    const out = await dispatchDistributionCampaignCore(db, mediaDir, { base_url: origin, ...(body || {}) });
    sendJson(res, 201, out);
    return true;
  }
  if (method === "POST" && pathname === "/api/media/distribution-command/vault/prune-temp") {
    sendJson(res, 200, pruneVaultTempFilesCore(db, mediaDir));
    return true;
  }
  const vaultDelMatch = pathname.match(/^\/api\/media\/distribution-command\/vault\/([^/]+)$/);
  if (method === "DELETE" && vaultDelMatch) {
    sendJson(res, 200, deleteVaultAssetCore(db, mediaDir, decodeURIComponent(vaultDelMatch[1])));
    return true;
  }
  const distDelMatch = pathname.match(/^\/api\/media\/distribution-command\/([^/]+)$/);
  if (method === "DELETE" && distDelMatch) {
    sendJson(res, 200, deleteDistributionDispatch(db, decodeURIComponent(distDelMatch[1])));
    return true;
  }

  // FRAYMUS v6.5.0 — Sovereign Portable Studio Snapshots, Cold-Backup / Restore & Multi-Machine LAN Sync
  if (method === "GET" && pathname === "/api/media/backup-sync/context") {
    const portMatch = String(req.headers.host || "").split(":")[1] || process.env.PORT || "3002";
    sendJson(res, 200, await getBackupSyncContext(db, mediaDir, { port: portMatch }));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/backup-sync/snapshot") {
    const body = await readJsonBody(req);
    sendJson(res, 201, createStudioSnapshotCore(db, mediaDir, body || {}));
    return true;
  }
  const snapDownloadMatch = pathname.match(/^\/api\/media\/backup-sync\/download\/([^/]+)$/);
  if (method === "GET" && snapDownloadMatch) {
    const rawFile = decodeURIComponent(snapDownloadMatch[1]);
    const safeFile = path.basename(rawFile);
    if (!safeFile || safeFile !== rawFile || safeFile.includes("..") || !/\.(zip|json)$/i.test(safeFile)) {
      sendJson(res, 400, { error: "Invalid snapshot filename" });
    return true;
    }
    const backupsDir = resolvePrivateBackupsDir(mediaDir);
    let filePath = path.join(backupsDir, safeFile);
    if (!fs.existsSync(filePath)) filePath = path.join(mediaDir, safeFile); // legacy fallback
    if (!fs.existsSync(filePath)) { sendJson(res, 404, { error: "Snapshot file not found" }); return true; }
    const st = fs.statSync(filePath);
    if (!st.isFile()) { sendJson(res, 404, { error: "Snapshot file not found" }); return true; }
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
    return true;
  }
  const snapVerMatch = pathname.match(/^\/api\/media\/backup-sync\/([^/]+)\/verify$/);
  if (method === "POST" && snapVerMatch) {
    sendJson(res, 200, { verification: verifyStudioSnapshotCore(db, mediaDir, decodeURIComponent(snapVerMatch[1])) });
    return true;
  }
  const snapResMatch = pathname.match(/^\/api\/media\/backup-sync\/([^/]+)\/restore$/);
  if (method === "POST" && snapResMatch) {
    const body = await readJsonBody(req);
    sendJson(res, 200, { restored: restoreStudioSnapshotCore(db, mediaDir, decodeURIComponent(snapResMatch[1]), body || {}) });
    return true;
  }
  const snapDelMatch = pathname.match(/^\/api\/media\/backup-sync\/([^/]+)$/);
  if (method === "DELETE" && snapDelMatch) {
    sendJson(res, 200, deleteStudioSnapshotCore(db, mediaDir, decodeURIComponent(snapDelMatch[1])));
    return true;
  }

  // FRAYMUS v6.6.0 — Sovereign Render Queue, Background Scheduler & 8-Point Self-Diagnostics
  if (method === "GET" && pathname === "/api/media/render-queue/context") {
    sendJson(res, 200, await getRenderQueueContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/render-queue/diagnostics") {
    sendJson(res, 200, { diagnostics: await runSelfDiagnosticsCore(db, mediaDir) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/render-queue/enqueue") {
    const body = await readJsonBody(req);
    sendJson(res, 201, await enqueueRenderJobCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/render-queue/pause") {
    const body = await readJsonBody(req);
    sendJson(res, 200, setRenderQueuePausedCore(db, mediaDir, Boolean(body?.paused)));
    return true;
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
    return true;
  }
  const rqRetryMatch = pathname.match(/^\/api\/media\/render-queue\/([^/]+)\/retry$/);
  if (method === "POST" && rqRetryMatch) {
    sendJson(res, 200, retryRenderJobCore(db, mediaDir, decodeURIComponent(rqRetryMatch[1])));
    return true;
  }
  const rqCancelMatch = pathname.match(/^\/api\/media\/render-queue\/([^/]+)\/cancel$/);
  if (method === "POST" && rqCancelMatch) {
    sendJson(res, 200, cancelRenderJobCore(db, decodeURIComponent(rqCancelMatch[1])));
    return true;
  }
  const rqDelMatch = pathname.match(/^\/api\/media\/render-queue\/([^/]+)$/);
  if (method === "DELETE" && rqDelMatch) {
    sendJson(res, 200, deleteRenderJobCore(db, decodeURIComponent(rqDelMatch[1])));
    return true;
  }

  // FRAYMUS v6.7.0 — SVA v2.1 Security Hub, Calibrated Epistemic Judge, 14-Attack Lab & Open Agentic Web
  if (method === "GET" && pathname === "/api/media/security-hub/context") {
    const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
    sendJson(res, 200, getSvaSecurityHubContext(db, { origin }));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/security-hub/scan") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { scan: runUnifiedSecurityScanCore(db, body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/security-hub/judge") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { audit: runEpistemicJudgeAudit(db, body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/security-hub/attacks") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { lab: runAll14AdversarialAttacks({ replayProtection: body?.replayProtection !== false }) });
    return true;
  }

  // FRAYMUS v6.8.0 — Pro Layer Thumbnail Forge, Physical Merch & Stencil Studio & 2-Bit/Comic Recipes
  if (method === "GET" && pathname === "/api/media/creative-forge/context") {
    sendJson(res, 200, getCreativeForgeExpansionContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/creative-forge/thumbnail") {
    const body = await readJsonBody(req);
    sendJson(res, 201, renderProThumbnailForgeCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/creative-forge/merch") {
    const body = await readJsonBody(req);
    sendJson(res, 201, generateStencilMerchPackCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/creative-forge/recipe") {
    const body = await readJsonBody(req);
    sendJson(res, 201, renderRetroRecipeVideoCore(db, mediaDir, body || {}));
    return true;
  }

  // FRAYMUS v6.9.0 — Client Discovery Copilot, Standalone Agent Workspace Factory & ECS Mission Hub
  if (method === "GET" && pathname === "/api/media/agency-factory/context") {
    sendJson(res, 200, getAgencyFactoryContext(db));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/agency-factory/discovery") {
    const body = await readJsonBody(req);
    const out = createDiscoveryBriefCore(db, body || {});
    if (out?.bus_event) dispatchEventWorkflows(db, [out.bus_event], 0, out.bus_event.payload_summary).catch(() => {});
    sendJson(res, 201, out);
    return true;
  }
  // FRAYMUS v9.0.0 — Sovereign Agency OS, Commercial Clearance, OTIO/FCPXML Export & Show Cartridges
  if (method === "POST" && pathname === "/api/agency/quote") {
    const body = await readJsonBody(req);
    sendJson(res, 201, generateAgencyQuoteCore(db, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/agency/clearance") {
    const body = await readJsonBody(req);
    sendJson(res, 200, auditRightsClearanceCore(db, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/nle/export-otio") {
    const body = await readJsonBody(req);
    sendJson(res, 200, exportTimelineOtioCore(body || {}));
    return true;
  }
  if (method === "GET" && pathname === "/api/media/cartridges") {
    sendJson(res, 200, { cartridges: listShowCartridges(db) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cartridges/fork") {
    const body = await readJsonBody(req);
    sendJson(res, 201, forkShowCartridgeCore(db, body || {}));
    return true;
  }
  const leadPromMatch = pathname.match(/^\/api\/media\/agency-factory\/leads\/([^/]+)\/promote$/);
  if (method === "POST" && leadPromMatch) {
    sendJson(res, 200, promoteLeadToEngagementCore(db, decodeURIComponent(leadPromMatch[1])));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/agency-factory/workspace") {
    const body = await readJsonBody(req);
    sendJson(res, 201, generateAgentWorkspaceZipCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/agency-factory/ecs") {
    const body = await readJsonBody(req);
    sendJson(res, 200, upsertEcsModuleAuditCore(db, body || {}));
    return true;
  }

  // FRAYMUS v9.2.1 — Antigravity Token Cache Meter & GEMINI.md Doctor
  if (method === "GET" && pathname === "/api/media/cache-meter/summary") {
    sendJson(res, 200, getCacheMeterSummaryCore(db, { rootDir: ROOT_DIR }));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cache-meter/turn") {
    const body = await readJsonBody(req);
    sendJson(res, 201, recordCacheMeterTurnCore(db, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cache-meter/doctor") {
    const body = await readJsonBody(req);
    if (typeof body?.content === "string" && body.content.trim()) {
      sendJson(res, 200, { audit: auditGeminiMdCore(body.content, { filename: body.filename || "GEMINI.md" }) });
      return true;
    }
    sendJson(res, 200, auditWorkspaceGeminiMdCore(ROOT_DIR));
    return true;
  }

  // FRAYMUS v7.0.0 — Self-Repairing "Think" Loop, Measured Model-Pool Router, Offline Cited Knowledge & RFC 6962 Merkle Proofs
  if (method === "GET" && pathname === "/api/media/intelligence-loop/context") {
    sendJson(res, 200, await getIntelligenceLoopContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/intelligence-loop/think") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { think: runThinkSelfRepairLoopCore(db, body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/intelligence-loop/model-pool") {
    sendJson(res, 200, { model_pool: await probeModelPoolCore() });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/intelligence-loop/knowledge/query") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { result: queryOfflineKnowledgeCore(db, body || {}) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/intelligence-loop/knowledge/ingest") {
    const body = await readJsonBody(req);
    sendJson(res, 201, ingestKnowledgeNoteCore(db, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/intelligence-loop/merkle") {
    const body = await readJsonBody(req);
    sendJson(res, 200, { merkle: buildAndVerifyMerkleVaultCore(db, mediaDir, body || {}) });
    return true;
  }

  if (method === "POST" && pathname === "/api/media/swap/check-mask") {
    const body = await readJsonBody(req);
    sendJson(res, 200, await checkMotionSwapMaskCore(db, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/swap/generate") {
    const body = await readJsonBody(req);
    sendJson(res, 201, await generateMotionSwapCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "GET" && pathname === "/api/media/vocab") {
    sendJson(res, 200, { ok: true, entries: getCustomVocabulary(db) });
    return true;
  }
  if (method === "PUT" && pathname === "/api/media/vocab") {
    const body = await readJsonBody(req);
    sendJson(res, 200, saveCustomVocabularyCore(db, Array.isArray(body) ? body : body?.entries || []));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/vocab/apply") {
    const body = await readJsonBody(req);
    sendJson(res, 200, applyCustomVocabularyCore(db, body || {}));
    return true;
  }

  // FRAYMUS v7.1.0 — Sovereign Creator Vault Importer & Real-Content Multi-Studio Benchmark
  if (method === "GET" && pathname === "/api/media/creator-vault/context") {
    sendJson(res, 200, getCreatorVaultContext(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/creator-vault/ingest") {
    const body = await readJsonBody(req);
    sendJson(res, 201, await ingestCreatorVideoCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/creator-vault/ingest-starter") {
    const body = await readJsonBody(req);
    sendJson(res, 201, await ingestStarterPackCore(db, mediaDir, body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/creator-vault/benchmark") {
    const body = await readJsonBody(req);
    sendJson(res, 201, await runCreatorBenchmarkCore(db, mediaDir, body || {}));
    return true;
  }
  const cvFrameMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/extract-frame$/);
  if (method === "POST" && cvFrameMatch) {
    const body = await readJsonBody(req);
    sendJson(res, 200, await extractCreatorFrameCore(db, mediaDir, decodeURIComponent(cvFrameMatch[1]), body || {}));
    return true;
  }
  const cvTwinMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/promote-twin$/);
  if (method === "POST" && cvTwinMatch) {
    const body = await readJsonBody(req);
    sendJson(res, 201, await promoteCreatorToTwinCore(db, mediaDir, decodeURIComponent(cvTwinMatch[1]), body || {}));
    return true;
  }
  const cvCapMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/captions$/);
  if (method === "POST" && cvCapMatch) {
    const body = await readJsonBody(req);
    sendJson(res, 201, extractCreatorCaptionsCore(db, mediaDir, decodeURIComponent(cvCapMatch[1]), body || {}));
    return true;
  }
  const cvPremMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/publish-premiere$/);
  if (method === "POST" && cvPremMatch) {
    const body = await readJsonBody(req);
    sendJson(
      res,
      201,
      await publishCreatorPremiereCore(db, mediaDir, decodeURIComponent(cvPremMatch[1]), body || {})
    );
    return true;
  }
  const cvViralMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)\/viral-whisper-shorts$/);
  if (method === "POST" && cvViralMatch) {
    const body = await readJsonBody(req);
    sendJson(
      res,
      201,
      await extractWhisperViralShortsCore(db, mediaDir, decodeURIComponent(cvViralMatch[1]), body || {})
    );
  return true;
  }
  const cvDelMatch = pathname.match(/^\/api\/media\/creator-vault\/([^/]+)$/);
  if (method === "DELETE" && cvDelMatch) {
    sendJson(res, 200, deleteCreatorImportCore(db, mediaDir, decodeURIComponent(cvDelMatch[1])));
    return true;
  }

  // FRAYMUS v8.0.0 — Grand Touring ("Apex Cockpit") Telemetry, Emissions Gate, Passport, Insurance & Roadside
  if (method === "GET" && pathname === "/api/media/apex-cockpit/summary") {
    const origin = `http://${req.headers.host || "127.0.0.1:3002"}`;
    sendJson(res, 200, await getApexCockpitSummaryCore(db, mediaDir, { origin }));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/apex-cockpit/emissions") {
    sendJson(res, 201, runEmissionsPreflightCore(db, mediaDir));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/apex-cockpit/roadside") {
    const body = await readJsonBody(req);
    sendJson(res, 201, await runRoadsideAssistanceCore(db, mediaDir, body || {}));
    return true;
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
    sendJson(res, 201, result);
    return true;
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
    sendJson(res, 200, compiled);
    return true;
  }

  // Cast & World Reference Bible Sheets (v3.3.0 — 3-Panel 18% Gray Character + 4-Panel 16:9 Location)
  if (method === "GET" && pathname === "/api/media/sheets") {
    sendJson(res, 200, {
      items: listWorldBibleSheets(db, mediaDir),
      styles: SHEET_STYLE_PRESETS,
      location_presets: LOCATION_SHEET_PRESETS,
    });
    return true;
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
    sendJson(res, 201, result);
    return true;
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
    sendJson(res, 201, result);
    return true;
  }
  const sheetDelMatch = pathname.match(/^\/api\/media\/sheets\/([^/]+)$/);
  if (method === "DELETE" && sheetDelMatch) {
    sendJson(res, 200, deleteWorldBibleSheet(db, mediaDir, decodeURIComponent(sheetDelMatch[1])));
    return true;
  }

  // Pro Studio Interactive Projects + Live SSE Progress Stream
  if (method === "GET" && pathname === "/api/media/projects") {
    const items = db.listStudioProjects({ limit: 30 }).map(hydrateProject);
    sendJson(res, 200, { items });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/projects") {
    const body = await readJsonBody(req);
    if (!body?.script || String(body.script).trim().length < 20) {
      sendJson(res, 400, { error: "script must be at least 20 characters" });
    return true;
    }
    const created = await draftStudioProjectCore(db, body);
    sendJson(res, 201, created);
    return true;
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
    return true;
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
    sendJson(res, 200, result);
    return true;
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
    sendJson(res, 200, result);
    return true;
  }
  const projRenderAllMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)\/render-all$/);
  if (method === "POST" && projRenderAllMatch) {
    const projectId = decodeURIComponent(projRenderAllMatch[1]);
    const body = await readJsonBody(req);
    const result = await renderAllStudioShotsCore(db, mediaDir, {
      projectId,
      forceReroll: Boolean(body?.force_reroll),
    });
    sendJson(res, 200, result);
    return true;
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
    sendJson(res, 200, result);
    return true;
  }
  const projItemMatch = pathname.match(/^\/api\/media\/projects\/([^/]+)$/);
  if (projItemMatch) {
    const id = decodeURIComponent(projItemMatch[1]);
    if (method === "GET") {
      const p = db.getStudioProject(id);
      if (!p) { sendJson(res, 404, { error: "Studio project not found" }); return true; }
      sendJson(res, 200, { project: hydrateProject(p) });
      return true;
    }
    if (method === "PATCH") {
      const body = await readJsonBody(req);
      const patch = { ...body };
      if (Array.isArray(patch.shots)) {
        patch.shots_json = JSON.stringify(patch.shots);
        delete patch.shots;
      }
      const updated = db.updateStudioProject(id, patch);
      if (!updated) { sendJson(res, 404, { error: "Studio project not found" }); return true; }
      sendJson(res, 200, { project: hydrateProject(updated) });
      return true;
    }
    if (method === "DELETE") {
      sendJson(res, 200, db.deleteStudioProject(id));
      return true;
    }
  }
  if (method === "POST" && pathname === "/api/media/produce/short") {
    const body = await readJsonBody(req);
    const script = String(body?.script || "").trim();
    if (script.length < 20) { sendJson(res, 400, { error: "script must be at least 20 characters" }); return true; }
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
    sendJson(res, 201, { job, video_url: videoUrl, contact_sheet_url: contactUrl, result: out });
    return true;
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
    sendJson(res, 201, { job, video_url: videoUrl, result: out });
    return true;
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
    sendJson(res, 201, { job, video_url: videoUrl, result: out });
    return true;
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
    sendJson(res, 201, { audio_url: audioUrl, result: out });
    return true;
  }
  if (method === "GET" && pathname === "/api/media/jobs") {
    const approval_status = urlObj.searchParams.get("approval_status") || undefined;
    const job_type = urlObj.searchParams.get("job_type") || undefined;
    const limit = Math.min(100, Number(urlObj.searchParams.get("limit")) || 40);
    sendJson(res, 200, {
      items: db.listMediaJobs({ limit, approval_status, job_type }),
    });
    return true;
  }
  const mediaJobApproveMatch = pathname.match(/^\/api\/media\/jobs\/([^/]+)\/approve$/);
  if (method === "POST" && mediaJobApproveMatch) {
    const id = decodeURIComponent(mediaJobApproveMatch[1]);
    const existing = db.getMediaJob(id);
    if (!existing) { sendJson(res, 404, { error: "Media job not found" }); return true; }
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
    sendJson(res, 200, { job: updated, premiere: publishedPremiere });
    return true;
  }
  const mediaJobDelMatch = pathname.match(/^\/api\/media\/jobs\/([^/]+)$/);
  if (method === "DELETE" && mediaJobDelMatch) {
    sendJson(res, 200, db.deleteMediaJob(decodeURIComponent(mediaJobDelMatch[1])));
    return true;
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
    sendJson(res, 201, { job, result });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/rea/analyze") {
    const data = ReaAnalyzeSchema.parse(await readJsonBody(req));
    const analysis = await analyzeGraphWithREA({
      graph: data.graph || DEFAULT_ENHANCE_GRAPH,
      goal: data.goal || "",
      db,
    });
    sendJson(res, 200, analysis);
    return true;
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
    sendJson(res, 201, { job, result });
    return true;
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
    sendJson(res, 201, { job, result });
    return true;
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
    sendJson(res, 201, { job, result });
    return true;
  }
  if (method === "GET" && pathname === "/api/media") {
    sendJson(res, 200, { items: db.listMediaAssets({ limit: 36 }) });
    return true;
  }
  if (method === "POST" && pathname === "/api/media/generate") {
    const data = MediaGenerateSchema.parse(await readJsonBody(req));
    const result = await generateMediaKitCore(db, mediaDir, data);
    sendJson(res, 201, result);
    return true;
  }
  const mediaItemMatch = pathname.match(/^\/api\/media\/([^/]+)$/);
  if (method === "DELETE" && mediaItemMatch) {
    sendJson(res, 200, db.deleteMediaAsset(decodeURIComponent(mediaItemMatch[1])));
    return true;
  }

  // FRAYMUS v9.3.0 — Director Craft & VFX Sequence Compiler
  if (method === "POST" && pathname === "/api/media/director-craft/compile") {
    const body = await readJsonBody(req);
    sendJson(res, 200, compileDirectorCraftPackCore(body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/director-craft/lint") {
    const body = await readJsonBody(req);
    sendJson(res, 200, lintDirectorPrompt(body?.prompt || ""));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/director-craft/rights-rewrite") {
    const body = await readJsonBody(req);
    sendJson(res, 200, rewriteRightsSafePromptCore(body || {}));
    return true;
  }

  // FRAYMUS v10.1.0 — Dan Kieft Cinema Craft Library (46 Camera Moves, Multi-Angle Editor, Acting Realism & Centisecond SFX)
  if (method === "GET" && pathname === "/api/media/cinema-craft/catalog") {
    sendJson(res, 200, getCinemaCraftCatalogCore());
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cinema-craft/camera-prompt") {
    const body = await readJsonBody(req);
    sendJson(res, 200, buildCameraMovePromptCore(body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cinema-craft/multi-angle-edit") {
    const body = await readJsonBody(req);
    sendJson(res, 200, planMultiAngleEditCore(body || {}));
    return true;
  }
  if (method === "POST" && pathname === "/api/media/cinema-craft/acting-scene") {
    const body = await readJsonBody(req);
    const scene = compileActingRealismSceneCore(body || {});
    const sfx = body?.include_sfx ? compileCentisecondSfxPromptCore(body.sfx || {}) : null;
    sendJson(res, 200, sfx ? { ...scene, sfx_prompt: sfx } : scene);
    return true;
  }

  return false;
}

// Standalone FRAYMUS API Client (zero third-party platform SDKs)

const ACCESS_KEY_STORAGE = "fraymus_access_key";

export function getStoredAccessKey() {
  try {
    return localStorage.getItem(ACCESS_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

export function setStoredAccessKey(key) {
  try {
    if (key) localStorage.setItem(ACCESS_KEY_STORAGE, key);
    else localStorage.removeItem(ACCESS_KEY_STORAGE);
  } catch {
    // Ignore storage errors
  }
}

async function request(path, { method = "GET", body, query } = {}) {
  let url = path;
  if (query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers = {};
  const accessKey = getStoredAccessKey();
  if (accessKey) headers["X-Fraymus-Key"] = accessKey;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data?.details) ? ` (${data.details.join("; ")})` : "";
    const err = new Error((data?.error || `Request failed (${res.status})`) + detail);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Health & Settings
  health: () => request("/api/health"),
  getSettings: () => request("/api/settings"),
  updateSettings: (patch) => request("/api/settings", { method: "PUT", body: patch }),
  testProvider: () => request("/api/settings/test", { method: "POST" }),
  exportWorkspace: () => request("/api/export"),

  // Chain Runs
  listRuns: (query = {}) => request("/api/runs", { query }),
  executeChain: (payload) => request("/api/runs/execute", { method: "POST", body: payload }),
  castJevVote: (runId, payload) =>
    request(`/api/runs/${encodeURIComponent(runId)}/vote`, { method: "POST", body: payload }),
  forgeFromRun: (runId, target) =>
    request(`/api/runs/${encodeURIComponent(runId)}/forge`, { method: "POST", body: { target } }),
  generateLaunchPack: (runId, payload = {}) =>
    request(`/api/runs/${encodeURIComponent(runId)}/launch-pack`, { method: "POST", body: payload }),
  verifyRunReceipt: (runId) =>
    request(`/api/runs/${encodeURIComponent(runId)}/verify-receipt`, { method: "POST" }),
  getOllamaModels: () => request("/api/ollama/models"),
  wireOllamaFleet: (payload = {}) =>
    request("/api/fleet/wire-ollama", { method: "POST", body: payload }),

  // SVA-Gate Membrane & Skill Crystallizer
  testMembrane: (text) => request("/api/sva/membrane-test", { method: "POST", body: { text } }),
  listCrystallizedSkills: () => request("/api/crystallizer"),
  induceCrystallizedSkill: (payload) =>
    request("/api/crystallizer/induce", { method: "POST", body: payload }),
  routeCrystallizedSkill: (id, task) =>
    request(`/api/crystallizer/${encodeURIComponent(id)}/route`, { method: "POST", body: { task } }),
  deleteCrystallizedSkill: (id) =>
    request(`/api/crystallizer/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Ledger
  listLedger: (query = {}) => request("/api/ledger", { query }),
  promoteLedger: (id) => request(`/api/ledger/${encodeURIComponent(id)}/promote`, { method: "POST" }),

  // Fleet
  listFleet: (query = {}) => request("/api/fleet", { query }),
  createAgent: (payload) => request("/api/fleet", { method: "POST", body: payload }),
  updateAgent: (id, patch) =>
    request(`/api/fleet/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteAgent: (id) => request(`/api/fleet/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Workflows & Live Bus
  listWorkflows: () => request("/api/workflows"),
  createWorkflow: (payload) => request("/api/workflows", { method: "POST", body: payload }),
  updateWorkflow: (id, patch) =>
    request(`/api/workflows/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteWorkflow: (id) => request(`/api/workflows/${encodeURIComponent(id)}`, { method: "DELETE" }),
  runWorkflow: (id) => request(`/api/workflows/${encodeURIComponent(id)}/run`, { method: "POST" }),
  listBusEvents: (query = {}) => request("/api/bus", { query }),
  fireWebhookEvent: async (eventType, secret, payload = {}) => {
    const res = await fetch(`/api/webhooks/${encodeURIComponent(eventType)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Secret": secret,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `Webhook failed (${res.status})`);
    return data;
  },

  // Intelligence Stack
  listStack: (query = {}) => request("/api/stack", { query }),

  // Media Forge & Design Studio (v2.3.0)
  listMedia: () => request("/api/media"),
  generateMedia: (payload) => request("/api/media/generate", { method: "POST", body: payload }),
  deleteMedia: (id) => request(`/api/media/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getMediaCapabilities: () => request("/api/media/capabilities"),
  listMediaJobs: (query = {}) => request("/api/media/jobs", { query }),
  decideMediaJob: (id, payload) =>
    request(`/api/media/jobs/${encodeURIComponent(id)}/approve`, { method: "POST", body: payload }),
  deleteMediaJob: (id) => request(`/api/media/jobs/${encodeURIComponent(id)}`, { method: "DELETE" }),
  runVisualDag: (payload) => request("/api/media/dag/run", { method: "POST", body: payload }),
  analyzeGraphREA: (payload) => request("/api/media/rea/analyze", { method: "POST", body: payload }),
  planStoryShort: (payload) => request("/api/media/shorts/plan", { method: "POST", body: payload }),
  composeHyperFrames: (payload) => request("/api/media/hyperframes/compose", { method: "POST", body: payload }),
  arrangeCantorStems: (payload) => request("/api/media/cantor/arrange", { method: "POST", body: payload }),
  produceGpuShort: (payload) => request("/api/media/produce/short", { method: "POST", body: payload }),
  produceWan22Cinema: (payload) => request("/api/media/produce/wan22", { method: "POST", body: payload }),
  produceHyperFrames30fps: (payload) => request("/api/media/produce/hyperframes", { method: "POST", body: payload }),
  produceAceStepMusic: (payload) => request("/api/media/produce/music", { method: "POST", body: payload }),

  // Pro Interactive Video Studio Projects (v2.6.0)
  listStudioProjects: () => request("/api/media/projects"),
  createStudioProject: (payload) => request("/api/media/projects", { method: "POST", body: payload }),
  updateStudioProject: (id, patch) =>
    request(`/api/media/projects/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteStudioProject: (id) =>
    request(`/api/media/projects/${encodeURIComponent(id)}`, { method: "DELETE" }),
  renderStudioShot: (id, shotIndex, payload = {}) =>
    request(`/api/media/projects/${encodeURIComponent(id)}/shots/${shotIndex}/render`, {
      method: "POST",
      body: payload,
    }),
  uploadStudioShotImage: (id, shotIndex, dataUrl) =>
    request(`/api/media/projects/${encodeURIComponent(id)}/shots/${shotIndex}/upload`, {
      method: "POST",
      body: { data_url: dataUrl },
    }),
  renderAllStudioShots: (id, payload = {}) =>
    request(`/api/media/projects/${encodeURIComponent(id)}/render-all`, { method: "POST", body: payload }),
  assembleStudioProject: (id, payload = {}) =>
    request(`/api/media/projects/${encodeURIComponent(id)}/assemble`, { method: "POST", body: payload }),

  // FORGE x Creator Nexus Sovereign Suite (v2.7.0)
  getCreatorDna: () => request("/api/creator-dna"),
  saveCreatorDna: (patch) => request("/api/creator-dna", { method: "PUT", body: patch }),
  runForgeArena: (payload = {}) => request("/api/media/forge/arena", { method: "POST", body: payload }),
  analyzeHypit: (payload) => request("/api/media/hypit/analyze", { method: "POST", body: payload }),
  runReaTeardown: (payload) => request("/api/media/rea/teardown", { method: "POST", body: payload }),
  exportShapedVideo: (payload) => request("/api/media/shaped/export", { method: "POST", body: payload }),

  // GlyphSmith Stego & Fraymus-Band Groove Engine (v2.8.0)
  stampGlyph: (payload) => request("/api/media/glyphsmith/stamp", { method: "POST", body: payload }),
  verifyGlyph: (text) => request("/api/media/glyphsmith/verify", { method: "POST", body: { text } }),
  jamFraymusBand: (payload) => request("/api/media/band/jam", { method: "POST", body: payload }),

  // Sovereign Avatar Animation & Real-Face Digital Twin Studio (v2.9.0 - v3.0.0)
  speakAvatar: (payload) => request("/api/media/avatar/speak", { method: "POST", body: payload }),
  generateAvatarPortrait: (payload) => request("/api/media/avatar/portrait", { method: "POST", body: payload }),
  renderAvatarVideo: (payload) => request("/api/media/avatar/render", { method: "POST", body: payload }),
  listDigitalTwins: () => request("/api/media/avatar/twins"),
  saveDigitalTwin: (payload) => request("/api/media/avatar/twins", { method: "POST", body: payload }),
  deleteDigitalTwin: (id) => request(`/api/media/avatar/twins/${encodeURIComponent(id)}`, { method: "DELETE" }),
  generateTwinNeuralLoop: (id, payload = {}) =>
    request(`/api/media/avatar/twins/${encodeURIComponent(id)}/neural-loop`, { method: "POST", body: payload }),
  stylizeDigitalTwin: (payload) => request("/api/media/avatar/stylize", { method: "POST", body: payload }),
  swapTwinBackdrop: (payload) => request("/api/media/avatar/backdrop", { method: "POST", body: payload }),
  uploadCustomAvatarVoice: (payload) => request("/api/media/avatar/voice-upload", { method: "POST", body: payload }),
  renderWan22TalkingTwin: (payload) => request("/api/media/avatar/twin-video", { method: "POST", body: payload }),

  // Blender 5.3 Headless 3D Previz, Live-Action RTX & 10-Block Director Compiler (v3.2.0)
  renderBlenderPreviz: (payload) => request("/api/media/blender/previz", { method: "POST", body: payload }),
  convertBlenderToLiveAction: (payload) => request("/api/media/blender/live-action", { method: "POST", body: payload }),
  compileDirectorPrompt: (payload) => request("/api/media/director/prompt", { method: "POST", body: payload }),

  // Cast & World Reference Bible Sheets (v3.3.0)
  listWorldSheets: () => request("/api/media/sheets"),
  generateCharacterSheet: (payload) => request("/api/media/sheets/character", { method: "POST", body: payload }),
  generateLocationSheet: (payload) => request("/api/media/sheets/location", { method: "POST", body: payload }),
  deleteWorldSheet: (id) => request(`/api/media/sheets/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Live LAN QR-Code Phone Gyro-to-Blender Camera Bridge (v3.4.0)
  createPhoneCamSession: (payload = {}) => request("/api/media/blender/phone/session", { method: "POST", body: payload }),
  savePhoneCamTake: (id, payload) =>
    request(`/api/media/blender/phone/${encodeURIComponent(id)}/take`, { method: "POST", body: payload }),
  resetPhoneCamPose: (id) =>
    request(`/api/media/blender/phone/${encodeURIComponent(id)}/reset`, { method: "POST" }),

  // Cast-Locked Multi-Shot Cinema Sequencer & Director's Cut Studio (v3.5.0 - v3.6.0)
  listCinemaSequences: () => request("/api/media/cinema/sequences"),
  createCinemaSequence: (payload) => request("/api/media/cinema/sequences", { method: "POST", body: payload }),
  deleteCinemaSequence: (id) =>
    request(`/api/media/cinema/sequences/${encodeURIComponent(id)}`, { method: "DELETE" }),
  updateCinemaSequenceShots: (sequenceId, payload) =>
    request(`/api/media/cinema/sequences/${encodeURIComponent(sequenceId)}/shots`, {
      method: "PATCH",
      body: payload,
    }),
  renderCinemaShot: (sequenceId, shotIndex, payload = {}) =>
    request(`/api/media/cinema/sequences/${encodeURIComponent(sequenceId)}/shots/${shotIndex}/render`, {
      method: "POST",
      body: payload,
    }),
  assembleCinemaCut: (sequenceId, payload = {}) =>
    request(`/api/media/cinema/sequences/${encodeURIComponent(sequenceId)}/assemble`, {
      method: "POST",
      body: payload,
    }),
  verifyCinemaProvenance: (sequenceId) =>
    request(`/api/media/cinema/sequences/${encodeURIComponent(sequenceId)}/verify`, { method: "POST" }),

  // Sovereign Blender-by-Parts x Interactive Three.js Web Showcase (v3.7.0)
  listPartsBuilds: () => request("/api/media/parts/builds"),
  generateOrthoFlatSheet: (payload) => request("/api/media/parts/ortho-sheet", { method: "POST", body: payload }),
  auditPartsSpec: (parts_spec) => request("/api/media/parts/audit", { method: "POST", body: { parts_spec } }),
  buildBlenderByParts: (payload) => request("/api/media/parts/build", { method: "POST", body: payload }),
  runBlindPartsJudge: (build_id) => request("/api/media/parts/judge", { method: "POST", body: { build_id } }),
  deletePartsBuild: (id) => request(`/api/media/parts/builds/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Sovereign Showrunner, Master Style DNA & Green-Screen Video Avatar Studio (v3.8.0)
  getShowrunnerContext: () => request("/api/media/showrunner/context"),
  synthesizeStyleDna: (payload) => request("/api/media/showrunner/style", { method: "POST", body: payload }),
  produceDialogueEpisode: (payload) => request("/api/media/showrunner/episode", { method: "POST", body: payload }),
  renderGreenScreenComposite: (payload) =>
    request("/api/media/avatar/green-composite", { method: "POST", body: payload }),

  // 4-Angle Coverage, 7-Element Product B-Roll, Blender-by-Parts Filming & 1-Click Social Multi-Export (v3.9.0)
  getDistributionContext: () => request("/api/media/distribution/context"),
  generateMultiAngleCoverage: (payload) => request("/api/media/coverage/generate", { method: "POST", body: payload }),
  renderProductBroll: (payload) => request("/api/media/broll/generate", { method: "POST", body: payload }),
  exportSocialMultiPack: (payload) => request("/api/media/social/export-pack", { method: "POST", body: payload }),
  filmPartsBuildInBlender: (buildId, payload = {}) =>
    request(`/api/media/parts/builds/${encodeURIComponent(buildId)}/film`, { method: "POST", body: payload }),

  // FRAYMUS v4.0.0 — Sovereign Autonomous Film Director Agent
  listAutonomousFilmRuns: () => request("/api/media/director-agent/runs"),
  runAutonomousFilmAgent: (payload) => request("/api/media/director-agent/run", { method: "POST", body: payload }),
  deleteAutonomousFilmRun: (id) =>
    request(`/api/media/director-agent/runs/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v4.1.0 — Sovereign Premiere Delivery Portals, Release Kit .zip & Client Sign-Off
  listPremieres: () => request("/api/media/premieres"),
  publishPremierePortal: (payload) => request("/api/media/premieres/publish", { method: "POST", body: payload }),
  verifyPremierePortal: (slug) =>
    request(`/api/media/premieres/${encodeURIComponent(slug)}/verify`, { method: "POST" }),
  submitPremiereFeedback: (slug, payload) =>
    request(`/api/media/premieres/${encodeURIComponent(slug)}/feedback`, { method: "POST", body: payload }),
  deletePremierePortal: (slug) =>
    request(`/api/media/premieres/${encodeURIComponent(slug)}`, { method: "DELETE" }),

  // FRAYMUS v4.2.0 — Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley Studio
  getAudioMasterContext: () => request("/api/media/audio-master/context"),
  generateFoleyPreview: (payload) => request("/api/media/audio-master/foley", { method: "POST", body: payload }),
  masterMultiTrackAudio: (payload) => request("/api/media/audio-master/mix", { method: "POST", body: payload }),
  deleteAudioMaster: (id) =>
    request(`/api/media/audio-master/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v4.3.0 — Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio
  getVirtualSwitcherContext: () => request("/api/media/switcher/context"),
  recordVirtualBroadcast: (payload) => request("/api/media/switcher/record", { method: "POST", body: payload }),
  deleteBroadcastRecording: (id) =>
    request(`/api/media/switcher/recordings/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v4.7.0 — 1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio
  getGlobalDubbingContext: () => request("/api/media/dubbing/context"),
  runGlobalDubbing: (payload) => request("/api/media/dubbing/run", { method: "POST", body: payload }),
  deleteGlobalDubRun: (id) =>
    request(`/api/media/dubbing/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.0.0 — 1-Click Viral Clip Extractor, 9:16 Auto-Reframe & YouTube Chapter Splitter
  getViralClipsContext: () => request("/api/media/clips/context"),
  extractViralClips: (payload) => request("/api/media/clips/extract", { method: "POST", body: payload }),
  deleteViralClipPack: (id) =>
    request(`/api/media/clips/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.1.0 — 8-Bit Retro Game Edutainment Studio & Last-Frame Chaining Engine
  getPixelExplainerContext: () => request("/api/media/pixel-explainer/context"),
  generatePixelIdeas: (payload) => request("/api/media/pixel-explainer/ideas", { method: "POST", body: payload }),
  compilePixelPlan: (payload) => request("/api/media/pixel-explainer/plan", { method: "POST", body: payload }),
  producePixelExplainer: (payload) => request("/api/media/pixel-explainer/produce", { method: "POST", body: payload }),
  deletePixelExplainerRun: (id) =>
    request(`/api/media/pixel-explainer/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.2.0 — 1-Click Faceless Channel Batch Factory & Content Calendar Autopilot
  getChannelBatchContext: () => request("/api/media/channel-batch/context"),
  runChannelBatch: (payload) => request("/api/media/channel-batch/run", { method: "POST", body: payload }),
  deleteChannelBatch: (id) =>
    request(`/api/media/channel-batch/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.3.0 — Split-Screen Reaction, Explainer & Tutorial Studio
  getReactionStudioContext: () => request("/api/media/reaction/context"),
  renderSplitScreenReaction: (payload) => request("/api/media/reaction/render", { method: "POST", body: payload }),
  deleteReactionRender: (id) =>
    request(`/api/media/reaction/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.4.0 — Sovereign CTR Thumbnail A/B Lab & Hook Title Simulator
  getCtrLabContext: () => request("/api/media/ctr-lab/context"),
  generateCtrAbPack: (payload) => request("/api/media/ctr-lab/generate", { method: "POST", body: payload }),
  deleteCtrAbPack: (id) =>
    request(`/api/media/ctr-lab/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.5.0 — AI Influencer Realism Lab, 24mm Phone-Cam Optical FX & 4-Stage Voice Consistency Lock
  getRealismLabContext: () => request("/api/media/realism-lab/context"),
  compileRealismSpec: (payload) => request("/api/media/realism-lab/compile", { method: "POST", body: payload }),
  generateUgcRealismPersona: (payload) => request("/api/media/realism-lab/generate", { method: "POST", body: payload }),
  deleteRealismPersona: (id) =>
    request(`/api/media/realism-lab/personas/${encodeURIComponent(id)}`, { method: "DELETE" }),
  runVoiceConsistencyLock: (payload) => request("/api/media/realism-lab/voice-lock", { method: "POST", body: payload }),
  deleteVoiceConsistencyRun: (id) =>
    request(`/api/media/realism-lab/voice-lock/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.6.0 — Sovereign Avatar Clone Timeline Director & Dual-Anchor Outfit Lock
  getCloneDirectorContext: () => request("/api/media/clone-director/context"),
  attachTwinOutfitAnchor: (payload) => request("/api/media/clone-director/outfit-anchor", { method: "POST", body: payload }),
  compileCloneTimelinePrompt: (payload) => request("/api/media/clone-director/compile", { method: "POST", body: payload }),
  produceCloneTimelinePack: (payload) => request("/api/media/clone-director/produce", { method: "POST", body: payload }),
  deleteCloneDirectorRun: (id) =>
    request(`/api/media/clone-director/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.7.0 — Sovereign AI Music Video Director & BPM Beat-Grid Studio
  getMusicVideoContext: () => request("/api/media/music-video/context"),
  compileMusicVideoBlueprint: (payload) => request("/api/media/music-video/blueprint", { method: "POST", body: payload }),
  produceMusicVideoPack: (payload) => request("/api/media/music-video/produce", { method: "POST", body: payload }),
  deleteMusicVideoRun: (id) =>
    request(`/api/media/music-video/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.8.0 — Sovereign Cinematic Ad Studio, Label Authority & Ad Multiplier
  getAdMultiplierContext: () => request("/api/media/ad-multiplier/context"),
  compileAdBlueprint: (payload) => request("/api/media/ad-multiplier/blueprint", { method: "POST", body: payload }),
  produceAdMultiplierPack: (payload) => request("/api/media/ad-multiplier/produce", { method: "POST", body: payload }),
  deleteAdMultiplierPack: (id) =>
    request(`/api/media/ad-multiplier/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v5.9.0 / v9.8.0 — Music-First Game Trailer Architect & 9-Block Seedance 2.5 Compiler + Signal 120s Converging Script
  getTrailerArchitectContext: () => request("/api/media/trailer/context"),
  compileTrailerSequence: (payload) => request("/api/media/trailer/compile", { method: "POST", body: payload }),
  compileConvergingCinemaScript: (payload) =>
    request("/api/media/cinema-sequencer/converging-script", { method: "POST", body: payload }),
  produceTrailerDraft: (payload) => request("/api/media/trailer/draft", { method: "POST", body: payload }),
  patchTrailerShot: (id, payload) =>
    request(`/api/media/trailer/${encodeURIComponent(id)}/patch-shot`, { method: "POST", body: payload }),
  finalizeTrailer1080p: (id) =>
    request(`/api/media/trailer/${encodeURIComponent(id)}/finalize`, { method: "POST" }),
  deleteTrailerRun: (id) =>
    request(`/api/media/trailer/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v6.0.0 — 5-Skill Modular Cartoon Show Bible & Voice-Timed Episode Engine
  getCartoonSkillBibleContext: () => request("/api/media/cartoon-bible/context"),
  compileCartoonSkillBible: (payload) => request("/api/media/cartoon-bible/compile", { method: "POST", body: payload }),
  produceCartoonEpisodePack: (payload) => request("/api/media/cartoon-bible/produce", { method: "POST", body: payload }),
  deleteCartoonSkillBibleRun: (id) =>
    request(`/api/media/cartoon-bible/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v6.2.0 — Sovereign Multi-Track NLE & Timeline Stitcher
  getNleStitcherContext: () => request("/api/media/nle-stitcher/context"),
  renderNleTimeline: (payload) => request("/api/media/nle-stitcher/render", { method: "POST", body: payload }),
  deleteNleStitcherRender: (id) =>
    request(`/api/media/nle-stitcher/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v6.3.0 — 1-Click Full Launch Empire Autopilot
  getLaunchEmpireContext: () => request("/api/media/launch-empire/context"),
  runLaunchEmpire: (payload) => request("/api/media/launch-empire/run", { method: "POST", body: payload }),
  deleteLaunchEmpireRun: (id) =>
    request(`/api/media/launch-empire/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v6.4.0 — Sovereign Distribution Command, Signed Webhooks & Hardware/Vault Telemetry
  getDistributionCommandContext: () => request("/api/media/distribution-command/context"),
  getHardwareTelemetry: () => request("/api/media/distribution-command/telemetry"),
  dispatchDistributionCampaign: (payload) =>
    request("/api/media/distribution-command/dispatch", { method: "POST", body: payload }),
  pruneVaultTempFiles: () => request("/api/media/distribution-command/vault/prune-temp", { method: "POST" }),
  deleteVaultAsset: (filename) =>
    request(`/api/media/distribution-command/vault/${encodeURIComponent(filename)}`, { method: "DELETE" }),
  deleteDistributionDispatch: (id) =>
    request(`/api/media/distribution-command/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v6.5.0 — Sovereign Portable Studio Snapshots, Cold-Backup / Restore & LAN Sync
  getBackupSyncContext: () => request("/api/media/backup-sync/context"),
  createStudioSnapshot: (payload) => request("/api/media/backup-sync/snapshot", { method: "POST", body: payload }),
  verifyStudioSnapshot: (id) =>
    request(`/api/media/backup-sync/${encodeURIComponent(id)}/verify`, { method: "POST" }),
  restoreStudioSnapshot: (id, payload) =>
    request(`/api/media/backup-sync/${encodeURIComponent(id)}/restore`, { method: "POST", body: payload }),
  deleteStudioSnapshot: (id) =>
    request(`/api/media/backup-sync/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v6.6.0 — Sovereign Render Queue, Background Scheduler & 8-Point Self-Diagnostics
  getRenderQueueContext: () => request("/api/media/render-queue/context"),
  runSelfDiagnostics: () => request("/api/media/render-queue/diagnostics", { method: "POST" }),
  enqueueRenderJob: (payload) => request("/api/media/render-queue/enqueue", { method: "POST", body: payload }),
  setRenderQueuePaused: (paused) =>
    request("/api/media/render-queue/pause", { method: "POST", body: { paused: Boolean(paused) } }),
  retryRenderJob: (id) =>
    request(`/api/media/render-queue/${encodeURIComponent(id)}/retry`, { method: "POST" }),
  cancelRenderJob: (id) =>
    request(`/api/media/render-queue/${encodeURIComponent(id)}/cancel`, { method: "POST" }),
  deleteRenderJob: (id) =>
    request(`/api/media/render-queue/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v6.7.0 — SVA v2.1 Security Hub, Epistemic Judge & 14-Attack Lab
  getSvaSecurityHubContext: () => request("/api/media/security-hub/context"),
  runSvaSecurityScan: (payload) => request("/api/media/security-hub/scan", { method: "POST", body: payload }),
  runSvaEpistemicJudge: (payload) => request("/api/media/security-hub/judge", { method: "POST", body: payload }),
  runSva14Attacks: (payload) => request("/api/media/security-hub/attacks", { method: "POST", body: payload }),

  // FRAYMUS v6.8.0 — Pro Layer Thumbnail Forge, Stencil Merch Studio & 2-Bit/Comic Video Recipes
  getCreativeForgeContext: () => request("/api/media/creative-forge/context"),
  renderProThumbnailForge: (payload) => request("/api/media/creative-forge/thumbnail", { method: "POST", body: payload }),
  generateStencilMerchPack: (payload) => request("/api/media/creative-forge/merch", { method: "POST", body: payload }),
  renderRetroRecipeVideo: (payload) => request("/api/media/creative-forge/recipe", { method: "POST", body: payload }),

  // FRAYMUS v6.9.0 — Client Discovery Copilot, Owned Agent Workspace Factory & ECS Mission Hub
  getAgencyFactoryContext: () => request("/api/media/agency-factory/context"),
  createDiscoveryBrief: (payload) => request("/api/media/agency-factory/discovery", { method: "POST", body: payload }),
  promoteDiscoveryLead: (id) =>
    request(`/api/media/agency-factory/leads/${encodeURIComponent(id)}/promote`, { method: "POST" }),
  generateAgentWorkspace: (payload) => request("/api/media/agency-factory/workspace", { method: "POST", body: payload }),
  upsertEcsModuleAudit: (payload) => request("/api/media/agency-factory/ecs", { method: "POST", body: payload }),

  // FRAYMUS v7.0.0 — Self-Repairing "Think" Loop, Measured Model Pool, Offline Cited Knowledge & RFC 6962 Merkle Proofs
  getIntelligenceLoopContext: () => request("/api/media/intelligence-loop/context"),
  runThinkSelfRepairLoop: (payload) => request("/api/media/intelligence-loop/think", { method: "POST", body: payload }),
  probeModelPool: () => request("/api/media/intelligence-loop/model-pool", { method: "POST" }),
  queryOfflineKnowledge: (payload) =>
    request("/api/media/intelligence-loop/knowledge/query", { method: "POST", body: payload }),
  ingestKnowledgeNote: (payload) =>
    request("/api/media/intelligence-loop/knowledge/ingest", { method: "POST", body: payload }),
  verifyMerkleVault: (payload) => request("/api/media/intelligence-loop/merkle", { method: "POST", body: payload }),

  // FRAYMUS v7.1.0 — Sovereign Creator Vault Importer & Real-Content Multi-Studio Benchmark
  getCreatorVaultContext: () => request("/api/media/creator-vault/context"),
  ingestCreatorVideo: (payload) => request("/api/media/creator-vault/ingest", { method: "POST", body: payload }),
  ingestCreatorStarterPack: (payload) =>
    request("/api/media/creator-vault/ingest-starter", { method: "POST", body: payload || {} }),
  runCreatorBenchmark: (payload) => request("/api/media/creator-vault/benchmark", { method: "POST", body: payload || {} }),
  extractCreatorFrame: (id, payload) =>
    request(`/api/media/creator-vault/${encodeURIComponent(id)}/extract-frame`, { method: "POST", body: payload || {} }),
  promoteCreatorToTwin: (id, payload) =>
    request(`/api/media/creator-vault/${encodeURIComponent(id)}/promote-twin`, { method: "POST", body: payload || {} }),
  extractCreatorCaptions: (id, payload) =>
    request(`/api/media/creator-vault/${encodeURIComponent(id)}/captions`, { method: "POST", body: payload || {} }),
  publishCreatorPremiere: (id, payload) =>
    request(`/api/media/creator-vault/${encodeURIComponent(id)}/publish-premiere`, { method: "POST", body: payload || {} }),
  extractWhisperViralShorts: (id, payload) =>
    request(`/api/media/creator-vault/${encodeURIComponent(id)}/viral-whisper-shorts`, { method: "POST", body: payload || {} }),
  deleteCreatorImport: (id) =>
    request(`/api/media/creator-vault/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v8.0.0 — Grand Touring ("Apex Cockpit") Telemetry, Emissions Gate, Passport, Insurance & Roadside
  getApexCockpitSummary: () => request("/api/media/apex-cockpit/summary"),
  runApexEmissionsCheck: () => request("/api/media/apex-cockpit/emissions", { method: "POST", body: {} }),
  runApexRoadside: (payload) => request("/api/media/apex-cockpit/roadside", { method: "POST", body: payload || {} }),
  getCacheMeterSummary: () => request("/api/media/cache-meter/summary"),
  recordCacheMeterTurn: (payload) => request("/api/media/cache-meter/turn", { method: "POST", body: payload || {} }),
  runGeminiMdDoctor: (payload) => request("/api/media/cache-meter/doctor", { method: "POST", body: payload || {} }),

  // FRAYMUS v9.1.0 — Annotations, Parallel DAG Waves, Custom Vocab, Motion Swap, Watchdog & Model Fit
  listRunAnnotations: (runId) => request(`/api/runs/${encodeURIComponent(runId)}/annotations`),
  addRunAnnotation: (runId, payload) =>
    request(`/api/runs/${encodeURIComponent(runId)}/annotations`, { method: "POST", body: payload }),
  updateRunAnnotation: (runId, annId, patch) =>
    request(`/api/runs/${encodeURIComponent(runId)}/annotations/${encodeURIComponent(annId)}`, {
      method: "PATCH",
      body: patch,
    }),
  deleteRunAnnotation: (runId, annId) =>
    request(`/api/runs/${encodeURIComponent(runId)}/annotations/${encodeURIComponent(annId)}`, { method: "DELETE" }),
  compileTaskDag: (payload) => request("/api/planner/compile-dag", { method: "POST", body: payload }),
  getCustomVocab: () => request("/api/media/vocab"),
  saveCustomVocab: (entries) => request("/api/media/vocab", { method: "PUT", body: { entries } }),
  applyCustomVocab: (payload) => request("/api/media/vocab/apply", { method: "POST", body: payload }),
  checkMotionSwapMask: (payload) => request("/api/media/swap/check-mask", { method: "POST", body: payload }),
  generateMotionSwap: (payload) => request("/api/media/swap/generate", { method: "POST", body: payload }),
  getModelFit: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString();
    return request(`/api/system/model-fit${qs ? `?${qs}` : ""}`);
  },
  runWatchdog: (payload = {}) => request("/api/system/watchdog", { method: "POST", body: payload }),
  buildErrorReport: (payload) => request("/api/system/error-report", { method: "POST", body: payload }),

  // Code Forge
  listCode: () => request("/api/code"),
  generateCode: (payload) => request("/api/code/generate", { method: "POST", body: payload }),
  deleteCode: (id) => request(`/api/code/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Engagements
  listEngagements: () => request("/api/engagements"),
  createEngagement: (payload) => request("/api/engagements", { method: "POST", body: payload }),
  updateEngagement: (id, patch) =>
    request(`/api/engagements/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteEngagement: (id) =>
    request(`/api/engagements/${encodeURIComponent(id)}`, { method: "DELETE" }),
  draftEngagementDocs: (id) =>
    request(`/api/engagements/${encodeURIComponent(id)}/draft`, { method: "POST" }),

  // FRAYMUS v9.4.0 — Live Autonomous Team OS (/api/team/*)
  getTeamState: () => request("/api/team/state"),
  createTeamSseTicket: () => request("/api/team/events/ticket", { method: "POST" }),
  updateTeamSettings: (patch) => request("/api/team/settings", { method: "PATCH", body: patch }),
  getTeamMessages: (agentId) => request(`/api/team/agents/${encodeURIComponent(agentId)}/messages`),
  sendTeamMessage: (agentId, text, answer = null) =>
    request(`/api/team/agents/${encodeURIComponent(agentId)}/messages`, {
      method: "POST",
      body: { text, answer },
    }),
  clearTeamMessages: (agentId) =>
    request(`/api/team/agents/${encodeURIComponent(agentId)}/messages`, { method: "DELETE" }),
  stopTeamAgent: (agentId) =>
    request(`/api/team/agents/${encodeURIComponent(agentId)}/stop`, { method: "POST" }),
  markTeamAgentRead: (agentId) =>
    request(`/api/team/agents/${encodeURIComponent(agentId)}/read`, { method: "POST" }),
  getTeamAgentMemory: (agentId) => request(`/api/team/agents/${encodeURIComponent(agentId)}/memory`),
  saveTeamAgentMemory: (agentId, content) =>
    request(`/api/team/agents/${encodeURIComponent(agentId)}/memory`, {
      method: "PUT",
      body: { content },
    }),
  getTeamUserMemory: () => request("/api/team/user-memory"),
  saveTeamUserMemory: (content) =>
    request("/api/team/user-memory", { method: "PUT", body: { content } }),
  getTeamWorkspaceFiles: () => request("/api/team/workspace"),
  getTeamWorkspaceFile: (filePath) =>
    request(`/api/team/workspace/file?path=${encodeURIComponent(filePath)}`),
  saveTeamWorkspaceFile: (filePath, content) =>
    request("/api/team/workspace/file", { method: "PUT", body: { path: filePath, content } }),
  deleteTeamWorkspaceFile: (filePath) =>
    request(`/api/team/workspace/file?path=${encodeURIComponent(filePath)}`, { method: "DELETE" }),
  addTeamRoutine: (agentId, payload) =>
    request(`/api/team/agents/${encodeURIComponent(agentId)}/routines`, {
      method: "POST",
      body: payload,
    }),
  updateTeamRoutine: (id, patch) =>
    request(`/api/team/routines/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }),
  deleteTeamRoutine: (id) =>
    request(`/api/team/routines/${encodeURIComponent(id)}`, { method: "DELETE" }),
  runTeamRoutine: (id) =>
    request(`/api/team/routines/${encodeURIComponent(id)}/run`, { method: "POST" }),
  addTeamRule: (kind, rule) => request("/api/team/rules", { method: "POST", body: { kind, rule } }),
  deleteTeamRule: (id) =>
    request(`/api/team/rules/${encodeURIComponent(id)}`, { method: "DELETE" }),
  decideTeamApproval: (id, decision) =>
    request(`/api/team/approvals/${encodeURIComponent(id)}/decide`, {
      method: "POST",
      body: { decision },
    }),
  addTeamVaultSecret: (payload) => request("/api/team/vault", { method: "POST", body: payload }),
  deleteTeamVaultSecret: (id) =>
    request(`/api/team/vault/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // FRAYMUS v9.5.0 — REA (Reverse Engineer Anything) Agent & Workbench (/api/rea/*)
  getReaStatus: () => request("/api/rea/status"),
  listReaEvidence: (limit = 30) => request("/api/rea/evidence", { query: { limit } }),
  reaInspectArtifact: (payload) => request("/api/rea/inspect", { method: "POST", body: payload }),
  reaByteEntropy: (payload) => request("/api/rea/entropy", { method: "POST", body: payload }),
  reaAnalyzeJs: (payload) => request("/api/rea/analyze-js", { method: "POST", body: payload }),
  reaAuditExposure: (payload) => request("/api/rea/audit-exposure", { method: "POST", body: payload }),
  reaCompareArtifacts: (payload) => request("/api/rea/compare", { method: "POST", body: payload }),
};

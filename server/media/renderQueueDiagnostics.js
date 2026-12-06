// FRAYMUS v6.6.0 — Sovereign Render Queue, Background Job Scheduler & 8-Point Local Stack Self-Diagnostics
// 100% Local ($0.00 cloud cost):
//   - 8-Point Local Stack Readiness Checker (Node/SQLite, FFmpeg/FFprobe, edge-tts, NVIDIA RTX GPU,
//     ComfyUI models, Ollama models, Blender 5.3, and live Ed25519 Sign/Verify Cryptographic Self-Test)
//   - 4 Guided 1-Click Starter Blueprints wired directly into the Priority Render Queue
//   - Serial GPU-safe Background Worker Queue (High/Normal/Low priority, Pause/Resume, Cancel, Retry,
//     Live SSE telemetry, SQLite persistence, and optional HMAC-SHA256 completion webhook)

import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { getOrCreateAgencyKeypair } from "../sva.js";
import { probeBlender } from "./blenderStudio.js";
import { probeComfyUI } from "./comfyClient.js";
import { probeNvidiaGpu } from "./distributionCommand.js";
import { stampProvenanceGlyph, verifyProvenanceGlyph } from "./glyphsmith.js";
import { runLaunchEmpireAutopilotCore } from "./launchEmpireAutopilot.js";
import { getNleStitcherContext, renderNleTimelineCore } from "./nleTimelineStitcher.js";
import { createStudioSnapshotCore } from "./studioBackupSync.js";
import { generateCtrAbPackCore } from "./thumbnailCtrLab.js";
import { extractViralClipsCore } from "./viralClipExtractor.js";
import { postSafePinnedJsonWebhook, signWebhookPayloadHmac } from "./webhookSecurity.js";

const queueEmitter = new EventEmitter();
queueEmitter.setMaxListeners(50);

// Per-process serial worker state (keyed by mediaDir so test servers remain isolated)
const workerStates = new Map();

function getWorkerState(mediaDir) {
  const key = path.resolve(mediaDir || "./data/media");
  if (!workerStates.has(key)) {
    workerStates.set(key, { paused: false, processing: false, runningJobId: "" });
  }
  return workerStates.get(key);
}

export function subscribeRenderQueueEvents(listener) {
  queueEmitter.on("queue", listener);
  return () => queueEmitter.off("queue", listener);
}

function emitQueue(payload) {
  queueEmitter.emit("queue", { ...payload, ts: new Date().toISOString() });
}

export const RENDER_JOB_TYPES = [
  {
    id: "ctr-lab",
    name: "CTR Thumbnail A/B Pack (v5.4)",
    summary: "Extracts hero frame + composites 3x 1280x720 High-CTR Thumbnails + 5 scored titles + .zip",
    est_sec: "2s",
  },
  {
    id: "viral-clips",
    name: "Viral 9:16 Shorts & Chapters (v5.0)",
    summary: "Extracts 2x 9:16 vertical blurred-pillar Shorts with Hook Banners + CHAPTERS.txt + .zip",
    est_sec: "6s",
  },
  {
    id: "nle-stitch",
    name: "Multi-Track NLE Master Stitch (v6.2)",
    summary: "Auto-stitches top vault clips with crossfades, De-AI Cinema LUT, -14 LUFS & EDL .zip",
    est_sec: "8s",
  },
  {
    id: "studio-snapshot",
    name: "Ed25519 Cold-Backup Snapshot (v6.5)",
    summary: "Exports secret-redacted SQLite + Digital Twin cast + Playbooks into a signed portable .zip",
    est_sec: "1s",
  },
  {
    id: "launch-empire",
    name: "Full 6-Stage Launch Empire (v6.3)",
    summary: "Master NLE + Viral 9:16 + Multi-Language Dubs + 3 CTR Thumbs + Verified /premiere/:slug + .zip",
    est_sec: "35s",
  },
];

export const GUIDED_STARTERS = [
  {
    id: "starter-ctr",
    title: "Starter 1 · High-CTR Thumbnail A/B Pack",
    job_type: "ctr-lab",
    priority: 1,
    badge: "Fast (~2s)",
    description: "Extracts a real frame from your latest vault render and creates 3 competing 1280x720 thumbnails + 5 scored viral titles.",
    params: { topic: "FRAYMUS Sovereign RTX Studio", channel_name: "FRAYMUS Sovereign Studio" },
  },
  {
    id: "starter-viral",
    title: "Starter 2 · 9:16 Viral Shorts Drop",
    job_type: "viral-clips",
    priority: 2,
    badge: "Shorts (~6s)",
    description: "Auto-reframes your latest master cut into 2 vertical 9:16 Shorts with cinema-safe blurred pillars and YouTube CHAPTERS.txt.",
    params: { clip_count: 2, reframe_mode: "blurred-pillars" },
  },
  {
    id: "starter-snapshot",
    title: "Starter 3 · Ed25519 Cold Backup Snapshot",
    job_type: "studio-snapshot",
    priority: 1,
    badge: "Instant (~1s)",
    description: "Creates an Ed25519-signed portable backup of your SQLite studio, Digital Twins, and Playbooks with API keys auto-redacted.",
    params: { include_digital_twins: true, include_playbooks_edls: true },
  },
  {
    id: "starter-empire",
    title: "Starter 4 · Full 6-Stage Launch Empire",
    job_type: "launch-empire",
    priority: 2,
    badge: "Overnight Flagship",
    description: "End-to-end 1080p stitched master, 9:16 Shorts, ES/FR dubs, 3 CTR thumbnails, and offline-verified Premiere Screening Room.",
    params: { resolution: "1080p", clip_count: 2, target_languages: ["es", "fr"] },
  },
];

export function listRenderQueueJobs(db) {
  if (db?.listRenderQueueJobsTable) {
    let rows = db.listRenderQueueJobsTable();
    if (rows.length === 0 && db.migrateLegacyStudioBlobs) {
      db.migrateLegacyStudioBlobs();
      rows = db.listRenderQueueJobsTable();
    }
    return rows;
  }
  const settings = db?.getSettings?.() || {};
  const raw = settings.render_queue_jobs_v66;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRenderQueueJobs(db, jobs) {
  const sliced = (Array.isArray(jobs) ? jobs : []).slice(0, 100);
  if (db?.replaceRenderQueueJobsTable) {
    db.replaceRenderQueueJobsTable(sliced);
    return;
  }
  if (db?.setSettings) {
    db.setSettings({ render_queue_jobs_v66: JSON.stringify(sliced.slice(0, 40)) });
  }
}

function updateJob(db, jobId, patch) {
  const jobs = listRenderQueueJobs(db);
  const next = jobs.map((j) => (j.id === jobId ? { ...j, ...patch } : j));
  saveRenderQueueJobs(db, next);
  return next.find((j) => j.id === jobId) || null;
}

// ========================================================================= 8-Point Local Stack Self-Diagnostics
function checkCliBinary(cmd, args = ["-version"]) {
  try {
    const res = spawnSync(cmd, args, { encoding: "utf8", timeout: 2500, windowsHide: true });
    if (res.status === 0) {
      const first = String(res.stdout || res.stderr || "").split(/\r?\n/).find(Boolean) || "Installed";
      return { ok: true, detail: first.slice(0, 80) };
    }
    return { ok: false, detail: "Not found on PATH" };
  } catch {
    return { ok: false, detail: "Not found on PATH" };
  }
}

async function checkOllamaQuick() {
  if (process.env.NODE_ENV === "test") return { ok: false, detail: "Skipped in offline test mode", models: [] };
  const baseUrl = (process.env.OLLAMA_HOST || "http://127.0.0.1:11434").replace(/\/+$/, "");
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return { ok: false, detail: `HTTP ${res.status}`, models: [] };
    const data = await res.json();
    const models = (data?.models || []).map((m) => String(m.name || "")).filter(Boolean);
    return {
      ok: true,
      detail: `${models.length} local model${models.length === 1 ? "" : "s"} (${models.slice(0, 3).join(", ") || "ready"})`,
      models,
    };
  } catch {
    return { ok: false, detail: "Ollama daemon offline (optional — deterministic fallback active)", models: [] };
  }
}

export async function runSelfDiagnosticsCore(db, mediaDir) {
  const checks = [];
  const isTest = process.env.NODE_ENV === "test";

  // 1. Node.js & SQLite WAL
  let dbKb = 0;
  try {
    const dbFile = path.resolve(process.env.FRAYMUS_DB_PATH || "./data/fraymus.db");
    if (fs.existsSync(dbFile)) dbKb = Math.round(fs.statSync(dbFile).size / 1024);
  } catch { /* ignore */ }
  const nodeMajor = Number(process.version.replace(/^v/, "").split(".")[0]) || 0;
  checks.push({
    id: "node_sqlite",
    name: "Node.js & SQLite WAL",
    required: true,
    status: nodeMajor >= 22 ? "pass" : "warn",
    detail: `Node ${process.version} · node:sqlite WAL (${dbKb} KB)`,
    remediation: nodeMajor >= 22 ? "" : "Upgrade to Node.js >= 22.5 for built-in node:sqlite.",
  });

  // 2. FFmpeg & FFprobe
  const ff = checkCliBinary("ffmpeg", ["-version"]);
  const fp = checkCliBinary("ffprobe", ["-version"]);
  checks.push({
    id: "ffmpeg",
    name: "FFmpeg & FFprobe",
    required: true,
    status: ff.ok && fp.ok ? "pass" : "fail",
    detail: ff.ok ? ff.detail : "FFmpeg missing from PATH",
    remediation: ff.ok ? "" : "Install FFmpeg and ensure `ffmpeg` and `ffprobe` are on PATH.",
  });

  // 3. Python edge-tts Neural Voice Engine (checks direct CLI or `python -m edge_tts`)
  let edge = isTest ? { ok: true, detail: "Offline deterministic TTS active in test mode" } : checkCliBinary("edge-tts", ["--version"]);
  if (!edge.ok && !isTest) {
    edge = checkCliBinary("python", ["-m", "edge_tts", "--version"]);
    if (edge.ok) edge.detail = `python -m edge_tts (${edge.detail})`;
  }
  checks.push({
    id: "edge_tts",
    name: "Neural TTS (edge-tts)",
    required: false,
    status: edge.ok ? "pass" : "warn",
    detail: edge.ok ? edge.detail : "edge-tts CLI not found (procedural audio fallback active)",
    remediation: edge.ok ? "" : "Run `pip install edge-tts` for 7-language Microsoft Neural voices.",
  });

  // 4. NVIDIA RTX GPU
  const gpu = probeNvidiaGpu();
  checks.push({
    id: "nvidia_gpu",
    name: "NVIDIA RTX GPU",
    required: false,
    status: gpu.detected ? "pass" : "warn",
    detail: gpu.detected
      ? `${gpu.name} · VRAM ${gpu.vram_used_mb}/${gpu.vram_total_mb} MB · ${gpu.temperature_c}°C`
      : "No NVIDIA GPU detected (CPU/FFmpeg fallback mode)",
    remediation: gpu.detected ? "" : "Optional: NVIDIA GPU accelerates local ComfyUI SDXL & Wan 2.2 rendering.",
  });

  // 5. Local RTX ComfyUI
  let comfy = { online: false };
  if (!isTest) {
    try {
      comfy = await probeComfyUI();
    } catch { /* ignore */ }
  }
  const comfyModels = [
    comfy?.hasSdxl ? "SDXL" : "",
    comfy?.hasWan22 ? "Wan2.2" : "",
    comfy?.hasAceStep ? "ACE-Step" : "",
  ].filter(Boolean);
  checks.push({
    id: "comfyui",
    name: "Local RTX ComfyUI",
    required: false,
    status: comfy?.online ? "pass" : "warn",
    detail: comfy?.online
      ? `Online @ 127.0.0.1:8188 · ${comfyModels.join(" · ") || "Checkpoints loaded"}`
      : "Offline (deterministic SVG/FFmpeg fallback active)",
    remediation: comfy?.online ? "" : "Launch ComfyUI on port 8188 for local SDXL, Wan 2.2 & ACE-Step GPU rendering.",
  });

  // 6. Local Ollama LLM
  const ol = await checkOllamaQuick();
  checks.push({
    id: "ollama",
    name: "Local Ollama LLM",
    required: false,
    status: ol.ok ? "pass" : "warn",
    detail: ol.detail,
    remediation: ol.ok ? "" : "Start `ollama serve` for local 7-language translation & viral hook scoring.",
  });

  // 7. Blender 5.3 Headless 3D Engine
  let blender = { installed: false, version: "" };
  if (!isTest) {
    try {
      blender = probeBlender();
    } catch { /* ignore */ }
  }
  checks.push({
    id: "blender",
    name: "Blender Headless 3D",
    required: false,
    status: blender?.installed ? "pass" : "warn",
    detail: blender?.installed ? `${blender.version} Ready` : "Blender not detected (optional for 3D Previz & Parts)",
    remediation: blender?.installed ? "" : "Install Blender 4.x/5.x or set BLENDER_BIN in .env.",
  });

  // 8. Ed25519 Cryptography & GlyphSmith Round-Trip Self-Test
  let cryptoOk = false;
  let fxId = "";
  try {
    const kp = getOrCreateAgencyKeypair(db);
    fxId = kp.fxId;
    const stamped = stampProvenanceGlyph(db, {
      emoji: "🎬",
      title: "Self-Diagnostic Ed25519 Probe",
      author: "FRAYMUS Diagnostics v6.6",
      asset_url: "/media",
      note: "Live Ed25519 sign+verify round-trip",
    });
    const verified = verifyProvenanceGlyph(stamped.stamped_glyph || "");
    cryptoOk = Boolean(verified?.signature_valid && fxId);
  } catch {
    cryptoOk = false;
  }
  checks.push({
    id: "ed25519_crypto",
    name: "Ed25519 & GlyphSmith Seal",
    required: true,
    status: cryptoOk ? "pass" : "fail",
    detail: cryptoOk ? `Sign+Verify PASSED · ${fxId}` : "Ed25519 self-test failed",
    remediation: cryptoOk ? "" : "Check SQLite write permissions for Agency Ed25519 keypair.",
  });

  const passed = checks.filter((c) => c.status === "pass").length;
  const requiredPassed = checks.filter((c) => c.required && c.status === "pass").length;
  const requiredTotal = checks.filter((c) => c.required).length;
  const readinessScore = Math.round((passed / checks.length) * 100);

  // Also ensure mediaDir exists and is writable
  fs.mkdirSync(mediaDir, { recursive: true });

  return {
    checked_at: new Date().toISOString(),
    readiness_score: readinessScore,
    passed_count: passed,
    total_checks: checks.length,
    core_ready: requiredPassed === requiredTotal,
    checks,
  };
}

// ========================================================================= Serial Background Worker Execution
async function executeJobCore(db, mediaDir, job) {
  const params = job.params || {};
  const isOffline = Boolean(params.offline_only || process.env.NODE_ENV === "test");

  if (job.job_type === "ctr-lab") {
    const nleCtx = getNleStitcherContext(db, mediaDir);
    const srcUrl = params.source_video_url || nleCtx.available_videos?.[0]?.url || "";
    const { pack } = await generateCtrAbPackCore(db, mediaDir, {
      topic: params.topic || job.title,
      channel_name: params.channel_name || "FRAYMUS Sovereign Studio",
      source_video_url: srcUrl,
      offline_only: isOffline,
    });
    return {
      summary: `3x 1280x720 Thumbnails (top ${pack.variants?.[0]?.predicted_ctr}% CTR) + 5 scored titles`,
      output_url: pack.variants?.[0]?.image_url || "",
      zip_url: pack.zip_url || "",
      fx_id: pack.fx_id || "",
      artifact_id: pack.id,
    };
  }

  if (job.job_type === "viral-clips") {
    const nleCtx = getNleStitcherContext(db, mediaDir);
    const srcUrl = params.source_video_url || nleCtx.available_videos?.[0]?.url || "";
    const { pack } = await extractViralClipsCore(db, mediaDir, {
      title: job.title,
      source_video_url: srcUrl,
      clip_count: Number(params.clip_count) || 2,
      reframe_mode: params.reframe_mode || "blurred-pillars",
      burn_hook_banner: true,
      offline_only: isOffline,
    });
    return {
      summary: `${pack.clips.length}x 9:16 Viral Shorts (top ${Math.max(...pack.clips.map((c) => c.hook_score))}/100) + CHAPTERS.txt`,
      output_url: pack.clips?.[0]?.video_url || "",
      zip_url: pack.zip_url || "",
      fx_id: pack.fx_id || "",
      artifact_id: pack.id,
    };
  }

  if (job.job_type === "nle-stitch") {
    const nleCtx = getNleStitcherContext(db, mediaDir);
    const clips =
      Array.isArray(params.clips) && params.clips.length > 0
        ? params.clips
        : (nleCtx.available_videos || []).slice(0, 2).map((v, idx) => ({
            video_url: v.url,
            in_sec: 0,
            out_sec: Math.min(3.5, Number(v.duration_sec) || 3.5),
            label: `Clip #${idx + 1}`,
          }));
    if (clips.length === 0) {
      throw new Error("No vault MP4 clips available to stitch; render or upload a clip first.");
    }
    const { render } = await renderNleTimelineCore(db, mediaDir, {
      title: job.title,
      resolution: isOffline ? "720p" : params.resolution || "1080p",
      transition_id: params.transition_id || "crossfade",
      finish_id: params.finish_id || "de-ai-cinema-lut",
      clips,
      offline_only: isOffline,
    });
    return {
      summary: `Stitched ${render.clips?.length || clips.length} clips · ${render.resolution} · ${render.duration_sec}s · ${render.measured_lufs} LUFS`,
      output_url: render.video_url || "",
      zip_url: render.zip_url || "",
      fx_id: render.glyph_fx_id || "",
      artifact_id: render.id,
    };
  }

  if (job.job_type === "studio-snapshot") {
    const { snapshot } = createStudioSnapshotCore(db, mediaDir, {
      label: job.title,
      include_digital_twins: params.include_digital_twins !== false,
      include_playbooks_edls: params.include_playbooks_edls !== false,
    });
    return {
      summary: `Signed Portable Snapshot (${(snapshot.zip_bytes / 1024).toFixed(1)} KB · ${snapshot.file_count} files · ${snapshot.redacted_secret_keys} secrets redacted)`,
      output_url: snapshot.manifest_url || "",
      zip_url: snapshot.zip_url || "",
      fx_id: snapshot.fx_id || "",
      artifact_id: snapshot.id,
    };
  }

  if (job.job_type === "launch-empire") {
    const { run } = await runLaunchEmpireAutopilotCore(db, mediaDir, {
      title: job.title,
      resolution: isOffline ? "720p" : params.resolution || "1080p",
      clip_count: Number(params.clip_count) || 2,
      target_languages: params.target_languages || ["es", "fr"],
      offline_only: isOffline,
    });
    return {
      summary: `6-Stage Empire Complete · ${run.master?.resolution} + ${run.viral_clips?.clip_count} Shorts + ${run.global_dub?.language_count} Langs + Premiere ${run.premiere?.premiere_url}`,
      output_url: run.premiere?.premiere_url || run.master?.video_url || "",
      zip_url: run.zip_url || "",
      fx_id: run.fx_id || "",
      artifact_id: run.id,
    };
  }

  throw new Error(`Unsupported render queue job_type "${job.job_type}"`);
}

async function notifyCompletionWebhook(db, job) {
  const url = String(job.webhook_url || "").trim();
  if (!url) return null;
  try {
    const kp = getOrCreateAgencyKeypair(db);
    const body = JSON.stringify({
      schema: "FRAYMUS-QUEUE-WEBHOOK/1",
      job_id: job.id,
      title: job.title,
      job_type: job.job_type,
      status: job.status,
      result: job.result,
      fx_id: kp.fxId,
      completed_at: job.completed_at,
    });
    const hmac = signWebhookPayloadHmac(db, body);
    const res = await postSafePinnedJsonWebhook(url, {
      headers: {
        "Content-Type": "application/json",
        "X-Fraymus-Signature-256": `sha256=${hmac}`,
        "X-Fraymus-Fx-Id": kp.fxId,
      },
      body,
      timeoutMs: 5000,
      allowLoopback: false,
    });
    if (res.blocked) return { delivered: false, note: `Blocked unsafe webhook URL: ${res.reason}` };
    return { delivered: res.ok, http_status: res.status };
  } catch (err) {
    return { delivered: false, note: err.message };
  }
}

export function recoverStuckRenderJobs(db, mediaDir) {
  const ws = getWorkerState(mediaDir);
  if (ws.processing) return 0;
  const jobs = listRenderQueueJobs(db);
  let recovered = 0;
  const next = jobs.map((j) => {
    if (j.status === "running") {
      recovered += 1;
      return {
        ...j,
        status: "queued",
        recovered_from_crash: true,
        updated_at: new Date().toISOString(),
      };
    }
    return j;
  });
  if (recovered > 0) {
    saveRenderQueueJobs(db, next);
  }
  return recovered;
}

export async function processRenderQueueNext(db, mediaDir) {
  recoverStuckRenderJobs(db, mediaDir);
  const ws = getWorkerState(mediaDir);
  if (ws.paused || ws.processing) return null;

  const jobs = listRenderQueueJobs(db);
  const queued = jobs
    .filter((j) => j.status === "queued")
    .sort((a, b) => (a.priority - b.priority) || a.created_at.localeCompare(b.created_at));
  const nextJob = queued[0];
  if (!nextJob) return null;

  ws.processing = true;
  ws.runningJobId = nextJob.id;
  const startedAt = new Date().toISOString();
  const t0 = Date.now();

  const runningJob = updateJob(db, nextJob.id, {
    status: "running",
    started_at: startedAt,
    error: "",
  });
  emitQueue({ event: "job_started", job: runningJob });

  let finalJob = runningJob;
  try {
    const result = await executeJobCore(db, mediaDir, runningJob);
    const durationMs = Date.now() - t0;
    finalJob = updateJob(db, nextJob.id, {
      status: "completed",
      completed_at: new Date().toISOString(),
      duration_ms: durationMs,
      result,
      error: "",
    });
    if (finalJob?.webhook_url) {
      const wh = await notifyCompletionWebhook(db, finalJob);
      finalJob = updateJob(db, nextJob.id, { webhook_delivery: wh });
    }
    if (db?.createBusEvent) {
      db.createBusEvent({
        event_type: "studio.render_queue.completed",
        chain_run_id: "",
        source_system: "forge",
        severity: "success",
        payload_summary: `Render Queue finished "${finalJob.title}" (${finalJob.job_type}) in ${(durationMs / 1000).toFixed(1)}s — ${result.summary}`,
      });
    }
    emitQueue({ event: "job_completed", job: finalJob });
  } catch (err) {
    const durationMs = Date.now() - t0;
    finalJob = updateJob(db, nextJob.id, {
      status: "failed",
      completed_at: new Date().toISOString(),
      duration_ms: durationMs,
      error: err?.message || String(err),
    });
    emitQueue({ event: "job_failed", job: finalJob });
  } finally {
    ws.processing = false;
    ws.runningJobId = "";
  }

  // Schedule next queued job if not paused
  const remaining = listRenderQueueJobs(db).some((j) => j.status === "queued");
  if (remaining && !ws.paused) {
    setImmediate(() => {
      processRenderQueueNext(db, mediaDir).catch(() => {});
    });
  }

  return finalJob;
}

export async function enqueueRenderJobCore(
  db,
  mediaDir,
  {
    title = "",
    job_type = "ctr-lab",
    priority = 2, // 1=High, 2=Normal, 3=Low
    params = {},
    webhook_url = "",
    run_sync = false, // Optional: await completion synchronously (useful for deterministic scripts/tests)
    auto_start = true,
  } = {}
) {
  const typeDef = RENDER_JOB_TYPES.find((t) => t.id === job_type);
  if (!typeDef) {
    const err = new Error(`Unknown job_type "${job_type}"`);
    err.status = 400;
    throw err;
  }

  const jobId = `rq_${crypto.randomBytes(4).toString("hex")}`;
  const cleanPriority = Math.max(1, Math.min(3, Number(priority) || 2));
  const job = {
    id: jobId,
    title: String(title || typeDef.name).trim(),
    job_type: typeDef.id,
    job_type_name: typeDef.name,
    priority: cleanPriority,
    status: "queued",
    params: params && typeof params === "object" ? params : {},
    webhook_url: String(webhook_url || "").trim(),
    result: null,
    error: "",
    duration_ms: 0,
    created_at: new Date().toISOString(),
    started_at: "",
    completed_at: "",
  };

  const jobs = [job, ...listRenderQueueJobs(db)];
  saveRenderQueueJobs(db, jobs);
  emitQueue({ event: "job_enqueued", job });

  const ws = getWorkerState(mediaDir);
  if (run_sync && !ws.paused) {
    const completed = await processRenderQueueNext(db, mediaDir);
    return {
      job: listRenderQueueJobs(db).find((j) => j.id === jobId) || completed || job,
      jobs: listRenderQueueJobs(db),
    };
  }

  if (auto_start && !ws.paused && !ws.processing) {
    setImmediate(() => {
      processRenderQueueNext(db, mediaDir).catch(() => {});
    });
  }

  return { job, jobs: listRenderQueueJobs(db) };
}

export function setRenderQueuePausedCore(db, mediaDir, paused) {
  const ws = getWorkerState(mediaDir);
  ws.paused = Boolean(paused);
  emitQueue({ event: ws.paused ? "queue_paused" : "queue_resumed", paused: ws.paused });
  if (!ws.paused && !ws.processing) {
    setImmediate(() => {
      processRenderQueueNext(db, mediaDir).catch(() => {});
    });
  }
  return { paused: ws.paused };
}

export function retryRenderJobCore(db, mediaDir, jobId) {
  const existing = listRenderQueueJobs(db).find((j) => j.id === jobId);
  if (!existing) {
    const err = new Error(`Render job "${jobId}" not found`);
    err.status = 404;
    throw err;
  }
  const updated = updateJob(db, jobId, {
    status: "queued",
    error: "",
    started_at: "",
    completed_at: "",
    duration_ms: 0,
  });
  emitQueue({ event: "job_retried", job: updated });
  const ws = getWorkerState(mediaDir);
  if (!ws.paused && !ws.processing) {
    setImmediate(() => {
      processRenderQueueNext(db, mediaDir).catch(() => {});
    });
  }
  return { job: updated, jobs: listRenderQueueJobs(db) };
}

export function cancelRenderJobCore(db, jobId) {
  const existing = listRenderQueueJobs(db).find((j) => j.id === jobId);
  if (!existing) {
    const err = new Error(`Render job "${jobId}" not found`);
    err.status = 404;
    throw err;
  }
  if (existing.status !== "queued") {
    const err = new Error(`Only queued jobs can be cancelled (current status: ${existing.status})`);
    err.status = 409;
    throw err;
  }
  const updated = updateJob(db, jobId, { status: "cancelled", completed_at: new Date().toISOString() });
  emitQueue({ event: "job_cancelled", job: updated });
  return { job: updated, jobs: listRenderQueueJobs(db) };
}

export function deleteRenderJobCore(db, jobId) {
  const existing = listRenderQueueJobs(db);
  const next = existing.filter((j) => j.id !== jobId);
  saveRenderQueueJobs(db, next);
  return { deleted: next.length !== existing.length, jobs: next };
}

export async function getRenderQueueContext(db, mediaDir) {
  const ws = getWorkerState(mediaDir);
  const jobs = listRenderQueueJobs(db);
  const diagnostics = await runSelfDiagnosticsCore(db, mediaDir);
  const stats = {
    total: jobs.length,
    queued: jobs.filter((j) => j.status === "queued").length,
    running: jobs.filter((j) => j.status === "running").length,
    completed: jobs.filter((j) => j.status === "completed").length,
    failed: jobs.filter((j) => j.status === "failed").length,
  };
  return {
    diagnostics,
    starters: GUIDED_STARTERS,
    job_types: RENDER_JOB_TYPES,
    paused: ws.paused,
    running_job_id: ws.runningJobId,
    stats,
    jobs,
  };
}

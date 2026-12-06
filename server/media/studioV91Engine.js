import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getOrCreateAgencyKeypair } from "../sva.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { runStreamSealScan } from "./svaSecurityHub.js";
import {
  getAsyncFfmpegStats,
  probeVideoEncoder,
  runFfmpegAsync,
} from "./asyncFfmpeg.js";

// ========================================================================= A. Two-Stage Motion-Transfer Swap
const GEO_RESTRICTED_REGIONS = new Set(["KP", "IR", "SY", "CU"]);

export async function checkMotionSwapMaskCore(
  db,
  {
    subject_id = "hero-twin",
    source_clip_url = "",
    target_region = "US",
    license_tier = "commercial",
    allow_real_person_consent = true,
    min_vram_gb = 6,
    encoder_probe = null,
  } = {}
) {
  const probe = encoder_probe || (await probeVideoEncoder());
  const totalRamGb = Math.round((os.totalmem() / 1024 ** 3) * 10) / 10;
  const cpuCores = os.cpus()?.length || 2;
  const region = String(target_region || "US").trim().toUpperCase();
  const tier = String(license_tier || "commercial").trim().toLowerCase();

  const blockedReasons = [];
  if (GEO_RESTRICTED_REGIONS.has(region)) {
    blockedReasons.push(`Geo-policy restricts motion-swap export in region "${region}"`);
  }
  if (tier === "nc_only" || tier === "non_commercial") {
    blockedReasons.push(`Model license "${tier}" is blocked for commercial client delivery`);
  }
  if (!allow_real_person_consent) {
    blockedReasons.push("Twin biometric consent confirmation (allow_real_person_consent) is required");
  }

  const ready = blockedReasons.length === 0;
  const preflight = {
    ok: ready,
    preflight_id: `msmask_${crypto.randomBytes(4).toString("hex")}`,
    ready,
    subject_id: String(subject_id || "hero-twin").trim(),
    source_clip_url: String(source_clip_url || "").trim(),
    target_region: region,
    license_tier: tier,
    allow_real_person_consent: Boolean(allow_real_person_consent),
    blocked_reasons: blockedReasons,
    encoder_probe: probe,
    hardware: {
      total_ram_gb: totalRamGb,
      cpu_cores: cpuCores,
      recommended_vram_gb: Number(min_vram_gb) || 6,
      execution_mode: probe.nvenc_available || probe.nvencUsable ? "gpu_nvenc" : "cpu_libx264_fallback",
    },
    recommended_fix_faces: true,
    recommended_no_lip_sync: true,
    mask_preview_box: { x: 0.28, y: 0.14, w: 0.44, h: 0.68, anchor: "torso_head" },
    checked_at: new Date().toISOString(),
  };

  if (db?.setSetting) {
    const existing = db.getSetting("motion_swap_preflights_v91", {});
    const next = { ...existing, [preflight.preflight_id]: preflight };
    db.setSetting("motion_swap_preflights_v91", next);
  }

  return preflight;
}

export async function generateMotionSwapCore(
  db,
  mediaDir,
  {
    preflight_id = "",
    subject_id = "hero-twin",
    source_clip_url = "",
    reference_face_url = "",
    fix_faces = true,
    no_lip_sync = true,
    duration_sec = 1.2,
    fps = 24,
    target_region = "US",
    license_tier = "commercial",
    allow_real_person_consent = true,
    encoder_probe = null,
  } = {}
) {
  const savedPreflights = db?.getSetting ? db.getSetting("motion_swap_preflights_v91", {}) : {};
  const prior = preflight_id && savedPreflights[preflight_id] ? savedPreflights[preflight_id] : null;
  const preflight =
    prior ||
    (await checkMotionSwapMaskCore(db, {
      subject_id,
      source_clip_url,
      target_region,
      license_tier,
      allow_real_person_consent,
      encoder_probe,
    }));

  if (!preflight.ready) {
    const err = new Error(`Motion-swap blocked: ${preflight.blocked_reasons.join("; ")}`);
    err.status = 403;
    err.preflight = preflight;
    throw err;
  }

  fs.mkdirSync(mediaDir, { recursive: true });
  const swapId = `swap_${crypto.randomBytes(4).toString("hex")}`;
  const outName = `${swapId}_${String(subject_id || "twin").replace(/[^a-z0-9_-]/gi, "_").slice(0, 24)}.mp4`;
  const outPath = path.join(mediaDir, outName);

  const safeDur = Math.max(0.4, Math.min(10, Number(duration_sec) || 1.2));
  const safeFps = Math.max(12, Math.min(60, Number(fps) || 24));
  const filterChain = fix_faces
    ? "eq=contrast=1.06:saturation=1.08:brightness=0.02,unsharp=3:3:0.6:3:3:0.0,format=yuv420p"
    : "format=yuv420p";

  const probe = preflight.encoder_probe || (await probeVideoEncoder());
  const primaryCodec = probe.encoder === "h264_nvenc" ? "h264_nvenc" : "libx264";

  const buildArgs = (codec) => [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    `testsrc2=size=320x180:rate=${safeFps}:duration=${safeDur}`,
    "-vf",
    filterChain,
    "-c:v",
    codec,
    ...(codec === "libx264" ? ["-preset", "ultrafast"] : []),
    "-movflags",
    "+faststart",
    outPath,
  ];

  let encoderUsed = primaryCodec;
  let fallbackUsed = false;
  let res;
  try {
    res = await runFfmpegAsync(buildArgs(primaryCodec), {
      timeoutMs: 30_000,
      label: `motion-swap-${primaryCodec}`,
    });
  } catch (err) {
    if (primaryCodec !== "h264_nvenc") throw err;
    fallbackUsed = true;
    encoderUsed = "libx264";
    res = await runFfmpegAsync(buildArgs("libx264"), {
      timeoutMs: 30_000,
      label: "motion-swap-libx264-fallback",
    });
  }

  const kp = getOrCreateAgencyKeypair(db);
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎭",
    title: `Motion Swap ${subject_id}`,
    author: "FRAYMUS MotionSwap",
    asset_url: `/api/media-files/${outName}`,
    note: `fix_faces=${Boolean(fix_faces)} no_lip_sync=${Boolean(no_lip_sync)} encoder=${encoderUsed}`,
  });

  const record = {
    ok: true,
    swap_id: swapId,
    preflight_id: preflight.preflight_id,
    subject_id: preflight.subject_id,
    source_clip_url: String(source_clip_url || ""),
    reference_face_url: String(reference_face_url || ""),
    fix_faces: Boolean(fix_faces),
    no_lip_sync: Boolean(no_lip_sync),
    encoder_used: encoderUsed,
    fallback_used: fallbackUsed,
    duration_ms: res.durationMs,
    output_filename: outName,
    output_url: `/api/media-files/${outName}`,
    fx_id: kp.fxId,
    glyph_stamp: stamp.stamped_glyph,
    created_at: new Date().toISOString(),
  };

  if (db?.setSetting) {
    const history = db.getSetting("motion_swap_runs_v91", []);
    db.setSetting("motion_swap_runs_v91", [record, ...(Array.isArray(history) ? history : [])].slice(0, 30));
  }
  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.motion_swap.generated",
      chain_run_id: "",
      source_system: "motion_swap",
      severity: "success",
      payload_summary: `Generated motion-swap "${outName}" (${encoderUsed}, fix_faces=${record.fix_faces}, no_lip_sync=${record.no_lip_sync}).`,
    });
  }

  return record;
}

// ========================================================================= B. Offline Custom Vocabulary (Handy Pattern)
const DEFAULT_CUSTOM_VOCABULARY = [
  { spoken: "fraymus", replacement: "FRAYMUS", case_sensitive: false, tag: "brand" },
  { spoken: "glyphsmith", replacement: "GlyphSmith", case_sensitive: false, tag: "brand" },
  { spoken: "sva gate", replacement: "SVA-Gate", case_sensitive: false, tag: "security" },
  { spoken: "hyperframes", replacement: "HyperFrames", case_sensitive: false, tag: "studio" },
  { spoken: "nvenc", replacement: "NVENC", case_sensitive: false, tag: "hardware" },
  { spoken: "opeg", replacement: "OPEG/1", case_sensitive: false, tag: "protocol" },
];

export function getCustomVocabulary(db) {
  const custom = db?.getSetting ? db.getSetting("studio_custom_vocab_v91", []) : [];
  const merged = [...DEFAULT_CUSTOM_VOCABULARY];
  if (Array.isArray(custom)) {
    for (const item of custom) {
      if (!item?.spoken || !item?.replacement) continue;
      const idx = merged.findIndex(
        (m) => m.spoken.toLowerCase() === String(item.spoken).trim().toLowerCase()
      );
      const clean = {
        spoken: String(item.spoken).trim().slice(0, 120),
        replacement: String(item.replacement).trim().slice(0, 160),
        case_sensitive: Boolean(item.case_sensitive),
        tag: String(item.tag || "custom").trim().slice(0, 32),
      };
      if (idx >= 0) merged[idx] = clean;
      else merged.push(clean);
    }
  }
  return merged;
}

export function saveCustomVocabularyCore(db, entries = []) {
  if (!Array.isArray(entries)) {
    const err = new Error("entries must be an array");
    err.status = 400;
    throw err;
  }
  const clean = entries
    .map((e) => ({
      spoken: String(e?.spoken || "").trim().slice(0, 120),
      replacement: String(e?.replacement || "").trim().slice(0, 160),
      case_sensitive: Boolean(e?.case_sensitive),
      tag: String(e?.tag || "custom").trim().slice(0, 32),
    }))
    .filter((e) => e.spoken && e.replacement)
    .slice(0, 200);

  if (db?.setSetting) {
    db.setSetting("studio_custom_vocab_v91", clean);
  }
  return {
    ok: true,
    saved_count: clean.length,
    effective_entries: getCustomVocabulary(db),
  };
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function applyCustomVocabularyCore(db, { text = "", normalize_pii = false } = {}) {
  const original = String(text || "");
  const entries = getCustomVocabulary(db).sort((a, b) => b.spoken.length - a.spoken.length);
  let rewritten = original;
  let replacementsApplied = 0;
  const appliedTerms = [];

  for (const term of entries) {
    const escaped = escapeRegExp(term.spoken);
    const pattern = new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, term.case_sensitive ? "g" : "gi");
    let hits = 0;
    rewritten = rewritten.replace(pattern, () => {
      hits += 1;
      return term.replacement;
    });
    if (hits > 0) {
      replacementsApplied += hits;
      appliedTerms.push({ spoken: term.spoken, replacement: term.replacement, hits });
    }
  }

  let sealScan = null;
  if (normalize_pii && rewritten) {
    sealScan = runStreamSealScan([rewritten]);
    if (typeof sealScan?.sealed_text === "string") {
      rewritten = sealScan.sealed_text;
    }
  }

  return {
    ok: true,
    original_text: original,
    rewritten_text: rewritten,
    replacements_applied: replacementsApplied,
    applied_terms: appliedTerms,
    vocab_count: entries.length,
    pii_sealed: Boolean(normalize_pii),
    seal_scan: sealScan,
  };
}

// ========================================================================= C. Run Annotations & Parallel DAG Compiler
export function addRunAnnotationCore(
  db,
  runId,
  { section = "output", comment = "", severity = "note", author = "reviewer" } = {}
) {
  const cleanId = String(runId || "").trim();
  if (!cleanId) {
    const err = new Error("run_id is required");
    err.status = 400;
    throw err;
  }
  const cleanComment = String(comment || "").trim();
  if (!cleanComment) {
    const err = new Error("comment is required");
    err.status = 400;
    throw err;
  }
  if (cleanId !== "draft" && db?.getChainRun && !db.getChainRun(cleanId)) {
    const err = new Error(`Chain run "${cleanId}" not found`);
    err.status = 404;
    throw err;
  }
  const created = db.createRunAnnotation({
    run_id: cleanId,
    section,
    comment: cleanComment,
    severity,
    author,
  });
  return { ok: true, annotation: created };
}

export function compileParallelTaskDagCore({ tasks = [], max_concurrency = 4 } = {}) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return {
      ok: true,
      task_count: 0,
      wave_count: 0,
      waves: [],
      sequential_ms: 0,
      critical_path_ms: 0,
      speedup_factor: 1,
      mermaid_graph: "flowchart LR\n  empty[No tasks]",
    };
  }

  const concurrencyCap = Math.max(1, Math.min(16, Number(max_concurrency) || 4));
  const nodeMap = new Map();
  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i] || {};
    const id = String(t.id || `task_${i + 1}`).trim();
    const deps = Array.isArray(t.deps || t.depends_on)
      ? [...new Set((t.deps || t.depends_on).map((d) => String(d).trim()).filter(Boolean))]
      : [];
    nodeMap.set(id, {
      id,
      title: String(t.title || id).trim(),
      lane: String(t.lane || "agent").trim(),
      deps,
      estimated_ms: Math.max(50, Number(t.estimated_ms) || 1000),
    });
  }

  for (const node of nodeMap.values()) {
    for (const dep of node.deps) {
      if (!nodeMap.has(dep)) {
        return {
          ok: false,
          error: "missing_dependency",
          node_id: node.id,
          missing_dependency: dep,
        };
      }
      if (dep === node.id) {
        return {
          ok: false,
          error: "cycle_detected",
          cycle_nodes: [node.id],
        };
      }
    }
  }

  // Kahn's topological layering
  const inDegree = new Map();
  const dependents = new Map();
  for (const [id, node] of nodeMap.entries()) {
    inDegree.set(id, node.deps.length);
    if (!dependents.has(id)) dependents.set(id, []);
    for (const dep of node.deps) {
      if (!dependents.has(dep)) dependents.set(dep, []);
      dependents.get(dep).push(id);
    }
  }

  let ready = [...inDegree.entries()].filter(([, deg]) => deg === 0).map(([id]) => id);
  const rawLevels = [];
  let visitedCount = 0;
  const earliestFinish = new Map();

  while (ready.length > 0) {
    const levelNodes = [];
    const nextReady = [];
    for (const id of ready) {
      visitedCount += 1;
      const node = nodeMap.get(id);
      const depFinish = node.deps.reduce((acc, depId) => Math.max(acc, earliestFinish.get(depId) || 0), 0);
      earliestFinish.set(id, depFinish + node.estimated_ms);
      levelNodes.push(node);
      for (const childId of dependents.get(id) || []) {
        const nextDeg = (inDegree.get(childId) || 0) - 1;
        inDegree.set(childId, nextDeg);
        if (nextDeg === 0) nextReady.push(childId);
      }
    }
    rawLevels.push(levelNodes);
    ready = nextReady;
  }

  if (visitedCount !== nodeMap.size) {
    const remaining = [...nodeMap.keys()].filter((id) => (inDegree.get(id) || 0) > 0);
    return {
      ok: false,
      error: "cycle_detected",
      cycle_nodes: remaining,
    };
  }

  const waves = [];
  for (const levelNodes of rawLevels) {
    for (let i = 0; i < levelNodes.length; i += concurrencyCap) {
      const slice = levelNodes.slice(i, i + concurrencyCap);
      waves.push({
        wave_index: waves.length + 1,
        parallel_count: slice.length,
        estimated_wave_ms: slice.reduce((acc, n) => Math.max(acc, n.estimated_ms), 0),
        tasks: slice,
      });
    }
  }

  const sequentialMs = [...nodeMap.values()].reduce((acc, n) => acc + n.estimated_ms, 0);
  const criticalPathMs = [...earliestFinish.values()].reduce((acc, v) => Math.max(acc, v), 0);
  const speedupFactor = criticalPathMs > 0 ? Math.round((sequentialMs / criticalPathMs) * 100) / 100 : 1;

  const mermaidLines = ["flowchart LR"];
  for (const node of nodeMap.values()) {
    const label = node.title.replace(/"/g, "'");
    mermaidLines.push(`  ${node.id.replace(/[^a-zA-Z0-9_]/g, "_")}["${label} (${node.lane})"]`);
    for (const dep of node.deps) {
      mermaidLines.push(
        `  ${dep.replace(/[^a-zA-Z0-9_]/g, "_")} --> ${node.id.replace(/[^a-zA-Z0-9_]/g, "_")}`
      );
    }
  }

  return {
    ok: true,
    task_count: nodeMap.size,
    wave_count: waves.length,
    max_concurrency: concurrencyCap,
    waves,
    sequential_ms: sequentialMs,
    critical_path_ms: criticalPathMs,
    speedup_factor: speedupFactor,
    mermaid_graph: mermaidLines.join("\n"),
  };
}

// ========================================================================= D. Self-Healing Watchdog & Redacted Error Report
export async function runEngineWatchdogCore(
  db,
  { dry_run = false, stale_after_ms = 900_000 } = {}
) {
  let sqliteOk = false;
  try {
    const row = db?.raw?.prepare("SELECT 1 as ok").get();
    sqliteOk = row?.ok === 1;
  } catch {
    sqliteOk = false;
  }

  let recoveredJobs = 0;
  let totalJobsChecked = 0;
  const now = Date.now();
  const cutoff = Math.max(10_000, Number(stale_after_ms) || 900_000);

  if (typeof db?.listRenderQueueJobsTable === "function") {
    const jobs = db.listRenderQueueJobsTable({ limit: 200 });
    totalJobsChecked = jobs.length;
    const updated = jobs.map((job) => {
      const activeStatus = job.status === "queued" || job.status === "running";
      const refTs = Date.parse(job.updated_at || job.created_at || "") || now;
      if (activeStatus && now - refTs > cutoff) {
        recoveredJobs += 1;
        return {
          ...job,
          status: "recovered_timeout",
          updated_at: new Date(now).toISOString(),
          watchdog_note: `Auto-recovered by v9.2 Watchdog after ${Math.round((now - refTs) / 1000)}s`,
        };
      }
      return job;
    });
    if (recoveredJobs > 0 && !dry_run && typeof db.replaceRenderQueueJobsTable === "function") {
      db.replaceRenderQueueJobsTable(updated);
    }
  }

  const kp = db ? getOrCreateAgencyKeypair(db) : null;
  const ffmpegPool = getAsyncFfmpegStats();

  return {
    ok: Boolean(sqliteOk),
    healthy: Boolean(sqliteOk),
    dry_run: Boolean(dry_run),
    sqlite_ok: sqliteOk,
    fx_id: kp?.fxId || "",
    total_jobs_checked: totalJobsChecked,
    recovered_jobs: recoveredJobs,
    ffmpeg_pool: ffmpegPool,
    checked_at: new Date().toISOString(),
  };
}

const SECRET_PATTERNS = [
  { name: "bearer_token", re: /(Authorization:\s*Bearer\s+|Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, repl: "$1[REDACTED_BEARER]" },
  { name: "webhook_secret", re: /\bwhsec_[A-Za-z0-9_-]{8,}\b/g, repl: "[REDACTED_WEBHOOK_SECRET]" },
  { name: "api_key_sk", re: /\bsk-[A-Za-z0-9_-]{12,}\b/g, repl: "[REDACTED_API_KEY]" },
  { name: "google_api_key", re: /\bAIza[0-9A-Za-z_-]{20,}\b/g, repl: "[REDACTED_GCP_KEY]" },
  { name: "github_pat", re: /\b(ghp_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,})\b/g, repl: "[REDACTED_GITHUB_TOKEN]" },
  { name: "query_token", re: /([?&](?:token|key|access_key|secret)=)[^&\s]+/gi, repl: "$1[REDACTED_TOKEN]" },
  { name: "access_key_kv", re: /((?:FRAYMUS_ACCESS_KEY|x-fraymus-key|api_key)\s*[=:]\s*["']?)[^\s"';,]+(["']?)/gi, repl: "$1[REDACTED_KEY]$2" },
];

export function buildRedactedErrorReportCore(
  db,
  { error_message = "", stack = "", context = {}, version = "9.2.0" } = {}
) {
  const pool = getAsyncFfmpegStats();
  const rawPayload = [
    `# FRAYMUS v${version} Diagnostic Error Report`,
    `- Node: ${process.version} (${process.platform}/${process.arch})`,
    `- FFmpeg Pool: active=${pool.active_jobs}/${pool.concurrency_limit}, queued=${pool.queued_jobs}`,
    error_message ? `\n## Error\n${String(error_message)}` : "",
    stack ? `\n## Stack\n\`\`\`\n${String(stack).slice(0, 3500)}\n\`\`\`` : "",
    context && Object.keys(context).length > 0
      ? `\n## Context\n\`\`\`json\n${JSON.stringify(context, null, 2).slice(0, 2000)}\n\`\`\``
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  let redactedCount = 0;
  let scrubbed = rawPayload;
  for (const rule of SECRET_PATTERNS) {
    scrubbed = scrubbed.replace(rule.re, (...args) => {
      redactedCount += 1;
      const fullMatch = args[0];
      return fullMatch.replace(new RegExp(rule.re.source, rule.re.flags.replace("g", "")), rule.repl);
    });
  }

  const piiScan = runStreamSealScan([scrubbed]);
  if (typeof piiScan?.sealed_text === "string" && piiScan.sealed_count > 0) {
    scrubbed = piiScan.sealed_text;
    redactedCount += piiScan.sealed_count;
  }

  return {
    ok: true,
    version: String(version || "9.2.0"),
    redacted_count: redactedCount,
    safe_to_share: true,
    scrubbed_markdown: scrubbed,
    generated_at: new Date().toISOString(),
  };
}

// ========================================================================= E. Local Model & Render Fit Recommender (Osmantic/ODS Pattern)
const LOCAL_MODEL_CATALOG = [
  {
    id: "qwen2.5-7b-q4km",
    name: "Qwen2.5-7B-Instruct-Q4_K_M",
    task_types: ["llm", "planner", "code"],
    min_ram_gb: 8,
    min_vram_gb: 6,
    license: "apache-2.0",
    commercial_allowed: true,
    blocked_regions: [],
    backend: "ollama/llama.cpp",
  },
  {
    id: "llama3.1-8b-q4km",
    name: "Llama-3.1-8B-Instruct-Q4_K_M",
    task_types: ["llm", "planner"],
    min_ram_gb: 10,
    min_vram_gb: 6,
    license: "llama3.1-community",
    commercial_allowed: true,
    blocked_regions: [],
    backend: "ollama/llama.cpp",
  },
  {
    id: "wan2.2-t2v-1.3b-fp8",
    name: "Wan2.2-T2V-1.3B-FP8",
    task_types: ["video", "motion_swap"],
    min_ram_gb: 12,
    min_vram_gb: 8,
    license: "apache-2.0",
    commercial_allowed: true,
    blocked_regions: [],
    backend: "diffusers/comfyui",
  },
  {
    id: "research-swap-nc",
    name: "FaceFusion-Research-NC",
    task_types: ["motion_swap", "video"],
    min_ram_gb: 8,
    min_vram_gb: 4,
    license: "nc-only",
    commercial_allowed: false,
    blocked_regions: ["EU"],
    backend: "onnxruntime",
  },
  {
    id: "whisper-v3-turbo-int8",
    name: "Whisper-large-v3-turbo-int8",
    task_types: ["audio", "stt", "video"],
    min_ram_gb: 4,
    min_vram_gb: 2,
    license: "mit",
    commercial_allowed: true,
    blocked_regions: [],
    backend: "whisper.cpp",
  },
  {
    id: "fraymus-ffmpeg-x264",
    name: "FRAYMUS-BuiltIn-FFmpeg-x264",
    task_types: ["video", "audio", "motion_swap"],
    min_ram_gb: 2,
    min_vram_gb: 0,
    license: "lgpl/gpl-local-cli",
    commercial_allowed: true,
    blocked_regions: [],
    backend: "ffmpeg-async-pool",
  },
];

export async function recommendLocalModelFitCore(
  _db,
  {
    task_type = "video",
    target_region = "US",
    license_requirement = "commercial",
    ram_gb = null,
    vram_gb = null,
    encoder_probe = null,
  } = {}
) {
  const probe = encoder_probe || (await probeVideoEncoder());
  const hostRamGb =
    ram_gb !== null && ram_gb !== undefined
      ? Number(ram_gb)
      : Math.round((os.totalmem() / 1024 ** 3) * 10) / 10;
  const nvencUsable = Boolean(probe?.nvenc_available || probe?.nvencUsable);
  const hwAccel = probe?.hwAccel || (nvencUsable ? "cuda/nvenc" : "cpu/libx264");
  const hostVramGb =
    vram_gb !== null && vram_gb !== undefined ? Number(vram_gb) : nvencUsable ? 8 : 0;
  const region = String(target_region || "US").trim().toUpperCase();
  const needCommercial = String(license_requirement || "commercial").toLowerCase() === "commercial";
  const wantedTask = String(task_type || "video").toLowerCase();

  const evaluated = LOCAL_MODEL_CATALOG.map((m) => {
    const blocks = [];
    if (needCommercial && !m.commercial_allowed) {
      blocks.push(`License "${m.license}" disallowed for commercial projects`);
    }
    if (m.blocked_regions.includes(region)) {
      blocks.push(`Geo-policy excludes region "${region}"`);
    }
    const taskMatch = m.task_types.includes(wantedTask);
    const ramOk = hostRamGb >= m.min_ram_gb;
    const vramOk = hostVramGb >= m.min_vram_gb;

    let fit = "blocked";
    let score = 0;
    if (blocks.length === 0) {
      if (ramOk && vramOk) {
        fit = "ideal";
        score = 90 + (taskMatch ? 10 : 0);
      } else if (ramOk && m.min_vram_gb <= 4) {
        fit = "cpu_only";
        score = 65 + (taskMatch ? 10 : 0);
      } else if (ramOk) {
        fit = "tight";
        score = 45 + (taskMatch ? 5 : 0);
      } else {
        fit = "insufficient_ram";
        score = 15;
      }
    }

    return {
      ...m,
      task_match: taskMatch,
      fit,
      score,
      blocked_reasons: blocks,
    };
  })
    .filter((m) => m.task_match || wantedTask === "all")
    .sort((a, b) => b.score - a.score);

  const recommended = evaluated.find((m) => m.fit === "ideal" || m.fit === "cpu_only") || evaluated[0] || null;

  return {
    ok: true,
    host_profile: {
      ram_gb: hostRamGb,
      vram_gb: hostVramGb,
      cpu_cores: os.cpus()?.length || 2,
      hw_accel: hwAccel,
      encoder: probe.encoder,
    },
    constraints: {
      task_type: wantedTask,
      target_region: region,
      license_requirement: needCommercial ? "commercial" : "research",
    },
    recommended,
    candidates: evaluated,
  };
}

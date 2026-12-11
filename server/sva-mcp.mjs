#!/usr/bin/env node
// FRAYMUS v10.1.0 — Zero-Dependency MCP Server (36 TDQS A-Grade Verification, Agency, Craft, Cinema, Cartoon, Converging Cinema, In-Folder Background Extractor, Cache, Team OS & REA Tools)
// Supports both Stdio JSON-RPC 2.0 (`node server/sva-mcp.mjs`) and Streamable HTTP (`POST /mcp`).

import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./db.js";
import { runChainCore } from "./chain/engine.js";
import { getOrCreateAgencyKeypair } from "./sva.js";
import { createDiscoveryBriefCore } from "./media/agencyFactoryHub.js";
import {
  auditRightsClearanceCore,
  exportTimelineOtioCore,
  generateAgencyQuoteCore,
  triagePremiereRevisionCore,
} from "./media/agencyOs.js";
import {
  listPremierePortals,
  sanitizePremierePortalForPublicList,
  verifyPremierePortalCore,
} from "./media/premierePortal.js";
import { compileDirectorCraftPackCore, rewriteRightsSafePromptCore } from "./media/directorCraftCompiler.js";
import {
  buildCameraMovePromptCore,
  compileActingRealismSceneCore,
  compileCentisecondSfxPromptCore,
  planMultiAngleEditCore,
} from "./media/cinemaCraftLibrary.js";
import { compileCartoonShowBibleCore } from "./media/cartoonSkillBible.js";
import { compileConvergingCinemaScriptCore } from "./media/cinemaSequencer.js";
import { extractImageBackgroundCore } from "./media/backgroundExtractor.js";
import { auditRulesCacheStabilityCore, cleanRulesFileCore } from "./media/promptCacheDoctor.js";
import { auditGeminiMdCore, auditWorkspaceGeminiMdCore } from "./media/tokenCacheDoctor.js";
import { parseCron } from "./team/cron.js";
import { createTeamOrchestrator } from "./team/orchestrator.js";
import {
  analyzeJavascriptApplicationCore,
  inspectArtifactCore,
  inspectByteEntropyCore,
  saveReaEvidence,
} from "./team/reaEngine.js";
import { AutoReviewEngine } from "./team/review.js";
import {
  applyCustomVocabularyCore,
  buildRedactedErrorReportCore,
  compileParallelTaskDagCore,
  recommendLocalModelFitCore,
} from "./media/studioV91Engine.js";
import {
  normalizeSpokenPii,
  runAll14AdversarialAttacks,
  runEpistemicJudgeAudit,
  runStreamSealScan,
  scanL0Exploits,
  scanUnicodeStego,
} from "./media/svaSecurityHub.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export const TOOLS = [
  {
    name: "sva_seal_stream",
    title: "SVA Streaming PII & Secret Sealer",
    description:
      "Split-token streaming PII & API-key redaction (same detectors as sva-gate sva_seal_text) with strict round-trip unseal verification.",
    annotations: {
      title: "SVA Streaming PII & Secret Sealer",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        text: { type: "string", description: "Raw text or secret-containing payload to seal across token boundaries." },
      },
      required: ["text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        chunk_count: { type: "number", description: "Number of stream chunks processed (12-char chunks when a single string is given)." },
        sealed_text: { type: "string", description: "Redacted text with deterministic placeholders." },
        sealed_count: { type: "number", description: "Number of distinct redacted secrets/PII values (one placeholder each)." },
        sealed_items: {
          type: "array",
          description: "One entry per distinct sealed value: placeholder, sva-gate category (SECRET, CARD, EMAIL, SSN, ...) and length.",
          items: { type: "object" },
        },
        strict_unseal_roundtrip_ok: { type: "boolean", description: "Whether strict unseal round-trip matches original." },
      },
    },
  },
  {
    name: "sva_scan_unicode_stego",
    title: "Unicode Stego & Injection Scanner",
    description: "Detect and strip zero-width, bidi, variation-selector & tag Unicode stego and prompt injections.",
    annotations: {
      title: "Unicode Stego & Injection Scanner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        text: { type: "string", description: "Untrusted text to scan for invisible Unicode stego and prompt injections." },
      },
      required: ["text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        flagged: { type: "boolean" },
        hidden_char_count: { type: "number" },
        injection_hits: { type: "array", items: { type: "string" } },
        cleaned_text: { type: "string" },
      },
    },
  },
  {
    name: "sva_voice_shield",
    title: "Spoken-PII Voice Shield",
    description: "Normalize spoken-word digits into canonical numbers and redact PII before TTS synthesis.",
    annotations: {
      title: "Spoken-PII Voice Shield",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        text: { type: "string", description: "Voice script containing spoken-word numbers or sensitive PII." },
      },
      required: ["text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        normalized: { type: "string" },
        converted_runs: { type: "number" },
        sealed: { type: "object" },
      },
    },
  },
  {
    name: "sva_scan_l0_exploits",
    title: "L0 CVE & Exploit Pattern Scanner",
    description: "NFKC + multi-decode + Log4j lookup folding scanner for CVE-2021-44228, CVE-2024-3400, CVE-2022-22965 & secrets.",
    annotations: {
      title: "L0 CVE & Exploit Pattern Scanner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        text: { type: "string", description: "Logs, config, or untrusted text to scan for L0 exploit payloads." },
      },
      required: ["text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        finding_count: { type: "number" },
        genesis_root: { type: "string" },
        findings: { type: "array", items: { type: "object" } },
      },
    },
  },
  {
    name: "sva_epistemic_judge",
    title: "Calibrated 2-Pass Epistemic Judge",
    description: "Calibrated 2-pass Epistemic Judge verifying verbatim quotes, invented new_terms, planted-fake trap & Wilson CI.",
    annotations: {
      title: "Calibrated 2-Pass Epistemic Judge",
      // Not read-only: the first call on a fresh db persists the agency Ed25519
      // keypair (SQLite settings) used to sign the provenance glyph.
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        source_text: { type: "string", description: "Ground-truth reference document." },
        draft_text: { type: "string", description: "Draft claim or output to audit against source_text." },
      },
      required: ["source_text", "draft_text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        schema: { type: "string" },
        verdict: { type: "string" },
        epistemic_label: { type: "string" },
        passed_checks: { type: "number" },
        total_checks: { type: "number" },
        wilson_ci_95: { type: "object" },
        quote_checks: { type: "array", items: { type: "object" } },
        invented_terms: { type: "array", items: { type: "string" } },
        planted_fake_trap: { type: "object" },
        fx_id: { type: "string" },
        glyph_stamp: { type: "string" },
        audited_at: { type: "string" },
      },
    },
  },
  {
    name: "sva_run_14_attacks",
    title: "14-Attack Adversarial HMAC & Stego Lab",
    description: "Run deterministic sequential 14-attack adversarial HMAC-SHA256 & stego verification lab.",
    annotations: {
      title: "14-Attack Adversarial HMAC & Stego Lab",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        replayProtection: { type: "boolean", description: "Enable replay nonce verification defense (default true)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        all_defended: { type: "boolean" },
        passed_count: { type: "number" },
        total_attacks: { type: "number" },
      },
    },
  },
  {
    name: "fraymus_health_summary",
    title: "FRAYMUS Studio Health & Key Summary",
    description: "Read studio version 9.0.0, agency Ed25519 fx_id, fleet slot count, chain run count, and published premiere count.",
    annotations: {
      title: "FRAYMUS Studio Health & Key Summary",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
    outputSchema: {
      type: "object",
      properties: {
        version: { type: "string" },
        fx_id: { type: "string" },
        fleet_count: { type: "number" },
        chain_runs_count: { type: "number" },
        premieres_count: { type: "number" },
      },
    },
  },
  {
    name: "fraymus_list_agents",
    title: "List FRAYMUS Agent Fleet Slots",
    description: "List seeded & forged Chandra and MD Media agent slots filtered optionally by domain or role.",
    annotations: {
      title: "List FRAYMUS Agent Fleet Slots",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        domain: { type: "string", description: "Optional filter: core, software, media, or research." },
        role: { type: "string", description: "Optional filter: Architect, Algorithm, Critic, Integrator, Reviewer, Specialist." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        count: { type: "number" },
        agents: { type: "array", items: { type: "object" } },
      },
    },
  },
  {
    name: "fraymus_run_logic_chain",
    title: "Run 4-Stage FRAYMUS Logic Chain",
    description: "Execute the 4-stage Architect->Algorithm->Critic->Integrator Logic Chain with JEV voting and Ed25519 SVA receipt.",
    annotations: {
      title: "Run 4-Stage FRAYMUS Logic Chain",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        prompt: { type: "string", description: "Task prompt to synthesize and audit." },
        task_mode: { type: "string", enum: ["software", "media", "research"], description: "Chain specialization mode." },
        auto_promote_memory: { type: "boolean", description: "Automatically promote verified claim to Chandra memory." },
        fast_path_crystallized: { type: "boolean", description: "Short-circuit full LLM stages at 0 LLM calls when a Stage-0 Crystallized Skill matches." },
      },
      required: ["prompt"],
    },
    outputSchema: {
      type: "object",
      properties: {
        run_id: { type: "string" },
        jev_status: { type: "string" },
        jev_score: { type: "number" },
        fx_id: { type: "string" },
        final_artifact: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_intake_lead",
    title: "Classify & Store Discovery Lead",
    description: "Classify a client discovery inquiry (A/B/C opportunity) with verbatim pain quotes and persist it to FRAYMUS leads.",
    annotations: {
      title: "Classify & Store Discovery Lead",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        client_name: { type: "string", description: "Lead person or company name." },
        email: { type: "string", description: "Contact email address." },
        website_url: { type: "string", description: "Optional client website URL." },
        source_code: { type: "string", description: "Attribution source tag (e.g. mcp, biz-f, showcase)." },
        notes: { type: "string", description: "Discovery notes describing pain points and goals." },
      },
      required: ["client_name", "notes"],
    },
    outputSchema: {
      type: "object",
      properties: {
        lead: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_generate_quote",
    title: "Generate Good/Better/Best Agency Quote",
    description: "Mint an Ed25519-signed Good/Better/Best Statement of Work & pricing quote with local GPU estimates and deposit splits.",
    annotations: {
      title: "Generate Good/Better/Best Agency Quote",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        client_name: { type: "string", description: "Client name." },
        project_title: { type: "string", description: "Project or campaign title." },
        deliverables: { type: "array", items: { type: "string" }, description: "Requested deliverables list." },
        languages: { type: "array", items: { type: "string" }, description: "Target language codes (e.g. ['en', 'es'])." },
        rush: { type: "boolean", description: "Rush turnaround multiplier." },
        commercial_buyout: { type: "boolean", description: "Include full paid-media commercial buyout." },
      },
      required: ["client_name", "project_title"],
    },
    outputSchema: {
      type: "object",
      properties: {
        quote: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_list_premieres",
    title: "List Published Premiere Portals",
    description: "List published Sovereign Client Premiere Screening Rooms (/premiere/:slug) and their client sign-off status.",
    annotations: {
      title: "List Published Premiere Portals",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
    outputSchema: {
      type: "object",
      properties: {
        count: { type: "number" },
        items: { type: "array", items: { type: "object" } },
      },
    },
  },
  {
    name: "fraymus_verify_premiere",
    title: "Verify Premiere Portal Cryptography",
    description: "Run offline Ed25519 signature + SHA-256 multi-file release bundle integrity check for a published premiere slug.",
    annotations: {
      title: "Verify Premiere Portal Cryptography",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        slug: { type: "string", description: "Premiere portal URL slug." },
      },
      required: ["slug"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        signature_valid: { type: "boolean" },
        all_files_intact: { type: "boolean" },
        checked_count: { type: "number" },
      },
    },
  },
  {
    name: "fraymus_triage_revision",
    title: "Triage Premiere Client Revision",
    description: "Parse timecode, dubbing language, audio mix, and thumbnail notes from client feedback into patch tickets and sync engagements.",
    annotations: {
      title: "Triage Premiere Client Revision",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        slug: { type: "string", description: "Premiere portal slug." },
        reviewer_name: { type: "string", description: "Client reviewer name." },
        verdict: { type: "string", enum: ["approved_for_launch", "revision_requested"] },
        notes: { type: "string", description: "Client feedback notes with optional [MM:SS] timecodes." },
      },
      required: ["slug", "notes"],
    },
    outputSchema: {
      type: "object",
      properties: {
        slug: { type: "string" },
        verdict: { type: "string" },
        patch_tickets: { type: "array", items: { type: "object" } },
        synced_engagement_id: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_export_otio",
    title: "Export NLE Timeline to OTIO + FCPXML",
    description: "Export multi-track video/audio timeline clips into portable OpenTimelineIO (.otio v0.16 JSON) and Final Cut Pro XML (FCPXML 1.10).",
    annotations: {
      title: "Export NLE Timeline to OTIO + FCPXML",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string", description: "Timeline project title." },
        fps: { type: "number", description: "Frame rate (default 24)." },
        clips: { type: "array", items: { type: "object" }, description: "Video clip sequence entries." },
        audio_clips: { type: "array", items: { type: "object" }, description: "Optional audio stem clip entries." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        clip_count: { type: "number" },
        total_duration_sec: { type: "number" },
        otio: { type: "object" },
        fcpxml: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_check_rights_clearance",
    title: "Check Pre-Premiere Rights Clearance",
    description: "Evaluate commercial TTS licensing, Digital Twin consent, third-party asset rights & C2PA readiness before distribution (ALLOW/WARN/BLOCK).",
    annotations: {
      title: "Check Pre-Premiere Rights Clearance",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string", description: "Production or campaign title." },
        commercial_use: { type: "boolean", description: "Whether release is for commercial/paid distribution." },
        strict_commercial: { type: "boolean", description: "Escalate consumer TTS warnings to BLOCK." },
        voice_engine: { type: "string", description: "TTS/voice engine identifier (e.g. edge-tts, voicestudio, piper)." },
        uses_digital_twin: { type: "boolean", description: "Whether a human Digital Twin likeness appears." },
        twin_consent_verified: { type: "boolean", description: "Whether signed biometric likeness consent is verified." },
        music_source: { type: "string", description: "Origin of music stems (e.g. procedural, ace-step, licensed)." },
        c2pa_ready: { type: "boolean", description: "Whether Ed25519 / C2PA provenance manifest is attached." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        status: { type: "string" },
        ok: { type: "boolean" },
        blockers: { type: "array", items: { type: "object" } },
        warnings: { type: "array", items: { type: "object" } },
        clearance_hash: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_apply_custom_vocab",
    title: "Apply Studio Custom Vocabulary",
    description: "Deterministically normalize domain terms, product spellings & optional spoken PII across dictation or prompts.",
    annotations: {
      title: "Apply Studio Custom Vocabulary",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        text: { type: "string", description: "Dictation transcript or prompt draft to normalize." },
        normalize_pii: { type: "boolean", description: "Also seal secrets/PII with SVA StreamSeal after term replacement." },
      },
      required: ["text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        rewritten_text: { type: "string" },
        replacements_applied: { type: "number" },
        applied_terms: { type: "array", items: { type: "object" } },
      },
    },
  },
  {
    name: "fraymus_compile_task_dag",
    title: "Compile Parallel Task DAG",
    description: "Topologically compile dependent agent/studio tasks into parallel execution waves, cycle diagnostics & Mermaid diagram.",
    annotations: {
      title: "Compile Parallel Task DAG",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        tasks: { type: "array", items: { type: "object" }, description: "Task nodes with { id, title, lane, deps, estimated_ms }." },
        max_concurrency: { type: "number", description: "Maximum concurrent tasks per parallel wave (default 4)." },
      },
      required: ["tasks"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        task_count: { type: "number" },
        wave_count: { type: "number" },
        waves: { type: "array", items: { type: "object" } },
        critical_path_ms: { type: "number" },
        speedup_factor: { type: "number" },
        mermaid_graph: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_recommend_model_fit",
    title: "Recommend Hardware & Geo-License Model Fit",
    description: "Inspect RAM, GPU/NVENC encoder readiness, region policy & commercial license constraints to pick the best local runtime.",
    annotations: {
      title: "Recommend Hardware & Geo-License Model Fit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        task_type: { type: "string", description: "Target task modality (video, llm, motion_swap, audio, planner, all)." },
        target_region: { type: "string", description: "ISO country/region code for geo-license policy evaluation (e.g. US, EU)." },
        license_requirement: { type: "string", description: "commercial or research." },
        ram_gb: { type: "number", description: "Optional host RAM override in GB." },
        vram_gb: { type: "number", description: "Optional GPU VRAM override in GB." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        recommended: { type: "object" },
        candidates: { type: "array", items: { type: "object" } },
      },
    },
  },
  {
    name: "fraymus_build_redacted_error_report",
    title: "Build Secret-Scrubbed Error Report",
    description: "Strip Bearer tokens, API keys, webhook secrets, URL tokens & PII from error traces for safe external AI debugging.",
    annotations: {
      title: "Build Secret-Scrubbed Error Report",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        error_message: { type: "string", description: "Raw error message or log snippet." },
        stack: { type: "string", description: "Optional stack trace." },
        context: { type: "object", description: "Optional structured metadata context." },
      },
      required: ["error_message"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        scrubbed_markdown: { type: "string" },
        redacted_count: { type: "number" },
        safe_to_share: { type: "boolean" },
      },
    },
  },
  {
    name: "fraymus_compile_director_craft",
    title: "Compile Director Craft & VFX Sequence",
    description: "Compile Typed Reference Isolation locks, semantic disambiguation [Bans] & LOOK A/B vector match-cuts.",
    annotations: {
      title: "Compile Director Craft & VFX Sequence",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string", description: "Sequence title." },
        prompt: { type: "string", description: "Director prompt to disambiguate and compile." },
        references: { type: "array", items: { type: "object" }, description: "Typed references ({ role, tag, url })." },
        look_a: { type: "object", description: "Primary film stock grammar override." },
        look_b: { type: "object", description: "Contrasting secondary film stock grammar override." },
        cuts: { type: "array", items: { type: "object" }, description: "Sequence cut vector definitions." },
      },
      required: ["prompt"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        craft_digest: { type: "string" },
        reference_locks: { type: "array", items: { type: "object" } },
        lint: { type: "object" },
        cuts: { type: "array", items: { type: "object" } },
        compiled_prompt_pack: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_audit_prompt_cache_doctor",
    title: "Audit & Clean Prompt Prefix Cache Rules",
    description: "Detect timestamps, volatile TODOs & contradictory instructions in gemini.md/rules files and emit a clean cache-stable core.",
    annotations: {
      title: "Audit & Clean Prompt Prefix Cache Rules",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        rules_text: { type: "string", description: "Contents of gemini.md or system rules file to audit." },
        skills_tokens: { type: "number", description: "Estimated token footprint of preloaded skills." },
        auto_clean: { type: "boolean", description: "Return refactored cache-stable core_rules_md & extracted domain/todo files." },
      },
      required: ["rules_text"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        cache_health_score: { type: "number" },
        issue_count: { type: "number" },
        issues: { type: "array", items: { type: "object" } },
        cleaned: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_audit_gemini_md",
    title: "GEMINI.md Prompt Cache Doctor",
    description: "Audit GEMINI.md or workspace rules for cache-breaking timestamps, live status lines, TODO bloat, contradictory rules & 20k budget overflows, returning a clean static refactor.",
    annotations: {
      title: "GEMINI.md Prompt Cache Doctor",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        content: { type: "string", description: "Optional GEMINI.md markdown text to audit directly. Omit to audit the local workspace GEMINI.md." },
        filename: { type: "string", description: "Optional filename label (default GEMINI.md)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        score: { type: "number" },
        cache_safe: { type: "boolean" },
        estimated_tokens: { type: "number" },
        issue_count: { type: "number" },
        issues: { type: "array", items: { type: "object" } },
        refactored_gemini_md: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_ask_team_agent",
    title: "Ask FRAYMUS Team Agent",
    description: "Send a task or delegation request directly to any FRAYMUS teammate slot (with P2P delegation, workspace sandboxing, and Auto-Review gates) and await their reply.",
    annotations: {
      title: "Ask FRAYMUS Team Agent",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        agent_key: { type: "string", description: "Target teammate name, slot_code, or ID (e.g. Chandra-Arch-01)." },
        message: { type: "string", description: "Clear task or question for the teammate." },
      },
      required: ["agent_key", "message"],
    },
    outputSchema: {
      type: "object",
      properties: {
        agent_id: { type: "string" },
        agent_name: { type: "string" },
        slot_code: { type: "string" },
        reply: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_manage_routine",
    title: "Manage Timezone Cron Routines",
    description: "List, create, pause, resume, or delete 5-field timezone-aware cron routines in SQLite.",
    annotations: {
      title: "Manage Timezone Cron Routines",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        action: { type: "string", enum: ["list", "add", "pause", "resume", "delete"] },
        agent_id: { type: "string", description: "Target agent slot ID or slot_code (for add/list)." },
        id: { type: "string", description: "Routine ID (for pause/resume/delete)." },
        name: { type: "string", description: "Routine title (for add)." },
        cron: { type: "string", description: '5-field cron schedule, e.g. "0 9 * * 1-5" (for add).' },
        instruction: { type: "string", description: "Instruction delivered when cron matches (for add)." },
      },
      required: ["action"],
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        items: { type: "array", items: { type: "object" } },
        routine: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_evaluate_auto_review",
    title: "Evaluate Auto-Review Policy Gate",
    description: "Evaluate whether a proposed agent tool action requires interactive human approval under built-in irreversible safeguards and plain-English review_rules.",
    annotations: {
      title: "Evaluate Auto-Review Policy Gate",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        tool_name: { type: "string", description: "Tool identifier (e.g. workspace_delete, workspace_write, external_dispatch)." },
        action_summary: { type: "string", description: "Human summary of the proposed action." },
        args: { type: "object", description: "Tool arguments object." },
      },
      required: ["tool_name"],
    },
    outputSchema: {
      type: "object",
      properties: {
        requires_approval: { type: "boolean" },
        risk_note: { type: "string" },
        matched_rule: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_rea_inspect_artifact",
    title: "REA Inspect Artifact (Binary/ASAR/ZIP/JS)",
    description: "Reverse Engineer Anything (morluto/rea v7.0.0): statically inspect a file inside /workspace or base64 payload for format magic, PE/ELF/WASM/ASAR/ZIP headers, hardening flags, strings, SHA-256 & Evidence ID.",
    annotations: {
      title: "REA Inspect Artifact",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        workspace_path: { type: "string", description: "Relative path inside /workspace." },
        base64_content: { type: "string", description: "Optional base64-encoded artifact bytes (never executed)." },
        filename: { type: "string", description: "Optional filename hint when using base64_content." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        evidence_id: { type: "string" },
        operation: { type: "string" },
        subject: { type: "object" },
        observations: { type: "array", items: { type: "string" } },
        unknowns: { type: "array", items: { type: "string" } },
        normalized_result: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_rea_analyze_javascript",
    title: "REA Analyze JavaScript & Electron App",
    description: "Statically analyze a JavaScript/TypeScript file, directory, or Electron ASAR inside /workspace for imports, exports, Electron IPC channels, API origins, and source maps.",
    annotations: {
      title: "REA Analyze JavaScript & Electron App",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        workspace_path: { type: "string", description: "Relative file or directory path inside /workspace." },
        base64_content: { type: "string", description: "Optional base64-encoded JS/ASAR payload." },
        filename: { type: "string", description: "Optional filename hint." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        evidence_id: { type: "string" },
        subject: { type: "object" },
        observations: { type: "array", items: { type: "string" } },
        normalized_result: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_rea_byte_entropy",
    title: "REA Windowed Byte Entropy Scanner",
    description: "Compute SHA-256 and windowed Shannon byte entropy (high/low entropy ranges) for a file inside /workspace or base64 payload.",
    annotations: {
      title: "REA Windowed Byte Entropy Scanner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        workspace_path: { type: "string", description: "Relative path inside /workspace." },
        base64_content: { type: "string", description: "Optional base64-encoded artifact bytes." },
        filename: { type: "string", description: "Optional filename hint." },
        block_size: { type: "number", description: "Window size in bytes (256..65536, default 4096)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        evidence_id: { type: "string" },
        subject: { type: "object" },
        normalized_result: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_rewrite_rights_safe_prompt",
    title: "Commercial-Safe Style & Character Prompt Rewriter",
    description: "Rewrite post-1912 living-artist/studio styles into (3 adjectives + movement/era + primary medium), substitute copyrighted characters with original designs, preserve pre-1912 public-domain masters, and refactor iterative prompt edits with referenced_asset_ids lineage.",
    annotations: {
      title: "Commercial-Safe Style & Character Prompt Rewriter",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        prompt: { type: "string", description: "Prompt to audit and rewrite into commercial-safe form." },
        previous_prompt: { type: "string", description: "Optional previous prompt to refactor cleanly." },
        edit_instruction: { type: "string", description: "Optional iterative edit instruction to merge without contradictions." },
        referenced_asset_ids: { type: "array", items: { type: "string" }, description: "Optional prior asset/generation IDs for lineage." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        rights_safe: { type: "boolean" },
        refactored_prompt: { type: "string" },
        rewrite_count: { type: "number" },
        rewrites: { type: "array", items: { type: "object" } },
      },
    },
  },
  {
    name: "fraymus_compile_cartoon_show_bible",
    title: "5-Skill Cartoon Show Bible & 10-Stage Prompt Compiler",
    description: "Compile a complete 2D animated cartoon production pack: 5 portable skills (STYLE vs Broadcast FINISH), 6-block prompts with @image1..4 Keep/Ignore bindings (3-view human, Outfit-Only edit, 4-view robot rear, dual-mode photo/text empty location plate, 2-view prop sheet, 4-ref scene start frame, Part 1 & Part 2 @audioN video clips), and separated generation settings.",
    annotations: {
      title: "5-Skill Cartoon Show Bible & 10-Stage Prompt Compiler",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        preset_id: { type: "string", enum: ["adult-sitcom-2d", "retro-saturday-scifi", "indie-midnight-comic"] },
        show_title: { type: "string" },
        location_name: { type: "string" },
        location_mode: { type: "string", enum: ["photo", "text_only"] },
        doorway_height_m: { type: "number" },
        outfit_edit: { type: "string" },
        prop_name: { type: "string" },
        prop_dimensions_cm: { type: "string" },
        prop_state: { type: "string" },
        forbidden_prop: { type: "string" },
        premise: { type: "string" },
        script_text: { type: "string" },
        character_has_photo: { type: "boolean" },
        prop_has_photo: { type: "boolean" },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        show_title: { type: "string" },
        skills: { type: "array", items: { type: "object" } },
        prompts: { type: "object" },
        generation_settings: { type: "object" },
      },
    },
  },
  {
    name: "fraymus_compile_converging_cinema_script",
    title: "Converging Dual-Vector 120s Cinema Script Compiler",
    description: "Compile an exact 120.0-second 16:9 converging dual-vector prompt script (Signal architecture) with verbatim Style + Character constants, strict LEFT->RIGHT vs RIGHT->LEFT screen-direction locks, accelerating cadence (12s->10s->8s->6s->4s->3s->2s->30s Meeting), and V2V continuation slot at Shot 2 (0:18-0:24).",
    annotations: {
      title: "Converging Dual-Vector 120s Cinema Script Compiler",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string", description: 'Short film title (default "Signal").' },
        aspect: { type: "string", description: 'Aspect ratio (default "16:9").' },
        style_block: { type: "string", description: "Verbatim style block pasted at the start of every prompt." },
        actor_a_name: { type: "string", description: 'Actor A name traveling LEFT TO RIGHT (default "DRONE").' },
        actor_a_description: { type: "string", description: "Verbatim visual description of Actor A." },
        actor_a_direction: { type: "string", description: 'Screen-direction lock for Actor A (default "LEFT TO RIGHT").' },
        actor_b_name: { type: "string", description: 'Actor B name traveling RIGHT TO LEFT (default "KEEPER").' },
        actor_b_description: { type: "string", description: "Verbatim visual description of Actor B." },
        actor_b_direction: { type: "string", description: 'Screen-direction lock for Actor B (default "RIGHT TO LEFT").' },
        world_a: { type: "string", description: "Environment on Actor A's side." },
        world_b: { type: "string", description: "Environment on Actor B's side." },
        meeting_location: { type: "string", description: "Location where Actor A and Actor B converge in Shot 15." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        title: { type: "string" },
        total_duration_sec: { type: "number" },
        shot_count: { type: "number" },
        shots: { type: "array", items: { type: "object" } },
        v2v_continuation: { type: "object" },
        markdown_script: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_extract_image_background",
    title: "In-Folder Image Background Extractor & Clean-Plate Engine",
    description: "Extract transparent foreground cutouts (*_fg.png), knocked-out backgrounds (*_bg.png), seamless inpainted clean background plates (*_bg_clean.png), and soft alpha masks (*_mask.png) directly from a single image or batch folder inside /workspace (supports FRAYMUS_WORKSPACE_DIR).",
    annotations: {
      title: "In-Folder Image Background Extractor & Clean-Plate Engine",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        workspace_path: { type: "string", description: 'Relative image file or folder inside /workspace (default "." scans workspace root).' },
        output_dir: { type: "string", description: "Optional relative output subfolder inside /workspace (defaults to same folder as each source image)." },
        mode: { type: "string", enum: ["both", "foreground", "background", "mask"], description: 'Extraction mode (default "both": writes _fg.png, _bg.png, _bg_clean.png, and _mask.png).' },
        engine: { type: "string", enum: ["auto", "builtin", "opencv_grabcut"], description: 'Segmentation engine (default "auto": fast zero-dependency edge-aware CV; "opencv_grabcut" uses local OpenCV GrabCut + Telea inpaint when installed).' },
        tolerance: { type: "number", description: "Color distance tolerance for background matching (5..120, default 28)." },
        feather_px: { type: "number", description: "Alpha boundary feather radius in pixels (0..8, default 2)." },
        bg_color_hex: { type: "string", description: 'Optional explicit background hex color override (e.g. "#2E2E2E" or "#00FF00").' },
        clean_plate: { type: "boolean", description: "When mode is background/both, synthesize a seamless inpainted clean background plate (*_bg_clean.png, default true)." },
        recursive: { type: "boolean", description: "Recurse into subfolders when workspace_path is a directory (default false)." },
        max_files: { type: "number", description: "Maximum number of images to process in a folder batch (1..100, default 25)." },
        overwrite: { type: "boolean", description: "Overwrite existing extracted outputs instead of skipping them (default false)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        workspace_path: { type: "string" },
        target_type: { type: "string" },
        mode: { type: "string" },
        processed_count: { type: "number" },
        skipped_count: { type: "number" },
        failed_count: { type: "number" },
        results: { type: "array", items: { type: "object" } },
      },
    },
  },
  {
    name: "fraymus_build_camera_move_prompt",
    title: "Build 46-Move Camera Prompt",
    description:
      "Compile a 4-part cinematography prompt (Movement/Speed/Framing/End) from the 46-move, 7-category Dan Kieft library with One-Move-Per-Shot linting and first-frame preservation.",
    annotations: {
      title: "Build 46-Move Camera Prompt",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        move_id: { type: "string", description: "Camera move id, code (e.g. 08, 15, S1), or name (e.g. dolly-in, orbit-clockwise)." },
        subject: { type: "string", description: "Main subject in the shot." },
        location: { type: "string", description: "Scene setting/location." },
        action: { type: "string", description: "Subject action during the shot." },
        mood_style: { type: "string", description: "Lighting, lens, or mood notes." },
        style_block_id: { type: "string", description: "Optional style-block preset id (warm-interior-239, night-street-185, diffused-daylight-185, golden-hour-239)." },
        reference_image_context: { type: "string", description: "Optional reference image context notes." },
        first_frame_lock: { type: "boolean", description: "Preserve uploaded reference as first frame (default true)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        one_move_per_shot_ok: { type: "boolean" },
        separated_prompt: { type: "string" },
        prompt_builder_output: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_plan_multi_angle_edit",
    title: "Plan Multi-Angle B/C-Cam Edit",
    description:
      "Generate non-overlapping 80/20 B-Cam & C-Cam >=4s markers, Editor-Instruction Adjustment Layers, Seedance V2V Master-Angle prompts, and Premiere Pro XML.",
    annotations: {
      title: "Plan Multi-Angle B/C-Cam Edit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string", description: "Sequence title." },
        fps: { type: "number", description: "Timeline frame rate (default 30)." },
        segments: { type: "array", items: { type: "object" }, description: "Optional transcript segments [{ start_sec, end_sec, text }]." },
        room_reference_tags: { type: "array", items: { type: "string" }, description: "Room image ref tags (default ['@Image1','@Image2'])." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        stats: { type: "object" },
        adjustment_layers: { type: "array", items: { type: "object" } },
        markers: { type: "array", items: { type: "object" } },
        premiere_xml: { type: "string" },
      },
    },
  },
  {
    name: "fraymus_compile_acting_realism_scene",
    title: "Compile Acting & Realism Scene",
    description:
      "Compile a 12-section commercial realism scene enforcing character Want/Obstacle/Reaction, Anti-Twin-Sync timing, plate hazard linting, 4 style blocks, and optional centisecond V2V SFX cues.",
    annotations: {
      title: "Compile Acting & Realism Scene",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        scene_title: { type: "string", description: "Scene or commercial spot title." },
        location_ref: { type: "string", description: "Location element tag (e.g. @loc_mountain)." },
        location_description: { type: "string", description: "Environment & lighting description (audited for plate hazards)." },
        characters: { type: "array", items: { type: "object" }, description: "Cast list with { ref, name, want, obstacle, reaction, dialogue }." },
        camera_move_id: { type: "string", description: "Camera move id from the 46-move dictionary." },
        style_block_id: { type: "string", description: "Style-block preset id." },
        split_frame_v2v_graphics: { type: "boolean", description: "Reserve half-frame for downstream V2V phone/motion graphics." },
        include_sfx: { type: "boolean", description: "Also return centisecond SFX-only replacement prompt." },
        sfx_cues: { type: "array", items: { type: "object" }, description: "Optional centisecond SFX cues [{ start_sec, end_sec, description }]." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        ok: { type: "boolean" },
        plate_clean: { type: "boolean" },
        anti_twin_sync_ok: { type: "boolean" },
        compiled_prompt: { type: "string" },
      },
    },
  },
];

export function createFraymusMcpHandler({ getDb, mediaDir, getTeamOrchestrator } = {}) {
  let cachedDb = null;
  const resolveDb = () => {
    if (getDb) return getDb();
    if (!cachedDb) {
      const dbPath = process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db");
      cachedDb = createDatabase(dbPath);
      cachedDb.seedWorkspaceIfEmpty();
    }
    return cachedDb;
  };
  const resolvedMediaDir = mediaDir || process.env.FRAYMUS_MEDIA_DIR || path.join(ROOT_DIR, "data", "media");

  async function callTool(name, args = {}) {
    // 6 Stateless SVA Security & Verification tools (no SQLite init needed)
    if (name === "sva_seal_stream") return runStreamSealScan(args.text || "");
    if (name === "sva_scan_unicode_stego") return scanUnicodeStego(args.text || "");
    if (name === "sva_voice_shield") {
      const v = normalizeSpokenPii(args.text || "");
      return { ...v, sealed: runStreamSealScan(v.normalized) };
    }
    if (name === "sva_scan_l0_exploits") return scanL0Exploits(args.text || "");
    if (name === "sva_run_14_attacks") return runAll14AdversarialAttacks({ replayProtection: args.replayProtection !== false });
    if (name === "fraymus_export_otio") return exportTimelineOtioCore(args || {});

    if (name === "fraymus_compile_director_craft") {
      return compileDirectorCraftPackCore(args || {});
    }
    if (name === "fraymus_rewrite_rights_safe_prompt") {
      return rewriteRightsSafePromptCore(args || {});
    }
    if (name === "fraymus_compile_cartoon_show_bible") {
      return compileCartoonShowBibleCore(args || {});
    }
    if (name === "fraymus_compile_converging_cinema_script") {
      return compileConvergingCinemaScriptCore(args || {});
    }
    if (name === "fraymus_extract_image_background") {
      const live = getTeamOrchestrator ? getTeamOrchestrator() : null;
      const workspaceDir =
        live?.workspaceDir ||
        process.env.FRAYMUS_WORKSPACE_DIR ||
        path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");
      return await extractImageBackgroundCore({
        workspaceDir,
        workspacePath: args.workspace_path ?? ".",
        outputDir: args.output_dir || "",
        mode: args.mode || "both",
        engine: args.engine || "auto",
        tolerance: args.tolerance,
        featherPx: args.feather_px,
        bgColorHex: args.bg_color_hex || "",
        cleanPlate: args.clean_plate !== false,
        recursive: Boolean(args.recursive),
        maxFiles: args.max_files,
        overwrite: Boolean(args.overwrite),
      });
    }
    if (name === "fraymus_audit_prompt_cache_doctor") {
      const audit = auditRulesCacheStabilityCore(args || {});
      const cleaned = args?.auto_clean ? cleanRulesFileCore({ rules_text: args.rules_text }) : null;
      return { ...audit, cleaned };
    }
    if (name === "fraymus_audit_gemini_md") {
      if (typeof args.content === "string" && args.content.trim()) {
        return auditGeminiMdCore(args.content, { filename: args.filename || "GEMINI.md" });
      }
      const ws = auditWorkspaceGeminiMdCore(ROOT_DIR);
      return { ...ws.audit, lazy_rules: ws.lazy_rules, installed_skills: ws.installed_skills };
    }

    // DB-backed FRAYMUS tools
    const db = resolveDb();

    if (name === "sva_epistemic_judge") {
      // The judge stamps an Ed25519-signed GlyphSmith provenance receipt with the
      // persistent agency keypair stored in SQLite settings, so it needs the real
      // db (same as POST /api/media/security-hub/judge), never null.
      return runEpistemicJudgeAudit(db, args || {});
    }

    if (name === "fraymus_check_rights_clearance") {
      return auditRightsClearanceCore(db, args || {});
    }
    if (name === "fraymus_health_summary") {
      const kp = getOrCreateAgencyKeypair(db);
      return {
        version: "10.1.1",
        fx_id: kp.fxId,
        fleet_count: db.listAgentSlots().length,
        chain_runs_count: db.listChainRuns({ limit: 500 }).length,
        premieres_count: listPremierePortals(db).length,
        mcp_tools_count: TOOLS.length,
      };
    }
    if (name === "fraymus_list_agents") {
      const agents = db.listAgentSlots({
        domain: args.domain || undefined,
        role: args.role || undefined,
      });
      return {
        count: agents.length,
        agents: agents.map((a) => ({
          id: a.id,
          slot_code: a.slot_code,
          name: a.name,
          role: a.role,
          domain: a.domain,
          is_active: a.is_active,
          runs_completed: a.runs_completed,
        })),
      };
    }
    if (name === "fraymus_run_logic_chain") {
      const res = await runChainCore(db, {
        prompt: String(args.prompt || ""),
        task_mode: args.task_mode || "software",
        auto_promote_memory: Boolean(args.auto_promote_memory),
        fast_path_crystallized: Boolean(args.fast_path_crystallized),
      });
      return {
        run_id: res.run.id,
        title: res.run.title,
        jev_status: res.run.jev_status,
        jev_score: res.run.jev_score,
        fx_id: res.sva?.fxId || "",
        specialists_recruited: res.sva?.specialists_recruited || [],
        specialist_memos: res.sva?.specialist_memos || [],
        stage0_crystallized: res.sva?.stage0_crystallized || null,
        final_artifact: res.run.final_artifact,
      };
    }
    if (name === "fraymus_intake_lead") {
      return createDiscoveryBriefCore(db, args || {});
    }
    if (name === "fraymus_generate_quote") {
      return generateAgencyQuoteCore(db, args || {});
    }
    if (name === "fraymus_list_premieres") {
      const items = listPremierePortals(db).map(sanitizePremierePortalForPublicList);
      return { count: items.length, items };
    }
    if (name === "fraymus_verify_premiere") {
      return verifyPremierePortalCore(db, resolvedMediaDir, String(args.slug || ""));
    }
    if (name === "fraymus_triage_revision") {
      return triagePremiereRevisionCore(db, String(args.slug || ""), args || {}, { trustedOperator: true });
    }
    if (name === "fraymus_apply_custom_vocab") {
      return applyCustomVocabularyCore(db, args || {});
    }
    if (name === "fraymus_compile_task_dag") {
      return compileParallelTaskDagCore(args || {});
    }
    if (name === "fraymus_recommend_model_fit") {
      return await recommendLocalModelFitCore(db, args || {});
    }
    if (name === "fraymus_build_redacted_error_report") {
      return buildRedactedErrorReportCore(db, args || {});
    }
    if (name === "fraymus_ask_team_agent") {
      const live = getTeamOrchestrator ? getTeamOrchestrator() : null;
      if (live) {
        return await live.sendAndAwaitReply(String(args.agent_key || ""), String(args.message || ""));
      }
      const workspaceDir = path.join(
        path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")),
        "team-workspace"
      );
      const tempOrch = createTeamOrchestrator({ db, workspaceDir, headlessDenyApprovals: true });
      try {
        return await tempOrch.sendAndAwaitReply(String(args.agent_key || ""), String(args.message || ""));
      } finally {
        tempOrch.shutdown();
      }
    }
    if (name === "fraymus_manage_routine") {
      const act = String(args.action || "list");
      if (act === "list") {
        const items = db.listAgentRoutines(args.agent_id || undefined);
        return { ok: true, count: items.length, items };
      }
      if (act === "add") {
        if (!args.name || !args.cron || !args.instruction) {
          throw new Error("add requires name, cron, and instruction");
        }
        parseCron(args.cron);
        const slots = db.listAgentSlots();
        let target = slots[0];
        if (args.agent_id) {
          target = slots.find((s) => s.id === args.agent_id || s.slot_code === args.agent_id || s.name === args.agent_id);
          if (!target) {
            throw new Error(`Agent "${args.agent_id}" not found`);
          }
        }
        if (!target) throw new Error("No agent slot available");
        const routine = db.addAgentRoutine({
          agent_id: target.id,
          name: args.name,
          cron: args.cron,
          instruction: args.instruction,
        });
        return { ok: true, routine };
      }
      if (act === "pause" || act === "resume") {
        if (!args.id) throw new Error("Routine id required");
        const routine = db.updateAgentRoutine(args.id, { enabled: act === "resume" });
        if (!routine) throw new Error(`Routine "${args.id}" not found`);
        return { ok: true, routine };
      }
      if (act === "delete") {
        if (!args.id) throw new Error("Routine id required");
        const deleted = db.deleteAgentRoutine(args.id);
        if (!deleted) throw new Error(`Routine "${args.id}" not found`);
        return { ok: true, deleted: true, id: args.id };
      }
      throw new Error(`Unsupported routine action: ${act}`);
    }
    if (name === "fraymus_evaluate_auto_review") {
      const workspaceDir = path.join(
        path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")),
        "team-workspace"
      );
      const eng = new AutoReviewEngine({ db, workspaceDir });
      return eng.evaluateAction(
        String(args.tool_name || ""),
        args.args || {},
        String(args.action_summary || args.tool_name || "")
      );
    }
    if (name === "fraymus_rea_inspect_artifact") {
      const live = getTeamOrchestrator ? getTeamOrchestrator() : null;
      const workspaceDir =
        live?.workspaceDir ||
        path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");
      return saveReaEvidence(
        db,
        inspectArtifactCore({
          workspaceDir,
          workspacePath: args.workspace_path || "",
          base64Content: args.base64_content || "",
          filename: args.filename || "",
        })
      );
    }
    if (name === "fraymus_rea_analyze_javascript") {
      const live = getTeamOrchestrator ? getTeamOrchestrator() : null;
      const workspaceDir =
        live?.workspaceDir ||
        path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");
      return saveReaEvidence(
        db,
        analyzeJavascriptApplicationCore({
          workspaceDir,
          workspacePath: args.workspace_path || "",
          base64Content: args.base64_content || "",
          filename: args.filename || "",
        })
      );
    }
    if (name === "fraymus_rea_byte_entropy") {
      const live = getTeamOrchestrator ? getTeamOrchestrator() : null;
      const workspaceDir =
        live?.workspaceDir ||
        path.join(path.dirname(process.env.FRAYMUS_DB_PATH || path.join(ROOT_DIR, "data", "fraymus.db")), "team-workspace");
      return saveReaEvidence(
        db,
        inspectByteEntropyCore({
          workspaceDir,
          workspacePath: args.workspace_path || "",
          base64Content: args.base64_content || "",
          filename: args.filename || "",
          blockSize: args.block_size,
        })
      );
    }

    if (name === "fraymus_build_camera_move_prompt") {
      return buildCameraMovePromptCore(args || {});
    }
    if (name === "fraymus_plan_multi_angle_edit") {
      return planMultiAngleEditCore(args || {});
    }
    if (name === "fraymus_compile_acting_realism_scene") {
      const scene = compileActingRealismSceneCore(args || {});
      if (args?.include_sfx) {
        return { ...scene, sfx_prompt: compileCentisecondSfxPromptCore({ cues: args.sfx_cues }) };
      }
      return scene;
    }

    throw new Error(`Unknown MCP tool: ${name}`);
  }

  function validateToolArgs(tool, rawArgs) {
    const schema = tool?.inputSchema || {};
    const args = rawArgs === undefined ? {} : rawArgs;
    if (!args || typeof args !== "object" || Array.isArray(args)) {
      return "Arguments must be a JSON object";
    }
    const props = schema.properties || {};
    if (schema.additionalProperties === false) {
      for (const k of Object.keys(args)) {
        if (!Object.prototype.hasOwnProperty.call(props, k)) {
          return `Unknown property "${k}" (additionalProperties: false)`;
        }
      }
    }
    for (const reqKey of schema.required || []) {
      const val = args[reqKey];
      if (val === undefined || val === null) {
        return `Missing required property "${reqKey}"`;
      }
      if (props[reqKey]?.type === "string" && String(val).trim().length === 0) {
        return `Required string property "${reqKey}" must be non-empty`;
      }
    }
    for (const [k, val] of Object.entries(args)) {
      if (val === undefined) continue;
      const spec = props[k];
      if (!spec) continue;
      if (spec.type === "string" && typeof val !== "string") return `Property "${k}" must be a string`;
      if (spec.type === "number" && (typeof val !== "number" || !Number.isFinite(val))) {
        return `Property "${k}" must be a finite number`;
      }
      if (spec.type === "boolean" && typeof val !== "boolean") return `Property "${k}" must be a boolean`;
      if (spec.type === "array" && !Array.isArray(val)) return `Property "${k}" must be an array`;
      if (spec.type === "object" && (typeof val !== "object" || val === null || Array.isArray(val))) {
        return `Property "${k}" must be an object`;
      }
      if (Array.isArray(spec.enum) && !spec.enum.includes(val)) {
        return `Property "${k}" must be one of: ${spec.enum.join(", ")}`;
      }
    }
    return null;
  }

  async function handleJsonRpc(req) {
    if (!req || typeof req !== "object") {
      return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
    }
    const { id, method, params } = req;

    if (method === "notifications/initialized" || method === "initialized") {
      return null;
    }
    if (method === "ping") {
      return { jsonrpc: "2.0", id, result: {} };
    }
    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2025-11-25",
          capabilities: { tools: {} },
          serverInfo: { name: "fraymus-sva-mcp", version: "10.1.1" },
        },
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      const toolDef = TOOLS.find((t) => t.name === toolName);
      if (!toolDef) {
        return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown MCP tool: ${toolName}` } };
      }
      const rawArgs = params?.arguments === undefined ? {} : params.arguments;
      const schemaErr = validateToolArgs(toolDef, rawArgs);
      if (schemaErr) {
        return { jsonrpc: "2.0", id, error: { code: -32602, message: `Invalid params: ${schemaErr}` } };
      }
      try {
        const out = await callTool(toolName, rawArgs);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
            structuredContent: out && typeof out === "object" ? out : { result: out },
          },
        };
      } catch (err) {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: err?.message || "Tool execution failed" }],
            isError: true,
          },
        };
      }
    }
    if (id !== undefined) {
      return { jsonrpc: "2.0", id, result: {} };
    }
    return null;
  }

  return { handleJsonRpc, callTool };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const mcp = createFraymusMcpHandler();
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let lineQueue = Promise.resolve();
  rl.on("line", (line) => {
    lineQueue = lineQueue
      .then(async () => {
        const trimmed = line.trim();
        if (!trimmed) return;
        let req;
        try {
          req = JSON.parse(trimmed);
        } catch {
          return;
        }
        const reply = await mcp.handleJsonRpc(req);
        if (reply) {
          process.stdout.write(`${JSON.stringify(reply)}\n`);
        }
      })
      .catch((err) => {
        process.stderr.write(`[fraymus-mcp] unhandled line error: ${err?.message || err}\n`);
      });
  });
}

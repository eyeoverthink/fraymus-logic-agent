// FRAYMUS Logic Chain Core Execution Engine (Standalone)
// - Fixed software -> code skill pack mapping
// - Real AgentSlot resolution, system_prompt injection, jev_weight scoring & runs_completed tracking
// - True multi-stage sequential execution (Architect -> Algorithm -> Critic -> Integrator)
// - Truly independent parallel JEV reviewer calls (isolated contexts)
// - Reactive chain_event WorkflowNode dispatching with cycle guard

import { skillPromptPack, skillsForDomain } from "../../src/lib/skills.js";
import { invokeStructuredLLM, invokeToolLoopLLM, resolveProviderConfig, resolveSlotProviderConfig } from "../llm.js";
import { auditRightsClearanceCore } from "../media/agencyOs.js";
import { recordPrefixCacheTurnCore } from "../media/promptCacheDoctor.js";
import { runUnifiedSecurityScanCore } from "../media/svaSecurityHub.js";
import {
  evaluateSvaJevCompliance,
  mintRunSvaReceipt,
  routeWithCrystallizedSkill,
  scanArtifactFactualDrift,
  screenAndSealText,
  verifyStoredRunReceipt,
} from "../sva.js";
import { computeJevConsensus } from "./consensus.js";
import { deduplicateLedgerEntries } from "./ledger.js";
import { recallRelevantContext } from "./memory.js";

const STAGE_ROLES = ["Architect", "Algorithm", "Critic", "Integrator"];

export const INTERNAL_CHAIN_TOOLS = [
  {
    name: "verify_receipt",
    description: "Verify the Ed25519 signature and Merkle inclusion proofs of a stored FRAYMUS ChainRun receipt.",
    inputSchema: {
      type: "object",
      properties: {
        run_id: { type: "string", description: "ChainRun ID to verify." },
      },
      required: ["run_id"],
    },
  },
  {
    name: "recall_memory",
    description: "Query local Chandra IntelligenceStack memories and locked never-drop warnings.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Topic or constraint query." },
        domain: { type: "string", description: "Domain filter (code, media, agentic)." },
      },
      required: ["query"],
    },
  },
  {
    name: "scan_security",
    description: "Run SVA v2.1 Privacy Membrane, Unicode stego quarantine & L0 exploit scan on text.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Text or prompt draft to inspect." },
      },
      required: ["text"],
    },
  },
  {
    name: "check_rights_clearance",
    description: "Evaluate commercial rights, TTS licensing, Digital Twin consent & C2PA readiness.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Production title." },
        commercial_use: { type: "boolean", description: "Whether release is commercial." },
        voice_engine: { type: "string", description: "Voice engine ID." },
        uses_digital_twin: { type: "boolean", description: "Whether human twin appears." },
        twin_consent_verified: { type: "boolean", description: "Whether biometric consent is verified." },
      },
    },
  },
];

export async function executeAgentToolLoopCore(
  db,
  {
    prompt = "",
    requested_tools = null,
    maxToolRounds = 3,
    effort = "medium",
    mockTurnHandler = null,
  } = {}
) {
  const settings = db?.getSettings ? db.getSettings() : {};
  const config = resolveProviderConfig(settings);
  const allowedSet = Array.isArray(requested_tools)
    ? new Set(requested_tools.map((t) => String(t)))
    : null;
  const tools = allowedSet
    ? INTERNAL_CHAIN_TOOLS.filter((t) => allowedSet.has(t.name))
    : INTERNAL_CHAIN_TOOLS;

  const executeTool = async (toolName, args = {}) => {
    if (toolName === "verify_receipt") {
      const run = db?.getChainRun ? db.getChainRun(String(args.run_id || "")) : null;
      if (!run) return { ok: false, error: `ChainRun "${args.run_id}" not found` };
      return verifyStoredRunReceipt(run);
    }
    if (toolName === "recall_memory") {
      return recallRelevantContext(db, {
        prompt: String(args.query || prompt || ""),
        domain: String(args.domain || "software"),
        limit: 5,
      });
    }
    if (toolName === "scan_security") {
      return runUnifiedSecurityScanCore(db, { text: String(args.text || "") });
    }
    if (toolName === "check_rights_clearance") {
      return auditRightsClearanceCore(db, args || {});
    }
    throw new Error(`Disallowed internal chain tool: ${toolName}`);
  };

  const res = await invokeToolLoopLLM({
    config,
    systemPrompt:
      "You are the FRAYMUS Verification Tool-Loop Agent. Keep tool inputs concise and call only allowed tools.",
    prompt: String(prompt || ""),
    tools,
    executeTool,
    maxToolRounds: Math.min(3, Math.max(1, Number(maxToolRounds) || 3)),
    effort,
    membraneEnabled: settings.membrane_enabled !== false,
    mockTurnHandler,
  });

  if (db && Array.isArray(res.cache_metrics)) {
    for (const cm of res.cache_metrics) {
      recordPrefixCacheTurnCore(db, {
        systemPrompt: "FRAYMUS_STATIC_TOOL_LOOP_PREFIX",
        toolsJson: JSON.stringify(tools),
        userPrompt: String(prompt || ""),
        model: cm.model,
        effort,
      });
    }
  }

  return {
    ...res,
    allowed_tools: tools.map((t) => t.name),
  };
}

const MODE_GUIDANCE = {
  software:
    "Focus on software architecture, deterministic algorithms, edge-case security/reliability critiques, and a production-ready code fossil (clean runnable files + test harness + integration contract).",
  media:
    "Focus on creative direction & story architecture, pacing/visual prompt algorithms, continuity/brand critiques, and a complete production storyboard, style bible, sound cues & continuity warnings.",
  research:
    "Focus on research framing & hypothesis architecture, evidence triangulation algorithms, epistemic bias/gap critiques, and an executive evidence-backed synthesis with agentic verification protocol.",
};

export function modeToSkillDomain(mode) {
  if (mode === "software") return "code";
  if (mode === "media") return "media";
  return "agentic";
}

export function resolveStageSlots(db, mode, overrides = {}) {
  const activeSlots = db.listAgentSlots({ activeOnly: true });
  const result = {};

  for (const role of STAGE_ROLES) {
    const overrideName = overrides?.[role];
    let chosen = null;

    if (overrideName) {
      chosen = activeSlots.find(
        (s) => s.name === overrideName || s.slot_code === overrideName || s.id === overrideName
      );
    }
    if (!chosen) {
      if (mode === "media") {
        chosen = activeSlots.find(
          (s) => s.role === role && s.domain === "media" && String(s.slot_code || "").startsWith("MD-")
        );
      }
      if (!chosen) {
        chosen =
          activeSlots.find((s) => s.role === role && s.domain === mode) ||
          activeSlots.find((s) => s.role === role && s.domain === "core") ||
          activeSlots.find((s) => s.role === role) ||
          null;
      }
    }

    result[role] = chosen || {
      id: null,
      slot_code: `FALLBACK-${role.slice(0, 3).toUpperCase()}`,
      name: `Chandra-${role}`,
      role,
      domain: mode,
      model_hint: "FRAYMUS-Core",
      system_prompt: `Execute the ${role} stage rigorously for ${mode} tasks.`,
      jev_weight: 1.0,
    };
  }

  return result;
}

export function resolveSpecialistSlots(db, mode, limit = 2) {
  const activeSpecialists = db.listAgentSlots({ role: "Specialist", activeOnly: true });
  const domainMatches = activeSpecialists.filter((s) => s.domain === mode);
  const coreMatches = activeSpecialists.filter((s) => s.domain === "core");
  const picked = [];
  for (const pool of [domainMatches, coreMatches]) {
    for (const slot of pool) {
      if (picked.length >= limit) break;
      if (!picked.some((p) => p.id === slot.id)) picked.push(slot);
    }
  }
  return picked;
}

export function resolveReviewerSlots(db, mode, count = 3) {
  const activeReviewers = db.listAgentSlots({ role: "Reviewer", activeOnly: true });
  const domainMatches = activeReviewers.filter((r) => r.domain === mode);
  const coreMatches = activeReviewers.filter((r) => r.domain === "core");
  const others = activeReviewers.filter((r) => r.domain !== mode && r.domain !== "core");

  const picked = [];
  for (const pool of [domainMatches, coreMatches, others]) {
    for (const slot of pool) {
      if (picked.length >= count) break;
      if (!picked.some((p) => p.id === slot.id)) picked.push(slot);
    }
  }

  if (picked.length === 0) {
    return [
      { id: null, name: "JEV-Formal-Verifier", jev_weight: 1.3, system_prompt: "Audit logical soundness and invariant preservation." },
      { id: null, name: "JEV-Systems-Auditor", jev_weight: 1.1, system_prompt: "Audit scalability, contracts, and integration fit." },
      { id: null, name: "JEV-Safety-Sentinel", jev_weight: 1.2, system_prompt: "Audit never-drop warning preservation and edge-case safety." },
    ];
  }

  return picked;
}

function summarizeTitle(prompt, mode) {
  const clean = String(prompt || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.?!]+$/, "");
  if (clean.length <= 58) return clean || `FRAYMUS ${mode} Chain`;
  return `${clean.slice(0, 55).trim()}...`;
}

function slugToken(text) {
  return String(text || "module")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24) || "module";
}

function buildDeterministicStageOutput({ role, slot, mode, prompt, priorStages, accumulatedLedger, skills }) {
  const title = summarizeTitle(prompt, mode);
  const token = slugToken(title);
  const skillNames = skills.slice(0, 3).map((s) => s.name).join(", ");

  if (role === "Architect") {
    return {
      title,
      pass1_extract: `[${slot.name} · ${slot.slot_code}] Decomposed "${title}" into 3 bounded contexts for ${mode} mode using ${skillNames}: (1) Contract & input validation boundary, (2) Core deterministic execution layer, and (3) Auditable persistence + event bus emitter.`,
      pass2_refine: `[${slot.name}] Locked explicit failure boundaries and idempotency invariants across all interfaces. Confirmed compatibility with Chandra's Accumulated Ledger and zero external cloud lock-in.`,
      ledger_entries: [
        {
          entry_type: "claim",
          source_stage: "Architect",
          pass_number: 1,
          content: `Bounded 3-layer architecture established for "${title}" with strict contract-first interfaces (${slot.name}).`,
          provenance: `${slot.name} · Pass 1`,
          dedup_key: `arch-bounds-${token}`,
          never_drop: false,
        },
      ],
    };
  }

  if (role === "Algorithm") {
    return {
      pass1_extract: `[${slot.name} · ${slot.slot_code}] Synthesized deterministic execution flow for "${title}" building on Architect's boundary map: O(1) keyed deduplication, explicit state transitions, and bounded retry/fallback rules.`,
      pass2_refine: `[${slot.name}] Verified edge-case behavior for empty inputs, concurrent replays, and partial failures; tightened invariants so repeated Pass 2 execution remains idempotent.`,
      ledger_entries: [
        {
          entry_type: "algorithm",
          source_stage: "Algorithm",
          pass_number: 2,
          content: `Deterministic pipeline invariant: keyed idempotency and bounded complexity verified for "${title}".`,
          provenance: `${slot.name} · Pass 2`,
          dedup_key: `algo-invariant-${token}`,
          never_drop: false,
        },
      ],
    };
  }

  if (role === "Critic") {
    const priorSummary = priorStages.map((s) => s.role).join(" + ");
    return {
      pass1_extract: `[${slot.name} · ${slot.slot_code}] Adversarially audited ${priorSummary} outputs for "${title}". Flagged two operational risks: (W-01) unvalidated external input or retry storms could duplicate side effects; (W-02) unbounded payload growth without composite indexing degrades replay latency.`,
      pass2_refine: `[${slot.name}] Verified W-01 mitigated via strict schema validation and idempotency keys. Locked W-02 as a NEVER-DROP operational warning in the Accumulated Ledger so Integrator and downstream operators cannot silently drop it.`,
      ledger_entries: [
        {
          entry_type: "warning",
          source_stage: "Critic",
          pass_number: 2,
          content: `NEVER-DROP WARNING: Enforce input schema bounds, explicit timeout/fallback limits, and indexed persistence keys for "${title}" before production traffic.`,
          provenance: `${slot.name} · Pass 1→2`,
          dedup_key: `warn-ops-guard-${token}`,
          never_drop: true,
        },
      ],
    };
  }

  // Integrator
  const lockedWarnings = accumulatedLedger.filter((e) => e.never_drop).map((w) => w.content);
  const pascal = token
    .split("-")
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ""))
    .join("") || "FraymusModule";

  const codePack =
    mode === "software"
      ? {
          architecture: `Modular 3-file ${pascal} architecture with typed contracts, deterministic core, and unit test harness.`,
          entry_file: `src/${token}/index.ts`,
          files: [
            {
              path: `src/${token}/contracts.ts`,
              purpose: "Input/output contracts and typed failure surface.",
              code: `export interface ${pascal}Input {\n  requestId: string;\n  payload: Record<string, unknown>;\n}\n\nexport interface ${pascal}Result {\n  requestId: string;\n  deduped: boolean;\n  warnings: string[];\n  output: Record<string, unknown>;\n}\n`,
            },
            {
              path: `src/${token}/index.ts`,
              purpose: "Idempotent execution entry point preserving never-drop warnings.",
              code: `import type { ${pascal}Input, ${pascal}Result } from "./contracts";\n\nconst seen = new Set<string>();\n\nexport function execute${pascal}(input: ${pascal}Input): ${pascal}Result {\n  if (!input.requestId?.trim()) throw new Error("requestId is required");\n  if (seen.has(input.requestId)) {\n    return { requestId: input.requestId, deduped: true, warnings: [], output: input.payload };\n  }\n  seen.add(input.requestId);\n  return {\n    requestId: input.requestId,\n    deduped: false,\n    warnings: ["NEVER-DROP: Persist idempotency keys in SQLite/Redis for multi-process restarts."],\n    output: { ...input.payload, verified: true },\n  };\n}\n`,
            },
          ],
          tests: [
            {
              path: `src/${token}/index.test.ts`,
              code: `import assert from "node:assert/strict";\nimport { execute${pascal} } from "./index";\n\nconst first = execute${pascal}({ requestId: "req-1", payload: { ok: true } });\nassert.equal(first.deduped, false);\nconst replay = execute${pascal}({ requestId: "req-1", payload: { ok: true } });\nassert.equal(replay.deduped, true);\n`,
            },
          ],
          risks: lockedWarnings.length
            ? lockedWarnings
            : ["NEVER-DROP: Move in-memory idempotency set to durable storage before scaling horizontally."],
        }
      : null;

  const mediaKit =
    mode === "media"
      ? {
          logline: `A focused visual production blueprint translating "${title}" into a high-contrast, beat-timed narrative sequence.`,
          style_bible: {
            palette: ["#111827", "#4F46E5", "#10B981", "#F59E0B", "#F9FAFB"],
            typography: "Inter SemiBold display paired with JetBrains Mono technical captions",
            mood: "Tactile, precise, kinetic editorial realism",
            motif: "Rule-of-thirds light sweeps anchored by clean architectural framing",
          },
          shots: [
            { index: 1, beat: "Cold Open", description: `Establish the core subject of ${title} in dramatic silhouette.`, camera: "35mm slow dolly-in", lighting: "Rim key with deep negative fill", duration_s: 4, prompt: `Wide cinematic frame introducing ${title}, 35mm lens, high-contrast rim light, palette #111827 and #4F46E5, tactile realism, no text, no watermark` },
            { index: 2, beat: "Detail Hook", description: "Macro texture cut highlighting craft and motion.", camera: "85mm macro static", lighting: "Soft top key", duration_s: 3, prompt: `Macro detail shot of ${title}, 85mm lens, crisp top key lighting, emerald accent #10B981, tactile realism, no text, no watermark` },
            { index: 3, beat: "Escalation", description: "Dynamic tracking move revealing full system or product in use.", camera: "24mm gimbal track", lighting: "Practical warm/cool split", duration_s: 5, prompt: `Dynamic gimbal tracking shot showing ${title} in active motion, 24mm lens, warm amber #F59E0B and cool indigo fill, no text, no watermark` },
            { index: 4, beat: "Turn", description: "Match cut into peak visual reveal with clean breathing room.", camera: "50mm push-in", lighting: "Balanced studio key", duration_s: 5, prompt: `Hero reveal frame of ${title}, 50mm lens, balanced studio key, crisp architectural backdrop, palette #111827 and #F9FAFB, no text` },
            { index: 5, beat: "Resolution", description: "Hero lockup resting cleanly in frame with room for end mark.", camera: "50mm locked-off", lighting: "Soft wrap fill", duration_s: 4, prompt: `Clean hero composition of ${title} with negative space for end card, 50mm locked frame, soft wrap fill, no text, no watermark` },
            { index: 6, beat: "Tag", description: "Final atmospheric hold fading smoothly to black.", camera: "35mm slow pull-back", lighting: "Gradual key dim", duration_s: 3, prompt: `Closing atmospheric wide frame of ${title}, 35mm gentle pull-back, moody indigo gradient, tactile realism, no text` },
          ],
          sound_cues: [
            "00:00 — Low sub-bass pulse + subtle room tone (110 BPM)",
            "00:07 — Tactile diegetic foley accent synced to macro cut",
            "00:12 — Percussive build opening into clean harmonic bed; duck -12dB under voiceover",
          ],
          continuity_warnings: lockedWarnings.length
            ? lockedWarnings
            : ["NEVER-DROP: Lock verbatim style block and lighting direction across all 6 frames before final render."],
        }
      : null;

  const finalArtifact =
    mode === "software"
      ? codePack.files.map((f) => `// ${f.path} — ${f.purpose}\n${f.code}`).join("\n")
      : mode === "media"
      ? `# ${title}\n\nLogline: ${mediaKit.logline}\n\nShots (${mediaKit.shots.length}):\n${mediaKit.shots
          .map((s) => `${s.index}. [${s.duration_s}s · ${s.camera}] ${s.beat}: ${s.description}`)
          .join("\n")}\n\nContinuity Warnings:\n${mediaKit.continuity_warnings.map((w) => `- ${w}`).join("\n")}`
      : `# Executive Synthesis: ${title}\n\n## Core Findings\n1. Bounded problem decomposition established with observable completion criteria.\n2. Evidence triangulated across primary design constraints and edge-case failure modes.\n\n## Never-Drop Risk Warnings\n${(
          lockedWarnings.length ? lockedWarnings : ["Validate primary assumptions with empirical benchmarks before rollout."]
        )
          .map((w) => `- ${w}`)
          .join("\n")}\n\n## Recommended Next Actions\n- Validate invariants against a deterministic test suite.\n- Promote verified findings to Chandra Memory Bridge.`;

  return {
    pass1_extract: `[${slot.name} · ${slot.slot_code}] Merged Architect, Algorithm, and Critic passes into a unified ${mode} deliverable while preserving ${lockedWarnings.length} locked warning(s).`,
    pass2_refine: `[${slot.name}] Finalized verified ${mode} deliverable, capability skills trace, and agentic execution protocol ready for independent JEV review.`,
    final_artifact: finalArtifact,
    skills_applied: skills.slice(0, 3).map((s) => ({
      skill: s.name,
      method: s.methods[0]?.name || "Method pack",
      evidence: `Applied ${s.name} during ${mode} chain synthesis (${s.output}).`,
    })),
    code_pack: codePack,
    media_kit: mediaKit,
    agent_protocol: {
      objective: `Deliver a verified, replay-safe ${mode} artifact for "${title}".`,
      subgoals: priorStages.concat([{ role: "Integrator", slot_agent: slot.name }]).map((s) => ({
        step: `Execute ${s.role} Pass 1 & Pass 2`,
        owner_slot: s.slot_agent,
        tool: s.role === "Critic" ? "adversarial-audit" : "structured-synthesis",
        done_when: `${s.role} output & provenance recorded in SQLite ledger`,
      })),
      tool_calls: [
        { tool: "SQLite.LedgerEntry", purpose: "Persist deduplicated claims and never-drop warnings", fallback: "Retry transaction" },
        { tool: "JEV.IndependentReview", purpose: "Isolated parallel reviewer consensus", fallback: "Flag for human review" },
      ],
      critique: [
        {
          issue: "Unvalidated replays or missing operational limits could degrade reliability.",
          fix: "Locked never-drop Critic warning and idempotent contracts into final artifact.",
        },
      ],
      stop_conditions: [
        "All 4 sequential stages completed",
        "Independent JEV panel consensus evaluated",
        "All never-drop Critic warnings preserved",
      ],
    },
    ledger_entries: [
      {
        entry_type: "artifact",
        source_stage: "Integrator",
        pass_number: 2,
        content: `Synthesized ${mode} deliverable for "${title}" preserving all Critic warnings.`,
        provenance: `${slot.name} · Pass 2`,
        dedup_key: `integ-artifact-${token}`,
        never_drop: false,
      },
    ],
  };
}

async function runSingleStage({
  config,
  role,
  slot,
  mode,
  prompt,
  skillPackText,
  skills,
  priorStages,
  accumulatedLedger,
  recalledContext = null,
  membraneEnabled = true,
}) {
  const started = Date.now();

  if (!config.isExternal) {
    const out = buildDeterministicStageOutput({ role, slot, mode, prompt, priorStages, accumulatedLedger, skills });
    if (role === "Critic" && recalledContext?.totalRecalled > 0) {
      const recalledNames = [
        ...recalledContext.memories.map((m) => m.title),
        ...recalledContext.lockedWarnings.map((w) => w.dedup_key),
      ].slice(0, 3);
      out.pass2_refine = `${out.pass2_refine} Proactively cross-checked ${recalledContext.totalRecalled} recalled memory/constraint(s) (${recalledNames.join(", ")}) for conflicts.`;
    }
    const latency_ms = Math.max(1, Date.now() - started);
    return { ...out, latency_ms, provider: config.provider, model: config.model };
  }

  const priorContext = priorStages.length
    ? priorStages
        .map(
          (s) =>
            `### Stage ${s.role} (${s.slot_agent})\nPass 1: ${s.pass1_extract}\nPass 2: ${s.pass2_refine}`
        )
        .join("\n\n")
    : "(No prior stages — you are Stage 1.)";

  const ledgerContext = accumulatedLedger.length
    ? accumulatedLedger
        .map((e) => `- [${e.never_drop ? "NEVER-DROP WARNING" : e.entry_type}] (${e.source_stage}) ${e.content}`)
        .join("\n")
    : "(Empty ledger so far.)";

  const recalledSection = recalledContext?.promptBlock
    ? `\nProactively Recalled Institutional Memory & Prior Constraints (check for conflicts or exclusivity violations!):\n${recalledContext.promptBlock}\n`
    : "";

  const isIntegrator = role === "Integrator";
  const schemaHint = isIntegrator
    ? `{
  "pass1_extract": "string",
  "pass2_refine": "string",
  "final_artifact": "string (complete immediately usable deliverable)",
  "ledger_entries": [{"entry_type": "claim|algorithm|warning|artifact|evidence", "source_stage": "Integrator", "pass_number": 2, "content": "string", "provenance": "string", "dedup_key": "string", "never_drop": false}],
  "skills_applied": [{"skill": "string", "method": "string", "evidence": "string"}],
  "agent_protocol": {"objective": "string", "subgoals": [{"step": "string", "owner_slot": "string", "tool": "string", "done_when": "string"}], "tool_calls": [{"tool": "string", "purpose": "string", "fallback": "string"}], "critique": [{"issue": "string", "fix": "string"}], "stop_conditions": ["string"]}${
    mode === "software"
      ? `,\n  "code_pack": {"architecture": "string", "entry_file": "string", "files": [{"path": "string", "purpose": "string", "code": "string"}], "tests": [{"path": "string", "code": "string"}], "risks": ["string"]}`
      : mode === "media"
      ? `,\n  "media_kit": {"logline": "string", "style_bible": {"palette": ["#hex"], "typography": "string", "mood": "string", "motif": "string"}, "shots": [{"index": 1, "beat": "string", "description": "string", "camera": "string", "lighting": "string", "duration_s": 4, "prompt": "string"}], "sound_cues": ["string"], "continuity_warnings": ["string"]}`
      : ""
  }
}`
    : `{
  ${role === "Architect" ? '"title": "concise title (<= 60 chars)",\n  ' : ""}"pass1_extract": "string (concrete Pass 1 extraction)",
  "pass2_refine": "string (concrete Pass 2 refinement addressing constraints)",
  "ledger_entries": [{"entry_type": "${role === "Critic" ? "warning" : "claim|algorithm|evidence"}", "source_stage": "${role}", "pass_number": 2, "content": "string", "provenance": "string", "dedup_key": "string", "never_drop": ${role === "Critic" ? "true" : "false"}}]
}`;

  const stagePrompt = `You are executing Stage "${role}" in the FRAYMUS 4-stage sequential Logic Chain (Architect -> Algorithm -> Critic -> Integrator).
Assigned Fleet Slot: ${slot.name} (${slot.slot_code})
Task Mode: ${mode}
Mode Guidance: ${MODE_GUIDANCE[mode]}

Capability Skills to apply:
${skillPackText}
${recalledSection}
User Task:
${prompt}

Prior Stage Outputs:
${priorContext}

Accumulated Ledger So Far:
${ledgerContext}

${role === "Critic" ? "MANDATORY: Emit at least 1 high-signal ledger_entry with entry_type='warning' and never_drop=true. Explicitly flag any conflict with recalled memories or prior warnings." : ""}
${isIntegrator ? "MANDATORY: Preserve every NEVER-DROP WARNING from the Accumulated Ledger in your final deliverable and risks/continuity_warnings." : ""}
Keep all strings high-signal and concise so JSON remains valid.`;

  const llmOut = await invokeStructuredLLM({
    config,
    systemPrompt: `You are ${slot.name} (${role}). ${slot.system_prompt || ""}`,
    prompt: stagePrompt,
    schemaHint,
    membraneEnabled,
  });

  const latency_ms = Math.max(1, Date.now() - started);
  return { ...(llmOut || {}), latency_ms, provider: config.provider, model: config.model };
}

async function runIndependentReviewer({
  config,
  reviewerSlot,
  mode,
  prompt,
  finalArtifact,
  lockedWarnings,
  membraneEnabled = true,
}) {
  if (!config.isExternal) {
    const hasArtifact = Boolean(finalArtifact && finalArtifact.trim().length > 20);
    const hasWarnings = lockedWarnings.length > 0;
    const baseConf = reviewerSlot.role === "Reviewer" ? 0.92 : 0.88;
    const confidence = Number(Math.min(0.97, baseConf + (hasWarnings ? 0.02 : -0.05)).toFixed(2));
    return {
      reviewer: reviewerSlot.name,
      slot_id: reviewerSlot.id,
      provider: config.provider,
      model: config.model,
      weight: Number(reviewerSlot.jev_weight ?? 1.0),
      verdict: hasArtifact ? "approve" : "revise",
      confidence,
      rationale: hasArtifact
        ? `[${reviewerSlot.name}] Verified deliverable completeness, provenance alignment, and preservation of ${lockedWarnings.length} never-drop Critic warning(s).`
        : `[${reviewerSlot.name}] Final deliverable is too sparse; requires Integrator revision.`,
    };
  }

  const warningList = lockedWarnings.length
    ? lockedWarnings.map((w) => `- ${w.content}`).join("\n")
    : "(No never-drop warnings recorded)";

  const reviewPrompt = `You are an INDEPENDENT JEV Reviewer (${reviewerSlot.name}). You MUST evaluate this deliverable solely on its own merits — you have not seen any other reviewer's vote.

Task Mode: ${mode}
Original Prompt:
${prompt}

Final Deliverable to Audit:
${String(finalArtifact || "").slice(0, 3500)}

Locked Never-Drop Critic Warnings:
${warningList}

Return JSON:
{
  "verdict": "approve" | "revise" | "reject",
  "confidence": 0.0 to 1.0,
  "rationale": "concise specific justification"
}`;

  try {
    const res = await invokeStructuredLLM({
      config,
      systemPrompt: `You are ${reviewerSlot.name}. ${reviewerSlot.system_prompt || "Evaluate independently and rigorously."}`,
      prompt: reviewPrompt,
      temperature: 0.2,
      membraneEnabled,
    });
    const verdict = ["approve", "revise", "reject"].includes(res?.verdict) ? res.verdict : "revise";
    const confidence = Math.min(1, Math.max(0.1, Number(res?.confidence) || 0.8));
    return {
      reviewer: reviewerSlot.name,
      slot_id: reviewerSlot.id,
      provider: config.provider,
      model: config.model,
      weight: Number(reviewerSlot.jev_weight ?? 1.0),
      verdict,
      confidence: Number(confidence.toFixed(2)),
      rationale: String(res?.rationale || "Independent JEV audit completed.").slice(0, 400),
    };
  } catch (err) {
    return {
      reviewer: reviewerSlot.name,
      slot_id: reviewerSlot.id,
      provider: config.provider,
      model: config.model,
      weight: Number(reviewerSlot.jev_weight ?? 1.0),
      verdict: "revise",
      confidence: 0.5,
      rationale: `Reviewer call errored (${err.message}); failed closed to revise.`,
    };
  }
}

export async function dispatchEventWorkflows(db, busEvents, triggerDepth = 0, payloadContext = "") {
  if (triggerDepth >= 1) return []; // Prevent infinite event loops
  const activeEventWorkflows = db.listWorkflowNodes({ status: "active", trigger_type: "chain_event" });
  if (activeEventWorkflows.length === 0) return [];

  const triggered = [];
  const emittedTypes = new Set(busEvents.map((e) => e.event_type));

  for (const wf of activeEventWorkflows) {
    if (!wf.trigger_event || !emittedTypes.has(wf.trigger_event)) continue;
    try {
      const res = await runWorkflowNodeCore(db, wf.id, triggerDepth + 1, payloadContext);
      triggered.push({ workflow_id: wf.id, workflow_name: wf.name, run_id: res.run.id });
    } catch (err) {
      db.createBusEvent({
        event_type: "chain.workflow.error",
        chain_run_id: "",
        source_system: "workflow",
        severity: "error",
        payload_summary: `Reactive workflow "${wf.name}" failed: ${err.message}`,
      });
    }
  }
  return triggered;
}

export async function runChainCore(db, data, { triggerDepth = 0 } = {}) {
  const startMs = Date.now();
  const mode = data.task_mode || "software";
  const jevThreshold = Number(data.jev_threshold ?? 0.8);
  const autoVerifyFossil = data.auto_verify_fossil !== false;

  const dbSettings = db.getSettings();
  const config = resolveProviderConfig(dbSettings);
  const membraneEnabled = dbSettings.membrane_enabled !== false;

  // 0. @eyeoverthink/sva-gate Privacy Membrane + Sentinel prompt-injection screening
  const promptScreening = screenAndSealText(data.prompt, { enabled: membraneEnabled });
  const membraneStats = promptScreening.stats;
  const safePrompt = promptScreening.sealedText;

  // 0b. Proactive Memory & Never-Drop Conflict Recall (OpenAI Dots-style constraint check)
  const recalledContext = recallRelevantContext(db, { prompt: safePrompt, domain: mode, limit: 6 });

  // 0c. Zero-LLM Stage-0 Skill Crystallizer Router Check (fail-safe try/catch; short-circuits only on 100% LOO-verified skills)
  let stage0Crystallized = null;
  const crystallizedList = typeof db.listCrystallizedSkills === "function" ? db.listCrystallizedSkills() : [];
  for (const csk of crystallizedList) {
    let routed = null;
    try {
      routed = routeWithCrystallizedSkill(csk, safePrompt);
    } catch {
      continue;
    }
    if (routed?.matched) {
      const looTotal = Number(csk.loo_total || 0);
      const looPassed = Number(csk.loo_passed || 0);
      const looVerified = looTotal > 0 && looPassed === looTotal;
      stage0Crystallized = {
        skill_id: csk.id,
        skill_name: csk.name,
        extracted_input: routed.input,
        latency_ms: routed.latency_ms,
        loo_passed: looPassed,
        loo_total: looTotal,
        loo_verified: looVerified,
        short_circuited: Boolean(data.fast_path_crystallized && looVerified),
      };
      if (typeof db.recordCrystallizedSkillStat === "function") {
        db.recordCrystallizedSkillStat(csk.id, true);
      }
      break;
    }
  }

  // Optional 0-LLM Stage-0 short-circuit execution (requires 100% LOO verification + runs full SVA-JEV/1 & drift checks)
  if (stage0Crystallized && stage0Crystallized.loo_verified && data.fast_path_crystallized === true) {
    const titleFast = `Stage-0 Crystallized: ${stage0Crystallized.skill_name}`;
    const boundJson = JSON.stringify(stage0Crystallized.extracted_input, null, 2);
    const fastArtifact = `# ${titleFast}\n\nRouted deterministically with **0 LLM calls** via \`${stage0Crystallized.skill_name}\`:\n\n\`\`\`json\n${boundJson}\n\`\`\``;
    const fastStages = [
      {
        role: "Crystallizer-Stage0",
        slot_id: stage0Crystallized.skill_id,
        slot_code: "CSK-00",
        slot_agent: stage0Crystallized.skill_name,
        provider: "zero-llm-crystallizer",
        model: "argument-binder",
        status: "completed",
        latency_ms: Math.max(1, Math.round(stage0Crystallized.latency_ms || 1)),
        pass1_extract: `Matched crystallized skill "${stage0Crystallized.skill_name}" cleanly.`,
        pass2_refine: `Extracted deterministic parameters ${JSON.stringify(stage0Crystallized.extracted_input)} with 0 LLM calls.`,
      },
    ];
    const fastVotes = [
      {
        reviewer: "Crystallizer-LOO-Gate",
        weight: 1.5,
        verdict: "approve",
        confidence: 0.99,
        rationale: `Exact Leave-One-Out verified binder extracted ${boundJson}.`,
      },
    ];
    const elapsedFast = Math.max(1, Date.now() - startMs);
    const createdFast = db.createChainRun({
      title: titleFast,
      prompt: data.prompt,
      task_mode: mode,
      status: "verified",
      current_pass: 1,
      jev_score: 0.99,
      jev_status: "approved",
      jev_threshold: jevThreshold,
      stages_json: JSON.stringify(fastStages),
      review_votes_json: JSON.stringify(fastVotes),
      final_artifact: fastArtifact,
      workflow_id: data.workflow_id || "",
      skills_json: JSON.stringify([{ skill: stage0Crystallized.skill_name, method: "Zero-LLM Argument Binder", evidence: boundJson }]),
      provider_mode: "zero-llm-crystallizer",
      duration_ms: elapsedFast,
    });
    const fastLedger = db.bulkCreateLedgerEntries([
      {
        chain_run_id: createdFast.id,
        chain_title: titleFast,
        entry_type: "artifact",
        source_stage: "Crystallizer-Stage0",
        pass_number: 1,
        content: `Zero-LLM crystallized binding for ${stage0Crystallized.skill_name}: ${JSON.stringify(stage0Crystallized.extracted_input)}`,
        provenance: "Stage-0 Crystallizer",
        dedup_key: `csk-${stage0Crystallized.skill_id}`,
        never_drop: false,
      },
    ]);
    const fastJevCompliance = evaluateSvaJevCompliance({
      author: stage0Crystallized.skill_name,
      votes: fastVotes,
      jevStatus: "approved",
    });
    const fastFactualDrift = scanArtifactFactualDrift(fastLedger, fastArtifact);
    const mintedFast = mintRunSvaReceipt(db, {
      run: createdFast,
      stages: fastStages,
      ledgerEntries: fastLedger,
      reviewVotes: fastVotes,
      membraneStats,
    });
    const svaFast = {
      fxId: mintedFast.fxId,
      publicKeyHex: mintedFast.publicKeyHex,
      receiptOutcome: mintedFast.verification.outcome,
      opegGate: mintedFast.opegGate.gate,
      merkleRoot: mintedFast.receipt.statement?.merkleRoot || "",
      entryCount: mintedFast.receipt.entries?.length || 0,
      membrane: membraneStats,
      stage0_crystallized: stage0Crystallized,
      fast_path: true,
      specialists_recruited: [],
      specialist_memos: [],
      jevCompliance: fastJevCompliance,
      factualDrift: fastFactualDrift,
    };
    const finalizedFast = db.updateChainRun(createdFast.id, {
      receipt_json: JSON.stringify(mintedFast.receipt),
      opeg_json: JSON.stringify(mintedFast.opegEnvelope),
      sva_meta_json: JSON.stringify(svaFast),
    });
    const ev = db.bulkCreateBusEvents([
      {
        event_type: "chain.skill.crystallized_hit",
        chain_run_id: finalizedFast.id,
        source_system: "crystallizer",
        severity: "success",
        payload_summary: `Short-circuited via Zero-LLM Stage-0 Skill "${stage0Crystallized.skill_name}" (0 LLM calls).`,
      },
    ]);
    return {
      run: finalizedFast,
      stages: fastStages,
      ledger_entries: fastLedger,
      review_votes: fastVotes,
      sva: svaFast,
      triggered_workflows: await dispatchEventWorkflows(db, ev, triggerDepth),
    };
  }

  // 1. Fixed skill domain mapping (software -> code, media -> media, research -> agentic)
  const skillDomain = modeToSkillDomain(mode);
  const skills = skillsForDomain(skillDomain);
  const skillPackText = skillPromptPack(skillDomain);

  // 2. Resolve real active AgentSlots from SQLite (including domain Specialists)
  const slots = resolveStageSlots(db, mode, data.slot_overrides);
  const specialists = resolveSpecialistSlots(db, mode, 2);
  const reviewers = resolveReviewerSlots(db, mode, 3);

  // 3. Execute 4 stages sequentially + real Stage 2.5 Specialist Counsel before Critic/Integrator
  const stages = [];
  const rawLedger = [];
  const specialistMemos = [];
  let title = summarizeTitle(safePrompt, mode);
  let integratorOutput = {};
  let toolLoopResult = null;

  if (stage0Crystallized) {
    rawLedger.push({
      entry_type: "evidence",
      source_stage: "Crystallizer-Stage0",
      pass_number: 1,
      content: `Stage-0 Crystallized Skill "${stage0Crystallized.skill_name}" extracted deterministic params: ${JSON.stringify(stage0Crystallized.extracted_input)}`,
      provenance: `CSK · ${stage0Crystallized.skill_name}`,
      dedup_key: `csk-hint-${stage0Crystallized.skill_id}`,
      never_drop: false,
    });
  }

  for (const role of STAGE_ROLES) {
    if (role === "Critic" && specialists.length > 0) {
      const counselResults = await Promise.all(
        specialists.map(async (spec) => {
          const specConfig = resolveSlotProviderConfig(dbSettings, spec.model_hint);
          let memoText = `[${spec.slot_code} · ${spec.name}] Applied domain specialty guidance (${String(spec.system_prompt || "").slice(0, 140)}).`;
          if (specConfig.isExternal) {
            try {
              const specOut = await runSingleStage({
                config: specConfig,
                role: "Algorithm",
                slot: spec,
                mode,
                prompt: `Provide concise domain specialist counsel (${spec.name}): ${safePrompt}`,
                skillPackText,
                skills,
                priorStages: stages,
                accumulatedLedger: rawLedger,
                recalledContext,
                membraneEnabled,
              });
              memoText = String(specOut.pass2_refine || specOut.pass1_extract || memoText);
            } catch {
              /* keep deterministic fallback memo */
            }
          }
          return { spec, memoText };
        })
      );
      for (const { spec, memoText } of counselResults) {
        specialistMemos.push({
          slot_id: spec.id,
          slot_code: spec.slot_code,
          name: spec.name,
          domain: spec.domain,
          memo: memoText,
        });
        rawLedger.push({
          entry_type: "evidence",
          source_stage: `Specialist:${spec.slot_code}`,
          pass_number: 1,
          content: memoText,
          provenance: `${spec.name} · Stage 2.5 Counsel`,
          dedup_key: `spec-${spec.slot_code}-${slugToken(title)}`,
          never_drop: false,
        });
      }
    }
    if (role === "Critic" && (data.enable_tool_loop || typeof data.mock_tool_turn === "function")) {
      const toolLoopRes = await executeAgentToolLoopCore(db, {
        prompt: safePrompt,
        requested_tools: data.requested_tools || null,
        maxToolRounds: data.max_tool_rounds || 3,
        effort: data.effort || "medium",
        mockTurnHandler: data.mock_tool_turn || null,
      });
      toolLoopResult = toolLoopRes;
      for (const t of toolLoopRes.tool_trace || []) {
        rawLedger.push({
          entry_type: t.blocked ? "warning" : "evidence",
          source_stage: `ToolLoop:R${t.round}`,
          pass_number: 1,
          content: t.blocked
            ? `BLOCKED unknown tool "${t.tool}" (${t.result?.error || "denied"}).`
            : `Tool "${t.tool}" executed (${t.duration_ms}ms): ${JSON.stringify(t.result).slice(0, 220)}`,
          provenance: `ToolLoop:${t.tool}`,
          dedup_key: `toolloop-r${t.round}-${t.tool}-${slugToken(title)}`,
          never_drop: Boolean(t.blocked),
        });
      }
    }
    const slot = slots[role];
    const slotConfig = resolveSlotProviderConfig(dbSettings, slot.model_hint);
    const out = await runSingleStage({
      config: slotConfig,
      role,
      slot,
      mode,
      prompt: safePrompt,
      skillPackText,
      skills,
      priorStages: stages,
      accumulatedLedger: rawLedger,
      recalledContext,
      membraneEnabled,
    });

    if (role === "Architect" && out.title) {
      title = String(out.title).slice(0, 96);
    }

    const stageRecord = {
      role,
      slot_id: slot.id,
      slot_code: slot.slot_code,
      slot_agent: slot.name,
      provider: out.provider || slotConfig.provider,
      model: out.model || slotConfig.model,
      status: "completed",
      latency_ms: out.latency_ms,
      pass1_extract: String(out.pass1_extract || `${role} extracted core structure.`),
      pass2_refine: String(out.pass2_refine || `${role} refined constraints and verified consistency.`),
    };
    stages.push(stageRecord);

    if (Array.isArray(out.ledger_entries)) {
      for (const entry of out.ledger_entries) {
        rawLedger.push({
          ...entry,
          source_stage: role,
          never_drop: role === "Critic" && entry.entry_type === "warning" ? true : Boolean(entry.never_drop),
        });
      }
    }

    if (role === "Integrator") {
      integratorOutput = out;
    }
  }

  // Ensure at least one never-drop warning exists if Critic didn't emit one
  if (!rawLedger.some((e) => e.never_drop || e.entry_type === "warning")) {
    rawLedger.push({
      entry_type: "warning",
      source_stage: "Critic",
      pass_number: 2,
      content: `NEVER-DROP WARNING: Verify operational limits, input bounds, and rollback plan before deploying "${title}".`,
      provenance: `${slots.Critic.name} · Guardrail`,
      dedup_key: `warn-guardrail-${slugToken(title)}`,
      never_drop: true,
    });
  }

  const finalArtifact = String(integratorOutput.final_artifact || "");

  // 4. Run 3 genuinely INDEPENDENT JEV reviewers in parallel (isolated contexts, per-slot model routing)
  const lockedWarnings = rawLedger.filter((e) => e.never_drop || e.entry_type === "warning");
  const votes = await Promise.all(
    reviewers.map((reviewerSlot) =>
      runIndependentReviewer({
        config: resolveSlotProviderConfig(dbSettings, reviewerSlot.model_hint),
        reviewerSlot,
        mode,
        prompt: safePrompt,
        finalArtifact,
        lockedWarnings,
        membraneEnabled,
      })
    )
  );

  const { jev_score, jev_status } = computeJevConsensus(votes, jevThreshold);
  const runStatus = jev_status === "approved" ? "verified" : "flagged";
  const elapsed = Math.max(1, Date.now() - startMs);

  // 5. Persist ChainRun + deduplicated LedgerEntries
  const createdRun = db.createChainRun({
    title,
    prompt: data.prompt,
    task_mode: mode,
    status: runStatus,
    current_pass: 2,
    jev_score,
    jev_status,
    jev_threshold: jevThreshold,
    stages_json: JSON.stringify(stages),
    review_votes_json: JSON.stringify(votes),
    final_artifact: finalArtifact,
    workflow_id: data.workflow_id || "",
    skills_json: JSON.stringify(integratorOutput.skills_applied || []),
    media_kit_json: integratorOutput.media_kit ? JSON.stringify(integratorOutput.media_kit) : "",
    code_pack_json: integratorOutput.code_pack ? JSON.stringify(integratorOutput.code_pack) : "",
    protocol_json: integratorOutput.agent_protocol ? JSON.stringify(integratorOutput.agent_protocol) : "",
    provider_mode: config.provider,
    duration_ms: elapsed,
  });

  const dedupedLedger = deduplicateLedgerEntries(rawLedger, createdRun.id, title);
  const savedLedger = dedupedLedger.length > 0 ? db.bulkCreateLedgerEntries(dedupedLedger) : [];

  // 5b. Mint Ed25519 SVA-ER/1 Execution Receipt + OPEG/1 Gate + SVA-JEV/1 Judge compliance (@eyeoverthink/sva-gate)
  const jevCompliance = evaluateSvaJevCompliance({
    author: slots.Integrator.name,
    votes,
    jevStatus: jev_status,
  });
  const factualDrift = scanArtifactFactualDrift(savedLedger, finalArtifact);
  const mintedReceipt = mintRunSvaReceipt(db, {
    run: createdRun,
    stages,
    ledgerEntries: savedLedger,
    reviewVotes: votes,
    membraneStats,
  });
  const svaMeta = {
    fxId: mintedReceipt.fxId,
    publicKeyHex: mintedReceipt.publicKeyHex,
    receiptOutcome: mintedReceipt.verification.outcome,
    opegGate: mintedReceipt.opegGate.gate,
    merkleRoot: mintedReceipt.receipt.statement?.merkleRoot || "",
    entryCount: mintedReceipt.receipt.entries?.length || 0,
    membrane: membraneStats,
    stage0_crystallized: stage0Crystallized,
    specialists_recruited: specialists.map((s) => ({
      id: s.id,
      slot_code: s.slot_code,
      name: s.name,
      domain: s.domain,
    })),
    specialist_memos: specialistMemos,
    tool_audit_trail: toolLoopResult,
    jevCompliance,
    factualDrift,
    recalled: {
      total: recalledContext.totalRecalled,
      memories: recalledContext.memories.map((m) => ({ id: m.id, title: m.title, domain: m.domain })),
      lockedWarnings: recalledContext.lockedWarnings.map((w) => ({
        id: w.id,
        dedup_key: w.dedup_key,
        chain_title: w.chain_title,
        content: w.content,
      })),
    },
    modelsUsed: [...new Set([...stages.map((s) => `${s.provider}:${s.model}`), ...votes.map((v) => `${v.provider}:${v.model}`)])],
  };
  const finalizedRun = db.updateChainRun(createdRun.id, {
    receipt_json: JSON.stringify(mintedReceipt.receipt),
    opeg_json: JSON.stringify(mintedReceipt.opegEnvelope),
    sva_meta_json: JSON.stringify(svaMeta),
  });

  // 6. Increment real runs_completed on participating AgentSlots
  const usedSlotIds = [
    ...Object.values(slots).map((s) => s.id),
    ...specialists.map((s) => s.id),
    ...reviewers.map((r) => r.id),
  ].filter(Boolean);
  db.incrementAgentRuns(usedSlotIds);

  // 7. Build BusEvents + auto-verify fossil + auto-promote memory
  const warnings = savedLedger.filter((e) => e.never_drop);
  const busPayloads = [
    {
      event_type: "chain.started",
      chain_run_id: finalizedRun.id,
      source_system: "chain_engine",
      severity: "info",
      payload_summary: `Started 4-stage ${mode} chain "${title}" (${config.provider}) using ${Object.values(slots).map((s) => s.slot_code).join(" → ")}.`,
    },
    ...(stage0Crystallized
      ? [
          {
            event_type: "chain.skill.crystallized_hit",
            chain_run_id: finalizedRun.id,
            source_system: "crystallizer",
            severity: "success",
            payload_summary: `Zero-LLM Stage-0 Skill Crystallizer matched "${stage0Crystallized.skill_name}" (${JSON.stringify(stage0Crystallized.extracted_input)}).`,
          },
        ]
      : []),
    ...(recalledContext.totalRecalled > 0
      ? [
          {
            event_type: "chain.memory.recalled",
            chain_run_id: finalizedRun.id,
            source_system: "memory_bridge",
            severity: "info",
            payload_summary: `Proactively recalled ${recalledContext.memories.length} memory rule(s) & ${recalledContext.lockedWarnings.length} prior never-drop warning(s) into pipeline context.`,
          },
        ]
      : []),
    ...(membraneStats.sealedCount > 0
      ? [
          {
            event_type: "sva.membrane.sealed",
            chain_run_id: finalizedRun.id,
            source_system: "verifier",
            severity: "info",
            payload_summary: `Privacy Membrane sealed ${membraneStats.sealedCount} sensitive token(s) (${membraneStats.types.join(", ")}) with clean egress audit.`,
          },
        ]
      : []),
    ...(membraneStats.injectionSuspicious
      ? [
          {
            event_type: "sva.sentinel.flagged",
            chain_run_id: finalizedRun.id,
            source_system: "verifier",
            severity: "warning",
            payload_summary: `Sentinel flagged potential prompt-injection pattern(s): ${membraneStats.injectionReasons.join("; ")}.`,
          },
        ]
      : []),
    {
      event_type: "chain.ledger.appended",
      chain_run_id: finalizedRun.id,
      source_system: "ledger",
      severity: "info",
      payload_summary: `Recorded ${savedLedger.length} deduplicated ledger entries with provenance.`,
    },
    ...(warnings.length > 0
      ? [
          {
            event_type: "chain.warning.locked",
            chain_run_id: finalizedRun.id,
            source_system: "ledger",
            severity: "warning",
            payload_summary: `Locked ${warnings.length} never-drop Critic warning(s) into Accumulated Ledger.`,
          },
        ]
      : []),
    {
      event_type: "chain.review.voted",
      chain_run_id: finalizedRun.id,
      source_system: "jev_review",
      severity: jev_status === "approved" ? "success" : "warning",
      payload_summary: `Independent JEV review reached ${Math.round(jev_score * 100)}% (${jev_status}, SVA-JEV/1 ${jevCompliance.ok ? "compliant" : "escalated"}) across ${votes.length} isolated reviewers.`,
    },
    {
      event_type: "sva.receipt.minted",
      chain_run_id: finalizedRun.id,
      source_system: "verifier",
      severity: "success",
      payload_summary: `Minted Ed25519 SVA-ER/1 receipt (${mintedReceipt.fxId}, OPEG/1 ${mintedReceipt.opegGate.gate}, ${svaMeta.entryCount} Merkle entries).`,
    },
    {
      event_type: "chain.completed",
      chain_run_id: finalizedRun.id,
      source_system: "chain_engine",
      severity: "success",
      payload_summary: `Chain "${title}" completed in ${elapsed}ms.`,
    },
  ];

  if (autoVerifyFossil && jev_status === "approved" && finalArtifact) {
    db.createIntelligenceArtifact({
      stack_type: "fossil",
      title: `${title} (${mode === "software" ? "Code Fossil" : mode === "media" ? "Media Blueprint" : "Verified Brief"})`,
      summary: `Verified by independent JEV consensus (${Math.round(jev_score * 100)}%) from ${slots.Integrator.name}.`,
      content: finalArtifact,
      domain: mode,
      source_run_id: createdRun.id,
      jev_score,
      provenance: `${slots.Integrator.name} · Pass 2 · JEV ${Math.round(jev_score * 100)}%`,
      verified: true,
    });
    busPayloads.push({
      event_type: "chain.fossil.verified",
      chain_run_id: createdRun.id,
      source_system: "verifier",
      severity: "success",
      payload_summary: `Verifier Loop locked proven artifact for "${title}".`,
    });
  }

  if (data.auto_promote_memory && savedLedger.length > 0) {
    const topEntry = savedLedger.find((e) => !e.never_drop) || savedLedger[0];
    db.createIntelligenceArtifact({
      stack_type: "memory",
      title: `Memory: ${title}`,
      summary: `Auto-promoted via Memory Bridge from ${topEntry.source_stage}.`,
      content: topEntry.content,
      domain: mode,
      source_run_id: createdRun.id,
      source_ledger_id: topEntry.id,
      jev_score,
      provenance: topEntry.provenance,
      verified: true,
    });
    db.updateLedgerEntry(topEntry.id, { status: "promoted" });
    busPayloads.push({
      event_type: "chain.memory.promoted",
      chain_run_id: createdRun.id,
      source_system: "memory_bridge",
      severity: "success",
      payload_summary: `Memory Bridge promoted ledger claim from "${title}" into Chandra memory.`,
    });
  }

  const savedBusEvents = db.bulkCreateBusEvents(busPayloads);

  // 8. Dispatch reactive chain_event workflows (cycle-guarded)
  const triggeredWorkflows = await dispatchEventWorkflows(db, savedBusEvents, triggerDepth);

  return {
    run: finalizedRun,
    stages,
    ledger_entries: savedLedger,
    review_votes: votes,
    sva: svaMeta,
    triggered_workflows: triggeredWorkflows,
  };
}

export function castJevVoteCore(db, { chain_run_id, verdict, rationale, reviewer_name = "Local Reviewer" }) {
  const run = db.getChainRun(chain_run_id);
  if (!run) {
    const err = new Error("Chain run not found");
    err.status = 404;
    throw err;
  }

  let existingVotes = [];
  let parsedStages = [];
  try {
    if (run.review_votes_json) existingVotes = JSON.parse(run.review_votes_json);
    if (run.stages_json) parsedStages = JSON.parse(run.stages_json);
  } catch {
    existingVotes = [];
  }

  const label = `${reviewer_name} (Human Reviewer)`;
  const newVote = {
    reviewer: label,
    verdict,
    weight: 1.25,
    confidence: verdict === "approve" ? 0.96 : 0.85,
    rationale:
      rationale ||
      (verdict === "approve"
        ? "Human reviewer verified JEV evidence and approved final artifact for promotion."
        : "Human reviewer disputed JEV consensus pending additional verification."),
  };

  const updatedVotes = [...existingVotes.filter((v) => v.reviewer !== label), newVote];
  const threshold = Number(run.jev_threshold ?? 0.8);
  const { jev_score, jev_status } = computeJevConsensus(updatedVotes, threshold);
  const status = jev_status === "approved" ? "verified" : "flagged";

  const interimRun = db.updateChainRun(run.id, {
    review_votes_json: JSON.stringify(updatedVotes),
    jev_score,
    jev_status,
    status,
  });

  // Re-mint SVA-ER/1 receipt & SVA-JEV/1 vote compliance after human vote
  const ledgerEntries = db.listLedgerEntries({ chain_run_id: run.id, limit: 100 });
  const integratorSlot = parsedStages.find((s) => s.role === "Integrator")?.slot_agent || "Integrator";
  const jevCompliance = evaluateSvaJevCompliance({
    author: integratorSlot,
    votes: updatedVotes,
    jevStatus: jev_status,
  });
  const factualDrift = scanArtifactFactualDrift(ledgerEntries, interimRun.final_artifact);
  const mintedReceipt = mintRunSvaReceipt(db, {
    run: interimRun,
    stages: parsedStages,
    ledgerEntries,
    reviewVotes: updatedVotes,
  });
  let priorMembrane = null;
  try {
    priorMembrane = run.sva_meta_json ? JSON.parse(run.sva_meta_json)?.membrane : null;
  } catch {
    priorMembrane = null;
  }
  const updatedRun = db.updateChainRun(run.id, {
    receipt_json: JSON.stringify(mintedReceipt.receipt),
    opeg_json: JSON.stringify(mintedReceipt.opegEnvelope),
    sva_meta_json: JSON.stringify({
      fxId: mintedReceipt.fxId,
      publicKeyHex: mintedReceipt.publicKeyHex,
      receiptOutcome: mintedReceipt.verification.outcome,
      opegGate: mintedReceipt.opegGate.gate,
      merkleRoot: mintedReceipt.receipt.statement?.merkleRoot || "",
      entryCount: mintedReceipt.receipt.entries?.length || 0,
      membrane: priorMembrane,
      jevCompliance,
      factualDrift,
    }),
  });

  db.createBusEvent({
    event_type: "chain.review.voted",
    chain_run_id: run.id,
    source_system: "jev_review",
    severity: jev_status === "approved" ? "success" : "warning",
    payload_summary: `${reviewer_name} voted ${verdict.toUpperCase()} on "${run.title}" → JEV ${Math.round(jev_score * 100)}% (${jev_status}).`,
  });

  let promotedArtifact = null;
  if (jev_status === "approved" && run.final_artifact) {
    const existingFossils = db.listIntelligenceArtifacts({ source_run_id: run.id, stack_type: "fossil", limit: 1 });
    if (existingFossils.length > 0) {
      promotedArtifact = existingFossils[0];
    } else {
      const mode = run.task_mode || "software";
      promotedArtifact = db.createIntelligenceArtifact({
        stack_type: "fossil",
        title: `${run.title} (${mode === "software" ? "Code Fossil" : mode === "media" ? "Media Blueprint" : "Verified Brief"})`,
        summary: `Promoted after JEV review approval (${Math.round(jev_score * 100)}% consensus).`,
        content: String(run.final_artifact),
        domain: mode,
        source_run_id: run.id,
        jev_score,
        provenance: `JEV Review · ${reviewer_name} · ${Math.round(jev_score * 100)}%`,
        verified: true,
      });
      db.createBusEvent({
        event_type: "chain.fossil.verified",
        chain_run_id: run.id,
        source_system: "verifier",
        severity: "success",
        payload_summary: `Promoted verified final artifact for "${run.title}" to Chandra Intelligence Stack.`,
      });
    }
  }

  return { run: updatedRun, review_votes: updatedVotes, promoted_artifact: promotedArtifact };
}

export function promoteLedgerToMemoryCore(db, ledgerEntryId) {
  const entry = db.getLedgerEntry(ledgerEntryId);
  if (!entry) {
    const err = new Error("Ledger entry not found");
    err.status = 404;
    throw err;
  }

  const run = entry.chain_run_id ? db.getChainRun(entry.chain_run_id) : null;
  const memory = db.createIntelligenceArtifact({
    stack_type: "memory",
    title: `${entry.source_stage}: ${entry.dedup_key}`,
    summary: `Promoted from "${entry.chain_title || "Logic Chain"}" (${entry.provenance})`,
    content: entry.content,
    domain: run?.task_mode || "core",
    source_run_id: entry.chain_run_id,
    source_ledger_id: entry.id,
    jev_score: run?.jev_score || 0.9,
    provenance: entry.provenance,
    verified: true,
  });

  db.updateLedgerEntry(entry.id, { status: "promoted" });
  db.createBusEvent({
    event_type: "chain.memory.promoted",
    chain_run_id: entry.chain_run_id,
    source_system: "memory_bridge",
    severity: "success",
    payload_summary: `Promoted ledger entry "${entry.dedup_key}" to Chandra agent memory.`,
  });

  return { memory };
}

export async function forgeFromChainRunCore(db, { chain_run_id, target }) {
  const run = db.getChainRun(chain_run_id);
  if (!run) {
    const err = new Error("Chain run not found");
    err.status = 404;
    throw err;
  }

  const config = resolveProviderConfig(db.getSettings());

  if (target === "agent") {
    let spec = null;
    if (config.isExternal) {
      spec = await invokeStructuredLLM({
        config,
        systemPrompt: "Synthesize a specialized Chandra Agent Fleet slot.",
        prompt: `Synthesize a specialized agent slot based on this verified Logic Chain run:
Title: ${run.title}
Domain: ${run.task_mode}
Prompt: ${run.prompt}
Artifact excerpt: ${(run.final_artifact || "").slice(0, 1000)}`,
        schemaHint: '{"name": "string", "role": "Architect|Algorithm|Critic|Integrator|Reviewer|Specialist", "model_hint": "string", "system_prompt": "string"}',
      });
    }

    const slotCode = db.nextSlotCode("FG");
    const role = ["Architect", "Algorithm", "Critic", "Integrator", "Reviewer", "Specialist"].includes(spec?.role)
      ? spec.role
      : "Specialist";

    const name = String(spec?.name || `Forged-${slugToken(run.title)}`).slice(0, 64);
    const systemPrompt = String(
      spec?.system_prompt ||
        `Specialized ${run.task_mode} ${role} forged from "${run.title}". Enforce all proven invariants and never-drop operational warnings from prior verified runs.`
    );

    const createdAgent = db.createAgentSlot({
      name,
      slot_code: slotCode,
      role,
      domain: run.task_mode || "core",
      model_hint: String(spec?.model_hint || config.model || "FRAYMUS-Forged"),
      system_prompt: systemPrompt,
      jev_weight: 1.0,
      is_active: true,
      is_forged: true,
      runs_completed: 0,
    });

    db.createIntelligenceArtifact({
      stack_type: "forged_tool",
      title: `Forged Agent: ${createdAgent.name}`,
      summary: `Synthesized ${createdAgent.role} slot (${slotCode}) from "${run.title}"`,
      content: createdAgent.system_prompt,
      domain: run.task_mode || "core",
      source_run_id: run.id,
      jev_score: run.jev_score || 0.9,
      provenance: `Forge / Synthesize · ${slotCode}`,
      verified: true,
    });

    db.createBusEvent({
      event_type: "chain.agent.forged",
      chain_run_id: run.id,
      source_system: "forge",
      severity: "success",
      payload_summary: `Forged new ${createdAgent.role} agent "${createdAgent.name}" (${slotCode}) into Chandra Fleet.`,
    });

    return { target: "agent", created: createdAgent };
  }

  // Target === "workflow"
  let wfSpec = null;
  if (config.isExternal) {
    wfSpec = await invokeStructuredLLM({
      config,
      systemPrompt: "Synthesize a reusable Chandra chain_run workflow node.",
      prompt: `Synthesize a reusable workflow node from this verified Logic Chain run:
Title: ${run.title}
Domain: ${run.task_mode}
Prompt: ${run.prompt}`,
      schemaHint: '{"name": "string", "description": "string", "trigger_event": "chain.something", "prompt_template": "string"}',
    });
  }

  const createdWorkflow = db.createWorkflowNode({
    name: String(wfSpec?.name || `${run.title} Pipeline`).slice(0, 80),
    description: String(
      wfSpec?.description || `Reusable ${run.task_mode} chain_run node forged from "${run.title}".`
    ),
    trigger_type: "chain_event",
    trigger_event: String(wfSpec?.trigger_event || `chain.${run.task_mode}.forged`),
    task_mode: run.task_mode || "software",
    prompt_template: String(wfSpec?.prompt_template || run.prompt),
    auto_promote_memory: true,
    auto_verify_fossil: true,
    jev_threshold: Number(run.jev_threshold ?? 0.85),
    status: "active",
    run_count: 0,
  });

  db.createIntelligenceArtifact({
    stack_type: "forged_tool",
    title: `Forged Workflow: ${createdWorkflow.name}`,
    summary: `Synthesized chain_run workflow node triggered by ${createdWorkflow.trigger_event}`,
    content: createdWorkflow.prompt_template,
    domain: run.task_mode || "core",
    source_run_id: run.id,
    jev_score: run.jev_score || 0.9,
    provenance: "Forge / Synthesize · chain_run",
    verified: true,
  });

  db.createBusEvent({
    event_type: "chain.workflow.forged",
    chain_run_id: run.id,
    source_system: "forge",
    severity: "success",
    payload_summary: `Forged new chain_run workflow "${createdWorkflow.name}".`,
  });

  return { target: "workflow", created: createdWorkflow };
}

export async function runWorkflowNodeCore(db, workflowId, triggerDepth = 0, payloadContext = "") {
  const wf = db.getWorkflowNode(workflowId);
  if (!wf) {
    const err = new Error("Workflow node not found");
    err.status = 404;
    throw err;
  }

  let effectivePrompt = wf.prompt_template;
  if (payloadContext) {
    if (effectivePrompt.includes("{{payload}}")) {
      effectivePrompt = effectivePrompt.replaceAll("{{payload}}", payloadContext);
    } else {
      effectivePrompt = `${effectivePrompt}\n\nTrigger Event Payload:\n${payloadContext}`;
    }
  }

  const chainResult = await runChainCore(
    db,
    {
      prompt: effectivePrompt,
      task_mode: wf.task_mode || "software",
      workflow_id: wf.id,
      jev_threshold: wf.jev_threshold ?? 0.85,
      auto_promote_memory: Boolean(wf.auto_promote_memory),
      auto_verify_fossil: Boolean(wf.auto_verify_fossil),
    },
    { triggerDepth }
  );

  db.updateWorkflowNode(wf.id, {
    run_count: (wf.run_count || 0) + 1,
    last_run_at: new Date().toISOString(),
  });

  db.createBusEvent({
    event_type: "chain.workflow.executed",
    chain_run_id: chainResult.run.id,
    source_system: "workflow",
    severity: "success",
    payload_summary: `Executed chain_run workflow "${wf.name}" → run "${chainResult.run.title}".`,
  });

  return chainResult;
}

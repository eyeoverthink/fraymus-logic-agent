// Sample data used for initial studio preview before live runs are loaded from database.

export const TASK_MODES = [
  {
    id: "software",
    label: "Software & Code Synthesis",
    shortLabel: "Software & Code",
    placeholder:
      "Design a deterministic rate-limiter with sliding window logs, Redis fallback, and zero-drop audit trails...",
    deliverable: "Proven code fossil + architectural spec",
  },
  {
    id: "media",
    label: "Media Creation",
    shortLabel: "Media Creation",
    placeholder:
      "Architect a 60-second launch film storyboard with shot list, visual style bible, sound cues, and pacing critique...",
    deliverable: "Production blueprint + shot ledger",
  },
  {
    id: "research",
    label: "Agentic Work & Research",
    shortLabel: "Research & Agentic",
    placeholder:
      "Synthesize an executive technical brief comparing multi-agent consensus protocols with risk warnings and verification rubric...",
    deliverable: "Evidence-backed synthesis + JEV verdict",
  },
];

export const SAMPLE_CHAIN_RUN = {
  id: "sample-run-1",
  title: "Deterministic Event-Sourced Agent Bus",
  task_mode: "software",
  prompt:
    "Design an event-sourced agent live bus with guaranteed ordering, idempotent chain.* replay, and automatic memory promotion.",
  status: "verified",
  current_pass: 2,
  jev_score: 0.94,
  jev_status: "approved",
  created_date: "2026-11-27T06:40:00Z",
  stages: [
    {
      role: "Architect",
      slot_agent: "Chandra-Arch-01",
      status: "completed",
      latency_ms: 820,
      pass1_extract:
        "Decomposed bus into 3 bounded layers: (1) monotonic sequence log keyed by chain_run_id, (2) typed `chain.*` event envelope with provenance hash, and (3) idempotent subscriber cursors for Fleet, Memory Bridge, and Workflow Engine.",
      pass2_refine:
        "Added backpressure watermark at 1,000 inflight events and isolated dead-letter stream so Critic warnings never block Integrator commits. Confirmed strict schema compatibility with `chain_run` workflow nodes.",
    },
    {
      role: "Algorithm",
      slot_agent: "Chandra-Algo-04",
      status: "completed",
      latency_ms: 960,
      pass1_extract:
        "Defined Lamport-ordered append algorithm with SHA-256 content-addressable deduplication key: `dedup(stage, claim_hash)`. Complexity O(1) amortized append, O(k) replay per run.",
      pass2_refine:
        "Tightened deduplication window to preserve warning severity upgrades: duplicate warnings merge provenance arrays instead of dropping newer evidence.",
    },
    {
      role: "Critic",
      slot_agent: "Chandra-Critic-09",
      status: "completed",
      latency_ms: 740,
      pass1_extract:
        "Flagged 2 risks: (W-01) concurrent Pass 2 retries could emit duplicate `chain.stage.done` events; (W-02) unindexed provenance lookup degrades above 50k ledger rows.",
      pass2_refine:
        "Verified W-01 mitigated by idempotency token `(run_id, pass, stage)`. Retained W-02 as a never-drop operational warning in the Accumulated Ledger for production indexing.",
    },
    {
      role: "Integrator",
      slot_agent: "Chandra-Integ-12",
      status: "completed",
      latency_ms: 890,
      pass1_extract:
        "Synthesized final TypeScript interface, event dispatcher contract, and Memory Bridge promotion hook triggered on JEV agreement >= 0.85.",
      pass2_refine:
        "Emitted verified code fossil `EventBusLedgerBridge.ts` and bound `chain.completed` event to Chandra Workflow Engine `chain_run` node.",
    },
  ],
  ledger_entries: [
    {
      id: "led-1",
      entry_type: "claim",
      source_stage: "Architect",
      pass_number: 1,
      content: "Monotonic sequence log keyed by chain_run_id guarantees deterministic replay across 23+ fleet slots.",
      provenance: "Architect · Pass 1 · #a94f1c",
      dedup_key: "bus-seq-ordering",
      never_drop: false,
      status: "verified",
    },
    {
      id: "led-2",
      entry_type: "warning",
      source_stage: "Critic",
      pass_number: 1,
      content: "NEVER-DROP WARNING (W-02): Unindexed provenance queries degrade past 50k ledger entries; enforce composite index on (run_id, dedup_key).",
      provenance: "Critic · Pass 1→2 · #c31e09",
      dedup_key: "warn-provenance-index",
      never_drop: true,
      status: "verified",
    },
    {
      id: "led-3",
      entry_type: "artifact",
      source_stage: "Integrator",
      pass_number: 2,
      content: "Code Fossil: EventBusLedgerBridge — idempotent dispatcher with deduplicated warning merge and Memory Bridge emitter.",
      provenance: "Integrator · Pass 2 · #f82b44",
      dedup_key: "fossil-bus-bridge",
      never_drop: false,
      status: "promoted",
    },
  ],
  review_votes: [
    {
      reviewer: "JEV-Formal-Verifier",
      verdict: "approve",
      confidence: 0.96,
      rationale: "Idempotency key covers Pass 2 retries; all Critic warnings preserved in ledger.",
    },
    {
      reviewer: "JEV-Systems-Auditor",
      verdict: "approve",
      confidence: 0.93,
      rationale: "Clean boundary between chain.* live bus and Memory Bridge promotion.",
    },
    {
      reviewer: "JEV-Safety-Sentinel",
      verdict: "approve",
      confidence: 0.92,
      rationale: "Never-drop warning W-02 remains visible in final output; zero silent drops.",
    },
  ],
  skills: [
    {
      skill: "Architecture Blueprint",
      method: "Contract first",
      evidence: "Event envelope and subscriber cursor typed before any dispatcher body.",
    },
    {
      skill: "Deterministic Algorithm Synthesis",
      method: "Idempotency",
      evidence: "(run_id, pass, stage) token proven replay-safe under duplicate Pass 2.",
    },
    {
      skill: "Self-Critique Loop",
      method: "Issue/fix pairs",
      evidence: "Duplicate chain.stage.done flagged, then fixed by the idempotency token.",
    },
  ],
  code_pack: {
    architecture:
      "Three modules: typed chain envelope, append-only log writer, and an idempotent dispatcher with a Memory Bridge hook.",
    entry_file: "src/bus/EventBusLedgerBridge.ts",
    files: [
      {
        path: "src/bus/envelope.ts",
        purpose: "Typed chain.* event envelope with a stable idempotency key.",
        code: "export type ChainEvent = {\n  runId: string;\n  stage: 'Architect' | 'Algorithm' | 'Critic' | 'Integrator';\n  pass: 1 | 2;\n  payload: unknown;\n};\n\nexport const idempotencyKey = (e: ChainEvent) =>\n  `${e.runId}:${e.pass}:${e.stage}`;",
      },
      {
        path: "src/bus/EventBusLedgerBridge.ts",
        purpose: "Append-only dispatcher that dedupes replayed stage events.",
        code: "import { ChainEvent, idempotencyKey } from './envelope';\n\nconst seen = new Set<string>();\n\nexport async function dispatch(\n  event: ChainEvent,\n  append: (e: ChainEvent) => Promise<void>,\n) {\n  const key = idempotencyKey(event);\n  if (seen.has(key)) return { deduped: true };\n  seen.add(key);\n  await append(event);\n  return { deduped: false };\n}",
      },
    ],
    tests: [
      {
        path: "src/bus/EventBusLedgerBridge.test.ts",
        code: "import { describe, it, expect, vi } from 'vitest';\nimport { dispatch } from './EventBusLedgerBridge';\n\ndescribe('dispatch', () => {\n  it('dedupes a replayed stage event', async () => {\n    const append = vi.fn().mockResolvedValue(undefined);\n    const event = { runId: 'r1', stage: 'Critic', pass: 2, payload: {} } as const;\n    await dispatch(event, append);\n    const second = await dispatch(event, append);\n    expect(second.deduped).toBe(true);\n    expect(append).toHaveBeenCalledTimes(1);\n  });\n});",
      },
    ],
    risks: [
      "NEVER-DROP: provenance lookups need a composite index on (run_id, dedup_key) above 50k ledger rows.",
      "In-memory dedupe set must move to Redis before horizontal scaling.",
    ],
  },
  protocol: {
    objective: "Deliver a deterministic, replay-safe agent bus with zero silent ledger drops.",
    subgoals: [
      {
        step: "Decompose the bus into log, envelope and cursor layers",
        owner_slot: "Chandra-Arch-01",
        tool: "reasoning",
        done_when: "three bounded contexts agreed",
      },
      {
        step: "Prove append idempotency under duplicate Pass 2",
        owner_slot: "Chandra-Algo-04",
        tool: "property check",
        done_when: "duplicate pass emits exactly one event",
      },
      {
        step: "Attack the design for replay and ordering holes",
        owner_slot: "Chandra-Critic-09",
        tool: "adversarial review",
        done_when: "warnings locked as never-drop",
      },
      {
        step: "Emit the fossil and bind the workflow node",
        owner_slot: "Chandra-Integ-12",
        tool: "code synthesis",
        done_when: "fossil verified by JEV",
      },
    ],
    tool_calls: [
      {
        tool: "InvokeLLM",
        purpose: "Stage reasoning and synthesis",
        fallback: "retry with a narrower prompt",
      },
      {
        tool: "LedgerEntry.bulkCreate",
        purpose: "Persist deduplicated evidence with provenance",
        fallback: "single creates per entry",
      },
    ],
    critique: [
      {
        issue: "Concurrent Pass 2 retries could double-emit chain.stage.done.",
        fix: "Idempotency token (run_id, pass, stage) checked before append.",
      },
      {
        issue: "Unindexed provenance lookup degrades past 50k rows.",
        fix: "Composite index retained as a never-drop warning.",
      },
    ],
    stop_conditions: [
      "JEV consensus >= 0.85",
      "Two passes completed",
      "No unresolved blocking Critic warning",
    ],
  },
};
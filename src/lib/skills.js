// Chandra capability catalog: media creation, code generation and agentic behaviour.
// Each skill is a named method pack that the chain engine and the forges inject into prompts.

export const SKILL_DOMAINS = [
  {
    id: "media",
    label: "Media Creation",
    short: "Media",
    description:
      "Direction, storyboard, prompt engineering and continuity methods that turn a brief into a production-ready visual kit.",
  },
  {
    id: "code",
    label: "Code Generation",
    short: "Code",
    description:
      "Architecture, deterministic synthesis, test harness and hardening methods that turn a spec into shippable files.",
  },
  {
    id: "agentic",
    label: "Agentic Systems",
    short: "Agentic",
    description:
      "Planning, tool routing, self-critique and consensus behaviour that keeps the fleet auditable and bounded.",
  },
];

export const SKILLS = [
  // ---------------------------------------------------------------- media
  {
    id: "media-cinematic-direction",
    domain: "media",
    name: "Cinematic Direction",
    summary: "Compress a brief into a shootable film with beats, lenses and coverage.",
    output: "Logline · beat sheet · lens & lighting grammar",
    methods: [
      { name: "Logline compression", detail: "One sentence: subject, want, obstacle, stake." },
      { name: "Beat sheet", detail: "Three-act split with a visible turn per act." },
      { name: "Lens grammar", detail: "Focal length and camera move per beat, never decorative." },
      { name: "Coverage plan", detail: "Wide / medium / insert per scene so edit has options." },
    ],
    promptFragment:
      "Direct as a cinematographer: state the logline, a three-act beat sheet, and per-beat lens, camera move and lighting motivation.",
  },
  {
    id: "media-storyboard",
    domain: "media",
    name: "Storyboard Sequencing",
    summary: "Frame-by-frame coverage with durations that cut together cleanly.",
    output: "Numbered shot list with transitions and durations",
    methods: [
      { name: "Frame indexing", detail: "Every shot numbered, timed, and given one job." },
      { name: "Transition logic", detail: "Cut, match cut, whip or dissolve chosen for meaning." },
      { name: "Pacing map", detail: "Average shot length tracked per act to control tempo." },
      { name: "Continuity pass", detail: "Props, wardrobe and screen direction checked across frames." },
    ],
    promptFragment:
      "Sequence a numbered shot list with duration_s, camera, lighting, transition and the single narrative job of each frame.",
  },
  {
    id: "media-prompt-engineering",
    domain: "media",
    name: "Visual Prompt Engineering",
    summary: "Reusable prompt scaffold that renders consistently across frames.",
    output: "Hero prompt plus per-shot prompts with a fixed style block",
    methods: [
      { name: "Scaffold", detail: "Subject + action + setting + lens + lighting + palette + mood." },
      { name: "Style lock", detail: "One shared style sentence reused verbatim in every shot prompt." },
      { name: "Negative space", detail: "Name what must not appear (text artifacts, extra limbs, logos)." },
      { name: "Consistency check", detail: "Character and palette descriptors repeated, never paraphrased." },
    ],
    promptFragment:
      "Write prompts as subject + action + setting + lens + lighting + palette + mood, reuse one verbatim style block, and list exclusions.",
  },
  {
    id: "media-brand-bible",
    domain: "media",
    name: "Brand & Style Bible",
    summary: "Palette, type and motif rules that keep every asset on-brand.",
    output: "Palette hexes · type pairing · motif · tone rules",
    methods: [
      { name: "Palette extraction", detail: "Three to five hex values with assigned roles." },
      { name: "Type pairing", detail: "Display and body voice with weight and tracking notes." },
      { name: "Motif", detail: "One repeatable visual device that identifies the brand." },
      { name: "Tone rules", detail: "Do / never-do list for copy and imagery." },
    ],
    promptFragment:
      "Define a style bible: palette hexes with roles, typography pairing, one motif, and explicit do/never-do tone rules.",
  },
  {
    id: "media-sound-design",
    domain: "media",
    name: "Sound & Score Design",
    summary: "Cue sheet and tempo map aligned to the edit.",
    output: "Cue list with in-point, energy and mix note",
    methods: [
      { name: "Cue mapping", detail: "One cue per beat change, with in and out points." },
      { name: "Tempo map", detail: "BPM or pulse per act to drive cut rhythm." },
      { name: "SFX layer", detail: "Diegetic accents that land on picture cuts." },
      { name: "Mix priority", detail: "Voice above music above ambience, with duck points." },
    ],
    promptFragment:
      "Produce a sound cue sheet with in-points, energy level, SFX accents and a stated mix priority.",
  },
  {
    id: "media-continuity-qa",
    domain: "media",
    name: "Continuity QA",
    summary: "Asset manifest and continuity warnings that survive the edit.",
    output: "Manifest · continuity warnings · resupply list",
    methods: [
      { name: "Manifest", detail: "Every asset named with frame range and owner." },
      { name: "Continuity scan", detail: "Lighting, wardrobe and prop drift flagged per shot pair." },
      { name: "Resupply list", detail: "Missing plates and pickups called out before render." },
      { name: "Never-drop rule", detail: "Continuity warnings are preserved in the ledger, never merged away." },
    ],
    promptFragment:
      "List the asset manifest and continuity warnings, marking any blocking gap as a never-drop warning.",
  },

  // ----------------------------------------------------------------- code
  {
    id: "code-architecture",
    domain: "code",
    name: "Architecture Blueprint",
    summary: "Bounded contexts, contracts and decisions before a line of code.",
    output: "Module map · interfaces · decision record",
    methods: [
      { name: "Context split", detail: "Separate what changes for different reasons." },
      { name: "Contract first", detail: "Types and signatures defined before bodies." },
      { name: "Decision record", detail: "One line per choice: option, why, cost." },
      { name: "Failure boundaries", detail: "Where errors stop, retry, or surface." },
    ],
    promptFragment:
      "Start from architecture: module map, exported contracts, and a short decision record with trade-offs.",
  },
  {
    id: "code-algorithm",
    domain: "code",
    name: "Deterministic Algorithm Synthesis",
    summary: "Invariants, complexity and edge cases made explicit.",
    output: "Invariant list · pseudocode · complexity table",
    methods: [
      { name: "Invariants", detail: "What must hold before and after every step." },
      { name: "Complexity", detail: "Time and space stated per operation, not per file." },
      { name: "Edge cases", detail: "Empty, single, duplicate, out-of-order, concurrent." },
      { name: "Idempotency", detail: "Replay safety proven, not assumed." },
    ],
    promptFragment:
      "Specify invariants, per-operation complexity and the edge cases the implementation must handle.",
  },
  {
    id: "code-production",
    domain: "code",
    name: "Production Code Synthesis",
    summary: "Multi-file, typed, runnable output with an integration contract.",
    output: "Files with paths, purposes and complete bodies",
    methods: [
      { name: "File plan", detail: "Path plus one-line purpose per file." },
      { name: "Complete bodies", detail: "No ellipses, no TODO placeholders." },
      { name: "Integration contract", detail: "How the caller imports and invokes it." },
      { name: "Error surface", detail: "Typed failures instead of silent nulls." },
    ],
    promptFragment:
      "Emit complete runnable files with real paths and purposes, plus the integration contract for callers.",
  },
  {
    id: "code-tests",
    domain: "code",
    name: "Test Harness Generation",
    summary: "Unit, property and integration tests for the emitted code.",
    output: "Test files covering happy path and failure modes",
    methods: [
      { name: "Happy path", detail: "One test per exported behaviour." },
      { name: "Property tests", detail: "Invariants checked over generated inputs." },
      { name: "Failure modes", detail: "Timeouts, bad input, partial writes." },
      { name: "Determinism", detail: "No clock or network dependence in unit tests." },
    ],
    promptFragment:
      "Add a test harness: happy path per export, property checks on invariants, and explicit failure-mode cases.",
  },
  {
    id: "code-security",
    domain: "code",
    name: "Security & Reliability Review",
    summary: "Threat model and failure analysis on the emitted design.",
    output: "Threat list · mitigations · operational warnings",
    methods: [
      { name: "Trust boundaries", detail: "Name every place untrusted input enters." },
      { name: "Threat list", detail: "Injection, replay, enumeration, resource exhaustion." },
      { name: "Mitigations", detail: "Each threat paired with a concrete control." },
      { name: "Operational warnings", detail: "Indexes, limits and quotas flagged as never-drop." },
    ],
    promptFragment:
      "Review the design for trust boundaries, threats, mitigations and operational limits that must never be dropped.",
  },
  {
    id: "code-migration",
    domain: "code",
    name: "Refactor & Migration Plan",
    summary: "Strangler steps with rollback at every stage.",
    output: "Ordered steps · compatibility shims · rollback",
    methods: [
      { name: "Strangler steps", detail: "Each step independently shippable." },
      { name: "Shims", detail: "Compatibility layer so both paths run in parallel." },
      { name: "Rollback", detail: "How to undo each step without data loss." },
      { name: "Exit criteria", detail: "Metric that proves the step is done." },
    ],
    promptFragment:
      "Plan the refactor as independently shippable steps with shims, rollback and exit criteria.",
  },

  // -------------------------------------------------------------- agentic
  {
    id: "agentic-decomposition",
    domain: "agentic",
    name: "Goal Decomposition",
    summary: "Turn an objective into ordered subgoals with owners.",
    output: "Subgoal list with owner slot, tool and done-when",
    methods: [
      { name: "Objective statement", detail: "One falsifiable definition of done." },
      { name: "Subgoal chain", detail: "Each step unblocks the next, no parallel dead ends." },
      { name: "Ownership", detail: "Every subgoal assigned to a fleet slot." },
      { name: "Done-when", detail: "Observable completion signal, not a feeling." },
    ],
    promptFragment:
      "Decompose into ordered subgoals, each with an owner slot, the tool it uses and an observable done-when.",
  },
  {
    id: "agentic-tool-routing",
    domain: "agentic",
    name: "Tool Routing & Invocation",
    summary: "Choose the right tool, bound its arguments, define the fallback.",
    output: "Tool call table with purpose and fallback",
    methods: [
      { name: "Registry scan", detail: "Only tools actually available to the slot." },
      { name: "Argument bounding", detail: "Validate and cap every input before the call." },
      { name: "Fallback", detail: "Named alternative when the primary tool fails." },
      { name: "Cost guard", detail: "Credit or latency ceiling per call chain." },
    ],
    promptFragment:
      "Specify tool calls with purpose, bounded arguments and a named fallback for each.",
  },
  {
    id: "agentic-self-critique",
    domain: "agentic",
    name: "Self-Critique Loop",
    summary: "Draft, critique against a rubric, then revise once.",
    output: "Critique pairs: issue plus concrete fix",
    methods: [
      { name: "Rubric", detail: "Three to five checks the draft must pass." },
      { name: "Adversarial read", detail: "Attack the draft as a hostile reviewer." },
      { name: "Issue/fix pairs", detail: "Every criticism carries a concrete correction." },
      { name: "Single revision", detail: "Revise once, then stop; endless loops hide defects." },
    ],
    promptFragment:
      "Run a self-critique pass: rubric, adversarial read, and issue/fix pairs that were actually applied.",
  },
  {
    id: "agentic-consensus",
    domain: "agentic",
    name: "Multi-Agent Consensus (JEV)",
    summary: "Independent reviewers, weighted votes, explicit vetoes.",
    output: "Weighted JEV score and verdict per reviewer",
    methods: [
      { name: "Independence", detail: "Reviewers never see each other's rationale before voting." },
      { name: "Weighting", detail: "Confidence-weighted approval, not simple majority." },
      { name: "Veto", detail: "One reject blocks promotion regardless of score." },
      { name: "Threshold", detail: "Approval requires the configured consensus threshold." },
    ],
    promptFragment:
      "Collect independent reviewer verdicts with confidence, weight them, and block promotion on any reject.",
  },
  {
    id: "agentic-memory",
    domain: "agentic",
    name: "Memory Promotion",
    summary: "Decide what survives the run, with provenance and dedup keys.",
    output: "Promotion list with provenance and dedup key",
    methods: [
      { name: "Value filter", detail: "Promote reusable claims, not narration." },
      { name: "Dedup key", detail: "Stable key so replays merge instead of duplicating." },
      { name: "Provenance", detail: "Stage, pass and run recorded on every memory." },
      { name: "Never-drop", detail: "Warnings promote unconditionally." },
    ],
    promptFragment:
      "Choose which claims become memory, each with provenance, a stable dedup key, and warnings always promoted.",
  },
  {
    id: "agentic-guardrails",
    domain: "agentic",
    name: "Guardrails & Escalation",
    summary: "Stop conditions, budgets and human-in-the-loop triggers.",
    output: "Stop conditions · escalation rules · budget",
    methods: [
      { name: "Stop conditions", detail: "Success, exhaustion, contradiction, budget spent." },
      { name: "Budget", detail: "Max passes and max tool calls stated up front." },
      { name: "Escalation", detail: "What forces a human decision instead of a guess." },
      { name: "Audit trail", detail: "Every decision emits a bus event." },
    ],
    promptFragment:
      "State stop conditions, pass and tool budgets, escalation triggers and the audit events emitted.",
  },
];

export function skillsForDomain(domain) {
  return SKILLS.filter((skill) => skill.domain === domain);
}

export function getSkill(id) {
  return SKILLS.find((skill) => skill.id === id) || null;
}

export function skillPromptPack(domain) {
  return skillsForDomain(domain)
    .map((skill) => `- ${skill.name} (${skill.output}): ${skill.promptFragment}`)
    .join("\n");
}
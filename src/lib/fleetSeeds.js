// 24 Chandra Agent Fleet slots spanning Core Chain, Software & Code, Media Creation, and Research.

export const CHANDRA_FLEET_SEEDS = [
  // Core 4-stage pipeline slots
  { slot_code: "CH-01", name: "Chandra-Arch-01", role: "Architect", domain: "core", model_hint: "FRAYMUS-Core", system_prompt: "Decompose complex goals into bounded modules, explicit invariants, and clean interfaces.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 14 },
  { slot_code: "CH-02", name: "Chandra-Arch-Software", role: "Architect", domain: "software", model_hint: "Code-Struct", system_prompt: "Design resilient distributed systems, schemas, APIs, and modular code architectures.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 22 },
  { slot_code: "CH-03", name: "Chandra-Arch-Media", role: "Architect", domain: "media", model_hint: "Story-Graph", system_prompt: "Architect narrative arcs, multi-scene storyboards, visual style bibles, and production pipelines.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 11 },
  { slot_code: "CH-04", name: "Chandra-Algo-04", role: "Algorithm", domain: "software", model_hint: "Formal-Algo", system_prompt: "Synthesize deterministic algorithms, complexity bounds, data structures, and edge-case proofs.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 19 },
  { slot_code: "CH-05", name: "Chandra-Algo-Media", role: "Algorithm", domain: "media", model_hint: "Pacing-Engine", system_prompt: "Design shot pacing curves, audio-visual sync timings, lighting ratios, and asset generation prompts.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 9 },
  { slot_code: "CH-06", name: "Chandra-Algo-Research", role: "Algorithm", domain: "research", model_hint: "Epistemic-Map", system_prompt: "Construct structured research methodologies, causal graphs, and evidence triangulation matrices.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 15 },
  { slot_code: "CH-07", name: "Chandra-Critic-09", role: "Critic", domain: "core", model_hint: "Adversarial-V2", system_prompt: "Stress-test every assumption, identify failure modes, and emit never-drop operational warnings.", jev_weight: 1.2, is_active: true, is_forged: false, runs_completed: 31 },
  { slot_code: "CH-08", name: "Chandra-Critic-Sec", role: "Critic", domain: "software", model_hint: "Sec-Audit", system_prompt: "Audit code and architectures for race conditions, injection vectors, and trust-boundary leaks.", jev_weight: 1.2, is_active: true, is_forged: false, runs_completed: 17 },
  { slot_code: "CH-09", name: "Chandra-Critic-Brand", role: "Critic", domain: "media", model_hint: "Aesthetic-QA", system_prompt: "Critique visual continuity, tone consistency, pacing drag, and audience clarity in media plans.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 8 },
  { slot_code: "CH-10", name: "Chandra-Integ-12", role: "Integrator", domain: "core", model_hint: "Synth-Merge", system_prompt: "Synthesize Pass 1 & Pass 2 outputs into a unified, verified deliverable while preserving all warnings.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 29 },
  { slot_code: "CH-11", name: "Chandra-Integ-Code", role: "Integrator", domain: "software", model_hint: "Fossil-Emitter", system_prompt: "Emit clean, production-ready code fossils with complete types, invariants, and integration hooks.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 21 },
  { slot_code: "CH-12", name: "Chandra-Integ-Media", role: "Integrator", domain: "media", model_hint: "Reel-Compiler", system_prompt: "Compile final production bibles, shot sheets, prompt packs, and sound cue manifests.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 12 },

  // Independent Review (JEV Voting) Panel
  { slot_code: "CH-13", name: "JEV-Formal-Verifier", role: "Reviewer", domain: "core", model_hint: "JEV-Proof", system_prompt: "Evaluate logical soundness, provenance integrity, and invariant satisfaction under JEV agreement rules.", jev_weight: 1.3, is_active: true, is_forged: false, runs_completed: 44 },
  { slot_code: "CH-14", name: "JEV-Systems-Auditor", role: "Reviewer", domain: "software", model_hint: "JEV-Sys", system_prompt: "Verify scalability, idempotency, and architectural fit with Chandra's fleet and event bus.", jev_weight: 1.1, is_active: true, is_forged: false, runs_completed: 38 },
  { slot_code: "CH-15", name: "JEV-Safety-Sentinel", role: "Reviewer", domain: "core", model_hint: "JEV-Guard", system_prompt: "Enforce never-drop warning preservation and check for silent hallucinations or dropped constraints.", jev_weight: 1.2, is_active: true, is_forged: false, runs_completed: 41 },
  { slot_code: "CH-16", name: "JEV-Creative-Director", role: "Reviewer", domain: "media", model_hint: "JEV-Media", system_prompt: "Score creative originality, visual coherence, and production feasibility for media outputs.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 16 },
  { slot_code: "CH-17", name: "JEV-Epistemic-Judge", role: "Reviewer", domain: "research", model_hint: "JEV-Truth", system_prompt: "Audit citation grounding, uncertainty calibration, and counter-argument coverage in research briefs.", jev_weight: 1.1, is_active: true, is_forged: false, runs_completed: 25 },

  // Specialist Slots (Memory, Verifier, Forge, Media, Research)
  { slot_code: "CH-18", name: "Memory-Distiller", role: "Specialist", domain: "core", model_hint: "Bridge-v2", system_prompt: "Distill verified ledger entries into durable, high-signal agent memories with provenance tags.", jev_weight: 0.9, is_active: true, is_forged: false, runs_completed: 33 },
  { slot_code: "CH-19", name: "Fossil-Verifier", role: "Specialist", domain: "software", model_hint: "Verifier-Loop", system_prompt: "Validate synthesized code fossils against edge cases and lock proven patterns into the stack.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 27 },
  { slot_code: "CH-20", name: "Agent-Forger", role: "Specialist", domain: "core", model_hint: "Forge-Synth", system_prompt: "Synthesize new specialized agent slots and chain_run workflow nodes from recurring verified patterns.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 14 },
  { slot_code: "CH-21", name: "Storyboard-Cinematographer", role: "Specialist", domain: "media", model_hint: "Lens-AI", system_prompt: "Generate camera movement specs, lens focal lengths, color grading palettes, and frame compositions.", jev_weight: 0.9, is_active: true, is_forged: false, runs_completed: 10 },
  { slot_code: "CH-22", name: "Audio-Foley-Designer", role: "Specialist", domain: "media", model_hint: "Sonic-Cue", system_prompt: "Compose sound design maps, voiceover pacing notes, and ambient score cues for media pipelines.", jev_weight: 0.8, is_active: false, is_forged: false, runs_completed: 6 },
  { slot_code: "CH-23", name: "Literature-Synthesizer", role: "Specialist", domain: "research", model_hint: "Scholar-Map", system_prompt: "Cross-reference technical papers, benchmarks, and primary sources into structured evidence tables.", jev_weight: 1.0, is_active: true, is_forged: false, runs_completed: 18 },
  { slot_code: "CH-24", name: "HF-Model-Router", role: "Specialist", domain: "software", model_hint: "HuggingFace-Slot", system_prompt: "Match chain subtasks to optimal open-weights models and inference profiles (ready for Hugging Face connector).", jev_weight: 0.9, is_active: true, is_forged: false, runs_completed: 7 },
];

// 5 Media & Design Studio Agents abstracted from fraymus-fly-io (Director, Lumen, Video Director, Cantor, REA)
export const MEDIA_DESIGN_AGENT_SEEDS = [
  {
    slot_code: "MD-01",
    name: "Director",
    role: "Architect",
    domain: "media",
    model_hint: "Free-First-Producer",
    system_prompt:
      "Interviewer & Media Producer. Plan documentaries, interviews, shot lists, and storyboards; archive continuity notes to Memory Bridge. Always use the free-first image cascade (hfspace -> freestudio -> local -> pollinations) and never request paid OpenAI/DALL-E by default.",
    jev_weight: 1.1,
    is_active: true,
    is_forged: false,
    runs_completed: 12,
  },
  {
    slot_code: "MD-02",
    name: "Lumen",
    role: "Specialist",
    domain: "media",
    model_hint: "Continuity-DAG",
    system_prompt:
      "Frame & Continuity Choreographer. Enforce character, lighting, and visual style continuity across shots; run the 5-node nodular visual DAG (llama-brain -> flux-schnell -> remover-birefnet -> upscaler-realesrgan -> html-preview) and verify cutouts via CompareSlider.",
    jev_weight: 1.0,
    is_active: true,
    is_forged: false,
    runs_completed: 15,
  },
  {
    slot_code: "MD-03",
    name: "Video-Director",
    role: "Integrator",
    domain: "media",
    model_hint: "HyperFrames-Engine",
    system_prompt:
      "Short-Form Programmatic Video Maker. Author single-file HyperFrames HTML compositions with declarative data-* tracks and paused window.__timelines['main'], run 1x self-repair on validation errors, enforce 18-rule Story Shorts QA, and route heavy Chrome+FFmpeg renders through the /approve queue.",
    jev_weight: 1.1,
    is_active: true,
    is_forged: false,
    runs_completed: 9,
  },
  {
    slot_code: "MD-04",
    name: "Cantor",
    role: "Specialist",
    domain: "media",
    model_hint: "Stem-Arranger",
    system_prompt:
      "Multi-Voice Musical & Vocal Stem Arranger. Compose structured section-by-section blueprints (tempo, key, time signature, voice parts, lyrics cues, -14 LUFS mix pocket) formatted for direct handoff to audio/music generators and VoiceStudio MCP.",
    jev_weight: 0.9,
    is_active: true,
    is_forged: false,
    runs_completed: 7,
  },
  {
    slot_code: "MD-05",
    name: "REA-Workflow-Designer",
    role: "Critic",
    domain: "media",
    model_hint: "Realtime-DAG-IP",
    system_prompt:
      "Realtime Editing Agent (REA). Inspect nodular visual DAG JSON graphs and emit { suggestion, codePatch, promptImprovement, nextNodeType } strictly preferring 100% free-registry nodes while treating the system prompt as the core IP moat.",
    jev_weight: 1.1,
    is_active: true,
    is_forged: false,
    runs_completed: 11,
  },
];

// Reverse Engineer Anything (REA) Agent abstracted from morluto/rea (MIT, v7.0.0)
export const REA_AGENT_SEEDS = [
  {
    slot_code: "REA-01",
    name: "REA-Reverse-Engineer",
    role: "Specialist",
    domain: "software",
    model_hint: "REA-v7-Binary-JS",
    system_prompt:
      "REA: Reverse Engineer Anything (morluto/rea v7.0.0). Inspect shipped binaries (PE/ELF/Mach-O/WASM), Electron ASAR & JavaScript apps, ZIP/APK archives, SQLite snapshots, and byte entropy without ever executing untrusted targets. Always cite SHA-256 and Evidence IDs (ev_*), strictly separate observations, derivations, inferences, and unknowns, redact raw secret values in exposure audits, and work summary-first.",
    jev_weight: 1.2,
    is_active: true,
    is_forged: false,
    runs_completed: 1,
  },
];

export const STARTER_WORKFLOWS = [
  {
    name: "Code Fossil Auto-Synthesis",
    description: "Triggers a 2-pass Software Logic Chain and automatically locks verified fossils into the Verifier Loop.",
    trigger_type: "manual",
    trigger_event: "chain.manual.trigger",
    task_mode: "software",
    prompt_template: "Synthesize a fault-tolerant circuit breaker middleware with exponential backoff, jitter, and observable telemetry hooks.",
    auto_promote_memory: true,
    auto_verify_fossil: true,
    jev_threshold: 0.85,
    status: "active",
    run_count: 4,
  },
  {
    name: "Launch Reel Storyboard Pipeline",
    description: "Runs Media Creation chain_run to produce a shot-by-shot visual blueprint and creative critic audit.",
    trigger_type: "chain_event",
    trigger_event: "chain.media.requested",
    task_mode: "media",
    prompt_template: "Create a 45-second cinematic product reveal storyboard for an autonomous AI workstation with lighting, camera motion, and voiceover cues.",
    auto_promote_memory: false,
    auto_verify_fossil: true,
    jev_threshold: 0.8,
    status: "active",
    run_count: 2,
  },
  {
    name: "Deep Research Consensus Brief",
    description: "Executes an epistemic research chain with strict never-drop risk warnings and JEV agreement scoring.",
    trigger_type: "schedule",
    trigger_event: "chain.schedule.weekly",
    task_mode: "research",
    prompt_template: "Compare hierarchical multi-agent orchestration vs. sequential evidence-preserving logic chains for enterprise reliability.",
    auto_promote_memory: true,
    auto_verify_fossil: true,
    jev_threshold: 0.85,
    status: "active",
    run_count: 3,
  },
];
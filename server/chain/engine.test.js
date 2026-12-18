import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDatabase } from "../db.js";
import { skillPromptPack, skillsForDomain } from "../../src/lib/skills.js";
import { computeJevConsensus } from "./consensus.js";
import { deduplicateLedgerEntries } from "./ledger.js";
import {
  castJevVoteCore,
  forgeFromChainRunCore,
  modeToSkillDomain,
  runChainCore,
  runWorkflowNodeCore,
} from "./engine.js";
import { draftEngagementDocsCore, generateCodePackCore, generateMediaKitCore } from "./forges.js";
import {
  routeWithCrystallizedSkill,
  screenAndSealText,
  verifyStoredRunReceipt,
} from "../sva.js";
import { resolveSlotProviderConfig } from "../llm.js";
import { recallRelevantContext } from "./memory.js";

test("software mode maps to code capability skills (non-empty prompt pack)", () => {
  assert.equal(modeToSkillDomain("software"), "code");
  assert.equal(modeToSkillDomain("media"), "media");
  assert.equal(modeToSkillDomain("research"), "agentic");

  const codeSkills = skillsForDomain(modeToSkillDomain("software"));
  assert.equal(codeSkills.length, 6);
  const pack = skillPromptPack(modeToSkillDomain("software"));
  assert.ok(pack.includes("Architecture Blueprint"));
  assert.ok(pack.includes("Test Harness Generation"));
});

test("consensus preserves genuine zero confidence (G50.6 defect)", () => {
  const r = computeJevConsensus(
    [
      { reviewer: "A", verdict: "approve", confidence: 0.0, weight: 1.0 },
      { reviewer: "B", verdict: "approve", confidence: 0.9, weight: 1.0 },
    ],
    0.8
  );
  assert.equal(r.jev_status, "disputed");
  assert.ok(r.jev_score < 0.5, `score ${r.jev_score} should be ~0.45`);
});

test("consensus excludes invalid confidence rather than inflating it (G50.6 defect)", () => {
  const r = computeJevConsensus(
    [
      { reviewer: "A", verdict: "approve", confidence: undefined, weight: 1.0 },
      { reviewer: "B", verdict: "approve", confidence: 0.79, weight: 1.0 },
    ],
    0.8
  );
  assert.equal(r.jev_status, "disputed");
});

test("consensus compares at full precision before formatting (G50.6 defect)", () => {
  const r = computeJevConsensus(
    [{ reviewer: "A", verdict: "approve", confidence: 0.795, weight: 1.0 }],
    0.8
  );
  assert.equal(r.jev_status, "disputed", "0.795 must not pass a 0.8 gate");
});

test("computeJevConsensus fails closed on empty votes and applies weights + vetoes", () => {
  assert.deepEqual(computeJevConsensus([]), { jev_score: 0, jev_status: "disputed" });

  // Weighted approval
  const weighted = computeJevConsensus(
    [
      { reviewer: "A", verdict: "approve", confidence: 0.95, weight: 1.5 },
      { reviewer: "B", verdict: "revise", confidence: 0.8, weight: 0.5 },
    ],
    0.8
  );
  assert.equal(weighted.jev_status, "approved");
  assert.ok(weighted.jev_score >= 0.8);

  // Explicit reject veto blocks approval regardless of high score
  const vetoed = computeJevConsensus(
    [
      { reviewer: "A", verdict: "approve", confidence: 1.0, weight: 2.0 },
      { reviewer: "B", verdict: "reject", confidence: 0.9, weight: 1.0 },
    ],
    0.5
  );
  assert.equal(vetoed.jev_status, "rejected");

  // Dispute prevents approval
  const disputed = computeJevConsensus(
    [
      { reviewer: "A", verdict: "approve", confidence: 0.98, weight: 1.0 },
      { reviewer: "Human", verdict: "dispute", confidence: 0.85, weight: 1.25 },
    ],
    0.5
  );
  assert.equal(disputed.jev_status, "disputed");
});

test("deduplicateLedgerEntries preserves never-drop warnings and merges provenance", () => {
  const deduped = deduplicateLedgerEntries(
    [
      {
        entry_type: "warning",
        source_stage: "Critic",
        pass_number: 1,
        content: "Missing index on (run_id, dedup_key)",
        dedup_key: "warn-idx",
        never_drop: true,
      },
      {
        entry_type: "claim",
        source_stage: "Integrator",
        pass_number: 2,
        content: "Add composite index in migration",
        dedup_key: "warn-idx",
        never_drop: false,
      },
    ],
    "run_1",
    "Test Run"
  );
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].never_drop, true);
  assert.equal(deduped[0].entry_type, "warning");
  assert.ok(deduped[0].content.includes("Missing index"));
});

test("runChainCore wires AgentSlots, increments runs_completed, respects jev_threshold & triggers workflows", async () => {
  const db = createDatabase(":memory:");
  db.seedWorkspaceIfEmpty();

  const beforeArch = db.listAgentSlots({ role: "Architect", domain: "software" })[0];
  const beforeCount = beforeArch.runs_completed;

  // Create a reactive chain_event workflow listening to chain.fossil.verified
  const reactiveWf = db.createWorkflowNode({
    name: "Post-Fossil Audit",
    description: "Runs automatically when a fossil is verified",
    trigger_type: "chain_event",
    trigger_event: "chain.fossil.verified",
    task_mode: "research",
    prompt_template: "Audit the newly verified code fossil for operational gaps.",
    auto_promote_memory: true,
    auto_verify_fossil: false,
    jev_threshold: 0.8,
    status: "active",
  });

  const res = await runChainCore(db, {
    prompt: "Build a deterministic sliding-window rate limiter with SQLite fallback",
    task_mode: "software",
    jev_threshold: 0.82,
  });

  assert.equal(res.stages.length, 4);
  assert.equal(res.review_votes.length, 3);
  assert.equal(res.run.jev_threshold, 0.82);
  assert.equal(res.run.jev_status, "approved");
  assert.ok(res.ledger_entries.some((e) => e.never_drop));

  // Verify AgentSlot runs_completed incremented
  const afterArch = db.getAgentSlot(beforeArch.id);
  assert.ok(afterArch.runs_completed > beforeCount);

  // Verify reactive workflow fired once and stopped at cycle depth 1
  assert.equal(res.triggered_workflows.length, 1);
  assert.equal(res.triggered_workflows[0].workflow_id, reactiveWf.id);
  const updatedWf = db.getWorkflowNode(reactiveWf.id);
  assert.equal(updatedWf.run_count, 1);

  // Verify castJevVoteCore updates status to disputed, then back to approved
  const disputed = castJevVoteCore(db, {
    chain_run_id: res.run.id,
    verdict: "dispute",
    rationale: "Need benchmark numbers",
  });
  assert.equal(disputed.run.jev_status, "disputed");
  assert.equal(disputed.run.status, "flagged");

  const reApproved = castJevVoteCore(db, {
    chain_run_id: res.run.id,
    verdict: "approve",
    rationale: "Benchmarks verified",
  });
  assert.equal(reApproved.run.jev_status, "approved");
  assert.equal(reApproved.run.status, "verified");

  // Verify forging creates unique FG-XX slot codes
  const forged = await forgeFromChainRunCore(db, { chain_run_id: res.run.id, target: "agent" });
  assert.match(forged.created.slot_code, /^FG-\d{2,}$/);
});

test("nextSlotCode avoids duplicates regardless of filtered views", () => {
  const db = createDatabase(":memory:");
  db.seedWorkspaceIfEmpty();
  const next = db.nextSlotCode("CH");
  assert.equal(next, "CH-25");
  const created = db.createAgentSlot({
    name: "Custom-Critic",
    role: "Critic",
    domain: "software",
    system_prompt: "Audit edge cases",
  });
  assert.equal(created.slot_code, "CH-25");
  assert.equal(db.nextSlotCode("CH"), "CH-26");
});

test("forges and engagement drafter work standalone and guard missing IDs", async () => {
  const db = createDatabase(":memory:");
  const tmpMediaDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-media-"));

  try {
    const media = await generateMediaKitCore(db, tmpMediaDir, {
      brief: "A 30-second product reveal for a matte-black studio workstation",
      aspect_ratio: "16:9",
    });
    assert.equal(media.asset.status, "rendered");
    assert.ok(media.asset.image_url.startsWith("/api/media-files/"));

    const code = await generateCodePackCore(db, {
      brief: "Deterministic idempotent queue worker with retry backoff",
      language: "typescript",
    });
    assert.ok(code.pack.files.length >= 2);
    assert.ok(code.pack.tests.length >= 1);

    await assert.rejects(() => draftEngagementDocsCore(db, "non-existent-id"), /not found/i);

    const eng = db.createEngagement({
      customer_name: "Acme Coffee",
      slug: "acme-coffee",
      path: "built_for_you",
      deliverable_type: "app",
      device: "phone",
    });
    const docs = await draftEngagementDocsCore(db, eng.id);
    assert.ok(docs.proposal_md.includes("Pricing shared in person"));
    assert.ok(docs.handoff_md.includes("acme-coffee"));

    const wf = db.createWorkflowNode({
      name: "Manual Check",
      trigger_type: "manual",
      task_mode: "research",
      prompt_template: "Evaluate local SQLite WAL reliability for desktop agent tools.",
      auto_verify_fossil: false,
    });
    const wfRes = await runWorkflowNodeCore(db, wf.id);
    // auto_verify_fossil is false -> no fossil should be created for this run
    const fossils = db.listIntelligenceArtifacts({ source_run_id: wfRes.run.id, stack_type: "fossil" });
    assert.equal(fossils.length, 0);
  } finally {
    fs.rmSync(tmpMediaDir, { recursive: true, force: true });
  }
});

test("@eyeoverthink/sva-gate: Privacy Membrane, Ed25519 SVA-ER/1 receipts, SVA-JEV/1 & Skill Crystallizer", async () => {
  const db = createDatabase(":memory:");
  db.seedWorkspaceIfEmpty();

  // 1. Privacy Membrane seals PII/secret & restores faithfully
  const raw = "Contact alice@example.com with token sk-proj-1234567890abcdef1234567890";
  const sealed = screenAndSealText(raw, { enabled: true });
  assert.ok(sealed.stats.sealedCount >= 2);
  assert.equal(sealed.stats.auditClean, true);
  assert.ok(!sealed.sealedText.includes("alice@example.com"));
  assert.equal(sealed.session.unseal(sealed.sealedText), raw);

  // 2. Chain run mints verifiable Ed25519 SVA-ER/1 receipt + OPEG/1 gate + SVA-JEV/1 compliance
  const res = await runChainCore(db, {
    prompt: "Build a zero-trust audit logger for alice@example.com with deterministic Merkle proofs",
    task_mode: "software",
  });
  assert.ok(res.run.receipt_json);
  assert.ok(res.run.opeg_json);
  assert.equal(res.sva.opegGate, "pass");
  assert.equal(res.sva.jevCompliance.ok, true);
  assert.ok(res.sva.membrane.sealedCount >= 1);

  const verified = verifyStoredRunReceipt(res.run);
  assert.equal(verified.ok, true);
  assert.equal(verified.receiptCheck.outcome, "verified");
  assert.equal(verified.receiptCheck.deliverable, "verified");
  assert.equal(verified.opegGate.gate, "pass");

  // Tampering with stored receipt fails closed
  const tamperedReceipt = JSON.parse(res.run.receipt_json);
  tamperedReceipt.statement.merkleRoot = "0".repeat(64);
  const tamperedCheck = verifyStoredRunReceipt({
    ...res.run,
    receipt_json: JSON.stringify(tamperedReceipt),
  });
  assert.equal(tamperedCheck.ok, false);

  // 3. Seeded Zero-LLM Skill Crystallizer routes valid prompt & refuses tax trap at 0 LLM calls
  const skills = db.listCrystallizedSkills();
  assert.ok(skills.length >= 1);
  const discountSkill = skills.find((s) => s.name === "stacked-discount-router");
  assert.ok(discountSkill);
  assert.equal(discountSkill.loo_passed, 3);

  const routed = routeWithCrystallizedSkill(
    discountSkill,
    "A $150 coat is 10% off and then 20% off again. What is the final price?"
  );
  assert.equal(routed.matched, true);
  assert.deepEqual(routed.input, { price: 150, discount1: 0.1, discount2: 0.2 });

  const refused = routeWithCrystallizedSkill(
    discountSkill,
    "A $150 coat is 10% off and then 8% sales tax is added. What is the total?"
  );
  assert.equal(refused.matched, false);
  assert.equal(refused.refused, true);
});

test("v2.2.0: per-slot multi-model routing & proactive memory/conflict recall", async () => {
  const settings = {
    llm_provider: "local",
    provider_keys: {
      openai: "sk-test-openai-key",
      anthropic: "sk-ant-test-key",
    },
  };

  const openaiSlot = resolveSlotProviderConfig(settings, "openai:gpt-4o-mini");
  assert.equal(openaiSlot.provider, "openai");
  assert.equal(openaiSlot.model, "gpt-4o-mini");
  assert.equal(openaiSlot.isExternal, true);

  const claudeSlot = resolveSlotProviderConfig(settings, "anthropic:claude-sonnet-4-20250514");
  assert.equal(claudeSlot.provider, "anthropic");
  assert.equal(claudeSlot.model, "claude-sonnet-4-20250514");

  const ollamaSlot = resolveSlotProviderConfig(settings, "ollama:llama3.1");
  assert.equal(ollamaSlot.provider, "ollama");
  assert.equal(ollamaSlot.model, "llama3.1");

  // Unconfigured gemini falls back safely to global local provider
  const fallbackSlot = resolveSlotProviderConfig(settings, "gemini:gemini-2.5-flash");
  assert.equal(fallbackSlot.provider, "local");

  // Proactive conflict recall catches prior memory constraint
  const db = createDatabase(":memory:");
  db.seedWorkspaceIfEmpty();
  db.createIntelligenceArtifact({
    stack_type: "memory",
    title: "Riverside Video Exclusivity Clause",
    summary: "Contract constraint",
    content: "Riverside holds 90-day video production exclusivity; do not book competing video ads.",
    domain: "media",
    provenance: "Contract Audit",
    verified: true,
  });

  const recalled = recallRelevantContext(db, {
    prompt: "Plan a competing video production ad campaign for HeyGen",
    domain: "media",
  });
  assert.ok(recalled.totalRecalled >= 1);
  assert.ok(recalled.memories.some((m) => m.title.includes("Riverside")));

  const runRes = await runChainCore(db, {
    prompt: "Plan a competing video production ad campaign for HeyGen",
    task_mode: "media",
  });
  assert.ok(runRes.sva.recalled.total >= 1);
  assert.ok(runRes.stages[2].pass2_refine.includes("Proactively cross-checked"));

  const eng = db.createEngagement({
    customer_name: "HeyGen Video Studio",
    slug: "heygen-video",
    path: "built_for_you",
    deliverable_type: "media",
    device: "phone",
    notes: "Video production ad sponsorship",
  });
  const docs = await draftEngagementDocsCore(db, eng.id);
  assert.ok(docs.brief_md.includes("Riverside Video Exclusivity Clause"));
});

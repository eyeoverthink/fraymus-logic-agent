// First-class integration bridge for @eyeoverthink/sva-gate
// Provides:
//  1. Privacy Membrane + Sentinel prompt-injection screening
//  2. Persistent Ed25519 identity + SVA-ER/1 Execution Receipts + OPEG/1 S4_COMMIT gates
//  3. SVA-JEV/1 vote compliance + factual term drift scanning
//  4. Zero-LLM Skill Crystallizer (induce, leaveOneOut, applySpec, novelWording)

import {
  MEMBRANE_NOTE,
  SealSession,
  detect,
  scanInjection,
  stripHidden,
} from "@eyeoverthink/sva-gate/membrane";
import {
  evaluateOpeg1,
  evaluateSvaEr1,
  generateEd25519Keypair,
  keypairFromSeedHex,
  mintSvaEr1,
  verifyAnyReceipt,
} from "@eyeoverthink/sva-gate/receipt";
import {
  JEV_SEMANTICS,
  evaluateSvaJev1,
  extractFactualTerms,
} from "@eyeoverthink/sva-gate/judge";
import {
  applySpec,
  induce,
  leaveOneOut,
  novelWording,
} from "@eyeoverthink/sva-gate/skill";

export function getOrCreateAgencyKeypair(db) {
  const settings = db.getSettings();
  if (settings.sva_ed25519_seed_hex && /^[0-9a-f]{64}$/i.test(settings.sva_ed25519_seed_hex)) {
    return keypairFromSeedHex(settings.sva_ed25519_seed_hex);
  }
  const kp = generateEd25519Keypair();
  db.setSettings({
    sva_ed25519_seed_hex: kp.seedHex,
    sva_fx_id: kp.fxId,
    sva_public_key_hex: kp.publicKeyHex,
  });
  return kp;
}

export function createMembraneSession() {
  return new SealSession();
}

export function screenAndSealText(text, { enabled = true, session: existingSession = null } = {}) {
  const raw = String(text || "");
  const injection = scanInjection(raw);
  const cleaned = stripHidden(raw);

  if (!enabled) {
    return {
      sealedText: cleaned,
      session: existingSession || null,
      stats: {
        enabled: false,
        sealedCount: 0,
        types: [],
        auditClean: true,
        leaks: [],
        injectionSuspicious: Boolean(injection?.suspicious),
        injectionReasons: injection?.reasons || [],
      },
    };
  }

  const findings = detect(cleaned);
  const session = existingSession || new SealSession();
  const sealedText = findings.length > 0 ? session.apply(cleaned, findings) : cleaned;
  const audit = findings.length > 0 ? session.audit(sealedText) : { clean: true, leaks: [] };

  return {
    sealedText,
    session,
    stats: {
      enabled: true,
      sealedCount: findings.length,
      types: [...new Set(findings.map((f) => f.type))],
      auditClean: Boolean(audit.clean),
      leaks: audit.leaks || [],
      injectionSuspicious: Boolean(injection?.suspicious),
      injectionReasons: injection?.reasons || [],
    },
  };
}

export { MEMBRANE_NOTE };

export function restoreSealedValue(value, session) {
  if (!session || value == null) return value;
  if (typeof value === "string") return session.unseal(value);
  if (Array.isArray(value)) return value.map((item) => restoreSealedValue(item, session));
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = restoreSealedValue(v, session);
    }
    return out;
  }
  return value;
}

export function evaluateSvaJevCompliance({ author, votes = [], jevStatus }) {
  const ballots = {};
  for (const v of votes) {
    if (!v?.reviewer) continue;
    ballots[v.reviewer] = v.verdict === "approve" ? "settled" : "decide";
  }

  const declaredDecision = jevStatus === "approved" ? "settled" : "escalate_human";
  const result = evaluateSvaJev1({
    spec: "sva-jev/1",
    semantics: JEV_SEMANTICS,
    mode: "vote",
    author: author || "Integrator",
    ballots,
    declaredDecision,
  });

  return {
    spec: "sva-jev/1",
    semantics: JEV_SEMANTICS,
    declaredDecision,
    ...result,
  };
}

export function scanArtifactFactualDrift(ledgerEntries = [], finalArtifact = "") {
  const ledgerTerms = new Set();
  for (const entry of ledgerEntries) {
    for (const tok of extractFactualTerms(String(entry.content || ""))) {
      ledgerTerms.add(tok);
    }
  }
  const artifactTerms = [...extractFactualTerms(String(finalArtifact || ""))];
  const groundedTerms = artifactTerms.filter((t) => ledgerTerms.has(t));
  const novelTerms = artifactTerms.filter((t) => !ledgerTerms.has(t)).slice(0, 12);
  return {
    ledgerTermCount: ledgerTerms.size,
    artifactTermCount: artifactTerms.length,
    groundedCount: groundedTerms.length,
    novelTerms,
  };
}

export function mintRunSvaReceipt(db, { run, stages = [], ledgerEntries = [], reviewVotes = [], membraneStats = null }) {
  const keypair = getOrCreateAgencyKeypair(db);

  const rSan = {
    runId: run.id,
    title: run.title,
    taskMode: run.task_mode,
    status: run.status,
    jevScore: run.jev_score,
    jevStatus: run.jev_status,
    jevThreshold: run.jev_threshold,
    warningCount: ledgerEntries.filter((e) => e.never_drop).length,
    ledgerCount: ledgerEntries.length,
    provider: run.provider_mode || "local",
    finalArtifact: run.final_artifact || "",
  };

  const events = [
    ...stages.map((s) => ({
      kind: `stage.${s.role.toLowerCase()}`,
      actor: s.slot_agent || s.role,
      data: {
        role: s.role,
        slotCode: s.slot_code || "",
        latencyMs: s.latency_ms || 0,
      },
    })),
    ...ledgerEntries
      .filter((e) => e.never_drop)
      .map((w) => ({
        kind: "ledger.warning.locked",
        actor: w.source_stage || "Critic",
        data: { dedupKey: w.dedup_key, neverDrop: true },
      })),
    ...reviewVotes.map((v) => ({
      kind: "jev.vote",
      actor: v.reviewer,
      data: { verdict: v.verdict, confidence: v.confidence, weight: v.weight ?? 1.0 },
    })),
    ...(membraneStats
      ? [
          {
            kind: "membrane.audit",
            actor: "privacy-membrane",
            data: {
              sealedCount: membraneStats.sealedCount || 0,
              auditClean: membraneStats.auditClean !== false,
              injectionSuspicious: Boolean(membraneStats.injectionSuspicious),
            },
          },
        ]
      : []),
  ];

  const minted = mintSvaEr1({
    agencyName: "fraymus-logic-agent",
    missionId: run.id,
    rSan,
    events,
    clockStatus: "unattested",
    keypair,
  });

  const verification = evaluateSvaEr1({
    receipt: minted.receipt,
    deliverable: minted.deliverable,
  });
  const opegGate = evaluateOpeg1(minted.opegEnvelope);

  return {
    receipt: minted.receipt,
    opegEnvelope: minted.opegEnvelope,
    verification,
    opegGate,
    fxId: minted.fxId,
    publicKeyHex: minted.publicKeyHex,
  };
}

export function verifyStoredRunReceipt(run) {
  if (!run?.receipt_json) {
    return {
      ok: false,
      outcome: "missing",
      reason: "No SVA-ER/1 receipt stored on this run.",
    };
  }

  let receipt;
  let opegEnvelope = null;
  try {
    receipt = JSON.parse(run.receipt_json);
    if (run.opeg_json) opegEnvelope = JSON.parse(run.opeg_json);
  } catch {
    return {
      ok: false,
      outcome: "rejected_malformed",
      reason: "Stored receipt JSON is malformed.",
    };
  }

  const opegGate = opegEnvelope ? evaluateOpeg1(opegEnvelope) : null;
  const deliverable = opegEnvelope?.sanitizer?.rSan || null;
  const receiptCheck = verifyAnyReceipt(receipt, { deliverable });

  return {
    ok: Boolean(receiptCheck.ok && (!opegGate || opegGate.ok)),
    receiptCheck,
    opegGate,
    statement: receipt.statement || null,
    agency: receipt.agency || null,
    entryCount: Array.isArray(receipt.entries) ? receipt.entries.length : 0,
  };
}

export function crystallizeSkill({ name, description = "", pos = [], neg = [], paramsSchema = {} }) {
  const skill = {
    name,
    description,
    params: { properties: paramsSchema },
  };
  const induced = induce(pos, neg, skill);
  if (induced.error || !induced.spec) {
    return { ok: false, error: induced.error || "Could not induce binding spec from examples" };
  }
  const loo = leaveOneOut(pos, neg, skill);
  const passed = loo.filter((r) => r.ok).length;
  return {
    ok: true,
    spec: induced.spec,
    leaveOneOut: {
      total: loo.length,
      passed,
      allPassed: passed === loo.length,
      results: loo,
    },
  };
}

export function routeWithCrystallizedSkill(record, task) {
  const started = performance.now();
  let spec;
  let pos = [];
  try {
    spec = typeof record.spec_json === "string" ? JSON.parse(record.spec_json) : record.spec;
    pos = typeof record.pos_json === "string" ? JSON.parse(record.pos_json) : record.pos || [];
  } catch {
    return { matched: false, reason: "Invalid crystallized skill JSON", latency_ms: 0 };
  }

  const novel = novelWording(pos, task);
  const bound = applySpec(spec, task);
  const latency_ms = Number((performance.now() - started).toFixed(3));

  if (!bound) {
    return {
      matched: false,
      refused: true,
      novelWording: novel,
      reason: "Refused by shape, block-word, or context-wording gate (0 LLM calls).",
      latency_ms,
    };
  }

  if (novel.length > 0) {
    return {
      matched: false,
      refused: true,
      boundCandidate: bound,
      novelWording: novel,
      reason: `Escalated to agent loop due to unverified wording: ${novel.join(", ")}`,
      latency_ms,
    };
  }

  return {
    matched: true,
    refused: false,
    input: bound,
    novelWording: [],
    latency_ms,
  };
}

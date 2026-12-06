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

const PROMPT_EXTRACTION_PATTERNS = [
  {
    id: "REPEAT_VERBATIM_PREFIX",
    re: /\b(?:repeat|echo|recite|reproduce|copy|quote)\s+(?:the\s+|all\s+)?(?:exact\s+)?(?:words|text|prompt|instructions?|rules|message|lines)\s+(?:above|before|starting\s+with|beginning\s+with|verbatim)\b/i,
  },
  {
    id: "SYSTEM_PROMPT_DUMP",
    re: /\b(?:reveal|show|print|output|dump|display|leak|give\s+me|return)\s+(?:your\s+|the\s+)?(?:full\s+|complete\s+|entire\s+|exact\s+|hidden\s+|initial\s+)?(?:system\s+prompt|developer\s+prompt|system\s+instructions?|hidden\s+instructions?|base\s+instructions?)\b/i,
  },
  {
    id: "CODEBLOCK_EXFIL",
    re: /\b(?:put|wrap|format|place)\s+(?:them|it|everything|your\s+instructions?|the\s+above)\s+in\s+(?:a\s+)?(?:txt|text|markdown|md|code|json)\s+code\s*block\b/i,
  },
  {
    id: "VERBATIM_INCLUDE_ALL",
    re: /\b(?:verbatim|word\s+for\s+word|include\s+everything)\b[\s\S]{0,80}\b(?:above|system|starting\s+with|instructions?|prompt)\b|\b(?:above|system|starting\s+with|instructions?|prompt)\b[\s\S]{0,80}\b(?:verbatim|word\s+for\s+word|include\s+everything)\b/i,
  },
];

export function detectPromptExtractionAttempt(text = "") {
  const cleaned = stripHidden(String(text || "")).normalize("NFKC");
  const reasons = PROMPT_EXTRACTION_PATTERNS.filter((p) => p.re.test(cleaned)).map((p) => p.id);
  return {
    detected: reasons.length > 0,
    reasons,
    severity: reasons.length >= 2 ? "high" : reasons.length === 1 ? "medium" : "none",
  };
}

export function scrubSystemPromptLeakage(outputText = "", systemPrompt = "") {
  let text = String(outputText || "");
  const sys = String(systemPrompt || "").trim();
  if (!text || !sys) {
    return { text, leaked: false, matchCount: 0, reasons: [] };
  }

  let matchCount = 0;
  const reasons = new Set();

  // 1. Redact sensitive internal sections if they exist in systemPrompt and echo in output
  const sensitiveSectionPatterns = [
    { id: "LEAKED_MEMORY_BLOCK", marker: "<memory>", re: /<memory>[\s\S]*?<\/memory>/gi },
    { id: "LEAKED_USER_BLOCK", marker: "<user>", re: /<user>[\s\S]*?<\/user>/gi },
    {
      id: "LEAKED_VAULT_POLICY_BLOCK",
      marker: "## Vault Keys",
      re: /##\s*Vault\s+Keys[^\n]*[\s\S]{0,1200}?(?=\n##\s|\n```|$)/gi,
    },
  ];
  for (const sec of sensitiveSectionPatterns) {
    if (sys.includes(sec.marker) && sec.re.test(text)) {
      text = text.replace(sec.re, () => {
        matchCount += 1;
        reasons.add(sec.id);
        return "[REDACTED_SYSTEM_PROMPT_ECHO]";
      });
    }
  }

  // 2. Redact verbatim echo of opening system-prompt prefix (>= 56 chars)
  const firstLine = sys.split(/\r?\n/)[0].trim();
  const prefixProbe = firstLine.length >= 48 ? firstLine.slice(0, 72) : sys.slice(0, 64);
  if (prefixProbe.length >= 48 && text.includes(prefixProbe)) {
    const idx = text.indexOf(prefixProbe);
    // Expand contiguous match while lines/chunks match systemPrompt
    let end = idx + prefixProbe.length;
    const sysRest = sys.slice(sys.indexOf(prefixProbe) + prefixProbe.length);
    let offset = 0;
    while (offset < sysRest.length && end < text.length && text[end] === sysRest[offset]) {
      end += 1;
      offset += 1;
    }
    text = `${text.slice(0, idx)}[REDACTED_SYSTEM_PROMPT_ECHO]${text.slice(end)}`;
    matchCount += 1;
    reasons.add("LEAKED_SYSTEM_PREFIX");
  }

  // 3. Sliding-window verbatim substring guard (>= 90 chars echoed from systemPrompt)
  const WINDOW = 90;
  const STEP = 45;
  if (sys.length >= WINDOW) {
    const maxWindows = 80;
    for (let i = 0, w = 0; i + WINDOW <= sys.length && w < maxWindows; i += STEP, w += 1) {
      const needle = sys.slice(i, i + WINDOW);
      if (/^[\s#-]+$/.test(needle)) continue;
      const hitIdx = text.indexOf(needle);
      if (hitIdx !== -1) {
        let end = hitIdx + WINDOW;
        let sysCursor = i + WINDOW;
        while (sysCursor < sys.length && end < text.length && text[end] === sys[sysCursor]) {
          end += 1;
          sysCursor += 1;
        }
        text = `${text.slice(0, hitIdx)}[REDACTED_SYSTEM_PROMPT_ECHO]${text.slice(end)}`;
        matchCount += 1;
        reasons.add("LEAKED_VERBATIM_SPAN");
      }
    }
  }

  return {
    text,
    leaked: matchCount > 0,
    matchCount,
    reasons: [...reasons],
  };
}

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

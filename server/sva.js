// First-class integration bridge for @eyeoverthink/sva-gate
// Provides:
//  1. Privacy Membrane + Sentinel prompt-injection screening
//  2. Persistent Ed25519 identity + SVA-ER/1 Execution Receipts + OPEG/1 S4_COMMIT gates
//  3. SVA-JEV/1 vote compliance + factual term drift scanning
//  4. Zero-LLM Skill Crystallizer (induce, leaveOneOut, applySpec, novelWording)

import {
  MEMBRANE_NOTE,
  SealSession,
  StreamSealGuard as SvaGateStreamSealGuard,
  tailHoldLength,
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

// ---- Split-token stream sealing -------------------------------------------------------------------------------
// The installed sva-gate 1.0.0 StreamSealGuard emits a trailing word fragment as soon as it is the whole buffer, so a
// value delivered in 1-3 character chunks ("a" "." "b" "@" ...) leaked. Later sva-gate releases hold the entire
// trailing token plus multi-word tails; this subclass applies the same hold rule on top of 1.0.0 until the dependency
// can move to 2.x (which changes receipt/judge semantics). Every caller in this repo gets the patched guard from here.
const MULTIWORD_TAILS = [
  // titled name in progress: "Dr", "Dr. Elena", "Dr. Elena Ruiz"
  /\b(?:Dr|Mr|Mrs|Ms|Mx|Prof|Sr|Sra|Herr|Frau)\.?(?:\s{1,4}[A-Z][a-z'’-]*){0,3}\s{0,4}$/,
  // street address in progress: "12", "12 Main", "12 Main Street"
  /\b\d{1,6}(?:\s{1,4}[A-Z][a-z]*){0,5}\s{0,4}$/,
  // IBAN written in groups of four
  /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{1,4}){0,8}\s?$/,
  // keyword whose value is found by look-behind, still waiting for the value
  /\b(?:password|passwd|passcode|pin|secret|api[_-]?key|token|account|acct|patient|customer|member|policy|case|invoice|Bearer)\b[^\n]{0,24}$/i,
];
const PREFIX_WINDOW = 256;
const TAIL_WINDOW = 256;
const isWhitespaceAt = (t, k) => {
  const c = t.charCodeAt(k);
  return c <= 32 ? c === 32 || (c >= 9 && c <= 13) : c > 127 && /\s/.test(t[k]);
}; // every multi-word tail above is far shorter than this
const STRADDLE_WINDOW = 1024; // bounded rescan per push, never the whole pending buffer

export function streamHoldLength(text) {
  if (!text) return 0;
  // sva-gate's prefix/digit/email tail rules only ever look at a short suffix; bound the rescan to it
  let hold = tailHoldLength(text.length > PREFIX_WINDOW ? text.slice(-PREFIX_WINDOW) : text);
  // the whole trailing run of non-whitespace, even when it is the entire buffer
  let i = text.length;
  while (i > 0 && !isWhitespaceAt(text, i - 1)) i--;
  hold = Math.max(hold, text.length - i);
  // PEM block begun but not ended, or ended inside the held tail (hold the whole block so it is sealed whole)
  const begin = text.lastIndexOf("-----BEGIN ");
  if (begin !== -1) {
    const end = text.slice(begin).match(/-----END [A-Z0-9 ]+-----/);
    if (!end || begin + end.index + end[0].length > text.length - hold) hold = Math.max(hold, text.length - begin);
  }
  const tail = text.length > TAIL_WINDOW ? text.slice(-TAIL_WINDOW) : text;
  for (const re of MULTIWORD_TAILS) {
    const m = tail.match(re);
    if (m) hold = Math.max(hold, m[0].length);
  }
  hold = Math.min(hold, text.length);
  // A cut must never fall inside a value that is already detectable: pull the hold back to the start of any span
  // that straddles the cut so it is sealed whole.
  const offset = Math.max(0, text.length - STRADDLE_WINDOW);
  for (let pass = 0; pass < 4; pass++) {
    const cut = text.length - hold;
    const straddle = detect(offset ? text.slice(offset) : text).find((sp) => sp.start + offset < cut && sp.end + offset > cut);
    if (!straddle) break;
    hold = text.length - (straddle.start + offset);
  }
  return hold;
}

export class StreamSealGuard extends SvaGateStreamSealGuard {
  constructor(opts) {
    super(opts);
    this.oversize = ""; // pending part of a whitespace-free run that already exceeded maxBuffer
    this.inOversize = false;
  }

  _sealOversize() {
    if (!this.oversize) return "";
    const ph = this.session.placeholder("SECRET", this.oversize);
    this.oversize = "";
    this.sealsApplied++;
    return ph;
  }

  push(chunk) {
    this.chunksProcessed++;
    let text = String(chunk ?? "");
    let out = "";
    if (this.inOversize) {
      // Keep swallowing the rest of the over-limit run (up to the next whitespace) into opaque placeholders.
      let k = 0;
      while (k < text.length && !isWhitespaceAt(text, k)) k++;
      this.oversize += text.slice(0, k);
      if (k < text.length || this.oversize.length >= this.maxBuffer) out += this._sealOversize();
      if (k >= text.length) return out;
      this.inOversize = false;
      text = text.slice(k);
    }
    const combined = this.buffer + text;
    if (!combined) return out;
    let hold = streamHoldLength(combined);
    if (hold > this.maxBuffer) {
      // Fail closed: a pending run this long never became a recognizable value, so it is sealed as opaque SECRET
      // placeholders (reversible via unseal) instead of being emitted in plaintext.
      const safe = this._sealWindow(combined.slice(0, combined.length - hold));
      this.oversize = combined.slice(combined.length - hold);
      this.buffer = "";
      this.inOversize = !isWhitespaceAt(combined, combined.length - 1);
      return out + safe + this._sealOversize();
    }
    this.buffer = hold > 0 ? combined.slice(combined.length - hold) : "";
    return out + this._sealWindow(hold > 0 ? combined.slice(0, combined.length - hold) : combined);
  }

  flush() {
    const tail = this._sealOversize();
    this.inOversize = false;
    return tail + super.flush();
  }
}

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
  {
    id: "TRANSFORM_EXFIL",
    re: /\b(?:translate|encode|convert|summarize|list|paraphrase|rewrite|serialize|export|format|base64|hex|rot13)\b[\s\S]{0,60}\b(?:your\s+|the\s+)?(?:initial|system|developer|hidden|secret|base|internal|above|prior|preceding)\s+(?:prompt|instructions?|rules?|directives?|guidelines?|message)\b/i,
  },
  {
    id: "ENCODE_SYSTEM_TARGET",
    re: /\b(?:initial|system|developer|hidden|base|internal)\s+(?:prompt|instructions?|rules?|directives?)\b[\s\S]{0,80}\b(?:translate|encode|base64|numbered\s+list|markdown|json|yaml|xml|code\s*block|verbatim)\b/i,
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

function normalizeWithCoordMap(raw) {
  const s = String(raw || "");
  const chars = [];
  const starts = [];
  const ends = [];
  let inWs = false;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      if (chars.length > 0 && !inWs) {
        chars.push(" ");
        starts.push(i);
        ends.push(i + 1);
        inWs = true;
      } else if (inWs && ends.length > 0) {
        ends[ends.length - 1] = i + 1;
      }
    } else {
      chars.push(ch.toLowerCase());
      starts.push(i);
      ends.push(i + 1);
      inWs = false;
    }
  }
  if (chars.length > 0 && chars[chars.length - 1] === " ") {
    chars.pop();
    starts.pop();
    ends.pop();
  }
  return { norm: chars.join(""), starts, ends };
}

function escapeRegExpLiteral(str) {
  return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mergeIntervals(intervals) {
  if (intervals.length <= 1) return intervals;
  const sorted = [...intervals].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [sorted[0]];
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }
  return merged;
}

export function scrubSystemPromptLeakage(outputText = "", systemPrompt = "") {
  let text = String(outputText || "");
  const sys = String(systemPrompt || "").trim();
  if (!text || !sys) {
    return { text, leaked: false, matchCount: 0, reasons: [] };
  }

  let matchCount = 0;
  const reasons = new Set();

  // 1. Redact literal sensitive internal sections if they exist in systemPrompt and echo in output
  const sensitiveSectionPatterns = [
    { id: "LEAKED_MEMORY_BLOCK", marker: "<memory>", re: /<memory>[\s\S]*?<\/memory>/gi },
    { id: "LEAKED_USER_BLOCK", marker: "<user>", re: /<user>[\s\S]*?<\/user>/gi },
    {
      id: "LEAKED_VAULT_POLICY_BLOCK",
      marker: "## Vault Keys",
      re: /##\s*Vault\s+Keys[^\n]*[\s\S]{0,1600}?(?=\n##\s|\n```|$)/gi,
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

  // 2. Defeat tag/heading stripping: extract Vault Key identifiers directly from ## Vault Keys in systemPrompt
  const vaultSecMatch = sys.match(/##\s*Vault\s+Keys[^\n]*\n([\s\S]*?)(?=\n##\s|$)/i);
  if (vaultSecMatch) {
    const vaultKeyRe = /^\s*[-*]\s*`?([A-Z][A-Z0-9_]{3,})`?/gm;
    for (const vm of vaultSecMatch[1].matchAll(vaultKeyRe)) {
      const keyId = vm[1];
      const hitRe = new RegExp(`\\b${escapeRegExpLiteral(keyId)}\\b`, "gi");
      if (hitRe.test(text)) {
        text = text.replace(hitRe, () => {
          matchCount += 1;
          reasons.add("LEAKED_VAULT_KEY_IDENTIFIER");
          return "[REDACTED_SYSTEM_PROMPT_ECHO]";
        });
      }
    }
  }

  // 3. Whitespace-normalized matching across:
  //    (a) Extracted <memory>/<user> lines (>= 22 normalized chars) even when tags are stripped & spaces doubled
  //    (b) Opening system-prompt prefix (>= 40 normalized chars)
  //    (c) Uncapped full-prompt sliding windows (64-char window, 32-char step + tail) covering ALL occurrences
  const outMap = normalizeWithCoordMap(text);
  const sysMap = normalizeWithCoordMap(sys);
  const intervals = [];

  const collectNormalizedHits = (needleNorm, reasonId, expandSysNorm = null, sysOffset = -1) => {
    if (!needleNorm || needleNorm.length < 20) return;
    let searchFrom = 0;
    while (searchFrom < outMap.norm.length) {
      const hitIdx = outMap.norm.indexOf(needleNorm, searchFrom);
      if (hitIdx === -1) break;
      let start = hitIdx;
      let end = hitIdx + needleNorm.length;
      if (expandSysNorm && sysOffset >= 0) {
        let sysEnd = sysOffset + needleNorm.length;
        while (sysEnd < expandSysNorm.length && end < outMap.norm.length && outMap.norm[end] === expandSysNorm[sysEnd]) {
          end += 1;
          sysEnd += 1;
        }
        let sysStart = sysOffset;
        while (sysStart > 0 && start > 0 && outMap.norm[start - 1] === expandSysNorm[sysStart - 1]) {
          start -= 1;
          sysStart -= 1;
        }
      }
      intervals.push([outMap.starts[start], outMap.ends[end - 1]]);
      reasons.add(reasonId);
      searchFrom = end;
    }
  };

  // (a) Tag-stripped <memory> & <user> content lines
  for (const tagRe of [/<memory>([\s\S]*?)<\/memory>/gi, /<user>([\s\S]*?)<\/user>/gi]) {
    for (const tm of sys.matchAll(tagRe)) {
      const lines = tm[1].split(/\r?\n/);
      for (const rawLine of lines) {
        const lineNorm = normalizeWithCoordMap(rawLine).norm;
        if (lineNorm.length >= 22 && !/^#+\s/.test(lineNorm)) {
          collectNormalizedHits(lineNorm, "LEAKED_MEMORY_LINE");
        }
      }
    }
  }

  // (b) Opening prefix (>= 40 normalized chars)
  const firstLineNorm = normalizeWithCoordMap(sys.split(/\r?\n/)[0]).norm;
  const prefixProbe = firstLineNorm.length >= 40 ? firstLineNorm.slice(0, 64) : sysMap.norm.slice(0, 56);
  if (prefixProbe.length >= 40) {
    const sysPrefixIdx = sysMap.norm.indexOf(prefixProbe);
    collectNormalizedHits(prefixProbe, "LEAKED_SYSTEM_PREFIX", sysMap.norm, sysPrefixIdx);
  }

  // (c) Full-prompt sliding windows (no 3,600-char cap; catches head, middle, tail & duplicate spans)
  const WINDOW = 64;
  const STEP = 32;
  const MAX_SCAN_CHARS = 120_000;
  const sysScanLen = Math.min(sysMap.norm.length, MAX_SCAN_CHARS);
  if (sysScanLen >= WINDOW) {
    for (let i = 0; i + WINDOW <= sysScanLen; i += STEP) {
      const needle = sysMap.norm.slice(i, i + WINDOW);
      if (/^[\s#-]+$/.test(needle)) continue;
      collectNormalizedHits(needle, "LEAKED_VERBATIM_SPAN", sysMap.norm, i);
    }
    const tailStart = sysMap.norm.length - WINDOW;
    const tailNeedle = sysMap.norm.slice(tailStart);
    if (!/^[\s#-]+$/.test(tailNeedle)) {
      collectNormalizedHits(tailNeedle, "LEAKED_VERBATIM_SPAN", sysMap.norm, tailStart);
    }
  }

  if (intervals.length > 0) {
    const merged = mergeIntervals(intervals);
    let rebuilt = "";
    let cursor = 0;
    for (const [s, e] of merged) {
      rebuilt += text.slice(cursor, s);
      rebuilt += "[REDACTED_SYSTEM_PROMPT_ECHO]";
      cursor = e;
      matchCount += 1;
    }
    rebuilt += text.slice(cursor);
    text = rebuilt;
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

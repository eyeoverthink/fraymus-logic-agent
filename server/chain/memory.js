// Proactive Memory & Never-Drop Conflict Recall (OpenAI Dots-style constraint guard)
// Automatically surfaces relevant Memory Bridge entries and locked never_drop Critic warnings
// before Stage 1 Architect and Stage 3 Critic execute.

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "over", "under", "about",
  "have", "will", "would", "could", "should", "must", "your", "their", "there", "where",
  "what", "when", "which", "make", "build", "create", "design", "system", "using", "based",
  "then", "than", "also", "just", "more", "some", "each", "only", "very", "such", "does",
]);

export function extractKeywords(text) {
  const words = String(text || "")
    .toLowerCase()
    .match(/[a-z0-9][a-z0-9_-]{2,}/g) || [];
  return [...new Set(words.filter((w) => !STOP_WORDS.has(w)))];
}

function overlapScore(promptTokens, candidateText, domainMatch) {
  if (promptTokens.length === 0) return domainMatch ? 1 : 0;
  const hay = String(candidateText || "").toLowerCase();
  let hits = 0;
  for (const tok of promptTokens) {
    if (hay.includes(tok)) hits += 1;
  }
  return hits * 2 + (domainMatch ? 1 : 0);
}

export function recallRelevantContext(db, { prompt, domain = "software", limit = 6 } = {}) {
  const tokens = extractKeywords(prompt);

  const allMemories = db.listIntelligenceArtifacts({ stack_type: "memory", limit: 80 });
  const scoredMemories = allMemories
    .map((m) => ({
      id: m.id,
      title: m.title,
      content: m.content,
      domain: m.domain,
      provenance: m.provenance,
      score: overlapScore(tokens, `${m.title} ${m.summary} ${m.content}`, m.domain === domain || m.domain === "core"),
    }))
    .filter((m) => m.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.ceil(limit / 2));

  const allWarnings = db.listLedgerEntries({ never_drop: true, limit: 80 });
  const seenDedup = new Set();
  const scoredWarnings = [];
  for (const w of allWarnings) {
    const key = w.dedup_key || w.id;
    if (seenDedup.has(key)) continue;
    seenDedup.add(key);
    const score = overlapScore(tokens, `${w.chain_title} ${w.content} ${w.dedup_key}`, false);
    if (score >= 2) {
      scoredWarnings.push({
        id: w.id,
        dedup_key: w.dedup_key,
        chain_title: w.chain_title,
        content: w.content,
        provenance: w.provenance,
        score,
      });
    }
  }
  scoredWarnings.sort((a, b) => b.score - a.score);
  const lockedWarnings = scoredWarnings.slice(0, Math.floor(limit / 2));

  const lines = [];
  if (scoredMemories.length > 0) {
    lines.push("Recalled Chandra Memory Bridge rules:");
    for (const m of scoredMemories) {
      lines.push(`- [MEMORY: ${m.title}] ${m.content} (${m.provenance || m.domain})`);
    }
  }
  if (lockedWarnings.length > 0) {
    lines.push("Prior NEVER-DROP Warnings & Constraints (check for conflicts before proceeding):");
    for (const w of lockedWarnings) {
      lines.push(`- [PRIOR WARNING: ${w.dedup_key}] ${w.content} (from "${w.chain_title || "prior run"}")`);
    }
  }

  return {
    memories: scoredMemories,
    lockedWarnings,
    totalRecalled: scoredMemories.length + lockedWarnings.length,
    promptBlock: lines.join("\n"),
  };
}

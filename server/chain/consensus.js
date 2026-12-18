// Unified JEV (Joint Evidence Verification) Consensus Engine.
// Fail-closed: empty or unverified vote panels are never auto-approved.

export function computeJevConsensus(votes, threshold = 0.8) {
  const safeThreshold = Math.min(0.99, Math.max(0.5, Number(threshold) || 0.8));

  if (!Array.isArray(votes) || votes.length === 0) {
    return { jev_score: 0, jev_status: "disputed" };
  }

  let totalWeight = 0;
  let weightedApproval = 0;
  let hasRejectVeto = false;
  let hasDispute = false;

  let excluded = 0;
  for (const v of votes) {
    // G50.6 integrity: genuine zero confidence stays zero. Invalid confidence
    // (missing, non-numeric, NaN) excludes the vote from the panel entirely —
    // never silently inflated to a default. An emptied panel fails closed below.
    const rawConf = Number(v.confidence);
    if (v.confidence === undefined || v.confidence === null || !Number.isFinite(rawConf)) {
      excluded += 1;
      continue;
    }
    const weight = Math.max(0.1, Number(v.weight ?? v.jev_weight ?? 1.0) || 1.0);
    const conf = Math.min(1, Math.max(0, rawConf));
    totalWeight += weight;

    if (v.verdict === "approve") {
      weightedApproval += weight * conf;
    } else if (v.verdict === "revise") {
      weightedApproval += weight * conf * 0.45;
    } else if (v.verdict === "dispute") {
      hasDispute = true;
      weightedApproval += weight * conf * 0.25;
    } else if (v.verdict === "reject") {
      hasRejectVeto = true;
    }
  }

  if (totalWeight === 0) {
    return { jev_score: 0, jev_status: "disputed", panel_size: 0, excluded };
  }

  // G50.6 integrity: compare at full precision. Rounding is for display only —
  // a 0.795 must never pass a 0.8 gate because it formats as 0.8.
  const rawScore = weightedApproval / totalWeight;
  const score = Number(rawScore.toFixed(2));
  const status = hasRejectVeto
    ? "rejected"
    : hasDispute
    ? "disputed"
    : rawScore >= safeThreshold
    ? "approved"
    : "disputed";

  return { jev_score: score, jev_status: status, panel_size: votes.length - excluded, excluded };
}

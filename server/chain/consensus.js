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

  for (const v of votes) {
    const weight = Math.max(0.1, Number(v.weight ?? v.jev_weight ?? 1.0) || 1.0);
    const conf = Math.min(1, Math.max(0, Number(v.confidence) || 0.8));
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

  const score = Number((weightedApproval / Math.max(0.1, totalWeight)).toFixed(2));
  const status = hasRejectVeto
    ? "rejected"
    : hasDispute
    ? "disputed"
    : score >= safeThreshold
    ? "approved"
    : "disputed";

  return { jev_score: score, jev_status: status };
}

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldAlert, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const STATUS_BADGE_STYLES = {
  approved: "bg-stack-bg text-stack-fg border-stack-border/40",
  disputed: "bg-review-bg text-review-fg border-review-border/40",
  rejected: "bg-destructive/15 text-destructive border-destructive/40",
  pending: "bg-muted text-muted-foreground border-border",
};

const VOTE_BADGE_STYLES = {
  approve: "bg-stack-bg text-stack-fg border-stack-border/30",
  dispute: "bg-review-bg text-review-fg border-review-border/35",
  revise: "bg-ledger-bg text-ledger-fg border-ledger-border/35",
  reject: "bg-destructive/15 text-destructive border-destructive/35",
};

export function IndependentReviewCard({
  runId,
  jevScore = 0,
  jevStatus = "pending",
  jevThreshold = 0.8,
  votes = [],
  promotedArtifact = null,
  isSample = false,
  onCastVote,
}) {
  const [rationale, setRationale] = useState("");
  const [submitting, setSubmitting] = useState(null);

  async function handleVote(verdict) {
    if (!runId || isSample) return;
    setSubmitting(verdict);
    try {
      await onCastVote({ verdict, rationale: rationale.trim() });
      setRationale("");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <Card className="border-review-border/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            {jevStatus === "disputed" || jevStatus === "rejected" ? (
              <ShieldAlert className="w-4 h-4 text-review-border" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-review-border" />
            )}
            Independent Review
          </CardTitle>
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-mono uppercase",
              STATUS_BADGE_STYLES[jevStatus] || STATUS_BADGE_STYLES.pending
            )}
          >
            {jevScore ? `${Math.round(jevScore * 100)}% ` : ""}
            {jevStatus}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Isolated weighted JEV voting (threshold ≥ {Math.round((jevThreshold || 0.8) * 100)}%)
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="space-y-2.5">
          {votes.map((vote, idx) => (
            <div
              key={`${vote.reviewer}-${idx}`}
              className="rounded-lg border border-border bg-card p-3 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground truncate">
                  {vote.reviewer}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {vote.weight && (
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {Number(vote.weight).toFixed(1)}x
                    </span>
                  )}
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-mono",
                      VOTE_BADGE_STYLES[vote.verdict] || VOTE_BADGE_STYLES.approve
                    )}
                  >
                    {Math.round((vote.confidence || 0.9) * 100)}% {vote.verdict}
                  </Badge>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {vote.rationale}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-border space-y-2.5">
          <div className="text-xs font-medium text-foreground">Cast Human JEV Vote</div>
          <Input
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Optional rationale for approve or dispute..."
            className="h-8 text-xs"
            disabled={Boolean(submitting) || isSample}
          />
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 border-stack-border/40 bg-stack-bg/40 text-stack-fg hover:bg-stack-bg"
              disabled={Boolean(submitting) || isSample}
              onClick={() => handleVote("approve")}
            >
              {submitting === "approve" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ThumbsUp className="w-3.5 h-3.5" />
              )}
              Approve
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 border-review-border/40 bg-review-bg/50 text-review-fg hover:bg-review-bg"
              disabled={Boolean(submitting) || isSample}
              onClick={() => handleVote("dispute")}
            >
              {submitting === "dispute" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ThumbsDown className="w-3.5 h-3.5" />
              )}
              Dispute
            </Button>
          </div>

          {jevStatus === "approved" && (
            <div className="flex items-center gap-1.5 rounded-md bg-stack-bg/50 border border-stack-border/30 px-2.5 py-1.5 text-[11px] text-stack-fg">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {promotedArtifact
                  ? `Final artifact promoted: ${promotedArtifact.title}`
                  : "Consensus approved · Final artifact verified in Chandra Stack"}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default IndependentReviewCard;

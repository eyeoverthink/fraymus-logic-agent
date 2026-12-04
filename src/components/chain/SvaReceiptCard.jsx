import { useEffect, useState } from "react";
import { CheckCircle2, Download, Fingerprint, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function safeParse(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function SvaReceiptCard({ run }) {
  const [verifying, setVerifying] = useState(false);
  const [liveResult, setLiveResult] = useState(null);

  useEffect(() => {
    setLiveResult(null);
  }, [run?.id, run?.receipt_json]);

  const svaMeta = safeParse(run?.sva_meta_json);
  const receipt = safeParse(run?.receipt_json);

  if (!receipt && !svaMeta) return null;

  async function handleVerify() {
    if (!run?.id || String(run.id).startsWith("sample-")) return;
    setVerifying(true);
    try {
      const res = await api.verifyRunReceipt(run.id);
      setLiveResult(res);
      if (res.ok) {
        toast.success("Ed25519 SVA-ER/1 receipt & OPEG/1 gate cryptographically verified");
      } else {
        toast.error(res.reason || "Receipt verification failed");
      }
    } catch (err) {
      toast.error(err?.message || "Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  function handleDownload() {
    if (!receipt) return;
    const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sva-er1-${run.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const merkleRoot = receipt?.statement?.merkleRoot || svaMeta?.merkleRoot || "";
  const entryCount = receipt?.entries?.length || svaMeta?.entryCount || 0;
  const opegGate = liveResult?.opegGate?.gate || svaMeta?.opegGate || "pass";
  const jevCompliant = svaMeta?.jevCompliance?.ok;
  const membrane = svaMeta?.membrane;

  return (
    <Card className="border-stage-border/35 bg-stage-bg/15">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm flex items-center gap-2 text-stage-fg">
            <Fingerprint className="w-4 h-4 text-stage-border" />
            SVA-ER/1 Execution Receipt
          </CardTitle>
          <Badge variant="outline" className="text-[10px] font-mono bg-card">
            OPEG/1: {opegGate}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Ed25519 + RFC 6962 Merkle proof via <code className="font-mono">@eyeoverthink/sva-gate</code>
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2.5 text-xs">
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-1 font-mono text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Agency FX-ID</span>
            <span className="text-foreground truncate">{svaMeta?.fxId || "ed25519"}</span>
          </div>
          {merkleRoot && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Merkle Root</span>
              <span className="text-foreground truncate" title={merkleRoot}>
                {merkleRoot.slice(0, 14)}…{merkleRoot.slice(-8)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Signed Entries</span>
            <span className="text-foreground">{entryCount} (RFC 6962)</span>
          </div>
          {jevCompliant !== undefined && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">SVA-JEV/1 Rule</span>
              <span className={jevCompliant ? "text-stack-fg" : "text-review-fg"}>
                {jevCompliant ? "compliant" : "escalated"}
              </span>
            </div>
          )}
          {membrane && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Privacy Membrane</span>
              <span className="text-foreground">
                {membrane.sealedCount || 0} sealed · {membrane.auditClean ? "clean" : "blocked"}
              </span>
            </div>
          )}
          {svaMeta?.recalled?.total > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Proactive Recall</span>
              <span className="text-engine-fg">
                {svaMeta.recalled.total} constraint(s)
              </span>
            </div>
          )}
          {svaMeta?.modelsUsed?.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Models</span>
              <span className="text-foreground truncate max-w-[160px]" title={svaMeta.modelsUsed.join(", ")}>
                {svaMeta.modelsUsed.join(", ")}
              </span>
            </div>
          )}
        </div>

        {liveResult && (
          <div
            className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] ${
              liveResult.ok
                ? "bg-stack-bg/60 border-stack-border/40 text-stack-fg"
                : "bg-review-bg/60 border-review-border/40 text-review-fg"
            }`}
          >
            {liveResult.ok ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {liveResult.ok
                ? `Verified: ${liveResult.receiptCheck?.outcome} · deliverable ${liveResult.receiptCheck?.deliverable}`
                : liveResult.reason || "Verification failed"}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="bg-card h-7 text-xs gap-1"
            disabled={verifying}
            onClick={handleVerify}
          >
            {verifying ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <ShieldCheck className="w-3 h-3" />
            )}
            Verify Offline
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="bg-card h-7 text-xs gap-1"
            onClick={handleDownload}
          >
            <Download className="w-3 h-3" />
            Receipt JSON
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

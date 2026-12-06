import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export default function SvaSecurityHubPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);

  const [judgeSource, setJudgeSource] = useState("");
  const [judgeDraft, setJudgeDraft] = useState("");
  const [judgeResult, setJudgeResult] = useState(null);
  const [judging, setJudging] = useState(false);

  const [replayProtection, setReplayProtection] = useState(true);
  const [attackResult, setAttackResult] = useState(null);
  const [attacking, setAttacking] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getSvaSecurityHubContext();
        setCtx(data);
        setScanInput(data.sample_payloads?.security_scan || "");
        setJudgeSource(data.sample_payloads?.judge_source || "");
        setJudgeDraft(data.sample_payloads?.judge_draft || "");
        // Pre-run 14-Attack Lab & unified scan so dashboard opens with rich verified telemetry
        const [sRes, jRes, aRes] = await Promise.all([
          api.runSvaSecurityScan({ text: data.sample_payloads?.security_scan || "" }),
          api.runSvaEpistemicJudge({
            source_text: data.sample_payloads?.judge_source || "",
            draft_text: data.sample_payloads?.judge_draft || "",
            plant_fake_trap: true,
          }),
          api.runSva14Attacks({ replayProtection: true }),
        ]);
        setScanResult(sRes.scan);
        setJudgeResult(jRes.audit);
        setAttackResult(aRes.lab);
      } catch (err) {
        toast.error(err.message || "Failed to load SVA Security Hub");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleScan() {
    setScanning(true);
    try {
      const { scan } = await api.runSvaSecurityScan({ text: scanInput });
      setScanResult(scan);
      toast.success(`SVA v2.1 Scan complete: ${scan.threat_level}`);
    } catch (err) {
      toast.error(err.message || "Scan failed");
    } finally {
      setScanning(false);
    }
  }

  async function handleJudge() {
    setJudging(true);
    try {
      const { audit } = await api.runSvaEpistemicJudge({
        source_text: judgeSource,
        draft_text: judgeDraft,
        plant_fake_trap: true,
      });
      setJudgeResult(audit);
      toast.success(`Epistemic Judge verdict: ${audit.verdict}`);
    } catch (err) {
      toast.error(err.message || "Judge failed");
    } finally {
      setJudging(false);
    }
  }

  async function handleAttacks(nextReplay = replayProtection) {
    setAttacking(true);
    try {
      const { lab } = await api.runSva14Attacks({ replayProtection: nextReplay });
      setAttackResult(lab);
      toast.success(`14-Attack Lab: ${lab.passed_count}/${lab.total_attacks} defended`);
    } catch (err) {
      toast.error(err.message || "Attack lab failed");
    } finally {
      setAttacking(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading SVA v2.1 Security Hub &amp; Epistemic Judge...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Banner + Open Agentic Web & 6-Tool MCP Bar */}
      <Card className="border-indigo-500/35">
        <CardHeader className="pb-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-500" />
                SVA v2.1 Security Hub, Epistemic Judge &amp; Open Agentic Web (v6.7.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Split-Token StreamSealGuard + Hidden Unicode Stego Quarantine + Spoken-PII Voice Shield + L0 CVE Scanner + Calibrated Epistemic Judge + 14-Attack Adversarial Lab + A2A/NANDA Discovery &amp; 6-Tool Stdio MCP Server.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/35">
                {ctx?.agency_fx_id}
              </Badge>
              <a
                href="/.well-known/agent-card.json"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-mono hover:bg-muted"
              >
                <ExternalLink className="w-3 h-3" /> /.well-known/agent-card.json
              </a>
              <Button
                size="sm"
                variant="outline"
                className="h-6 text-[10px] font-mono px-2"
                onClick={() => {
                  navigator.clipboard?.writeText(ctx?.mcp_server_command || "node server/sva-mcp.mjs");
                  toast.success("MCP server command copied");
                }}
              >
                <Terminal className="w-3 h-3 mr-1" /> <Copy className="w-2.5 h-2.5 mr-1" /> {ctx?.mcp_server_command}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Unified Security Scanner + Calibrated Epistemic Judge */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="border-rose-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-500" />
                  StreamSeal + Unicode Stego + Voice Shield + L0 CVE Scanner
                </span>
                {scanResult && (
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-mono ${
                      scanResult.threat_level === "CRITICAL_QUARANTINED"
                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40"
                        : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                    }`}
                  >
                    {scanResult.threat_level}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Textarea
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                rows={2}
                className="text-xs font-mono"
              />
              <Button onClick={handleScan} disabled={scanning} size="sm" className="bg-rose-600 hover:bg-rose-700 text-white text-xs">
                {scanning ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5 mr-1.5" />}
                Run 4-Layer SVA v2.1 Security &amp; Voice-PII Scan
              </Button>

              {scanResult && (
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px]">
                    <div className="rounded border p-1.5 bg-muted/20">
                      <div className="text-muted-foreground">Stego / Inject</div>
                      <div className="font-semibold">{scanResult.stego.hidden_char_count} chars · {scanResult.stego.injection_hits.length} hits</div>
                    </div>
                    <div className="rounded border p-1.5 bg-muted/20">
                      <div className="text-muted-foreground">Voice Shield</div>
                      <div className="font-semibold">{scanResult.voice_shield.converted_runs} spoken PII</div>
                    </div>
                    <div className="rounded border p-1.5 bg-muted/20">
                      <div className="text-muted-foreground">StreamSeal</div>
                      <div className="font-semibold">{scanResult.stream_seal.sealed_count} sealed · RT {scanResult.stream_seal.strict_unseal_roundtrip_ok ? "✓" : "✗"}</div>
                    </div>
                    <div className="rounded border p-1.5 bg-muted/20">
                      <div className="text-muted-foreground">L0 CVE Rules</div>
                      <div className="font-semibold">{scanResult.l0_scanner.finding_count} flagged</div>
                    </div>
                  </div>
                  <div className="rounded border bg-muted/30 p-2 font-mono text-[11px] break-all">
                    <span className="text-muted-foreground">Safe Sealed Output: </span>
                    {scanResult.safe_for_tts_and_llm}
                  </div>
                  {scanResult.l0_scanner.findings?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {scanResult.l0_scanner.findings.map((f, i) => (
                        <Badge key={i} variant="destructive" className="text-[10px] font-mono">
                          {f.rule} ({f.cve}) · fnv:{f.chain_hash.slice(0, 8)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-amber-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-amber-500" />
                  Calibrated Epistemic Judge (Wilson CI · Planted-Fake Trap · new_terms)
                </span>
                {judgeResult && (
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {judgeResult.verdict} · CI [{judgeResult.wilson_ci_95.low}–{judgeResult.wilson_ci_95.high}]
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-medium text-muted-foreground">Authoritative Source Text</label>
                  <Textarea value={judgeSource} onChange={(e) => setJudgeSource(e.target.value)} rows={2} className="text-xs mt-0.5" />
                </div>
                <div>
                  <label className="text-[10px] font-medium text-muted-foreground">AI Draft / Claim to Audit</label>
                  <Textarea value={judgeDraft} onChange={(e) => setJudgeDraft(e.target.value)} rows={2} className="text-xs mt-0.5" />
                </div>
              </div>
              <Button onClick={handleJudge} disabled={judging} size="sm" variant="outline" className="text-xs">
                {judging ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Scale className="w-3.5 h-3.5 mr-1.5" />}
                Run Epistemic Audit (SVA-JEV/1)
              </Button>
              {judgeResult && (
                <div className="rounded border p-2 bg-muted/20 text-[11px] font-mono space-y-1">
                  <div className="flex flex-wrap gap-2">
                    <span>Quotes Verified: {judgeResult.quote_checks.filter((q) => q.verified_verbatim).length}/{judgeResult.quote_checks.length}</span>
                    <span>Planted-Fake Trap: {judgeResult.planted_fake_trap.caught ? "CAUGHT ✓" : "MISSED ✗"}</span>
                    <span>Label: {judgeResult.epistemic_label}</span>
                  </div>
                  {judgeResult.invented_terms.length > 0 && (
                    <div className="text-amber-600 dark:text-amber-400">
                      Invented new_terms caught: {judgeResult.invented_terms.join(", ")}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Deterministic 14-Attack Adversarial HMAC Lab */}
        <Card className="lg:col-span-5 border-emerald-500/30">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> 14-Attack Adversarial HMAC Lab
              </CardTitle>
              {attackResult && (
                <Badge
                  variant="outline"
                  className={`text-[10px] font-mono ${
                    attackResult.all_defended
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
                  }`}
                >
                  {attackResult.passed_count}/{attackResult.total_attacks} Defended
                </Badge>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={replayProtection}
                  onChange={(e) => {
                    const v = e.target.checked;
                    setReplayProtection(v);
                    handleAttacks(v);
                  }}
                />
                Replay &amp; Nonce Protection
              </label>
              <Button size="sm" variant="outline" className="h-6 text-[11px]" onClick={() => handleAttacks(replayProtection)} disabled={attacking}>
                Re-Run 14 Attacks
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-1 max-h-[430px] overflow-y-auto">
            {(attackResult?.attacks || []).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 rounded border px-2 py-1 text-[11px] bg-background">
                <div className="min-w-0">
                  <span className="font-mono text-muted-foreground mr-1.5">#{String(a.id).padStart(2, "0")}</span>
                  <span className="font-medium">{a.name}</span>
                  {a.detail && <div className="text-[10px] font-mono text-muted-foreground">{a.detail}</div>}
                </div>
                {a.blocked ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

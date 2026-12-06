import { useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  Brain,
  CheckCircle2,
  Cpu,
  GitBranch,
  Loader2,
  Search,
  ShieldCheck,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function IntelligenceLoopPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  // Think loop state
  const [thinkGoal, setThinkGoal] = useState("Redact Legacy API Key Prefix");
  const [thinkInput, setThinkInput] = useState("token=sk-legacy-12345 ready");
  const [thinkPattern, setThinkPattern] = useState("sk-legacy-[0-9]+");
  const [thinkReplace, setThinkReplace] = useState("[REDACTED]");
  const [thinkResult, setThinkResult] = useState(null);

  // Offline Cited Knowledge state
  const [kbQuery, setKbQuery] = useState("How does HTTP 206 streaming and Ed25519 verification work?");
  const [kbResult, setKbResult] = useState(null);

  // Antigravity Cache Meter & GEMINI.md Doctor state
  const [cacheMeter, setCacheMeter] = useState(null);
  const [doctorInput, setDoctorInput] = useState("");
  const [doctorResult, setDoctorResult] = useState(null);

  async function refresh() {
    try {
      const [data, cm] = await Promise.all([
        api.getIntelligenceLoopContext(),
        api.getCacheMeterSummary().catch(() => null),
      ]);
      setCtx(data);
      if (cm) {
        setCacheMeter(cm);
        if (!doctorResult && cm.workspace_doctor?.audit) setDoctorResult(cm.workspace_doctor.audit);
      }
      const q = await api.queryOfflineKnowledge({ query: kbQuery });
      setKbResult(q.result);
    } catch (err) {
      toast.error(err.message || "Failed to load Intelligence Loop v7.0");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRunThink() {
    setBusy("think");
    try {
      const { think } = await api.runThinkSelfRepairLoop({
        target_goal_name: thinkGoal,
        target_input: thinkInput,
        expect_includes: thinkReplace,
        expect_not_includes: "sk-legacy-12345",
        candidate_pattern: thinkPattern,
        candidate_replacement: thinkReplace,
      });
      setThinkResult(think);
      toast.success(
        think.committed
          ? `Think Loop COMMITTED rewrite (${think.operator_count} ops · ${think.goal_count} verified goals)`
          : `Think Loop complete (${think.trace[think.trace.length - 1]?.status})`
      );
      await refresh();
    } catch (err) {
      toast.error(err.message || "Think loop failed");
    } finally {
      setBusy("");
    }
  }

  async function handleQueryKb() {
    setBusy("kb");
    try {
      const { result } = await api.queryOfflineKnowledge({ query: kbQuery });
      setKbResult(result);
    } catch (err) {
      toast.error(err.message || "Knowledge query failed");
    } finally {
      setBusy("");
    }
  }

  async function handleRunDoctor() {
    setBusy("doctor");
    try {
      const res = await api.runGeminiMdDoctor(doctorInput.trim() ? { content: doctorInput } : {});
      const audit = res.audit || res.workspace_doctor?.audit;
      setDoctorResult(audit);
      toast.success(
        audit?.cache_safe
          ? `GEMINI.md Doctor: ${audit.score}/100 · Cache-Safe (${audit.issue_count} issues)`
          : `GEMINI.md Doctor flagged ${audit?.issue_count || 0} cache/token issue(s)`
      );
    } catch (err) {
      toast.error(err.message || "GEMINI.md Doctor failed");
    } finally {
      setBusy("");
    }
  }

  async function handleRecordSamplePlaybookTurn() {
    setBusy("meter");
    try {
      await api.recordCacheMeterTurn({
        session_id: "playbook-demo",
        label: `Turn ${(cacheMeter?.turn_count || 0) + 1}`,
        model: "gemini-3-pro",
        effort: "medium",
        mcp_count: 1,
        new_input: (cacheMeter?.turn_count || 0) === 0 ? 23_300 : 5_100,
        cached_read: (cacheMeter?.turn_count || 0) === 0 ? 0 : 44_500,
        thinking: 460,
        output: 340,
      });
      const cm = await api.getCacheMeterSummary();
      setCacheMeter(cm);
      toast.success("Logged cost-weighted turn to Antigravity Cache Meter");
    } catch (err) {
      toast.error(err.message || "Failed to log turn");
    } finally {
      setBusy("");
    }
  }

  async function handleProbePool() {
    setBusy("pool");
    try {
      const { model_pool } = await api.probeModelPool();
      setCtx((prev) => (prev ? { ...prev, model_pool } : prev));
      toast.success(`Model Pool measured: fastest=${model_pool.selected_fastest}`);
    } catch (err) {
      toast.error(err.message || "Model pool probe failed");
    } finally {
      setBusy("");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Initializing FRAYMUS v7.0.0 Intelligence Loop &amp; RFC 6962 Merkle Vault...
      </div>
    );
  }

  const pool = ctx?.model_pool || { nodes: [], selected_fastest: "" };
  const merkle = ctx?.merkle_vault || {};
  const thinkState = ctx?.think_state || { operator_count: 0, goal_count: 0 };

  return (
    <div className="space-y-3">
      <Card className="border-violet-500/35">
        <CardHeader className="py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Brain className="w-5 h-5 text-violet-500 shrink-0" />
                Intelligence Loop, Measured Model Pool, Cited Knowledge &amp; RFC 6962 Merkle Vault (v7.0.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Regression-Gated Think Loop (compile &rarr; run &rarr; miss &rarr; rewrite &rarr; replay &rarr; commit) · Measured Model-Pool Latency Router &amp; Goal Engine · Offline Cited Knowledge Base (8s circuit breaker) · Pinned-Key RFC 6962 Merkle Inclusion Proofs.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35">
                <ShieldCheck className="w-3 h-3 mr-1" /> Merkle Proof: {merkle.inclusion_verified ? "PINNED ✓" : "CHECK"}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                {thinkState.operator_count} Ops · {thinkState.goal_count} Verified Goals
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Regression-Gated Think Loop + Offline Cited Knowledge Base */}
        <div className="lg:col-span-7 space-y-3">
          <Card className="border-violet-500/30">
            <CardHeader className="py-3 pb-2">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 min-w-0">
                  <GitBranch className="w-4 h-4 text-violet-500 shrink-0" />
                  <span className="truncate">Regression-Gated &ldquo;Think&rdquo; Loop (Miss &rarr; Rewrite &rarr; Replay &rarr; Commit)</span>
                </span>
                <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">Zero-Regression Guard</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pb-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-medium text-muted-foreground">Target Goal Name</label>
                  <Input value={thinkGoal} onChange={(e) => setThinkGoal(e.target.value)} className="h-7 text-xs mt-0.5" />
                </div>
                <div>
                  <label className="text-[10px] font-medium text-muted-foreground">Test Input String</label>
                  <Input value={thinkInput} onChange={(e) => setThinkInput(e.target.value)} className="h-7 text-xs mt-0.5 font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
                <div>
                  <label className="text-[10px] font-medium text-muted-foreground">Candidate Regex</label>
                  <Input value={thinkPattern} onChange={(e) => setThinkPattern(e.target.value)} className="h-7 text-xs mt-0.5 font-mono" />
                </div>
                <div>
                  <label className="text-[10px] font-medium text-muted-foreground">Replacement</label>
                  <Input value={thinkReplace} onChange={(e) => setThinkReplace(e.target.value)} className="h-7 text-xs mt-0.5 font-mono" />
                </div>
                <Button onClick={handleRunThink} disabled={busy === "think"} size="sm" className="h-7 px-3 text-xs whitespace-nowrap shrink-0 bg-violet-600 hover:bg-violet-700 text-white">
                  {busy === "think" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Brain className="w-3.5 h-3.5 mr-1" />}
                  Run Think Cycle
                </Button>
              </div>
              {thinkResult && (
                <div className="rounded border p-2 bg-muted/20 space-y-1 text-[11px] font-mono">
                  {(thinkResult.trace || []).map((t, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2">
                      <span><strong>{t.phase}</strong>: {t.detail}</span>
                      <Badge variant="outline" className="text-[9px] shrink-0">{t.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-sky-500/30">
            <CardHeader className="py-3 pb-2">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 min-w-0">
                  <BookOpen className="w-4 h-4 text-sky-500 shrink-0" />
                  <span className="truncate">Offline Cited Knowledge Base (8s Circuit Breaker)</span>
                </span>
                {kbResult && (
                  <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                    {kbResult.corpus_sections} sections · {kbResult.elapsed_ms}ms
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pb-3">
              <div className="flex gap-2">
                <Input value={kbQuery} onChange={(e) => setKbQuery(e.target.value)} className="h-8 text-xs" />
                <Button onClick={handleQueryKb} disabled={busy === "kb"} size="sm" className="h-8 px-3 text-xs whitespace-nowrap bg-sky-600 hover:bg-sky-700 text-white shrink-0">
                  <Search className="w-3.5 h-3.5 mr-1" /> Cite Local Docs
                </Button>
              </div>
              {kbResult && (
                <div className="space-y-1.5 text-xs">
                  <div className="rounded border p-2 bg-muted/30 text-[11px] leading-relaxed">
                    {kbResult.answer}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(kbResult.citations || []).map((c, idx) => (
                      <Badge key={idx} variant="outline" className="text-[10px] font-mono max-w-full truncate">
                        [{idx + 1}] {c.source} § {c.heading}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Measured Model Pool + Evidence Goal Engine + Pinned RFC 6962 Merkle Vault */}
        <div className="lg:col-span-5 space-y-3">
          <Card className="border-emerald-500/30">
            <CardHeader className="py-3 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm flex items-center gap-1.5 min-w-0">
                  <Cpu className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">Measured Model-Pool Router</span>
                </CardTitle>
                <Button size="sm" variant="outline" className="h-6 px-2 text-[10px] whitespace-nowrap shrink-0" onClick={handleProbePool} disabled={busy === "pool"}>
                  <Activity className="w-3 h-3 mr-1" /> Re-Measure
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-1.5 pb-3">
              {(pool.nodes || []).map((n) => (
                <div key={n.id} className="rounded border p-2 text-xs flex items-center justify-between gap-2 bg-background">
                  <div className="min-w-0">
                    <div className="font-semibold text-[11px] truncate">{n.name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground truncate">
                      {n.endpoint} · {n.latency_ms != null ? `${n.latency_ms}ms` : "offline"}
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={`text-[9px] font-mono shrink-0 ${
                      n.status === "ACTIVE"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                        : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                    }`}
                  >
                    {n.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="py-3 pb-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Target className="w-4 h-4 text-amber-500 shrink-0" /> Evidence-Citing Goal Engine
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 pb-3">
              {(ctx?.proposed_goals || []).map((g, i) => (
                <div key={i} className="rounded border p-2 text-xs bg-muted/20 space-y-0.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[9px] font-mono shrink-0">{g.priority}</Badge>
                    <span>{g.title}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">{g.evidence}</p>
                  <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">Done when: {g.done_when}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-emerald-500/35 bg-emerald-500/5">
            <CardContent className="p-3 space-y-1 text-[11px] font-mono">
              <div className="font-semibold flex items-center justify-between gap-2 text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1 min-w-0">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Pinned-Key RFC 6962 Merkle Vault</span>
                </span>
                <span className="whitespace-nowrap shrink-0">{merkle.file_count} files · depth {merkle.proof_depth}</span>
              </div>
              <div className="truncate text-[10px] text-muted-foreground">Root: {merkle.merkle_root_sha256}</div>
              <div className="truncate text-[10px]">
                Proven File: <strong>{merkle.proven_file?.name}</strong> · Key Pinned: {merkle.pinned_key_match ? "OK ✓" : "FAIL"}
              </div>
            </CardContent>
          </Card>

          {/* Antigravity Token Cache Meter & GEMINI.md Doctor */}
          <Card className="border-amber-500/35 bg-amber-500/5">
            <CardHeader className="py-3 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm flex items-center gap-1.5 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="truncate">Antigravity Cache Meter &amp; GEMINI.md Doctor</span>
                </CardTitle>
                <div className="flex items-center gap-1 shrink-0">
                  <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={handleRecordSamplePlaybookTurn} disabled={busy === "meter"}>
                    + Log Turn
                  </Button>
                  <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={handleRunDoctor} disabled={busy === "doctor"}>
                    Run Doctor
                  </Button>
                </div>
              </div>
              <CardDescription className="text-[11px]">
                Cost-weighted formula: <code>new + 0.05×cached + thinking + output</code> (95% cache discount; 3.1× playbook savings).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 pb-3 text-xs">
              {cacheMeter && (
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                  <div className="rounded border bg-background p-1.5">
                    <div className="text-[10px] text-muted-foreground">Cache Reuse</div>
                    <div className="font-bold text-emerald-500">{cacheMeter.aggregate?.cache_hit_pct ?? 0}%</div>
                  </div>
                  <div className="rounded border bg-background p-1.5">
                    <div className="text-[10px] text-muted-foreground">Cost-Weighted</div>
                    <div className="font-bold">{((cacheMeter.aggregate?.cost_weighted_tokens || 0) / 1000).toFixed(1)}k</div>
                  </div>
                  <div className="rounded border bg-background p-1.5">
                    <div className="text-[10px] text-muted-foreground">Workspace Doctor</div>
                    <div className={`font-bold ${doctorResult?.cache_safe ? "text-emerald-500" : "text-amber-500"}`}>
                      {doctorResult ? `${doctorResult.score}/100` : "—"}
                    </div>
                  </div>
                </div>
              )}
              <Input
                value={doctorInput}
                onChange={(e) => setDoctorInput(e.target.value)}
                placeholder="Paste GEMINI.md text to audit (or leave blank to scan repo GEMINI.md)"
                className="h-7 text-[11px]"
              />
              {doctorResult && (
                <div className="rounded border bg-background p-2 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between font-mono">
                    <span className={doctorResult.cache_safe ? "text-emerald-600 dark:text-emerald-400 font-semibold" : "text-amber-600 font-semibold"}>
                      {doctorResult.cache_safe ? "CACHE-SAFE ✓" : "CACHE RISK ⚠"} ({doctorResult.estimated_tokens} tok)
                    </span>
                    <span className="text-muted-foreground">{doctorResult.issue_count} issue(s)</span>
                  </div>
                  {(doctorResult.issues || []).slice(0, 3).map((iss, i) => (
                    <div key={i} className="text-[10px] text-amber-700 dark:text-amber-300">
                      • [{iss.code}] {iss.message}
                    </div>
                  ))}
                  {cacheMeter?.workspace_doctor?.lazy_rules?.length > 0 && (
                    <div className="text-[10px] font-mono text-muted-foreground truncate">
                      Lazy rules: {cacheMeter.workspace_doctor.lazy_rules.join(", ")}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

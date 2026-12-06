import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Fingerprint,
  GitBranch,
  Loader2,
  MessageSquarePlus,
  ShieldCheck,
  SkipForward,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function safeJson(raw, fallback = null) {
  if (!raw) return fallback;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function hasHumanVote(run) {
  const votes = safeJson(run.review_votes_json, []);
  return Array.isArray(votes) && votes.some((v) => String(v.reviewer || "").includes("(Human Reviewer)"));
}

export default function ApproveQueuePage() {
  const [runs, setRuns] = useState([]);
  const [mediaJobs, setMediaJobs] = useState([]);
  const [ledgerByRun, setLedgerByRun] = useState({});
  const [filter, setFilter] = useState("pending");
  const [index, setIndex] = useState(0);
  const [rationale, setRationale] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(null);
  const [decidingMediaId, setDecidingMediaId] = useState(null);
  const [recentPremiere, setRecentPremiere] = useState(null);
  const [annotationsByRun, setAnnotationsByRun] = useState({});
  const [annText, setAnnText] = useState("");
  const [annSection, setAnnSection] = useState("output");
  const [annSeverity, setAnnSeverity] = useState("note");
  const [savingAnn, setSavingAnn] = useState(false);
  const [showDagWaves, setShowDagWaves] = useState(false);
  const [dagByRun, setDagByRun] = useState({});
  const touchStartX = useRef(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const [res, mRes] = await Promise.all([
        api.listRuns({ limit: 30 }),
        api.listMediaJobs({ approval_status: "pending_approval", limit: 20 }),
      ]);
      setRuns(res.items || []);
      setMediaJobs(mRes.items || []);
    } catch (err) {
      toast.error(err?.message || "Could not load approval queue");
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleMediaDecision(job, decision) {
    setDecidingMediaId(job.id);
    try {
      const res = await api.decideMediaJob(job.id, {
        decision,
        rationale: rationale.trim() || undefined,
      });
      setMediaJobs((prev) => prev.filter((j) => j.id !== job.id));
      if (decision === "approved" && res?.premiere) {
        setRecentPremiere(res.premiere);
        toast.success(`Approved & Published Premiere Portal: ${res.premiere.premiere_url}`);
      } else {
        toast.success(
          decision === "approved"
            ? `Approved heavy media render: ${job.title}`
            : `Rejected media render: ${job.title}`
        );
      }
    } catch (err) {
      toast.error(err?.message || "Could not update media approval");
    } finally {
      setDecidingMediaId(null);
    }
  }

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const queue =
    filter === "pending"
      ? runs.filter((r) => r.status === "flagged" || r.jev_status !== "approved" || !hasHumanVote(r))
      : runs;

  const current = queue[index] || queue[0] || null;

  useEffect(() => {
    if (!current || ledgerByRun[current.id]) return;
    api
      .listLedger({ chain_run_id: current.id, limit: 30 })
      .then((res) => {
        setLedgerByRun((prev) => ({ ...prev, [current.id]: res.items || [] }));
      })
      .catch(() => {});
  }, [current, ledgerByRun]);

  useEffect(() => {
    if (!current?.id) return;
    if (!annotationsByRun[current.id]) {
      api
        .listRunAnnotations(current.id)
        .then((res) => {
          setAnnotationsByRun((prev) => ({ ...prev, [current.id]: res.items || [] }));
        })
        .catch(() => {});
    }
    if (!dagByRun[current.id]) {
      const pipelineTasks = [
        { id: "architect", title: "Stage 1 · Architect", lane: "core", deps: [], estimated_ms: 900 },
        { id: "algorithm", title: "Stage 2 · Algorithm", lane: "core", deps: ["architect"], estimated_ms: 1100 },
        { id: "counsel", title: "Stage 2.5 · Counsel", lane: "parallel", deps: ["architect"], estimated_ms: 850 },
        { id: "critic", title: "Stage 3 · Critic", lane: "audit", deps: ["algorithm", "counsel"], estimated_ms: 950 },
        { id: "integrator", title: "Stage 4 · Integrator", lane: "sign", deps: ["critic"], estimated_ms: 650 },
      ];
      api
        .compileTaskDag({ tasks: pipelineTasks, max_concurrency: 4 })
        .then((res) => {
          if (res?.ok) setDagByRun((prev) => ({ ...prev, [current.id]: res }));
        })
        .catch(() => {});
    }
  }, [current?.id, annotationsByRun, dagByRun]);

  async function handleAddAnnotation(e) {
    e.preventDefault();
    if (!current?.id || !annText.trim() || savingAnn) return;
    setSavingAnn(true);
    try {
      const res = await api.addRunAnnotation(current.id, {
        section: annSection,
        severity: annSeverity,
        comment: annText.trim(),
      });
      if (res?.annotation) {
        setAnnotationsByRun((prev) => ({
          ...prev,
          [current.id]: [res.annotation, ...(prev[current.id] || [])],
        }));
        setAnnText("");
        toast.success("Annotation pinned to run");
      }
    } catch (err) {
      toast.error(err?.message || "Could not add annotation");
    } finally {
      setSavingAnn(false);
    }
  }

  async function handleResolveAnnotation(ann) {
    if (!current?.id) return;
    const nextStatus = ann.status === "resolved" ? "open" : "resolved";
    try {
      const res = await api.updateRunAnnotation(current.id, ann.id, { status: nextStatus });
      if (res?.annotation) {
        setAnnotationsByRun((prev) => ({
          ...prev,
          [current.id]: (prev[current.id] || []).map((a) => (a.id === ann.id ? res.annotation : a)),
        }));
      }
    } catch (err) {
      toast.error(err?.message || "Could not update annotation");
    }
  }

  async function handleDeleteAnnotation(annId) {
    if (!current?.id) return;
    try {
      await api.deleteRunAnnotation(current.id, annId);
      setAnnotationsByRun((prev) => ({
        ...prev,
        [current.id]: (prev[current.id] || []).filter((a) => a.id !== annId),
      }));
    } catch (err) {
      toast.error(err?.message || "Could not delete annotation");
    }
  }

  const handleDecision = useCallback(
    async (verdict) => {
      if (!current || submitting) return;
      setSubmitting(verdict);
      try {
        const res = await api.castJevVote(current.id, {
          verdict,
          rationale: rationale.trim() || undefined,
        });
        setRuns((prev) => prev.map((r) => (r.id === res.run.id ? res.run : r)));
        setRationale("");
        toast.success(
          verdict === "approve"
            ? `Approved & re-signed SVA-ER/1 receipt (${Math.round((res.run.jev_score || 0) * 100)}% JEV)`
            : `Disputed & flagged (${Math.round((res.run.jev_score || 0) * 100)}% JEV)`
        );
        setIndex((i) => (filter === "pending" ? Math.min(i, Math.max(0, queue.length - 2)) : (i + 1) % Math.max(1, queue.length)));
      } catch (err) {
        toast.error(err?.message || "Vote failed");
      } finally {
        setSubmitting(null);
      }
    },
    [current, submitting, rationale, filter, queue.length]
  );

  // Keyboard shortcuts: A = Approve, D = Dispute, S = Skip
  useEffect(() => {
    function onKeyDown(e) {
      if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.key === "a" || e.key === "A" || e.key === "ArrowRight") handleDecision("approve");
      else if (e.key === "d" || e.key === "D" || e.key === "ArrowLeft") handleDecision("dispute");
      else if (e.key === "s" || e.key === "S") {
        setIndex((i) => (queue.length > 0 ? (i + 1) % queue.length : 0));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDecision, queue.length]);

  function onTouchStart(e) {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  }

  function onTouchEnd(e) {
    if (touchStartX.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta > 85) handleDecision("approve");
    else if (delta < -85) handleDecision("dispute");
  }

  const votes = current ? safeJson(current.review_votes_json, []) : [];
  const svaMeta = current ? safeJson(current.sva_meta_json, null) : null;
  const warnings = current ? (ledgerByRun[current.id] || []).filter((e) => e.never_drop) : [];
  const recommendedApprove = current && current.jev_score >= (current.jev_threshold || 0.8) && current.jev_status !== "rejected";

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            1-Tap JEV Approval Queue
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Swipe right / press <kbd className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">A</kbd> to approve, swipe left / press{" "}
            <kbd className="px-1 py-0.5 rounded bg-muted font-mono text-[10px]">D</kbd> to dispute. Re-signs Ed25519{" "}
            <code className="font-mono text-xs">SVA-ER/1</code> immediately.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-xs">
          {[
            { id: "pending", label: "Needs Review" },
            { id: "all", label: "All Recent" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setIndex(0);
              }}
              className={cn(
                "px-2.5 py-1 rounded-md font-medium transition-colors",
                filter === tab.id ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {recentPremiere && (
        <Card className="border-emerald-500/50 bg-emerald-950/20">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                Premiere Screening Room Published: {recentPremiere.title}
              </div>
              <div className="text-xs text-muted-foreground font-mono">
                Ed25519 {recentPremiere.fx_id} · {recentPremiere.files?.length || 0} SHA-256 sealed files ·{" "}
                {((recentPremiere.release_zip_bytes || 0) / 1024).toFixed(1)} KB .zip
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={recentPremiere.premiere_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Open Screening Room ↗
              </a>
              <a
                href={recentPremiere.release_zip_url}
                download
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
              >
                Download Release Kit .zip
              </a>
            </div>
          </CardContent>
        </Card>
      )}

      {mediaJobs.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Media Studio Render &amp; Premiere Approvals (risk: approval)
            </h2>
            <Badge variant="outline" className="text-[10px] font-mono bg-review-bg text-review-fg">
              {mediaJobs.length} pending
            </Badge>
          </div>
          {mediaJobs.map((job) => {
            const meta = safeJson(job.output_json, {});
            const videoUrl = meta?.social_pack?.youtube_16x9_url || meta?.master_video_url || "";
            const isAutonomousRelease = job.job_type === "autonomous_film_release";
            const fxId = meta?.fx_id || meta?.social_pack?.fx_id || "";
            return (
              <Card key={job.id} className="border-review-border/40 bg-card overflow-hidden">
                <CardContent className="p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px] font-mono bg-review-bg text-review-fg">
                          {job.job_type}
                        </Badge>
                        {fxId && (
                          <Badge variant="outline" className="text-[10px] font-mono text-indigo-600 dark:text-indigo-300">
                            GlyphSmith {fxId}
                          </Badge>
                        )}
                        <span className="text-sm font-semibold text-foreground">{job.title}</span>
                      </div>
                      {meta?.render_command && (
                        <p className="text-[10px] font-mono text-muted-foreground truncate max-w-md">
                          {meta.render_command}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {job.preview_url && !videoUrl && (
                        <a
                          href={job.preview_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Preview ↗
                        </a>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={decidingMediaId === job.id}
                        onClick={() => handleMediaDecision(job, "rejected")}
                        className="text-xs border-review-border/50 text-review-fg"
                      >
                        Reject
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={decidingMediaId === job.id}
                        onClick={() => handleMediaDecision(job, "approved")}
                        className="text-xs bg-stage-border text-white hover:bg-stage-border/90"
                      >
                        {decidingMediaId === job.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                        ) : null}
                        {isAutonomousRelease ? "Approve & Publish Premiere Portal" : "Approve Render"}
                      </Button>
                    </div>
                  </div>

                  {videoUrl && (
                    <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr] items-start pt-1 border-t border-border/50">
                      <video
                        src={videoUrl}
                        poster={job.preview_url || undefined}
                        controls
                        muted
                        playsInline
                        className="w-full aspect-video rounded-lg bg-black border border-border/60"
                      />
                      <div className="space-y-2 text-xs">
                        <div className="font-semibold text-foreground">Multi-Platform Release Preview</div>
                        <div className="text-[11px] text-muted-foreground leading-relaxed">
                          Approving automatically seals every MP4, Thumbnail, and 3D asset with SHA-256 + Ed25519, builds the downloadable <code>.zip</code> Release Kit, opens a client screening room at <code>/premiere/:slug</code>, and logs a client engagement handoff.
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {meta?.social_pack?.shorts_9x16_url && (
                            <a href={meta.social_pack.shorts_9x16_url} target="_blank" rel="noreferrer" className="text-[11px] text-primary hover:underline">
                              9:16 Reels ↗
                            </a>
                          )}
                          {meta?.social_pack?.linkedin_1x1_url && (
                            <a href={meta.social_pack.linkedin_1x1_url} target="_blank" rel="noreferrer" className="text-[11px] text-primary hover:underline">
                              1:1 Feed ↗
                            </a>
                          )}
                          {meta?.extra_assets?.standalone_html_url && (
                            <a href={meta.extra_assets.standalone_html_url} target="_blank" rel="noreferrer" className="text-[11px] text-primary hover:underline">
                              Three.js 3D ↗
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </section>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : !current ? (
        <Card className="border-stack-border/40 bg-stack-bg/20">
          <CardHeader className="text-center py-10 space-y-2">
            <CheckCircle2 className="w-9 h-9 mx-auto text-stack-border" />
            <CardTitle className="text-lg">Inbox Zero — All Runs Reviewed</CardTitle>
            <CardDescription>
              Every Logic Chain run has been reviewed and cryptographically signed.
            </CardDescription>
            <div className="pt-2">
              <Button size="sm" asChild className="gap-1.5">
                <Link to="/">
                  Run a New Logic Chain <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>
          </CardHeader>
        </Card>
      ) : (
        <Card
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="border-engine-border/40 shadow-md overflow-hidden"
        >
          {/* JEV Recommendation Strip */}
          <div
            className={cn(
              "px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-medium border-b",
              recommendedApprove
                ? "bg-stack-bg text-stack-fg border-stack-border/30"
                : "bg-review-bg text-review-fg border-review-border/30"
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {recommendedApprove
                ? `Recommended: APPROVE (${Math.round((current.jev_score || 0) * 100)}% JEV)`
                : `Recommended: ESCALATE / DISPUTE (${Math.round((current.jev_score || 0) * 100)}% JEV)`}
            </span>
            <span className="font-mono text-[11px]">
              {index + 1} / {queue.length}
            </span>
          </div>

          <CardHeader className="pb-3 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary" className="capitalize text-[10px] font-mono">
                {current.task_mode}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono">
                {current.jev_status}
              </Badge>
              {svaMeta?.opegGate && (
                <Badge variant="outline" className="text-[10px] font-mono gap-1 bg-stage-bg text-stage-fg border-stage-border/30">
                  <Fingerprint className="w-3 h-3" />
                  OPEG/1: {svaMeta.opegGate}
                </Badge>
              )}
              {(svaMeta?.modelsUsed || []).slice(0, 3).map((m) => (
                <Badge key={m} variant="outline" className="text-[10px] font-mono">
                  {m}
                </Badge>
              ))}
            </div>
            <CardTitle className="text-lg leading-snug">{current.title}</CardTitle>
            <CardDescription className="text-xs leading-relaxed">
              {current.prompt}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Proactively Recalled Memory / Conflicts */}
            {svaMeta?.recalled?.total > 0 && (
              <div className="rounded-lg border border-engine-border/35 bg-engine-bg/40 p-3 space-y-1 text-xs">
                <div className="font-semibold text-engine-fg flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5" />
                  Proactively Recalled Constraints ({svaMeta.recalled.total})
                </div>
                {(svaMeta.recalled.memories || []).map((m) => (
                  <p key={m.id} className="text-[11px] text-engine-fg/90">
                    · Memory: {m.title}
                  </p>
                ))}
                {(svaMeta.recalled.lockedWarnings || []).map((w) => (
                  <p key={w.id} className="text-[11px] text-review-fg">
                    · Prior Warning ({w.dedup_key}): {w.content}
                  </p>
                ))}
              </div>
            )}

            {/* Locked Never-Drop Warnings */}
            {warnings.length > 0 && (
              <div className="rounded-lg border border-review-border/40 bg-review-bg/40 p-3 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-review-fg flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Locked Never-Drop Warnings ({warnings.length})
                </div>
                {warnings.map((w) => (
                  <p key={w.id} className="text-xs text-foreground leading-relaxed">
                    {w.content}
                  </p>
                ))}
              </div>
            )}

            {/* Final Artifact Excerpt */}
            {current.final_artifact && (
              <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-secondary/70 p-3 text-[11px] font-mono leading-relaxed whitespace-pre-wrap">
                {current.final_artifact.slice(0, 1400)}
              </pre>
            )}

            {/* Isolated Reviewer Votes Summary */}
            {votes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Panel Votes ({votes.length})
                </div>
                <div className="grid gap-1.5">
                  {votes.map((v, i) => (
                    <div key={`${v.reviewer}-${i}`} className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs flex items-center justify-between gap-2">
                      <span className="font-medium truncate">
                        {v.reviewer}
                        {v.model ? <span className="font-mono text-[10px] text-muted-foreground ml-1.5">({v.model})</span> : null}
                      </span>
                      <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                        {Math.round((v.confidence || 0.9) * 100)}% {v.verdict}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inline Plan Annotations (Plannotator) & Parallel Wave Preview */}
            <div className="rounded-lg border border-border bg-card/60 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground inline-flex items-center gap-1.5">
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  Inline Plan Annotations ({(annotationsByRun[current.id] || []).length})
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowDagWaves((v) => !v)}
                  className="h-7 text-[11px] gap-1"
                >
                  <GitBranch className="w-3 h-3" />
                  {showDagWaves ? "Hide Parallel Waves" : `Parallel Waves (${dagByRun[current.id]?.wave_count || 4})`}
                </Button>
              </div>

              {showDagWaves && dagByRun[current.id] && (
                <div className="rounded-md border border-border/80 bg-secondary/40 p-2.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                    <span>DAG Critical Path: {dagByRun[current.id].critical_path_ms}ms</span>
                    <span>Speedup: {dagByRun[current.id].speedup_factor}x</span>
                  </div>
                  <div className="grid gap-1">
                    {(dagByRun[current.id].waves || []).map((w) => (
                      <div key={w.wave_index} className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="font-mono text-[10px]">W{w.wave_index}</Badge>
                        {w.tasks.map((t) => (
                          <Badge key={t.id} variant="outline" className="font-mono text-[10px]">
                            {t.title}
                          </Badge>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleAddAnnotation} className="flex flex-wrap gap-1.5">
                <select
                  value={annSection}
                  onChange={(e) => setAnnSection(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="output">output</option>
                  <option value="prompt">prompt</option>
                  <option value="stages">stages</option>
                  <option value="security">security</option>
                </select>
                <select
                  value={annSeverity}
                  onChange={(e) => setAnnSeverity(e.target.value)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="note">note</option>
                  <option value="blocker">blocker</option>
                  <option value="tweak">tweak</option>
                </select>
                <Input
                  value={annText}
                  onChange={(e) => setAnnText(e.target.value)}
                  placeholder="Pin an inline review note to this plan..."
                  className="h-8 text-xs flex-1 min-w-[180px]"
                  disabled={savingAnn}
                />
                <Button type="submit" size="sm" variant="secondary" disabled={savingAnn || !annText.trim()} className="h-8 text-xs">
                  {savingAnn ? <Loader2 className="w-3 h-3 animate-spin" /> : "Pin Note"}
                </Button>
              </form>

              {(annotationsByRun[current.id] || []).length > 0 && (
                <div className="space-y-1 max-h-36 overflow-auto">
                  {(annotationsByRun[current.id] || []).map((ann) => (
                    <div
                      key={ann.id}
                      className="rounded border border-border/70 bg-background/80 px-2.5 py-1.5 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] text-muted-foreground mr-1.5">
                          [{ann.section}·{ann.severity}]
                        </span>
                        <span className={cn(ann.status === "resolved" && "line-through text-muted-foreground")}>
                          {ann.comment}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={() => handleResolveAnnotation(ann)}
                          title="Toggle resolved"
                        >
                          <Check className="w-3 h-3" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-muted-foreground"
                          onClick={() => handleDeleteAnnotation(ann.id)}
                          title="Delete annotation"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Optional quick note + Thumb-friendly swipe actions */}
            <div className="pt-2 border-t border-border space-y-3">
              <Input
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                placeholder="Optional note or feedback before approving / disputing..."
                className="text-xs"
                disabled={Boolean(submitting)}
              />
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  disabled={Boolean(submitting)}
                  onClick={() => handleDecision("dispute")}
                  className="gap-1.5 border-review-border/50 bg-review-bg/50 text-review-fg hover:bg-review-bg"
                >
                  {submitting === "dispute" ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsDown className="w-4 h-4" />}
                  Dispute
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="ghost"
                  disabled={Boolean(submitting) || queue.length <= 1}
                  onClick={() => setIndex((i) => (i + 1) % Math.max(1, queue.length))}
                  className="gap-1.5 text-muted-foreground"
                >
                  <SkipForward className="w-4 h-4" />
                  Skip
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={Boolean(submitting)}
                  onClick={() => handleDecision("approve")}
                  className="gap-1.5 bg-stage-border text-white hover:bg-stage-border/90"
                >
                  {submitting === "approve" ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsUp className="w-4 h-4" />}
                  Approve
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

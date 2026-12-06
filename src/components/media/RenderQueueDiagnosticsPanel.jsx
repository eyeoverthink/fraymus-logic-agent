import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  ListChecks,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function RenderQueueDiagnosticsPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [diagRunning, setDiagRunning] = useState(false);
  const [enqueuing, setEnqueuing] = useState(false);
  const esRef = useRef(null);

  // Job enqueue form
  const [jobType, setJobType] = useState("ctr-lab");
  const [jobTitle, setJobTitle] = useState("Overnight High-CTR Thumbnail Drop");
  const [priority, setPriority] = useState(1);
  const [webhookUrl, setWebhookUrl] = useState("");

  async function refresh() {
    try {
      const data = await api.getRenderQueueContext();
      setCtx(data);
    } catch (err) {
      toast.error(err.message || "Failed to load Render Queue & Diagnostics");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    const es = new EventSource("/api/media/render-queue/events");
    esRef.current = es;
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.event && msg.event !== "connected") {
          refresh();
        }
      } catch { /* ignore */ }
    };
    return () => {
      es.close();
    };
  }, []);

  async function handleRunDiagnostics() {
    setDiagRunning(true);
    try {
      const { diagnostics } = await api.runSelfDiagnostics();
      setCtx((prev) => (prev ? { ...prev, diagnostics } : prev));
      toast.success(`8-Point Self-Diagnostics complete: ${diagnostics.readiness_score}% Ready (${diagnostics.passed_count}/${diagnostics.total_checks})`);
    } catch (err) {
      toast.error(err.message || "Diagnostics failed");
    } finally {
      setDiagRunning(false);
    }
  }

  async function handleEnqueueCustom() {
    setEnqueuing(true);
    try {
      const { job } = await api.enqueueRenderJob({
        title: jobTitle,
        job_type: jobType,
        priority: Number(priority),
        webhook_url: webhookUrl,
        auto_start: true,
      });
      toast.success(`Enqueued "${job.title}" (Priority P${job.priority})`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Failed to enqueue job");
    } finally {
      setEnqueuing(false);
    }
  }

  async function handleLaunchStarter(starter) {
    setEnqueuing(true);
    try {
      const { job } = await api.enqueueRenderJob({
        title: starter.title,
        job_type: starter.job_type,
        priority: starter.priority,
        params: starter.params,
        auto_start: true,
      });
      toast.success(`Queued "${job.title}" — background worker running`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Starter enqueue failed");
    } finally {
      setEnqueuing(false);
    }
  }

  async function handleTogglePause() {
    try {
      const nextPaused = !ctx?.paused;
      await api.setRenderQueuePaused(nextPaused);
      toast.success(nextPaused ? "Render Queue paused" : "Render Queue resumed");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Pause toggle failed");
    }
  }

  async function handleRetry(id) {
    try {
      await api.retryRenderJob(id);
      toast.success("Job re-queued");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Retry failed");
    }
  }

  async function handleCancel(id) {
    try {
      await api.cancelRenderJob(id);
      toast.success("Job cancelled");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Cancel failed");
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteRenderJob(id);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Running 8-Point Local Stack Diagnostics &amp; Loading Render Queue...
      </div>
    );
  }

  const diag = ctx?.diagnostics || { readiness_score: 0, passed_count: 0, total_checks: 8, checks: [] };
  const stats = ctx?.stats || { total: 0, queued: 0, running: 0, completed: 0, failed: 0 };

  return (
    <div className="space-y-4">
      {/* Top 8-Point Local Stack Readiness & Guided Starters */}
      <Card className="border-emerald-500/30">
        <CardHeader className="pb-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                Local Stack Self-Diagnostics &amp; Sovereign Render Queue (v6.6.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                8-point local hardware/engine readiness audit (Node/SQLite, FFmpeg, edge-tts, NVIDIA RTX, ComfyUI, Ollama, Blender, Ed25519 self-test) + GPU-safe serial overnight background job scheduler with Live SSE telemetry.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="text-xs font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 px-2.5 py-0.5"
              >
                <Activity className="w-3.5 h-3.5 mr-1" /> {diag.readiness_score}% Ready ({diag.passed_count}/{diag.total_checks} Live)
              </Badge>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={handleRunDiagnostics} disabled={diagRunning}>
                <RefreshCw className={`w-3.5 h-3.5 mr-1 ${diagRunning ? "animate-spin" : ""}`} /> Re-Run Audit
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* 8 Diagnostic Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {(diag.checks || []).map((c) => (
              <div
                key={c.id}
                className={`rounded-md border p-2 text-xs space-y-0.5 ${
                  c.status === "pass"
                    ? "bg-emerald-500/5 border-emerald-500/30"
                    : c.status === "fail"
                    ? "bg-destructive/5 border-destructive/40"
                    : "bg-amber-500/5 border-amber-500/30"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold truncate">{c.name}</span>
                  {c.status === "pass" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : c.status === "fail" ? (
                    <XCircle className="w-3.5 h-3.5 text-destructive shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                </div>
                <p className="text-[10px] font-mono text-muted-foreground truncate" title={c.detail}>
                  {c.detail}
                </p>
              </div>
            ))}
          </div>

          {/* 4 Guided 1-Click Starter Blueprints */}
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-500" /> 1-Click Guided Starter Blueprints (Queue Immediately)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {(ctx?.starters || []).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={enqueuing}
                  onClick={() => handleLaunchStarter(st)}
                  className="text-left rounded-lg border p-2.5 bg-muted/20 hover:bg-violet-500/10 hover:border-violet-500/40 transition-colors space-y-1"
                >
                  <div className="space-y-1">
                    <Badge variant="outline" className="text-[9px] font-mono">{st.badge}</Badge>
                    <div className="text-xs font-semibold leading-snug">{st.title}</div>
                  </div>
                  <p className="text-[10px] text-muted-foreground line-clamp-2">{st.description}</p>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bottom 2-Column Sovereign Render Queue & Background Scheduler */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Schedule Custom Background Job */}
        <Card className="lg:col-span-5 border-violet-500/30">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-violet-500" /> Schedule Overnight Render Job
              </CardTitle>
              <Button
                size="sm"
                variant={ctx?.paused ? "default" : "outline"}
                className="h-6 text-[11px] px-2"
                onClick={handleTogglePause}
              >
                {ctx?.paused ? (
                  <>
                    <Play className="w-3 h-3 mr-1" /> Resume Worker
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3 mr-1" /> Pause Worker
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Pipeline Job Type</label>
              <select
                value={jobType}
                onChange={(e) => {
                  const val = e.target.value;
                  setJobType(val);
                  const def = (ctx?.job_types || []).find((t) => t.id === val);
                  if (def) setJobTitle(`Queued ${def.name}`);
                }}
                className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
              >
                {(ctx?.job_types || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (~{t.est_sec})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-[11px] font-medium text-muted-foreground">Job Title</label>
                <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className="h-8 text-xs mt-0.5" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value))}
                  className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
                >
                  <option value={1}>P1 · High</option>
                  <option value={2}>P2 · Normal</option>
                  <option value={3}>P3 · Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-muted-foreground">
                Optional Completion Webhook URL (HMAC-SHA256 Signed)
              </label>
              <Input
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-n8n.local/webhook/render-done"
                className="h-8 text-xs mt-0.5 font-mono"
              />
            </div>

            <Button
              onClick={handleEnqueueCustom}
              disabled={enqueuing}
              className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold"
            >
              {enqueuing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Enqueuing...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-1.5" /> Add to Sovereign Render Queue
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Right: Live Serial Worker & Queue Monitor */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <span>Live Background Worker Queue ({stats.total})</span>
                <Badge variant="outline" className="text-[10px] font-mono">
                  {ctx?.paused ? "PAUSED" : stats.running > 0 ? "WORKING" : "IDLE · READY"}
                </Badge>
              </CardTitle>
              <div className="flex gap-1.5 text-[10px] font-mono">
                <Badge variant="secondary">Queued: {stats.queued}</Badge>
                <Badge variant="secondary">Running: {stats.running}</Badge>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                  Done: {stats.completed}
                </Badge>
                {stats.failed > 0 && <Badge variant="destructive">Failed: {stats.failed}</Badge>}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-80 overflow-y-auto">
            {(ctx?.jobs || []).map((j) => (
              <div key={j.id} className="rounded-lg border p-2.5 bg-muted/20 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <Badge variant="outline" className="text-[10px] font-mono">P{j.priority}</Badge>
                    <span className="font-semibold truncate">{j.title}</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-mono ${
                        j.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                          : j.status === "running"
                          ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/35"
                          : j.status === "failed"
                          ? "bg-destructive/10 text-destructive border-destructive/35"
                          : ""
                      }`}
                    >
                      {j.status === "running" && <Loader2 className="w-2.5 h-2.5 mr-1 animate-spin inline" />}
                      {j.status}
                      {j.duration_ms ? ` · ${(j.duration_ms / 1000).toFixed(1)}s` : ""}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1">
                    {j.result?.zip_url && (
                      <a
                        href={j.result.zip_url}
                        download
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-0.5 text-[10px] font-semibold"
                      >
                        <Download className="w-3 h-3" /> .zip
                      </a>
                    )}
                    {j.result?.output_url && (
                      <a
                        href={j.result.output_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] hover:bg-muted"
                      >
                        <ExternalLink className="w-3 h-3" /> Open
                      </a>
                    )}
                    {j.status === "queued" && (
                      <Button size="sm" variant="outline" className="h-6 text-[10px] px-1.5" onClick={() => handleCancel(j.id)}>
                        Cancel
                      </Button>
                    )}
                    {(j.status === "failed" || j.status === "completed" || j.status === "cancelled") && (
                      <Button size="sm" variant="outline" className="h-6 text-[10px] px-1.5" onClick={() => handleRetry(j.id)}>
                        <RotateCcw className="w-3 h-3" />
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(j.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {j.result?.summary && (
                  <p className="text-[11px] font-mono text-muted-foreground">{j.result.summary}</p>
                )}
                {j.error && <p className="text-[11px] font-mono text-destructive">Error: {j.error}</p>}
              </div>
            ))}
            {!(ctx?.jobs || []).length && (
              <p className="text-xs text-muted-foreground">
                Queue is empty. Click any <strong>1-Click Starter Blueprint</strong> above or schedule a custom job on the left.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

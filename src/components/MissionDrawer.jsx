import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  ExternalLink,
  Gauge,
  Globe,
  HardDrive,
  Loader2,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { dispatchStudioJump } from "@/components/CommandWheel";

export function MissionDrawer({ open, onClose }) {
  const [apex, setApex] = useState(null);
  const [queue, setQueue] = useState(null);
  const [cv, setCv] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const navigate = useNavigate();

  async function refresh() {
    setLoading(true);
    try {
      const [a, q, c] = await Promise.all([
        api.getApexCockpitSummary().catch(() => null),
        api.getRenderQueueContext().catch(() => null),
        api.getCreatorVaultContext().catch(() => null),
      ]);
      setApex(a);
      setQueue(q);
      setCv(c);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) refresh();
  }, [open]);

  async function handleTogglePause() {
    setBusy("pause");
    try {
      const next = !queue?.paused;
      await api.setRenderQueuePaused(next);
      toast.success(next ? "Background render worker paused" : "Background render worker resumed");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Queue toggle failed");
    } finally {
      setBusy("");
    }
  }

  async function handleQuickEmissions() {
    setBusy("emissions");
    try {
      const res = await api.runApexEmissionsCheck();
      toast.success(`Emissions Check ${res.certificate.passed_count}/${res.certificate.total_checks} PASS ✓`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Emissions check failed");
    } finally {
      setBusy("");
    }
  }

  async function handleQuickBackup() {
    setBusy("backup");
    try {
      const res = await api.runApexRoadside({ action: "snapshot-backup" });
      toast.success(res.result.summary);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Insurance snapshot failed");
    } finally {
      setBusy("");
    }
  }

  if (!open) return null;

  const jobs = queue?.jobs || [];
  const premieres = cv?.premieres || [];
  const gpu = apex?.telemetry?.gpu || {};
  const emissions = apex?.latest_emissions || null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />
      <aside className="relative z-10 w-full max-w-md bg-card border-l border-border shadow-2xl flex flex-col h-full">
        <div className="apex-hero-surface px-4 py-3.5 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-primary shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight truncate">Global Mission &amp; Queue Drawer</div>
              <div className="text-[10px] font-mono text-muted-foreground truncate">
                {gpu.detected ? `${gpu.name?.replace(/^NVIDIA GeForce\s+/i, "")} · ${gpu.temperature_c}°C` : "Local Engine"} · {apex?.readiness?.readiness_pct ?? 88}% Ready
              </div>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={onClose} aria-label="Close mission drawer">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading && !apex ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-6 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" /> Syncing live mission telemetry...
            </div>
          ) : (
            <>
              {/* Quick Full-Coverage Controls */}
              <div className="rounded-xl border border-border bg-muted/25 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Full-Coverage Controls
                  </span>
                  <Badge variant="outline" className="text-[9px] font-mono">
                    {emissions ? `${emissions.passed_count}/${emissions.total_checks} PASS` : "Ready"}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={handleQuickEmissions} disabled={Boolean(busy)}>
                    {busy === "emissions" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <ShieldCheck className="w-3 h-3 mr-1 text-emerald-500" />}
                    Emissions Check
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={handleQuickBackup} disabled={Boolean(busy)}>
                    {busy === "backup" ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <HardDrive className="w-3 h-3 mr-1 text-amber-500" />}
                    Backup Insurance
                  </Button>
                </div>
              </div>

              {/* Live Premiere Screening Rooms */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-500" /> Live Premiere Screening Rooms ({premieres.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => { dispatchStudioJump(navigate, "creator-vault"); onClose(); }}
                    className="text-[10px] font-mono text-primary hover:underline"
                  >
                    Open Vault →
                  </button>
                </div>
                {premieres.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-3 text-[11px] text-muted-foreground">
                    No published premieres yet. Publish from Creator Vault or Launch Empire.
                  </div>
                ) : (
                  premieres.slice(0, 4).map((p) => (
                    <div key={p.id} className="rounded-lg border border-border/80 bg-background p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{p.title}</span>
                        <Badge variant="outline" className="text-[9px] font-mono shrink-0 text-emerald-500 border-emerald-500/35">
                          {p.files_verified}/{p.files_total} ✓
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-muted-foreground">
                        <span>{(p.dub_languages || []).map((l) => l.flag || l.code.toUpperCase()).join(" · ")}</span>
                        <a
                          href={p.premiere_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1"
                        >
                          Open Theater <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Serial Background Render Queue */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-amber-500" /> Background Render Queue ({jobs.length})
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[10px]"
                    onClick={handleTogglePause}
                    disabled={busy === "pause"}
                  >
                    {queue?.paused ? <Play className="w-3 h-3 mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                    {queue?.paused ? "Resume" : "Pause"}
                  </Button>
                </div>
                {jobs.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-3 text-[11px] text-muted-foreground">
                    Queue is clear. Enqueue overnight jobs from Render Queue &amp; Diagnostics.
                  </div>
                ) : (
                  jobs.slice(0, 5).map((j) => (
                    <div key={j.id} className="rounded-lg border border-border/80 bg-background p-2 text-xs flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-[11px] truncate">{j.title}</div>
                        <div className="text-[10px] font-mono text-muted-foreground">P{j.priority} · {j.job_type}</div>
                      </div>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">{j.status}</Badge>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        <div className="p-3 border-t border-border bg-muted/20 flex items-center justify-between gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-[11px] flex-1"
            onClick={() => { dispatchStudioJump(navigate, "apex-cockpit"); onClose(); }}
          >
            <Sparkles className="w-3 h-3 mr-1 text-primary" /> Cockpit
          </Button>
          <a
            href="/showcase"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center h-7 px-2.5 rounded-md border border-amber-500/40 bg-amber-500/10 text-[11px] font-medium text-amber-500 hover:bg-amber-500/15 flex-1 whitespace-nowrap"
          >
            <ExternalLink className="w-3 h-3 mr-1" /> /showcase
          </a>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-[11px] flex-1"
            onClick={() => { dispatchStudioJump(navigate, "render-queue"); onClose(); }}
          >
            <Gauge className="w-3 h-3 mr-1 text-emerald-500" /> Queue
          </Button>
        </div>
      </aside>
    </div>
  );
}

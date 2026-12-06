import { useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  HardDrive,
  Loader2,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function DistributionCommandPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [pruning, setPruning] = useState(false);
  const [refreshingTel, setRefreshingTel] = useState(false);

  // Dispatch form
  const [empireRunId, setEmpireRunId] = useState("");
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedPlatforms, setSelectedPlatforms] = useState([
    "youtube",
    "shorts_reels",
    "x_thread",
    "linkedin",
    "client_dispatch",
  ]);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [dryRun, setDryRun] = useState(true);

  // Active dispatch & preview tab
  const [activeDispatch, setActiveDispatch] = useState(null);
  const [previewPlat, setPreviewPlat] = useState("youtube");

  // Vault filters
  const [vaultCat, setVaultCat] = useState("all");
  const [vaultQuery, setVaultQuery] = useState("");

  async function refresh() {
    try {
      const data = await api.getDistributionCommandContext();
      setCtx(data);
      if (!empireRunId && data.empire_runs?.length) {
        setEmpireRunId(data.empire_runs[0].id);
      }
      if (data.dispatches?.length) {
        setActiveDispatch((prev) =>
          prev ? data.dispatches.find((d) => d.id === prev.id) || data.dispatches[0] : data.dispatches[0]
        );
      }
    } catch (err) {
      toast.error(err.message || "Failed to load Distribution Command context");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshTelemetryOnly() {
    setRefreshingTel(true);
    try {
      const { telemetry } = await api.getHardwareTelemetry();
      setCtx((prev) => (prev ? { ...prev, telemetry } : prev));
      toast.success("Hardware telemetry refreshed");
    } catch (err) {
      toast.error(err.message || "Telemetry refresh failed");
    } finally {
      setRefreshingTel(false);
    }
  }

  function togglePlatform(id) {
    setSelectedPlatforms((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((p) => p !== id);
      }
      return [...prev, id];
    });
  }

  async function handleDispatch() {
    setDispatching(true);
    try {
      const { dispatch } = await api.dispatchDistributionCampaign({
        empire_run_id: empireRunId,
        platforms: selectedPlatforms,
        scheduled_date: scheduledDate,
        webhook_url: webhookUrl,
        dry_run: dryRun,
      });
      setActiveDispatch(dispatch);
      toast.success(`Distribution Bundle compiled (${dispatch.platforms.length} platforms · HMAC + Ed25519 signed)`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Distribution dispatch failed");
    } finally {
      setDispatching(false);
    }
  }

  async function handlePruneTemp() {
    setPruning(true);
    try {
      const res = await api.pruneVaultTempFiles();
      toast.success(`Pruned ${res.pruned_count} temp files (freed ${res.freed_mb} MB)`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Temp prune failed");
    } finally {
      setPruning(false);
    }
  }

  async function handleDeleteVaultFile(filename) {
    try {
      await api.deleteVaultAsset(filename);
      toast.success(`Removed ${filename} from vault`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Cannot delete protected file");
    }
  }

  async function handleDeleteDispatch(id) {
    try {
      await api.deleteDistributionDispatch(id);
      if (activeDispatch?.id === id) setActiveDispatch(null);
      toast.success("Deleted distribution record");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    }
  }

  function copyText(txt, label) {
    navigator.clipboard?.writeText(txt || "");
    toast.success(`${label} copied`);
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Distribution Command &amp; Hardware Telemetry...
      </div>
    );
  }

  const tel = ctx?.telemetry || {};
  const gpu = tel.gpu || {};
  const sys = tel.system || {};
  const eng = tel.engines || {};
  const vSum = ctx?.vault?.summary || {};
  const vaultItems = (ctx?.vault?.items || []).filter((it) => {
    const catOk = vaultCat === "all" || it.category === vaultCat;
    const q = vaultQuery.trim().toLowerCase();
    const qOk = !q || it.filename.toLowerCase().includes(q);
    return catOk && qOk;
  });

  const activePkgText = (() => {
    if (!activeDispatch?.packages) return "";
    if (previewPlat === "youtube") return activeDispatch.packages.youtube?.description || "";
    if (previewPlat === "shorts_reels") return activeDispatch.packages.shorts_reels?.csv || "";
    if (previewPlat === "x_thread") return (activeDispatch.packages.x_thread?.posts || []).join("\n\n---\n\n");
    if (previewPlat === "linkedin") return activeDispatch.packages.linkedin?.body || "";
    if (previewPlat === "client_dispatch") return activeDispatch.packages.client_dispatch?.html || "";
    return "";
  })();

  return (
    <div className="space-y-4">
      {/* Live Hardware & Sovereign Stack Telemetry Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-emerald-500/30">
          <CardContent className="p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-emerald-500" /> Local RTX GPU
              </span>
              <Button size="icon" variant="ghost" className="h-5 w-5" onClick={refreshTelemetryOnly} disabled={refreshingTel}>
                <RefreshCw className={`w-3 h-3 ${refreshingTel ? "animate-spin" : ""}`} />
              </Button>
            </div>
            <div className="text-xs font-semibold truncate">{gpu.name || "GPU Probe"}</div>
            {gpu.detected ? (
              <>
                <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, gpu.vram_pct || 0)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                  <span>VRAM {gpu.vram_used_mb}/{gpu.vram_total_mb} MB</span>
                  <span>{gpu.temperature_c}°C · {gpu.utilization_pct}%</span>
                </div>
              </>
            ) : (
              <div className="text-[11px] text-muted-foreground">CPU / Offline Mode</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-sky-500/30">
          <CardContent className="p-3 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-sky-500" /> Host System &amp; SQLite
            </span>
            <div className="text-xs font-semibold truncate">
              {sys.cpu_cores} Cores · Node {sys.node_version}
            </div>
            <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-sky-500" style={{ width: `${Math.min(100, sys.ram_pct || 0)}%` }} />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
              <span>RAM {Math.round((sys.ram_used_mb || 0) / 1024)}/{Math.round((sys.ram_total_mb || 0) / 1024)} GB</span>
              <span>DB {sys.db_size_kb} KB</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-violet-500/30">
          <CardContent className="p-3 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-violet-500" /> Local AI Engines
            </span>
            <div className="flex flex-wrap gap-1 pt-0.5">
              <Badge variant="outline" className={`text-[10px] font-mono ${eng.comfy?.online ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30" : ""}`}>
                ComfyUI {eng.comfy?.online ? "LIVE" : "OFF"}
              </Badge>
              <Badge variant="outline" className={`text-[10px] font-mono ${eng.ollama?.online ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30" : ""}`}>
                Ollama {eng.ollama?.online ? `${eng.ollama.model_count} models` : "OFF"}
              </Badge>
              <Badge variant="outline" className={`text-[10px] font-mono ${eng.blender?.installed ? "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30" : ""}`}>
                {eng.blender?.installed ? eng.blender.version : "Blender N/A"}
              </Badge>
            </div>
            <div className="text-[10px] font-mono text-muted-foreground">
              $0.00 Cloud APIs · 100% Local Execution
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-500/30">
          <CardContent className="p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5 text-amber-500" /> Media Vault
              </span>
              <Button
                size="sm"
                variant="outline"
                className="h-5 text-[10px] px-1.5"
                onClick={handlePruneTemp}
                disabled={pruning}
              >
                {pruning ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : `Prune Temp (${vSum.temp_files || 0})`}
              </Button>
            </div>
            <div className="text-xs font-semibold">
              {vSum.total_files || 0} Files · {vSum.total_mb || 0} MB on Disk
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-muted-foreground">
              <span>MP4: {vSum.by_type?.video?.count || 0}</span>
              <span>ZIP: {vSum.by_type?.archive?.count || 0}</span>
              <span>IMG: {vSum.by_type?.image?.count || 0}</span>
              <span>AUD: {vSum.by_type?.audio?.count || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main 2-Column Command Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Multi-Platform Auto-Publisher & Signed Webhook Dispatcher */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="border-cyan-500/30">
            <CardHeader className="pb-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Send className="w-4 h-4 text-cyan-500" />
                    Multi-Platform Distribution &amp; Signed Webhook Publisher (v6.4.0)
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Compile platform-native drops (YouTube, Shorts/Reels CSV, X Thread, LinkedIn, Client HTML Email), sign with HMAC-SHA256 + Ed25519, dispatch to n8n/Discord/Slack, and export a 1-Click Distribution Bundle .zip
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-medium text-muted-foreground">Source Launch Empire Campaign</label>
                  <select
                    value={empireRunId}
                    onChange={(e) => setEmpireRunId(e.target.value)}
                    className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
                  >
                    {(ctx?.empire_runs || []).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.master?.resolution} · {r.global_dub?.language_count} langs)
                      </option>
                    ))}
                    {!(ctx?.empire_runs || []).length && <option value="">Latest Premiere / Sovereign Drop</option>}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-muted-foreground">Scheduled Publish Date</label>
                  <Input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="h-8 text-xs mt-0.5"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-muted-foreground mr-1">Target Platforms:</span>
                {(ctx?.platforms || []).map((p) => {
                  const on = selectedPlatforms.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePlatform(p.id)}
                      className={`px-2 py-0.5 rounded text-[11px] border transition-colors ${
                        on
                          ? "bg-cyan-600 text-white border-cyan-600"
                          : "bg-muted/40 text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Optional Outbound Webhook URL (n8n / Make / Discord / Slack)
                  </label>
                  <Input
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://your-n8n.local/webhook/fraymus-launch"
                    className="h-8 text-xs mt-0.5 font-mono"
                  />
                </div>
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground h-8 cursor-pointer">
                  <input type="checkbox" checked={dryRun} onChange={(e) => setDryRun(e.target.checked)} />
                  Dry-Run Local Sign
                </label>
              </div>

              <Button
                onClick={handleDispatch}
                disabled={dispatching}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-semibold"
              >
                {dispatching ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Compiling &amp; Signing Distribution Bundle...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" /> Compile {selectedPlatforms.length}-Platform Drop &amp; Signed Bundle .zip
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Active Distribution Dispatch Output */}
          {activeDispatch && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <CardTitle className="text-sm flex flex-wrap items-center gap-1.5">
                      <span>{activeDispatch.title}</span>
                      <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> {activeDispatch.webhook?.mode} · HTTP {activeDispatch.webhook?.http_status}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                        <ShieldCheck className="w-3 h-3 mr-1" /> {activeDispatch.fx_id}
                      </Badge>
                    </CardTitle>
                    <p className="text-[10px] font-mono text-muted-foreground">
                      HMAC-SHA256: {activeDispatch.webhook?.hmac_sha256?.slice(0, 28)}...
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={activeDispatch.zip_url}
                      download
                      className="inline-flex items-center gap-1 rounded-md bg-cyan-600 hover:bg-cyan-700 text-white px-2.5 py-1 text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Bundle .zip ({(activeDispatch.zip_bytes / 1024).toFixed(1)} KB)
                    </a>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => copyText(activePkgText, previewPlat)}
                    >
                      <Copy className="w-3 h-3 mr-1" /> Copy
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {(ctx?.platforms || []).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPreviewPlat(p.id)}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                        previewPlat === p.id
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/40 text-muted-foreground border-border"
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                <pre className="rounded-md border bg-muted/30 p-2.5 text-[11px] font-mono whitespace-pre-wrap max-h-56 overflow-y-auto">
                  {activePkgText}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Premiere Client Sign-Off Analytics + Sovereign Vault Explorer */}
        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span>Premiere Portals &amp; Client Sign-Off ({(ctx?.premiere_rollup || []).length})</span>
                <Badge variant="outline" className="text-[10px] font-mono">Live Screening Rooms</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 max-h-52 overflow-y-auto">
              {(ctx?.premiere_rollup || []).slice(0, 6).map((p) => (
                <div key={p.id} className="rounded-md border p-2 text-xs flex items-center justify-between gap-2 bg-muted/20">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{p.title}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      {p.language_count} langs · {p.file_count} files · {p.release_zip_mb} MB ·{" "}
                      <span className={p.client_status === "approved" ? "text-emerald-600 font-semibold" : "text-amber-600"}>
                        {p.client_status}
                      </span>
                    </div>
                  </div>
                  <a
                    href={p.premiere_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium hover:bg-muted shrink-0"
                  >
                    <ExternalLink className="w-3 h-3" /> Open
                  </a>
                </div>
              ))}
              {!(ctx?.premiere_rollup || []).length && (
                <p className="text-xs text-muted-foreground">No Premiere Portals published yet.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">Sovereign Media Vault Explorer</CardTitle>
                <span className="text-[10px] font-mono text-muted-foreground">{vaultItems.length} shown</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {["all", "video", "archive", "image", "audio"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setVaultCat(cat)}
                    className={`px-2 py-0.5 rounded text-[10px] uppercase font-mono border ${
                      vaultCat === cat
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-muted/40 text-muted-foreground border-border"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <Input
                value={vaultQuery}
                onChange={(e) => setVaultQuery(e.target.value)}
                placeholder="Search vault assets (e.g. emp_, nle_, thumb)..."
                className="h-7 text-xs"
              />
            </CardHeader>
            <CardContent className="space-y-1 max-h-64 overflow-y-auto">
              {vaultItems.slice(0, 20).map((it) => (
                <div
                  key={it.filename}
                  className="flex items-center justify-between gap-2 rounded border px-2 py-1 text-[11px] bg-background"
                >
                  <a
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono truncate hover:underline text-foreground"
                    title={it.filename}
                  >
                    {it.filename}
                  </a>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {it.size_mb >= 1 ? `${it.size_mb} MB` : `${it.size_kb} KB`}
                    </span>
                    {it.protected ? (
                      <span title="Protected (linked to Launch Empire or Premiere)">
                        <Lock className="w-3 h-3 text-emerald-500" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDeleteVaultFile(it.filename)}
                        className="text-muted-foreground hover:text-destructive"
                        title="Delete file"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {(ctx?.dispatches || []).length > 0 && (
            <Card>
              <CardHeader className="py-2">
                <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">
                  Saved Distribution Dispatches ({ctx.dispatches.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 pb-2.5">
                {ctx.dispatches.slice(0, 5).map((d) => (
                  <div
                    key={d.id}
                    onClick={() => setActiveDispatch(d)}
                    className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1 text-xs cursor-pointer ${
                      activeDispatch?.id === d.id ? "bg-cyan-500/10 border-cyan-500/40" : "hover:bg-muted/40"
                    }`}
                  >
                    <span className="truncate font-medium">
                      {d.title} · {d.platforms?.length} plats
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteDispatch(d.id);
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

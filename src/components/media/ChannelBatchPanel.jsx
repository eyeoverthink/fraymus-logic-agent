import { useEffect, useState } from "react";
import {
  Archive,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Globe,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function ChannelBatchPanel() {
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [liveStatus, setLiveStatus] = useState("");

  const [ideas, setIdeas] = useState([]);
  const [palettes, setPalettes] = useState([]);
  const [cadences, setCadences] = useState([]);
  const [batches, setBatches] = useState([]);
  const [activeBatch, setActiveBatch] = useState(null);

  const [channelName, setChannelName] = useState("FRAYMUS 8-Bit Science Lab");
  const [selectedIds, setSelectedIds] = useState([
    "idea-barcode-scanner",
    "idea-octopus-camo",
    "idea-fiber-internet",
  ]);
  const [cadence, setCadence] = useState("mwf-3");
  const [paletteId, setPaletteId] = useState("nes-arcade");
  const [aspect, setAspect] = useState("9:16");
  const [useRtxAnchor, setUseRtxAnchor] = useState(true);
  const [autoDubLangs, setAutoDubLangs] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .getChannelBatchContext()
      .then((res) => {
        if (!active) return;
        setIdeas(res.ideas || []);
        setPalettes(res.palettes || []);
        setCadences(res.cadences || []);
        const saved = res.batches || [];
        setBatches(saved);
        if (saved.length > 0) setActiveBatch(saved[0]);
      })
      .catch((err) => toast.error(err?.message || "Could not load Channel Batch Autopilot"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function toggleIdea(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 7 ? [...prev, id] : prev
    );
  }

  function toggleDub(code) {
    setAutoDubLangs((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function handleRunBatch() {
    if (selectedIds.length === 0) {
      toast.error("Select at least 1 episode for your channel drop.");
      return;
    }
    const batchId = `chbat_${Math.random().toString(16).slice(2, 10)}`;
    setRunning(true);
    setLiveStatus(`Connecting SSE progress for ${selectedIds.length} episodes...`);
    let es = null;
    try {
      es = new EventSource(`/api/media/channel-batch/${encodeURIComponent(batchId)}/events`);
      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          if (data?.message) setLiveStatus(`${data.percent ?? 0}% · ${data.message}`);
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore SSE fallback
    }

    try {
      const res = await api.runChannelBatch({
        batch_id: batchId,
        channel_name: channelName.trim() || "FRAYMUS 8-Bit Science Lab",
        idea_ids: selectedIds,
        cadence,
        duration_sec: 10,
        aspect,
        palette_id: paletteId,
        use_rtx_anchor: useRtxAnchor,
        auto_dub_languages: autoDubLangs,
      });
      const b = res.batch;
      setActiveBatch(b);
      setBatches((prev) => [b, ...prev.filter((x) => x.id !== b.id)]);
      toast.success(
        `Batch-produced ${b.episode_count} episodes + UPLOAD_SCHEDULE.csv (${fmtBytes(b.zip_bytes)} .zip)!`
      );
    } catch (err) {
      toast.error(err?.message || "Channel batch production failed");
    } finally {
      if (es) es.close();
      setRunning(false);
      setLiveStatus("");
    }
  }

  async function handleDeleteBatch(id) {
    try {
      const res = await api.deleteChannelBatch(id);
      const next = res.items || [];
      setBatches(next);
      if (activeBatch?.id === id) setActiveBatch(next[0] || null);
      toast.success("Deleted channel batch");
    } catch (err) {
      toast.error(err?.message || "Failed to delete batch");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Faceless Channel Batch Autopilot…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Batch Command Deck */}
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-sky-500" />
              <CardTitle className="text-base">
                1-Click Faceless Channel Batch Factory &amp; 7-Day Content Calendar Autopilot (v5.2)
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40">
              Live SSE Queue · UPLOAD_SCHEDULE.csv · Ed25519 .zip
            </Badge>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Queue 1 to 7 fact-grounded 8-bit science episodes in one click. FRAYMUS autonomously renders each episode
            with unique anchors, NES Chiptune (`-14 LUFS`), optional multi-language bonus dubs, a publishing calendar,
            RFC-4180 <code>UPLOAD_SCHEDULE.csv</code>, and one Channel Drop <code>.zip</code>.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Channel Name</label>
              <Input
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Publishing Cadence</label>
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground"
              >
                {cadences.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.postTime})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Retro Palette &amp; Aspect</label>
              <div className="flex gap-1.5">
                <select
                  value={paletteId}
                  onChange={(e) => setPaletteId(e.target.value)}
                  className="flex-1 h-9 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
                >
                  {palettes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={aspect}
                  onChange={(e) => setAspect(e.target.value)}
                  className="w-24 h-9 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
                >
                  <option value="9:16">9:16</option>
                  <option value="16:9">16:9</option>
                </select>
              </div>
            </div>
          </div>

          {/* Multi-Select Episode Queue */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-500" />
                Episode Queue ({selectedIds.length} of 7 max selected)
              </span>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 text-[10px]"
                  onClick={() => {
                    setSelectedIds(ideas.slice(0, 3).map((x) => x.id));
                    setCadence("mwf-3");
                  }}
                >
                  3-Day Sprint
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 text-[10px]"
                  onClick={() => {
                    setSelectedIds(ideas.slice(0, 5).map((x) => x.id));
                    setCadence("daily-5");
                  }}
                >
                  5-Day Workweek
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-6 text-[10px]"
                  onClick={() => {
                    setSelectedIds(ideas.slice(0, 7).map((x) => x.id));
                    setCadence("daily-7");
                  }}
                >
                  7-Day Full Drop
                </Button>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {ideas.map((idea) => {
                const idx = selectedIds.indexOf(idea.id);
                const active = idx >= 0;
                return (
                  <button
                    key={idea.id}
                    type="button"
                    onClick={() => toggleIdea(idea.id)}
                    className={cn(
                      "rounded-lg border p-2 text-left transition-all cursor-pointer space-y-1",
                      active
                        ? "border-sky-500/70 bg-sky-500/10"
                        : "border-border bg-background hover:border-foreground/30"
                    )}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className={cn("font-bold px-1.5 py-0.5 rounded", active ? "bg-sky-500 text-white" : "bg-muted")}>
                        {active ? `DAY ${idx + 1}` : `#${idea.number}`}
                      </span>
                      <span className="text-muted-foreground truncate">{idea.category}</span>
                    </div>
                    <div className="text-[11px] font-medium text-foreground line-clamp-2 leading-snug">
                      {idea.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options + Launch CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useRtxAnchor}
                  onChange={(e) => setUseRtxAnchor(e.target.checked)}
                  className="accent-sky-500"
                />
                <span>Unique RTX SDXL 8-Bit Anchor per Day</span>
              </label>

              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Bonus Auto-Dub:</span>
                {["es", "fr", "ja"].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleDub(code)}
                    className={cn(
                      "px-2 py-0.5 rounded-full border text-[10px] font-mono uppercase cursor-pointer",
                      autoDubLangs.includes(code)
                        ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300"
                        : "bg-background border-border text-muted-foreground"
                    )}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="button"
              onClick={handleRunBatch}
              disabled={running || selectedIds.length === 0}
              className="gap-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold"
            >
              {running ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {liveStatus || `Producing ${selectedIds.length} Episodes…`}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Batch-Produce {selectedIds.length}-Day Channel Drop (v5.2)
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Publishing Calendar Theater */}
      {activeBatch && (
        <Card className="border-sky-500/40 bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <CardTitle className="text-base">{activeBatch.channel_name}</CardTitle>
                  <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40 text-[10px] font-mono">
                    {activeBatch.episode_count} SCHEDULED EPISODES · {activeBatch.aspect}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <ShieldCheck className="w-3 h-3 mr-1 text-amber-500" />
                    GlyphSmith {activeBatch.fx_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                    {(Number(activeBatch.total_duration_ms || 0) / 1000).toFixed(1)}s total
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Cadence: {activeBatch.cadence_name} · Ready for bulk upload to YouTube Shorts, Reels &amp; TikTok.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={activeBatch.csv_url}
                  download
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-muted"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                  UPLOAD_SCHEDULE.csv
                </a>
                <a
                  href={activeBatch.zip_url}
                  download
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 shadow-xs"
                >
                  <Archive className="w-4 h-4" />
                  Download Channel Drop .zip ({fmtBytes(activeBatch.zip_bytes)})
                </a>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {(activeBatch.episodes || []).map((ep) => (
                <div
                  key={ep.day_number}
                  className="rounded-xl border border-border bg-background/70 overflow-hidden flex flex-col"
                >
                  <div className="px-3 py-2 border-b border-border bg-muted/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge className="bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-500/40 text-[10px] font-mono">
                        DAY {ep.day_number} · {ep.weekday}
                      </Badge>
                      <span className="text-[10px] font-mono text-muted-foreground">{ep.publish_date}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      <Clock className="w-2.5 h-2.5 mr-1 text-sky-500" />
                      {ep.publish_time}
                    </Badge>
                  </div>

                  <div className="bg-black flex items-center justify-center max-h-[340px]">
                    <video
                      key={ep.video_url}
                      src={ep.video_url}
                      controls
                      playsInline
                      preload="metadata"
                      className="h-[310px] w-auto object-contain"
                    />
                  </div>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-foreground leading-snug">{ep.title}</div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
                        <span className="px-1.5 py-0.5 rounded bg-muted">{ep.anchor_provider}</span>
                        <span className="px-1.5 py-0.5 rounded bg-muted">
                          <Volume2 className="w-2.5 h-2.5 inline mr-0.5" />
                          {Number(ep.measured_lufs ?? -14).toFixed(1)} LUFS
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {(ep.hashtags || []).map((t) => (
                          <span key={t} className="text-[10px] font-mono text-sky-600 dark:text-sky-300 bg-sky-500/10 px-1.5 py-0.5 rounded">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <a
                        href={ep.video_url}
                        download
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                      >
                        <Download className="w-3 h-3" /> Day {ep.day_number} .mp4 ({fmtBytes(ep.bytes)})
                      </a>
                      {ep.dubs?.length > 0 && (
                        <Badge variant="outline" className="text-[10px] font-mono">
                          +{ep.dubs.map((d) => d.flag).join("/")}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Saved Batches Vault */}
      {batches.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Archive className="w-4 h-4 text-primary" />
              Saved Channel Drops ({batches.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {batches.map((b) => (
              <div
                key={b.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                  activeBatch?.id === b.id ? "border-sky-500/50 bg-sky-500/5" : "border-border bg-card"
                )}
              >
                <button
                  type="button"
                  onClick={() => setActiveBatch(b)}
                  className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
                >
                  <span className="font-semibold text-foreground">{b.channel_name}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {b.episode_count} episodes · {b.cadence_id}
                  </Badge>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {fmtBytes(b.zip_bytes)} · {b.fx_id}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <a
                    href={b.zip_url}
                    download
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
                  >
                    <Download className="w-3 h-3" /> .zip
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDeleteBatch(b.id)}
                    aria-label="Delete channel batch"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Music,
  Play,
  Sparkles,
  Trash2,
  Youtube,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function CreatorVaultImporterPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [customMaxSec, setCustomMaxSec] = useState("90");

  async function refresh() {
    try {
      const data = await api.getCreatorVaultContext();
      setCtx(data);
    } catch (err) {
      toast.error(err.message || "Failed to load Creator Vault Importer v7.1");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleIngestStarter() {
    setBusy("starter");
    try {
      const res = await api.ingestCreatorStarterPack();
      toast.success(`Imported ${res.starter_count} real @eyeoverthink4709 Starter Pack videos into Vault!`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Starter pack ingest failed");
    } finally {
      setBusy("");
    }
  }

  async function handleIngestSingle(video) {
    setBusy(video.video_id || "custom");
    try {
      const res = await api.ingestCreatorVideo({
        url: video.url || customUrl,
        video_id: video.video_id || "",
        title: video.title || "",
        category: video.category || "Creator Video",
        max_clip_sec: video.max_clip_sec != null ? video.max_clip_sec : Number(customMaxSec) || 0,
      });
      toast.success(`Imported "${res.imported.title}" (${res.imported.duration_sec}s · ${res.imported.width}x${res.imported.height})`);
      if (!video.video_id) setCustomUrl("");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Video ingest failed");
    } finally {
      setBusy("");
    }
  }

  async function handleRunBenchmark() {
    setBusy("benchmark");
    try {
      const res = await api.runCreatorBenchmark({
        title: "Eyeoverthink® Real-Content Sovereign Benchmark",
      });
      toast.success(`4-Studio Real-Content Benchmark PASSED in ${(res.benchmark.total_ms / 1000).toFixed(1)}s!`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Real-content benchmark failed");
    } finally {
      setBusy("");
    }
  }

  async function handleDelete(id) {
    setBusy(`del_${id}`);
    try {
      await api.deleteCreatorImport(id);
      toast.success("Removed imported video from Vault");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    } finally {
      setBusy("");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Sovereign Creator Vault Importer (v7.1.0)...
      </div>
    );
  }

  const channel = ctx?.channel || { videos: [] };
  const imports = ctx?.imports || [];
  const benchmarks = ctx?.benchmarks || [];
  const latestBench = benchmarks[0] || null;
  const importedIds = new Set(imports.map((x) => x.video_id));

  return (
    <div className="space-y-3">
      {/* Top Banner */}
      <Card className="border-rose-500/35">
        <CardHeader className="py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Youtube className="w-5 h-5 text-rose-500 shrink-0" />
                Sovereign Creator Vault Importer &amp; Real-Content Benchmark (v7.1.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Pre-loaded with <strong>{channel.owner} ({channel.handle} · {channel.brand})</strong> — pulls your real footage via local <code>yt-dlp</code>, extracts <code>&lt;=12s</code> vocal/voice clips + hero frames, and runs a 4-studio real-content benchmark (NLE Sizzle · Viral <code>9:16</code> · Merch <code>.svg/.stl</code> · <code>2-Bit</code> Remix).
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5 items-center">
              <Badge
                variant="outline"
                className={`text-[10px] font-mono whitespace-nowrap shrink-0 ${
                  ctx?.yt_dlp?.available
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                    : "bg-amber-500/10 text-amber-600 border-amber-500/35"
                }`}
              >
                yt-dlp: {ctx?.yt_dlp?.available ? ctx.yt_dlp.version : "Missing"}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                {imports.length} Ingested · {benchmarks.length} Benchmarks
              </Badge>
              <Button
                onClick={handleIngestStarter}
                disabled={Boolean(busy)}
                size="sm"
                className="h-7 px-3 text-xs whitespace-nowrap shrink-0 bg-rose-600 hover:bg-rose-700 text-white"
              >
                {busy === "starter" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1" />}
                Pull 3-Video Starter Pack
              </Button>
              <Button
                onClick={handleRunBenchmark}
                disabled={Boolean(busy) || imports.length === 0}
                size="sm"
                className="h-7 px-3 text-xs whitespace-nowrap shrink-0 bg-violet-600 hover:bg-violet-700 text-white"
              >
                {busy === "benchmark" ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1" />}
                Run 4-Studio Real Benchmark
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Real-Content Benchmark Outputs + Ingested Vault Assets */}
        <div className="lg:col-span-7 space-y-3">
          {latestBench && (
            <Card className="border-emerald-500/35 bg-emerald-500/5">
              <CardHeader className="py-2.5 pb-1.5">
                <CardTitle className="text-sm flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    4-Studio Real-Content Benchmark PASSED ({(latestBench.total_ms / 1000).toFixed(1)}s)
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                    {latestBench.source_count} Real Videos · {latestBench.fx_id}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-3 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Stage 1: NLE Sizzle Reel */}
                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="truncate">1. NLE Sizzle Reel (v6.2)</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        {latestBench.stages?.nle_sizzle?.integrated_lufs} LUFS
                      </Badge>
                    </div>
                    {latestBench.stages?.nle_sizzle?.video_url && (
                      <video
                        src={latestBench.stages.nle_sizzle.video_url}
                        controls
                        className="w-full aspect-video rounded bg-black object-cover"
                      />
                    )}
                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                      <span>{latestBench.stages?.nle_sizzle?.clip_count} clips · {latestBench.stages?.nle_sizzle?.duration_sec}s</span>
                      {latestBench.stages?.nle_sizzle?.zip_url && (
                        <a href={latestBench.stages.nle_sizzle.zip_url} className="text-violet-600 hover:underline">Master .zip</a>
                      )}
                    </div>
                  </div>

                  {/* Stage 4: 2-Bit Game Boy Remix */}
                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="truncate">4. 2-Bit Game Boy Remix (v6.8)</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        {(latestBench.stages?.retro_2bit?.elapsed_ms / 1000).toFixed(1)}s
                      </Badge>
                    </div>
                    {latestBench.stages?.retro_2bit?.video_url && (
                      <video
                        src={latestBench.stages.retro_2bit.video_url}
                        controls
                        className="w-full aspect-video rounded bg-black object-cover"
                      />
                    )}
                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                      <span>4-Shade LCD + Pulse WAV</span>
                      {latestBench.stages?.retro_2bit?.ai_tools_log_url && (
                        <a href={latestBench.stages.retro_2bit.ai_tools_log_url} target="_blank" rel="noreferrer" className="text-emerald-600 hover:underline">ai_tools_log.txt</a>
                      )}
                    </div>
                  </div>

                  {/* Stage 2: Viral 9:16 Short */}
                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="truncate">2. Viral 9:16 Shorts (v5.0)</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        Hook {latestBench.stages?.viral_shorts?.top_hook_score}/100
                      </Badge>
                    </div>
                    {latestBench.stages?.viral_shorts?.top_clip_url && (
                      <video
                        src={latestBench.stages.viral_shorts.top_clip_url}
                        controls
                        className="w-full h-32 rounded bg-black object-contain"
                      />
                    )}
                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                      <span>{latestBench.stages?.viral_shorts?.clip_count} shorts · Blurred Pillars</span>
                      {latestBench.stages?.viral_shorts?.zip_url && (
                        <a href={latestBench.stages.viral_shorts.zip_url} className="text-sky-600 hover:underline">Viral .zip</a>
                      )}
                    </div>
                  </div>

                  {/* Stage 3: Physical Merch Warhol + STL */}
                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="truncate">3. Merch Stencil &amp; 3D STL (v6.8)</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        STL {latestBench.stages?.physical_merch?.stl_kb} KB
                      </Badge>
                    </div>
                    {latestBench.stages?.physical_merch?.warhol_url && (
                      <img
                        src={latestBench.stages.physical_merch.warhol_url}
                        alt="Warhol 4-Panel from Real Creator Frame"
                        className="w-full h-32 rounded border object-contain bg-muted/20"
                      />
                    )}
                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                      <span>Vinyl .svg · HTV · Warhol · 3D .stl</span>
                      {latestBench.stages?.physical_merch?.zip_url && (
                        <a href={latestBench.stages.physical_merch.zip_url} className="text-amber-600 hover:underline">Merch .zip</a>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Ingested Creator Media Vault */}
          <Card>
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-rose-500 shrink-0" />
                  Ingested Real Creator Vault ({imports.length})
                </span>
                <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                  Auto-Linked to All 40 Studios
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 space-y-2">
              {imports.length === 0 ? (
                <div className="rounded border border-dashed p-4 text-xs text-muted-foreground text-center">
                  No channel videos imported yet. Click <strong>Pull 3-Video Starter Pack</strong> above or import any video from the <code>@eyeoverthink4709</code> catalog.
                </div>
              ) : (
                <div className="space-y-2">
                  {imports.map((item) => (
                    <div key={item.id} className="rounded border p-2 bg-muted/20 flex flex-col sm:flex-row gap-2.5 items-start">
                      <img
                        src={item.frame_url}
                        alt={item.title}
                        className="w-28 h-16 rounded border object-cover shrink-0 bg-black"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-semibold text-xs truncate">{item.title}</div>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive shrink-0"
                            onClick={() => handleDelete(item.id)}
                            disabled={busy === `del_${item.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1 text-[10px] font-mono text-muted-foreground">
                          <Badge variant="outline" className="text-[9px]">{item.category}</Badge>
                          <span>{item.width}x{item.height}</span>
                          <span>· {item.duration_sec}s</span>
                          <span>· {item.integrated_lufs} LUFS</span>
                          <span>· {(item.size_kb / 1024).toFixed(1)} MB</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <a href={item.video_url} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-rose-600 hover:underline flex items-center gap-0.5">
                            <Play className="w-3 h-3" /> Master MP4
                          </a>
                          <a href={item.voice_mp3_url} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-violet-600 hover:underline flex items-center gap-0.5">
                            <Music className="w-3 h-3" /> Voice Ref ({item.voice_duration_sec}s .mp3)
                          </a>
                          <a href={item.frame_url} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-emerald-600 hover:underline">
                            Hero Frame .png
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Custom YouTube Importer + Full 10-Video @eyeoverthink4709 Catalog */}
        <div className="lg:col-span-5 space-y-3">
          <Card className="border-sky-500/30">
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Download className="w-4 h-4 text-sky-500 shrink-0" />
                Import Any YouTube URL or Short
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 space-y-2">
              <div className="flex gap-2">
                <Input
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or Shorts URL"
                  className="h-8 text-xs font-mono"
                />
                <Input
                  value={customMaxSec}
                  onChange={(e) => setCustomMaxSec(e.target.value)}
                  placeholder="Max s"
                  title="Max clip seconds (0 = full video)"
                  className="h-8 w-16 text-xs font-mono shrink-0"
                />
                <Button
                  onClick={() => handleIngestSingle({ url: customUrl })}
                  disabled={!customUrl.trim() || Boolean(busy)}
                  size="sm"
                  className="h-8 px-3 text-xs whitespace-nowrap shrink-0 bg-sky-600 hover:bg-sky-700 text-white"
                >
                  {busy === "custom" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Import"}
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Downloads local H.264 MP4 + extracts a <code>&lt;=12s</code> clean voice/vocal clip &amp; hero portrait frame into <code>data/media/</code>.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span>{channel.handle} Channel Catalog ({(channel.videos || []).length})</span>
                <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                  {channel.brand}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3 space-y-1.5 max-h-[520px] overflow-y-auto">
              {(channel.videos || []).map((v) => {
                const isImported = importedIds.has(v.video_id);
                return (
                  <div key={v.video_id} className="rounded border p-2 text-xs flex items-center justify-between gap-2 bg-background">
                    <div className="min-w-0">
                      <div className="font-semibold text-[11px] truncate flex items-center gap-1.5">
                        <span className="truncate">{v.title}</span>
                        {v.starter_pack && (
                          <Badge variant="outline" className="text-[8px] font-mono shrink-0 border-rose-500/40 text-rose-600">
                            STARTER
                          </Badge>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-muted-foreground truncate">
                        {v.category} · {v.duration_label} · {v.video_id}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={isImported ? "outline" : "default"}
                      className="h-6 px-2 text-[10px] whitespace-nowrap shrink-0"
                      onClick={() => handleIngestSingle(v)}
                      disabled={Boolean(busy)}
                    >
                      {busy === v.video_id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isImported ? (
                        "Re-Sync"
                      ) : (
                        "Import"
                      )}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

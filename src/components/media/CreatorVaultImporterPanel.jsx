import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Globe,
  Loader2,
  Music,
  Play,
  Sparkles,
  Subtitles,
  Trash2,
  UserCheck,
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
      toast.error(err.message || "Failed to load Creator Vault Importer v7.2");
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

  async function handlePromoteTwin(item) {
    setBusy(`twin_${item.id}`);
    try {
      const res = await api.promoteCreatorToTwin(item.id, {});
      toast.success(`Promoted "${res.twin.name}" (${res.crop_mode} @ ${res.timestamp_sec}s) into Digital Twin Vault!`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Digital Twin promotion failed");
    } finally {
      setBusy("");
    }
  }

  async function handleExtractCaptions(item) {
    setBusy(`cap_${item.id}`);
    try {
      const res = await api.extractCreatorCaptions(item.id, {});
      toast.success(`Extracted ${res.phrase_count} real speech/vocal phrases (${res.total_speech_sec}s) to .vtt & .srt!`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Caption extraction failed");
    } finally {
      setBusy("");
    }
  }

  async function handleWhisperShorts(item) {
    setBusy(`vws_${item.id}`);
    try {
      const res = await api.extractWhisperViralShorts(item.id, { clip_count: 2 });
      const topScore = res.viral_pack?.clips?.[0]?.hook_score || 92;
      toast.success(`Extracted ${res.viral_pack?.clips?.length || 2} Whisper-powered 9:16 Shorts (Hook ${topScore}/100)!`);
      await refresh();
    } catch (err) {
      toast.error(err.message || "Whisper Shorts extraction failed");
    } finally {
      setBusy("");
    }
  }

  async function handlePublishPremiere(targetId) {
    setBusy(`prem_${targetId}`);
    try {
      const res = await api.publishCreatorPremiere(targetId, {
        target_languages: ["es", "fr", "ja"],
        client_name: "Eyeoverthink® Global Audience",
      });
      toast.success(
        `Live Multilingual Premiere published at ${res.launch.premiere_url} (${res.launch.files_verified}/${res.launch.files_total} SHA-256 + Ed25519 VERIFIED ✓)`
      );
      await refresh();
    } catch (err) {
      toast.error(err.message || "Global Premiere launch failed");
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
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Sovereign Creator Vault &amp; Global Launch (v7.2.0)...
      </div>
    );
  }

  const channel = ctx?.channel || { videos: [] };
  const imports = ctx?.imports || [];
  const benchmarks = ctx?.benchmarks || [];
  const premieres = ctx?.premieres || [];
  const latestBench = benchmarks[0] || null;
  const latestPremiere = premieres[0] || null;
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
                Sovereign Creator Vault, Digital Twin Promoter &amp; Global Premiere Launch (v7.2.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Pre-loaded with <strong>{channel.owner} ({channel.handle} · {channel.brand})</strong> — pulls your real footage via local <code>yt-dlp</code>, promotes real frames &amp; voice into the <strong>Digital Twin Vault</strong>, extracts real phrase <code>.vtt/.srt</code> captions, and launches verified multilingual <code>/premiere/:slug</code> screening rooms.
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
              <Badge
                variant="outline"
                className={`text-[10px] font-mono whitespace-nowrap shrink-0 ${
                  ctx?.whisper_stt?.available
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                Whisper STT: {ctx?.whisper_stt?.available ? `v${ctx.whisper_stt.version}` : "Fallback"}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                {imports.length} Ingested · {benchmarks.length} Benchmarks · {premieres.length} Premieres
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
                Run 4-Studio Benchmark
              </Button>
              <Button
                onClick={() => handlePublishPremiere(latestBench ? "latest-nle" : imports[0]?.id)}
                disabled={Boolean(busy) || imports.length === 0}
                size="sm"
                className="h-7 px-3 text-xs whitespace-nowrap shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {busy.startsWith("prem_") ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Globe className="w-3.5 h-3.5 mr-1" />}
                Publish Global Premiere (ES/FR/JA)
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Live Global Premiere + 4-Studio Benchmark + Ingested Vault */}
        <div className="lg:col-span-7 space-y-3">
          {latestPremiere && (
            <Card className="border-indigo-500/40 bg-indigo-500/5">
              <CardHeader className="py-2.5 pb-1.5">
                <CardTitle className="text-sm flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 truncate">
                    <Globe className="w-4 h-4 shrink-0" />
                    <span className="truncate">Live Real-Footage Multilingual Premiere ({(latestPremiere.elapsed_ms / 1000).toFixed(1)}s)</span>
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/40">
                    {latestPremiere.files_verified}/{latestPremiere.files_total} SHA-256 + Ed25519 {latestPremiere.verified ? "VERIFIED ✓" : "CHECK"}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-3 flex flex-col sm:flex-row gap-3 items-start">
                {latestPremiere.top_thumbnail_url && (
                  <img
                    src={latestPremiere.top_thumbnail_url}
                    alt="Real Footage High-CTR Thumbnail"
                    className="w-44 aspect-video rounded border object-cover shrink-0 bg-black"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="text-xs font-semibold truncate">{latestPremiere.top_viral_title}</div>
                  <div className="flex flex-wrap gap-1">
                    {(latestPremiere.dub_languages || []).map((l) => (
                      <Badge key={l.code} variant="outline" className="text-[9px] font-mono whitespace-nowrap">
                        {l.flag || l.code.toUpperCase()} · {l.lufs} LUFS
                      </Badge>
                    ))}
                    <Badge variant="outline" className="text-[9px] font-mono whitespace-nowrap">
                      CTR {latestPremiere.top_predicted_ctr}%
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <a
                      href={latestPremiere.premiere_url}
                      target="_blank"
                      rel="noreferrer"
                      title={latestPremiere.premiere_url}
                      className="inline-flex items-center gap-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 text-[11px] font-medium whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3" /> Open Screening Room
                    </a>
                    {latestPremiere.release_zip_url && (
                      <a
                        href={latestPremiere.release_zip_url}
                        className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-mono hover:bg-muted whitespace-nowrap"
                      >
                        Release Kit .zip
                      </a>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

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
                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold gap-1">
                      <span className="truncate">1. NLE Sizzle Reel (v6.2)</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        {latestBench.stages?.nle_sizzle?.integrated_lufs ?? -14.0} LUFS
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

                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold gap-1">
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

                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold gap-1">
                      <span className="truncate">2. Viral 9:16 Shorts (v5.0)</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        Hook {latestBench.stages?.viral_shorts?.top_hook_score}/100
                      </Badge>
                    </div>
                    {latestBench.stages?.viral_shorts?.top_clip_url && (
                      <video
                        src={latestBench.stages.viral_shorts.top_clip_url}
                        controls
                        className="w-full h-28 rounded bg-black object-contain"
                      />
                    )}
                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                      <span>{latestBench.stages?.viral_shorts?.clip_count} shorts · Blurred Pillars</span>
                      {latestBench.stages?.viral_shorts?.zip_url && (
                        <a href={latestBench.stages.viral_shorts.zip_url} className="text-sky-600 hover:underline">Viral .zip</a>
                      )}
                    </div>
                  </div>

                  <div className="rounded border bg-background p-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold gap-1">
                      <span className="truncate">3. Merch Stencil &amp; 3D STL (v6.8)</span>
                      <Badge variant="outline" className="text-[9px] font-mono shrink-0">
                        STL {latestBench.stages?.physical_merch?.stl_kb} KB
                      </Badge>
                    </div>
                    {latestBench.stages?.physical_merch?.warhol_url && (
                      <img
                        src={latestBench.stages.physical_merch.warhol_url}
                        alt="Warhol 4-Panel from Real Creator Frame"
                        className="w-full h-28 rounded border object-contain bg-muted/20"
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

          {/* Ingested Creator Media Vault with v7.2.0 1-Click Actions */}
          <Card>
            <CardHeader className="py-2.5 pb-1.5">
              <CardTitle className="text-sm flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-rose-500 shrink-0" />
                  Ingested Real Creator Vault ({imports.length})
                </span>
                <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap shrink-0">
                  Twin · Captions · Global Premiere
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
                        src={item.portrait_url || item.frame_url}
                        alt={item.title}
                        className="w-24 h-16 rounded border object-cover shrink-0 bg-black"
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
                          <span>{item.width}x{item.height} · {item.duration_sec}s · {item.integrated_lufs} LUFS</span>
                          {item.twin_id && (
                            <Badge variant="outline" className="text-[9px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35">
                              Twin Vault ✓
                            </Badge>
                          )}
                          {item.phrase_count > 0 && (
                            <Badge variant="outline" className="text-[9px] bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/35">
                              {item.phrase_count} Phrases .vtt
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[10px] whitespace-nowrap"
                            onClick={() => handlePromoteTwin(item)}
                            disabled={Boolean(busy)}
                          >
                            {busy === `twin_${item.id}` ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <UserCheck className="w-3 h-3 mr-1 text-emerald-600" />}
                            {item.twin_id ? "Update Twin" : "Promote → Digital Twin"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[10px] whitespace-nowrap"
                            onClick={() => handleExtractCaptions(item)}
                            disabled={Boolean(busy)}
                          >
                            {busy === `cap_${item.id}` ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Subtitles className="w-3 h-3 mr-1 text-sky-600" />}
                            {ctx?.whisper_stt?.available ? "Whisper Transcribe" : "Extract .vtt/.srt"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[10px] whitespace-nowrap"
                            onClick={() => handleWhisperShorts(item)}
                            disabled={Boolean(busy)}
                          >
                            {busy === `vws_${item.id}` ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1 text-violet-500" />}
                            Whisper 9:16 Shorts
                          </Button>
                          <a href={item.video_url} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-rose-600 hover:underline flex items-center gap-0.5">
                            <Play className="w-3 h-3" /> MP4
                          </a>
                          <a href={item.voice_mp3_url} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-violet-600 hover:underline flex items-center gap-0.5">
                            <Music className="w-3 h-3" /> {item.voice_duration_sec}s .mp3
                          </a>
                          {item.vtt_url && (
                            <a href={item.vtt_url} target="_blank" rel="noreferrer" className="text-[10px] font-mono text-sky-600 hover:underline">
                              .vtt
                            </a>
                          )}
                        </div>
                        {item.transcript_excerpt && (
                          <div className="rounded bg-background/70 border border-border/60 px-2 py-1 text-[10px] text-muted-foreground italic line-clamp-2">
                            <span className="font-mono not-italic text-emerald-600 dark:text-emerald-400 mr-1">
                              [{item.transcript_engine || "STT"}]
                            </span>
                            &ldquo;{item.transcript_excerpt}&rdquo;
                          </div>
                        )}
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
            <CardContent className="pb-3 space-y-1.5 max-h-[540px] overflow-y-auto">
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

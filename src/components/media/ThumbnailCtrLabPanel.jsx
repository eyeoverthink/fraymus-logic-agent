import { useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Film,
  Flame,
  Loader2,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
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

function pickBestHeroVideo(videos = []) {
  if (!Array.isArray(videos) || videos.length === 0) return "";
  const master = videos.find((v) => /proj_.*_master_.*\.mp4$/i.test(v.file || ""));
  if (master) return master.url;
  const react = videos.find((v) => /^react_.*\.mp4$/i.test(v.file || ""));
  if (react) return react.url;
  return videos[0]?.url || "";
}

export default function ThumbnailCtrLabPanel({ handoffAsset = null, onClearHandoff = null }) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [ollamaOnline, setOllamaOnline] = useState(false);
  const [ollamaModel, setOllamaModel] = useState("");
  const [videos, setVideos] = useState([]);
  const [twins, setTwins] = useState([]);
  const [packs, setPacks] = useState([]);
  const [activePack, setActivePack] = useState(null);

  const [topic, setTopic] = useState("8-Bit AI Viral Video Studio");
  const [channelName, setChannelName] = useState("FRAYMUS Sovereign Studio");
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [avatarTwinId, setAvatarTwinId] = useState("");

  // Interactive YouTube Feed A/B Simulator State
  const [feedMode, setFeedMode] = useState("desktop"); // "desktop" | "mobile"
  const [selectedVariantKey, setSelectedVariantKey] = useState("A");
  const [selectedTitleIdx, setSelectedTitleIdx] = useState(0);

  useEffect(() => {
    if (!handoffAsset?.videoUrl) return;
    setSourceVideoUrl(handoffAsset.videoUrl);
    if (handoffAsset.title) setTopic(handoffAsset.title);
    setVideos((prev) =>
      prev.some((v) => v.url === handoffAsset.videoUrl)
        ? prev
        : [{ url: handoffAsset.videoUrl, file: `${handoffAsset.title || "NLE Master"} (Handoff)` }, ...prev]
    );
    toast.success(`Loaded "${handoffAsset.title || "NLE Master"}" into CTR Thumbnail Lab`);
    onClearHandoff?.();
  }, [handoffAsset, onClearHandoff]);

  useEffect(() => {
    let active = true;
    api
      .getCtrLabContext()
      .then((res) => {
        if (!active) return;
        setOllamaOnline(Boolean(res.ollama_online));
        setOllamaModel(res.ollama_model || "");
        const vids = res.available_videos || [];
        setVideos(vids);
        setSourceVideoUrl((prev) => prev || pickBestHeroVideo(vids));
        const dTwins = res.digital_twins || [];
        setTwins(dTwins);
        if (dTwins[0]) setAvatarTwinId((prev) => prev || dTwins[0].id);
        const saved = res.packs || [];
        setPacks(saved);
        if (saved.length > 0) setActivePack(saved[0]);
      })
      .catch((err) => toast.error(err?.message || "Could not load CTR Thumbnail A/B Lab"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleGenerate() {
    if (topic.trim().length < 3) {
      toast.error("Enter a video topic first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await api.generateCtrAbPack({
        topic: topic.trim(),
        channel_name: channelName.trim() || "FRAYMUS Sovereign Studio",
        source_video_url: sourceVideoUrl,
        avatar_twin_id: avatarTwinId,
      });
      const pack = res.pack;
      setActivePack(pack);
      setSelectedVariantKey("A");
      setSelectedTitleIdx(0);
      setPacks((prev) => [pack, ...prev.filter((p) => p.id !== pack.id)]);
      toast.success(
        `Generated 3 High-CTR Thumbnails + 5 Scored Titles (${fmtBytes(pack.zip_bytes)} .zip)!`
      );
    } catch (err) {
      toast.error(err?.message || "CTR A/B generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDeletePack(id) {
    try {
      const res = await api.deleteCtrAbPack(id);
      const next = res.items || [];
      setPacks(next);
      if (activePack?.id === id) setActivePack(next[0] || null);
      toast.success("Deleted CTR A/B pack");
    } catch (err) {
      toast.error(err?.message || "Failed to delete pack");
    }
  }

  const activeVariant =
    activePack?.variants?.find((v) => v.key === selectedVariantKey) || activePack?.variants?.[0] || null;
  const activeTitle = activePack?.titles?.[selectedTitleIdx] || activePack?.titles?.[0] || null;

  function handleCopyWinner() {
    if (!activeTitle || !activePack) return;
    const text = `${activeTitle.title}\n\n${(activePack.tags || []).join(" ")}`;
    navigator.clipboard?.writeText(text);
    toast.success("Copied winning YouTube title + tags!");
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Sovereign CTR Thumbnail A/B Lab…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Command Deck */}
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-500" />
              <CardTitle className="text-base">
                Sovereign CTR Thumbnail A/B Lab &amp; Hook Title Simulator (v5.4)
              </CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] font-mono",
                  ollamaOnline
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
                )}
              >
                <Cpu className="w-3 h-3 mr-1" />
                {ollamaOnline ? `Ollama CTR Strategist · ${ollamaModel}` : "Sovereign CTR Scorer"}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40">
                3× 1280×720 Thumbnails · 5 Scored Titles · Feed A/B Preview
              </Badge>
            </div>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Generate <strong>3 competing 1280×720 High-CTR Thumbnail Variants</strong> (with baked impact typography
            &amp; your Digital Twin reaction badge) plus <strong>5 scored Viral Titles</strong>, preview them inside a
            live YouTube Desktop &amp; Mobile Home Feed simulator, and export a 1-click Ed25519-sealed{" "}
            <code>CTR Launch Pack .zip</code>.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Video Topic / Hook</label>
              <Input value={topic} onChange={(e) => setTopic(e.target.value)} className="text-xs" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Channel Name</label>
              <Input value={channelName} onChange={(e) => setChannelName(e.target.value)} className="text-xs" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1">
                <Film className="w-3.5 h-3.5 text-primary" /> Hero Frame Source MP4
              </label>
              <select
                value={sourceVideoUrl}
                onChange={(e) => setSourceVideoUrl(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
              >
                {videos.length === 0 && <option value="">Procedural Dark Studio Canvas</option>}
                {videos.map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.file} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-amber-500" /> Reaction Twin Cutout
              </label>
              <select
                value={avatarTwinId}
                onChange={(e) => setAvatarTwinId(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
              >
                {twins.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating 3 Thumbnails &amp; Scoring 5 Titles…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate 3 Thumbnail Variants + 5 Scored Titles (v5.4)
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Interactive A/B Feed Simulator & Scorecard */}
      {activePack && (
        <Card className="border-amber-500/40 bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <CardTitle className="text-base">{activePack.topic}</CardTitle>
                  <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 text-[10px] font-mono">
                    TOP PREDICTED CTR: {activePack.variants?.[0]?.predicted_ctr}%
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <ShieldCheck className="w-3 h-3 mr-1 text-amber-500" />
                    GlyphSmith {activePack.fx_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                    {(Number(activePack.total_duration_ms || 0) / 1000).toFixed(1)}s local render
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Click any Thumbnail Variant (A/B/C) and any Title below to live-test them in Desktop vs. Mobile YouTube Feed preview.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="outline" className="gap-1.5 text-xs" onClick={handleCopyWinner}>
                  <Copy className="w-3.5 h-3.5" /> Copy Winning Title + Tags
                </Button>
                <a
                  href={activePack.zip_url}
                  download
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 shadow-xs"
                >
                  <Archive className="w-4 h-4" />
                  Download CTR Launch Pack .zip ({fmtBytes(activePack.zip_bytes)})
                </a>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* 3 Competing Thumbnails Strip */}
            <div className="grid gap-3 md:grid-cols-3">
              {(activePack.variants || []).map((v) => {
                const selected = v.key === activeVariant?.key;
                return (
                  <div
                    key={v.key}
                    onClick={() => setSelectedVariantKey(v.key)}
                    className={cn(
                      "rounded-xl border overflow-hidden cursor-pointer transition-all",
                      selected
                        ? "border-amber-500 ring-2 ring-amber-500/30 bg-amber-500/5"
                        : "border-border bg-background/70 hover:border-foreground/30"
                    )}
                  >
                    <div className="px-3 py-1.5 border-b border-border bg-muted/40 flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">{v.name}</span>
                      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 text-[10px] font-mono">
                        {v.predicted_ctr}% CTR
                      </Badge>
                    </div>
                    <img src={v.image_url} alt={v.name} className="w-full aspect-video object-cover bg-black" />
                    <div className="p-2.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-muted-foreground line-clamp-1">{v.rationale}</span>
                      <a
                        href={v.image_url}
                        download
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 shrink-0 rounded border border-border px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
                      >
                        <Download className="w-2.5 h-2.5" /> PNG
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live YouTube Feed Previewer + 5 Scored Titles */}
            <div className="grid gap-4 lg:grid-cols-12">
              {/* Feed Preview */}
              <div className="lg:col-span-5 rounded-xl border border-border bg-slate-950 text-slate-100 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-400">Live YouTube Feed A/B Preview</span>
                  <div className="inline-flex rounded-md border border-slate-700 overflow-hidden text-[11px]">
                    <button
                      type="button"
                      onClick={() => setFeedMode("desktop")}
                      className={cn(
                        "px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer",
                        feedMode === "desktop" ? "bg-amber-500 text-slate-950 font-semibold" : "text-slate-400"
                      )}
                    >
                      <Monitor className="w-3 h-3" /> Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeedMode("mobile")}
                      className={cn(
                        "px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer",
                        feedMode === "mobile" ? "bg-amber-500 text-slate-950 font-semibold" : "text-slate-400"
                      )}
                    >
                      <Smartphone className="w-3 h-3" /> Mobile
                    </button>
                  </div>
                </div>

                {activeVariant && activeTitle && (
                  <div className={cn("mx-auto space-y-2.5", feedMode === "mobile" ? "max-w-[300px]" : "w-full")}>
                    <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-slate-800">
                      <img src={activeVariant.image_url} alt="YouTube Feed Mockup" className="w-full h-full object-cover" />
                      <span className="absolute bottom-2 right-2 bg-black/85 text-white text-[10px] font-mono px-1.5 py-0.5 rounded">
                        08:42
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-xs font-bold text-amber-300 shrink-0">
                        FS
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold text-white leading-snug line-clamp-2">
                          {activeTitle.title}
                        </div>
                        <div className="text-xs text-slate-400">
                          {activePack.channel_name} · 142K views · 2 hours ago
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            CTR {activeVariant.predicted_ctr}%
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            {activeTitle.char_count} chars {activeTitle.mobile_safe ? "✓ Mobile-Safe" : "⚠ Truncates"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 5 Scored Viral Titles */}
              <div className="lg:col-span-7 space-y-2">
                <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  5 Scored Viral Title Variants (Click to Live-Test in Feed)
                </div>
                {(activePack.titles || []).map((t, idx) => {
                  const sel = idx === selectedTitleIdx;
                  return (
                    <button
                      key={t.rank}
                      type="button"
                      onClick={() => setSelectedTitleIdx(idx)}
                      className={cn(
                        "w-full rounded-lg border p-2.5 text-left transition-all cursor-pointer flex items-center justify-between gap-3",
                        sel ? "border-amber-500/70 bg-amber-500/10" : "border-border bg-background hover:border-foreground/30"
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-semibold text-foreground">{t.title}</div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-muted-foreground">
                          <span className="px-1.5 py-0.5 rounded bg-muted">{t.angle}</span>
                          <span>Curiosity {t.curiosity_gap}</span>
                          <span>Clarity {t.clarity}</span>
                          <span>{t.char_count} chars</span>
                        </div>
                      </div>
                      <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 text-xs font-mono shrink-0">
                        {t.ctr_score}/100
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {packs.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Saved CTR A/B Packs ({packs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {packs.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                  activePack?.id === p.id ? "border-amber-500/50 bg-amber-500/5" : "border-border bg-card"
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActivePack(p);
                    setSelectedVariantKey("A");
                    setSelectedTitleIdx(0);
                  }}
                  className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
                >
                  <span className="font-semibold text-foreground">{p.topic}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    3 thumbs · 5 titles
                  </Badge>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {fmtBytes(p.zip_bytes)} · {p.fx_id}
                  </span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDeletePack(p.id)}
                  aria-label="Delete CTR pack"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

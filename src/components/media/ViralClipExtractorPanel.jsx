import { useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Download,
  FileText,
  Film,
  Flame,
  Loader2,
  Scissors,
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const DEFAULT_SCRIPT =
  "Stop paying monthly cloud bills to rent your own creative studio. With FRAYMUS Studio running locally on your RTX GPU, you animate your stylized digital twin, master broadcast audio, and ship Ed25519 verified cinema worldwide.";

function pickDefaultVideo(videos = []) {
  if (!Array.isArray(videos) || videos.length === 0) return "";
  const master = videos.find((v) => /proj_.*_master_.*\.mp4$/i.test(v.file || v.url || ""));
  if (master) return master.url;
  return videos[0]?.url || "";
}

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function ViralClipExtractorPanel({ handoffAsset = null, onClearHandoff = null }) {
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);

  const [reframeModes, setReframeModes] = useState([]);
  const [ollamaOnline, setOllamaOnline] = useState(false);
  const [ollamaModel, setOllamaModel] = useState("");
  const [videos, setVideos] = useState([]);
  const [packs, setPacks] = useState([]);
  const [activePack, setActivePack] = useState(null);

  const [title, setTitle] = useState("FRAYMUS Sovereign Shorts Drop");
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [scriptText, setScriptText] = useState(DEFAULT_SCRIPT);
  const [clipCount, setClipCount] = useState(3);
  const [reframeMode, setReframeMode] = useState("blurred-pillars");
  const [burnHookBanner, setBurnHookBanner] = useState(true);

  useEffect(() => {
    if (!handoffAsset?.videoUrl) return;
    setSourceVideoUrl(handoffAsset.videoUrl);
    if (handoffAsset.title) setTitle(handoffAsset.title);
    setVideos((prev) =>
      prev.some((v) => v.url === handoffAsset.videoUrl)
        ? prev
        : [{ url: handoffAsset.videoUrl, file: `${handoffAsset.title || "NLE Master"} (Handoff)` }, ...prev]
    );
    toast.success(`Loaded "${handoffAsset.title || "NLE Master"}" into Viral Clip Extractor`);
    onClearHandoff?.();
  }, [handoffAsset, onClearHandoff]);

  useEffect(() => {
    let active = true;
    api
      .getViralClipsContext()
      .then((res) => {
        if (!active) return;
        setReframeModes(res.reframe_modes || []);
        setOllamaOnline(Boolean(res.ollama_online));
        setOllamaModel(res.ollama_model || "");
        const vids = res.available_videos || [];
        setVideos(vids);
        setSourceVideoUrl((prev) => prev || pickDefaultVideo(vids));
        const saved = res.packs || [];
        setPacks(saved);
        if (saved.length > 0) setActivePack(saved[0]);
      })
      .catch((err) => toast.error(err?.message || "Could not load Viral Clip Extractor"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleExtract() {
    setExtracting(true);
    try {
      const res = await api.extractViralClips({
        title: title.trim() || "FRAYMUS Sovereign Shorts Drop",
        source_video_url: sourceVideoUrl,
        script_text: scriptText.trim(),
        clip_count: clipCount,
        reframe_mode: reframeMode,
        burn_hook_banner: burnHookBanner,
      });
      const pack = res.pack;
      setActivePack(pack);
      setPacks((prev) => [pack, ...prev.filter((p) => p.id !== pack.id)]);
      toast.success(
        `Extracted ${pack.clip_count} vertical 9:16 viral clips + YouTube CHAPTERS.txt (${fmtBytes(pack.zip_bytes)} .zip)!`
      );
    } catch (err) {
      toast.error(err?.message || "Viral clip extraction failed");
    } finally {
      setExtracting(false);
    }
  }

  async function handleDeletePack(id) {
    try {
      const res = await api.deleteViralClipPack(id);
      const next = res.items || [];
      setPacks(next);
      if (activePack?.id === id) setActivePack(next[0] || null);
      toast.success("Deleted viral drop pack");
    } catch (err) {
      toast.error(err?.message || "Failed to delete viral drop pack");
    }
  }

  function handleCopyChapters() {
    if (!activePack?.chapters_text) return;
    navigator.clipboard?.writeText(activePack.chapters_text);
    toast.success("Copied YouTube CHAPTERS.txt to clipboard!");
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Viral Clip Extractor &amp; Chapter Splitter…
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
              <Scissors className="w-5 h-5 text-violet-500" />
              <CardTitle className="text-base">
                1-Click Viral Clip Extractor, 9:16 Auto-Reframe &amp; YouTube Chapter Splitter (v5.0)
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
                {ollamaOnline ? `Ollama Hook AI · ${ollamaModel}` : "Offline Retention Scorer"}
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/40">
                9:16 Shorts / Reels / TikTok · -14 LUFS
              </Badge>
            </div>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Auto-detect the top retention hooks in any mastered video locally via Ollama, slice and reframe each clip
            into <code>720×1280</code> vertical <code>9:16</code> with burned-in Hook Banners &amp; kinetic captions,
            export YouTube-ready <code>CHAPTERS.txt</code>, and bundle everything into one GlyphSmith Ed25519-sealed{" "}
            <code>.zip</code> Drop Pack.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Viral Drop Pack Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="FRAYMUS Sovereign Shorts Drop"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-primary" /> Source Master Video (Vault MP4)
              </label>
              <select
                value={sourceVideoUrl}
                onChange={(e) => setSourceVideoUrl(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs font-mono text-foreground"
              >
                {videos.length === 0 && <option value="">Auto-generate 9s Sovereign Studio Master</option>}
                {videos.map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.file} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Video Transcript / Script Context (Used by Local Ollama to Score Hooks &amp; Write Chapters)
            </label>
            <Textarea
              rows={2}
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              className="text-xs leading-relaxed"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {reframeModes.map((m) => {
              const active = reframeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setReframeMode(m.id)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-all cursor-pointer",
                    active
                      ? "border-violet-500/60 bg-violet-500/10"
                      : "border-border bg-background hover:border-foreground/30"
                  )}
                >
                  <div className="text-xs font-semibold text-foreground">{m.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{m.description}</div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="inline-flex rounded-md border border-border overflow-hidden">
                {[2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setClipCount(n)}
                    className={cn(
                      "px-2.5 py-1 text-xs font-medium cursor-pointer",
                      clipCount === n
                        ? "bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Top {n} Clips
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={burnHookBanner}
                  onChange={(e) => setBurnHookBanner(e.target.checked)}
                  className="accent-violet-500"
                />
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>Burn Animated Hook Banner &amp; Kinetic Captions</span>
              </label>
            </div>

            <Button
              type="button"
              onClick={handleExtract}
              disabled={extracting}
              className="gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold"
            >
              {extracting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Extracting {clipCount} Vertical 9:16 Clips…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Extract Viral 9:16 Drop Pack &amp; Chapters (v5.0)
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Viral Drop Theater */}
      {activePack && (
        <Card className="border-violet-500/40 bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <CardTitle className="text-base">{activePack.title}</CardTitle>
                  <Badge className="bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/40 text-[10px] font-mono">
                    {activePack.clip_count} VERTICAL 9:16 CLIPS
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
                  Ready-to-post 720×1280 vertical Shorts/Reels/TikTok masters + YouTube Chapter timestamps.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={activePack.chapters_url}
                  download
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-muted"
                >
                  <FileText className="w-3.5 h-3.5 text-cyan-500" />
                  CHAPTERS.txt
                </a>
                <a
                  href={activePack.zip_url}
                  download
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 shadow-xs"
                >
                  <Archive className="w-4 h-4" />
                  Download Viral Drop Pack .zip ({fmtBytes(activePack.zip_bytes)})
                </a>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              {(activePack.clips || []).map((clip) => (
                <div
                  key={clip.index}
                  className="rounded-xl border border-border bg-background/70 overflow-hidden flex flex-col"
                >
                  <div className="px-3 py-2 border-b border-border bg-muted/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Badge className="bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 text-[10px] font-mono">
                        <Flame className="w-2.5 h-2.5 mr-0.5" />
                        {clip.hook_score}/100
                      </Badge>
                      <span className="text-xs font-semibold text-foreground truncate">
                        Clip #{clip.index}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono shrink-0">
                      <Clock className="w-2.5 h-2.5 mr-1 text-violet-500" />
                      {clip.start_label}–{clip.end_label}
                    </Badge>
                  </div>

                  <div className="bg-black flex items-center justify-center max-h-[380px]">
                    <video
                      key={clip.video_url}
                      src={clip.video_url}
                      controls
                      playsInline
                      preload="metadata"
                      className="h-[340px] w-auto object-contain"
                    />
                  </div>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-foreground">{clip.hook_title}</div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
                        <span className="px-1.5 py-0.5 rounded bg-muted">{clip.analyzer}</span>
                        <span className="px-1.5 py-0.5 rounded bg-muted">
                          <Volume2 className="w-2.5 h-2.5 inline mr-0.5" />
                          {Number(clip.measured_lufs ?? -14).toFixed(1)} LUFS
                        </span>
                        <span>{clip.duration_sec}s</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-snug">{clip.retention_reason}</p>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {(clip.hashtags || []).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-mono text-violet-600 dark:text-violet-300 bg-violet-500/10 px-1.5 py-0.5 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-1">
                      <a
                        href={clip.video_url}
                        download
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                      >
                        <Download className="w-3 h-3" /> Download 9:16 .mp4 ({fmtBytes(clip.bytes)})
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* YouTube Chapters Box */}
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-cyan-500" />
                  Auto-Generated YouTube Chapters (`CHAPTERS.txt`)
                </span>
                <Button type="button" size="sm" variant="outline" className="h-7 text-[11px] gap-1" onClick={handleCopyChapters}>
                  <Copy className="w-3 h-3" /> Copy Chapters
                </Button>
              </div>
              <pre className="text-xs font-mono text-foreground/90 whitespace-pre-wrap bg-background/80 rounded-md p-2.5 border border-border/60">
                {activePack.chapters_text}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Saved Viral Drop Packs */}
      {packs.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Archive className="w-4 h-4 text-primary" />
              Saved Viral Drop Packs ({packs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {packs.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                  activePack?.id === p.id ? "border-violet-500/50 bg-violet-500/5" : "border-border bg-card"
                )}
              >
                <button
                  type="button"
                  onClick={() => setActivePack(p)}
                  className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
                >
                  <span className="font-semibold text-foreground">{p.title}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {p.clip_count} clips · {p.reframe_mode}
                  </Badge>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {fmtBytes(p.zip_bytes)} · {p.fx_id}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <a
                    href={p.zip_url}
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
                    onClick={() => handleDeletePack(p.id)}
                    aria-label="Delete viral drop pack"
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

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Columns2,
  Download,
  Film,
  Loader2,
  Music2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Volume2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const DEFAULT_COMMENTARY =
  "Look at this 8-bit educational explainer running on the left. We generated the entire thing locally on our own RTX GPU with zero cloud fees, chained every scene from the saved last frame, and mastered it to broadcast loudness.";

function pickDemoVideo(videos = []) {
  if (!Array.isArray(videos) || videos.length === 0) return "";
  const px = videos.find((v) => /^px8_.*_master\.mp4$/i.test(v.file || ""));
  if (px) return px.url;
  const vclip = videos.find((v) => /^vclip_.*_9x16\.mp4$/i.test(v.file || ""));
  if (vclip) return vclip.url;
  return videos[0]?.url || "";
}

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function SplitScreenReactionPanel() {
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);

  const [layouts, setLayouts] = useState([]);
  const [themes, setThemes] = useState([]);
  const [videos, setVideos] = useState([]);
  const [twins, setTwins] = useState([]);
  const [renders, setRenders] = useState([]);
  const [activeRender, setActiveRender] = useState(null);

  const [title, setTitle] = useState("HOW I BUILT THIS 8-BIT VIRAL SHORT IN 40 SECONDS");
  const [demoVideoUrl, setDemoVideoUrl] = useState("");
  const [commentary, setCommentary] = useState(DEFAULT_COMMENTARY);
  const [layoutId, setLayoutId] = useState("wireframe-tutorial");
  const [themeId, setThemeId] = useState("obsidian-cyber");
  const [avatarTwinId, setAvatarTwinId] = useState("");
  const [includeMusic, setIncludeMusic] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getReactionStudioContext()
      .then((res) => {
        if (!active) return;
        setLayouts(res.layouts || []);
        setThemes(res.themes || []);
        const vids = res.available_videos || [];
        setVideos(vids);
        setDemoVideoUrl((prev) => prev || pickDemoVideo(vids));
        const dTwins = res.digital_twins || [];
        setTwins(dTwins);
        const best = dTwins.find((t) => t.neural_loop_url && t.neural_idle_url) || dTwins[0];
        if (best) setAvatarTwinId((prev) => prev || best.id);
        const saved = res.renders || [];
        setRenders(saved);
        if (saved.length > 0) setActiveRender(saved[0]);
      })
      .catch((err) => toast.error(err?.message || "Could not load Split-Screen Reaction Studio"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleRender() {
    if (commentary.trim().length < 10) {
      toast.error("Enter host commentary script (at least 10 characters).");
      return;
    }
    setRendering(true);
    try {
      const res = await api.renderSplitScreenReaction({
        title: title.trim() || "SPLIT-SCREEN REACTION",
        demo_video_url: demoVideoUrl,
        commentary_script: commentary.trim(),
        layout_id: layoutId,
        theme_id: themeId,
        avatar_twin_id: avatarTwinId,
        include_music_bed: includeMusic,
      });
      const rec = res.render;
      setActiveRender(rec);
      setRenders((prev) => [rec, ...prev.filter((r) => r.id !== rec.id)]);
      toast.success(`Rendered 16:9 Split-Screen Reaction (${rec.measured_lufs.toFixed(1)} LUFS)!`);
    } catch (err) {
      toast.error(err?.message || "Split-Screen render failed");
    } finally {
      setRendering(false);
    }
  }

  async function handleDelete(id) {
    try {
      const res = await api.deleteReactionRender(id);
      const next = res.items || [];
      setRenders(next);
      if (activeRender?.id === id) setActiveRender(next[0] || null);
      toast.success("Deleted reaction render");
    } catch (err) {
      toast.error(err?.message || "Failed to delete render");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Split-Screen Reaction &amp; Tutorial Studio…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Columns2 className="w-5 h-5 text-fuchsia-500" />
              <CardTitle className="text-base">
                Split-Screen Reaction, Explainer &amp; Tutorial Studio (v5.3)
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/40">
              16:9 Wireframe Stage · Dual-State RTX Twin · -14 LUFS
            </Badge>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Pair any <code>9:16</code> vertical Short or 8-Bit Explainer with your{" "}
            <strong>Speech-Reactive Dual-State RTX Neural Twin</strong> over a dark geometric wireframe grid, burn
            bold all-caps kinetic commentary captions, and master to broadcast loudness for YouTube tutorials and
            reaction videos.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">YouTube Tutorial / Reaction Title</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="text-xs" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-primary" /> Featured Demo Clip (9:16 or 16:9)
              </label>
              <select
                value={demoVideoUrl}
                onChange={(e) => setDemoVideoUrl(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs font-mono text-foreground"
              >
                {videos.length === 0 && <option value="">Auto-generate 9:16 Studio Demo Slate</option>}
                {videos.map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.file} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-amber-500" /> Reacting Host Digital Twin
              </label>
              <select
                value={avatarTwinId}
                onChange={(e) => setAvatarTwinId(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-xs font-mono text-foreground"
              >
                {twins.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.neural_loop_url && t.neural_idle_url ? "(⚡⚡ Dual RTX)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Host Commentary Script (Voiced + Synced to Twin Halo &amp; Kinetic Captions)
            </label>
            <Textarea
              rows={2}
              value={commentary}
              onChange={(e) => setCommentary(e.target.value)}
              className="text-xs leading-relaxed"
            />
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {layouts.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLayoutId(l.id)}
                className={cn(
                  "rounded-lg border p-2.5 text-left transition-all cursor-pointer",
                  layoutId === l.id
                    ? "border-fuchsia-500/60 bg-fuchsia-500/10"
                    : "border-border bg-background hover:border-foreground/30"
                )}
              >
                <div className="text-xs font-semibold text-foreground">{l.name}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{l.description}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Wireframe Theme:</span>
                {themes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeId(t.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer",
                      themeId === t.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-muted-foreground"
                    )}
                  >
                    {t.name}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeMusic}
                  onChange={(e) => setIncludeMusic(e.target.checked)}
                  className="accent-fuchsia-500"
                />
                <Music2 className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Sidechain-Ducked Music Bed (-14 LUFS)</span>
              </label>
            </div>

            <Button
              type="button"
              onClick={handleRender}
              disabled={rendering}
              className="gap-2 bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-semibold"
            >
              {rendering ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Rendering 16:9 Split-Screen Reaction…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Render 16:9 Split-Screen Reaction / Tutorial (v5.3)
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Split-Screen Broadcast Theater */}
      {activeRender && (
        <Card className="border-fuchsia-500/40 bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <CardTitle className="text-base">{activeRender.title}</CardTitle>
                  <Badge className="bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/40 text-[10px] font-mono">
                    {activeRender.resolution} · {activeRender.layout_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <Zap className="w-3 h-3 mr-1 text-amber-500" />
                    Dual-State Twin ({activeRender.speech_spans} spans)
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <Volume2 className="w-3 h-3 mr-1 text-cyan-500" />
                    {Number(activeRender.measured_lufs ?? -14).toFixed(1)} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <ShieldCheck className="w-3 h-3 mr-1 text-amber-500" />
                    GlyphSmith {activeRender.fx_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                    {(Number(activeRender.total_duration_ms || 0) / 1000).toFixed(1)}s local render
                  </Badge>
                </div>
                <CardDescription className="text-xs font-mono">
                  Theme: {activeRender.theme_name} · Host: {activeRender.twin_name} · Voice: {activeRender.voice_engine}
                </CardDescription>
              </div>

              <a
                href={activeRender.video_url}
                download
                className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 shadow-xs"
              >
                <Download className="w-4 h-4" />
                Download 16:9 Reaction .mp4 ({fmtBytes(activeRender.bytes)})
              </a>
            </div>
          </CardHeader>

          <CardContent>
            <div className="rounded-xl border border-border bg-black overflow-hidden aspect-video max-w-4xl mx-auto">
              <video
                key={activeRender.video_url}
                src={activeRender.video_url}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-contain"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {renders.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Saved Split-Screen Reactions ({renders.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {renders.map((r) => (
              <div
                key={r.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                  activeRender?.id === r.id ? "border-fuchsia-500/50 bg-fuchsia-500/5" : "border-border bg-card"
                )}
              >
                <button
                  type="button"
                  onClick={() => setActiveRender(r)}
                  className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
                >
                  <span className="font-semibold text-foreground">{r.title}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {r.layout_id} · {r.theme_id}
                  </Badge>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {fmtBytes(r.bytes)} · {r.fx_id}
                  </span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDelete(r.id)}
                  aria-label="Delete reaction render"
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

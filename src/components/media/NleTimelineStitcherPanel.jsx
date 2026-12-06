import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Film,
  Layers,
  Loader2,
  Plus,
  Scissors,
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

export default function NleTimelineStitcherPanel({ onNavigateTab }) {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("Sovereign Multi-Studio Master Reel");
  const [resolution, setResolution] = useState("1080p");
  const [transitionId, setTransitionId] = useState("crossfade");
  const [finishId, setFinishId] = useState("de-ai-cinema-lut");
  const [includeMusicBed, setIncludeMusicBed] = useState(false);
  const [includeTwinPip, setIncludeTwinPip] = useState(false);
  const [clips, setClips] = useState([]);
  const [rendering, setRendering] = useState(false);
  const [activeRender, setActiveRender] = useState(null);

  async function refresh() {
    try {
      const data = await api.getNleStitcherContext();
      setCtx(data);
      if (clips.length === 0 && data.available_videos?.length) {
        // Auto-seed top 3 distinct studio renders (preferring cartoon + trailer + music video if present)
        const vids = data.available_videos;
        const pick = [];
        for (const prefix of ["cbib_", "trl_", "mv_", "admul_"]) {
          const hit = vids.find((v) => v.filename.startsWith(prefix) && !v.filename.includes("tail3s") && !v.filename.includes("draft_480p"));
          if (hit) pick.push(hit);
          if (pick.length >= 3) break;
        }
        const seedList = pick.length ? pick : vids.slice(0, 2);
        setClips(
          seedList.map((v) => ({
            uid: `${v.filename}_${Math.random().toString(36).slice(2, 6)}`,
            filename: v.filename,
            video_url: v.url,
            label: v.filename.replace(/\.mp4$/, ""),
            in_sec: 0,
            out_sec: Math.min(4.0, Number(v.duration_sec) || 4.0),
            max_dur: Number(v.duration_sec) || 10,
          }))
        );
      }
      if (data.renders?.length && !activeRender) {
        setActiveRender(data.renders[0]);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to load NLE Timeline Stitcher");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addClip(video) {
    setClips((prev) => [
      ...prev,
      {
        uid: `${video.filename}_${Math.random().toString(36).slice(2, 6)}`,
        filename: video.filename,
        video_url: video.url,
        label: video.filename.replace(/\.mp4$/, ""),
        in_sec: 0,
        out_sec: Math.min(5.0, Number(video.duration_sec) || 5.0),
        max_dur: Number(video.duration_sec) || 10,
      },
    ]);
  }

  function moveClip(idx, delta) {
    setClips((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  function updateClip(uid, patch) {
    setClips((prev) => prev.map((c) => (c.uid === uid ? { ...c, ...patch } : c)));
  }

  function removeClip(uid) {
    setClips((prev) => prev.filter((c) => c.uid !== uid));
  }

  async function handleRender() {
    if (!clips.length) {
      toast.error("Add at least 1 clip to V1 Timeline first");
      return;
    }
    setRendering(true);
    try {
      const res = await api.renderNleTimeline({
        title,
        resolution,
        transition_id: transitionId,
        finish_id: finishId,
        include_music_bed: includeMusicBed,
        include_twin_pip: includeTwinPip,
        clips: clips.map((c) => ({
          video_url: c.video_url,
          label: c.label,
          in_sec: Number(c.in_sec) || 0,
          out_sec: Number(c.out_sec) || 4,
        })),
      });
      setActiveRender(res.render);
      await refresh();
      toast.success(
        `Stitched ${res.render.clips.length} clips into ${res.render.resolution} Master Cut (${res.render.duration_sec}s · ${res.render.measured_lufs} LUFS)!`
      );
    } catch (err) {
      toast.error(err?.message || "NLE stitch render failed");
    } finally {
      setRendering(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteNleStitcherRender(id);
      if (activeRender?.id === id) setActiveRender(null);
      await refresh();
      toast.success("Deleted NLE render");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Multi-Track NLE Timeline Stitcher (v6.2)...
      </div>
    );
  }

  const transitions = ctx?.transitions || [];
  const finishes = ctx?.finish_grades || [];
  const vaultVideos = ctx?.available_videos || [];
  const renders = ctx?.renders || [];
  const estTotalSec = clips.reduce((acc, c) => acc + Math.max(0.5, (Number(c.out_sec) || 4) - (Number(c.in_sec) || 0)), 0);

  return (
    <div className="space-y-5">
      <Card className="border-cyan-500/30 bg-gradient-to-br from-card via-card to-cyan-500/5">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Layers className="w-4 h-4 text-cyan-500" />
                Sovereign Multi-Track NLE &amp; Timeline Stitcher (v6.2.0)
              </CardTitle>
              <CardDescription className="text-xs">
                Stitch any local Vault renders across V1 (Trim &amp; Reorder), V2 (Optional RTX Neural Twin PiP), and A2 (Sidechain Music Bed) with Crossfade / Dip-to-Black, De-AI LUTs &amp; -14 LUFS Master Export
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/30">
                HTTP 206 Scrubbing
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                V1 + V2 PiP + A2 Sidechain
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Master Cut Title</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Output Resolution</label>
              <select value={resolution} onChange={(e) => setResolution(e.target.value)} className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                <option value="1080p">1080p Full HD (1920×1080)</option>
                <option value="720p">720p Fast Studio (1280×720)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Clip Transition</label>
              <select value={transitionId} onChange={(e) => setTransitionId(e.target.value)} className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                {transitions.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Master Finish Grade</label>
              <select value={finishId} onChange={(e) => setFinishId(e.target.value)} className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs">
                {finishes.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={includeTwinPip} onChange={(e) => setIncludeTwinPip(e.target.checked)} />
              <span>V2 Overlay: Corner RTX Neural Twin PiP</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={includeMusicBed} onChange={(e) => setIncludeMusicBed(e.target.checked)} />
              <span>A2 Track: Sidechain-Ducked Fraymus-Band Music Bed</span>
            </label>
          </div>

          <Button
            onClick={handleRender}
            disabled={rendering || !clips.length}
            className="w-full bg-cyan-600 hover:bg-cyan-700 text-white gap-2"
          >
            {rendering ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Stitching {clips.length} Clips &amp; Mastering {resolution} (-14 LUFS)...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Render Stitched {resolution} Master Cut ({clips.length} Clips · ~{estTotalSec.toFixed(1)}s) &amp; EDL .zip (v6.2)
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Side-by-side: Left = V1 Timeline Sequencer & Vault Bin | Right = Master Cut Theater + Cross-Studio Handoff */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-cyan-500" />
              V1 Timeline Track ({clips.length} Clips · ~{estTotalSec.toFixed(1)}s)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {clips.map((c, idx) => (
                <div key={c.uid} className="p-2 rounded-md border bg-muted/30 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold truncate text-[11px]">
                      #{idx + 1} · {c.filename}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveClip(idx, -1)} disabled={idx === 0}>
                        <ArrowUp className="w-3 h-3" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => moveClip(idx, 1)} disabled={idx === clips.length - 1}>
                        <ArrowDown className="w-3 h-3" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => removeClip(c.uid)}>
                        <Trash2 className="w-3 h-3 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span>In (s):</span>
                    <Input
                      type="number"
                      step="0.5"
                      min={0}
                      max={c.max_dur}
                      value={c.in_sec}
                      onChange={(e) => updateClip(c.uid, { in_sec: Number(e.target.value) || 0 })}
                      className="h-6 w-16 text-[11px] px-1.5"
                    />
                    <span>Out (s):</span>
                    <Input
                      type="number"
                      step="0.5"
                      min={0.5}
                      max={c.max_dur}
                      value={c.out_sec}
                      onChange={(e) => updateClip(c.uid, { out_sec: Number(e.target.value) || 4 })}
                      className="h-6 w-16 text-[11px] px-1.5"
                    />
                    <span className="text-muted-foreground ml-auto">src: {c.max_dur}s</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Vault Media Bin */}
            <div className="space-y-1.5 pt-2 border-t">
              <div className="text-[11px] font-semibold text-muted-foreground">
                Local Media Vault Bin ({vaultVideos.length} MP4s — Click + to Append to V1)
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto">
                {vaultVideos.slice(0, 14).map((v) => (
                  <button
                    key={v.filename}
                    type="button"
                    onClick={() => addClip(v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border bg-background hover:border-cyan-500 text-[10px] font-mono"
                  >
                    <Plus className="w-3 h-3 text-cyan-500" />
                    <span className="max-w-[155px] truncate">{v.filename}</span>
                    <span className="text-muted-foreground">({v.duration_sec}s)</span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Master Cut Theater + Cross-Studio Handoff */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Film className="w-4 h-4 text-cyan-500" />
                {activeRender ? activeRender.title : "Stitched Master Cut Theater"}
              </CardTitle>
              {activeRender && (
                <a
                  href={activeRender.zip_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md bg-cyan-600 hover:bg-cyan-700 text-white px-2.5 py-1 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Master Kit .zip ({activeRender.zip_size_mb} MB)
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!activeRender ? (
              <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                Reorder and trim clips on <strong>V1</strong>, then click <strong>Render Stitched Master Cut</strong> to export a unified 1080p -14 LUFS master + <code>TIMELINE_EDL.json</code>.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> {activeRender.clips.length} Clips · {activeRender.resolution} · {activeRender.duration_sec}s
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {activeRender.measured_lufs} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-amber-700 dark:text-amber-300 border-amber-500/40">
                    <ShieldCheck className="w-3 h-3 mr-1" /> {activeRender.glyph_fx_id}
                  </Badge>
                </div>

                <video
                  key={activeRender.video_url}
                  src={activeRender.video_url}
                  controls
                  className="w-full aspect-video rounded-lg bg-black border"
                />

                {/* Cross-Studio Handoff Actions */}
                {onNavigateTab && (
                  <div className="p-2.5 rounded-lg border bg-muted/30 space-y-1.5">
                    <div className="text-[11px] font-semibold text-muted-foreground">
                      1-Click Cross-Studio Handoff (Master is Live in Vault):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => onNavigateTab("viral-clips", { videoUrl: activeRender.video_url, title: activeRender.title, sourceTab: "nle-stitcher" })}>
                        Send to Viral Clips (v5.0)
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => onNavigateTab("global-dubbing", { videoUrl: activeRender.video_url, title: activeRender.title, sourceTab: "nle-stitcher" })}>
                        Send to Global Dubbing (v4.9)
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => onNavigateTab("ctr-lab", { videoUrl: activeRender.video_url, title: activeRender.title, sourceTab: "nle-stitcher" })}>
                        Send to CTR Thumbnail Lab (v5.4)
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-1">
                  {activeRender.clips.map((c) => (
                    <span key={c.clip_index} className="text-[10px] font-mono px-2 py-0.5 rounded border bg-background">
                      #{c.clip_index}: {c.timeline_start_sec}s–{c.timeline_end_sec}s ({c.duration_sec}s)
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {renders.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saved Stitched Master Cuts ({renders.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {renders.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border bg-muted/20 text-xs">
                <button type="button" onClick={() => setActiveRender(r)} className="text-left font-medium hover:underline">
                  {r.title} · {r.clips?.length || 0} clips · {r.resolution} · {r.duration_sec}s · {r.measured_lufs} LUFS
                </button>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleDelete(r.id)}>
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Film,
  Loader2,
  Rocket,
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
import { Textarea } from "@/components/ui/textarea";

export default function AutonomousFilmAgentPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modeId, setModeId] = useState("product-3d-launch");
  const [title, setTitle] = useState("ORRIN Turbofan Sovereign Launch");
  const [brief, setBrief] = useState(
    "Launch commercial for an open-spine 137-part twin-spool turbofan jet engine built 100% locally in Blender 5.3, filmed with a theatrical 110-degree cinema orbit dolly and shipped alongside a live interactive Three.js web page."
  );
  const [partsPresetId, setPartsPresetId] = useState("sovereign-turbofan-engine");
  const [styleId, setStyleId] = useState("broadcast-2d-sitcom");
  const [finishId, setFinishId] = useState("35mm-kodak-halation");
  const [verticalMode, setVerticalMode] = useState("blur-frame");
  const [fastMode, setFastMode] = useState(true);
  const [requireApproval, setRequireApproval] = useState(true);

  const [running, setRunning] = useState(false);
  const [activeRun, setActiveRun] = useState(null);

  async function loadContext() {
    try {
      const data = await api.listAutonomousFilmRuns();
      setCtx(data);
      if (!activeRun && data.runs?.[0]) setActiveRun(data.runs[0]);
    } catch (err) {
      toast.error(err?.message || "Failed to load Autonomous Film Director");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSelectMode(id) {
    setModeId(id);
    const m = (ctx?.modes || []).find((x) => x.id === id);
    if (m) {
      setTitle(m.default_title);
      setBrief(m.default_brief);
    }
  }

  async function handleLaunch() {
    setRunning(true);
    try {
      const res = await api.runAutonomousFilmAgent({
        production_mode: modeId,
        title: title.trim(),
        brief: brief.trim(),
        parts_preset_id: partsPresetId,
        style_id: styleId,
        finish_id: finishId,
        vertical_mode: verticalMode,
        fast_mode: fastMode,
        require_approval: requireApproval,
      });
      setActiveRun(res.run);
      setCtx((prev) =>
        prev
          ? { ...prev, runs: [res.run, ...(prev.runs || []).filter((r) => r.id !== res.run.id)] }
          : prev
      );
      toast.success(
        `Autonomous 6-Stage Production complete in ${(res.run.total_duration_ms / 1000).toFixed(1)}s — Master + 16:9/9:16/1:1 Social Pack ready!`
      );
    } catch (err) {
      toast.error(err?.message || "Autonomous film production failed");
    } finally {
      setRunning(false);
    }
  }

  async function handleDeleteRun(id) {
    try {
      await api.deleteAutonomousFilmRun(id);
      const rem = (ctx?.runs || []).filter((r) => r.id !== id);
      setCtx((prev) => (prev ? { ...prev, runs: rem } : prev));
      if (activeRun?.id === id) setActiveRun(rem[0] || null);
      toast.success("Deleted production run");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  async function copyCaption(label, text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied GlyphSmith Ed25519 ${label} caption!`);
    } catch {
      toast.info(text);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading FRAYMUS v4.0 Autonomous Film Director...
      </div>
    );
  }

  const activeModeObj = (ctx?.modes || []).find((m) => m.id === modeId) || (ctx?.modes || [])[0];

  return (
    <div className="space-y-5">
      {/* ================================================= 1-BRIEF AUTONOMOUS COMMAND DECK */}
      <Card className="border-amber-500/40 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-amber-300">
                <Rocket className="w-4 h-4" />
                FRAYMUS v4.0 · Sovereign Autonomous Film Director Agent (Brief → Master → Social Kit)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                One creative brief orchestrates all 6 stages end-to-end on your local machine (`$0.00` cloud cost): Audit/Bible Lock → Headless Blender 5.3 / RTX GPU → Master MP4 (`-14 LUFS`) → Ed25519 Seal → `16:9` / `9:16` / `1:1` Social Pack + `/approve` gate.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className="bg-amber-500 text-slate-950 font-bold text-[10px]">v4.0 CAPSTONE</Badge>
              {ctx?.hardware?.blender?.installed && (
                <Badge variant="outline" className="border-cyan-400/40 text-cyan-300 text-[10px]">
                  {ctx.hardware.blender.version}
                </Badge>
              )}
              {ctx?.hardware?.comfy_online && (
                <Badge variant="outline" className="border-emerald-400/40 text-emerald-300 text-[10px]">
                  RTX ComfyUI Live
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* 3 Production Mode Cards */}
          <div className="grid gap-2.5 md:grid-cols-3">
            {(ctx?.modes || []).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMode(m.id)}
                className={`text-left rounded-xl border p-3 transition-colors space-y-1 ${
                  modeId === m.id
                    ? "border-amber-400 bg-amber-500/12"
                    : "border-slate-800 bg-slate-900/70 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-100">{m.badge}</span>
                  {modeId === m.id && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </div>
                <div className="text-[11px] text-slate-400 leading-snug">{m.summary}</div>
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Production Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>

            {modeId === "product-3d-launch" ? (
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-slate-400">3D Parts Blueprint</label>
                <select
                  value={partsPresetId}
                  onChange={(e) => setPartsPresetId(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
                >
                  {(ctx?.parts_presets || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : modeId === "cartoon-episode" ? (
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-slate-400">Master Style DNA</label>
                <select
                  value={styleId}
                  onChange={(e) => setStyleId(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
                >
                  {(ctx?.style_presets || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-slate-400">Anti-AI Broadcast Finish</label>
                <select
                  value={finishId}
                  onChange={(e) => setFinishId(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
                >
                  {(ctx?.finish_filters || []).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">9:16 Vertical Reframe</label>
              <select
                value={verticalMode}
                onChange={(e) => setVerticalMode(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="blur-frame">Full-Frame + Blurred Ambient Pillars</option>
                <option value="center-crop">Edge-to-Edge Center Crop</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Creative Brief ({activeModeObj?.badge})
            </label>
            <Textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="min-h-[60px] bg-slate-900 border-slate-700 text-xs text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fastMode}
                  onChange={(e) => setFastMode(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Fast Iteration Mode (480p / Blender Direct)
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Queue Release in 1-Tap `/approve` Gate
              </label>
            </div>

            <Button
              onClick={handleLaunch}
              disabled={running}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs gap-2 px-5"
            >
              {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
              {running ? "Executing 6-Stage Autonomous Production..." : "Launch Autonomous 6-Stage Production (v4.0)"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ================================================= UNIFIED PREMIERE THEATER & 6-STAGE PIPELINE */}
      {activeRun && (
        <Card className="border-emerald-500/40 bg-slate-950/95 text-slate-100">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2 text-emerald-300">
                  <Film className="w-4 h-4" />
                  Premiere Ready: {activeRun.title}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-1">
                  <Badge className="bg-emerald-500 text-slate-950 font-bold text-[10px]">
                    6/6 STAGES COMPLETE ({(activeRun.total_duration_ms / 1000).toFixed(1)}s)
                  </Badge>
                  <Badge variant="outline" className="border-indigo-400/40 text-indigo-200 font-mono text-[10px]">
                    <ShieldCheck className="w-3 h-3 mr-1" /> GlyphSmith {activeRun.social_pack?.fx_id}
                  </Badge>
                  {activeRun.approval_job_id && (
                    <Link
                      to="/approve"
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30"
                    >
                      Queued in /approve ({activeRun.approval_job_id}) →
                    </Link>
                  )}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activeRun.extra_assets?.standalone_html_url && (
                  <a
                    href={activeRun.extra_assets.standalone_html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 text-cyan-200 hover:bg-cyan-500/25 font-medium"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Interactive Three.js Page
                  </a>
                )}
                {activeRun.dossier_url && (
                  <a href={activeRun.dossier_url} download className="inline-flex items-center gap-1 text-amber-300 hover:underline">
                    <FileJson className="w-3.5 h-3.5" /> Premiere Dossier JSON
                  </a>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* 6-Stage Execution Timeline Ribbon */}
            <div className="grid gap-2 md:grid-cols-6">
              {(activeRun.stages || []).map((st) => (
                <div
                  key={st.step}
                  className="rounded-lg border border-emerald-500/30 bg-slate-900/75 p-2 space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-emerald-300 font-bold">STAGE {st.step}/6</span>
                    <span className="text-slate-400">{(st.duration_ms / 1000).toFixed(1)}s</span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-100 leading-tight">{st.name}</div>
                  <div className="text-[10px] text-slate-400 line-clamp-2">{st.summary}</div>
                </div>
              ))}
            </div>

            {/* Multi-Platform Delivery Strip (16:9 + 9:16 + 1:1 + Thumbnail) */}
            {activeRun.social_pack && (
              <div className="grid gap-3 md:grid-cols-4">
                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-emerald-300">16:9 YouTube Master</span>
                    <a href={activeRun.social_pack.youtube_16x9_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <video src={activeRun.social_pack.youtube_16x9_url} controls muted loop className="w-full aspect-video rounded bg-black" />
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-cyan-300">9:16 Shorts / Reels</span>
                    <a href={activeRun.social_pack.shorts_9x16_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <video src={activeRun.social_pack.shorts_9x16_url} controls muted loop className="w-full h-40 object-contain rounded bg-black" />
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-amber-300">1:1 LinkedIn / X</span>
                    <a href={activeRun.social_pack.linkedin_1x1_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <video src={activeRun.social_pack.linkedin_1x1_url} controls muted loop className="w-full h-40 object-contain rounded bg-black" />
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/75 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-purple-300">1280×720 Thumbnail</span>
                    <a href={activeRun.social_pack.thumbnail_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <img src={activeRun.social_pack.thumbnail_url} alt="Premiere Thumbnail" className="w-full aspect-video object-cover rounded" />
                </div>
              </div>
            )}

            {/* Sealed Captions & 3D Asset Links */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyCaption("YouTube", activeRun.social_pack?.social_captions?.youtube)}
                className="h-7 text-[11px] border-emerald-500/40 text-emerald-300 gap-1"
              >
                <Copy className="w-3 h-3" /> Copy YouTube Caption (Ed25519 Sealed)
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyCaption("Reels/Shorts", activeRun.social_pack?.social_captions?.reels_shorts)}
                className="h-7 text-[11px] border-cyan-500/40 text-cyan-300 gap-1"
              >
                <Copy className="w-3 h-3" /> Copy Reels Caption
              </Button>
              {activeRun.extra_assets?.glb_url && (
                <a href={activeRun.extra_assets.glb_url} download className="text-xs text-cyan-300 hover:underline inline-flex items-center gap-1 ml-2">
                  <Download className="w-3.5 h-3.5" /> WebGL .glb
                </a>
              )}
              {activeRun.extra_assets?.blend_url && (
                <a href={activeRun.extra_assets.blend_url} download className="text-xs text-amber-300 hover:underline inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" /> Master .blend
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ================================================= SAVED AUTONOMOUS PREMIERE VAULT */}
      {(ctx?.runs || []).length > 0 && (
        <Card className="border-slate-800 bg-slate-950/90 text-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-slate-200">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Autonomous Premiere Vault ({ctx.runs.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2.5 md:grid-cols-3">
              {ctx.runs.map((r) => (
                <div
                  key={r.id}
                  onClick={() => setActiveRun(r)}
                  className={`cursor-pointer rounded-lg border p-2.5 transition-colors ${
                    activeRun?.id === r.id
                      ? "border-emerald-400 bg-emerald-500/10"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">{r.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {r.production_mode} · {(r.total_duration_ms / 1000).toFixed(1)}s · {r.status}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-slate-400 hover:text-rose-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteRun(r.id);
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

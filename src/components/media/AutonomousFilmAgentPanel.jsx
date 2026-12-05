import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Archive,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Film,
  Globe,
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
  const [premieres, setPremieres] = useState([]);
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
  const [includeNeuralTwinPip, setIncludeNeuralTwinPip] = useState(true);
  const [requireApproval, setRequireApproval] = useState(true);
  const [clientName, setClientName] = useState("ORRIN Aerospace Client");

  const [running, setRunning] = useState(false);
  const [liveStage, setLiveStage] = useState(null);
  const [activeRun, setActiveRun] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [verifyingSlug, setVerifyingSlug] = useState("");
  const [verifyBySlug, setVerifyBySlug] = useState({});
  const sseRef = useRef(null);

  async function loadContext() {
    try {
      const [data, premData] = await Promise.all([api.listAutonomousFilmRuns(), api.listPremieres()]);
      setCtx(data);
      setPremieres(premData?.items || []);
      if (!activeRun && data.runs?.[0]) setActiveRun(data.runs[0]);
    } catch (err) {
      toast.error(err?.message || "Failed to load Autonomous Film Director");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
    };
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
    const clientRunId = `afilm_${Math.random().toString(36).slice(2, 10)}`;
    setRunning(true);
    setLiveStage({ step: 1, name: "Connecting live SSE telemetry...", percent: 8, summary: "" });

    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    try {
      const es = new EventSource(`/api/media/director-agent/runs/${encodeURIComponent(clientRunId)}/events`);
      sseRef.current = es;
      es.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed?.step) {
            setLiveStage({
              step: parsed.step,
              name: parsed.name || `Stage ${parsed.step}/6`,
              percent: parsed.percent ?? Math.round((parsed.step / 6) * 100),
              summary: parsed.summary || "",
              status: parsed.status || "running",
            });
          }
        } catch {
          // ignore ping/parse errors
        }
      };
    } catch {
      // EventSource optional fallback
    }

    try {
      const res = await api.runAutonomousFilmAgent({
        run_id: clientRunId,
        production_mode: modeId,
        title: title.trim(),
        brief: brief.trim(),
        parts_preset_id: partsPresetId,
        style_id: styleId,
        finish_id: finishId,
        vertical_mode: verticalMode,
        fast_mode: fastMode,
        include_neural_twin_pip: includeNeuralTwinPip,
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
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      setRunning(false);
      setLiveStage(null);
    }
  }

  async function handlePublishPremiere(runId) {
    if (!runId) return;
    setPublishing(true);
    try {
      const res = await api.publishPremierePortal({
        run_id: runId,
        client_name: clientName.trim() || "Sovereign Client",
        create_engagement: true,
      });
      const portal = res.portal;
      setPremieres((prev) => [portal, ...prev.filter((p) => p.slug !== portal.slug)]);
      setActiveRun((prev) =>
        prev && prev.id === runId
          ? {
              ...prev,
              status: "published",
              premiere_id: portal.id,
              premiere_slug: portal.slug,
              premiere_url: portal.premiere_url,
              release_zip_url: portal.release_zip_url,
            }
          : prev
      );
      setCtx((prev) =>
        prev
          ? {
              ...prev,
              runs: (prev.runs || []).map((r) =>
                r.id === runId
                  ? {
                      ...r,
                      status: "published",
                      premiere_slug: portal.slug,
                      premiere_url: portal.premiere_url,
                      release_zip_url: portal.release_zip_url,
                    }
                  : r
              ),
            }
          : prev
      );
      toast.success(
        `Published Premiere Portal at ${portal.premiere_url} + ${(portal.release_zip_bytes / 1024).toFixed(1)} KB .zip Release Kit!`
      );
    } catch (err) {
      toast.error(err?.message || "Failed to publish Premiere Portal");
    } finally {
      setPublishing(false);
    }
  }

  async function handleVerifyPremiere(slug) {
    setVerifyingSlug(slug);
    try {
      const res = await api.verifyPremierePortal(slug);
      setVerifyBySlug((prev) => ({ ...prev, [slug]: res }));
      if (res.ok) {
        toast.success(`Verified ${res.checked_count}/${res.checked_count} files SHA-256 intact + Ed25519 valid!`);
      } else {
        toast.error("Premiere verification failed");
      }
    } catch (err) {
      toast.error(err?.message || "Verification failed");
    } finally {
      setVerifyingSlug("");
    }
  }

  async function handleDeletePremiere(slug) {
    try {
      await api.deletePremierePortal(slug);
      setPremieres((prev) => prev.filter((p) => p.slug !== slug));
      toast.success("Removed Premiere Portal");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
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
        <Loader2 className="w-4 h-4 animate-spin" /> Loading FRAYMUS v4.1 Autonomous Film Director...
      </div>
    );
  }

  const activeModeObj = (ctx?.modes || []).find((m) => m.id === modeId) || (ctx?.modes || [])[0];
  const matchedPremiere = activeRun
    ? premieres.find((p) => p.run_id === activeRun.id || p.slug === activeRun.premiere_slug) || null
    : null;

  return (
    <div className="space-y-5">
      {/* ================================================= 1-BRIEF AUTONOMOUS COMMAND DECK */}
      <Card className="border-amber-500/40 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-amber-300">
                <Rocket className="w-4 h-4" />
                FRAYMUS v4.1 · Sovereign Autonomous Film Director &amp; Premiere Delivery Portal
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                One creative brief orchestrates all 6 stages live over SSE on your local machine ($0.00 cloud cost): Audit/Bible Lock → Headless Blender 5.3 / RTX GPU → Master MP4 → Social Pack → Approve-to-Publish Screening Room &amp; .zip Release Kit.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className="bg-amber-500 text-slate-950 font-bold text-[10px]">v4.1 PREMIERE</Badge>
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

          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Production Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Client / Brand Name</label>
              <Input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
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
              className="min-h-[58px] bg-slate-900 border-slate-700 text-xs text-slate-100"
            />
          </div>

          {/* Live SSE Progress Strip */}
          {running && liveStage && (
            <div className="rounded-xl border border-cyan-500/40 bg-cyan-950/25 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-300 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  LIVE SSE · STAGE {liveStage.step}/6: {liveStage.name}
                </span>
                <span className="font-mono text-cyan-200">{liveStage.percent}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(8, liveStage.percent))}%` }}
                />
              </div>
              {liveStage.summary && <div className="text-[11px] text-slate-300">{liveStage.summary}</div>}
            </div>
          )}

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
                  checked={includeNeuralTwinPip}
                  onChange={(e) => setIncludeNeuralTwinPip(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Burn RTX Neural Twin Corner PiP (v4.6)
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Queue Release in 1-Tap /approve Gate
              </label>
            </div>

            <Button
              onClick={handleLaunch}
              disabled={running}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs gap-2 px-5"
            >
              {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
              {running ? "Streaming Live 6-Stage SSE Run..." : "Launch Autonomous 6-Stage Production (v4.1)"}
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
                  {activeRun.approval_job_id && !matchedPremiere && (
                    <Link
                      to="/approve"
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30"
                    >
                      Review in /approve ({activeRun.approval_job_id}) →
                    </Link>
                  )}
                  {matchedPremiere && (
                    <Badge className="bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[10px]">
                      PORTAL PUBLISHED · {matchedPremiere.client_status}
                    </Badge>
                  )}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {matchedPremiere ? (
                  <>
                    <a
                      href={matchedPremiere.premiere_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1.5 text-slate-950 hover:bg-emerald-400 font-bold"
                    >
                      <Globe className="w-3.5 h-3.5" /> Open Screening Room ↗
                    </a>
                    <a
                      href={matchedPremiere.release_zip_url}
                      download
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1.5 text-emerald-200 hover:bg-emerald-500/25 font-medium"
                    >
                      <Archive className="w-3.5 h-3.5" /> Release Kit .zip (
                      {((matchedPremiere.release_zip_bytes || 0) / 1024).toFixed(0)} KB)
                    </a>
                  </>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handlePublishPremiere(activeRun.id)}
                    disabled={publishing}
                    className="h-8 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs gap-1.5"
                  >
                    {publishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                    Publish Client Premiere Portal + .zip Kit
                  </Button>
                )}

                {activeRun.extra_assets?.standalone_html_url && (
                  <a
                    href={activeRun.extra_assets.standalone_html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1.5 text-cyan-200 hover:bg-cyan-500/25 font-medium"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Three.js 3D Page
                  </a>
                )}
                {activeRun.dossier_url && (
                  <a href={activeRun.dossier_url} download className="inline-flex items-center gap-1 text-amber-300 hover:underline">
                    <FileJson className="w-3.5 h-3.5" /> Dossier JSON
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
                onClick={() => copyCaption("Reels/Shorts", activeRun.social_pack?.social_captions?.reels || activeRun.social_pack?.social_captions?.reels_shorts)}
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

      {/* ================================================= PUBLISHED PREMIERE DELIVERY PORTALS */}
      {premieres.length > 0 && (
        <Card className="border-cyan-500/35 bg-slate-950/95 text-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-cyan-300">
              <Globe className="w-4 h-4" />
              Published Client Premiere Portals &amp; Release Kits ({premieres.length})
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Shareable zero-login Screening Rooms with offline SHA-256 + Ed25519 verification, downloadable .zip Release Kits, and live Client Sign-Off feedback.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {premieres.map((p) => {
              const vReport = verifyBySlug[p.slug];
              return (
                <div
                  key={p.slug}
                  className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-100">{p.title}</span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          p.client_status === "approved_for_launch"
                            ? "border-emerald-400/50 text-emerald-300 bg-emerald-500/10"
                            : p.client_status === "revision_requested"
                              ? "border-amber-400/50 text-amber-300 bg-amber-500/10"
                              : "border-cyan-400/50 text-cyan-200 bg-cyan-500/10"
                        }`}
                      >
                        {p.client_status}
                      </Badge>
                      <Badge variant="outline" className="border-indigo-400/40 text-indigo-200 font-mono text-[10px]">
                        {p.fx_id}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Client: {p.client_name} · {p.files?.length || 0} SHA-256 files ·{" "}
                      {((p.release_zip_bytes || 0) / 1024).toFixed(1)} KB .zip · {(p.feedback || []).length} sign-off(s)
                    </div>
                    {vReport && (
                      <div className={`text-[11px] font-mono ${vReport.ok ? "text-emerald-300" : "text-rose-300"}`}>
                        {vReport.ok
                          ? `✓ VERIFIED ON DISK: ${vReport.checked_count}/${vReport.checked_count} files SHA-256 match · Ed25519 Valid · GlyphSmith Valid`
                          : "✗ Verification failed"}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={verifyingSlug === p.slug}
                      onClick={() => handleVerifyPremiere(p.slug)}
                      className="h-7 text-[11px] border-indigo-400/40 text-indigo-200 gap-1"
                    >
                      {verifyingSlug === p.slug ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3 h-3" />
                      )}
                      Verify SHA-256
                    </Button>
                    <a
                      href={p.release_zip_url}
                      download
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-500/25 font-medium"
                    >
                      <Archive className="w-3 h-3" /> .zip Kit
                    </a>
                    <a
                      href={p.premiere_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-cyan-400 px-2.5 py-1 text-[11px] text-slate-950 hover:bg-cyan-300 font-bold"
                    >
                      Screening Room ↗
                    </a>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-slate-400 hover:text-rose-400"
                      onClick={() => handleDeletePremiere(p.slug)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* ================================================= SAVED AUTONOMOUS PREMIERE VAULT */}
      {(ctx?.runs || []).length > 0 && (
        <Card className="border-slate-800 bg-slate-950/90 text-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-slate-200">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Autonomous Production Runs ({ctx.runs.length})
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

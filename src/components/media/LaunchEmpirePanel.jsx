import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Film,
  Globe,
  Loader2,
  Rocket,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const STAGE_DEFS = [
  { num: 1, key: "master", short: "1. Master NLE" },
  { num: 2, key: "viral_clips", short: "2. Viral 9:16" },
  { num: 3, key: "global_dub", short: "3. Global Dub" },
  { num: 4, key: "ctr_lab", short: "4. CTR A/B" },
  { num: 5, key: "premiere_portal", short: "5. Premiere" },
  { num: 6, key: "empire_kit", short: "6. Empire .zip" },
];

export default function LaunchEmpirePanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  // Campaign form
  const [presetId, setPresetId] = useState("rtx-multi-studio-launch");
  const [title, setTitle] = useState("FRAYMUS Sovereign RTX Studio Launch");
  const [channelName, setChannelName] = useState("FRAYMUS Sovereign Studio");
  const [clientName, setClientName] = useState("Global Premiere Audience");
  const [campaignScript, setCampaignScript] = useState(
    "Stop paying monthly cloud bills to rent your own creative studio. With FRAYMUS running locally on your RTX GPU, you stitch multi-studio cinema, cut viral nine-by-sixteen shorts, dub into global languages, and publish Ed25519 verified premieres in one click."
  );
  const [sourceMode, setSourceMode] = useState("auto-stitch");
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [resolution, setResolution] = useState("1080p");
  const [reframeMode, setReframeMode] = useState("blurred-pillars");
  const [targetLangs, setTargetLangs] = useState(["es", "fr", "ja"]);
  const [avatarTwinId, setAvatarTwinId] = useState("");
  const [includeTwinPip, setIncludeTwinPip] = useState(false);

  // Live SSE stage state
  const [liveStages, setLiveStages] = useState({});
  const [liveNote, setLiveNote] = useState("");
  const esRef = useRef(null);

  // Active run & dub preview selector
  const [activeRun, setActiveRun] = useState(null);
  const [activeDubCode, setActiveDubCode] = useState("");

  async function refresh() {
    try {
      const data = await api.getLaunchEmpireContext();
      setCtx(data);
      if (!sourceVideoUrl && data.available_videos?.length) {
        setSourceVideoUrl(data.available_videos[0].url);
      }
      if (!avatarTwinId && data.digital_twins?.length) {
        setAvatarTwinId(data.digital_twins[0].id);
      }
      if (data.runs?.length) {
        setActiveRun((prev) => {
          const next = prev ? data.runs.find((r) => r.id === prev.id) || data.runs[0] : data.runs[0];
          if (next?.global_dub?.releases?.length) {
            setActiveDubCode((c) => c || next.global_dub.releases[0].code);
          }
          return next;
        });
      }
    } catch (err) {
      toast.error(err.message || "Failed to load Launch Empire context");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    return () => {
      if (esRef.current) esRef.current.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyPreset(p) {
    setPresetId(p.id);
    setTitle(p.default_title);
    setChannelName(p.channel_name);
    setClientName(p.client_name);
    setCampaignScript(p.campaign_script);
    setSourceMode(p.source_mode);
    setResolution(p.resolution);
    setReframeMode(p.reframe_mode);
    setTargetLangs(p.target_languages || ["es", "fr"]);
  }

  function toggleLang(code) {
    setTargetLangs((prev) => {
      if (prev.includes(code)) {
        if (prev.length <= 1) return prev;
        return prev.filter((c) => c !== code);
      }
      return [...prev, code].slice(0, 5);
    });
  }

  async function handleLaunchEmpire() {
    setRunning(true);
    setLiveStages({});
    setLiveNote("Initializing 6-Stage Sovereign Launch Empire Autopilot...");
    const launchId = `emp_${Math.random().toString(16).slice(2, 10)}`;

    if (esRef.current) esRef.current.close();
    const es = new EventSource(`/api/media/launch-empire/${encodeURIComponent(launchId)}/events`);
    esRef.current = es;
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.key) {
          setLiveStages((prev) => ({
            ...prev,
            [msg.key]: { status: msg.status, detail: msg.detail, duration_ms: msg.duration_ms },
          }));
        }
        if (msg.detail) setLiveNote(msg.detail);
      } catch { /* ignore */ }
    };

    try {
      const { run } = await api.runLaunchEmpire({
        launch_id: launchId,
        preset_id: presetId,
        title,
        channel_name: channelName,
        client_name: clientName,
        campaign_script: campaignScript,
        source_mode: sourceMode,
        source_video_url: sourceVideoUrl,
        resolution,
        reframe_mode: reframeMode,
        clip_count: 2,
        target_languages: targetLangs,
        avatar_twin_id: avatarTwinId,
        include_neural_twin_pip: includeTwinPip,
      });
      setActiveRun(run);
      if (run?.global_dub?.releases?.length) {
        setActiveDubCode(run.global_dub.releases[0].code);
      }
      toast.success(
        `Launch Empire complete in ${(run.total_duration_ms / 1000).toFixed(1)}s — Premiere live at ${run.premiere?.premiere_url}`
      );
      await refresh();
    } catch (err) {
      toast.error(err.message || "Launch Empire failed");
    } finally {
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      setRunning(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteLaunchEmpireRun(id);
      if (activeRun?.id === id) setActiveRun(null);
      toast.success("Deleted Launch Empire run");
      await refresh();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    }
  }

  function copyText(txt, label) {
    navigator.clipboard?.writeText(txt || "");
    toast.success(`${label} copied to clipboard`);
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-6">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Launch Empire Autopilot...
      </div>
    );
  }

  const activeDub =
    activeRun?.global_dub?.releases?.find((r) => r.code === activeDubCode) ||
    activeRun?.global_dub?.releases?.[0] ||
    null;

  return (
    <div className="space-y-4">
      {/* Control Card */}
      <Card className="border-violet-500/30 bg-card/95">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Rocket className="w-5 h-5 text-violet-500" />
                1-Click Full Launch Empire Autopilot (v6.3.0)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                One brief &rarr; Auto-Stitched 16:9 Master (v6.2) &rarr; Viral 9:16 Shorts + Chapters (v5.0) &rarr; Global Multi-Language Auto-Dubbing (v4.9) &rarr; 3x CTR Thumbnails (v5.4) &rarr; Verified /premiere/:slug Portal + Unified Empire .zip
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/30">
                6-Stage Sovereign Autopilot
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30">
                $0.00 Cloud · Ed25519 Verified
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Campaign Presets */}
          <div className="flex flex-wrap gap-1.5">
            {(ctx?.presets || []).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  presetId === p.id
                    ? "bg-violet-600 text-white border-violet-600"
                    : "bg-muted/40 text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <div className="md:col-span-2">
              <label className="text-[11px] font-medium text-muted-foreground">Campaign / Launch Title</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-8 text-xs mt-0.5" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Channel / Brand</label>
              <Input value={channelName} onChange={(e) => setChannelName(e.target.value)} className="h-8 text-xs mt-0.5" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Premiere Client / Audience</label>
              <Input value={clientName} onChange={(e) => setClientName(e.target.value)} className="h-8 text-xs mt-0.5" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Stage 1 Master Source</label>
              <select
                value={sourceMode}
                onChange={(e) => setSourceMode(e.target.value)}
                className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
              >
                <option value="auto-stitch">Auto-Stitch Top RTX Renders (v6.2 NLE)</option>
                <option value="existing-video">Existing Vault Master MP4</option>
              </select>
            </div>
            {sourceMode === "existing-video" ? (
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Vault Master MP4</label>
                <select
                  value={sourceVideoUrl}
                  onChange={(e) => setSourceVideoUrl(e.target.value)}
                  className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
                >
                  {(ctx?.available_videos || []).map((v) => (
                    <option key={v.filename} value={v.url}>
                      {v.filename} ({v.duration_sec}s)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="text-[11px] font-medium text-muted-foreground">Master Resolution</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
                >
                  <option value="1080p">1080p Full HD (1920x1080)</option>
                  <option value="720p">720p Fast Broadcast (1280x720)</option>
                </select>
              </div>
            )}
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">9:16 Viral Reframe</label>
              <select
                value={reframeMode}
                onChange={(e) => setReframeMode(e.target.value)}
                className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
              >
                {(ctx?.reframe_modes || []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted-foreground">Digital Twin (CTR &amp; Lip-Sync)</label>
              <select
                value={avatarTwinId}
                onChange={(e) => setAvatarTwinId(e.target.value)}
                className="w-full h-8 rounded-md border bg-background px-2 text-xs mt-0.5"
              >
                <option value="">Auto (First Vault Twin)</option>
                {(ctx?.digital_twins || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground mr-1">Target Dub Languages:</span>
              {(ctx?.languages || []).map((lang) => {
                const on = targetLangs.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => toggleLang(lang.code)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                      on
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-muted/40 text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {lang.flag}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={includeTwinPip}
                onChange={(e) => setIncludeTwinPip(e.target.checked)}
              />
              Re-time Dual-State RTX Twin Lip-Sync per Language (v4.9)
            </label>
          </div>

          <div>
            <label className="text-[11px] font-medium text-muted-foreground">
              Campaign Voiceover &amp; Hook Narrative Script (Translated Locally Across Selected Languages)
            </label>
            <Textarea
              value={campaignScript}
              onChange={(e) => setCampaignScript(e.target.value)}
              rows={2}
              className="text-xs mt-0.5"
            />
          </div>

          <Button
            onClick={handleLaunchEmpire}
            disabled={running}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold"
          >
            {running ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Running 6-Stage Launch Empire Autopilot...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" /> Launch Full Sovereign Empire (Master + 9:16 Shorts + {targetLangs.length} Langs + 3 CTR Thumbs + Premiere .zip)
              </>
            )}
          </Button>

          {/* 6-Stage Telemetry Strip */}
          {(running || activeRun?.stages?.length > 0) && (
            <div className="space-y-1.5 pt-1">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                {STAGE_DEFS.map((st) => {
                  const live = liveStages[st.key];
                  const saved = activeRun?.stages?.find((s) => s.key === st.key);
                  const status = running ? live?.status || "pending" : saved?.status || "pending";
                  const durMs = running ? live?.duration_ms : saved?.duration_ms;
                  return (
                    <div
                      key={st.key}
                      className={`rounded-md border px-2 py-1.5 text-[11px] flex items-center justify-between gap-1 ${
                        status === "done"
                          ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300"
                          : status === "running"
                          ? "bg-violet-500/10 border-violet-500/40 text-violet-700 dark:text-violet-300"
                          : "bg-muted/30 border-border text-muted-foreground"
                      }`}
                    >
                      <span className="truncate font-medium">{st.short}</span>
                      {status === "done" ? (
                        <span className="font-mono text-[10px] shrink-0">
                          {durMs ? `${(durMs / 1000).toFixed(1)}s` : "✓"}
                        </span>
                      ) : status === "running" ? (
                        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {running && liveNote && (
                <p className="text-[11px] font-mono text-violet-600 dark:text-violet-300 truncate">{liveNote}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Launch Empire Command Deck */}
      {activeRun && (
        <Card className="border-border">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="text-base flex flex-wrap items-center gap-2">
                  <span>{activeRun.title}</span>
                  <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/35">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    {activeRun.premiere?.verification?.files_verified}/{activeRun.premiere?.verification?.files_total} SHA-256 + Ed25519 Verified
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/35">
                    <ShieldCheck className="w-3 h-3 mr-1" />
                    {activeRun.fx_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {(activeRun.total_duration_ms / 1000).toFixed(1)}s total
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Winning Title (#1 · {activeRun.ctr_lab?.titles?.[0]?.ctr_score}/100):{" "}
                  <strong className="text-foreground">{activeRun.ctr_lab?.titles?.[0]?.title}</strong>
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={activeRun.premiere?.premiere_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open Premiere Portal
                </a>
                <a
                  href={activeRun.zip_url}
                  download
                  className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 hover:bg-violet-700 text-white px-3 py-1.5 text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Empire Kit .zip ({(activeRun.zip_bytes / (1024 * 1024)).toFixed(2)} MB · {activeRun.deliverable_count} files)
                </a>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => copyText(activeRun.playbook_md, "LAUNCH_PLAYBOOK.md")}
                >
                  <Copy className="w-3 h-3 mr-1" /> Playbook
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Column: Master Cut + Multi-Language Dubs */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-lg border p-3 space-y-2 bg-muted/20">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-cyan-500" /> Master Cut ({activeRun.master?.resolution} · {activeRun.master?.duration_sec}s)
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {activeRun.master?.measured_lufs} LUFS · {activeRun.master?.clip_count} clips
                  </Badge>
                </div>
                <video
                  key={activeRun.master?.video_url}
                  src={activeRun.master?.video_url}
                  controls
                  preload="metadata"
                  className="w-full rounded-md bg-black aspect-video"
                />
              </div>

              <div className="rounded-lg border p-3 space-y-2 bg-muted/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-500" /> Global Dubs ({activeRun.global_dub?.language_count} Languages · WebVTT CC)
                  </span>
                  <div className="flex gap-1">
                    {(activeRun.global_dub?.releases || []).map((rel) => (
                      <button
                        key={rel.code}
                        type="button"
                        onClick={() => setActiveDubCode(rel.code)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono border ${
                          activeDub?.code === rel.code
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-background text-muted-foreground border-border"
                        }`}
                      >
                        {rel.flag} · {rel.measured_lufs} LUFS
                      </button>
                    ))}
                  </div>
                </div>
                {activeDub && (
                  <div className="space-y-1.5">
                    <video
                      key={activeDub.video_url}
                      src={activeDub.video_url}
                      controls
                      preload="metadata"
                      className="w-full rounded-md bg-black aspect-video"
                    >
                      {activeDub.vtt_url && (
                        <track kind="captions" src={activeDub.vtt_url} srcLang={activeDub.code} label={activeDub.name} default />
                      )}
                    </video>
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      <strong>{activeDub.name}</strong> ({activeDub.voice}): {activeDub.translated_script}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: High-CTR Thumbnails + Viral 9:16 Shorts + Chapters */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-lg border p-3 space-y-2 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-amber-500" /> 3 Competing High-CTR Thumbnails (1280x720)
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    Top {activeRun.ctr_lab?.variants?.[0]?.predicted_ctr}% CTR
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(activeRun.ctr_lab?.variants || []).map((v) => (
                    <div key={v.key} className="space-y-1">
                      <img
                        src={v.image_url}
                        alt={v.name}
                        className="w-full rounded border aspect-video object-cover bg-black"
                      />
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="truncate font-semibold">Var {v.key}</span>
                        <span className="text-emerald-600 dark:text-emerald-400">{v.predicted_ctr}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border p-3 space-y-2 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-violet-500" /> Viral 9:16 Shorts ({activeRun.viral_clips?.clip_count} Clips · {activeRun.viral_clips?.reframe_mode})
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 text-[10px] px-2"
                    onClick={() => copyText(activeRun.viral_clips?.chapters_text, "CHAPTERS.txt")}
                  >
                    <Copy className="w-3 h-3 mr-1" /> Copy CHAPTERS.txt
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(activeRun.viral_clips?.clips || []).map((c) => (
                    <div key={c.index} className="rounded-md border bg-background p-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="truncate font-semibold">{c.hook_title}</span>
                        <Badge variant="outline" className="text-[10px] px-1 py-0 bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/30">
                          {c.hook_score}/100
                        </Badge>
                      </div>
                      <video
                        key={c.video_url}
                        src={c.video_url}
                        controls
                        preload="metadata"
                        className="w-full rounded bg-black max-h-52 object-contain"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Saved Runs */}
      {(ctx?.runs || []).length > 0 && (
        <Card>
          <CardHeader className="py-2.5">
            <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">
              Saved Launch Empire Campaigns ({ctx.runs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 pb-3">
            {ctx.runs.map((r) => (
              <div
                key={r.id}
                onClick={() => {
                  setActiveRun(r);
                  if (r?.global_dub?.releases?.length) setActiveDubCode(r.global_dub.releases[0].code);
                }}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                  activeRun?.id === r.id ? "bg-violet-500/10 border-violet-500/40" : "hover:bg-muted/40"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{r.title}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {r.master?.resolution} · {r.viral_clips?.clip_count} shorts · {r.global_dub?.language_count} langs · 3 thumbs · {(r.zip_bytes / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 text-muted-foreground hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(r.id);
                  }}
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

import { useEffect, useState } from "react";
import {
  Bot,
  Clapperboard,
  Download,
  Film,
  Layers,
  Loader2,
  Palette,
  Sparkles,
  Tv,
  UserCheck,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const VOICE_OPTIONS = [
  { id: "en-US-AndrewMultilingualNeural", label: "Andrew (Warm Director)" },
  { id: "en-US-GuyNeural", label: "Guy (Crisp Co-Host / Robot)" },
  { id: "en-US-BrianMultilingualNeural", label: "Brian (Deep Narrator)" },
  { id: "en-US-AvaMultilingualNeural", label: "Ava (Expressive Female)" },
  { id: "en-GB-RyanNeural", label: "Ryan (British Cinema)" },
];

export default function ShowrunnerStudioPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. Master Style DNA Synthesizer
  const [styleId, setStyleId] = useState("broadcast-2d-sitcom");
  const [customStyleName, setCustomStyleName] = useState("Midnight Sovereign Sitcom");
  const [customInspiration, setCustomInspiration] = useState(
    "Bold dark ink lines, warm amber studio lighting, expressive 2D sitcom silhouettes, subtle 90s broadcast halation and gentle film grain."
  );
  const [synthBusy, setSynthBusy] = useState(false);

  // 2. Multi-Character Dialogue Episode Showrunner
  const [epTitle, setEpTitle] = useState("The 2010 Bitcoin Laptop");
  const [epSetting, setEpSetting] = useState(
    "cluttered cozy wooden attic and retro home studio filled with vintage tech boxes and warm tungsten lamps"
  );
  const [epScript, setEpScript] = useState("");
  const [speakerAName, setSpeakerAName] = useState("VAUGHN");
  const [speakerAVoice, setSpeakerAVoice] = useState("en-US-AndrewMultilingualNeural");
  const [speakerBName, setSpeakerBName] = useState("BRUISER");
  const [speakerBVoice, setSpeakerBVoice] = useState("en-US-GuyNeural");
  const [robotFx, setRobotFx] = useState(true);
  const [epFinishId, setEpFinishId] = useState("90s-broadcast-cartoon");
  const [epBusy, setEpBusy] = useState(false);
  const [activeEpisode, setActiveEpisode] = useState(null);

  // 3. Pure #00FF00 Green-Screen Digital Twin + Moving Video Backdrop Compositor
  const [twinId, setTwinId] = useState("");
  const [bgVideoUrl, setBgVideoUrl] = useState("procedural-cyber-studio");
  const [gsScript, setGsScript] = useState(
    "Welcome to FRAYMUS Sovereign Studio. Right behind me is a live moving video backdrop keyed cleanly through our pure green-screen Real-Face Digital Twin pipeline."
  );
  const [gsPosition, setGsPosition] = useState("center");
  const [gsScale, setGsScale] = useState(64);
  const [gsFinishId, setGsFinishId] = useState("35mm-kodak-halation");
  const [gsBusy, setGsBusy] = useState(false);
  const [gsResult, setGsResult] = useState(null);

  async function loadContext() {
    try {
      const data = await api.getShowrunnerContext();
      setCtx(data);
      if (!epScript && data.sample_script) setEpScript(data.sample_script);
      if (!twinId && data.digital_twins?.[0]?.id) setTwinId(data.digital_twins[0].id);
      if (bgVideoUrl === "procedural-cyber-studio" && data.backdrop_videos?.[0]?.url) {
        setBgVideoUrl(data.backdrop_videos[0].url);
      }
      if (!activeEpisode && data.episodes?.[0]) setActiveEpisode(data.episodes[0]);
    } catch (err) {
      toast.error(err?.message || "Failed to load Showrunner Studio");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSynthesizeStyle() {
    if (!customStyleName.trim()) return;
    setSynthBusy(true);
    try {
      const res = await api.synthesizeStyleDna({
        name: customStyleName.trim(),
        inspiration_notes: customInspiration.trim(),
        base_preset_id: styleId,
      });
      setCtx((prev) =>
        prev ? { ...prev, style_bibles: [res.style, ...(prev.style_bibles || [])] } : prev
      );
      setStyleId(res.style.id);
      setEpFinishId(res.style.finish_id || "90s-broadcast-cartoon");
      toast.success(`Synthesized & locked Master Style DNA "${res.style.name}"!`);
    } catch (err) {
      toast.error(err?.message || "Style DNA synthesis failed");
    } finally {
      setSynthBusy(false);
    }
  }

  async function handleProduceEpisode() {
    if (!epScript.trim()) {
      toast.error("Enter a SPEAKER: dialogue script first");
      return;
    }
    setEpBusy(true);
    try {
      const res = await api.produceDialogueEpisode({
        title: epTitle.trim(),
        style_id: styleId,
        finish_id: epFinishId,
        setting_desc: epSetting.trim(),
        script: epScript.trim(),
        speaker_a_name: speakerAName.trim() || "VAUGHN",
        speaker_a_voice: speakerAVoice,
        speaker_b_name: speakerBName.trim() || "BRUISER",
        speaker_b_voice: speakerBVoice,
        speaker_b_robot_fx: robotFx,
      });
      setActiveEpisode(res.episode);
      setCtx((prev) =>
        prev
          ? {
              ...prev,
              episodes: [res.episode, ...(prev.episodes || []).filter((e) => e.id !== res.episode.id)],
            }
          : prev
      );
      toast.success(
        `Produced "${res.episode.title}" (${res.episode.beats.length} dialogue cuts · ${res.episode.integrated_lufs} LUFS + 3s Tail Continuity)!`
      );
    } catch (err) {
      toast.error(err?.message || "Episode production failed");
    } finally {
      setEpBusy(false);
    }
  }

  async function handleRenderGreenComposite() {
    setGsBusy(true);
    try {
      const res = await api.renderGreenScreenComposite({
        twin_id: twinId,
        background_video_url: bgVideoUrl,
        script: gsScript.trim(),
        voice: speakerAVoice,
        position: gsPosition,
        scale_pct: Number(gsScale) || 64,
        finish_id: gsFinishId,
        aspect: "16:9",
      });
      setGsResult(res);
      toast.success(
        `Composited Green-Screen Digital Twin over live video (${res.resolution} · ${res.integrated_lufs} LUFS)!`
      );
    } catch (err) {
      toast.error(err?.message || "Green-screen video composite failed");
    } finally {
      setGsBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Sovereign Showrunner &amp; VFX Studio...
      </div>
    );
  }

  const activeStyle =
    (ctx?.style_bibles || []).find((s) => s.id === styleId) || (ctx?.style_bibles || [])[0] || null;

  return (
    <div className="space-y-5">
      {/* ================================================= 1. MASTER STYLE DNA BIBLE & SYNTHESIZER */}
      <Card className="border-amber-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-amber-300">
                <Palette className="w-4 h-4" />
                1. Master Style DNA Vault &amp; Broadcast Finish (`ZRUpbbZF0_A` · `GOR4Fn0GGes`)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Lock one source-free visual language (linework, lighting, camera grammar, exclusions &amp; anti-AI picture finish) across every episode beat.
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-amber-400/40 text-amber-300 text-[10px]">
              v3.8 · Showrunner Engine
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Active Master Style DNA</label>
              <select
                value={styleId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setStyleId(nextId);
                  const found = (ctx?.style_bibles || []).find((s) => s.id === nextId);
                  if (found?.finish_id) setEpFinishId(found.finish_id);
                }}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100"
              >
                {(ctx?.style_bibles || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.checkpoint?.includes("animagine") ? "Animagine XL 4.0" : "SDXL 1.0"})
                  </option>
                ))}
              </select>
              {activeStyle && (
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 text-[11px] space-y-1 text-slate-300">
                  <div>
                    <span className="text-amber-300 font-semibold">Drawing Treatment:</span> {activeStyle.drawing_treatment}
                  </div>
                  <div>
                    <span className="text-cyan-300 font-semibold">Palette &amp; Light:</span> {activeStyle.palette_lighting}
                  </div>
                  <div>
                    <span className="text-rose-300 font-semibold">Exclusions:</span> {activeStyle.exclusions}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-2">
              <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5" /> Synthesize Custom Show Style Bible
              </div>
              <Input
                value={customStyleName}
                onChange={(e) => setCustomStyleName(e.target.value)}
                placeholder="Custom Style Name"
                className="h-8 bg-slate-950 border-slate-700 text-xs text-slate-100"
              />
              <Textarea
                value={customInspiration}
                onChange={(e) => setCustomInspiration(e.target.value)}
                className="min-h-[58px] bg-slate-950 border-slate-700 text-xs text-slate-100"
              />
              <Button
                size="sm"
                onClick={handleSynthesizeStyle}
                disabled={synthBusy}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs gap-1.5"
              >
                {synthBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Synthesize &amp; Lock Style DNA
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================= 2. MULTI-CHARACTER DIALOGUE EPISODE SHOWRUNNER */}
      <Card className="border-cyan-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
                <Tv className="w-4 h-4" />
                2. Multi-Character Voice-Locked Cartoon / Show Episode Studio
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Parses `SPEAKER: dialogue` lines, locks each character&apos;s voice (Neural + Robot DSP), trims dead silence (`silenceremove`), applies Broadcast Finish, and extracts a **3s Tail Continuity Clip** for Part 2!
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-cyan-400/40 text-cyan-300 text-[10px]">
              Multi-Voice · 3s Tail Continuity
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Episode Title</label>
              <Input
                value={epTitle}
                onChange={(e) => setEpTitle(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Anti-AI Broadcast Finish</label>
              <select
                value={epFinishId}
                onChange={(e) => setEpFinishId(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                {(ctx?.finish_filters || []).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Room / Location Setting</label>
              <Input
                value={epSetting}
                onChange={(e) => setEpSetting(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>
          </div>

          {/* Per-Speaker Voice Locking */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-amber-500/30 bg-slate-900/70 p-2.5 flex flex-wrap items-center gap-2">
              <Badge className="bg-amber-500 text-slate-950 font-bold text-[10px]">CAST A</Badge>
              <Input
                value={speakerAName}
                onChange={(e) => setSpeakerAName(e.target.value)}
                className="h-7 w-28 bg-slate-950 border-slate-700 text-xs text-amber-200 font-mono"
              />
              <select
                value={speakerAVoice}
                onChange={(e) => setSpeakerAVoice(e.target.value)}
                className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-cyan-500/30 bg-slate-900/70 p-2.5 flex flex-wrap items-center gap-2">
              <Badge className="bg-cyan-500 text-slate-950 font-bold text-[10px] gap-1">
                <Bot className="w-3 h-3" /> CAST B
              </Badge>
              <Input
                value={speakerBName}
                onChange={(e) => setSpeakerBName(e.target.value)}
                className="h-7 w-28 bg-slate-950 border-slate-700 text-xs text-cyan-200 font-mono"
              />
              <select
                value={speakerBVoice}
                onChange={(e) => setSpeakerBVoice(e.target.value)}
                className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1 text-[11px] text-cyan-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={robotFx}
                  onChange={(e) => setRobotFx(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Robot DSP
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-wider text-slate-400">
              Multi-Character Screenplay (`SPEAKER: dialogue` per line)
            </label>
            <Textarea
              value={epScript}
              onChange={(e) => setEpScript(e.target.value)}
              className="min-h-[92px] font-mono text-xs bg-slate-900 border-slate-700 text-slate-100"
            />
          </div>

          <Button
            onClick={handleProduceEpisode}
            disabled={epBusy}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs gap-1.5"
          >
            {epBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clapperboard className="w-3.5 h-3.5" />}
            Produce Multi-Character Episode (-14 LUFS + 3s Tail Continuity)
          </Button>

          {/* Rendered Episode Player + 3-Second Tail Continuity Clip + Beat Strip */}
          {activeEpisode && (
            <div className="rounded-xl border border-cyan-500/35 bg-slate-900/75 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-cyan-500 text-slate-950 font-bold text-[10px]">
                    EPISODE MASTER
                  </Badge>
                  <span className="text-xs font-semibold text-slate-100">{activeEpisode.title}</span>
                  <span className="text-xs font-mono text-slate-400">
                    {activeEpisode.style_name} · {activeEpisode.duration_sec}s · {activeEpisode.integrated_lufs} LUFS
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <a href={activeEpisode.video_url} download className="inline-flex items-center gap-1 text-cyan-300 hover:underline">
                    <Download className="w-3.5 h-3.5" /> Episode MP4
                  </a>
                  {activeEpisode.tail_continuity_url && (
                    <a
                      href={activeEpisode.tail_continuity_url}
                      download
                      className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                    >
                      <Layers className="w-3.5 h-3.5" /> 3s Tail Continuity MP4
                    </a>
                  )}
                </div>
              </div>

              <video
                key={activeEpisode.video_url}
                src={activeEpisode.video_url}
                controls
                className="w-full max-h-[360px] rounded-lg bg-black border border-slate-800"
              />

              <div className="grid gap-2 md:grid-cols-4">
                {(activeEpisode.beats || []).map((b) => (
                  <div key={b.index} className="rounded-lg border border-slate-800 bg-slate-950 p-2 space-y-1">
                    {b.image_url && (
                      <img src={b.image_url} alt={b.speaker} className="w-full aspect-video object-cover rounded" />
                    )}
                    <div className="text-[10px] font-mono text-amber-300">
                      #{b.index} · {b.speaker} ({b.duration_sec}s)
                    </div>
                    <div className="text-[10px] text-slate-400 line-clamp-2">&ldquo;{b.line}&rdquo;</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================= 3. PURE GREEN-SCREEN DIGITAL TWIN + LIVE VIDEO BACKDROP */}
      <Card className="border-emerald-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-emerald-300">
                <UserCheck className="w-4 h-4" />
                3. Pure `#00FF00` Green-Screen Digital Twin × Moving Video Backdrop (`s2HM4W1QCTw` Ch. 6)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Key your lip-synced Real-Face Digital Twin with `chromakey + despill` over ANY moving MP4 in your Media Vault (Blender 3D sweep, Cinema Cut, Wan 2.2 clip, or animated studio!).
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-emerald-400/40 text-emerald-300 text-[10px]">
              ChromaKey + Despill · -14 LUFS
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Real-Face Digital Twin</label>
              <select
                value={twinId}
                onChange={(e) => setTwinId(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                {(ctx?.digital_twins || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Moving Video Backdrop (MP4)</label>
              <select
                value={bgVideoUrl}
                onChange={(e) => setBgVideoUrl(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="procedural-cyber-studio">Procedural Animated Cyber Studio Motion</option>
                <option value="procedural-aquarium">Procedural Animated Deep Aquarium Motion</option>
                {(ctx?.backdrop_videos || []).map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.filename} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Placement &amp; Finish</label>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={gsPosition}
                  onChange={(e) => setGsPosition(e.target.value)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-slate-100"
                >
                  <option value="center">Center Hero</option>
                  <option value="bottom-right">Bottom-Right</option>
                  <option value="bottom-left">Bottom-Left</option>
                </select>
                <select
                  value={gsFinishId}
                  onChange={(e) => setGsFinishId(e.target.value)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-slate-100"
                >
                  {(ctx?.finish_filters || []).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.id}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-4 items-center">
            <div className="md:col-span-3 space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Twin Narration Script</label>
              <Textarea
                value={gsScript}
                onChange={(e) => setGsScript(e.target.value)}
                className="min-h-[56px] bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-mono text-emerald-300">Avatar Scale ({gsScale}%)</label>
              <input
                type="range"
                min={35}
                max={85}
                value={gsScale}
                onChange={(e) => setGsScale(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
              <Button
                onClick={handleRenderGreenComposite}
                disabled={gsBusy}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs gap-1.5"
              >
                {gsBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
                Composite Over Video
              </Button>
            </div>
          </div>

          {gsResult && (
            <div className="rounded-xl border border-emerald-500/40 bg-slate-900/75 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Badge className="bg-emerald-500 text-slate-950 font-bold text-[10px]">
                    GREEN-SCREEN COMPOSITE
                  </Badge>
                  <span className="font-mono text-slate-300">
                    {gsResult.twin_name} · {gsResult.resolution} · {gsResult.duration_sec}s · {gsResult.integrated_lufs} LUFS
                  </span>
                </div>
                <a href={gsResult.video_url} download className="inline-flex items-center gap-1 text-emerald-300 hover:underline">
                  <Download className="w-3.5 h-3.5" /> Composite MP4
                </a>
              </div>
              <video
                key={gsResult.video_url}
                src={gsResult.video_url}
                controls
                className="w-full max-h-[360px] rounded-lg bg-black border border-slate-800"
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

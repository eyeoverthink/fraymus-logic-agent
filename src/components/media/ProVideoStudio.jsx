import { useEffect, useRef, useState } from "react";
import {
  Clapperboard,
  Download,
  Film,
  Loader2,
  Palette,
  Play,
  RefreshCw,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import PhotoCraftModal from "@/components/media/PhotoCraftModal";
import { cn } from "@/lib/utils";

const DEFAULT_SCRIPT =
  "Stop paying monthly cloud bills to rent your own creative brain. Right now, your prompts, storyboards, and music are trapped across five subscriptions. With FRAYMUS Pro Studio running natively on your RTX GPU, you direct every shot, reroll any single frame, animate hero moments with Wan two point two, and master broadcast-ready video with sidechain-ducked original music right on your own desk.";

const CAMERA_MOTIONS = [
  "push-in",
  "pull-out",
  "pan-right",
  "pan-left",
  "orbit-drift",
  "dramatic-punch",
  "tilt-up",
  "hold",
];

const DEFAULT_TRANSITIONS = [
  { id: "fade", label: "Cinema Dissolve (Fade)" },
  { id: "smoothleft", label: "Whip Pan Left" },
  { id: "smoothright", label: "Whip Pan Right" },
  { id: "wipeleft", label: "Editorial Wipe" },
  { id: "circleopen", label: "Iris Reveal" },
  { id: "zoomin", label: "Kinetic Zoom Cut" },
  { id: "radial", label: "Clock Sweep" },
  { id: "pixelize", label: "Cyber Glitch Cut" },
];

export default function ProVideoStudio({ capabilities, incomingBrief = null }) {
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [photoCraftShot, setPhotoCraftShot] = useState(null);

  // New project form
  const [title, setTitle] = useState("Own Your Creative Studio");
  const [script, setScript] = useState(DEFAULT_SCRIPT);
  const [lookId, setLookId] = useState("a24-warm-35mm");
  const [aspect, setAspect] = useState("9:16");
  const [voice, setVoice] = useState("en-US-AndrewMultilingualNeural");
  const [captionStyle, setCaptionStyle] = useState("gold-karaoke");
  const [shotCount, setShotCount] = useState(6);

  // v2.9.0 - v4.5.0 Broadcast Assembly Controls (Transitions, Soundtrack Engine, Digital Twin PiP & RTX Wan 2.2 Neural Motion)
  const [transition, setTransition] = useState("fade");
  const [musicSource, setMusicSource] = useState("ace-step");
  const [avatarPip, setAvatarPip] = useState("off");
  const [avatarRig, setAvatarRig] = useState("cyber-host");
  const [avatarMotion, setAvatarMotion] = useState("wan22-reactive");
  const [twins, setTwins] = useState([]);

  useEffect(() => {
    if (!incomingBrief) return;
    if (incomingBrief.title) setTitle(incomingBrief.title);
    if (incomingBrief.script) setScript(incomingBrief.script);
    if (incomingBrief.look_id) setLookId(incomingBrief.look_id);
    if (incomingBrief.aspect) setAspect(incomingBrief.aspect);
    if (incomingBrief.caption_style) setCaptionStyle(incomingBrief.caption_style);
  }, [incomingBrief]);

  // Action states & live SSE progress
  const [drafting, setDrafting] = useState(false);
  const [batchRendering, setBatchRendering] = useState(false);
  const [assembling, setAssembling] = useState(false);
  const [busyShot, setBusyShot] = useState(null);
  const [progress, setProgress] = useState({ percent: 0, message: "", active: false });
  const esRef = useRef(null);

  const lookPresets = capabilities?.look_presets || [];
  const voicePresets = capabilities?.voice_presets || [
    { id: "en-US-AndrewMultilingualNeural", label: "Andrew · Documentary Male (Warm)" },
    { id: "en-US-AvaMultilingualNeural", label: "Ava · Editorial Female (Crisp)" },
  ];
  const captionStyles = capabilities?.caption_styles || [
    { id: "gold-karaoke", label: "Gold Pop Karaoke (Word-by-Word)" },
    { id: "minimal-editorial", label: "Minimal Editorial (Clean Film)" },
    { id: "bold-box", label: "Bold Box Social (High Contrast)" },
    { id: "none", label: "Off (Clean Cinema Frame)" },
  ];
  const comfyOnline = Boolean(capabilities?.comfy_gpu?.online);
  const hasWan22 = Boolean(capabilities?.comfy_gpu?.hasWan22);

  useEffect(() => {
    let active = true;
    Promise.all([api.listStudioProjects(), api.listDigitalTwins().catch(() => ({ items: [] }))])
      .then(([res, twinRes]) => {
        if (!active) return;
        const items = res.items || [];
        setProjects(items);
        if (items.length > 0) setActiveProject(items[0]);
        const twinItems = twinRes?.items || [];
        setTwins(twinItems);
        if (twinItems.length > 0) {
          setAvatarRig(`twin:${twinItems[0].id}`);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProjects(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to live SSE progress whenever activeProject changes
  useEffect(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    if (!activeProject?.id) return;

    const es = new EventSource(`/api/media/projects/${encodeURIComponent(activeProject.id)}/events`);
    esRef.current = es;
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.stage === "connected") return;
        setProgress({
          percent: typeof msg.percent === "number" ? msg.percent : 50,
          message: msg.message || msg.stage,
          active: !msg.done,
        });
        if (msg.shot_index && msg.image_url) {
          setActiveProject((prev) => {
            if (!prev || prev.id !== msg.project_id) return prev;
            return {
              ...prev,
              shots: prev.shots.map((s) =>
                Number(s.index) === Number(msg.shot_index)
                  ? {
                      ...s,
                      image_url: msg.image_url,
                      clip_url: msg.clip_url ?? s.clip_url,
                      provider: msg.provider ?? s.provider,
                      status: msg.clip_url ? "animated" : "rendered",
                    }
                  : s
              ),
            };
          });
        }
      } catch {
        // ignore parse errors
      }
    };
    return () => {
      es.close();
    };
  }, [activeProject?.id]);

  function syncProjectInList(proj) {
    setActiveProject(proj);
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === proj.id);
      return exists ? prev.map((p) => (p.id === proj.id ? proj : p)) : [proj, ...prev];
    });
  }

  async function handleDraftProject() {
    if (script.trim().length < 20) {
      toast.error("Write at least 20 characters of narration script");
      return;
    }
    setDrafting(true);
    try {
      const res = await api.createStudioProject({
        title: title.trim() || "Untitled Studio Film",
        script: script.trim(),
        look_id: lookId,
        aspect,
        voice,
        caption_style: captionStyle,
        shot_count: Number(shotCount) || 6,
      });
      syncProjectInList(res.project);
      toast.success(`Directed ${res.project.shots.length}-shot storyboard (${res.look.name})`);
    } catch (err) {
      toast.error(err?.message || "Could not draft studio project");
    } finally {
      setDrafting(false);
    }
  }

  async function handleRenderAll(forceReroll = false) {
    if (!activeProject) return;
    setBatchRendering(true);
    setProgress({ percent: 5, message: "Starting live RTX storyboard render...", active: true });
    try {
      const res = await api.renderAllStudioShots(activeProject.id, { force_reroll: forceReroll });
      syncProjectInList(res.project);
      toast.success("All storyboard shots rendered — inspect, reroll any shot, or assemble MP4!");
    } catch (err) {
      toast.error(err?.message || "Batch shot render failed");
    } finally {
      setBatchRendering(false);
      setProgress((p) => ({ ...p, active: false }));
    }
  }

  async function handleShotRender(shot, { animateWan22 = false } = {}) {
    if (!activeProject) return;
    setBusyShot(`${shot.index}-${animateWan22 ? "wan" : "img"}`);
    setProgress({
      percent: 35,
      message: animateWan22
        ? `Animating Shot ${shot.index} via Wan 2.2 TI2V 5B...`
        : `Rerolling Shot ${shot.index} on local GPU...`,
      active: true,
    });
    try {
      const res = await api.renderStudioShot(activeProject.id, shot.index, {
        prompt: shot.image_prompt,
        animate_wan22: animateWan22,
      });
      syncProjectInList(res.project);
      toast.success(
        animateWan22
          ? `Shot ${shot.index} animated with Wan 2.2 TI2V 5B!`
          : `Shot ${shot.index} rerolled (seed ${res.shot.seed})`
      );
    } catch (err) {
      toast.error(err?.message || `Shot ${shot.index} render failed`);
    } finally {
      setBusyShot(null);
      setProgress((p) => ({ ...p, active: false }));
    }
  }

  async function handleShotUpload(shot, file) {
    if (!activeProject || !file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api.uploadStudioShotImage(activeProject.id, shot.index, String(reader.result || ""));
        syncProjectInList(res.project);
        toast.success(`Uploaded custom image onto Shot ${shot.index}`);
      } catch (err) {
        toast.error(err?.message || "Image upload failed");
      }
    };
    reader.readAsDataURL(file);
  }

  function updateShotLocal(shotIndex, patch) {
    setActiveProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        shots: prev.shots.map((s) => (Number(s.index) === Number(shotIndex) ? { ...s, ...patch } : s)),
      };
    });
  }

  async function saveShotEdits() {
    if (!activeProject) return;
    try {
      const res = await api.updateStudioProject(activeProject.id, {
        shots: activeProject.shots,
        aspect: activeProject.aspect,
        caption_style: activeProject.caption_style,
        voice: activeProject.voice,
      });
      syncProjectInList(res.project);
      toast.success("Saved storyboard prompt & motion edits");
    } catch (err) {
      toast.error(err?.message || "Could not save edits");
    }
  }

  async function handleAssemble(regenerateMusic = false) {
    if (!activeProject) return;
    // Save any inline prompt/motion edits before assembling
    await api.updateStudioProject(activeProject.id, {
      shots: activeProject.shots,
      caption_style: activeProject.caption_style,
      voice: activeProject.voice,
    });
    setAssembling(true);
    setProgress({ percent: 10, message: "Assembling Broadcast Master MP4...", active: true });
    try {
      const isTwin = String(avatarRig || "").startsWith("twin:");
      const res = await api.assembleStudioProject(activeProject.id, {
        regenerate_music: regenerateMusic,
        transition,
        music_source: musicSource,
        avatar_pip: avatarPip,
        avatar_rig: isTwin ? "digital-twin" : avatarRig,
        avatar_twin_id: isTwin ? String(avatarRig).slice(5) : "",
        avatar_motion: isTwin ? avatarMotion : "jaw-warp",
      });
      syncProjectInList(res.project);
      if (isTwin && (avatarMotion === "wan22-neural" || avatarMotion === "wan22-reactive")) {
        api.listDigitalTwins().then((t) => setTwins(t.items || [])).catch(() => {});
      }
      toast.success(
        `Broadcast Master ready (${res.ebur128?.integrated_lufs ?? -14} LUFS · ${transition} cuts${avatarPip !== "off" ? ` + ${isTwin ? (avatarMotion === "wan22-reactive" ? "Speech-Reactive Dual-State RTX Twin" : avatarMotion === "wan22-neural" ? "RTX Wan 2.2 Neural Twin" : "Real-Face Twin") : avatarRig} PiP` : ""})`
      );
    } catch (err) {
      toast.error(err?.message || "Master assembly failed");
    } finally {
      setAssembling(false);
      setProgress((p) => ({ ...p, active: false }));
    }
  }

  async function handleDeleteProject(proj) {
    await api.deleteStudioProject(proj.id);
    setProjects((prev) => prev.filter((p) => p.id !== proj.id));
    if (activeProject?.id === proj.id) {
      setActiveProject(null);
    }
    toast.success(`Deleted studio project "${proj.title}"`);
  }

  const busy = drafting || batchRendering || assembling || Boolean(busyShot);

  return (
    <div className="space-y-5">
      {/* STEP 1: DIRECTOR BRIEF & CINEMA LOOK PRESETS */}
      <Card className="border-engine-border/35">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clapperboard className="w-4 h-4 text-primary" />
            Step 1 · Direct a New Storyboard Project
          </CardTitle>
          <CardDescription className="text-xs">
            Choose a Cinema Look Preset (auto-routes <strong>SDXL 1.0</strong> or{" "}
            <strong>Animagine XL 4.0</strong>), aspect ratio, caption style, and neural narrator — then edit,
            reroll, or Wan 2.2 animate individual shots before assembling your broadcast MP4.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Curated Look Preset Cards */}
          {lookPresets.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" /> Cinema Look Preset
              </label>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                {lookPresets.map((preset) => {
                  const selected = lookId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setLookId(preset.id);
                        setCaptionStyle(preset.default_caption_style || "gold-karaoke");
                      }}
                      className={cn(
                        "rounded-lg border p-2.5 text-left transition-all space-y-1.5",
                        selected
                          ? "border-primary bg-primary/10 ring-1 ring-primary"
                          : "border-border bg-card hover:bg-muted/40"
                      )}
                    >
                      <div className="flex items-center gap-1">
                        {(preset.palette || []).map((hex, i) => (
                          <span
                            key={`${preset.id}-${i}`}
                            className="w-3.5 h-3.5 rounded-full border border-white/25"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="text-xs font-semibold leading-tight text-foreground">{preset.name}</div>
                      <div className="text-[10px] font-mono text-muted-foreground truncate">
                        {preset.checkpoint.replace(".safetensors", "")}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Project Title
              </label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="text-sm" disabled={busy} />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Aspect Ratio
              </label>
              <select
                value={aspect}
                onChange={(e) => setAspect(e.target.value)}
                disabled={busy}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                <option value="9:16">9:16 Reels / Shorts</option>
                <option value="16:9">16:9 YouTube / Cinema</option>
                <option value="1:1">1:1 Square Feed</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Shots
              </label>
              <Input
                type="number"
                min={3}
                max={8}
                value={shotCount}
                onChange={(e) => setShotCount(e.target.value)}
                disabled={busy}
                className="text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Neural Voiceover Cast
              </label>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                disabled={busy}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                {voicePresets.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Caption Typography Style
              </label>
              <select
                value={captionStyle}
                onChange={(e) => setCaptionStyle(e.target.value)}
                disabled={busy}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                {captionStyles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            disabled={busy}
            className="min-h-[96px] text-sm"
            placeholder="Write or paste your narration script..."
          />

          <Button onClick={handleDraftProject} disabled={busy} className="w-full gap-1.5">
            {drafting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            Direct Interactive {shotCount}-Shot Storyboard (MD-01 Director)
          </Button>
        </CardContent>
      </Card>

      {/* LIVE SSE PROGRESS BAR */}
      {progress.message && (
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground flex items-center gap-2">
                {progress.active && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
                {progress.message}
              </span>
              <span className="font-mono text-primary font-semibold">{progress.percent}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, progress.percent))}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2 & 3: INTERACTIVE SHOT-BY-SHOT FILMSTRIP TIMELINE + MASTER ASSEMBLY */}
      {activeProject && (
        <Card className="border-stack-border/40">
          <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">{activeProject.title}</CardTitle>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {activeProject.aspect}
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px] bg-stage-bg text-stage-fg">
                  {activeProject.look_id}
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {activeProject.caption_style}
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Edit any shot prompt, reroll a single frame, upload your own photo, or animate hero shots via Wan 2.2 — then assemble in ~5s with sidechain-ducked ACE-Step music &amp; cut-synced SFX.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={saveShotEdits}>
                Save Edits
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => handleRenderAll(false)}
                className="gap-1.5"
              >
                {batchRendering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Render All Shots {comfyOnline ? "(RTX GPU)" : "(Offline SVG)"}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => handleAssemble(false)}
                className="gap-1.5 bg-stage-border text-white hover:bg-stage-border/90"
              >
                {assembling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
                Assemble Master MP4
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* v2.9.0 - v4.5.0 Broadcast Compositor Strip: Cinema Transitions, Soundtrack, Digital Twin PiP & RTX Wan 2.2 Motion */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-muted-foreground">Shot Transition (xfade)</label>
                <select
                  value={transition}
                  onChange={(e) => setTransition(e.target.value)}
                  disabled={busy}
                  className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs"
                >
                  {(capabilities?.video_transitions || DEFAULT_TRANSITIONS).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-muted-foreground">Soundtrack Engine</label>
                <select
                  value={musicSource}
                  onChange={(e) => setMusicSource(e.target.value)}
                  disabled={busy}
                  className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs"
                >
                  <option value="ace-step">ACE-Step 1.5 AI Score (GPU)</option>
                  <option value="band-shuffle">Fraymus-Band: Shuffle Groove</option>
                  <option value="band-laid-back">Fraymus-Band: Laid-Back Neo-Soul</option>
                  <option value="band-on-top">Fraymus-Band: Driving Pulse</option>
                  <option value="none">Voice + Foley SFX Only</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-muted-foreground">Avatar Host PiP Overlay</label>
                <select
                  value={avatarPip}
                  onChange={(e) => setAvatarPip(e.target.value)}
                  disabled={busy}
                  className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs"
                >
                  <option value="off">Off (Full Cinema Frame)</option>
                  <option value="bottom-right">Lip-Synced Host · Bottom-Right</option>
                  <option value="bottom-left">Lip-Synced Host · Bottom-Left</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-muted-foreground">PiP Host / Real-Face Twin</label>
                <select
                  value={avatarRig}
                  onChange={(e) => setAvatarRig(e.target.value)}
                  disabled={busy || avatarPip === "off"}
                  className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs"
                >
                  {twins.map((tw) => (
                    <option key={tw.id} value={`twin:${tw.id}`}>
                      {tw.neural_loop_url && tw.neural_idle_url ? "⚡⚡ " : tw.neural_loop_url ? "⚡ " : ""}Twin: {tw.name}
                    </option>
                  ))}
                  <option value="cyber-host">EyeOverthink Cyber-Host</option>
                  <option value="holo-oracle">Chandra Holo-Oracle</option>
                  <option value="pixel-retro">LooseScrew Retro-8</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-muted-foreground">PiP Motion Engine (v4.6)</label>
                <select
                  value={avatarMotion}
                  onChange={(e) => setAvatarMotion(e.target.value)}
                  disabled={busy || avatarPip === "off" || !String(avatarRig || "").startsWith("twin:")}
                  className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs"
                >
                  <option value="wan22-reactive">Speech-Reactive Dual-State RTX (Talking + Idle + Halo)</option>
                  <option value="wan22-neural">RTX Wan 2.2 Neural AI Video (Continuous)</option>
                  <option value="jaw-warp">30fps Syllable Lip-Sync Jaw-Warp (Instant)</option>
                </select>
              </div>
            </div>

            {/* Inline Master MP4 Player when assembled */}
            {activeProject.video_url && (
              <div className="rounded-xl border border-stack-border/45 bg-secondary/30 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <Play className="w-4 h-4 text-primary" />
                    Broadcast Master Ready
                    {activeProject.meta?.ebur128?.integrated_lufs != null && (
                      <Badge variant="outline" className="font-mono text-[10px] bg-stack-bg text-stack-fg">
                        {activeProject.meta.ebur128.integrated_lufs} LUFS (Sidechain + SFX)
                      </Badge>
                    )}
                    {activeProject.meta?.width && (
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {activeProject.meta.width}×{activeProject.meta.height} @ 30fps
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {activeProject.music_url && (
                      <a
                        href={activeProject.music_url}
                        download
                        className="text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        Music MP3 ↓
                      </a>
                    )}
                    <a
                      href={activeProject.video_url}
                      download
                      className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:opacity-90"
                    >
                      <Download className="w-3.5 h-3.5" /> Download MP4
                    </a>
                  </div>
                </div>
                <video
                  key={activeProject.video_url}
                  src={activeProject.video_url}
                  controls
                  className="mx-auto max-h-[440px] rounded-lg bg-black shadow-md"
                />
              </div>
            )}

            {/* Interactive Shot-by-Shot Filmstrip */}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {(activeProject.shots || []).map((shot) => {
                const isRerolling = busyShot === `${shot.index}-img`;
                const isAnimating = busyShot === `${shot.index}-wan`;
                return (
                  <Card key={shot.index} className="overflow-hidden border-border flex flex-col">
                    <div
                      className={cn(
                        "relative w-full bg-slate-950 flex items-center justify-center overflow-hidden",
                        activeProject.aspect === "16:9"
                          ? "aspect-video"
                          : activeProject.aspect === "1:1"
                          ? "aspect-square max-h-64"
                          : "aspect-[9/16] max-h-72"
                      )}
                    >
                      {shot.clip_url ? (
                        <video
                          src={shot.clip_url}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : shot.image_url ? (
                        <img
                          src={shot.image_url}
                          alt={`Shot ${shot.index}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-4 space-y-1 text-slate-400">
                          <Film className="w-6 h-6 mx-auto opacity-60" />
                          <p className="text-[11px] font-mono">SHOT 0{shot.index} · NOT RENDERED</p>
                        </div>
                      )}
                      <Badge
                        variant="outline"
                        className="absolute top-2 left-2 text-[10px] font-mono bg-black/75 text-white border-white/20"
                      >
                        SHOT 0{shot.index} {shot.clip_url ? "· WAN 2.2 AI" : ""}
                      </Badge>
                      {shot.provider && (
                        <Badge
                          variant="outline"
                          className="absolute bottom-2 right-2 text-[9px] font-mono bg-black/75 text-white border-white/20"
                        >
                          {shot.provider.replace(".safetensors", "")}
                        </Badge>
                      )}
                    </div>

                    <CardContent className="p-3 space-y-2 flex-1 flex flex-col justify-between text-xs">
                      <div className="space-y-2">
                        {shot.narration && (
                          <p className="text-[11px] italic text-muted-foreground leading-snug">
                            &ldquo;{shot.narration}&rdquo;
                          </p>
                        )}
                        <Textarea
                          value={shot.image_prompt}
                          onChange={(e) => updateShotLocal(shot.index, { image_prompt: e.target.value })}
                          className="min-h-[64px] text-[11px] leading-snug"
                          disabled={busy}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <select
                            value={shot.motion || "push-in"}
                            onChange={(e) => updateShotLocal(shot.index, { motion: e.target.value })}
                            disabled={busy}
                            className="h-7 rounded border border-input bg-card px-2 text-[11px] font-mono"
                          >
                            {CAMERA_MOTIONS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-primary hover:underline">
                            <Upload className="w-3 h-3" />
                            Swap Photo
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={busy}
                              onChange={(e) => handleShotUpload(shot, e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => handleShotRender(shot, { animateWan22: false })}
                          className="h-7 text-[11px] gap-1 px-1.5"
                        >
                          {isRerolling ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          Reroll
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy || !shot.image_url}
                          onClick={() => setPhotoCraftShot(shot)}
                          className="h-7 text-[11px] gap-1 px-1.5"
                          title="Grade, crop, or unsharp-mask this frame in-browser with PhotoCraft"
                        >
                          <Sliders className="w-3 h-3" />
                          PhotoCraft
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={busy || !hasWan22}
                          onClick={() => handleShotRender(shot, { animateWan22: true })}
                          className="h-7 text-[11px] gap-1 px-1.5"
                          title={hasWan22 ? "Animate this shot with Wan 2.2 TI2V 5B" : "Requires local ComfyUI Wan 2.2"}
                        >
                          {isAnimating ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          Wan 2.2
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* PERSISTENT STUDIO PRODUCTIONS GALLERY */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Studio Productions Gallery</h2>
          <Badge variant="outline" className="text-[10px] font-mono">
            {projects.length} projects
          </Badge>
        </div>

        {loadingProjects ? (
          <div className="flex justify-center py-8 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : projects.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center text-xs text-muted-foreground">
              No saved Studio Projects yet. Direct a storyboard above to start your local film library.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((proj) => (
              <Card
                key={proj.id}
                className={cn(
                  "border-border overflow-hidden",
                  activeProject?.id === proj.id && "ring-1 ring-primary border-primary"
                )}
              >
                <CardContent className="p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-semibold text-foreground truncate">{proj.title}</div>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {proj.aspect}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {proj.look_id}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-mono",
                            proj.video_url ? "bg-stack-bg text-stack-fg" : ""
                          )}
                        >
                          {proj.status}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDeleteProject(proj)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  {proj.video_url ? (
                    <video src={proj.video_url} controls className="w-full max-h-44 rounded bg-black" />
                  ) : proj.shots?.[0]?.image_url ? (
                    <img
                      src={proj.shots[0].image_url}
                      alt={proj.title}
                      className="w-full h-36 object-cover rounded"
                    />
                  ) : null}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px]"
                      onClick={() => setActiveProject(proj)}
                    >
                      Open in Editor
                    </Button>
                    {proj.video_url && (
                      <a
                        href={proj.video_url}
                        download
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      >
                        <Download className="w-3 h-3" /> MP4
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {photoCraftShot && activeProject && (
        <PhotoCraftModal
          src={photoCraftShot.image_url}
          title={`Shot 0${photoCraftShot.index} · ${activeProject.title}`}
          onClose={() => setPhotoCraftShot(null)}
          onApply={async (dataUrl) => {
            const res = await api.uploadStudioShotImage(activeProject.id, photoCraftShot.index, dataUrl);
            syncProjectInList(res.project);
          }}
        />
      )}
    </div>
  );
}

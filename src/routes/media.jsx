import { Suspense, lazy, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Box,
  Calendar,
  Camera,
  CheckCircle2,
  Clapperboard,
  Columns2,
  Cpu,
  Cuboid,
  Disc3,
  Film,
  Flame,
  Gamepad2,
  GitBranch,
  Globe,
  Layers,
  Loader2,
  Music2,
  Package,
  Play,
  Radio,
  Rocket,
  ScanSearch,
  Scissors,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Tv,
  Volume2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { skillsForDomain } from "@/lib/skills";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MediaAssetCard from "@/components/media/MediaAssetCard";
import CompareSlider from "@/components/media/CompareSlider";
const ProVideoStudio = lazy(() => import("@/components/media/ProVideoStudio"));
const ForgeArenaAndDnaPanel = lazy(() => import("@/components/media/ForgeArenaAndDnaPanel"));
const HypitReaShapedPanel = lazy(() => import("@/components/media/HypitReaShapedPanel"));
const BroadcastBandGlyphPanel = lazy(() => import("@/components/media/BroadcastBandGlyphPanel"));
const BlenderPrevizPanel = lazy(() => import("@/components/media/BlenderPrevizPanel"));
const WorldBiblePanel = lazy(() => import("@/components/media/WorldBiblePanel"));
const CinemaSequencerPanel = lazy(() => import("@/components/media/CinemaSequencerPanel"));
const BlenderByPartsPanel = lazy(() => import("@/components/media/BlenderByPartsPanel"));
const ShowrunnerStudioPanel = lazy(() => import("@/components/media/ShowrunnerStudioPanel"));
const SocialCoveragePanel = lazy(() => import("@/components/media/SocialCoveragePanel"));
const AutonomousFilmAgentPanel = lazy(() => import("@/components/media/AutonomousFilmAgentPanel"));
const AudioMasteringPanel = lazy(() => import("@/components/media/AudioMasteringPanel"));
const VirtualSwitcherPanel = lazy(() => import("@/components/media/VirtualSwitcherPanel"));
const GlobalDubbingPanel = lazy(() => import("@/components/media/GlobalDubbingPanel"));
const ViralClipExtractorPanel = lazy(() => import("@/components/media/ViralClipExtractorPanel"));
const PixelExplainerPanel = lazy(() => import("@/components/media/PixelExplainerPanel"));
const ChannelBatchPanel = lazy(() => import("@/components/media/ChannelBatchPanel"));
const SplitScreenReactionPanel = lazy(() => import("@/components/media/SplitScreenReactionPanel"));
const ThumbnailCtrLabPanel = lazy(() => import("@/components/media/ThumbnailCtrLabPanel"));
const InfluencerRealismPanel = lazy(() => import("@/components/media/InfluencerRealismPanel"));
const AvatarCloneDirectorPanel = lazy(() => import("@/components/media/AvatarCloneDirectorPanel"));
const MusicVideoDirectorPanel = lazy(() => import("@/components/media/MusicVideoDirectorPanel"));
const AdMultiplierPanel = lazy(() => import("@/components/media/AdMultiplierPanel"));
const TrailerArchitectPanel = lazy(() => import("@/components/media/TrailerArchitectPanel"));
const CartoonSkillBiblePanel = lazy(() => import("@/components/media/CartoonSkillBiblePanel"));
const NleTimelineStitcherPanel = lazy(() => import("@/components/media/NleTimelineStitcherPanel"));
const LaunchEmpirePanel = lazy(() => import("@/components/media/LaunchEmpirePanel"));
const DistributionCommandPanel = lazy(() => import("@/components/media/DistributionCommandPanel"));
const BackupSyncPanel = lazy(() => import("@/components/media/BackupSyncPanel"));
const RenderQueueDiagnosticsPanel = lazy(() => import("@/components/media/RenderQueueDiagnosticsPanel"));
const SvaSecurityHubPanel = lazy(() => import("@/components/media/SvaSecurityHubPanel"));
const CreativeForgeExpansionPanel = lazy(() => import("@/components/media/CreativeForgeExpansionPanel"));
const AgencyFactoryHubPanel = lazy(() => import("@/components/media/AgencyFactoryHubPanel"));
const IntelligenceLoopPanel = lazy(() => import("@/components/media/IntelligenceLoopPanel"));
const CreatorVaultImporterPanel = lazy(() => import("@/components/media/CreatorVaultImporterPanel"));
const ApexCockpitPanel = lazy(() => import("@/components/media/ApexCockpitPanel"));
import { cn } from "@/lib/utils";

const ASPECTS = [
  { id: "16:9", label: "16:9 Film" },
  { id: "9:16", label: "9:16 Vertical" },
  { id: "1:1", label: "1:1 Square" },
];

const MEDIA_SKILLS = skillsForDomain("media");

const STUDIO_WORKSPACES = [
  {
    id: "cockpit",
    label: "Bay 1 · Cockpit & Creator",
    tabs: ["apex-cockpit", "creator-vault", "launch-empire", "nle-stitcher", "render-queue", "backup-sync", "distribution-command"],
  },
  {
    id: "avatars",
    label: "Bay 2 · Avatars & Voice",
    tabs: ["clone-director", "realism-lab", "global-dubbing", "reaction-studio", "broadcast"],
  },
  {
    id: "shorts",
    label: "Bay 3 · Shorts & Merch",
    tabs: ["creative-forge", "viral-clips", "ctr-lab", "pixel-explainer", "channel-batch", "shorts", "distribution"],
  },
  {
    id: "cinema",
    label: "Bay 4 · Cinema & 3D",
    tabs: ["cartoon-bible", "trailer-architect", "ad-multiplier", "music-video", "director-agent", "audio-master", "virtual-switcher", "studio", "cinema", "showrunner", "worldbible", "blender", "parts3d", "hyperframes", "hypit", "dag", "cantor", "forge", "kits"],
  },
  {
    id: "security-ai",
    label: "Bay 5 · Security & AI",
    tabs: ["intelligence-loop", "agency-factory", "security-hub"],
  },
  { id: "all", label: "All Studios (41)", tabs: null },
];

const SAMPLE_SHORT_SCRIPT =
  "Stop paying rent to cloud apps for your own creative brain. Right now, your prompts, storyboards, and audio cuts are scattered across five subscriptions that lock your work behind API bills. With FRAYMUS Media Studio, you run a free-first image cascade, lock your cast and warm lighting across every frame, and verify every cut mathematically before you spend a dime. You keep the SQLite database, you keep the Ed25519 receipts, and you ship frame-accurate shorts straight from your own machine.";

export default function MediaForgePage() {
  const [activeTab, setActiveTab] = useState("apex-cockpit");
  const [workspaceFilter, setWorkspaceFilter] = useState("cockpit");
  const [tabQuery, setTabQuery] = useState("");
  const [incomingBrief, setIncomingBrief] = useState(null);
  const [handoffAsset, setHandoffAsset] = useState(null);
  const [assets, setAssets] = useState([]);
  const [capabilities, setCapabilities] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab 1: Hero Media Kits
  const [brief, setBrief] = useState("");
  const [skillId, setSkillId] = useState(MEDIA_SKILLS[0].id);
  const [aspect, setAspect] = useState("16:9");
  const [liveCascade, setLiveCascade] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Tab 2: Visual DAG & REA
  const [dagPrompt, setDagPrompt] = useState(
    "Matte-black autonomous espresso studio on warm walnut counter, golden rim light"
  );
  const [dagRunning, setDagRunning] = useState(false);
  const [dagResult, setDagResult] = useState(null);
  const [checkerboard, setCheckerboard] = useState(true);
  const [reaGoal, setReaGoal] = useState("Preserve warm key light and isolate subject for product overlay");
  const [reaLoading, setReaLoading] = useState(false);
  const [reaOutput, setReaOutput] = useState(null);

  // Tab 3: Story Shorts Factory
  const [shortTitle, setShortTitle] = useState("Own Your Creative Studio");
  const [shortScript, setShortScript] = useState(SAMPLE_SHORT_SCRIPT);
  const [shortShots, setShortShots] = useState(6);
  const [shortVoice, setShortVoice] = useState("en-US-AndrewMultilingualNeural");
  const [shortMotionMode, setShortMotionMode] = useState("kenburns");
  const [queueShortApproval, setQueueShortApproval] = useState(false);
  const [shortLoading, setShortLoading] = useState(false);
  const [shortResult, setShortResult] = useState(null);

  // Tab 4: HyperFrames Video
  const [hfTitle, setHfTitle] = useState("FRAYMUS v2.3 Studio Launch");
  const [hfSubtitle, setHfSubtitle] = useState("Free-first visual DAG, 18-rule Story Shorts & Ed25519 receipts");
  const [hfPreset, setHfPreset] = useState("landscape");
  const [hfFormat, setHfFormat] = useState("mp4");
  const [hfLoading, setHfLoading] = useState(false);
  const [hfResult, setHfResult] = useState(null);

  // Tab 5: Cantor Stems
  const [cantorBrief, setCantorBrief] = useState(
    "Warm cinematic electronic launch theme with intimate alto vocal hook and crisp tactile percussion"
  );
  const [cantorBpm, setCantorBpm] = useState(112);
  const [cantorKey, setCantorKey] = useState("D minor");
  const [cantorLoading, setCantorLoading] = useState(false);
  const [cantorResult, setCantorResult] = useState(null);

  // Local RTX GPU Real Render State (ComfyUI SDXL + Wan 2.2 TI2V + ACE-Step 1.5 + 30fps CDP)
  const [gpuRendering, setGpuRendering] = useState("");
  const [gpuShortVideoUrl, setGpuShortVideoUrl] = useState("");
  const [gpuHfVideoUrl, setGpuHfVideoUrl] = useState("");
  const [gpuWanVideoUrl, setGpuWanVideoUrl] = useState("");
  const [gpuMusicUrl, setGpuMusicUrl] = useState("");

  useEffect(() => {
    const pending = window.sessionStorage.getItem("fraymus_pending_tab");
    if (pending) {
      window.sessionStorage.removeItem("fraymus_pending_tab");
      setActiveTab(pending);
      const bay = STUDIO_WORKSPACES.find((w) => w.tabs?.includes(pending));
      setWorkspaceFilter(bay ? bay.id : "all");
    }
    function onJump(e) {
      const targetTab = e?.detail?.tab;
      if (!targetTab) return;
      setActiveTab(targetTab);
      const bay = STUDIO_WORKSPACES.find((w) => w.tabs?.includes(targetTab));
      setWorkspaceFilter(bay ? bay.id : "all");
    }
    window.addEventListener("fraymus:navigate-studio", onJump);
    return () => window.removeEventListener("fraymus:navigate-studio", onJump);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.listMedia(), api.getMediaCapabilities(), api.listMediaJobs({ limit: 20 })])
      .then(([mRes, cRes, jRes]) => {
        if (!active) return;
        setAssets(mRes.items || []);
        setCapabilities(cRes);
        setJobs(jRes.items || []);
      })
      .catch((err) => toast.error(err?.message || "Could not load Media Studio"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedSkill = MEDIA_SKILLS.find((s) => s.id === skillId) || MEDIA_SKILLS[0];
  const pendingApprovalCount = jobs.filter((j) => j.approval_status === "pending_approval").length;

  async function handleGenerateKit() {
    if (brief.trim().length < 8) {
      toast.error("Describe the media piece first (at least 8 characters)");
      return;
    }
    setGenerating(true);
    try {
      const res = await api.generateMedia({
        brief: brief.trim(),
        skill_id: skillId,
        aspect_ratio: aspect,
        live_cascade: liveCascade,
      });
      setAssets((prev) => [res.asset, ...prev]);
      setBrief("");
      toast.success(`Rendered via ${res.blueprint?.render_meta?.provider || "free-first cascade"}`);
    } catch (err) {
      toast.error(err?.message || "Media generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function handleDeleteKit(asset) {
    await api.deleteMedia(asset.id);
    setAssets((prev) => prev.filter((a) => a.id !== asset.id));
    toast.success("Deleted media asset");
  }

  async function handleRunDag() {
    if (dagPrompt.trim().length < 4) {
      toast.error("Enter a visual prompt for the DAG");
      return;
    }
    setDagRunning(true);
    try {
      const res = await api.runVisualDag({ prompt: dagPrompt.trim(), aspect: "16:9" });
      setDagResult(res.result);
      setJobs((prev) => [res.job, ...prev]);
      toast.success(`Lumen completed ${res.result.order.length}-node Visual DAG in ${res.result.duration_ms}ms`);
    } catch (err) {
      toast.error(err?.message || "Visual DAG failed");
    } finally {
      setDagRunning(false);
    }
  }

  async function handleAnalyzeRea() {
    setReaLoading(true);
    try {
      const res = await api.analyzeGraphREA({
        goal: reaGoal.trim(),
        graph: capabilities?.default_graph,
      });
      setReaOutput(res);
      toast.success("REA analyzed workflow graph");
    } catch (err) {
      toast.error(err?.message || "REA analysis failed");
    } finally {
      setReaLoading(false);
    }
  }

  async function handlePlanShort() {
    if (shortScript.trim().length < 20) {
      toast.error("Enter at least 20 characters of narration script");
      return;
    }
    setShortLoading(true);
    try {
      const res = await api.planStoryShort({
        title: shortTitle.trim() || "FRAYMUS Story Short",
        script: shortScript.trim(),
        aspect: "9:16",
        target_shots: Number(shortShots) || 6,
        queue_render_approval: queueShortApproval,
      });
      setShortResult(res.result);
      setJobs((prev) => [res.job, ...prev]);
      toast.success(
        queueShortApproval
          ? "Story Short planned & queued for /approve render gate"
          : `Planned ${res.result.plan.shots.length} shots (100% word-exact)`
      );
    } catch (err) {
      toast.error(err?.message || "Story Shorts planner failed");
    } finally {
      setShortLoading(false);
    }
  }

  async function handleComposeHyperFrames() {
    if (hfTitle.trim().length < 2) {
      toast.error("Enter a composition title");
      return;
    }
    setHfLoading(true);
    try {
      const res = await api.composeHyperFrames({
        title: hfTitle.trim(),
        subtitle: hfSubtitle.trim(),
        preset: hfPreset,
        format: hfFormat,
        fps: 30,
        quality: "looks",
        duration_sec: 12,
      });
      setHfResult(res.result);
      setJobs((prev) => [res.job, ...prev]);
      toast.success("HyperFrames HTML composed & queued in /approve (risk: approval)");
    } catch (err) {
      toast.error(err?.message || "HyperFrames composition failed");
    } finally {
      setHfLoading(false);
    }
  }

  async function handleArrangeCantor() {
    if (cantorBrief.trim().length < 6) {
      toast.error("Describe the musical brief first");
      return;
    }
    setCantorLoading(true);
    try {
      const res = await api.arrangeCantorStems({
        brief: cantorBrief.trim(),
        tempo_bpm: Number(cantorBpm) || 112,
        musical_key: cantorKey.trim() || "D minor",
      });
      setCantorResult(res.result);
      setJobs((prev) => [res.job, ...prev]);
      toast.success(`Cantor arranged ${res.result.sections.length} sections (${res.result.voices.length} stems)`);
    } catch (err) {
      toast.error(err?.message || "Cantor arrangement failed");
    } finally {
      setCantorLoading(false);
    }
  }

  async function handleProduceGpuShort() {
    setGpuRendering("short");
    try {
      const res = await api.produceGpuShort({
        title: shortTitle.trim() || "FRAYMUS Story Short",
        script: shortScript.trim(),
        voice: shortVoice,
        motion_mode: shortMotionMode,
      });
      setGpuShortVideoUrl(res.video_url);
      toast.success(
        `Rendered real GPU Story Short MP4 (${shortMotionMode}, ${res.result?.wanAnimatedShots?.length || 0} Wan2.2 AI clips)`
      );
    } catch (err) {
      toast.error(err?.message || "GPU Story Short render failed");
    } finally {
      setGpuRendering("");
    }
  }

  async function handleProduceWan22() {
    setGpuRendering("wan22");
    try {
      const res = await api.produceWan22Cinema({
        voiceover_text: hfSubtitle.trim() || "FRAYMUS running natively on your RTX GPU with Wan 2.2 AI video.",
      });
      setGpuWanVideoUrl(res.video_url);
      toast.success("Rendered real Wan 2.2 TI2V 5B AI Cinema MP4!");
    } catch (err) {
      toast.error(err?.message || "Wan 2.2 AI Cinema render failed");
    } finally {
      setGpuRendering("");
    }
  }

  async function handleProduceHf30fps() {
    setGpuRendering("hf30");
    try {
      const res = await api.produceHyperFrames30fps({
        title: hfTitle.trim() || "FRAYMUS STUDIO",
        voiceover_text: hfSubtitle.trim() || undefined,
      });
      setGpuHfVideoUrl(res.video_url);
      toast.success("Rendered real 30fps CDP HyperFrames MP4!");
    } catch (err) {
      toast.error(err?.message || "HyperFrames 30fps render failed");
    } finally {
      setGpuRendering("");
    }
  }

  async function handleProduceAceStepMusic() {
    setGpuRendering("music");
    try {
      const res = await api.produceAceStepMusic({
        tags: cantorBrief.trim(),
        bpm: Number(cantorBpm) || 112,
        keyscale: cantorKey.trim() || "D minor",
        duration: 20,
      });
      setGpuMusicUrl(res.audio_url);
      toast.success("ACE-Step 1.5 Turbo generated original stereo MP3 on local GPU!");
    } catch (err) {
      toast.error(err?.message || "ACE-Step music generation failed");
    } finally {
      setGpuRendering("");
    }
  }

  return (
    <div className="space-y-5 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Film className="w-5 h-5 text-primary" />
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              Media &amp; Design Studio
            </h1>
            <Badge variant="outline" className="text-[10px] font-mono bg-stack-bg text-stack-fg border-stack-border/30">
              Grand Touring · v8.3
            </Badge>
            {capabilities?.blender?.installed && (
              <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40">
                {capabilities.blender.version} Live
              </Badge>
            )}
            {capabilities?.comfy_gpu?.online && (
              <Badge variant="outline" className="text-[10px] font-mono bg-stage-bg text-stage-fg border-stage-border/40">
                RTX ComfyUI Live
                {capabilities.comfy_gpu.hasSdxl ? " · SDXL" : ""}
                {capabilities.comfy_gpu.hasWan22 ? " · Wan2.2" : ""}
                {capabilities.comfy_gpu.hasAceStep ? " · ACE-Step" : ""}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
            Powered by the 5 studio agents (<strong>Director</strong>, <strong>Lumen</strong>,{" "}
            <strong>Video Director</strong>, <strong>Cantor</strong>, <strong>REA</strong>): free-first
            image generation, 5-node Visual DAG + CompareSlider, 18-rule Story Shorts Factory, and
            approval-gated HyperFrames HTML video.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <Link to="/fleet" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Cpu className="w-3.5 h-3.5" /> View MD-01..MD-05 Agents
            </Link>
            <Link to="/skills" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Layers className="w-3.5 h-3.5" /> Browse Media Skills
            </Link>
            {pendingApprovalCount > 0 && (
              <Link
                to="/approve"
                className="inline-flex items-center gap-1 rounded-full bg-review-bg px-2.5 py-0.5 text-xs font-medium text-review-fg border border-review-border/35 hover:opacity-90"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> {pendingApprovalCount} render awaiting /approve
              </Link>
            )}
          </div>
        </div>
      </header>

      {handoffAsset && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Badge variant="secondary" className="font-mono text-[10px]">HANDOFF</Badge>
            <span className="font-semibold truncate">{handoffAsset.title || "Master Render"}</span>
            {handoffAsset.videoUrl && (
              <code className="font-mono text-[11px] text-muted-foreground truncate max-w-md">{handoffAsset.videoUrl}</code>
            )}
          </div>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setHandoffAsset(null)}>
            Dismiss
          </Button>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        {/* v6.2.0 Grouped 5-Workspace Studio Dock + Instant Tab Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card/80 p-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {STUDIO_WORKSPACES.map((ws) => (
              <button
                key={ws.id}
                type="button"
                onClick={() => setWorkspaceFilter(ws.id)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-colors border",
                  workspaceFilter === ws.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted/40 text-muted-foreground border-transparent hover:border-border hover:text-foreground"
                )}
              >
                {ws.label}
              </button>
            ))}
          </div>
          <div className="w-full sm:w-56">
            <Input
              value={tabQuery}
              onChange={(e) => setTabQuery(e.target.value)}
              placeholder="Filter 41 studios or press Ctrl+K..."
              className="h-7 text-xs"
            />
          </div>
        </div>

        <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1">
          {[
            { value: "apex-cockpit", label: "Apex Cockpit · Full Coverage (v8.0)", icon: <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />, bold: true },
            { value: "creator-vault", label: "Creator Vault & Global Launch (v7.2)", icon: <Film className="w-3.5 h-3.5 text-rose-500" />, bold: true },
            { value: "intelligence-loop", label: "Think Loop, Model Pool & RAG (v7.0)", icon: <Cpu className="w-3.5 h-3.5 text-violet-500" />, bold: true },
            { value: "agency-factory", label: "Discovery, Agent Factory & ECS (v6.9)", icon: <Rocket className="w-3.5 h-3.5 text-sky-500" />, bold: true },
            { value: "creative-forge", label: "Thumb Forge, Merch & 2-Bit (v6.8)", icon: <Wand2 className="w-3.5 h-3.5 text-pink-500" />, bold: true },
            { value: "security-hub", label: "SVA v2.1 Security & Judge (v6.7)", icon: <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />, bold: true },
            { value: "render-queue", label: "Render Queue & Diagnostics (v6.6)", icon: <Cpu className="w-3.5 h-3.5 text-emerald-500" />, bold: true },
            { value: "backup-sync", label: "Backup, Restore & LAN Sync (v6.5)", icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />, bold: true },
            { value: "distribution-command", label: "Distribution & Hardware Ops (v6.4)", icon: <Share2 className="w-3.5 h-3.5 text-cyan-500" />, bold: true },
            { value: "launch-empire", label: "Launch Empire Autopilot (v6.3)", icon: <Rocket className="w-3.5 h-3.5 text-violet-500" />, bold: true },
            { value: "nle-stitcher", label: "Multi-Track NLE Stitcher (v6.2)", icon: <Layers className="w-3.5 h-3.5 text-cyan-500" />, bold: true },
            { value: "cartoon-bible", label: "5-Skill Show Bible (v6.0)", icon: <BookOpen className="w-3.5 h-3.5 text-violet-500" />, bold: true },
            { value: "trailer-architect", label: "Game Trailer Architect (v5.9)", icon: <Film className="w-3.5 h-3.5 text-amber-500" />, bold: true },
            { value: "ad-multiplier", label: "Ad Studio & Multiplier (v5.8)", icon: <Package className="w-3.5 h-3.5 text-emerald-500" />, bold: true },
            { value: "music-video", label: "AI Music Video Director (v5.7)", icon: <Disc3 className="w-3.5 h-3.5 text-rose-500" />, bold: true },
            { value: "clone-director", label: "Clone Timeline Director (v5.6)", icon: <Clapperboard className="w-3.5 h-3.5 text-indigo-500" />, bold: true },
            { value: "realism-lab", label: "UGC Realism & Voice Lock (v5.5)", icon: <Camera className="w-3.5 h-3.5 text-rose-500" />, bold: true },
            { value: "ctr-lab", label: "CTR Thumbnail A/B Lab (v5.4)", icon: <TrendingUp className="w-3.5 h-3.5 text-amber-500" />, bold: true },
            { value: "reaction-studio", label: "Split-Screen Reaction (v5.3)", icon: <Columns2 className="w-3.5 h-3.5 text-fuchsia-500" />, bold: true },
            { value: "channel-batch", label: "Channel Batch Autopilot (v5.2)", icon: <Calendar className="w-3.5 h-3.5 text-sky-500" />, bold: true },
            { value: "pixel-explainer", label: "8-Bit Retro Explainer (v5.1)", icon: <Gamepad2 className="w-3.5 h-3.5 text-lime-500" />, bold: true },
            { value: "viral-clips", label: "Viral Clips & Chapters (v5.0)", icon: <Scissors className="w-3.5 h-3.5 text-violet-500" />, bold: true },
            { value: "global-dubbing", label: "Global Dubbing & Twin Lip-Sync (v4.9)", icon: <Globe className="w-3.5 h-3.5 text-emerald-500" />, bold: true },
            { value: "virtual-switcher", label: "Live Virtual Switcher (v4.3)", icon: <Radio className="w-3.5 h-3.5 text-rose-500" />, bold: true },
            { value: "audio-master", label: "Audio Mastering & Foley (v4.2)", icon: <Volume2 className="w-3.5 h-3.5 text-cyan-500" />, bold: true },
            { value: "director-agent", label: "Autonomous Director & Premiere (v4.1)", icon: <Rocket className="w-3.5 h-3.5 text-amber-500" />, bold: true },
            { value: "studio", label: "Pro Video Studio", icon: <Film className="w-3.5 h-3.5" /> },
            { value: "forge", label: "FORGE Arena & DNA", icon: <Flame className="w-3.5 h-3.5" /> },
            { value: "hypit", label: "Hypit · Shaped · REA", icon: <ScanSearch className="w-3.5 h-3.5" /> },
            { value: "broadcast", label: "LooseScrew · Band · GlyphSmith", icon: <Radio className="w-3.5 h-3.5" /> },
            { value: "blender", label: "Blender 3D Previz & 10-Block", icon: <Box className="w-3.5 h-3.5" /> },
            { value: "worldbible", label: "Cast & World Bible", icon: <BookOpen className="w-3.5 h-3.5" /> },
            { value: "cinema", label: "Cinema Sequencer", icon: <Clapperboard className="w-3.5 h-3.5" /> },
            { value: "parts3d", label: "3D Parts → Three.js", icon: <Cuboid className="w-3.5 h-3.5" /> },
            { value: "showrunner", label: "Showrunner & VFX", icon: <Tv className="w-3.5 h-3.5" /> },
            { value: "distribution", label: "Coverage · B-Roll · Social", icon: <Share2 className="w-3.5 h-3.5" /> },
            { value: "kits", label: "Media Kits", icon: <Wand2 className="w-3.5 h-3.5" /> },
            { value: "dag", label: "Visual DAG & REA", icon: <GitBranch className="w-3.5 h-3.5" /> },
            { value: "shorts", label: "Story Shorts (18 Rules)", icon: <Clapperboard className="w-3.5 h-3.5" /> },
            { value: "hyperframes", label: "HyperFrames Video", icon: <Play className="w-3.5 h-3.5" /> },
            { value: "cantor", label: "Cantor & MCP Bridges", icon: <Music2 className="w-3.5 h-3.5" /> },
          ]
            .filter((t) => {
              const ws = STUDIO_WORKSPACES.find((w) => w.id === workspaceFilter);
              const inWs = !ws?.tabs || ws.tabs.includes(t.value) || t.value === activeTab;
              const q = tabQuery.trim().toLowerCase();
              const matchesQ = !q || t.label.toLowerCase().includes(q) || t.value.includes(q);
              return inWs && matchesQ;
            })
            .map((t) => (
              <TabsTrigger key={t.value} value={t.value} className={cn("text-xs gap-1.5", t.bold && "font-semibold")}>
                {t.icon} {t.label}
              </TabsTrigger>
            ))}
        </TabsList>

        <Suspense fallback={<div className="p-6 text-sm text-muted-foreground font-mono">Loading studio module…</div>}>
        {/* ================================================= TAB: AUTONOMOUS FILM DIRECTOR AGENT (v4.0.0) */}
        <TabsContent value="director-agent" className="space-y-5">
          <AutonomousFilmAgentPanel />
        </TabsContent>

        {/* ================================================= TAB: MULTI-TRACK BROADCAST AUDIO MASTERING & FOLEY (v4.2.0) */}
        <TabsContent value="audio-master" className="space-y-5">
          <AudioMasteringPanel />
        </TabsContent>

        {/* ================================================= TAB: MULTI-CAM VIRTUAL SET BROADCAST SWITCHER (v4.3.0) */}
        <TabsContent value="virtual-switcher" className="space-y-5">
          <VirtualSwitcherPanel />
        </TabsContent>

        {/* ================================================= TAB: 1-CLICK MULTI-LANGUAGE AUTO-DUBBING (v4.7.0) */}
        <TabsContent value="global-dubbing" className="space-y-5">
          <GlobalDubbingPanel handoffAsset={handoffAsset} onClearHandoff={() => setHandoffAsset(null)} />
        </TabsContent>

        {/* ================================================= TAB: 1-CLICK VIRAL CLIP EXTRACTOR & CHAPTERS (v5.0.0) */}
        <TabsContent value="viral-clips" className="space-y-5">
          <ViralClipExtractorPanel handoffAsset={handoffAsset} onClearHandoff={() => setHandoffAsset(null)} />
        </TabsContent>

        {/* ================================================= TAB: 8-BIT RETRO GAME EDUTAINMENT & LAST-FRAME CHAIN (v5.1.0) */}
        <TabsContent value="pixel-explainer" className="space-y-5">
          <PixelExplainerPanel />
        </TabsContent>

        {/* ================================================= TAB: FACELESS CHANNEL BATCH AUTOPILOT (v5.2.0) */}
        <TabsContent value="channel-batch" className="space-y-5">
          <ChannelBatchPanel />
        </TabsContent>

        {/* ================================================= TAB: SPLIT-SCREEN REACTION & TUTORIAL STUDIO (v5.3.0) */}
        <TabsContent value="reaction-studio" className="space-y-5">
          <SplitScreenReactionPanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN CTR THUMBNAIL A/B LAB (v5.4.0) */}
        <TabsContent value="ctr-lab" className="space-y-5">
          <ThumbnailCtrLabPanel handoffAsset={handoffAsset} onClearHandoff={() => setHandoffAsset(null)} />
        </TabsContent>

        {/* ================================================= TAB: AI INFLUENCER REALISM & VOICE LOCK (v5.5.0) */}
        <TabsContent value="realism-lab" className="space-y-5">
          <InfluencerRealismPanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN AVATAR CLONE TIMELINE DIRECTOR (v5.6.0) */}
        <TabsContent value="clone-director" className="space-y-5">
          <AvatarCloneDirectorPanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN AI MUSIC VIDEO DIRECTOR (v5.7.0) */}
        <TabsContent value="music-video" className="space-y-5">
          <MusicVideoDirectorPanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN AD STUDIO & MULTIPLIER (v5.8.0) */}
        <TabsContent value="ad-multiplier" className="space-y-5">
          <AdMultiplierPanel />
        </TabsContent>

        {/* ================================================= TAB: MUSIC-FIRST GAME TRAILER ARCHITECT (v5.9.0) */}
        <TabsContent value="trailer-architect" className="space-y-5">
          <TrailerArchitectPanel />
        </TabsContent>

        {/* ================================================= TAB: 5-SKILL MODULAR CARTOON SHOW BIBLE (v6.0.0) */}
        <TabsContent value="cartoon-bible" className="space-y-5">
          <CartoonSkillBiblePanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN MULTI-TRACK NLE STITCHER (v6.2.0) */}
        <TabsContent value="nle-stitcher" className="space-y-5">
          <NleTimelineStitcherPanel
            onNavigateTab={(tab, payload) => {
              if (payload) setHandoffAsset(payload);
              const bay = STUDIO_WORKSPACES.find((w) => w.tabs?.includes(tab));
              setWorkspaceFilter(bay ? bay.id : "all");
              setActiveTab(tab);
            }}
          />
        </TabsContent>

        {/* ================================================= TAB: 1-CLICK FULL LAUNCH EMPIRE AUTOPILOT (v6.3.0) */}
        <TabsContent value="launch-empire" className="space-y-5">
          <LaunchEmpirePanel />
        </TabsContent>

        {/* ================================================= TAB: DISTRIBUTION COMMAND & HARDWARE/VAULT OPS (v6.4.0) */}
        <TabsContent value="distribution-command" className="space-y-5">
          <DistributionCommandPanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN PORTABLE SNAPSHOTS, RESTORE & LAN SYNC (v6.5.0) */}
        <TabsContent value="backup-sync" className="space-y-5">
          <BackupSyncPanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN RENDER QUEUE & SELF-DIAGNOSTICS (v6.6.0) */}
        <TabsContent value="render-queue" className="space-y-5">
          <RenderQueueDiagnosticsPanel />
        </TabsContent>

        {/* ================================================= TAB: SVA v2.1 SECURITY HUB & EPISTEMIC JUDGE (v6.7.0) */}
        <TabsContent value="security-hub" className="space-y-5">
          <SvaSecurityHubPanel />
        </TabsContent>

        {/* ================================================= TAB: PRO THUMBNAIL FORGE, MERCH STENCIL & 2-BIT RECIPES (v6.8.0) */}
        <TabsContent value="creative-forge" className="space-y-5">
          <CreativeForgeExpansionPanel />
        </TabsContent>

        {/* ================================================= TAB: CLIENT DISCOVERY COPILOT, AGENT FACTORY & ECS HUB (v6.9.0) */}
        <TabsContent value="agency-factory" className="space-y-5">
          <AgencyFactoryHubPanel />
        </TabsContent>

        {/* ================================================= TAB: INTELLIGENCE LOOP, MODEL POOL & MERKLE VAULT (v7.0.0) */}
        <TabsContent value="intelligence-loop" className="space-y-5">
          <IntelligenceLoopPanel />
        </TabsContent>

        {/* ================================================= TAB: SOVEREIGN CREATOR VAULT IMPORTER & REAL BENCHMARK (v7.1.0) */}
        <TabsContent value="creator-vault" className="space-y-5">
          <CreatorVaultImporterPanel />
        </TabsContent>

        {/* ================================================= TAB: APEX COCKPIT · GRAND TOURING FULL COVERAGE (v8.0.0) */}
        <TabsContent value="apex-cockpit" className="space-y-5">
          <ApexCockpitPanel
            onNavigateTab={(tab) => {
              const bay = STUDIO_WORKSPACES.find((w) => w.tabs?.includes(tab));
              setWorkspaceFilter(bay ? bay.id : "all");
              setActiveTab(tab);
            }}
          />
        </TabsContent>

        {/* ================================================= TAB 0: PRO INTERACTIVE VIDEO STUDIO */}
        <TabsContent value="studio" className="space-y-5">
          <ProVideoStudio capabilities={capabilities} incomingBrief={incomingBrief} />
        </TabsContent>

        {/* ================================================= TAB: BLENDER 5.3 3D PREVIZ & 10-BLOCK DIRECTOR */}
        <TabsContent value="blender" className="space-y-5">
          <BlenderPrevizPanel capabilities={capabilities} />
        </TabsContent>

        {/* ================================================= TAB: CAST & WORLD REFERENCE BIBLE */}
        <TabsContent value="worldbible" className="space-y-5">
          <WorldBiblePanel capabilities={capabilities} />
        </TabsContent>

        {/* ================================================= TAB: CAST-LOCKED MULTI-SHOT CINEMA SEQUENCER (v3.5.0) */}
        <TabsContent value="cinema" className="space-y-5">
          <CinemaSequencerPanel />
        </TabsContent>

        {/* ================================================= TAB: BLENDER-BY-PARTS x THREE.JS SHOWCASE (v3.7.0) */}
        <TabsContent value="parts3d" className="space-y-5">
          <BlenderByPartsPanel />
        </TabsContent>

        {/* ================================================= TAB: SHOWRUNNER, STYLE DNA & GREEN-SCREEN AVATAR VFX (v3.8.0) */}
        <TabsContent value="showrunner" className="space-y-5">
          <ShowrunnerStudioPanel />
        </TabsContent>

        {/* ================================================= TAB: 4-ANGLE COVERAGE, PRODUCT B-ROLL & SOCIAL MULTI-EXPORT (v3.9.0) */}
        <TabsContent value="distribution" className="space-y-5">
          <SocialCoveragePanel />
        </TabsContent>

        {/* ================================================= TAB: FORGE PITCH ARENA & CREATOR DNA */}
        <TabsContent value="forge" className="space-y-5">
          <ForgeArenaAndDnaPanel
            onDirectPitch={(pitch) => {
              setIncomingBrief({
                title: pitch.title,
                script: pitch.narration_script,
                look_id: pitch.look_id,
                aspect: pitch.aspect,
                caption_style: pitch.caption_style,
                _ts: Date.now(),
              });
              setActiveTab("studio");
              toast.success(`Loaded "${pitch.title}" from FORGE Arena into Pro Video Studio!`);
            }}
          />
        </TabsContent>

        {/* ================================================= TAB: HYPIT · SHAPED PLAYER · REA */}
        <TabsContent value="hypit" className="space-y-5">
          <HypitReaShapedPanel
            capabilities={capabilities}
            onRemixInStudio={(briefPack) => {
              setIncomingBrief({ ...briefPack, _ts: Date.now() });
              setActiveTab("studio");
              toast.success(`Loaded Hypit remix "${briefPack.title}" into Pro Video Studio!`);
            }}
          />
        </TabsContent>

        {/* ================================================= TAB: LOOSESCREW · FRAYMUS-BAND · GLYPHSMITH */}
        <TabsContent value="broadcast" className="space-y-5">
          <BroadcastBandGlyphPanel capabilities={capabilities} />
        </TabsContent>
        </Suspense>

        {/* ================================================= TAB 1: MEDIA KITS */}
        <TabsContent value="kits" className="space-y-5">
          <Card className="border-engine-border/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-engine-border" />
                Director · Compose a Free-First Media Kit
              </CardTitle>
              <CardDescription className="text-xs">{selectedSkill.summary}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="A 30-second launch film for a matte-black espresso machine: cold open on steam, macro on the crema, close on the brand mark..."
                className="min-h-[84px] text-sm"
                disabled={generating}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Skill method pack
                  </label>
                  <select
                    value={skillId}
                    onChange={(e) => setSkillId(e.target.value)}
                    disabled={generating}
                    className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {MEDIA_SKILLS.map((skill) => (
                      <option key={skill.id} value={skill.id}>
                        {skill.name} — {skill.output}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Frame
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ASPECTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAspect(item.id)}
                        disabled={generating}
                        className={cn(
                          "rounded-md border px-2 py-2 text-[11px] font-medium transition-colors",
                          aspect === item.id
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={liveCascade}
                  onChange={(e) => setLiveCascade(e.target.checked)}
                  className="rounded border-input"
                />
                Try live free remote cascade first (<code className="font-mono">hfspace -&gt; pollinations</code>) before local SVG fallback
              </label>

              <Button onClick={handleGenerateKit} disabled={generating} className="w-full gap-1.5">
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Rendering frame &amp; blueprint...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate media kit
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Rendered kits</h2>
              <Badge variant="outline" className="text-[10px] font-mono">
                {assets.length} assets
              </Badge>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : assets.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="p-6 text-center space-y-1">
                  <Film className="w-6 h-6 mx-auto text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">No media kits yet</p>
                  <p className="text-xs text-muted-foreground">
                    Describe a piece above and the forge renders the frame plus its blueprint.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {assets.map((asset) => (
                  <MediaAssetCard key={asset.id} asset={asset} onDelete={handleDeleteKit} />
                ))}
              </div>
            )}
          </section>
        </TabsContent>

        {/* ================================================= TAB 2: VISUAL DAG & REA */}
        <TabsContent value="dag" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border-engine-border/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-primary" />
                  Lumen · 5-Node Free Visual DAG
                </CardTitle>
                <CardDescription className="text-xs">
                  Topological pipeline: <code className="font-mono">llama-brain → flux-schnell → remover-birefnet → upscaler-realesrgan → html-preview</code>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(capabilities?.default_graph?.nodes || []).map((node, i, arr) => (
                    <span key={node.id} className="inline-flex items-center gap-1">
                      <Badge variant="outline" className="text-[10px] font-mono bg-stage-bg text-stage-fg border-stage-border/30">
                        {node.type}
                      </Badge>
                      {i < arr.length - 1 && <span className="text-xs text-muted-foreground">→</span>}
                    </span>
                  ))}
                </div>
                <Textarea
                  value={dagPrompt}
                  onChange={(e) => setDagPrompt(e.target.value)}
                  className="min-h-[76px] text-sm"
                  placeholder="Describe the subject to expand, render, isolate onto alpha, and upscale 4x..."
                />
                <Button onClick={handleRunDag} disabled={dagRunning} className="w-full gap-1.5">
                  {dagRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Run 5-Node Enhance &amp; Cutout DAG
                </Button>
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-engine-border" />
                  REA · Realtime Editing Agent
                </CardTitle>
                <CardDescription className="text-xs">
                  Audits the nodular graph JSON and emits a free-registry patch &amp; prompt upgrade (system prompt as IP moat).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  value={reaGoal}
                  onChange={(e) => setReaGoal(e.target.value)}
                  placeholder="Optimization goal for REA..."
                  className="text-sm"
                />
                <Button variant="outline" onClick={handleAnalyzeRea} disabled={reaLoading} className="w-full gap-1.5">
                  {reaLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  Run REA Graph Audit
                </Button>
                {reaOutput && (
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="font-mono text-[10px]">{reaOutput.agent}</Badge>
                      <Badge variant="outline" className="font-mono text-[10px] bg-stack-bg text-stack-fg">
                        Next: {reaOutput.nextNodeType}
                      </Badge>
                    </div>
                    <p className="text-foreground leading-relaxed">{reaOutput.suggestion}</p>
                    <p className="text-muted-foreground leading-relaxed">
                      <strong>Prompt Upgrade:</strong> {reaOutput.promptImprovement}
                    </p>
                    <pre className="rounded bg-card p-2 text-[10px] font-mono overflow-x-auto border border-border">
                      {reaOutput.codePatch}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {dagResult && (
            <Card className="border-stack-border/40">
              <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">CompareSlider · Before vs Alpha Cutout &amp; 4x Upscale</CardTitle>
                  <CardDescription className="text-xs">
                    Drag handle left/right to verify foreground cutout &amp; 4x sharpening ({dagResult.duration_ms}ms · {dagResult.provider})
                  </CardDescription>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkerboard}
                    onChange={(e) => setCheckerboard(e.target.checked)}
                  />
                  Alpha checkerboard
                </label>
              </CardHeader>
              <CardContent className="space-y-3">
                <CompareSlider
                  beforeSrc={dagResult.before_url}
                  afterSrc={dagResult.after_url}
                  checkerboard={checkerboard}
                />
                <div className="grid gap-2 sm:grid-cols-5">
                  {dagResult.node_results.map((n) => (
                    <div key={n.id} className="rounded-md border border-border bg-card p-2 space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="font-semibold text-foreground">{n.type}</span>
                        <span className="text-stack-fg">{n.duration_ms}ms</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">{n.label}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ================================================= TAB 3: STORY SHORTS FACTORY */}
        <TabsContent value="shorts" className="space-y-4">
          <Card className="border-engine-border/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-primary" />
                8-Stage Offline Story Shorts Factory
              </CardTitle>
              <CardDescription className="text-xs">
                Zero-cost 18-rule Channel Rulebook + Cast Bible QA, 100% word-for-word shot splitting, quantitative warmth/variance QC, burned-in ASS captions, and procedural FFmpeg <code className="font-mono">lavfi</code> SFX.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Short Title</label>
                  <Input value={shortTitle} onChange={(e) => setShortTitle(e.target.value)} className="text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Shot Count</label>
                  <Input
                    type="number"
                    min={3}
                    max={10}
                    value={shortShots}
                    onChange={(e) => setShortShots(e.target.value)}
                    className="text-sm font-mono"
                  />
                </div>
              </div>
              <Textarea
                value={shortScript}
                onChange={(e) => setShortScript(e.target.value)}
                className="min-h-[110px] text-sm"
                placeholder="Paste your 35-50s narration script..."
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Neural Voiceover Cast
                  </label>
                  <select
                    value={shortVoice}
                    onChange={(e) => setShortVoice(e.target.value)}
                    className="w-full rounded-md border border-input bg-card px-3 py-2 text-xs text-foreground"
                  >
                    {(capabilities?.voice_presets || [
                      { id: "en-US-AndrewMultilingualNeural", label: "Andrew · Documentary Male (Warm)" },
                      { id: "en-US-AvaMultilingualNeural", label: "Ava · Editorial Female (Crisp)" },
                    ]).map((v) => (
                      <option key={v.id} value={v.id}>{v.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    GPU Motion Engine
                  </label>
                  <select
                    value={shortMotionMode}
                    onChange={(e) => setShortMotionMode(e.target.value)}
                    className="w-full rounded-md border border-input bg-card px-3 py-2 text-xs text-foreground"
                  >
                    {(capabilities?.motion_modes || [
                      { id: "kenburns", label: "Fast 30fps Ken Burns (SDXL)" },
                      { id: "hybrid-wan22", label: "Hybrid Wan 2.2 (Hero + Finale AI Motion)" },
                      { id: "full-wan22", label: "Full Multi-Shot Wan 2.2 TI2V 5B (100% AI Video)" },
                    ]).map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={queueShortApproval}
                  onChange={(e) => setQueueShortApproval(e.target.checked)}
                />
                Also queue full FFmpeg + VoiceStudio <code className="font-mono">shorts_make</code> render in <strong>/approve</strong>
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button onClick={handlePlanShort} disabled={shortLoading || Boolean(gpuRendering)} className="w-full gap-1.5">
                  {shortLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
                  Plan &amp; Verify (18 Rules · Zero Cost)
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleProduceGpuShort}
                  disabled={Boolean(gpuRendering) || !capabilities?.comfy_gpu?.hasSdxl}
                  className="w-full gap-1.5"
                >
                  {gpuRendering === "short" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                  Render Real GPU MP4 (SDXL + Neural VO + Karaoke)
                </Button>
              </div>
              {gpuShortVideoUrl && (
                <div className="rounded-lg border border-stack-border/40 bg-black p-3 space-y-2">
                  <video src={gpuShortVideoUrl} controls className="mx-auto max-h-[460px] rounded-md" />
                </div>
              )}
            </CardContent>
          </Card>

          {shortResult && (
            <div className="space-y-4">
              {/* QA Summary Strip */}
              <div className="grid gap-3 md:grid-cols-2">
                <Card className="border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Stage 1 · Script QA ({shortResult.script_qa.est_duration_sec}s)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-xs">
                    {shortResult.script_qa.checks.map((c) => (
                      <div key={c.rule} className="flex items-center justify-between gap-2">
                        <span>
                          <strong className="font-mono">[{c.rule}]</strong> {c.label}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-mono",
                            c.passed ? "bg-stack-bg text-stack-fg" : "bg-review-bg text-review-fg"
                          )}
                        >
                          {c.measured}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Stage 2 · Plan Integrity ({shortResult.rules_count} Rules Active)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-xs">
                    {shortResult.plan_qa.checks.map((c) => (
                      <div key={c.rule} className="flex items-center justify-between gap-2">
                        <span>
                          <strong className="font-mono">[{c.rule}]</strong> {c.label}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-mono",
                            c.passed ? "bg-stack-bg text-stack-fg" : "bg-review-bg text-review-fg"
                          )}
                        >
                          {c.measured}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* 9:16 Storyboard Grid with Quantitative QC */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shortResult.plan.shots.map((shot) => (
                  <Card key={shot.index} className="overflow-hidden border-border">
                    {shot.image_url && (
                      <div className="aspect-[9/16] max-h-64 w-full bg-black overflow-hidden">
                        <img
                          src={shot.image_url}
                          alt={`Shot ${shot.index}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <CardContent className="p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                        <span>SHOT 0{shot.index} · {shot.duration_sec}s (cut {shot.cut_sec}s)</span>
                        <Badge variant="outline" className="text-[10px] font-mono">{shot.motion}</Badge>
                      </div>
                      <p className="text-foreground leading-snug">&ldquo;{shot.narration}&rdquo;</p>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          SFX: {shot.sfx}
                        </Badge>
                        {shot.qc && (
                          <Badge variant="outline" className="text-[10px] font-mono bg-stack-bg text-stack-fg">
                            QC: stdev {shot.qc.channel_stdev} · R-B +{shot.qc.warmth_rb_delta}
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* ASS Captions + Hybrid GPU Swap Manifest */}
              <div className="grid gap-3 md:grid-cols-2">
                <Card className="border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center justify-between">
                      <span>Burned-In Lower-Third ASS Captions</span>
                      {shortResult.ass_url && (
                        <a href={shortResult.ass_url} download className="text-xs text-primary hover:underline font-normal">
                          Download .ass
                        </a>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="max-h-44 overflow-auto rounded-md bg-secondary/60 p-2.5 text-[10px] font-mono">
                      {shortResult.ass_captions}
                    </pre>
                  </CardContent>
                </Card>

                <Card className="border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Hybrid CPU / PC-GPU VoiceStudio Swap Manifest</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="max-h-44 overflow-auto rounded-md bg-secondary/60 p-2.5 text-[10px] font-mono">
                      {JSON.stringify(shortResult.hybrid_swap_manifest, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>

        {/* ================================================= TAB 4: HYPERFRAMES VIDEO */}
        <TabsContent value="hyperframes" className="space-y-4">
          <Card className="border-engine-border/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Play className="w-4 h-4 text-primary" />
                Video Director · HyperFrames Deterministic Video Composer
              </CardTitle>
              <CardDescription className="text-xs">
                Authors single-file HTML + paused <code className="font-mono">window.__timelines[&quot;main&quot;]</code>, verifies with 1× self-repair, previews live, and queues Chrome+FFmpeg render to <strong>/approve</strong> (<code className="font-mono">risk: approval</code>).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={hfTitle} onChange={(e) => setHfTitle(e.target.value)} placeholder="Video title" className="text-sm" />
                <Input value={hfSubtitle} onChange={(e) => setHfSubtitle(e.target.value)} placeholder="Subtitle / hook" className="text-sm" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={hfPreset}
                  onChange={(e) => setHfPreset(e.target.value)}
                  className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground"
                >
                  <option value="landscape">16:9 Landscape (1920x1080)</option>
                  <option value="portrait">9:16 Portrait (1080x1920)</option>
                  <option value="square">1:1 Square (1080x1080)</option>
                  <option value="4k-landscape">16:9 4K UHD (3840x2160)</option>
                  <option value="4k-portrait">9:16 4K Vertical (2160x3840)</option>
                </select>
                <select
                  value={hfFormat}
                  onChange={(e) => setHfFormat(e.target.value)}
                  className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground"
                >
                  <option value="mp4">MP4 (H.264)</option>
                  <option value="webm">WebM (VP9)</option>
                  <option value="gif">GIF Loop</option>
                </select>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <Button onClick={handleComposeHyperFrames} disabled={hfLoading || Boolean(gpuRendering)} className="w-full gap-1.5">
                  {hfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  Compose HTML + Queue /approve
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleProduceHf30fps}
                  disabled={Boolean(gpuRendering)}
                  className="w-full gap-1.5"
                >
                  {gpuRendering === "hf30" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                  Render 30fps Motion MP4
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleProduceWan22}
                  disabled={Boolean(gpuRendering) || !capabilities?.comfy_gpu?.hasWan22}
                  className="w-full gap-1.5"
                >
                  {gpuRendering === "wan22" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Render Wan 2.2 AI Cinema MP4
                </Button>
              </div>
              {(gpuHfVideoUrl || gpuWanVideoUrl) && (
                <div className="grid gap-3 md:grid-cols-2">
                  {gpuHfVideoUrl && (
                    <div className="rounded-lg border border-border bg-black p-2">
                      <video src={gpuHfVideoUrl} controls className="w-full rounded" />
                    </div>
                  )}
                  {gpuWanVideoUrl && (
                    <div className="rounded-lg border border-border bg-black p-2">
                      <video src={gpuWanVideoUrl} controls className="w-full rounded" />
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {hfResult && (
            <Card className="border-stack-border/40">
              <CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-stack-border" />
                    Live Interactive HyperFrames Preview ({hfResult.dimensions.width}×{hfResult.dimensions.height})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Validation: {hfResult.validation.valid ? "PASS" : "FAILED"} · Queued in{" "}
                    <Link to="/approve" className="text-primary underline">/approve</Link>
                  </CardDescription>
                </div>
                {hfResult.preview_url && (
                  <a
                    href={hfResult.preview_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open standalone HTML ↗
                  </a>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {hfResult.preview_url && (
                  <iframe
                    src={hfResult.preview_url}
                    title="HyperFrames Preview"
                    className="w-full aspect-video rounded-lg border border-border bg-black"
                  />
                )}
                <pre className="rounded-md bg-secondary/70 p-2.5 text-[11px] font-mono overflow-x-auto">
                  {hfResult.render_command}
                </pre>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ================================================= TAB 5: CANTOR & MCP BRIDGES */}
        <TabsContent value="cantor" className="space-y-4">
          <Card className="border-engine-border/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Music2 className="w-4 h-4 text-primary" />
                Cantor · Multi-Voice Musical &amp; Vocal Stem Arranger
              </CardTitle>
              <CardDescription className="text-xs">
                Generates structured section-by-section vocal/instrument stem blueprints ready for audio generation models and VoiceStudio MCP.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                value={cantorBrief}
                onChange={(e) => setCantorBrief(e.target.value)}
                className="min-h-[72px] text-sm"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="number"
                  value={cantorBpm}
                  onChange={(e) => setCantorBpm(e.target.value)}
                  placeholder="Tempo BPM"
                  className="text-sm font-mono"
                />
                <Input
                  value={cantorKey}
                  onChange={(e) => setCantorKey(e.target.value)}
                  placeholder="Musical Key (e.g. D minor)"
                  className="text-sm"
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button onClick={handleArrangeCantor} disabled={cantorLoading || Boolean(gpuRendering)} className="w-full gap-1.5">
                  {cantorLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4" />}
                  Arrange Multi-Voice Stems
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleProduceAceStepMusic}
                  disabled={Boolean(gpuRendering) || !capabilities?.comfy_gpu?.hasAceStep}
                  className="w-full gap-1.5"
                >
                  {gpuRendering === "music" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music2 className="w-4 h-4" />}
                  Generate Real ACE-Step 1.5 MP3 (GPU)
                </Button>
              </div>
              {gpuMusicUrl && (
                <audio src={gpuMusicUrl} controls className="w-full" />
              )}

              {cantorResult && (
                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="font-mono text-[10px]">{cantorResult.tempo_bpm} BPM</Badge>
                    <Badge variant="outline" className="font-mono text-[10px]">{cantorResult.key}</Badge>
                    <Badge variant="outline" className="font-mono text-[10px]">{cantorResult.time_signature}</Badge>
                    {cantorResult.voices.map((v) => (
                      <Badge key={v} variant="secondary" className="text-[10px]">{v}</Badge>
                    ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {cantorResult.sections.map((sec) => (
                      <div key={sec.name} className="rounded-md border border-border bg-card p-2.5 space-y-1 text-xs">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{sec.name} ({sec.bars} bars)</span>
                          <span className="font-mono text-[10px] text-muted-foreground">Energy {Math.round(sec.energy * 100)}%</span>
                        </div>
                        <p className="text-muted-foreground leading-snug">{sec.direction}</p>
                        <p className="font-mono text-[10px] text-foreground">{sec.lyrics_cue}</p>
                      </div>
                    ))}
                  </div>
                  <pre className="rounded-md bg-secondary/70 p-2.5 text-[11px] font-mono whitespace-pre-wrap">
                    {cantorResult.generator_prompt}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tool Risk Classification & Local MCP Bridges */}
          {capabilities && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary" />
                    Media Tool Risk Classification
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1.5 text-xs">
                  {capabilities.tool_registry.map((t) => (
                    <div key={t.tool} className="flex items-center justify-between gap-2 rounded border border-border px-2.5 py-1.5">
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-foreground">{t.tool}</span>
                        <span className="text-muted-foreground ml-1.5">({t.agent})</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] font-mono shrink-0",
                          t.risk === "approval"
                            ? "bg-review-bg text-review-fg border-review-border/35"
                            : "bg-stack-bg text-stack-fg border-stack-border/35"
                        )}
                      >
                        {t.risk}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Local Desktop Media MCP Bridges</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  {capabilities.mcp_bridges.map((b) => (
                    <div key={b.id} className="rounded-lg border border-border bg-card p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">{b.name}</span>
                        <Badge variant="outline" className="text-[10px] font-mono">{b.license}</Badge>
                      </div>
                      <p className="text-muted-foreground leading-snug">{b.summary}</p>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        Endpoint: {b.endpoint}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {b.safeTools.map((st) => (
                          <Badge key={st} variant="outline" className="text-[10px] font-mono bg-stack-bg text-stack-fg">
                            safe: {st}
                          </Badge>
                        ))}
                        {b.approvalTools.map((at) => (
                          <Badge key={at} variant="outline" className="text-[10px] font-mono bg-review-bg text-review-fg">
                            approval: {at}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

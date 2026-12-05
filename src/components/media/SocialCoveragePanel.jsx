import { useEffect, useState } from "react";
import {
  Camera,
  Clapperboard,
  Copy,
  Cuboid,
  Download,
  FileJson,
  Grid2x2,
  Image as ImageIcon,
  Loader2,
  Package,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function SocialCoveragePanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. 1-Click Social Multi-Export Pack
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [packTitle, setPackTitle] = useState("FRAYMUS Sovereign Studio Launch Film");
  const [packHook, setPackHook] = useState(
    "Rendered 100% locally on Blender 5.3 + RTX 5070 + FFmpeg (-14 LUFS) with zero cloud subscriptions."
  );
  const [verticalMode, setVerticalMode] = useState("blur-frame");
  const [packBusy, setPackBusy] = useState(false);
  const [activePack, setActivePack] = useState(null);

  // 2. 4-Angle Camera Coverage Sheet
  const [covTitle, setCovTitle] = useState("Studio Host 4-Angle Coverage");
  const [covCharId, setCovCharId] = useState("");
  const [covLocId, setCovLocId] = useState("");
  const [covBusy, setCovBusy] = useState(false);
  const [activeCoverage, setActiveCoverage] = useState(null);

  // 3. 7-Element UGC Product B-Roll
  const [productName, setProductName] = useState("FRAYMUS Sovereign Compute Deck");
  const [brollCamera, setBrollCamera] = useState("Fixed macro 50mm cinema lens, subtle handheld breathing drift");
  const [brollSubject, setBrollSubject] = useState(
    "charismatic studio director's hands holding the matte-obsidian and brushed-gold hardware device close to lens"
  );
  const [brollAction, setBrollAction] = useState(
    "slowly tilting the brushed metal chassis to catch warm golden rim highlights while nodding subtly"
  );
  const [brollEnv, setBrollEnv] = useState("warm dark-walnut creative studio desk with soft cyan bokeh monitors");
  const [brollLight, setBrollLight] = useState("warm tungsten practical desk key light with crisp cool rim separation");
  const [brollTexture, setBrollTexture] = useState("brushed anodized aluminum, authentic skin texture, Kodak Portra 400 grain");
  const [brollAudio, setBrollAudio] = useState("soft metallic click, warm room tone, no dialogue");
  const [productDataUrl, setProductDataUrl] = useState("");
  const [brollBusy, setBrollBusy] = useState(false);
  const [activeBroll, setActiveBroll] = useState(null);

  // 4. Film Any Blender-by-Parts Hero 3D Model
  const [selectedBuildId, setSelectedBuildId] = useState("");
  const [filmRig, setFilmRig] = useState("orbit-dolly");
  const [filmPhoneId, setFilmPhoneId] = useState("");
  const [filmBusy, setFilmBusy] = useState(false);
  const [filmResult, setFilmResult] = useState(null);

  async function loadContext() {
    try {
      const data = await api.getDistributionContext();
      setCtx(data);
      if (!sourceVideoUrl && data.available_videos?.[0]?.url) setSourceVideoUrl(data.available_videos[0].url);
      if (!covCharId && data.character_sheets?.[0]?.id) setCovCharId(data.character_sheets[0].id);
      if (!covLocId && data.location_sheets?.[0]?.id) setCovLocId(data.location_sheets[0].id);
      if (!selectedBuildId && data.parts_builds?.[0]?.id) setSelectedBuildId(data.parts_builds[0].id);
      if (!activePack && data.social_packs?.[0]) setActivePack(data.social_packs[0]);
      if (!activeCoverage && data.coverage_sheets?.[0]) setActiveCoverage(data.coverage_sheets[0]);
      if (!activeBroll && data.broll_clips?.[0]) setActiveBroll(data.broll_clips[0]);
    } catch (err) {
      toast.error(err?.message || "Failed to load Coverage & Distribution Studio");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleExportSocialPack() {
    if (!sourceVideoUrl) {
      toast.error("Select a mastered MP4 video first");
      return;
    }
    setPackBusy(true);
    try {
      const res = await api.exportSocialMultiPack({
        source_video_url: sourceVideoUrl,
        title: packTitle.trim(),
        hook: packHook.trim(),
        vertical_mode: verticalMode,
      });
      setActivePack(res.pack);
      setCtx((prev) =>
        prev ? { ...prev, social_packs: [res.pack, ...(prev.social_packs || [])] } : prev
      );
      toast.success("Exported 16:9 YouTube + 9:16 Reels + 1:1 Feed + Thumbnail + GlyphSmith Captions!");
    } catch (err) {
      toast.error(err?.message || "Social Multi-Export failed");
    } finally {
      setPackBusy(false);
    }
  }

  async function handleGenerateCoverage() {
    setCovBusy(true);
    try {
      const res = await api.generateMultiAngleCoverage({
        title: covTitle.trim(),
        character_sheet_id: covCharId,
        location_sheet_id: covLocId,
      });
      setActiveCoverage(res.coverage);
      setCtx((prev) =>
        prev ? { ...prev, coverage_sheets: [res.coverage, ...(prev.coverage_sheets || [])] } : prev
      );
      toast.success(`Generated 4-Angle Camera Coverage Sheet (${res.coverage.provider})!`);
    } catch (err) {
      toast.error(err?.message || "4-Angle Coverage generation failed");
    } finally {
      setCovBusy(false);
    }
  }

  async function handleRenderBroll() {
    setBrollBusy(true);
    try {
      const res = await api.renderProductBroll({
        product_name: productName.trim(),
        camera: brollCamera.trim(),
        subject: brollSubject.trim(),
        action: brollAction.trim(),
        environment: brollEnv.trim(),
        lighting: brollLight.trim(),
        texture: brollTexture.trim(),
        audio: brollAudio.trim(),
        product_image_data_url: productDataUrl,
      });
      setActiveBroll(res.broll);
      setCtx((prev) =>
        prev ? { ...prev, broll_clips: [res.broll, ...(prev.broll_clips || [])] } : prev
      );
      toast.success(`Rendered 7-Element UGC Product B-Roll for "${res.broll.product_name}"!`);
    } catch (err) {
      toast.error(err?.message || "Product B-Roll render failed");
    } finally {
      setBrollBusy(false);
    }
  }

  async function handleFilmPartsBuild() {
    if (!selectedBuildId) {
      toast.error("Build a 3D model first in 3D Parts → Three.js");
      return;
    }
    setFilmBusy(true);
    try {
      const res = await api.filmPartsBuildInBlender(selectedBuildId, {
        camera_rig: filmRig,
        phone_session_id: filmPhoneId,
        duration_sec: 2,
      });
      setFilmResult(res);
      if (res.video_url) {
        setSourceVideoUrl(res.video_url);
        await loadContext();
      }
      toast.success(`Filmed "${res.build_name}" in headless Blender 5.3 (${res.camera_rig})!`);
    } catch (err) {
      toast.error(err?.message || "3D model filming failed");
    } finally {
      setFilmBusy(false);
    }
  }

  function handleProductUpload(ev) {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProductDataUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  async function copyCaption(label, text) {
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
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Coverage, B-Roll &amp; Social Distribution Studio...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ================================================= 1. 1-CLICK SOCIAL MULTI-EXPORT PACK */}
      <Card className="border-emerald-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-emerald-300">
                <Share2 className="w-4 h-4" />
                1. 1-Click Social Multi-Export Pack (`16:9` · `9:16` · `1:1` · Thumbnail · GlyphSmith Ed25519)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Pick any mastered MP4 from Cinema Sequencer, Showrunner, Green-Screen Twin, or Blender → render YouTube, Shorts/Reels, LinkedIn/X Feed, Thumbnail &amp; invisible Ed25519-sealed captions in one click.
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-emerald-400/40 text-emerald-300 text-[10px]">
              v3.9 · Multi-Platform Distribution
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Source Master MP4</label>
              <select
                value={sourceVideoUrl}
                onChange={(e) => setSourceVideoUrl(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                {(ctx?.available_videos || []).map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.filename} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Release Title</label>
              <Input
                value={packTitle}
                onChange={(e) => setPackTitle(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">9:16 Vertical Reframe</label>
              <select
                value={verticalMode}
                onChange={(e) => setVerticalMode(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="blur-frame">Full-Frame + Blurred Ambient Pillars (Cinema Safe)</option>
                <option value="center-crop">Edge-to-Edge Center Crop (Fill 9:16)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-4 items-end">
            <div className="md:col-span-3 space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Social Hook / Launch Line</label>
              <Input
                value={packHook}
                onChange={(e) => setPackHook(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>
            <Button
              onClick={handleExportSocialPack}
              disabled={packBusy}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs gap-1.5"
            >
              {packBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Package className="w-3.5 h-3.5" />}
              Export All 3 Formats + Thumb
            </Button>
          </div>

          {activePack && (
            <div className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-emerald-500 text-slate-950 font-bold text-[10px]">SOCIAL PACK READY</Badge>
                  <span className="font-semibold text-slate-100">{activePack.title}</span>
                  <Badge variant="outline" className="border-indigo-400/40 text-indigo-200 font-mono text-[10px]">
                    <ShieldCheck className="w-3 h-3 mr-1" /> GlyphSmith {activePack.fx_id}
                  </Badge>
                  {activePack.integrated_lufs !== null && (
                    <span className="font-mono text-slate-400">{activePack.integrated_lufs} LUFS</span>
                  )}
                </div>
                {activePack.manifest_url && (
                  <a href={activePack.manifest_url} download className="inline-flex items-center gap-1 text-amber-300 hover:underline">
                    <FileJson className="w-3.5 h-3.5" /> Pack Manifest JSON
                  </a>
                )}
              </div>

              {/* 4-Card Multi-Format Visual Showcase */}
              <div className="grid gap-3 md:grid-cols-4">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-emerald-300">16:9 YouTube</span>
                    <a href={activePack.youtube_16x9_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <video src={activePack.youtube_16x9_url} controls muted className="w-full aspect-video rounded bg-black" />
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-cyan-300">9:16 Shorts / Reels</span>
                    <a href={activePack.shorts_9x16_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <video src={activePack.shorts_9x16_url} controls muted className="w-full h-40 object-contain rounded bg-black" />
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-amber-300">1:1 LinkedIn / X</span>
                    <a href={activePack.linkedin_1x1_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <video src={activePack.linkedin_1x1_url} controls muted className="w-full h-40 object-contain rounded bg-black" />
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950 p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-purple-300 flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" /> YouTube Thumb
                    </span>
                    <a href={activePack.thumbnail_url} download className="text-slate-400 hover:text-white">
                      <Download className="w-3 h-3" />
                    </a>
                  </div>
                  <img src={activePack.thumbnail_url} alt="YouTube Thumbnail" className="w-full aspect-video object-cover rounded" />
                </div>
              </div>

              {/* GlyphSmith Invisible Ed25519 Sealed Caption Copy Strip */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyCaption("YouTube", activePack.social_captions?.youtube)}
                  className="h-7 text-[11px] border-emerald-500/40 text-emerald-300 gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy YouTube Caption (Ed25519 Sealed)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyCaption("Reels/Shorts", activePack.social_captions?.reels_shorts)}
                  className="h-7 text-[11px] border-cyan-500/40 text-cyan-300 gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy Reels/Shorts Caption
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyCaption("LinkedIn/X", activePack.social_captions?.linkedin_x)}
                  className="h-7 text-[11px] border-amber-500/40 text-amber-300 gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy LinkedIn/X Caption
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================= 2. 4-ANGLE CAMERA COVERAGE SHEET */}
      <Card className="border-amber-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-amber-300">
                <Grid2x2 className="w-4 h-4" />
                2. 4-Angle Camera Coverage Sheet (`Front 50mm · Elevated Side 35mm · OTS 85mm · Close-Up 85mm`)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Lock your Cast &amp; Location Sheets and generate 4 consistent camera angles (`1536×864` master + 4 standalone PNGs) ready for cutaways or Start→End animation.
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-amber-400/40 text-amber-300 text-[10px]">
              RTX SDXL · 4 Matched Angles
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4 items-end">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Coverage Title</label>
              <Input
                value={covTitle}
                onChange={(e) => setCovTitle(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Cast Lock</label>
              <select
                value={covCharId}
                onChange={(e) => setCovCharId(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="">Default Studio Director</option>
                {(ctx?.character_sheets || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Location Lock</label>
              <select
                value={covLocId}
                onChange={(e) => setCovLocId(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="">Default Tungsten Studio</option>
                {(ctx?.location_sheets || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <Button
              onClick={handleGenerateCoverage}
              disabled={covBusy}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs gap-1.5"
            >
              {covBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              Generate 4-Angle Sheet
            </Button>
          </div>

          {activeCoverage && (
            <div className="rounded-xl border border-amber-500/30 bg-slate-900/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-200">{activeCoverage.title}</span>
                <a href={activeCoverage.sheet_url} download className="inline-flex items-center gap-1 text-amber-300 hover:underline">
                  <Download className="w-3.5 h-3.5" /> 1536×864 Coverage PNG
                </a>
              </div>
              <img
                src={activeCoverage.sheet_url}
                alt={activeCoverage.title}
                className="w-full rounded-lg border border-slate-800"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================= 3. FILM BLENDER-BY-PARTS 3D HERO MODEL */}
      <Card className="border-cyan-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
                <Cuboid className="w-4 h-4" />
                3. Film Any `Blender-by-Parts` Hero `.blend` with Cinema Rig or Phone-Cam Track
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Opens your built `.blend` model (e.g., 137-part Turbofan Jet Engine) in headless Blender 5.3, films a real 24fps camera move, and feeds it straight into Social Multi-Export or Green-Screen backdrops!
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-cyan-400/40 text-cyan-300 text-[10px]">
              Blender 5.3 · 3D → Cinema Bridge
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4 items-end">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Saved 3D Parts Model</label>
              <select
                value={selectedBuildId}
                onChange={(e) => setSelectedBuildId(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                {(ctx?.parts_builds || []).length === 0 && <option value="">No saved .blend yet</option>}
                {(ctx?.parts_builds || []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Cinema Camera Rig</label>
              <select
                value={filmRig}
                onChange={(e) => setFilmRig(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="orbit-dolly">110° Cinema Orbit Dolly</option>
                <option value="crane-reveal">Rising Architectural Crane</option>
                <option value="dramatic-push-in">Dramatic Push-In</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Optional Phone-Cam Track</label>
              <select
                value={filmPhoneId}
                onChange={(e) => setFilmPhoneId(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="">Use Preset Cinema Rig</option>
                {(ctx?.phone_sessions || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} ({p.recorded_count}f)
                  </option>
                ))}
              </select>
            </div>
            <Button
              onClick={handleFilmPartsBuild}
              disabled={filmBusy || !selectedBuildId}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs gap-1.5"
            >
              {filmBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clapperboard className="w-3.5 h-3.5" />}
              Film 3D Model in Blender 5.3
            </Button>
          </div>

          {filmResult?.video_url && (
            <div className="rounded-xl border border-cyan-500/35 bg-slate-900/75 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-200">
                  {filmResult.build_name} · {filmResult.camera_rig}
                </span>
                <a href={filmResult.video_url} download className="inline-flex items-center gap-1 text-cyan-300 hover:underline">
                  <Download className="w-3.5 h-3.5" /> 3D Cinema MP4
                </a>
              </div>
              <video src={filmResult.video_url} controls muted loop className="w-full max-h-[320px] rounded-lg bg-black" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================= 4. 7-ELEMENT UGC PRODUCT B-ROLL STUDIO */}
      <Card className="border-purple-500/35 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-purple-300">
                <Sparkles className="w-4 h-4" />
                4. 7-Element UGC Product B-Roll Studio (`Camera + Subject + Action + Environment + Lighting + Texture + Audio`)
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Build commercial UGC B-roll using Dan Kieft&apos;s exact 7-part formula + optional product photo reference → renders photoreal still + smooth macro B-roll MP4.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-2.5 md:grid-cols-3">
            <Input
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Product Name"
              className="h-8 bg-slate-900 border-slate-700 text-xs text-slate-100"
            />
            <Input
              value={brollCamera}
              onChange={(e) => setBrollCamera(e.target.value)}
              placeholder="1. Camera"
              className="h-8 bg-slate-900 border-slate-700 text-xs text-slate-100"
            />
            <label className="h-8 rounded-md border border-dashed border-purple-500/50 bg-slate-900 px-3 flex items-center gap-2 text-xs text-purple-200 cursor-pointer hover:bg-purple-500/10">
              <Upload className="w-3.5 h-3.5" />
              {productDataUrl ? "Product Ref Loaded ✓" : "Optional Product Photo"}
              <input type="file" accept="image/*" onChange={handleProductUpload} className="hidden" />
            </label>
          </div>
          <div className="grid gap-2.5 md:grid-cols-2">
            <Textarea
              value={brollSubject}
              onChange={(e) => setBrollSubject(e.target.value)}
              placeholder="2. Subject"
              className="min-h-[48px] bg-slate-900 border-slate-700 text-xs text-slate-100"
            />
            <Textarea
              value={brollAction}
              onChange={(e) => setBrollAction(e.target.value)}
              placeholder="3. Action"
              className="min-h-[48px] bg-slate-900 border-slate-700 text-xs text-slate-100"
            />
          </div>
          <div className="grid gap-2.5 md:grid-cols-4">
            <Input value={brollEnv} onChange={(e) => setBrollEnv(e.target.value)} placeholder="4. Environment" className="h-8 bg-slate-900 border-slate-700 text-xs text-slate-100" />
            <Input value={brollLight} onChange={(e) => setBrollLight(e.target.value)} placeholder="5. Lighting" className="h-8 bg-slate-900 border-slate-700 text-xs text-slate-100" />
            <Input value={brollTexture} onChange={(e) => setBrollTexture(e.target.value)} placeholder="6. Texture" className="h-8 bg-slate-900 border-slate-700 text-xs text-slate-100" />
            <Input value={brollAudio} onChange={(e) => setBrollAudio(e.target.value)} placeholder="7. Audio" className="h-8 bg-slate-900 border-slate-700 text-xs text-slate-100" />
          </div>

          <Button
            onClick={handleRenderBroll}
            disabled={brollBusy}
            className="bg-purple-500 hover:bg-purple-400 text-slate-950 font-semibold text-xs gap-1.5"
          >
            {brollBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Render 7-Element Product B-Roll Clip
          </Button>

          {activeBroll && (
            <div className="grid gap-3 md:grid-cols-2 rounded-xl border border-purple-500/30 bg-slate-900/75 p-3">
              <video src={activeBroll.video_url} controls muted loop className="w-full rounded-lg bg-black aspect-video" />
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-purple-200">{activeBroll.product_name}</div>
                <pre className="text-[10px] font-mono bg-slate-950 border border-slate-800 rounded p-2 whitespace-pre-wrap text-slate-300">
                  {activeBroll.compiled_7block_prompt}
                </pre>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

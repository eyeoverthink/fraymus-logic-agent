import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Gamepad2,
  Link2,
  Loader2,
  Music2,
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
import { cn } from "@/lib/utils";

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function PixelExplainerPanel() {
  const [loading, setLoading] = useState(true);
  const [generatingIdeas, setGeneratingIdeas] = useState(false);
  const [producing, setProducing] = useState(false);

  const [ideas, setIdeas] = useState([]);
  const [palettes, setPalettes] = useState([]);
  const [ollamaOnline, setOllamaOnline] = useState(false);
  const [ollamaModel, setOllamaModel] = useState("");
  const [comfyOnline, setComfyOnline] = useState(false);
  const [runs, setRuns] = useState([]);
  const [activeRun, setActiveRun] = useState(null);

  // Wizard State
  const [customNiche, setCustomNiche] = useState("");
  const [selectedIdeaId, setSelectedIdeaId] = useState("idea-barcode-scanner");
  const [durationSec, setDurationSec] = useState(20);
  const [aspect, setAspect] = useState("9:16");
  const [paletteId, setPaletteId] = useState("nes-arcade");
  const [useRtxAnchor, setUseRtxAnchor] = useState(true);
  const [burnRetroHud, setBurnRetroHud] = useState(true);
  const [includeChiptune, setIncludeChiptune] = useState(true);
  const [compiledPlan, setCompiledPlan] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .getPixelExplainerContext()
      .then(async (res) => {
        if (!active) return;
        const list = res.ideas || [];
        setIdeas(list);
        setPalettes(res.palettes || []);
        setOllamaOnline(Boolean(res.ollama_online));
        setOllamaModel(res.ollama_model || "");
        setComfyOnline(Boolean(res.comfy_online));
        const saved = res.runs || [];
        setRuns(saved);
        if (saved.length > 0) setActiveRun(saved[0]);

        const firstIdea = list[0];
        if (firstIdea) {
          setSelectedIdeaId(firstIdea.id);
          const pRes = await api.compilePixelPlan({
            idea: firstIdea,
            duration_sec: 20,
            aspect: "9:16",
            palette_id: "nes-arcade",
          });
          if (active) setCompiledPlan(pRes.plan);
        }
      })
      .catch((err) => toast.error(err?.message || "Could not load 8-Bit Retro Explainer Studio"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedIdea = ideas.find((i) => i.id === selectedIdeaId) || ideas[0] || null;

  async function refreshPlan(nextIdea, nextDur, nextAspect, nextPalette) {
    try {
      const pRes = await api.compilePixelPlan({
        idea: nextIdea || selectedIdea,
        duration_sec: nextDur ?? durationSec,
        aspect: nextAspect ?? aspect,
        palette_id: nextPalette ?? paletteId,
      });
      setCompiledPlan(pRes.plan);
    } catch (err) {
      toast.error(err?.message || "Failed to compile production plan");
    }
  }

  async function handleGenerateCustomIdeas() {
    if (customNiche.trim().length < 3) {
      toast.error("Enter a topic niche (e.g. Space Exploration, Quantum Physics, Kitchen Science)");
      return;
    }
    setGeneratingIdeas(true);
    try {
      const res = await api.generatePixelIdeas({ niche: customNiche.trim() });
      const nextIdeas = res.ideas || [];
      setIdeas(nextIdeas);
      if (nextIdeas[0]) {
        setSelectedIdeaId(nextIdeas[0].id);
        await refreshPlan(nextIdeas[0], durationSec, aspect, paletteId);
      }
      toast.success(`Generated ${nextIdeas.length} fact-grounded ideas via ${res.generator}`);
    } catch (err) {
      toast.error(err?.message || "Idea matrix generation failed");
    } finally {
      setGeneratingIdeas(false);
    }
  }

  async function handleProduce() {
    if (!selectedIdea) return;
    setProducing(true);
    try {
      const res = await api.producePixelExplainer({
        idea_id: selectedIdea.id,
        custom_idea: selectedIdea,
        duration_sec: durationSec,
        aspect,
        palette_id: paletteId,
        use_rtx_anchor: useRtxAnchor,
        burn_retro_hud: burnRetroHud,
        include_chiptune_bed: includeChiptune,
      });
      const run = res.run;
      setActiveRun(run);
      setCompiledPlan(run.plan);
      setRuns((prev) => [run, ...prev.filter((r) => r.id !== run.id)]);
      toast.success(
        `Produced ${run.scene_count}-scene Last-Frame Chained 8-Bit Explainer (${run.measured_lufs.toFixed(1)} LUFS · ${fmtBytes(run.zip_bytes)} .zip)!`
      );
    } catch (err) {
      toast.error(err?.message || "8-Bit Explainer production failed");
    } finally {
      setProducing(false);
    }
  }

  async function handleDeleteRun(id) {
    try {
      const res = await api.deletePixelExplainerRun(id);
      const next = res.items || [];
      setRuns(next);
      if (activeRun?.id === id) setActiveRun(next[0] || null);
      toast.success("Deleted 8-bit explainer production");
    } catch (err) {
      toast.error(err?.message || "Failed to delete run");
    }
  }

  function copyPrompt(label, text) {
    navigator.clipboard?.writeText(text || "");
    toast.success(`Copied ${label} to clipboard!`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading 8-Bit Retro Game Edutainment Studio…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header + 4-Stage Wizard Deck */}
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-lime-500" />
              <CardTitle className="text-base">
                8-Bit Retro Game Edutainment Studio &amp; Last-Frame Chain Engine (v5.1)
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
                {ollamaOnline ? `Ollama Idea Matrix · ${ollamaModel}` : "Curated Fact-Grounded Matrix"}
              </Badge>
              <Badge
                variant="outline"
                className="text-[10px] font-mono bg-lime-500/15 text-lime-700 dark:text-lime-300 border-lime-500/40"
              >
                {comfyOnline ? "RTX SDXL → Nearest-Neighbor 8-Bit" : "Procedural 8-Bit Pixel Engine"} · Last-Frame Chain
              </Badge>
            </div>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            4-Stage State-Machine Wizard: pick from 10 fact-grounded everyday-science mysteries (with explicit accuracy
            guardrails), lock duration (`10s / 20s / 30s` → `1–3` chained scenes) &amp; aspect (`9:16` / `16:9`),
            compile 2-second beat-sheet prompts with Consistency Locks, and render locally via{" "}
            <strong>Anchor → Clip 1 → FFmpeg Saved End-Frame → Clip 2..N</strong> + procedural NES Chiptune at{" "}
            <code>-14 LUFS</code>.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* STAGE 1: 10-Idea Matrix */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-foreground">
                STEP 1 · Choose a Fact-Grounded Science / Tech Mystery ({ideas.length} Ideas)
              </div>
              <div className="flex items-center gap-1.5">
                <Input
                  value={customNiche}
                  onChange={(e) => setCustomNiche(e.target.value)}
                  placeholder="Custom niche (e.g. Space Tech)…"
                  className="h-7 w-52 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] gap-1"
                  onClick={handleGenerateCustomIdeas}
                  disabled={generatingIdeas}
                >
                  {generatingIdeas ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  Generate Ideas
                </Button>
              </div>
            </div>

            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-5">
              {ideas.map((idea) => {
                const active = idea.id === selectedIdeaId;
                return (
                  <button
                    key={idea.id}
                    type="button"
                    onClick={() => {
                      setSelectedIdeaId(idea.id);
                      refreshPlan(idea, durationSec, aspect, paletteId);
                    }}
                    className={cn(
                      "rounded-lg border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1",
                      active
                        ? "border-lime-500/70 bg-lime-500/10 shadow-xs"
                        : "border-border bg-background hover:border-foreground/30"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-muted text-foreground">
                        #{idea.number}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground truncate">{idea.category}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-foreground leading-snug line-clamp-2">
                      {idea.title}
                    </div>
                    <div className="text-[10px] font-mono text-lime-600 dark:text-lime-400 truncate">
                      [{idea.hud_label}]
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STAGE 2: Parameter Lock */}
          <div className="grid gap-3 md:grid-cols-3 pt-2 border-t border-border">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-foreground">STEP 2A · Duration &amp; Chain Length</div>
              <div className="flex gap-1.5">
                {[
                  { d: 10, lbl: "10s · 1 Scene" },
                  { d: 20, lbl: "20s · 2 Chained" },
                  { d: 30, lbl: "30s · 3 Chained" },
                ].map((opt) => (
                  <button
                    key={opt.d}
                    type="button"
                    onClick={() => {
                      setDurationSec(opt.d);
                      refreshPlan(selectedIdea, opt.d, aspect, paletteId);
                    }}
                    className={cn(
                      "flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer",
                      durationSec === opt.d
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-foreground">STEP 2B · Dimensions</div>
              <div className="flex gap-1.5">
                {[
                  { id: "9:16", lbl: "9:16 Shorts / Reels" },
                  { id: "16:9", lbl: "16:9 YouTube" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAspect(opt.id);
                      refreshPlan(selectedIdea, durationSec, opt.id, paletteId);
                    }}
                    className={cn(
                      "flex-1 rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer",
                      aspect === opt.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-foreground">STEP 2C · Retro Game Palette</div>
              <select
                value={paletteId}
                onChange={(e) => {
                  setPaletteId(e.target.value);
                  refreshPlan(selectedIdea, durationSec, aspect, e.target.value);
                }}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs font-mono text-foreground"
              >
                {palettes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Production Toggles & CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useRtxAnchor}
                  onChange={(e) => setUseRtxAnchor(e.target.checked)}
                  className="accent-lime-500"
                />
                <span>RTX SDXL 8-Bit Nearest-Neighbor Anchor</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={burnRetroHud}
                  onChange={(e) => setBurnRetroHud(e.target.checked)}
                  className="accent-lime-500"
                />
                <span>Retro Game HUD &amp; CRT Reveal</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeChiptune}
                  onChange={(e) => setIncludeChiptune(e.target.checked)}
                  className="accent-lime-500"
                />
                <Music2 className="w-3.5 h-3.5 text-muted-foreground" />
                <span>NES 8-Bit Chiptune Bed (-14 LUFS)</span>
              </label>
            </div>

            <Button
              type="button"
              onClick={handleProduce}
              disabled={producing || !selectedIdea}
              className="gap-2 bg-lime-600 hover:bg-lime-700 text-white font-semibold"
            >
              {producing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Chaining {Math.round(durationSec / 10)} Scenes via Saved End-Frames…
                </>
              ) : (
                <>
                  <Gamepad2 className="w-4 h-4" />
                  Produce Last-Frame Chained 8-Bit Explainer (v5.1)
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* STAGE 4: Last-Frame Chaining Theater (Active Run) */}
      {activeRun && (
        <Card className="border-lime-500/40 bg-card shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <CardTitle className="text-base">{activeRun.title}</CardTitle>
                  <Badge className="bg-lime-500/15 text-lime-700 dark:text-lime-300 border-lime-500/40 text-[10px] font-mono">
                    {activeRun.scene_count} LAST-FRAME CHAINED SCENES · {activeRun.aspect}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <Volume2 className="w-3 h-3 mr-1 text-cyan-500" />
                    {Number(activeRun.measured_lufs ?? -14).toFixed(1)} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <ShieldCheck className="w-3 h-3 mr-1 text-amber-500" />
                    GlyphSmith {activeRun.fx_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                    {(Number(activeRun.total_duration_ms || 0) / 1000).toFixed(1)}s local render
                  </Badge>
                </div>
                <CardDescription className="text-xs font-mono">
                  Anchor: {activeRun.anchor_provider} · Voice: {activeRun.voice_engine} · Palette:{" "}
                  {activeRun.palette?.name}
                </CardDescription>
              </div>

              <a
                href={activeRun.zip_url}
                download
                className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 shadow-xs"
              >
                <Archive className="w-4 h-4" />
                Download 8-Bit Production Kit .zip ({fmtBytes(activeRun.zip_bytes)})
              </a>
            </div>
          </CardHeader>

          <CardContent className="grid gap-4 lg:grid-cols-12">
            {/* Master Video + Chiptune Stem */}
            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-xl border border-border bg-black overflow-hidden flex items-center justify-center">
                <video
                  key={activeRun.master_video_url}
                  src={activeRun.master_video_url}
                  controls
                  playsInline
                  preload="metadata"
                  className={cn(
                    "w-full object-contain",
                    activeRun.aspect === "9:16" ? "max-h-[420px]" : "aspect-video"
                  )}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <a
                  href={activeRun.master_video_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium hover:bg-muted"
                >
                  <Download className="w-3 h-3" /> Master .mp4 ({fmtBytes(activeRun.master_bytes)})
                </a>
                {activeRun.chiptune_url && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-muted-foreground">NES Chiptune:</span>
                    <audio src={activeRun.chiptune_url} controls className="h-7 max-w-[180px]" />
                  </div>
                )}
              </div>
            </div>

            {/* Visual Last-Frame Chaining Proof Strip */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Link2 className="w-3.5 h-3.5 text-lime-500" />
                Live Last-Frame Extraction Chain (Anchor → Clip 1 → Saved End-Frame → Clip 2..N)
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-1.5">
                  <div className="text-[10px] font-mono font-bold text-lime-600 dark:text-lime-400">
                    00 · 8-BIT ANCHOR KEYFRAME
                  </div>
                  <img
                    src={activeRun.anchor_url}
                    alt="8-bit Anchor Keyframe"
                    className="w-full h-36 object-contain rounded bg-black"
                    style={{ imageRendering: "pixelated" }}
                  />
                  <div className="text-[10px] font-mono text-muted-foreground truncate">
                    {activeRun.anchor_provider}
                  </div>
                </div>

                {(activeRun.chain_links || []).map((link) => (
                  <div
                    key={link.scene_number}
                    className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="font-bold text-foreground">
                        SCENE {link.scene_number} → SAVED END-FRAME #{link.scene_number}
                      </span>
                      <span className="text-muted-foreground">{link.duration_sec}s</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 items-center">
                      <video
                        src={link.clip_url}
                        muted
                        playsInline
                        controls
                        preload="metadata"
                        className="w-full h-36 object-contain rounded bg-black"
                      />
                      <div className="relative">
                        <img
                          src={link.saved_end_frame_url}
                          alt={`Saved End-Frame ${link.scene_number}`}
                          className="w-full h-36 object-contain rounded bg-black border border-lime-500/50"
                          style={{ imageRendering: "pixelated" }}
                        />
                        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[9px] font-mono text-lime-300">
                          -sseof -0.1
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground flex items-center gap-1">
                      <span>{link.engine}</span>
                      {link.scene_number < activeRun.scene_count && (
                        <span className="inline-flex items-center text-lime-600 dark:text-lime-400">
                          <ArrowRight className="w-3 h-3 mx-0.5" /> Feeds Scene {link.scene_number + 1}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STAGE 3: Fact-Grounded Production Plan & Copyable 2-Second Beat Sheets */}
      {compiledPlan && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm">
                STEP 3 · Compiled 8-Bit Production Plan, Accuracy Guardrail &amp; 2-Second Beat Sheets
              </CardTitle>
              <Badge variant="outline" className="text-[10px] font-mono">
                {compiledPlan.duration_sec}s · {compiledPlan.scene_count} Scenes · {compiledPlan.aspect}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {/* Accuracy Guardrail */}
            {compiledPlan.accuracy_guardrail && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-foreground">Fact-Grounded Accuracy Guardrail</div>
                  <div className="text-muted-foreground leading-snug">{compiledPlan.accuracy_guardrail}</div>
                  <div className="text-[10px] font-mono text-muted-foreground mt-1">
                    Sources: {(compiledPlan.sources || []).join(" · ")}
                  </div>
                </div>
              </div>
            )}

            {/* 4-Beat Micro-Story Arc */}
            <div className="grid gap-2 md:grid-cols-4">
              {(compiledPlan.story_arc || []).map((b) => (
                <div key={b.beat} className="rounded-lg border border-border bg-muted/30 p-2.5 space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold text-foreground">{b.beat}</span>
                    <span className="text-lime-600 dark:text-lime-400">{b.window}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">{b.description}</p>
                </div>
              ))}
            </div>

            {/* Copyable Prompts Grid */}
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="rounded-lg border border-border bg-background/70 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Master Anchor Image Prompt (Modular 6-Block)</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 text-[10px] gap-1"
                    onClick={() => copyPrompt("Anchor Image Prompt", compiledPlan.anchor_image_prompt)}
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </Button>
                </div>
                <pre className="text-[11px] font-mono whitespace-pre-wrap text-muted-foreground leading-relaxed">
                  {compiledPlan.anchor_image_prompt}
                </pre>
              </div>

              <div className="space-y-2">
                {(compiledPlan.scene_prompts || []).map((sp) => (
                  <div key={sp.scene_number} className="rounded-lg border border-border bg-background/70 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        Scene {sp.scene_number} Video Prompt ({sp.input_source})
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 text-[10px] gap-1"
                        onClick={() => copyPrompt(`Scene ${sp.scene_number} Prompt`, sp.prompt)}
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </Button>
                    </div>
                    <pre className="text-[11px] font-mono whitespace-pre-wrap text-muted-foreground leading-relaxed">
                      {sp.prompt}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Saved Runs Vault */}
      {runs.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Archive className="w-4 h-4 text-primary" />
              Saved 8-Bit Retro Explainer Productions ({runs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {runs.map((r) => (
              <div
                key={r.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                  activeRun?.id === r.id ? "border-lime-500/50 bg-lime-500/5" : "border-border bg-card"
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveRun(r);
                    if (r.plan) setCompiledPlan(r.plan);
                  }}
                  className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
                >
                  <span className="font-semibold text-foreground">{r.title}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {r.scene_count} scenes · {r.aspect} · {r.palette?.name}
                  </Badge>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {fmtBytes(r.zip_bytes)} · {r.fx_id}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <a
                    href={r.zip_url}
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
                    onClick={() => handleDeleteRun(r.id)}
                    aria-label="Delete 8-bit explainer run"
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

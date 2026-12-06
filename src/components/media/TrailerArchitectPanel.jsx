import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  Film,
  Loader2,
  Music2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function TrailerArchitectPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [soundtrackId, setSoundtrackId] = useState("vice-synthwave-110");
  const [title, setTitle] = useState("VICE HORIZON VI — Official Fan Teaser");
  const [bpm, setBpm] = useState(110);
  const [propName, setPropName] = useState("Matte-Stainless Angular Cybertruck Pickup");
  const [charA, setCharA] = useState("Vaughn");
  const [charB, setCharB] = useState("Bruiser");
  const [locationText, setLocationText] = useState(
    "Sun-drenched Miami hillside villa driveway at golden hour, stucco archways, swaying royal palms, infinity pool glimpse, low eye-level 1.2m camera at 5.5m distance, UE5 Lumen global illumination and ray-traced reflections."
  );
  const [compiled, setCompiled] = useState(null);

  const [renderingDraft, setRenderingDraft] = useState(false);
  const [patching, setPatching] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [activeRun, setActiveRun] = useState(null);
  const [patchShotNum, setPatchShotNum] = useState(2);
  const [critiqueNote, setCritiqueNote] = useState("Keep phone locked in left hand; avoid sudden zoom into face at end of shot");
  const [activePromptStage, setActivePromptStage] = useState("eight_block_sequence");

  const PROMPT_STAGES = [
    { key: "eight_block_sequence", label: "9-Block Seedance 2.5" },
    { key: "suno_style_prompt", label: "Suno Style" },
    { key: "suno_lyrics", label: "Suno Lyrics" },
    { key: "trailer_look_analysis", label: "Look Analysis" },
    { key: "ue5_face_shot_3x4", label: "UE5 Face 3:4" },
    { key: "ue5_character_sheet_3panel", label: "UE5 3-Panel Sheet" },
    { key: "ue5_video_character_element", label: "Video Element" },
    { key: "prop_sheet_18gray", label: "2-View 18% Prop" },
    { key: "location_without_ref", label: "Location Text-Only" },
  ];

  async function refresh() {
    try {
      const data = await api.getTrailerArchitectContext();
      setCtx(data);
      if (data.runs?.length && !activeRun) {
        setActiveRun(data.runs[0]);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to load Trailer Architect");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const res = await api.compileTrailerSequence({
          soundtrack_id: soundtrackId,
          title,
          bpm: Number(bpm) || 110,
          prop_name: propName,
          char_a_name: charA,
          char_b_name: charB,
          location_text: locationText,
        });
        if (alive && res?.compiled) setCompiled(res.compiled);
      } catch {
        // ignore transient compile error
      }
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [soundtrackId, title, bpm, propName, charA, charB, locationText]);

  function handleSelectSoundtrack(s) {
    setSoundtrackId(s.id);
    setTitle(s.default_title);
    setBpm(s.bpm);
    setPropName(s.default_prop);
    setLocationText(s.default_location_text);
  }

  async function handleRenderDraft() {
    setRenderingDraft(true);
    try {
      const res = await api.produceTrailerDraft({
        soundtrack_id: soundtrackId,
        title,
        bpm: Number(bpm) || 110,
        prop_name: propName,
        char_a_name: charA,
        char_b_name: charB,
        location_text: locationText,
      });
      setActiveRun(res.run);
      await refresh();
      toast.success(`Rendered 480p Draft + 2-View 18% Gray Prop Sheet (${res.run.measured_lufs} LUFS)!`);
    } catch (err) {
      toast.error(err?.message || "Draft render failed");
    } finally {
      setRenderingDraft(false);
    }
  }

  async function handlePatchShot() {
    if (!activeRun) return;
    setPatching(true);
    try {
      const res = await api.patchTrailerShot(activeRun.id, {
        shot_num: Number(patchShotNum) || 2,
        critique_note: critiqueNote,
      });
      setActiveRun(res.run);
      await refresh();
      toast.success(`Patched Shot #${patchShotNum} in 8-Block Prompt without altering locked cast/props!`);
    } catch (err) {
      toast.error(err?.message || "Shot patch failed");
    } finally {
      setPatching(false);
    }
  }

  async function handleFinalize1080p() {
    if (!activeRun) return;
    setFinalizing(true);
    try {
      const res = await api.finalizeTrailer1080p(activeRun.id);
      setActiveRun(res.run);
      await refresh();
      toast.success(`Finalized 1080p De-AI Master (${res.run.final_resolution} · ${res.run.zip_size_mb} MB .zip)!`);
    } catch (err) {
      toast.error(err?.message || "1080p Finalize failed");
    } finally {
      setFinalizing(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteTrailerRun(id);
      if (activeRun?.id === id) setActiveRun(null);
      await refresh();
      toast.success("Deleted trailer production");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Music-First Trailer Architect (v5.9)...
      </div>
    );
  }

  const soundtracks = ctx?.soundtracks || [];
  const runs = ctx?.runs || [];
  const activePrompts = activeRun?.compiled?.prompts || compiled?.prompts || {};
  const activeStageMeta = PROMPT_STAGES.find((st) => st.key === activePromptStage) || PROMPT_STAGES[0];
  const displayPrompt = activePrompts[activeStageMeta.key] || activePrompts.eight_block_sequence || "";
  const activeVideoUrl = activeRun?.final_1080p_url || activeRun?.draft_video_url || "";

  return (
    <div className="space-y-5">
      <Card className="border-amber-500/30 bg-gradient-to-br from-card via-card to-amber-500/5">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Film className="w-4 h-4 text-amber-500" />
                Music-First Game Trailer Architect &amp; 9-Block Seedance 2.5 Compiler (v9.8.0)
              </CardTitle>
              <CardDescription className="text-xs">
                Suno Style + Lyrics First · 3-Stage UE5 Character Lock (3:4 2K Face &rarr; 3-Panel Sheet &rarr; @video1/@video2) · 2-View 18% Gray Prop Sheet · Location-Without-Ref · 9-Block Seedance 2.5 · Async 480p &rarr; 1080p De-AI
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                Music-First Anchor
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30">
                2-View 18% Gray Prop
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30">
                480p Draft &rarr; 1080p De-AI
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Step 1: Music-First Soundtrack Selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {soundtracks.map((s) => {
              const active = s.id === soundtrackId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSoundtrack(s)}
                  className={`text-left p-2.5 rounded-lg border transition-all ${
                    active ? "border-amber-500 bg-amber-500/10" : "border-border/70 bg-background/60 hover:border-amber-500/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold flex items-center gap-1">
                      <Music2 className="w-3.5 h-3.5 text-amber-500" /> {s.name}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {s.music_structure.slice(0, 4).map((tag) => (
                      <span key={tag} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Trailer Title</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Hero Prop / Vehicle (Sole @image1 Ref)</label>
              <Input value={propName} onChange={(e) => setPropName(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">BPM</label>
              <Input type="number" value={bpm} onChange={(e) => setBpm(Number(e.target.value) || 110)} className="h-8 text-xs font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">@video1 Character A</label>
              <Input value={charA} onChange={(e) => setCharA(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">@video2 Character B (Phone DSP)</label>
              <Input value={charB} onChange={(e) => setCharB(e.target.value)} className="h-8 text-xs" />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                Location-Without-Reference Pure Text Description (NO location image ref!)
              </label>
              <Textarea rows={2} value={locationText} onChange={(e) => setLocationText(e.target.value)} className="text-xs" />
            </div>
          </div>

          <Button
            onClick={handleRenderDraft}
            disabled={renderingDraft}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white gap-2"
          >
            {renderingDraft ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Rendering Music-First 480p Draft &amp; 2-View 18% Gray Prop Sheet...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Step 1: Render 480p Draft + 2-View 18% Gray Prop Sheet &amp; 8-Block Sequence (v5.9)
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Side-by-side: Left = 8-Block Sequence Prompt | Right = Draft -> Critique Patch -> 1080p De-AI Theater */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-amber-500" />
                {activeStageMeta.label} Prompt
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => {
                  navigator.clipboard?.writeText(displayPrompt);
                  toast.success(`Copied ${activeStageMeta.label} Prompt`);
                }}
              >
                <Copy className="w-3 h-3" /> Copy {activeStageMeta.label}
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {PROMPT_STAGES.map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setActivePromptStage(st.key)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                    activeStageMeta.key === st.key
                      ? "bg-amber-500/20 border-amber-500 text-amber-700 dark:text-amber-300 font-semibold"
                      : "bg-muted/40 border-border text-muted-foreground hover:border-amber-500/40"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="font-mono text-[11px] bg-muted/40 p-2.5 rounded-md border max-h-[420px] overflow-y-auto whitespace-pre-wrap">
              {displayPrompt}
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-muted-foreground">
              <span className="px-1.5 py-0.5 rounded bg-muted">Face: 3:4 2K Neutral Gray</span>
              <span className="px-1.5 py-0.5 rounded bg-muted">Sheet/Prop/Loc: 16:9 2K</span>
              <span className="px-1.5 py-0.5 rounded bg-muted">Seedance 2.5: 480p Draft &rarr; 1080p</span>
              <span className="px-1.5 py-0.5 rounded bg-muted">Skill: seedance-2-5-prompter</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Film className="w-4 h-4 text-amber-500" />
                {activeRun ? activeRun.title : "Draft -> Critique -> 1080p De-AI Theater"}
              </CardTitle>
              {activeRun?.zip_url && (
                <a
                  href={activeRun.zip_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Master Kit .zip ({activeRun.zip_size_mb} MB)
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!activeRun ? (
              <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                Render a <strong>480p Draft</strong> first, patch any shot critique without touching locked assets, then click <strong>Finalize 1080p + De-AI Pass</strong>.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-mono ${
                      activeRun.status === "finalized_1080p"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    {activeRun.status === "finalized_1080p"
                      ? `1080p FINALIZED (${activeRun.final_resolution}) · De-AI LUT ✓`
                      : "480p DRAFT READY"}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {activeRun.bpm} BPM · {activeRun.measured_lufs} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {activeRun.critique_patches?.length || 0} Shot Patches
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-amber-700 dark:text-amber-300 border-amber-500/40">
                    <ShieldCheck className="w-3 h-3 mr-1" /> {activeRun.glyph_fx_id}
                  </Badge>
                </div>

                <video
                  key={activeVideoUrl}
                  src={activeVideoUrl}
                  controls
                  className="w-full aspect-video rounded-lg bg-black border"
                />

                {/* Step 2: Shot-Level Critique Patch Loop */}
                <div className="p-2.5 rounded-lg border bg-muted/30 space-y-2">
                  <div className="text-[11px] font-semibold flex items-center gap-1">
                    <Wrench className="w-3.5 h-3.5 text-amber-500" />
                    Step 2: Shot-Level Critique Patch (Edits ONLY Target Shot — Cast/Prop Locks Untouched)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={patchShotNum}
                      onChange={(e) => setPatchShotNum(Number(e.target.value))}
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs font-mono"
                    >
                      {(activeRun.compiled?.shots || []).map((s) => (
                        <option key={s.shot_num} value={s.shot_num}>
                          Shot #{s.shot_num} ({s.t_start}s-{s.t_end}s)
                        </option>
                      ))}
                    </select>
                    <Input
                      value={critiqueNote}
                      onChange={(e) => setCritiqueNote(e.target.value)}
                      className="h-8 text-xs flex-1 min-w-[180px]"
                    />
                    <Button size="sm" variant="secondary" disabled={patching} onClick={handlePatchShot} className="h-8 text-xs">
                      {patching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Patch Shot"}
                    </Button>
                  </div>
                </div>

                {/* Step 3: 1080p Finalize + De-AI Finishing Pass */}
                <Button
                  onClick={handleFinalize1080p}
                  disabled={finalizing}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2 h-9 text-xs"
                >
                  {finalizing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Upscaling to 1080p &amp; Applying De-AI Optical Depth/LUT Grade...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Step 3: Approve Draft &rarr; Finalize 1080p + De-AI Finishing Pass &amp; Master .zip
                    </>
                  )}
                </Button>

                {Array.isArray(activeRun.shot_urls) && activeRun.shot_urls.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-muted-foreground">
                      Rendered Multi-Shot Keyframes ({activeRun.visual_engine || "rtx"})
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {activeRun.shot_urls.map((sh) => (
                        <div key={sh.shot_num} className="space-y-0.5">
                          <img src={sh.url} alt={sh.title} className="w-full aspect-video object-cover rounded border" />
                          <div className="text-[9px] font-mono text-muted-foreground truncate">S{sh.shot_num}: {sh.title}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeRun.prop_sheet_url && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-muted-foreground">
                      @image1 · 2-View 18% Neutral Gray Prop Sheet (Sole Image Reference)
                    </div>
                    <img src={activeRun.prop_sheet_url} alt="2-View 18% Gray Prop Sheet" className="w-full rounded border" />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {runs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saved Trailer Productions ({runs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {runs.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border bg-muted/20 text-xs">
                <button type="button" onClick={() => setActiveRun(r)} className="text-left font-medium hover:underline">
                  {r.title} · {r.status} · {r.bpm} BPM · {r.critique_patches?.length || 0} patches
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

import { useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Film,
  Loader2,
  Mic,
  ShieldCheck,
  Shirt,
  Sparkles,
  Trash2,
  UserCheck,
  Volume2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function AvatarCloneDirectorPanel() {
  const [loading, setLoading] = useState(true);
  const [savingOutfit, setSavingOutfit] = useState(false);
  const [producing, setProducing] = useState(false);

  const [useCases, setUseCases] = useState([]);
  const [gazePresets, setGazePresets] = useState([]);
  const [twins, setTwins] = useState([]);
  const [runs, setRuns] = useState([]);
  const [activeRun, setActiveRun] = useState(null);
  const [compiled, setCompiled] = useState(null);

  // Director Controls
  const [useCaseId, setUseCaseId] = useState("studio-talking-head");
  const [twinId, setTwinId] = useState("");
  const [durationSec, setDurationSec] = useState(9);
  const [aspect, setAspect] = useState("16:9");
  const [gazeId, setGazeId] = useState("look-right-self-point");
  const [foregroundProp, setForegroundProp] = useState(
    "Matte-black broadcast podcast microphone anchored in the lower foreground"
  );
  const [outfitDesc, setOutfitDesc] = useState(
    "Navy blazer over crisp collared shirt, fitted black trousers, matte dark shoes"
  );
  const [transcript, setTranscript] = useState(
    "One of the easiest ways to tell something is AI generated is the dialogue. Specifically the flow of it... when you add real pauses and natural eye movement, nobody can tell."
  );
  const [injectPauses, setInjectPauses] = useState(true);
  const [i2vShortcut, setI2vShortcut] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getCloneDirectorContext()
      .then(async (res) => {
        if (!active) return;
        const ucs = res.use_cases || [];
        setUseCases(ucs);
        setGazePresets(res.gaze_presets || []);
        const dTwins = res.digital_twins || [];
        setTwins(dTwins);
        const bestTwin = dTwins.find((t) => t.neural_loop_url && t.neural_idle_url) || dTwins[0];
        if (bestTwin) {
          setTwinId(bestTwin.id);
          if (bestTwin.outfit_description) setOutfitDesc(bestTwin.outfit_description);
        }
        const saved = res.runs || [];
        setRuns(saved);
        if (saved[0]) setActiveRun(saved[0]);

        const cRes = await api.compileCloneTimelinePrompt({
          use_case_id: "studio-talking-head",
          twin: bestTwin || null,
          duration_sec: 9,
          aspect: "16:9",
          gaze_id: "look-right-self-point",
          inject_natural_pauses: true,
        });
        if (active) setCompiled(cRes.compiled);
      })
      .catch((err) => toast.error(err?.message || "Could not load Avatar Clone Timeline Director"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedTwin = twins.find((t) => t.id === twinId) || twins[0] || null;

  async function recompile(overrides = {}) {
    try {
      const cRes = await api.compileCloneTimelinePrompt({
        use_case_id: overrides.use_case_id ?? useCaseId,
        twin: overrides.twin ?? selectedTwin,
        duration_sec: overrides.duration_sec ?? durationSec,
        aspect: overrides.aspect ?? aspect,
        gaze_id: overrides.gaze_id ?? gazeId,
        foreground_prop: overrides.foreground_prop ?? foregroundProp,
        outfit_lock: overrides.outfit_lock ?? outfitDesc,
        transcript: overrides.transcript ?? transcript,
        inject_natural_pauses: overrides.inject_natural_pauses ?? injectPauses,
        i2v_reference_shortcut: overrides.i2v_reference_shortcut ?? i2vShortcut,
      });
      setCompiled(cRes.compiled);
    } catch {
      // ignore transient compile error
    }
  }

  function selectUseCase(uc) {
    setUseCaseId(uc.id);
    setDurationSec(uc.duration_sec);
    setAspect(uc.aspect);
    setForegroundProp(uc.foreground_prop);
    setTranscript(uc.default_script);
    recompile({
      use_case_id: uc.id,
      duration_sec: uc.duration_sec,
      aspect: uc.aspect,
      foreground_prop: uc.foreground_prop,
      transcript: uc.default_script,
    });
  }

  async function handleSaveOutfitAnchor() {
    if (!selectedTwin) return;
    setSavingOutfit(true);
    try {
      const res = await api.attachTwinOutfitAnchor({
        twin_id: selectedTwin.id,
        outfit_description: outfitDesc.trim(),
      });
      setTwins((prev) => prev.map((t) => (t.id === selectedTwin.id ? res.twin : t)));
      toast.success(`Locked Dual-Anchor Outfit onto ${res.twin.name}!`);
      recompile({ twin: res.twin, outfit_lock: outfitDesc.trim() });
    } catch (err) {
      toast.error(err?.message || "Failed to save outfit anchor");
    } finally {
      setSavingOutfit(false);
    }
  }

  async function handleProduce() {
    setProducing(true);
    try {
      const res = await api.produceCloneTimelinePack({
        use_case_id: useCaseId,
        avatar_twin_id: selectedTwin?.id || "",
        duration_sec: durationSec,
        aspect,
        gaze_id: gazeId,
        foreground_prop: foregroundProp,
        outfit_lock: outfitDesc,
        transcript,
        inject_natural_pauses: injectPauses,
        i2v_reference_shortcut: i2vShortcut,
      });
      const r = res.run;
      setActiveRun(r);
      setCompiled(r.compiled);
      setRuns((prev) => [r, ...prev.filter((x) => x.id !== r.id)]);
      toast.success(
        `Produced Clone Preview (${r.measured_lufs.toFixed(1)} LUFS) + ${r.audio_chunks.length} <=13s chunk(s) + .zip!`
      );
    } catch (err) {
      toast.error(err?.message || "Clone Director production failed");
    } finally {
      setProducing(false);
    }
  }

  async function handleDelete(id) {
    const res = await api.deleteCloneDirectorRun(id);
    const next = res.items || [];
    setRuns(next);
    if (activeRun?.id === id) setActiveRun(next[0] || null);
    toast.success("Deleted clone director pack");
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Sovereign Avatar Clone Timeline Director…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-indigo-500" />
              <CardTitle className="text-base">
                Sovereign Avatar Clone Timeline Director &amp; Dual-Anchor Outfit Lock (v5.6)
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/40">
              8-Section Timeline Prompt · Dual Face+Outfit Lock · &le;13s Smart Audio Chunker
            </Badge>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Compiles verbatim 8-section <strong>Timeline Prompts</strong> (<code>FORMAT</code> → <code>SUBJECT</code> →{" "}
            <code>WARDROBE</code> → <code>ENVIRONMENT</code> → <code>STYLE ANCHOR</code> → <code>DELIVERY</code> →{" "}
            <code>LOGIC RULE</code> → <code>ACTION</code>), locks BOTH your high-detail face selfie and full-body
            outfit against cross-shot drift, injects natural human micro-pauses, slices voiceover into{" "}
            <code>&le;13s</code> segments, and renders a live Dual-State RTX Neural Twin preview at <code>-14 LUFS</code>.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* 5 Proven Clone Use-Case Blueprints */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {useCases.map((uc) => (
              <button
                key={uc.id}
                type="button"
                onClick={() => selectUseCase(uc)}
                className={cn(
                  "rounded-lg border p-2.5 text-left transition-all cursor-pointer space-y-1",
                  useCaseId === uc.id
                    ? "border-indigo-500/70 bg-indigo-500/10"
                    : "border-border bg-background hover:border-foreground/30"
                )}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                  <span>{uc.aspect}</span>
                  <span>{uc.duration_sec}s</span>
                </div>
                <div className="text-[11px] font-semibold text-foreground leading-snug">{uc.name}</div>
              </button>
            ))}
          </div>

          {/* Dual-Anchor Identity Reference Bar (Face @image_1 + Outfit Lock @image_2) */}
          <div className="rounded-lg border border-indigo-500/35 bg-indigo-500/5 p-3 grid gap-3 md:grid-cols-12 items-center">
            <div className="md:col-span-4 flex items-center gap-2.5">
              {selectedTwin?.image_url && (
                <img
                  src={selectedTwin.image_url}
                  alt={selectedTwin.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/60 shrink-0"
                />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[10px] font-mono text-indigo-600 dark:text-indigo-300 font-bold flex items-center gap-1">
                  <UserCheck className="w-3 h-3" /> @image_1 · RAW FACE ANCHOR
                </div>
                <select
                  value={twinId}
                  onChange={(e) => {
                    setTwinId(e.target.value);
                    const found = twins.find((t) => t.id === e.target.value);
                    if (found?.outfit_description) setOutfitDesc(found.outfit_description);
                    recompile({ twin: found });
                  }}
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
                >
                  {twins.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.dual_anchor_ready ? "(Dual-Anchored ✓)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-6 space-y-1">
              <div className="text-[10px] font-mono text-amber-600 dark:text-amber-300 font-bold flex items-center gap-1">
                <Shirt className="w-3 h-3" /> @image_2 · FULL-BODY OUTFIT LOCK (STOPS WARDROBE DRIFT)
              </div>
              <Input
                value={outfitDesc}
                onChange={(e) => setOutfitDesc(e.target.value)}
                onBlur={() => recompile({ outfit_lock: outfitDesc })}
                className="h-8 text-xs"
              />
            </div>

            <div className="md:col-span-2 flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSaveOutfitAnchor}
                disabled={savingOutfit || !selectedTwin}
                className="h-8 text-xs w-full"
              >
                {savingOutfit ? <Loader2 className="w-3 h-3 animate-spin" /> : "Lock Outfit"}
              </Button>
            </div>
          </div>

          {/* Timing, Gaze & Prop Controls */}
          <div className="grid gap-3 md:grid-cols-4 text-xs">
            <div className="space-y-1">
              <label className="font-medium text-foreground">Shot Duration (&le;13s Cap)</label>
              <select
                value={durationSec}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDurationSec(v);
                  recompile({ duration_sec: v });
                }}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-mono"
              >
                {[8, 9, 10, 12, 13].map((d) => (
                  <option key={d} value={d}>
                    {d}s Single Continuous Shot
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-foreground">Aspect Ratio</label>
              <select
                value={aspect}
                onChange={(e) => {
                  setAspect(e.target.value);
                  recompile({ aspect: e.target.value });
                }}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs font-mono"
              >
                <option value="16:9">16:9 YouTube Studio</option>
                <option value="9:16">9:16 Vertical Reel / Vlog</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-foreground">Gaze &amp; Gesture Choreography</label>
              <select
                value={gazeId}
                onChange={(e) => {
                  setGazeId(e.target.value);
                  recompile({ gaze_id: e.target.value });
                }}
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
              >
                {gazePresets.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-foreground">Foreground Prop Persistence</label>
              <Input
                value={foregroundProp}
                onChange={(e) => setForegroundProp(e.target.value)}
                onBlur={() => recompile({ foreground_prop: foregroundProp })}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Spoken Script (Auto-Injects Human Micro-Pauses &amp; Slices into &le;13s Audio Chunks)
            </label>
            <Textarea
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              onBlur={() => recompile({ transcript })}
              className="text-xs leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={injectPauses}
                  onChange={(e) => {
                    setInjectPauses(e.target.checked);
                    recompile({ inject_natural_pauses: e.target.checked });
                  }}
                  className="accent-indigo-500"
                />
                <span>Inject Natural Thinking Pauses (`[pause 0.45s]`)</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={i2vShortcut}
                  onChange={(e) => {
                    setI2vShortcut(e.target.checked);
                    recompile({ i2v_reference_shortcut: e.target.checked });
                  }}
                  className="accent-indigo-500"
                />
                <span>I2V Reference Shortcut (Omit Redundant Env/Lighting)</span>
              </label>
            </div>

            <Button
              type="button"
              onClick={handleProduce}
              disabled={producing}
              className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              {producing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Rendering Clone Preview &amp; &le;13s Chunks…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Produce Clone Preview, &le;13s Audio Chunks &amp; Timeline Kit (v5.6)
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Clone Director Theater + Verbatim 8-Section Timeline Prompt */}
      <div className="grid gap-4 lg:grid-cols-12">
        {compiled && (
          <Card className="lg:col-span-6 border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">Compiled 8-Section Verbatim Timeline Prompt</CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] gap-1"
                  onClick={() => {
                    navigator.clipboard?.writeText(compiled.timeline_prompt_text || "");
                    toast.success("Copied 8-Section Timeline Prompt!");
                  }}
                >
                  <Copy className="w-3 h-3" /> Copy Prompt
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <pre className="rounded-lg border border-border bg-muted/35 p-3 text-[11px] font-mono whitespace-pre-wrap leading-relaxed text-foreground/90 max-h-[380px] overflow-y-auto">
                {compiled.timeline_prompt_text}
              </pre>
            </CardContent>
          </Card>
        )}

        {activeRun && (
          <Card className="lg:col-span-6 border-indigo-500/40 bg-card shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <CardTitle className="text-sm">{activeRun.use_case_name}</CardTitle>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      <Zap className="w-2.5 h-2.5 mr-0.5 text-amber-500" />
                      {activeRun.speech_spans} spans
                    </Badge>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      <Volume2 className="w-2.5 h-2.5 mr-0.5 text-cyan-500" />
                      {Number(activeRun.measured_lufs ?? -14).toFixed(1)} LUFS
                    </Badge>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      <ShieldCheck className="w-2.5 h-2.5 mr-0.5 text-amber-500" />
                      {activeRun.fx_id}
                    </Badge>
                  </div>
                </div>
                <a
                  href={activeRun.zip_url}
                  download
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Archive className="w-3.5 h-3.5" />
                  Kit .zip ({fmtBytes(activeRun.zip_bytes)})
                </a>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-border bg-black overflow-hidden aspect-video">
                <video
                  key={activeRun.video_url}
                  src={activeRun.video_url}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain"
                />
              </div>

              {/* <=13s Smart Audio Chunks */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-indigo-500" />
                  Exported &le;13s Audio Reference Chunks ({activeRun.audio_chunks?.length || 0})
                </div>
                {(activeRun.audio_chunks || []).map((ch) => (
                  <div
                    key={ch.chunk_index}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex items-center gap-2">
                      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 text-[10px] font-mono">
                        <Clock className="w-2.5 h-2.5 mr-0.5" />
                        Chunk #{ch.chunk_index} · {ch.actual_sec}s &le;13s ✓
                      </Badge>
                      <a href={ch.audio_url} download className="inline-flex items-center gap-1 text-primary hover:underline font-mono">
                        <Download className="w-3 h-3" /> .mp3
                      </a>
                    </div>
                    <audio src={ch.audio_url} controls className="h-7 max-w-[200px]" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {runs.length > 0 && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs">Saved Clone Timeline Packs ({runs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {runs.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 text-xs rounded border border-border px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveRun(r);
                    if (r.compiled) setCompiled(r.compiled);
                  }}
                  className="truncate text-left font-medium cursor-pointer"
                >
                  {r.use_case_name} · {r.twin_name} ({r.audio_chunks?.length || 1} chunks · {fmtBytes(r.zip_bytes)})
                </button>
                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDelete(r.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

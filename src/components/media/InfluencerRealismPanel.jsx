import { useEffect, useState } from "react";
import {
  Archive,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Film,
  Loader2,
  Mic,
  ShieldCheck,
  SlidersHorizontal,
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
import { Textarea } from "@/components/ui/textarea";

function fmtBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function InfluencerRealismPanel() {
  const [loading, setLoading] = useState(true);
  const [generatingPersona, setGeneratingPersona] = useState(false);
  const [lockingVoice, setLockingVoice] = useState(false);

  const [options, setOptions] = useState(null);
  const [ambiencePresets, setAmbiencePresets] = useState([]);
  const [lockedVoices, setLockedVoices] = useState([]);
  const [videos, setVideos] = useState([]);
  const [comfyOnline, setComfyOnline] = useState(false);
  const [personas, setPersonas] = useState([]);
  const [activePersona, setActivePersona] = useState(null);
  const [voiceRuns, setVoiceRuns] = useState([]);
  const [activeVoiceRun, setActiveVoiceRun] = useState(null);

  // Deck A: 9-Question Realism Intake
  const [intake, setIntake] = useState({
    gender: "Woman",
    age: "Early 20s",
    ethnicity: "Latin American",
    hair: "Dark brown wavy",
    unique_trait: "Freckles",
    location: "Bedroom",
    mood: "Candid",
    wardrobe: "White tank top",
    accessories: "Delicate necklace",
    product_name: "CeraVe Hydrating Cleanser",
    spoken_line: "And if you want to create an actual consistent AI influencer, watch this video.",
  });
  const [useRtxSdxl, setUseRtxSdxl] = useState(true);
  const [applyPhoneFx, setApplyPhoneFx] = useState(true);

  // Deck B: 4-Stage Voice Consistency Lock
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [voiceId, setVoiceId] = useState("en-US-JennyNeural");
  const [speechMixPct, setSpeechMixPct] = useState(85);
  const [ambiencePreset, setAmbiencePreset] = useState("cafe");
  const [ambienceDb, setAmbienceDb] = useState(-24);
  const [replacementScript, setReplacementScript] = useState(
    "And if you want to create an actual consistent AI influencer that sounds identical across every single scene, lock your voice identity locally and mix natural room ambience underneath."
  );

  useEffect(() => {
    let active = true;
    api
      .getRealismLabContext()
      .then((res) => {
        if (!active) return;
        setOptions(res.intake_options || null);
        setAmbiencePresets(res.ambience_presets || []);
        setLockedVoices(res.locked_voices || []);
        setComfyOnline(Boolean(res.comfy_online));
        const vids = res.available_videos || [];
        setVideos(vids);
        if (vids[0]) setSourceVideoUrl((prev) => prev || vids[0].url);
        const savedP = res.personas || [];
        setPersonas(savedP);
        if (savedP[0]) setActivePersona(savedP[0]);
        const savedV = res.voice_runs || [];
        setVoiceRuns(savedV);
        if (savedV[0]) setActiveVoiceRun(savedV[0]);
      })
      .catch((err) => toast.error(err?.message || "Could not load UGC Realism Lab"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function setField(key, val) {
    setIntake((prev) => ({ ...prev, [key]: val }));
  }

  async function handleGeneratePersona() {
    setGeneratingPersona(true);
    try {
      const res = await api.generateUgcRealismPersona({
        intake,
        use_rtx_sdxl: useRtxSdxl,
        apply_phone_cam_fx: applyPhoneFx,
      });
      const p = res.persona;
      setActivePersona(p);
      setPersonas((prev) => [p, ...prev.filter((x) => x.id !== p.id)]);
      toast.success(`Generated Hyper-Real UGC Persona (${p.provider} · 24mm Phone FX)!`);
    } catch (err) {
      toast.error(err?.message || "UGC Persona generation failed");
    } finally {
      setGeneratingPersona(false);
    }
  }

  async function handleDeletePersona(id) {
    const res = await api.deleteRealismPersona(id);
    const next = res.items || [];
    setPersonas(next);
    if (activePersona?.id === id) setActivePersona(next[0] || null);
    toast.success("Deleted UGC persona");
  }

  async function handleVoiceLock() {
    setLockingVoice(true);
    try {
      const res = await api.runVoiceConsistencyLock({
        title: `Voice Lock · ${ambiencePreset}`,
        source_video_url: sourceVideoUrl,
        replacement_script: replacementScript.trim(),
        voice: voiceId,
        speech_mix_pct: Number(speechMixPct) || 85,
        ambience_preset: ambiencePreset,
        ambience_db: Number(ambienceDb) || -24,
        mode: "denoise-and-lock",
      });
      const run = res.run;
      setActiveVoiceRun(run);
      setVoiceRuns((prev) => [run, ...prev.filter((x) => x.id !== run.id)]);
      toast.success(`Locked voice + ${ambiencePreset} ambience at ${run.measured_lufs.toFixed(1)} LUFS!`);
    } catch (err) {
      toast.error(err?.message || "Voice consistency lock failed");
    } finally {
      setLockingVoice(false);
    }
  }

  async function handleDeleteVoiceRun(id) {
    const res = await api.deleteVoiceConsistencyRun(id);
    const next = res.items || [];
    setVoiceRuns(next);
    if (activeVoiceRun?.id === id) setActiveVoiceRun(next[0] || null);
    toast.success("Deleted voice consistency run");
  }

  if (loading || !options) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading AI Influencer Realism Lab &amp; Voice Lock…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* DECK A: 9-Question Realism Intake & 24mm Phone-Cam Optical FX */}
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-rose-500" />
              <CardTitle className="text-base">
                9-Question AI Influencer Realism Skill &amp; 24mm Phone-Cam Optical FX Lab (v5.5)
              </CardTitle>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="text-[10px] font-mono bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40">
                Anti-AI Vocabulary Rewriter (&quot;freckles&quot; → &quot;melanin clustering&quot;)
              </Badge>
              <Badge variant="outline" className="text-[10px] font-mono">
                {comfyOnline ? "RTX SDXL Live" : "Local Canvas"} · 24mm Lens FX
              </Badge>
            </div>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Compiles a 6-anchor skin imperfection spec (pores, sebum sheen, peach fuzz, redness, healing blemish,
            melanin clustering), 3-layer lived-in background, anti-plastic negative prompt, and applies local{" "}
            <code>24mm</code> smartphone barrel distortion, corner vignetting, and indoor sensor grain.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-5 text-xs">
            {[
              { k: "gender", lbl: "1. Gender", opts: options.genders },
              { k: "age", lbl: "2. Age", opts: options.ages },
              { k: "ethnicity", lbl: "3. Ethnicity", opts: options.ethnicities },
              { k: "hair", lbl: "4. Hair", opts: options.hairs },
              { k: "unique_trait", lbl: "5. Unique Trait", opts: options.unique_traits },
              { k: "location", lbl: "6. Location", opts: options.locations },
              { k: "mood", lbl: "7. Mood", opts: options.moods },
              { k: "wardrobe", lbl: "8. Wardrobe", opts: options.wardrobes },
              { k: "accessories", lbl: "9. Accessories", opts: options.accessories },
            ].map((f) => (
              <div key={f.k} className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">{f.lbl}</label>
                <select
                  value={intake[f.k]}
                  onChange={(e) => setField(f.k, e.target.value)}
                  className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground"
                >
                  {f.opts.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Product Reference</label>
              <Input
                value={intake.product_name}
                onChange={(e) => setField("product_name", e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useRtxSdxl}
                  onChange={(e) => setUseRtxSdxl(e.target.checked)}
                  className="accent-rose-500"
                />
                <span>Generate Base Portrait on Local RTX SDXL</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyPhoneFx}
                  onChange={(e) => setApplyPhoneFx(e.target.checked)}
                  className="accent-rose-500"
                />
                <span>Apply 24mm Smartphone Optical FX (Grain + Vignette + Barrel)</span>
              </label>
            </div>

            <Button
              type="button"
              onClick={handleGeneratePersona}
              disabled={generatingPersona}
              className="gap-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold"
            >
              {generatingPersona ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Compiling Realism JSON &amp; Rendering 24mm UGC Portrait…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Hyper-Real UGC Persona + 24mm FX (v5.5)
                </>
              )}
            </Button>
          </div>

          {activePersona && (
            <div className="rounded-xl border border-rose-500/40 bg-background/80 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-semibold text-foreground">{activePersona.label}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {activePersona.provider}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    <ShieldCheck className="w-3 h-3 mr-1 text-amber-500" />
                    GlyphSmith {activePersona.fx_id}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono text-muted-foreground">
                    {(Number(activePersona.total_duration_ms || 0) / 1000).toFixed(1)}s
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1"
                    onClick={() => {
                      navigator.clipboard?.writeText(JSON.stringify(activePersona.spec, null, 2));
                      toast.success("Copied UGC Realism JSON Spec!");
                    }}
                  >
                    <Copy className="w-3 h-3" /> Copy Realism JSON
                  </Button>
                  <a
                    href={activePersona.zip_url}
                    download
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    Persona Kit .zip ({fmtBytes(activePersona.zip_bytes)})
                  </a>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-muted-foreground">RAW GENERATED PORTRAIT</div>
                    <img
                      src={activePersona.raw_image_url}
                      alt="Raw Portrait"
                      className="w-full h-64 object-cover rounded-lg border border-border bg-black"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-rose-500 font-bold">24MM PHONE-CAM OPTICAL FX</div>
                    <img
                      src={activePersona.final_image_url}
                      alt="24mm Phone FX Portrait"
                      className="w-full h-64 object-cover rounded-lg border border-rose-500/60 bg-black"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-2 text-xs">
                  {activePersona.spec?.anti_ai_rewrites?.length > 0 && (
                    <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-mono">
                      Anti-AI Rewrite Applied:{" "}
                      {activePersona.spec.anti_ai_rewrites.map((r) => `"${r.from}" → "${r.to}"`).join(" · ")}
                    </div>
                  )}
                  <div className="rounded-lg border border-border bg-muted/35 p-2.5 space-y-1">
                    <div className="text-[11px] font-semibold text-foreground">Compiled UGC Realism Prompt (6 Skin Anchors + 3-Layer Room)</div>
                    <p className="text-[11px] font-mono text-muted-foreground leading-relaxed line-clamp-5">
                      {activePersona.spec?.positive_prompt}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/35 p-2.5 space-y-1">
                    <div className="text-[11px] font-semibold text-foreground">I2V Reference Shortcut Video Prompt (Camera → Subject → Action → Audio)</div>
                    <p className="text-[11px] font-mono text-muted-foreground leading-relaxed">
                      {activePersona.spec?.video_prompts?.a_roll_i2v_shortcut}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DECK B: 4-Stage Sovereign Voice Consistency Pipeline */}
      <Card className="border-border bg-card/80">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mic className="w-5 h-5 text-cyan-500" />
              <CardTitle className="text-base">
                4-Stage Sovereign Voice Consistency Pipeline (Speech Enhance + Timbre Lock + Ambience)
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px] font-mono bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/40">
              100% Local Adobe Podcast + ElevenLabs Replacement · -14 LUFS
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Eliminates cross-model AI voice drift: spectral Speech Enhance (`75–90%` wet/dry), consistent Locked Voice
            Identity, procedural room/café/car ambience re-injection, and broadcast `-14 LUFS` video re-mux.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center gap-1">
                <Film className="w-3.5 h-3.5 text-primary" /> Target AI Clip (Vault MP4)
              </label>
              <select
                value={sourceVideoUrl}
                onChange={(e) => setSourceVideoUrl(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
              >
                {videos.length === 0 && <option value="">Auto-generate 9:16 Studio Clip</option>}
                {videos.map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.file} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Locked Target Voice Identity</label>
              <select
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
              >
                {lockedVoices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Ambience Re-Injection Preset</label>
              <select
                value={ambiencePreset}
                onChange={(e) => setAmbiencePreset(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs font-mono text-foreground"
              >
                {ambiencePresets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Consistent Dialogue Line (Locked Across Every Scene)</label>
            <Textarea
              rows={2}
              value={replacementScript}
              onChange={(e) => setReplacementScript(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <label className="inline-flex items-center gap-2 font-mono">
                <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-500" />
                <span>Speech Enhance: {speechMixPct}%</span>
                <input
                  type="range"
                  min={70}
                  max={95}
                  value={speechMixPct}
                  onChange={(e) => setSpeechMixPct(Number(e.target.value))}
                />
              </label>

              <label className="inline-flex items-center gap-2 font-mono">
                <span>Ambience: {ambienceDb} dB</span>
                <input
                  type="range"
                  min={-34}
                  max={-14}
                  value={ambienceDb}
                  onChange={(e) => setAmbienceDb(Number(e.target.value))}
                />
              </label>
            </div>

            <Button
              type="button"
              onClick={handleVoiceLock}
              disabled={lockingVoice}
              className="gap-2 bg-cyan-600 hover:bg-cyan-700 text-white font-semibold"
            >
              {lockingVoice ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Enhancing Speech, Locking Voice &amp; Mixing Ambience…
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  Run 4-Stage Voice Consistency Lock &amp; Re-Mux (v5.5)
                </>
              )}
            </Button>
          </div>

          {activeVoiceRun && (
            <div className="rounded-xl border border-cyan-500/40 bg-background/80 p-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-[260px]">
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-semibold text-foreground">{activeVoiceRun.title}</span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {Number(activeVoiceRun.measured_lufs ?? -14).toFixed(1)} LUFS
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    Speech {activeVoiceRun.speech_mix_pct}% · {activeVoiceRun.ambience_preset} ({activeVoiceRun.ambience_db} dB)
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    GlyphSmith {activeVoiceRun.fx_id}
                  </Badge>
                </div>
                <div className="text-[11px] font-mono text-muted-foreground">
                  Locked Voice: {activeVoiceRun.voice_engine} · {activeVoiceRun.duration_sec}s · {(Number(activeVoiceRun.total_duration_ms || 0) / 1000).toFixed(1)}s render
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <a
                    href={activeVoiceRun.video_url}
                    download
                    className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  >
                    <Download className="w-3.5 h-3.5" /> Voice-Locked .mp4 ({fmtBytes(activeVoiceRun.bytes)})
                  </a>
                  <audio src={activeVoiceRun.audio_url} controls className="h-8 max-w-[240px]" />
                </div>
              </div>
              <video
                key={activeVoiceRun.video_url}
                src={activeVoiceRun.video_url}
                controls
                playsInline
                preload="metadata"
                className="w-60 aspect-video rounded-lg border border-border bg-black object-contain"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Vault Cleanup */}
      {(personas.length > 0 || voiceRuns.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {personas.length > 0 && (
            <Card className="border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs">Saved UGC Realism Personas ({personas.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {personas.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 text-xs rounded border border-border px-2.5 py-1.5">
                    <button type="button" onClick={() => setActivePersona(p)} className="truncate text-left font-medium cursor-pointer">
                      {p.label}
                    </button>
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeletePersona(p.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {voiceRuns.length > 0 && (
            <Card className="border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs">Saved Voice-Locked Clips ({voiceRuns.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {voiceRuns.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-2 text-xs rounded border border-border px-2.5 py-1.5">
                    <button type="button" onClick={() => setActiveVoiceRun(v)} className="truncate text-left font-medium cursor-pointer">
                      {v.title} · {Number(v.measured_lufs ?? -14).toFixed(1)} LUFS
                    </button>
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteVoiceRun(v.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

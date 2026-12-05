import { useEffect, useState } from "react";
import {
  Download,
  Film,
  Loader2,
  Mic,
  Music2,
  Play,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  Waves,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

function WaveformBars({ peaks = [], color = "#10b981", height = 42, label = "", dbfs = null, sub = "" }) {
  const safePeaks = Array.isArray(peaks) && peaks.length > 0 ? peaks : Array(72).fill(0.04);
  const w = 360;
  const barW = w / safePeaks.length;
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-100 truncate">{label}</span>
          {sub && <span className="text-[10px] text-slate-400 font-mono truncate">{sub}</span>}
        </div>
        {dbfs !== null && (
          <span className="font-mono text-[10px] text-slate-300 shrink-0">{dbfs} dBFS</span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${w} ${height}`}
        className="w-full h-11 rounded bg-slate-950/90 border border-slate-800/80"
        preserveAspectRatio="none"
      >
        <line x1="0" y1={height / 2} x2={w} y2={height / 2} stroke="#1e293b" strokeWidth="1" />
        {safePeaks.map((p, i) => {
          const clamped = Math.max(0.04, Math.min(1, Number(p) || 0.04));
          const bh = Math.max(2, clamped * (height - 6));
          const y = (height - bh) / 2;
          return (
            <rect
              key={i}
              x={i * barW + 0.8}
              y={y}
              width={Math.max(1.5, barW - 1.6)}
              height={bh}
              rx="1"
              fill={color}
              opacity={0.45 + clamped * 0.55}
            />
          );
        })}
      </svg>
    </div>
  );
}

export default function AudioMasteringPanel() {
  const [ctx, setCtx] = useState(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("ORRIN Turbofan Broadcast Audio Master");
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");

  // CH 1: Dialogue / VO
  const [dialogueMode, setDialogueMode] = useState("neural-tts");
  const [dialogueScript, setDialogueScript] = useState(
    "Meet the ORRIN twin-spool turbofan. One hundred thirty-seven precision parts engineered locally in Blender five point three, verified with Ed25519 provenance, and mastered for broadcast launch."
  );
  const [voice, setVoice] = useState("en-US-AndrewMultilingualNeural");
  const [dialogueAudioUrl, setDialogueAudioUrl] = useState("");
  const [dialogueDb, setDialogueDb] = useState(0);

  // CH 2: Music Bed + Sidechain Ducking
  const [musicMode, setMusicMode] = useState("fraymus-band");
  const [bandLesson, setBandLesson] = useState("on-top");
  const [musicPrompt, setMusicPrompt] = useState(
    "cinematic aerospace launch soundtrack, warm analog synths, deep modern bass pulse, instrumental"
  );
  const [musicAudioUrl, setMusicAudioUrl] = useState("");
  const [musicDb, setMusicDb] = useState(-8);
  const [duckingEnabled, setDuckingEnabled] = useState(true);
  const [duckingProfile, setDuckingProfile] = useState("broadcast");

  // CH 3: Procedural Foley SFX
  const [foleyPreset, setFoleyPreset] = useState("jet-turbine-spool");
  const [foleyDb, setFoleyDb] = useState(-12);
  const [auditioningFoley, setAuditioningFoley] = useState(false);
  const [foleyPreview, setFoleyPreview] = useState(null);

  // Master Bus
  const [loudnessPreset, setLoudnessPreset] = useState("youtube-14lufs");
  const [mastering, setMastering] = useState(false);
  const [activeMaster, setActiveMaster] = useState(null);

  async function loadContext() {
    try {
      const data = await api.getAudioMasterContext();
      setCtx(data);
      const bestVid =
        (data.available_videos || []).find((v) => v.filename.includes("social_16x9_youtube_")) ||
        (data.available_videos || []).find((v) => v.filename.includes("parts_film_")) ||
        (data.available_videos || [])[0];
      if (!sourceVideoUrl && bestVid) setSourceVideoUrl(bestVid.url);
      if (!activeMaster && data.masters?.[0]) setActiveMaster(data.masters[0]);
    } catch (err) {
      toast.error(err?.message || "Failed to load Audio Mastering Studio");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAuditionFoley() {
    if (foleyPreset === "none") return;
    setAuditioningFoley(true);
    try {
      const res = await api.generateFoleyPreview({ preset_id: foleyPreset, duration_sec: 5 });
      setFoleyPreview(res);
      toast.success(`Synthesized 44.1kHz stereo Foley preview (${foleyPreset})`);
    } catch (err) {
      toast.error(err?.message || "Foley synthesis failed");
    } finally {
      setAuditioningFoley(false);
    }
  }

  async function handleMasterMix() {
    setMastering(true);
    try {
      const res = await api.masterMultiTrackAudio({
        title: title.trim() || "Broadcast Audio Master",
        source_video_url: sourceVideoUrl,
        dialogue_mode: dialogueMode,
        dialogue_script: dialogueScript.trim(),
        voice,
        dialogue_audio_url: dialogueAudioUrl,
        dialogue_db: Number(dialogueDb),
        music_mode: musicMode,
        band_lesson: bandLesson,
        music_prompt: musicPrompt.trim(),
        music_audio_url: musicAudioUrl,
        music_db: Number(musicDb),
        ducking_enabled: duckingEnabled,
        ducking_profile: duckingProfile,
        foley_preset: foleyPreset,
        foley_db: Number(foleyDb),
        loudness_preset: loudnessPreset,
      });
      setActiveMaster(res.master);
      setCtx((prev) =>
        prev
          ? { ...prev, masters: [res.master, ...(prev.masters || []).filter((m) => m.id !== res.master.id)] }
          : prev
      );
      toast.success(
        `Mastered 3-Track Broadcast Mix (${res.master.measured_lufs} LUFS${res.master.sidechain_ducking ? " · Sidechain Ducking Active" : ""}${res.master.remuxed_video_url ? " + Video Re-Muxed" : ""})!`
      );
    } catch (err) {
      toast.error(err?.message || "Audio mastering failed");
    } finally {
      setMastering(false);
    }
  }

  async function handleDeleteMaster(id) {
    try {
      await api.deleteAudioMaster(id);
      const rem = (ctx?.masters || []).filter((m) => m.id !== id);
      setCtx((prev) => (prev ? { ...prev, masters: rem } : prev));
      if (activeMaster?.id === id) setActiveMaster(rem[0] || null);
      toast.success("Deleted audio master");
    } catch (err) {
      toast.error(err?.message || "Delete failed");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading FRAYMUS v4.2 Broadcast Audio Mastering Console...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ================================================= 3-TRACK DAW MASTERING CONSOLE */}
      <Card className="border-cyan-500/40 bg-slate-950/95 text-slate-100">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
                <Sliders className="w-4 h-4" />
                FRAYMUS v4.2 · Multi-Track Broadcast Audio Mastering, Sidechain Ducking &amp; Foley Studio
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Mix Neural Dialogue + Fraymus-Band / ACE-Step Music Bed + Procedural Stereo Foley with real FFmpeg{" "}
                <code className="text-cyan-300">sidechaincompress</code> auto-ducking, EBU R128 loudness normalization, and lossless MP4 video re-mux.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className="bg-cyan-400 text-slate-950 font-bold text-[10px]">v4.2 AUDIO DAW</Badge>
              <Badge variant="outline" className="border-emerald-400/40 text-emerald-300 text-[10px]">
                FFmpeg Sidechaincompress
              </Badge>
              <Badge variant="outline" className="border-amber-400/40 text-amber-300 text-[10px]">
                EBU R128 Loudnorm
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Top Master Bus Routing Row */}
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">Master Session Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-9 bg-slate-900 border-slate-700 text-xs text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">
                Target Video for Re-Mux (Optional)
              </label>
              <select
                value={sourceVideoUrl}
                onChange={(e) => setSourceVideoUrl(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                <option value="">Audio-Only Stereo Master (.mp3)</option>
                {(ctx?.available_videos || []).map((v) => (
                  <option key={v.url} value={v.url}>
                    {v.filename} ({v.size_kb} KB)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-slate-400">EBU R128 Target Loudness</label>
              <select
                value={loudnessPreset}
                onChange={(e) => setLoudnessPreset(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-100"
              >
                {(ctx?.loudness_presets || []).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3-Channel Strip Grid */}
          <div className="grid gap-3 md:grid-cols-3">
            {/* CH 1: DIALOGUE / VO */}
            <div className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5" /> CH 1 · Dialogue / Voiceover
                </span>
                <Badge variant="outline" className="text-[10px] font-mono border-emerald-400/40 text-emerald-200">
                  {dialogueDb > 0 ? `+${dialogueDb}` : dialogueDb} dB
                </Badge>
              </div>
              <select
                value={dialogueMode}
                onChange={(e) => setDialogueMode(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="neural-tts">Neural Voiceover (Edge-TTS / SAPI)</option>
                <option value="video-original">Extract Original Video Audio</option>
                <option value="existing-audio">Existing Vault Audio File</option>
                <option value="mute">Muted</option>
              </select>

              {dialogueMode === "neural-tts" && (
                <>
                  <select
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100"
                  >
                    {(ctx?.voice_presets || []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <Textarea
                    value={dialogueScript}
                    onChange={(e) => setDialogueScript(e.target.value)}
                    className="min-h-[64px] bg-slate-950 border-slate-700 text-[11px] text-slate-100"
                  />
                </>
              )}

              {dialogueMode === "existing-audio" && (
                <select
                  value={dialogueAudioUrl}
                  onChange={(e) => setDialogueAudioUrl(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100"
                >
                  <option value="">Select audio file...</option>
                  {(ctx?.available_audio || []).map((a) => (
                    <option key={a.url} value={a.url}>
                      {a.filename} ({a.size_kb} KB)
                    </option>
                  ))}
                </select>
              )}

              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Vocal Fader (HPF 85Hz + 3.2kHz EQ + Comp)</span>
                  <span className="font-mono">{dialogueDb} dB</span>
                </div>
                <input
                  type="range"
                  min="-24"
                  max="12"
                  step="1"
                  value={dialogueDb}
                  onChange={(e) => setDialogueDb(Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>

            {/* CH 2: MUSIC BED + SIDECHAIN DUCKING */}
            <div className="rounded-xl border border-cyan-500/35 bg-slate-900/75 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5" /> CH 2 · Music Bed + Sidechain
                </span>
                <Badge variant="outline" className="text-[10px] font-mono border-cyan-400/40 text-cyan-200">
                  {musicDb > 0 ? `+${musicDb}` : musicDb} dB
                </Badge>
              </div>
              <select
                value={musicMode}
                onChange={(e) => setMusicMode(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="fraymus-band">Fraymus-Band Listening-Clock Groove (Instant)</option>
                <option value="ace-step-gpu">
                  Local RTX ACE-Step 1.5 Music {ctx?.ace_step_online ? "(Online)" : "(Fallback -> Band)"}
                </option>
                <option value="existing-audio">Existing Vault Music File</option>
                <option value="mute">Muted</option>
              </select>

              {musicMode === "fraymus-band" && (
                <select
                  value={bandLesson}
                  onChange={(e) => setBandLesson(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100"
                >
                  {(ctx?.band_lessons || []).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              )}

              {musicMode === "ace-step-gpu" && (
                <Textarea
                  value={musicPrompt}
                  onChange={(e) => setMusicPrompt(e.target.value)}
                  className="min-h-[54px] bg-slate-950 border-slate-700 text-[11px] text-slate-100"
                />
              )}

              {musicMode === "existing-audio" && (
                <select
                  value={musicAudioUrl}
                  onChange={(e) => setMusicAudioUrl(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100"
                >
                  <option value="">Select music file...</option>
                  {(ctx?.available_audio || []).map((a) => (
                    <option key={a.url} value={a.url}>
                      {a.filename} ({a.size_kb} KB)
                    </option>
                  ))}
                </select>
              )}

              <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/25 p-2 space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] text-cyan-200 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={duckingEnabled}
                    onChange={(e) => setDuckingEnabled(e.target.checked)}
                    className="rounded border-cyan-500"
                  />
                  Auto Sidechain Ducking Under Dialogue
                </label>
                {duckingEnabled && (
                  <select
                    value={duckingProfile}
                    onChange={(e) => setDuckingProfile(e.target.value)}
                    className="w-full rounded border border-cyan-500/40 bg-slate-950 px-2 py-1 text-[11px] text-cyan-100"
                  >
                    {(ctx?.ducking_profiles || []).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1 pt-0.5">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Music Bed Fader</span>
                  <span className="font-mono">{musicDb} dB</span>
                </div>
                <input
                  type="range"
                  min="-24"
                  max="6"
                  step="1"
                  value={musicDb}
                  onChange={(e) => setMusicDb(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>

            {/* CH 3: PROCEDURAL FOLEY SFX */}
            <div className="rounded-xl border border-amber-500/35 bg-slate-900/75 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Waves className="w-3.5 h-3.5" /> CH 3 · Procedural Foley SFX
                </span>
                <Badge variant="outline" className="text-[10px] font-mono border-amber-400/40 text-amber-200">
                  {foleyDb > 0 ? `+${foleyDb}` : foleyDb} dB
                </Badge>
              </div>
              <select
                value={foleyPreset}
                onChange={(e) => setFoleyPreset(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
              >
                {(ctx?.foley_presets || []).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-slate-400 leading-snug">
                {(ctx?.foley_presets || []).find((f) => f.id === foleyPreset)?.summary}
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={auditioningFoley || foleyPreset === "none"}
                onClick={handleAuditionFoley}
                className="w-full h-7 text-[11px] border-amber-400/50 text-amber-200 gap-1.5"
              >
                {auditioningFoley ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                Audition 44.1kHz Procedural Foley
              </Button>

              {foleyPreview && (
                <audio src={foleyPreview.audio_url} controls className="w-full h-8" />
              )}

              <div className="space-y-1 pt-0.5">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Foley SFX Bed Fader</span>
                  <span className="font-mono">{foleyDb} dB</span>
                </div>
                <input
                  type="range"
                  min="-30"
                  max="6"
                  step="1"
                  value={foleyDb}
                  onChange={(e) => setFoleyDb(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-[11px] text-slate-400">
              Master Bus applies EBU R128 loudness normalization, true-peak limiting (-1.5 dBTP), GlyphSmith Ed25519 stamping, and real 72-bar PCM waveform analysis.
            </div>
            <Button
              onClick={handleMasterMix}
              disabled={mastering}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs gap-2 px-5"
            >
              {mastering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4" />}
              {mastering
                ? "Mastering 3-Track Sidechain Mix & Re-Muxing..."
                : "Master 3-Track Sidechain Mix & Re-Mux Video (v4.2)"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ================================================= 4-LANE WAVEFORM ANALYZER & MASTERED THEATER */}
      {activeMaster && (
        <Card className="border-emerald-500/40 bg-slate-950/95 text-slate-100">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2 text-emerald-300">
                  <Volume2 className="w-4 h-4" />
                  Broadcast Master Ready: {activeMaster.title}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-1">
                  <Badge className="bg-emerald-500 text-slate-950 font-bold text-[10px]">
                    {activeMaster.measured_lufs} LUFS · TP {activeMaster.measured_true_peak} dBTP
                  </Badge>
                  {activeMaster.sidechain_ducking && (
                    <Badge variant="outline" className="border-cyan-400/50 text-cyan-200 text-[10px]">
                      SIDECHAIN DUCKING: {activeMaster.ducking_profile.toUpperCase()}
                    </Badge>
                  )}
                  <Badge variant="outline" className="border-indigo-400/40 text-indigo-200 font-mono text-[10px]">
                    <ShieldCheck className="w-3 h-3 mr-1" /> GlyphSmith {activeMaster.fx_id}
                  </Badge>
                  <span className="font-mono text-[11px]">
                    {activeMaster.duration_sec}s · {(activeMaster.render_ms / 1000).toFixed(1)}s render
                  </span>
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <a
                  href={activeMaster.mastered_audio_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-emerald-200 hover:bg-emerald-500/25 font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Master MP3 (256k)
                </a>
                {activeMaster.remuxed_video_url && (
                  <a
                    href={activeMaster.remuxed_video_url}
                    download
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1 text-slate-950 hover:bg-emerald-400 font-bold"
                  >
                    <Film className="w-3.5 h-3.5" /> Download Mastered MP4
                  </a>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] items-start">
              {/* 4-Lane Real PCM SVG Waveform Console */}
              <div className="space-y-2">
                <WaveformBars
                  peaks={activeMaster.tracks?.dialogue?.peaks}
                  color="#10b981"
                  label="CH 1 · Dialogue / Voiceover"
                  sub={`${activeMaster.tracks?.dialogue?.engine} (${activeMaster.tracks?.dialogue?.gain_db} dB)`}
                  dbfs={activeMaster.tracks?.dialogue?.peak_dbfs}
                />
                <WaveformBars
                  peaks={activeMaster.tracks?.music?.peaks}
                  color="#22d3ee"
                  label="CH 2 · Music Bed (Sidechain Keyed)"
                  sub={`${activeMaster.tracks?.music?.engine} (${activeMaster.tracks?.music?.gain_db} dB)`}
                  dbfs={activeMaster.tracks?.music?.peak_dbfs}
                />
                <WaveformBars
                  peaks={activeMaster.tracks?.foley?.peaks}
                  color="#f59e0b"
                  label="CH 3 · Procedural Foley SFX"
                  sub={`${activeMaster.tracks?.foley?.preset} (${activeMaster.tracks?.foley?.gain_db} dB)`}
                  dbfs={activeMaster.tracks?.foley?.peak_dbfs}
                />
                <WaveformBars
                  peaks={activeMaster.tracks?.master?.peaks}
                  color="#a855f7"
                  label={`MASTER BUS · EBU R128 (${activeMaster.measured_lufs} LUFS)`}
                  sub={activeMaster.sidechain_ducking ? "Sidechain Duck Active" : "Direct Mix"}
                  dbfs={activeMaster.tracks?.master?.peak_dbfs}
                />
              </div>

              {/* Mastered Video & Stereo Audio Theater */}
              <div className="space-y-3">
                {activeMaster.remuxed_video_url && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-emerald-300">Broadcast-Mastered Cinema MP4</span>
                      <span className="font-mono text-slate-400">256k AAC · {activeMaster.measured_lufs} LUFS</span>
                    </div>
                    <video
                      src={activeMaster.remuxed_video_url}
                      controls
                      playsInline
                      className="w-full aspect-video rounded-lg bg-black"
                    />
                  </div>
                )}

                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold text-purple-300">Standalone Stereo Master Audio</div>
                  <audio src={activeMaster.mastered_audio_url} controls className="w-full h-9" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ================================================= SAVED AUDIO MASTERS VAULT */}
      {(ctx?.masters || []).length > 0 && (
        <Card className="border-slate-800 bg-slate-950/90 text-slate-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-slate-200">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Saved Broadcast Audio Masters ({ctx.masters.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2.5 md:grid-cols-3">
              {ctx.masters.map((m) => (
                <div
                  key={m.id}
                  onClick={() => setActiveMaster(m)}
                  className={`cursor-pointer rounded-lg border p-2.5 transition-colors ${
                    activeMaster?.id === m.id
                      ? "border-cyan-400 bg-cyan-500/10"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">{m.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {m.measured_lufs} LUFS · {m.duration_sec}s ·{" "}
                        {m.sidechain_ducking ? `duck:${m.ducking_profile}` : "no-duck"}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-slate-400 hover:text-rose-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteMaster(m.id);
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

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Disc3,
  Download,
  Film,
  KeyRound,
  Loader2,
  Music,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
  UserCheck,
  Volume2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  AVATAR_EMOTIONS,
  AVATAR_RIGS,
  AVATAR_STAGES,
  drawAvatarRig,
  drawBroadcastStage,
  sampleVisemeAtTime,
} from "@/lib/avatarRig";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const EMOJIS = ["🎬", "⚡", "🔐", "🎵", "🔥", "👁️"];

export default function BroadcastBandGlyphPanel({ capabilities }) {
  // 1. Sovereign Avatar Animation & LooseScrew 60FPS Broadcast Deck state (v2.9.0)
  const canvasRef = useRef(null);
  const audioElRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const customAvatarImgRef = useRef(null);
  const visemesRef = useRef([]);

  const [avatarRig, setAvatarRig] = useState("cyber-host");
  const [avatarEmotion, setAvatarEmotion] = useState("neutral");
  const [avatarStage, setAvatarStage] = useState("fraymus-portal");
  const [avatarVoice, setAvatarVoice] = useState("en-US-AndrewMultilingualNeural");
  const [avatarAspect, setAvatarAspect] = useState("16:9");
  const [avatarBandBed, setAvatarBandBed] = useState("shuffle");
  const [avatarCaptionStyle, setAvatarCaptionStyle] = useState("gold-karaoke");
  const [portraitUrl, setPortraitUrl] = useState("");
  const [generatingPortrait, setGeneratingPortrait] = useState(false);

  const [deckAudioUrl, setDeckAudioUrl] = useState("");
  const [deckLabel, setDeckLabel] = useState("LOOSESCREW // SOVEREIGN AVATAR STUDIO v2.9");
  const [broadcastLine, setBroadcastLine] = useState(
    "Welcome to FRAYMUS Sovereign Studio. Multi-rig viseme lip-sync, listening-clock grooves, and broadcast-mastered cinema running 100 percent locally."
  );
  const [speakingNeural, setSpeakingNeural] = useState(false);
  const [visemeCount, setVisemeCount] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordedWebmUrl, setRecordedWebmUrl] = useState("");
  const [renderingMp4, setRenderingMp4] = useState(false);
  const [renderedAvatarMp4, setRenderedAvatarMp4] = useState(null);

  // 2. Fraymus-Band state
  const [lessonId, setLessonId] = useState("shuffle");
  const [bandBpm, setBandBpm] = useState(92);
  const [bandBars, setBandBars] = useState(8);
  const [bandPull, setBandPull] = useState(0.45);
  const [bandLoading, setBandLoading] = useState(false);
  const [bandResult, setBandResult] = useState(null);

  // 3. GlyphSmith Stego state
  const [glyphEmoji, setGlyphEmoji] = useState("🎬");
  const [glyphTitle, setGlyphTitle] = useState("Neon Tokyo Sovereign Studio");
  const [glyphAuthor, setGlyphAuthor] = useState("eyeoverthink");
  const [glyphNote, setGlyphNote] = useState("Original RTX 5070 local production · Apache-2.0");
  const [stamping, setStamping] = useState(false);
  const [stampResult, setStampResult] = useState(null);
  const [verifyInput, setVerifyInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  const voicePresets = capabilities?.voice_presets || [
    { id: "en-US-AndrewMultilingualNeural", label: "Andrew · Documentary Male (Warm)" },
    { id: "en-US-AvaMultilingualNeural", label: "Ava · Editorial Female (Crisp)" },
    { id: "en-US-BrianMultilingualNeural", label: "Brian · Deep Storyteller" },
    { id: "en-US-EmmaMultilingualNeural", label: "Emma · Modern Tech Host" },
    { id: "en-GB-RyanNeural", label: "Ryan · British Cinema Narrator" },
  ];

  const bandLessons = capabilities?.band_lessons || [
    { id: "shuffle", name: "Shuffle Pocket (92 BPM)", tempo: 92, description: "Triplet swing groove ('p.nn.np.nn.n')." },
    { id: "laid-back", name: "Laid-Back Neo-Soul (84 BPM)", tempo: 84, description: "Behind-the-beat pocket." },
    { id: "on-top", name: "On-Top Driving Pulse (118 BPM)", tempo: 118, description: "Forward-leaning drive." },
    { id: "first", name: "First Studio Groove (100 BPM)", tempo: 100, description: "Balanced 4-bar studio pocket." },
  ];

  function ensureAudioAnalyser() {
    const audioEl = audioElRef.current;
    if (!audioEl) return;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaElementSource(audioEl);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
  }

  // 60FPS Multi-Rig Avatar & Stage Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const freqData = new Uint8Array(64);
    let raf = 0;
    const t0 = performance.now();

    const activeEmo = AVATAR_EMOTIONS.find((e) => e.id === avatarEmotion) || AVATAR_EMOTIONS[0];

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const t = (now - t0) / 1000;
      const audioEl = audioElRef.current;
      const isPlaying = Boolean(audioEl && !audioEl.paused && audioEl.duration > 0);

      let energy = 0;
      let viseme = { shape: "SIL", open: 0, wide: 0.5, round: 0, emphasis: 0 };

      if (isPlaying && visemesRef.current.length > 0) {
        viseme = sampleVisemeAtTime(visemesRef.current, audioEl.currentTime);
      }

      if (analyserRef.current && isPlaying) {
        analyserRef.current.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < 64; i++) sum += freqData[i];
        energy = sum / (64 * 255);
      } else if (isPlaying) {
        energy = viseme.shape === "SIL" ? 0.18 : 0.28 + viseme.open * 0.55;
        for (let i = 0; i < 64; i++) {
          freqData[i] = Math.round(energy * 210 * (1 - i / 78) * (0.5 + 0.5 * Math.abs(Math.sin(t * 10 + i * 0.35))));
        }
      } else {
        for (let i = 0; i < 64; i++) {
          const wave = Math.abs(Math.sin(t * 2.6 + i * 0.22)) * 56;
          freqData[i] = Math.round(wave * (1 - i / 84));
        }
        energy = 0.14;
      }

      // 1. Animated Stage Backdrop
      drawBroadcastStage(ctx, W, H, t, {
        stage: avatarStage,
        energy,
        accent: activeEmo.accent,
      });

      // 2. Articulated Avatar Rig (Cyber-Host / Holo-Oracle / Retro-8 / AI Portrait)
      const avatarX = avatarStage === "chroma-alpha" ? W * 0.5 : W * 0.64;
      drawAvatarRig(ctx, {
        rig: avatarRig,
        emotion: avatarEmotion,
        cx: avatarX,
        cy: H * 0.44,
        scale: 1.08,
        t,
        energy,
        viseme,
        customImage: customAvatarImgRef.current,
      });

      // 3. 64-Band WebAudio FFT Spectrum Analyzer
      const barW = W / 64;
      for (let i = 0; i < 64; i++) {
        const val = freqData[i] / 255;
        const bh = Math.max(3, val * (H * 0.25));
        ctx.fillStyle = i < 20 ? activeEmo.accent : i < 44 ? "#ffb800" : "#ff2a6d";
        ctx.fillRect(i * barW + 1, H - bh - 12, Math.max(2, barW - 2.5), bh);
      }

      // 4. Broadcast HUD Header Bar
      ctx.fillStyle = "rgba(5, 7, 12, 0.78)";
      ctx.fillRect(16, 14, W - 32, 32);
      ctx.strokeStyle = `${activeEmo.accent}55`;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(16, 14, W - 32, 32);
      ctx.fillStyle = activeEmo.accent;
      ctx.font = "bold 12px Consolas, monospace";
      ctx.fillText(deckLabel.slice(0, 56), 28, 34);

      const statusText = recording
        ? "● REC 60FPS"
        : `60FPS · ${avatarRig.toUpperCase()} · ${viseme.shape}`;
      ctx.fillStyle = recording ? "#ff2a6d" : "#ffb800";
      ctx.fillText(statusText, W - Math.max(195, statusText.length * 7.6 + 24), 34);
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [avatarRig, avatarEmotion, avatarStage, deckLabel, recording]);

  function loadImageOntoRig(src) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      customAvatarImgRef.current = img;
      setAvatarRig("ai-portrait");
    };
    img.src = src;
  }

  function handleCustomAvatar(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      loadImageOntoRig(String(reader.result || ""));
      toast.success("Loaded custom PNG onto AI Portrait Avatar Rig");
    };
    reader.readAsDataURL(file);
  }

  async function handleGenerateAiPortrait() {
    setGeneratingPortrait(true);
    try {
      const res = await api.generateAvatarPortrait({
        prompt: "sovereign creative studio host in dark tactical cap and sleek headphones, neon cyan rim light, warm studio bokeh",
        style: "cyber-portrait",
      });
      setPortraitUrl(res.portrait_url);
      loadImageOntoRig(res.portrait_url);
      toast.success(`Generated AI Host Portrait (${res.provider}) and activated AI Portrait Rig!`);
    } catch (err) {
      toast.error(err?.message || "AI Portrait generation failed");
    } finally {
      setGeneratingPortrait(false);
    }
  }

  async function handleSpeakNeuralLipSync() {
    if (!broadcastLine.trim()) {
      toast.error("Enter a host script line first");
      return;
    }
    setSpeakingNeural(true);
    try {
      const res = await api.speakAvatar({
        text: broadcastLine.trim(),
        voice: avatarVoice,
      });
      visemesRef.current = res.visemes || [];
      setVisemeCount(res.viseme_count || 0);
      setDeckAudioUrl(res.audio_url);
      setDeckLabel(`LOOSESCREW // NEURAL LIP-SYNC (${res.viseme_count} VISEMES)`);
      setTimeout(() => {
        ensureAudioAnalyser();
        audioElRef.current?.play().catch(() => {});
      }, 120);
      toast.success(`Synthesized neural voiceover (${res.duration_sec}s · ${res.viseme_count} viseme keyframes)!`);
    } catch (err) {
      toast.error(err?.message || "Neural lip-sync synthesis failed");
    } finally {
      setSpeakingNeural(false);
    }
  }

  async function handleRenderAvatarMp4() {
    if (!broadcastLine.trim()) {
      toast.error("Enter a host script line to render");
      return;
    }
    setRenderingMp4(true);
    try {
      const res = await api.renderAvatarVideo({
        title: deckLabel.replace(/^LOOSESCREW\s*\/\/\s*/i, "") || "Sovereign Avatar Broadcast",
        script: broadcastLine.trim(),
        rig: avatarRig,
        emotion: avatarEmotion,
        stage: avatarStage,
        aspect: avatarAspect,
        voice: avatarVoice,
        caption_style: avatarCaptionStyle,
        band_lesson: avatarBandBed,
        portrait_url: portraitUrl,
      });
      setRenderedAvatarMp4(res);
      toast.success(
        `Rendered 30fps Avatar Broadcast MP4 (${res.width}×${res.height} · ${res.ebur128?.integrated_lufs ?? -14} LUFS)!`
      );
    } catch (err) {
      toast.error(err?.message || "Avatar MP4 render failed");
    } finally {
      setRenderingMp4(false);
    }
  }

  function handleToggleRecord() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = canvas.captureStream(60);
      const mr = new MediaRecorder(stream, { mimeType: "video/webm" });
      recordedChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        setRecordedWebmUrl(URL.createObjectURL(blob));
        toast.success("Captured 60FPS LooseScrew Broadcast WebM clip!");
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch (err) {
      toast.error(err?.message || "MediaRecorder unavailable in this browser");
    }
  }

  // Fraymus-Band Jam Handler
  async function handleBandJam() {
    setBandLoading(true);
    try {
      const res = await api.jamFraymusBand({
        lesson_id: lessonId,
        tempo_bpm: Number(bandBpm) || 92,
        bars: Number(bandBars) || 8,
        entrainment: Number(bandPull) || 0.45,
      });
      setBandResult(res);
      toast.success(`Fraymus-Band recorded "${res.lesson_name}" (${res.duration_sec}s stereo WAV)!`);
    } catch (err) {
      toast.error(err?.message || "Fraymus-Band jam failed");
    } finally {
      setBandLoading(false);
    }
  }

  function sendBandToDeck(url, name) {
    visemesRef.current = [];
    setDeckAudioUrl(url);
    setDeckLabel(`LOOSESCREW // FRAYMUS-BAND: ${name.toUpperCase()}`);
    setTimeout(() => {
      ensureAudioAnalyser();
      audioElRef.current?.play().catch(() => {});
    }, 100);
    toast.success("Loaded Fraymus-Band WAV onto LooseScrew 60FPS Deck");
  }

  // GlyphSmith Stamp & Verify Handlers
  async function handleStampGlyph() {
    setStamping(true);
    try {
      const res = await api.stampGlyph({
        emoji: glyphEmoji,
        title: glyphTitle.trim(),
        author: glyphAuthor.trim(),
        note: glyphNote.trim(),
      });
      setStampResult(res);
      setVerifyInput(`${res.stamped_glyph} ${glyphTitle.trim()}`);
      toast.success(`Stamped ${res.hidden_bytes}-byte Ed25519 seal invisibly inside ${res.emoji}`);
    } catch (err) {
      toast.error(err?.message || "GlyphSmith stamp failed");
    } finally {
      setStamping(false);
    }
  }

  async function handleVerifyGlyph() {
    if (!verifyInput.trim()) return;
    setVerifying(true);
    try {
      const res = await api.verifyGlyph(verifyInput);
      setVerifyResult(res);
      if (res.ok && res.signature_valid) toast.success("Ed25519 GlyphSmith Ownership Seal VERIFIED!");
      else if (res.found) toast.info("Hidden payload extracted");
      else toast.error("No hidden GlyphSmith seal found");
    } catch (err) {
      toast.error(err?.message || "Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* 1. SOVEREIGN AVATAR ANIMATION & LOOSESCREW 60FPS BROADCAST STUDIO (v2.9.0) */}
      <Card className="border-cyan-500/35 bg-[#070a10] text-slate-100">
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
              <Radio className="w-4 h-4 text-cyan-400" />
              Sovereign Avatar Animation &amp; looseScrew 60FPS Broadcast Studio
              <Badge variant="outline" className="text-[10px] font-mono border-cyan-500/40 text-cyan-300">
                v2.9 · 7-Viseme Lip-Sync
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              4 animated avatar rigs, 5 emotion states, 4 live broadcast stages, Microsoft Neural Voiceover + exact WordBoundary viseme lip-sync, 1-click AI Host Portrait, and deterministic 30fps H.264 MP4 export.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={generatingPortrait}
              onClick={handleGenerateAiPortrait}
              className="gap-1.5 text-xs border-amber-500/40 bg-amber-950/30 text-amber-200 hover:bg-amber-900/40"
            >
              {generatingPortrait ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              AI Host Portrait
            </Button>
            <label className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-950/40 px-2.5 py-1.5 text-[11px] font-medium text-cyan-200 cursor-pointer hover:bg-cyan-900/50">
              <Upload className="w-3.5 h-3.5" />
              PNG Avatar
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleCustomAvatar(e.target.files?.[0])} />
            </label>
            <Button
              type="button"
              size="sm"
              variant={recording ? "destructive" : "secondary"}
              onClick={handleToggleRecord}
              className="gap-1.5 text-xs"
            >
              {recording ? <Square className="w-3.5 h-3.5" /> : <Disc3 className="w-3.5 h-3.5" />}
              {recording ? "Stop Rec" : "Rec 60FPS WebM"}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5">
          {/* Rig Selector Grid */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {AVATAR_RIGS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setAvatarRig(r.id)}
                className={cn(
                  "rounded-lg border p-2 text-left transition-all",
                  avatarRig === r.id
                    ? "border-cyan-400 bg-cyan-950/50 ring-1 ring-cyan-400/70"
                    : "border-slate-800 bg-slate-950/70 hover:border-slate-600"
                )}
              >
                <div className="text-xs font-semibold text-cyan-100 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                  {r.name}
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{r.tagline}</p>
              </button>
            ))}
          </div>

          {/* Emotion + Stage Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono uppercase text-slate-400 mr-1">Mood:</span>
              {AVATAR_EMOTIONS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setAvatarEmotion(e.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-full border font-medium transition-colors",
                    avatarEmotion === e.id
                      ? "border-cyan-400 bg-cyan-500/20 text-white"
                      : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500"
                  )}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-1.5"
                    style={{ backgroundColor: e.accent }}
                  />
                  {e.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono uppercase text-slate-400 mr-1">Stage:</span>
              {AVATAR_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setAvatarStage(st.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-md border font-mono text-[10px] transition-colors",
                    avatarStage === st.id
                      ? "border-amber-400 bg-amber-500/20 text-amber-200"
                      : "border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500"
                  )}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* 60FPS Live Canvas */}
          <canvas
            ref={canvasRef}
            width={960}
            height={420}
            className="w-full rounded-lg border border-cyan-500/35 bg-[#05070a] shadow-[0_0_24px_rgba(0,243,255,0.12)]"
          />

          {/* Host Script + Neural Lip-Sync & MP4 Export Controls */}
          <Textarea
            value={broadcastLine}
            onChange={(e) => setBroadcastLine(e.target.value)}
            className="min-h-[64px] bg-slate-950 border-slate-700 text-slate-100 text-xs"
            placeholder="Write host script for real Neural Voiceover + 7-shape Viseme Lip-Sync & 30fps MP4 Broadcast Export..."
          />

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <select
              value={avatarVoice}
              onChange={(e) => setAvatarVoice(e.target.value)}
              className="h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
            >
              {voicePresets.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            <select
              value={avatarAspect}
              onChange={(e) => setAvatarAspect(e.target.value)}
              className="h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
            >
              <option value="16:9">16:9 Widescreen (1280×720)</option>
              <option value="9:16">9:16 Vertical (720×1280)</option>
              <option value="1:1">1:1 Square (720×720)</option>
            </select>
            <select
              value={avatarBandBed}
              onChange={(e) => setAvatarBandBed(e.target.value)}
              className="h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
            >
              <option value="shuffle">Bed: Fraymus-Band Shuffle</option>
              <option value="laid-back">Bed: Fraymus-Band Neo-Soul</option>
              <option value="on-top">Bed: Fraymus-Band Driving</option>
              <option value="none">Bed: Voice Only (Clean)</option>
            </select>
            <select
              value={avatarCaptionStyle}
              onChange={(e) => setAvatarCaptionStyle(e.target.value)}
              className="h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
            >
              <option value="gold-karaoke">Captions: Gold Pop Karaoke</option>
              <option value="minimal-editorial">Captions: Minimal Editorial</option>
              <option value="bold-box">Captions: Bold Social Box</option>
              <option value="none">Captions: Off</option>
            </select>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button
              type="button"
              size="sm"
              disabled={speakingNeural || renderingMp4}
              onClick={handleSpeakNeuralLipSync}
              className="gap-1.5 bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold"
            >
              {speakingNeural ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
              Speak Neural VO + Viseme Lip-Sync {visemeCount > 0 ? `(${visemeCount} keys)` : ""}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={renderingMp4 || speakingNeural}
              onClick={handleRenderAvatarMp4}
              className="gap-1.5 bg-amber-500 text-slate-950 hover:bg-amber-400 font-semibold"
            >
              {renderingMp4 ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
              Render 30fps Avatar Broadcast MP4 (-14 LUFS)
            </Button>
          </div>

          <audio
            ref={audioElRef}
            src={deckAudioUrl || undefined}
            controls
            crossOrigin="anonymous"
            onPlay={ensureAudioAnalyser}
            className="w-full h-9"
          />

          {renderedAvatarMp4 && (
            <div className="rounded-xl border border-amber-500/40 bg-slate-950/85 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-amber-300">
                  <Film className="w-4 h-4" />
                  30fps Avatar Broadcast MP4 Ready
                  <Badge variant="outline" className="font-mono text-[10px] border-cyan-500/40 text-cyan-200">
                    {renderedAvatarMp4.width}×{renderedAvatarMp4.height} · {renderedAvatarMp4.viseme_count} visemes
                  </Badge>
                  {renderedAvatarMp4.ebur128?.integrated_lufs != null && (
                    <Badge variant="outline" className="font-mono text-[10px] border-emerald-500/40 text-emerald-300">
                      {renderedAvatarMp4.ebur128.integrated_lufs} LUFS
                    </Badge>
                  )}
                </div>
                <a
                  href={renderedAvatarMp4.video_url}
                  download
                  className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Download className="w-3.5 h-3.5" /> Download MP4
                </a>
              </div>
              <video
                key={renderedAvatarMp4.video_url}
                src={renderedAvatarMp4.video_url}
                controls
                className="mx-auto max-h-[380px] rounded-lg bg-black shadow-lg"
              />
            </div>
          )}

          {recordedWebmUrl && (
            <div className="flex items-center justify-between rounded-md border border-cyan-500/35 bg-slate-900/70 px-3 py-2 text-xs">
              <span className="text-cyan-200">60FPS Live Canvas Capture Ready</span>
              <a
                href={recordedWebmUrl}
                download="loosescrew-broadcast-60fps.webm"
                className="inline-flex items-center gap-1 font-medium text-amber-400 hover:underline"
              >
                <Download className="w-3.5 h-3.5" /> Download WebM
              </a>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. FRAYMUS-BAND AUTONOMOUS LISTENING-CLOCK GROOVE ENGINE */}
      <Card className="border-engine-border/35">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Music className="w-4 h-4 text-primary" />
            Fraymus-Band · Autonomous Listening-Clock Groove Engine
          </CardTitle>
          <CardDescription className="text-xs">
            Abstracted from <strong>fraymus-band</strong>: 4 independent musician clocks (Drummer, Hats, Bass, Keys) listening across a 30ms room with real phase entrainment—preallocated stereo buffers rendered to 44.1kHz 16-bit PCM WAV in milliseconds.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {bandLessons.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setLessonId(l.id);
                  setBandBpm(l.tempo);
                }}
                className={cn(
                  "rounded-lg border p-2.5 text-left transition-all space-y-1",
                  lessonId === l.id
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border bg-card hover:bg-muted/40"
                )}
              >
                <div className="text-xs font-semibold text-foreground">{l.name}</div>
                <p className="text-[11px] text-muted-foreground leading-snug">{l.description}</p>
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-muted-foreground">Tempo (BPM)</label>
              <Input type="number" min={60} max={160} value={bandBpm} onChange={(e) => setBandBpm(e.target.value)} className="text-xs font-mono" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-muted-foreground">Bars</label>
              <Input type="number" min={4} max={16} value={bandBars} onChange={(e) => setBandBars(e.target.value)} className="text-xs font-mono" />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-muted-foreground">Room Entrainment Pull ({bandPull})</label>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={bandPull}
                onChange={(e) => setBandPull(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
          </div>

          <Button onClick={handleBandJam} disabled={bandLoading} className="w-full gap-1.5">
            {bandLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Jam Live Session &amp; Render Stereo 16-bit PCM WAV
          </Button>

          {bandResult && (
            <div className="rounded-lg border border-stack-border/40 bg-secondary/35 p-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="font-mono text-[10px] bg-stack-bg text-stack-fg">
                    {bandResult.lesson_name} · {bandResult.duration_sec}s
                  </Badge>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    30ms Room · Pocket Locked
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 text-xs gap-1"
                    onClick={() => sendBandToDeck(bandResult.wav_url, bandResult.lesson_name)}
                  >
                    <Play className="w-3 h-3" /> Send to LooseScrew 60FPS Deck
                  </Button>
                  <a href={bandResult.wav_url} download className="text-xs font-medium text-primary hover:underline">
                    WAV ↓
                  </a>
                </div>
              </div>
              <audio src={bandResult.wav_url} controls className="w-full h-9" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(bandResult.entrainment_telemetry?.mean_offset_ms || {}).map(([player, ms]) => (
                  <div key={player} className="rounded border border-border bg-card px-2 py-1.5 font-mono text-[10px] flex justify-between">
                    <span className="capitalize text-muted-foreground">{player}</span>
                    <span className="text-foreground font-semibold">±{ms}ms</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. GLYPHSMITH — INVISIBLE ED25519 EMOJI STEGANOGRAPHY WATERMARKING */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-primary" />
            GlyphSmith · Invisible Ed25519 Emoji Stego Watermarking
          </CardTitle>
          <CardDescription className="text-xs">
            Abstracted from <strong>glyphsmith</strong>: encodes a signed Ed25519 ownership seal invisibly inside a single emoji using 256 Unicode Variation Selectors (<code>U+FE00..FE0F</code> &amp; <code>U+E0100..E01EF</code>). Paste that one emoji into any YouTube, TikTok, or X caption to prove authorship offline.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2.5 text-xs">
            <div className="font-semibold text-foreground">1. Stamp Signed Ownership Glyph</div>
            <div className="flex flex-wrap gap-1.5">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setGlyphEmoji(em)}
                  className={cn(
                    "w-9 h-9 rounded-md border text-lg flex items-center justify-center transition-colors",
                    glyphEmoji === em ? "border-primary bg-primary/15" : "border-border bg-card"
                  )}
                >
                  {em}
                </button>
              ))}
            </div>
            <Input value={glyphTitle} onChange={(e) => setGlyphTitle(e.target.value)} placeholder="Production title" className="text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <Input value={glyphAuthor} onChange={(e) => setGlyphAuthor(e.target.value)} placeholder="Author / handle" className="text-xs" />
              <Input value={glyphNote} onChange={(e) => setGlyphNote(e.target.value)} placeholder="License / provenance note" className="text-xs" />
            </div>
            <Button onClick={handleStampGlyph} disabled={stamping} className="w-full gap-1.5">
              {stamping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              Sign Ed25519 Seal &amp; Hide Inside {glyphEmoji}
            </Button>

            {stampResult && (
              <div className="rounded-lg border border-stack-border/40 bg-stack-bg/25 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{stampResult.stamped_glyph}</span>
                    <div className="font-mono text-[10px]">
                      <div>Visible: 1 emoji · Hidden: {stampResult.hidden_bytes} bytes</div>
                      <div className="text-muted-foreground">FX-ID: {stampResult.fx_id}</div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px] gap-1"
                    onClick={() => {
                      navigator.clipboard?.writeText(stampResult.stamped_glyph);
                      toast.success("Copied invisible Ed25519-sealed emoji to clipboard!");
                    }}
                  >
                    <Copy className="w-3 h-3" /> Copy Glyph
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-semibold text-foreground">2. Extract &amp; Verify Hidden Seal Offline</div>
            <Textarea
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="Paste any social caption or emoji containing a GlyphSmith watermark..."
              className="min-h-[118px] text-xs"
            />
            <Button variant="outline" onClick={handleVerifyGlyph} disabled={verifying} className="w-full gap-1.5">
              {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              Extract Variation Selectors &amp; Verify Ed25519 Signature
            </Button>

            {verifyResult && (
              <div
                className={cn(
                  "rounded-lg border p-3 space-y-1.5 text-[11px]",
                  verifyResult.ok && verifyResult.signature_valid
                    ? "border-stack-border/50 bg-stack-bg/30"
                    : "border-review-border/50 bg-review-bg/30"
                )}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>
                    {verifyResult.signature_valid
                      ? "Ed25519 Ownership Seal VERIFIED ✓"
                      : verifyResult.found
                      ? "Hidden Payload Extracted"
                      : "No Hidden Watermark Found"}
                  </span>
                  {verifyResult.hidden_bytes > 0 && (
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {verifyResult.hidden_bytes}B
                    </Badge>
                  )}
                </div>
                {verifyResult.claim && (
                  <pre className="rounded bg-card p-2 font-mono text-[10px] overflow-x-auto border border-border">
                    {JSON.stringify(verifyResult.claim, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Disc3,
  Download,
  KeyRound,
  Loader2,
  Music,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const EMOJIS = ["🎬", "⚡", "🔐", "🎵", "🔥", "👁️"];

// 4D Tesseract vertices & edges for LooseScrew 60FPS Broadcast Deck
const TESS_VERTS = [];
for (let i = 0; i < 16; i++) {
  TESS_VERTS.push([
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1,
  ]);
}
const TESS_EDGES = [];
for (let i = 0; i < 16; i++) {
  for (let j = i + 1; j < 16; j++) {
    const diff = i ^ j;
    if (diff && (diff & (diff - 1)) === 0) TESS_EDGES.push([i, j]);
  }
}

export default function BroadcastBandGlyphPanel({ capabilities }) {
  // 1. LooseScrew 60FPS Broadcast Deck state
  const canvasRef = useRef(null);
  const audioElRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const customAvatarImgRef = useRef(null);

  const [deckAudioUrl, setDeckAudioUrl] = useState("");
  const [deckLabel, setDeckLabel] = useState("LOOSESCREW // EYEOVERTHINK 60FPS BROADCAST");
  const [deckSpeaking, setDeckSpeaking] = useState(false);
  const [broadcastLine, setBroadcastLine] = useState(
    "Welcome to looseScrew on FRAYMUS Studio. Local GPU cinema, live listening-clock grooves, and Ed25519 verified receipts."
  );
  const [recording, setRecording] = useState(false);
  const [recordedWebmUrl, setRecordedWebmUrl] = useState("");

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

  const bandLessons = capabilities?.band_lessons || [
    { id: "shuffle", name: "Shuffle Pocket (92 BPM)", tempo: 92, description: "Triplet swing groove ('p.nn.np.nn.n')." },
    { id: "laid-back", name: "Laid-Back Neo-Soul (84 BPM)", tempo: 84, description: "Behind-the-beat pocket." },
    { id: "on-top", name: "On-Top Driving Pulse (118 BPM)", tempo: 118, description: "Forward-leaning drive." },
    { id: "first", name: "First Studio Groove (100 BPM)", tempo: 100, description: "Balanced 4-bar studio pocket." },
  ];

  // Connect HTMLAudioElement to WebAudio 64-band FFT Analyser
  function ensureAudioAnalyser() {
    const audioEl = audioElRef.current;
    if (!audioEl) return;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaElementSource(audioEl);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128; // 64 frequency bins
      analyser.smoothingTimeConstant = 0.8;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
  }

  // 60FPS LooseScrew Canvas Render Loop (Portal Horizon + 4D Tesseract + Pixel Avatar + 64-band FFT)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const freqData = new Uint8Array(64);
    let raf = 0;
    const t0 = performance.now();

    function drawPixelAvatar(cx, cy, mouthOpen, blink, energy) {
      if (customAvatarImgRef.current) {
        const img = customAvatarImgRef.current;
        const size = 148 + energy * 10;
        ctx.save();
        ctx.shadowColor = "#00f3ff";
        ctx.shadowBlur = 18 + energy * 20;
        ctx.beginPath();
        ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
        ctx.restore();
        return;
      }

      const px = 8; // crisp pixel block size
      const ox = Math.round(cx - 8 * px);
      const oy = Math.round(cy - 8 * px);

      // Cyan neon rim aura
      ctx.save();
      ctx.shadowColor = "#00f3ff";
      ctx.shadowBlur = 22 + energy * 24;

      // Green tactical cap (LooseScrew signature --green-hat: #2d3e2e)
      ctx.fillStyle = "#2d3e2e";
      ctx.fillRect(ox + 2 * px, oy + 0 * px, 12 * px, 4 * px);
      ctx.fillRect(ox + 1 * px, oy + 3 * px, 15 * px, 2 * px);
      // Amber screw emblem on cap
      ctx.fillStyle = "#ffb800";
      ctx.fillRect(ox + 7 * px, oy + 1 * px, 2 * px, 2 * px);

      // Head silhouette with neon cyan rim
      ctx.fillStyle = "#121822";
      ctx.fillRect(ox + 3 * px, oy + 5 * px, 10 * px, 9 * px);
      ctx.strokeStyle = "#00f3ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(ox + 3 * px, oy + 5 * px, 10 * px, 9 * px);

      // Cyan glowing visor eyes (with periodic blink)
      ctx.fillStyle = "#00f3ff";
      const eyeH = blink ? 2 : 2 * px;
      ctx.fillRect(ox + 4.5 * px, oy + 7.5 * px, 2.5 * px, eyeH);
      ctx.fillRect(ox + 9 * px, oy + 7.5 * px, 2.5 * px, eyeH);

      // Audio-reactive mouth sync
      const mh = Math.max(3, Math.round(mouthOpen * 2.4 * px));
      ctx.fillStyle = mouthOpen > 0.35 ? "#ff2a6d" : "#00f3ff";
      ctx.fillRect(ox + 5.5 * px, oy + 11 * px, 5 * px, mh);

      // Shoulders
      ctx.fillStyle = "#0c1017";
      ctx.fillRect(ox + 1 * px, oy + 14 * px, 14 * px, 3 * px);
      ctx.strokeStyle = "rgba(0,243,255,0.55)";
      ctx.strokeRect(ox + 1 * px, oy + 14 * px, 14 * px, 3 * px);
      ctx.restore();
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const t = (now - t0) / 1000;

      // Sample live WebAudio FFT or animate subtle idle pulse
      let energy = 0;
      if (analyserRef.current && audioElRef.current && !audioElRef.current.paused) {
        analyserRef.current.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < 64; i++) sum += freqData[i];
        energy = sum / (64 * 255);
      } else {
        for (let i = 0; i < 64; i++) {
          const wave = Math.abs(Math.sin(t * 2.8 + i * 0.22)) * (deckSpeaking ? 175 : 52);
          freqData[i] = Math.round(wave * (1 - i / 84));
        }
        energy = deckSpeaking ? 0.35 + 0.35 * Math.abs(Math.sin(t * 11)) : 0.14;
      }

      // Void backdrop
      ctx.fillStyle = "#05070a";
      ctx.fillRect(0, 0, W, H);

      // Subtle cyan/amber portal glow
      const bgGrad = ctx.createRadialGradient(W / 2, H * 0.44, 20, W / 2, H * 0.44, W * 0.55);
      bgGrad.addColorStop(0, "rgba(0, 243, 255, 0.16)");
      bgGrad.addColorStop(0.55, "rgba(45, 62, 46, 0.12)");
      bgGrad.addColorStop(1, "#05070a");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Fraymus Portal Perspective Horizon Grid
      const horizonY = H * 0.54;
      ctx.strokeStyle = "rgba(0, 243, 255, 0.22)";
      ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * 24, horizonY);
        ctx.lineTo(W / 2 + i * 165, H);
        ctx.stroke();
      }
      for (let r = 0; r < 9; r++) {
        const p = ((r / 9 + t * 0.35) % 1);
        const y = horizonY + Math.pow(p, 1.9) * (H - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Rotating 4D Tesseract Wireframe Projection (behind Avatar)
      const a1 = t * 0.65;
      const a2 = t * 0.42;
      const cos1 = Math.cos(a1), sin1 = Math.sin(a1);
      const cos2 = Math.cos(a2), sin2 = Math.sin(a2);
      const projected = TESS_VERTS.map(([x, y, z, w]) => {
        // Rotate XW and YZ planes
        const x1 = x * cos1 - w * sin1;
        const w1 = x * sin1 + w * cos1;
        const y1 = y * cos2 - z * sin2;
        const z1 = y * sin2 + z * cos2;
        const d4 = 2.6 / (3.4 - w1);
        const px3 = x1 * d4;
        const py3 = y1 * d4;
        const pz3 = z1 * d4;
        const d3 = (135 + energy * 45) / (3.6 - pz3);
        return [W * 0.23 + px3 * d3, H * 0.42 + py3 * d3];
      });
      ctx.strokeStyle = "rgba(255, 184, 0, 0.48)";
      ctx.lineWidth = 1.4;
      for (const [u, v] of TESS_EDGES) {
        ctx.beginPath();
        ctx.moveTo(projected[u][0], projected[u][1]);
        ctx.lineTo(projected[v][0], projected[v][1]);
        ctx.stroke();
      }

      // Pixel Avatar Host (center-right)
      const blink = Math.sin(t * 1.4) > 0.96;
      const mouthOpen = Math.min(1, energy * 2.1);
      drawPixelAvatar(W * 0.62, H * 0.42, mouthOpen, blink, energy);

      // 64-Band FFT Spectrum Analyzer along bottom
      const barW = W / 64;
      for (let i = 0; i < 64; i++) {
        const val = freqData[i] / 255;
        const bh = Math.max(3, val * (H * 0.28));
        ctx.fillStyle = i < 20 ? "#00f3ff" : i < 44 ? "#ffb800" : "#ff2a6d";
        ctx.fillRect(i * barW + 1, H - bh - 12, Math.max(2, barW - 2.5), bh);
      }

      // HUD Top Overlay
      ctx.fillStyle = "rgba(5, 7, 10, 0.72)";
      ctx.fillRect(16, 14, W - 32, 30);
      ctx.strokeStyle = "rgba(0, 243, 255, 0.35)";
      ctx.strokeRect(16, 14, W - 32, 30);
      ctx.fillStyle = "#00f3ff";
      ctx.font = "bold 12px Consolas, monospace";
      ctx.fillText(deckLabel.slice(0, 56), 28, 33);
      ctx.fillStyle = recording ? "#ff2a6d" : "#ffb800";
      ctx.fillText(recording ? "● REC 60FPS" : "60FPS LIVE DECK", W - 132, 33);
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [deckLabel, deckSpeaking, recording]);

  function handleSpeakHost() {
    if (!("speechSynthesis" in window)) {
      toast.error("Browser speech synthesis not supported");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(broadcastLine);
    utter.onstart = () => setDeckSpeaking(true);
    utter.onend = () => setDeckSpeaking(false);
    utter.onerror = () => setDeckSpeaking(false);
    window.speechSynthesis.speak(utter);
  }

  function handleCustomAvatar(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        customAvatarImgRef.current = img;
        toast.success("Custom PNG avatar loaded onto LooseScrew 60FPS Deck");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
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
      {/* 1. LOOSESCREW 60FPS PIXEL AVATAR BROADCAST DECK */}
      <Card className="border-cyan-500/35 bg-[#070a10] text-slate-100">
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
              <Radio className="w-4 h-4 text-cyan-400" />
              looseScrew // 60FPS Pixel Avatar Broadcast Deck
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Abstracted from <strong>looseScrew</strong>: 60FPS Fraymus Portal horizon, rotating 4D Tesseract wireframe, audio-reactive Pixel Avatar Host, 64-band WebAudio FFT spectrum &amp; live WebM broadcast recorder.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
              {recording ? "Stop Rec" : "Record 60FPS WebM"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <canvas
            ref={canvasRef}
            width={960}
            height={420}
            className="w-full rounded-lg border border-cyan-500/35 bg-[#05070a] shadow-[0_0_24px_rgba(0,243,255,0.12)]"
          />

          <div className="grid gap-2.5 md:grid-cols-3 items-center">
            <Input
              value={broadcastLine}
              onChange={(e) => setBroadcastLine(e.target.value)}
              className="md:col-span-2 bg-slate-950 border-slate-700 text-slate-100 text-xs"
              placeholder="Host line to speak with live mouth sync..."
            />
            <Button type="button" size="sm" onClick={handleSpeakHost} className="gap-1.5 bg-cyan-500 text-slate-950 hover:bg-cyan-400">
              <Volume2 className="w-3.5 h-3.5" /> Speak on Deck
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

          {recordedWebmUrl && (
            <div className="flex items-center justify-between rounded-md border border-cyan-500/35 bg-slate-900/70 px-3 py-2 text-xs">
              <span className="text-cyan-200">60FPS Broadcast Clip ready</span>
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
          {/* Stamp column */}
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

          {/* Verify column */}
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

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Copy,
  Crosshair,
  Disc3,
  Download,
  Film,
  ImageIcon,
  KeyRound,
  Loader2,
  Mic,
  Music,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Square,
  UserCheck,
  Video,
  Volume2,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  AVATAR_EMOTIONS,
  AVATAR_RIGS,
  AVATAR_STAGES,
  DEFAULT_FACE_LANDMARKS,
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
  // 1. Real-Face Digital Twin & LooseScrew 60FPS Broadcast Studio state (v3.0.0)
  const canvasRef = useRef(null);
  const audioElRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const customAvatarImgRef = useRef(null);
  const visemesRef = useRef([]);
  const micRecorderRef = useRef(null);
  const micChunksRef = useRef([]);

  const [twins, setTwins] = useState([]);
  const [activeTwin, setActiveTwin] = useState(null);
  const [landmarks, setLandmarks] = useState(DEFAULT_FACE_LANDMARKS);
  const [showCalibrator, setShowCalibrator] = useState(false);
  const [twinStyleId, setTwinStyleId] = useState("cyber-host");
  const [stylizeDenoise, setStylizeDenoise] = useState(0.44);
  const [stylizingTwin, setStylizingTwin] = useState(false);
  const [backdropId, setBackdropId] = useState("podcast-studio");
  const [swappingBackdrop, setSwappingBackdrop] = useState(false);
  const [customVoiceUrl, setCustomVoiceUrl] = useState("");
  const [micRecording, setMicRecording] = useState(false);
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [renderingWanTwin, setRenderingWanTwin] = useState(false);

  const [avatarRig, setAvatarRig] = useState("digital-twin");
  const [avatarEmotion, setAvatarEmotion] = useState("neutral");
  const [avatarStage, setAvatarStage] = useState("fraymus-portal");
  const [avatarVoice, setAvatarVoice] = useState("en-US-AndrewMultilingualNeural");
  const [avatarAspect, setAvatarAspect] = useState("16:9");
  const [avatarBandBed, setAvatarBandBed] = useState("shuffle");
  const [avatarCaptionStyle, setAvatarCaptionStyle] = useState("gold-karaoke");
  const [portraitUrl, setPortraitUrl] = useState("");

  const [deckAudioUrl, setDeckAudioUrl] = useState("");
  const [deckLabel, setDeckLabel] = useState("FRAYMUS // REAL-FACE DIGITAL TWIN STUDIO v3.0");
  const [broadcastLine, setBroadcastLine] = useState(
    "Welcome to FRAYMUS Sovereign Studio. This is my real-face digital twin running 100 percent locally on my own RTX GPU with zero cloud rent."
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

  const twinStyles = capabilities?.twin_styles || [
    { id: "executive-studio", name: "Executive Studio Keylight", denoise: 0.34 },
    { id: "cyber-host", name: "Cyberpunk Broadcast Host", denoise: 0.44 },
    { id: "anime-twin", name: "Editorial Anime Twin (Animagine XL)", denoise: 0.50 },
    { id: "3d-character", name: "Stylized 3D Broadcast Twin", denoise: 0.46 },
  ];
  const backdropPresets = capabilities?.backdrop_presets || [
    { id: "podcast-studio", name: "Luxury Podcast Studio (Warm Tungsten)" },
    { id: "cyber-command", name: "FRAYMUS Cyber Command Center" },
    { id: "architectural-loft", name: "Golden-Hour Architectural Loft" },
    { id: "obsidian-keylight", name: "Dark Obsidian Keylight Cyclorama" },
  ];
  const hasWan22 = Boolean(capabilities?.comfy_gpu?.hasWan22);
  const comfyOnline = Boolean(capabilities?.comfy_gpu?.online);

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

  function loadImageOntoRig(src, nextRig = "digital-twin") {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      customAvatarImgRef.current = img;
      if (nextRig) setAvatarRig(nextRig);
    };
    img.src = src;
  }

  function selectTwinProfile(twin) {
    if (!twin) return;
    setActiveTwin(twin);
    setPortraitUrl(twin.image_url);
    setLandmarks({ ...DEFAULT_FACE_LANDMARKS, ...(twin.landmarks || {}), showGuides: showCalibrator });
    setDeckLabel(`DIGITAL TWIN // ${String(twin.name || "HOST").toUpperCase()}`);
    loadImageOntoRig(twin.image_url, "digital-twin");
  }

  // Load saved Real-Face Digital Twins from SQLite vault on mount
  useEffect(() => {
    let alive = true;
    api
      .listDigitalTwins()
      .then((res) => {
        if (!alive) return;
        const list = res.items || [];
        setTwins(list);
        if (list.length > 0) {
          const first = list[0];
          setActiveTwin(first);
          setPortraitUrl(first.image_url);
          setLandmarks({ ...DEFAULT_FACE_LANDMARKS, ...(first.landmarks || {}) });
          setDeckLabel(`DIGITAL TWIN // ${String(first.name || "HOST").toUpperCase()}`);
          loadImageOntoRig(first.image_url, "digital-twin");
        } else {
          setAvatarRig("cyber-host");
        }
      })
      .catch(() => {
        if (alive) setAvatarRig("cyber-host");
      });
    return () => {
      alive = false;
    };
  }, []);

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

  // 60FPS Real-Face Digital Twin & Multi-Rig Canvas Loop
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

      drawBroadcastStage(ctx, W, H, t, {
        stage: avatarStage,
        energy,
        accent: activeEmo.accent,
      });

      const avatarX = avatarStage === "chroma-alpha" ? W * 0.5 : W * 0.64;
      const effectiveRig =
        avatarRig === "digital-twin" && !customAvatarImgRef.current ? "cyber-host" : avatarRig;

      drawAvatarRig(ctx, {
        rig: effectiveRig,
        emotion: avatarEmotion,
        cx: avatarX,
        cy: H * 0.45,
        scale: effectiveRig === "digital-twin" ? 1.15 : 1.08,
        t,
        energy,
        viseme,
        customImage: customAvatarImgRef.current,
        landmarks: { ...landmarks, showGuides: showCalibrator },
        nameplate: activeTwin ? { name: activeTwin.name, role: activeTwin.role } : null,
      });

      // 64-Band WebAudio FFT Spectrum
      const barW = W / 64;
      for (let i = 0; i < 64; i++) {
        const val = freqData[i] / 255;
        const bh = Math.max(3, val * (H * 0.22));
        ctx.fillStyle = i < 20 ? activeEmo.accent : i < 44 ? "#ffb800" : "#ff2a6d";
        ctx.fillRect(i * barW + 1, H - bh - 12, Math.max(2, barW - 2.5), bh);
      }

      // Broadcast HUD Bar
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
        : `60FPS · ${effectiveRig.toUpperCase()} · ${viseme.shape}`;
      ctx.fillStyle = recording ? "#ff2a6d" : "#ffb800";
      ctx.fillText(statusText, W - Math.max(210, statusText.length * 7.6 + 24), 34);
    }

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [avatarRig, avatarEmotion, avatarStage, deckLabel, recording, landmarks, showCalibrator, activeTwin]);

  function handleUploadFacePhoto(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 40) || "My Face Twin";
        const res = await api.saveDigitalTwin({
          name: cleanName,
          role: "REAL-FACE DIGITAL TWIN",
          data_url: String(reader.result || ""),
          landmarks,
        });
        setTwins(res.items || []);
        selectTwinProfile(res.twin);
        toast.success(`Saved "${res.twin.name}" to your Digital Twin Vault!`);
      } catch (err) {
        toast.error(err?.message || "Face photo upload failed");
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveCalibration() {
    if (!activeTwin) return;
    try {
      const res = await api.saveDigitalTwin({
        id: activeTwin.id,
        name: activeTwin.name,
        role: activeTwin.role,
        image_url: activeTwin.image_url,
        source: activeTwin.source,
        landmarks: { ...landmarks, showGuides: false },
      });
      setTwins(res.items || []);
      setActiveTwin(res.twin);
      setShowCalibrator(false);
      toast.success(`Saved mouth & eye calibration for "${res.twin.name}"`);
    } catch (err) {
      toast.error(err?.message || "Could not save calibration");
    }
  }

  async function handleStylizeRealFace() {
    const srcUrl = activeTwin?.image_url || portraitUrl;
    if (!srcUrl) {
      toast.error("Select or upload a real face photo first");
      return;
    }
    setStylizingTwin(true);
    try {
      const styleObj = twinStyles.find((s) => s.id === twinStyleId);
      const res = await api.stylizeDigitalTwin({
        source_url: srcUrl,
        style_id: twinStyleId,
        denoise: Number(stylizeDenoise) || styleObj?.denoise || 0.44,
        name: `${(activeTwin?.name || "Face").split("·")[0].trim()} · ${styleObj?.name || twinStyleId}`,
        landmarks,
      });
      setTwins(res.items || []);
      selectTwinProfile(res.twin);
      toast.success(`Converted your real face via ${res.provider}!`);
    } catch (err) {
      toast.error(err?.message || "Real-face conversion failed");
    } finally {
      setStylizingTwin(false);
    }
  }

  async function handleSwapStudioBackdrop() {
    const srcUrl = activeTwin?.image_url || portraitUrl;
    if (!srcUrl) {
      toast.error("Select or upload a real face photo first");
      return;
    }
    setSwappingBackdrop(true);
    try {
      const bp = backdropPresets.find((b) => b.id === backdropId);
      const res = await api.swapTwinBackdrop({
        source_url: srcUrl,
        backdrop_id: backdropId,
        name: `${(activeTwin?.name || "Face").split("·")[0].trim()} · ${bp?.name?.split("(")[0].trim() || backdropId}`,
        landmarks,
      });
      setTwins(res.items || []);
      selectTwinProfile(res.twin);
      toast.success(`Swapped studio backdrop while keeping your real face 100% locked (${res.provider})!`);
    } catch (err) {
      toast.error(err?.message || "Studio backdrop swap failed");
    } finally {
      setSwappingBackdrop(false);
    }
  }

  async function ingestVoiceDataUrl(dataUrl, filename = "voice.webm") {
    setUploadingVoice(true);
    try {
      const res = await api.uploadCustomAvatarVoice({ data_url: dataUrl, filename });
      visemesRef.current = res.visemes || [];
      setVisemeCount(res.viseme_count || 0);
      setCustomVoiceUrl(res.audio_url);
      setDeckAudioUrl(res.audio_url);
      setDeckLabel(`MY REAL VOICE // ACOUSTIC LIP-SYNC (${res.viseme_count} VISEMES)`);
      setTimeout(() => {
        ensureAudioAnalyser();
        audioElRef.current?.play().catch(() => {});
      }, 120);
      toast.success(`Loaded your real voice (${res.duration_sec}s · ${res.viseme_count} acoustic visemes)!`);
    } catch (err) {
      toast.error(err?.message || "Could not process voice audio");
    } finally {
      setUploadingVoice(false);
    }
  }

  async function handleToggleMicRecord() {
    if (micRecording && micRecorderRef.current) {
      micRecorderRef.current.stop();
      setMicRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      micChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) micChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(micChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => ingestVoiceDataUrl(String(reader.result || ""), "mic_recording.webm");
        reader.readAsDataURL(blob);
      };
      mr.start();
      micRecorderRef.current = mr;
      setMicRecording(true);
      toast.info("Recording your real voice... Click Stop Mic when done!");
    } catch (err) {
      toast.error(err?.message || "Microphone access unavailable");
    }
  }

  function handleUploadVoiceFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => ingestVoiceDataUrl(String(reader.result || ""), file.name);
    reader.readAsDataURL(file);
  }

  async function handleGenerateAiPortrait() {
    try {
      const res = await api.generateAvatarPortrait({
        prompt: "sovereign creative studio host in dark tactical cap and sleek headphones, neon cyan rim light, warm studio bokeh",
        style: "cyber-portrait",
      });
      setPortraitUrl(res.portrait_url);
      loadImageOntoRig(res.portrait_url, "ai-portrait");
      toast.success(`Generated AI Host Portrait (${res.provider}) and activated AI Portrait Rig!`);
    } catch (err) {
      toast.error(err?.message || "AI Portrait generation failed");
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
      setDeckLabel(`DIGITAL TWIN // NEURAL LIP-SYNC (${res.viseme_count} VISEMES)`);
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
        title: activeTwin?.name || "Sovereign Avatar Broadcast",
        script: broadcastLine.trim(),
        rig: avatarRig,
        emotion: avatarEmotion,
        stage: avatarStage,
        aspect: avatarAspect,
        voice: avatarVoice,
        caption_style: avatarCaptionStyle,
        band_lesson: avatarBandBed,
        portrait_url: activeTwin?.image_url || portraitUrl,
        custom_audio_url: customVoiceUrl,
        landmarks: { ...landmarks, showGuides: false },
        nameplate: activeTwin ? { name: activeTwin.name, role: activeTwin.role } : null,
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

  async function handleRenderWan22TwinVideo() {
    const srcUrl = activeTwin?.image_url || portraitUrl;
    if (!srcUrl) {
      toast.error("Select or upload a real face photo first");
      return;
    }
    if (!broadcastLine.trim()) {
      toast.error("Enter a script for your Digital Twin to speak");
      return;
    }
    setRenderingWanTwin(true);
    try {
      const res = await api.renderWan22TalkingTwin({
        source_url: srcUrl,
        title: activeTwin?.name || "Digital Twin Talking Head",
        script: broadcastLine.trim(),
        voice: avatarVoice,
        aspect: avatarAspect,
        caption_style: avatarCaptionStyle,
        band_lesson: avatarBandBed,
        custom_audio_url: customVoiceUrl,
      });
      setRenderedAvatarMp4(res);
      toast.success(
        `Rendered RTX Wan 2.2 Neural Talking-Head Twin (${res.width}×${res.height} · ${res.ebur128?.integrated_lufs ?? -14} LUFS)!`
      );
    } catch (err) {
      toast.error(err?.message || "Wan 2.2 Talking Twin render failed");
    } finally {
      setRenderingWanTwin(false);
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
        toast.success("Captured 60FPS Broadcast WebM clip!");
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
    toast.success("Loaded Fraymus-Band WAV onto 60FPS Deck");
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

  const anyRenderBusy =
    speakingNeural || renderingMp4 || renderingWanTwin || stylizingTwin || swappingBackdrop || uploadingVoice;

  return (
    <div className="space-y-5">
      {/* 1. REAL-FACE DIGITAL TWIN & SOVEREIGN AVATAR BROADCAST STUDIO (v3.0.0) */}
      <Card className="border-cyan-500/35 bg-[#070a10] text-slate-100">
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
              <Radio className="w-4 h-4 text-cyan-400" />
              Real-Face Digital Twin &amp; Sovereign Avatar Broadcast Studio
              <Badge variant="outline" className="text-[10px] font-mono border-cyan-500/40 text-cyan-300">
                v3.1 · Real-Voice + Face-Locked Backdrop + Wan 2.2
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Upload your actual face photo, convert it into stylized studio/cyber/anime twins on your local RTX GPU (<code>img2img</code>), calibrate mouth &amp; eye landmarks for live 60FPS jaw-drop lip-sync, or render a true neural <strong>Wan 2.2 TI2V 5B</strong> talking-head MP4!
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-100 cursor-pointer hover:bg-cyan-500/30">
              <Camera className="w-3.5 h-3.5" />
              Upload Real Face
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadFacePhoto(e.target.files?.[0])} />
            </label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowCalibrator((v) => !v)}
              className={cn(
                "gap-1.5 text-xs border-slate-700",
                showCalibrator ? "bg-amber-500/20 border-amber-400 text-amber-200" : "bg-slate-900 text-slate-200"
              )}
            >
              <Crosshair className="w-3.5 h-3.5" />
              {showCalibrator ? "Hide Face Guides" : "Calibrate Face"}
            </Button>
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
          {/* REAL-FACE DIGITAL TWIN VAULT + 1-CLICK RTX IMG2IMG CONVERTER */}
          <div className="rounded-xl border border-cyan-500/30 bg-slate-950/80 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-cyan-200 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-cyan-400" />
                Digital Twin Face Vault ({twins.length} saved)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={twinStyleId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setTwinStyleId(id);
                    const preset = twinStyles.find((s) => s.id === id);
                    if (preset?.denoise) setStylizeDenoise(preset.denoise);
                  }}
                  className="h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-100"
                >
                  {twinStyles.map((st) => (
                    <option key={st.id} value={st.id}>
                      Convert to: {st.name}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] font-mono text-slate-400">
                  Likeness ({Math.round((1 - stylizeDenoise) * 100)}%)
                </span>
                <input
                  type="range"
                  min={0.25}
                  max={0.65}
                  step={0.02}
                  value={stylizeDenoise}
                  onChange={(e) => setStylizeDenoise(Number(e.target.value))}
                  className="w-20"
                  title="Lower denoise = closer to real photo; higher denoise = more stylized"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={anyRenderBusy || !activeTwin}
                  onClick={handleStylizeRealFace}
                  className="h-8 gap-1.5 text-[11px] bg-indigo-500 text-white hover:bg-indigo-400"
                >
                  {stylizingTwin ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                  Convert Face {comfyOnline ? "(RTX Img2Img)" : "(Offline)"}
                </Button>
              </div>
            </div>

            {/* 100% Face-Locked Studio Backdrop Swap Row (v3.1.0) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
              <span className="text-slate-400 font-mono">
                100% Face-Locked Backdrop Swap (keeps your real face pixels untouched):
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={backdropId}
                  onChange={(e) => setBackdropId(e.target.value)}
                  className="h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-100"
                >
                  {backdropPresets.map((bp) => (
                    <option key={bp.id} value={bp.id}>
                      {bp.name}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  disabled={anyRenderBusy || !activeTwin}
                  onClick={handleSwapStudioBackdrop}
                  className="h-8 gap-1.5 text-[11px] bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  {swappingBackdrop ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
                  Swap Studio Backdrop
                </Button>
              </div>
            </div>

            {twins.length > 0 ? (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {twins.map((tw) => {
                  const isActive = activeTwin?.id === tw.id && avatarRig === "digital-twin";
                  return (
                    <button
                      key={tw.id}
                      type="button"
                      onClick={() => selectTwinProfile(tw)}
                      className={cn(
                        "shrink-0 w-44 rounded-lg border p-2 text-left flex items-center gap-2.5 transition-all",
                        isActive
                          ? "border-cyan-400 bg-cyan-950/60 ring-1 ring-cyan-400"
                          : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                      )}
                    >
                      <img
                        src={tw.image_url}
                        alt={tw.name}
                        className="w-11 h-14 rounded-md object-cover border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-100 truncate">{tw.name}</div>
                        <div className="text-[9px] font-mono text-cyan-300 truncate">{tw.source}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Click <strong>Upload Real Face</strong> above to save your own portrait into the Digital Twin Vault.
              </div>
            )}
          </div>

          {/* INTERACTIVE FACE LANDMARK CALIBRATOR */}
          {showCalibrator && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-amber-200 flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" />
                  Live Face Landmark Calibration (Align Cyan Eyes &amp; Amber Mouth Ring on Canvas)
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(landmarks.eyewearMode)}
                      onChange={(e) => setLandmarks((lm) => ({ ...lm, eyewearMode: e.target.checked }))}
                    />
                    Sunglasses Mode (skip eyelid blink)
                  </label>
                  <Button type="button" size="sm" onClick={handleSaveCalibration} className="h-7 text-[11px] bg-amber-500 text-slate-950 hover:bg-amber-400">
                    Save Calibration
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 font-mono text-[10px]">
                <label className="space-y-1">
                  <div>Crop Y ({landmarks.cropY.toFixed(2)})</div>
                  <input type="range" min={0} max={1} step={0.02} value={landmarks.cropY} onChange={(e) => setLandmarks((lm) => ({ ...lm, cropY: Number(e.target.value) }))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <div>Eyes Y ({landmarks.eyesY.toFixed(2)})</div>
                  <input type="range" min={0.25} max={0.75} step={0.01} value={landmarks.eyesY} onChange={(e) => setLandmarks((lm) => ({ ...lm, eyesY: Number(e.target.value) }))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <div>Mouth Y ({landmarks.mouthY.toFixed(3)})</div>
                  <input type="range" min={0.45} max={0.88} step={0.005} value={landmarks.mouthY} onChange={(e) => setLandmarks((lm) => ({ ...lm, mouthY: Number(e.target.value) }))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <div>Mouth Width ({landmarks.mouthW.toFixed(2)})</div>
                  <input type="range" min={0.12} max={0.36} step={0.01} value={landmarks.mouthW} onChange={(e) => setLandmarks((lm) => ({ ...lm, mouthW: Number(e.target.value) }))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <div>Jaw Mobility ({landmarks.jawDrop.toFixed(1)}x)</div>
                  <input type="range" min={0.4} max={1.6} step={0.1} value={landmarks.jawDrop} onChange={(e) => setLandmarks((lm) => ({ ...lm, jawDrop: Number(e.target.value) }))} className="w-full" />
                </label>
              </div>
            </div>
          )}

          {/* Rig Selector Grid (5 Rigs: Real-Face Digital Twin + Cyber-Host + Holo-Oracle + Retro-8 + AI Portrait) */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {AVATAR_RIGS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setAvatarRig(r.id);
                  if (r.id === "ai-portrait" && !customAvatarImgRef.current) {
                    handleGenerateAiPortrait();
                  }
                }}
                className={cn(
                  "rounded-lg border p-2 text-left transition-all",
                  avatarRig === r.id
                    ? "border-cyan-400 bg-cyan-950/50 ring-1 ring-cyan-400/70"
                    : "border-slate-800 bg-slate-950/70 hover:border-slate-600"
                )}
              >
                <div className="text-[11px] font-semibold text-cyan-100 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{r.name}</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug line-clamp-2">{r.tagline}</p>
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
                  <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: e.accent }} />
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

          {/* 60FPS Live Digital Twin & Avatar Canvas */}
          <canvas
            ref={canvasRef}
            width={960}
            height={420}
            className="w-full rounded-lg border border-cyan-500/35 bg-[#05070a] shadow-[0_0_24px_rgba(0,243,255,0.12)]"
          />

          {/* Script + Real-Voice Mic / Audio Upload Bar (v3.1.0) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/90 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={micRecording ? "destructive" : "outline"}
                disabled={uploadingVoice}
                onClick={handleToggleMicRecord}
                className="h-7 gap-1.5 text-[11px] border-cyan-500/40"
              >
                {micRecording ? <Square className="w-3 h-3" /> : <Mic className="w-3 h-3 text-cyan-400" />}
                {micRecording ? "Stop Mic Recording" : "Record My Real Voice"}
              </Button>
              <label className="inline-flex items-center gap-1.5 h-7 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-medium text-slate-200 cursor-pointer hover:bg-slate-800">
                <Volume2 className="w-3 h-3 text-amber-400" />
                Upload Voice MP3/WAV
                <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleUploadVoiceFile(e.target.files?.[0])} />
              </label>
            </div>
            {customVoiceUrl ? (
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] font-mono border-emerald-500/50 text-emerald-300 bg-emerald-950/40">
                  Using My Real Voice ({visemeCount} acoustic visemes)
                </Badge>
                <button
                  type="button"
                  onClick={() => setCustomVoiceUrl("")}
                  className="text-[10px] text-slate-400 hover:text-white underline"
                >
                  Switch back to Neural TTS
                </button>
              </div>
            ) : (
              <span className="text-[10px] font-mono text-slate-400">
                Voice Source: Microsoft Neural TTS (or record/upload your real voice)
              </span>
            )}
          </div>

          <Textarea
            value={broadcastLine}
            onChange={(e) => setBroadcastLine(e.target.value)}
            className="min-h-[64px] bg-slate-950 border-slate-700 text-slate-100 text-xs"
            placeholder="Write script for your Real-Face Digital Twin to speak..."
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
              <option value="9:16">9:16 Vertical Talking Head (720×1280)</option>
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

          {/* 3 Production Output Modes */}
          <div className="grid gap-2.5 md:grid-cols-3">
            <Button
              type="button"
              size="sm"
              disabled={anyRenderBusy}
              onClick={handleSpeakNeuralLipSync}
              className="gap-1.5 bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold"
            >
              {speakingNeural ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
              Speak Live Lip-Sync {visemeCount > 0 ? `(${visemeCount} keys)` : ""}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={anyRenderBusy}
              onClick={handleRenderAvatarMp4}
              className="gap-1.5 bg-amber-500 text-slate-950 hover:bg-amber-400 font-semibold"
            >
              {renderingMp4 ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
              Render 30fps Twin Broadcast MP4
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={anyRenderBusy || !hasWan22 || !activeTwin}
              onClick={handleRenderWan22TwinVideo}
              className="gap-1.5 bg-fuchsia-600 text-white hover:bg-fuchsia-500 font-semibold"
              title="Feeds your actual face photo into local RTX 5070 Wan 2.2 TI2V 5B for photorealistic AI talking-head motion"
            >
              {renderingWanTwin ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Video className="w-3.5 h-3.5" />}
              RTX Wan 2.2 Neural Talking Head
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
                  {renderedAvatarMp4.engine === "wan2.2_ti2v_5B_fp16"
                    ? "RTX Wan 2.2 Neural Talking-Head Twin Ready"
                    : "30fps Digital Twin Broadcast MP4 Ready"}
                  <Badge variant="outline" className="font-mono text-[10px] border-cyan-500/40 text-cyan-200">
                    {renderedAvatarMp4.width}×{renderedAvatarMp4.height} · {renderedAvatarMp4.fps}fps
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
                className="mx-auto max-h-[420px] rounded-lg bg-black shadow-lg"
              />
            </div>
          )}

          {recordedWebmUrl && (
            <div className="flex items-center justify-between rounded-md border border-cyan-500/35 bg-slate-900/70 px-3 py-2 text-xs">
              <span className="text-cyan-200">60FPS Live Canvas Capture Ready</span>
              <a
                href={recordedWebmUrl}
                download="digital-twin-broadcast-60fps.webm"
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
                    <Play className="w-3 h-3" /> Send to 60FPS Deck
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

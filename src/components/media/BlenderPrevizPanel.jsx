import { useEffect, useRef, useState } from "react";
import {
  Box,
  Camera,
  CheckCircle2,
  Clapperboard,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Film,
  Loader2,
  QrCode,
  RotateCcw,
  Smartphone,
  Sparkles,
  Video,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function BlenderPrevizPanel({ capabilities }) {
  const scenes = capabilities?.blender_scenes || [
    {
      id: "podcast-studio",
      name: "Podcast & Interview Studio",
      description: "Broadcast desk, acoustic wall slats, seated Blue Block Host + Amber Guest.",
      block_legend: "Blue block = host; Amber block = guest; Cyan cylinder = mic.",
      default_live_prompt: "photorealistic luxury dark-oak podcast broadcast studio...",
      default_motion_prompt: "smooth cinema camera movement across warm tungsten studio...",
    },
  ];
  const cameras = capabilities?.blender_cameras || [
    { id: "handheld-walkthrough", name: "Handheld Human Walk-Through", lens_mm: 35, description: "Eye-height forward walk with authentic human bob." },
  ];
  const looks = capabilities?.live_action_looks || [
    { id: "cinema-35mm", name: "Live-Action 35mm Anamorphic", denoise: 0.72 },
  ];

  const blenderReady = Boolean(capabilities?.blender?.installed);
  const comfyOnline = Boolean(capabilities?.comfy_gpu?.online);
  const hasWan22 = Boolean(capabilities?.comfy_gpu?.hasWan22);

  // 1. Blender 5.3 Previz state
  const [sceneId, setSceneId] = useState("podcast-studio");
  const [cameraRig, setCameraRig] = useState("handheld-walkthrough");
  const [lensMm, setLensMm] = useState(35);
  const [aspect, setAspect] = useState("16:9");
  const [durationSec, setDurationSec] = useState(3);
  const [shake, setShake] = useState(0.35);
  const [customBpy, setCustomBpy] = useState("");
  const [renderingPreviz, setRenderingPreviz] = useState(false);
  const [previzResult, setPrevizResult] = useState(null);
  const [selectedKeyframe, setSelectedKeyframe] = useState("");

  // 2. Blender -> Live-Action RTX state
  const [lookId, setLookId] = useState("cinema-35mm");
  const [denoise, setDenoise] = useState(0.72);
  const [livePrompt, setLivePrompt] = useState(scenes[0]?.default_live_prompt || "");
  const [motionPrompt, setMotionPrompt] = useState(scenes[0]?.default_motion_prompt || "");
  const [convertingLive, setConvertingLive] = useState(false);
  const [liveResult, setLiveResult] = useState(null);

  // 3. 10-Block Director Prompt Compiler state
  const [concept, setConcept] = useState(
    "A charismatic studio host walks through a warm tungsten broadcast studio introducing a sovereign local RTX AI workstation."
  );
  const [castMapping, setCastMapping] = useState(scenes[0]?.block_legend || "");
  const [dialogue, setDialogue] = useState(
    "Stop renting cloud credits. Every camera angle and every frame here runs locally on Blender five point three and my RTX GPU."
  );
  const [audioMode, setAudioMode] = useState("diegetic-only");
  const [targetModel, setTargetModel] = useState("local-wan22");
  const [compiling, setCompiling] = useState(false);
  const [compiledResult, setCompiledResult] = useState(null);

  // 4. Live LAN QR-Code Phone Gyro-to-Blender Camera Bridge (v3.4.0)
  const radarRef = useRef(null);
  const phoneEsRef = useRef(null);
  const [phoneSession, setPhoneSession] = useState(null);
  const [phonePose, setPhonePose] = useState({ x: 0, y: -3.6, z: 1.62, rx: 88, ry: 0, rz: 0, lens_mm: 35, mode: "walking", recording: false });
  const [phoneConnected, setPhoneConnected] = useState(false);
  const [phoneFrames, setPhoneFrames] = useState([]);
  const [startingPhone, setStartingPhone] = useState(false);

  // Subscribe to live Phone-Cam SSE telemetry when a session is active
  useEffect(() => {
    if (phoneEsRef.current) {
      phoneEsRef.current.close();
      phoneEsRef.current = null;
    }
    if (!phoneSession?.id) return;

    const es = new EventSource(`/api/media/blender/phone/${encodeURIComponent(phoneSession.id)}/events`);
    phoneEsRef.current = es;
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.pose) setPhonePose(msg.pose);
        if (msg.connected) setPhoneConnected(true);
        if (msg.type === "take_saved" && Array.isArray(msg.frames)) {
          setPhoneFrames(msg.frames);
          toast.success(`Synced handheld Phone-Cam take (${msg.frames.length} keyframes)! Ready to render in Blender 5.3.`);
        } else if (msg.type === "reset") {
          setPhoneFrames([]);
        }
      } catch {
        // ignore parse errors
      }
    };
    return () => {
      es.close();
    };
  }, [phoneSession?.id]);

  // Draw live Top-Down 3D Camera Radar & Recorded Path Trail
  useEffect(() => {
    const canvas = radarRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = "#050812";
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = "rgba(0,243,255,0.12)";
    ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 20; y < H; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const toPx = (wx, wy) => [W / 2 + wx * 30, H * 0.44 - wy * 26];

    // Hero Subject marker at (0, 0.4)
    const [sx, sy] = toPx(0, 0.4);
    ctx.fillStyle = "#ffb800";
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fde68a";
    ctx.font = "10px Consolas, monospace";
    ctx.fillText("SUBJECT", sx + 10, sy + 3);

    // Recorded Phone-Cam Trail
    if (phoneFrames.length >= 2) {
      ctx.strokeStyle = "#00f3ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      phoneFrames.forEach((f, idx) => {
        const [px, py] = toPx(f.x, f.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Live Camera Position & Frustum Cone
    const [cx, cy] = toPx(phonePose.x, phonePose.y);
    const yawRad = ((phonePose.rz || 0) * Math.PI) / 180;
    const halfFov = Math.atan(18 / Math.max(18, phonePose.lens_mm || 35));
    const coneLen = 46;
    ctx.fillStyle = phonePose.recording ? "rgba(255,42,109,0.24)" : "rgba(0,243,255,0.22)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - Math.sin(yawRad - halfFov) * coneLen, cy - Math.cos(yawRad - halfFov) * coneLen);
    ctx.lineTo(cx - Math.sin(yawRad + halfFov) * coneLen, cy - Math.cos(yawRad + halfFov) * coneLen);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = phonePose.recording ? "#ff2a6d" : "#00f3ff";
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText(`CAM (${phonePose.lens_mm}mm)`, cx + 9, cy + 4);
  }, [phonePose, phoneFrames]);

  async function handleStartPhoneSession() {
    setStartingPhone(true);
    try {
      const sess = await api.createPhoneCamSession({ scene_id: sceneId, aspect, lens_mm: Number(lensMm) || 35 });
      setPhoneSession(sess);
      setPhonePose(sess.pose);
      setPhoneFrames([]);
      setPhoneConnected(false);
      toast.success("Phone-to-Blender QR Bridge ready! Scan on your Wi-Fi phone or open the viewfinder.");
    } catch (err) {
      toast.error(err?.message || "Could not start Phone-Cam session");
    } finally {
      setStartingPhone(false);
    }
  }

  async function handleSimulateHumanTake() {
    if (!phoneSession?.id) return;
    // Generates an organic 60-keyframe handheld human walk + slight pan take for instant desktop testing
    const frames = Array.from({ length: 60 }, (_, i) => {
      const p = i / 59;
      return {
        t: Number((p * 3.0).toFixed(3)),
        x: Number((-1.2 + p * 2.1 + Math.sin(p * 11) * 0.04).toFixed(3)),
        y: Number((-4.0 + p * 1.4).toFixed(3)),
        z: Number((1.62 + Math.abs(Math.sin(p * Math.PI * 6)) * 0.045).toFixed(3)),
        rx: Number((88 + Math.sin(p * 4) * 2.5).toFixed(2)),
        ry: Number((Math.sin(p * 7) * 1.4).toFixed(2)),
        rz: Number((-18 + p * 34).toFixed(2)),
        lens_mm: Number(lensMm) || 35,
      };
    });
    const res = await api.savePhoneCamTake(phoneSession.id, { frames, duration_sec: 3.0 });
    setPhoneFrames(res.frames || frames);
    setPhonePose({ ...phonePose, ...frames[frames.length - 1], recording: false });
    setPhoneConnected(true);
  }

  function handleSelectScene(sc) {
    setSceneId(sc.id);
    if (sc.default_live_prompt) setLivePrompt(sc.default_live_prompt);
    if (sc.default_motion_prompt) setMotionPrompt(sc.default_motion_prompt);
    if (sc.block_legend) setCastMapping(sc.block_legend);
  }

  async function handleRenderPreviz(usePhoneTake = false) {
    setRenderingPreviz(true);
    try {
      const res = await api.renderBlenderPreviz({
        scene_id: sceneId,
        camera_rig: cameraRig,
        lens_mm: Number(lensMm) || 35,
        aspect,
        duration_sec: Number(durationSec) || 3,
        handheld_shake: Number(shake),
        custom_bpy: sceneId === "custom-bpy" ? customBpy : "",
        phone_session_id: usePhoneTake && phoneSession?.id ? phoneSession.id : "",
      });
      setPrevizResult(res);
      if (res.keyframes?.length > 0) {
        setSelectedKeyframe(res.keyframes[1]?.url || res.keyframes[0]?.url || "");
      }
      toast.success(
        res.rendered
          ? `Rendered ${res.blender_version} 3D Previz (${res.frame_count} frames + ${res.keyframes.length} keyframes)!`
          : "Generated runnable Blender 5.3 bpy script!"
      );
    } catch (err) {
      toast.error(err?.message || "Blender previz render failed");
    } finally {
      setRenderingPreviz(false);
    }
  }

  async function handleConvertLiveAction(animateWan22 = false) {
    if (!selectedKeyframe) {
      toast.error("Render a Blender 3D Previz first to pick a keyframe");
      return;
    }
    setConvertingLive(true);
    try {
      const res = await api.convertBlenderToLiveAction({
        keyframe_url: selectedKeyframe,
        scene_id: sceneId,
        look_id: lookId,
        prompt: livePrompt.trim(),
        motion_prompt: motionPrompt.trim(),
        denoise: Number(denoise) || 0.72,
        animate_wan22: animateWan22,
        aspect,
      });
      setLiveResult(res);
      toast.success(
        res.video_url
          ? "Converted Blender 3D angle -> Live-Action RTX Still + Wan 2.2 AI Video!"
          : `Converted Blender 3D keyframe -> Photoreal Live-Action Still (${res.image_provider})!`
      );
    } catch (err) {
      toast.error(err?.message || "Live-Action conversion failed");
    } finally {
      setConvertingLive(false);
    }
  }

  async function handleCompileTenBlock() {
    setCompiling(true);
    try {
      const res = await api.compileDirectorPrompt({
        concept: concept.trim(),
        scene_id: sceneId,
        camera_rig: cameraRig,
        lens_mm: Number(lensMm) || 35,
        duration_sec: Math.max(4, Number(durationSec) * 4),
        cast_mapping: castMapping.trim(),
        dialogue: dialogue.trim(),
        audio_mode: audioMode,
        target_model: targetModel,
      });
      setCompiledResult(res);
      toast.success(`Compiled 10-Block Director Prompt for ${res.target_model}!`);
    } catch (err) {
      toast.error(err?.message || "Director prompt compilation failed");
    } finally {
      setCompiling(false);
    }
  }

  const busy = renderingPreviz || convertingLive;

  return (
    <div className="space-y-5">
      {/* 1. BLENDER 5.3 HEADLESS 3D CAMERA PREVIZ STUDIO */}
      <Card className="border-amber-500/35 bg-[#090c14] text-slate-100">
        <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2 text-amber-300">
              <Box className="w-4 h-4 text-amber-400" />
              Blender 5.3 Headless 3D Camera &amp; Low-Poly Previz Studio
              <Badge variant="outline" className="text-[10px] font-mono border-amber-500/40 text-amber-200">
                {blenderReady ? `${capabilities.blender.version} Live` : "Script Mode"}
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Dan Kieft&apos;s anti-slop 3D method on 100% free local hardware: block scenes in clean color-coded low-poly geometry with real cinema lenses (`24–85mm`) and organic handheld human inertia, then convert keyframes into photoreal RTX live-action cinema.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Scene Presets */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {scenes.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScene(sc)}
                className={cn(
                  "rounded-lg border p-2.5 text-left transition-all",
                  sceneId === sc.id
                    ? "border-amber-400 bg-amber-950/40 ring-1 ring-amber-400/70"
                    : "border-slate-800 bg-slate-950/70 hover:border-slate-600"
                )}
              >
                <div className="text-xs font-semibold text-amber-100">{sc.name}</div>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{sc.description}</p>
              </button>
            ))}
          </div>

          {sceneId === "custom-bpy" && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono text-amber-200 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5" /> Paste Claude / Gemini / Copilot Blender Python (bpy) Scene Script
              </label>
              <Textarea
                value={customBpy}
                onChange={(e) => setCustomBpy(e.target.value)}
                placeholder="import bpy&#10;# Paste your Claude or Copilot Blender 5.3 low-poly scene script here..."
                className="min-h-[120px] font-mono text-xs bg-slate-950 border-slate-700 text-slate-100"
              />
            </div>
          )}

          {/* Camera Rig & Lens Controls */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 text-xs">
            <div className="space-y-1 lg:col-span-2">
              <label className="text-[10px] font-mono uppercase text-slate-400">Cinema Camera Rig</label>
              <select
                value={cameraRig}
                onChange={(e) => {
                  const id = e.target.value;
                  setCameraRig(id);
                  const found = cameras.find((c) => c.id === id);
                  if (found?.lens_mm) setLensMm(found.lens_mm);
                }}
                className="w-full h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
              >
                {cameras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.lens_mm}mm)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">Lens Focal ({lensMm}mm)</label>
              <Input
                type="number"
                min={18}
                max={200}
                value={lensMm}
                onChange={(e) => setLensMm(e.target.value)}
                className="h-9 bg-slate-950 border-slate-700 text-xs font-mono text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">Aspect &amp; Duration</label>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={aspect}
                  onChange={(e) => setAspect(e.target.value)}
                  className="h-9 rounded-md border border-slate-700 bg-slate-950 px-1.5 text-xs text-slate-100"
                >
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="1:1">1:1</option>
                </select>
                <Input
                  type="number"
                  min={2}
                  max={6}
                  value={durationSec}
                  onChange={(e) => setDurationSec(e.target.value)}
                  className="h-9 bg-slate-950 border-slate-700 text-xs font-mono text-slate-100"
                  title="Duration in seconds @ 24fps"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-slate-400">Human Shake ({Math.round(shake * 100)}%)</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={shake}
                onChange={(e) => setShake(Number(e.target.value))}
                className="w-full mt-2.5"
              />
            </div>
          </div>

          <Button
            type="button"
            disabled={busy}
            onClick={() => handleRenderPreviz(false)}
            className="w-full gap-1.5 bg-amber-500 text-slate-950 hover:bg-amber-400 font-semibold"
          >
            {renderingPreviz ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            Render Blender 5.3 3D Previz MP4 + Hero Keyframes ({durationSec}s @ 24fps)
          </Button>

          {/* LIVE LAN QR-CODE PHONE GYRO-TO-BLENDER HANDHELD CAMERA DECK (v3.4.0) */}
          <div className="rounded-xl border border-cyan-500/35 bg-slate-950/90 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-cyan-200 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-cyan-400" />
                Live LAN Phone-to-Blender Handheld Gyro Camera (Zero Cloud · Replicates Dec 4 iPhone Method)
                {phoneConnected && (
                  <Badge variant="outline" className="font-mono text-[10px] border-emerald-500/50 text-emerald-300">
                    LIVE · {phoneFrames.length}f recorded
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={startingPhone}
                  onClick={handleStartPhoneSession}
                  className="h-8 gap-1.5 text-[11px] bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-semibold"
                >
                  {startingPhone ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <QrCode className="w-3.5 h-3.5" />}
                  {phoneSession ? "New QR Session" : "Start Phone-Cam QR Bridge"}
                </Button>
                {phoneSession && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleSimulateHumanTake}
                      className="h-8 text-[11px] border-amber-500/40 text-amber-200 bg-amber-950/25 hover:bg-amber-900/35"
                    >
                      Record Test Human Arc Take
                    </Button>
                    <a
                      href={phoneSession.addon_url}
                      download
                      className="inline-flex items-center gap-1 h-8 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-[11px] text-slate-200 hover:bg-slate-800"
                    >
                      <Download className="w-3 h-3" /> Live Blender Add-on .py
                    </a>
                  </>
                )}
              </div>
            </div>

            {phoneSession && (
              <div className="grid gap-3 md:grid-cols-[150px_1fr] items-center">
                <div className="rounded-lg bg-white p-1.5 w-[144px] mx-auto">
                  <img src={phoneSession.qr_data_url} alt="Scan to open Phone Camera Viewfinder" className="w-full h-auto" />
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
                    <span>
                      POS ({phonePose.x.toFixed(2)}, {phonePose.y.toFixed(2)}, {phonePose.z.toFixed(2)}) · ROT ({phonePose.rx.toFixed(0)}°, {phonePose.ry.toFixed(0)}°, {phonePose.rz.toFixed(0)}°) · {phonePose.lens_mm}mm
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={phoneSession.local_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                      >
                        Open Viewfinder <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => api.resetPhoneCamPose(phoneSession.id)}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                      >
                        <RotateCcw className="w-3 h-3" /> Reset
                      </button>
                    </div>
                  </div>
                  <canvas
                    ref={radarRef}
                    width={520}
                    height={148}
                    className="w-full rounded-lg border border-cyan-500/30 bg-[#050812]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-400">
                      LAN URL: <code>{phoneSession.lan_url}</code> (start server with <code>HOST=0.0.0.0</code> for Wi-Fi phone)
                    </span>
                    {phoneFrames.length >= 2 && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => handleRenderPreviz(true)}
                        className="h-7 gap-1.5 text-[11px] bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-semibold"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Render Recorded Phone Take in Blender 5.3 ({phoneFrames.length}f)
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Previz Output: Video + 3 Clickable Keyframes */}
          {previzResult && (
            <div className="rounded-xl border border-amber-500/35 bg-slate-950/90 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-amber-200">
                  <Film className="w-4 h-4" />
                  {previzResult.scene?.name} · {previzResult.camera_rig?.name} ({previzResult.lens_mm}mm)
                  <Badge variant="outline" className="font-mono text-[10px] border-cyan-500/40 text-cyan-200">
                    {previzResult.frame_count || 0} frames · {previzResult.blender_version}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  {previzResult.script_url && (
                    <a href={previzResult.script_url} download className="text-cyan-300 hover:underline">
                      bpy Script ↓
                    </a>
                  )}
                  {previzResult.blend_url && (
                    <a href={previzResult.blend_url} download className="text-amber-300 hover:underline">
                      .blend File ↓
                    </a>
                  )}
                  {previzResult.video_url && (
                    <a href={previzResult.video_url} download className="text-emerald-300 hover:underline font-medium">
                      Previz MP4 ↓
                    </a>
                  )}
                </div>
              </div>

              <div className="grid gap-3 lg:grid-cols-2 items-start">
                {previzResult.video_url && (
                  <video
                    key={previzResult.video_url}
                    src={previzResult.video_url}
                    controls
                    loop
                    className="w-full max-h-[290px] rounded-lg bg-black border border-slate-800"
                  />
                )}
                {previzResult.keyframes?.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono text-slate-300">
                      Select a Blender 3D Keyframe to convert into Photoreal Live-Action:
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {previzResult.keyframes.map((kf) => (
                        <button
                          key={kf.url}
                          type="button"
                          onClick={() => setSelectedKeyframe(kf.url)}
                          className={cn(
                            "rounded-lg overflow-hidden border text-left transition-all",
                            selectedKeyframe === kf.url
                              ? "border-cyan-400 ring-2 ring-cyan-400/70"
                              : "border-slate-700 hover:border-slate-500"
                          )}
                        >
                          <img src={kf.url} alt={kf.label} className="w-full aspect-video object-cover" />
                          <div className="px-1.5 py-1 text-[10px] font-mono bg-slate-900 text-slate-200 flex justify-between">
                            <span>{kf.label}</span>
                            <span className="text-slate-400">f{kf.frame}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. BLENDER KEYFRAME -> PHOTOREAL LIVE-ACTION RTX PIPELINE */}
      <Card className="border-cyan-500/35">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-primary" />
            Step 2 · Blender 3D Angle → Photoreal Live-Action Still &amp; Wan 2.2 Cinema (`$0.00/sec`)
          </CardTitle>
          <CardDescription className="text-xs">
            Converts your exact Blender 5.3 low-poly camera framing into a live-action cinema photograph on your local RTX 5070 (<code>SDXL 1.0</code> / <code>Animagine XL 4.0</code>) — then optionally animates it via local <strong>Wan 2.2 TI2V 5B</strong>!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-mono uppercase text-muted-foreground">Live-Action Film Look</label>
              <select
                value={lookId}
                onChange={(e) => {
                  const id = e.target.value;
                  setLookId(id);
                  const found = looks.find((l) => l.id === id);
                  if (found?.denoise) setDenoise(found.denoise);
                }}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                {looks.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-muted-foreground">
                Photoreal Transform Strength ({Math.round(denoise * 100)}%)
              </label>
              <input
                type="range"
                min={0.5}
                max={0.86}
                step={0.02}
                value={denoise}
                onChange={(e) => setDenoise(Number(e.target.value))}
                className="w-full mt-2.5"
              />
            </div>
          </div>

          <Textarea
            value={livePrompt}
            onChange={(e) => setLivePrompt(e.target.value)}
            className="min-h-[64px] text-xs"
            placeholder="Describe how each colored Blender block transforms into real live-action subjects & materials..."
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button
              type="button"
              disabled={busy || !selectedKeyframe}
              onClick={() => handleConvertLiveAction(false)}
              className="gap-1.5"
            >
              {convertingLive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Convert Keyframe → Live-Action Still {comfyOnline ? "(RTX SDXL)" : "(Offline)"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !selectedKeyframe || !hasWan22}
              onClick={() => handleConvertLiveAction(true)}
              className="gap-1.5 bg-fuchsia-600 text-white hover:bg-fuchsia-500"
            >
              {convertingLive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
              Convert Still + Animate via RTX Wan 2.2 (24fps)
            </Button>
          </div>

          {liveResult && (
            <div className="rounded-xl border border-stack-border/45 bg-secondary/35 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  Blender 3D → Live-Action Render Complete
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {liveResult.image_provider}
                  </Badge>
                  {liveResult.video_engine && (
                    <Badge variant="outline" className="font-mono text-[10px] bg-stage-bg text-stage-fg">
                      {liveResult.video_engine}
                    </Badge>
                  )}
                </div>
                <a href={liveResult.live_image_url} download className="inline-flex items-center gap-1 text-primary hover:underline font-medium">
                  <Download className="w-3.5 h-3.5" /> Download Still
                </a>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase text-muted-foreground">Before · Blender 5.3 Blockout</div>
                  <img src={liveResult.source_keyframe_url} alt="Blender blockout" className="w-full rounded-lg border border-border" />
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase text-muted-foreground">After · RTX Photoreal Live-Action</div>
                  <img src={liveResult.live_image_url} alt="Live action result" className="w-full rounded-lg border border-primary/50 shadow-md" />
                </div>
              </div>

              {liveResult.video_url && (
                <div className="space-y-1.5 pt-2 border-t border-border">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span>RTX Wan 2.2 TI2V 5B Animated Shot (Locked to Blender Camera Angle)</span>
                    <a href={liveResult.video_url} download className="text-primary hover:underline">
                      Download MP4 ↓
                    </a>
                  </div>
                  <video key={liveResult.video_url} src={liveResult.video_url} controls loop className="mx-auto max-h-[360px] rounded-lg bg-black" />
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. 10-BLOCK STRUCTURED DIRECTOR PROMPT COMPILER */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clapperboard className="w-4 h-4 text-primary" />
            Step 3 · 10-Block Structured Director Prompt Compiler (Wan 2.2 · Claude · Gemini Veo)
          </CardTitle>
          <CardDescription className="text-xs">
            Compiles your scene, color-block reference mappings, `{`{dialogue}`}`, and `&lt;diegetic SFX&gt;` into Dan Kieft&apos;s exact 10-block specification (`[GOAL]`, `[CAMERA]`, `[REFERENCES]`, `[CONTINUITY]`, `[STAGE 1..N]`, `[EXCLUSIONS]`).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-muted-foreground">Scene Concept</label>
              <Textarea value={concept} onChange={(e) => setConcept(e.target.value)} className="min-h-[68px] text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-muted-foreground">Color-Block → Real Subject Mapping</label>
              <Textarea value={castMapping} onChange={(e) => setCastMapping(e.target.value)} className="min-h-[68px] text-xs" />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1 md:col-span-1">
              <label className="text-[10px] font-mono uppercase text-muted-foreground">Target Model</label>
              <select
                value={targetModel}
                onChange={(e) => setTargetModel(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                <option value="local-wan22">Local RTX Wan 2.2 TI2V 5B ($0.00)</option>
                <option value="gemini-veo">Gemini Membership (Veo 3)</option>
                <option value="claude-blender">Claude + Blender MCP</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-muted-foreground">Audio Directive</label>
              <select
                value={audioMode}
                onChange={(e) => setAudioMode(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                <option value="diegetic-only">Diegetic Sound Only (No Music)</option>
                <option value="music-underscore">Voice + Sidechain Underscore (-14 LUFS)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase text-muted-foreground">Spoken Dialogue</label>
              <Input value={dialogue} onChange={(e) => setDialogue(e.target.value)} className="h-9 text-xs" />
            </div>
          </div>

          <Button type="button" onClick={handleCompileTenBlock} disabled={compiling} className="w-full gap-1.5">
            {compiling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
            Compile 10-Block Director Specification
          </Button>

          {compiledResult && (
            <div className="rounded-lg border border-border bg-secondary/35 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-foreground">
                  {compiledResult.block_count}-Block Spec Ready ({compiledResult.target_model} · {compiledResult.lens_mm}mm)
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] gap-1"
                  onClick={() => {
                    navigator.clipboard?.writeText(compiledResult.compiled_prompt);
                    toast.success("Copied 10-Block Director Prompt to clipboard!");
                  }}
                >
                  <Copy className="w-3 h-3" /> Copy Full Prompt
                </Button>
              </div>
              <pre className="rounded-md bg-card border border-border p-3 font-mono text-[11px] whitespace-pre-wrap max-h-[300px] overflow-y-auto">
                {compiledResult.compiled_prompt}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

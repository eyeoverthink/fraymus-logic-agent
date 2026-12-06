// Live LAN QR-Code Phone Gyro-to-Blender Handheld Camera Bridge (v3.4.0)
// Replicates Dan Kieft's Dec 4 iPhone-to-Blender human camera filming method 100% FREE & LOCAL:
//   1. Generates offline scannable QR code (`qrcode`) pointing to `/phone-cam?session=<id>` on your LAN
//   2. Serves a zero-dependency Mobile Cinema Viewfinder (Gyroscope + Touch-Drag Look + Walking Joystick + Lens Zoom + REC)
//   3. Streams real-time camera pose telemetry over SSE to Desktop Studio 3D Radar HUD
//   4. Captures full recorded human camera tracks -> feeds straight into Headless Blender 5.3 Previz Rendering!
//   5. Generates a downloadable Live Blender 5.3 GUI Add-on Bridge (`bpy.app.timers`) for real-time viewport control!

import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import os from "node:os";
import QRCode from "qrcode";

const phoneBus = new EventEmitter();
phoneBus.setMaxListeners(100);

const sessions = new Map();

const DEFAULT_POSE = {
  x: 0.0,
  y: -3.6,
  z: 1.62,
  rx: 88.0, // Blender camera X rotation in degrees (90 = level horizon)
  ry: 0.0,  // Camera roll in degrees
  rz: 0.0,  // Camera yaw in degrees (0 = facing +Y)
  lens_mm: 35,
  mode: "walking", // "walking" | "drone"
  recording: false,
};

export function detectLanIpv4() {
  const ifaces = os.networkInterfaces();
  let fallback = "127.0.0.1";
  for (const entries of Object.values(ifaces)) {
    for (const info of entries || []) {
      if (!info || info.internal || info.family !== "IPv4") continue;
      if (/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(info.address)) {
        return info.address;
      }
      fallback = info.address;
    }
  }
  return fallback;
}

export function subscribePhoneCamEvents(sessionId, listener) {
  const ch = `phone:${sessionId}`;
  phoneBus.on(ch, listener);
  return () => phoneBus.off(ch, listener);
}

function emitPhoneEvent(sessionId, payload) {
  phoneBus.emit(`phone:${sessionId}`, {
    ts: new Date().toISOString(),
    session_id: sessionId,
    ...payload,
  });
}

export async function createPhoneCamSession({
  hostHeader = "127.0.0.1:3002",
  scene_id = "podcast-studio",
  aspect = "16:9",
  lens_mm = 35,
} = {}) {
  const id = `pcam_${crypto.randomBytes(4).toString("hex")}`;
  const portMatch = String(hostHeader || "").match(/:(\d+)$/);
  const port = portMatch ? portMatch[1] : String(process.env.PORT || process.env.API_PORT || 3002);
  const lanIp = detectLanIpv4();
  const lanUrl = `http://${lanIp}:${port}/phone-cam?session=${id}`;
  const localUrl = `http://127.0.0.1:${port}/phone-cam?session=${id}`;
  const qrDataUrl = await QRCode.toDataURL(lanUrl, {
    width: 240,
    margin: 2,
    color: { dark: "#0f172a", light: "#ffffff" },
  });

  const session = {
    id,
    scene_id,
    aspect,
    lan_ip: lanIp,
    port,
    lan_url: lanUrl,
    local_url: localUrl,
    qr_data_url: qrDataUrl,
    addon_url: `/api/media/blender/phone/${id}/addon.py`,
    connected: false,
    last_seen: null,
    pose: { ...DEFAULT_POSE, lens_mm: Number(lens_mm) || 35 },
    recording: false,
    recorded_frames: [],
    created_at: new Date().toISOString(),
  };

  sessions.set(id, session);
  // Cap in-memory sessions cleanly
  if (sessions.size > 30) {
    const oldest = sessions.keys().next().value;
    if (oldest) sessions.delete(oldest);
  }

  return session;
}

export function getPhoneCamSession(sessionId) {
  return sessions.get(sessionId) || null;
}

export function listPhoneCamSessions() {
  return Array.from(sessions.values())
    .map((s) => ({
      id: s.id,
      scene_id: s.scene_id,
      aspect: s.aspect,
      lan_url: s.lan_url,
      connected: s.connected,
      recorded_count: Array.isArray(s.recorded_frames) ? s.recorded_frames.length : 0,
      created_at: s.created_at,
    }))
    .reverse();
}

export function updatePhoneCamPose(sessionId, patch = {}) {
  const session = sessions.get(sessionId);
  if (!session) return null;

  const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
  const nextPose = {
    x: num(patch.x, session.pose.x),
    y: num(patch.y, session.pose.y),
    z: num(patch.z, session.pose.z),
    rx: num(patch.rx, session.pose.rx),
    ry: num(patch.ry, session.pose.ry),
    rz: num(patch.rz, session.pose.rz),
    lens_mm: Math.max(18, Math.min(200, num(patch.lens_mm, session.pose.lens_mm))),
    mode: patch.mode === "drone" ? "drone" : "walking",
    recording: Boolean(patch.recording),
  };

  session.connected = true;
  session.last_seen = new Date().toISOString();
  session.pose = nextPose;
  session.recording = nextPose.recording;

  if (nextPose.recording) {
    const tSec = Number.isFinite(Number(patch.t)) ? Number(patch.t) : session.recorded_frames.length / 20;
    session.recorded_frames.push({
      t: Number(tSec.toFixed(3)),
      x: Number(nextPose.x.toFixed(3)),
      y: Number(nextPose.y.toFixed(3)),
      z: Number(nextPose.z.toFixed(3)),
      rx: Number(nextPose.rx.toFixed(2)),
      ry: Number(nextPose.ry.toFixed(2)),
      rz: Number(nextPose.rz.toFixed(2)),
      lens_mm: nextPose.lens_mm,
    });
    if (session.recorded_frames.length > 600) {
      session.recorded_frames = session.recorded_frames.slice(-600);
    }
  }

  emitPhoneEvent(sessionId, {
    type: "pose",
    connected: true,
    pose: nextPose,
    frame_count: session.recorded_frames.length,
  });

  return {
    ok: true,
    pose: nextPose,
    frame_count: session.recorded_frames.length,
  };
}

export function savePhoneCamTake(sessionId, { frames = [], duration_sec = 0 } = {}) {
  const session = sessions.get(sessionId);
  if (!session) return null;

  const cleanFrames = Array.isArray(frames)
    ? frames
        .filter((f) => f && typeof f === "object")
        .slice(0, 600)
        .map((f, idx) => ({
          t: Number.isFinite(Number(f.t)) ? Number(Number(f.t).toFixed(3)) : Number((idx / 24).toFixed(3)),
          x: Number.isFinite(Number(f.x)) ? Number(Number(f.x).toFixed(3)) : 0,
          y: Number.isFinite(Number(f.y)) ? Number(Number(f.y).toFixed(3)) : -3.6,
          z: Number.isFinite(Number(f.z)) ? Number(Number(f.z).toFixed(3)) : 1.62,
          rx: Number.isFinite(Number(f.rx)) ? Number(Number(f.rx).toFixed(2)) : 88,
          ry: Number.isFinite(Number(f.ry)) ? Number(Number(f.ry).toFixed(2)) : 0,
          rz: Number.isFinite(Number(f.rz)) ? Number(Number(f.rz).toFixed(2)) : 0,
          lens_mm: Math.max(18, Math.min(200, Number(f.lens_mm) || session.pose.lens_mm || 35)),
        }))
    : [];

  if (cleanFrames.length > 0) {
    session.recorded_frames = cleanFrames;
    session.pose = { ...session.pose, ...cleanFrames[cleanFrames.length - 1], recording: false };
  }
  session.recording = false;
  session.connected = true;
  session.last_seen = new Date().toISOString();

  const dur =
    Number(duration_sec) ||
    (session.recorded_frames.length > 1
      ? Number((session.recorded_frames[session.recorded_frames.length - 1].t - session.recorded_frames[0].t).toFixed(2))
      : 3);

  emitPhoneEvent(sessionId, {
    type: "take_saved",
    frame_count: session.recorded_frames.length,
    duration_sec: Math.max(1, dur),
    frames: session.recorded_frames,
  });

  return {
    ok: true,
    session_id: sessionId,
    frame_count: session.recorded_frames.length,
    duration_sec: Math.max(1, dur),
    frames: session.recorded_frames,
  };
}

export function resetPhoneCamPose(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) return null;
  session.pose = { ...DEFAULT_POSE, lens_mm: session.pose.lens_mm || 35 };
  session.recording = false;
  session.recorded_frames = [];
  emitPhoneEvent(sessionId, {
    type: "reset",
    pose: session.pose,
    frame_count: 0,
  });
  return { ok: true, pose: session.pose };
}

/**
 * Generates a live Blender 5.3 GUI Add-on Bridge script (`bpy.app.timers`) so users who open Blender
 * directly can watch their phone drive the live Blender 3D viewport camera at 20Hz!
 */
export function sanitizePhoneCamSessionId(raw = "") {
  const clean = String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return clean || "session";
}

export function sanitizePhoneCamBaseUrl(raw = "http://127.0.0.1:3002") {
  try {
    const u = new URL(String(raw || "http://127.0.0.1:3002").trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return "http://127.0.0.1:3002";
    return `${u.protocol}//${u.host}`;
  } catch {
    return "http://127.0.0.1:3002";
  }
}

export function buildLiveBlenderAddonScript({ baseUrl = "http://127.0.0.1:3002", sessionId = "" } = {}) {
  const safeBase = sanitizePhoneCamBaseUrl(baseUrl);
  const safeSid = sanitizePhoneCamSessionId(sessionId);
  const safeUrl = JSON.stringify(`${safeBase}/api/media/blender/phone/${safeSid}`);
  return `# FRAYMUS Live Phone-to-Blender 5.3 Camera Bridge (Zero Paid Plugins!)
# Open Blender 5.3 -> Scripting workspace -> Open or Paste this script -> Click Run Script.
# Your phone viewfinder (QR code in FRAYMUS Media Forge) will drive the active Blender camera live!

import bpy, json, math, urllib.request

FRAYMUS_SESSION_URL = ${safeUrl}
POLL_INTERVAL_SEC = 0.05  # 20Hz live camera telemetry

def fraymus_poll_phone_cam():
    try:
        req = urllib.request.urlopen(FRAYMUS_SESSION_URL, timeout=0.35)
        data = json.loads(req.read().decode("utf-8"))
        pose = data.get("pose")
        cam = bpy.context.scene.camera
        if pose and cam:
            cam.location = (float(pose["x"]), float(pose["y"]), float(pose["z"]))
            cam.rotation_mode = 'XYZ'
            cam.rotation_euler = (
                math.radians(float(pose["rx"])),
                math.radians(float(pose["ry"])),
                math.radians(float(pose["rz"])),
            )
            if cam.data and hasattr(cam.data, "lens"):
                cam.data.lens = float(pose.get("lens_mm", 35))
    except Exception:
        pass
    return POLL_INTERVAL_SEC

# Register non-blocking 20Hz timer
if bpy.app.timers.is_registered(fraymus_poll_phone_cam):
    bpy.app.timers.unregister(fraymus_poll_phone_cam)
bpy.app.timers.register(fraymus_poll_phone_cam)
print("[FRAYMUS] Live Phone Camera Bridge active ->", FRAYMUS_SESSION_URL)
`;
}

/**
 * Serves the sleek, zero-dependency Mobile Cinema Viewfinder HTML5 Controller (`/phone-cam?session=<id>`).
 * Supports iPhone/Android Gyroscope (`DeviceOrientationEvent`), Touch-Drag Look, Virtual Walking Joystick,
 * 24-135mm Lens Zoom, Walking/Drone Mode, Reset Pose, and 20Hz Camera Take Recording!
 */
export function buildPhoneCamMobileHtml(sessionId = "", sceneId = "podcast-studio") {
  const safeId = String(sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  const safeScene = String(sceneId || "podcast-studio").replace(/[^a-zA-Z0-9_-]/g, "");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<title>FRAYMUS Phone-to-Blender Live Camera</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-user-select: none; user-select: none; touch-action: none; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #05070c; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  #viewfinder { position: fixed; inset: 0; width: 100%; height: 100%; }
  .hud-top { position: fixed; top: 12px; left: 12px; right: 12px; display: flex; justify-content: space-between; align-items: center; gap: 8px; pointer-events: none; z-index: 10; }
  .pill { pointer-events: auto; background: rgba(7,10,18,0.82); border: 1px solid rgba(0,243,255,0.4); border-radius: 999px; padding: 6px 12px; font-family: Consolas, monospace; font-size: 11px; color: #7dd3fc; display: inline-flex; align-items: center; gap: 6px; }
  .pill.rec { border-color: #ff2a6d; color: #fda4af; }
  .btn { pointer-events: auto; border: 1px solid rgba(148,163,184,0.35); background: rgba(15,23,42,0.88); color: #f8fafc; border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 600; cursor: pointer; }
  .btn.active { border-color: #00f3ff; background: rgba(0,243,255,0.2); color: #e0f2fe; }
  .btn.amber { border-color: #ffb800; background: rgba(255,184,0,0.2); color: #fef08a; }
  .hud-bottom { position: fixed; bottom: 14px; left: 12px; right: 12px; display: flex; flex-direction: column; gap: 10px; z-index: 10; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
  .lenses { display: flex; gap: 6px; flex-wrap: wrap; }
  .lens-btn { border: 1px solid rgba(148,163,184,0.3); background: rgba(15,23,42,0.85); color: #cbd5e1; border-radius: 8px; padding: 6px 10px; font-family: Consolas, monospace; font-size: 11px; }
  .lens-btn.active { border-color: #ffb800; color: #fde047; background: rgba(255,184,0,0.2); }
  #recBtn { width: 72px; height: 72px; border-radius: 50%; border: 4px solid #f8fafc; background: #dc2626; color: white; font-weight: 800; font-size: 11px; font-family: Consolas, monospace; box-shadow: 0 0 24px rgba(220,38,38,0.55); cursor: pointer; }
  #recBtn.recording { border-radius: 18px; background: #ff2a6d; animation: pulse 1s infinite; }
  @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
  #joyZone { width: 116px; height: 116px; border-radius: 50%; border: 2px dashed rgba(0,243,255,0.45); background: rgba(5,10,20,0.55); position: relative; display: flex; align-items: center; justify-content: center; font-family: Consolas, monospace; font-size: 10px; color: rgba(125,211,252,0.75); }
  #joyKnob { width: 42px; height: 42px; border-radius: 50%; background: rgba(0,243,255,0.38); border: 2px solid #00f3ff; position: absolute; pointer-events: none; }
</style>
</head>
<body>
<canvas id="viewfinder"></canvas>

<div class="hud-top">
  <div class="pill" id="statusPill">● FRAYMUS CAM · ${safeScene.toUpperCase()}</div>
  <div class="pill" id="telemetryPill">X:0.0 Y:-3.6 Z:1.6 · 35mm</div>
</div>

<div class="hud-bottom">
  <div class="row">
    <div style="display:flex;gap:6px;flex-wrap:wrap;">
      <button class="btn" id="gyroBtn">Enable Gyro</button>
      <button class="btn active" id="modeBtn">Mode: Walking</button>
      <button class="btn amber" id="resetBtn">Reset Pose</button>
    </div>
    <div class="lenses" id="lensBar">
      <button class="lens-btn" data-mm="24">24mm</button>
      <button class="lens-btn active" data-mm="35">35mm</button>
      <button class="lens-btn" data-mm="50">50mm</button>
      <button class="lens-btn" data-mm="85">85mm</button>
      <button class="lens-btn" data-mm="135">135mm</button>
    </div>
  </div>
  <div class="row" style="align-items:flex-end;">
    <div id="joyZone">WALK PAD<div id="joyKnob"></div></div>
    <div style="text-align:center;">
      <button id="recBtn">REC</button>
      <div id="recHint" style="font-family:Consolas,monospace;font-size:10px;color:#94a3b8;margin-top:4px;">Drag screen to pan/tilt</div>
    </div>
  </div>
</div>

<script>
const SESSION_ID = "${safeId}";
const canvas = document.getElementById('viewfinder');
const ctx = canvas.getContext('2d');
const statusPill = document.getElementById('statusPill');
const telemetryPill = document.getElementById('telemetryPill');
const recBtn = document.getElementById('recBtn');
const recHint = document.getElementById('recHint');
const gyroBtn = document.getElementById('gyroBtn');
const modeBtn = document.getElementById('modeBtn');
const resetBtn = document.getElementById('resetBtn');
const joyZone = document.getElementById('joyZone');
const joyKnob = document.getElementById('joyKnob');

const pose = { x: 0, y: -3.6, z: 1.62, rx: 88, ry: 0, rz: 0, lens_mm: 35, mode: 'walking', recording: false };
let gyroActive = false;
let gyroBase = null;
let joyVec = { x: 0, y: 0 };
let lookDrag = null;
let recFrames = [];
let recStartMs = 0;

function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resize);
resize();

// Lens buttons
document.getElementById('lensBar').addEventListener('click', (e) => {
  const mm = Number(e.target.dataset?.mm);
  if (!mm) return;
  pose.lens_mm = mm;
  document.querySelectorAll('.lens-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.mm) === mm));
});

modeBtn.addEventListener('click', () => {
  pose.mode = pose.mode === 'walking' ? 'drone' : 'walking';
  modeBtn.textContent = 'Mode: ' + (pose.mode === 'walking' ? 'Walking' : 'Drone');
});

resetBtn.addEventListener('click', async () => {
  pose.x = 0; pose.y = -3.6; pose.z = 1.62; pose.rx = 88; pose.ry = 0; pose.rz = 0;
  gyroBase = null;
  if (SESSION_ID) {
    fetch('/api/media/blender/phone/' + SESSION_ID + '/reset', { method: 'POST' }).catch(() => {});
  }
});

// Gyroscope support (iOS 13+ & Android)
gyroBtn.addEventListener('click', async () => {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const perm = await DeviceOrientationEvent.requestPermission();
      if (perm !== 'granted') return;
    }
    gyroActive = !gyroActive;
    gyroBase = null;
    gyroBtn.classList.toggle('active', gyroActive);
    gyroBtn.textContent = gyroActive ? 'Gyro: LIVE' : 'Enable Gyro';
  } catch (err) {
    recHint.textContent = 'Use touch-drag look (HTTPS needed for iOS gyro)';
  }
});

window.addEventListener('deviceorientation', (e) => {
  if (!gyroActive || e.alpha == null) return;
  if (!gyroBase) gyroBase = { a: e.alpha, b: e.beta, g: e.gamma };
  const dYaw = ((e.alpha - gyroBase.a + 540) % 360) - 180;
  const dPitch = Math.max(-45, Math.min(45, (e.beta - gyroBase.b)));
  const dRoll = Math.max(-25, Math.min(25, (e.gamma - gyroBase.g) * 0.45));
  pose.rz = dYaw;
  pose.rx = 88 + dPitch;
  pose.ry = dRoll;
});

// Touch / Mouse Drag to Look anywhere on viewfinder canvas
canvas.addEventListener('pointerdown', (e) => {
  lookDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: pose.rx, rz: pose.rz };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!lookDrag || lookDrag.id !== e.pointerId) return;
  const dx = e.clientX - lookDrag.x;
  const dy = e.clientY - lookDrag.y;
  pose.rz = lookDrag.rz - dx * 0.22;
  pose.rx = Math.max(40, Math.min(135, lookDrag.rx - dy * 0.18));
});
canvas.addEventListener('pointerup', () => { lookDrag = null; });

// Virtual Walking Thumbstick
let joyPtr = null;
joyZone.addEventListener('pointerdown', (e) => {
  joyPtr = e.pointerId;
  joyZone.setPointerCapture(e.pointerId);
  updateJoy(e);
});
joyZone.addEventListener('pointermove', (e) => { if (joyPtr === e.pointerId) updateJoy(e); });
joyZone.addEventListener('pointerup', () => {
  joyPtr = null; joyVec = { x: 0, y: 0 };
  joyKnob.style.transform = 'translate(0px, 0px)';
});
function updateJoy(e) {
  const r = joyZone.getBoundingClientRect();
  const dx = Math.max(-42, Math.min(42, e.clientX - (r.left + r.width / 2)));
  const dy = Math.max(-42, Math.min(42, e.clientY - (r.top + r.height / 2)));
  joyVec = { x: dx / 42, y: -dy / 42 };
  joyKnob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
}

// Record Take Toggle
recBtn.addEventListener('click', async () => {
  if (!pose.recording) {
    recFrames = [];
    recStartMs = performance.now();
    pose.recording = true;
    recBtn.classList.add('recording');
    recBtn.textContent = 'STOP';
    statusPill.classList.add('rec');
    statusPill.textContent = '● REC CAMERA TAKE';
  } else {
    pose.recording = false;
    recBtn.classList.remove('recording');
    recBtn.textContent = 'REC';
    statusPill.classList.remove('rec');
    statusPill.textContent = '✓ SENT TO BLENDER (' + recFrames.length + 'f)';
    const dur = Math.max(1, (performance.now() - recStartMs) / 1000);
    if (SESSION_ID && recFrames.length > 0) {
      await fetch('/api/media/blender/phone/' + SESSION_ID + '/take', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frames: recFrames, duration_sec: dur })
      }).catch(() => {});
      recHint.textContent = 'Take synced! Click Render in Desktop Studio';
    }
  }
});

// 60FPS Viewfinder Renderer + Walking Motion Integration
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;

  if (Math.abs(joyVec.x) > 0.05 || Math.abs(joyVec.y) > 0.05) {
    const yawRad = (pose.rz * Math.PI) / 180;
    const speed = 2.4 * dt;
    const fwdX = -Math.sin(yawRad), fwdY = Math.cos(yawRad);
    const rightX = Math.cos(yawRad), rightY = Math.sin(yawRad);
    pose.x += (fwdX * joyVec.y + rightX * joyVec.x) * speed;
    pose.y += (fwdY * joyVec.y + rightY * joyVec.x) * speed;
    if (pose.mode === 'drone') {
      pose.z = Math.max(0.4, Math.min(5.0, pose.z + ((pose.rx - 88) / 45) * joyVec.y * speed));
    } else {
      pose.z = 1.62 + Math.abs(Math.sin(now * 0.008)) * 0.045;
    }
  }

  // Draw live perspective viewfinder grid tilted/panned by camera pose
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#050812';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-pose.ry * Math.PI) / 180);
  const pitchOff = (pose.rx - 88) * 6;
  const yawShift = ((pose.rz % 30) / 30) * 80;
  const horizonY = pitchOff;
  ctx.strokeStyle = 'rgba(0,243,255,0.22)';
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 36 + yawShift, horizonY);
    ctx.lineTo(i * 190 + yawShift * 2.5, H);
    ctx.stroke();
  }
  for (let r = 0; r < 8; r++) {
    const y = horizonY + Math.pow(r / 8, 1.7) * (H * 0.65);
    ctx.beginPath(); ctx.moveTo(-W, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // Center cinema crosshair
  ctx.strokeStyle = pose.recording ? '#ff2a6d' : '#ffb800';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
  ctx.restore();

  telemetryPill.textContent = 'X:' + pose.x.toFixed(1) + ' Y:' + pose.y.toFixed(1) + ' Z:' + pose.z.toFixed(1) + ' · ' + pose.lens_mm + 'mm';
}
requestAnimationFrame(loop);

// 20Hz live pose telemetry & frame recording
setInterval(() => {
  const t = pose.recording ? (performance.now() - recStartMs) / 1000 : 0;
  if (pose.recording) {
    recFrames.push({ t: Number(t.toFixed(3)), x: pose.x, y: pose.y, z: pose.z, rx: pose.rx, ry: pose.ry, rz: pose.rz, lens_mm: pose.lens_mm });
    recHint.textContent = 'Recording: ' + t.toFixed(1) + 's (' + recFrames.length + ' keyframes)';
  }
  if (SESSION_ID) {
    fetch('/api/media/blender/phone/' + SESSION_ID + '/pose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...pose, t })
    }).catch(() => {});
  }
}, 50);
</script>
</body>
</html>`;
}

// True 30fps Frame-by-Frame HyperFrames Video Renderer via Chrome DevTools Protocol (CDP).
// Uses Node 22 built-in WebSocket — zero Playwright/Puppeteer install required!
// Steps window.__timelines["main"].seek(t) frame-by-frame at exact fps and pipes into FFmpeg H.264.

import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function getFreePort() {
  return await new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitForCdpTarget(port, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Timed out waiting for Chrome DevTools Protocol target");
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();

    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = nextId++;
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          try {
            ws.close();
          } catch {
            // ignore
          }
        },
      });
    });

    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      }
    });

    ws.addEventListener("error", (err) => reject(err));
  });
}

/**
 * Generates a rich, kinetic 30fps motion-graphics HyperFrames HTML composition
 * where every animation (particle field, glowing orbital rings, spring-eased kinetic headlines,
 * animated telemetry bars, progress HUD) is deterministically driven by seek(t).
 */
export function buildCinematicHyperFramesHtml({
  title = "FRAYMUS STUDIO",
  beats = [
    {
      kicker: "01 · LOCAL GPU ENGINE",
      headline: "Zero Cloud Rent.\nFull RTX Power.",
      body: "ComfyUI SDXL + Wan 2.2 TI2V 5B + ACE-Step 1.5 Turbo running 100% on your own machine.",
      metricLabel: "LOCAL RENDER COST",
      metricValue: "$0.00 / CLIP",
      accent: "#f59e0b",
    },
    {
      kicker: "02 · 18-RULE STORY SHORTS",
      headline: "Frame-Accurate.\nWord-Synced.",
      body: "Neural voiceover, exact word-boundary captions, warm-light QC, and -14 LUFS broadcast mastering.",
      metricLabel: "LOUDNESS TARGET",
      metricValue: "-14.0 LUFS",
      accent: "#38bdf8",
    },
    {
      kicker: "03 · CRYPTOGRAPHIC PROOF",
      headline: "Signed & Verified\nOn Local SQLite.",
      body: "Ed25519 SVA-ER/1 receipts, Privacy Membrane sealing, and 1-tap approval gating.",
      metricLabel: "RECEIPT INTEGRITY",
      metricValue: "Ed25519 PASS",
      accent: "#10b981",
    },
  ],
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 10,
}) {
  const beatsJson = JSON.stringify(beats);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title} · HyperFrames 30fps</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${width}px; height: ${height}px; overflow: hidden; background: #050816; color: #f8fafc; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
  #stage { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; background: #050816; }
  canvas#bg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .grid-overlay {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(circle at 50% 45%, black 35%, transparent 85%);
  }
  .clip {
    position: absolute; inset: 72px 84px 96px 84px;
    display: grid; grid-template-columns: 1.45fr 0.75fr; gap: 36px; align-items: center;
    opacity: 0; pointer-events: none;
  }
  .left { display: flex; flex-direction: column; gap: 18px; }
  .pill {
    display: inline-flex; align-items: center; gap: 10px; width: fit-content;
    padding: 8px 16px; border-radius: 999px;
    font-family: Consolas, monospace; font-size: 15px; font-weight: 700; letter-spacing: 0.16em;
    border: 1px solid rgba(255,255,255,0.2); background: rgba(15,23,42,0.72);
  }
  .dot { width: 9px; height: 9px; border-radius: 50%; }
  h1 { font-size: 66px; line-height: 1.03; font-weight: 800; letter-spacing: -0.03em; white-space: pre-line; text-shadow: 0 12px 40px rgba(0,0,0,0.6); }
  p.body { font-size: 24px; line-height: 1.42; color: rgba(226,232,240,0.88); max-width: 34ch; }
  .metric-card {
    padding: 32px; border-radius: 26px;
    border: 1px solid rgba(255,255,255,0.16);
    background: linear-gradient(155deg, rgba(15,23,42,0.86), rgba(30,41,59,0.52));
    box-shadow: 0 28px 80px rgba(0,0,0,0.55);
    display: flex; flex-direction: column; gap: 14px;
  }
  .m-label { font-family: Consolas, monospace; font-size: 13px; letter-spacing: 0.18em; color: rgba(148,163,184,0.9); }
  .m-val { font-size: 38px; font-weight: 800; font-family: Consolas, monospace; letter-spacing: -0.02em; }
  .bars { display: flex; align-items: flex-end; gap: 7px; height: 74px; padding-top: 10px; }
  .bar-col { flex: 1; border-radius: 6px; min-height: 10px; }
  #hud {
    position: absolute; left: 84px; right: 84px; bottom: 32px;
    display: flex; align-items: center; gap: 16px;
    font-family: Consolas, monospace; font-size: 14px; color: rgba(203,213,225,0.85);
  }
  #track { flex: 1; height: 6px; border-radius: 99px; background: rgba(255,255,255,0.14); overflow: hidden; }
  #fill { height: 100%; width: 0%; border-radius: 99px; background: linear-gradient(90deg, #6366f1, #f59e0b, #10b981); }
</style>
</head>
<body>
  <div id="stage" data-composition-id="main" data-start="0" data-duration="${durationSec}" data-width="${width}" data-height="${height}" data-fps="${fps}">
    <canvas id="bg" width="${width}" height="${height}"></canvas>
    <div class="grid-overlay"></div>
    <div id="clips-root"></div>
    <div id="hud">
      <span>${title} · ${width}×${height} @ ${fps}FPS</span>
      <div id="track"><div id="fill"></div></div>
      <span id="tc">00.00s / ${durationSec.toFixed(2)}s</span>
    </div>
  </div>
<script>
(function () {
  const W = ${width}, H = ${height}, TOTAL = ${durationSec};
  const BEATS = ${beatsJson};
  const segDur = TOTAL / BEATS.length;
  const root = document.getElementById("clips-root");
  const fill = document.getElementById("fill");
  const tc = document.getElementById("tc");
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");

  const clipEls = BEATS.map((b, i) => {
    const el = document.createElement("div");
    el.className = "clip";
    el.dataset.start = (i * segDur).toFixed(2);
    el.dataset.duration = segDur.toFixed(2);
    el.dataset.trackIndex = "0";
    el.innerHTML = \`
      <div class="left">
        <div class="pill"><span class="dot" style="background:\${b.accent};box-shadow:0 0 14px \${b.accent}"></span>\${b.kicker}</div>
        <h1>\${b.headline}</h1>
        <p class="body">\${b.body}</p>
      </div>
      <div class="metric-card" style="border-color:\${b.accent}55">
        <div class="m-label">\${b.metricLabel}</div>
        <div class="m-val" style="color:\${b.accent}">\${b.metricValue}</div>
        <div class="bars">\${Array.from({length: 14}, (_, k) => \`<div class="bar-col" data-k="\${k}" style="background:\${b.accent}"></div>\`).join("")}</div>
      </div>
    \`;
    root.appendChild(el);
    return { el, beat: b, start: i * segDur, dur: segDur };
  });

  function easeOutCubic(x) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3); }

  let currentTime = 0;
  function seek(t) {
    currentTime = Math.max(0, Math.min(TOTAL, Number(t) || 0));
    const p = currentTime / TOTAL;
    fill.style.width = (p * 100).toFixed(2) + "%";
    tc.textContent = currentTime.toFixed(2).padStart(5, "0") + "s / " + TOTAL.toFixed(2) + "s";

    // Active beat accent for glowing canvas background
    const activeIdx = Math.min(BEATS.length - 1, Math.floor(currentTime / segDur));
    const accent = BEATS[activeIdx].accent;

    // Animated kinetic background canvas (orbital glow + moving wave + particles)
    ctx.clearRect(0, 0, W, H);
    const gx = W * (0.25 + 0.5 * Math.sin(currentTime * 0.7));
    const gy = H * (0.28 + 0.18 * Math.cos(currentTime * 0.9));
    const grad = ctx.createRadialGradient(gx, gy, 30, gx, gy, W * 0.65);
    grad.addColorStop(0, accent + "48");
    grad.addColorStop(0.5, "#312e8144");
    grad.addColorStop(1, "#050816");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Sweeping harmonic sine ribbons
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      ctx.strokeStyle = layer === 0 ? accent + "66" : "rgba(129,140,248,0.22)";
      ctx.lineWidth = layer === 0 ? 2.5 : 1.5;
      for (let x = 0; x <= W; x += 16) {
        const y = H * (0.68 + layer * 0.06) + Math.sin(x * 0.008 + currentTime * (2.4 + layer) + layer) * (24 + layer * 10);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Floating deterministic particles
    for (let i = 0; i < 36; i++) {
      const px = ((i * 197.3 + currentTime * (35 + (i % 5) * 14)) % (W + 80)) - 40;
      const py = ((i * 89.7 + Math.sin(currentTime * 1.4 + i) * 32) % H + H) % H;
      const r = 1.6 + (i % 3) * 1.2;
      ctx.fillStyle = i % 3 === 0 ? accent + "bb" : "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animate each beat clip with crisp spring-in / slide-out + live audio-like equalizer bars
    clipEls.forEach(({ el, start, dur }, idx) => {
      const local = currentTime - start;
      const inWindow = local >= 0 && (local < dur || (idx === clipEls.length - 1 && currentTime >= TOTAL));
      if (!inWindow) {
        el.style.opacity = "0";
        return;
      }
      const enter = easeOutCubic(local / 0.45);
      const exit = idx === clipEls.length - 1 ? 1 : easeOutCubic((dur - local) / 0.35);
      const alpha = Math.min(enter, exit);
      const slideY = (1 - enter) * 36;
      const scale = 0.96 + 0.04 * enter;
      el.style.opacity = alpha.toFixed(3);
      el.style.transform = \`translateY(\${slideY.toFixed(1)}px) scale(\${scale.toFixed(4)})\`;

      el.querySelectorAll(".bar-col").forEach((bar) => {
        const k = Number(bar.dataset.k);
        const hPct = 18 + 78 * Math.abs(Math.sin(currentTime * 5.2 + k * 0.65 + idx));
        bar.style.height = hPct.toFixed(1) + "%";
        bar.style.opacity = (0.45 + 0.55 * (hPct / 100)).toFixed(2);
      });
    });
  }

  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = {
    paused: true,
    duration: () => TOTAL,
    time: (t) => (t === undefined ? currentTime : (seek(t), window.__timelines["main"])),
    seek,
  };
  seek(0);
})();
</script>
</body>
</html>`;
}

/**
 * Renders ANY HyperFrames HTML file into a buttery smooth 30fps H.264 MP4 video
 * by stepping window.__timelines["main"].seek(t) frame-by-frame via Chrome DevTools Protocol.
 */
export async function renderHyperFramesToMp4({
  htmlPath,
  outMp4Path,
  width = 1280,
  height = 720,
  fps = 30,
  durationSec = 10,
  voicePath = "",
  musicPath = "",
}) {
  const chrome = findChrome();
  if (!chrome) throw new Error("Chrome/Edge not found for CDP HyperFrames rendering");

  const port = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-cdp-"));
  const framesDir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-frames-"));
  const fileUrl = pathToFileURL(htmlPath).href;

  const proc = spawn(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      `--window-size=${width},${height}`,
      fileUrl,
    ],
    { stdio: "ignore", windowsHide: true }
  );

  let cdp = null;
  try {
    const wsUrl = await waitForCdpTarget(port);
    cdp = await createCdpClient(wsUrl);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait briefly for DOM & timeline initialization
    await new Promise((r) => setTimeout(r, 400));

    const totalFrames = Math.max(1, Math.round(durationSec * fps));
    for (let f = 0; f < totalFrames; f++) {
      const t = (f / fps).toFixed(4);
      await cdp.send("Runtime.evaluate", {
        expression: `window.__timelines && window.__timelines["main"] && window.__timelines["main"].seek(${t})`,
        awaitPromise: false,
      });
      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 92,
      });
      const frameFile = path.join(framesDir, `frame_${String(f).padStart(5, "0")}.jpg`);
      fs.writeFileSync(frameFile, Buffer.from(data, "base64"));
    }

    fs.mkdirSync(path.dirname(outMp4Path), { recursive: true });

    // Build FFmpeg mux command (video + optional neural voiceover + optional ducked AI music bed)
    const args = ["-y", "-framerate", String(fps), "-i", path.join(framesDir, "frame_%05d.jpg")];
    if (voicePath && fs.existsSync(voicePath) && musicPath && fs.existsSync(musicPath)) {
      args.push(
        "-i",
        voicePath,
        "-i",
        musicPath,
        "-filter_complex",
        `[1:a]aresample=48000,volume=1.0[vo];[2:a]aresample=48000,volume=0.22,afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0.5, durationSec - 1.0)}:d=1.0[bg];[vo][bg]amix=inputs=2:duration=first:dropout_transition=2,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
        "-map",
        "0:v",
        "-map",
        "[aout]"
      );
    } else if (voicePath && fs.existsSync(voicePath)) {
      args.push(
        "-i",
        voicePath,
        "-filter_complex",
        "[1:a]aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=11[aout]",
        "-map",
        "0:v",
        "-map",
        "[aout]"
      );
    } else if (musicPath && fs.existsSync(musicPath)) {
      args.push(
        "-i",
        musicPath,
        "-filter_complex",
        `[1:a]aresample=48000,afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(0.5, durationSec - 0.8)}:d=0.8,loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
        "-map",
        "0:v",
        "-map",
        "[aout]"
      );
    } else {
      args.push("-map", "0:v");
    }

    args.push(
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      "48000",
      "-b:a",
      "192k",
      "-shortest",
      outMp4Path
    );

    execFileSync("ffmpeg", args, { stdio: "pipe", timeout: 120_000 });
    return { outMp4Path, totalFrames, fps, width, height, durationSec };
  } finally {
    cdp?.close();
    try {
      proc.kill();
    } catch {
      // ignore
    }
    try {
      fs.rmSync(framesDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 80 });
    } catch {
      // ignore Windows temp-dir cleanup race
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 80 });
    } catch {
      // ignore Chrome Windows profile lock race
    }
  }
}

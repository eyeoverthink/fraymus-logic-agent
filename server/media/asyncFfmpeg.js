// FRAYMUS v9.1.0 — Non-Blocking Async FFmpeg Semaphore Pool, h264_nvenc Auto-Probe & Active Child Registry
// Eliminates event-loop stalls during heavy video encodes so HTTP 206 streaming, SSE, /mcp, and /a2a stay responsive.

import { spawn } from "node:child_process";

const MAX_LOG_BYTES = 64 * 1024;
const activeChildren = new Set();
const waitQueue = [];
let activeCount = 0;
let totalCompleted = 0;
let totalFailed = 0;

let encoderProbePromise = null;
let cachedEncoderInfo = null;

function getConcurrencyLimit() {
  const n = Number.parseInt(process.env.FRAYMUS_FFMPEG_CONCURRENCY || "2", 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 8) : 2;
}

function acquireSlot(signal = null) {
  const limit = getConcurrencyLimit();
  if (signal?.aborted) {
    return Promise.reject(new Error("ffmpeg semaphore acquire aborted before start"));
  }
  if (activeCount < limit) {
    activeCount += 1;
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      const idx = waitQueue.indexOf(grant);
      if (idx >= 0) waitQueue.splice(idx, 1);
      reject(new Error("ffmpeg semaphore acquire aborted while queued"));
    };
    const grant = () => {
      if (settled) return;
      settled = true;
      if (signal) signal.removeEventListener("abort", onAbort);
      activeCount += 1;
      resolve();
    };
    if (signal) signal.addEventListener("abort", onAbort, { once: true });
    waitQueue.push(grant);
  });
}

function releaseSlot() {
  activeCount = Math.max(0, activeCount - 1);
  if (waitQueue.length > 0 && activeCount < getConcurrencyLimit()) {
    const next = waitQueue.shift();
    if (next) next();
  }
}

function appendCapped(buf, chunk) {
  const next = buf + chunk.toString("utf8");
  return next.length > MAX_LOG_BYTES ? next.slice(next.length - MAX_LOG_BYTES) : next;
}

function killChildSafely(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  try {
    child.kill("SIGTERM");
  } catch {
    /* ignore */
  }
  const timer = setTimeout(() => {
    if (child.exitCode === null) {
      if (process.platform === "win32" && child.pid) {
        try {
          const tk = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
            stdio: "ignore",
            windowsHide: true,
          });
          tk.unref();
        } catch {
          /* ignore */
        }
      }
      try {
        child.kill("SIGKILL");
      } catch {
        /* ignore */
      }
    }
  }, 1500);
  if (typeof timer.unref === "function") timer.unref();
}

function spawnTracked(bin, args, { timeoutMs = 180_000, signal = null, label = bin } = {}) {
  return new Promise((resolve, reject) => {
    const startMs = Date.now();
    if (signal?.aborted) {
      reject(new Error(`${label} aborted before start`));
      return;
    }

    const child = spawn(bin, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    activeChildren.add(child);

    let stdout = "";
    let stderr = "";
    let settled = false;

    const cleanup = () => {
      activeChildren.delete(child);
      if (timeoutHandle) clearTimeout(timeoutHandle);
      if (signal && onAbort) signal.removeEventListener("abort", onAbort);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      killChildSafely(child);
      cleanup();
      reject(new Error(`${label} aborted by caller`));
    };
    if (signal) signal.addEventListener("abort", onAbort, { once: true });

    const timeoutHandle =
      timeoutMs > 0
        ? setTimeout(() => {
            if (settled) return;
            settled = true;
            killChildSafely(child);
            cleanup();
            reject(new Error(`${label} timed out after ${timeoutMs}ms`));
          }, timeoutMs)
        : null;
    if (timeoutHandle && typeof timeoutHandle.unref === "function") timeoutHandle.unref();

    child.stdout?.on("data", (d) => {
      stdout = appendCapped(stdout, d);
    });
    child.stderr?.on("data", (d) => {
      stderr = appendCapped(stderr, d);
    });

    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      cleanup();
      const durationMs = Math.max(1, Date.now() - startMs);
      if (code === 0) {
        resolve({ stdout, stderr, code: 0, durationMs });
      } else {
        const tail = stderr.trim().slice(-600);
        const err = new Error(`${label} exited with code ${code}${tail ? `: ${tail}` : ""}`);
        err.code = code;
        err.stderr = stderr;
        reject(err);
      }
    });
  });
}

export async function runFfmpegAsync(args, { timeoutMs = 180_000, signal = null, label = "ffmpeg" } = {}) {
  await acquireSlot(signal);
  try {
    const res = await spawnTracked("ffmpeg", args, { timeoutMs, signal, label });
    totalCompleted += 1;
    return res;
  } catch (err) {
    totalFailed += 1;
    throw err;
  } finally {
    releaseSlot();
  }
}

export async function runFfmpegBinaryAsync(
  args,
  { stdinBuffer = null, captureStdout = false, timeoutMs = 60_000, signal = null, label = "ffmpeg-bin" } = {}
) {
  await acquireSlot(signal);
  try {
    const res = await new Promise((resolve, reject) => {
      const startMs = Date.now();
      if (signal?.aborted) {
        reject(new Error(`${label} aborted before start`));
        return;
      }
      const child = spawn("ffmpeg", args, {
        stdio: [stdinBuffer ? "pipe" : "ignore", captureStdout ? "pipe" : "ignore", "pipe"],
        windowsHide: true,
      });
      activeChildren.add(child);

      const outChunks = [];
      let stderr = "";
      let settled = false;

      const cleanup = () => {
        activeChildren.delete(child);
        if (timeoutHandle) clearTimeout(timeoutHandle);
        if (signal && onAbort) signal.removeEventListener("abort", onAbort);
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        killChildSafely(child);
        cleanup();
        reject(new Error(`${label} aborted by caller`));
      };
      if (signal) signal.addEventListener("abort", onAbort, { once: true });

      const timeoutHandle =
        timeoutMs > 0
          ? setTimeout(() => {
              if (settled) return;
              settled = true;
              killChildSafely(child);
              cleanup();
              reject(new Error(`${label} timed out after ${timeoutMs}ms`));
            }, timeoutMs)
          : null;
      if (timeoutHandle && typeof timeoutHandle.unref === "function") timeoutHandle.unref();

      if (captureStdout) {
        child.stdout?.on("data", (chunk) => outChunks.push(chunk));
      }
      child.stderr?.on("data", (d) => {
        stderr = appendCapped(stderr, d);
      });
      child.on("error", (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      });
      child.on("close", (code) => {
        if (settled) return;
        settled = true;
        cleanup();
        const durationMs = Math.max(1, Date.now() - startMs);
        if (code === 0) {
          resolve({
            stdoutBuffer: captureStdout ? Buffer.concat(outChunks) : Buffer.alloc(0),
            stderr,
            code: 0,
            durationMs,
          });
        } else {
          const tail = stderr.trim().slice(-600);
          const err = new Error(`${label} exited with code ${code}${tail ? `: ${tail}` : ""}`);
          err.code = code;
          err.stderr = stderr;
          reject(err);
        }
      });

      if (stdinBuffer && child.stdin) {
        child.stdin.on("error", () => {
          /* ignore EPIPE if ffmpeg exits early */
        });
        child.stdin.end(stdinBuffer);
      }
    });
    totalCompleted += 1;
    return res;
  } catch (err) {
    totalFailed += 1;
    throw err;
  } finally {
    releaseSlot();
  }
}

export async function runFfprobeAsync(args, { timeoutMs = 15_000, signal = null } = {}) {
  return spawnTracked("ffprobe", args, { timeoutMs, signal, label: "ffprobe" });
}

export async function ffprobeVideoAsync(videoPath, { timeoutMs = 15_000, signal = null } = {}) {
  const res = await runFfprobeAsync(
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate",
      "-of",
      "json",
      videoPath,
    ],
    { timeoutMs, signal }
  );
  return JSON.parse(res.stdout || "{}");
}

export async function measureEbuR128Async(videoPath, { timeoutMs = 30_000, signal = null } = {}) {
  const res = await spawnTracked(
    "ffmpeg",
    ["-hide_banner", "-i", videoPath, "-af", "ebur128=peak=true", "-f", "null", "-"],
    { timeoutMs, signal, label: "ffmpeg-ebur128" }
  ).catch((err) => ({ stderr: err?.stderr || "" }));
  const stderr = res?.stderr || "";
  const summary = stderr.includes("Summary:") ? stderr.split("Summary:").pop() : stderr;
  const iMatch = summary.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const lraMatch = summary.match(/LRA:\s*(-?\d+(?:\.\d+)?)\s*LU/);
  const peakMatch = summary.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  const peakVal = peakMatch ? Number(peakMatch[1]) : null;
  return {
    integrated_lufs: iMatch ? Number(iMatch[1]) : null,
    lra_lu: lraMatch ? Number(lraMatch[1]) : null,
    true_peak_dbfs: peakVal,
    true_peak_dbtp: peakVal,
  };
}

export function resetEncoderProbeCache() {
  encoderProbePromise = null;
  cachedEncoderInfo = null;
}

export async function probeVideoEncoder({ forceCpu = false } = {}) {
  const cpuForced = forceCpu || process.env.FRAYMUS_FORCE_CPU_ENCODE === "1" || process.env.NODE_ENV === "test";
  if (cpuForced) {
    return {
      encoder: "libx264",
      nvenc_available: false,
      reason: "cpu_forced_or_test",
    };
  }
  if (cachedEncoderInfo) return cachedEncoderInfo;
  if (!encoderProbePromise) {
    encoderProbePromise = (async () => {
      try {
        await spawnTracked(
          "ffmpeg",
          [
            "-hide_banner",
            "-loglevel",
            "error",
            "-f",
            "lavfi",
            "-i",
            "color=c=black:s=256x256:d=0.05",
            "-frames:v",
            "1",
            "-c:v",
            "h264_nvenc",
            "-preset",
            "p4",
            "-f",
            "null",
            "-",
          ],
          { timeoutMs: 8_000, label: "ffmpeg-nvenc-probe" }
        );
        cachedEncoderInfo = { encoder: "h264_nvenc", nvenc_available: true, reason: "nvenc_verified" };
      } catch {
        cachedEncoderInfo = { encoder: "libx264", nvenc_available: false, reason: "cpu_fallback" };
      }
      return cachedEncoderInfo;
    })();
  }
  return encoderProbePromise;
}

export async function getPreferredVideoEncodeArgs({
  crf = 20,
  preset = "veryfast",
  pixFmt = "yuv420p",
  forceCpu = false,
} = {}) {
  const info = await probeVideoEncoder({ forceCpu });
  if (info.nvenc_available) {
    return {
      encoder: "h264_nvenc",
      args: ["-c:v", "h264_nvenc", "-preset", "p4", "-cq", String(crf), "-pix_fmt", pixFmt],
    };
  }
  return {
    encoder: "libx264",
    args: ["-c:v", "libx264", "-preset", preset, "-crf", String(crf), "-pix_fmt", pixFmt],
  };
}

export function shutdownActiveFfmpegChildren() {
  let killed = 0;
  for (const child of [...activeChildren]) {
    killChildSafely(child);
    killed += 1;
  }
  return killed;
}

export function getAsyncFfmpegStats() {
  return {
    concurrency_limit: getConcurrencyLimit(),
    active_jobs: activeCount,
    queued_jobs: waitQueue.length,
    tracked_children: activeChildren.size,
    preferred_encoder: cachedEncoderInfo?.encoder || "unprobed",
    nvenc_available: Boolean(cachedEncoderInfo?.nvenc_available),
    total_completed: totalCompleted,
    total_failed: totalFailed,
  };
}

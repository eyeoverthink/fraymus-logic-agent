// FORGE x Creator Nexus Sovereign Creative Suite (v2.7.0)
// Abstracted & unified from eyeoverthink public GitHub repositories:
//   - CreatorDNA (creator-nexus)
//   - FORGE Pitch Arena (forge-agentic-studio + creator-nexus sparkEngine/ideaFinder)
//   - Hypit Shot-by-Shot Video Deconstructor & Remixer (creator-nexus/base44/functions/hypit)
//   - REA Evidence-Backed Reverse Engineering Workbench (creator-nexus/base44/functions/rea)
//   - Shaped Video Player Stacked Color+Matte H.264 Exporter (Shaped-player)

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { invokeStructuredLLM, resolveProviderConfig } from "../llm.js";
import { assertPublicImageUrl } from "./imageCascade.js";
import { ffprobeVideo } from "./videoProducer.js";

// =========================================================================
// 1. CREATOR DNA (Persistent Sovereign Brand Identity in SQLite)
// =========================================================================
export const DEFAULT_CREATOR_DNA = {
  interests: "Sovereign local AI, creative film direction, open-source developer tools, visual craft",
  skills: "Full-stack engineering, AI workflow architecture, cinematography, sound design",
  audience: "Independent builders, creators, and small studio founders tired of cloud subscriptions",
  voice: "Direct, sharp, practical, craft-obsessed, zero corporate fluff",
  goals: "Ship high-craft visual stories and open tools people trust and use daily",
  red_lines: "No fake hype, no generic clickbait, no watermarks, no cloud vendor lock-in",
  on_camera: "voice_only", // "yes" | "voice_only" | "no"
  weekly_minutes: 180,
  monthly_budget: 0,
};

export function getCreatorDna(db) {
  const saved = db.getSettings()?.creator_dna;
  if (!saved || typeof saved !== "object") return { ...DEFAULT_CREATOR_DNA };
  return { ...DEFAULT_CREATOR_DNA, ...saved };
}

export function saveCreatorDna(db, patch = {}) {
  const current = getCreatorDna(db);
  const next = {
    interests: String(patch.interests ?? current.interests).slice(0, 1500),
    skills: String(patch.skills ?? current.skills).slice(0, 1500),
    audience: String(patch.audience ?? current.audience).slice(0, 1000),
    voice: String(patch.voice ?? current.voice).slice(0, 1000),
    goals: String(patch.goals ?? current.goals).slice(0, 1000),
    red_lines: String(patch.red_lines ?? current.red_lines).slice(0, 1500),
    on_camera: ["yes", "voice_only", "no"].includes(patch.on_camera) ? patch.on_camera : current.on_camera,
    weekly_minutes: Math.max(10, Math.min(10080, Number(patch.weekly_minutes ?? current.weekly_minutes) || 180)),
    monthly_budget: Math.max(0, Math.min(100000, Number(patch.monthly_budget ?? current.monthly_budget) || 0)),
  };
  db.setSettings({ creator_dna: next });
  return next;
}

export function formatCreatorDnaPrompt(dna) {
  if (!dna) return "";
  return [
    `Creator Voice: ${dna.voice}`,
    `Target Audience: ${dna.audience}`,
    `Interests & Skills: ${dna.interests} | ${dna.skills}`,
    `Goals: ${dna.goals}`,
    `Camera Comfort: ${dna.on_camera} · Monthly Budget: $${dna.monthly_budget}`,
    `STRICT RED LINES (NEVER VIOLATE): ${dna.red_lines}`,
  ].join("\n");
}

// =========================================================================
// 2. FORGE PITCH ARENA (Competing Agents Pitch -> JEV Scores -> 1-Click Direct)
// =========================================================================
export async function runForgePitchArena(db, { topic = "", goal = "" } = {}) {
  const dna = getCreatorDna(db);
  const config = resolveProviderConfig(db.getSettings());
  const seedTopic = String(topic || "").trim() || dna.interests.split(",")[0]?.trim() || "Sovereign Local AI Studio";
  const seedGoal = String(goal || "").trim() || dna.goals;

  if (config.isExternal) {
    try {
      const res = await invokeStructuredLLM({
        config,
        systemPrompt:
          "You are the FORGE Agentic Creative Arena. Three distinct agents (MD-01 Director, MD-03 Video-Director, MD-05 REA) compete to pitch 3 sharply different short-form video concepts tailored strictly to the Creator DNA. Respect all red lines.",
        prompt: `Creator DNA:\n${formatCreatorDnaPrompt(dna)}\n\nSpark Topic: ${seedTopic}\nGoal: ${seedGoal}\n\nGenerate 3 competing pitches (one from MD-01 Director, one from MD-03 Video-Director, one from MD-05 REA). Each narration_script must be 55-75 words, second-person ("you"), with a <3s hook.`,
        schemaHint:
          '{"pitches":[{"agent":"MD-01 · Director|MD-03 · Video-Director|MD-05 · REA","title":"string","angle":"string","hook":"string","look_id":"a24-warm-35mm|neon-rain-anamorphic|editorial-anime|luxury-product-macro|documentary-natural","aspect":"9:16|16:9|1:1","caption_style":"gold-karaoke|minimal-editorial|bold-box","narration_script":"string","why_it_hits":"string","jev_score":0.92}]}',
        temperature: 0.7,
        timeoutMs: 35_000,
      });
      if (Array.isArray(res?.pitches) && res.pitches.length >= 2) {
        const sorted = [...res.pitches].sort((a, b) => (Number(b.jev_score) || 0) - (Number(a.jev_score) || 0));
        return {
          topic: seedTopic,
          dna_applied: true,
          winner: sorted[0],
          pitches: sorted,
        };
      }
    } catch {
      // Deterministic DNA-tailored arena fallback below
    }
  }

  const audienceShort = dna.audience.split(",")[0]?.trim() || "independent builders";
  const pitches = [
    {
      agent: "MD-01 · Director",
      title: `Stop Renting ${seedTopic}`,
      angle: "Contrarian Documentary Expose (Warm 35mm)",
      hook: `You don't own a single workflow if a monthly invoice can turn it off tomorrow.`,
      look_id: "a24-warm-35mm",
      aspect: "9:16",
      caption_style: "gold-karaoke",
      narration_script: `You don't own a single workflow if a monthly invoice can turn it off tomorrow. For ${audienceShort}, ${seedTopic} shouldn't live behind five fragile subscriptions. Run your models locally, direct every frame on your own GPU, and stamp every render with an offline Ed25519 receipt. Zero cloud rent, zero watermarks, and complete creative control right from your own desk.`,
      why_it_hits: `Directly mirrors your voice ("${dna.voice.slice(0, 60)}") and enforces your $${dna.monthly_budget}/mo zero-lock-in red line.`,
      jev_score: 0.94,
    },
    {
      agent: "MD-03 · Video-Director",
      title: `${seedTopic} in 30 Seconds (Anime Cinema)`,
      angle: "High-Retention Visual Transformation (Animagine XL 4.0)",
      hook: `Watch one rough idea become a full broadcast reel in four shots flat.`,
      look_id: "editorial-anime",
      aspect: "16:9",
      caption_style: "bold-box",
      narration_script: `Watch one rough idea become a full broadcast reel in four shots flat. Most creators stall on the blank page before frame one even renders. Here, you lock your visual look, direct each shot in a live filmstrip, reroll any frame in seconds, and master sidechain-ducked original music automatically. You stop fighting tools and start directing cinema.`,
      why_it_hits: `Optimized for ${dna.on_camera === "voice_only" ? "faceless voiceover" : dna.on_camera} creators using your Animagine XL 4.0 checkpoint.`,
      jev_score: 0.91,
    },
    {
      agent: "MD-05 · REA",
      title: `Inside the Stack: Why ${seedTopic} Actually Works`,
      angle: "Teardown & Proof Architecture (Luxury Macro)",
      hook: `Everyone demos flashy clips—nobody shows the verification layer underneath.`,
      look_id: "luxury-product-macro",
      aspect: "9:16",
      caption_style: "minimal-editorial",
      narration_script: `Everyone demos flashy clips—nobody shows the verification layer underneath. When you build with ${seedTopic}, speed without proof is just noise. By pairing local GPU renders with an evidence-preserving SQLite ledger and cryptographic receipts, you prove how every single frame was made. That is how solo studios outperform entire agencies.`,
      why_it_hits: `Differentiates your brand by pairing visual craft with cryptographic provenance for ${audienceShort}.`,
      jev_score: 0.89,
    },
  ];

  return {
    topic: seedTopic,
    dna_applied: true,
    winner: pitches[0],
    pitches,
  };
}

// =========================================================================
// 3. HYPIT — SHOT-BY-SHOT VIDEO DECONSTRUCTOR & ORIGINAL SCRIPT REMIXER
// =========================================================================
export async function analyzeVideoWithHypit(
  db,
  mediaDir,
  { video_url = "", video_data_url = "", title = "Reference Video", goal = "", transcript = "" } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const dna = getCreatorDna(db);
  const id = `hyp_${crypto.randomBytes(4).toString("hex")}`;

  let videoPath = "";
  if (video_url && video_url.startsWith("/api/media-files/")) {
    videoPath = path.join(mediaDir, path.basename(video_url));
  } else if (video_data_url) {
    const b64 = String(video_data_url).replace(/^data:video\/[a-zA-Z0-9+.-]+;base64,/, "");
    videoPath = path.join(mediaDir, `${id}_upload.mp4`);
    fs.writeFileSync(videoPath, Buffer.from(b64, "base64"));
  }

  let duration = 24.0;
  let width = 1280;
  let height = 720;
  let detectedCuts = [0, 3.2, 7.5, 12.1, 16.8, 20.5];
  const sampledFrames = [];

  if (videoPath && fs.existsSync(videoPath)) {
    const probe = ffprobeVideo(videoPath);
    duration = Number(probe.format?.duration || 24);
    const vStream = (probe.streams || []).find((s) => s.codec_type === "video");
    if (vStream) {
      width = Number(vStream.width || 1280);
      height = Number(vStream.height || 720);
    }

    // Real FFmpeg scene-change timestamp extraction
    const scRes = spawnSync(
      "ffmpeg",
      ["-hide_banner", "-i", videoPath, "-vf", "select='gt(scene,0.28)',showinfo", "-f", "null", "-"],
      { encoding: "utf8", timeout: 25_000 }
    );
    const matches = [...String(scRes.stderr || "").matchAll(/pts_time:(\d+(?:\.\d+)?)/g)].map((m) =>
      Number(Number(m[1]).toFixed(2))
    );
    if (matches.length >= 2) {
      detectedCuts = [0, ...matches.filter((t) => t > 0.6 && t < duration - 0.5).slice(0, 7)];
    } else {
      const n = 6;
      detectedCuts = Array.from({ length: n }, (_, i) => Number(((i * duration) / n).toFixed(2)));
    }

    // Sample up to 6 crisp keyframe PNGs at the beat timestamps so the user sees the real shot breakdown
    const frameTimes = detectedCuts.slice(0, 6);
    for (let i = 0; i < frameTimes.length; i++) {
      const t = Math.min(Math.max(0.1, frameTimes[i] + 0.35), Math.max(0.1, duration - 0.2));
      const frameFile = `${id}_f${i + 1}.png`;
      const framePath = path.join(mediaDir, frameFile);
      try {
        execFileSync(
          "ffmpeg",
          ["-y", "-ss", t.toFixed(2), "-i", videoPath, "-frames:v", "1", "-vf", "scale=480:-2", framePath],
          { stdio: "pipe", timeout: 15_000 }
        );
        if (fs.existsSync(framePath)) {
          sampledFrames.push({ index: i + 1, timestamp_s: Number(t.toFixed(2)), image_url: `/api/media-files/${frameFile}` });
        }
      } catch {
        // skip single frame error
      }
    }
  }

  const shotCount = Math.max(3, detectedCuts.length);
  const avgShot = Number((duration / shotCount).toFixed(2));
  const cutsPerMin = Number(((shotCount / Math.max(1, duration)) * 60).toFixed(1));
  const aspect = height > width ? "9:16" : width === height ? "1:1" : "16:9";

  // Build Hypit report (LLM-enriched if external provider configured, deterministic otherwise)
  const config = resolveProviderConfig(db.getSettings());
  let report = null;
  if (config.isExternal) {
    try {
      report = await invokeStructuredLLM({
        config,
        systemPrompt:
          "You are Hypit, a short-form video analyst that reverse-engineers pacing, hooks, and shot beats so a creator can build a 100% ORIGINAL version aligned with their Creator DNA.",
        prompt: `Video: "${title}" (${duration.toFixed(1)}s, ${aspect}, ${shotCount} cuts, avg ${avgShot}s/shot, ${cutsPerMin} cuts/min).\nCut timestamps: ${detectedCuts.join("s, ")}s.\nTranscript: ${transcript || "none provided"}\nCreator Goal: ${goal || dna.goals}\nCreator DNA:\n${formatCreatorDnaPrompt(dna)}`,
        schemaHint:
          '{"title":"string","one_line":"string","format":"string","hook":{"seconds":2.8,"what_happens":"string","technique":"string","why_it_works":"string"},"beats":[{"start_s":0,"end_s":3.2,"shot":"string","on_screen_text":"string","voiceover":"string","purpose":"string"}],"pacing":{"average_shot_seconds":4,"cuts_per_minute":15,"notes":"string"},"audio":{"voice":"string","music":"string","sound_effects":"string"},"retention_tactics":["string"],"why_it_works":["string"],"recreation":{"concept":"string","narration_script":"string","shot_list":["string"],"alternative_hooks":["string"]}}',
        temperature: 0.45,
        timeoutMs: 30_000,
      });
    } catch {
      // Deterministic structured Hypit report below
    }
  }

  if (!report) {
    const purposes = ["Pattern-Interrupt Hook", "Problem Agitation", "Mechanism Reveal", "Visual Proof Beat", "Authority / Detail Proof", "Payoff & CTA"];
    const beats = detectedCuts.slice(0, 6).map((start, i, arr) => {
      const end = Number((arr[i + 1] ?? duration).toFixed(2));
      return {
        start_s: start,
        end_s: end,
        shot: `Beat 0${i + 1} (${(end - start).toFixed(1)}s · ${aspect})`,
        on_screen_text: i === 0 ? "BOLD HOOK PHRASE" : `KEY BEAT 0${i + 1}`,
        voiceover: transcript ? transcript.slice(i * 45, (i + 1) * 45).trim() : `Deliver ${purposes[i % purposes.length].toLowerCase()} in crisp second-person phrasing.`,
        purpose: purposes[i % purposes.length],
      };
    });

    const targetGoal = goal?.trim() || dna.goals;
    report = {
      title: `Hypit Teardown · ${title}`,
      one_line: `${duration.toFixed(1)}s ${aspect} short averaging ${avgShot}s per shot (${cutsPerMin} cuts/min) with tight front-loaded hook pacing.`,
      format: `${aspect} Narrative Short (${width}x${height})`,
      hook: {
        seconds: Number(Math.min(3.0, detectedCuts[1] || avgShot).toFixed(2)),
        what_happens: "Immediate visual movement with bold lower-third caption lock inside the first 2.5 seconds.",
        technique: "Pattern Interrupt + Direct Second-Person Contrast",
        why_it_works: "Prevents thumb-scroll by opening mid-conflict instead of wasting seconds on a slow logo intro.",
      },
      beats,
      pacing: {
        average_shot_seconds: avgShot,
        cuts_per_minute: cutsPerMin,
        notes:
          avgShot <= 4.5
            ? "High-retention rhythm — shot changes land before visual fatigue sets in."
            : "Slower editorial cadence — tighten cuts to 3.0-4.2s for higher short-form completion.",
      },
      audio: {
        voice: `Crisp close-mic narration aligned to your voice (${dna.voice.slice(0, 50)})`,
        music: "Sidechain-ducked underscore that swells in 0.4s breath pauses",
        sound_effects: "Opening sub-hit + soft filtered whooshes on every cut boundary",
      },
      retention_tactics: [
        "Open on visual contrast before explaining the mechanism",
        "Keep every cut under 4.5 seconds with deliberate camera motion",
        "Highlight active spoken words in lower-third safe zone for mute viewers",
        "Close with a clean visual proof payoff rather than a generic subscribe ask",
      ],
      why_it_works: [
        `Pacing stays locked at ${cutsPerMin} cuts/min with zero dead air`,
        "Clear lower-third framing keeps captions legible across mobile feeds",
      ],
      recreation: {
        concept: `Original ${aspect} remix inspired by "${title}" tailored to: ${targetGoal}`,
        narration_script: `Stop scrolling past tools that promise magic and deliver rented templates. Look at what happens when you direct every single frame on your own hardware: you set the visual look, reroll any weak shot in seconds, lock word-synced captions, and master sidechain-ducked original music at broadcast loudness. Zero subscriptions, full ownership, and cinema-grade results straight from your own studio.`,
        shot_list: [
          "Close-up warm-lit creator desk opening mid-action with glowing timeline monitor (push-in)",
          "Dramatic contrast shot showing cluttered subscriptions fading into dark obsidian minimalism (pan-right)",
          "Clean hero reveal of the matte-black local workstation with golden rim lighting (pull-out)",
          "Macro detail shot of crisp filmstrip storyboard frames snapping into place (push-in)",
          "Dynamic glowing waveform and audio fader meters pulsing in sync with the score (pan-left)",
          "Wide golden-hour studio window finale with finished master playing cleanly on screen (pull-out)",
        ],
        alternative_hooks: [
          "You are paying $120 a month to rent software your own GPU can run for free.",
          "Here is why 90% of AI videos feel fake—and the 3-second fix that changes everything.",
          "Watch one script turn into a broadcast-mastered short without touching a cloud API.",
        ],
      },
    };
  }

  return {
    id,
    aspect,
    duration_sec: Number(duration.toFixed(2)),
    resolution: `${width}x${height}`,
    sampled_frames: sampledFrames,
    report,
  };
}

// =========================================================================
// 4. REA (REVERSE ENGINEER ANYTHING — FULL EVIDENCE-BACKED TEARDOWN)
// =========================================================================
export async function runReaEvidenceTeardown(
  db,
  { mode = "url", target = "", feature = "", question = "", source_snippet = "" } = {}
) {
  const cleanTarget = String(target || "").trim();
  const evidenceItems = [];
  let fetchedExcerpt = "";

  if (mode === "url" && cleanTarget) {
    try {
      await assertPublicImageUrl(cleanTarget);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(cleanTarget, {
          headers: { "User-Agent": "FRAYMUS-REA-Auditor/2.7" },
          signal: controller.signal,
        });
        const html = (await res.text()).slice(0, 24000);
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]).slice(0, 12);
        evidenceItems.push({ id: "EV-1", source: "HTTP", fact: `Status ${res.status}, content-type=${res.headers.get("content-type") || "unknown"}` });
        if (titleMatch) evidenceItems.push({ id: "EV-2", source: "HTML <title>", fact: titleMatch[1].trim().slice(0, 120) });
        if (scripts.length > 0) evidenceItems.push({ id: "EV-3", source: "Script Bundles", fact: scripts.join(", ").slice(0, 240) });
        fetchedExcerpt = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 1400);
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      evidenceItems.push({ id: "EV-ERR", source: "Fetch Guard", fact: `Could not fetch target (${err?.message || "blocked"}) — operating from user-provided snippet.` });
    }
  } else if (source_snippet) {
    evidenceItems.push({ id: "EV-SRC", source: "Provided Source", fact: `${source_snippet.length} chars of source provided directly.` });
    fetchedExcerpt = source_snippet.slice(0, 2000);
  } else {
    evidenceItems.push({ id: "EV-BRIEF", source: "Target Spec", fact: `Analyzing "${cleanTarget || "target architecture"}" (${mode} mode).` });
  }

  const config = resolveProviderConfig(db.getSettings());
  if (config.isExternal) {
    try {
      const llm = await invokeStructuredLLM({
        config,
        systemPrompt:
          "You are REA (Reverse Engineer Anything). Work strictly from the supplied evidence. Tag every trace step and claim with confidence: proven | likely | guessed.",
        prompt: `Mode: ${mode}\nTarget: ${cleanTarget}\nFeature focus: ${feature || "primary user-facing workflow"}\nQuestion: ${question || "How does it work and how do we rebuild it cleanly?"}\nEvidence:\n${JSON.stringify(evidenceItems)}\nExcerpt:\n${fetchedExcerpt}`,
        schemaHint:
          '{"executive_summary":{"what_it_is":"string","how_it_works":"string","rebuild_effort":"string"},"surface_map":{"stack":["string"],"components":[{"name":"string","role":"string","evidence":["EV-1"]}],"external_services":["string"],"data_flows":["string"]},"feature_trace":[{"step":1,"layer":"UI|API|Engine|Storage","location":"string","what_happens":"string","confidence":"proven|likely|guessed","evidence":["EV-1"]}],"evidence_log":[{"claim":"string","evidence":["EV-1"],"confidence":"proven|likely|guessed"}],"unknowns":[{"question":"string","how_to_resolve":"string"}],"rebuild_plan":[{"title":"string","details":"string"}],"verification":[{"test":"string","expected":"string"}]}',
        temperature: 0.25,
        timeoutMs: 30_000,
      });
      if (llm?.executive_summary) return { target: cleanTarget, mode, evidence: evidenceItems, report: llm };
    } catch {
      // Deterministic evidence-grounded REA report below
    }
  }

  const evIds = evidenceItems.map((e) => e.id);
  const stackGuess = [];
  if (/react|vite|next/i.test(fetchedExcerpt + JSON.stringify(evidenceItems))) stackGuess.push("React / Vite / Next.js SPA");
  if (/tailwind|css/i.test(fetchedExcerpt)) stackGuess.push("Utility CSS");
  if (stackGuess.length === 0) stackGuess.push("Web Frontend + REST/RPC Backend (inferred)");

  return {
    target: cleanTarget || "Provided Source",
    mode,
    evidence: evidenceItems,
    report: {
      executive_summary: {
        what_it_is: `${cleanTarget || "Target system"} (${mode} teardown)`,
        how_it_works: `Exposes a client surface backed by stateful API orchestration (${feature || "core workflow"}).`,
        rebuild_effort: "1-2 days as a standalone local Node.js + SQLite module inside FRAYMUS.",
      },
      surface_map: {
        stack: stackGuess,
        components: [
          { name: "Client Presentation Layer", role: "Renders interactive controls and collects user inputs", evidence: evIds.slice(0, 2) },
          { name: "Orchestration / API Layer", role: "Validates inputs, dispatches work, and persists outputs", evidence: evIds.slice(0, 1) },
        ],
        external_services: ["None required when rebuilt locally on FRAYMUS SQLite + Ollama + ComfyUI"],
        data_flows: ["User Input -> Schema Validation -> Engine Execution -> Persistent Local Storage -> UI Preview"],
      },
      feature_trace: [
        { step: 1, layer: "UI", location: "Entry Route", what_happens: `User submits ${feature || "primary action"}`, confidence: "proven", evidence: evIds.slice(0, 1) },
        { step: 2, layer: "API", location: "Handler", what_happens: "Validates payload and invokes domain service", confidence: "likely", evidence: evIds.slice(0, 1) },
        { step: 3, layer: "Storage", location: "Database / Media Store", what_happens: "Persists structured record and serves binary asset", confidence: "guessed", evidence: [] },
      ],
      evidence_log: evidenceItems.map((e) => ({ claim: `${e.source}: ${e.fact}`, evidence: [e.id], confidence: "proven" })),
      unknowns: [
        { question: "Are proprietary backend prompts or rate-limits hidden server-side?", how_to_resolve: "Inspect network payloads or benchmark outputs with controlled test fixtures." },
      ],
      rebuild_plan: [
        { title: "1. Contract & Schema", details: "Define Zod validation + local SQLite table with zero third-party SDK dependencies." },
        { title: "2. Sovereign Execution Engine", details: "Implement deterministic local core + optional Ollama / ComfyUI RTX enhancement." },
        { title: "3. Receipt & Approval Guard", details: "Wrap outputs with @eyeoverthink/sva-gate Ed25519 receipts and /approve gating." },
      ],
      verification: [
        { test: "HTTP E2E round-trip on ephemeral port", expected: "200/201 with schema-valid response and persisted SQLite row" },
        { test: "Offline resilience check", expected: "Graceful local fallback with zero uncaught errors" },
      ],
    },
  };
}

// =========================================================================
// 5. SHAPED VIDEO PLAYER EXPORTER (Stacked Color + Alpha Matte H.264 + WebGL)
// =========================================================================
export const SHAPED_MASK_PRESETS = [
  { id: "arch-portal", label: "Arch Portal (Editorial Frame)" },
  { id: "oval-portrait", label: "Oval Portrait Cutout" },
  { id: "rounded-pill", label: "Rounded Pill Floating Card" },
  { id: "diamond-prism", label: "Diamond Prism Cutout" },
  { id: "luma-subject", label: "Bright-Subject Luma Key" },
];

export function exportShapedAlphaVideo(mediaDir, { video_url, shape = "arch-portal", title = "Shaped Video" }) {
  if (!video_url || !video_url.startsWith("/api/media-files/")) {
    const err = new Error("Provide a rendered local /api/media-files/*.mp4 video URL");
    err.status = 400;
    throw err;
  }
  const srcPath = path.join(mediaDir, path.basename(video_url));
  if (!fs.existsSync(srcPath)) {
    const err = new Error("Source MP4 file not found in data/media/");
    err.status = 404;
    throw err;
  }

  const probe = ffprobeVideo(srcPath);
  const vStream = (probe.streams || []).find((s) => s.codec_type === "video");
  const rawW = Number(vStream?.width || 640);
  const rawH = Number(vStream?.height || 640);
  // Keep clean even dimensions scaled nicely for floating WebGL overlay
  const scaleW = Math.min(640, Math.round(rawW / 16) * 16);
  const scaleH = Math.max(240, Math.round(((rawH * scaleW) / rawW) / 16) * 16);

  let matteExpr = "";
  if (shape === "oval-portrait") {
    matteExpr = `format=gray,geq=lum='if(lte(pow((X-W/2)/(W*0.44),2)+pow((Y-H/2)/(H*0.46),2),1),255,0)',boxblur=3:1`;
  } else if (shape === "diamond-prism") {
    matteExpr = `format=gray,geq=lum='if(lte(abs(X-W/2)/(W*0.46)+abs(Y-H/2)/(H*0.46),1),255,0)',boxblur=3:1`;
  } else if (shape === "rounded-pill") {
    matteExpr = `format=gray,geq=lum='if(gt(X,W*0.06)*lt(X,W*0.94)*gt(Y,H*0.06)*lt(Y,H*0.94)*lte(pow(max(0,abs(X-W/2)-W*0.26)/(W*0.18),2)+pow(max(0,abs(Y-H/2)-H*0.26)/(H*0.18),2),1),255,0)',boxblur=3:1`;
  } else if (shape === "luma-subject") {
    matteExpr = `format=gray,lut=y='if(gt(val,42),255,0)',boxblur=4:1`;
  } else {
    // arch-portal (rounded top arch + clean flat bottom edge)
    matteExpr = `format=gray,geq=lum='if(gt(X,W*0.08)*lt(X,W*0.92)*lt(Y,H*0.95)*(gt(Y,H*0.38)+lte(pow((X-W/2)/(W*0.42),2)+pow((Y-H*0.38)/(H*0.34),2),1)),255,0)',boxblur=3:1`;
  }

  const stamp = crypto.randomBytes(4).toString("hex");
  const outMp4File = `shaped_${shape}_${stamp}.mp4`;
  const outMp4Path = path.join(mediaDir, outMp4File);

  // Stack colour (top) + grayscale alpha matte (bottom) into ONE ordinary iOS/Android/Desktop H.264 MP4!
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcPath,
      "-filter_complex",
      `[0:v]scale=${scaleW}:${scaleH},format=rgb24,split=2[color][m_in];[m_in]${matteExpr},format=rgb24[matte];[color][matte]vstack=inputs=2,format=yuv420p[stacked]`,
      "-map",
      "[stacked]",
      "-map",
      "0:a?",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      outMp4Path,
    ],
    { stdio: "pipe", timeout: 120_000 }
  );

  const mp4Url = `/api/media-files/${outMp4File}`;
  const previewHtmlFile = `shaped_${shape}_${stamp}.html`;
  const previewHtmlPath = path.join(mediaDir, previewHtmlFile);
  const embedSnippet = `<script src="/shaped-player.js"></script>\n<shaped-player src="${mp4Url}" corner="bottom-right" width="320" movable controls label="${title.replace(/"/g, "")}"></shaped-player>`;

  const previewHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} · Shaped Video Preview</title>
  <style>
    body {
      margin: 0; min-height: 100vh; font-family: system-ui, sans-serif; color: #f8fafc;
      background:
        radial-gradient(circle at 20% 20%, #312e81 0%, transparent 45%),
        radial-gradient(circle at 80% 75%, #78350f 0%, transparent 45%),
        repeating-linear-gradient(45deg, #0b1020 0 24px, #111827 24px 48px);
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; padding: 32px;
    }
    .card { max-width: 640px; text-align: center; background: rgba(15,23,42,0.72); border: 1px solid rgba(255,255,255,0.16); padding: 24px 28px; border-radius: 20px; backdrop-filter: blur(10px); }
    h1 { margin: 0 0 8px; font-size: 24px; }
    p { margin: 0; color: #cbd5e1; font-size: 14px; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <h1>&lt;shaped-player&gt; Transparent H.264 Demo</h1>
    <p>No rectangular box. Color (top) + Alpha Matte (bottom) packed in one standard H.264 MP4 rendered via WebGL — plays with true transparent edges on iPhone Safari, Android, and desktop. Drag the shaped video or click straight through transparent areas.</p>
  </div>
  <shaped-player src="${mp4Url}" corner="inline" width="340" movable controls label="${title.replace(/"/g, "")}"></shaped-player>
  <script src="/shaped-player.js"></script>
</body>
</html>`;

  fs.writeFileSync(previewHtmlPath, previewHtml, "utf8");

  return {
    shape,
    stacked_mp4_url: mp4Url,
    preview_url: `/api/media-files/${previewHtmlFile}`,
    dimensions: { width: scaleW, height: scaleH, stacked_height: scaleH * 2 },
    embed_snippet: embedSnippet,
  };
}

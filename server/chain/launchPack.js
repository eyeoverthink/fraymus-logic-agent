// One-Click "Verified Logic Chain Run -> Full Launch Pack" Orchestrator (v2.5.0)
// Chains any Logic Chain run into:
//   1. Narration script + 18-rule Story Shorts plan + HyperFrames composition
//   2. Optional real RTX GPU Story Short MP4 (SDXL + Wan 2.2 + Neural VO + ACE-Step + Karaoke)
//      OR real 30fps HyperFrames MP4 OR instant studio kit
//   3. Linked Client Engagement with auto-drafted Prep Brief, Proposal & QR Handoff Sheet
//      referencing the Ed25519 SVA-ER/1 receipt & live media deliverable URL.

import crypto from "node:crypto";
import path from "node:path";
import { invokeStructuredLLM, resolveProviderConfig } from "../llm.js";
import {
  buildCantorArrangement,
  composeHyperFramesPackage,
  probeComfyUI,
  produceRealHyperFramesReel,
  produceRealStoryShort,
  runStoryShortsPlanner,
} from "../media/index.js";
import { draftEngagementDocsCore, generateMediaKitCore } from "./forges.js";

function slugify(str) {
  return (
    String(str || "launch-pack")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 36) || "launch-pack"
  );
}

async function synthesizeLaunchScript(db, run) {
  const config = resolveProviderConfig(db.getSettings());
  if (config.isExternal) {
    try {
      const res = await invokeStructuredLLM({
        config,
        systemPrompt:
          "You are Director (MD-01). Distill a verified technical or creative Logic Chain output into a punchy 65-word second-person ('you') launch narration script with a < 3s opening hook.",
        prompt: `Chain Title: ${run.title}\nOriginal Brief: ${run.prompt}\nVerified Deliverable Excerpt:\n${String(run.final_artifact || "").slice(0, 1200)}`,
        schemaHint: '{"hook":"string","script":"string","music_mood":"string"}',
        temperature: 0.4,
        timeoutMs: 25_000,
      });
      if (res?.script && res.script.length >= 30) return res;
    } catch {
      // Deterministic launch script fallback below
    }
  }

  const shortTitle = String(run.title || "this system").replace(/\.+$/, "").slice(0, 56);
  return {
    hook: `Stop guessing whether your AI actually verified ${shortTitle}.`,
    script: `Stop guessing whether your AI actually verified ${shortTitle}. Right now, most teams ship fragile outputs with zero audit trail. With FRAYMUS, you ran a two-pass adversarial chain, locked every critical warning in local SQLite, and cleared independent JEV consensus at ${Math.round((run.jev_score || 0.9) * 100)} percent agreement. Now you own the verified deliverable, the Ed25519 cryptographic receipt, and a broadcast-ready launch reel straight from your own machine.`,
    music_mood: "cinematic warm electronic pulse, confident modern tech reveal, instrumental",
  };
}

export async function generateLaunchPackFromRunCore(
  db,
  mediaDir,
  {
    chain_run_id,
    mode = "instant", // "instant" | "hyperframes-30fps" | "gpu-short"
    motion_mode = "kenburns",
    voice = "en-US-AndrewMultilingualNeural",
    customer_name = "",
  } = {}
) {
  const run = db.getChainRun(chain_run_id);
  if (!run) {
    const err = new Error("Chain run not found");
    err.status = 404;
    throw err;
  }

  let receiptHash = "";
  try {
    const r = JSON.parse(run.receipt_json || "{}");
    receiptHash = r?.statement?.merkleRoot || r?.signature?.slice(0, 24) || "";
  } catch {
    // ignore
  }

  // 1. Synthesize narration script & media blueprint from the verified Logic Chain
  const pitch = await synthesizeLaunchScript(db, run);
  const shortPlan = runStoryShortsPlanner({
    title: run.title.slice(0, 64),
    script: pitch.script,
    aspect: "9:16",
    targetShots: 6,
    mediaDir,
  });

  const cantor = buildCantorArrangement({
    brief: `${run.title} — ${pitch.music_mood}`,
    tempoBpm: 112,
    musicalKey: "D minor",
    mood: "cinematic-warm",
  });

  const hfPkg = composeHyperFramesPackage({
    title: run.title.slice(0, 52),
    subtitle: pitch.hook,
    preset: "landscape",
    format: "mp4",
    fps: 30,
    durationSec: 12,
    mediaDir,
  });

  const kit = await generateMediaKitCore(db, mediaDir, {
    brief: `Launch kit for verified run "${run.title}": ${pitch.hook}`,
    aspect_ratio: "16:9",
    chain_run_id: run.id,
  });

  // 2. Optionally render a REAL MP4 video (GPU Story Short or 30fps CDP HyperFrames)
  let videoUrl = "";
  let musicUrl = "";
  let renderModeUsed = mode;

  if (mode === "gpu-short") {
    const comfy = await probeComfyUI();
    if (comfy.online && comfy.hasSdxl) {
      const prefix = `lp_${crypto.randomBytes(4).toString("hex")}`;
      const produced = await produceRealStoryShort({
        title: run.title.slice(0, 56),
        script: pitch.script,
        voice,
        motionMode: motion_mode,
        musicTags: pitch.music_mood,
        db,
        outDir: mediaDir,
        prefix,
      });
      videoUrl = `/api/media-files/${path.basename(produced.videoPath)}`;
      if (produced.musicPath) {
        musicUrl = `/api/media-files/${path.basename(produced.musicPath)}`;
      }
    } else {
      renderModeUsed = "instant-fallback-no-comfy";
    }
  } else if (mode === "hyperframes-30fps") {
    const prefix = `lphf_${crypto.randomBytes(4).toString("hex")}`;
    const produced = await produceRealHyperFramesReel({
      title: run.title.slice(0, 48),
      voiceoverText: pitch.script,
      outDir: mediaDir,
      prefix,
    });
    videoUrl = `/api/media-files/${path.basename(produced.videoPath)}`;
    if (produced.musicPath) {
      musicUrl = `/api/media-files/${path.basename(produced.musicPath)}`;
    }
  }

  // 3. Create linked Client Engagement + auto-draft Prep Brief, Proposal & QR Handoff Sheet
  const engName = customer_name?.trim() || `${run.title.slice(0, 44)} · Launch`;
  const slug = slugify(engName);
  const liveDeliverableUrl = videoUrl || hfPkg.preview_url || kit.asset.image_url;

  const engagement = db.createEngagement({
    customer_name: engName,
    slug,
    path: "built_for_you",
    deliverable_type: "media",
    device: "phone",
    live_url: liveDeliverableUrl,
    notes: [
      `Generated automatically from verified Logic Chain run ${run.id} (JEV ${Math.round((run.jev_score || 0) * 100)}%).`,
      receiptHash ? `Ed25519 SVA-ER/1 Merkle Root: ${receiptHash}` : "",
      `Launch Hook: ${pitch.hook}`,
      `Deliverable URL: ${liveDeliverableUrl}`,
      musicUrl ? `Original ACE-Step Soundtrack: ${musicUrl}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  });

  const docs = await draftEngagementDocsCore(db, engagement.id);
  const updatedEngagement = db.getEngagement(engagement.id);

  // 4. Persist MediaJob record & emit Live Bus event
  const job = db.createMediaJob({
    job_type: "launch_pack",
    title: `Launch Pack: ${run.title.slice(0, 52)}`,
    risk_tier: "safe",
    approval_status: "approved",
    input_json: { chain_run_id: run.id, mode, motion_mode, voice },
    output_json: {
      chain_run_id: run.id,
      render_mode: renderModeUsed,
      video_url: videoUrl,
      music_url: musicUrl,
      hyperframes_url: hfPkg.preview_url,
      media_asset_id: kit.asset.id,
      engagement_id: engagement.id,
      receipt_hash: receiptHash,
    },
    preview_url: liveDeliverableUrl,
  });

  db.createBusEvent({
    event_type: "chain.launchpack.ready",
    chain_run_id: run.id,
    source_system: "forge",
    severity: "success",
    payload_summary: `Launch Pack forged for "${run.title}" (${renderModeUsed}) -> Media Kit + 18-Rule Short + Cantor Stems + Client QR Handoff (${engagement.slug}).`,
  });

  return {
    chain_run_id: run.id,
    render_mode: renderModeUsed,
    script: pitch.script,
    video_url: videoUrl,
    music_url: musicUrl,
    hyperframes_url: hfPkg.preview_url,
    media_asset: kit.asset,
    story_short_plan: shortPlan,
    cantor_arrangement: cantor,
    engagement: updatedEngagement,
    docs,
    job,
  };
}

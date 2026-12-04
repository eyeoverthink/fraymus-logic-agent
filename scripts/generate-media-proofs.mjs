// Real Broadcast-Grade Local GPU Media & Video Proof Generator (v2.4.0)
// Runs on your local RTX GPU (ComfyUI SDXL 1.0 + Wan 2.2 TI2V 5B + ACE-Step 1.5 Turbo),
// Microsoft Neural Voiceover (edge-tts with exact WordBoundary timings),
// Gold-Pop Burned-In Karaoke ASS Captions, and True 30fps CDP HyperFrames!

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  probeComfyUI,
  produceRealHyperFramesReel,
  produceRealStoryShort,
  produceRealWan22Cinema,
} from "../server/media/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PROOF_DIR = path.join(ROOT, "data", "proofs");
fs.mkdirSync(PROOF_DIR, { recursive: true });

async function main() {
  const comfy = await probeComfyUI();
  console.log("[FRAYMUS v2.4] Local ComfyUI GPU probe:", JSON.stringify({
    online: comfy.online,
    hasSdxl: comfy.hasSdxl,
    hasWan22: comfy.hasWan22,
    hasAceStep: comfy.hasAceStep,
  }));

  if (!comfy.online) {
    throw new Error("ComfyUI is not running at http://127.0.0.1:8188. Start ComfyUI to render real GPU proofs.");
  }

  const manifest = {
    generated_at: new Date().toISOString(),
    gpu_engine: "Local ComfyUI (SDXL 1.0 + Wan 2.2 TI2V 5B + ACE-Step 1.5 Turbo)",
    proof_dir: PROOF_DIR,
    productions: {},
  };

  // 1. REAL 9:16 Story Short (6 SDXL photorealistic frames + Neural VO + ACE-Step Music + Burned-In Gold Karaoke Captions)
  console.log("\n[1/3] Rendering REAL 9:16 Story Short (SDXL 1.0 + Neural VO + ACE-Step 1.5 + Karaoke ASS)...");
  const storyScript =
    "Stop paying cloud subscriptions to rent your own creative engine. Right now, your prompts, your storyboards, and your edits are locked behind monthly API walls. With FRAYMUS running natively on your RTX GPU, you generate photorealistic cinema stills, original AI soundtracks, and word-synced captions completely local. Zero cloud rent, cryptographic Ed25519 receipts, and broadcast quality straight from your own desk.";

  manifest.productions.story_short_9x16 = await produceRealStoryShort({
    title: "Own Your Creative Engine",
    script: storyScript,
    outDir: PROOF_DIR,
    prefix: "real_story_short",
  });
  console.log("  -> DONE:", manifest.productions.story_short_9x16.videoPath, manifest.productions.story_short_9x16.ebur128);

  // 2. REAL Wan 2.2 TI2V 5B AI-Animated Cinema Video (SDXL start_image -> Wan 2.2 5B AI motion + ACE-Step Music + Neural VO)
  if (comfy.hasWan22) {
    console.log("\n[2/3] Rendering REAL Wan 2.2 TI2V 5B AI-Animated Cinema Video (97 frames @ 24fps on RTX GPU)...");
    manifest.productions.wan22_cinema_16x9 = await produceRealWan22Cinema({
      outDir: PROOF_DIR,
      prefix: "real_wan22_cinema",
    });
    console.log("  -> DONE:", manifest.productions.wan22_cinema_16x9.videoPath, manifest.productions.wan22_cinema_16x9.ebur128);
  }

  // 3. REAL 30fps Kinetic Motion-Graphics HyperFrames Video (True CDP 30fps frame-by-frame + Neural VO + ACE-Step Music)
  console.log("\n[3/3] Rendering REAL 30fps Kinetic Motion-Graphics HyperFrames Video (CDP frame-by-frame)...");
  manifest.productions.hyperframes_30fps_16x9 = await produceRealHyperFramesReel({
    title: "FRAYMUS STUDIO v2.4",
    outDir: PROOF_DIR,
    prefix: "real_hyperframes_30fps",
  });
  console.log("  -> DONE:", manifest.productions.hyperframes_30fps_16x9.videoPath, manifest.productions.hyperframes_30fps_16x9.ebur128);

  const manifestPath = path.join(PROOF_DIR, "real-gpu-proof-manifest.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
  console.log("\n[ALL REAL GPU VIDEO PROOFS COMPLETE] ->", manifestPath);
}

main().catch((err) => {
  console.error("[GPU PROOF ERROR]", err);
  process.exit(1);
});

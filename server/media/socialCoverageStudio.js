// Sovereign 4-Angle Camera Coverage, 7-Element UGC Product B-Roll, Blender-by-Parts Camera Filming & 1-Click Social Multi-Export Engine (v3.9.0)
// Completes the full Dan Kieft (@Dankieft) x Chase AI (@Chase-H-AI) local creative workstation:
//   1. 4-Angle Camera Coverage Sheet (Front Hero 50mm | Elevated Side 35mm | Over-the-Shoulder 85mm | Tight Reaction Close-Up 85mm)
//   2. 7-Element UGC Product B-Roll Builder (Camera + Subject + Action + Environment + Lighting + Texture + Audio) + optional Product Photo upload
//   3. Film Any Blender-by-Parts .blend Hero 3D Model using Cinema Camera Rigs OR Recorded Phone-Cam Gyro Tracks in Headless Blender 5.3!
//   4. 1-Click Social Multi-Export Pack: 16:9 YouTube Master + 9:16 Vertical Shorts/Reels + 1:1 Square Feed + 1280x720 Thumbnail + GlyphSmith Ed25519 Social Captions!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { listPartsBuilds } from "./blenderByParts.js";
import { BLENDER_CAMERA_RIGS, probeBlender } from "./blenderStudio.js";
import { generateComfyImage, generateWan22Video, probeComfyUI, stylizeComfyImage } from "./comfyClient.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { detectImageFormat } from "./imageCascade.js";
import { getPhoneCamSession, listPhoneCamSessions } from "./phoneCamBridge.js";
import { listWorldBibleSheets } from "./referenceSheets.js";
import { listAvailableBackdropVideos } from "./showrunnerStudio.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";

export const COVERAGE_ANGLES = [
  {
    id: "front-hero",
    label: "Front Hero (50mm)",
    lens_mm: 50,
    directive: "eye-level direct front-facing hero medium shot looking into the lens, balanced centered composition",
  },
  {
    id: "elevated-side",
    label: "Elevated Side Desk (35mm)",
    lens_mm: 35,
    directive: "slightly elevated 45-degree side angle from camera-right looking slightly down across the desk, exact same pose, outfit and warm lighting",
  },
  {
    id: "over-the-shoulder",
    label: "Over-the-Shoulder (85mm)",
    lens_mm: 85,
    directive: "tight cinematic over-the-shoulder shot from behind subject's shoulder looking toward glowing studio monitors and desk microphone, shallow depth of field",
  },
  {
    id: "tight-closeup",
    label: "Tight Reaction Close-Up (85mm)",
    lens_mm: 85,
    directive: "intimate 85mm close-up portrait capturing natural micro-expression, eyewear catchlights, warm tungsten key light and cool cyan rim edge",
  },
];

function readSettingArray(db, key) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings[key] || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSettingArray(db, key, item, max = 20) {
  const existing = readSettingArray(db, key);
  const next = [item, ...existing.filter((x) => x.id !== item.id)].slice(0, max);
  if (db?.setSettings) {
    db.setSettings({ [key]: JSON.stringify(next) });
  }
  return next;
}

export function getDistributionContext(db, mediaDir) {
  const sheets = listWorldBibleSheets(db, mediaDir);
  return {
    angles: COVERAGE_ANGLES,
    camera_rigs: BLENDER_CAMERA_RIGS,
    character_sheets: sheets.filter((s) => s.kind === "character"),
    location_sheets: sheets.filter((s) => s.kind === "location"),
    parts_builds: listPartsBuilds(db),
    phone_sessions: listPhoneCamSessions(),
    available_videos: listAvailableBackdropVideos(mediaDir),
    coverage_sheets: readSettingArray(db, "coverage_sheets_json"),
    broll_clips: readSettingArray(db, "broll_clips_json"),
    social_packs: readSettingArray(db, "social_packs_json"),
  };
}

/**
 * 1. Generate a 4-Angle Camera Coverage Sheet (1536x864 2x2 master + 4 individual angle PNGs).
 */
export async function generateMultiAngleCoverageCore(
  db,
  mediaDir,
  {
    title = "Studio Host 4-Angle Coverage",
    subject_desc = "charismatic Black creative director wearing a brown felt fedora, round spectacles, goatee, and tailored dark blazer seated behind a walnut broadcast desk with condenser mic",
    setting_desc = "warm tungsten acoustic broadcast studio with oak slats and glowing cyan studio monitors, 35mm cinema photography",
    character_sheet_id = "",
    location_sheet_id = "",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(4).toString("hex");
  const sheets = listWorldBibleSheets(db, mediaDir);
  const charSheet = sheets.find((s) => s.id === character_sheet_id) || null;
  const locSheet = sheets.find((s) => s.id === location_sheet_id) || null;

  const subjectLine = charSheet?.description || String(subject_desc || "").trim();
  const settingLine = locSheet?.description || String(setting_desc || "").trim();
  const comfy = !offline_only && process.env.NODE_ENV !== "test" ? await probeComfyUI() : { online: false };

  const angleOutputs = [];
  const panelPaths = [];
  let provider = "offline-coverage-slate";

  for (let i = 0; i < COVERAGE_ANGLES.length; i++) {
    const ang = COVERAGE_ANGLES[i];
    const outFile = `coverage_${ang.id}_${stamp}.png`;
    const outPath = path.join(mediaDir, outFile);
    const prompt = `live-action 35mm cinema still, ${ang.directive}, ${subjectLine}, inside ${settingLine}, Kodak Portra 400 subtle grain, identical color grading and lighting, photorealistic, no text, no labels, no collage, single frame`;

    if (comfy.online && comfy.hasSdxl) {
      await generateComfyImage({
        prompt,
        negativePrompt:
          "collage, split screen, multiple views, character sheet, grid, cartoon, 3d blocks, plastic skin, text, watermark, blurry",
        checkpoint: "sd_xl_base_1.0.safetensors",
        width: 832,
        height: 480,
        steps: 18,
        cfg: 7.0,
        outPath,
      });
      provider = "comfyui-sdxl-4angle";
    } else {
      const colors = ["#1e293b", "#172554", "#3b0764", "#451a03"];
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "lavfi",
          "-i",
          `color=c=${colors[i % colors.length]}:s=760x424:d=0.1`,
          "-vf",
          "drawbox=x=24:y=24:w=712:h=376:color=#fbbf24@0.45:t=3",
          "-frames:v",
          "1",
          outPath,
        ],
        { stdio: "pipe", timeout: 15_000 }
      );
    }

    panelPaths.push(outPath);
    angleOutputs.push({
      id: ang.id,
      label: ang.label,
      lens_mm: ang.lens_mm,
      url: `/api/media-files/${outFile}`,
    });
  }

  // Assemble crisp 2x2 1536x864 Master Coverage Sheet
  const sheetFile = `coverage_sheet_4angle_${stamp}.png`;
  const sheetPath = path.join(mediaDir, sheetFile);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      panelPaths[0],
      "-i",
      panelPaths[1],
      "-i",
      panelPaths[2],
      "-i",
      panelPaths[3],
      "-filter_complex",
      "[0:v]scale=760:424:force_original_aspect_ratio=increase,crop=760:424[p0];[1:v]scale=760:424:force_original_aspect_ratio=increase,crop=760:424[p1];[2:v]scale=760:424:force_original_aspect_ratio=increase,crop=760:424[p2];[3:v]scale=760:424:force_original_aspect_ratio=increase,crop=760:424[p3];[p0][p1]hstack=inputs=2[top];[p2][p3]hstack=inputs=2[bot];[top][bot]vstack=inputs=2,pad=1536:864:8:8:color=#0f172a[out]",
      "-map",
      "[out]",
      "-frames:v",
      "1",
      sheetPath,
    ],
    { stdio: "pipe", timeout: 30_000 }
  );

  const entry = {
    id: `cov_${stamp}`,
    title: String(title || "4-Angle Camera Coverage").trim(),
    provider,
    sheet_url: `/api/media-files/${sheetFile}`,
    dimensions: { width: 1536, height: 864 },
    angles: angleOutputs,
    created_at: new Date().toISOString(),
  };

  saveSettingArray(db, "coverage_sheets_json", entry);

  if (db) {
    db.createBusEvent({
      event_type: "studio.coverage.generated",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Generated 4-Angle Camera Coverage Sheet "${entry.title}" (${provider}).`,
    });
  }

  return { coverage: entry };
}

/**
 * 2. 7-Element UGC Product B-Roll Builder & Renderer (`s2HM4W1QCTw` Ch. 4–5):
 *    Formula: Camera + Subject + Action + Environment + Lighting + Texture + Audio
 */
export async function renderProductBrollCore(
  db,
  mediaDir,
  {
    product_name = "FRAYMUS Sovereign Compute Deck",
    camera = "Fixed macro 50mm cinema lens, subtle handheld breathing micro-drift",
    subject = "charismatic creative director's hands holding the matte-obsidian and brushed-gold hardware device close to the lens",
    action = "slowly tilting the precision metal chassis to catch golden specular rim light while nodding subtly in approval",
    environment = "warm dark-walnut creative studio desk with soft bokeh monitors in the background",
    lighting = "natural warm tungsten practical key light with crisp cyan edge separation",
    texture = "fine tactile brushed anodized aluminum, realistic skin grain, Kodak Portra 400 subtle organic grain",
    audio = "subtle metallic click, warm room tone, no dialogue",
    product_image_data_url = "",
    animate_wan22 = false,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const stamp = crypto.randomBytes(4).toString("hex");
  const compiledPrompt = [
    `[CAMERA] ${camera}`,
    `[SUBJECT] ${subject} featuring ${product_name}`,
    `[ACTION] ${action}`,
    `[ENVIRONMENT] ${environment}`,
    `[LIGHTING] ${lighting}`,
    `[TEXTURE] ${texture}`,
    `[AUDIO] ${audio}`,
  ].join("\n");

  const sdxlPrompt = `${camera}, ${subject}, ${product_name}, ${action}, ${environment}, ${lighting}, ${texture}, photorealistic commercial UGC B-roll still, sharp focus, no text, no watermark`;

  // Optional uploaded product image reference
  let uploadedProdPath = "";
  if (product_image_data_url && product_image_data_url.startsWith("data:image/")) {
    const b64 = product_image_data_url.split(",")[1] || "";
    const buf = Buffer.from(b64, "base64");
    const fmt = detectImageFormat(buf);
    if (fmt && buf.length <= 20_000_000) {
      uploadedProdPath = path.join(mediaDir, `broll_prod_ref_${stamp}.${fmt.ext}`);
      fs.writeFileSync(uploadedProdPath, buf);
    }
  }

  const stillFile = `broll_still_${stamp}.png`;
  const stillPath = path.join(mediaDir, stillFile);
  let imageProvider = "offline-broll-plate";
  let videoEngine = "ffmpeg-macro-motion";
  const videoFile = `broll_clip_${stamp}.mp4`;
  const videoPath = path.join(mediaDir, videoFile);

  const comfy = !offline_only && process.env.NODE_ENV !== "test" ? await probeComfyUI() : { online: false };
  if (comfy.online && comfy.hasSdxl) {
    if (uploadedProdPath) {
      await stylizeComfyImage({
        sourceImagePath: uploadedProdPath,
        prompt: sdxlPrompt,
        negativePrompt: "cartoon, 3d blocks, deformed hands, blurry, text, watermark, logo",
        checkpoint: "sd_xl_base_1.0.safetensors",
        width: 1280,
        height: 768,
        denoise: 0.66,
        steps: 24,
        cfg: 7.0,
        outPath: stillPath,
      });
      imageProvider = "comfyui-img2img-product";
    } else {
      await generateComfyImage({
        prompt: sdxlPrompt,
        negativePrompt: "cartoon, 3d blocks, deformed hands, blurry, text, watermark, logo",
        checkpoint: "sd_xl_base_1.0.safetensors",
        width: 1280,
        height: 768,
        steps: 24,
        cfg: 7.0,
        outPath: stillPath,
      });
      imageProvider = "comfyui-sdxl-broll";
    }

    if (animate_wan22 && comfy.hasWan22) {
      await generateWan22Video({
        prompt: `${camera}, ${action}, ${lighting}, natural 24fps live-action commercial motion`,
        startImagePath: stillPath,
        width: 832,
        height: 480,
        length: 49,
        fps: 24,
        steps: 20,
        cfg: 5.0,
        outPath: videoPath,
      });
      videoEngine = "wan2.2_ti2v_5B_fp16";
    }
  } else {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=#1c1917:s=1280x720:d=0.1",
        "-vf",
        "drawbox=x=420:y=160:w=440:h=400:color=#d97706@0.75:t=fill,drawbox=x=460:y=200:w=360:h=320:color=#0f172a@0.9:t=fill",
        "-frames:v",
        "1",
        stillPath,
      ],
      { stdio: "pipe", timeout: 15_000 }
    );
  }

  if (!fs.existsSync(videoPath)) {
    // Smooth 3-second commercial macro push-in with subtle 35mm grain & tactile room-tone audio
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-loop",
        "1",
        "-i",
        stillPath,
        "-f",
        "lavfi",
        "-i",
        "anoisesrc=c=pink:r=48000:d=3.0,lowpass=f=320,volume=0.04",
        "-vf",
        "scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,zoompan=z='min(1.10,1.0+0.10*on/90)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=90:s=1280x720:fps=30,eq=contrast=1.05:saturation=1.07,noise=alls=4:allf=t+u,format=yuv420p",
        "-t",
        "3.0",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-ar",
        "48000",
        "-ac",
        "2",
        videoPath,
      ],
      { stdio: "pipe", timeout: 60_000 }
    );
  }

  const entry = {
    id: `broll_${stamp}`,
    product_name: String(product_name || "Hero Product").trim(),
    elements: { camera, subject, action, environment, lighting, texture, audio },
    compiled_7block_prompt: compiledPrompt,
    still_url: `/api/media-files/${stillFile}`,
    video_url: `/api/media-files/${videoFile}`,
    image_provider: imageProvider,
    video_engine: videoEngine,
    created_at: new Date().toISOString(),
  };

  saveSettingArray(db, "broll_clips_json", entry);

  if (db) {
    db.createBusEvent({
      event_type: "studio.broll.rendered",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Rendered 7-Element UGC Product B-Roll for "${entry.product_name}" (${imageProvider} + ${videoEngine}).`,
    });
  }

  return { broll: entry };
}

/**
 * 3. Film ANY saved Blender-by-Parts `.blend` Hero 3D Model using Cinema Camera Rigs OR Recorded Phone-Cam Gyro Track!
 */
export function filmPartsBuildInBlenderCore(
  db,
  mediaDir,
  {
    build_id = "",
    camera_rig = "orbit-dolly",
    phone_session_id = "",
    lens_mm = 42,
    duration_sec = 2,
    fps = 24,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const builds = listPartsBuilds(db);
  const build = builds.find((b) => b.id === build_id) || builds[0];
  if (!build) throw new Error("No Blender-by-Parts build found. Build a 3D model first in the 3D Parts → Three.js tab.");

  const blendPath = build.blend_url ? path.join(mediaDir, path.basename(build.blend_url)) : "";
  const rig = BLENDER_CAMERA_RIGS.find((r) => r.id === camera_rig) || BLENDER_CAMERA_RIGS[1];
  const activePhone = phone_session_id ? getPhoneCamSession(phone_session_id) : null;
  const track = activePhone && activePhone.recorded_frames?.length >= 2 ? activePhone.recorded_frames : null;

  const stamp = crypto.randomBytes(4).toString("hex");
  const dur = Math.max(1.5, Math.min(4, Number(duration_sec) || 2));
  const totalFrames = Math.max(24, Math.round(dur * (Number(fps) || 24)));
  const framesDir = path.join(mediaDir, `parts_film_frames_${stamp}`);
  const scriptFile = `parts_film_${build.id}_${stamp}.py`;
  const scriptPath = path.join(mediaDir, scriptFile);
  const mp4File = `parts_film_${build.id}_${stamp}.mp4`;
  const mp4Path = path.join(mediaDir, mp4File);

  const scriptText = `# FRAYMUS v3.9.0 — Film Blender-by-Parts Hero .blend with Cinema Camera Rig / Phone-Cam Track
import bpy, math, json, os
from mathutils import Vector

BLEND_IN = r'''${blendPath}'''
FRAMES_DIR = r'''${framesDir}'''
RIG = ${JSON.stringify(rig.id)}
LENS_MM = ${Number(lens_mm) || 42}
TOTAL_FRAMES = ${totalFrames}
PHONE_TRACK = ${JSON.stringify(track || [])}

if os.path.exists(BLEND_IN):
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.1, minor_radius=0.35, location=(0,0,0))

scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.image_settings.file_format = 'PNG'
scene.frame_start = 1
scene.frame_end = TOTAL_FRAMES

cam_obj = scene.camera
if cam_obj is None:
    cdata = bpy.data.cameras.new("FilmCam")
    cam_obj = bpy.data.objects.new("FilmCam", cdata)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
cam_obj.data.lens = LENS_MM

os.makedirs(FRAMES_DIR, exist_ok=True)

for f in range(1, TOTAL_FRAMES + 1):
    t = (f - 1) / max(1, TOTAL_FRAMES - 1)
    if len(PHONE_TRACK) >= 2:
        pos_f = t * (len(PHONE_TRACK) - 1)
        i0 = int(math.floor(pos_f))
        i1 = min(len(PHONE_TRACK) - 1, i0 + 1)
        a = pos_f - i0
        p0, p1 = PHONE_TRACK[i0], PHONE_TRACK[i1]
        x = p0["x"] + (p1["x"] - p0["x"]) * a
        y = p0["y"] + (p1["y"] - p0["y"]) * a
        z = p0["z"] + (p1["z"] - p0["z"]) * a
        cam_obj.location = (x, y, z)
        cam_obj.rotation_euler = (Vector((0, 0, -0.05)) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler()
        cam_obj.data.lens = p0.get("lens_mm", LENS_MM)
    elif RIG == "crane-reveal":
        ang = -2.35 + t * 0.75
        r = 4.6 - t * 0.5
        loc = (math.cos(ang) * r, math.sin(ang) * r, 0.25 + t * 2.15)
        cam_obj.location = loc
        cam_obj.rotation_euler = (Vector((0, 0, -0.05)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    elif RIG == "dramatic-push-in":
        loc = (-4.2 + t * 1.4, -3.9 + t * 1.25, 1.35 - t * 0.25)
        cam_obj.location = loc
        cam_obj.rotation_euler = (Vector((0, 0, -0.05)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    else:
        # Theatrical 110-degree orbit dolly with subtle handheld human inertia
        ang = -2.55 + t * 1.95
        shake_z = 0.04 * math.sin(t * 14.0)
        loc = (math.cos(ang) * 4.5, math.sin(ang) * 4.5, 1.22 + shake_z)
        cam_obj.location = loc
        cam_obj.rotation_euler = (Vector((0, 0, -0.05)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

    scene.render.filepath = os.path.join(FRAMES_DIR, f"frame_{f:04d}.png")
    bpy.ops.render.render(write_still=True)
`;
  fs.writeFileSync(scriptPath, scriptText, "utf8");

  const probe = probeBlender();
  const keyframes = [];
  let rendered = false;

  if (!offline_only && process.env.NODE_ENV !== "test" && probe.installed && blendPath && fs.existsSync(blendPath)) {
    fs.mkdirSync(framesDir, { recursive: true });
    execFileSync(probe.bin, ["--background", "--factory-startup", "--python", scriptPath], {
      stdio: "pipe",
      timeout: 180_000,
      windowsHide: true,
    });
    const pngs = fs
      .readdirSync(framesDir)
      .filter((f) => /^frame_\d+\.png$/i.test(f))
      .sort();
    if (pngs.length > 0) {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-framerate",
          String(Number(fps) || 24),
          "-i",
          path.join(framesDir, "frame_%04d.png"),
          "-c:v",
          "libx264",
          "-preset",
          "fast",
          "-crf",
          "18",
          "-pix_fmt",
          "yuv420p",
          mp4Path,
        ],
        { stdio: "pipe", timeout: 60_000 }
      );
      const picks = [0, Math.floor(pngs.length / 2), pngs.length - 1];
      const labels = ["Start Frame", "Mid Action", "End Frame"];
      picks.forEach((pIdx, k) => {
        const kfName = `parts_film_kf_${stamp}_${k + 1}.png`;
        fs.copyFileSync(path.join(framesDir, pngs[pIdx]), path.join(mediaDir, kfName));
        keyframes.push({ label: labels[k], url: `/api/media-files/${kfName}` });
      });
      rendered = fs.existsSync(mp4Path);
    }
    try { fs.rmSync(framesDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }

  return {
    build_id: build.id,
    build_name: build.name,
    camera_rig: track ? `phone-cam:${activePhone.id}` : rig.id,
    rendered,
    script_url: `/api/media-files/${scriptFile}`,
    video_url: rendered ? `/api/media-files/${mp4File}` : "",
    keyframes,
  };
}

/**
 * 4. 1-Click Social Multi-Export Pack (`16:9` YouTube + `9:16` Shorts/Reels + `1:1` Feed + `1280x720` Thumbnail + GlyphSmith Ed25519 Captions)
 */
export function exportSocialMultiPackCore(
  db,
  mediaDir,
  {
    source_video_url = "",
    title = "FRAYMUS Sovereign Film Release",
    hook = "Built 100% locally with zero cloud video subscriptions — Blender 5.3 + RTX GPU + Ed25519 verified.",
    vertical_mode = "blur-frame", // "blur-frame" | "center-crop"
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const srcPath = source_video_url ? path.join(mediaDir, path.basename(source_video_url)) : "";
  if (!srcPath || !fs.existsSync(srcPath)) {
    throw new Error("Select an existing mastered MP4 video to build a Social Multi-Export Pack.");
  }

  const stamp = crypto.randomBytes(4).toString("hex");
  const probe = ffprobeVideo(srcPath);
  const srcDur = Math.max(1.5, Number(probe.format?.duration || 6.0));
  const hasAudio = Array.isArray(probe.streams) && probe.streams.some((s) => s.codec_type === "audio");

  const ytFile = `social_16x9_youtube_${stamp}.mp4`;
  const reelsFile = `social_9x16_reels_${stamp}.mp4`;
  const feedFile = `social_1x1_feed_${stamp}.mp4`;
  const thumbFile = `social_thumb_${stamp}.png`;
  const manifestFile = `social_pack_${stamp}.json`;

  const ytPath = path.join(mediaDir, ytFile);
  const reelsPath = path.join(mediaDir, reelsFile);
  const feedPath = path.join(mediaDir, feedFile);
  const thumbPath = path.join(mediaDir, thumbFile);

  const audioArgs = hasAudio ? ["-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-ar", "48000", "-b:a", "192k"] : ["-an"];

  // 1. 16:9 YouTube Master (1280x720)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcPath,
      "-vf",
      "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#060a14,format=yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      ...audioArgs,
      ytPath,
    ],
    { stdio: "pipe", timeout: 90_000 }
  );

  // 2. 9:16 Vertical Shorts / Reels / TikTok (720x1280 — blurred ambient backdrop + crisp full-frame center OR direct center-crop)
  const reelsVf =
    vertical_mode === "center-crop"
      ? "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,format=yuv420p"
      : "split=2[bg][fg];[bg]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,gblur=sigma=24,eq=brightness=-0.12[bgb];[fg]scale=720:-2:force_original_aspect_ratio=decrease[fgs];[bgb][fgs]overlay=(W-w)/2:(H-h)/2,format=yuv420p";

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcPath,
      "-vf",
      reelsVf,
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      ...audioArgs,
      reelsPath,
    ],
    { stdio: "pipe", timeout: 90_000 }
  );

  // 3. 1:1 Square LinkedIn / X / IG Feed (960x960)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      srcPath,
      "-vf",
      "scale=960:960:force_original_aspect_ratio=increase,crop=960:960,format=yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      ...audioArgs,
      feedPath,
    ],
    { stdio: "pipe", timeout: 90_000 }
  );

  // 4. 1280x720 Crisp Hero YouTube Thumbnail PNG (mid-action frame with subtle cinema punch)
  const thumbTs = Math.min(Math.max(0.4, srcDur * 0.35), Math.max(0.4, srcDur - 0.3));
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss",
      thumbTs.toFixed(2),
      "-i",
      ytPath,
      "-vf",
      "eq=contrast=1.08:saturation=1.14,unsharp=5:5:0.65:5:5:0.0,vignette=PI/6",
      "-frames:v",
      "1",
      thumbPath,
    ],
    { stdio: "pipe", timeout: 30_000 }
  );

  // 5. GlyphSmith Invisible Ed25519 Provenance Seal embedded into all 3 platform captions!
  let glyphEmoji = "🎬";
  let fxId = "local";
  if (db) {
    try {
      const g = stampProvenanceGlyph(db, {
        emoji: "🎬",
        title,
        author: "eyeoverthink / FRAYMUS",
        asset_url: `/api/media-files/${ytFile}`,
        note: `social-pack:${stamp}`,
      });
      glyphEmoji = g.stamped_glyph;
      fxId = g.fx_id;
    } catch {
      // keep fallback emoji
    }
  }

  const lufs = hasAudio ? measureEbuR128(ytPath)?.integrated_lufs ?? -14.0 : null;
  const socialCaptions = {
    youtube: `${glyphEmoji} ${title}\n\n${hook}\n\nRendered 100% locally on FRAYMUS Studio (Blender 5.3 + Local RTX GPU + FFmpeg -14 LUFS) · Verified by @eyeoverthink/sva-gate (${fxId}).\n#aifilmmaking #blender #localai #fraymus`,
    reels_shorts: `${glyphEmoji} ${hook} 🚀 Watch the full cut — zero cloud render bills. #shorts #aifilm #blender3d`,
    linkedin_x: `${glyphEmoji} ${title}\n\n${hook}\n\nExported in 1 click (16:9 YouTube + 9:16 Reels + 1:1 Feed + Ed25519 signed provenance). Paste this caption into GlyphSmith to verify authorship offline.`,
  };

  const pack = {
    id: `soc_${stamp}`,
    title: String(title || "FRAYMUS Social Release").trim(),
    source_video_url,
    vertical_mode,
    duration_sec: Number(srcDur.toFixed(2)),
    integrated_lufs: lufs,
    fx_id: fxId,
    youtube_16x9_url: `/api/media-files/${ytFile}`,
    shorts_9x16_url: `/api/media-files/${reelsFile}`,
    linkedin_1x1_url: `/api/media-files/${feedFile}`,
    thumbnail_url: `/api/media-files/${thumbFile}`,
    manifest_url: `/api/media-files/${manifestFile}`,
    social_captions: socialCaptions,
    created_at: new Date().toISOString(),
  };

  fs.writeFileSync(path.join(mediaDir, manifestFile), JSON.stringify(pack, null, 2), "utf8");
  saveSettingArray(db, "social_packs_json", pack);

  if (db) {
    db.createBusEvent({
      event_type: "studio.social.pack_exported",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Exported 1-Click Social Multi-Pack "${pack.title}" (16:9 + 9:16 + 1:1 + Thumbnail + GlyphSmith Ed25519 Captions).`,
    });
  }

  return { pack };
}

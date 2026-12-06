// Blender 5.3 Headless 3D Camera Previz Studio + Blender-to-RTX Live-Action Pipeline + 10-Block Director Compiler (v3.2.0)
// Abstracts Dan Kieft's (@Dankieft) anti-slop 3D filmmaking pipeline onto 100% sovereign local hardware:
//   1. Headless Blender 5.3 (bpy) color-coded low-poly scene blocking + real cinema camera rigs (with handheld human inertia)
//   2. Blender Solid Keyframe -> Local RTX 5070 ComfyUI SDXL/Animagine XL Live-Action Anchor (img2img)
//   3. Optional 1-Click Local RTX 5070 Wan 2.2 TI2V 5B AI Video Motion locked to the Blender camera framing
//   4. 10-Block Structured Director Prompt Compiler ([GOAL]..[MAINTAIN CONSISTENCY]) for Wan 2.2 / Claude / Gemini Veo

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { invokeStructuredLLM, resolveSlotProviderConfig } from "../llm.js";
import { generateWan22Video, probeComfyUI, stylizeComfyImage } from "./comfyClient.js";
import { getPhoneCamSession } from "./phoneCamBridge.js";
import { ffprobeVideo } from "./videoProducer.js";

export const BLENDER_SCENE_PRESETS = [
  {
    id: "podcast-studio",
    name: "Podcast & Interview Studio",
    description: "Broadcast desk, dual monitors, acoustic wall panels, seated Blue Block Host + Amber Guest.",
    block_legend: "Blue block = charismatic studio host; Amber block = guest/co-host; Cyan cylinder = broadcast microphone.",
    default_live_prompt:
      "photorealistic luxury dark-oak podcast broadcast studio, charismatic host seated behind a modern walnut desk with professional condenser microphone and glowing dual displays, warm tungsten practical key light, subtle cyan rim light, 35mm anamorphic cinema lens, Kodak Portra 400 grain, live-action film still, no 3d blocks, no cgi look, no text",
    default_motion_prompt:
      "smooth cinema camera movement across the warm tungsten-lit podcast studio, host gesturing naturally while speaking, subtle dust motes in studio key light, authentic 24fps live-action cinema",
  },
  {
    id: "neon-alley-chase",
    name: "Neon Rain Alleyway",
    description: "Towering cyberpunk alley blocks, glowing signage bars, Purple Block Protagonist + Red Drone overhead.",
    block_legend: "Purple block = hooded protagonist walking down alley; Red block = hovering security drone; Cyan/Amber bars = neon signs.",
    default_live_prompt:
      "photorealistic neo-noir cyberpunk rain-slicked city alleyway at night, lone protagonist in a dark tailored coat striding down wet asphalt reflecting neon cyan and warm amber signs, misty atmospheric depth, hovering security drone in background, 35mm anamorphic live-action cinema still, no 3d blocks, no plastic cgi, no text",
    default_motion_prompt:
      "organic handheld tracking shot through rain-slicked neon alleyway, protagonist striding forward through drifting mist, shimmering reflections on wet pavement, 24fps film motion",
  },
  {
    id: "product-hero-stage",
    name: "Luxury Product Hero Stage",
    description: "Minimalist obsidian plinth pedestal with architectural light rings and Gold Block Hero Product.",
    block_legend: "Gold block = luxury matte-obsidian & brushed-brass flagship tech device on center pedestal.",
    default_live_prompt:
      "ultra-luxury commercial product photography of a sleek matte-obsidian and brushed-gold precision hardware device resting on a dark basalt stone plinth, dramatic chiaroscuro warm golden rim light and soft volumetric studio haze, 50mm macro cinema lens, photorealistic commercial still, no 3d blocks, no text",
    default_motion_prompt:
      "smooth precision orbital camera glide around the luxury hardware device on dark basalt stone, specular golden rim light sweeping across brushed metal surfaces, 24fps commercial cinema",
  },
  {
    id: "sci-fi-command-deck",
    name: "Sovereign Command Bridge",
    description: "Curved architectural deck with panoramic viewport pillars, holographic center table & Cyan Commander.",
    block_legend: "Cyan block = commander standing at center holographic table; Emerald block = glowing tactical console.",
    default_live_prompt:
      "photorealistic sci-fi architectural command bridge interior, sleek dark brushed titanium walls, panoramic dark glass windows overlooking city skyline at twilight, charismatic commander standing before a glowing emerald-cyan holographic console table, warm practical accent lights, 35mm anamorphic live-action movie still, no 3d blocks, no text",
    default_motion_prompt:
      "majestic cinematic camera reveal gliding across the dark architectural command bridge, commander inspecting glowing holographic light reflections, atmospheric volumetric lighting, 24fps cinema",
  },
  {
    id: "custom-bpy",
    name: "Custom Claude / Copilot bpy Script",
    description: "Paste any Blender Python (bpy) scene-blocking script drafted in Claude, Gemini, or GitHub Copilot.",
    block_legend: "Custom user-authored Blender 5.3 scene layout and blockout geometry.",
    default_live_prompt:
      "cinematic live-action film still matching the exact camera angle, framing, and spatial geometry, warm tungsten practical lighting, shallow depth of field, 35mm anamorphic film grain, photorealistic photography, no 3d blocks, no text",
    default_motion_prompt:
      "smooth cinematic 24fps live-action film motion following the exact camera path, natural lighting, realistic physics",
  },
];

export const BLENDER_CAMERA_RIGS = [
  { id: "handheld-walkthrough", name: "Handheld Human Walk-Through", lens_mm: 35, description: "Eye-height forward walk with authentic human bob & micro-inertia." },
  { id: "orbit-dolly", name: "110° Cinema Orbit Dolly", lens_mm: 50, description: "Smooth theatrical arc orbiting around the hero subject." },
  { id: "dramatic-push-in", name: "Dramatic Push-In", lens_mm: 35, description: "Slow tension-building push toward the subject's eyeline." },
  { id: "crane-reveal", name: "Rising Architectural Crane", lens_mm: 28, description: "Low-angle sweeping crane lift revealing room scale & depth." },
  { id: "whip-pan-two-shot", name: "Whip-Pan Two-Shot", lens_mm: 50, description: "Expressive pan sweeping from Subject A to Subject B." },
  { id: "over-the-shoulder", name: "Over-the-Shoulder (85mm)", lens_mm: 85, description: "Tight dialogue framing with gentle organic breathing drift." },
  { id: "first-person-pov", name: "First-Person POV (24mm)", lens_mm: 24, description: "Immersive human head-height POV with natural look-around turns." },
];

export const LIVE_ACTION_LOOKS = [
  {
    id: "cinema-35mm",
    name: "Live-Action 35mm Anamorphic",
    checkpoint: "sd_xl_base_1.0.safetensors",
    denoise: 0.72,
    suffix: "35mm anamorphic live-action movie still, Kodak Portra 400 grain, warm practical tungsten lighting, rich shadows, natural skin and fabrics, photorealistic, no 3d blocks, no cgi, no text",
  },
  {
    id: "neon-cyber",
    name: "Neon Neo-Noir Cinema",
    checkpoint: "sd_xl_base_1.0.safetensors",
    denoise: 0.74,
    suffix: "cinematic neo-noir live-action film still, wet reflective surfaces, cyan and warm amber practical neon lighting, deep cinematic bokeh, photorealistic, no 3d blocks, no text",
  },
  {
    id: "editorial-anime",
    name: "Editorial Anime Film (Animagine XL)",
    checkpoint: "animagine-xl-4.0-opt.safetensors",
    denoise: 0.74,
    suffix: "masterpiece, best quality, cinematic anime feature film still, Makoto Shinkai volumetric lighting, ultra detailed architectural background, crisp cel shading, dramatic composition, no 3d blocks, no text",
  },
  {
    id: "luxury-commercial",
    name: "Luxury Commercial Macro",
    checkpoint: "sd_xl_base_1.0.safetensors",
    denoise: 0.70,
    suffix: "ultra luxury commercial studio cinematography, chiaroscuro warm golden rim light, brushed metal and matte obsidian textures, razor sharp 50mm cinema lens, photorealistic, no 3d blocks, no text",
  },
];

let cachedBlenderProbe = null;

export function findBlenderBinary() {
  const envBin = (process.env.BLENDER_BIN || "").trim();
  if (envBin && fs.existsSync(envBin)) return envBin;

  const baseDir = "C:\\Program Files\\Blender Foundation";
  if (fs.existsSync(baseDir)) {
    const dirs = fs
      .readdirSync(baseDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^Blender/i.test(d.name))
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const dir of dirs) {
      const candidate = path.join(baseDir, dir, "blender.exe");
      if (fs.existsSync(candidate)) return candidate;
    }
  }

  const whichRes = spawnSync(process.platform === "win32" ? "where" : "which", ["blender"], {
    encoding: "utf8",
    timeout: 2000,
    windowsHide: true,
  });
  if (whichRes.status === 0 && whichRes.stdout?.trim()) {
    return whichRes.stdout.trim().split(/\r?\n/)[0].trim();
  }
  return null;
}

export function probeBlender({ refresh = false } = {}) {
  if (cachedBlenderProbe && !refresh) return cachedBlenderProbe;
  const bin = findBlenderBinary();
  if (!bin) {
    cachedBlenderProbe = { installed: false, bin: "", version: "" };
    return cachedBlenderProbe;
  }
  try {
    const out = execFileSync(bin, ["--version"], { encoding: "utf8", timeout: 5000, windowsHide: true });
    const firstLine = (out.split(/\r?\n/)[0] || "").trim();
    cachedBlenderProbe = { installed: true, bin, version: firstLine || "Blender" };
  } catch {
    cachedBlenderProbe = { installed: false, bin, version: "" };
  }
  return cachedBlenderProbe;
}

/**
 * Generates a complete, self-contained Blender 5.3 Python (bpy) scene-blocking & cinema camera script!
 * Follows Dan Kieft's golden rule: clean matte color-coded low-poly blocks (no noisy CG textures)
 * + real focal lengths + organic handheld human camera inertia!
 */
export function generateBlenderPrevizScript({
  sceneId = "podcast-studio",
  cameraRig = "handheld-walkthrough",
  lensMm = 35,
  aspect = "16:9",
  durationSec = 3,
  fps = 24,
  handheldShake = 0.35,
  framesDir = "",
  blendOutPath = "",
  customBpy = "",
  customCameraTrack = null,
} = {}) {
  const dims =
    aspect === "9:16"
      ? { w: 540, h: 960 }
      : aspect === "1:1"
      ? { w: 720, h: 720 }
      : { w: 960, h: 540 };
  const totalFrames = Math.max(24, Math.min(144, Math.round(Number(durationSec || 3) * fps)));
  const safeLens = Math.max(18, Math.min(200, Number(lensMm) || 35));
  const safeShake = Math.max(0, Math.min(1, Number(handheldShake) || 0));
  const hasPhoneTrack = Array.isArray(customCameraTrack) && customCameraTrack.length >= 2;
  const phoneTrackJson = hasPhoneTrack ? JSON.stringify(customCameraTrack.slice(0, 400)) : "[]";

  const normFramesDir = String(framesDir || "./frames").replace(/\\/g, "/");
  const normBlendPath = String(blendOutPath || "").replace(/\\/g, "/");

  if (sceneId === "custom-bpy" && customBpy && customBpy.trim().length > 20) {
    if (process.env.FRAYMUS_ALLOW_CUSTOM_BPY !== "1") {
      const err = new Error(
        "Custom Blender Python execution (custom-bpy) is disabled by default to prevent arbitrary host OS execution. Set FRAYMUS_ALLOW_CUSTOM_BPY=1 to explicitly opt in."
      );
      err.status = 403;
      throw err;
    }
    // Wrap user's custom Claude/Copilot bpy script with deterministic output render config
    return `# FRAYMUS Blender 5.3 Custom Previz Wrapper
import bpy, os

${customBpy.trim()}

s = bpy.context.scene
s.render.engine = 'BLENDER_EEVEE'
s.eevee.taa_render_samples = 8
s.render.resolution_x = ${dims.w}
s.render.resolution_y = ${dims.h}
s.render.fps = ${fps}
s.frame_start = 1
s.frame_end = ${totalFrames}
s.render.image_settings.file_format = 'PNG'
os.makedirs(r"${normFramesDir}", exist_ok=True)
s.render.filepath = r"${normFramesDir}/frame_"
${normBlendPath ? `bpy.ops.wm.save_as_mainfile(filepath=r"${normBlendPath}")` : ""}
bpy.ops.render.render(animation=True)
print("FRAYMUS_BLENDER_OK")
`;
  }

  return `# FRAYMUS Blender 5.3 Headless Low-Poly Color-Coded Previz Script
# Scene: ${sceneId} | Camera: ${cameraRig} (${safeLens}mm) | ${dims.w}x${dims.h} @ ${fps}fps (${totalFrames} frames)
import bpy, math, os

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.eevee.taa_render_samples = 8
scene.render.resolution_x = ${dims.w}
scene.render.resolution_y = ${dims.h}
scene.render.resolution_percentage = 100
scene.render.fps = ${fps}
scene.frame_start = 1
scene.frame_end = ${totalFrames}
scene.render.image_settings.file_format = 'PNG'
os.makedirs(r"${normFramesDir}", exist_ok=True)
scene.render.filepath = r"${normFramesDir}/frame_"

# Clean neutral studio world lighting
world = bpy.data.worlds.new("FraymusWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.04, 0.05, 0.08, 1.0)
    bg.inputs[1].default_value = 0.65

def make_mat(name, rgba, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = 0.78
        if emit > 0 and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = rgba
            bsdf.inputs["Emission Strength"].default_value = emit
    return m

def add_box(name, loc, scale, mat, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj

def add_cyl(name, loc, r, depth, mat, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj

def add_light(name, kind, loc, energy, color=(1,1,1), size=2.0):
    ld = bpy.data.lights.new(name=name, type=kind)
    ld.energy = energy
    ld.color = color
    if kind == 'AREA':
        ld.size = size
    lo = bpy.data.objects.new(name=name, object_data=ld)
    scene.collection.objects.link(lo)
    lo.location = loc
    return lo

# Shared matte color-coded materials (Dan Kieft rule: clean blocks, zero noisy CG textures)
mat_floor = make_mat("Floor", (0.14, 0.15, 0.18, 1.0))
mat_wall = make_mat("Wall", (0.20, 0.22, 0.26, 1.0))
mat_desk = make_mat("Desk", (0.34, 0.22, 0.14, 1.0))
mat_blue = make_mat("HostBlue", (0.12, 0.48, 0.92, 1.0))
mat_amber = make_mat("GuestAmber", (0.95, 0.62, 0.10, 1.0))
mat_purple = make_mat("HeroPurple", (0.58, 0.24, 0.95, 1.0))
mat_red = make_mat("DroneRed", (0.95, 0.18, 0.24, 1.0), emit=1.5)
mat_cyan = make_mat("NeonCyan", (0.05, 0.88, 0.96, 1.0), emit=2.6)
mat_gold = make_mat("HeroGold", (0.96, 0.72, 0.18, 1.0))
mat_emerald = make_mat("ConsoleGreen", (0.10, 0.85, 0.52, 1.0), emit=1.8)

# Build target location & animated character stand-in blocks
SCENE_ID = "${sceneId}"
target_loc = (0.0, 0.0, 1.35)
alt_target = (1.1, 0.2, 1.35)

if SCENE_ID == "neon-alley-chase":
    add_box("AlleyFloor", (0, 2, -0.05), (6.5, 22.0, 0.1), mat_floor)
    for side in (-1, 1):
        for b in range(5):
            h = 5.0 + (b % 3) * 2.2
            add_box(f"Bldg_{side}_{b}", (side * 3.8, -4 + b * 4.2, h / 2), (2.4, 3.6, h), mat_wall)
            add_box(f"Neon_{side}_{b}", (side * 2.55, -4 + b * 4.2, 2.8 + (b % 2) * 1.1), (0.12, 1.8, 0.45), mat_cyan if b % 2 == 0 else mat_amber)
    # Purple Block Protagonist striding forward along Y
    hero_body = add_box("HeroBody", (0.0, -2.5, 0.85), (0.52, 0.32, 1.35), mat_purple)
    hero_head = add_box("HeroHead", (0.0, -2.5, 1.72), (0.30, 0.30, 0.32), mat_purple)
    drone = add_box("RedDrone", (0.9, 3.5, 2.9), (0.45, 0.45, 0.22), mat_red)
    for f in range(1, ${totalFrames} + 1):
        p = (f - 1) / max(1, ${totalFrames} - 1)
        y_pos = -2.2 + p * 3.4
        bob = abs(math.sin(p * math.pi * 6.0)) * 0.06
        hero_body.location = (0.0, y_pos, 0.85 + bob)
        hero_head.location = (0.0, y_pos, 1.72 + bob)
        hero_body.keyframe_insert("location", frame=f)
        hero_head.keyframe_insert("location", frame=f)
        drone.location = (math.sin(p * 4.2) * 1.3, 3.2 - p * 2.0, 2.7 + math.cos(p * 5.0) * 0.25)
        drone.keyframe_insert("location", frame=f)
    add_light("KeyCyan", 'AREA', (-2.0, 1.5, 3.8), 420, (0.2, 0.85, 1.0), 2.5)
    add_light("RimAmber", 'AREA', (2.2, 6.0, 3.2), 380, (1.0, 0.65, 0.2), 2.5)
    target_loc = (0.0, -0.4, 1.45)
    alt_target = (0.6, 2.0, 2.6)

elif SCENE_ID == "product-hero-stage":
    add_box("StageFloor", (0, 0, -0.05), (14, 14, 0.1), mat_floor)
    add_box("BackWall", (0, 4.5, 3.0), (14, 0.2, 6.0), mat_wall)
    add_cyl("Plinth", (0, 0, 0.45), 0.72, 0.90, mat_wall)
    hero = add_box("GoldHeroProduct", (0, 0, 1.28), (0.55, 0.28, 0.72), mat_gold)
    add_cyl("HaloRing", (0, 1.4, 1.45), 1.45, 0.06, mat_cyan, rot=(math.radians(90), 0, 0))
    for f in range(1, ${totalFrames} + 1):
        p = (f - 1) / max(1, ${totalFrames} - 1)
        hero.rotation_euler = (0.0, 0.0, p * math.radians(65))
        hero.keyframe_insert("rotation_euler", frame=f)
    add_light("KeyWarm", 'AREA', (-2.2, -2.0, 2.8), 460, (1.0, 0.78, 0.45), 2.2)
    add_light("RimCool", 'AREA', (2.4, 1.6, 2.4), 320, (0.35, 0.85, 1.0), 2.0)
    target_loc = (0.0, 0.0, 1.25)
    alt_target = (0.0, 0.0, 1.35)

elif SCENE_ID == "sci-fi-command-deck":
    add_box("DeckFloor", (0, 0, -0.05), (12, 12, 0.1), mat_floor)
    for k in range(-2, 3):
        add_box(f"Pillar_{k}", (k * 2.1, 3.6, 2.2), (0.35, 0.45, 4.4), mat_wall)
    add_cyl("HoloTable", (0, 0.3, 0.55), 1.05, 0.85, mat_desk)
    holo = add_box("HoloCore", (0, 0.3, 1.35), (0.65, 0.65, 0.45), mat_emerald)
    cmd_body = add_box("CmdBody", (-0.8, 1.2, 0.88), (0.52, 0.32, 1.32), mat_blue)
    cmd_head = add_box("CmdHead", (-0.8, 1.2, 1.72), (0.30, 0.30, 0.32), mat_blue)
    for f in range(1, ${totalFrames} + 1):
        p = (f - 1) / max(1, ${totalFrames} - 1)
        holo.rotation_euler = (0.0, 0.0, p * math.radians(120))
        holo.keyframe_insert("rotation_euler", frame=f)
        cmd_head.rotation_euler = (0.0, 0.0, math.sin(p * math.pi) * 0.42)
        cmd_head.keyframe_insert("rotation_euler", frame=f)
    add_light("BridgeKey", 'AREA', (-2.8, -1.8, 3.2), 380, (0.4, 0.85, 1.0), 2.6)
    add_light("BridgeWarm", 'AREA', (2.6, 2.4, 2.8), 320, (1.0, 0.68, 0.32), 2.4)
    target_loc = (-0.25, 0.7, 1.42)
    alt_target = (0.0, 0.3, 1.35)

else:
    # Default: Podcast & Interview Studio (color-coded low-poly blocks)
    add_box("StudioFloor", (0, 0, -0.05), (10, 10, 0.1), mat_floor)
    add_box("BackWall", (0, 3.2, 2.2), (10, 0.2, 4.5), mat_wall)
    for s in range(-4, 5):
        add_box(f"Slat_{s}", (s * 0.9, 3.05, 2.1), (0.14, 0.08, 3.6), mat_desk)
    add_box("PracticalLightBar", (0, 3.0, 2.5), (3.8, 0.08, 0.12), mat_amber)
    add_box("Desk", (0, 0.2, 0.42), (3.2, 1.0, 0.84), mat_desk)
    add_cyl("MicStand", (0.0, 0.1, 1.02), 0.06, 0.36, mat_cyan)
    # Blue Block Host (left-center) & Amber Block Guest (right-center)
    host_body = add_box("HostBody", (-0.65, 0.85, 1.05), (0.56, 0.36, 0.85), mat_blue)
    host_head = add_box("HostHead", (-0.65, 0.85, 1.66), (0.30, 0.30, 0.34), mat_blue)
    guest_body = add_box("GuestBody", (0.85, 0.85, 1.05), (0.54, 0.36, 0.85), mat_amber)
    guest_head = add_box("GuestHead", (0.85, 0.85, 1.66), (0.30, 0.30, 0.34), mat_amber)
    for f in range(1, ${totalFrames} + 1):
        p = (f - 1) / max(1, ${totalFrames} - 1)
        host_head.rotation_euler = (math.sin(p * 6.0) * 0.09, 0.0, math.sin(p * 3.1) * 0.22)
        host_head.keyframe_insert("rotation_euler", frame=f)
        guest_head.rotation_euler = (math.cos(p * 4.5) * 0.07, 0.0, -0.2 + math.sin(p * 2.5) * 0.18)
        guest_head.keyframe_insert("rotation_euler", frame=f)
    add_light("KeyWarm", 'AREA', (-2.4, -2.2, 2.8), 420, (1.0, 0.76, 0.48), 2.5)
    add_light("RimCyan", 'AREA', (2.6, 2.2, 2.5), 260, (0.25, 0.85, 1.0), 2.0)
    target_loc = (-0.55, 0.85, 1.50)
    alt_target = (0.85, 0.85, 1.50)

# Look-At Target Empty + Cinema Camera with Handheld Human Inertia
bpy.ops.object.empty_add(type='PLAIN_AXES', location=target_loc)
look_target = bpy.context.active_object
look_target.name = "CameraTarget"

cam_data = bpy.data.cameras.new("FraymusCinemaCam")
cam_data.lens = ${safeLens}
cam_obj = bpy.data.objects.new("FraymusCinemaCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

PHONE_TRACK = ${phoneTrackJson}

if len(PHONE_TRACK) >= 2:
    # Real recorded human Phone-Cam track (location + XYZ Euler + dynamic lens_mm!)
    cam_obj.rotation_mode = 'XYZ'
    n_src = len(PHONE_TRACK)
    for f in range(1, ${totalFrames} + 1):
        p = (f - 1) / max(1, ${totalFrames} - 1)
        idx_f = p * (n_src - 1)
        i0 = int(math.floor(idx_f))
        i1 = min(n_src - 1, i0 + 1)
        frac = idx_f - i0
        a = PHONE_TRACK[i0]
        b = PHONE_TRACK[i1]
        lerp = lambda k, d=0.0: float(a.get(k, d)) + (float(b.get(k, d)) - float(a.get(k, d))) * frac
        cam_obj.location = (lerp("x", 0.0), lerp("y", -3.6), lerp("z", 1.62))
        cam_obj.rotation_euler = (math.radians(lerp("rx", 88.0)), math.radians(lerp("ry", 0.0)), math.radians(lerp("rz", 0.0)))
        cam_data.lens = max(18.0, min(200.0, lerp("lens_mm", ${safeLens})))
        cam_obj.keyframe_insert("location", frame=f)
        cam_obj.keyframe_insert("rotation_euler", frame=f)
        cam_data.keyframe_insert("lens", frame=f)
else:
    track = cam_obj.constraints.new(type='TRACK_TO')
    track.target = look_target
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'

    RIG = "${cameraRig}"
    SHAKE = ${safeShake}

    for f in range(1, ${totalFrames} + 1):
        p = (f - 1) / max(1, ${totalFrames} - 1)
        ease = p * p * (3 - 2 * p)
        sx = (math.sin(p * 11.3) * 0.028 + math.sin(p * 23.7) * 0.011) * SHAKE
        sy = (math.cos(p * 8.7) * 0.022) * SHAKE
        sz = (math.sin(p * 14.1) * 0.032 + math.cos(p * 6.3) * 0.014) * SHAKE

        tx, ty, tz = target_loc
        if RIG == "orbit-dolly":
            ang = math.radians(-55 + ease * 110)
            rad = 3.6
            cx = tx + math.sin(ang) * rad
            cy = ty - math.cos(ang) * rad
            cz = 1.65 + math.sin(p * math.pi) * 0.18
        elif RIG == "dramatic-push-in":
            cx = tx + 0.25 * (1 - ease)
            cy = ty - (4.2 - ease * 1.95)
            cz = 1.62 - ease * 0.08
        elif RIG == "crane-reveal":
            cx = tx - 1.4 + ease * 2.2
            cy = ty - (4.5 - ease * 0.8)
            cz = 0.65 + ease * 2.35
        elif RIG == "whip-pan-two-shot":
            cx = 0.1
            cy = ty - 3.4
            cz = 1.58
            tx = target_loc[0] + (alt_target[0] - target_loc[0]) * ease
            ty = target_loc[1] + (alt_target[1] - target_loc[1]) * ease
            tz = target_loc[2] + (alt_target[2] - target_loc[2]) * ease
        elif RIG == "over-the-shoulder":
            cx = alt_target[0] + 0.55
            cy = alt_target[1] - 1.55
            cz = 1.66
        elif RIG == "first-person-pov":
            cx = tx - 0.15 + math.sin(p * math.pi * 1.5) * 0.35
            cy = ty - (3.8 - ease * 1.6)
            cz = 1.68 + abs(math.sin(p * math.pi * 6.0)) * 0.045
            tx = target_loc[0] + math.sin(p * math.pi * 2.0) * 0.55
        else:
            cx = tx - 0.45 + ease * 0.75
            cy = ty - (4.4 - ease * 1.75)
            cz = 1.62 + abs(math.sin(p * math.pi * 5.0)) * 0.04

        cam_obj.location = (cx + sx, cy + sy, cz + sz)
        look_target.location = (tx + sx * 0.4, ty, tz + sz * 0.4)
        cam_obj.keyframe_insert("location", frame=f)
        look_target.keyframe_insert("location", frame=f)

${normBlendPath ? `bpy.ops.wm.save_as_mainfile(filepath=r"${normBlendPath}")` : ""}
bpy.ops.render.render(animation=True)
print("FRAYMUS_BLENDER_OK")
`;
}

/**
 * Runs headless Blender 5.3 to render a real color-coded low-poly 3D Previz MP4 + 3 Hero Keyframe PNGs!
 */
export function renderBlenderPrevizCore(
  db,
  mediaDir,
  {
    scene_id = "podcast-studio",
    camera_rig = "handheld-walkthrough",
    lens_mm = 35,
    aspect = "16:9",
    duration_sec = 3,
    fps = 24,
    handheld_shake = 0.35,
    custom_bpy = "",
    custom_camera_track = null,
    phone_session_id = "",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const preset = BLENDER_SCENE_PRESETS.find((s) => s.id === scene_id) || BLENDER_SCENE_PRESETS[0];
  const rig = BLENDER_CAMERA_RIGS.find((c) => c.id === camera_rig) || BLENDER_CAMERA_RIGS[0];
  let resolvedTrack = Array.isArray(custom_camera_track) ? custom_camera_track : null;
  if ((!resolvedTrack || resolvedTrack.length < 2) && phone_session_id) {
    const sess = getPhoneCamSession(phone_session_id);
    if (sess?.recorded_frames?.length >= 2) {
      resolvedTrack = sess.recorded_frames;
    }
  }
  const stamp = crypto.randomBytes(4).toString("hex");
  const scriptFile = `blender_previz_${preset.id}_${stamp}.py`;
  const scriptPath = path.join(mediaDir, scriptFile);
  const blendFile = `blender_previz_${preset.id}_${stamp}.blend`;
  const blendPath = path.join(mediaDir, blendFile);
  const framesDir = path.join(mediaDir, `blender_frames_${stamp}`);

  const scriptText = generateBlenderPrevizScript({
    sceneId: preset.id,
    cameraRig: rig.id,
    lensMm: Number(lens_mm) || rig.lens_mm,
    aspect,
    durationSec: duration_sec,
    fps,
    handheldShake: handheld_shake,
    framesDir,
    blendOutPath: blendPath,
    customBpy: custom_bpy,
    customCameraTrack: resolvedTrack,
  });
  fs.writeFileSync(scriptPath, scriptText, "utf8");

  const probe = probeBlender();
  if (offline_only || process.env.NODE_ENV === "test" || !probe.installed) {
    return {
      rendered: false,
      blender_version: probe.version || "offline",
      scene: preset,
      camera_rig: rig,
      lens_mm: Number(lens_mm) || rig.lens_mm,
      script_url: `/api/media-files/${scriptFile}`,
      script_text: scriptText,
      video_url: "",
      keyframes: [],
      note: probe.installed
        ? "Offline test mode: generated runnable Blender 5.3 bpy script."
        : "Blender binary not detected; download script_url and run via `blender --background --python`.",
    };
  }

  fs.mkdirSync(framesDir, { recursive: true });
  try {
    execFileSync(probe.bin, ["--background", "--factory-startup", "--python", scriptPath], {
      stdio: "pipe",
      timeout: 180_000,
      windowsHide: true,
    });
  } catch (err) {
    throw new Error(`Blender 5.3 render failed: ${err?.stderr?.toString()?.slice(-300) || err?.message}`);
  }

  const renderedPngs = fs
    .readdirSync(framesDir)
    .filter((f) => /^frame_\d+\.png$/i.test(f))
    .sort();
  if (renderedPngs.length === 0) {
    throw new Error("Blender rendered 0 PNG frames");
  }

  // Pick 3 hero keyframes (Start, Mid, End) and copy them into mediaDir for instant UI preview & RTX Img2Img
  const idxs = [0, Math.floor(renderedPngs.length / 2), renderedPngs.length - 1];
  const labels = ["Start Frame", "Mid Action", "End Frame"];
  const keyframes = idxs.map((idx, pos) => {
    const src = path.join(framesDir, renderedPngs[idx]);
    const outName = `blender_kf_${preset.id}_${stamp}_${pos + 1}.png`;
    fs.copyFileSync(src, path.join(mediaDir, outName));
    return {
      label: labels[pos],
      frame: idx + 1,
      url: `/api/media-files/${outName}`,
    };
  });

  // Mux PNG sequence into crisp H.264 Previz MP4
  const mp4File = `blender_previz_${preset.id}_${stamp}.mp4`;
  const mp4Path = path.join(mediaDir, mp4File);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-framerate",
      String(fps),
      "-i",
      path.join(framesDir, "frame_%04d.png"),
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "19",
      "-pix_fmt",
      "yuv420p",
      mp4Path,
    ],
    { stdio: "pipe", timeout: 60_000 }
  );

  // Clean temporary frame sequence directory
  try {
    fs.rmSync(framesDir, { recursive: true, force: true });
  } catch {
    // ignore
  }

  const vProbe = ffprobeVideo(mp4Path);
  if (db) {
    db.createBusEvent({
      event_type: "studio.blender.previz",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Rendered ${probe.version} 3D Previz (${preset.name} · ${rig.name} ${lens_mm}mm · ${renderedPngs.length} frames).`,
    });
  }

  return {
    rendered: true,
    blender_version: probe.version,
    scene: preset,
    camera_rig: rig,
    lens_mm: Number(lens_mm) || rig.lens_mm,
    frame_count: renderedPngs.length,
    duration_sec: Number(vProbe.format?.duration || duration_sec),
    video_url: `/api/media-files/${mp4File}`,
    blend_url: fs.existsSync(blendPath) ? `/api/media-files/${blendFile}` : "",
    script_url: `/api/media-files/${scriptFile}`,
    script_text: scriptText,
    keyframes,
  };
}

/**
 * Blender-to-Live-Action RTX Pipeline:
 *  Step 1: Converts a Blender 3D blockout keyframe into a photorealistic live-action cinema still via local RTX ComfyUI img2img
 *  Step 2 (optional): Animates that exact live-action still via local RTX Wan 2.2 TI2V 5B!
 */
export async function convertBlenderToLiveActionCore(
  db,
  mediaDir,
  {
    keyframe_url = "",
    scene_id = "podcast-studio",
    look_id = "cinema-35mm",
    prompt = "",
    motion_prompt = "",
    denoise = null,
    animate_wan22 = false,
    aspect = "16:9",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const srcPath = keyframe_url ? path.join(mediaDir, path.basename(keyframe_url)) : "";
  if (!srcPath || !fs.existsSync(srcPath)) {
    throw new Error("Render a Blender 3D Previz first to produce a keyframe for live-action conversion");
  }

  const scene = BLENDER_SCENE_PRESETS.find((s) => s.id === scene_id) || BLENDER_SCENE_PRESETS[0];
  const look = LIVE_ACTION_LOOKS.find((l) => l.id === look_id) || LIVE_ACTION_LOOKS[0];
  const stamp = crypto.randomBytes(4).toString("hex");
  const dims =
    aspect === "9:16"
      ? { w: 768, h: 1280, wanW: 480, wanH: 832 }
      : aspect === "1:1"
      ? { w: 1024, h: 1024, wanW: 640, wanH: 640 }
      : { w: 1280, h: 768, wanW: 832, wanH: 480 };

  const finalPrompt = `${String(prompt || scene.default_live_prompt).trim()}, ${look.suffix}`;
  const usedDenoise = Math.max(0.45, Math.min(0.88, Number(denoise) || look.denoise));
  const outImgFile = `blender_live_${look.id}_${stamp}.png`;
  const outImgPath = path.join(mediaDir, outImgFile);

  let imageProvider = "local-pass-through";
  let videoUrl = "";
  let videoEngine = "";

  if (!offline_only && process.env.NODE_ENV !== "test") {
    const comfy = await probeComfyUI();
    if (comfy.online && comfy.hasSdxl) {
      const ckpt = comfy.checkpoints?.includes(look.checkpoint) ? look.checkpoint : "sd_xl_base_1.0.safetensors";
      const res = await stylizeComfyImage({
        sourceImagePath: srcPath,
        prompt: finalPrompt,
        negativePrompt:
          "3d viewport, grey blockout, low poly cubes, blender wireframe, untextured blocks, plastic cgi, text, watermark, blurry, distorted",
        checkpoint: ckpt,
        width: dims.w,
        height: dims.h,
        denoise: usedDenoise,
        steps: 26,
        cfg: 7.0,
        outPath: outImgPath,
      });
      imageProvider = `comfyui-img2img:${res.checkpoint}`;

      if (animate_wan22 && comfy.hasWan22) {
        const wanFile = `blender_live_wan22_${stamp}.mp4`;
        const wanPath = path.join(mediaDir, wanFile);
        await generateWan22Video({
          prompt: String(motion_prompt || scene.default_motion_prompt).trim(),
          startImagePath: outImgPath,
          width: dims.wanW,
          height: dims.wanH,
          length: 49,
          fps: 24,
          steps: 20,
          cfg: 5.0,
          outPath: wanPath,
        });
        videoUrl = `/api/media-files/${wanFile}`;
        videoEngine = "wan2.2_ti2v_5B_fp16";
      }
    } else {
      fs.copyFileSync(srcPath, outImgPath);
    }
  } else {
    fs.copyFileSync(srcPath, outImgPath);
  }

  if (db) {
    db.createBusEvent({
      event_type: "studio.blender.live_action",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Converted Blender 3D keyframe -> Live-Action (${imageProvider}${videoEngine ? ` + ${videoEngine}` : ""}).`,
    });
  }

  return {
    source_keyframe_url: keyframe_url,
    live_image_url: `/api/media-files/${outImgFile}`,
    image_provider: imageProvider,
    denoise: usedDenoise,
    video_url: videoUrl,
    video_engine: videoEngine,
    prompt_used: finalPrompt,
  };
}

/**
 * Dan Kieft's 10-Block Structured Director Prompt Compiler (v3.2.0):
 * Produces a deterministic, studio-ready multi-stage prompt ([GOAL]..[MAINTAIN CONSISTENCY])
 * usable across Local RTX Wan 2.2, Claude + Blender MCP, or Gemini Veo!
 */
export async function compileTenBlockDirectorPrompt(
  db,
  {
    concept = "A charismatic studio host walks through a warm tungsten broadcast studio introducing a sovereign AI workstation.",
    scene_id = "podcast-studio",
    camera_rig = "handheld-walkthrough",
    lens_mm = 35,
    duration_sec = 12,
    cast_mapping = "",
    dialogue = "",
    audio_mode = "diegetic-only", // "diegetic-only" | "music-underscore"
    target_model = "local-wan22", // "local-wan22" | "gemini-veo" | "claude-blender"
  } = {}
) {
  const scene = BLENDER_SCENE_PRESETS.find((s) => s.id === scene_id) || BLENDER_SCENE_PRESETS[0];
  const rig = BLENDER_CAMERA_RIGS.find((c) => c.id === camera_rig) || BLENDER_CAMERA_RIGS[0];
  const dur = Math.max(4, Math.min(30, Number(duration_sec) || 12));
  const third = Math.max(2, Math.round(dur / 3));
  const midEnd = Math.min(dur - 1, third * 2);

  const castLines =
    String(cast_mapping || "").trim() ||
    scene.block_legend;
  const spokenLine =
    String(dialogue || "").trim() ||
    "Welcome to FRAYMUS Sovereign Studio — every camera angle, every frame, rendered locally with zero cloud rent.";

  // Optional LLM enhancement via MD-01 Director slot when external/Ollama is configured
  let stages = [
    {
      range: `0–${third}s`,
      title: "Establishing Hook & Motion Lock",
      action: `Camera opens at ${lens_mm}mm (${rig.name}) matching @Video 1 exactly. Subject enters frame with authentic eye contact and relaxed breathing.`,
      dialogue: `{${spokenLine.split(/[.!?]/)[0]?.trim() || spokenLine}}`,
      sfx: "<soft room tone, subtle footsteps, faint analog equipment hum>",
    },
    {
      range: `${third}–${midEnd}s`,
      title: "Kinetic Camera Beat & Detail Reveal",
      action: "Camera glides smoothly along the Blender reference path with natural human micro-inertia; practical tungsten/cyan key lights catch face, eyewear, and surface textures.",
      dialogue: `{${spokenLine.split(/[.!?]/)[1]?.trim() || "Every frame stays locked to real 3D geometry."}}`,
      sfx: "<subtle clothing rustle, soft camera breath, ambient spatial reverb>",
    },
    {
      range: `${midEnd}–${dur}s`,
      title: "Hero Framing & Confident Close",
      action: "Camera settles cleanly onto hero composition without artificial cuts; subject holds natural expression with gentle nod.",
      dialogue: "",
      sfx: "<clean ambient decay>",
    },
  ];

  if (db) {
    try {
      const settings = db.getSettings();
      const director = db.listAgentSlots().find((s) => s.slot_code === "MD-01");
      const cfg = resolveSlotProviderConfig(settings, director?.model_hint || "");
      if (cfg?.isExternal) {
        const res = await invokeStructuredLLM({
          config: cfg,
          systemPrompt:
            "You are MD-01 Director. Break a filmmaking concept into 3 crisp, photorealistic chronological beats with physical camera action, natural micro-acting, {dialogue}, and <diegetic SFX>.",
          prompt: `Concept: ${concept}\nDuration: ${dur}s\nCamera: ${rig.name} (${lens_mm}mm)\nCast mapping: ${castLines}\nDialogue: ${spokenLine}`,
          schemaHint: '{"stages":[{"range":"string","title":"string","action":"string","dialogue":"string","sfx":"string"}]}',
          temperature: 0.45,
          timeoutMs: 25_000,
        });
        if (Array.isArray(res?.stages) && res.stages.length >= 2) {
          stages = res.stages.slice(0, 4);
        }
      }
    } catch {
      // deterministic fallback above
    }
  }

  const audioDirective =
    audio_mode === "music-underscore"
      ? "Natural studio voiceover + subtle sidechain-ducked analog underscore (-14 LUFS) + diegetic foley cues in <...>."
      : "DIEGETIC SOUND ONLY. No background music or cinematic score. Natural room acoustics, voice in {...}, foley in <...>.";

  const blocks = [
    `[GOAL]\n${dur}-second single continuous live-action take (no cuts). ${concept}`,
    `[CAMERA - FOLLOW @Video 1 EXACTLY - HIGHEST PRIORITY]\nLens: ${lens_mm}mm cinema prime. Rig: ${rig.name}. Preserve the exact trajectory, turn speed, eye-height framing, and organic handheld inertia of the Blender 5.3 reference @Video 1. Do not smooth out natural micro-shake or insert jump cuts.`,
    `[SPATIAL ORIENTATION]\nPreserve exact left-to-right room geography and facing directions established in @Video 1. Keep horizon level and consistent vanishing points throughout the take.`,
    `[REFERENCES]\n- @Video 1 (Blender 5.3 Previz): Take ONLY spatial layout, blocking timing, and camera motion. Do NOT copy its grey blockout look, flat materials, or boxy geometry.\n- @Image 1 (Character / Real-Face Twin Sheet): Lock facial identity, eyewear, hat, and wardrobe. Ignore any flat 18% neutral gray studio sheet background.\n- @Image 2 (Location Anchor): Match architectural materials, practical lights, and color palette.\n- Block Mapping: ${castLines}`,
    `[CONTINUITY]\nMaintain exact cast count (zero duplicate people or extra limbs), locked prop positions, and consistent practical light direction across all ${dur} seconds.`,
    stages
      .map(
        (st, idx) =>
          `[STAGE ${idx + 1} | ${st.range} | ${st.title}]\nAction: ${st.action}\n${st.dialogue ? `Dialogue: ${st.dialogue}\n` : ""}SFX: ${st.sfx}`
      )
      .join("\n\n"),
    `[VISUAL STYLE]\nLive-action 35mm cinema photography, Kodak Portra 400 subtle organic grain, warm practical tungsten key light balanced against cool cyan shadow fill, authentic skin pores and natural matte fabrics, realistic motion blur at 180-degree shutter.`,
    `[PERFORMANCE]\nAuthentic micro-expressions, natural eye blinks every 3–4 seconds, relaxed shoulder breathing, subtle hand/head emphasis synced to spoken cadence.`,
    `[AUDIO]\n${audioDirective}`,
    `[EXCLUSIONS & MAINTAIN CONSISTENCY]\nNO grey 3D viewport blocks, NO wireframe or plastic CGI sheen, NO jump cuts, NO duplicate characters, NO flat gray character-sheet backgrounds, NO embedded text/watermarks/subtitles. Lock character identity, room geography, and @Video 1 camera path from frame 1 to final frame. Target: ${target_model}.`,
  ];

  const compiledPrompt = blocks.join("\n\n");

  return {
    target_model,
    scene_id: scene.id,
    camera_rig: rig.id,
    lens_mm,
    duration_sec: dur,
    block_count: 10,
    stages,
    compiled_prompt: compiledPrompt,
  };
}

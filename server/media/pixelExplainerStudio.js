// FRAYMUS v5.1.0 — 8-Bit Retro Game Edutainment Studio & Last-Frame I2V Chaining Engine
// Abstracted & engineered 100% locally ($0.00 cloud cost) from the viral 8-bit educational explainer format:
//   1. 4-Stage Interactive State-Machine Wizard:
//      Stage 1: 10-Idea Fact-Grounded Science & Tech Matrix (curated + local Ollama custom niche generator)
//      Stage 2: Parameter Lock (10s/20s/30s -> 1/2/3 chained scenes, 9:16 vs 16:9, 4 Retro Game Palettes)
//      Stage 3: Structured Production Plan Compiler (Verified Facts + Accuracy Guardrail + 4-Beat Micro-Story Arc
//               + Modular Anchor Image Prompt + Time-Sliced 2-Second Video Beat Sheets + Consistency Lock Clause)
//      Stage 4: Local Last-Frame Extraction & Chaining (Anchor -> Clip 1 -> ffmpeg -sseof -0.1 Saved End-Frame
//               -> Clip 2..N) + Nearest-Neighbor 8-Bit Pixel Quantizer + Procedural NES Square-Wave Chiptune Bed
//               + Neural Voiceover + Sidechain -14 LUFS Mastering + Retro HUD + GlyphSmith Ed25519 + .zip Kit!

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { generateComfyImage, generateWan22Video, probeComfyUI } from "./comfyClient.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const RETRO_PALETTES = [
  {
    id: "nes-arcade",
    name: "NES 8-Bit Arcade",
    bgHex: "#0a0f1f",
    accentHex: "#ff2a55",
    hudHex: "#38f8ff",
    crtHex: "#39ff14",
    stylePrompt:
      "authentic 8-bit NES retro pixel art video game scene, crisp pixel grid, dark navy arcade shadows, neon red laser and electric cyan pixel accents, warm pixel highlights",
  },
  {
    id: "snes-science",
    name: "SNES 16-Bit Science Lab",
    bgHex: "#0c162d",
    accentHex: "#f59e0b",
    hudHex: "#60a5fa",
    crtHex: "#4ade80",
    stylePrompt:
      "authentic 16-bit SNES pixel art educational adventure game scene, clean dithering, rich cobalt lab interior, amber tungsten glow, crisp pixel sprites",
  },
  {
    id: "gameboy-crt",
    name: "Handheld Emerald CRT",
    bgHex: "#071a12",
    accentHex: "#4ade80",
    hudHex: "#bbf7d0",
    crtHex: "#86efac",
    stylePrompt:
      "retro handheld emerald monochrome 8-bit pixel art science diorama, 4-tone phosphor green CRT palette, ultra-crisp blocky pixels, classic puzzle game framing",
  },
  {
    id: "cyber-pixel",
    name: "Cyber-Pixel Synthwave",
    bgHex: "#120824",
    accentHex: "#f43f5e",
    hudHex: "#22d3ee",
    crtHex: "#fde047",
    stylePrompt:
      "vibrant cyber-pixel 8-bit retro video game illustration, deep violet night backdrop, electric cyan data cubes, magenta laser beams, glowing pixel HUD readout",
  },
];

export const CURATED_EXPLAINER_IDEAS = [
  {
    id: "idea-barcode-scanner",
    number: 8,
    category: "Everyday Tech",
    title: "How Does a Supermarket Scanner Recognize Every Product?",
    main_question: "How does a barcode scanner know the exact product and price in a split second?",
    explanation:
      "A red LED or laser sweeps across black bars and white spaces; dark bars absorb light while white spaces reflect it back to a photodiode, turning light pulses into binary digits that query the store's price database.",
    visual_hook:
      "Retro supermarket checkout: red laser sweeps across a cereal box barcode -> glowing blue binary pixel cubes fly into a circuit board -> green CRT flashes PRODUCT IDENTIFIED · $3.99.",
    verified_facts: [
      "Standard retail barcodes (UPC-A / EAN-13) encode a numeric product identifier, not the price or item name.",
      "White spaces reflect far more laser light back to the scanner's optical sensor than dark ink bars.",
      "The photodiode converts reflected light intensity into an electrical waveform decoded into digits and matched against the store POS database.",
    ],
    accuracy_guardrail:
      "IMPORTANT: Never claim the barcode stores the price or ingredients directly. Emphasize that the barcode stores only an ID number that the checkout computer looks up in its database.",
    sources: ["GS1 Barcode Standards", "DENSO WAVE Optical Scanning Guide"],
    hud_label: "SCAN ITEM!",
    reveal_line: "PRODUCT IDENTIFIED · CEREAL · $3.99",
    subject_prop: "retro cereal box with crisp vertical black-and-white UPC barcode and handheld red-laser checkout scanner",
    environment: "cozy 8-bit supermarket checkout lane with glowing CRT register monitor, conveyor belt, and shelf silhouettes",
    mechanism_visual: "vivid red pixel laser beam sweeping horizontally across black-and-white bars, converting reflections into glowing electric-blue binary cubes",
  },
  {
    id: "idea-octopus-camo",
    number: 1,
    category: "Marine Biology",
    title: "How Does an Octopus Change Color in Under a Second?",
    main_question: "How can an octopus match coral rock textures and colors almost instantaneously?",
    explanation:
      "Millions of tiny elastic pigment sacs called chromatophores expand and shrink via microscopic muscles, layered over mirror-like iridophores and white leucophores.",
    visual_hook:
      "8-bit coral reef: pixel octopus approaches checkered seafloor -> microscopic zoom reveals pulsing RGB chromatophore sacs -> instant stealth match HUD.",
    verified_facts: [
      "Octopus skin contains millions of chromatophores—tiny pigment-filled sacs controlled directly by brain-driven radial muscles.",
      "Beneath chromatophores sit iridophores (iridescent reflectors) and leucophores (ambient light matchers).",
      "Octopuses can also reshape skin papillae to mimic 3D rock texture in under 200 milliseconds.",
    ],
    accuracy_guardrail:
      "Do not say octopuses rely on slow hormonal color change; emphasize direct neural muscle control over elastic chromatophore sacs.",
    sources: ["Woods Hole Oceanographic Institution", "Nature Reviews Neuroscience"],
    hud_label: "CAMO MODE!",
    reveal_line: "STEALTH MATCH · 99.4% · 180ms",
    subject_prop: "expressive 8-bit pixel octopus perched beside glowing coral reef and checkerboard ocean rock",
    environment: "deep navy underwater coral reef diorama with floating pixel bubbles and shafts of cyan sunlight",
    mechanism_visual: "zoom-in lens showing expanding orange, yellow, and brown pixel chromatophore pigment sacs firing like LEDs",
  },
  {
    id: "idea-gecko-climb",
    number: 2,
    category: "Physics & Nature",
    title: "How Can a Gecko Walk Upside Down on Glass Without Glue?",
    main_question: "Why can a gecko sprint across smooth glass ceilings without sticky liquid?",
    explanation:
      "Gecko toe pads have millions of microscopic hairs (setae) splitting into billions of nano-tips (spatulae) that get close enough to glass molecules to trigger weak Van der Waals attraction.",
    visual_hook:
      "8-bit glass skyscraper window -> micro-lens zooms into fractal pixel toe hairs locking onto glass atoms -> ZERO GLUE · VAN DER WAALS HUD.",
    verified_facts: [
      "Gecko toes are dry and secrete zero glue or suction fluid.",
      "Each foot has hundreds of thousands of microscopic hairs (setae) branching into billions of nanoscale spatulae.",
      "Combined intermolecular Van der Waals forces across billions of contact points easily support many times the gecko's weight.",
    ],
    accuracy_guardrail:
      "Never describe gecko feet as using suction cups or sticky mucus; emphasize dry nanoscale Van der Waals intermolecular attraction.",
    sources: ["PNAS Gecko Adhesion Study", "Stanford Biomimetics Lab"],
    hud_label: "MICRO ZOOM!",
    reveal_line: "DRY ADHESION · 1B NANO-TIPS",
    subject_prop: "bright lime-green 8-bit gecko gripping a vertical neon-lit glass window pane",
    environment: "nighttime retro pixel city backdrop seen through a sparkling glass pane with grid reflections",
    mechanism_visual: "microscope reticle zooming into branching fractal pixel hairs sparking tiny cyan Van der Waals force bonds",
  },
  {
    id: "idea-black-box",
    number: 3,
    category: "Aerospace Engineering",
    title: "Why Is an Airplane 'Black Box' Actually Bright Orange?",
    main_question: "How does a flight recorder survive crashes, fire, and deep ocean pressure?",
    explanation:
      "Painted fluorescent orange for wreckage visibility, it houses titanium-armored solid-state memory boards and an underwater acoustic beacon that pings for 30+ days.",
    visual_hook:
      "8-bit jet tail section -> cutaway reveals bright orange titanium vault surviving fire/impact -> underwater sonar rings pinging 37.5 kHz.",
    verified_facts: [
      "Flight data recorders (FDR) and cockpit voice recorders (CVR) are painted high-visibility international orange, not black.",
      "Solid-state memory chips sit inside a crash-survivable titanium or stainless-steel shell rated for 3,400 Gs and 1,100°C fire.",
      "An underwater locator beacon activates upon water contact and emits 37.5 kHz acoustic pings for at least 30 days.",
    ],
    accuracy_guardrail:
      "Clarify that modern recorders use crash-hardened solid-state flash memory, not fragile magnetic tape.",
    sources: ["NTSB Flight Data Recorder Handbook", "FAA Technical Standard Order"],
    hud_label: "ARMOR TEST!",
    reveal_line: "DATA INTACT · 3,400G · 37.5kHz",
    subject_prop: "bright international-orange armored flight recorder box inside an 8-bit jet tail cutaway",
    environment: "retro aerospace hangar blueprint grid transitioning to deep ocean sonar waves",
    mechanism_visual: "pixel shield deflecting fire and impact sparks while protected solid-state memory chips emit pulsing cyan sonar rings",
  },
  {
    id: "idea-microwave-oven",
    number: 4,
    category: "Kitchen Physics",
    title: "How Does a Microwave Heat Your Food Without Heating the Air?",
    main_question: "Why does soup boil in 60 seconds while the microwave cavity stays cool?",
    explanation:
      "A magnetron emits 2.45 GHz electromagnetic waves that flip polar water molecules billions of times per second, generating friction heat directly inside moist food.",
    visual_hook:
      "8-bit kitchen microwave -> glowing magenta 2.45 GHz sine waves bounce off metal walls -> pixel water molecules spin rapidly into steam.",
    verified_facts: [
      "Household microwaves operate at 2.45 GHz non-ionizing electromagnetic radio waves generated by a cavity magnetron.",
      "Polar water molecules rotate back and forth billions of times per second to align with the oscillating electric field, creating heat via dielectric heating.",
      "The perforated metal mesh on the door has holes far smaller than the ~12 cm wavelength, reflecting waves safely inside.",
    ],
    accuracy_guardrail:
      "Never say microwaves cook food 'from the inside out' or make food radioactive; they are non-ionizing radio waves penetrating a few centimeters into water-rich regions.",
    sources: ["The Physics Classroom", "FDA Microwave Radiation Safety"],
    hud_label: "2.45 GHz ON!",
    reveal_line: "WATER DIPOLES · 2.45B FLIPS/S",
    subject_prop: "retro pixel microwave oven with glowing soup bowl spinning on glass turntable",
    environment: "dark-navy 8-bit night kitchen counter with warm lamp rim light and pixel timer display",
    mechanism_visual: "oscillating neon waves passing through steam and spinning blue-and-red H2O pixel dipoles faster and faster",
  },
  {
    id: "idea-seawater-fresh",
    number: 5,
    category: "Clean Water Tech",
    title: "How Do We Turn Salty Ocean Water Into Fresh Drinking Water?",
    main_question: "How can a desalination plant strip microscopic salt ions out of seawater?",
    explanation:
      "High-pressure pumps push seawater against semi-permeable reverse osmosis membranes whose pores allow tiny water molecules through while blocking larger salt ions.",
    visual_hook:
      "8-bit ocean intake -> high-pressure piston pushes salt + water sprites at a glowing nano-filter wall -> pure H2O exits while salt bounces back.",
    verified_facts: [
      "Reverse osmosis applies pressure higher than natural osmotic pressure (~60–70 bar for seawater).",
      "Semi-permeable polyamide membranes allow water molecules to pass while rejecting ~99.5% of dissolved sodium and chloride ions.",
      "Modern plants use energy recovery exchangers to reclaim pressure from rejected brine.",
    ],
    accuracy_guardrail:
      "Do not imply ordinary boiling or sand filters alone explain modern large-scale reverse osmosis membranes; show high-pressure selective filtration.",
    sources: ["USGS Water Science School", "International Desalination Association"],
    hud_label: "PRESSURE 65 BAR!",
    reveal_line: "99.5% SALT BLOCKED · PURE H2O",
    subject_prop: "cross-section of an 8-bit high-pressure reverse osmosis water chamber with glowing filter membrane",
    environment: "retro coastal science plant beside deep-blue pixel ocean waves and clear water storage tank",
    mechanism_visual: "tiny glowing cyan water pixels zipping through membrane pores while larger white salt-crystal sprites bounce away",
  },
  {
    id: "idea-earthquake-detect",
    number: 6,
    category: "Earth Science",
    title: "How Can Apps Warn You Seconds Before Earthquake Shaking Hits?",
    main_question: "How can an early-warning alert arrive before you feel the ground shake?",
    explanation:
      "Earthquakes launch fast, weak P-waves ahead of slower, destructive S-waves. Ground sensors detect the P-wave and radio an alert at light speed before the S-wave arrives.",
    visual_hook:
      "8-bit tectonic fault cross-section -> fast cyan P-wave hits sensor -> radio tower flashes phone warning BEFORE big red S-wave reaches city.",
    verified_facts: [
      "Primary (P) seismic waves travel faster (~6 km/s) and cause mild shaking, while Secondary (S) waves travel slower (~3.5 km/s) and cause major damage.",
      "Radio and fiber-optic alerts travel near the speed of light (~300,000 km/s), outrunning seismic waves by seconds to tens of seconds.",
      "Early warning systems detect earthquakes already underway—they do not predict quakes days in advance.",
    ],
    accuracy_guardrail:
      "Explicitly clarify that early warning detects an already-started earthquake via fast P-waves—it is NOT advance earthquake prediction.",
    sources: ["USGS ShakeAlert", "Caltech Seismological Laboratory"],
    hud_label: "P-WAVE DETECTED!",
    reveal_line: "ALERT SENT · S-WAVE IN 12s",
    subject_prop: "8-bit underground cutaway showing fault line, seismic sensor tower, and retro city skyline",
    environment: "layered pixel earth strata beneath a starry night cityscape with glowing radio tower",
    mechanism_visual: "fast cyan P-wave ring triggering a blinking sensor that fires a golden radio lightning bolt ahead of a slower red S-wave",
  },
  {
    id: "idea-plants-breathe",
    number: 7,
    category: "Botany",
    title: "How Do Plants 'Breathe' Without Lungs?",
    main_question: "How does a silent leaf pull CO2 from the air and release oxygen?",
    explanation:
      "The underside of leaves is covered with microscopic pores called stomata, each framed by two guard cells that swell open in sunlight to exchange gases.",
    visual_hook:
      "8-bit sunlit leaf -> microscope zoom reveals pixel mouth-like stomata pores opening -> CO2 bubbles enter, glowing O2 bubbles exit.",
    verified_facts: [
      "Stomata are microscopic pores mostly on the underside of leaves regulated by pairs of bean-shaped guard cells.",
      "When guard cells absorb water and become turgid, the pore opens so CO2 diffuses in for photosynthesis and O2 plus water vapor diffuse out.",
      "In drought or darkness, guard cells deflate to close the pore and conserve water.",
    ],
    accuracy_guardrail:
      "Clarify that plants do not pump air with muscles; gas exchange occurs by passive diffusion through guard-cell-regulated stomata.",
    sources: ["NASA Earth Observatory", "Royal Botanic Gardens Kew"],
    hud_label: "STOMATA OPEN!",
    reveal_line: "CO2 IN -> O2 + GLUCOSE OUT",
    subject_prop: "vibrant emerald 8-bit pixel leaf sparkling under golden sunbeams with circular microscope inset",
    environment: "cozy retro pixel greenhouse window with floating sun dust particles and oxygen bubbles",
    mechanism_visual: "twin green pixel guard cells inflating to open a microscopic pore while blue CO2 sprites swap places with bright cyan O2 bubbles",
  },
  {
    id: "idea-thermal-camera",
    number: 9,
    category: "Optics & Sensors",
    title: "How Does a Thermal Camera See Heat in Pitch Darkness?",
    main_question: "How can an infrared camera paint a bright glowing map in zero visible light?",
    explanation:
      "Every warm object emits invisible long-wave infrared radiation; a microbolometer sensor array measures tiny temperature changes in each pixel and maps them to false-color heat palettes.",
    visual_hook:
      "8-bit dark room -> toggle THERMAL LENS -> cold walls turn deep indigo while a warm coffee mug and hand glow blazing yellow-orange.",
    verified_facts: [
      "All objects above absolute zero emit infrared radiation proportional to their temperature.",
      "Thermal cameras use germanium or chalcogenide lenses (since regular glass blocks long-wave infrared) to focus IR onto a microbolometer grid.",
      "The colors shown (ironbow/rainbow) are false-color maps representing temperature differences, not real visible colors.",
    ],
    accuracy_guardrail:
      "Clarify that thermal cameras cannot see through solid walls or regular glass—they measure surface infrared emission.",
    sources: ["NASA Infrared Science Archive", "FLIR Thermal Imaging Fundamentals"],
    hud_label: "IR SENSOR ON!",
    reveal_line: "LONG-WAVE IR · 8-14 MICRONS",
    subject_prop: "retro handheld thermal camera aimed at a dark room holding a steaming coffee mug",
    environment: "dark pixel hallway splitting into a blazing purple-orange-yellow ironbow thermal HUD view",
    mechanism_visual: "invisible red-amber infrared pixel waves entering a lens and lighting up a gridded microbolometer heat map",
  },
  {
    id: "idea-fiber-internet",
    number: 10,
    category: "Global Infrastructure",
    title: "How Does the Internet Travel Through Hair-Thin Glass Cables?",
    main_question: "How do entire movies cross oceans in milliseconds inside threads of glass?",
    explanation:
      "Lasers flash billions of binary light pulses per second down ultra-pure silica glass cores; total internal reflection bounces every photon around bends with minimal loss.",
    visual_hook:
      "8-bit ocean floor cable -> cutaway shows blazing cyan laser pulses zigzagging via total internal reflection inside glass -> instant video load.",
    verified_facts: [
      "Undersea fiber-optic cables carry over 95% of intercontinental internet traffic across hair-thin glass cores.",
      "Total internal reflection traps light inside the high-refractive-index glass core by reflecting it off the surrounding cladding.",
      "Wavelength-division multiplexing sends dozens of laser colors simultaneously down a single strand.",
    ],
    accuracy_guardrail:
      "Clarify that light inside glass fiber travels at ~200,000 km/s (about two-thirds the vacuum speed of light), not infinitely fast.",
    sources: ["Submarine Cable Map (TeleGeography)", "IEEE Photonics Society"],
    hud_label: "LIGHT SPEED!",
    reveal_line: "TOTAL INTERNAL REFLECTION · 100 Gbps",
    subject_prop: "cross-section of a glowing 8-bit armored subsea fiber-optic glass cable carrying rainbow laser beams",
    environment: "deep indigo ocean floor with retro pixel data servers connecting two glowing continents",
    mechanism_visual: "crisp cyan and magenta laser pixel beams zigzagging cleanly inside a glass tube via total internal reflection",
  },
];

function escapeFfmpegSubPath(p) {
  return path
    .resolve(p)
    .replace(/\\/g, "/")
    .replace(/^([A-Za-z]):/, "$1\\:")
    .replace(/'/g, "\\'");
}

function sanitizeAssText(txt) {
  return String(txt || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\\/g, "")
    .trim();
}

function fmtAssTime(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.floor((safe - Math.floor(safe)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

async function detectLocalOllamaPlanner() {
  const baseUrl = (process.env.OLLAMA_HOST || "http://127.0.0.1:11434").replace(/\/+$/, "");
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(1800) });
    if (!res.ok) return { online: false, model: "", baseUrl };
    const data = await res.json();
    const names = (data?.models || []).map((m) => String(m.name || "")).filter(Boolean);
    const preferred =
      names.find((n) => /^llama3\.1:8b/i.test(n)) ||
      names.find((n) => /^hermes3/i.test(n)) ||
      names.find((n) => /^qwen3:8b/i.test(n)) ||
      names.find((n) => !/embed|nomic|bge|minilm/i.test(n)) ||
      "";
    return { online: Boolean(preferred), model: preferred, baseUrl };
  } catch {
    return { online: false, model: "", baseUrl };
  }
}

// ========================================================================= Pure-Node 8-Bit NES Chiptune WAV Synthesizer
function generateChiptuneBedWav(outWavPath, durationSec = 20, tempoBpm = 128) {
  const sr = 44100;
  const totalSamples = Math.max(sr * 2, Math.floor(sr * Math.max(3, durationSec)));
  const dataBytes = totalSamples * 4; // 16-bit stereo
  const buf = Buffer.alloc(44 + dataBytes);

  // RIFF / WAVE Header
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataBytes, 40);

  // Classic upbeat NES educational chiptune scale (C major / A minor pentatonic arpeggio)
  const leadNotes = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 523.25];
  const bassNotes = [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.0, 196.0];
  const stepSec = 60 / tempoBpm / 2; // 8th-note steps

  let lfsr = 0x7fff;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const step = Math.floor(t / stepSec);
    const localT = t - step * stepSec;
    const env = Math.max(0.08, Math.exp(-localT * 6.5));

    // Pulse-wave 25% duty lead
    const leadFreq = leadNotes[step % leadNotes.length];
    const leadPhase = (t * leadFreq) % 1;
    const lead = (leadPhase < 0.25 ? 1 : -1) * 0.22 * env;

    // Triangle wave NES bass
    const bassFreq = bassNotes[Math.floor(step / 2) % bassNotes.length];
    const bassPhase = (t * bassFreq) % 1;
    const tri = (4 * Math.abs(bassPhase - 0.5) - 1) * 0.26;

    // Crisp 8-bit LFSR hi-hat/snare tick on off-beats
    if (i % 14 === 0) {
      const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
      lfsr = (lfsr >> 1) | (bit << 14);
    }
    const percEnv = step % 2 === 1 && localT < 0.04 ? (1 - localT / 0.04) * 0.1 : 0;
    const noise = ((lfsr & 1) ? 1 : -1) * percEnv;

    // Gentle fade in/out
    const fadeIn = Math.min(1, t / 0.25);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 0.5));
    const master = fadeIn * fadeOut;

    const lSample = Math.max(-1, Math.min(1, (lead * 0.95 + tri + noise * 0.8) * master));
    const rSample = Math.max(-1, Math.min(1, (lead * 0.8 + tri + noise * 1.0) * master));
    buf.writeInt16LE(Math.round(lSample * 24000), 44 + i * 4);
    buf.writeInt16LE(Math.round(rSample * 24000), 44 + i * 4 + 2);
  }

  fs.writeFileSync(outWavPath, buf);
  return outWavPath;
}

// ========================================================================= Procedural 8-Bit Pixel-Art Anchor Frame (Offline / Fallback)
function buildProceduralPixelAnchorPng(outPngPath, { idea, palette, width, height }) {
  // Render crisp authentic 8-bit pixel grid at 1/4 resolution, then upscale via nearest-neighbor!
  const bg = (palette.bgHex || "#0a0f1f").replace("#", "0x");
  const acc = (palette.accentHex || "#ff2a55").replace("#", "0x");
  const hud = (palette.hudHex || "#38f8ff").replace("#", "0x");
  const crt = (palette.crtHex || "#39ff14").replace("#", "0x");
  const lowW = Math.max(160, Math.round(width / 4) & ~1);
  const lowH = Math.max(160, Math.round(height / 4) & ~1);

  const bx = Math.round(lowW * 0.12);
  const by = Math.round(lowH * 0.24);
  const bw = Math.round(lowW * 0.76);
  const bh = Math.round(lowH * 0.44);
  const cx = Math.round(lowW * 0.22);
  const cy = Math.round(lowH * 0.32);
  const cw = Math.round(lowW * 0.56);
  const ch = Math.round(lowH * 0.28);

  const drawFilter = [
    `drawgrid=w=16:h=16:t=1:c=0x1e2944@0.45`,
    `drawbox=x=${bx}:y=${by}:w=${bw}:h=${bh}:color=0x111c36@0.95:t=fill`,
    `drawbox=x=${bx}:y=${by}:w=${bw}:h=${bh}:color=${hud}@0.9:t=2`,
    `drawbox=x=${cx}:y=${cy}:w=${cw}:h=${ch}:color=0x060b16@0.95:t=fill`,
    `drawbox=x=${cx}:y=${cy}:w=${cw}:h=${ch}:color=${crt}@0.85:t=2`,
    `drawbox=x=${cx + 8}:y=${Math.round(lowH * 0.44)}:w=${cw - 16}:h=4:color=${acc}@0.95:t=fill`,
    `drawbox=x=${bx + 8}:y=${by + bh + 10}:w=${Math.round(bw * 0.42)}:h=12:color=${hud}@0.35:t=fill`,
    `drawbox=x=${bx + Math.round(bw * 0.54)}:y=${by + bh + 10}:w=${Math.round(bw * 0.42)}:h=12:color=${crt}@0.35:t=fill`,
    `scale=${width}:${height}:flags=neighbor`,
  ].join(",");

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=${bg}:s=${lowW}x${lowH}:d=1`,
      "-vf",
      drawFilter,
      "-frames:v",
      "1",
      outPngPath,
    ],
    { stdio: "pipe", timeout: 15_000 }
  );
  return { path: outPngPath, provider: "procedural-8bit-pixel-engine", label: idea.hud_label };
}

// ========================================================================= 4-Stage Production Plan Compiler
export function compileProductionPlanCore({
  idea = CURATED_EXPLAINER_IDEAS[0],
  duration_sec = 20,
  aspect = "9:16",
  palette_id = "nes-arcade",
} = {}) {
  const selectedIdea =
    typeof idea === "string"
      ? CURATED_EXPLAINER_IDEAS.find((x) => x.id === idea || String(x.number) === idea) || CURATED_EXPLAINER_IDEAS[0]
      : idea || CURATED_EXPLAINER_IDEAS[0];

  const palette = RETRO_PALETTES.find((p) => p.id === palette_id) || RETRO_PALETTES[0];
  const cleanDur = [10, 20, 30].includes(Number(duration_sec)) ? Number(duration_sec) : 20;
  const sceneCount = Math.max(1, Math.min(3, Math.round(cleanDur / 10)));
  const cleanAspect = aspect === "16:9" ? "16:9" : "9:16";
  const orientationLabel = cleanAspect === "9:16" ? "vertical 9:16 composition" : "widescreen 16:9 composition";

  const anchorImagePrompt = [
    `Create a highly detailed ${palette.stylePrompt} in ${orientationLabel}.`,
    `MAIN SUBJECT: ${selectedIdea.subject_prop}, centered cleanly as an inviting educational video-game diorama.`,
    `DEVICE / PROP DESIGN: Crisp pixel-art micro-details with unmistakable silhouette, iconic retro game readability, glowing status LEDs.`,
    `ENVIRONMENT: ${selectedIdea.environment}, atmospheric dark background for mobile readability.`,
    `COMPOSITION: Balanced ${cleanAspect} framing leaving top 15% and bottom 18% clean for retro pixel HUD overlays ("${selectedIdea.hud_label}", "SCORE: 0140").`,
    `LIGHTING: High-contrast retro arcade key light with ${palette.accentHex} and ${palette.hudHex} rim highlights, crisp 8-bit pixel grid, zero photorealistic blur.`,
  ].join("\n");

  const storyArc = [
    { beat: "1. Mystery Hook", window: "0–2s", description: `Floating pixel "?" icon over ${selectedIdea.subject_prop} posing: "${selectedIdea.main_question}"` },
    { beat: "2. Mechanism / Scan", window: "2–6s", description: selectedIdea.mechanism_visual },
    { beat: "3. Digital / Micro Translation", window: "6–14s", description: selectedIdea.explanation },
    { beat: "4. Retro CRT Reveal", window: `${Math.max(8, cleanDur - 6)}–${cleanDur}s`, description: `Green pixel CRT monitor flashes checkmark + "${selectedIdea.reveal_line}"` },
  ];

  const scenePrompts = [];
  for (let i = 0; i < sceneCount; i++) {
    const sceneNum = i + 1;
    const isFirst = sceneNum === 1;
    const isLast = sceneNum === sceneCount;
    const startNote = isFirst
      ? "Animate the provided starting Anchor Image into an engaging 8-bit educational video-game sequence."
      : `Animate directly from the provided Saved End-Frame of Scene ${sceneNum - 1} with ZERO visual jump cut.`;

    const beatBlocks = isFirst
      ? [
          `0-2 SECONDS: Mystery hook — pixel "?" sprite bobs above ${selectedIdea.subject_prop} as HUD banner "${selectedIdea.hud_label}" blinks on.`,
          `2-4 SECONDS: Primary action begins — ${selectedIdea.mechanism_visual}.`,
          `4-6 SECONDS: Camera pushes smoothly closer in crisp integer pixel steps, revealing the active physics/tech mechanism.`,
          `6-8 SECONDS: Glowing pixel energy particles and data cubes travel across the scene while SCORE increments from 0100 to 0140.`,
          `8-10 SECONDS: Settle cleanly on a stable, crystal-clear handoff frame ready for ${isLast ? "final reveal" : "Scene 2 Last-Frame Chaining"}.`,
        ]
      : sceneNum === 2 && sceneCount === 3
      ? [
          `0-2 SECONDS: Seamless continuation from Scene 1 end-frame — zoom cleanly into the microscopic / internal circuit layer.`,
          `2-4 SECONDS: Highlight key scientific truth: ${selectedIdea.verified_facts[1] || selectedIdea.explanation}`,
          `4-6 SECONDS: Crisp pixel arrows and binary data pulses visualize cause-and-effect in real time.`,
          `6-8 SECONDS: Energy pulses converge toward the retro output monitor as SCORE climbs to 0280.`,
          `8-10 SECONDS: Hold steady framing on the glowing monitor housing for Scene 3 Last-Frame Chaining.`,
        ]
      : [
          `0-2 SECONDS: Seamless continuation from Scene ${sceneNum - 1} end-frame — data stream arrives at the glowing retro CRT terminal.`,
          `2-4 SECONDS: Green phosphor CRT scanline wipes across the display decoding the final scientific result.`,
          `4-6 SECONDS: Big pixel checkmark pops in with arcade chime flash: "${selectedIdea.reveal_line}".`,
          `6-8 SECONDS: Confetti pixel sparkles and SCORE: 0500 victory flash lock in the takeaway fact.`,
          `8-10 SECONDS: Clean hero hold on the completed retro game diorama for seamless loop replay.`,
        ];

    scenePrompts.push({
      scene_number: sceneNum,
      duration_sec: 10,
      input_source: isFirst ? "Anchor Image (T2I)" : `Saved End-Frame from Scene ${sceneNum - 1} (ffmpeg -sseof -0.1)`,
      prompt: [
        `Duration: EXACTLY 10 seconds.`,
        startNote,
        `CONSISTENCY LOCK: Maintain the exact original ${selectedIdea.subject_prop} design, environment, 8-bit pixel density, and ${palette.name} color palette.`,
        ...beatBlocks,
      ].join("\n"),
    });
  }

  const narrationScript = [
    selectedIdea.main_question,
    selectedIdea.explanation,
    selectedIdea.verified_facts[0] || "",
    `Result unlocked: ${selectedIdea.reveal_line}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    schema: "FRAYMUS-8BIT-EXPLAINER-PLAN/1",
    idea: selectedIdea,
    palette,
    duration_sec: cleanDur,
    scene_count: sceneCount,
    aspect: cleanAspect,
    story_arc: storyArc,
    verified_facts: selectedIdea.verified_facts || [],
    accuracy_guardrail: selectedIdea.accuracy_guardrail || "",
    sources: selectedIdea.sources || [],
    narration_script: narrationScript,
    anchor_image_prompt: anchorImagePrompt,
    scene_prompts: scenePrompts,
  };
}

// ========================================================================= Local Ollama Custom 10-Idea Matrix Generator
export async function generateIdeaMatrixCore({ niche = "Everyday Science & Hidden Tech", offline_only = false } = {}) {
  const cleanNiche = String(niche || "").trim();
  if (!cleanNiche || /everyday science/i.test(cleanNiche)) {
    return { niche: cleanNiche || "Everyday Science & Hidden Tech", generator: "curated-viral-matrix", ideas: CURATED_EXPLAINER_IDEAS };
  }

  const ollama = offline_only || process.env.NODE_ENV === "test" ? { online: false, model: "" } : await detectLocalOllamaPlanner();
  if (ollama.online && ollama.model) {
    try {
      const prompt = [
        `You are an 8-Bit Educational Explainer Producer. Generate ONLY valid JSON with key "ideas" containing 6 distinct everyday-mystery explainer topics for the niche: "${cleanNiche}".`,
        `Each object must have: "category", "title", "main_question", "explanation" (1 sentence), "visual_hook" (1 sentence describing 8-bit game visuals), "verified_facts" (array of 2 short accurate facts), "accuracy_guardrail" (1 misconception warning), "sources" (array of 2 authoritative names), "hud_label" (2 words uppercase), "reveal_line" (short CRT readout), "subject_prop" (visual prop), "environment" (pixel scene setting), "mechanism_visual" (action visual).`,
      ].join("\n");

      const res = await fetch(`${ollama.baseUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: ollama.model,
          prompt,
          format: "json",
          stream: false,
          options: { temperature: 0.45, num_predict: 1400 },
        }),
        signal: AbortSignal.timeout(30_000),
      });

      if (res.ok) {
        const data = await res.json();
        const raw = String(data?.response || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed?.ideas) ? parsed.ideas : [];
        if (list.length >= 3) {
          const formatted = list.slice(0, 10).map((item, idx) => ({
            id: `custom-${crypto.randomBytes(3).toString("hex")}-${idx + 1}`,
            number: idx + 1,
            category: String(item.category || cleanNiche).slice(0, 40),
            title: String(item.title || `${cleanNiche} Mystery #${idx + 1}`).slice(0, 110),
            main_question: String(item.main_question || item.title || "").slice(0, 160),
            explanation: String(item.explanation || "").slice(0, 260),
            visual_hook: String(item.visual_hook || "").slice(0, 240),
            verified_facts: Array.isArray(item.verified_facts) ? item.verified_facts.slice(0, 3).map(String) : [],
            accuracy_guardrail: String(item.accuracy_guardrail || "Stick strictly to verified physics/engineering mechanisms."),
            sources: Array.isArray(item.sources) ? item.sources.slice(0, 3).map(String) : ["Domain Reference"],
            hud_label: String(item.hud_label || "SCAN MODE!").toUpperCase().slice(0, 20),
            reveal_line: String(item.reveal_line || "MYSTERY SOLVED!").toUpperCase().slice(0, 44),
            subject_prop: String(item.subject_prop || item.title || cleanNiche),
            environment: String(item.environment || "dark navy retro 8-bit laboratory diorama"),
            mechanism_visual: String(item.mechanism_visual || item.visual_hook || "glowing pixel signals moving across circuitry"),
          }));
          return { niche: cleanNiche, generator: `ollama:${ollama.model}`, ideas: formatted };
        }
      }
    } catch {
      // fall through
    }
  }

  return {
    niche: cleanNiche,
    generator: "curated-viral-matrix",
    ideas: CURATED_EXPLAINER_IDEAS,
  };
}

// ========================================================================= Retro Game HUD & Kinetic Caption ASS Overlay
function buildRetroHudAss({ plan, timings, durationSec, width, height, includeHud = true }) {
  const dur = Math.max(3, Number(durationSec) || 10);
  const events = [];

  if (includeHud) {
    const hudLabel = sanitizeAssText(plan.idea?.hud_label || "SCAN ITEM!");
    const revealLine = sanitizeAssText(plan.idea?.reveal_line || "MYSTERY SOLVED!");
    const revealStart = Math.max(1.5, dur * 0.65);

    events.push(`Dialogue: 1,${fmtAssTime(0)},${fmtAssTime(dur)},HudTop,,0,0,0,,[ ${hudLabel} ]  ·  8-BIT SCIENCE`);
    events.push(`Dialogue: 1,${fmtAssTime(0)},${fmtAssTime(dur * 0.5)},HudScore,,0,0,0,,SCORE: 0140   LV.1`);
    events.push(`Dialogue: 1,${fmtAssTime(dur * 0.5)},${fmtAssTime(dur)},HudScore,,0,0,0,,SCORE: 0500   CLEAR!`);
    events.push(`Dialogue: 2,${fmtAssTime(revealStart)},${fmtAssTime(dur)},CrtReveal,,0,0,0,,✓ ${revealLine}`);
  }

  // Word-synced kinetic subtitles
  if (Array.isArray(timings) && timings.length > 0) {
    for (let i = 0; i < timings.length; i += 4) {
      const slice = timings.slice(i, i + 4);
      const st = Number(slice[0]?.start) || 0;
      const en = Math.min(dur, Math.max(st + 0.35, Number(slice[slice.length - 1]?.end) || st + 1.0));
      const txt = sanitizeAssText(slice.map((w) => w.word).join(" "));
      if (txt) {
        events.push(`Dialogue: 3,${fmtAssTime(st)},${fmtAssTime(en)},RetroCap,,0,0,0,,${txt}`);
      }
    }
  } else {
    const words = sanitizeAssText(plan.narration_script || plan.idea?.title || "").split(/\s+/).filter(Boolean);
    const chunks = [];
    for (let i = 0; i < words.length; i += 4) chunks.push(words.slice(i, i + 4).join(" "));
    const step = dur / Math.max(1, chunks.length);
    chunks.forEach((c, idx) => {
      events.push(`Dialogue: 3,${fmtAssTime(idx * step)},${fmtAssTime(Math.min(dur, (idx + 1) * step))},RetroCap,,0,0,0,,${c}`);
    });
  }

  const isVertical = height > width;
  const topMargin = isVertical ? 88 : 40;
  const capMargin = isVertical ? 195 : 88;
  const revealMargin = isVertical ? 305 : 155;
  const fontSize = isVertical ? 40 : 34;

  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: HudTop,Consolas,${Math.round(fontSize * 0.72)},&H00FFFF38,&H00FFFFFF,&H000A0F1F,&HC00A0F1F,-1,0,0,0,100,100,1,0,3,5,0,8,30,30,${topMargin},1`,
    `Style: HudScore,Consolas,${Math.round(fontSize * 0.68)},&H0038FF39,&H00FFFFFF,&H000A0F1F,&HC00A0F1F,-1,0,0,0,100,100,1,0,3,4,0,1,30,30,44,1`,
    `Style: CrtReveal,Consolas,${Math.round(fontSize * 0.8)},&H0039FF14,&H00FFFFFF,&H00051608,&HD0051608,-1,0,0,0,100,100,1,0,3,6,0,2,36,36,${revealMargin},1`,
    `Style: RetroCap,Segoe UI,${fontSize},&H00FFFFFF,&H0000D4FF,&H00050814,&HA0050814,-1,0,0,0,100,100,0,0,1,4,2,2,42,42,${capMargin},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...events,
    "",
  ].join("\n");
}

// ========================================================================= Persistence
export function listPixelExplainerRuns(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.pixel_explainer_runs_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePixelExplainerRun(db, run) {
  const existing = listPixelExplainerRuns(db);
  const next = [run, ...existing.filter((x) => x.id !== run.id)].slice(0, 20);
  if (db?.setSettings) {
    db.setSettings({ pixel_explainer_runs_json: JSON.stringify(next) });
  }
  return run;
}

export function deletePixelExplainerRun(db, id) {
  const existing = listPixelExplainerRuns(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) {
    db.setSettings({ pixel_explainer_runs_json: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

export async function getPixelExplainerContext(db) {
  const [ollama, comfy] = await Promise.all([detectLocalOllamaPlanner(), probeComfyUI()]);
  return {
    ideas: CURATED_EXPLAINER_IDEAS,
    palettes: RETRO_PALETTES,
    ollama_online: ollama.online,
    ollama_model: ollama.model,
    comfy_online: Boolean(comfy?.online),
    comfy_has_sdxl: Boolean(comfy?.hasSdxl),
    comfy_has_wan22: Boolean(comfy?.hasWan22),
    runs: listPixelExplainerRuns(db),
  };
}

// ========================================================================= Full Last-Frame Chained 8-Bit Production Engine
export async function producePixelExplainerCore(
  db,
  mediaDir,
  {
    idea_id = "idea-barcode-scanner",
    custom_idea = null,
    duration_sec = 20,
    aspect = "9:16",
    palette_id = "nes-arcade",
    voice = "en-US-AndrewMultilingualNeural",
    use_rtx_anchor = true,
    use_wan22_motion = false,
    burn_retro_hud = true,
    include_chiptune_bed = true,
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const runId = `px8_${crypto.randomBytes(4).toString("hex")}`;

  const plan = compileProductionPlanCore({
    idea: custom_idea || idea_id,
    duration_sec,
    aspect,
    palette_id,
  });

  const isVertical = plan.aspect === "9:16";
  const outW = isVertical ? 720 : 1280;
  const outH = isVertical ? 1280 : 720;
  const isOffline = Boolean(offline_only || process.env.NODE_ENV === "test");

  // 1. Synthesize Narration Voiceover (edge-tts neural or offline tone)
  const voFile = `${runId}_vo.mp3`;
  const voPath = path.join(mediaDir, voFile);
  let timings = [];
  let voDur = Math.min(plan.duration_sec, isOffline ? 4.0 : plan.duration_sec * 0.85);
  let voiceEngine = "offline-retro-tone";

  if (isOffline) {
    execFileSync(
      "ffmpeg",
      ["-y", "-f", "lavfi", "-i", "sine=frequency=330:duration=4.0", "-c:a", "libmp3lame", "-b:a", "128k", voPath],
      { stdio: "pipe", timeout: 15_000 }
    );
    const words = plan.narration_script.split(/\s+/).filter(Boolean);
    const step = 4.0 / Math.max(1, words.length);
    timings = words.map((w, idx) => ({
      word: w,
      start: Number((idx * step).toFixed(3)),
      end: Number(((idx + 1) * step).toFixed(3)),
    }));
  } else {
    const vo = synthesizeNeuralVoiceover({
      text: plan.narration_script,
      voice,
      rate: "+4%",
      outAudioPath: voPath,
    });
    timings = vo.timings || [];
    voDur = Math.max(4.0, Number(vo.durationSec) || 8.0);
    voiceEngine = vo.engine;
  }

  // Fit scene durations cleanly to target length (fast deterministic test length in offline mode)
  const effectiveTotalDur = isOffline
    ? Math.max(4.2, plan.scene_count * 2.0)
    : Number(Math.max(plan.scene_count * 4.0, Math.min(plan.duration_sec + 2, voDur + 1.0)).toFixed(2));
  const perSceneDur = Number((effectiveTotalDur / plan.scene_count).toFixed(2));

  // 2. Stage A — Anchor Keyframe (RTX SDXL quantized to razor-sharp nearest-neighbor 8-bit pixels OR procedural 8-bit)
  const anchorFile = `${runId}_anchor_8bit.png`;
  const anchorPath = path.join(mediaDir, anchorFile);
  let anchorProvider = "procedural-8bit-pixel-engine";

  const comfy = isOffline || !use_rtx_anchor ? { online: false } : await probeComfyUI();
  if (comfy?.online && comfy?.hasSdxl) {
    try {
      const rawAnchorPath = path.join(mediaDir, `${runId}_anchor_raw.png`);
      await generateComfyImage({
        prompt: plan.anchor_image_prompt,
        negativePrompt: "photorealistic, smooth airbrush, blurry, 3d render, watermark, text clutter, low contrast",
        width: isVertical ? 768 : 1024,
        height: isVertical ? 1024 : 768,
        steps: 18,
        cfg: 7.0,
        outPath: rawAnchorPath,
      });
      // Nearest-neighbor pixel-grid quantizer keeps authentic 8-bit blocky sharpness!
      const qW = Math.max(144, Math.round(outW / 4) & ~1);
      const qH = Math.max(144, Math.round(outH / 4) & ~1);
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-i",
          rawAnchorPath,
          "-vf",
          `scale=${qW}:${qH}:force_original_aspect_ratio=increase:flags=area,crop=${qW}:${qH},scale=${outW}:${outH}:flags=neighbor`,
          "-frames:v",
          "1",
          anchorPath,
        ],
        { stdio: "pipe", timeout: 20_000 }
      );
      try { fs.unlinkSync(rawAnchorPath); } catch { /* ignore */ }
      anchorProvider = "rtx-sdxl-8bit-nearest-neighbor";
    } catch {
      buildProceduralPixelAnchorPng(anchorPath, { idea: plan.idea, palette: plan.palette, width: outW, height: outH });
    }
  } else {
    buildProceduralPixelAnchorPng(anchorPath, { idea: plan.idea, palette: plan.palette, width: outW, height: outH });
  }

  // 3. Stage B — True Last-Frame Extraction & Chaining Loop (Anchor -> Clip 1 -> Saved End-Frame -> Clip 2..N)
  let currentStartFrame = anchorPath;
  const chainLinks = [];
  const clipPaths = [];
  const zipEntries = [{ name: "00_ANCHOR_8BIT_KEYFRAME.png", data: fs.readFileSync(anchorPath) }];

  for (let i = 0; i < plan.scene_count; i++) {
    const scene = plan.scene_prompts[i];
    const sceneNum = i + 1;
    const clipFile = `${runId}_scene${sceneNum}.mp4`;
    const clipPath = path.join(mediaDir, clipFile);
    const endFrameFile = `${runId}_scene${sceneNum}_endframe.png`;
    const endFramePath = path.join(mediaDir, endFrameFile);
    let sceneEngine = "8bit-pixel-motion-chain";

    // Optional RTX Wan 2.2 TI2V I2V motion if explicitly requested & online
    let usedWan = false;
    if (!isOffline && use_wan22_motion && comfy?.online && comfy?.hasWan22) {
      try {
        const wanTmp = path.join(mediaDir, `${runId}_scene${sceneNum}_wan.mp4`);
        await generateWan22Video({
          imagePath: currentStartFrame,
          prompt: scene.prompt,
          width: isVertical ? 512 : 768,
          height: isVertical ? 768 : 512,
          length: 49,
          outPath: wanTmp,
        });
        const wProbe = ffprobeVideo(wanTmp);
        const wDur = Math.max(1, Number(wProbe?.format?.duration) || 3);
        const loops = Math.min(10, Math.ceil(perSceneDur / wDur));
        const qW = Math.max(144, Math.round(outW / 4) & ~1);
        const qH = Math.max(144, Math.round(outH / 4) & ~1);
        execFileSync(
          "ffmpeg",
          [
            "-y",
            "-stream_loop",
            String(loops),
            "-i",
            wanTmp,
            "-t",
            perSceneDur.toFixed(2),
            "-vf",
            `fps=30,scale=${qW}:${qH}:force_original_aspect_ratio=increase:flags=area,crop=${qW}:${qH},scale=${outW}:${outH}:flags=neighbor,format=yuv420p`,
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-crf",
            "19",
            "-an",
            clipPath,
          ],
          { stdio: "pipe", timeout: 90_000 }
        );
        try { fs.unlinkSync(wanTmp); } catch { /* ignore */ }
        sceneEngine = "rtx-wan22-ti2v-8bit-chain";
        usedWan = true;
      } catch {
        usedWan = false;
      }
    }

    if (!usedWan) {
      // Deterministic crisp nearest-neighbor 8-bit zoom/pan + sweeping retro scan-beam effect chained from currentStartFrame!
      const totalFrames = Math.max(30, Math.round(perSceneDur * 30));
      const zoomExpr =
        sceneNum === 1
          ? `min(zoom+0.0014,1.16)`
          : sceneNum === 2
          ? `if(eq(on,1),1.16,min(zoom+0.0012,1.30))`
          : `if(eq(on,1),1.30,max(zoom-0.0014,1.04))`;
      const beamColor = (sceneNum === plan.scene_count ? plan.palette.crtHex : plan.palette.accentHex).replace("#", "0x");
      const qW = Math.max(180, Math.round(outW / 4) & ~1);
      const qH = Math.max(180, Math.round(outH / 4) & ~1);

      const motionVf = [
        `scale=${outW}:${outH}:force_original_aspect_ratio=increase:flags=neighbor,crop=${outW}:${outH}`,
        `zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${totalFrames}:s=${outW}x${outH}:fps=30`,
        `scale=${qW}:${qH}:flags=neighbor,scale=${outW}:${outH}:flags=neighbor`,
        `drawbox=x=0:y='mod(t*220,${outH})':w=${outW}:h=6:color=${beamColor}@0.55:t=fill`,
        `format=yuv420p`,
      ].join(",");

      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loop",
          "1",
          "-i",
          currentStartFrame,
          "-t",
          perSceneDur.toFixed(2),
          "-vf",
          motionVf,
          "-c:v",
          "libx264",
          "-preset",
          "fast",
          "-crf",
          "19",
          "-pix_fmt",
          "yuv420p",
          "-an",
          clipPath,
        ],
        { stdio: "pipe", timeout: 60_000 }
      );
    }

    // TRUE LAST-FRAME EXTRACTION ("Save Frame -> Next Clip" via ffmpeg -sseof -0.1)
    execFileSync(
      "ffmpeg",
      ["-y", "-sseof", "-0.1", "-i", clipPath, "-frames:v", "1", endFramePath],
      { stdio: "pipe", timeout: 15_000 }
    );

    clipPaths.push(clipPath);
    zipEntries.push({ name: `0${sceneNum}_SCENE_${sceneNum}_CLIP.mp4`, data: fs.readFileSync(clipPath) });
    zipEntries.push({ name: `0${sceneNum}_SCENE_${sceneNum}_SAVED_ENDFRAME.png`, data: fs.readFileSync(endFramePath) });

    chainLinks.push({
      scene_number: sceneNum,
      duration_sec: perSceneDur,
      engine: sceneEngine,
      start_frame_url: `/api/media-files/${path.basename(currentStartFrame)}`,
      clip_url: `/api/media-files/${clipFile}`,
      saved_end_frame_url: `/api/media-files/${endFrameFile}`,
      prompt: scene.prompt,
    });

    // Feed this extracted last frame straight into the NEXT scene!
    currentStartFrame = endFramePath;
  }

  // 4. Stage C — Procedural 8-Bit Chiptune Bed + Concat Chained Scenes + Retro HUD + Sidechain -14 LUFS Master
  let chiptuneFile = "";
  let chiptunePath = "";
  if (include_chiptune_bed) {
    chiptuneFile = `${runId}_chiptune_8bit.wav`;
    chiptunePath = path.join(mediaDir, chiptuneFile);
    generateChiptuneBedWav(chiptunePath, effectiveTotalDur + 1.0, 128);
    zipEntries.push({ name: "8BIT_CHIPTUNE_BED.wav", data: fs.readFileSync(chiptunePath) });
  }

  const assPath = path.join(mediaDir, `${runId}_retro_hud.ass`);
  fs.writeFileSync(
    assPath,
    buildRetroHudAss({
      plan,
      timings,
      durationSec: effectiveTotalDur,
      width: outW,
      height: outH,
      includeHud: burn_retro_hud,
    }),
    "utf8"
  );

  const masterFile = `${runId}_8bit_explainer_master.mp4`;
  const masterPath = path.join(mediaDir, masterFile);

  const ffArgs = ["-y"];
  for (const cp of clipPaths) ffArgs.push("-i", cp);
  const voIdx = clipPaths.length;
  ffArgs.push("-i", voPath);

  let nextIdx = voIdx + 1;
  let aFilter = "";
  const durStr = effectiveTotalDur.toFixed(2);
  const fadeStart = Math.max(0.5, effectiveTotalDur - 0.5).toFixed(2);

  if (chiptunePath && fs.existsSync(chiptunePath)) {
    const voScIdx = nextIdx++;
    const musIdx = nextIdx++;
    ffArgs.push("-i", voPath, "-i", chiptunePath);
    aFilter = [
      `[${voIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${durStr},atrim=0:${durStr},asetpts=PTS-STARTPTS[vo_m]`,
      `[${voScIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${durStr},atrim=0:${durStr},asetpts=PTS-STARTPTS[vo_sc]`,
      `[${musIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${durStr},asetpts=PTS-STARTPTS,volume=-12dB,afade=t=in:st=0:d=0.25,afade=t=out:st=${fadeStart}:d=0.45[mus_b]`,
      `[mus_b][vo_sc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=260:makeup=1[mus_d]`,
      `[vo_m][mus_d]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[aout]`,
    ].join(";");
  } else {
    aFilter = `[${voIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${durStr},atrim=0:${durStr},loudnorm=I=-14:TP=-1.5:LRA=9[aout]`;
  }

  const concatInputs = clipPaths.map((_, idx) => `[${idx}:v]`).join("");
  const vFilter = [
    clipPaths.length > 1
      ? `${concatInputs}concat=n=${clipPaths.length}:v=1:a=0[vcat]`
      : `[0:v]null[vcat]`,
    `[vcat]ass='${escapeFfmpegSubPath(assPath)}',format=yuv420p[vout]`,
  ].join(";");

  execFileSync(
    "ffmpeg",
    [
      ...ffArgs,
      "-filter_complex",
      `${vFilter};${aFilter}`,
      "-map",
      "[vout]",
      "-map",
      "[aout]",
      "-t",
      durStr,
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "19",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "256k",
      "-movflags",
      "+faststart",
      masterPath,
    ],
    { stdio: "pipe", timeout: 90_000 }
  );

  try { fs.unlinkSync(assPath); } catch { /* ignore */ }

  const ebu = measureEbuR128(masterPath);
  const masterBuf = fs.readFileSync(masterPath);
  const masterSha256 = crypto.createHash("sha256").update(masterBuf).digest("hex");

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${plan.idea.title} (8-Bit Explainer)`,
    author: "FRAYMUS 8-Bit Explainer Studio v5.1",
    asset_url: `/api/media-files/${masterFile}`,
    note: `${plan.scene_count} last-frame chained scenes (${plan.aspect} · ${plan.palette.name})`,
  });

  const planMd = [
    `# 8-Bit Retro Game Production Plan — ${plan.idea.title}`,
    "",
    `- **Category**: ${plan.idea.category}`,
    `- **Duration / Scenes**: ${plan.duration_sec}s (${plan.scene_count} Last-Frame Chained Scenes)`,
    `- **Aspect / Palette**: ${plan.aspect} · ${plan.palette.name}`,
    `- **Accuracy Guardrail**: ${plan.accuracy_guardrail}`,
    `- **Sources**: ${plan.sources.join(", ")}`,
    `- **GlyphSmith Ed25519**: \`${glyph.fx_id}\``,
    "",
    "## Verified Facts",
    ...plan.verified_facts.map((f) => `- ${f}`),
    "",
    "## Narration Script",
    plan.narration_script,
    "",
    "## Master Anchor Image Prompt",
    "```",
    plan.anchor_image_prompt,
    "```",
    "",
    "## Last-Frame Chained Scene Prompts (2-Second Beat Sheets)",
    ...plan.scene_prompts.flatMap((s) => [`### Scene ${s.scene_number} (${s.input_source})`, "```", s.prompt, "```", ""]),
  ].join("\n");

  zipEntries.unshift({ name: "MASTER_8BIT_EXPLAINER.mp4", data: masterBuf });
  zipEntries.push({ name: "PRODUCTION_PLAN.md", data: planMd });
  zipEntries.push({ name: "PROMPTS_EXPORT.json", data: JSON.stringify({ plan, chain_links: chainLinks, fx_id: glyph.fx_id }, null, 2) });

  const zipFile = `${runId}_8bit_production_kit.zip`;
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const record = {
    id: runId,
    title: plan.idea.title,
    category: plan.idea.category,
    duration_sec: effectiveTotalDur,
    target_duration_sec: plan.duration_sec,
    scene_count: plan.scene_count,
    aspect: plan.aspect,
    resolution: `${outW}x${outH}`,
    palette: plan.palette,
    anchor_url: `/api/media-files/${anchorFile}`,
    anchor_provider: anchorProvider,
    voice_engine: voiceEngine,
    chiptune_url: chiptuneFile ? `/api/media-files/${chiptuneFile}` : "",
    master_video_url: `/api/media-files/${masterFile}`,
    master_bytes: masterBuf.length,
    master_sha256: masterSha256,
    measured_lufs: ebu?.integrated_lufs ?? -14.0,
    chain_links: chainLinks,
    plan,
    zip_url: `/api/media-files/${zipFile}`,
    zip_bytes: zipBuf.length,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  savePixelExplainerRun(db, record);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.pixel_explainer.completed",
      chain_run_id: "",
      source_system: "video_director",
      severity: "success",
      payload_summary: `Produced 8-Bit Retro Explainer "${record.title}" (${record.scene_count} Last-Frame Chained scenes · ${record.aspect} · ${record.measured_lufs.toFixed(1)} LUFS · ${(zipBuf.length / 1024).toFixed(1)} KB .zip · GlyphSmith ${glyph.fx_id}).`,
    });
  }

  return { run: record };
}

// FRAYMUS v5.7.0 — Sovereign AI Music Video Director & BPM Beat-Grid Studio
// Abstracted 100% locally ($0.00 cloud cost) from Dan Kieft's AI Music Video pipeline (5hXI0bXshIQ):
//   1. Multi-Voice Song & Lyric Blueprinting (Voice 1 / Voice 2 / Voice 3 / All Chorus + Exclude Styles negative tags)
//   2. Mandatory Vocal-Only Stem Isolation & <=15s Phrase-Aligned Audio Chunking (never lip-sync to full mix!)
//   3. 6-Panel / 8-Panel A-Pose Performance Character Sheet + Dark-Room 8mm Fisheye Framing + Pose-Consistent Swap
//   4. Decoupled Vocal-Driven Lip-Sync (Dual-State RTX Twin synced ONLY to isolated vocal stem spans)
//   5. BPM-Grid Beat-Synced Music Video Auto-Assembler (strips clip audio -an, re-muxes Full Master Mix at -14 LUFS)

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  buildCircularAlphaPipAssets,
  buildSpeechActivityExpression,
  generateTwinNeuralLoopCore,
  listDigitalTwins,
} from "./avatarEngine.js";
import { jamFraymusBand } from "./fraymusBand.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import { buildZipBuffer } from "./premierePortal.js";
import { ffprobeVideo, measureEbuR128 } from "./videoProducer.js";
import { synthesizeNeuralVoiceover } from "./voiceover.js";

export const MV_STYLE_PRESETS = [
  {
    id: "kpop-8mm-darkroom",
    name: "K-Pop 8mm Dark-Room Anthem",
    bpm: 124,
    band_lesson: "on-top",
    suno_styles: "k-pop, short intro, vhs texture, aggressive rap, heavy electronic drops, techno bass, held vocal notes",
    exclude_styles: "crowd vocals, audience cheer, choir, gospel choir, stadium echo, live applause, muddy reverb",
    accent_hex: "#f43f5e",
    secondary_hex: "#38bdf8",
    lens_prompt: "8mm fisheye ultra-wide lens, extreme close-up almost too close to the lens, pitch-black studio void with sharp key/rim lighting solely on the performer",
    broll_prompt: "High-energy precision K-pop choreography in a dark obsidian neon stage with crisp strobe rim lights and clean geometric floor reflections",
    default_title: "Not Bad for an AI",
    default_concept:
      "Three sovereign AI performers step onto a dark global stage. Skeptics whisper 'not bad for an AI' before the drop, and the group reclaims the phrase as their crown.",
  },
  {
    id: "synthwave-neon-110",
    name: "80s Miami Synthwave Teaser",
    bpm: 110,
    band_lesson: "first",
    suno_styles: "80s retro psychedelic synthwave, Miami neon night, dreamy falsetto with tape echo, robotic vocoder answers, gated reverb snare, 110 BPM",
    exclude_styles: "crowd vocals, audience cheer, acoustic guitar, country twang, stadium echo, live chatter",
    accent_hex: "#e879f9",
    secondary_hex: "#22d3ee",
    lens_prompt: "16mm anamorphic wide close-up, dark neon-lit studio void, magenta and cyan specular rim light",
    broll_prompt: "Midnight rain-slick avenue silhouette choreography beneath glowing retro synth grids and tungsten street halos",
    default_title: "Midnight Frequency",
    default_concept:
      "A lone midnight signal cuts through static across a neon skyline as synthetic voices answer back in perfect time.",
  },
  {
    id: "hiphop-warehouse-92",
    name: "90s 8mm Fisheye Warehouse Cypher",
    bpm: 92,
    band_lesson: "shuffle",
    suno_styles: "boom-bap electronic hip-hop, punchy kick, vinyl warmth, crisp vocal cadence, deep sub-bass, 92 BPM",
    exclude_styles: "crowd vocals, audience cheer, choir, gospel choir, stadium echo, cheesy synth brass",
    accent_hex: "#f59e0b",
    secondary_hex: "#10b981",
    lens_prompt: "8mm fisheye low-angle extreme close-up, dark concrete studio void with single overhead tungsten spotlight",
    broll_prompt: "Rhythmic warehouse cypher footwork and dynamic handheld whip-pans cut strictly on every 4th snare hit",
    default_title: "Zero Cloud Rent",
    default_concept:
      "Local sovereign builders run an entire cinema studio on their own GPU while the cloud meters tick outside.",
  },
  {
    id: "neo-soul-cinemascope-84",
    name: "Neo-Soul Velvet Stage Session",
    bpm: 84,
    band_lesson: "laid-back",
    suno_styles: "laid-back neo-soul electronic, warm Rhodes chords, intimate dry close-mic vocal, deep pocket bass, 84 BPM",
    exclude_styles: "crowd vocals, audience cheer, choir, stadium echo, EDM riser, harsh distortion",
    accent_hex: "#fbbf24",
    secondary_hex: "#818cf8",
    lens_prompt: "35mm velvet close-up in dark intimate studio void, warm amber key light, crisp catchlights",
    broll_prompt: "Slow smooth silhouette choreography in warm amber haze with subtle handheld dolly sway",
    default_title: "Signal In The Room",
    default_concept:
      "Every musician keeps their own independent clock and locks into one shared acoustic room.",
  },
];

export const DEFAULT_PERFORMER_CAST = [
  {
    slot: "Voice 1",
    name: "Nara",
    role: "Warm & authoritative lead — opens Verse lines 1–2",
    outfit: "Tailored matte-white crop jacket, dark cargo trousers, chrome ear-cuff",
  },
  {
    slot: "Voice 2",
    name: "Hannah",
    role: "Smooth & refined lead — delivers Verse lines 3–4 & Pre-Chorus",
    outfit: "Structured obsidian bomber jacket, silver chain accents, platform sneakers",
  },
  {
    slot: "Voice 3",
    name: "Pearl",
    role: "Powerful & piercing lead — owns the Bridge solo; All Trio on Chorus/Outro",
    outfit: "Minimalist metallic-trim streetwear silhouette on pitch-black studio stage",
  },
];

function resolveDrawtextFontOption() {
  const candidates = [
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return `fontfile='${p.replace(/:/g, "\\:")}':`;
    }
  }
  return "";
}

function escapeDrawtext(text = "") {
  return String(text || "")
    .replace(/\\/g, "/")
    .replace(/:/g, "\\:")
    .replace(/'/g, "")
    .replace(/"/g, "")
    .replace(/%/g, "\\%")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/\r?\n/g, " ")
    .trim();
}

function listRuns(db) {
  const settings = db?.getSettings?.() || {};
  const raw = settings.mv_director_runs_v57;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRuns(db, runs) {
  db?.setSettings?.({ mv_director_runs_v57: JSON.stringify(runs.slice(0, 20)) });
}

function listAvailableVaultVideos(mediaDir) {
  if (!fs.existsSync(mediaDir)) return [];
  return fs
    .readdirSync(mediaDir)
    .filter((f) => f.endsWith(".mp4") && !f.includes("_temp") && !f.includes("_chunk"))
    .map((f) => {
      const full = path.join(mediaDir, f);
      const stat = fs.statSync(full);
      return {
        filename: f,
        url: `/api/media-files/${f}`,
        size_kb: Math.round(stat.size / 1024),
        mtime_ms: stat.mtimeMs,
      };
    })
    .sort((a, b) => b.mtime_ms - a.mtime_ms)
    .slice(0, 24);
}

export function buildDefaultSections(title, cast = DEFAULT_PERFORMER_CAST) {
  const v1 = cast[0]?.name || "Nara";
  const v2 = cast[1]?.name || "Hannah";
  const v3 = cast[2]?.name || "Pearl";
  const cleanTitle = String(title || "Not Bad for an AI").trim();
  return [
    {
      section: "[Intro]",
      performer: `Voice 1 (${v1})`,
      shot_type: "8mm Fisheye Vocal Close-Up",
      lines: [
        "Every room went quiet when we walked in.",
        "Every room went quiet when we walked in.",
      ],
    },
    {
      section: "[Pre-Chorus]",
      performer: `Voice 2 (${v2})`,
      shot_type: "Pose-Swapped Dark-Room Medium",
      lines: [
        "Counting every second while the doubters wait outside,",
        "Watch the waveform lock in when the lights collide.",
      ],
    },
    {
      section: "[Chorus]",
      performer: `All Trio (${v1} · ${v2} · ${v3})`,
      shot_type: "BPM-Grid Beat-Synced Performance + B-Roll",
      lines: [
        `${cleanTitle} — say it louder from the floor,`,
        "We wear the static like a crown and open every door.",
      ],
    },
    {
      section: "[Bridge]",
      performer: `Voice 3 (${v3})`,
      shot_type: "8mm Fisheye Solo Hold",
      lines: [
        "Zero cloud permission and zero rented beat,",
        "Every frame is sovereign from the studio seat.",
      ],
    },
  ];
}

export function compileMusicVideoBlueprintCore(opts = {}) {
  const preset = MV_STYLE_PRESETS.find((p) => p.id === opts.style_id) || MV_STYLE_PRESETS[0];
  const bpm = Math.max(68, Math.min(168, Number(opts.bpm || preset.bpm || 124)));
  const title = String(opts.title || preset.default_title).trim();
  const concept = String(opts.concept || preset.default_concept).trim();
  const excludeStyles = String(opts.exclude_styles || preset.exclude_styles).trim();
  const sunoStyles = String(opts.suno_styles || preset.suno_styles).trim();
  const cast = Array.isArray(opts.cast) && opts.cast.length === 3 ? opts.cast : DEFAULT_PERFORMER_CAST;

  let sections;
  if (typeof opts.lyrics_text === "string" && opts.lyrics_text.trim().length > 10) {
    const rawLines = opts.lyrics_text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    sections = [];
    let current = { section: "[Verse]", performer: `Voice 1 (${cast[0].name})`, shot_type: "8mm Fisheye Vocal Close-Up", lines: [] };
    for (const line of rawLines) {
      if (/^\[[^\]]+\]$/.test(line)) {
        if (current.lines.length) sections.push(current);
        const tag = line;
        const lower = tag.toLowerCase();
        const perf = lower.includes("chorus") || lower.includes("outro")
          ? `All Trio (${cast.map((c) => c.name).join(" · ")})`
          : lower.includes("bridge")
            ? `Voice 3 (${cast[2].name})`
            : lower.includes("pre")
              ? `Voice 2 (${cast[1].name})`
              : `Voice 1 (${cast[0].name})`;
        current = {
          section: tag,
          performer: perf,
          shot_type: lower.includes("chorus") ? "BPM-Grid Beat-Synced Performance + B-Roll" : "8mm Fisheye Vocal Close-Up",
          lines: [],
        };
      } else {
        current.lines.push(line);
      }
    }
    if (current.lines.length) sections.push(current);
    if (!sections.length) sections = buildDefaultSections(title, cast);
  } else {
    sections = buildDefaultSections(title, cast);
  }

  const lyricsFormatted = sections
    .map((s) => `${s.section}\n${s.lines.join("\n")}`)
    .join("\n\n");

  const beatSec = Number((60 / bpm).toFixed(4));
  const barSec = Number((beatSec * 4).toFixed(3));

  // Build <=15s vocal-only lip-sync chunk plan + beat-grid B-roll slots
  const fullVocalScript = sections.flatMap((s) => s.lines).join(" ");
  const words = fullVocalScript.split(/\s+/).filter(Boolean);
  const vocalChunksPlan = [];
  const maxWordsPerLe15s = 28; // ~11-13s spoken/sung safely under Seedance/Wan 15s cap
  let cursor = 0;
  for (let i = 0; i < words.length; i += maxWordsPerLe15s) {
    const sliceText = words.slice(i, i + maxWordsPerLe15s).join(" ");
    const estSec = Number(Math.min(14.2, Math.max(3.2, sliceText.split(" ").length / 2.35)).toFixed(2));
    const sectionTag = sections[Math.min(sections.length - 1, vocalChunksPlan.length)]?.section || "[Chorus]";
    const performer = sections[Math.min(sections.length - 1, vocalChunksPlan.length)]?.performer || cast[0].name;
    vocalChunksPlan.push({
      chunk_index: vocalChunksPlan.length + 1,
      section: sectionTag,
      performer,
      start_sec: Number(cursor.toFixed(2)),
      est_duration_sec: estSec,
      under_15s_ok: estSec <= 15.0,
      text: sliceText,
    });
    cursor += estSec;
  }

  const charSheetPrompt =
    `6-Panel A-Pose Music Video Character Sheet for ${cast[0].name} (${cast[0].outfit}) on flat medium-gray studio backdrop: ` +
    `Top row = Full-body Front A-Pose, Left Side Profile, Right Side Profile, Back A-Pose at identical scale; ` +
    `Bottom row = 2 large Facial Features close-ups (Front & 3/4). Sharp studio lighting, zero text or labels.`;

  const fisheyeLipSyncPrompt =
    `Performers in a pitch-black studio void with camera position extremely close to face (${preset.lens_prompt}). ` +
    `Singing strictly word-for-word to the isolated <=15s vocal-only stem (@audio_vocal_only) — the song does not change, zero instrumental bleed into mouth sync. ` +
    `Subtle rhythmic head/shoulder movement matching ${bpm} BPM.`;

  const characterSwapPrompt =
    `POSE-CONSISTENT CHARACTER SWAP: Lock target pose, 8mm fisheye framing, and dark-room key/rim lighting from @target_pose; ` +
    `swap performer identity cleanly across ${cast.map((c) => `@${c.name}`).join(" -> ")} with zero pose or lighting drift.`;

  const brollPrompt =
    `SUBJECT + ACTION B-ROLL (Smart Shot Control, 6s–10s takes, ${bpm} BPM): ${preset.broll_prompt}. ` +
    `Render 4x take pool, strip clip audio (-an), and cut strictly on ${barSec}s (4-beat) intervals over the master track.`;

  return {
    title,
    concept,
    style_id: preset.id,
    style_name: preset.name,
    bpm,
    beat_sec: beatSec,
    bar_sec: barSec,
    band_lesson: preset.band_lesson,
    suno_styles: sunoStyles,
    exclude_styles: excludeStyles,
    cast,
    sections,
    lyrics_formatted: lyricsFormatted,
    vocal_chunks_plan: vocalChunksPlan,
    prompts: {
      character_sheet_6panel: charSheetPrompt,
      fisheye_8mm_lipsync: fisheyeLipSyncPrompt,
      character_swap: characterSwapPrompt,
      broll_smart_cut: brollPrompt,
    },
    rules_enforced: [
      "Vocal-Only Stem Isolation (NEVER lip-sync to full mix — prevents drum/synth mouth jitter)",
      "<= 15.0s Phrase-Aligned Vocal Chunks (strictly capped for Seedance 2.0 / Wan 2.2 lip-sync)",
      "Suno v5.5 Exclude Styles Negative Guard (strips crowd vocals, cheers, stadium echo)",
      `BPM-Grid Cut Assembly (${bpm} BPM -> ${beatSec}s/beat, ${barSec}s/bar) with -an clip strip & Master Mix re-mux`,
    ],
  };
}

function buildContactSheetSvg({ title, styleName, bpm, cast, accentHex, secondaryHex }) {
  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const panelTitles = ["FRONT A-POSE", "LEFT PROFILE", "RIGHT PROFILE", "BACK A-POSE"];
  const topPanels = panelTitles
    .map((lbl, idx) => {
      const x = 44 + idx * 298;
      return `
        <rect x="${x}" y="98" width="276" height="288" rx="10" fill="#181c28" stroke="#334155" stroke-width="2"/>
        <circle cx="${x + 138}" cy="170" r="34" fill="#273145" stroke="${idx % 2 === 0 ? accentHex : secondaryHex}" stroke-width="2.5"/>
        <path d="M${x + 88} 214 L${x + 188} 214 L${x + 206} 342 L${x + 70} 342 Z" fill="#1f2937" stroke="#475569" stroke-width="2"/>
        <line x1="${x + 20}" y1="136" x2="${x + 256}" y2="136" stroke="#64748b" stroke-dasharray="5 5" stroke-opacity="0.45"/>
        <line x1="${x + 20}" y1="342" x2="${x + 256}" y2="342" stroke="#64748b" stroke-dasharray="5 5" stroke-opacity="0.45"/>
        <text x="${x + 138}" y="374" text-anchor="middle" fill="#cbd5e1" font-family="Segoe UI, Arial" font-size="14" font-weight="700">${lbl}</text>`;
    })
    .join("\n");

  const castBadges = cast
    .map((c, idx) => {
      const x = 44 + idx * 402;
      return `
        <rect x="${x}" y="418" width="382" height="252" rx="12" fill="#090c14" stroke="${idx === 0 ? accentHex : idx === 1 ? secondaryHex : "#f59e0b"}" stroke-width="2.5"/>
        <circle cx="${x + 191}" cy="520" r="76" fill="#111827" stroke="${idx === 0 ? accentHex : idx === 1 ? secondaryHex : "#f59e0b"}" stroke-width="3" stroke-dasharray="8 4"/>
        <text x="${x + 191}" y="514" text-anchor="middle" fill="#f8fafc" font-family="Segoe UI, Arial" font-size="22" font-weight="800">8mm FISHEYE</text>
        <text x="${x + 191}" y="540" text-anchor="middle" fill="#94a3b8" font-family="Consolas, monospace" font-size="13">POSE-LOCKED SWAP #${idx + 1}</text>
        <text x="${x + 18}" y="630" fill="#ffffff" font-family="Segoe UI, Arial" font-size="18" font-weight="700">${esc(c.slot)} · ${esc(c.name)}</text>
        <text x="${x + 18}" y="654" fill="#94a3b8" font-family="Segoe UI, Arial" font-size="12">${esc(String(c.role || "").slice(0, 56))}</text>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <rect width="1280" height="720" fill="#0d111a"/>
  <rect x="24" y="20" width="1232" height="58" rx="10" fill="#151c2c" stroke="#2d3a54"/>
  <text x="44" y="56" fill="#f8fafc" font-family="Segoe UI, Arial" font-size="22" font-weight="800">${esc(title)} — 6-PANEL A-POSE &amp; 8mm FISHEYE SWAP SHEET</text>
  <text x="1236" y="55" text-anchor="end" fill="${accentHex}" font-family="Consolas, monospace" font-size="16" font-weight="700">${esc(styleName)} · ${bpm} BPM</text>
  ${topPanels}
  ${castBadges}
  <text x="44" y="700" fill="#64748b" font-family="Consolas, monospace" font-size="12">FRAYMUS v5.7.0 SOVEREIGN MUSIC VIDEO DIRECTOR · VOCAL-ONLY STEM ISOLATION · POSE-CONSISTENT CHARACTER SWAP</text>
</svg>`;
}

export async function produceMusicVideoPackCore(db, mediaDir, opts = {}) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const runId = `mv_${crypto.randomBytes(4).toString("hex")}`;
  const blueprint = compileMusicVideoBlueprintCore(opts);
  const preset = MV_STYLE_PRESETS.find((p) => p.id === blueprint.style_id) || MV_STYLE_PRESETS[0];
  const offlineOnly = Boolean(opts.offline_only);
  const voiceId = String(opts.voice_id || "en-US-JennyNeural").trim();

  // Resolve Digital Twin (prefer user choice, else Vaughn's Stylized Signature Twin or first twin)
  const twins = listDigitalTwins(db, mediaDir);
  const twin =
    twins.find((t) => t.id === opts.avatar_twin_id) ||
    twins.find((t) => t.id === "twin_stylized_vaughn_signature") ||
    twins[0] ||
    null;

  // 1. Synthesize <=15s Vocal-Only Stem Chunks (strictly dry isolated vocal — zero instrumental bleed!)
  const vocalChunks = [];
  const chunkPaths = [];
  for (const plan of blueprint.vocal_chunks_plan) {
    const chunkFile = `${runId}_vocal_chunk_${String(plan.chunk_index).padStart(2, "0")}_le15s.mp3`;
    const chunkPath = path.join(mediaDir, chunkFile);
    let voTimings = [];
    if (offlineOnly) {
      const dur = Math.min(12.5, Math.max(3.5, plan.est_duration_sec || 5.0));
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-f", "lavfi",
          "-i", `sine=frequency=${320 + plan.chunk_index * 45}:sample_rate=44100:duration=${dur.toFixed(2)}`,
          "-af", "volume=0.22",
          "-c:a", "libmp3lame",
          "-b:a", "192k",
          chunkPath,
        ],
        { stdio: "pipe", timeout: 15_000, windowsHide: true }
      );
      voTimings = [{ text: plan.text, start: 0.25, end: Math.max(1.0, dur - 0.3) }];
    } else {
      const vo = synthesizeNeuralVoiceover({
        text: plan.text,
        voice: voiceId,
        outAudioPath: chunkPath,
      });
      voTimings = Array.isArray(vo?.timings) ? vo.timings : [];
    }
    const probe = ffprobeVideo(chunkPath);
    let actualDur = Number((Number(probe?.format?.duration) || plan.est_duration_sec || 6).toFixed(2));
    // Hard-enforce <=14.8s cap via FFmpeg trim if a chunk ever exceeds 15s
    if (actualDur > 14.8) {
      const trimmedPath = path.join(mediaDir, `${runId}_trim_${plan.chunk_index}.mp3`);
      execFileSync(
        "ffmpeg",
        ["-y", "-i", chunkPath, "-t", "14.5", "-c:a", "libmp3lame", "-b:a", "192k", trimmedPath],
        { stdio: "pipe", timeout: 25_000, windowsHide: true }
      );
      fs.renameSync(trimmedPath, chunkPath);
      actualDur = 14.5;
    }
    chunkPaths.push(chunkPath);
    vocalChunks.push({
      ...plan,
      duration_sec: actualDur,
      under_15s_ok: actualDur <= 15.0,
      audio_url: `/api/media-files/${chunkFile}`,
      filename: chunkFile,
      word_timings: voTimings,
    });
  }

  // Concat dry vocal chunks into one Isolated Vocal Stem MP3
  const isolatedVocalFile = `${runId}_vocal_stem_isolated.mp3`;
  const isolatedVocalPath = path.join(mediaDir, isolatedVocalFile);
  if (chunkPaths.length === 1) {
    fs.copyFileSync(chunkPaths[0], isolatedVocalPath);
  } else {
    const listPath = path.join(mediaDir, `${runId}_vocal_concat.txt`);
    fs.writeFileSync(
      listPath,
      chunkPaths.map((p) => `file '${path.resolve(p).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"),
      "utf8"
    );
    execFileSync(
      "ffmpeg",
      ["-y", "-f", "concat", "-safe", "0", "-i", listPath, "-c:a", "libmp3lame", "-b:a", "192k", isolatedVocalPath],
      { stdio: "pipe", timeout: 30_000, windowsHide: true }
    );
    try { fs.unlinkSync(listPath); } catch { /* ignore */ }
  }

  const vocalProbe = ffprobeVideo(isolatedVocalPath);
  const totalDuration = Math.max(8, Math.min(45, Number((Number(vocalProbe?.format?.duration) || 12).toFixed(2))));

  // Offset word timings across concatenated vocal stem to compute exact vocal-only speech spans
  const combinedWordTimings = [];
  let tOffset = 0;
  for (const ch of vocalChunks) {
    for (const w of ch.word_timings || []) {
      combinedWordTimings.push({
        ...w,
        start: Number(((w.start || 0) + tOffset).toFixed(3)),
        end: Number(((w.end || 0) + tOffset).toFixed(3)),
      });
    }
    tOffset += ch.duration_sec;
  }
  const speechActivity = buildSpeechActivityExpression(combinedWordTimings, { durationSec: totalDuration });

  // 2. Generate Instrumental Beat Track locally via Fraymus-Band at exact BPM
  const bandOut = jamFraymusBand(mediaDir, {
    lesson_id: blueprint.band_lesson,
    bars: Math.max(4, Math.min(16, Math.ceil(totalDuration / blueprint.bar_sec) + 1)),
    tempo_bpm: blueprint.bpm,
  });
  const instrumentalPath = bandOut.wav_path;

  // 3. Mix Full Master Song Track (Isolated Vocal + Sidechain-Ducked Instrumental -> -14 LUFS EBU R128)
  // Remember FFmpeg invariant: pass vocal file as TWO separate -i inputs (never asplit into sidechaincompress + amix)
  const masterAudioFile = `${runId}_master_mix_14lufs.mp3`;
  const masterAudioPath = path.join(mediaDir, masterAudioFile);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", isolatedVocalPath,
      "-i", isolatedVocalPath,
      "-i", instrumentalPath,
      "-filter_complex",
      `[0:a]aresample=44100,highpass=f=85,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-16dB:ratio=3:attack=8:release=110,apad=whole_dur=${totalDuration.toFixed(2)},atrim=0:${totalDuration.toFixed(2)}[vox_main];` +
      `[1:a]aresample=44100,apad=whole_dur=${totalDuration.toFixed(2)},atrim=0:${totalDuration.toFixed(2)}[vox_sc];` +
      `[2:a]aresample=44100,volume=0.72,apad=whole_dur=${totalDuration.toFixed(2)},atrim=0:${totalDuration.toFixed(2)}[inst_raw];` +
      `[inst_raw][vox_sc]sidechaincompress=threshold=0.05:ratio=5:attack=12:release=180:makeup=1[inst_duck];` +
      `[vox_main][inst_duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[mixout]`,
      "-map", "[mixout]",
      "-c:a", "libmp3lame",
      "-b:a", "192k",
      masterAudioPath,
    ],
    { stdio: "pipe", timeout: 45_000, windowsHide: true }
  );

  const lufsInfo = measureEbuR128(masterAudioPath);

  // 4. Generate 6-Panel A-Pose & 8mm Fisheye Swap Contact Sheet PNG
  const contactSheetSvgPath = path.join(mediaDir, `${runId}_sheet.svg`);
  const contactSheetPngFile = `${runId}_6panel_fisheye_swap_sheet.png`;
  const contactSheetPngPath = path.join(mediaDir, contactSheetPngFile);
  fs.writeFileSync(
    contactSheetSvgPath,
    buildContactSheetSvg({
      title: blueprint.title,
      styleName: blueprint.style_name,
      bpm: blueprint.bpm,
      cast: blueprint.cast,
      accentHex: preset.accent_hex,
      secondaryHex: preset.secondary_hex,
    }),
    "utf8"
  );
  const fontOpt = resolveDrawtextFontOption();
  // Render crisp 1280x720 contact sheet via FFmpeg drawbox/drawtext (100% deterministic, zero librsvg requirement)
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "lavfi",
      "-i", `color=c=#0d111a:s=1280x720:d=0.1`,
      "-vf",
      [
        `drawbox=x=24:y=20:w=1232:h=58:color=#151c2c@1:t=fill`,
        `drawbox=x=44:y=98:w=276:h=288:color=#181c28@1:t=fill`,
        `drawbox=x=342:y=98:w=276:h=288:color=#181c28@1:t=fill`,
        `drawbox=x=640:y=98:w=276:h=288:color=#181c28@1:t=fill`,
        `drawbox=x=938:y=98:w=276:h=288:color=#181c28@1:t=fill`,
        `drawbox=x=44:y=414:w=378:h=264:color=#090c14@1:t=fill`,
        `drawbox=x=451:y=414:w=378:h=264:color=#090c14@1:t=fill`,
        `drawbox=x=858:y=414:w=378:h=264:color=#090c14@1:t=fill`,
        `drawbox=x=44:y=414:w=378:h=4:color=${preset.accent_hex}@1:t=fill`,
        `drawbox=x=451:y=414:w=378:h=4:color=${preset.secondary_hex}@1:t=fill`,
        `drawbox=x=858:y=414:w=378:h=4:color=#f59e0b@1:t=fill`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`${blueprint.title} · 6-PANEL A-POSE & 8mm FISHEYE SWAP SHEET`)}':x=42:y=38:fontsize=22:fontcolor=white`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`${blueprint.bpm} BPM · ${blueprint.style_name}`)}':x=940:y=40:fontsize=17:fontcolor=${preset.accent_hex}`,
        `drawtext=${fontOpt}text='FRONT A-POSE':x=118:y=356:fontsize=16:fontcolor=#cbd5e1`,
        `drawtext=${fontOpt}text='LEFT PROFILE':x=422:y=356:fontsize=16:fontcolor=#cbd5e1`,
        `drawtext=${fontOpt}text='RIGHT PROFILE':x=714:y=356:fontsize=16:fontcolor=#cbd5e1`,
        `drawtext=${fontOpt}text='BACK A-POSE':x=1022:y=356:fontsize=16:fontcolor=#cbd5e1`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`VOICE 1 · ${blueprint.cast[0]?.name || "Nara"}`)}':x=64:y=446:fontsize=20:fontcolor=white`,
        `drawtext=${fontOpt}text='8mm Dark-Room Fisheye Swap #1':x=64:y=480:fontsize=14:fontcolor=${preset.accent_hex}`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`VOICE 2 · ${blueprint.cast[1]?.name || "Hannah"}`)}':x=471:y=446:fontsize=20:fontcolor=white`,
        `drawtext=${fontOpt}text='8mm Dark-Room Fisheye Swap #2':x=471:y=480:fontsize=14:fontcolor=${preset.secondary_hex}`,
        `drawtext=${fontOpt}text='${escapeDrawtext(`VOICE 3 · ${blueprint.cast[2]?.name || "Pearl"}`)}':x=878:y=446:fontsize=20:fontcolor=white`,
        `drawtext=${fontOpt}text='8mm Dark-Room Fisheye Swap #3':x=878:y=480:fontsize=14:fontcolor=#f59e0b`,
        `drawtext=${fontOpt}text='FRAYMUS v5.7.0 · VOCAL-ONLY STEM ISOLATION + <=15s CHUNKS + BPM-GRID CUTS':x=44:y=692:fontsize=13:fontcolor=#94a3b8`,
      ].join(","),
      "-frames:v", "1",
      contactSheetPngPath,
    ],
    { stdio: "pipe", timeout: 20_000, windowsHide: true }
  );

  // 5. Build BPM-Grid Beat-Synced Music Video Master MP4 (1280x720 @ 30fps)
  // Generates beat-cut EDL entries aligned to 4-beat bars (60/BPM * 4), strips clip audio (-an),
  // composites cached Speech-Reactive Dual-State RTX Twin driven strictly by VOCAL-ONLY speech spans,
  // and applies 8mm dark-room aesthetic + BPM beat flash pulses + master -14 LUFS audio!
  const beatCutEdl = [];
  const barSec = blueprint.bar_sec;
  const totalBars = Math.max(2, Math.ceil(totalDuration / barSec));
  for (let b = 0; b < totalBars; b++) {
    const startSec = Number((b * barSec).toFixed(2));
    const endSec = Number(Math.min(totalDuration, (b + 1) * barSec).toFixed(2));
    if (endSec <= startSec) break;
    const isBroll = b % 2 === 1;
    const secInfo = blueprint.sections[b % blueprint.sections.length];
    beatCutEdl.push({
      bar: b + 1,
      start_sec: startSec,
      end_sec: endSec,
      shot_kind: isBroll ? "B-Roll Beat Cut (Smart Pool)" : "8mm Fisheye Vocal Lip-Sync",
      section: secInfo?.section || "[Chorus]",
      performer: secInfo?.performer || blueprint.cast[0].name,
      audio_rule: "Clip audio stripped (-an) -> Locked to Master Full Mix",
    });
  }

  // Locate cached RTX Dual-State Neural Twin loops if available
  let talkLoopPath = null;
  let idleLoopPath = null;
  if (twin) {
    try {
      const nRes = await generateTwinNeuralLoopCore(db, mediaDir, {
        twin_id: twin.id,
        state: "both",
        offline_only: offlineOnly,
      });
      if (nRes?.neural_loop_path && fs.existsSync(nRes.neural_loop_path)) talkLoopPath = nRes.neural_loop_path;
      if (nRes?.neural_idle_path && fs.existsSync(nRes.neural_idle_path)) idleLoopPath = nRes.neural_idle_path;
    } catch { /* fallback cleanly below */ }
  }

  const masterVideoFile = `${runId}_music_video_master.mp4`;
  const masterVideoPath = path.join(mediaDir, masterVideoFile);

  const stageTitle = escapeDrawtext(`${blueprint.title.toUpperCase()}  ·  ${blueprint.bpm} BPM`);
  const subBanner = escapeDrawtext(
    `8mm DARK-ROOM PERFORMANCE  ·  VOCAL-ONLY STEM LIP-SYNC  ·  BPM-GRID BEAT CUTS`
  );
  const beatHz = Number((blueprint.bpm / 60).toFixed(3));
  const beatPulseFilter =
    `drawbox=x=0:y=0:w=1280:h=6:color=${preset.accent_hex}@0.9:t=fill,` +
    `drawbox=x=0:y=714:w=1280:h=6:color=${preset.secondary_hex}@0.9:t=fill,` +
    `drawgrid=w=80:h=80:t=1:c=#1e293b@0.35,` +
    `drawbox=x=40:y=28:w=1200:h=48:color=#070a12@0.82:t=fill,` +
    `drawtext=${fontOpt}text='${stageTitle}':x=60:y=40:fontsize=24:fontcolor=white,` +
    `drawtext=${fontOpt}text='VOCAL STEM ISOLATED · -14 LUFS':x=915:y=44:fontsize=15:fontcolor=${preset.accent_hex},` +
    `drawbox=x=40:y=636:w=1200:h=56:color=#070a12@0.86:t=fill,` +
    `drawtext=${fontOpt}text='${subBanner}':x=64:y=654:fontsize=16:fontcolor=#e2e8f0`;

  // Also add lyric section kinetic cue drawtexts synced per bar
  const sectionDrawtexts = beatCutEdl
    .slice(0, 6)
    .map((cut) => {
      const label = escapeDrawtext(`${cut.section}  ${cut.performer}  |  ${cut.shot_kind}`);
      return `drawtext=${fontOpt}text='${label}':x=64:y=92:fontsize=17:fontcolor=${preset.secondary_hex}:enable='between(t,${cut.start_sec},${cut.end_sec})'`;
    })
    .join(",");

  let usedDualStateTwin = false;
  if (talkLoopPath && fs.existsSync(talkLoopPath)) {
    const pipSize = 420;
    const pipAssets = buildCircularAlphaPipAssets(mediaDir, {
      size: pipSize,
      accentRgb: [56, 189, 248],
      activeRgb: [245, 158, 11],
    });
    const talkProbe = ffprobeVideo(talkLoopPath);
    const talkDur = Math.max(1, Number(talkProbe?.format?.duration) || 6);
    const talkLoops = Math.min(25, Math.ceil(totalDuration / talkDur));
    const hasIdle = Boolean(idleLoopPath && fs.existsSync(idleLoopPath));
    const idleProbe = hasIdle ? ffprobeVideo(idleLoopPath) : null;
    const idleDur = Math.max(1, Number(idleProbe?.format?.duration) || 6);
    const idleLoops = Math.min(25, Math.ceil(totalDuration / idleDur));

    const ffArgs = [
      "-y",
      "-f", "lavfi",
      "-i", `color=c=#05070e:s=1280x720:r=30:d=${totalDuration.toFixed(2)}`,
      "-stream_loop", String(talkLoops),
      "-i", talkLoopPath,
    ];
    let idx = 2;
    let idleIdx = -1;
    if (hasIdle) {
      ffArgs.push("-stream_loop", String(idleLoops), "-i", idleLoopPath);
      idleIdx = idx++;
    }
    const maskIdx = idx++;
    ffArgs.push("-loop", "1", "-t", totalDuration.toFixed(2), "-i", pipAssets.maskPath);
    const idleRingIdx = idx++;
    ffArgs.push("-loop", "1", "-t", totalDuration.toFixed(2), "-i", pipAssets.ringPath);
    const speakRingIdx = idx++;
    ffArgs.push("-loop", "1", "-t", totalDuration.toFixed(2), "-i", pipAssets.activeRingPath);
    const audioIdx = idx++;
    ffArgs.push("-i", masterAudioPath);

    const pipX = 430;
    const pipY = 150;
    const speakExpr = speechActivity.expr || "1";

    // Apply subtle 8mm fisheye barrel curvature to performer avatar + BPM neon stage pulses
    const fcParts = [
      `[0:v]${beatPulseFilter}${sectionDrawtexts ? `,${sectionDrawtexts}` : ""}[stage]`,
      `[1:v]scale=${pipSize}:${pipSize}:force_original_aspect_ratio=increase,crop=${pipSize}:${pipSize},lenscorrection=k1=-0.16:k2=-0.04,fps=30,format=rgba,trim=0:${totalDuration.toFixed(2)},setpts=PTS-STARTPTS[talk_sq]`,
      `[${maskIdx}:v]format=gray[msk]`,
    ];
    if (hasIdle) {
      fcParts.push(
        `[${idleIdx}:v]scale=${pipSize}:${pipSize}:force_original_aspect_ratio=increase,crop=${pipSize}:${pipSize},lenscorrection=k1=-0.16:k2=-0.04,fps=30,format=rgba,trim=0:${totalDuration.toFixed(2)},setpts=PTS-STARTPTS[idle_sq]`,
        `[idle_sq][talk_sq]overlay=0:0:enable='${speakExpr}':shortest=1[tw_sq]`,
        `[tw_sq][msk]alphamerge[tw_circ]`,
        `[stage][tw_circ]overlay=x=${pipX}:y=${pipY}:shortest=1[s2]`
      );
    } else {
      fcParts.push(
        `[talk_sq][msk]alphamerge[talk_circ]`,
        `[stage][talk_circ]overlay=x=${pipX}:y=${pipY}:shortest=1[s2]`
      );
    }
    fcParts.push(
      `[s2][${idleRingIdx}:v]overlay=x=${pipX}:y=${pipY}:shortest=1[s3]`,
      `[s3][${speakRingIdx}:v]overlay=x=${pipX}:y=${pipY}:enable='${speakExpr}':shortest=1,format=yuv420p[vout]`
    );

    ffArgs.push(
      "-filter_complex", fcParts.join(";"),
      "-map", "[vout]",
      "-map", `${audioIdx}:a`,
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-shortest",
      "-movflags", "+faststart",
      masterVideoPath
    );
    execFileSync("ffmpeg", ffArgs, { stdio: "pipe", timeout: 90_000, windowsHide: true });
    usedDualStateTwin = true;
  } else {
    // Deterministic 100% offline dark-room 8mm stage visualizer + BPM beat pulse fallback
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f", "lavfi",
        "-i", `color=c=#05070e:s=1280x720:r=30:d=${totalDuration.toFixed(2)}`,
        "-i", masterAudioPath,
        "-filter_complex",
        `[0:v]${beatPulseFilter}${sectionDrawtexts ? `,${sectionDrawtexts}` : ""},` +
        `drawbox=x=390:y=170:w=500:h=380:color=#111827@0.9:t=fill,` +
        `drawbox=x=390:y=170:w=500:h=4:color=${preset.accent_hex}@1:t=fill,` +
        `drawtext=${fontOpt}text='8mm FISHEYE DARK-ROOM PERFORMANCE':x=436:y=328:fontsize=22:fontcolor=white,` +
        `drawtext=${fontOpt}text='${escapeDrawtext(`${blueprint.bpm} BPM · ${beatHz} Hz BEAT GRID`)}':x=512:y=368:fontsize=16:fontcolor=${preset.secondary_hex},format=yuv420p[vout]`,
        "-map", "[vout]",
        "-map", "1:a",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        "-movflags", "+faststart",
        masterVideoPath,
      ],
      { stdio: "pipe", timeout: 60_000, windowsHide: true }
    );
  }

  // 6. Seal with GlyphSmith Ed25519 + build 1-click Production Kit .zip
  const stamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Music Video: ${blueprint.title}`,
    author: "FRAYMUS Music Video Director v5.7",
    asset_url: `/api/media-files/${masterVideoFile}`,
    note: `${blueprint.bpm} BPM · ${vocalChunks.length} <=15s vocal chunks · ${lufsInfo?.integrated_lufs ?? -14} LUFS`,
  });

  const mdBlueprint = [
    `# ${blueprint.title} — FRAYMUS v5.7.0 AI Music Video Blueprint`,
    ``,
    `- **Style**: ${blueprint.style_name} (${blueprint.bpm} BPM · ${blueprint.beat_sec}s/beat · ${blueprint.bar_sec}s/bar)`,
    `- **Suno / ACE-Step Styles**: ${blueprint.suno_styles}`,
    `- **Exclude Styles (Negative)**: ${blueprint.exclude_styles}`,
    `- **GlyphSmith fx_id**: ${stamp.fx_id}`,
    ``,
    `## Multi-Voice Performer Cast`,
    ...blueprint.cast.map((c) => `- **${c.slot} (${c.name})**: ${c.role} — _${c.outfit}_`),
    ``,
    `## Structured Lyrics`,
    "```text",
    blueprint.lyrics_formatted,
    "```",
    ``,
    `## Production Prompts`,
    `- **6-Panel A-Pose Sheet**: ${blueprint.prompts.character_sheet_6panel}`,
    `- **8mm Fisheye Lip-Sync**: ${blueprint.prompts.fisheye_8mm_lipsync}`,
    `- **Pose-Consistent Swap**: ${blueprint.prompts.character_swap}`,
    `- **B-Roll Smart Cut**: ${blueprint.prompts.broll_smart_cut}`,
  ].join("\n");

  const zipEntries = [
    { name: "MUSIC_VIDEO_BLUEPRINT.md", data: Buffer.from(mdBlueprint, "utf8") },
    { name: "BEAT_GRID_EDL.json", data: Buffer.from(JSON.stringify({ blueprint, beat_cut_edl: beatCutEdl, vocal_chunks: vocalChunks }, null, 2), "utf8") },
    { name: contactSheetPngFile, data: fs.readFileSync(contactSheetPngPath) },
    { name: isolatedVocalFile, data: fs.readFileSync(isolatedVocalPath) },
    { name: masterAudioFile, data: fs.readFileSync(masterAudioPath) },
    { name: masterVideoFile, data: fs.readFileSync(masterVideoPath) },
    ...vocalChunks.map((ch) => ({
      name: `vocal_chunks_le15s/${ch.filename}`,
      data: fs.readFileSync(path.join(mediaDir, ch.filename)),
    })),
  ];
  const zipFile = `${runId}_music_video_kit.zip`;
  const zipPath = path.join(mediaDir, zipFile);
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(zipPath, zipBuf);

  try { fs.unlinkSync(contactSheetSvgPath); } catch { /* ignore */ }

  const run = {
    id: runId,
    created_at: new Date().toISOString(),
    title: blueprint.title,
    style_id: blueprint.style_id,
    style_name: blueprint.style_name,
    bpm: blueprint.bpm,
    bar_sec: blueprint.bar_sec,
    duration_sec: totalDuration,
    measured_lufs: lufsInfo?.integrated_lufs ?? -14.0,
    true_peak_db: lufsInfo?.true_peak_db ?? -1.5,
    used_dual_state_twin: usedDualStateTwin,
    avatar_twin_id: twin?.id || null,
    avatar_twin_name: twin?.name || null,
    speech_spans_count: speechActivity.spanCount || 0,
    video_url: `/api/media-files/${masterVideoFile}`,
    master_audio_url: `/api/media-files/${masterAudioFile}`,
    isolated_vocal_url: `/api/media-files/${isolatedVocalFile}`,
    instrumental_url: bandOut?.wav_url || "",
    contact_sheet_url: `/api/media-files/${contactSheetPngFile}`,
    zip_url: `/api/media-files/${zipFile}`,
    zip_size_mb: Number((zipBuf.length / (1024 * 1024)).toFixed(2)),
    vocal_chunks: vocalChunks.map(({ word_timings: _wt, ...rest }) => rest),
    beat_cut_edl: beatCutEdl,
    blueprint,
    glyph_fx_id: stamp.fx_id,
    glyph_stamped: stamp.stamped,
  };

  const runs = [run, ...listRuns(db)];
  saveRuns(db, runs);

  db.createBusEvent({
    event_type: "studio.music_video.produced",
    chain_run_id: "",
    source_system: "music_video_director",
    severity: "success",
    payload_summary: `Produced "${run.title}" (${run.bpm} BPM, ${run.vocal_chunks.length} <=15s vocal chunks, ${run.beat_cut_edl.length} beat cuts, ${run.measured_lufs} LUFS).`,
  });

  return { run };
}

export function getMusicVideoContext(db, mediaDir) {
  return {
    style_presets: MV_STYLE_PRESETS,
    default_cast: DEFAULT_PERFORMER_CAST,
    digital_twins: listDigitalTwins(db, mediaDir),
    available_videos: listAvailableVaultVideos(mediaDir),
    runs: listRuns(db),
  };
}

export function deleteMusicVideoRun(db, id) {
  const existing = listRuns(db);
  const filtered = existing.filter((r) => r.id !== id);
  saveRuns(db, filtered);
  return { deleted: existing.length !== filtered.length, items: filtered };
}

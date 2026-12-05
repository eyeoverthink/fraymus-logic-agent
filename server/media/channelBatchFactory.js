// FRAYMUS v5.2.0 — 1-Click Faceless Channel Batch Factory & 7-Day Content Calendar Autopilot
// Batch-produces multi-episode 8-Bit Retro Edutainment Drops in a single sovereign queue:
//   - Live SSE episode-by-episode progress streaming
//   - Multi-episode Last-Frame Chained MP4s + NES Chiptune (-14 LUFS) + optional multi-language auto-dubs
//   - Auto-scheduled Publishing Calendar + RFC-4180 UPLOAD_SCHEDULE.csv + CHANNEL_PLAYBOOK.md
//   - GlyphSmith Ed25519 seal + 1-Click Channel Drop .zip!

import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { dubVideoMultiLanguageCore } from "./globalDubbingStudio.js";
import { stampProvenanceGlyph } from "./glyphsmith.js";
import {
  CURATED_EXPLAINER_IDEAS,
  producePixelExplainerCore,
  RETRO_PALETTES,
} from "./pixelExplainerStudio.js";
import { buildZipBuffer } from "./premierePortal.js";

const batchEmitter = new EventEmitter();
batchEmitter.setMaxListeners(50);

export function subscribeChannelBatchEvents(batchId, listener) {
  const ch = `batch:${batchId}`;
  batchEmitter.on(ch, listener);
  return () => batchEmitter.off(ch, listener);
}

function emitBatch(batchId, payload) {
  batchEmitter.emit(`batch:${batchId}`, { ...payload, batch_id: batchId, ts: new Date().toISOString() });
}

export const CHANNEL_CADENCES = [
  { id: "mwf-3", name: "Mon / Wed / Fri · 3-Day Sprint", dayOffsets: [0, 2, 4], postTime: "11:00 AM" },
  { id: "daily-5", name: "Mon–Fri · 5-Day Workweek", dayOffsets: [0, 1, 2, 3, 4], postTime: "12:30 PM" },
  { id: "daily-7", name: "Daily · 7-Day Full Channel Drop", dayOffsets: [0, 1, 2, 3, 4, 5, 6], postTime: "06:00 PM" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function csvEscape(val) {
  const str = String(val ?? "");
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function listChannelBatches(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.channel_batches_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveChannelBatch(db, batch) {
  const existing = listChannelBatches(db);
  const next = [batch, ...existing.filter((x) => x.id !== batch.id)].slice(0, 16);
  if (db?.setSettings) {
    db.setSettings({ channel_batches_json: JSON.stringify(next) });
  }
  return batch;
}

export function deleteChannelBatch(db, id) {
  const existing = listChannelBatches(db);
  const next = existing.filter((x) => x.id !== id);
  if (db?.setSettings) {
    db.setSettings({ channel_batches_json: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

export function getChannelBatchContext(db) {
  return {
    ideas: CURATED_EXPLAINER_IDEAS,
    palettes: RETRO_PALETTES,
    cadences: CHANNEL_CADENCES,
    batches: listChannelBatches(db),
  };
}

export async function runChannelBatchCore(
  db,
  mediaDir,
  {
    batch_id = "",
    channel_name = "FRAYMUS 8-Bit Science Lab",
    idea_ids = ["idea-barcode-scanner", "idea-octopus-camo", "idea-fiber-internet"],
    cadence = "mwf-3",
    duration_sec = 10,
    aspect = "9:16",
    palette_id = "nes-arcade",
    use_rtx_anchor = false,
    auto_dub_languages = [],
    start_date = "",
    offline_only = false,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const tStart = Date.now();
  const batchId = String(batch_id || "").trim() || `chbat_${crypto.randomBytes(4).toString("hex")}`;

  const selectedIdeas = (Array.isArray(idea_ids) ? idea_ids : [])
    .map((id) => CURATED_EXPLAINER_IDEAS.find((i) => i.id === id))
    .filter(Boolean)
    .slice(0, 7);

  if (selectedIdeas.length === 0) {
    const err = new Error("Select at least 1 episode idea for the channel batch.");
    err.status = 400;
    throw err;
  }

  const cadenceCfg = CHANNEL_CADENCES.find((c) => c.id === cadence) || CHANNEL_CADENCES[0];
  const baseDate = start_date && !Number.isNaN(Date.parse(start_date)) ? new Date(start_date) : new Date();
  const dubLangs = Array.isArray(auto_dub_languages)
    ? auto_dub_languages.map((c) => String(c).toLowerCase()).filter(Boolean).slice(0, 3)
    : [];

  emitBatch(batchId, {
    stage: "started",
    percent: 5,
    message: `Starting ${selectedIdeas.length}-episode channel drop for "${channel_name}"...`,
  });

  const episodes = [];
  const zipEntries = [];
  const csvRows = [
    ["Day", "Publish_Date", "Weekday", "Publish_Time", "Episode_File", "Title", "Category", "Aspect", "LUFS", "Hashtags", "Description"].join(","),
  ];
  const playbookLines = [
    `# ${channel_name} — Automated Channel Drop Playbook`,
    "",
    `- **Batch ID**: \`${batchId}\``,
    `- **Cadence**: ${cadenceCfg.name}`,
    `- **Episodes**: ${selectedIdeas.length} (${aspect} · ${duration_sec}s target)`,
    "",
  ];

  for (let idx = 0; idx < selectedIdeas.length; idx++) {
    const idea = selectedIdeas[idx];
    const epNum = idx + 1;
    const pct = Math.round(10 + (idx / selectedIdeas.length) * 75);
    emitBatch(batchId, {
      stage: "producing_episode",
      episode: epNum,
      total: selectedIdeas.length,
      percent: pct,
      message: `Producing Day ${epNum}/${selectedIdeas.length}: "${idea.title}"...`,
    });

    const prod = await producePixelExplainerCore(db, mediaDir, {
      idea_id: idea.id,
      duration_sec,
      aspect,
      palette_id,
      use_rtx_anchor,
      burn_retro_hud: true,
      include_chiptune_bed: true,
      offline_only,
    });
    const run = prod.run;

    // Optional bonus auto-dubbing per episode
    let dubSummary = [];
    if (dubLangs.length > 0) {
      emitBatch(batchId, {
        stage: "dubbing_episode",
        episode: epNum,
        total: selectedIdeas.length,
        percent: Math.min(88, pct + 5),
        message: `Auto-dubbing Day ${epNum} into ${dubLangs.map((x) => x.toUpperCase()).join(", ")}...`,
      });
      const dubRes = await dubVideoMultiLanguageCore(db, mediaDir, {
        title: `${idea.title} (Day ${epNum})`,
        source_video_url: run.master_video_url,
        source_script: run.plan?.narration_script || idea.explanation,
        target_languages: dubLangs,
        burn_subtitles: true,
        include_music_bed: false,
        offline_only,
      });
      dubSummary = (dubRes.run?.releases || []).map((rel) => ({
        code: rel.code,
        flag: rel.flag,
        name: rel.name,
        video_url: rel.video_url,
        srt_url: rel.srt_url,
      }));
    }

    const offsetDays = cadenceCfg.dayOffsets[idx] ?? idx;
    const pubDate = new Date(baseDate.getTime() + offsetDays * 86_400_000);
    const isoDate = pubDate.toISOString().slice(0, 10);
    const weekday = WEEKDAYS[pubDate.getUTCDay()];
    const daySlug = `Day${String(epNum).padStart(2, "0")}_${isoDate}_${idea.id.replace(/^idea-/, "")}.mp4`;
    const hashtags = [
      "#8BitScience",
      "#Shorts",
      `#${idea.category.replace(/[^A-Za-z0-9]/g, "")}`,
      "#HowItWorks",
      "#FRAYMUS",
    ];
    const description = `${idea.main_question} ${idea.explanation} Verified Sources: ${(idea.sources || []).join(", ")}.`;

    const masterPath = path.join(mediaDir, path.basename(run.master_video_url));
    if (fs.existsSync(masterPath)) {
      zipEntries.push({ name: `episodes/${daySlug}`, data: fs.readFileSync(masterPath) });
    }
    for (const d of dubSummary) {
      const dPath = path.join(mediaDir, path.basename(d.video_url));
      if (fs.existsSync(dPath)) {
        zipEntries.push({
          name: `localized/Day${String(epNum).padStart(2, "0")}_${d.code.toUpperCase()}.mp4`,
          data: fs.readFileSync(dPath),
        });
      }
    }

    csvRows.push(
      [
        `Day ${epNum}`,
        isoDate,
        weekday,
        cadenceCfg.postTime,
        daySlug,
        idea.title,
        idea.category,
        run.aspect,
        Number(run.measured_lufs ?? -14).toFixed(1),
        hashtags.join(" "),
        description,
      ]
        .map(csvEscape)
        .join(",")
    );

    playbookLines.push(
      `## Day ${epNum} — ${weekday} ${isoDate} @ ${cadenceCfg.postTime}`,
      `- **Title**: ${idea.title}`,
      `- **HUD Reveal**: \`${idea.reveal_line}\``,
      `- **Accuracy Guardrail**: ${idea.accuracy_guardrail}`,
      `- **Hashtags**: ${hashtags.join(" ")}`,
      `- **File**: \`episodes/${daySlug}\``,
      ""
    );

    episodes.push({
      day_number: epNum,
      publish_date: isoDate,
      weekday,
      publish_time: cadenceCfg.postTime,
      idea_id: idea.id,
      title: idea.title,
      category: idea.category,
      hud_label: idea.hud_label,
      reveal_line: idea.reveal_line,
      hashtags,
      description,
      run_id: run.id,
      anchor_url: run.anchor_url,
      anchor_provider: run.anchor_provider,
      video_url: run.master_video_url,
      measured_lufs: run.measured_lufs,
      duration_sec: run.duration_sec,
      bytes: run.master_bytes,
      dubs: dubSummary,
    });
  }

  emitBatch(batchId, { stage: "packaging", percent: 92, message: "Generating UPLOAD_SCHEDULE.csv, Ed25519 seal & Channel Drop .zip..." });

  const csvBody = csvRows.join("\n") + "\n";
  const csvFile = `${batchId}_UPLOAD_SCHEDULE.csv`;
  fs.writeFileSync(path.join(mediaDir, csvFile), csvBody, "utf8");

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `${channel_name} (${episodes.length}-Day Channel Drop)`,
    author: "FRAYMUS Channel Batch Autopilot v5.2",
    asset_url: episodes[0]?.video_url || "",
    note: `${episodes.length} episodes (${cadenceCfg.id}) · ${aspect}`,
  });

  const manifest = {
    schema: "FRAYMUS-CHANNEL-BATCH/1",
    id: batchId,
    channel_name,
    cadence: cadenceCfg,
    aspect,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    episodes,
    created_at: new Date().toISOString(),
  };

  zipEntries.push({ name: "UPLOAD_SCHEDULE.csv", data: csvBody });
  zipEntries.push({ name: "CHANNEL_PLAYBOOK.md", data: playbookLines.join("\n") });
  zipEntries.push({ name: "CHANNEL_BATCH_MANIFEST.json", data: JSON.stringify(manifest, null, 2) });

  const zipFile = `${batchId}_channel_drop.zip`;
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(path.join(mediaDir, zipFile), zipBuf);

  const batchRecord = {
    id: batchId,
    channel_name: String(channel_name || "FRAYMUS 8-Bit Science Lab").trim(),
    cadence_id: cadenceCfg.id,
    cadence_name: cadenceCfg.name,
    aspect,
    episode_count: episodes.length,
    episodes,
    csv_url: `/api/media-files/${csvFile}`,
    zip_url: `/api/media-files/${zipFile}`,
    zip_bytes: zipBuf.length,
    fx_id: glyph.fx_id,
    glyph_stamp: glyph.stamped_glyph,
    total_duration_ms: Date.now() - tStart,
    created_at: new Date().toISOString(),
  };

  saveChannelBatch(db, batchRecord);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.channel_batch.completed",
      chain_run_id: "",
      source_system: "video_director",
      severity: "success",
      payload_summary: `Batch-produced ${episodes.length} scheduled episodes for "${batchRecord.channel_name}" + UPLOAD_SCHEDULE.csv + ${(zipBuf.length / 1024).toFixed(1)} KB .zip · GlyphSmith ${glyph.fx_id}.`,
    });
  }

  emitBatch(batchId, { stage: "completed", percent: 100, message: `Completed ${episodes.length}-episode channel drop!` });
  return { batch: batchRecord };
}

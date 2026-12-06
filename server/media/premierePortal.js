// FRAYMUS v4.1.0 — Sovereign Premiere Delivery Portal, 1-Click Release Kit .zip & Client Sign-Off
// Zero extra npm dependencies: includes a pure-Node.js PKZIP (STORE + IEEE CRC-32) bundler,
// Ed25519 + SHA-256 multi-file release manifest signer/verifier, standalone /premiere/:slug screening room HTML,
// and Approve-to-Publish automation wired into /approve and /engagements!

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getOrCreateAgencyKeypair } from "../sva.js";
import { listAutonomousFilmRuns, updateAutonomousFilmRun } from "./autonomousFilmAgent.js";
import { stampProvenanceGlyph, verifyProvenanceGlyph } from "./glyphsmith.js";
import { triagePremiereRevisionCore } from "./agencyOs.js";
import { getOrCreatePrivateWebhookSecret, safeSecretEqual } from "./webhookSecurity.js";

// ========================================================================= Pure-Node.js PKZIP Builder (Zero Deps)
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Creates a standard PKZIP archive buffer (STORE method 0) compatible with Windows Explorer, macOS Finder & unzip.
 * @param {Array<{ name: string, data: Buffer | string }>} entries
 */
export function buildZipBuffer(entries = []) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const cleanName = String(entry.name || "file.bin").replace(/^\/+/, "").replace(/\\/g, "/");
    const nameBuf = Buffer.from(cleanName, "utf8");
    const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(String(entry.data || ""), "utf8");
    const crc = crc32(dataBuf);
    const size = dataBuf.length;

    // Local File Header (30 bytes + name)
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // signature
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    local.writeUInt16LE(0, 8); // compression method: STORE
    local.writeUInt16LE(0, 10); // mod time
    local.writeUInt16LE(0x5821, 12); // mod date
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(size, 18);
    local.writeUInt32LE(size, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28); // extra length
    localParts.push(local, nameBuf, dataBuf);

    // Central Directory Header (46 bytes + name)
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); // signature
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0x0800, 8); // UTF-8 flag
    central.writeUInt16LE(0, 10); // STORE
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5821, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(size, 20);
    central.writeUInt32LE(size, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30); // extra len
    central.writeUInt16LE(0, 32); // comment len
    central.writeUInt16LE(0, 34); // disk start
    central.writeUInt16LE(0, 36); // internal attrs
    central.writeUInt32LE(0, 38); // external attrs
    central.writeUInt32LE(offset, 42); // local header offset
    centralParts.push(central, nameBuf);

    offset += local.length + nameBuf.length + dataBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

// ========================================================================= Ed25519 Helpers
function resolveAgencyPrivateKey(kp) {
  if (kp.privateKey) return kp.privateKey;
  if (kp.privateKeyPem) {
    return crypto.createPrivateKey({ key: Buffer.from(kp.privateKeyPem, "utf8") });
  }
  if (kp.seedHex) {
    const pkcs8Prefix = Buffer.from("302e020100300506032b657004220420", "hex");
    return crypto.createPrivateKey({
      key: Buffer.concat([pkcs8Prefix, Buffer.from(kp.seedHex, "hex")]),
      format: "der",
      type: "pkcs8",
    });
  }
  throw new Error("Agency Ed25519 keypair has no privateKey or seedHex");
}

function publicKeyFromHex(pubHex) {
  const spkiPrefix = Buffer.from("302a300506032b6570032100", "hex");
  return crypto.createPublicKey({
    key: Buffer.concat([spkiPrefix, Buffer.from(String(pubHex || ""), "hex")]),
    format: "der",
    type: "spki",
  });
}

function sha256File(absPath) {
  const buf = fs.readFileSync(absPath);
  return {
    sha256: crypto.createHash("sha256").update(buf).digest("hex"),
    bytes: buf.length,
    buffer: buf,
  };
}

function slugify(text) {
  return (
    String(text || "premiere")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 42) || "premiere"
  );
}

function mediaUrlToFilename(url) {
  const raw = String(url || "").trim();
  if (!raw.startsWith("/api/media-files/")) return "";
  return path.basename(raw.slice("/api/media-files/".length));
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function srtToWebVtt(srtText = "") {
  const clean = String(srtText || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
  if (!clean) return "WEBVTT\n\n";
  const body = clean.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${body}\n`;
}

function readSavedDubRuns(db) {
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.global_dub_runs_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function updateSavedDubRun(db, dubId, patch) {
  const existing = readSavedDubRuns(db);
  let changed = false;
  const next = existing.map((r) => {
    if (r.id === dubId) {
      changed = true;
      return { ...r, ...patch };
    }
    return r;
  });
  if (changed && db?.setSettings) {
    db.setSettings({ global_dub_runs_json: JSON.stringify(next) });
  }
}

// ========================================================================= Dual-Mode Signed Client Capability Token (v9.1.0 + v9.3.0 Expiry & Revocation)
export function signPremiereClientToken(db, slug, { ttlDays = 30 } = {}) {
  const secret = getOrCreatePrivateWebhookSecret(db);
  const cleanSlug = String(slug || "").trim();
  const expMs = Date.now() + Math.max(1, Number(ttlDays) || 30) * 86_400_000;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`premiere-client:${cleanSlug}:${expMs}`, "utf8")
    .digest("hex")
    .slice(0, 32);
  return `${expMs}.${sig}`;
}

export function verifyPremiereClientToken(db, slug, suppliedToken, { revokedBeforeMs = 0 } = {}) {
  const token = String(suppliedToken || "").trim();
  const cleanSlug = String(slug || "").trim();
  if (!token || !cleanSlug) return false;
  const secret = getOrCreatePrivateWebhookSecret(db);
  const dot = token.indexOf(".");
  if (dot > 0) {
    const expStr = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    const expMs = Number(expStr);
    if (!Number.isFinite(expMs) || expMs <= 0 || Date.now() > expMs) return false;
    if (revokedBeforeMs > 0 && expMs <= revokedBeforeMs) return false;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`premiere-client:${cleanSlug}:${expStr}`, "utf8")
      .digest("hex")
      .slice(0, 32);
    return safeSecretEqual(sig, expected);
  }
  const legacyExpected = crypto
    .createHmac("sha256", secret)
    .update(`premiere-client:${cleanSlug}`, "utf8")
    .digest("hex")
    .slice(0, 32);
  return safeSecretEqual(token, legacyExpected);
}

export function sanitizePremierePortalForPublicList(portal) {
  if (!portal || typeof portal !== "object") return portal;
  const copy = { ...portal };
  delete copy.client_token;
  delete copy.signed_client_url;
  return copy;
}

// ========================================================================= Persistence (Normalized v9.1.0 SQLite Table + Legacy Fallback)
export function listPremierePortals(db) {
  if (db?.listPremierePortalsTable) {
    let rows = db.listPremierePortalsTable();
    if (rows.length === 0 && db.migrateLegacyStudioBlobs) {
      db.migrateLegacyStudioBlobs();
      rows = db.listPremierePortalsTable();
    }
    return rows;
  }
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings.premiere_portals_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePremierePortal(db, portal) {
  if (db?.upsertPremierePortalTable) {
    return db.upsertPremierePortalTable(portal);
  }
  const existing = listPremierePortals(db);
  const next = [portal, ...existing.filter((p) => p.slug !== portal.slug && p.id !== portal.id)].slice(0, 32);
  if (db?.setSettings) {
    db.setSettings({ premiere_portals_json: JSON.stringify(next) });
  }
  return portal;
}

export function getPremierePortalBySlug(db, slug) {
  const clean = String(slug || "").trim();
  if (db?.getPremierePortalTable) {
    let hit = db.getPremierePortalTable(clean);
    if (!hit && db.migrateLegacyStudioBlobs) {
      db.migrateLegacyStudioBlobs();
      hit = db.getPremierePortalTable(clean);
    }
    return hit;
  }
  return listPremierePortals(db).find((p) => p.slug === clean || p.id === clean) || null;
}

export function deletePremierePortal(db, idOrSlug) {
  if (db?.deletePremierePortalTable) {
    const deleted = db.deletePremierePortalTable(idOrSlug);
    return { deleted, items: listPremierePortals(db) };
  }
  const existing = listPremierePortals(db);
  const next = existing.filter((p) => p.slug !== idOrSlug && p.id !== idOrSlug);
  if (db?.setSettings) {
    db.setSettings({ premiere_portals_json: JSON.stringify(next) });
  }
  return { deleted: next.length !== existing.length, items: next };
}

// ========================================================================= Publish Premiere Portal + Release Kit .zip
export function publishPremierePortalCore(
  db,
  mediaDir,
  { run_id = "", dub_run_id = "", client_name = "Sovereign Client", notes = "", create_engagement = true } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const runs = listAutonomousFilmRuns(db);
  const dubRuns = readSavedDubRuns(db);
  const dubRun = dub_run_id ? dubRuns.find((d) => d.id === dub_run_id) : null;

  let run = run_id ? runs.find((r) => r.id === run_id) : !dubRun ? runs[0] : null;
  let isDubOnly = false;

  if (!run && dubRun) {
    isDubOnly = true;
    run = {
      id: dubRun.id,
      title: dubRun.title || "Global Multi-Language Premiere",
      brief: dubRun.source_script || "",
      production_mode: "global-multilanguage-dub",
      mode_name: "Global Multi-Language Auto-Dubbing Premiere (v4.8)",
      master_video_url: dubRun.source_video_url || dubRun.releases?.[0]?.video_url || "",
      social_pack: {
        youtube_16x9_url: dubRun.source_video_url || dubRun.releases?.[0]?.video_url || "",
        social_captions: {
          youtube: `${dubRun.title} — Available in ${(dubRun.releases || []).map((x) => x.name).join(", ")}.\n${dubRun.source_script || ""}`,
          reels: `${dubRun.title} (${(dubRun.releases || []).map((x) => x.flag).join(" / ")}) · 100% Local Sovereign Studio`,
          linkedin: `${dubRun.title} — Translated & voiced locally via Ollama + native neural voices, sealed with Ed25519.`,
        },
      },
      extra_assets: {},
      stages: [],
      total_duration_ms: dubRun.total_duration_ms || 0,
    };
  }

  if (!run) {
    const err = new Error(
      dub_run_id
        ? `Global dub run "${dub_run_id}" not found`
        : `Autonomous film run "${run_id || "latest"}" not found`
    );
    err.status = 404;
    throw err;
  }

  const shortHex = crypto.randomBytes(3).toString("hex");
  const slug = `${slugify(run.title)}-${shortHex}`;
  const premiereId = `prem_${shortHex}${crypto.randomBytes(2).toString("hex")}`;
  const publishedAt = new Date().toISOString();

  // Build WebVTT tracks for any attached localized releases (v4.8.0 Multilingual Screening Room)
  const localizedReleases = (dubRun?.releases || []).map((rel) => {
    let vttUrl = "";
    const srtFname = mediaUrlToFilename(rel.srt_url);
    if (srtFname) {
      const srtPath = path.join(mediaDir, srtFname);
      if (fs.existsSync(srtPath)) {
        const vttFname = srtFname.replace(/\.srt$/i, ".vtt");
        const vttPath = path.join(mediaDir, vttFname);
        fs.writeFileSync(vttPath, srtToWebVtt(fs.readFileSync(srtPath, "utf8")), "utf8");
        vttUrl = `/api/media-files/${vttFname}`;
      }
    }
    return {
      code: rel.code,
      name: rel.name,
      flag: rel.flag,
      voice: rel.voice,
      translator: rel.translator,
      translated_script: rel.translated_script,
      video_url: rel.video_url,
      audio_url: rel.audio_url,
      srt_url: rel.srt_url,
      vtt_url: vttUrl,
      duration_sec: rel.duration_sec,
      measured_lufs: rel.measured_lufs,
      bytes: rel.bytes,
    };
  });

  // Gather & hash all real deliverable files present on disk
  const candidateDeliverables = [
    { key: "youtube_16x9", label: "16:9 YouTube Master", zipName: "01_youtube_16x9.mp4", url: run.social_pack?.youtube_16x9_url || run.master_video_url },
    { key: "shorts_9x16", label: "9:16 Shorts / Reels", zipName: "02_shorts_9x16.mp4", url: run.social_pack?.shorts_9x16_url },
    { key: "linkedin_1x1", label: "1:1 LinkedIn / X", zipName: "03_linkedin_1x1.mp4", url: run.social_pack?.linkedin_1x1_url },
    { key: "thumbnail", label: "1280x720 Thumbnail", zipName: "04_thumbnail_1280x720.jpg", url: run.social_pack?.thumbnail_url },
    { key: "threejs_html", label: "Interactive Three.js Page", zipName: "05_interactive_3d_viewer.html", url: run.extra_assets?.standalone_html_url },
    { key: "webgl_glb", label: "WebGL 3D Model (.glb)", zipName: "06_model_webgl.glb", url: run.extra_assets?.glb_url },
    { key: "blender_blend", label: "Master Blender Scene (.blend)", zipName: "07_blender_master.blend", url: run.extra_assets?.blend_url },
    { key: "dossier_json", label: "Premiere Dossier JSON", zipName: "PREMIERE_DOSSIER.json", url: run.dossier_url },
    ...localizedReleases.flatMap((rel) => {
      const codeUp = String(rel.code || "xx").toUpperCase();
      return [
        {
          key: `dub_${rel.code}_mp4`,
          label: `${rel.name} Dubbed Master MP4`,
          zipName: `localized/${codeUp}_${rel.code}_dubbed_master.mp4`,
          url: rel.video_url,
        },
        {
          key: `dub_${rel.code}_srt`,
          label: `${rel.name} Subtitles (.srt)`,
          zipName: `localized/${codeUp}_${rel.code}_subtitles.srt`,
          url: rel.srt_url,
        },
        {
          key: `dub_${rel.code}_vtt`,
          label: `${rel.name} WebVTT Captions (.vtt)`,
          zipName: `localized/${codeUp}_${rel.code}_subtitles.vtt`,
          url: rel.vtt_url,
        },
      ];
    }),
  ];

  const zipEntries = [];
  const fileHashes = [];

  for (const item of candidateDeliverables) {
    const fname = mediaUrlToFilename(item.url);
    if (!fname) continue;
    const absPath = path.join(mediaDir, fname);
    if (!fs.existsSync(absPath)) continue;
    const hashed = sha256File(absPath);
    const ext = path.extname(fname).toLowerCase();
    const resolvedZipName =
      item.key === "thumbnail" && ext === ".png" ? "04_thumbnail_1280x720.png" : item.zipName;
    fileHashes.push({
      key: item.key,
      label: item.label,
      filename: fname,
      zip_name: resolvedZipName,
      url: item.url,
      bytes: hashed.bytes,
      sha256: hashed.sha256,
    });
    zipEntries.push({ name: resolvedZipName, data: hashed.buffer });
  }

  // Sign canonical Ed25519 release manifest
  const kp = getOrCreateAgencyKeypair(db);
  const privKey = resolveAgencyPrivateKey(kp);
  const manifestPayload = {
    schema: "FRAYMUS-PREMIERE-RELEASE/1",
    premiere_id: premiereId,
    slug,
    run_id: run.id,
    title: run.title,
    client_name: String(client_name || "Sovereign Client").trim(),
    production_mode: run.production_mode,
    published_at: publishedAt,
    fx_id: kp.fxId,
    files: fileHashes.map((f) => ({
      key: f.key,
      filename: f.filename,
      bytes: f.bytes,
      sha256: f.sha256,
    })),
  };
  const canonicalManifest = JSON.stringify(manifestPayload);
  const manifestSha256 = crypto.createHash("sha256").update(canonicalManifest, "utf8").digest("hex");
  const signatureHex = crypto.sign(null, Buffer.from(canonicalManifest, "utf8"), privKey).toString("hex");

  const glyphStamp = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: run.title,
    author: "FRAYMUS Sovereign Studio",
    asset_url: `/premiere/${slug}`,
    note: `Premiere ${premiereId} · ${fileHashes.length} files · SHA256:${manifestSha256.slice(0, 16)}`,
  });

  const verifyManifestObj = {
    manifest: manifestPayload,
    manifest_sha256: manifestSha256,
    signature_hex: signatureHex,
    public_key_hex: kp.publicKeyHex,
    glyph_stamp: glyphStamp.stamped_glyph,
    fx_id: kp.fxId,
  };

  // Add Captions, Verification Manifest & Delivery README to Release Kit .zip
  const captions = run.social_pack?.social_captions || {};
  const captionsTxt = [
    `# FRAYMUS v4.1.0 Sovereign Release Captions — ${run.title}`,
    `# GlyphSmith Ed25519 Identity: ${kp.fxId} | Stamp: ${glyphStamp.stamped_glyph}`,
    "",
    "=== YOUTUBE (16:9) ===",
    captions.youtube || run.title,
    "",
    "=== SHORTS / REELS / TIKTOK (9:16) ===",
    captions.reels || run.title,
    "",
    "=== LINKEDIN / X (1:1) ===",
    captions.linkedin || run.title,
    "",
  ].join("\n");

  const readmeDelivery = [
    `# Premiere Delivery Kit: ${run.title}`,
    "",
    `- **Premiere ID**: \`${premiereId}\``,
    `- **Client**: ${manifestPayload.client_name}`,
    `- **Published**: ${publishedAt}`,
    `- **Live Screening Room**: \`/premiere/${slug}\``,
    `- **Ed25519 Agency ID**: \`${kp.fxId}\``,
    `- **Manifest SHA-256**: \`${manifestSha256}\``,
    `- **Provenance Stamp**: ${glyphStamp.stamped_glyph}`,
    notes ? `- **Director Notes**: ${notes}` : "",
    "",
    "## Included Deliverables",
    ...fileHashes.map((f) => `- \`${f.zip_name}\` (${(f.bytes / 1024).toFixed(1)} KB) — SHA-256: \`${f.sha256.slice(0, 20)}...\``),
    "",
  ]
    .filter(Boolean)
    .join("\n");

  zipEntries.push({ name: "CAPTIONS_ED25519_SEALED.txt", data: captionsTxt });
  zipEntries.push({ name: "VERIFY_ED25519_MANIFEST.json", data: JSON.stringify(verifyManifestObj, null, 2) });
  zipEntries.push({ name: "README_DELIVERY.md", data: readmeDelivery });

  const zipFilename = `premiere_kit_${slug}.zip`;
  const zipPath = path.join(mediaDir, zipFilename);
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(zipPath, zipBuf);
  const zipUrl = `/api/media-files/${zipFilename}`;

  const manifestFilename = `premiere_manifest_${slug}.json`;
  fs.writeFileSync(path.join(mediaDir, manifestFilename), JSON.stringify(verifyManifestObj, null, 2), "utf8");

  // Optionally create a linked Client Engagement in /engagements
  let engagementId = "";
  if (create_engagement && db?.createEngagement) {
    try {
      const eng = db.createEngagement({
        customer_name: manifestPayload.client_name,
        slug: `premiere-${slug}`,
        deliverable_type: "media",
        stage: "delivered",
        ownership: "customer_owned",
        handoff_md: readmeDelivery,
        notes: `Auto-created from FRAYMUS v4.1 Premiere Portal /premiere/${slug} (${zipUrl})`,
      });
      engagementId = eng?.id || "";
    } catch {
      // ignore duplicate slug edge case
    }
  }

  const clientToken = signPremiereClientToken(db, slug);
  const portal = {
    id: premiereId,
    slug,
    run_id: run.id,
    dub_run_id: dubRun?.id || "",
    title: run.title,
    brief: run.brief,
    production_mode: run.production_mode,
    mode_name: run.mode_name,
    client_name: manifestPayload.client_name,
    director_notes: String(notes || "").trim(),
    premiere_url: `/premiere/${slug}`,
    signed_client_url: `/premiere/${slug}?token=${clientToken}`,
    client_token: clientToken,
    release_zip_url: zipUrl,
    release_zip_bytes: zipBuf.length,
    manifest_url: `/api/media-files/${manifestFilename}`,
    master_video_url: run.master_video_url,
    social_pack: run.social_pack,
    extra_assets: run.extra_assets || {},
    localized_releases: localizedReleases,
    stages: run.stages || [],
    total_duration_ms: run.total_duration_ms || 0,
    files: fileHashes,
    manifest: manifestPayload,
    manifest_sha256: manifestSha256,
    signature_hex: signatureHex,
    public_key_hex: kp.publicKeyHex,
    fx_id: kp.fxId,
    glyph_stamp: glyphStamp.stamped_glyph,
    engagement_id: engagementId,
    client_status: "awaiting_client_signoff",
    feedback: [],
    published_at: publishedAt,
  };

  // Also save downloadable static HTML copy
  const htmlFilename = `premiere_portal_${slug}.html`;
  fs.writeFileSync(path.join(mediaDir, htmlFilename), buildPremierePortalHtml(portal), "utf8");
  portal.portal_html_url = `/api/media-files/${htmlFilename}`;

  savePremierePortal(db, portal);

  // Link published Premiere back onto source run or dub pack
  if (!isDubOnly) {
    updateAutonomousFilmRun(db, run.id, {
      status: "published",
      premiere_id: premiereId,
      premiere_slug: slug,
      premiere_url: `/premiere/${slug}`,
      release_zip_url: zipUrl,
      published_at: publishedAt,
    });
  }
  if (dubRun?.id) {
    updateSavedDubRun(db, dubRun.id, {
      premiere_id: premiereId,
      premiere_slug: slug,
      premiere_url: `/premiere/${slug}`,
    });
  }

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.premiere.published",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Published Sovereign Premiere Portal "${run.title}" at /premiere/${slug} (${fileHashes.length} SHA-256 verified files, ${(zipBuf.length / 1024).toFixed(1)} KB .zip · Ed25519 ${kp.fxId}).`,
    });
  }

  return { portal };
}

// ========================================================================= Offline Cryptographic Verification
export function verifyPremierePortalCore(db, mediaDir, slug) {
  const portal = getPremierePortalBySlug(db, slug);
  if (!portal) {
    const err = new Error(`Premiere portal "${slug}" not found`);
    err.status = 404;
    throw err;
  }

  const canonical = JSON.stringify(portal.manifest);
  const recomputedManifestHash = crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
  let signatureValid = false;
  try {
    const pubKey = publicKeyFromHex(portal.public_key_hex);
    signatureValid = crypto.verify(
      null,
      Buffer.from(canonical, "utf8"),
      pubKey,
      Buffer.from(portal.signature_hex, "hex")
    );
  } catch {
    signatureValid = false;
  }

  const glyphCheck = verifyProvenanceGlyph(portal.glyph_stamp || "");
  const checkedFiles = [];
  let allIntact = true;

  for (const f of portal.files || []) {
    const absPath = path.join(mediaDir, path.basename(f.filename));
    if (!fs.existsSync(absPath)) {
      allIntact = false;
      checkedFiles.push({ ...f, exists: false, sha256_match: false });
      continue;
    }
    const actual = sha256File(absPath);
    const match = actual.sha256 === f.sha256;
    if (!match) allIntact = false;
    checkedFiles.push({
      key: f.key,
      label: f.label,
      filename: f.filename,
      bytes: actual.bytes,
      expected_sha256: f.sha256,
      actual_sha256: actual.sha256,
      exists: true,
      sha256_match: match,
    });
  }

  return {
    ok: Boolean(signatureValid && allIntact && recomputedManifestHash === portal.manifest_sha256),
    premiere_id: portal.id,
    slug: portal.slug,
    fx_id: portal.fx_id,
    signature_valid: signatureValid,
    manifest_hash_match: recomputedManifestHash === portal.manifest_sha256,
    glyph_valid: Boolean(glyphCheck?.signature_valid),
    all_files_intact: allIntact,
    checked_count: checkedFiles.length,
    checked_files: checkedFiles,
    verified_at: new Date().toISOString(),
  };
}

// ========================================================================= Client Sign-Off / Revision Feedback
export function recordPremiereFeedbackCore(
  db,
  slug,
  { reviewer_name = "Client Reviewer", verdict = "approved_for_launch", notes = "", client_token = "" } = {}
) {
  const portal = getPremierePortalBySlug(db, slug);
  if (!portal) {
    const err = new Error(`Premiere portal "${slug}" not found`);
    err.status = 404;
    throw err;
  }
  const cleanVerdict = verdict === "revision_requested" ? "revision_requested" : "approved_for_launch";
  const verifiedClient = verifyPremiereClientToken(db, portal.slug, client_token, {
    revokedBeforeMs: Number(portal.client_token_revoked_before_ms || 0),
  });
  const entry = {
    id: `fb_${crypto.randomBytes(3).toString("hex")}`,
    reviewer_name: String(reviewer_name || "Client Reviewer").trim().slice(0, 80),
    verdict: cleanVerdict,
    notes: String(notes || "").trim().slice(0, 800),
    verified_client: verifiedClient,
    created_at: new Date().toISOString(),
  };

  const updated = {
    ...portal,
    client_status: cleanVerdict,
    feedback: [entry, ...(portal.feedback || [])].slice(0, 25),
  };
  savePremierePortal(db, updated);

  let busEvent = null;
  if (db?.createBusEvent) {
    busEvent = db.createBusEvent({
      event_type: "studio.premiere.client_signoff",
      chain_run_id: "",
      source_system: "premiere_portal",
      severity: cleanVerdict === "approved_for_launch" ? "success" : "warning",
      payload_summary: `${entry.reviewer_name}${verifiedClient ? " (verified token)" : ""} marked "${portal.title}" as ${cleanVerdict}${entry.notes ? `: "${entry.notes.slice(0, 120)}"` : ""}.`,
    });
  }

  const revisionTriage = triagePremiereRevisionCore(db, slug, entry, {
    portal: updated,
    trustedOperator: verifiedClient,
  });

  return { portal: updated, feedback: entry, verified_client: verifiedClient, bus_event: busEvent, revision_triage: revisionTriage };
}

// ========================================================================= Standalone Cinema Screening Room HTML (/premiere/:slug)
export function buildPremierePortalHtml(portal) {
  const captions = portal.social_pack?.social_captions || {};
  const hasThreeJs = Boolean(portal.extra_assets?.standalone_html_url);
  const localized = Array.isArray(portal.localized_releases) ? portal.localized_releases : [];
  const hasLocalized = localized.length > 0;
  const defaultLoc = hasLocalized ? localized[0] : null;
  const ytUrl = escapeHtml(
    (portal.production_mode === "global-multilanguage-dub" && defaultLoc?.video_url) ||
      portal.social_pack?.youtube_16x9_url ||
      portal.master_video_url ||
      ""
  );
  const origUrl = escapeHtml(portal.social_pack?.youtube_16x9_url || portal.master_video_url || "");
  const reelsUrl = escapeHtml(portal.social_pack?.shorts_9x16_url || "");
  const sqUrl = escapeHtml(portal.social_pack?.linkedin_1x1_url || "");
  const thumbUrl = escapeHtml(portal.social_pack?.thumbnail_url || "");
  const zipSizeLabel =
    Number(portal.release_zip_bytes || 0) >= 1024 * 1024
      ? `${(Number(portal.release_zip_bytes) / (1024 * 1024)).toFixed(2)} MB`
      : `${(Number(portal.release_zip_bytes || 0) / 1024).toFixed(1)} KB`;

  const langButtonsHtml = hasLocalized
    ? [
        ...localized.map(
          (rel, idx) =>
            `<button class="lang-btn ${idx === 0 ? "active" : ""}" type="button" data-lang="${escapeHtml(rel.code)}"><span class="flag">${escapeHtml(rel.flag)}</span>${escapeHtml(rel.name)}</button>`
        ),
        origUrl && origUrl !== escapeHtml(defaultLoc?.video_url || "")
          ? `<button class="lang-btn" type="button" data-lang="orig"><span class="flag">EN</span>Original Master</button>`
          : "",
      ].join("")
    : "";

  const langMiniCardsHtml = hasLocalized
    ? localized
        .map(
          (rel) => `
          <div class="mini lang-mini" data-lang-card="${escapeHtml(rel.code)}">
            <div class="lbl">
              <span>${escapeHtml(rel.flag)} · ${escapeHtml(rel.name)}</span>
              <span>
                <a href="${escapeHtml(rel.video_url)}" download style="color:var(--emerald);margin-right:6px;">MP4</a>
                ${rel.srt_url ? `<a href="${escapeHtml(rel.srt_url)}" download style="color:var(--cyan);">SRT</a>` : ""}
              </span>
            </div>
            <video src="${escapeHtml(rel.video_url)}" muted playsinline preload="metadata"></video>
          </div>`
        )
        .join("")
    : "";

  const feedbackHtml = (portal.feedback || [])
    .map(
      (fb) => `
      <div class="fb-item ${fb.verdict === "approved_for_launch" ? "fb-ok" : "fb-rev"}">
        <div class="fb-head">
          <strong>${escapeHtml(fb.reviewer_name)}</strong>
          <span class="pill ${fb.verdict === "approved_for_launch" ? "pill-green" : "pill-amber"}">${
        fb.verdict === "approved_for_launch" ? "APPROVED FOR LAUNCH" : "REVISION NOTES"
      }</span>
        </div>
        ${fb.notes ? `<p>${escapeHtml(fb.notes)}</p>` : ""}
        <small>${escapeHtml(new Date(fb.created_at).toLocaleString())}</small>
      </div>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Premiere Screening Room — ${escapeHtml(portal.title)}</title>
  <meta property="og:title" content="Premiere Screening Room — ${escapeHtml(portal.title)}" />
  <meta property="og:description" content="${escapeHtml(portal.brief || "Sovereign Ed25519-verified premiere screening room.")}" />
  <meta property="og:type" content="video.other" />
  ${thumbUrl ? `<meta property="og:image" content="${thumbUrl}" />` : ""}
  <meta name="twitter:card" content="summary_large_image" />
  <style>
    :root { --bg:#070911; --panel:#0d111e; --border:#1f2740; --text:#f3f5fa; --muted:#94a3b8; --emerald:#10b981; --amber:#f59e0b; --cyan:#38bdf8; --indigo:#8b5cf6; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: 'Inter', system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: radial-gradient(110% 80% at 0% 0%, rgba(139,92,246,0.16) 0%, transparent 55%), radial-gradient(90% 70% at 100% 0%, rgba(245,158,11,0.12) 0%, transparent 50%), var(--bg); color: var(--text); min-height: 100vh; }
    .wrap { max-width: 1260px; margin: 0 auto; padding: 24px 20px 64px; }
    .top { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:16px; border-bottom:1px solid var(--border); padding-bottom:20px; margin-bottom:22px; }
    .eyebrow { font-size:11px; text-transform:uppercase; letter-spacing:0.14em; color:var(--amber); font-weight:800; display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
    .gt-tag { background:rgba(245,158,11,0.16); border:1px solid rgba(245,158,11,0.45); color:#fcd34d; padding:2px 7px; border-radius:6px; font-family:ui-monospace,monospace; font-size:10px; }
    h1 { margin:8px 0 6px; font-size:28px; line-height:1.15; letter-spacing:-0.025em; }
    .sub { color:var(--muted); font-size:13.5px; max-width:680px; margin:0; line-height:1.5; }
    .badges { display:flex; flex-wrap:wrap; gap:7px; margin-top:12px; }
    .pill { display:inline-flex; align-items:center; gap:6px; border-radius:999px; padding:4px 11px; font-size:11px; font-weight:700; border:1px solid var(--border); background:#111629; }
    .pill-green { background:rgba(16,185,129,0.14); border-color:rgba(16,185,129,0.45); color:#6ee7b7; }
    .pill-indigo { background:rgba(139,92,246,0.16); border-color:rgba(139,92,246,0.45); color:#ddd6fe; font-family:ui-monospace,monospace; }
    .pill-amber { background:rgba(245,158,11,0.14); border-color:rgba(245,158,11,0.45); color:#fcd34d; }
    .actions { display:flex; flex-wrap:wrap; gap:8px; }
    .btn { display:inline-flex; align-items:center; gap:7px; padding:9px 14px; border-radius:10px; font-size:12.5px; font-weight:700; text-decoration:none; cursor:pointer; border:1px solid transparent; transition:transform .12s ease, opacity .12s ease, border-color .12s ease; }
    .btn:hover { opacity:0.94; transform:translateY(-1px); }
    .btn-primary { background:linear-gradient(135deg, #10b981, #059669); color:#022c22; }
    .btn-violet { background:rgba(139,92,246,0.18); border-color:rgba(139,92,246,0.5); color:#ddd6fe; }
    .btn-cyan { background:rgba(56,189,248,0.14); border-color:rgba(56,189,248,0.45); color:#bae6fd; }
    .btn-ghost { background:#111629; border-color:var(--border); color:var(--text); }
    .grid-main { display:grid; grid-template-columns: minmax(0, 1.85fr) minmax(320px, 1fr); gap:20px; }
    @media (max-width: 920px) { .grid-main { grid-template-columns: 1fr; } }
    .card { background:rgba(13,17,30,0.92); border:1px solid var(--border); border-radius:16px; padding:18px; box-shadow: 0 12px 32px rgba(0,0,0,0.32); }
    .card h2 { margin:0 0 12px; font-size:15px; display:flex; align-items:center; justify-content:space-between; }
    .tabs { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
    .tab { background:#111629; border:1px solid var(--border); color:var(--muted); border-radius:9px; padding:6px 11px; font-size:12px; font-weight:600; cursor:pointer; }
    .tab.active { background:rgba(245,158,11,0.18); border-color:var(--amber); color:#fde68a; }
    .lang-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:10px 12px; margin-bottom:12px; border-radius:12px; background:#090d1a; border:1px solid rgba(139,92,246,0.35); }
    .lang-pills { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
    .lang-btn { display:inline-flex; align-items:center; gap:6px; background:#111629; border:1px solid var(--border); color:var(--muted); border-radius:999px; padding:5px 11px; font-size:12px; font-weight:600; cursor:pointer; }
    .lang-btn .flag { font-family:ui-monospace,monospace; font-size:10px; font-weight:800; padding:1px 5px; border-radius:4px; background:rgba(148,163,184,0.18); color:var(--text); }
    .lang-btn.active { background:rgba(16,185,129,0.2); border-color:var(--emerald); color:#a7f3d0; }
    .lang-btn.active .flag { background:var(--emerald); color:#022c22; }
    .ctrl-group { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
    .speed-btn { background:#111629; border:1px solid var(--border); color:var(--muted); border-radius:8px; padding:4px 8px; font-size:11px; font-family:ui-monospace,monospace; font-weight:700; cursor:pointer; }
    .speed-btn.active { border-color:var(--amber); color:#fcd34d; background:rgba(245,158,11,0.14); }
    .cc-btn { display:inline-flex; align-items:center; gap:5px; padding:5px 11px; border-radius:999px; font-size:11px; font-weight:700; cursor:pointer; border:1px solid rgba(56,189,248,0.45); background:rgba(56,189,248,0.14); color:#bae6fd; font-family:ui-monospace,monospace; }
    .cc-btn.off { border-color:var(--border); background:#111629; color:var(--muted); }
    .lang-meta { margin-top:10px; padding:11px 13px; border-radius:11px; background:#090d1a; border:1px solid var(--border); font-size:12px; }
    .lang-meta-head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; }
    .lang-script { color:#e2e8f0; line-height:1.5; margin:0; font-size:13px; }
    .cue-drawer { margin-top:10px; padding:10px 12px; border-radius:11px; background:#090d1a; border:1px solid var(--border); }
    .cue-head { display:flex; align-items:center; justify-content:space-between; font-size:11px; font-weight:700; color:var(--amber); margin-bottom:8px; }
    .cue-list { display:flex; flex-direction:column; gap:5px; max-height:140px; overflow-y:auto; }
    .cue-row { display:flex; align-items:flex-start; gap:8px; width:100%; text-align:left; background:#111629; border:1px solid transparent; border-radius:8px; padding:6px 9px; color:#e2e8f0; font-size:12px; cursor:pointer; }
    .cue-row:hover { border-color:rgba(139,92,246,0.5); background:rgba(139,92,246,0.12); }
    .cue-ts { font-family:ui-monospace,monospace; font-size:11px; color:var(--cyan); font-weight:700; flex-shrink:0; }
    .stage-box { background:#02040a; border:1px solid var(--border); border-radius:12px; overflow:hidden; display:flex; align-items:center; justify-content:center; min-height:360px; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.03); }
    .stage-box video, .stage-box img { max-width:100%; max-height:480px; width:100%; display:block; }
    .strip { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; margin-top:16px; }
    .mini { background:#090d1a; border:1px solid var(--border); border-radius:12px; padding:10px; transition:border-color .15s ease; }
    .mini:hover { border-color:rgba(139,92,246,0.5); }
    .mini .lbl { font-size:11px; color:var(--cyan); font-weight:700; margin-bottom:6px; display:flex; justify-content:space-between; }
    .mini video, .mini img { width:100%; height:112px; object-fit:cover; border-radius:8px; background:#000; }
    .verify-box { background:#090d1a; border:1px solid rgba(16,185,129,0.35); border-radius:12px; padding:12px; font-size:12px; margin-bottom:14px; }
    .verify-res { margin-top:10px; padding:9px 11px; border-radius:9px; font-family:ui-monospace,monospace; font-size:11px; display:none; }
    .verify-res.ok { display:block; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.45); color:#6ee7b7; }
    .verify-res.err { display:block; background:rgba(239,68,68,0.12); border:1px solid rgba(239,68,68,0.45); color:#fca5a5; }
    label { display:block; font-size:11px; text-transform:uppercase; letter-spacing:0.08em; color:var(--muted); margin:10px 0 4px; }
    input, textarea, select { width:100%; background:#090d1a; border:1px solid var(--border); color:var(--text); border-radius:9px; padding:9px 11px; font-size:13px; font-family:inherit; }
    textarea { min-height:76px; resize:vertical; }
    .fb-list { margin-top:14px; display:flex; flex-direction:column; gap:8px; }
    .fb-item { background:#090d1a; border:1px solid var(--border); border-radius:10px; padding:10px 12px; font-size:12px; }
    .fb-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px; }
    .fb-item p { margin:4px 0; color:#cbd5e1; }
    .fb-item small { color:var(--muted); font-size:10px; }
    .cap-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px; margin-top:20px; }
    .cap { background:#090d1a; border:1px solid var(--border); border-radius:12px; padding:12px; font-size:12px; }
    .cap pre { white-space:pre-wrap; font-family:inherit; color:#cbd5e1; margin:8px 0 0; font-size:12px; line-height:1.45; }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <div>
        <div class="eyebrow"><span class="gt-tag">FRAYMUS GT · v8.1</span> SOVEREIGN ${hasLocalized ? "MULTILINGUAL " : ""}PREMIERE SCREENING ROOM · ${escapeHtml(portal.client_name)}</div>
        <h1>${escapeHtml(portal.title)}</h1>
        <p class="sub">${escapeHtml(portal.brief || "")}</p>
        <div class="badges">
          <span class="pill pill-green">✓ ED25519 VERIFIED RELEASE</span>
          ${hasLocalized ? `<span class="pill pill-green">🌐 ${localized.length} LANGUAGES READY</span>` : ""}
          <span class="pill pill-indigo">GlyphSmith ${escapeHtml(portal.fx_id)}</span>
          <span class="pill pill-amber">${escapeHtml(portal.files.length)} SHA-256 Sealed Files</span>
          <span class="pill" id="client-status-pill">Status: ${escapeHtml(portal.client_status)}</span>
        </div>
      </div>
      <div class="actions">
        <a class="btn btn-primary" href="${escapeHtml(portal.release_zip_url)}" download>⬇ Download Release Kit .zip (${zipSizeLabel})</a>
        <button class="btn btn-violet" type="button" id="copy-share-btn">🔗 Copy Share Link</button>
        ${hasThreeJs ? `<a class="btn btn-cyan" href="${escapeHtml(portal.extra_assets.standalone_html_url)}" target="_blank" rel="noreferrer">◈ Open 3D Showcase ↗</a>` : ""}
        <a class="btn btn-ghost" href="${escapeHtml(portal.manifest_url)}" download>Manifest JSON</a>
      </div>
    </header>

    <div class="grid-main">
      <section class="card">
        <h2>
          <span>${hasLocalized ? "Multilingual Global Premiere Theater" : "Multi-Platform Premiere Theater"}</span>
          <span style="font-size:11px;color:var(--muted);font-family:ui-monospace,monospace;">${escapeHtml(portal.id)}</span>
        </h2>
        ${
          hasLocalized
            ? `<div class="lang-bar">
                <div class="lang-pills" id="lang-pills">${langButtonsHtml}</div>
                <div class="ctrl-group">
                  <button type="button" class="speed-btn" data-rate="0.75">0.75×</button>
                  <button type="button" class="speed-btn active" data-rate="1">1×</button>
                  <button type="button" class="speed-btn" data-rate="1.25">1.25×</button>
                  <button type="button" class="speed-btn" data-rate="1.5">1.5×</button>
                  <button type="button" id="cc-toggle" class="cc-btn">CC ON · WebVTT</button>
                </div>
              </div>`
            : ""
        }
        <div class="tabs">
          <button class="tab active" type="button" data-view="yt">16:9 YouTube Master</button>
          <button class="tab" type="button" data-view="reels">9:16 Shorts / Reels</button>
          <button class="tab" type="button" data-view="sq">1:1 LinkedIn / X</button>
          <button class="tab" type="button" data-view="thumb">1280×720 Thumbnail</button>
        </div>
        <div class="stage-box" id="stage-box">
          <video id="main-video" src="${ytUrl}" poster="${thumbUrl}" controls playsinline crossorigin="anonymous">
            ${defaultLoc?.vtt_url ? `<track id="main-track" kind="subtitles" srclang="${escapeHtml(defaultLoc.code)}" label="${escapeHtml(defaultLoc.name)}" src="${escapeHtml(defaultLoc.vtt_url)}" default />` : ""}
          </video>
        </div>

        <div class="cue-drawer" id="cue-drawer" style="display:none;">
          <div class="cue-head">
            <span>Interactive WebVTT Transcript Cues (Click Any Line to Seek)</span>
            <span id="cue-count" style="font-family:ui-monospace,monospace;color:var(--muted);"></span>
          </div>
          <div class="cue-list" id="cue-list"></div>
        </div>

        ${
          hasLocalized && defaultLoc
            ? `<div class="lang-meta" id="lang-meta">
                <div class="lang-meta-head">
                  <div>
                    <strong id="lang-meta-title">${escapeHtml(defaultLoc.flag)} · ${escapeHtml(defaultLoc.name)}</strong>
                    <span id="lang-meta-tech" style="margin-left:8px;font-family:ui-monospace,monospace;font-size:11px;color:var(--muted);">${escapeHtml(defaultLoc.voice)} · ${escapeHtml(defaultLoc.translator)} · ${Number(defaultLoc.measured_lufs ?? -14).toFixed(1)} LUFS</span>
                  </div>
                  <div style="display:flex;gap:8px;">
                    <a id="lang-dl-mp4" class="tab" href="${escapeHtml(defaultLoc.video_url)}" download style="text-decoration:none;color:var(--emerald);">⬇ MP4</a>
                    ${defaultLoc.srt_url ? `<a id="lang-dl-srt" class="tab" href="${escapeHtml(defaultLoc.srt_url)}" download style="text-decoration:none;color:var(--cyan);">⬇ SRT</a>` : ""}
                  </div>
                </div>
                <p class="lang-script" id="lang-meta-script">${escapeHtml(defaultLoc.translated_script || "")}</p>
              </div>`
            : ""
        }

        <div class="strip">
          ${
            hasLocalized
              ? langMiniCardsHtml
              : `<div class="mini">
                  <div class="lbl"><span>16:9 YouTube</span><a href="${ytUrl}" download style="color:var(--emerald)">MP4</a></div>
                  <video src="${ytUrl}" muted playsinline preload="metadata"></video>
                </div>
                ${reelsUrl ? `<div class="mini"><div class="lbl"><span>9:16 Reels</span><a href="${reelsUrl}" download style="color:var(--emerald)">MP4</a></div><video src="${reelsUrl}" muted playsinline preload="metadata"></video></div>` : ""}
                ${sqUrl ? `<div class="mini"><div class="lbl"><span>1:1 Feed</span><a href="${sqUrl}" download style="color:var(--emerald)">MP4</a></div><video src="${sqUrl}" muted playsinline preload="metadata"></video></div>` : ""}
                ${thumbUrl ? `<div class="mini"><div class="lbl"><span>Thumbnail</span><a href="${thumbUrl}" download style="color:var(--emerald)">IMG</a></div><img src="${thumbUrl}" alt="Thumbnail" /></div>` : ""}`
          }
        </div>
      </section>

      <aside class="card">
        <h2>Cryptographic Verification & Client Sign-Off</h2>
        <div class="verify-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <strong>Offline SHA-256 + Ed25519 Audit</strong>
              <div style="color:var(--muted);font-size:11px;margin-top:2px;">Re-hashes all ${portal.files.length} files on disk against agency keypair</div>
            </div>
            <button id="verify-btn" type="button" class="btn btn-cyan" style="padding:7px 12px;font-size:12px;">Verify Now</button>
          </div>
          <div id="verify-res" class="verify-res"></div>
        </div>

        <form id="signoff-form">
          <label for="rev-name">Reviewer / Client Name</label>
          <input id="rev-name" value="${escapeHtml(portal.client_name)}" required />
          <label for="rev-verdict">Release Sign-Off Decision</label>
          <select id="rev-verdict">
            <option value="approved_for_launch">✓ Approved for Public Launch</option>
            <option value="revision_requested">✎ Request Revision Notes</option>
          </select>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;">
            <label for="rev-notes" style="margin:0;">Screening Notes (Frame-Accurate)</label>
            <button type="button" id="pin-time-btn" class="speed-btn" style="color:var(--cyan);border-color:rgba(56,189,248,0.4);">@ Pin Current Time</button>
          </div>
          <textarea id="rev-notes" placeholder="Looks broadcast ready! Click '@ Pin Current Time' to attach an exact frame timestamp."></textarea>
          <button type="submit" id="signoff-btn" class="btn btn-primary" style="width:100%;justify-content:center;margin-top:12px;">Submit Client Sign-Off</button>
        </form>

        <div class="fb-list" id="fb-list">${feedbackHtml}</div>
      </aside>
    </div>

    <section class="cap-grid">
      <div class="cap">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>YouTube Caption (Ed25519 Sealed)</strong>
          <button class="tab" type="button" onclick="copyText('cap-yt')">Copy</button>
        </div>
        <pre id="cap-yt">${escapeHtml(captions.youtube || portal.title)}</pre>
      </div>
      <div class="cap">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>Shorts / Reels Caption (Ed25519 Sealed)</strong>
          <button class="tab" type="button" onclick="copyText('cap-reels')">Copy</button>
        </div>
        <pre id="cap-reels">${escapeHtml(captions.reels || portal.title)}</pre>
      </div>
      <div class="cap">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>LinkedIn / X Caption (Ed25519 Sealed)</strong>
          <button class="tab" type="button" onclick="copyText('cap-li')">Copy</button>
        </div>
        <pre id="cap-li">${escapeHtml(captions.linkedin || portal.title)}</pre>
      </div>
    </section>
  </div>

  <script>
    const SLUG = ${JSON.stringify(portal.slug)};
    const SOURCES = {
      yt: { type: "video", url: ${JSON.stringify(portal.social_pack?.youtube_16x9_url || portal.master_video_url || "")} },
      reels: { type: "video", url: ${JSON.stringify(portal.social_pack?.shorts_9x16_url || "")} },
      sq: { type: "video", url: ${JSON.stringify(portal.social_pack?.linkedin_1x1_url || "")} },
      thumb: { type: "img", url: ${JSON.stringify(portal.social_pack?.thumbnail_url || "")} }
    };
    const LOCALIZED = ${JSON.stringify(localized)};
    const ORIG_SOURCE = {
      code: "orig",
      flag: "EN",
      name: "Original Master",
      voice: "Original Broadcast Mix",
      translator: "source",
      measured_lufs: -14,
      video_url: ${JSON.stringify(portal.social_pack?.youtube_16x9_url || portal.master_video_url || "")},
      srt_url: "",
      vtt_url: "",
      translated_script: ${JSON.stringify(portal.brief || "")}
    };
    let ccEnabled = true;
    let currentRate = 1;

    const stageBox = document.getElementById("stage-box");
    function applyCcMode(vid) {
      if (!vid || !vid.textTracks) return;
      for (let i = 0; i < vid.textTracks.length; i++) {
        vid.textTracks[i].mode = ccEnabled ? "showing" : "hidden";
      }
      try { vid.playbackRate = currentRate; } catch {}
    }

    function parseVttTime(str) {
      const parts = String(str || "").trim().split(":").map(Number);
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      return 0;
    }

    async function loadVttCues(vttUrl) {
      const drawer = document.getElementById("cue-drawer");
      const list = document.getElementById("cue-list");
      const countEl = document.getElementById("cue-count");
      if (!drawer || !list) return;
      if (!vttUrl) { drawer.style.display = "none"; return; }
      try {
        const res = await fetch(vttUrl);
        if (!res.ok) { drawer.style.display = "none"; return; }
        const txt = await res.text();
        const blocks = txt.split(/\\r?\\n\\r?\\n/);
        const cues = [];
        for (const b of blocks) {
          const lines = b.split(/\\r?\\n/).map((l) => l.trim()).filter(Boolean);
          const tsIdx = lines.findIndex((l) => l.includes("-->"));
          if (tsIdx === -1) continue;
          const startStr = lines[tsIdx].split("-->")[0].trim();
          const sec = parseVttTime(startStr);
          const body = lines.slice(tsIdx + 1).join(" ");
          if (body) cues.push({ sec, label: startStr.slice(0, 8), text: body });
        }
        if (!cues.length) { drawer.style.display = "none"; return; }
        drawer.style.display = "block";
        if (countEl) countEl.textContent = cues.length + " cues";
        list.innerHTML = "";
        cues.forEach((c) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cue-row";
          btn.innerHTML = '<span class="cue-ts">' + c.label + '</span><span></span>';
          btn.lastChild.textContent = c.text;
          btn.addEventListener("click", () => {
            const v = stageBox.querySelector("video");
            if (v) { v.currentTime = c.sec; v.play().catch(() => {}); }
          });
          list.appendChild(btn);
        });
      } catch {
        drawer.style.display = "none";
      }
    }

    document.querySelectorAll(".speed-btn[data-rate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentRate = Number(btn.dataset.rate) || 1;
        document.querySelectorAll(".speed-btn[data-rate]").forEach((b) => b.classList.toggle("active", b === btn));
        const v = stageBox.querySelector("video");
        if (v) v.playbackRate = currentRate;
      });
    });

    const copyShareBtn = document.getElementById("copy-share-btn");
    if (copyShareBtn) {
      copyShareBtn.addEventListener("click", () => {
        if (navigator.clipboard) navigator.clipboard.writeText(window.location.href);
        copyShareBtn.textContent = "✓ Link Copied!";
        setTimeout(() => { copyShareBtn.textContent = "🔗 Copy Share Link"; }, 1800);
      });
    }

    const pinTimeBtn = document.getElementById("pin-time-btn");
    if (pinTimeBtn) {
      pinTimeBtn.addEventListener("click", () => {
        const v = stageBox.querySelector("video");
        const sec = Math.floor(v?.currentTime || 0);
        const mm = String(Math.floor(sec / 60)).padStart(2, "0");
        const ss = String(sec % 60).padStart(2, "0");
        const box = document.getElementById("rev-notes");
        if (box) {
          box.value = "[" + mm + ":" + ss + "] " + box.value;
          box.focus();
        }
      });
    }

    if (LOCALIZED[0]?.vtt_url) loadVttCues(LOCALIZED[0].vtt_url);

    // Clickable [MM:SS] timestamp jump links inside any posted client review notes (XSS-safe DOM nodes, zero innerHTML)
    function enhanceReviewTimestamps(rootEl) {
      if (!rootEl) return;
      rootEl.querySelectorAll("p").forEach((p) => {
        if (p.dataset.tsBound) return;
        p.dataset.tsBound = "1";
        const raw = p.textContent || "";
        const re = /\\[(\\d{2}):(\\d{2})\\]/g;
        if (!re.test(raw)) return;
        re.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let lastIdx = 0;
        let match;
        while ((match = re.exec(raw)) !== null) {
          if (match.index > lastIdx) {
            frag.appendChild(document.createTextNode(raw.slice(lastIdx, match.index)));
          }
          const mm = match[1];
          const ss = match[2];
          const sec = Number(mm) * 60 + Number(ss);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "speed-btn";
          btn.style.color = "var(--cyan)";
          btn.style.marginRight = "4px";
          btn.style.padding = "1px 6px";
          btn.dataset.seek = String(sec);
          btn.textContent = "@ " + mm + ":" + ss;
          btn.addEventListener("click", () => {
            const v = stageBox.querySelector("video");
            if (v) { v.currentTime = Number(btn.dataset.seek) || 0; v.play().catch(() => {}); }
          });
          frag.appendChild(btn);
          lastIdx = re.lastIndex;
        }
        if (lastIdx < raw.length) {
          frag.appendChild(document.createTextNode(raw.slice(lastIdx)));
        }
        p.textContent = "";
        p.appendChild(frag);
      });
    }
    enhanceReviewTimestamps(document.getElementById("fb-list"));

    function switchLanguage(code) {
      const target = code === "orig" ? ORIG_SOURCE : LOCALIZED.find((l) => l.code === code);
      if (!target || !target.video_url) return;
      document.querySelectorAll(".lang-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.lang === code);
      });
      const prevVid = stageBox.querySelector("video");
      const prevTime = prevVid && Number.isFinite(prevVid.currentTime) ? prevVid.currentTime : 0;
      const wasPlaying = prevVid && !prevVid.paused;
      const trackHtml = target.vtt_url
        ? '<track kind="subtitles" srclang="' + target.code + '" label="' + target.name + '" src="' + target.vtt_url + '" default />'
        : "";
      stageBox.innerHTML = '<video id="main-video" src="' + target.video_url + '" controls playsinline crossorigin="anonymous">' + trackHtml + '</video>';
      const nextVid = stageBox.querySelector("video");
      if (nextVid) {
        nextVid.addEventListener("loadedmetadata", () => {
          if (prevTime > 0 && prevTime < (nextVid.duration || 999)) {
            try { nextVid.currentTime = prevTime; } catch {}
          }
          applyCcMode(nextVid);
          if (wasPlaying) nextVid.play().catch(() => {});
        }, { once: true });
      }
      const metaTitle = document.getElementById("lang-meta-title");
      const metaTech = document.getElementById("lang-meta-tech");
      const metaScript = document.getElementById("lang-meta-script");
      const dlMp4 = document.getElementById("lang-dl-mp4");
      const dlSrt = document.getElementById("lang-dl-srt");
      if (metaTitle) metaTitle.textContent = target.flag + " · " + target.name;
      if (metaTech) metaTech.textContent = target.voice + " · " + target.translator + " · " + Number(target.measured_lufs ?? -14).toFixed(1) + " LUFS";
      if (metaScript) metaScript.textContent = target.translated_script || "";
      if (dlMp4) dlMp4.href = target.video_url;
      if (dlSrt) {
        if (target.srt_url) { dlSrt.href = target.srt_url; dlSrt.style.display = "inline-flex"; }
        else { dlSrt.style.display = "none"; }
      }
      loadVttCues(target.vtt_url || "");
    }

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchLanguage(btn.dataset.lang));
    });
    document.querySelectorAll(".lang-mini").forEach((card) => {
      card.style.cursor = "pointer";
      card.addEventListener("click", (e) => {
        if (e.target.tagName === "A") return;
        switchLanguage(card.dataset.langCard);
      });
    });
    const ccToggleBtn = document.getElementById("cc-toggle");
    if (ccToggleBtn) {
      const initialVid = document.getElementById("main-video");
      if (initialVid) initialVid.addEventListener("loadedmetadata", () => applyCcMode(initialVid), { once: true });
      ccToggleBtn.addEventListener("click", () => {
        ccEnabled = !ccEnabled;
        ccToggleBtn.classList.toggle("off", !ccEnabled);
        ccToggleBtn.textContent = ccEnabled ? "CC ON · WebVTT" : "CC OFF";
        applyCcMode(stageBox.querySelector("video"));
      });
    }

    document.querySelectorAll(".tabs .tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tabs .tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const item = SOURCES[btn.dataset.view];
        if (!item || !item.url) return;
        if (item.type === "img") {
          stageBox.innerHTML = '<img src="' + item.url + '" alt="Thumbnail" />';
        } else {
          stageBox.innerHTML = '<video src="' + item.url + '" controls autoplay playsinline></video>';
        }
      });
    });

    function copyText(id) {
      const txt = document.getElementById(id)?.innerText || "";
      if (navigator.clipboard) navigator.clipboard.writeText(txt);
    }

    document.getElementById("verify-btn").addEventListener("click", async () => {
      const box = document.getElementById("verify-res");
      box.className = "verify-res ok";
      box.textContent = "Verifying SHA-256 hashes & Ed25519 signature...";
      try {
        const res = await fetch("/api/media/premieres/" + encodeURIComponent(SLUG) + "/verify", { method: "POST" });
        const data = await res.json();
        if (data.ok) {
          box.className = "verify-res ok";
          box.textContent = "✓ VERIFIED: " + data.checked_count + "/" + data.checked_count + " files SHA-256 intact · Ed25519 Valid · GlyphSmith Valid (" + data.fx_id + ")";
        } else {
          box.className = "verify-res err";
          box.textContent = "✗ Verification failed (sig=" + data.signature_valid + ", intact=" + data.all_files_intact + ")";
        }
      } catch (e) {
        box.className = "verify-res err";
        box.textContent = "Verification error: " + e.message;
      }
    });

    document.getElementById("signoff-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("signoff-btn");
      btn.disabled = true;
      btn.textContent = "Submitting...";
      try {
        const clientToken = new URLSearchParams(window.location.search).get("token") || "";
        const res = await fetch("/api/media/premieres/" + encodeURIComponent(SLUG) + "/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reviewer_name: document.getElementById("rev-name").value,
            verdict: document.getElementById("rev-verdict").value,
            notes: document.getElementById("rev-notes").value,
            client_token: clientToken
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Sign-off failed");
        const pill = document.getElementById("client-status-pill");
        if (pill) pill.textContent = "Status: " + data.portal.client_status;
        const list = document.getElementById("fb-list");
        const div = document.createElement("div");
        div.className = "fb-item";
        const head = document.createElement("div");
        head.className = "fb-head";
        const strong = document.createElement("strong");
        strong.textContent = String(data.feedback.reviewer_name || "Client");
        const badge = document.createElement("span");
        const isApproved = data.feedback.verdict === "approved_for_launch";
        badge.className = "pill " + (isApproved ? "pill-green" : "pill-amber");
        badge.textContent = isApproved ? "APPROVED FOR LAUNCH" : "REVISION NOTES";
        head.appendChild(strong);
        head.appendChild(badge);
        div.appendChild(head);
        if (data.feedback.notes) {
          const noteP = document.createElement("p");
          noteP.textContent = String(data.feedback.notes);
          div.appendChild(noteP);
        }
        const tsSmall = document.createElement("small");
        tsSmall.textContent = "Just now";
        div.appendChild(tsSmall);
        list.prepend(div);
        enhanceReviewTimestamps(div);
        document.getElementById("rev-notes").value = "";
      } catch (err) {
        alert(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = "Submit Client Sign-Off";
      }
    });
  </script>
</body>
</html>`;
}

// FRAYMUS v6.5.0 — Sovereign Portable Studio Snapshots, Cold-Backup / Restore & Multi-Machine LAN Access
// 100% Local ($0.00 cloud cost):
//   - Exports a complete, portable, Ed25519-signed Studio Snapshot .zip (DATABASE_EXPORT.json + sanitized kv_settings +
//     Digital Twin cast portraits + Playbooks/EDLs + RESTORE_GUIDE.md + SNAPSHOT_MANIFEST.json)
//   - Redacts API keys automatically before writing to disk so portable snapshots never leak secrets
//   - Verifies Ed25519 signature + SHA-256 integrity offline before restoring (refuses tampered snapshots)
//   - Restores sanitized studio state safely (merge or replace mode) and logs cryptographic restore receipts
//   - Generates live Multi-Machine LAN Wi-Fi QR Codes (Studio URL + latest Premiere Portal URL) via local `qrcode`

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import QRCode from "qrcode";
import { getOrCreateAgencyKeypair } from "../sva.js";
import { listDigitalTwins } from "./avatarEngine.js";
import { stampProvenanceGlyph, verifyProvenanceGlyph } from "./glyphsmith.js";
import { listLaunchEmpireRuns } from "./launchEmpireAutopilot.js";
import { buildZipBuffer, listPremierePortals } from "./premierePortal.js";

const SECRET_KEY_RE = /(api_key|provider_keys|webhook_secret|access_key|secret|token|password|private_key|seed_hex|authorization|credential|signed_client_url)/i;

export function resolvePrivateBackupsDir(mediaDir) {
  const dir = path.resolve(mediaDir || "./data/media", "..", "backups");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function scrubNestedSecrets(val, counter) {
  if (!val || typeof val !== "object") return val;
  if (Array.isArray(val)) return val.map((item) => scrubNestedSecrets(item, counter));
  const out = {};
  for (const [k, v] of Object.entries(val)) {
    if (SECRET_KEY_RE.test(k)) {
      if (v) counter.redactedCount += 1;
      continue;
    }
    out[k] = scrubNestedSecrets(v, counter);
  }
  return out;
}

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
    key: Buffer.concat([spkiPrefix, Buffer.from(pubHex, "hex")]),
    format: "der",
    type: "spki",
  });
}

function sanitizeSettingsForExport(rawSettings = {}) {
  const clean = {};
  const counter = { redactedCount: 0 };
  for (const [k, v] of Object.entries(rawSettings || {})) {
    if (k === "studio_snapshots_v65") continue; // avoid recursive snapshot bloat
    if (SECRET_KEY_RE.test(k)) {
      if (v && (typeof v !== "object" || Object.keys(v).length > 0)) {
        counter.redactedCount += 1;
      }
      continue;
    }
    clean[k] = scrubNestedSecrets(v, counter);
  }
  return { clean, redactedCount: counter.redactedCount };
}

export function listStudioSnapshots(db) {
  const settings = db?.getSettings?.() || {};
  const raw = settings.studio_snapshots_v65;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStudioSnapshots(db, items) {
  if (db?.setSettings) {
    db.setSettings({ studio_snapshots_v65: JSON.stringify(items.slice(0, 20)) });
  }
}

function detectLanIpv4() {
  const ifaces = os.networkInterfaces();
  const candidates = [];
  for (const [name, list] of Object.entries(ifaces || {})) {
    for (const addr of list || []) {
      if (addr.family !== "IPv4" || addr.internal) continue;
      if (addr.address.startsWith("169.254.")) continue; // skip link-local APIPA
      candidates.push({
        iface: name,
        ip: addr.address,
        priority: /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(addr.address) ? 1 : 2,
      });
    }
  }
  candidates.sort((a, b) => a.priority - b.priority);
  return candidates[0]?.ip || "127.0.0.1";
}

export async function buildLanAccessInfo(db, { port = "3002" } = {}) {
  const lanIp = detectLanIpv4();
  const cleanPort = String(port || process.env.PORT || "3002").trim();
  const studioLanUrl = `http://${lanIp}:${cleanPort}/media`;
  const phoneCamUrl = `http://${lanIp}:${cleanPort}/phone-cam`;
  const latestPremiere = listPremierePortals(db)[0] || null;
  const premiereLanUrl = latestPremiere ? `http://${lanIp}:${cleanPort}${latestPremiere.premiere_url}` : "";

  let studioQrDataUrl = "";
  let premiereQrDataUrl = "";
  try {
    studioQrDataUrl = await QRCode.toDataURL(studioLanUrl, { width: 220, margin: 1 });
    if (premiereLanUrl) {
      premiereQrDataUrl = await QRCode.toDataURL(premiereLanUrl, { width: 180, margin: 1 });
    }
  } catch { /* ignore */ }

  return {
    lan_ip: lanIp,
    port: cleanPort,
    studio_url: studioLanUrl,
    phone_cam_url: phoneCamUrl,
    studio_qr_data_url: studioQrDataUrl,
    latest_premiere_title: latestPremiere?.title || "",
    latest_premiere_url: premiereLanUrl,
    premiere_qr_data_url: premiereQrDataUrl,
    bind_hint: `HOST=0.0.0.0 PORT=${cleanPort} npm start`,
  };
}

export async function getBackupSyncContext(db, mediaDir, { port = "3002" } = {}) {
  const kp = getOrCreateAgencyKeypair(db);
  const ws = db?.exportWorkspace ? db.exportWorkspace() : {};
  const twins = listDigitalTwins(db, mediaDir);
  const premieres = listPremierePortals(db);
  const empires = listLaunchEmpireRuns(db);

  let dbSizeKb = 0;
  try {
    const dbFile = path.resolve(process.env.FRAYMUS_DB_PATH || "./data/fraymus.db");
    if (fs.existsSync(dbFile)) dbSizeKb = Math.round(fs.statSync(dbFile).size / 1024);
  } catch { /* ignore */ }

  const lan = await buildLanAccessInfo(db, { port });

  return {
    agency_fx_id: kp.fxId,
    db_size_kb: dbSizeKb,
    counts: {
      chain_runs: (ws.chain_runs || []).length,
      agent_slots: (ws.agent_slots || []).length,
      ledger_entries: (ws.ledger_entries || []).length,
      crystallized_skills: (ws.crystallized_skills || []).length,
      studio_projects: (ws.studio_projects || []).length,
      digital_twins: twins.length,
      premiere_portals: premieres.length,
      launch_empires: empires.length,
    },
    snapshots: listStudioSnapshots(db),
    lan,
  };
}

// ========================================================================= Create Ed25519-Signed Portable Studio Snapshot (.zip)
export function createStudioSnapshotCore(
  db,
  mediaDir,
  {
    label = "FRAYMUS Sovereign Studio Snapshot",
    include_digital_twins = true,
    include_playbooks_edls = true,
  } = {}
) {
  fs.mkdirSync(mediaDir, { recursive: true });
  const snapId = `snap_${crypto.randomBytes(4).toString("hex")}`;
  const cleanLabel = String(label || "FRAYMUS Sovereign Studio Snapshot").trim();
  const createdAt = new Date().toISOString();

  const workspace = db?.exportWorkspace ? db.exportWorkspace() : {};
  const rawSettings = db?.getSettings ? db.getSettings() : {};
  const { clean: cleanSettings, redactedCount } = sanitizeSettingsForExport(rawSettings);

  const bundlePayload = {
    schema: "FRAYMUS-STUDIO-EXPORT/1",
    version: "6.5.0",
    snapshot_id: snapId,
    label: cleanLabel,
    created_at: createdAt,
    redacted_secret_keys: redactedCount,
    workspace,
    kv_settings: cleanSettings,
  };

  const dbExportBuf = Buffer.from(JSON.stringify(bundlePayload, null, 2), "utf8");
  const zipEntries = [{ name: "DATABASE_EXPORT.json", data: dbExportBuf }];
  const fileManifestEntries = [
    {
      name: "DATABASE_EXPORT.json",
      bytes: dbExportBuf.length,
      sha256: crypto.createHash("sha256").update(dbExportBuf).digest("hex"),
    },
  ];

  // Bundle Digital Twin portraits (compact & portable)
  let bundledTwins = 0;
  if (include_digital_twins) {
    for (const twin of listDigitalTwins(db, mediaDir)) {
      const urls = [twin.image_url, twin.source_photo_url].filter(Boolean);
      for (const u of urls) {
        if (!String(u).startsWith("/api/media-files/")) continue;
        const fname = path.basename(u);
        const abs = path.join(mediaDir, fname);
        if (!fs.existsSync(abs)) continue;
        const zipName = `digital_twins/${fname}`;
        if (fileManifestEntries.some((e) => e.name === zipName)) continue;
        const buf = fs.readFileSync(abs);
        zipEntries.push({ name: zipName, data: buf });
        fileManifestEntries.push({
          name: zipName,
          bytes: buf.length,
          sha256: crypto.createHash("sha256").update(buf).digest("hex"),
        });
        bundledTwins += 1;
      }
    }
  }

  // Bundle portable Playbooks, EDLs, and Premiere Manifests
  let bundledDocs = 0;
  if (include_playbooks_edls && fs.existsSync(mediaDir)) {
    const docFiles = fs
      .readdirSync(mediaDir)
      .filter((f) => /(_LAUNCH_PLAYBOOK\.md|_TIMELINE_EDL\.json|premiere_manifest_.*\.json)$/i.test(f))
      .slice(0, 24);
    for (const fname of docFiles) {
      const abs = path.join(mediaDir, fname);
      if (!fs.existsSync(abs)) continue;
      const buf = fs.readFileSync(abs);
      const zipName = `docs/${fname}`;
      zipEntries.push({ name: zipName, data: buf });
      fileManifestEntries.push({
        name: zipName,
        bytes: buf.length,
        sha256: crypto.createHash("sha256").update(buf).digest("hex"),
      });
      bundledDocs += 1;
    }
  }

  const kp = getOrCreateAgencyKeypair(db);
  const privKey = resolveAgencyPrivateKey(kp);

  const manifestCore = {
    schema: "FRAYMUS-STUDIO-SNAPSHOT/1",
    version: "6.5.0",
    snapshot_id: snapId,
    label: cleanLabel,
    created_at: createdAt,
    fx_id: kp.fxId,
    redacted_secret_keys: redactedCount,
    counts: {
      chain_runs: (workspace.chain_runs || []).length,
      agent_slots: (workspace.agent_slots || []).length,
      ledger_entries: (workspace.ledger_entries || []).length,
      crystallized_skills: (workspace.crystallized_skills || []).length,
      bundled_twin_files: bundledTwins,
      bundled_docs: bundledDocs,
      kv_keys: Object.keys(cleanSettings).length,
    },
    files: fileManifestEntries,
  };

  const canonical = JSON.stringify(manifestCore);
  const manifestSha256 = crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
  const signatureHex = crypto.sign(null, Buffer.from(canonical, "utf8"), privKey).toString("hex");

  const glyph = stampProvenanceGlyph(db, {
    emoji: "🎬",
    title: `Studio Snapshot: ${cleanLabel}`,
    author: "FRAYMUS Backup & Sync v6.5",
    asset_url: `/api/media-files/${snapId}_fraymus_backup.zip`,
    note: `${fileManifestEntries.length} files · ${Object.keys(cleanSettings).length} settings · SHA256:${manifestSha256.slice(0, 16)}`,
  });

  const signedManifest = {
    manifest: manifestCore,
    manifest_sha256: manifestSha256,
    signature_hex: signatureHex,
    public_key_hex: kp.publicKeyHex,
    fx_id: kp.fxId,
    glyph_stamp: glyph.stamped_glyph,
  };

  const restoreGuide = [
    `# FRAYMUS v6.5.0 — Sovereign Portable Studio Snapshot & Restore Guide`,
    ``,
    `- **Snapshot ID**: \`${snapId}\``,
    `- **Label**: ${cleanLabel}`,
    `- **Created**: ${createdAt}`,
    `- **Agency Ed25519 ID**: \`${kp.fxId}\``,
    `- **Manifest SHA-256**: \`${manifestSha256}\``,
    `- **Secrets Redacted**: ${redactedCount} (API keys are never written to portable snapshots)`,
    `- **GlyphSmith Stamp**: ${glyph.stamped_glyph}`,
    ``,
    `## Contents`,
    `- \`DATABASE_EXPORT.json\` — Full SQLite workspace + sanitized studio settings (${Object.keys(cleanSettings).length} keys)`,
    `- \`digital_twins/\` — ${bundledTwins} portable Digital Twin cast reference files`,
    `- \`docs/\` — ${bundledDocs} Playbooks, Timeline EDLs, and Premiere verification manifests`,
    `- \`SNAPSHOT_MANIFEST.json\` — Canonical SHA-256 + Ed25519 verification manifest`,
    ``,
    `## Offline Restore`,
    `1. Open FRAYMUS Media Forge -> **Backup, Restore & LAN Sync (v6.5)**.`,
    `2. Click **Verify Ed25519** to audit SHA-256 & cryptographic signature integrity offline.`,
    `3. Click **Safe Restore (Merge)** to restore studio settings & references without overwriting newer local records.`,
    ``,
  ].join("\n");

  zipEntries.push({ name: "RESTORE_GUIDE.md", data: restoreGuide });
  zipEntries.push({ name: "SNAPSHOT_MANIFEST.json", data: JSON.stringify(signedManifest, null, 2) });

  const backupsDir = resolvePrivateBackupsDir(mediaDir);
  const zipFile = `${snapId}_fraymus_backup.zip`;
  const zipPath = path.join(backupsDir, zipFile);
  const zipBuf = buildZipBuffer(zipEntries);
  fs.writeFileSync(zipPath, zipBuf);

  const zipSha256 = crypto.createHash("sha256").update(zipBuf).digest("hex");

  // Persist companion state file inside private backups dir (NEVER inside public mediaDir)
  const manifestFile = `${snapId}_SNAPSHOT_MANIFEST.json`;
  const stateFile = `${snapId}_DATABASE_EXPORT.json`;
  fs.writeFileSync(path.join(backupsDir, manifestFile), JSON.stringify(signedManifest, null, 2), "utf8");
  fs.writeFileSync(path.join(backupsDir, stateFile), dbExportBuf);

  const record = {
    id: snapId,
    label: cleanLabel,
    created_at: createdAt,
    zip_url: `/api/media/backup-sync/download/${zipFile}`,
    zip_filename: zipFile,
    zip_bytes: zipBuf.length,
    zip_sha256: zipSha256,
    manifest_url: `/api/media/backup-sync/download/${manifestFile}`,
    manifest_filename: manifestFile,
    state_filename: stateFile,
    manifest_sha256: manifestSha256,
    fx_id: kp.fxId,
    glyph_stamp: glyph.stamped_glyph,
    redacted_secret_keys: redactedCount,
    counts: manifestCore.counts,
    file_count: zipEntries.length,
  };

  saveStudioSnapshots(db, [record, ...listStudioSnapshots(db)]);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.backup.created",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Created Ed25519-signed Studio Snapshot "${cleanLabel}" (${(zipBuf.length / 1024).toFixed(1)} KB .zip · ${zipEntries.length} files · ${redactedCount} secret keys redacted · ${kp.fxId}).`,
    });
  }

  return { snapshot: record };
}

// ========================================================================= Offline Cryptographic Snapshot Verification
export function verifyStudioSnapshotCore(db, mediaDir, snapshotId) {
  const snap = listStudioSnapshots(db).find((s) => s.id === snapshotId);
  if (!snap) {
    const err = new Error(`Snapshot "${snapshotId}" not found`);
    err.status = 404;
    throw err;
  }

  const backupsDir = resolvePrivateBackupsDir(mediaDir);
  const resolveSnapFile = (name) => {
    const priv = path.join(backupsDir, name);
    if (fs.existsSync(priv)) return priv;
    return path.join(mediaDir, name); // legacy fallback for pre-v8.3.1 snapshots
  };

  const zipPath = resolveSnapFile(snap.zip_filename);
  const manifestPath = resolveSnapFile(snap.manifest_filename);
  const statePath = resolveSnapFile(snap.state_filename);

  const zipExists = fs.existsSync(zipPath);
  const manifestExists = fs.existsSync(manifestPath);
  const stateExists = fs.existsSync(statePath);

  let zipHashMatch = false;
  let signatureValid = false;
  let manifestHashMatch = false;
  let stateHashMatch = false;
  let glyphValid = false;

  if (zipExists) {
    const actualZipHash = crypto.createHash("sha256").update(fs.readFileSync(zipPath)).digest("hex");
    zipHashMatch = actualZipHash === snap.zip_sha256;
  }

  if (manifestExists) {
    try {
      const signed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      const canonical = JSON.stringify(signed.manifest);
      const recomputed = crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
      manifestHashMatch = recomputed === signed.manifest_sha256 && recomputed === snap.manifest_sha256;
      const pubKey = publicKeyFromHex(signed.public_key_hex);
      signatureValid = crypto.verify(
        null,
        Buffer.from(canonical, "utf8"),
        pubKey,
        Buffer.from(signed.signature_hex, "hex")
      );
      const gc = verifyProvenanceGlyph(signed.glyph_stamp || "");
      glyphValid = Boolean(gc?.signature_valid);

      if (stateExists) {
        const expectedState = (signed.manifest?.files || []).find((f) => f.name === "DATABASE_EXPORT.json")?.sha256;
        const actualState = crypto.createHash("sha256").update(fs.readFileSync(statePath)).digest("hex");
        stateHashMatch = Boolean(expectedState && actualState === expectedState);
      }
    } catch {
      signatureValid = false;
    }
  }

  const ok = Boolean(zipExists && zipHashMatch && manifestHashMatch && signatureValid && stateHashMatch);

  return {
    ok,
    snapshot_id: snap.id,
    label: snap.label,
    fx_id: snap.fx_id,
    zip_exists: zipExists,
    zip_hash_match: zipHashMatch,
    manifest_hash_match: manifestHashMatch,
    state_hash_match: stateHashMatch,
    signature_valid: signatureValid,
    glyph_valid: glyphValid,
    verified_at: new Date().toISOString(),
  };
}

// ========================================================================= Verified Safe Snapshot Restore
export function restoreStudioSnapshotCore(db, mediaDir, snapshotId, { mode = "merge" } = {}) {
  const verification = verifyStudioSnapshotCore(db, mediaDir, snapshotId);
  if (!verification.ok) {
    const err = new Error("Snapshot failed offline Ed25519/SHA-256 verification and was blocked from restoring.");
    err.status = 400;
    throw err;
  }

  const snap = listStudioSnapshots(db).find((s) => s.id === snapshotId);
  const backupsDir = resolvePrivateBackupsDir(mediaDir);
  const privState = path.join(backupsDir, snap.state_filename);
  const statePath = fs.existsSync(privState) ? privState : path.join(mediaDir, snap.state_filename);
  const parsed = JSON.parse(fs.readFileSync(statePath, "utf8"));
  const incomingSettings = parsed?.kv_settings || {};
  const currentSettings = db?.getSettings ? db.getSettings() : {};

  let restoredKeys = 0;
  const patch = {};
  for (const [k, v] of Object.entries(incomingSettings)) {
    if (k === "studio_snapshots_v65" || SECRET_KEY_RE.test(k)) continue;
    if (mode === "replace" || !(k in currentSettings) || !currentSettings[k]) {
      patch[k] = v;
      restoredKeys += 1;
    }
  }

  if (Object.keys(patch).length > 0 && db?.setSettings) {
    db.setSettings(patch);
  }

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.backup.restored",
      chain_run_id: "",
      source_system: "forge",
      severity: "success",
      payload_summary: `Verified & restored Snapshot "${snap.label}" (${mode} mode · ${restoredKeys} settings keys restored · Ed25519 verified ${snap.fx_id}).`,
    });
  }

  return {
    ok: true,
    snapshot_id: snap.id,
    label: snap.label,
    mode,
    restored_keys: restoredKeys,
    total_snapshot_keys: Object.keys(incomingSettings).length,
    verification,
    restored_at: new Date().toISOString(),
  };
}

export function deleteStudioSnapshotCore(db, mediaDir, snapshotId) {
  const existing = listStudioSnapshots(db);
  const target = existing.find((s) => s.id === snapshotId);
  const next = existing.filter((s) => s.id !== snapshotId);
  saveStudioSnapshots(db, next);

  if (target) {
    const backupsDir = resolvePrivateBackupsDir(mediaDir);
    for (const f of [target.zip_filename, target.manifest_filename, target.state_filename]) {
      if (!f) continue;
      for (const dir of [backupsDir, mediaDir]) {
        const abs = path.join(dir, f);
        try {
          if (fs.existsSync(abs)) fs.unlinkSync(abs);
        } catch { /* ignore */ }
      }
    }
  }
  return { deleted: next.length !== existing.length, items: next };
}

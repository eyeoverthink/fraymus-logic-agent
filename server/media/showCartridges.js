// FRAYMUS v9.0.0 — Portable Show Cartridges (.fraymus-cartridge.json) & Ed25519 Remix Lineage
// Self-contained creative + agentic blueprints (style bible, voice/audio profile, studio pipeline, SVA lineage)
// that can be listed, exported as JSON, and forked with cryptographic provenance.

import crypto from "node:crypto";
import { getOrCreateAgencyKeypair } from "../sva.js";

const KV_KEY = "show_cartridges_v9";

export const PRESET_SHOW_CARTRIDGES = [
  {
    id: "neon-noir-trailer",
    schema: "FRAYMUS-SHOW-CARTRIDGE/1",
    title: "Neon Noir Game Trailer",
    studio_tab: "trailer-architect",
    aspect: "16:9",
    look_id: "neon-rain-anamorphic",
    target_lufs: -14,
    bpm: 124,
    caption_style: "bold-box",
    languages: ["en", "ja"],
    pipeline: ["trailer-architect", "audio-master", "nle-stitcher", "director-agent"],
    tags: ["trailer", "ue5", "anamorphic", "cinema"],
    summary: "8-block BPM-locked game trailer cartridge with 18% gray prop continuity and sidechain sub-bass.",
  },
  {
    id: "founder-docu-launch",
    schema: "FRAYMUS-SHOW-CARTRIDGE/1",
    title: "Sovereign Founder Documentary Launch",
    studio_tab: "launch-empire",
    aspect: "16:9",
    look_id: "a24-warm-35mm",
    target_lufs: -14,
    bpm: 102,
    caption_style: "minimal-editorial",
    languages: ["en", "es", "fr"],
    pipeline: ["director-agent", "nle-stitcher", "viral-clips", "ctr-lab", "launch-empire"],
    tags: ["launch", "documentary", "saas", "agency"],
    summary: "Warm 35mm launch documentary cartridge spanning NLE master, 9:16 cuts, multilingual dubs & Premiere portal.",
  },
  {
    id: "viral-shorts-blitz",
    schema: "FRAYMUS-SHOW-CARTRIDGE/1",
    title: "7-Day Viral 9:16 Hook Blitz",
    studio_tab: "viral-clips",
    aspect: "9:16",
    look_id: "documentary-natural",
    target_lufs: -13,
    bpm: 128,
    caption_style: "gold-karaoke",
    languages: ["en"],
    pipeline: ["shorts", "viral-clips", "ctr-lab", "channel-batch"],
    tags: ["shorts", "reels", "tiktok", "hooks"],
    summary: "High-retention 9:16 vertical cartridge enforcing 18-rule Story Shorts pacing and gold-karaoke captions.",
  },
  {
    id: "retro-8bit-explainer",
    schema: "FRAYMUS-SHOW-CARTRIDGE/1",
    title: "8-Bit Chiptune Technical Explainer",
    studio_tab: "pixel-explainer",
    aspect: "16:9",
    look_id: "editorial-anime",
    target_lufs: -14,
    bpm: 136,
    caption_style: "bold-box",
    languages: ["en"],
    pipeline: ["pixel-explainer", "cantor", "audio-master"],
    tags: ["8bit", "chiptune", "education", "tech"],
    summary: "Retro NES visual explainer cartridge with chiptune stem cues and last-frame sprite continuity.",
  },
  {
    id: "global-multilang-premiere",
    schema: "FRAYMUS-SHOW-CARTRIDGE/1",
    title: "Global 5-Language Premiere Drop",
    studio_tab: "creator-vault",
    aspect: "16:9",
    look_id: "luxury-product-macro",
    target_lufs: -14,
    bpm: 110,
    caption_style: "minimal-editorial",
    languages: ["en", "es", "fr", "de", "ja"],
    pipeline: ["global-dubbing", "audio-master", "creator-vault"],
    tags: ["dubbing", "multilingual", "premiere", "localization"],
    summary: "Multilingual Premiere screening room cartridge with localized SRT captions and SHA-256 verification.",
  },
  {
    id: "merch-vinyl-drop",
    schema: "FRAYMUS-SHOW-CARTRIDGE/1",
    title: "3D Relief STL + Vinyl Merch Drop",
    studio_tab: "creative-forge",
    aspect: "1:1",
    look_id: "luxury-product-macro",
    target_lufs: -14,
    bpm: 118,
    caption_style: "gold-karaoke",
    languages: ["en"],
    pipeline: ["creative-forge", "parts3d", "ad-multiplier"],
    tags: ["merch", "stl", "vinyl", "svg", "3d"],
    summary: "Physical + digital drop cartridge combining watertight relief STL, run-merged HTV vinyl SVG, and promo square.",
  },
];

function readCustomCartridges(db) {
  if (db?.getSetting) {
    const val = db.getSetting(KV_KEY, []);
    return Array.isArray(val) ? val : [];
  }
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings[KV_KEY] || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomCartridges(db, items) {
  const sliced = (items || []).slice(0, 40);
  if (db?.setSetting) {
    db.setSetting(KV_KEY, sliced);
  } else if (db?.setSettings) {
    db.setSettings({ [KV_KEY]: JSON.stringify(sliced) });
  }
}

export function listShowCartridges(db) {
  const custom = readCustomCartridges(db);
  return [...custom, ...PRESET_SHOW_CARTRIDGES];
}

export function getShowCartridge(db, id) {
  return listShowCartridges(db).find((c) => c.id === id) || null;
}

const MUTABLE_CARTRIDGE_FIELDS = [
  "aspect",
  "look_id",
  "target_lufs",
  "bpm",
  "caption_style",
  "languages",
  "pipeline",
  "tags",
  "summary",
  "studio_tab",
];

export function forkShowCartridgeCore(
  db,
  { parent_id = "founder-docu-launch", new_title = "", creator = "Studio Operator", overrides = {} } = {}
) {
  const parent = getShowCartridge(db, parent_id);
  if (!parent) {
    const err = new Error(`Show cartridge "${parent_id}" not found`);
    err.status = 404;
    throw err;
  }

  const safeOverrides = {};
  if (overrides && typeof overrides === "object" && !Array.isArray(overrides)) {
    for (const key of MUTABLE_CARTRIDGE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(overrides, key) && overrides[key] !== undefined) {
        safeOverrides[key] = overrides[key];
      }
    }
  }

  const parentCanonical = JSON.stringify(parent);
  const parentSha256 = crypto.createHash("sha256").update(parentCanonical, "utf8").digest("hex");
  const kp = getOrCreateAgencyKeypair(db);
  const cleanTitle = String(new_title || `${parent.title} (Remix)`).trim();
  const forkId = `${parent.id}-fork-${crypto.randomBytes(3).toString("hex")}`;

  const draft = {
    ...parent,
    ...safeOverrides,
    id: forkId,
    schema: "FRAYMUS-SHOW-CARTRIDGE/1",
    title: cleanTitle,
    creator: String(creator || "Studio Operator").trim(),
    lineage: {
      parent_id: parent.id,
      parent_title: parent.title,
      parent_sha256: parentSha256,
      forked_at: new Date().toISOString(),
      fx_id: kp.fxId,
    },
  };

  const forkCanonical = JSON.stringify(draft);
  const sha256 = crypto.createHash("sha256").update(forkCanonical, "utf8").digest("hex");
  let signatureHex = "";
  try {
    signatureHex = crypto.sign(null, Buffer.from(forkCanonical, "utf8"), kp.privateKey).toString("hex");
  } catch {
    signatureHex = "";
  }

  const cartridge = {
    ...draft,
    cartridge_sha256: sha256,
    signature_hex: signatureHex,
    public_key_hex: kp.publicKeyHex,
  };

  const existing = readCustomCartridges(db);
  writeCustomCartridges(db, [cartridge, ...existing]);

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.cartridge.forked",
      chain_run_id: "",
      source_system: "show_cartridges",
      severity: "info",
      payload_summary: `Forked Show Cartridge "${parent.title}" -> "${cartridge.title}" (${forkId}, Ed25519 ${kp.fxId}).`,
    });
  }

  return { cartridge };
}

// FRAYMUS v9.0.0 — Sovereign Agency Operating System & Production Interchange
//   - Premiere Revision Triage -> Structured studio patch tickets + client Engagement sync
//   - Good / Better / Best Agency Quote & SOW Generator (Ed25519 signed)
//   - Pre-Premiere Commercial Rights, TTS License, Twin Consent & C2PA Clearance Gate
//   - OpenTimelineIO (.otio v0.16 JSON) + Final Cut Pro XML (FCPXML 1.10) NLE Exporter

import crypto from "node:crypto";
import { getOrCreateAgencyKeypair } from "../sva.js";
import { rewriteRightsSafePromptCore } from "./directorCraftCompiler.js";

function readSettingList(db, key) {
  if (db?.getSetting) {
    const val = db.getSetting(key, []);
    return Array.isArray(val) ? val : [];
  }
  const settings = db?.getSettings?.() || {};
  try {
    const parsed = JSON.parse(settings[key] || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSettingList(db, key, items, maxItems = 40) {
  const sliced = (items || []).slice(0, maxItems);
  if (db?.setSetting) {
    db.setSetting(key, sliced);
  } else if (db?.setSettings) {
    db.setSettings({ [key]: JSON.stringify(sliced) });
  }
}

function signPayloadEd25519(db, payload) {
  const kp = getOrCreateAgencyKeypair(db);
  const canonical = JSON.stringify(payload);
  const sha256 = crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
  let signatureHex = "";
  try {
    signatureHex = crypto.sign(null, Buffer.from(canonical, "utf8"), kp.privateKey).toString("hex");
  } catch {
    signatureHex = "";
  }
  return {
    fx_id: kp.fxId,
    public_key_hex: kp.publicKeyHex,
    sha256,
    signature_hex: signatureHex,
  };
}

function escapeXml(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// ========================================================================= 1. Premiere Revision Triage & Engagement Sync
function parseTimecodeSeconds(matchStr) {
  const clean = String(matchStr || "").replace(/^\[|\]$/g, "");
  const parts = clean.split(":").map((n) => Number.parseInt(n, 10));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

const LANGUAGE_PATTERNS = [
  { code: "es", re: /\b(es|spanish|espanol|español)\b/i },
  { code: "fr", re: /\b(fr|french|francais|français)\b/i },
  { code: "ja", re: /\b(ja|japanese)\b/i },
  { code: "de", re: /\b(de|german|deutsch)\b/i },
  { code: "pt", re: /\b(pt|portuguese|português)\b/i },
];

export function triagePremiereRevisionCore(
  db,
  slug,
  feedback = {},
  { portal = null, trustedOperator = false } = {}
) {
  const verdict =
    feedback.verdict === "revision_requested" ? "revision_requested" : "approved_for_launch";
  const reviewerName = String(feedback.reviewer_name || "Client Reviewer").trim() || "Client Reviewer";
  const notes = String(feedback.notes || "").trim();
  const patchTickets = [];

  if (verdict === "revision_requested") {
    const tcMatches = [...notes.matchAll(/\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?/g)];
    for (const m of tcMatches) {
      patchTickets.push({
        id: `ptk_${crypto.randomBytes(3).toString("hex")}`,
        category: "timeline_cut",
        studio_tab: "nle-stitcher",
        timecode: m[1],
        timecode_sec: parseTimecodeSeconds(m[1]),
        summary: `Review & trim sequence around ${m[1]} per ${reviewerName}`,
        status: "open",
      });
    }

    const detectedLangs = LANGUAGE_PATTERNS.filter((p) => p.re.test(notes)).map((p) => p.code);
    if (detectedLangs.length > 0 || /\b(dub|dubbing|caption|subtitle|translate|language)\b/i.test(notes)) {
      patchTickets.push({
        id: `ptk_${crypto.randomBytes(3).toString("hex")}`,
        category: "localization_dub",
        studio_tab: "global-dubbing",
        languages: detectedLangs,
        timecode_sec: patchTickets[0]?.timecode_sec ?? 0,
        summary: detectedLangs.length
          ? `Regenerate localized dub/captions for: ${detectedLangs.join(", ")}`
          : `Update localized dubbing/captions track per client note`,
        status: "open",
      });
    }

    if (/\b(thumb|thumbnail|cover|poster|ctr|title|headline)\b/i.test(notes)) {
      patchTickets.push({
        id: `ptk_${crypto.randomBytes(3).toString("hex")}`,
        category: "thumbnail_ctr",
        studio_tab: "ctr-lab",
        timecode_sec: 0,
        summary: `Iterate cover frame / CTR thumbnail variant per ${reviewerName}`,
        status: "open",
      });
    }

    if (/\b(audio|lufs|loud|quiet|music|voice|vo|sfx|mix|duck|volume)\b/i.test(notes)) {
      patchTickets.push({
        id: `ptk_${crypto.randomBytes(3).toString("hex")}`,
        category: "audio_master",
        studio_tab: "audio-master",
        timecode_sec: patchTickets[0]?.timecode_sec ?? 0,
        summary: `Adjust dialogue/music stem balance (-14 LUFS target) per ${reviewerName}`,
        status: "open",
      });
    }

    if (patchTickets.length === 0) {
      patchTickets.push({
        id: `ptk_${crypto.randomBytes(3).toString("hex")}`,
        category: "general_revision",
        studio_tab: "director-agent",
        timecode_sec: 0,
        summary: notes ? notes.slice(0, 180) : `Client requested revision on "${slug}"`,
        status: "open",
      });
    }
  }

  let syncedEngagementId = "";
  let pendingOperatorConfirmation = false;
  if (db?.listEngagements && db?.updateEngagement) {
    const cleanSlug = String(slug || "").trim().toLowerCase();
    const explicitEngId = String(portal?.engagement_id || feedback?.engagement_id || "").trim();
    const portalUrl = String(portal?.premiere_url || "").trim().toLowerCase();
    let matched = explicitEngId && db.getEngagement ? db.getEngagement(explicitEngId) : null;
    if (!matched && cleanSlug) {
      const engagements = db.listEngagements({ limit: 200 }) || [];
      matched = engagements.find((e) => {
        const eSlug = String(e.slug || "").trim().toLowerCase();
        const eLive = String(e.live_url || "").trim().toLowerCase();
        return (
          (eSlug && eSlug === cleanSlug) ||
          (portalUrl && eLive && eLive === portalUrl)
        );
      });
    }
    if (matched) {
      syncedEngagementId = matched.id;
      const stamp = new Date().toISOString();
      const appendNote =
        verdict === "approved_for_launch"
          ? `[${stamp}] Premiere ${slug} SIGN-OFF (${trustedOperator ? "OPERATOR CONFIRMED" : "PENDING OPERATOR CONFIRMATION"}) by ${reviewerName}.`
          : `[${stamp}] Premiere ${slug} REVISION_REQUESTED by ${reviewerName} (${patchTickets.length} patch ticket(s)): ${notes.slice(0, 160)}`;
      const mergedNotes = matched.notes ? `${matched.notes}\n${appendNote}` : appendNote;
      const patchFields = { notes: mergedNotes };
      if (trustedOperator) {
        patchFields.stage = verdict === "approved_for_launch" ? "completed" : "delivery";
      } else {
        pendingOperatorConfirmation = verdict === "approved_for_launch";
      }
      db.updateEngagement(matched.id, patchFields);
    }
  }

  const record = {
    id: `rev_${crypto.randomBytes(4).toString("hex")}`,
    slug: String(slug || ""),
    verdict,
    reviewer_name: reviewerName,
    notes,
    patch_tickets: patchTickets,
    synced_engagement_id: syncedEngagementId,
    pending_operator_confirmation: pendingOperatorConfirmation,
    triaged_at: new Date().toISOString(),
  };

  if (db?.insertPremiereRevisionTable) {
    db.insertPremiereRevisionTable(record);
  } else {
    const history = readSettingList(db, "premiere_revisions_v9");
    writeSettingList(db, "premiere_revisions_v9", [record, ...history], 50);
  }

  if (db?.createBusEvent) {
    db.createBusEvent({
      event_type: "studio.premiere.revision_triaged",
      chain_run_id: "",
      source_system: "agency_os",
      severity: verdict === "approved_for_launch" ? "success" : "warning",
      payload_summary:
        verdict === "approved_for_launch"
          ? `Triaged client approval on "${slug}"${syncedEngagementId ? ` & synced engagement ${syncedEngagementId}` : ""}.`
          : `Triaged ${patchTickets.length} revision ticket(s) on "${slug}" (${patchTickets.map((t) => t.studio_tab).join(", ")}).`,
    });
  }

  return record;
}

// ========================================================================= 2. Good / Better / Best Agency Quote & SOW
export function generateAgencyQuoteCore(
  db,
  {
    client_name = "Prospective Client",
    project_title = "Sovereign Media & Agentic Launch",
    deliverables = ["60s Master Launch Cut", "2x 9:16 Vertical Shorts", "Premiere Screening Portal"],
    languages = ["en"],
    rush = false,
    commercial_buyout = false,
    notes = "",
  } = {}
) {
  const cleanClient = String(client_name || "Prospective Client").trim() || "Prospective Client";
  const cleanTitle = String(project_title || "Sovereign Launch").trim() || "Sovereign Launch";
  const delivList = Array.isArray(deliverables) && deliverables.length
    ? deliverables.map((d) => String(d).trim()).filter(Boolean)
    : ["60s Master Launch Cut", "2x 9:16 Vertical Shorts"];
  const langList = Array.isArray(languages) && languages.length
    ? languages.map((l) => String(l).trim().toLowerCase()).filter(Boolean)
    : ["en"];

  const rushMult = rush ? 1.35 : 1.0;
  const buyoutAdder = commercial_buyout ? 900 : 0;
  const extraLangCost = Math.max(0, langList.length - 1) * 250;
  const delivAdder = Math.max(0, delivList.length - 2) * 350;

  const baseGood = Math.round((1800 + delivAdder + extraLangCost) * rushMult + buyoutAdder);
  const baseBetter = Math.round((3600 + delivAdder * 1.4 + extraLangCost * 1.2) * rushMult + buyoutAdder);
  const baseBest = Math.round((6400 + delivAdder * 1.8 + extraLangCost * 1.5) * rushMult + buyoutAdder);

  const gpuMinutesGood = 25 + delivList.length * 8 + langList.length * 6;
  const gpuMinutesBetter = 55 + delivList.length * 14 + langList.length * 10;
  const gpuMinutesBest = 120 + delivList.length * 20 + langList.length * 14;

  const tiers = [
    {
      tier: "good",
      name: "Launch Sprint",
      price_usd: baseGood,
      deposit_usd: Math.round(baseGood * 0.5),
      final_usd: baseGood - Math.round(baseGood * 0.5),
      turnaround_days: rush ? 2 : 5,
      revision_rounds: 1,
      estimated_local_gpu_min: gpuMinutesGood,
      cloud_saas_cost_usd: 0,
      rights_tier: commercial_buyout ? "Full Commercial Buyout" : "Standard Organic & Web License",
      deliverables: delivList,
      languages: langList,
    },
    {
      tier: "better",
      name: "Full Empire",
      recommended: true,
      price_usd: baseBetter,
      deposit_usd: Math.round(baseBetter * 0.5),
      final_usd: baseBetter - Math.round(baseBetter * 0.5),
      turnaround_days: rush ? 3 : 7,
      revision_rounds: 2,
      estimated_local_gpu_min: gpuMinutesBetter,
      cloud_saas_cost_usd: 0,
      rights_tier: commercial_buyout ? "Full Commercial + Paid Ads Buyout" : "Multi-Channel Commercial License",
      deliverables: [
        ...delivList,
        "Ed25519 Premiere Portal + Release .zip",
        "CTR A/B Thumbnail Pack (3 Variants)",
        "OTIO + FCPXML Editable Timeline",
      ],
      languages: langList.length > 1 ? langList : ["en", "es"],
    },
    {
      tier: "best",
      name: "Sovereign Retainer",
      price_usd: baseBest,
      deposit_usd: Math.round(baseBest * 0.5),
      final_usd: baseBest - Math.round(baseBest * 0.5),
      turnaround_days: rush ? 5 : 14,
      revision_rounds: 4,
      estimated_local_gpu_min: gpuMinutesBest,
      cloud_saas_cost_usd: 0,
      rights_tier: "Unrestricted Source + OwnStack Agent Workspace Transfer",
      deliverables: [
        ...delivList,
        "Standalone OwnStack Agent Workspace (.zip)",
        "5-Language Localized Dubs & Captions",
        "Quarterly Show Cartridge Fork + SVA Receipt Audit",
      ],
      languages: langList.length >= 3 ? langList : ["en", "es", "fr", "ja"],
    },
  ];

  const quoteCore = {
    id: `quo_${crypto.randomBytes(4).toString("hex")}`,
    schema: "FRAYMUS-AGENCY-QUOTE/1",
    client_name: cleanClient,
    project_title: cleanTitle,
    rush: Boolean(rush),
    commercial_buyout: Boolean(commercial_buyout),
    notes: String(notes || "").trim(),
    tiers,
    created_at: new Date().toISOString(),
  };

  const proof = signPayloadEd25519(db, quoteCore);
  const quote = {
    ...quoteCore,
    quote_sha256: proof.sha256,
    signature_hex: proof.signature_hex,
    fx_id: proof.fx_id,
    public_key_hex: proof.public_key_hex,
  };

  const existing = readSettingList(db, "agency_quotes_v9");
  writeSettingList(db, "agency_quotes_v9", [quote, ...existing], 30);

  return { quote };
}

// ========================================================================= 3. Pre-Premiere Commercial Rights & Clearance Gate
export function auditRightsClearanceCore(
  db,
  {
    title = "Untitled Production",
    commercial_use = true,
    strict_commercial = false,
    voice_engine = "edge-tts",
    uses_digital_twin = false,
    twin_consent_verified = false,
    music_source = "procedural",
    third_party_assets = [],
    c2pa_ready = false,
    prompt = "",
  } = {}
) {
  const warnings = [];
  const blockers = [];
  const checks = [];

  const isEdgeTts = /edge-?tts|bing-?tts/i.test(String(voice_engine || ""));
  if (commercial_use && isEdgeTts) {
    const msg =
      "Voice track uses consumer edge-tts; swap to licensed VoiceStudio, Piper, or Kokoro local TTS before paid commercial release.";
    if (strict_commercial) {
      blockers.push({ code: "VOICE_LICENSE_BLOCK", severity: "block", message: msg });
      checks.push({ id: "voice_license", passed: false, status: "BLOCK", detail: msg });
    } else {
      warnings.push({ code: "VOICE_LICENSE_WARN", severity: "warn", message: msg });
      checks.push({ id: "voice_license", passed: false, status: "WARN", detail: msg });
    }
  } else {
    checks.push({
      id: "voice_license",
      passed: true,
      status: "PASS",
      detail: `Voice engine "${voice_engine}" cleared for ${commercial_use ? "commercial" : "non-commercial"} distribution.`,
    });
  }

  if (uses_digital_twin && !twin_consent_verified) {
    const msg = "Digital Twin likeness used without signed biometric consent record (twin_consent_verified=false).";
    blockers.push({ code: "TWIN_CONSENT_MISSING", severity: "block", message: msg });
    checks.push({ id: "twin_consent", passed: false, status: "BLOCK", detail: msg });
  } else {
    checks.push({
      id: "twin_consent",
      passed: true,
      status: "PASS",
      detail: uses_digital_twin ? "Digital Twin likeness consent verified." : "No Digital Twin likeness used.",
    });
  }

  const assetList = Array.isArray(third_party_assets) ? third_party_assets : [];
  const unlicensedAssets = assetList.filter((a) => {
    if (typeof a === "string") return /unlicensed|unknown|copyright|ripped/i.test(a);
    return a && a.licensed === false;
  });
  if (unlicensedAssets.length > 0) {
    const msg = `${unlicensedAssets.length} third-party asset(s) lack explicit commercial license clearance.`;
    blockers.push({ code: "ASSET_LICENSE_MISSING", severity: "block", message: msg });
    checks.push({ id: "third_party_assets", passed: false, status: "BLOCK", detail: msg });
  } else if (/commercial-unknown|scraped/i.test(String(music_source || ""))) {
    const msg = `Music source "${music_source}" requires royalty-free or stem proof.`;
    warnings.push({ code: "MUSIC_CLEARANCE_WARN", severity: "warn", message: msg });
    checks.push({ id: "music_source", passed: false, status: "WARN", detail: msg });
  } else {
    checks.push({
      id: "third_party_assets",
      passed: true,
      status: "PASS",
      detail: `Music ("${music_source}") and ${assetList.length} external asset(s) cleared.`,
    });
  }

  if (!c2pa_ready) {
    const msg = "C2PA manifest not attached; attach Ed25519 SVA provenance stamp at Premiere publish.";
    warnings.push({ code: "C2PA_RECOMMENDED", severity: "warn", message: msg });
    checks.push({ id: "c2pa_provenance", passed: false, status: "WARN", detail: msg });
  } else {
    checks.push({
      id: "c2pa_provenance",
      passed: true,
      status: "PASS",
      detail: "C2PA / Ed25519 provenance metadata ready.",
    });
  }

  const safePromptRewrite = prompt ? rewriteRightsSafePromptCore({ prompt }) : null;
  if (safePromptRewrite && !safePromptRewrite.rights_safe) {
    const msg = `Prompt contains unverified style/artist reference(s) (${safePromptRewrite.unverified_style_references.join(", ")}); replace with adjectives + era + medium before commercial use.`;
    warnings.push({ code: "PROMPT_UNVERIFIED_STYLE_REF", severity: "warn", message: msg });
    checks.push({ id: "prompt_ip_clearance", passed: false, status: "WARN", detail: msg });
  } else if (safePromptRewrite && safePromptRewrite.rewrite_count > 0) {
    const msg = `Prompt contained ${safePromptRewrite.rewrite_count} protected style/character reference(s); auto-generated commercial-safe rewrite.`;
    warnings.push({ code: "PROMPT_IP_REWRITE_REQUIRED", severity: "warn", message: msg });
    checks.push({ id: "prompt_ip_clearance", passed: false, status: "WARN", detail: msg });
  } else if (prompt) {
    checks.push({
      id: "prompt_ip_clearance",
      passed: true,
      status: "PASS",
      detail: "Prompt passed post-1912 artist & copyrighted character clearance.",
    });
  }

  const status = blockers.length > 0 ? "BLOCK" : warnings.length > 0 ? "WARN" : "ALLOW";
  const core = {
    ...(safePromptRewrite ? { safe_prompt_rewrite: safePromptRewrite } : {}),
    title: String(title || "Untitled Production"),
    status,
    ok: status !== "BLOCK",
    blockers,
    warnings,
    checks,
    audited_at: new Date().toISOString(),
  };
  const proof = db ? signPayloadEd25519(db, core) : { sha256: crypto.createHash("sha256").update(JSON.stringify(core)).digest("hex"), fx_id: "fx-local" };

  return {
    ...core,
    clearance_hash: proof.sha256,
    fx_id: proof.fx_id,
  };
}

// ========================================================================= 4. OpenTimelineIO (.otio) & Final Cut Pro XML (1.10) Export
export function exportTimelineOtioCore({
  title = "FRAYMUS Master Timeline",
  fps = 24,
  clips = [],
  audio_clips = [],
} = {}) {
  const cleanTitle = String(title || "FRAYMUS Master Timeline").trim();
  const rate = Math.max(1, Number(fps) || 24);
  const normalizedClips = (Array.isArray(clips) && clips.length
    ? clips
    : [{ name: "Scene_01_Hero", source_url: "/api/media-files/scene_01.mp4", start_sec: 0, duration_sec: 5 }]
  ).map((c, idx) => {
    const startSec = Math.max(0, Number(c.start_sec ?? c.timeline_start_sec ?? 0));
    const durSec = Math.max(0.1, Number(c.duration_sec ?? 4));
    return {
      name: String(c.name || `Clip_${idx + 1}`),
      source_url: String(c.source_url || c.video_url || c.url || `/api/media-files/clip_${idx + 1}.mp4`),
      start_sec: startSec,
      duration_sec: durSec,
      track: String(c.track || "V1"),
    };
  });

  const normalizedAudio = (Array.isArray(audio_clips) ? audio_clips : []).map((a, idx) => ({
    name: String(a.name || `Audio_${idx + 1}`),
    source_url: String(a.source_url || a.audio_url || `/api/media-files/audio_${idx + 1}.wav`),
    start_sec: Math.max(0, Number(a.start_sec ?? 0)),
    duration_sec: Math.max(0.1, Number(a.duration_sec ?? 4)),
  }));

  const makeOtioClip = (c) => ({
    OTIO_SCHEMA: "Clip.2",
    name: c.name,
    source_range: {
      OTIO_SCHEMA: "TimeRange.1",
      start_time: { OTIO_SCHEMA: "RationalTime.1", value: Math.round(c.start_sec * rate), rate },
      duration: { OTIO_SCHEMA: "RationalTime.1", value: Math.round(c.duration_sec * rate), rate },
    },
    media_reference: {
      OTIO_SCHEMA: "ExternalReference.1",
      target_url: c.source_url,
    },
    metadata: { fraymus_start_sec: c.start_sec },
  });

  const tracks = [
    {
      OTIO_SCHEMA: "Track.1",
      name: "V1",
      kind: "Video",
      children: normalizedClips.map(makeOtioClip),
    },
  ];

  if (normalizedAudio.length > 0) {
    tracks.push({
      OTIO_SCHEMA: "Track.1",
      name: "A1",
      kind: "Audio",
      children: normalizedAudio.map(makeOtioClip),
    });
  }

  const totalDurationSec = normalizedClips.reduce((acc, c) => acc + c.duration_sec, 0);
  const otio = {
    OTIO_SCHEMA: "Timeline.1",
    name: cleanTitle,
    metadata: {
      fraymus_version: "10.1.0",
      otio_spec: "0.16",
      fps: rate,
    },
    tracks: {
      OTIO_SCHEMA: "Stack.1",
      name: "tracks",
      children: tracks,
    },
  };

  const toFcpxmlUri = (rawUrl) => {
    const s = String(rawUrl || "").trim();
    if (/^(file|https?):\/\//i.test(s)) return s;
    const rel = s.replace(/^\/api\/media-files\//i, "").replace(/^\/+/, "");
    return `file:///media/${rel}`;
  };

  let offsetFrames = 0;
  let assetCounter = 2;
  const assetTags = [];
  const spineClips = normalizedClips.map((c) => {
    const frames = Math.max(1, Math.round(c.duration_sec * rate));
    const startFrames = Math.max(0, Math.round(c.start_sec * rate));
    const assetId = `r${assetCounter++}`;
    assetTags.push(
      `      <asset id="${assetId}" name="${escapeXml(c.name)}" start="${startFrames}/${rate}s" duration="${frames}/${rate}s" hasVideo="1">\n        <media-rep kind="original-media" src="${escapeXml(toFcpxmlUri(c.source_url))}" />\n      </asset>`
    );
    const clipXml = `          <asset-clip name="${escapeXml(c.name)}" ref="${assetId}" offset="${offsetFrames}/${rate}s" start="${startFrames}/${rate}s" duration="${frames}/${rate}s" />`;
    offsetFrames += frames;
    return clipXml;
  });

  const audioSpineClips = normalizedAudio.map((a) => {
    const frames = Math.max(1, Math.round(a.duration_sec * rate));
    const offsetAudio = Math.max(0, Math.round(a.start_sec * rate));
    const assetId = `r${assetCounter++}`;
    assetTags.push(
      `      <asset id="${assetId}" name="${escapeXml(a.name)}" start="0/${rate}s" duration="${frames}/${rate}s" hasAudio="1" audioSources="1" audioChannels="2">\n        <media-rep kind="original-media" src="${escapeXml(toFcpxmlUri(a.source_url))}" />\n      </asset>`
    );
    return `          <asset-clip name="${escapeXml(a.name)}" ref="${assetId}" lane="-1" offset="${offsetAudio}/${rate}s" start="0/${rate}s" duration="${frames}/${rate}s" />`;
  });

  const fcpxml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE fcpxml>`,
    `<fcpxml version="1.10">`,
    `  <resources>`,
    `    <format id="r1" name="FFVideoFormat1080p${rate}" frameDuration="1/${rate}s" width="1920" height="1080" />`,
    ...assetTags,
    `  </resources>`,
    `  <library>`,
    `    <event name="FRAYMUS Export">`,
    `      <project name="${escapeXml(cleanTitle)}">`,
    `        <sequence format="r1" duration="${offsetFrames}/${rate}s">`,
    `          <spine>`,
    ...spineClips,
    ...audioSpineClips,
    `          </spine>`,
    `        </sequence>`,
    `      </project>`,
    `    </event>`,
    `  </library>`,
    `</fcpxml>`,
  ].join("\n");

  return {
    title: cleanTitle,
    fps: rate,
    total_duration_sec: Number(totalDurationSec.toFixed(2)),
    clip_count: normalizedClips.length,
    otio,
    fcpxml,
  };
}

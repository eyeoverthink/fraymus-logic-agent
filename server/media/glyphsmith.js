// GlyphSmith — Lossless 256-Value Unicode Variation-Selector Steganography
// Abstracted from github.com/eyeoverthink/glyphsmith + signed with local Ed25519 (@eyeoverthink/sva-gate).
//
// Maps every byte 0..255 onto invisible Unicode Variation Selectors:
//   0..15   -> U+FE00..U+FE0F  (Variation Selectors)
//   16..255 -> U+E0100..U+E01EF (Variation Selectors Supplement)
// Hide a signed Ed25519 ownership seal invisibly inside a single visible emoji glyph!

import crypto from "node:crypto";
import { getOrCreateAgencyKeypair } from "../sva.js";

function byteToVs(b) {
  if (b < 16) return String.fromCodePoint(0xfe00 + b);
  return String.fromCodePoint(0xe0100 + (b - 16));
}

function vsToByte(cp) {
  if (cp >= 0xfe00 && cp <= 0xfe0f) return cp - 0xfe00;
  if (cp >= 0xe0100 && cp <= 0xe01ef) return cp - 0xe0100 + 16;
  return -1;
}

export function encodeVariationSelectors(baseEmoji = "🎬", payloadText = "") {
  const bytes = Buffer.from(String(payloadText || ""), "utf8");
  let out = String(baseEmoji || "🎬");
  for (let i = 0; i < bytes.length; i++) {
    out += byteToVs(bytes[i]);
  }
  return out;
}

export function decodeVariationSelectors(inputText = "") {
  const bytes = [];
  let visible = "";
  for (const ch of String(inputText || "")) {
    const cp = ch.codePointAt(0);
    const b = vsToByte(cp);
    if (b >= 0) {
      bytes.push(b);
    } else {
      visible += ch;
    }
  }
  const decoded = bytes.length > 0 ? Buffer.from(bytes).toString("utf8") : "";
  return {
    found: bytes.length > 0,
    visible_carrier: visible,
    hidden_bytes: bytes.length,
    payload_text: decoded,
  };
}

/**
 * Signs a compact FRAYMUS ownership/provenance claim using the node's persistent Ed25519 keypair
 * and embeds it invisibly inside a single visible emoji glyph.
 */
export function stampProvenanceGlyph(
  db,
  { emoji = "🎬", title = "FRAYMUS Production", author = "eyeoverthink", asset_url = "", note = "" } = {}
) {
  const kp = getOrCreateAgencyKeypair(db);
  const claim = {
    v: "GS/1",
    fx: kp.fxId,
    t: String(title || "").slice(0, 80),
    a: String(author || "").slice(0, 60),
    u: String(asset_url || "").slice(0, 140),
    n: String(note || "").slice(0, 160),
    ts: new Date().toISOString(),
  };
  const canonical = JSON.stringify(claim);
  let privKey = kp.privateKey;
  if (!privKey) {
    if (kp.privateKeyPem) {
      privKey = crypto.createPrivateKey({ key: Buffer.from(kp.privateKeyPem, "utf8") });
    } else if (kp.seedHex) {
      const pkcs8Prefix = Buffer.from("302e020100300506032b657004220420", "hex");
      privKey = crypto.createPrivateKey({
        key: Buffer.concat([pkcs8Prefix, Buffer.from(kp.seedHex, "hex")]),
        format: "der",
        type: "pkcs8",
      });
    } else {
      throw new Error("Agency Ed25519 keypair has no privateKey or seedHex");
    }
  }
  const sigHex = crypto.sign(null, Buffer.from(canonical, "utf8"), privKey).toString("hex");
  const envelope = JSON.stringify({ claim, sig: sigHex, pub: kp.publicKeyHex });
  const glyph = encodeVariationSelectors(emoji, envelope);

  return {
    emoji,
    stamped_glyph: glyph,
    visible_length: [...emoji].length,
    total_codepoints: [...glyph].length,
    hidden_bytes: Buffer.byteLength(envelope, "utf8"),
    fx_id: kp.fxId,
    signature_prefix: sigHex.slice(0, 24),
    claim,
  };
}

/**
 * Extracts hidden variation-selector bytes from any pasted caption/text and verifies
 * the embedded Ed25519 signature offline!
 */
export function verifyProvenanceGlyph(inputText = "") {
  const extracted = decodeVariationSelectors(inputText);
  if (!extracted.found) {
    return { ok: false, found: false, error: "No hidden GlyphSmith variation-selector payload found." };
  }

  let parsed = null;
  try {
    parsed = JSON.parse(extracted.payload_text);
  } catch {
    return {
      ok: true,
      found: true,
      signed: false,
      visible_carrier: extracted.visible_carrier,
      hidden_bytes: extracted.hidden_bytes,
      raw_text: extracted.payload_text,
    };
  }

  if (parsed?.claim && parsed?.sig && parsed?.pub) {
    try {
      // Reconstruct Ed25519 SPKI DER public key from raw 32-byte hex
      const spkiPrefix = Buffer.from("302a300506032b6570032100", "hex");
      const rawPub = Buffer.from(parsed.pub, "hex");
      const pubKeyObj =
        rawPub.length === 32
          ? crypto.createPublicKey({ key: Buffer.concat([spkiPrefix, rawPub]), format: "der", type: "spki" })
          : crypto.createPublicKey({ key: rawPub, format: "der", type: "spki" });

      const valid = crypto.verify(
        null,
        Buffer.from(JSON.stringify(parsed.claim), "utf8"),
        pubKeyObj,
        Buffer.from(parsed.sig, "hex")
      );

      return {
        ok: valid,
        found: true,
        signed: true,
        signature_valid: valid,
        visible_carrier: extracted.visible_carrier,
        hidden_bytes: extracted.hidden_bytes,
        fx_id: parsed.claim.fx,
        claim: parsed.claim,
        public_key_hex: parsed.pub,
      };
    } catch (err) {
      return {
        ok: false,
        found: true,
        signed: true,
        signature_valid: false,
        error: `Ed25519 verification error: ${err?.message || "invalid key/signature"}`,
        claim: parsed.claim,
      };
    }
  }

  return {
    ok: true,
    found: true,
    signed: false,
    visible_carrier: extracted.visible_carrier,
    hidden_bytes: extracted.hidden_bytes,
    raw_text: extracted.payload_text,
  };
}

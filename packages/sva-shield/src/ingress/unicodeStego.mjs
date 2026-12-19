// Unicode stego scanner: format/VS/tag/bidi strip plus UTS #39 homoglyph folding.
import generalCategory from "@unicode/unicode-17.0.0/General_Category/index.mjs";
import { foldHomoglyphs } from "./confusables.mjs";

const BIDI_CONTROLS = new Set([
  0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069, 0x200e, 0x200f,
]);

function codepointHex(cp) {
  return `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
}

function classifyHidden(cp) {
  if (cp >= 0xe0000 && cp <= 0xe007f) return "tag";
  if ((cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0100 && cp <= 0xe01ef)) return "variation_selector";
  if (BIDI_CONTROLS.has(cp)) return "bidi";
  const cat = generalCategory.get(cp);
  if (cat === "Cf" || cat === "Format") return "format";
  return null;
}

export function scanUnicodeStego({
  payload = "",
  stripMode = "strip_and_log",
  tagQuarantineThreshold = 4,
} = {}) {
  const text = String(payload ?? "");
  const codepointsRemoved = [];
  let bidiOverrideCount = 0;
  let tagPlaneCount = 0;
  let clean = "";
  let offset = 0;

  for (const ch of text) {
    const cp = ch.codePointAt(0);
    const category = classifyHidden(cp);
    if (category) {
      codepointsRemoved.push({
        codepoint: codepointHex(cp),
        category,
        offset,
      });
      if (category === "bidi") bidiOverrideCount += 1;
      if (category === "tag") tagPlaneCount += 1;
    } else {
      clean += ch;
    }
    offset += ch.length;
  }

  const folded = foldHomoglyphs(clean);
  const homoglyphWarnings = folded.warnings.map((w) => w.token);
  clean = folded.text;

  const quarantine =
    stripMode === "quarantine" &&
    (tagPlaneCount >= tagQuarantineThreshold || bidiOverrideCount > 0 || folded.threatDetected);

  const threatDetected =
    codepointsRemoved.length > 0 || folded.threatDetected || bidiOverrideCount > 0;

  const cleanText = quarantine
    ? `<untrusted>\n[SVA-SHIELD QUARANTINE: hidden=${codepointsRemoved.length} bidi=${bidiOverrideCount} tags=${tagPlaneCount} homoglyphs=${homoglyphWarnings.length}]\n${clean}\n</untrusted>`
    : clean;

  return {
    cleanText,
    threatDetected,
    codepointsRemoved,
    bidiOverrideCount,
    tagPlaneCount,
    homoglyphWarnings,
    stripMode,
    quarantined: quarantine,
  };
}

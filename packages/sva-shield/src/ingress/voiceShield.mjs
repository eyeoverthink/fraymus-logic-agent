// Spoken-digit normalizer (including double/triple) then stream-seal into placeholders.
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { detect, SealSession } from "@eyeoverthink/sva-gate/membrane";
import { StreamSealGuard } from "../seal/streamSealGuard.mjs";

const DIGIT_WORDS = new Map([
  ["zero", "0"],
  ["oh", "0"],
  ["one", "1"],
  ["two", "2"],
  ["three", "3"],
  ["four", "4"],
  ["five", "5"],
  ["six", "6"],
  ["seven", "7"],
  ["eight", "8"],
  ["nine", "9"],
]);

const DIGIT_WORD = "(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)";
const REPEAT_WORD = "(?:double|triple)";

function luhn(digits) {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = digits.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function expandSpokenRepeats(text) {
  return String(text || "").replace(
    new RegExp(`\\b${REPEAT_WORD}\\s+(${DIGIT_WORD})\\b`, "gi"),
    (match, digitWord) => {
      const n = /^triple/i.test(match) ? 3 : 2;
      return Array.from({ length: n }, () => digitWord).join(" ");
    },
  );
}

function formatDigits(digits) {
  if (digits.length === 9) return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (digits.length >= 13 && digits.length <= 19) return digits.replace(/(.{4})/g, "$1-").replace(/-$/, "");
  return digits;
}

export function normalizeSpokenPii(rawText = "") {
  let out = expandSpokenRepeats(rawText);
  let convertedRuns = 0;
  const phoneticMatches = [];

  out = out.replace(
    /\b([a-z0-9]+(?:\s+dot\s+[a-z0-9]+)*)\s+at\s+([a-z0-9]+(?:\s+dot\s+[a-z0-9]+)+)\b/gi,
    (_, local, domain) => {
      convertedRuns += 1;
      const l = local.trim().replace(/\s+dot\s+/gi, ".").replace(/\s+/g, "");
      const d = domain.trim().replace(/\s+dot\s+/gi, ".").replace(/\s+/g, "");
      return `${l}@${d}`;
    },
  );

  const runRe = new RegExp(`\\b${DIGIT_WORD}(?:[\\s,-]+${DIGIT_WORD}){6,18}\\b`, "gi");
  out = out.replace(runRe, (match, offset) => {
    const tokens = match.toLowerCase().split(/[\s,-]+/).filter(Boolean);
    const digits = tokens.map((t) => DIGIT_WORDS.get(t) || "").join("");
    if (digits.length < 7) return match;
    convertedRuns += 1;
    phoneticMatches.push({ phrase: match, digits, span: [offset, offset + match.length] });
    return formatDigits(digits);
  });

  out = out.replace(
    /\b(social(?:\s+security(?:\s+number)?)?|ssn)\s+(?:is\s+)?(\d{9})\b/gi,
    (_, prefix, digits) => {
      convertedRuns += 1;
      return `${prefix} ${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
    },
  );

  return { normalized: out, converted_runs: convertedRuns, phoneticMatches };
}

function sealNormalized(text, session) {
  const guard = new StreamSealGuard({ session });
  let sealed = "";
  for (let i = 0; i < text.length; i += 12) sealed += guard.push(text.slice(i, i + 12));
  sealed += guard.flush();
  return sealed;
}

export function shieldVoiceTranscript({
  transcript = "",
  locale = "en-US",
  redactSpokenDigits = true,
} = {}) {
  const raw = String(transcript ?? "");
  const norm = redactSpokenDigits ? normalizeSpokenPii(raw) : { normalized: raw, converted_runs: 0, phoneticMatches: [] };
  const session = new SealSession();
  let working = norm.normalized;

  const detectedEntities = [];
  const findings = detect(working);
  for (const f of findings) {
    detectedEntities.push({ type: f.type, span: [f.start, f.end] });
  }

  const digitRuns = working.match(/\d[\d\s.-]{11,22}\d/g) || [];
  for (const run of digitRuns) {
    const digits = run.replace(/\D/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhn(digits) && !detectedEntities.some((e) => e.type === "CARD")) {
      detectedEntities.push({ type: "CARD", span: [working.indexOf(run), working.indexOf(run) + run.length] });
    }
  }

  const phoneCandidates = working.match(/(?:\+?\d[\d\s().-]{8,}\d)/g) || [];
  for (const cand of phoneCandidates) {
    const parsed = parsePhoneNumberFromString(cand, locale.startsWith("en") ? "US" : undefined);
    if (parsed?.isValid()) {
      detectedEntities.push({ type: "PHONE", span: [working.indexOf(cand), working.indexOf(cand) + cand.length] });
    }
  }

  const sanitizedTranscript = sealNormalized(working, session);

  return {
    sanitizedTranscript,
    detectedEntities,
    phoneticMatches: norm.converted_runs,
    normalized: working,
    converted_runs: norm.converted_runs,
    locale,
  };
}

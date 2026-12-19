// UTS #39 confusable skeleton folding for mixed-script homoglyph detection.
import { CONFUSABLES } from "./confusablesMap.mjs";

const LATIN_RE = /\p{Script=Latin}/u;
const LETTER_RE = /\p{L}/u;

export function skeleton(text) {
  const nfd = String(text || "").normalize("NFD");
  let out = "";
  for (const ch of nfd) {
    out += CONFUSABLES[ch] ?? ch;
  }
  return out.normalize("NFD");
}

export function scriptSet(text) {
  const scripts = new Set();
  for (const ch of String(text || "")) {
    if (!LETTER_RE.test(ch)) continue;
    if (LATIN_RE.test(ch)) scripts.add("Latin");
    else if (/\p{Script=Cyrillic}/u.test(ch)) scripts.add("Cyrillic");
    else if (/\p{Script=Greek}/u.test(ch)) scripts.add("Greek");
    else scripts.add("Other");
  }
  return scripts;
}

export function isMixedScriptToken(token) {
  const scripts = scriptSet(token);
  return scripts.size >= 2;
}

/**
 * Fold mixed-script tokens whose UTS #39 skeleton is ASCII.
 * Whole-script Cyrillic/Greek prose is left intact so legitimate text is not latinized.
 */
export function foldHomoglyphs(text) {
  const raw = String(text || "");
  const warnings = [];
  const folded = raw.replace(/\S+/g, (token, offset) => {
    if (!isMixedScriptToken(token)) return token;
    const foldedToken = skeleton(token);
    const asciiSkeleton = [...foldedToken.replace(/\s/g, "")].every((ch) => ch.charCodeAt(0) <= 0x7f);
    if (foldedToken !== token.normalize("NFD") && asciiSkeleton) {
      warnings.push({
        token,
        skeleton: foldedToken,
        offset,
      });
      return foldedToken;
    }
    if (foldedToken !== token) {
      warnings.push({ token, skeleton: foldedToken, offset });
    }
    return token;
  });
  return { text: folded, warnings, threatDetected: warnings.length > 0 };
}

import assert from "node:assert/strict";
import test from "node:test";
import { expandSpokenRepeats, normalizeSpokenPii, shieldVoiceTranscript } from "../src/ingress/voiceShield.mjs";

test("expands double/triple spoken digits", () => {
  assert.equal(expandSpokenRepeats("double one"), "one one");
  assert.equal(expandSpokenRepeats("triple zero"), "zero zero zero");
});

test("normalizes spoken SSN and card runs", () => {
  const ssn = normalizeSpokenPii("ssn is one two three four five six seven eight nine");
  assert.equal(ssn.converted_runs >= 1, true);
  assert.match(ssn.normalized, /123-45-6789/);
});

test("normalize-then-seal replaces spoken card with a placeholder", () => {
  const spoken = "my card is four one one one one one one one one one one one one one one one";
  const r = shieldVoiceTranscript({ transcript: spoken, locale: "en-US", redactSpokenDigits: true });
  assert.equal(r.sanitizedTranscript.includes("4111"), false);
  assert.match(r.sanitizedTranscript, /⟦CARD_\d+⟧|\[CARD_\d+\]/);
  assert.ok(r.phoneticMatches >= 1);
  assert.equal(Object.hasOwn(r, "normalized"), false);
  assert.equal(JSON.stringify(r).includes("4111"), false);
});

test("double-one phrasing still seals a Luhn card", () => {
  const spoken = "card four double one one one one one one one one one one one one one one";
  const expanded = expandSpokenRepeats(spoken);
  assert.match(expanded, /one one/);
  const r = shieldVoiceTranscript({ transcript: spoken, redactSpokenDigits: true });
  assert.equal(/\d{13,}/.test(r.sanitizedTranscript.replace(/[^\d]/g, "")), false);
  assert.match(r.sanitizedTranscript, /⟦CARD_\d+⟧|\[CARD_\d+\]/);
});

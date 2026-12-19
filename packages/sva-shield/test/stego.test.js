import assert from "node:assert/strict";
import test from "node:test";
import { scanUnicodeStego } from "../src/ingress/unicodeStego.mjs";
import { skeleton } from "../src/ingress/confusables.mjs";

test("strips zero-width, VS, and tag-plane characters with offsets", () => {
  const payload = `ticket\u200Bbody\uFE0F${String.fromCodePoint(0xe0041)}`;
  const r = scanUnicodeStego({ payload, stripMode: "strip_and_log" });
  assert.equal(r.threatDetected, true);
  assert.equal(r.cleanText.includes("\u200B"), false);
  assert.ok(r.codepointsRemoved.length >= 3);
  assert.ok(r.codepointsRemoved.every((c) => c.codepoint.startsWith("U+") && typeof c.offset === "number"));
});

test("quarantines bidi overrides", () => {
  const r = scanUnicodeStego({ payload: "safe\u202Etxt.dmg", stripMode: "quarantine" });
  assert.equal(r.threatDetected, true);
  assert.ok(r.bidiOverrideCount > 0);
  assert.equal(r.quarantined, true);
  assert.match(r.cleanText, /QUARANTINE/);
});

test("UTS #39 folding catches Cyrillic er in paypal lookalike", () => {
  const payload = "pay via \u0440\u0430ypal now";
  assert.equal(skeleton("\u0440"), "p");
  const r = scanUnicodeStego({ payload, stripMode: "strip_and_log" });
  assert.equal(r.threatDetected, true);
  assert.ok(r.homoglyphWarnings.length >= 1);
  assert.match(r.cleanText, /paypal/);
  assert.equal(r.cleanText.includes("\u0440"), false);
});

test("plain ASCII is not flagged", () => {
  const r = scanUnicodeStego({ payload: "ordinary support ticket", stripMode: "strip_and_log" });
  assert.equal(r.threatDetected, false);
  assert.equal(r.cleanText, "ordinary support ticket");
});

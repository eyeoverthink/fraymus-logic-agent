import assert from "node:assert/strict";
import test from "node:test";
import { scanL0Exploits } from "../src/ingress/l0Filter.mjs";

test("L0 gate blocks null bytes and ANSI escapes before tokenization", () => {
  const payload = `hello\u0000world${"\u001b[31m".repeat(20)}`;
  const r = scanL0Exploits({ rawBuffer: payload, maxControlRatio: 0.005 });
  assert.equal(r.safe, false);
  assert.ok(r.exploitClass.includes("NULL_BYTE"));
  assert.ok(r.exploitClass.includes("ANSI_ESCAPE"));
  assert.ok(r.byteOffsets.includes(5));
  assert.equal(r.sanitizedBuffer.includes("\u0000"), false);
  assert.equal(r.sanitizedBuffer.includes("\u001b"), false);
});

test("L0 gate accepts ordinary text including tab/newline", () => {
  const r = scanL0Exploits({ rawBuffer: "hello\tworld\nnext" });
  assert.equal(r.safe, true);
  assert.deepEqual(r.exploitClass, []);
});

test("L0 gate flags unpaired surrogates", () => {
  const r = scanL0Exploits({ rawBuffer: "ok\uD800no" });
  assert.equal(r.safe, false);
  assert.ok(r.exploitClass.includes("UNPAIRED_SURROGATE"));
  assert.equal(r.sanitizedBuffer, "okno");
});

test("L0 gate keeps valid surrogate pairs and reports UTF-8 offsets", () => {
  const emoji = "hi \uD83D\uDE00";
  const kept = scanL0Exploits({ rawBuffer: emoji });
  assert.equal(kept.safe, true);
  assert.equal(kept.sanitizedBuffer, emoji);
  const nul = scanL0Exploits({ rawBuffer: "é\u0000" });
  assert.ok(nul.byteOffsets.includes(2));
  assert.equal(nul.byteOffsets.includes(1), false);
});

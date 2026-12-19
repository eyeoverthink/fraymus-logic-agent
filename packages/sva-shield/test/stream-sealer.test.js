import assert from "node:assert/strict";
import test from "node:test";
import { StreamSealGuard } from "../src/seal/streamSealGuard.mjs";
import { StreamSealer } from "../src/seal/streamSealer.mjs";

const CARD = "4111-1111-1111-" + "1111";
const SK = "sk-" + "fake".repeat(8);
const EMAIL = "jane.doe@example.com";

test("oversize whitespace-free run fails closed and never emits plaintext", () => {
  const guard = new StreamSealGuard({ maxBuffer: 64 });
  const blob = "Q".repeat(500);
  let out = "";
  for (const c of `lead ${blob} tail`.match(/[\s\S]{1,7}/g)) out += guard.push(c);
  out += guard.flush();
  assert.equal(out.includes("QQQQQQQQ"), false);
  assert.match(out, /^lead ⟦SECRET_\d+⟧/);
  assert.equal(guard.session.unseal(out), `lead ${blob} tail`);
});

test("secret split at every byte boundary is sealed", () => {
  for (const value of [CARD, SK, EMAIL]) {
    const text = `before ${value} after`;
    for (let cut = 1; cut < text.length; cut++) {
      const guard = new StreamSealGuard();
      let sealed = guard.push(text.slice(0, cut));
      sealed += guard.push(text.slice(cut));
      sealed += guard.flush();
      assert.equal(sealed.includes(value), false, `leaked ${value} at ${cut}: ${sealed}`);
      assert.equal(guard.session.unseal(sealed), text);
    }
  }
});

test("per-byte chunking of a mixed corpus never leaks", () => {
  const corpus = `mail ${EMAIL} card ${CARD} key ${SK}`;
  const guard = new StreamSealGuard();
  let sealed = "";
  for (const ch of corpus) sealed += guard.push(ch);
  sealed += guard.flush();
  assert.equal(sealed.includes(EMAIL), false);
  assert.equal(sealed.includes(CARD), false);
  assert.equal(sealed.includes(SK), false);
  assert.equal(guard.session.unseal(sealed), corpus);
});

test("stateful stream API holds across chunks and flushes on isFinal", () => {
  const sealer = new StreamSealer();
  const a = sealer.sealStream({ streamId: "st_01", chunk: "key sk-live-98a", isFinal: false, lookaheadBytes: 64 });
  assert.equal(typeof a.emittedChunk, "string");
  assert.equal(typeof a.heldBufferBytes, "number");
  assert.ok(Array.isArray(a.sealedTokens));
  assert.equal(typeof a.roundTripChecksum, "string");
  const b = sealer.sealStream({ streamId: "st_01", chunk: "7b6c5d4e3f2a1908", isFinal: true });
  const combined = a.emittedChunk + b.emittedChunk;
  assert.equal(combined.includes("sk-live-98a7b6c5d4e3f2a1908"), false);
  assert.equal(b.roundTripOk, true);
  assert.equal(sealer.unseal("st_01", combined).includes("sk-live-98a7b6c5d4e3f2a1908"), true);
  assert.throws(() => sealer.sealStream({ streamId: "st_01", chunk: "more", isFinal: false }), /closed/);
  sealer.closeStream("st_01");
  assert.throws(() => sealer.unseal("st_01", combined), /unknown or expired/i);
});

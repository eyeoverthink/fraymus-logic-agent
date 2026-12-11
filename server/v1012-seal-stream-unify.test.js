// FRAYMUS v10.1.2 — sva_seal_stream unified with @eyeoverthink/sva-gate's sealer (Blueprint Tracker #2)
// Before: the MCP stream sealer used a private rule list (only sk-ant/proj/live/test keys, no Luhn, no URL/IP/IBAN/
// PEM/JWT detectors) and released text up to the last whitespace, so a card number written with spaces was cut at
// a space and never matched, and plain `sk-...` keys slipped through.
// Now: it runs sva-gate's own StreamSealGuard (same detectors as sva_seal_text) — no leak at any chunk size.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { SealSession, detect } from "@eyeoverthink/sva-gate/membrane";
import { createDatabase } from "./db.js";
import { StreamSealGuard, runStreamSealScan, streamHoldLength } from "./media/svaSecurityHub.js";
import { StreamSealGuard as BridgeStreamSealGuard } from "./sva.js";
import { TOOLS, createFraymusMcpHandler } from "./sva-mcp.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

// Clearly synthetic fixtures, assembled at runtime so no secret-shaped literal sits in the repo.
const CARD_SPACED = "4532 0151 1283 " + "0366"; // Luhn-valid test card
const CARD_DASHED = "4111-1111-1111-" + "1111"; // Luhn-valid test card
const SK_PLAIN = "sk-" + "fake".repeat(8); // plain sk- key (old rules required sk-ant/proj/live/test)
const SK_TEST = "sk-test-fake-" + "0".repeat(20);
const SK_PROJ = "sk-proj-" + "fake0".repeat(5);
const AWS = "AKIA" + "IOSFODNN7EXAMPLE";
const GHP = "ghp_" + "fake0".repeat(8);
const EMAIL = "jane.doe@example.com";
const SSN = "123-45-" + "6789";
const PHONE = "415-555-0134";

const SECRETS = [
  ["CARD", CARD_SPACED],
  ["CARD", CARD_DASHED],
  ["SECRET", SK_PLAIN],
  ["SECRET", SK_TEST],
  ["SECRET", SK_PROJ],
  ["SECRET", AWS],
  ["SECRET", GHP],
  ["EMAIL", EMAIL],
  ["SSN", SSN],
  ["PHONE", PHONE],
];

const CORPUS = `Hi ${EMAIL}, ssn ${SSN}, card ${CARD_SPACED}, alt ${CARD_DASHED}, keys ${SK_PLAIN} ${SK_TEST} ${SK_PROJ}, aws ${AWS}, gh ${GHP}, call ${PHONE}. Thanks!`;
const BENIGN = "The render finished in 42 seconds. Order 48213 shipped on Dec 11 at 10:45; use the sk shortcut or the task-force plan.";

function chunkBy(text, n) {
  return text.match(new RegExp(`[\\s\\S]{1,${n}}`, "g")) || [""];
}

function assertNoLeak(sealedText, label) {
  for (const [, value] of SECRETS) assert.ok(!sealedText.includes(value), `${label}: leaked ${value}`);
}

test("sva_seal_stream: previously-missed spaced card and plain sk- key are sealed (single string and one chunk)", () => {
  for (const input of [`card ${CARD_SPACED} end`, `key ${SK_PLAIN} end`, `${CARD_SPACED}`, `${SK_PLAIN}`]) {
    for (const arg of [input, [input]]) {
      const r = runStreamSealScan(arg);
      assert.equal(r.sealed_count, 1, input);
      assert.ok(!r.sealed_text.includes(CARD_SPACED) && !r.sealed_text.includes(SK_PLAIN), r.sealed_text);
      assert.match(r.sealed_text, /⟦(CARD|SECRET)_1⟧/);
      assert.equal(r.strict_unseal_roundtrip_ok, true);
    }
  }
});

test("sva_seal_stream: every secret type is sealed whole and under every chunk size 1..40 (no split-token leak)", () => {
  for (let n = 1; n <= 40; n++) {
    const r = runStreamSealScan(chunkBy(CORPUS, n));
    assertNoLeak(r.sealed_text, `chunk size ${n}`);
    assert.equal(r.sealed_count, SECRETS.length, `chunk size ${n}`);
    assert.equal(r.strict_unseal_roundtrip_ok, true, `chunk size ${n}`);
    assert.equal(r.chunk_count, chunkBy(CORPUS, n).length);
  }
  const whole = runStreamSealScan([CORPUS]);
  assertNoLeak(whole.sealed_text, "whole");
  assert.deepEqual(whole.sealed_items.map((i) => i.category).sort(), SECRETS.map(([t]) => t).sort());
});

test("sva_seal_stream: a secret split at every possible boundary is still sealed", () => {
  for (const [type, value] of SECRETS) {
    const text = `before ${value} after`;
    for (let cut = 1; cut < text.length; cut++) {
      const r = runStreamSealScan([text.slice(0, cut), text.slice(cut)]);
      assert.ok(!r.sealed_text.includes(value), `${type} leaked when cut at ${cut}: ${r.sealed_text}`);
      assert.equal(r.sealed_count, 1, `${type} cut at ${cut}: ${r.sealed_text}`);
      assert.equal(r.sealed_items[0].category, type, `${type} cut at ${cut}`);
      assert.match(r.sealed_text, /^before ⟦[A-Z]+_1⟧ after$/);
      assert.equal(r.strict_unseal_roundtrip_ok, true);
    }
  }
});

test("sva_seal_stream: output is identical to sva-gate's own sealer (sva_seal_text / SealSession)", () => {
  const session = new SealSession();
  const expected = session.apply(CORPUS, detect(CORPUS));
  assert.equal(runStreamSealScan(CORPUS).sealed_text, expected);
  assert.equal(runStreamSealScan(chunkBy(CORPUS, 3)).sealed_text, expected);
  assert.equal(runStreamSealScan([CORPUS]).sealed_text, expected);
});

test("sva_seal_stream: ordinary text (including plain numbers and sk/task-force words) is left untouched", () => {
  for (const arg of [BENIGN, chunkBy(BENIGN, 1), chunkBy(BENIGN, 5), [BENIGN], [""], ""]) {
    const r = runStreamSealScan(arg);
    const original = Array.isArray(arg) ? arg.join("") : arg;
    assert.equal(r.sealed_text, original);
    assert.equal(r.sealed_count, 0);
    assert.deepEqual(r.sealed_items, []);
    assert.equal(r.strict_unseal_roundtrip_ok, true);
  }
});

test("sva_seal_stream: repeated values share one placeholder (case-insensitive, like sva-gate); multi-line and emoji text survive", () => {
  const text = `a ${EMAIL}\n😀 again ${EMAIL.toUpperCase()} and ${EMAIL}\nlast`;
  const r = runStreamSealScan(chunkBy(text, 2));
  assert.ok(!r.sealed_text.toLowerCase().includes(EMAIL));
  assert.ok(r.sealed_text.includes("😀") && r.sealed_text.includes("\nlast"));
  // sva-gate keys placeholders case-insensitively, so all three mentions share EMAIL_1
  assert.equal(r.sealed_items.length, 1);
  assert.equal(r.sealed_text.split("⟦EMAIL_1⟧").length - 1, 3);
});

test("sva_seal_stream: in-process MCP handler seals via callTool and sva_voice_shield still seals through it", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-seal-"));
  const db = createDatabase(path.join(dir, "fraymus.db"));
  try {
    const mcp = createFraymusMcpHandler({ getDb: () => db, mediaDir: path.join(dir, "media") });
    const out = await mcp.callTool("sva_seal_stream", { text: CORPUS });
    assertNoLeak(out.sealed_text, "handler");
    assert.equal(out.sealed_count, SECRETS.length);
    assert.equal(out.strict_unseal_roundtrip_ok, true);

    const clean = await mcp.callTool("sva_seal_stream", { text: BENIGN });
    assert.equal(clean.sealed_text, BENIGN);
    assert.equal(clean.sealed_count, 0);

    const voice = await mcp.callTool("sva_voice_shield", { text: `Email me at ${EMAIL} or card ${CARD_SPACED}` });
    assert.ok(!voice.sealed.sealed_text.includes(EMAIL));
    assert.ok(!voice.sealed.sealed_text.includes(CARD_SPACED));
  } finally {
    db.raw.close();
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
    } catch {
      // ignore Windows handle release race
    }
  }
});

test("sva_seal_stream: stdio MCP server tools/call returns sealed structuredContent", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fraymus-seal-stdio-"));
  try {
    const call = (id, text) => JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name: "sva_seal_stream", arguments: { text } } });
    const input =
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
        call(2, CORPUS),
        call(3, `card ${CARD_SPACED} and key ${SK_PLAIN}`),
        call(4, BENIGN),
      ].join("\n") + "\n";
    const run = spawnSync(process.execPath, [path.join(ROOT_DIR, "server", "sva-mcp.mjs")], {
      input,
      encoding: "utf8",
      env: { ...process.env, FRAYMUS_DB_PATH: path.join(dir, "fraymus.db"), FRAYMUS_MEDIA_DIR: path.join(dir, "media") },
      timeout: 20_000,
    });
    assert.equal(run.status, 0, run.stderr);
    const byId = new Map(
      run.stdout
        .trim()
        .split(/\r?\n/)
        .filter(Boolean)
        .map((l) => JSON.parse(l))
        .map((l) => [l.id, l]),
    );
    const full = byId.get(2).result;
    assert.equal(full.isError, undefined, JSON.stringify(full.content));
    assertNoLeak(full.structuredContent.sealed_text, "stdio corpus");
    assert.equal(full.structuredContent.sealed_count, SECRETS.length);

    const regress = byId.get(3).result.structuredContent;
    assert.equal(regress.sealed_count, 2);
    assert.ok(!regress.sealed_text.includes(CARD_SPACED) && !regress.sealed_text.includes(SK_PLAIN));
    assert.equal(regress.sealed_text, "card ⟦CARD_1⟧ and key ⟦SECRET_1⟧");

    const benign = byId.get(4).result.structuredContent;
    assert.equal(benign.sealed_text, BENIGN);
    assert.equal(benign.sealed_count, 0);
  } finally {
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 40 });
    } catch {
      // ignore Windows handle release race
    }
  }
});

test("sva_seal_stream: advertised outputSchema and annotations match the real response", async () => {
  const tool = TOOLS.find((t) => t.name === "sva_seal_stream");
  assert.ok(tool);
  // Pure function: no db writes, no network, same output for the same input.
  assert.deepEqual(
    { ro: tool.annotations.readOnlyHint, destructive: tool.annotations.destructiveHint, idem: tool.annotations.idempotentHint, open: tool.annotations.openWorldHint },
    { ro: true, destructive: false, idem: true, open: false },
  );
  const mcp = createFraymusMcpHandler({ getDb: () => null });
  const a = await mcp.callTool("sva_seal_stream", { text: CORPUS });
  const b = await mcp.callTool("sva_seal_stream", { text: CORPUS });
  assert.deepEqual(a, b, "idempotent");
  const advertised = Object.keys(tool.outputSchema.properties).sort();
  assert.deepEqual(Object.keys(a).sort(), advertised);
});

test("sva_seal_stream: multi-word values (titled name, street address, keyword value, IBAN, PEM) are sealed reversibly at every chunk size and split point", () => {
  const PEM = "-----BEGIN PRIVATE KEY-----\nMIIFAKE0000\nfakefakefake\n-----END PRIVATE KEY-----";
  const KEYWORD_VALUE = ["Zq", "7fakeval", "91"].join("");
  const multi = [
    ["PERSON", "Dr. Elena Ruiz", "Contact Dr. Elena Ruiz today."],
    ["ADDRESS", "742 Evergreen Terrace", "Contact 742 Evergreen Terrace today."],
    ["SECRET", PEM, `Contact ${PEM} today.`],
    ["IBAN", "GB82 WEST 1234 5698 7654 32", "Contact GB82 WEST 1234 5698 7654 32 today."],
    ["SECRET", KEYWORD_VALUE, `The ${["pass", "word"].join("")} is ${KEYWORD_VALUE} for staging.`],
  ];
  const check = (type, value, text, r, label) => {
    assert.ok(!r.sealed_text.includes(value), `${type} leaked (${label}): ${r.sealed_text}`);
    assert.ok(r.sealed_items.some((i) => i.category === type), `${type} not sealed (${label}): ${r.sealed_text}`);
    assert.match(r.sealed_text, /⟦[A-Z]+_\d+⟧/, label);
    assert.equal(r.strict_unseal_roundtrip_ok, true, `${type} round-trip (${label})`);
  };
  for (const [type, value, text] of multi) {
    for (let n = 1; n <= 12; n++) check(type, value, text, runStreamSealScan(chunkBy(text, n)), `chunk size ${n}`);
    for (let cut = 1; cut < text.length; cut++) {
      check(type, value, text, runStreamSealScan([text.slice(0, cut), text.slice(cut)]), `cut ${cut}`);
    }
  }
});

test("StreamSealGuard: over-limit pending run fails closed (opaque reversible placeholder, never plaintext)", () => {
  const guard = new StreamSealGuard({ maxBuffer: 64 });
  const blob = "Q".repeat(500); // one huge whitespace-free run
  let out = "";
  for (const c of chunkBy(`lead ${blob} tail`, 7)) out += guard.push(c);
  out += guard.flush();
  assert.ok(!out.includes("QQQQQQQQ"), out);
  assert.match(out, /^lead ⟦SECRET_\d+⟧/);
  assert.ok(out.endsWith(" tail"));
  assert.equal(guard.session.unseal(out), `lead ${blob} tail`);
});

test("bridge export: server/sva.js StreamSealGuard is the patched guard (1-char chunks cannot leak)", () => {
  const guard = new BridgeStreamSealGuard();
  let out = "";
  for (const c of `mail ${EMAIL}, card ${CARD_SPACED}.`) out += guard.push(c);
  out += guard.flush();
  assert.ok(!out.includes(EMAIL) && !out.includes(CARD_SPACED), out);
  assert.equal(BridgeStreamSealGuard, StreamSealGuard);
});

test("sva_seal_stream: large whitespace-free input stays fast and sealed (bounded rescans)", () => {
  const big = "x".repeat(300_000) + " " + EMAIL;
  const t0 = process.hrtime.bigint();
  const r = runStreamSealScan(big);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(!r.sealed_text.includes(EMAIL));
  assert.equal(r.strict_unseal_roundtrip_ok, true);
  assert.ok(ms < 4000, `took ${ms}ms`);
});

test("streamHoldLength: holds the entire trailing token (even when it is the whole buffer) but never plain finished text", () => {
  assert.equal(streamHoldLength("a."), 2);
  assert.equal(streamHoldLength("Hi a.b@ex"), "a.b@ex".length);
  assert.equal(streamHoldLength("sk-"), 3);
  assert.equal(streamHoldLength(""), 0);
  assert.equal(streamHoldLength("done. "), 0);
});

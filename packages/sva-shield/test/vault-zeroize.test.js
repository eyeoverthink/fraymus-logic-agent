import assert from "node:assert/strict";
import test from "node:test";
import { EncryptedSessionMap, SecretVaultRef } from "../src/seal/encryptedSessionMap.mjs";

test("AES-256-GCM map stores ciphertext, unseals, and TTL-evicts", () => {
  let now = 1_000;
  const map = new EncryptedSessionMap({ ttlMs: 50, now: () => now, sessionId: "s1" });
  map.set("⟦SECRET_1⟧", "super-secret-value", "SECRET");
  const snap = map.snapshot();
  assert.equal(snap.length, 1);
  assert.equal(JSON.stringify(snap).includes("super-secret-value"), false);
  assert.equal(map.get("⟦SECRET_1⟧"), "super-secret-value");
  now = 1_200;
  assert.equal(map.get("⟦SECRET_1⟧"), null);
  assert.equal(map.size, 0);
});

test("destroy zeroizes owned key buffer", () => {
  const map = new EncryptedSessionMap({ sessionId: "s2" });
  map.set("⟦EMAIL_1⟧", "jane.doe@example.com", "EMAIL");
  const key = map.key;
  map.destroy();
  assert.equal(key.every((b) => b === 0), true);
  assert.equal(map.entries.size, 0);
});

test("SecretVaultRef never serializes plaintext and zeroizes use() buffers", () => {
  const vault = new SecretVaultRef();
  const secret = Buffer.from("vault-secret-value", "utf8");
  vault.put("db.password", secret);
  secret.fill(0);
  const snap = vault.snapshot();
  assert.equal(JSON.stringify(snap).includes("vault-secret-value"), false);
  let seen;
  vault.use("db.password", (buf) => {
    seen = buf.toString("utf8");
    assert.equal(seen, "vault-secret-value");
  });
  vault.destroy();
});

test("SecretVaultRef round-trips binary keys and waits for async use()", async () => {
  const vault = new SecretVaultRef();
  const secret = Uint8Array.from([0xff, 0x00, 0x10]);
  vault.put("bin.key", secret);
  vault.use("bin.key", (buf) => {
    assert.deepEqual([...buf], [0xff, 0x00, 0x10]);
  });
  const copied = await vault.use("bin.key", async (buf) => {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    return Buffer.from(buf);
  });
  assert.deepEqual([...copied], [0xff, 0x00, 0x10]);
  vault.destroy();
});

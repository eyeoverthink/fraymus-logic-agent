// AES-256-GCM in-memory unseal map with TTL eviction.
// Buffer.fill(0) applies to Buffer/Uint8Array material this class owns.
// JavaScript strings cannot be reliably zeroized.
import crypto from "node:crypto";

function zeroize(buf) {
  if (buf && typeof buf.fill === "function") buf.fill(0);
}

export class EncryptedSessionMap {
  constructor({ ttlMs = 15 * 60 * 1000, now = () => Date.now(), sessionId = "session" } = {}) {
    this.ttlMs = ttlMs;
    this.now = now;
    this.sessionId = String(sessionId);
    this.key = crypto.randomBytes(32);
    this.entries = new Map();
  }

  set(placeholder, value, type = "SECRET", { evict = true } = {}) {
    if (evict) this.evictExpired();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", this.key, iv);
    cipher.setAAD(Buffer.from(`${this.sessionId}:${placeholder}`, "utf8"));
    const plain = Buffer.from(String(value), "utf8");
    const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
    const tag = cipher.getAuthTag();
    zeroize(plain);
    const prev = this.entries.get(placeholder);
    if (prev) {
      zeroize(prev.iv);
      zeroize(prev.tag);
      zeroize(prev.ciphertext);
    }
    this.entries.set(placeholder, {
      iv,
      tag,
      ciphertext,
      type,
      expiresAt: this.now() + this.ttlMs,
    });
  }

  get(placeholder) {
    this.evictExpired();
    const rec = this.entries.get(placeholder);
    if (!rec) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", this.key, rec.iv);
    decipher.setAAD(Buffer.from(`${this.sessionId}:${placeholder}`, "utf8"));
    decipher.setAuthTag(rec.tag);
    const plain = Buffer.concat([decipher.update(rec.ciphertext), decipher.final()]);
    const value = plain.toString("utf8");
    zeroize(plain);
    rec.expiresAt = this.now() + this.ttlMs;
    return value;
  }

  touchAll() {
    const expiresAt = this.now() + this.ttlMs;
    for (const rec of this.entries.values()) rec.expiresAt = expiresAt;
  }

  evictExpired() {
    const t = this.now();
    for (const [placeholder, rec] of this.entries) {
      if (rec.expiresAt <= t) {
        zeroize(rec.iv);
        zeroize(rec.tag);
        zeroize(rec.ciphertext);
        this.entries.delete(placeholder);
      }
    }
    return this.entries.size;
  }

  snapshot() {
    this.evictExpired();
    return [...this.entries.entries()].map(([placeholder, rec]) => ({
      placeholder,
      type: rec.type,
      ciphertextBytes: rec.ciphertext.length,
      expiresAt: rec.expiresAt,
    }));
  }

  destroy() {
    for (const rec of this.entries.values()) {
      zeroize(rec.iv);
      zeroize(rec.tag);
      zeroize(rec.ciphertext);
    }
    this.entries.clear();
    zeroize(this.key);
  }

  get size() {
    this.evictExpired();
    return this.entries.size;
  }
}

export class SecretVaultRef {
  constructor({ ttlMs = 15 * 60 * 1000 } = {}) {
    this.map = new EncryptedSessionMap({ ttlMs, sessionId: "vault" });
    this.provider = "memory_aead";
  }

  put(vaultKeyId, secret) {
    const buf = Buffer.isBuffer(secret) || secret instanceof Uint8Array
      ? Buffer.from(secret)
      : Buffer.from(String(secret), "utf8");
    const encoded = buf.toString("base64");
    buf.fill(0);
    this.map.set(String(vaultKeyId), encoded, "VAULT");
    return { vaultKeyId: String(vaultKeyId), provider: this.provider };
  }

  use(vaultKeyId, fn) {
    const encoded = this.map.get(String(vaultKeyId));
    if (encoded == null) throw new Error("Unknown vault handle");
    const buf = Buffer.from(encoded, "base64");
    let result;
    try {
      result = fn(buf);
    } catch (err) {
      buf.fill(0);
      throw err;
    }
    if (result && typeof result.then === "function") {
      return Promise.resolve(result).finally(() => {
        buf.fill(0);
      });
    }
    buf.fill(0);
    return result;
  }

  snapshot() {
    return {
      provider: this.provider,
      handles: this.map.snapshot().map((h) => h.placeholder),
    };
  }

  destroy() {
    this.map.destroy();
  }
}

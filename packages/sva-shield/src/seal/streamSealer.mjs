// Stateful split-token stream sealer with encrypted session maps.
import crypto from "node:crypto";
import { SealSession, detect } from "@eyeoverthink/sva-gate/membrane";
import { StreamSealGuard } from "./streamSealGuard.mjs";
import { EncryptedSessionMap } from "./encryptedSessionMap.mjs";

export class StreamSealer {
  constructor({ ttlMs = 15 * 60 * 1000, maxBuffer = 4096, now } = {}) {
    this.ttlMs = ttlMs;
    this.maxBuffer = maxBuffer;
    this.now = now;
    this.streams = new Map();
  }

  _state(streamId, lookaheadBytes) {
    const id = String(streamId || "");
    if (!id) throw new Error("streamId is required");
    let state = this.streams.get(id);
    if (!state) {
      const session = new SealSession();
      const maxBuffer = Number.isFinite(lookaheadBytes) && lookaheadBytes > 0
        ? Math.max(lookaheadBytes, 64)
        : this.maxBuffer;
      state = {
        session,
        guard: new StreamSealGuard({ session, maxBuffer }),
        vault: new EncryptedSessionMap({ ttlMs: this.ttlMs, now: this.now, sessionId: id }),
        synced: new Set(),
        originalHash: crypto.createHash("sha256"),
        restoredHash: crypto.createHash("sha256"),
        closed: false,
        lastTouch: Date.now(),
      };
      this.streams.set(id, state);
    }
    return state;
  }

  _syncVault(state) {
    state.vault.evictExpired();
    for (const [placeholder, rec] of state.session.byPlaceholder) {
      if (state.synced.has(placeholder)) continue;
      state.vault.set(placeholder, rec.value, rec.type, { evict: false });
      state.synced.add(placeholder);
    }
    state.vault.touchAll();
  }

  sealStream({ streamId, chunk = "", isFinal = false, lookaheadBytes } = {}) {
    this.evictExpired();
    const state = this._state(streamId, lookaheadBytes);
    if (state.closed) throw new Error("Stream is closed");
    const piece = String(chunk ?? "");
    state.originalHash.update(piece);
    let emitted = state.guard.push(piece);
    if (isFinal) emitted += state.guard.flush();
    state.restoredHash.update(state.session.unseal(emitted));
    state.lastTouch = Date.now();
    this._syncVault(state);

    const heldBufferBytes = Buffer.byteLength(state.guard.buffer + (state.guard.oversize || ""), "utf8");
    const sealedTokens = [...state.session.byPlaceholder.keys()];
    const roundTripChecksum = state.originalHash.copy().digest("hex");

    const result = {
      emittedChunk: emitted,
      heldBufferBytes,
      sealedTokens,
      roundTripChecksum,
    };

    if (isFinal) {
      result.roundTripOk = roundTripChecksum === state.restoredHash.copy().digest("hex");
      state.closed = true;
    }
    return result;
  }

  unseal(streamId, text) {
    const state = this.streams.get(String(streamId || ""));
    if (!state) throw new Error("Unknown or expired stream");
    let out = String(text ?? "");
    for (const placeholder of state.session.byPlaceholder.keys()) {
      const value = state.vault.get(placeholder);
      if (value != null) out = out.split(placeholder).join(value);
    }
    return out;
  }

  closeStream(streamId) {
    const state = this.streams.get(String(streamId || ""));
    if (!state) return;
    state.vault.destroy();
    this.streams.delete(String(streamId));
  }

  evictExpired() {
    const t = Date.now();
    for (const [id, state] of this.streams) {
      if (t - state.lastTouch > this.ttlMs) {
        state.vault.destroy();
        this.streams.delete(id);
      }
    }
  }
}

const defaultSealer = new StreamSealer();

export function sealStream(args) {
  return defaultSealer.sealStream(args);
}

export function sealText(text) {
  const session = new SealSession();
  const findings = detect(String(text || ""));
  const sealed = findings.length ? session.apply(String(text || ""), findings) : String(text || "");
  return {
    sealedText: sealed,
    sealedCount: findings.length,
    roundTripOk: session.unseal(sealed) === String(text || ""),
    session,
  };
}

export { StreamSealGuard };

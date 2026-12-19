# @eyeoverthink/sva-shield

PRD-02 security middleware extracted from `fraymus-logic-agent`. Self-hostable, no paid services, not published to npm.

Live MCP tools in `server/sva-mcp.mjs` keep their existing schemas. This package exposes the PRD-02 contracts under distinct library names (`sva_shield_*`) so callers can adopt them without breaking the live CVE scanner, HMAC replay lab, or whole-string `sva_seal_stream`.

## What it owns

- Pre-tokenizer L0 byte gate (null bytes, ANSI/C0 controls) — distinct from the live L0 CVE pattern scanner
- Unicode stego strip + UTS #39 confusables folding
- Voice normalize-then-seal, including `double` / `triple` spoken digits
- Stateful `streamId` / `chunk` / `isFinal` sealing on the patched fail-closed `StreamSealGuard`
- AES-256-GCM in-memory unseal map with TTL eviction
- Path jail, SSRF pin + redirect re-validation, path-stripping error reports, ALLOW / REQUIRE_HUMAN_VETO / DENY auto-review
- 14-vector prompt/policy red-team suite — distinct from the live HMAC-SHA256 replay lab

## Honest limits

- `Buffer.fill(0)` zeroizes `Buffer` / `Uint8Array` secrets this package owns. JavaScript strings are immutable; heap-flatness after GC is not claimed.
- Ingress detectors are heuristic. Invisible characters can be legitimate in some scripts; quarantine mode exists for that reason.
- Path jail is check-then-use (`realpath`); a concurrent symlink swap remains a TOCTOU race.

## Test

```bash
cd packages/sva-shield
npm install
npm test
```

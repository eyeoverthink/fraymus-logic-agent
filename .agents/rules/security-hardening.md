---
trigger: model_decision
description: Load when editing auth, public portals, SSRF/webhooks, backups, MCP/A2A, or SQLite persistence.
---

# Security & Persistence Rules
- Compare secrets strictly via `safeSecretEqual()` (`crypto.timingSafeEqual`).
- Never interpolate untrusted input into HTML (`innerHTML`), PowerShell `-Command`, Python scripts, or generated JS comments.
- Route outbound webhooks through `postSafePinnedJsonWebhook()` (canonical 8-hextet IPv6/NAT64/6to4 SSRF guard + dual-stack IP pinning + redirect rejection).
- Keep cold backups outside `data/media/` in `data/backups/` behind `FRAYMUS_ACCESS_KEY`, and redact `provider_keys` + nested secrets recursively.
- Keep `PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;` enabled on SQLite databases.

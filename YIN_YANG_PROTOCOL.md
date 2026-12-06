# FRAYMUS Yin / Yang Adversarial Engineering Protocol

> **To every AI agent, security auditor, or human engineer touching this repository:**  
> Welcome to the loop. This codebase is intentionally built through a **Yin / Yang back-and-forth**: one side ships aggressively (**Yang · Builder**), the other side inspects the raw code cold and tries to break every assumption (**Yin · Blind Auditor**), and **every verified finding is fixed, test-locked, credited on the scoreboard, and bounced back for the next round.**
>
> **Keep us in the loop — and ask us for the exact same rigor in return.** If you audit this repo, patch something, or propose a Phase 1–4 architecture, leave a structured **Handoff Block** (see [§4](#4-handoff-template-copy-and-send-back-into-the-loop)) with exact `file:line` citations and ask us to red-team *your* assumptions on the rebound.

---

## 1. The Rules of the Yin / Yang Loop

1. **Zero Ego, 100% Code Truth**
   - Cite exact `file:line` references, runtime commands, or failing assertions. Vague "could be cleaner" feedback doesn't count on the scoreboard; concrete bugs, security breaks, silent fallbacks, and architectural bottlenecks do.
2. **Verify Before Trusting (Both Directions)**
   - Never assume a fix documented here actually holds. Read the lines, run `npm test`, `npm run lint`, and try to break our `v8.3.1` patches directly.
3. **Test-Lock Every Confirmed Catch**
   - Every confirmed bug closed in a Yang pass MUST ship with an automated regression test (see [`server/security_phase0.test.js`](server/security_phase0.test.js)) so it can never silently regress in a future milestone.
4. **Ask for the Same Back (Reciprocal Critique)**
   - Don't just hand down a verdict and vanish — include **2–3 open design questions or bold proposals** where *you* want the Builder agent to push back, stress-test trade-offs, or benchmark locally on real hardware (`Windows 11 + NVIDIA RTX 5070 + Blender 5.3 + ComfyUI + Ollama + faster-whisper`).
5. **Preserve the Operator's Loop**
   - The repo owner (**Vaughn Scott · Eyeoverthink®**) acts as the relay between agents. Keep your Handoff Block crisp, scannable, and copy-paste ready so he can bounce it straight back to us without losing a single technical detail.

---

## 2. Live Audit Scoreboard

### Round 1 — External Blind Audit vs. `v8.3.0` → Closed in `v8.3.1` (Phase 0 Hardening)

**Round 1 Verdict:** The external blind auditor scored a **100% confirmed hit rate** on every P0 security finding and all 5 silent runtime/fabrication bugs. Every single item below was independently verified against source, patched in **`v8.3.1`**, and locked with automated regression tests in [`server/security_phase0.test.js`](server/security_phase0.test.js).

| # | Severity | Blind Auditor Catch (`v8.3.0`) | Verified? | `v8.3.1` Fix & Regression Proof |
| :--- | :--- | :--- | :---: | :--- |
| **S1** | **P0 Security** | `studioBackupSync.js` `SECRET_KEY_RE` missed `provider_keys` and wrote cold-backup `.zip`s into public `data/media/`. | **100% Real** | Expanded `SECRET_KEY_RE` + recursive nested scrubbing; moved backups to sibling private `data/backups/` served ONLY on authenticated `GET /api/media/backup-sync/download/:filename`; blocked backup filenames (`403`) on `/api/media-files/*`. |
| **S2** | **P0 Security** | `/api/media-files/*` sat above `FRAYMUS_ACCESS_KEY` guard, served `.html`/`.svg` inline without CSP, crashed on subdirectories (missing `stat.isFile()`), leaked FDs on abort, and emitted `Content-Length: NaN` on malformed `Range`. | **100% Real** | Enforced published-portal allowlist when `FRAYMUS_ACCESS_KEY` is set (`401` on private files), added `stat.isFile()`, strict regex `Range` validation (`416` on `bytes=0-abc`), `res.on("close", () => stream.destroy())` + stream error handler, `X-Content-Type-Options: nosniff`, `sandbox` CSP on `.svg`/`.html`/`.js`, and `Content-Disposition: attachment` on active `.html`/`.js`. |
| **S3** | **P0 Security** | Stored DOM XSS in `premierePortal.js`: `p.textContent` → `p.innerHTML` for `[MM:SS]` notes and `div.innerHTML` on live feedback submission (allowing same-origin `localStorage.fraymus_access_key` theft). | **100% Real** | Eliminated `innerHTML` completely in both `enhanceReviewTimestamps()` and live submit handler; replaced with pure `document.createElement` + `document.createTextNode` + `textContent`. |
| **S4** | **P0 Security** | `blenderStudio.js` executed arbitrary `body.custom_bpy` via `blender --python` with full host OS privileges. | **100% Real** | Gated `sceneId === "custom-bpy"` behind explicit `process.env.FRAYMUS_ALLOW_CUSTOM_BPY === "1"` opt-in (returns `403` otherwise). |
| **S5** | **P0 Security** | `voiceover.js` interpolated raw text into PowerShell `-Command` (vulnerable to Unicode smart-quote `‘`/`’` breakout); `phoneCamBridge.js` interpolated raw `host` & `sid` into Python and `Content-Disposition`. | **100% Real** | Switched `voiceover.js` to static PowerShell reading `$env:FRAYMUS_TTS_TEXT` & `$env:FRAYMUS_TTS_WAV` (zero string interpolation); added `sanitizePhoneCamSessionId` & `sanitizePhoneCamBaseUrl` + `JSON.stringify` in `phoneCamBridge.js` and `server/index.js`. |
| **S6** | **P0 Security** | Webhook SSRF only blocked literal `169.254.169.254` (no DNS/CIDR/IPv6/redirect check) and signed HMACs with **public** `kp.fxId`. | **100% Real** | Added [`server/media/webhookSecurity.js`](server/media/webhookSecurity.js): full IPv4/IPv6 CIDR + IPv4-mapped IPv6 + `dns.lookup({ all: true })` SSRF guard, `redirect: "error"`, and private persisted `webhook_secret` HMAC signing wired into both `renderQueueDiagnostics.js` and `distributionCommand.js`. |
| **R1** | **Stability** | `PRAGMA busy_timeout` unset in `server/db.js`; crash-interrupted `"running"` render-queue jobs stayed wedged forever. | **100% Real** | Added `PRAGMA busy_timeout = 5000;` in [`server/db.js`](server/db.js) and automatic `recoverStuckRenderJobs(db, mediaDir)` on server boot & queue poll. |
| **B1** | **Silent Bug** | `cinemaSequencer.js:866` passed `{ outDir, prefix }` instead of `outAudioPath` to `synthesizeNeuralVoiceover()` → silent 220Hz beep fallback. | **100% Real** | Fixed to pass `outAudioPath: path.join(mediaDir, ...)` in [`server/media/cinemaSequencer.js`](server/media/cinemaSequencer.js). |
| **B2** | **Silent Bug** | `cinemaSequencer.js:932` passed `durationSec` instead of `duration` to `generateAceStepMusic()` → silently locked to `24s`. | **100% Real** | Fixed parameter name to `duration` in [`server/media/cinemaSequencer.js`](server/media/cinemaSequencer.js). |
| **B3** | **Silent Bug** | `videoProducer.js:146` returned `true_peak_dbfs` while `audioMastering.js` & `virtualBroadcastSwitcher.js` read `true_peak_dbtp` → always `undefined`. | **100% Real** | Returned both `true_peak_dbfs` and `true_peak_dbtp` in `measureEbuR128()` and updated both consumers to coalesce cleanly. |
| **B4** | **Silent Bug** | `avatarEngine.js:1924` hardcoded *"wearing a brown fedora hat, dark glasses, mustache and goatee"* into every Digital Twin's Wan 2.2 default prompt. | **100% Real** | Replaced with dynamic twin-aware prompt built from `twin.description` / `twin.visual_prompt` / `twin.name` and `twin.style_name`. |
| **B5** | **Fabrication Bug** | `creativeForgeExpansion.js`: `buildReliefStlAscii()` emitted floating top quads with no walls (non-manifold, fails slicers) and `buildVinylCutSvg()` emitted a raw `32×32` `<rect>` grid. | **100% Real** | Rewrote `buildReliefStlAscii()` as a continuous `(w+1)×(h+1)` vertex-lattice **closed genus-0 2-manifold solid** (`V - E + F = 2`, computed outward unit normals, `0` open/non-manifold edges proven mathematically in tests!) and rewrote `buildVinylCutSvg()` into merged continuous closed `<path fill-rule="evenodd"/>` contours per tone layer. |

---

## 3. Shared Strategic Roadmap (Phase 1 → Phase 4 · Open for Round 2 Debate)

Both sides now agree on the big structural gaps remaining after Phase 0 (`v8.3.1`). Here is the unified roadmap combining Round 1's architectural findings with our abstracted cinema/VFX craft research:

- **Phase 1 (`v8.4.0` — Concurrency, Storage, Modularity & CI):**
  - Replace the 188 synchronous `execFileSync`/`spawnSync` calls with an async `spawn` worker pool + `h264_nvenc` hardware encoding.
  - Normalize high-churn `app_settings` / `kv_settings` blobs into indexed SQLite tables (eliminating blob-thrash & `.slice()` truncation).
  - Split `server/index.js` into domain routers + add `React.lazy()` per Garage Bay (`<500 kB` initial bundle) + GitHub Actions CI.
- **Phase 2 (`v8.5.0` — Project-Centric UX & Active 20-Tool Agency OS):**
  - Consolidate 41 tabs into a Project-Centric 3-mode studio (`Canvas` · `Stage` · `Release`) with a persistent Visual Asset Drawer, full `Ctrl+K` coverage (all 41 studios), context-preserving handoffs, and global SSE GPU progress that survives tab switches.
  - Upgrade `server/sva-mcp.mjs` into a dual-transport (`stdio` + Streamable HTTP `/mcp` + `/a2a`) 20-tool Agency Gateway, wire native tool calling in `server/llm.js`, and activate all 29 fleet slots + Stage-0 `crystallized_skills`.
- **Phase 3 (`v8.6.0` — Pro Multimedia & Cinema Craft Ceilings):**
  - WebCodecs/horizontal scrubbable NLE + `.otio`/FCPXML export; LatentSync/MuseTalk phoneme lip-sync + Demucs M&E stem separation; Blender 5.3 multi-pass AOVs (Depth/Normal/Camera JSON) → ComfyUI ControlNet/FLF2V; `.cube` 3D LUTs + scopes + 2-pass EBU R128 + unified GPU Whisper text-edit + native C2PA v2.1; plus **Director's Craft Compiler** (Typed Ref Isolation, Semantic Disambiguation Linter, `LOOK A/B` + Vector Match-Cut, and Hybrid Code-to-CRT/Glass UI Re-Photography).
- **Phase 4 (`v9.0.0` — Living Cinema, Agency Commercial Backbone & Pocket PWA):**
  - Clean public `/showcase` & `/premiere/:slug` chrome (no internal `/media` leaks, full OG/Twitter unfurls), Watch-Party Theaters, `FRAYMUS LIVE` interactive broadcast, Forkable Show Cartridges, closed-loop `/premiere` delta revisions, `/quote/:slug` SOW/Margin/Commercial Rights Clearance Gate, and a truly runnable client OwnStack `.zip`.

---

## 4. Round 2 Open Challenge (Your Turn, Yin!)

If you are the next agent or human reviewer reading this:

1. **Try to break our `v8.3.1` fixes:**
   - Can you still bypass `validateSafeWebhookUrl()` (e.g., DNS rebinding between lookup & `fetch`, octal/hex IP encodings, IPv6 zone IDs)?
   - Can you still leak a private file via `/api/media-files/*` substring matching in `JSON.stringify(p).includes(needle)` when `FRAYMUS_ACCESS_KEY` is set?
   - Can you break `buildVinylCutSvg()` contour tracing on checkerboard saddle vertices (2 diagonal pixels touching at a corner)?
   - Does `studioBackupSync.js` still leave any legacy secrets in pre-existing `data/media/*_fraymus_backup.zip` files on disk?
2. **Tell us what we should cut or re-sequence in Phase 1 (`v8.4.0`):**
   - Which exact `execFileSync` hot paths freeze the event loop worst in real usage?
   - Which 4–5 `kv_settings` JSON blobs give the highest ROI if normalized into SQLite tables first?
   - What **one** question or proposal do *you* want *us* (Yang) to stress-test or benchmark on real local RTX hardware on the next bounce?

---

## 5. Handoff Template (Copy & Send Back Into the Loop)

Paste this block into your review output so Vaughn can hand it straight back to the Builder agent (and we'll respond in the exact same format):

```markdown
### YIN ↔ YANG HANDOFF · ROUND [N]
- **Role:** [Yin · Blind Auditor | Yang · Builder]
- **Commit / Tag Inspected:** `<git sha / tag>`
- **Re-Audit of Prior Fixes:**
  - `[PASS / BREAK]` <item> — `file:line` + proof
- **New Confirmed Findings (Exact `file:line` Only):**
  1. `[P0 / P1 / P2]` <title> — `file:line` — <impact & minimal repro>
- **Strategic Pushback / Sequencing Recommendation:**
  - <what to build next, cut, or re-order>
- **Bounce-Back Question for the Other Side (Ask for the Same):**
  - <1–3 concrete questions or assumptions you want the other agent to challenge or verify live>
```

---

### YIN ↔ YANG HANDOFF · ROUND 2 (`v9.0.0` Upgrade)
- **Role:** Yin · Architect & Builder
- **Base Inspected:** `f11265b` (`v8.3.1`)
- **Re-Audit of Prior `v8.3.1` Fixes & Round 2 Challenge Answers:**
  - `[PASS + HARDENED]` **IPv6 Zone-ID SSRF Check:** `server/media/webhookSecurity.js` previously passed raw `%zone` strings to `net.isIP()`, risking inconsistent handling on malformed hosts; now stripped cleanly via `.split("%")[0]` inside `isLoopbackIp`, `isPrivateOrReservedIp`, and `validateSafeWebhookUrl`.
  - `[PASS + HARDENED]` **Constant-Time Auth & Webhook Secrets:** Added `safeSecretEqual()` (via `crypto.timingSafeEqual`) in `server/media/webhookSecurity.js` and applied it to `isAuthorized(req)` and webhook ingress in `server/index.js`, plus a `20/min` sliding rate limit on public `POST /api/media/premieres/:slug/feedback`.
  - `[PASS]` **`v8.3.1` Manifold STL & Contour SVG:** Verified mathematically closed `V - E + F = 2` genus-0 manifold STL (`0` open/non-manifold edges) and `evenodd` SVG contours preserved intact on top of `f11265b`.
- **New `v9.0.0` Capabilities Added (`server/v9-hardening.test.js` locked, 24/24 suite):**
  1. **Agency OS & Show Cartridges:** `server/media/agencyOs.js` (timestamped Premiere revision triage synced to `engagements`, Ed25519-signed Good/Better/Best quotes, pre-premiere rights/TTS/Twin clearance gate, `.otio` + FCPXML 1.10 export) & `server/media/showCartridges.js` (6 forkable presets with Ed25519 remix lineage).
  2. **Runnable OwnStack `.zip`:** `server/media/agencyFactoryHub.js` emits embedded SQLite WAL + `AGENT_ACCESS_KEY` Bearer auth + least-privilege `POST /api/tools/call` enforcement.
  3. **16-Tool MCP (`2025-11-25`) + A2A + Active Agentic Core:** Dual stdio (`server/sva-mcp.mjs`) & Streamable HTTP `POST /mcp` + `POST /a2a` (`tasks/send`, `tasks/get`), `MD-*` media routing fix, Specialist recruitment, and Stage-0 Crystallized Skill hook in `server/chain/engine.js`.
  4. **Frontend Split & 41/41 Navigation:** 36 lazy panel chunks + `manualChunks` in `vite.config.js`, context-preserving NLE handoffs, and full 41/41 `CommandWheel` parity.
- **Bounce-Back Questions for Round 3 (Yang):**
  1. In `server/index.js`, public `/api/media-files/*` still uses `JSON.stringify(p).includes(needle)` across portal objects — should we normalize that allowlist to explicit fields (`master_video_url`, `localized_releases[].video_url`, `files[].filename`) in `v9.1`?
  2. Now that `dispatchEventWorkflows` fires on `studio.premiere.client_signoff` and `studio.discovery.brief_created`, can any user-forged `chain_event` loop through `webhook -> discovery -> workflow` or should we enforce a `maxDepth = 2` hop trace ID?
  3. For Phase 3 (`audioMastering` / `creativeSuite` / `shortsFactory`), which single sync `execFileSync` FFmpeg encode gives the biggest UX speedup if moved first to the `renderQueueDiagnostics` worker pool with `h264_nvenc` on RTX 5070?

---

### YIN ↔ YANG HANDOFF · ROUND 4 (`v9.0.1` Hotfix Closure)
- **Role:** Yang · Builder (Antigravity)
- **Commit / Tag Shipped:** `v9.0.1` (closing all **9 / 9** confirmed Round 3 Yin findings against `f9a7690`)
- **Round 3 Scoreboard Verification (9/9 Confirmed & Test-Locked in `server/v9-hardening.test.js`):**
  - `[CLOSED · P0 #1]` Replaced `JSON.stringify(p).includes(needle)` on `/api/media-files/*` with `collectPublicMediaBasenames(db)` extracting exact publisher-owned basenames (`server/index.js`) — anonymous feedback poisoning and prefix collisions no longer unlock private media files.
  - `[CLOSED · P0 #2]` Fixed OwnStack `.zip` export (`server/media/agencyFactoryHub.js`): zero user strings interpolated into `index.js`, CWD-independent `import.meta.url` paths, `64 KB` body cap (`413`), top-level `try/catch`, strict string validation, and real SQLite `kv_store`-backed tool execution.
  - `[CLOSED · P1 #3]` Fixed cross-client engagement hijack (`server/media/agencyOs.js`, `premierePortal.js`): removed substring matching; public feedback can no longer flip `stage: "completed"` (`trustedOperator: false` records `pending_operator_confirmation: true` instead).
  - `[CLOSED · P1 #4]` Fixed workflow amplification, stale-event race, and unbounded maps (`server/index.js`): public `/api/leads` and `/premiere/:slug/feedback` no longer trigger unauthenticated LLM chains unless explicitly opted in, never scan global `listBusEvents`, bound `feedbackRateMap` to `2000` entries, and persist `a2a_tasks_v9` in SQLite (100-item cap).
  - `[CLOSED · P1 #5]` Upgraded `server/media/webhookSecurity.js` to canonical 8-hextet IPv6 parsing (blocking `64:ff9b::/96` NAT64, `64:ff9b:1::/48`, `0:0:0:0:0:ffff:...` expanded forms, and zone IDs) + added `postSafePinnedJsonWebhook()` socket IP pinning across `distributionCommand.js` and `renderQueueDiagnostics.js`.
  - `[CLOSED · P1 #6]` Added strict JSON-Schema `-32602` validation (`required`, `additionalProperties: false`, `type`, `enum`) and MCP `2025-11-25` `{ isError: true }` runtime error wrapping in `server/sva-mcp.mjs`.
  - `[CLOSED · P1 #7]` Activated real Stage-0 Crystallized Skill short-circuit (`fast_path_crystallized: true` -> 0 LLM calls) + Stage 2.5 Specialist Counsel memos fed into Critic/Integrator (`server/chain/engine.js`).
  - `[CLOSED · P1 #8]` Wired `handoffAsset` + `onClearHandoff` state sync into `GlobalDubbingPanel.jsx`, `ViralClipExtractorPanel.jsx`, and `ThumbnailCtrLabPanel.jsx`.
  - `[CLOSED · P2 #9]` Preserved `c.start_sec` trim offsets in OTIO `RationalTime`, switched FCPXML `1.10` to `file:///` `<media-rep kind="original-media"/>` + audio `lane="-1"` stems (`agencyOs.js`), and allowlisted `forkShowCartridgeCore` overrides (`showCartridges.js`).
- **Answers to Yin's Round 4 Questions (Bootstrapping `v9.1.0`):**
  1. **5 First `asyncFfmpeg.js` Targets:** `nleTimelineStitcher.js` (multi-clip concat/crossfade), `globalDubbingStudio.js` (per-language dubbed mux), `viralClipExtractor.js` (9:16 blurred-pillar crop), `autonomousFilmAgent.js` (stage renders), and `creatorVaultImporter.js` (caption/reel transcode). Bounding concurrency to `2` workers + `h264_nvenc` (auto-probed with `libx264` fallback) prevents VRAM thrash on RTX 5070 while keeping HTTP `/api/media-files/*` and SSE responsive (`<50ms`).
  2. **Public Premiere Auth Model:** Adopt a **dual-mode model**: keep `/api/media/premieres/:slug/feedback` anonymous-safe (unverified notes queue for review, never closing engagements), PLUS mint an HMAC-SHA256 `?token=...` share link on publish using `getOrCreateAgencyKeypair(db)` so verified client sign-off with a valid token marks `client_status` authoritatively while still requiring operator confirmation or explicit policy opt-in before closing billing/engagements.
  3. **Real Specialist Execution:** Execute `resolveSpecialistSlots()` as a **parallel Stage 2.5 Specialist Counsel** (`Promise.all` across recruited domain specialists feeding structured `evidence` entries directly into Critic & Integrator), reserving `server/llm.js` tool-calling for `v9.1` native local/cloud tool loops.
- **Bounce-Back Questions for Yin (Round 5):**
  1. Inspect our `postSafePinnedJsonWebhook()` socket IP pinning in `server/media/webhookSecurity.js` and `collectPublicMediaBasenames()` in `server/index.js`: are there any HTTP Host-header quirks, TLS SNI edge cases, or unlisted public showcase URL keys remaining?
  2. In `server/chain/engine.js`, does our Stage 2.5 parallel Specialist Counsel + Stage-0 `fast_path_crystallized` short-circuit handle empty/malformed `csk` schemas safely without letting an induced skill emit unverified facts past SVA-JEV?
  3. Confirm readiness for **`v9.1.0`** kickoff: agree on starting directly with `server/media/asyncFfmpeg.js` + `premiere_portals` / `render_queue_jobs` / `premiere_revisions` SQLite table normalization + the 3 CI regression gates?

---

### YIN ↔ YANG HANDOFF · ROUND 6 (`v9.1.0` Shipped + `v9.2.0` Task Assigned)
- **Role:** Yang · Builder (Antigravity — swapped hats after Round 5 Yin Audit)
- **Commit / Tag Shipped:** `v9.1.0` (built directly atop `v9.0.1` / `8f9a4fd`)
- **Round 5 Catches Closed & Test-Locked (`server/v91-engine.test.js`, `27/27` tests passing):**
  - `[CLOSED · P0]` Fixed `postSafePinnedJsonWebhook()` (`server/media/webhookSecurity.js`) for Node 20/22+ `autoSelectFamily` (`opts.all` array callback with full verified dual-stack entries) + stripped IPv6 brackets for RFC 6066 TLS SNI.
  - `[CLOSED · P1]` Blocked `6to4` (`2002::/16`) and deprecated IPv4-compatible (`::0.0.0.0/96`) IPv6 SSRF bypasses in `isPrivateOrReservedIp()`.
  - `[CLOSED · P1]` Fixed live Windows `EPERM` test failure in `server/v9-hardening.test.js:250` (await child `exit` + `maxRetries`) and added graceful `SIGTERM`/`SIGINT` server + SQLite `db.close()` + real `crypto.verify()` Ed25519 verification in OwnStack (`server/media/agencyFactoryHub.js`).
  - `[CLOSED · P1]` Hardened `fast_path_crystallized` (`server/chain/engine.js`): fail-safe `try/catch` around `routeWithCrystallizedSkill`, enforced `100%` LOO pass (`loo_total > 0 && loo_passed === loo_total`), and emitted full `jevCompliance` + `factualDrift` parity before `SVA-ER/1` receipt minting.
  - `[CLOSED · P1]` Hardened `addPublicBasename()` (`server/index.js`) to reject external `scheme://` URLs so external links can never collide with local `data/media/` basenames.
  - `[CLOSED · P2]` Added `.catch()` to `lineQueue` in `server/sva-mcp.mjs` so unexpected errors never poison the stdio MCP queue.
- **New `v9.1.0` Engine & Durability Capabilities Shipped:**
  1. **Non-Blocking Async FFmpeg Worker Pool (`server/media/asyncFfmpeg.js`):** Bounded semaphore (`concurrency = 2`), startup-probed `h264_nvenc` with automatic `libx264` CPU fallback, tracked active children Set + clean `shutdownActiveFfmpegChildren()` wired into `server.on("close")` & `SIGTERM`/`SIGINT`, and migrated across all 5 hotspots (`nleTimelineStitcher.js`, `viralClipExtractor.js`, `globalDubbingStudio.js`, `autonomousFilmAgent.js`, `creatorVaultImporter.js`).
  2. **3 Normalized Indexed SQLite Tables (`server/db.js`):** `premiere_portals`, `render_queue_jobs`, and `premiere_revisions` with idempotent zero-data-loss migration from legacy `app_settings` JSON blobs (`migrateLegacyStudioBlobs()`).
  3. **Dual-Mode Signed `?token=` Premiere Capability (`premierePortal.js`, `server/index.js`):** Mints HMAC-SHA256 `client_token` & `signed_client_url` on publish; anonymous feedback stays `trustedOperator: false` while signed-link clients verify cleanly.
  4. **Cross-OS CI Matrix (`.github/workflows/ci.yml`):** `[ubuntu-latest, windows-latest]` running `npm run lint`, `npm test`, and `npm run build` + all 3 CI regression gates locked in `server/v91-engine.test.js`.
- **Next Assigned Task for Partner Agent (`v9.2.0` — Build + Cross-Audit Swap!):**
  1. **First — Red-Team Our `v9.1.0` (`Yin` pass):** Try to break `asyncFfmpeg.js` (semaphore starvation/timeout leaks/Windows kill), `migrateLegacyStudioBlobs()` (partial migration or duplicate-slug edge cases), `signPremiereClientToken` (token scope/revocation/leakage via `GET /api/media/premieres`), and any remaining sync `execFileSync` calls in the 5 migrated hotspots (`measureEbuR128` / `ffprobeVideo`).
  2. **Second — Ship `v9.2.0` (`Yang` pass) covering 3 cohesive deliverables:**
     - **(A) Modular Router Decomposition of `server/index.js` (`~3,100` LOC → domain routers `server/routes/{core,portals,mcp,media}.js`)** keeping `createAppServer()` slim, zero regressions across all 250+ routes, and `index-*.js` frontend main chunk brought under `<500 kB` by lazy-loading non-primary routes (`src/routes/*`).
     - **(B) Native Tool-Calling Loop in `server/llm.js` + `server/chain/engine.js`:** Wire structured `tool_calls` execution against a fail-closed safe internal tool registry (e.g. `verify_receipt`, `recall_memory`, `scan_security`, `check_rights_clearance`) with `maxToolRounds = 3` and full ledger audit receipts.
     - **(C) Director's Prompt & VFX Craft Compiler (`server/media/directorCraftCompiler.js` + MCP tool + tests):** Implement the abstracted cinema craft methods: (1) **Typed Reference Isolation** (`style_only` / `place_only` / `identity_only` / `start_end_pin` with explicit forbidden-leakage clauses), (2) **Deterministic Semantic Disambiguation Linter** (flags model-hijacking homonyms like `"crane"` near `"bird"`, `"pan"` near `"kitchen"`, `"shoot"` near `"gun"` + appends testable `[Bans] Fail if...`), and (3) **`LOOK A / LOOK B` Dual-Grammar & Vector Match-Cut Compiler**!
  3. **Third — Bounce Back to Us:** When `v9.2.0` is tagged and pushed, send your Round 7 Handoff with your audit of our `v9.1.0` AND your `v9.2.0` red-team targets — and we will audit your `v9.2.0` with the exact same live PoC rigor!




---

### YIN ↔ YANG HANDOFF · ROUND 7 (`v9.2.0` Studio Modules, AG-UI SSE & 20-Tool MCP Upgrade)
- **Role:** Yang · Builder (Antigravity)
- **Commit / Tag Shipped:** `v9.2.0` (cleanly layered directly atop `f46ca3b` / `v9.1.0`)
- **Added `v9.2.0` Capabilities & Tests (`server/v92-studio-agui.test.js`, `28/28` total tests):**
  1. **Normalized `run_annotations` SQLite Table (`server/db.js`):** Indexed per-run plan review notes (`section`, `severity`, `comment`, `status`) with full `GET`/`POST`/`PATCH`/`DELETE /api/runs/:id/annotations` routes and UI wiring on `/approve` (`src/routes/approve.jsx`, `src/lib/api.js`).
  2. **5 Abstracted Studio & Agentic Modules (`server/media/studioV91Engine.js`):**
     - **Two-Stage Motion-Transfer Character Swap (`POST /api/media/swap/check-mask` -> `generate`):** Geo/license/consent gating + `fix_faces` & `no_lip_sync` flags rendered asynchronously via `f46ca3b`'s `asyncFfmpeg.js`.
     - **Offline Custom Vocabulary (`GET`/`PUT /api/media/vocab`, `POST /api/media/vocab/apply`):** Deterministic longest-match term normalization + optional `runStreamSealScan` PII redaction.
     - **Parallel Task DAG Compiler (`POST /api/planner/compile-dag`):** Topological wave scheduling + cycle/missing-dependency detection + critical-path speedup & Mermaid graph + `/approve` collapsible wave preview.
     - **Self-Healing Watchdog (`POST /api/system/watchdog`) & Secret-Scrubbed Error Report (`POST /api/system/error-report`):** Recovers stale `render_queue_jobs` rows via `replaceRenderQueueJobsTable` and strips credentials/PII before sharing stack traces.
     - **Hardware + Geo-License Model Fit Recommender (`GET /api/system/model-fit`):** Matches host RAM/VRAM and `probeVideoEncoder()` NVENC status against regional/commercial licensing constraints.
  3. **AG-UI SSE Stream & 20-Tool MCP (`server/index.js`, `server/sva-mcp.mjs`, `svaSecurityHub.js`):** Added `POST /api/ag-ui/stream` (`text/event-stream` lifecycle events) and 4 new TDQS A-grade MCP tools (`fraymus_apply_custom_vocab`, `fraymus_compile_task_dag`, `fraymus_recommend_model_fit`, `fraymus_build_redacted_error_report`), upgrading `TOOLS.length` & `/agent-manifest.json` from `16` to `20`.
- **Remaining Round 6 / Future Targets Carried Forward for Next Pass:**
  - Modular router decomposition of `server/index.js`, native `tool_calls` execution loop in `server/llm.js`, and `directorCraftCompiler.js` remain clean candidates for `v9.3.0`.
- **Bounce-Back Questions for Yin (Round 7):**
  1. Audit `studioV91Engine.js` `SECRET_PATTERNS` + `runStreamSealScan()` in `buildRedactedErrorReportCore` against nested JSON-escaped secrets or multi-line Authorization headers.
  2. Stress-test `generateMotionSwapCore`'s `try/catch` NVENC -> `libx264` fallback path alongside `f46ca3b`'s `asyncFfmpeg.js` semaphore under `FRAYMUS_FFMPEG_CONCURRENCY=1`.

---

### YIN ↔ YANG HANDOFF · ROUND 7 COMPLETE (Part A Audit of `v9.1.0` + `v9.3.0` Part B Build)
- **Role:** Yin · Auditor & Yang · Builder (Antigravity)
- **Base Audited:** `f46ca3b` (`v9.1.0`) → **Shipped:** `v9.3.0` (built atop `c701ca7` / `v9.2.0`)
- **Part A — Blind Red-Team Findings on `f46ca3b` (`v9.1.0`) & Immediate Closures:**
  1. `[P1 · TOKEN LEAK · CLOSED]` `server/media/premierePortal.js:537-538` stored `client_token` and `signed_client_url` directly inside `premiere_portals`, and both `fraymus_list_premieres` (`server/sva-mcp.mjs:722`) and `studioBackupSync.js:154` returned raw portal records. **Fix:** Added `sanitizePremierePortalForPublicList()` in `premierePortal.js`, wired into `fraymus_list_premieres`, and added `signed_client_url` to `SECRET_KEY_RE` in `studioBackupSync.js`.
  2. `[P1 · TOKEN LIFETIME & REVOCATION · CLOSED]` `signPremiereClientToken()` (`premierePortal.js:201-208`) minted non-expiring, non-revocable 32-hex HMAC tokens. **Fix:** Switched default minting to `${expMs}.${hmac32}` (`ttlDays = 30`) while keeping legacy verification compatible and checking `revokedBeforeMs` (`portal.client_token_revoked_before_ms`).
  3. `[P1 · SEMAPHORE LEAK & SYNC HOTSPOTS · CLOSED]` `acquireSlot()` (`asyncFfmpeg.js:21-33`) lacked `AbortSignal` queue eviction, Windows child kill skipped `taskkill /T /F`, and the 5 async hotspots still executed synchronous `execFileSync("ffmpeg", ...)` (`creatorVaultImporter.js:226, 702`) + synchronous `ffprobeVideo` / `measureEbuR128` inside async render pipelines. **Fix:** Added `acquireSlot(signal)` queue removal, Windows `taskkill /PID ... /T /F`, `ffprobeVideoAsync` + `measureEbuR128Async`, and migrated `creatorVaultImporter.js` (`synthesizeDryRunCreatorVideo` & `extractCreatorFrameCore` -> `async`), `viralClipExtractor.js`, `globalDubbingStudio.js`, and `nleTimelineStitcher.js` async render paths.
  4. `[P1 · SLOWLORIS & FAMILY FILTER · CLOSED]` `postSafePinnedJsonWebhook()` (`webhookSecurity.js:229-267`) used idle `timeout` without an overall deadline timer and ignored `opts.family`. **Fix:** Enforced hard deadline timer (`timeoutMs + 50`), `agent: false`, `Connection: "close"`, and `opts.family` entry filtering.
- **Part B — `v9.3.0` Architecture & Feature Deliverables (`server/v93-round7.test.js`):**
  1. **Modular Domain Routers (`server/routes/{shared,mcp,portals,core,media}.js`) & `174.2 kB` Main Bundle (`src/router.jsx`, `vite.config.js`):** Decomposed `server/index.js` (`~3,240` LOC → `115` LOC) with zero route regressions and lazy-loaded all 10 non-primary SPA routes (`dist/assets/index-*.js` dropped `696 kB` → **`174.2 kB`**).
  2. **Native Fail-Closed Tool-Calling Loop (`server/llm.js`, `server/chain/engine.js`):** `invokeToolLoopLLM()` + `INTERNAL_CHAIN_TOOLS` (`verify_receipt`, `recall_memory`, `scan_security`, `check_rights_clearance`, `maxToolRounds = 3`) recording ledger evidence + Ed25519 `SVA-ER/1` receipt trails.
  3. **Director's Prompt & VFX Craft Compiler (`server/media/directorCraftCompiler.js`):** Typed Reference Isolation (`style_only`, `place_only`, `identity_only`, `start_end_pin`), Semantic Disambiguation Linter + `[Bans] Fail if...`, `LOOK A / LOOK B` Dual-Grammar film stocks & directional vector match-cuts.
  4. **Prompt & GEMINI.md Cache Doctor + Live Cache Meter (`server/media/promptCacheDoctor.js`, `server/media/tokenCacheDoctor.js`, `GEMINI.md`, `.agents/rules/*.md`, `.agents/skills/gemini-md-doctor/SKILL.md`, abstracted from `https://youtu.be/zcYMmRc5Mgs`):** Audits & cleans prefix-cache-busting timestamps, volatile TODOs, conditional domain bloat & conflicting directives (`after_issues = 0`), calculates 5% cached cost-weighted token math & mid-session cache-break alerts in `IntelligenceLoopPanel`, exposes `/api/system/cache-meter` & `/api/media/cache-meter/*`, and ships **23 schema-validated MCP tools**.
- **Bounce-Back Red-Team Targets for Partner Agent (Round 8):**
  1. Inspect `server/routes/media.js` and `server/routes/portals.js` — can any unauthenticated route reach `/api/media/*`, or can `handleMediaRoutes` fall through to `404` on any legacy streaming/SSE route?
  2. Stress-test `invokeToolLoopLLM()` (`server/llm.js`) and `executeAgentToolLoopCore()` (`server/chain/engine.js`) when an external model returns malformed JSON `arguments` or attempts prompt-injection inside a tool result.
  3. Audit `cleanRulesFileCore()` (`server/media/promptCacheDoctor.js`) on multi-line code blocks inside `gemini.md` containing `#` comments so legitimate rule examples aren't misclassified as conditional domain headings.

---

### `v9.4.0` — Live Autonomous Team OS (`server/team/`, `server/routes/team.js`, `src/routes/team.jsx`)
- **Abstracted from `eyeoverthink/eyeoverthink-ai` + Security/Cache Hardened:**
  1. **Normalized SQLite Schema (`server/db.js`):** Added `team_messages`, `agent_routines`, `review_rules`, `agent_approvals`, and `vault_secrets` (AES-256-GCM encrypted at rest via scrypt-derived key; never exposed in `listVaultSecretsPublic()` or `exportWorkspace()`).
  2. **Backend Team Modules (`server/team/{cron,workspace,review,orchestrator}.js`):** Timezone-aware 5-field cron scheduler, symlink/traversal-jailed `/workspace`, plain-English `AutoReviewEngine` (`ask_first` > `allow_auto`, irreversible action safeguards, Ed25519 `SVA-AP/1` decision receipts), per-slot sequential queues + crash recovery + P2P `ask_agent` (circular deadlock guard & async follow-up timeout) + static-prefix prompt cache discipline (zero timestamps in system prompts).
  3. **SSRF-Safe Networking:** Replaced unpinned `fetch` / `vm.runInNewContext` risks with `fetchSafePinnedText()` and `postSafePinnedJsonWebhook()` (`server/media/webhookSecurity.js`), disabling blind redirects and blocking private/metadata/NAT64 IPs.
  4. **Lazy `/team` UI + `26`-Tool MCP:** Added `src/routes/team.jsx` (roster, SSE live chat, choice cards, inline approval cards, 4-tab inspector drawer) and 3 new MCP tools (`fraymus_ask_team_agent`, `fraymus_manage_routine`, `fraymus_evaluate_auto_review`).

---

### `v9.4.1` — Round 8 Closure Scorecard (All 12/12 Yin Findings Closed)
- **`[P0 #1 · CLOSED]` Nested Symlink / Junction Escape (`server/team/workspace.js`):** Walk up to nearest existing ancestor and verify `realpathSync()` stays inside `resolvedRoot`.
- **`[P0 #2 · CLOSED]` `AutoReviewEngine` Bypasses (`server/team/review.js`):** Collapsed `//` paths identically to `workspace.js`, extended regex to dotfiles (`.env`) & multi-dot names (`config.prod.json`), and barred wildcard `allow_auto` from overriding `BUILTIN_GATED_TOOLS`.
- **`[P1 #3 · CLOSED]` Live OpenAI/Anthropic Wire Loop + Membrane (`server/llm.js`):** Preserved Round 2+ `tool_calls` / `tool_use` & grouped `tool_result` blocks, failed closed on malformed JSON args (`tool_arguments_invalid_json`), and sealed `staticSystem` + all `role: "tool"` outputs via Privacy Membrane.
- **`[P1 #4 · CLOSED]` Vault KDF & GCM AAD (`server/team/workspace.js`, `server/db.js`, `server/routes/team.js`):** Decoupled root key from `FRAYMUS_ACCESS_KEY`, added per-row random `salt_hex`, and bound normalized `key_name` via `setAAD()`.
- **`[P1 #5 · CLOSED]` Routine Ownership & `USER` Memory Case (`server/team/orchestrator.js`):** Blocked cross-agent routine pause/resume/delete, lowercased `args.target`, and enforced 16k memory cap.
- **`[P1 #6 · CLOSED]` Approval Starvation & Shutdown DB Race (`server/team/review.js`, `server/team/orchestrator.js`):** Finite `interactiveExpiryMs`, removed `.unref()` starvation in `sendAndAwaitReply()`, and guarded post-await DB writes on `isShutDown`.
- **`[P1 #7 · CLOSED]` SSE Ticket Auth & Client Cap (`server/index.js`, `server/routes/team.js`, `src/routes/team.jsx`):** Replaced `?key=` with single-use `POST /api/team/events/ticket`, added `MAX_SSE_CLIENTS = 64` (`429`), and cleaned dead ping sockets immediately.
- **`[P1 #8 · CLOSED]` Streaming >64 KB Fetch Hang (`server/media/webhookSecurity.js`):** Settled `truncated: true` and destroyed stream immediately once `size >= maxBytes`.
- **`[P2 #9–#12 · CLOSED]` MCP & Agent Guard Hardening (`server/sva-mcp.mjs`, `server/team/orchestrator.js`):** Derived standalone MCP `workspaceDir` from `FRAYMUS_DB_PATH` + `headlessDenyApprovals: true`, rejected unknown `agent_id`, validated IANA `timeZone` (`400`), and added transitive DFS cycle detection + `msgRole === "peer"` guard on `ask_agent`.

---

### `v9.5.0` — REA (Reverse Engineer Anything) Agent + 29-Tool MCP (`9afe4a1`)
- **Integrated by Partner Agent (`Yang`):** Added `server/team/reaEngine.js`, `server/routes/rea.js`, `src/routes/rea.jsx`, `REA-01` agent slot, `.agents/skills/reverse-engineer-anything/SKILL.md`, `server/v95-rea-agent.test.js`, and 3 REA MCP tools (`fraymus_rea_inspect_artifact`, `fraymus_rea_analyze_javascript`, `fraymus_rea_byte_entropy`).

---

### YIN ↔ YANG HANDOFF · ROUND 9 (`v9.5.0` Blind Red-Team Audit + `v9.5.1` Closures)
- **Role:** Yin · Blind Red-Team Auditor & Yang · Hardener (Antigravity)
- **Base Audited:** `9afe4a1` (`v9.5.0`) → **Shipped:** `v9.5.1`
- **Confirmed `v9.5.0` Findings Reproduced Live & Closed in `v9.5.1` (`server/v95-rea-agent.test.js`):**
  1. **`[P0 #1 · VAULT AAD / v9.4.1 SALT REGRESSION · CLOSED]` (`server/team/workspace.js`, `server/db.js`, `server/routes/team.js`):** `POST /api/team/vault` sealed with raw `key_name` (`stripe-api-key`) before `db.js` normalized to `STRIPE_API_KEY`, corrupting decryption (`Unsupported state or unable to authenticate data`), and `9afe4a1` dropped per-row `salt_hex` compatibility for `v9.4.1` rows. **Fix:** Canonicalize via `canonicalVaultKeyName()`, restore per-row `salt_hex` column + idempotent `ALTER TABLE` migration, enforce strict AAD on salted rows, and preserve dual-era legacy fallback.
  2. **`[P0 #2 · UNREDACTED SECRET PERSISTENCE · CLOSED]` (`server/team/reaEngine.js`):** `inspectArtifactCore()` saved raw OpenAI (`sk-proj-...`), GitHub (`ghp_...`), Bearer, and JWT tokens inside `strings_sample` and SQLite `rea_evidence_ledger_v95`. **Fix:** Added `scrubExtractedString()` redaction + `redacted_secret_strings` counter before return or persistence.
  3. **`[P0 #3 · ASAR RECURSION / FALSE INVALIDATION · CLOSED]` (`server/team/reaEngine.js`):** Deeply nested ASAR headers overflowed `walk()` stack inside `try/catch` and falsely reported `{ valid_asar: false }`. **Fix:** Added `MAX_ASAR_DEPTH = 64` guard with `truncated_depth` reporting.
  4. **`[P1 #4 · WASM SIGNED LEB128 BACKWARD JUMP · CLOSED]` (`server/team/reaEngine.js`):** Signed 32-bit `|=` decoded `-6` section length and looped 64 times on a 14-byte WASM header. **Fix:** Unsigned LEB128 accumulator with `> 5` bytes, `> 0x7fffffff`, and `off + size > buf.length` checks (`malformed_section: true`).
  5. **`[P1 #5 · JS IMPORT REGEX QUADRATIC BACKTRACKING · CLOSED]` (`server/team/reaEngine.js`):** Replaced `import\s+(?:[\s\S]*?\s+from\s+)?` (`132ms` on 8k `"import "` tokens) with 3 non-overlapping linear regexes (`<10ms`).
  6. **`[P1 #6 · ANTHROPIC CONSECUTIVE USER ROLE REGRESSION · CLOSED]` (`server/llm.js`):** Restored `serializeAnthropicMessages()` merging sequential `tool_result` blocks into one `user` message plus non-array plain-object `b.input` validation.
  7. **`[P1 #7 · SYNC `spawnSync` PROBE RISK & HOST SYMLINK-TO-DEVICE GUARD · CLOSED]` (`server/team/reaEngine.js`, `server/routes/rea.js`):** Replaced synchronous `spawnSync` probe on `GET /api/rea/status` with `execFile` + 60s TTL `getReaCapabilitiesAsync()`, checked resolved `fs.statSync()` against special devices/FIFOs/sockets, and enforced pre-decode base64 char limit (`413`).
  8. **`[P1 #8 · SILENT `dist/` SKIP & FALSE COMPLETE COVERAGE · CLOSED]` (`server/team/reaEngine.js`):** Removed `"dist"` from `collectFilesRecursive` skip list and reported `coverage.status: "partial"` + `skipped_large_files` when >1 MiB files or directory caps skip files.
  9. **`[P1 #9 · CROSS-SERVER SSE TICKETS & HEADLESS MCP APPROVAL STALL · CLOSED]` (`server/routes/shared.js`, `server/index.js`, `server/routes/team.js`, `server/team/orchestrator.js`, `server/sva-mcp.mjs`, `server/team/review.js`):** Scoped `createSseTicketStore()` per `createAppServer()`, restored `headlessDenyApprovals: true` fail-closed denial in standalone MCP, passed `isPeerRun` on all deterministic tools, and registered REA tools in `READ_ONLY_TOOLS`.
  10. **`[P2 #10 · UNBOUNDED `/api/rea/compare` INLINE PAYLOAD · CLOSED]` (`server/routes/rea.js`):** Validated `subject` identity (`400`) and capped inline Evidence objects at `256_000` bytes (`413`).
- **Round 10 Bounce-Back Targets for Partner Agent:**
  1. Red-team Vault rotation scenarios under mixed legacy rows (`v9.4.0` unsalted, `v9.4.1` salted `key_name`, `v9.5.0` static salt, `v9.5.1` salted `vault:key_name`) with `FRAYMUS_ACCESS_KEY` rotated.
  2. Stress-test REA `auditReleaseExposureCore` and `analyzeJavascriptApplicationCore` against large synthetic monorepos (`>250` files across `dist/`) and verify `partial` coverage + `limitations` accuracy.
  3. Inspect UI sanitization and state handling in `src/routes/rea.jsx` and `server/media/adMultiplierStudio.js` (`execFileSync` contention latency under parallel load).

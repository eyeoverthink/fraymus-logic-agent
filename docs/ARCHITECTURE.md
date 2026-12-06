# FRAYMUS Logic Agent (`v7.0.0`) — Technical Architecture

This document details the engineering patterns, storage schema, HTTP `206` byte-range streaming, FFmpeg filtergraph invariants, local GPU/LLM orchestration, SVA v2.1 security & Stdio MCP server, physical merch/3D `.stl` synthesis, client agency factory & deterministic ECS board, regression-gated self-repair Think Loops, and Pinned-Key RFC 6962 Merkle cryptographic verification powering **FRAYMUS Logic Agent (`v7.0.0`)**.

---

## 1. Sovereign Single-Runtime Design

FRAYMUS intentionally avoids heavy external SaaS brokers, managed databases, or proprietary agent SDKs:
- **Runtime**: Node.js `>= 22.5` ESM (`server/index.js`) using built-in `node:http`, `node:crypto` (Ed25519 / SHA-256), and `node:sqlite` (`DatabaseSync` in WAL mode).
- **Frontend**: React 19 + Vite 6 + TanStack Router + Tailwind CSS (`src/`), compiled into `dist/` and served directly by `server/index.js` in production.
- **Zero-Dependency Archiving**: Pure-Node.js PKZIP builder (`buildZipBuffer` in `server/media/premierePortal.js`, STORE method + IEEE CRC-32 + UTF-8 filename flags) powers Premiere Release Kits, Global Auto-Dubbing Packs, and Viral Drop Packs with zero external zip binaries or npm packages.

---

## 2. Persistence Layer (`server/db.js`)

All durable studio state lives inside a single local SQLite file (`./data/fraymus.db`) with `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON`:
- **Core Tables**: `chain_runs`, `crystallized_skills`, `ledger_entries`, `agent_slots` (29 seeded roles), `workflow_nodes`, `bus_events`, `intelligence_artifacts`, `media_assets`, `media_jobs`, `studio_projects`, `code_artifacts`, `engagements`, `kv_settings`.
- **Media Vault (`data/media/`)**: Stores rendered `.mp4`, `.mp3`, `.wav`, `.png`, `.jpg`, `.srt`, `.vtt`, `.txt`, `.glb`, `.blend`, `.html`, and `.zip` deliverables, indexed by metadata JSON records in `kv_settings` and `studio_projects` so the entire studio can be backed up by copying `./data/`.

---

## 3. Battle-Tested FFmpeg Engineering Invariants

Media pipelines in `server/media/` enforce strict FFmpeg invariants verified across Windows & Linux:

1. **Deadlock-Free Sidechain Compression (`sidechaincompress` + `amix`)**:
   - Never route `asplit=2` of the same stream into both `sidechaincompress` and `amix` (causes FFmpeg filtergraph deadlocks on long clips).
   - Always pass the dialogue audio file as a **dedicated second `-i` input**, pad/trim both streams cleanly, duck the music bed against the sidechain input, and mix into `loudnorm=I=-14:TP=-1.5:LRA=9`.
2. **Finite Video Looping (Zero Infinite Hangs)**:
   - Never use unbounded `-stream_loop -1` with audio/video re-muxes.
   - Always probe source duration via `ffprobe` and compute a bounded `loopCount = Math.min(25, Math.ceil(targetDur / srcDur))`.
3. **Zero-Halo Circular Corner PiP (`alphamerge` + Dual-State `between(t,s,e)`)**:
   - Generates 1-frame pure-RGBA circular alpha mask + cyan idle ring + luminous gold speaking halo ring (`buildCircularAlphaPipAssets` in `server/media/avatarEngine.js`).
   - Compiles exact `edge-tts` WordBoundary spans into an FFmpeg `between(t,s,e)` enable expression (`buildSpeechActivityExpression`), switching seamlessly between cached RTX `Wan 2.2` **Talking** and **Idle/Blink** loops and activating the gold speaking halo in sync with speech — reused across Pro Video Studio (`v4.6`), Autonomous Director, and Multi-Language Global Dubbing (`v4.9`).
4. **Unicode / CJK / Devanagari-Safe Subtitle Burn + WebVTT**:
   - Escapes Windows drive letters (`C\:/...`) inside FFmpeg `ass='...'` filters and selects language-appropriate system fonts (`Segoe UI`, `Yu Gothic UI`, `Nirmala UI`).
   - Automatically converts `.srt` → `.vtt` (`WEBVTT`) with `text/vtt; charset=utf-8` headers for native browser `<track>` rendering in `/premiere/:slug`.
5. **9:16 Vertical Auto-Reframe (`v5.0.0`)**:
   - **Cinema-Safe Blurred Pillars**: `[0:v]split=2[bg][fg]` → `720×1280` Gaussian-blurred dark background (`boxblur=20:5,eq=brightness=-0.12`) with the full uncropped `16:9` master centered on top, preserving corner Digital Twins and widescreen composition.
   - **Smart Center-Crop**: Full-bleed `scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280`.
6. **Nearest-Neighbor 8-Bit Quantization & True Last-Frame Chaining (`v5.1.0`)**:
   - Downsamples RTX SDXL output to 1/4 resolution with `flags=area`, then upscales back to `720×1280` / `1280×720` with `flags=neighbor` so authentic 8-bit pixels remain razor-sharp with zero bilinear blur.
   - Extracts each rendered scene's exact final decoded frame via `ffmpeg -sseof -0.1 -i sceneN.mp4 -frames:v 1 sceneN_endframe.png` and passes it directly as Scene `N+1`'s starting anchor frame for seamless multi-scene chaining (`10s → 20s → 30s`).
   - Synthesizes a 44.1kHz stereo NES-style pulse-wave / triangle-bass / LFSR-noise Chiptune WAV in pure Node.js PCM.
7. **`24mm` Phone-Cam Optical FX & 4-Stage Voice Consistency Lock (`v5.5.0`)**:
   - Applies deterministic FFmpeg `lenscorrection` (subtle `24mm` barrel curvature), natural corner vignette, and indoor sensor luminance grain to break synthetic AI gloss on candid UGC portraits.
   - Executes a 4-stage voice lock chain (spectral speech enhance blended at `75–90%` wet/dry, locked neural voice identity, procedural café/car/street ambience bed re-injection, and `-14 LUFS` EBU R128 MP4 re-mux).
8. **Dual-Anchor Timeline Prompt Compiler & `<= 13s` Audio Reference Chunker (`v5.6.0`)**:
   - Compiles an 8-section verbatim Timeline Prompt (`FORMAT..ACTION`) with Dual-Anchor `@image_1 + @image_2` identity/wardrobe locks, `[pause 0.45s]` natural thinking-pause injection, and automatic sentence-boundary audio slicing capped strictly at `<= 13s` per `.mp3` chunk for Kling/Seedance/Wan lip-sync compatibility.
9. **Vocal-Only Stem Isolation, Exact-ms SKU Trim, De-AI LUT, Broadcast `FINISH`, HTTP `206` Streaming & Multi-Track NLE Stitching (`v5.7.0`–`v6.2.0`)**:
   - **Music Video (`v5.7.0`)**: Drives Dual-State RTX Twin lip-sync strictly from the **isolated vocal-only stem** (`<=15s` chunks), strips clip audio (`-an`), and re-muxes over the `-14 LUFS` full master mix cut on `60 / BPM * 4` bar boundaries.
   - **Ad Multiplier (`v5.8.0`)**: Deduplicates SKU assets via `SHA-256`, enforces `global_style_preset: NONE`, trims silent variants to exact `ffprobe` millisecond source duration (`-t <exact_ms> -an`), and re-muxes locked Master Audio for `0ms` timeline drift.
   - **Trailer Architect (`v5.9.0`) & 5-Skill Show Bible (`v6.0.0`–`v6.1.0`)**: Enforces FFmpeg 9 `drawtext` literal `expansion=none:`, generates real local RTX 5070 `sd_xl_base_1.0` sitcom cast hard-cuts, UE5 trailer keyframes, luxury `4:5` studio product shots, and `8mm` K-pop swap sheets, applies deterministic **De-AI Finishing** (`gblur=sigma=0.35`, theatrical `colorbalance`, `vignette`, `noise=alls=4:allf=t`) and **Broadcast `FINISH`** (`gblur` + lifted blacks), and streams all `/api/media-files/*` assets with RFC 7233 **HTTP `206 Partial Content`** byte-range support (`Accept-Ranges: bytes`).
   - **Multi-Track NLE Timeline Stitcher (`v6.2.0`)**: Normalizes arbitrary vault MP4s to uniform `720p`/`1080p` @ `30fps` `48kHz` stereo (`setsar=1`, silent `anullsrc` synthesis if a clip has no audio stream), applies per-clip `in_sec`/`out_sec` trimming, chains `xfade` + `acrossfade` (or dip-to-black / concat), optionally composites a `V2` Corner RTX Neural Twin PiP + `A2` deadlock-free `sidechaincompress`-ducked Fraymus-Band music bed, masters to `-14 LUFS`, and bundles `TIMELINE_EDL.json` + `.zip` Master Kit.
   - **1-Click Full Launch Empire Autopilot (`v6.3.0`)**: Composes `renderNleTimelineCore` → `extractViralClipsCore` → `dubVideoMultiLanguageCore` → `generateCtrAbPackCore` → `publishPremierePortalCore` + `verifyPremierePortalCore` over a live `EventEmitter` SSE stream (`/api/media/launch-empire/:id/events`) into a single unified pure-Node PKZIP Empire Kit + `LAUNCH_PLAYBOOK.md` + GlyphSmith Ed25519 provenance seal.
   - **Sovereign Distribution Command & Live Hardware/Vault Ops (`v6.4.0`)**: Signs outbound multi-platform JSON envelopes with `HMAC-SHA256` (`X-Fraymus-Signature-256`) + Ed25519 Agency ID behind an SSRF metadata-host guard, probes local NVIDIA GPU telemetry via `nvidia-smi` CSV queries, and enforces a protected-filename reference graph across all Premiere Portals and Launch Empire campaigns before allowing vault deletion or temp-artifact pruning.
   - **Portable Ed25519 Studio Snapshots & LAN QR Sync (`v6.5.0`)**: Exports SQLite workspace + secret-redacted `kv_settings` + Digital Twin portraits + Playbooks/EDLs into a pure-Node PKZIP archive signed with the Agency Ed25519 keypair, verifies ZIP SHA-256 + manifest hash + Ed25519 signature + state hash offline prior to restore, and generates offline PNG Data-URL QR codes bound to the host's local Wi-Fi IPv4 interface.
   - **Sovereign Render Queue & 8-Point Self-Diagnostics (`v6.6.0`)**: Runs a per-vault serial FIFO/priority (`P1`..`P3`) worker so concurrent RTX GPU jobs never contend for VRAM, emits real-time SSE lifecycle updates (`/api/media/render-queue/events`), optionally signs job-completion webhooks with `HMAC-SHA256`, and runs an 8-point local stack readiness probe including a live Ed25519 sign/verify cryptographic self-test.
   - **Wave 1 — SVA v2.1 Security Hub, Calibrated Epistemic Judge & Stdio MCP (`v6.7.0`)**: Unifies Split-Token StreamSeal sliding-window reassembly, Unicode `\p{Cf}` / Variation-Selector stego stripping, Spoken-PII Voice Shield, L0 static CVE AST/pattern scanning, `<=82%`-capped Epistemic Judge across 4 failure modes, a 14-attack adversarial red-team runner, Open Agentic Web discovery (`/.well-known/agent-card.json`), and standalone JSON-RPC 2.0 Stdio MCP server (`server/sva-mcp.mjs`).
   - **Wave 2 — Pro Layer Thumbnail Forge, Physical Merch `.svg`/`.stl` & `2-Bit` Recipes (`v6.8.0`)**: Generates honest-guardrailed editorial thumbnails (`EXAMPLE - REPLACE`), converts luminance maps into vinyl `.svg` contours, mirrored HTV transfers, 4-panel Warhol grids, and real watertight 3D relief `.stl` meshes, and renders `2-Bit Game Boy` (`#0f380f`–`#9bbc0f` Bayer dither) & Motion Comic clips with `ai_tools_log.txt`.
   - **Wave 3 — Discovery Copilot, `/intake` Funnel, Owned Agent `.zip` Factory & ECS Board (`v6.9.0`)**: Serves a public no-login `/intake` HTML funnel protected by honeypot + per-IP rate limiting, scores leads into Tier A/B/C with 1-click promotion to `/engagements`, synthesizes zero-lock-in standalone Node.js agent `.zip` workspaces (with `node --test` suites), and runs a deterministic fixed-timestep ECS Mission Board with SHA-256 state checksums.
   - **Wave 4 — Regression-Gated Think Loop, Measured Model Pool, Offline Cited RAG & Pinned-Key RFC 6962 Merkle Vault (`v7.0.0`)**: Enforces zero-regression self-repair (`compile → run → miss → rewrite → replay → commit`, rolling back on any prior-goal failure), measures real local backend latencies (`Core` / `RTX ComfyUI` / `Ollama`), answers local-doc queries under an 8s circuit breaker with strict `[1]..[N]` citations (refusing ungrounded memory), and computes RFC 6962 binary Merkle roots (`0x00` leaf / `0x01` internal domain separation) with per-file inclusion proofs and pinned Agency Ed25519 public-key checks.

---

## 4. Local GPU, 3D & Open-Weights Orchestration

| Local Engine | Endpoint / Binary | Role in FRAYMUS `v7.0.0` |
| :--- | :--- | :--- |
| **ComfyUI (RTX GPU)** | `http://127.0.0.1:8188` | `SDXL 1.0`, `Animagine XL 4.0`, `Wan 2.2 TI2V 5B` (6s Talking & Idle/Blink neural twin loops + cinema clips), `ACE-Step 1.5 Turbo` (stereo music) |
| **Ollama** | `http://127.0.0.1:11434` | Multi-model Logic Chain Fleet auto-wiring, 7-language script translation (`llama3.1:8b` / `hermes3:8b` / `qwen3:8b`), and Viral Clip retention hook scoring |
| **Blender 5.3** | `blender` (headless `-b --python`) | Low-poly 3D Previz, Phone-Cam Gyro takes, and `Blender-by-Parts` multi-section `.glb` / `.blend` / turntable synthesis |
| **Python `edge-tts`** | Local CLI | Native multilingual neural voices across English + 7 global languages with millisecond-accurate `WordBoundary` JSON timings |
| **FFmpeg / FFprobe** | Local CLI | Multi-track mastering, sidechain ducking, EBU R128 loudness metering, virtual switcher chyrons, 9:16 reframing, and neural twin PiP compositing |

Every external local service degrades gracefully to deterministic offline fallbacks (offline translation library, offline retention scorer, procedural Fraymus-Band audio, deterministic SVG storyboards) so `npm test` runs 100% offline in ~17 seconds with zero external dependencies.

---

## 5. Cryptographic Provenance (`@eyeoverthink/sva-gate` + GlyphSmith)

1. **Agency Ed25519 Keypair**: Auto-minted and persisted locally in SQLite (`fx-...` Agency ID).
2. **Logic Chain Receipts (`SVA-ER/1`)**: Canonical JSON hashing + Ed25519 signing on every chain run, verifiable offline via `POST /api/runs/:id/verify`.
3. **Premiere & Release Manifests (`FRAYMUS-PREMIERE-RELEASE/1`)**: Computes `SHA-256` digests across every deliverable file on disk (`.mp4`, `.srt`, `.vtt`, `.glb`, `.blend`, `.html`, thumbnails), signs the manifest with Ed25519, and verifies every byte offline via `POST /api/media/premieres/:slug/verify`.
4. **GlyphSmith Invisible Emoji Steganography**: Encodes Ed25519-signed provenance metadata into Unicode Variation Selectors (`U+FE00..FE0F` / `U+E0100..E01EF`) appended to a single-codepoint carrier (`"🎬"` — avoiding `U+FE0F`-suffixed carriers so byte decoding is 100% lossless).
5. **Pinned-Key RFC 6962 Binary Merkle Vault (`v7.0.0`)**: Hashes vault artifacts with RFC 6962 domain separation (`SHA256(0x00 || leaf)` / `SHA256(0x01 || left || right)`), issues verifiable per-file Merkle inclusion audit paths, signs the Merkle root with the pinned Agency Ed25519 key, and rejects unpinned or small-order public keys.

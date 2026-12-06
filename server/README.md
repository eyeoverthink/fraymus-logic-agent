# FRAYMUS Backend Engine (`server/`)

The standalone Node.js `>=22.5` ESM server powering **FRAYMUS Logic Agent (`v7.0.0`)** — zero external web frameworks, built-in `node:http` (with RFC 7233 HTTP `206` byte-range streaming), `node:crypto` (Ed25519 + SHA-256 + RFC 6962 Merkle trees), `node:sqlite` (WAL mode), Open Agentic Web discovery (`/.well-known/agent-card.json`), and a standalone 6-tool Stdio MCP server (`server/sva-mcp.mjs`).

---

## Top-Level Modules

| File | Responsibility |
| :--- | :--- |
| `server/index.js` | HTTP + SSE router, static `dist/` & HTTP `206` `/api/media-files/` byte-range streamer, `/.well-known/agent-card.json`, `/intake` lead funnel, `/premiere/:slug` & `/phone-cam` portals, optional `FRAYMUS_ACCESS_KEY` auth, and webhook ingress |
| `server/sva-mcp.mjs` | **v6.7 (Wave 1)** Standalone 6-tool JSON-RPC 2.0 Stdio MCP Server exposing SVA v2.1 scanners, Calibrated Epistemic Judge, 14-Attack Lab & Agent Card to Claude Desktop, Cursor, and Windsurf |
| `server/db.js` | SQLite WAL database schema (`13` tables), 29 seeded agent slots, starter workflows, and workspace export |
| `server/sva.js` | `@eyeoverthink/sva-gate` integration: Agency Ed25519 keypair, Privacy Membrane PII/secret screening, `SVA-ER/1` receipts, `SVA-JEV/1` voting, and Skill Crystallizer |
| `server/llm.js` | Provider-agnostic LLM router (`local`, `ollama`, `openai`, `anthropic`, `gemini`, `openrouter`, `custom`) |
| `server/ollama.js` | Local Ollama model discovery and 1-click multi-model Fleet auto-wiring |
| `server/env.js` | Lightweight `.env` loader |
| `server/e2e.test.js` | Full HTTP end-to-end test suite (`v1.0.0` → `v7.0.0`) verifying every API, Waves 1–4 engines, PKZIP archive, WebVTT track, Ed25519 receipt, RFC 6962 Merkle proofs, and offline verification |

## Logic Chain Subsystem (`server/chain/`)

| File | Responsibility |
| :--- | :--- |
| `server/chain/engine.js` | 4-stage Logic Chain (`Architect → Algorithm → Critic → Integrator`), JEV consensus + veto rules, proactive ledger recall, and workflow triggers |
| `server/chain/forges.js` | Code Forge pack generator, Media Kit blueprint generator, and Engagement runbook drafter |
| `server/chain/launchPack.js` | 1-click Run → Media + Cantor + Engagement Launch Pack handoff |

## Media & Design Studio Subsystem (`server/media/`)

| Module | Milestone | Responsibility |
| :--- | :--- | :--- |
| `whisperTranscriber.js` · `whisper_runner.py` | `v8.1.0` | **Local `faster-whisper` Neural STT**: Auto-discovers Python `faster_whisper`, decodes media via local `ffmpeg` 16kHz float32 PCM (PyAV-free), outputs timestamped `.vtt`/`.srt`/JSON transcripts & feeds real spoken scripts into Creator Vault & Multilingual Dubbing |
| `apexCockpitEngine.js` | `v8.0`–`v8.3` | **Grand Touring Apex Cockpit & Public `/showcase` Showroom Engine**: Live RTX/Engine Telemetry Cluster, state-driven Auto-Drive Co-Pilot, Owner Registration Passport, 6-Point Ed25519 Emissions Preflight Gate, Cold-Backup Insurance, Roadside Doctor & Public Zero-Login `/showcase` Portfolio Hub |
| `creatorVaultImporter.js` | `v7.1`–`v7.2` | **Sovereign Creator Vault Importer, Digital Twin Promoter & Global Premiere Launcher**: Local `yt-dlp` ingest, `@eyeoverthink4709` catalog, exact-timestamp portrait crop & Digital Twin Vault promotion, `silencedetect` `.vtt`/`.srt` captioner, 4-Studio Real-Content Benchmark & 1-click Multilingual `/premiere/:slug` publisher |
| `intelligenceLoopEngine.js` | `v7.0.0` | **Wave 4**: Regression-Gated Think & Self-Repair Loop (`compile → run → miss → rewrite → replay → commit` with rollback guard), Measured Model-Pool Latency Router & Evidence-Citing Goal Engine, Offline Cited Knowledge Base (8s circuit breaker), and Pinned-Key Ed25519 + RFC 6962 Binary Merkle Vault |
| `agencyFactoryHub.js` | `v6.9.0` | **Wave 3**: Client Discovery Copilot, Public `/intake` Lead Funnel + honeypot/rate-limited `/api/leads` with Tier A/B/C classifier & 1-click promote to `/engagements`, Owned Standalone Node.js Agent Workspace `.zip` Factory (`0` lock-in), and Deterministic Fixed-Timestep ECS Mission Board |
| `creativeForgeExpansion.js` | `v6.8.0` | **Wave 2**: Pro Layer Thumbnail Forge (`proof-stat-phones` with honest `EXAMPLE - REPLACE` guardrail), Physical Merch & Stencil Studio (Vinyl `.svg`, Mirrored HTV `.png`/`.svg`, 4-Panel Warhol `.png`, watertight 3D-Printable Relief `.stl`), and `2-Bit Game Boy` / Motion Comic Video Recipes + `ai_tools_log.txt` |
| `svaSecurityHub.js` | `v6.7.0` | **Wave 1**: Split-Token StreamSeal, Unicode Tag/VS Stego Scrubber, Spoken-PII Voice Shield, L0 Static CVE Sandbox Scanner, Calibrated Epistemic Judge (`<=82%` cap, `4` failure modes), 14-Attack Adversarial Red-Team Suite (`14/14 Blocked`), and Open Agentic Web Agent Card |
| `renderQueueDiagnostics.js` | `v6.6.0` | 8-Point Local Stack Self-Diagnostics (Node/SQLite, FFmpeg, `python -m edge_tts`, RTX GPU, ComfyUI, Ollama, Blender 5.3, Ed25519 self-test), 4 Guided Starters & GPU-safe Serial Priority Background Render Queue with Live SSE + Completion Webhooks |
| `studioBackupSync.js` | `v6.5.0` | Sovereign Portable Studio Snapshots (Ed25519-signed `.zip` with automatic API secret redaction), Offline SHA-256/Ed25519 Verification, Safe Merge/Replace Restore & Multi-Machine LAN Wi-Fi QR Code Generator |
| `distributionCommand.js` | `v6.4.0` | 5-Platform Signed Distribution Publisher (`HMAC-SHA256 + Ed25519`, live/dry-run webhooks, `.zip` bundle), Live `nvidia-smi` RTX GPU/System Telemetry, Premiere Client Sign-Off Rollup & Protected Media Vault Explorer/Pruner |
| `launchEmpireAutopilot.js` | `v6.3.0` | 1-Click Full Launch Empire Autopilot: 6-stage live SSE orchestration (`Master NLE → Viral 9:16 Shorts + CHAPTERS.txt → Multi-Language Auto-Dubs → 3× CTR Thumbnails + 5 Titles → Offline-Verified /premiere/:slug Portal → Unified Empire .zip + LAUNCH_PLAYBOOK.md`) |
| `nleTimelineStitcher.js` | `v6.2.0` | Sovereign Multi-Track NLE & Timeline Stitcher: `V1` clip normalize/trim/reorder (`hard-cut`/`crossfade`/`dip-black`), optional `V2` Corner RTX Twin PiP, optional `A2` deadlock-free sidechain music bed, De-AI/Broadcast LUTs, `-14 LUFS`, `TIMELINE_EDL.json` & `.zip` |
| `cartoonSkillBible.js` | `v6.0`–`v6.1` | 5-Skill Portable Cartoon Show Bible (`SKILL.md` + `visual-style.md` separating `STYLE` vs `FINISH`), live local RTX `sd_xl_base_1.0` sitcom cast hard-cuts, Outfit-Only `@image1` Edit, Empty `2.0m` Doorway Plate, `ffprobe` Voice-Timed Hard Cuts, Mouthless Robot Lock, Broadcast `FINISH` & `3s` Tail Continuity `.zip` |
| `trailerArchitect.js` | `v5.9.0` | Music-First Game Trailer Architect, 2-View `18%` Gray Prop Sheet, Location-Without-Reference Text Trick, Phone-Speaker DSP, 8-Block Sequence Compiler, `480p` Draft → Shot Critique Patch → `1080p` De-AI LUT Finalize `.zip` |
| `adMultiplierStudio.js` | `v5.8.0` | Lookbook Zero-Subject Style Block + 3 Levers, `4:5` Product Sheet + `@Image2` Label Authority + Typography Guardrail, SHA-256 Deduplicated Exact-ms SKU Multiplier `.zip` |
| `musicVideoDirector.js` | `v5.7.0` | Multi-Voice Lyric Blueprint, Suno `Exclude Styles` Guard, Mandatory Vocal-Only Stem Isolation & `<=15s` Chunks, 6-Panel A-Pose & `8mm` Fisheye Swap Sheet, BPM-Grid Beat-Synced Master (`-14 LUFS`) `.zip` |
| `avatarCloneDirector.js` | `v5.6.0` | Dual-Anchor Outfit Lock (`@image_1 + @image_2`), 5 Clone Use Cases, 4 Gaze Presets, 8-Section Verbatim Timeline Prompt, `[pause 0.45s]` Injector, `<=13s` `.mp3` Audio Chunker, Dual-State RTX Twin Preview (`-14 LUFS`) & `.zip` Kit |
| `influencerRealismLab.js` | `v5.5.0` | 9-Question UGC Realism Intake, Anti-AI Vocabulary Rewriter, 6 Skin Imperfection Anchors + 3-Layer Lived-In Room, RTX SDXL + `24mm` Phone-Cam Optical FX & 4-Stage Sovereign Voice Consistency Lock |
| `thumbnailCtrLab.js` | `v5.4.0` | 3-variant `1280×720` High-CTR Thumbnail compositor (with circular Digital Twin cutout) + 5-title Ollama/heuristic CTR scorer + CTR Launch Pack `.zip` |
| `splitScreenReactionStudio.js` | `v5.3.0` | `1280×720` Dark Wireframe Reaction & Tutorial Stage (3 layouts × 3 themes + Speech-Reactive Dual-State RTX Neural Twin + all-caps kinetic commentary + `-14 LUFS`) |
| `channelBatchFactory.js` | `v5.2.0` | 1-click multi-episode Faceless Channel Batch queue with live SSE telemetry, Publishing Calendar, RFC-4180 `UPLOAD_SCHEDULE.csv`, optional auto-dubs & `.zip` |
| `pixelExplainerStudio.js` | `v5.1.0` | 4-stage 8-bit Retro Game Edutainment Wizard (10-Idea Matrix, Accuracy Guardrails, 2s Beat Sheets, RTX SDXL Nearest-Neighbor 8-Bit Quantizer, `ffmpeg -sseof -0.1` Last-Frame Chaining, pure-Node NES Chiptune WAV & `.zip` Kit) |
| `viralClipExtractor.js` | `v5.0.0` | Local Ollama hook scorer + FFmpeg `9:16` vertical auto-reframe (`blurred-pillars` / `center-crop`) + Hook Banner ASS + YouTube `CHAPTERS.txt` + `.zip` Drop Pack |
| `globalDubbingStudio.js` | `v4.7` / `v4.9` | 7-language local Ollama translator + native `edge-tts` voices + Unicode/CJK/Devanagari captions + sidechain `-14 LUFS` mastering + per-language Dual-State RTX Neural Twin lip-sync re-timing + Global `.zip` |
| `premierePortal.js` | `v4.1` / `v4.8` | Pure-Node PKZIP builder, WebVTT `.vtt` converter, Ed25519 + SHA-256 manifest signer/verifier, and standalone Multilingual `/premiere/:slug` Screening Room HTML |
| `virtualBroadcastSwitcher.js` | `v4.3` / `v4.6` | OBS-free 4-cam broadcast vision mixer (with `CAM 2` neural twin auto-routing), 5 layouts, FFmpeg chyrons, LIVE bug, scrolling ticker & Switching EDL |
| `audioMastering.js` | `v4.2.0` | 3-track Broadcast DAW (Dialogue + deadlock-free `sidechaincompress` Music + 5 procedural 44.1kHz Foley presets), 4-lane real PCM waveforms, EBU R128 & MP4 re-mux |
| `autonomousFilmAgent.js` | `v4.0` / `v4.6` | 6-stage single-brief autonomous film director with live SSE telemetry & optional RTX Neural Twin PiP |
| `avatarEngine.js` | `v2.9`–`v4.6` | Real-Face Digital Twin Vault, pixel-locked 16-strip jaw/goatee mesh warp, cached dual-state RTX `Wan 2.2 TI2V 5B` (`Talking` + `Idle/Blink`) loops, 1-frame RGBA `alphamerge` + Gold Speaking Halo, and acoustic formant visemes |
| `socialCoverageStudio.js` | `v3.9.0` | 4-Angle Camera Coverage Sheets, 7-Element UGC Product B-Roll & 1-Click `16:9` / `9:16` / `1:1` Social Multi-Export |
| `showrunnerStudio.js` | `v3.8.0` | Master Style DNA synthesis, Multi-Character Voice-Locked Episodes with 3s Tail Continuity & `#00FF00` green-screen video compositing |
| `blenderByParts.js` | `v3.7.0` | 4-View Ortho Sheets, `<2ms` Arithmetic Inspector, Headless Blender 5.3 multi-section `.glb`/`.blend` builder, Blind Judge & Standalone Three.js HTML exporter |
| `cinemaSequencer.js` | `v3.5`–`v3.6` | Cast-locked multi-shot NLE timeline, Start→End Dual-Anchor RTX Sweep, `2.39:1` Cinemascope master & offline Ed25519 verification |
| `phoneCamBridge.js` | `v3.4.0` | LAN QR-Code Mobile Viewfinder (`/phone-cam`), 20Hz SSE gyro telemetry & live Blender 5.3 GUI add-on generator |
| `referenceSheets.js` | `v3.3.0` | 3-Panel `18% Neutral Gray` Character Sheets & 4-Panel `16:9` Location Reference Sheets |
| `blenderStudio.js` | `v3.2.0` | Headless Blender 5.3 low-poly scene blocking, 7 cinema camera rigs, Blender→RTX Live-Action & 10-Block Director Prompt Compiler |
| `studioProjects.js` | `v2.6`–`v4.6` | Pro Interactive Video Studio projects, per-shot RTX rendering, SSE progress & `-14 LUFS` master assembly |
| `glyphsmith.js` / `fraymusBand.js` / `creativeSuite.js` | `v2.7`–`v2.8` | Invisible Ed25519 emoji steganography, 4-musician listening-clock stereo groove engine, FORGE Arena, Hypit & `<shaped-player>` |
| `comfyClient.js` / `voiceover.js` / `videoProducer.js` / `imageCascade.js` / `visualDag.js` / `shortsFactory.js` / `hyperframes.js` / `hyperframesRenderer.js` | `v2.3`–`v2.5` | Local RTX ComfyUI client, `edge-tts` voice synthesis, FFmpeg/EBU R128 mastering, free-first image cascade, Visual DAG + REA, 18-rule Story Shorts & 30fps CDP HyperFrames renderer |

See [`docs/API_REFERENCE.md`](../docs/API_REFERENCE.md) and [`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) for complete protocol details.

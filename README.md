<!-- status-badge:start -->
[![Status: Active](https://img.shields.io/badge/status-Active-brightgreen)](#current-status-dec-14-2026) [![ci.yml](https://github.com/eyeoverthink/fraymus-logic-agent/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/eyeoverthink/fraymus-logic-agent/actions/workflows/ci.yml)
<!-- status-badge:end -->

# FRAYMUS Logic Agent (`v9.4.1` — Round 8 Hardened Team OS, Timezone Cron, Auto-Review & 26-Tool MCP)

[![Release: v9.4.1](https://img.shields.io/badge/release-v9.4.1%20Round%208%20Hardened-7c3aed.svg)](https://github.com/eyeoverthink/fraymus-logic-agent/releases)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Node.js: >=22.5](https://img.shields.io/badge/node-%3E%3D22.5-brightgreen.svg)](https://nodejs.org)
[![Verified by @eyeoverthink/sva-gate](https://img.shields.io/badge/SVA--Gate-@eyeoverthink%2Fsva--gate-6366f1.svg)](https://www.npmjs.com/package/@eyeoverthink/sva-gate)
[![Local Stack: RTX ComfyUI · Blender 5.3 · Whisper · Ollama · FFmpeg](https://img.shields.io/badge/local%20stack-RTX%20ComfyUI%20%C2%B7%20Blender%205.3%20%C2%B7%20Whisper%20%C2%B7%20Ollama%20%C2%B7%20FFmpeg-10b981.svg)](#3-system-architecture)
[![Yin/Yang Audit Loop](https://img.shields.io/badge/Yin%2FYang%20Protocol-Round%208%20Open-10b981.svg)](YIN_YANG_PROTOCOL.md)
[![Visual Proofs: 89 Live Verified](https://img.shields.io/badge/live%20proofs-89%20screenshots-f59e0b.svg)](#5-flagship-live-visual-proofs)

> **What's New in `v9.4.1` (Round 8 12/12 Closures on Live Autonomous Team OS & External Tool-Loop):**
> - **Workspace & Policy Gate Closures (`server/team/workspace.js`, `server/team/review.js`):** Walk-up nearest-ancestor `realpathSync()` closes nested symlink/junction escapes; shared canonical slash-collapsed path checks, dotfile/multi-dot regex (`.env`, `config.prod.json`), and non-bypassable `BUILTIN_GATED_TOOLS` rules eliminate overwrite/wildcard bypasses; finite interactive approval TTLs + headless MCP fail-closed mode prevent queue starvation.
> - **Vault KDF/AAD, External Wire Protocol & Privacy Membrane (`server/team/workspace.js`, `server/llm.js`, `server/media/webhookSecurity.js`):** Vault KEK decoupled from `FRAYMUS_ACCESS_KEY` with per-row random salts and AES-GCM `setAAD(key_name)`; `invokeToolLoopLLM()` emits valid Round 2+ OpenAI `tool_calls` and Anthropic `tool_use`/`tool_result` blocks, fails closed on invalid JSON arguments, and runs `screenAndSealText()` on `staticSystem` + all tool outputs; `fetchSafePinnedText()` settles immediately with `truncated: true` when `>= maxBytes`.
> - **Team Orchestration, SSE Tickets & MCP Parity (`server/team/orchestrator.js`, `server/routes/team.js`, `server/sva-mcp.mjs`):** Routine cross-agent ownership guard, case-insensitive `"user"` memory + 16k cap, shutdown `ERR_INVALID_STATE` elimination, single-use `/api/team/events/ticket` replacing `?key=`, strict IANA `timeZone` validation, transitive DFS cycle detection on `ask_agent`, and strict `agent_id` + `FRAYMUS_DB_PATH` workspace alignment on MCP.
>
> **Previously in `v9.4.0` (Live Autonomous Team OS — Abstracted from `eyeoverthink-ai` + Security/Cache Hardened):**
> - **Per-Slot Queues, Crash Recovery & P2P `ask_agent` (`server/team/orchestrator.js`, `server/routes/team.js`):** Sequential per-agent queue + parallel multi-agent execution, startup crash recovery (`running` safe interrupt + `queued` resume + orphaned pending approval expiry), `A -> B -> A` deadlock guard, async `reply` timeout fallback, and unified real-time `/api/team/events` SSE bus.
> - **Timezone-Aware 5-Field Cron & Auto-Review Gate (`server/team/cron.js`, `server/team/review.js`):** Zero-dependency cron scheduler (`Asia/Tokyo`, `America/Los_Angeles`, etc.), plain-English `ask_first` > `allow_auto` policy rules, built-in irreversible safeguards (`workspace_delete`, `external_dispatch`), and mid-turn inline approval cards signed with Ed25519 `SVA-AP/1` receipts.
> - **Path-Jailed `/workspace`, Two-Tier Memory & AES-256-GCM Vault (`server/team/workspace.js`):** Symlink-safe shared `/workspace`, editable `MEMORY.md` + `USER.md` with static-prefix cache discipline (zero timestamps in system prompts), encrypted write-only SQLite Vault, pinned-IP SSRF-safe `fetch_url` & `external_dispatch`, lazy **`/team`** UI (`src/routes/team.jsx`), and **26-tool MCP** (`fraymus_ask_team_agent`, `fraymus_manage_routine`, `fraymus_evaluate_auto_review`).
>
> **Previously in `v9.3.0` (Round 7 Closures + Architecture + Prompt/Token Cache Doctor):**
> - **Modular Router Decomposition & `174 kB` Main Bundle (`server/routes/{shared,mcp,portals,core,media}.js`, `src/router.jsx`, `vite.config.js`):** Split `server/index.js` (`~3,240` LOC -> `115` LOC) into 4 domain routers and lazy-loaded all 10 non-primary SPA routes + `vendor-react`/`vendor-markdown` chunks, slashing `dist/assets/index-*.js` from `696 kB` down to **`174.2 kB`** (`49 kB` gzip).
> - **Native Fail-Closed Tool-Calling Loop (`server/llm.js`, `server/chain/engine.js`):** Added `invokeToolLoopLLM()` + `INTERNAL_CHAIN_TOOLS` (`verify_receipt`, `recall_memory`, `scan_security`, `check_rights_clearance`, `maxToolRounds <= 3`) with ledger & `SVA-ER/1` Ed25519 audit provenance.
> - **Director's Prompt & VFX Craft Compiler (`server/media/directorCraftCompiler.js`):** Typed Reference Isolation locks (`style_only`, `place_only`, `identity_only`, `start_end_pin`), Semantic Disambiguation Linter (`crane`, `pan`, `shoot`, `shot`, `dolly` + `[Bans] Fail if...`), and `LOOK A / LOOK B` directional vector match-cut compiler.
> - **Prompt & Token Cache Doctor + Live Cache Meter (`server/media/promptCacheDoctor.js`, `server/media/tokenCacheDoctor.js`, `GEMINI.md`, `.agents/rules/*.md`, `IntelligenceLoopPanel`):** Audits and cleans prefix-cache-busting timestamps, volatile TODOs, domain bloat & contradictory rules (`after_issues = 0`), enforces static `GEMINI.md` + lazy `.agents/rules/*.md` + `.agents/skills/gemini-md-doctor/SKILL.md`, exposes `/api/system/cache-meter` & `/api/media/cache-meter/*`, and serves **23-tool MCP** (`server/sva-mcp.mjs`).
> - **Round 7 Part A Security & Async Closures:** Stripped `client_token`/`signed_client_url` from public MCP/backup lists, added expiring/revocable Premiere tokens, `AbortSignal` queue cleanup + async FFprobe/LUFS across all 5 async hotspots, and hard deadline sockets on `postSafePinnedJsonWebhook()`.

<!-- status-2026-12-14:start -->
## Current status (Dec 14, 2026)

- **What it is:** A standalone FRAYMUS / Chandra Logic Chain agentic engine with local SQLite, weighted JEV consensus, provider-agnostic AI and SVA-Gate verification.
- **Live / maintained:** Actively maintained; runs locally, no hosted site.
- **Just merged:** #3 (globals 17) and #12, one combined toolchain upgrade to vite 8, plugin-react 6, eslint 10, @eslint/js 10 and react-hooks 7 (lint, build and all 70 tests pass).
- **Open PRs pending:** None. Dependabot #4 to #7 were closed as superseded by #12.
<!-- status-2026-12-14:end -->

**FRAYMUS** is a local-first, single-operator sovereign AI workstation, logic-chain execution engine, multi-studio media/3D/merch production factory, cryptographic governance lab, and client-delivery portal built on **zero-framework Node.js 22.5+ (`node:http`, `node:sqlite`, `node:crypto`)** and **React 19 + Vite 6**.

It is designed so one creator or independent studio can ideate, reason, audit, synthesize, render, master, subtitle, dub, package, sign, and publicly showcase finished work straight from their own hardware — with **$0.00 mandatory cloud subscriptions**, **deterministic offline fallbacks** when local GPU/LLM services are offline, and **offline-verifiable SHA-256 + Ed25519 + RFC 6962 Merkle provenance** on every artifact.

> **Welcome, External Auditors & AI Agents (Yin / Yang Loop):** If you are inspecting this repository, read **[`YIN_YANG_PROTOCOL.md`](YIN_YANG_PROTOCOL.md)** first! It records our live Round 1 adversarial audit scoreboard (all P0 security & silent bugs closed in `v8.3.1`), invites you to try to break our fixes in Round 2, and gives you a structured Handoff Block to keep both sides in a continuous back-and-forth loop. Also see **[§6.3 Blind-Audit 2-Minute Verification Checklist](#63-blind-audit-2-minute-verification-checklist)** and **[§7 Honest Expectations, Trade-Offs & Known Limitations](#7-honest-expectations-trade-offs--known-limitations)**.

---

## Verified Repository Snapshot (`v9.4.1`)

| Metric | Verified Ground Truth | Source Location |
| :--- | :--- | :--- |
| **Version / License** | `9.4.1` · `Apache-2.0` · ESM (`"type": "module"`) | [`package.json`](package.json) |
| **Database Engine** | **22 SQLite WAL tables** (`17` core/studio + `team_messages`, `agent_routines`, `review_rules`, `agent_approvals`, `vault_secrets`) via `node:sqlite` | [`server/db.js`](server/db.js) |
| **Async Media & AI Engines** | **62 runtime modules** across **6 modular router files** (`shared`, `mcp`, `portals`, `core`, `media`, `team`) | [`server/media/`](server/media/) · [`server/team/`](server/team/) · [`server/routes/`](server/routes/) |
| **Frontend SPA Surface** | **12 lazy-split top-level routes** (adding `/team`) + **36 lazy studio chunks** (`<200 kB` main chunk, `<500 kB` gate passed) | [`src/router.jsx`](src/router.jsx) · [`vite.config.js`](vite.config.js) |
| **Public Zero-Login Portals** | **4 public portals** (`/showcase`, `/premiere/:slug` + expiring/revocable `?token=`, `/intake`, `/phone-cam`) + **AG-UI SSE** + **Team SSE** + **OAW** | [`server/routes/portals.js`](server/routes/portals.js) · [`server/routes/team.js`](server/routes/team.js) |
| **MCP (`2025-11-25`) & A2A** | **26 schema-validated tools** over both stdio (`node server/sva-mcp.mjs`) & Streamable HTTP (`POST /mcp`) + persistent `POST /a2a` | [`server/sva-mcp.mjs`](server/sva-mcp.mjs) |
| **Seeded Agent Fleet** | **29 specialist agents** (`24` Chandra roles + `MD-01..MD-05`; P2P `ask_agent`, Cron Routines, Auto-Review & Stage-0/2.5 active) | [`server/db.js`](server/db.js) · [`server/team/`](server/team/) |
| **Automated Test Suite** | **36 offline deterministic tests** across **10 test files** (`e2e`, `engine`, `media`, `security_phase0`, `token_cache_doctor`, `v9-hardening`, `v91-engine`, `v92-studio-agui`, `v93-round7`, `v94-team-os`) | `npm test` |
| **Live Visual Verification** | **89 verified browser screenshots** documenting `v1.0.0` → `v8.3.0` | [`docs/screenshots/`](docs/screenshots/) |

---

## Table of Contents

1. [Thought Process & Architectural Philosophy](#1-thought-process--architectural-philosophy)
2. [Evolution Arc: From V12 Engine to Grand Touring Supercar](#2-evolution-arc-from-v12-engine-to-grand-touring-supercar)
3. [System Architecture](#3-system-architecture)
4. [Complete Feature Map — Everything the Entire App Does](#4-complete-feature-map--everything-the-entire-app-does)
5. [Flagship Live Visual Proofs](#5-flagship-live-visual-proofs)
6. [Quick Start, Configuration & Blind-Audit Verification](#6-quick-start-configuration--blind-audit-verification)
7. [Honest Expectations, Trade-Offs & Known Limitations](#7-honest-expectations-trade-offs--known-limitations)
8. [Next Steps & Engineering Roadmap (`v8.4.0` → `v9.0.0`)](#8-next-steps--engineering-roadmap-v840--v900)
9. [Documentation Hub & Release Timeline](#9-documentation-hub--release-timeline)

---

## 1. Thought Process & Architectural Philosophy

### 1.1 The Problem Being Solved
Modern solo creators, technical founders, and boutique studios are trapped across a dozen disconnected cloud SaaS tools: one app for LLM reasoning, another for image/video generation, another for voice cloning/dubbing, another for transcription/captions, another for NLE editing, another for thumbnails, another for 3D modeling/merch, another for client review portals, and another for security/provenance. Every tool charges recurring rent, locks assets behind proprietary formats, hides whether outputs were hallucinated, and breaks the moment an API key expires.

**FRAYMUS** was built around one thesis: **a single local repository running on your own workstation should unify reasoning, security verification, multimedia production, physical merch fabrication, and public client delivery — while keeping the database, cryptographic keys, and finished deliverables 100% under the operator's ownership.**

### 1.2 Four Core Design Principles

1. **Zero-Framework Backend Sovereignty (`Node.js >=22.5`)**
   Instead of layering Express, Prisma, native SQLite C++ bindings (`better-sqlite3`), zip libraries, or cloud SDKs that rot across Node upgrades, the entire server runs on **built-in Node.js primitives** (`node:http`, `node:sqlite`, `node:crypto`, `node:zlib`, `node:child_process`). Even `.zip` creation (Release Kits, Launch Empires, Cold Backups, Owned Agent Workspaces) and NES chiptune/procedural Foley `.wav` synthesis are pure-Node implementations.
2. **Free-First, Local-First & Gracefully Degrading**
   Paid remote APIs (OpenAI, Anthropic, Gemini, OpenRouter, Replicate) are **strictly opt-in**. When local power tools are present (**NVIDIA RTX ComfyUI**, **Blender 5.3**, **Ollama**, **FFmpeg/FFprobe**, **Python `edge-tts`**, **`yt-dlp`**, **`faster-whisper`**), FRAYMUS uses them at `$0.00/sec`. When any external binary or GPU server is absent — such as during CI, automated tests, or laptop-only offline operation — every pipeline degrades deterministically instead of crashing.
3. **Cryptographic Provenance & Epistemic Humility**
   AI systems lie confidently. FRAYMUS treats unverified output as untrusted until it passes mathematical and structural gates:
   - **Privacy Membrane & SVA v2.1** scrub PII/secrets, Unicode stego, spoken digits, and L0 exploit payloads before prompts leave the box.
   - **Ed25519 `SVA-ER/1` Execution Receipts** (`@eyeoverthink/sva-gate`), **GlyphSmith invisible stego**, and **Pinned-Key RFC 6962 Binary Merkle Inclusion Proofs** allow any recipient to verify deliverables offline.
   - **Calibrated Epistemic Judge** caps confidence (`<= 82%`) and enforces planted-fake / invented-term / verbatim-quote audits; the **Offline Cited Knowledge Base** refuses to answer when local evidence is absent.
   - **Regression-Gated Think Loop** rolls back any self-proposed rule rewrite if any previously passing goal regresses.
4. **Calibrated Against Real Creator Footage (Not Just Toy Fixtures)**
   Rather than testing only against synthetic placeholders, `v7.1`–`v8.3` were calibrated live against the author's real YouTube channel (**Vaughn Scott · `@eyeoverthink4709` / Eyeoverthink®**, 10 real coding, live acoustic vocal, apparel, and Arduino hardware videos) — forcing real-world fixes for Windows FFmpeg `drawtext` fonts, PyAV-free `faster-whisper` audio decoding, Silero VAD filtering on singing vocals, and real RTX 5070 `Wan 2.2 TI2V 5B` neural talking-head compositing.

---

## 2. Evolution Arc: From V12 Engine to Grand Touring Supercar

Understanding *why* the codebase is shaped the way it is makes reviewing it straightforward. FRAYMUS evolved across **four deliberate eras**:

| Era | Versions | Engineering Objective | Key Milestones |
| :--- | :--- | :--- | :--- |
| **Era 1 · The V12 Engine** | `v1.0.0` – `v6.6.0` | Build the core reasoning chain, persistence, 3D/film/audio/avatar/dubbing/clip/ad/cartoon pipelines, render queue, cold backup, and telemetry. | 4-Stage JEV Logic Chain, 29-Agent Fleet, SQLite WAL, `SVA-Gate`, Blender 5.3 Previz & `Blender-by-Parts` Three.js, RTX `SDXL` + `Wan 2.2` Dual-State Neural Twin, Multi-Track NLE, Launch Empire 6-Stage Autopilot, HTTP `206` Streaming, Ed25519 Backups, Serial Render Queue & 8-Pt Diagnostics. |
| **Era 2 · 4-Wave Ecosystem Unification** | `v6.7.0` – `v7.0.0` | Audit the author's broader GitHub portfolio and absorb every missing security, fabrication, agency, and self-repair capability into one unified app. | **Wave 1 (`v6.7`)**: SVA v2.1 Security Hub + 14-Attack Lab + 6-Tool Stdio MCP (`server/sva-mcp.mjs`). **Wave 2 (`v6.8`)**: Pro Thumbnails, Merch `.svg`/HTV/Warhol/3D `.stl` & `2-Bit Game Boy`. **Wave 3 (`v6.9`)**: Public `/intake` Lead Funnel, Owned Agent `.zip` Factory & ECS Mission Board. **Wave 4 (`v7.0`)**: Regression-Gated Think Loop, Measured Model Pool, Offline Cited RAG & RFC 6962 Merkle Vault. |
| **Era 3 · Real-Content Calibration** | `v7.1.0` – `v7.2.0` | Stress-test the unified engine on genuine real-world creator video/audio (`@eyeoverthink4709`) from ingest to multilingual global premiere. | Creator Vault Importer (`yt-dlp`), real `<=12s` voice/frame extraction, 4-Studio Real-Content Benchmark (`18.4s`), Creator-to-Digital-Twin promoter (`twin_cafc21a6`), FFmpeg silence-based `.vtt`/`.srt` captioner & 1-Click Multilingual Premiere Launch (`10/10` verified). |
| **Era 4 · The Grand Touring Body & Public Showroom** | `v8.0.0` – `v8.3.0` | Wrap the 41-studio "V12 engine" in a cohesive, discoverable luxury cockpit and public showcase ("paint, leather seats, smart steering wheel, transmission, emissions, registration, insurance, roadside, and dealership showroom"). | **v8.0**: Apex Cockpit, Obsidian Carbon Dark / Pearl Silver Light themes, 5-Bay Garage Selector, `Ctrl+K` Smart Steering Wheel, 4-Step First-Drive Tour, Live RTX HUD, 6-Gear Transmission Strip, Auto-Drive Co-Pilot, 6-Pt Ed25519 Emissions Certificate, Owner Passport, Backup Insurance & 24/7 Roadside. **v8.1**: Local `faster-whisper` neural STT (`1.81s` / 90s audio) + Luxury `/premiere/:slug` Theater. **v8.2**: Slide-Over Global Mission Drawer, Whisper Spoken-Hook `9:16` Shorts (`Hook 96/100`), `[MM:SS]` Review Seek Pills & Grand Touring `/intake`. **v8.3**: Public Zero-Login `/showcase` Portfolio Hub + Real RTX `Wan 2.2` Twin × Arduino Fireplace Split-Screen Broadcast. |

---

## 3. System Architecture

```mermaid
flowchart TB
  subgraph Public["Public Zero-Login Portals & Discovery"]
    Showcase["/showcase\nPublic Creator Showroom (v8.3)"]
    Premiere["/premiere/:slug\nGrand Touring Multilingual Theater (v8.1)"]
    Intake["/intake\nHoneypot + Rate-Limited Lead Funnel (v8.2)"]
    PhoneCam["/phone-cam\nLAN QR Mobile Gyro Viewfinder (v3.4)"]
    OAW["/.well-known/agent-card.json\n& /agent-manifest.json (v6.7)"]
  end

  subgraph UI["Grand Touring Frontend Chassis (React 19 · Vite 6 · TanStack Router · Tailwind · Three.js)"]
    Shell["AppShell + Persistent RTX HUD + Obsidian/Pearl Theme"]
    Wheel["Ctrl+K Smart Steering Wheel + 4-Step Guided Tour (v8.0)"]
    Drawer["Slide-Over Global Mission & Queue Drawer (v8.2)"]
    Routes["11 Core Routes (/, /approve, /media, /code, /engagements, /skills, /ledger, /fleet, /bus, /stack, /settings)"]
    Garage["5-Bay Garage Selector · 41 Sovereign Studios (39 Media Panels)"]
  end

  subgraph Core["Zero-Framework Node.js 22.5+ Runtime (server/)"]
    HTTP["server/index.js\n254 HTTP/SSE Handlers · HTTP 206 Byte-Range · Optional Access Key"]
    Chain["server/chain/engine.js\n4-Stage JEV Logic Chain · Skill Crystallizer · Privacy Membrane"]
    SVA["server/sva.js + @eyeoverthink/sva-gate\nEd25519 SVA-ER/1 · GlyphSmith · RFC 6962 Merkle · SVA v2.1"]
    Engines["server/media/* (50 Engines)\nNLE · Launch Empire · Creator Vault · Whisper · RTX · Blender · Merch · Security · Think Loop"]
    MCP["server/sva-mcp.mjs\nStandalone 6-Tool Stdio JSON-RPC 2.0 MCP Server"]
    DB["server/db.js\nSQLite WAL (13 Tables + kv_settings JSON Store) · ./data/fraymus.db"]
  end

  subgraph LocalTools["Optional Local Hardware & Media Stack (Graceful Offline Fallback)"]
    RTX["NVIDIA RTX ComfyUI\nSDXL · Animagine XL 4.0 · Wan 2.2 TI2V 5B · ACE-Step 1.5"]
    Blender["Blender 5.3 Headless\nPreviz · Blender-by-Parts .glb/.blend · 360 Turntable"]
    AudioVid["FFmpeg / FFprobe · yt-dlp · edge-tts · faster-whisper (Python 3.12 PCM)"]
    LLM["Local Ollama (llama3.1 / qwen3 / hermes3)\nor Opt-In Cloud Providers (OpenAI/Anthropic/Gemini/OpenRouter)"]
  end

  Public --> HTTP
  UI --> HTTP
  HTTP --> Chain
  HTTP --> SVA
  HTTP --> Engines
  Chain --> DB
  SVA --> DB
  Engines --> DB
  Engines --> LocalTools
  MCP --> SVA
```

### 3.1 Persistence & Storage Design (`server/db.js`)
FRAYMUS stores all state in a single local SQLite database (`./data/fraymus.db`, configurable via `FRAYMUS_DB_PATH`) using Node.js 22.5+'s built-in `node:sqlite` (`DatabaseSync`) in `WAL` mode:
- **12 Normalized Domain Tables:** `chain_runs`, `crystallized_skills`, `ledger_entries`, `agent_slots`, `workflow_nodes`, `bus_events`, `intelligence_artifacts`, `media_assets`, `media_jobs`, `studio_projects`, `code_artifacts`, `engagements`.
- **1 Key-Value Configuration & Studio Log Table (`kv_settings`):** Stores workspace preferences, owner registration passport, active theme/provider settings, and bounded JSON arrays for studio runs (`v4.0`–`v8.3`), digital twins, leads, premieres, and emissions certificates. *(See [§7](#7-honest-expectations-trade-offs--known-limitations) for the exact trade-offs of this hybrid design.)*
- **File Vault (`./data/media/`):** Stores generated MP4/MP3/WAV/PNG/SVG/STL/GLB/VTT/SRT/ZIP deliverables, served with RFC 7233 **HTTP `206 Partial Content` byte-range streaming** (`Accept-Ranges: bytes`) for smooth browser scrubbing.

### 3.2 Local Hardware Stack & Graceful Offline Fallbacks

| Local Tool / Service | Used For | Behavior When Absent (Offline / CI Mode) |
| :--- | :--- | :--- |
| **Node.js `>=22.5`** *(Required)* | Entire HTTP/SSE API, SQLite WAL, Ed25519 crypto, pure-Node PKZIP, WAV chiptune/Foley synth, MCP server | Required runtime. |
| **FFmpeg / FFprobe** *(Strongly Recommended)* | NLE stitching, `-14 LUFS` EBU R128 mastering, `sidechaincompress` ducking, `9:16` reframing, `2-Bit` dither, `silencedetect` captions, audio PCM decode for Whisper, frame/clip extraction | Pipelines that require FFmpeg report missing binary cleanly in 8-Point Self-Diagnostics; dry-run/metadata pipelines still pass. |
| **NVIDIA RTX + ComfyUI** *(Optional)* | Local `SDXL` stills/keyframes, `Animagine XL 4.0` anime, `Wan 2.2 TI2V 5B` neural talking-head loops, `ACE-Step 1.5` music | Falls back automatically to deterministic procedural/canvas/FFmpeg visual synthesis or free-first image cascade (`$0.00`). |
| **Blender 5.3 Headless** *(Optional)* | Low-poly cinema previz, `Blender-by-Parts` multi-section `.glb`/`.blend` models + 360° turntables, Phone-Cam gyro filming | Skips headless Blender execution cleanly and exports valid specs/prompts/fallback assets. |
| **Local Ollama** *(Optional)* | Local Logic Chain LLM stages, multilingual script translation, viral hook scoring, CTR titles, custom 8-bit ideas | Automatically routes to the built-in deterministic offline reasoning & heuristic engine. |
| **Python `edge-tts`** *(Optional)* | Neural multilingual dialogue & narration (`ES/FR/JA/DE/BR/IT/IN/EN`) with exact WordBoundary timings | Falls back cleanly to deterministic pure-Node procedural audio/speech cadence beds. |
| **Python `faster-whisper`** *(Optional)* | Local neural Speech-to-Text (`server/media/whisper_runner.py` via FFmpeg 16kHz float32 PCM pipe; auto-detects Python 3.12 via `FRAYMUS_WHISPER_PYTHON`) | Falls back automatically to FFmpeg `silencedetect` caption segmentation (`v7.2`). |
| **Python `yt-dlp`** *(Optional)* | Sovereign Creator Vault video ingest from YouTube channels/Shorts (`v7.1`) | Creator Vault catalog browsing, local file ingestion, and dry-run benchmarks remain fully functional. |

---

## 4. Complete Feature Map — Everything the Entire App Does

### 4.1 All 11 Core Application Routes (`src/routes/`)

| Route | View Name | What It Does |
| :--- | :--- | :--- |
| **`/`** | **Logic Chain Workbench** | Run the 4-stage **JEV Consensus Logic Chain** (`Architect → Critic → Judge → Verifier`), inspect Privacy Membrane redactions, view crystallized skills, and sign every run with an Ed25519 `SVA-ER/1` receipt. |
| **`/approve`** | **Human-in-the-Loop JEV Approval Queue** | Review queued AI plans and rendered studio productions with an inline playable `16:9` video preview; **1-click Approve-to-Publish** SHA-256 hashes deliverables, builds a signed Release Kit `.zip`, launches `/premiere/:slug`, and logs an Engagement. |
| **`/media`** | **Grand Touring Media & Sovereign Studio (`41 Studios · 5 Bays`)** | The main production cockpit housing the Apex Cockpit, 5-Bay Garage Selector, instant studio search, 6-Gear Cross-Studio Handoff strip, and all 41 studios (detailed in [§4.3](#43-all-5-supercar-garage-bays-41-sovereign-studios)). |
| **`/code`** | **Code & Artifact Forge** | Generate, inspect, and persist verified code artifacts linked to Logic Chain runs and crystallized skills. |
| **`/engagements`** | **Client Engagements & Delivery CRM** | Track client engagements, deliverables, approval states, and promoted leads from the public `/intake` funnel. |
| **`/skills`** | **Crystallized Skills Library** | Zero-LLM deterministic **Skill Crystallizer** storing reusable prompt/workflow blueprints across coding, strategy, security, and media domains. |
| **`/ledger`** | **Cryptographic Execution Ledger** | Immutable SQLite audit log of all signed `SVA-ER/1` Ed25519 execution receipts with offline cryptographic signature verification. |
| **`/fleet`** | **29-Agent Specialist Fleet** | Manage and inspect the 24 Chandra specialist agents plus `MD-01..MD-05` Media Directors, their domain roles, and execution assignments. |
| **`/bus`** | **Live Agent Event Bus** | Real-time SSE stream and history of inter-agent bus events, pipeline stage completions, and system alerts. |
| **`/stack`** | **Local AI Stack & Provider Diagnostics** | Probe and auto-wire local Ollama models, RTX ComfyUI endpoints, Blender, FFmpeg, Whisper, and opt-in cloud LLM/image providers. |
| **`/settings`** | **Workspace Configuration & Access Control** | Configure LLM/image routing, Obsidian/Pearl appearance, owner brand identity, and optional `FRAYMUS_ACCESS_KEY` protection. |

Plus three **Global Cockpit Overlays** available from *every* page:
- **Persistent Top Telemetry HUD**: Live NVIDIA RTX GPU VRAM/Temp/Utilization, active model status, theme toggle (`Obsidian Carbon Dark` / `Pearl Silver Light`), and quick portal links.
- **`Ctrl+K` Smart Steering Wheel (`CommandWheel.jsx`)**: Fuzzy instant launcher for any of the 41 studios, 11 routes, 4 public portals, and 1-click cockpit actions + **4-Step First-Drive Guided Tour**.
- **Slide-Over Global Mission & Queue Drawer (`MissionDrawer.jsx`)**: Live RTX telemetry, 1-click Emissions Check & Backup Insurance, clickable `/premiere/:slug` & `/showcase` links, and Background Render Queue Pause/Resume without leaving your current page.

---

### 4.2 Public Zero-Login Portals, Open Agentic Web & Stdio MCP Server

| Endpoint / Command | Audience | Capabilities |
| :--- | :--- | :--- |
| **`GET /showcase`** | Public Visitors / Clients | **Sovereign Creator Showcase & Portfolio Hub (`v8.3.0`)**: Auto-populated directly from live SQLite vault — displays featured RTX `Wan 2.2` Twin split-screen broadcasts, live Multilingual Screening Rooms, NLE sizzle reels, Whisper `9:16` Viral Shorts, Physical Merch Warhol + 3D `.stl`, `2-Bit Game Boy` drops, Whisper transcripts, and direct `/intake` CTA. |
| **`GET /premiere/:slug`** | Clients / Reviewers | **Grand Touring Multilingual Premiere Theater (`v8.1–v8.2`)**: Zero-login screening room with `0.75×–1.5×` speed control, live in-player language switcher (`ES/FR/JA/DE/BR/IT/IN/EN`), clickable WebVTT transcript cue seeking, `@ Pin Current Time` review notes with clickable `[MM:SS]` seek pills, 1-click Copy Share Link, Client Sign-Off, `.zip` download, and live offline `10/10` SHA-256 + Ed25519 verification. |
| **`GET /intake`** + **`POST /api/leads`** | Prospective Clients | **Grand Touring Public Lead Intake Funnel (`v6.9` / `v8.2`)**: Honeypot + per-IP rate-limited intake form that auto-scores opportunities into Tier A/B/C, drafts tailored outreach, and 1-click promotes qualified leads into `/engagements`. |
| **`GET /phone-cam`** | Studio Operator (Phone/Tablet) | **Offline LAN QR Mobile Cinema Viewfinder (`v3.4`)**: Streams phone gyroscope camera motion over local Wi-Fi straight into Blender 5.3 previz and `Blender-by-Parts` hero rigs. |
| **`GET /.well-known/agent-card.json`** & **`/agent-manifest.json`** | External AI Agents | **Open Agentic Web Discovery (`v6.7`)**: Machine-readable A2A / capability manifest advertising FRAYMUS's verified services and endpoints. |
| **`node server/sva-mcp.mjs`** | Claude Code / Cursor / Windsurf / Codex | **Zero-Dependency Stdio JSON-RPC 2.0 MCP Server (`v6.7`)** exposing **6 live tools**: `sva_seal_stream`, `sva_scan_unicode_stego`, `sva_voice_shield`, `sva_scan_l0_exploits`, `sva_epistemic_judge`, and `sva_run_14_attacks`. |

---

### 4.3 All 5 Supercar Garage Bays (41 Sovereign Studios)

Inside **`/media`**, all **41 studios** are organized into **5 Garage Bays** (with instant fuzzy search and an `All Studios (41)` view):

#### Bay 1 · Cockpit & Creator (`7` Studios)
| Tab ID | Studio | Core Capability |
| :--- | :--- | :--- |
| `apex-cockpit` | **Apex Cockpit (`v8.0`)** | 6-Gear Cross-Studio Strip, state-driven Auto-Drive Co-Pilot, 6-Point Ed25519 Emissions Certificate (`6/6 PASS`), Owner Registration Passport, Backup Insurance & 1-Click 24/7 Roadside Assistance. |
| `creator-vault` | **Creator Vault Importer (`v7.1–v8.2`)** | Channel catalog (`@eyeoverthink4709` + any YouTube URL/Short), `yt-dlp` ingest, `<=12s` vocal/frame extraction, 4-Studio Real Benchmark, Creator-to-Digital-Twin promoter, local `faster-whisper` STT (`v8.1`), Whisper Spoken-Hook `9:16` Shorts (`v8.2`), and 1-Click Global Premiere Launch (`v7.2`). |
| `launch-empire` | **Launch Empire Autopilot (`v6.3`)** | 1-Brief → 6-Stage SSE Autopilot: Auto-NLE Stitch → 2× `9:16` Shorts → `ES/FR/JA` Dubs → 3× CTR Thumbnails + 5 Titles → `/premiere/:slug` → 21-Deliverable Signed `.zip`. |
| `nle-stitcher` | **Multi-Track NLE Stitcher (`v6.2`)** | Local multi-clip V1 timeline (`hard-cut` / `crossfade` / `dip-black`), V2 corner RTX Neural Twin PiP, A2 sidechain-ducked music bed, `-14 LUFS` Cinema/TV LUT master, `TIMELINE_EDL.json` & cross-studio handoff. |
| `render-queue` | **Render Queue & 8-Pt Doctor (`v6.6`)** | GPU-safe serial background render queue (`P1/P2/P3`, Pause/Resume, Retry, Cancel, SSE telemetry, HMAC webhooks) + 8-Point Local Subsystem Diagnostics & 4 Guided Starter Blueprints. |
| `backup-sync` | **Backup, Restore & LAN Sync (`v6.5`)** | Ed25519 + SHA-256 signed cold-backup `.zip` (secrets auto-redacted), offline verification + Safe Merge/Replace Restore, and LAN Wi-Fi QR Sync. |
| `distribution-command` | **Distribution & Hardware Ops (`v6.4`)** | 5-channel drop compiler (YouTube, Shorts CSV, X Thread, LinkedIn, Client HTML Email), HMAC/Ed25519 signed webhooks, Premiere Sign-Off tracker, live `nvidia-smi` telemetry, and Safe Temp-File Pruner. |

#### Bay 2 · Avatars & Voice (`5` Studios)
| Tab ID | Studio | Core Capability |
| :--- | :--- | :--- |
| `clone-director` | **Avatar Clone Director (`v5.6`)** | 8-Section Verbatim Timeline Prompt, Dual-Anchor Face (`@image_1`) + Outfit (`@image_2`) lock, 5 Clone Formats, 4 Gaze Presets, `<=13s` audio chunker & Dual-State RTX Neural Twin preview. |
| `realism-lab` | **AI Influencer Realism Lab (`v5.5`)** | 9-Question Realism Intake, Anti-AI Vocabulary Rewriter, 6 Skin Imperfection Anchors, local RTX SDXL candid portraits, `24mm` Phone-Cam Optical FX & 4-Stage Sovereign Voice Consistency pipeline. |
| `global-dubbing` | **Global Auto-Dubbing (`v4.7–v4.9`)** | Local Ollama translation across 7 languages (`ES/FR/JA/DE/BR/IT/IN`), native `edge-tts` WordBoundary synthesis, Neural Twin lip-sync re-timing, Unicode/CJK/Devanagari-safe ASS + WebVTT captions & `-14 LUFS` Global Kit `.zip`. |
| `reaction-studio` | **Split-Screen Reaction Studio (`v5.3` / `v8.3`)** | Pairs any vertical Short or gameplay/hardware video with a Speech-Reactive Dual-State RTX `Wan 2.2` Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo) across 3 broadcast stages (`16:9`, `-14/-15 LUFS`). |
| `broadcast` | **Broadcast, Band & Glyph (`v2.8–v3.1`)** | Real-Face Digital Twin Vault, `looseScrew` 60FPS deck, `Fraymus-Band` groove engine, and GlyphSmith invisible Ed25519 emoji steganography. |

#### Bay 3 · Shorts & Merch (`7` Studios)
| Tab ID | Studio | Core Capability |
| :--- | :--- | :--- |
| `creative-forge` | **Creative Forge, Merch & 2-Bit (`v6.8`)** | 4 Pro Layer Thumbnail presets (with honest `EXAMPLE - REPLACE` metric guardrail), Vinyl Cutter `.svg`, Mirrored HTV `.png`/`.svg`, 4-Panel Warhol Pop-Art, watertight 3D-printable `.stl` relief meshes & `2-Bit Game Boy` / Motion Comic video recipes. |
| `viral-clips` | **Viral Clip Extractor (`v5.0`)** | Retention-hook extraction (`80–99/100`), `16:9` → `9:16` Blurred Pillar or Smart Center-Crop reframing, kinetic hook banners, `-14 LUFS` mastering & YouTube `CHAPTERS.txt`. |
| `ctr-lab` | **CTR Thumbnail A/B Lab (`v5.4`)** | 3 competing `1280×720` High-CTR thumbnails with circular Twin cutout + 5 scored viral titles + live YouTube Desktop & Mobile Home Feed A/B simulator. |
| `pixel-explainer` | **8-Bit Retro Edutainment (`v5.1`)** | 10-Idea Fact-Grounded Science/Tech Matrix, RTX SDXL → 8-bit nearest-neighbor pixel quantizer, true `ffmpeg -sseof -0.1` last-frame chaining & pure-Node NES square-wave chiptune WAV. |
| `channel-batch` | **Channel Batch Factory (`v5.2`)** | 1-to-7 episode SSE batch queue, 3/5/7-Day publishing calendar, RFC-4180 `UPLOAD_SCHEDULE.csv`, `CHANNEL_PLAYBOOK.md` & Channel Drop `.zip`. |
| `shorts` | **Story Shorts Factory (`v2.3`)** | 18-rule frame-accurate Story Shorts pipeline with free-first visual cascade, `edge-tts` narration, Ken Burns motion & `/approve` handoff. |
| `distribution` | **Social Coverage & B-Roll (`v3.9`)** | `16:9` + `9:16` + `1:1` + `1280×720` Thumb multi-export, 4-Angle Coverage Sheets (`1536×864`), 7-Element UGC B-Roll & 3D→Cinema film bridge. |

#### Bay 4 · Cinema & 3D (`19` Studios)
| Tab ID | Studio | Core Capability |
| :--- | :--- | :--- |
| `cartoon-bible` | **5-Skill Cartoon Show Bible (`v6.0`)** | 5 portable `SKILL.md` files strictly separating `STYLE` vs `FINISH`, outfit-only `@image1` turnarounds, `2.0m` doorway scale plates, `ffprobe` voice-timed hard cuts & 3s tail continuity. |
| `trailer-architect` | **Game Trailer Architect (`v5.9`)** | Music-first BPM arc, 2-view `18%` neutral gray prop sheets, 8-Block sequence compiler, `480p` draft → critique patch loop → `1080p` De-AI LUT finalize. |
| `ad-multiplier` | **Cinematic Ad & SKU Multiplier (`v5.8`)** | Lookbook-to-Style-Block compiler, `4:5` Product Reference (`@Image1`) + Label Typography Authority (`@Image2`) & exact-ms `0ms`-drift SKU-swap factory. |
| `music-video` | **AI Music Video Director (`v5.7`)** | Multi-voice song blueprint, mandatory vocal-only stem isolation (`<=15s` phrase chunks), 6-panel `8mm` fisheye swap sheet & BPM-grid auto-assembler. |
| `director-agent` | **Autonomous 6-Stage Film Director (`v4.0`)** | 1-brief autonomous pipeline (`Brief Lock → Audit/DNA → Blender/RTX → Master MP4 → Multi-Export → Ed25519 Dossier & /approve`). |
| `audio-master` | **Broadcast Audio Mastering DAW (`v4.2`)** | 3-channel console (Dialogue + Sidechain-Ducked Music + Procedural 44.1kHz Foley), EBU R128 (`-14/-16/-23/-10 LUFS`), 4-lane PCM SVG waveforms & MP4 re-mux. |
| `virtual-switcher` | **Multi-Cam Virtual Switcher (`v4.3`)** | OBS-free Dual `PVW`/`PGM` Control Room, 4-Cam Tally Deck, 5 Broadcast Layouts, live Chyron/Ticker burn & Switching EDL JSON. |
| `studio` | **Pro Video Studio (`v2.6`)** | Multi-scene studio video workspace with local asset library and direct timeline assembly. |
| `cinema` | **Cinema Sequencer (`v3.5–v3.6`)** | Cast-locked multi-shot NLE, Dual Start→End RTX Cinema Sweep & `2.39:1` Cinemascope `-14 LUFS` master. |
| `showrunner` | **Sovereign Showrunner (`v3.8`)** | Source-free Master Style DNA, multi-character `SPEAKER: line` episodes, `#00FF00` chromakey+despill green-screen twin & 5 Anti-AI broadcast finishes. |
| `worldbible` | **Cast & World Bible (`v3.3`)** | 3-panel `18% Neutral Gray` character reference sheets, 4-panel location sheets & 10-Block Director Prompt compiler. |
| `blender` | **Blender 5.3 Previz (`v3.2` / `v3.4`)** | Headless Blender 5.3 low-poly previz, LAN QR Phone-Cam gyro camera sync & 1:1 RTX live-action pass. |
| `parts3d` | **Blender-by-Parts & Three.js (`v3.7`)** | 4-view ortho sheet → metric `parts.json` → `<2ms` arithmetic audit → headless Blender `.glb`/`.blend` + 360° turntable → live interactive Three.js viewer & standalone HTML export. |
| `hyperframes` | **HyperFrames Video (`v2.3`)** | Frame-accurate motion-graphic title/promo renderer (`landscape` / `vertical` / `square`). |
| `hypit` | **Hypit & `<shaped-player>` (`v2.7`)** | Shaped mask player and rapid visual teaser assembly. |
| `dag` | **Visual DAG & REA (`v2.3`)** | Visual node graph with checkerboard alpha isolation and REA relight/restyle goals. |
| `cantor` | **Cantor / Geometric Synth (`v2.5`)** | Procedural mathematical visual patterns and fractal staging plates. |
| `forge` | **FORGE Arena & Style DNA (`v2.6`)** | Side-by-side visual prompt arena with Style DNA extraction and Compare Slider. |
| `kits` | **Hero Media Kits (`v2.2`)** | Brief-driven hero visual kits with free-first image cascade and Ed25519 provenance. |

#### Bay 5 · Security & AI (`3` Studios)
| Tab ID | Studio | Core Capability |
| :--- | :--- | :--- |
| `intelligence-loop` | **Intelligence Loop & Merkle Vault (`v7.0`)** | Regression-Gated Think Loop (`compile → run → miss → rewrite → replay → commit`), Measured Model-Pool Latency Router, Evidence-Citing Goal Engine, Offline Cited Knowledge Base (`8s` circuit breaker) & Pinned-Key RFC 6962 Binary Merkle Inclusion Verifier. |
| `agency-factory` | **Agency Factory & ECS Board (`v6.9`)** | Lead Discovery Copilot (`/intake` + Tier A/B/C + `/engagements` promotion), Client-Owned Standalone Node.js Agent `.zip` Factory (`0` vendor lock-in), and deterministic Fixed-Timestep ECS Mission Audit Board. |
| `security-hub` | **SVA v2.1 Security & Epistemic Hub (`v6.7`)** | Split-Token StreamSeal, Unicode Tag/Variation-Selector Stego Scrubber, Spoken-PII Voice Shield, L0 Static CVE Scanner, Calibrated Epistemic Judge (`82%` cap), live 14-Attack Adversarial Red-Team Lab (`14/14 Blocked`) & Open Agentic Web / MCP control center. |

---

## 5. Flagship Live Visual Proofs

All 89 screenshots in [`docs/screenshots/`](docs/screenshots/) were captured live against running FRAYMUS instances (no mockups). Selected milestones:

| `v8.3.0` Public Sovereign Creator Showcase (`/showcase`) | `v8.0.0` Grand Touring Apex Cockpit (`/media`) |
| :---: | :---: |
| ![v8.3.0 Public Showcase](docs/screenshots/89-public-sovereign-showcase-v83.png) | ![v8.0.0 Apex Cockpit](docs/screenshots/86-apex-cockpit-grand-touring-v80.png) |
| **`v8.1.0` Grand Touring `/premiere/:slug` Theater + Local Whisper STT** | **`v8.2.0` Slide-Over Global Mission Drawer & `/intake` Funnel** |
| ![v8.1.0 Premiere Whisper](docs/screenshots/87-grand-touring-premiere-whisper-v81.png) | ![v8.2.0 Mission Drawer](docs/screenshots/88-global-mission-drawer-intake-v82.png) |
| **`v7.2.0` Real-Footage Creator Twin & Global Multilingual Launch** | **`v7.0.0` Regression-Gated Think Loop & RFC 6962 Merkle Vault** |
| ![v7.2.0 Creator Twin Premiere](docs/screenshots/85-creator-twin-global-premiere-v72.png) | ![v7.0.0 Think Loop Merkle](docs/screenshots/83-intelligence-loop-merkle-v70.png) |
| **`v6.7.0` SVA v2.1 Security Hub & 14-Attack Adversarial Lab** | **`v6.3.0` 1-Click 6-Stage Launch Empire Autopilot (`21` Deliverables)** |
| ![v6.7.0 SVA Security Hub](docs/screenshots/80-sva-security-epistemic-judge-v67.png) | ![v6.3.0 Launch Empire](docs/screenshots/76-launch-empire-autopilot-v63.png) |

See [`docs/README.md`](docs/README.md) for the milestone gallery spanning screenshots `01` through `89`.

---

## 6. Quick Start, Configuration & Blind-Audit Verification

### 6.1 Prerequisites & Install
- **Required:** **Node.js `>=22.5.0`** (uses built-in `node:sqlite`).
- **Optional (for full local GPU/audio/3D/STT pipelines):** `ffmpeg` / `ffprobe` on `PATH`, Python 3 + `edge-tts` + `yt-dlp`, Python 3.12 + `faster-whisper` (for local neural STT), Blender 5.3, Ollama (`http://127.0.0.1:11434`), and local ComfyUI.

```bash
git clone https://github.com/eyeoverthink/fraymus-logic-agent.git
cd fraymus-logic-agent
npm install
cp .env.example .env
```

### 6.2 Everyday Commands

```bash
# Run the complete offline deterministic test suite (20 tests across 4 files)
npm test

# Lint the entire server/ + src/ codebase (0 errors expected)
npm run lint

# Build the production React 19 + Vite 6 bundle into ./dist
npm run build

# Start production server (serves both /api, public portals, and ./dist SPA on PORT=3001)
npm start

# Start full hot-reload dev mode (API on 3001 + Vite HMR on 5173)
npm run dev

# Start the standalone 6-tool SVA v2.1 Stdio MCP Server for Claude Code / Cursor / Codex
node server/sva-mcp.mjs
```

### 6.3 Blind-Audit 2-Minute Verification Checklist

If you are an independent engineer or AI agent auditing this repository cold, run these exact checks to verify every major claim in this README against live execution:

```bash
# 1. Verify zero lint errors
npm run lint

# 2. Verify all 20 offline deterministic tests pass (includes v1.0 -> v8.3.1 E2E + Phase 0 security & manifold STL tests)
npm test

# 3. Verify clean production SPA build
npm run build

# 4. Boot the server on an ephemeral port and verify core, security, and public endpoints
PORT=3099 node server/index.js &
# In another shell:
curl -s http://127.0.0.1:3099/api/health
curl -s http://127.0.0.1:3099/.well-known/agent-card.json
curl -s http://127.0.0.1:3099/api/media/apex-cockpit/summary
curl -s http://127.0.0.1:3099/api/media/security-hub/context
curl -sI http://127.0.0.1:3099/showcase
curl -sI http://127.0.0.1:3099/intake

# 5. Verify the standalone Stdio MCP Server advertises all 6 SVA v2.1 tools
printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n' | node server/sva-mcp.mjs
```

### 6.4 Environment Variables (`.env`)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` / `API_PORT` | `3001` | Production server port / dev backend API port. |
| `VITE_PORT` | `5173` | Vite dev server port. |
| `FRAYMUS_DB_PATH` | `./data/fraymus.db` | Path to the SQLite WAL database. |
| `FRAYMUS_ACCESS_KEY` | *(empty)* | Optional shared bearer/header secret to protect non-public API routes on LAN/VPS deployments. Leave empty for open local workstation mode. |
| `LLM_PROVIDER` | `local` | `local` (deterministic offline), `ollama`, `openai`, `anthropic`, `gemini`, `openrouter`, or `custom`. |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434/v1` | Local Ollama OpenAI-compatible base URL. |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` / `OPENROUTER_API_KEY` | *(empty)* | Strictly opt-in remote LLM keys. |
| `FRAYMUS_LIVE_FREE_IMAGES` | `0` | Set to `1` to enable live free-tier remote image cascade (`hfspace` → `pollinations`). |
| `IMAGE_PROVIDERS` / `LOCAL_IMAGE_URL` | *(empty)* | Opt-in paid image providers or local ComfyUI/A1111 URL. |
| `FRAYMUS_WHISPER_PYTHON` | *(auto-detected)* | Explicit Python executable path for `faster-whisper` (defaults to auto-probing Python 3.12 / `python` on Windows). |

---

## 7. Honest Expectations, Trade-Offs & Known Limitations

Every real engineering system makes trade-offs. Rather than hiding them, here is an exact, candid assessment of what **is** and **is not** solved at `v8.3.0`:

1. **Monolithic HTTP Router (`server/index.js`, `2,656` LOC / `254` routes)**
   - *Reality:* While domain logic is cleanly modularized into 50 focused files under `server/media/`, `server/chain/`, and `server/sva.js`, HTTP routing still lives in one flat `node:http` switch/if-chain in `server/index.js`.
   - *Why:* Zero external web framework kept startup instant and dependencies tiny during rapid milestone velocity (`v1.0` → `v8.3`).
   - *Impact:* Adding new routes works fine, but readability and per-domain middleware scoping will benefit strongly from splitting `server/index.js` into modular route tables (`server/routes/*.js`).
2. **Unsplit Frontend Production Bundle (`~2.18 MB` minified / `~567 kB` gzip)**
   - *Reality:* `src/routes/media.jsx` statically imports all 39 media panel components (and `Three.js` for `BlenderByPartsPanel`), triggering Vite's chunk-size warning.
   - *Impact:* Instant on `127.0.0.1` LAN workstations, but heavier than necessary on slow remote links. Converting Bay panels and `Three.js` views to `React.lazy()` + `Suspense` is a high-ROI `v8.4.0` optimization.
3. **Hybrid Relational + `kv_settings` JSON Persistence**
   - *Reality:* Core entities (`chain_runs`, `media_assets`, `media_jobs`, `engagements`, `ledger_entries`, `agent_slots`, etc.) use 12 normalized SQLite tables, while newer `v4.0`–`v8.3` studio histories (NLE timelines, Launch Empires, Digital Twins, Premiere records, Leads, Emissions certs) persist as capped JSON arrays in `kv_settings`.
   - *Why:* Enabled zero-downtime, zero-migration upgrades across 54 tagged releases and trivially portable cold-backup snapshots.
   - *Impact:* Well-suited for single-operator local studios (hundreds to low thousands of runs), **not** designed for concurrent multi-user writes or relational SQL analytics across tens of thousands of studio records.
4. **Single-Operator Security Model (Not Multi-Tenant SaaS)**
   - *Reality:* Designed to bind locally (`127.0.0.1`) with zero friction, or behind a single shared `FRAYMUS_ACCESS_KEY` for private LAN/VPS use. Public portals (`/showcase`, `/premiere/:slug`, `/intake`, `/phone-cam`) are intentionally read-only or rate-limited/honeypot-guarded.
   - *What is NOT built:* Multi-user accounts, OAuth/SSO, per-user RBAC, or multi-tenant workspace isolation. Do not expose an unkeyed instance directly to the public internet without a reverse proxy (Caddy/Nginx/Cloudflare Tunnel) and `FRAYMUS_ACCESS_KEY`.
5. **Windows + NVIDIA RTX Primary Verification Surface**
   - *Reality:* All 89 live visual proofs and RTX 5070 / Blender 5.3 / `faster-whisper` benchmarks were verified live on **Windows 11 + NVIDIA RTX 5070**. Deterministic offline tests (`npm test`) are OS-agnostic, and `resolveFontOpt()` handles Windows FFmpeg `drawtext` fonts, but macOS/Linux GPU & Blender paths have not yet been battle-tested in automated cross-OS CI.
6. **Python 3.12 vs. Python 3.15 Runtime Split for `faster-whisper`**
   - *Reality:* Upstream `PyAV` wheels currently lag Python 3.15 on Windows, and newer `av 19` builds trigger `metadata_errors` incompatibilities with `faster-whisper`. FRAYMUS solves this pragmatically in [`server/media/whisper_runner.py`](server/media/whisper_runner.py) by decoding audio via local `ffmpeg` into raw 16kHz float32 PCM (bypassing PyAV completely) and probing Python 3.12 via `FRAYMUS_WHISPER_PYTHON`. If `faster-whisper` is unavailable, captioning falls back cleanly to FFmpeg `silencedetect`.
7. **Automated Testing & CI Boundaries**
   - *Reality:* `npm test` runs 14 deterministic offline tests across 3 files (including a thorough 1,893-line E2E HTTP/SSE/SQLite integration suite in `server/e2e.test.js` that takes ~75s). However, there is **no GitHub Actions CI workflow** yet, and **no headless frontend component/DOM test suite** (Vitest/Playwright) — frontend verification has been performed via live browser runs captured in `docs/screenshots/`.
8. **Companion Docs Lag on `v7.1`–`v8.3`**
   - *Reality:* The 5 deep companion guides in `docs/` (`OPERATIONS_GUIDE.md`, `STUDIO_GUIDE.md`, `API_REFERENCE.md`, `ARCHITECTURE.md`, `docs/README.md`) were thoroughly updated through `v7.0.0`, while `v7.1.0`–`v8.3.0` (Creator Vault, Twin Promotion, Apex Cockpit, Local Whisper STT, Global Mission Drawer, and Public `/showcase`) are currently documented canonically in this root `README.md` and scheduled for full companion-doc sync in `v8.4.0`.

---

## 8. Next Steps & Engineering Roadmap (`v8.4.0` → `v9.0.0`)

These are the concrete, prioritized engineering steps queued next (and explicitly invited for critique during external review):

| Milestone | Focus | Concrete Engineering Deliverables |
| :--- | :--- | :--- |
| **`v8.4.0` · Architecture Hygiene & Performance** | Modularity, Speed & CI | 1. Split `server/index.js` (`2,656` LOC) into clean domain sub-routers (`server/routes/core.js`, `media.js`, `portals.js`, `security.js`).<br>2. Add `React.lazy()` + `Suspense` per Garage Bay and isolate `Three.js` into an async chunk (cutting initial JS bundle from `~2.18 MB` to `<500 kB`).<br>3. Add GitHub Actions CI (`.github/workflows/ci.yml`) running `npm run lint`, `npm test`, and `npm run build` on Ubuntu + Windows.<br>4. Sync all 5 companion docs in `docs/` + `server/README.md` + `src/README.md` to `v8.4.0` parity. |
| **`v8.5.0` · Normalized Studio Storage & Frontend Tests** | Data Integrity & UI QA | 1. Migrate high-volume `kv_settings` studio logs (`premiere_records`, `creator_vault_items`, `launch_empires`, `leads`, `render_queue_jobs`) into indexed SQLite tables with automatic one-time migration from existing `kv_settings` JSON.<br>2. Add lightweight Playwright smoke tests verifying `/`, `/media`, `/showcase`, `/premiere/:slug`, `/intake`, and `Ctrl+K` Command Wheel in CI. |
| **`v8.6.0` · Cross-Platform & Container Packaging** | Portability | 1. Provide an official `Dockerfile` + `docker-compose.yml` (with optional NVIDIA Container Toolkit GPU passthrough and Ollama sidecar).<br>2. Verify FFmpeg font resolution, `faster-whisper` Python discovery, and headless Blender paths on Linux & macOS. |
| **`v9.0.0` · Collaborative Studio Mode (Optional)** | Multi-Operator & Real-Time | 1. Optional multi-user workspace auth / scoped client review tokens (keeping single-operator local zero-login as the default).<br>2. Real-time WebRTC live streaming output from the Virtual Switcher (`v4.3`) and direct scheduled publishing connectors (YouTube Data API / webhook schedulers) with strict Ed25519 approval gates. |

---

## 9. Documentation Hub & Release Timeline

### 9.1 Companion Documentation

| Guide | Contents |
| :--- | :--- |
| **[`docs/README.md`](docs/README.md)** | Documentation index & milestone visual proof gallery |
| **[`docs/OPERATIONS_GUIDE.md`](docs/OPERATIONS_GUIDE.md)** | Operations & Sovereign Expansion manual (`v6.1`–`v7.0`): Waves 1–4, Render Queue, Self-Diagnostics, Live RTX Engine, HTTP `206` Streaming, Launch Empire, Signed Webhooks & Cold-Backup / LAN QR Sync |
| **[`docs/STUDIO_GUIDE.md`](docs/STUDIO_GUIDE.md)** | Operator's manual for Media Studio tabs, `/intake` Lead Funnel, Logic Chain, `/approve` Queue, Agent Fleet & `/premiere/:slug` |
| **[`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)** | HTTP + SSE + Open Agentic Web & Stdio MCP (`server/sva-mcp.mjs`) reference |
| **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)** | Deep technical architecture: SQLite WAL schema, HTTP `206` streaming, deadlock-free FFmpeg filtergraphs, RTX ComfyUI graphs, SVA v2.1 & RFC 6962 Merkle proofs |
| **[`server/README.md`](server/README.md)** | Backend runtime & module map |
| **[`src/README.md`](src/README.md)** | Frontend React 19 + TanStack Router route & component map |

### 9.2 Condensed Release Timeline (`v1.0.0` → `v8.3.0`)

- **`v8.3.0`** — Public Sovereign Creator Showcase (`/showcase`) + Live RTX 5070 `Wan 2.2` Twin × Arduino Fireplace Split-Screen Broadcast.
- **`v8.2.0`** — Slide-Over Global Mission & Queue Drawer, Whisper Spoken-Hook `9:16` Shorts (`Hook 96/100`), `[MM:SS]` Review Seek Pills & Grand Touring `/intake`.
- **`v8.1.0`** — Local `faster-whisper` Neural STT (`1.81s` / 90s audio, PyAV-free FFmpeg PCM) + Grand Touring `/premiere/:slug` Luxury Theater.
- **`v8.0.0`** — Grand Touring Apex Cockpit: Obsidian/Pearl Paint, 5-Bay Garage (`41` Studios), `Ctrl+K` Smart Steering Wheel, 4-Step Tour, Live RTX HUD, 6-Gear Strip, Auto-Drive Co-Pilot, 6-Pt Ed25519 Emissions Certificate, Owner Passport, Backup Insurance & 24/7 Roadside.
- **`v7.1.0` – `v7.2.0`** — Sovereign Creator Vault Importer (`@eyeoverthink4709`), 4-Studio Real-Content Benchmark (`18.4s`), Creator-to-Digital-Twin Promoter, FFmpeg Silence Captioner & 1-Click Global Multilingual Premiere Launch (`10/10` verified).
- **`v6.7.0` – `v7.0.0`** — 4-Wave Unification: SVA v2.1 Security Hub + 14-Attack Lab + 6-Tool Stdio MCP (`v6.7`), Pro Thumbnails / Merch `.svg`/HTV/Warhol/3D `.stl` / `2-Bit Game Boy` (`v6.8`), Public `/intake` + Owned Agent `.zip` Factory + ECS Board (`v6.9`), Regression-Gated Think Loop + Measured Model Pool + Offline Cited RAG + RFC 6962 Merkle Vault (`v7.0`).
- **`v6.1.0` – `v6.6.0`** — Live RTX 5070 Visual Engine + HTTP `206` Streaming (`v6.1`), Grouped Workspace Dock + Multi-Track NLE Stitcher (`v6.2`), 1-Click 6-Stage Launch Empire Autopilot (`v6.3`), Distribution Command & Live Telemetry (`v6.4`), Ed25519 Cold-Backup & LAN QR Sync (`v6.5`), Serial Background Render Queue & 8-Pt Self-Diagnostics (`v6.6`).
- **`v5.0.0` – `v6.0.0`** — Viral Clip Extractor (`v5.0`), 8-Bit Retro Edutainment & Last-Frame I2V (`v5.1`), Channel Batch Factory (`v5.2`), Split-Screen Reaction Studio (`v5.3`), CTR Thumbnail A/B Lab (`v5.4`), AI Influencer Realism Lab (`v5.5`), Avatar Clone Timeline Director (`v5.6`), AI Music Video Director (`v5.7`), Cinematic Ad & SKU Multiplier (`v5.8`), Game Trailer Architect (`v5.9`), 5-Skill Cartoon Show Bible (`v6.0`).
- **`v3.2.0` – `v4.9.0`** — Blender 5.3 Previz (`v3.2`), Cast & World Bible (`v3.3`), LAN QR Phone-Cam Gyro (`v3.4`), Cinema Sequencer & NLE (`v3.5–v3.6`), `Blender-by-Parts` Three.js (`v3.7`), Showrunner & Style DNA (`v3.8`), Social Multi-Export & 3D→Cinema (`v3.9`), Autonomous 6-Stage Film Director (`v4.0`), Sovereign Premiere Portal & `.zip` Release Kit (`v4.1`), Broadcast Audio Mastering DAW (`v4.2`), Multi-Cam Virtual Switcher (`v4.3`), Dual-State RTX `Wan 2.2` Neural Twin (`v4.4–v4.6`), Global Auto-Dubbing + Multilingual Premiere + Lip-Sync Re-Timing (`v4.7–v4.9`).
- **`v1.0.0` – `v3.1.0`** — Core 4-Stage JEV Logic Chain, SQLite WAL, 29-Agent Fleet, Skill Crystallizer, Privacy Membrane, `@eyeoverthink/sva-gate` Ed25519 `SVA-ER/1` receipts, Free-First Media Studio, Story Shorts, HyperFrames, Pro Video Studio, Hypit, Broadcast Suite, `Fraymus-Band`, and GlyphSmith Stego.

---

## License & Attribution

Licensed under the **Apache License 2.0** — see [`LICENSE`](LICENSE).  
Built by **Vaughn Scott (Eyeoverthink® / `@eyeoverthink4709`)** · Verified with [`@eyeoverthink/sva-gate`](https://www.npmjs.com/package/@eyeoverthink/sva-gate).

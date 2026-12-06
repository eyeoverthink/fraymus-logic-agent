# FRAYMUS Logic Agent (`v8.3.0` — Grand Touring · Apex Cockpit)

[![Release: v8.3.0](https://img.shields.io/badge/release-v8.3.0%20Grand%20Touring-7c3aed.svg)](https://github.com/eyeoverthink/fraymus-logic-agent/releases)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Node.js: >=22.5](https://img.shields.io/badge/node-%3E%3D22.5-brightgreen.svg)](https://nodejs.org)
[![Verified by @eyeoverthink/sva-gate](https://img.shields.io/badge/SVA--Gate-@eyeoverthink%2Fsva--gate-6366f1.svg)](https://www.npmjs.com/package/@eyeoverthink/sva-gate)
[![Local Stack: Blender 5.3 + RTX ComfyUI + Ollama + FFmpeg](https://img.shields.io/badge/local%20stack-Blender%205.3%20%C2%B7%20RTX%20ComfyUI%20%C2%B7%20Ollama%20%C2%B7%20FFmpeg-10b981.svg)](#architecture)
[![Visual Proofs: 89 Live Verified](https://img.shields.io/badge/live%20proofs-89%20screenshots-f59e0b.svg)](docs/README.md)

**A 100% sovereign one-stop local AI studio, security & epistemic governance engine, creative/physical merch forge, client agency factory, and self-repairing intelligence workstation — uniting 39 studios, an overnight GPU-safe render queue & 8-point self-diagnostics, SVA v2.1 Security & 14-Attack Adversarial Lab (`server/sva-mcp.mjs`), Physical Merch/3D `.stl` & `2-Bit Game Boy` Forge, Public Lead Funnel `/intake` + Owned Standalone Agent `.zip` Factory + ECS Board, and a Regression-Gated Think Loop, Measured Model Pool, Offline Cited Knowledge Base & Pinned-Key RFC 6962 Merkle Vault.**  
Zero cloud lock-in. Zero monthly subscriptions. Zero proprietary backend SDKs. Everything runs locally on **Node.js 22.5+ (`node:sqlite`)**, **Blender 5.3**, **local RTX ComfyUI (`SDXL` · `Animagine XL 4.0` · `Wan 2.2 TI2V 5B` · `ACE-Step 1.5`)**, **local Ollama**, **Python `edge-tts`**, and **FFmpeg** — with optional routing across OpenAI, Anthropic, Google Gemini, OpenRouter, or local MCP bridges.

---

## Documentation Hub

| Guide | What You'll Find Inside |
| :--- | :--- |
| **[`docs/README.md`](docs/README.md)** | Complete documentation index & milestone-by-milestone visual proof gallery (83 live-verified screenshots) |
| **[`docs/OPERATIONS_GUIDE.md`](docs/OPERATIONS_GUIDE.md)** | Production Operations & Sovereign Expansion manual (`v6.1`–`v7.0`): Waves 1–4 (`SVA v2.1 Security/MCP`, `Merch/STL/2-Bit`, `Discovery/Agent Factory/ECS`, `Think Loop/Model Pool/RAG/Merkle`), Render Queue & 8-Point Self-Diagnostics, Live RTX Engine, HTTP `206` Streaming, Launch Empire, Signed Webhooks & Ed25519 Cold-Backup / LAN QR Sync |
| **[`docs/STUDIO_GUIDE.md`](docs/STUDIO_GUIDE.md)** | Step-by-step operator's manual for all 39 Media & Design Studio tabs (Grouped 5-Workspace Dock + Search), Public `/intake` Lead Funnel, Logic Chain, `/approve` Queue, Agent Fleet & `/premiere/:slug` |
| **[`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)** | Complete HTTP + SSE + Open Agentic Web (`/.well-known/agent-card.json`) & Stdio MCP (`server/sva-mcp.mjs`) reference covering every route from `v1.0.0` through `v7.0.0` |
| **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)** | Deep technical architecture: SQLite WAL schema, HTTP `206` byte-range streaming, deadlock-free FFmpeg filtergraphs, RTX ComfyUI graphs, SVA v2.1 cryptographic gates, RFC 6962 Merkle proofs & regression-gated Think Loops |
| **[`server/README.md`](server/README.md)** | Backend runtime & module map (`server/`, `server/sva-mcp.mjs` + all `server/media/` engines) |
| **[`src/README.md`](src/README.md)** | Frontend React 19 + TanStack Router route & component map |

---

## What Makes FRAYMUS `v8.3.0` Grand Touring Different

| Capability | What It Does Locally (`$0.00/sec`) |
| :--- | :--- |
| **Public Sovereign Creator Showcase & Portfolio Hub (`/showcase`) + Real RTX `Wan 2.2` Split-Screen Broadcast (`v8.3.0`)** | Serves a zero-login Obsidian & Champagne-Gold **Eyeoverthink® Public Showroom (`/showcase`)** auto-populated straight from your live SQLite vault — featuring your live **RTX 5070 `Wan 2.2` Live Acoustic Twin × Arduino Nano Fireplace Split-Screen Reaction (`18.1s` · `-15.2 LUFS`)**, live **Multilingual Premiere Screening Rooms (`10/10 SHA-256 ✓`)**, **Multi-Track NLE**, **Viral `9:16` Shorts (`Hook 96/100`)**, **Physical Merch Warhol + `303 KB` 3D `.stl`**, **`2-Bit Game Boy` Edition**, real **`faster-whisper` transcripts**, and direct **`/intake`** + **`/.well-known/agent-card.json`** conversion links! |
| :--- | :--- |
| **Global Mission & Queue Drawer, Whisper Spoken-Hook `9:16` Shorts & Grand Touring `/intake` Funnel (`v8.2.0`)** | Adds a persistent slide-over **Global Mission & Queue Drawer** in the top cockpit bar (live `RTX 5070` temp, 1-click Emissions Check & Backup Insurance, clickable Premiere Screening Rooms, and Background Render Queue Pause/Resume from ANY page), adds **`Whisper 9:16 Shorts`** (`POST /api/media/creator-vault/:id/viral-whisper-shorts`) scoring hooks directly from your real `faster-whisper` spoken words (`Hook 96/100` & `93/100`), upgrades `/premiere/:slug` review comments with clickable `[MM:SS]` video-seek pills, and brings the Grand Touring Obsidian & Champagne-Gold Eyeoverthink® aesthetic to the public `/intake` Lead Funnel! |
| :--- | :--- |
| **Local `faster-whisper` Neural Speech-to-Text + Grand Touring Luxury `/premiere/:slug` Theater (`v8.1.0`)** | Transcribes your real videos locally via `faster-whisper` (`1.8s` for 90s of real audio, PyAV-free FFmpeg PCM pipeline, `$0.00` cloud cost) into millisecond-accurate `.vtt`, `.srt` & JSON transcripts that feed real dubs and viral hooks — and upgrades `/premiere/:slug` to an Obsidian & Champagne-Gold Luxury Theater with **playback speed (`0.75×–1.5×`)**, **clickable WebVTT transcript cue seeking**, **`@ Pin Current Time` frame-accurate client review notes**, **1-click Copy Share Link**, and live **`10/10` SHA-256 + Ed25519 verification**! |
| :--- | :--- |
| **Grand Touring "Apex Cockpit" — Aero Body, Obsidian/Pearl Paint, `Ctrl+K` Smart Steering Wheel, Live RTX HUD, Emissions Gate, Passport, Insurance & Roadside (`v8.0.0`)** | Wraps all **41 sovereign studios** in a luxury **Obsidian Carbon Dark / Pearl Silver Light** cockpit with a sleek **5-Bay Garage Selector** (no 41-tab wall!), global **`Ctrl+K` Smart Steering Wheel** + **4-Step First-Drive Guided Tour**, persistent top-bar **Live `RTX 5070` Telemetry HUD**, **6-Gear Cross-Studio Transmission Strip**, state-driven **Auto-Drive Co-Pilot**, **6-Point Ed25519 Emissions & Roadworthiness Certificate (`6/6 PASS · STREET LEGAL ✓`)**, **Owner Registration & Brand Passport (`Eyeoverthink®`)**, **Cold-Backup Insurance**, and **1-Click 24/7 Roadside Assistance** (`8-Pt Engine Doctor`, `Prune Temp`, `Insurance Backup`, `Resume Queue`)! |
| :--- | :--- |
| **Real-Footage Creator-to-Digital-Twin, Audio Phrase Captioner & 1-Click Global Premiere Launch (`v7.2.0`)** | Extracts exact-timestamp cropped portraits (`bottom-right` / `center-square`) directly from your real channel videos and promotes them into the **Digital Twin Vault** with your real `<=12s` voice reference; segments real speech/vocal phrases into **WebVTT (`.vtt`) + `.srt` Closed Captions** via `ffmpeg silencedetect`; and 1-click launches any real creator video or NLE Sizzle Reel into a live **Zero-Login Multilingual Screening Room (`/premiere/:slug`)** with native `ES / FR / JA` dubs (`-14.1 / -14.5 / -14.4 LUFS`), `3×` High-CTR Thumbnails featuring your promoted real Twin (`10.8% CTR`), and **`10/10` offline SHA-256 + Ed25519 verification**! |
| :--- | :--- |
| **Sovereign Creator Vault Importer & Real-Content Multi-Studio Benchmark (`v7.1.0`)** | Pre-loaded with Vaughn Scott's (`@eyeoverthink4709` / Eyeoverthink®) 10-video catalog + any custom YouTube URL/Short: pulls clean local H.264 MP4s via `python -m yt_dlp`, auto-extracts `<=12s` spoken/vocal reference clips (`.mp3`/`.wav`) & hero portrait frames (`.png`) for all **40 studios**, and runs a 1-click **4-Studio Real-Content Benchmark** (`NLE Sizzle Reel` + `2× 9:16 Viral Shorts` + `Warhol / HTV / Vinyl .svg / 3D .stl Merch Pack` + `2-Bit Game Boy Remix`) verified live on real footage in **`18.4s`**! |
| **Wave 4 — Self-Repairing Think Loop, Measured Model Pool, Offline Cited Knowledge & Pinned-Key RFC 6962 Merkle Vault (`v7.0.0`)** | Runs a **Regression-Gated Think Loop (`compile → run → miss → rewrite → replay → commit`)** that automatically rolls back any proposed rule rewrite if any prior verified goal regresses; benchmarks local backends via a **Measured Model-Pool Latency Router** (`Deterministic Core 1ms` / `RTX ComfyUI 4ms` / `Ollama`) + **Evidence-Citing Goal Engine** with explicit `"Done when:"` criteria; answers questions from local repo docs + notes through an **Offline Cited Knowledge Base (8s circuit breaker)** that refuses ungrounded answers; and verifies vault integrity via **Pinned-Key Ed25519 + RFC 6962 Binary Merkle Inclusion Proofs**! |
| **Wave 3 — Client Discovery Copilot, Public `/intake` Funnel, Owned Agent `.zip` Factory & ECS Mission Board (`v6.9.0`)** | Hosts a zero-login **Public Lead Intake Page (`/intake?src=...`)** + honeypot/rate-limited **`POST /api/leads`** endpoint that auto-classifies opportunities into **Tier A/B/C**, generates copy-ready outreach drafts, and **1-click promotes** qualified leads straight into `/engagements`; exports **Client-Owned Standalone Node.js Agent Workspaces (`.zip`)** (`package.json`, `agent.mjs`, `agent.test.mjs`, `RUNBOOK.md`, `MANIFEST.json`) with **0 vendor lock-in**; and runs a **Data-Driven ECS Mission Audit Board** with fixed-timestep ticks & deterministic SHA-256 checksums! |
| **Wave 2 — Pro Layer Thumbnail Forge, Physical Merch Stencil Studio (`.svg`/`.stl`) & `2-Bit Game Boy` Recipes (`v6.8.0`)** | Adds **4 Pro Thumbnail Presets** (including `proof-stat-phones` with an honest **`EXAMPLE - REPLACE`** guardrail when placeholder metrics are present), a **Physical Merch & Stencil Studio** exporting **Vinyl Cutter `.svg`**, **Mirrored HTV Heat-Transfer `.png`/`.svg`**, **4-Panel Warhol Pop-Art `.png`**, and real **watertight 3D-Printable Relief `.stl` meshes** directly from any Vault portrait/asset, plus **`2-Bit Game Boy`** (`#0f380f`–`#9bbc0f` Bayer dither) & **Motion Comic Halftone** video render recipes with **`ai_tools_log.txt`** disclosure logs! |
| **Wave 1 — SVA v2.1 Security Hub, Calibrated Epistemic Judge, 14-Attack Adversarial Lab & Stdio MCP Server (`v6.7.0`)** | Unifies **Split-Token StreamSeal**, **Unicode Tag/Variation-Selector Stego Scrubber**, **Spoken-PII Voice Shield** (spoken cards/SSNs/emails/phones), **L0 Static CVE Sandbox Scanner** (`RCE/SSRF/SQLi/Traversal/Eval`), **Calibrated Epistemic Judge** (`82%` confidence cap, `4` named failure-mode checklists), a live **14-Attack Adversarial Red-Team Suite (`14/14 Blocked`)**, **Open Agentic Web Discovery** (`/.well-known/agent-card.json` & `/agent-manifest.json`), and a standalone **6-Tool Stdio MCP Server (`server/sva-mcp.mjs`)** for Claude Desktop, Cursor, and Windsurf! |
| **Sovereign Render Queue, Overnight Scheduler & 8-Point Self-Diagnostics (`v6.6.0`)** | Audits **8 local subsystems** live (`Node.js & SQLite WAL`, `FFmpeg & FFprobe`, `python -m edge_tts`, `NVIDIA RTX GPU`, `Local ComfyUI`, `Ollama`, `Blender 5.3`, and a real **Ed25519 Sign+Verify Self-Test**) with **4 Guided 1-Click Starter Blueprints**, plus a GPU-safe **Serial Background Render Queue** (`P1/P2/P3` priority, Pause/Resume, Cancel, Retry, Live SSE worker telemetry, SQLite history & optional HMAC-SHA256 completion webhooks)! |
| **Portable Ed25519 Studio Snapshots, Cold-Backup / Restore & LAN QR Sync (`v6.5.0`)** | Exports your entire SQLite workspace, sanitized studio settings (**API secrets automatically redacted**), **Digital Twin cast portraits**, and Playbooks/EDLs into a single **Ed25519 + SHA-256 signed `.zip`**, verifies integrity offline before **Safe Restore (Merge/Replace)**, and renders live **Multi-Machine LAN Wi-Fi QR Codes** for instant mobile/tablet access to Media Studio and your latest `/premiere/:slug` Screening Room! |
| **Sovereign Distribution Command, Signed Webhooks & Live RTX/Vault Telemetry (`v6.4.0`)** | Compiles platform-native drops across **5 channels** (`YouTube 16:9`, `Shorts / TikTok / Reels CSV`, `X / Twitter Thread`, `LinkedIn Executive Post`, `Client HTML Email`) directly from any Launch Empire run, signs payloads with **HMAC-SHA256 + Ed25519** for live n8n/Discord/Slack webhooks or dry-run bundle export (`.zip`), tracks all published `/premiere/:slug` **Client Sign-Off statuses**, streams real-time **NVIDIA RTX GPU (`nvidia-smi` VRAM/Temp/Util) + CPU/RAM + ComfyUI/Ollama/Blender Telemetry**, and provides a searchable **Media Vault Explorer** with protected-asset locking & **1-Click Safe Temp-File Pruner**! |
| **1-Click Full Launch Empire Autopilot (`v6.3.0`)** | Give **one campaign brief** and click **Launch Full Sovereign Empire**: runs a live **6-Stage SSE Autopilot** — **Stage 1** Auto-Stitches your top RTX multi-studio renders (`1080p` `-14 LUFS`, `v6.2` NLE) → **Stage 2** Extracts 2× **`9:16` Viral Shorts + `CHAPTERS.txt`** (`v5.0`) → **Stage 3** Auto-Dubs into **`ES / FR / JA` (+4 more)** via local Ollama + native `edge-tts` + WebVTT (`v4.9`) → **Stage 4** Composites **3× `1280×720` High-CTR Thumbnails + 5 Scored Viral Titles** (`v5.4`) → **Stage 5** Publishes & audits a **`10/10` SHA-256 + Ed25519 Verified `/premiere/:slug` Multilingual Screening Room** (`v4.8`) → **Stage 6** Bundles all **21 deliverables + `LAUNCH_PLAYBOOK.md`** into one **Launch Empire `.zip` (`24.52 MB`)** in **`33.7s` live**! |
| **Grouped 5-Workspace Studio Dock + Sovereign Multi-Track NLE & Timeline Stitcher (`v6.2.0`)** | Organizes all **31 studios** into **5 clean Workspaces** (`Avatars & Clones`, `Shorts & Channels`, `Cinema, Trailers & Cartoons`, `Music, Ads & Audio`, `NLE, 3D & Broadcast`) with **Instant Tab Search**, plus a real local **Multi-Track NLE Timeline Stitcher**: append/reorder/trim (`in_sec`/`out_sec`) any Vault MP4 renders onto **V1** with `hard-cut`, `crossfade` (`xfade`/`acrossfade`), or `dip-black`, composite optional **V2 Corner RTX Neural Twin PiP** & **A2 Sidechain-Ducked Music Bed**, finish with **De-AI Cinema LUT** / **TV Broadcast Finish** at **`-14 LUFS`** + `TIMELINE_EDL.json` + **Master Kit `.zip`**, and **1-Click Cross-Studio Handoff** directly to Viral Clips (`v5.0`), Global Dubbing (`v4.9`), or CTR Thumbnail Lab (`v5.4`)! |
| **Live Local RTX 5070 Character, Scene & Commercial Visual Engine + HTTP `206` Streaming (`v6.1.0`)** | Upgrades `v5.7`–`v6.0` with real **local RTX 5070 SDXL (`sd_xl_base_1.0`)** visual rendering (2D sitcom multi-shot cast hard-cuts, 4-shot UE5 game trailer keyframes, luxury `4:5` studio product photography + Fincher hero commercials, 3-member `8mm` dark-room K-pop swap sheets) AND adds RFC 7233 **HTTP `206 Partial Content` Byte-Range Video/Audio Streaming** (`Accept-Ranges: bytes`) on `/api/media-files/*` for instant in-browser scrubbing! |
| **5-Skill Modular Cartoon Show Bible & Voice-Timed Episode Engine (`v6.0.0`)** | Exports **5 Portable `SKILL.md` Files + `references/visual-style.md`** strictly separating **`STYLE` (Drawing Treatment)** vs **`FINISH` (Broadcast Picture Finish)** with zero source-show names, compiles **Outfit-Only `@image1` Turnaround Edits** & **Empty Location Plates + `2.0m` Doorway Scale Anchors**, auto-times hard-cut animation beats (`0.0s / 3.6s / 7.7s / 11.0s`) via `ffprobe` on synthesized dialogue + **Mouthless Robot Rig Lock** + **Robot Bandpass DSP**, renders deterministic **Broadcast `FINISH` MP4 (`-15.7 LUFS`) + 3s Tail Continuity (`-sseof -3`) + Next-Part Frame** into one **5-Skill Show Bible `.zip`**! |
| **Music-First Game Trailer Architect & 8-Block Sequence Compiler (`v5.9.0`)** | Locks **Soundtrack BPM & Music Arc (`[Intro]/[Build]/[Riser]/[Silence]/[Drop]/[Final Hit]`)** FIRST, renders a **2-View `18%` Neutral Gray Prop/Vehicle Sheet (`@image1`)** + **Location-Without-Reference Pure Text Conversion**, binds **Video Character Elements (`@video1/@video2`)** with anti-voice-swap locks & **Phone-Speaker Bandpass DSP**, compiles the **8-Block Multi-Shot Sequence (`[GOAL]..[MAINTAIN CONSISTENCY]`)**, and executes **480p Draft → Shot-Level Critique Patch Loop → `1920×1080` De-AI Optical Depth/LUT Finalize + Master Kit `.zip`**! |
| **Cinematic Ad Studio, Label Authority & Ad Multiplier SKU Factory (`v5.8.0`)** | **Lookbook-to-Style-Block Compiler** with **Zero-Subject/Pose/Camera Validator** + **3 Swappable Mood Levers**, **Platform Split** (`<=5s` `9:16` Scroll-Stopper vs `16:9` Benefit Narrative), **`4:5` Product Reference Sheet (`@Image1`) + Front Label Close-Up Typography Authority (`@Image2`)** with **Shot-Scale Typography Guardrail**, and **Ad Multiplier SKU-Swap Engine** (SHA-256 asset dedupe, No-Global-Preset lock, exact-ms `ffprobe` trim `8000ms` with `0ms` drift across 3 SKU variants + Launch Pack `.zip`)! |
| **AI Music Video Director & BPM Beat-Grid Studio (`v5.7.0`)** | **Multi-Voice Song Blueprint** (`Voice 1/2/3/All Chorus`) + **Suno v5.5 `Exclude Styles` Negative Guard**, **Mandatory Vocal-Only Stem Isolation & `<=15s` Phrase-Aligned Chunker** (never lip-syncs to instruments!), **6-Panel A-Pose & `8mm` Dark-Room Fisheye Character Swap Contact Sheet**, **Vocal-Driven Dual-State RTX Twin**, and **BPM-Grid Beat-Synced Auto-Assembler** (`124 BPM · 10 Beat Cuts`, clip audio stripped `-an`, re-muxed to `-14 LUFS` Full Master Mix + `.zip`)! |
| **Sovereign Avatar Clone Timeline Director & Dual-Anchor Outfit Lock (`v5.6.0`)** | Compiles the full **8-Section Verbatim Timeline Prompt** (`FORMAT / SUBJECT / WARDROBE / ENVIRONMENT / STYLE ANCHOR / DELIVERY / LOGIC RULE / NEGATIVE PROMPT / ACTION`) with **Dual-Anchor Face (`@image_1`) + Full-Body Outfit Lock (`@image_2`)**, **5 Clone Use-Case Formats** (`Studio Talking-Head`, `Tokyo Street Vlog`, `VFX Reel Hook`, `Brand Spec Ad`, `AI Podcast Host`), **4 Natural Gaze Choreography Presets**, **I2V Reference Shortcut**, **Automatic Micro-Pause Injection (`[pause 0.45s]`)**, **`<= 13s` Audio Reference Chunker** (auto-slicing `.mp3` chunks guaranteed under 13s for Kling/Seedance/Wan lipsync), **Dual-State Speech-Reactive RTX Neural Twin Clone Preview (`-14.7 LUFS`)**, **GlyphSmith Ed25519**, and a 1-click **Timeline Kit `.zip`**! |
| **AI Influencer Realism Lab, `24mm` Phone-Cam Optical FX & 4-Stage Sovereign Voice Lock (`v5.5.0`)** | 9-Question Realism Intake Skill + **Anti-AI Vocabulary Rewriter** (`"freckles"` → `"subtle melanin clustering with irregular sizing and organic depth"`) + **6 Skin Imperfection Anchors + 3-Layer Lived-In Room + Anti-Plastic Negative Prompt** → generates genuine candid smartphone-selfie personas on local **RTX SDXL (`15.8s`)** with a deterministic **`24mm` Optical Phone-Cam FX** pass (barrel distortion, vignette, indoor sensor grain), PLUS a **4-Stage Sovereign Voice Consistency Pipeline** (Spectral Speech Enhance `75–90%` wet/dry + Locked Voice Identity + Procedural Café/Car/Street Ambience Re-Injection + `-14 LUFS` MP4 re-mux in `2.9s`)! |
| **Sovereign CTR Thumbnail A/B Lab & Hook Title Simulator (`v5.4.0`)** | Generates **3 competing `1280×720` High-CTR Thumbnail Variants** (`Curiosity Gold`, `Cyan/Crimson Split`, `Arcade Neon Pop`) with oversized baked impact typography & your circular Digital Twin reaction cutout + **5 scored Viral Title Variants** (`Curiosity Gap`, `Clarity`, `Mobile-Safe Length` via local Ollama or CTR heuristics), lets you live-test any Thumbnail × Title combo inside a **YouTube Desktop & Mobile Home Feed A/B Simulator**, and exports a 1-click Ed25519-sealed **CTR Launch Pack `.zip`** (`0.6s` live)! |
| **Split-Screen Reaction, Explainer & Tutorial Studio (`v5.3.0`)** | Pairs any `9:16` vertical Short or 8-Bit Explainer on a glowing dark geometric wireframe stage (**Obsidian Cyber Grid**, **Emerald Tech**, **Tungsten Gold**) across **3 broadcast layouts** (`Tutorial Wireframe`, `50/50 Reaction Duet`, `Center Spotlight`) with your **Speech-Reactive Dual-State RTX Neural Twin (Talking + Idle/Blink + Gold Speaking Halo)**, bold all-caps kinetic commentary subtitles, sidechain-ducked `-14 LUFS` mastering & GlyphSmith Ed25519 seal (`28.8s` live)! |
| **1-Click Faceless Channel Batch Factory & 7-Day Content Calendar Autopilot (`v5.2.0`)** | Select **1 to 7 fact-grounded 8-bit episodes** in one queue (with live SSE progress), autonomously render every day's `9:16` / `16:9` master MP4 + NES Chiptune (`-14 LUFS`) + optional bonus multi-language auto-dubs (`ES/FR/JP`), auto-schedule onto a **Publishing Calendar** (`3-Day Sprint` / `5-Day Workweek` / `7-Day Full Drop`), export RFC-4180 **`UPLOAD_SCHEDULE.csv`** + **`CHANNEL_PLAYBOOK.md`**, seal with **GlyphSmith Ed25519**, and bundle a 1-click **Channel Drop `.zip`**! |
| **8-Bit Retro Game Edutainment Studio & Last-Frame I2V Chaining Engine (`v5.1.0`)** | 4-Stage State-Machine Wizard: pick from a **10-Idea Fact-Grounded Science & Tech Matrix** (with explicit **Accuracy Guardrails** & cited sources + local Ollama custom-niche generator), lock duration (`10s / 20s / 30s` → `1–3` chained scenes), aspect (`9:16` / `16:9`) & 4 Retro Game Palettes, compile **4-Beat Micro-Story Arcs + Modular 6-Block Anchor Prompts + Time-Sliced 2-Second Video Beat Sheets with Consistency Locks**, and render locally via **RTX SDXL → Nearest-Neighbor 8-Bit Pixel Quantizer + True `ffmpeg -sseof -0.1` Last-Frame Extraction & Chaining (`Anchor → Clip 1 → Saved End-Frame #1 → Clip 2..N`) + Pure-Node NES Square-Wave Chiptune WAV + Retro Game HUD & CRT Reveal + `-14 LUFS` + GlyphSmith Ed25519 + `.zip` Kit** (`39.6s` live on RTX 5070)! |
| **1-Click Viral Clip Extractor, `9:16` Auto-Reframe & YouTube Chapter Splitter (`v5.0.0`)** | Analyzes any mastered video + transcript via local **Ollama** (with deterministic offline retention-hook scoring fallback), extracts the **Top 2–3 highest-retention clips (`80–99/100` Hook Scores)**, reframes `16:9` → `720×1280` vertical **`9:16`** using **Cinema-Safe Blurred Pillars** or **Smart Center-Crop**, burns high-contrast **Hook Banners + kinetic captions**, masters audio to **`-14 LUFS` EBU R128**, generates copyable YouTube **`CHAPTERS.txt`**, seals with **GlyphSmith Ed25519**, and packages everything into a 1-click **Viral Drop Pack `.zip`** (`6.8s` for 3 clips live)! |
| **Neural Twin Multi-Language Lip-Sync Re-Timing (`v4.9.0`)** | Automatically re-drives your cached **Speech-Reactive Dual-State RTX `Wan 2.2 TI2V 5B` Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo)** onto **each dubbed language's exact `edge-tts` WordBoundary speech spans (`between(t,s,e)`)** — so your stylized digital twin talks in sync in Spanish, French, Japanese, German, Portuguese, Italian, and Hindi with zero extra GPU wait (`19.4s` for 2 languages live)! |
| **Multilingual Sovereign Premiere Screening Rooms (`/premiere/:slug` Language Switcher + WebVTT CC, `v4.8.0`)** | 1-Click publishes any Global Auto-Dubbing Pack straight into a zero-login **Multilingual Client Screening Room (`/premiere/:slug`)** with an interactive **In-Player Language Switcher (`ES / FR / JP / DE / BR / IT / IN / Original`)** preserving playback time mid-sentence, auto-generated **WebVTT (`.vtt`) + `.srt` captions** with live **`CC ON/OFF` toggle**, localized transcript & downloads, and **offline `10/10` SHA-256 + Ed25519 + GlyphSmith verification**! |
| **1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio (`v4.7.0`)** | Translates any video script locally via **Ollama (`llama3.1:8b` / `qwen3:8b` / `hermes3:8b`)** across **7 global languages** (`ES`, `FR`, `JP`, `DE`, `BR`, `IT`, `IN`), synthesizes **native-speaker Microsoft Neural voices (`edge-tts`)** with exact WordBoundary timings, burns **Unicode/CJK/Devanagari-safe ASS captions** + `.srt`, mixes a **sidechain-ducked broadcast music bed (`-14 LUFS`)**, seals with **GlyphSmith Ed25519**, and bundles a 1-click **Global Release `.zip` Kit** (`35.3s` for 3 full languages live)! |
| **Speech-Reactive Dual-State RTX Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo, `v4.6.0`)** | Generates & caches **two seamless RTX `Wan 2.2 TI2V 5B` states (`⚡⚡ Dual`)** per Digital Twin — **Active Talking** + **Calm Closed-Mouth Idle/Blink** — switching via FFmpeg `between(t,s,e)` speech spans with a luminous gold speaking halo during speech and cyan ring during pauses, PLUS auto-routes your moving neural twin to **`CAM 2`** in Live Virtual Switcher and adds 1-click **Neural Twin PiP** to Autonomous Film Director! |
| **Local RTX `Wan 2.2 TI2V 5B` Neural Moving Digital Twin Corner PiP (`v4.5.0`)** | Generates a **cached 6s forward+reverse seamless boomerang neural talking-head loop** (`640×640`, real AI blinking behind glasses, natural head nods & jaw articulation) on local **RTX ComfyUI (`wan2.2_ti2v_5B_fp16`)** and composites it via **1-frame pure-RGBA FFmpeg `alphamerge` + studio ring** (zero green screen, zero halo, zero jump cuts)! |
| **Pixel-Locked Stylized Moving Digital Twin & Zero-Halo Corner PiP (`v4.4.0`)** | Projects facial landmarks directly from source image pixel coordinates, animates the lower lip/chin/goatee with a **16-strip cosine-feathered continuous jaw mesh warp** + **anatomically curved lip-parting cavity**, centers portraits cleanly inside circular corner PiP badges, and eliminates green fringe with post-clip ring strokes + FFmpeg **`despill=type=green`**! |
| **Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio (`v4.3.0`)** | OBS-free local TV Control Room with **Dual `PVW` / `PGM` Monitors**, **4-Camera Multiview Tally Deck**, **5 Broadcast Layouts** (`Full`, `Host PiP`, `50/50 Split`, `2×2 Quad`, `Keynote OTS`), live `CUT PVW → PGM`, FFmpeg-burned **`LIVE STUDIO` Bug + Lower-Third Chyron + Scrolling Ticker**, **`-14 LUFS` Program MP4**, **GlyphSmith Seal**, and downloadable **Switching EDL JSON**! |
| **Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley Studio (`v4.2.0`)** | 3-channel local DAW console combining **CH 1 Dialogue/VO** (`edge-tts-neural` + HPF + EQ + comp), **CH 2 Music Bed** (`Fraymus-Band` / `ACE-Step 1.5` / Vault audio) with deadlock-free FFmpeg **`sidechaincompress` auto-ducking**, and **CH 3 Procedural 44.1kHz Stereo Foley SFX** (5 presets), **EBU R128 loudness (`-14/-16/-23/-10 LUFS`)**, **4-lane real PCM SVG waveforms**, and 1-click **MP4 video re-mux**! |
| **Sovereign Premiere Delivery Portal, Rich `/approve` Video Review & `.zip` Release Kit (`v4.1.0`)** | Reviewing a queued production in **`/approve`** renders a playable `16:9` master preview and **1-click Approve-to-Publish**: SHA-256 hashes all deliverables, signs Ed25519 + GlyphSmith manifest, builds a pure-Node **Release Kit `.zip`**, launches `/premiere/:slug` with offline verification & Client Sign-Off, and logs an Engagement handoff! |
| **Sovereign Autonomous 6-Stage Film Director Agent (`v4.0.0`)** | Give **one creative brief** and select **3D Hardware Launch Commercial**, **Cast-Locked Cinema Short Film**, or **Multi-Character Cartoon Episode**: runs **Brief Lock → Zero-LLM Audit / Style DNA → Headless Blender 5.3 / RTX GPU → Master MP4 (`-14 LUFS`) → `16:9` / `9:16` / `1:1` Social Multi-Export + Thumb → Ed25519 Dossier & `/approve` Gate** in 1 click (`27.1s` verified live)! |
| **Social Multi-Export, 4-Angle Coverage, 7-Element B-Roll & 3D→Cinema Film Bridge (`v3.9.0`)** | Exports any MP4 into **`16:9` + `9:16` + `1:1` + `1280×720` Thumb + GlyphSmith captions**; renders matched **4-Angle Coverage Sheets (`1536×864`)**; builds **7-Element UGC Product B-Roll**; and **films any `Blender-by-Parts` `.blend` hero 3D model** with Cinema Rigs or Phone-Cam Gyro tracks! |
| **Sovereign Showrunner, Master Style DNA, Green-Screen Video Avatar & Beat-Sync (`v3.8.0`)** | Synthesizes source-free **Master Style DNA** Bibles, produces **Multi-Character Voice-Locked Episodes** (`SPEAKER: line` + Robot DSP + auto **3s Tail Continuity MP4**), keys **`#00FF00` Green-Screen Digital Twin (`chromakey + despill`)** over moving MP4 backdrops, and adds **Beat-Sync Cuts**, **`480p Draft`**, and **5 Anti-AI Broadcast Finish Filters**. |
| **Sovereign `Blender-by-Parts` × Interactive Three.js Web Showcase (`v3.7.0`)** | **4-View Orthographic Sheet (RTX SDXL)** → **Metric `parts.json`** → **`<2ms` Arithmetic Inspector** → **Headless Blender 5.3 Multi-Section Builder (`.glb` + `.blend` + 360° Turntable)** → **Blind Judge ("3 Tells")** → **Live Interactive Three.js Viewer** (`Metal` / `By Section` / `Blueprint` / `By Part` + `Explode` / `Throttle` + Standalone HTML Exporter). |
| **Director's NLE Timeline, Dual Start→End Sweep & Ed25519 Seal (`v3.5`–`v3.6`)** | Multi-shot NLE editor, **Start→End Dual-Anchor RTX Cinema Sweep**, Cast-Locked Cinema Sequencer, `2.39:1` Cinemascope `-14 LUFS` Master + EDL JSON + offline SHA-256/Ed25519 verification. |
| **LAN QR Phone-Cam Gyro, Cast & World Bible, Blender 5.3 Previz (`v3.2`–`v3.4`)** | Offline LAN QR **Mobile Cinema Viewfinder (`/phone-cam`)** + Blender 5.3 GUI Live Add-on, **3-Panel `18% Neutral Gray` Character Sheets** + **4-Panel Location Sheets**, headless Blender 5.3 low-poly previz, 1:1 RTX Live-Action conversion & **10-Block Director Prompt Compiler**. |
| **Pro Video Studio, Broadcast Suite, Logic Chain, 29-Agent Fleet & SVA-Gate (`v1.0`–`v3.1`)** | Pro Video Studio, Real-Face Digital Twin Vault, **`looseScrew` 60FPS Deck**, **Fraymus-Band** groove engine, **GlyphSmith** emoji stego, **FORGE Arena**, **Hypit**, **`<shaped-player>`**, **PhotoCraft**, 4-stage Logic Chain, 29 seeded agents, `/approve` JEV queue, Ollama auto-wiring, zero-LLM **Skill Crystallizer**, Privacy Membrane & offline **Ed25519 `SVA-ER/1` receipts**. |

---

## Architecture

```mermaid
flowchart LR
  subgraph Production["Sovereign Local Film, 3D & Neural Twin Production (v2.6 - v4.6)"]
    Director["Autonomous 6-Stage Director (v4.0)\n1 Brief -> Live SSE -> /approve"] --> Parts["Blender-by-Parts & Previz\nHeadless Blender 5.3 · .glb · Three.js · Phone-Cam QR"]
    Director --> Seq["NLE Cinema Sequencer & Showrunner\n18% Gray Bible · Style DNA · Dual-Anchor RTX"]
    Twin["Speech-Reactive Dual-State RTX Twin (v4.4-v4.6)\nWan 2.2 Talking + Idle/Blink + Gold Halo"] --> Studio["Pro Studio · Virtual Switcher · 3-Track DAW\n4-Cam Vision Mixer · Chyrons · Sidechain -14 LUFS"]
    Parts --> RTX["Local RTX ComfyUI\nSDXL · Animagine XL · Wan 2.2 · ACE-Step"]
    RTX --> Studio
    Seq --> Studio
  end

  subgraph Distribution["Launch Empire, Signed Distribution & Cold-Backup Ops (v4.7 - v6.5)"]
    Studio --> NLE["Multi-Track NLE & Launch Empire (v6.2 - v6.3)\nV1/V2/A2 Stitch · Viral 9:16 · 7-Lang Dub · 3x CTR"]
    NLE --> Premiere["Multilingual Premiere Screening Room (v4.1 / v4.8)\n/premiere/:slug · ES/FR/JP Switcher · WebVTT · SHA-256 + Ed25519"]
    Premiere --> Ops["Signed 5-Platform Publisher, RTX Telemetry & Cold-Backup (v6.4 - v6.5)\nHMAC/Ed25519 Webhooks · nvidia-smi · Protected Vault · Portable .zip + LAN QR"]
  end

  subgraph Engine["FRAYMUS Logic Chain & SVA-Gate Engine (v1.0 - v2.5)"]
    Input["Prompt / Voice / Webhook"] --> Membrane["Privacy Membrane + Sentinel\n@eyeoverthink/sva-gate"]
    Membrane --> Chain["4-Stage Logic Chain\nArchitect -> Algorithm -> Critic -> Integrator"]
    Chain --> JEV["Isolated JEV Reviewers\n29-Agent Fleet + 1-Tap /approve"]
    JEV --> Receipt["Ed25519 SVA-ER/1 Receipt\nSQLite WAL Ledger + Live Bus"]
  end
```

---

## Flagship Showcase

### 1. Public Sovereign Creator Showcase & Portfolio Hub (`/showcase`) + Real RTX `Wan 2.2` Split-Screen Broadcast (`v8.3.0`)

#### Zero-Login Eyeoverthink® Showroom (`EMISSIONS: 6/6 PASS ✓` · `ED25519 VERIFIED`) Headlined by Real *Arduino Nano WS2812B Fireplace* × Promoted RTX 5070 `Wan 2.2` *Live Acoustic Twin* Split-Screen (`-15.2 LUFS`) + Live Multilingual Theater + 4-Card Production Grid
![FRAYMUS v8.3.0 Public Sovereign Creator Showcase Hub](docs/screenshots/89-public-sovereign-showcase-v83.png)

---

### 2. Global Mission & Queue Drawer, Whisper Spoken-Hook `9:16` Shorts & Grand Touring `/intake` Funnel (`v8.2.0`)

#### Slide-Over Global Mission Drawer (`RTX 5070 46°C · 88% Ready` · `6/6 PASS` Controls · Live `10/10 ✓` Premiere Links · Render Queue) + `4` Real `@eyeoverthink4709` Videos (incl. *Arduino Nano WS2812B Fireplace* Short) + Whisper Spoken-Hook `9:16` Shorts (`Hook 96/100`)
![FRAYMUS v8.2.0 Global Mission and Queue Drawer](docs/screenshots/88-global-mission-drawer-intake-v82.png)

---

### 2. Local `faster-whisper` Neural STT + Grand Touring Luxury `/premiere/:slug` Theater (`v8.1.0`)

#### Live Obsidian & Champagne-Gold Screening Room (`0.75×–1.5×` Speed · `ES / FR / JP / EN` Switcher · Clickable WebVTT Cue Seeking · `10/10 SHA-256 + Ed25519 VERIFIED` · `@ Pin Current Time` Sign-Off) + Local `faster-whisper:tiny.en` (`1.8s` for 90s Real Audio)
![FRAYMUS v8.1.0 Grand Touring Luxury Premiere Theater and Whisper STT](docs/screenshots/87-grand-touring-premiere-whisper-v81.png)

---

### 2. Grand Touring "Apex Cockpit" — Obsidian Paint, Live RTX 5070 HUD, `Ctrl+K` Wheel, 6-Point Emissions, Passport & Roadside (`v8.0.0`)

#### Live `RTX 5070 · 37°C / 41°C · 10513/12227 MB VRAM` · `EMISSIONS: STREET LEGAL ✓ (6/6 PASS · Ed25519 Signed)` · `INSURANCE: FULL COVERAGE ✓ (3,368 KB Redacted Snapshot)` · `6-Gear Cross-Studio Shift` · `Auto-Drive Co-Pilot` · `Owner Passport (Vaughn Scott · Eyeoverthink®)`
![FRAYMUS v8.0.0 Grand Touring Apex Cockpit](docs/screenshots/86-apex-cockpit-grand-touring-v80.png)

---

### 2. Real-Footage Creator-to-Digital-Twin & 1-Click Multilingual Global Premiere Launch (`v7.2.0`)

#### Real `@eyeoverthink4709` Footage → Promoted Live Acoustic Digital Twin + Native `ES (-14.1 LUFS) / FR (-14.5 LUFS) / JP (-14.4 LUFS)` Dubs + `10.8% CTR` Thumbnail + `10/10 SHA-256 + Ed25519 VERIFIED ✓` `/premiere/:slug` Screening Room in `32.6s`
![Real-Footage Creator Digital Twin and Global Premiere Launch v7.2.0](docs/screenshots/85-creator-twin-global-premiere-v72.png)

---

### 2. Sovereign Creator Vault Importer & Real-Content 4-Studio Benchmark (`v7.1.0`)

#### Live Real-Footage Proof on `@eyeoverthink4709` (`Eyeoverthink Apparel` · `Natural Release` Singing Cover · `Raspberry Pi Guessing Game`) in `18.4s` (`NLE Sizzle Reel` · `9:16 Viral Shorts Hook 96/100` · `Warhol + 303 KB 3D .stl Merch Pack` · `2-Bit Game Boy` Remix)
![Sovereign Creator Vault Importer and Real-Content Benchmark v7.1.0](docs/screenshots/84-creator-vault-real-benchmark-v71.png)

---

### 2. Wave 4 — Regression-Gated Think Loop, Measured Model Pool, Offline Cited Knowledge & Pinned-Key RFC 6962 Merkle Vault (`v7.0.0`)

#### Live `COMPILE & RUN → REWRITE → REPLAY → COMMIT` Zero-Regression Self-Repair (`4 Ops · 4 Verified Goals`) · Measured Model Pool (`1ms` Core · `4ms` RTX ComfyUI) · `56`-Section Offline Cited Knowledge (`4ms` + Citations) · Pinned-Key RFC 6962 Merkle Proof (`PINNED ✓`)
![Wave 4 Intelligence Loop, Measured Model Pool, Cited Knowledge and Merkle Vault v7.0.0](docs/screenshots/83-intelligence-loop-merkle-v70.png)

---

### 2. Wave 3 — Client Discovery Copilot, Public `/intake` Funnel, Owned Agent `.zip` Factory & ECS Mission Board (`v6.9.0`)

#### Zero-Login `/intake` Lead Capture → Tier `A` Classifier + 1-Click Promote to `/engagements` · `100%` Client-Owned Standalone Node.js Agent `.zip` (`0` Lock-In) · Deterministic Fixed-Timestep ECS Mission Audit Board
![Wave 3 Agency Factory, Discovery Copilot and ECS Board v6.9.0](docs/screenshots/82-agency-factory-ecs-v69.png)

---

### 3. Wave 2 — Pro Layer Thumbnail Forge, Physical Merch Stencil Studio (`.svg`/`.stl`) & `2-Bit Game Boy` Recipes (`v6.8.0`)

#### Honest `EXAMPLE - REPLACE` Thumbnail Guardrail · Vinyl `.svg` + Mirrored HTV `.png`/`.svg` + 4-Panel Warhol `.png` + Watertight 3D-Printable Relief `.stl` · `2-Bit Game Boy` & Motion Comic Recipes + `ai_tools_log.txt`
![Wave 2 Creative Forge, Physical Merch STL and 2-Bit Recipes v6.8.0](docs/screenshots/81-creative-forge-merch-2bit-v68.png)

---

### 4. Wave 1 — SVA v2.1 Security Hub, Calibrated Epistemic Judge, 14-Attack Adversarial Lab & Stdio MCP Server (`v6.7.0`)

#### Split-Token StreamSeal + Unicode Stego + Spoken-PII Voice Shield + L0 CVE Scanner · Calibrated `<=82%` Epistemic Judge · `14/14 BLOCKED` Adversarial Red-Team Suite · Open Agentic Web (`/.well-known/agent-card.json`) & 6-Tool Stdio MCP Server (`server/sva-mcp.mjs`)
![Wave 1 SVA v2.1 Security Hub and Epistemic Judge v6.7.0](docs/screenshots/80-sva-security-epistemic-judge-v67.png)

---

### 5. Sovereign Render Queue, Overnight Scheduler & 8-Point Local Stack Self-Diagnostics (`v6.6.0`)

#### Live `88% Ready (7/8 Live)` Audit (`Node/SQLite`, `FFmpeg 9`, `edge-tts 7.4`, `RTX 5070`, `ComfyUI`, `Blender 5.3`, `Ed25519 Self-Test`) · `4` Guided 1-Click Starters · Serial Priority Background Queue (`Done: 2` in `3.2s` / `7.8s` + `.zip` & HMAC Webhooks)
![Sovereign Render Queue and 8-Point Self-Diagnostics v6.6.0](docs/screenshots/79-render-queue-diagnostics-v66.png)

---

### 2. Portable Ed25519 Studio Snapshots, Cold-Backup / Restore & LAN QR Sync (`v6.5.0`)

#### `3.29 MB` Signed Cold Backup (`15` Files · `6` Digital Twin Portraits · `6` Playbooks/EDLs · `2` Secrets Auto-Redacted) · Offline Ed25519 + SHA-256 `ALL CHECKS PASSED ✓` · Live Multi-Machine Wi-Fi QR Codes (`Studio` + `Premiere`)
![Portable Studio Snapshots Cold-Backup and LAN QR Sync v6.5.0](docs/screenshots/78-backup-restore-lan-sync-v65.png)

---

### 2. Sovereign Distribution Command, Signed Webhooks & Live RTX/Vault Telemetry (`v6.4.0`)

#### Live `NVIDIA GeForce RTX 5070` Telemetry (`VRAM` / `°C` / `ComfyUI LIVE` / `Blender 5.3.0`) · `513`-Asset Vault Explorer & Safe Temp Pruner · 5-Platform HMAC-SHA256 + Ed25519 Signed Distribution Bundle `.zip` · Live Premiere Client Sign-Off Rollup
![Sovereign Distribution Command and Live RTX Hardware Ops v6.4.0](docs/screenshots/77-distribution-hardware-ops-v64.png)

---

### 2. 1-Click Full Launch Empire Autopilot (`v6.3.0`)

#### 6-Stage Sovereign Pipeline in `33.7s` Live (`1920x1080` Master `-14.1 LUFS` · `2× 9:16` Viral Shorts `96/93` · `ES/FR/JA` Native Dubs + WebVTT · `3× 1280×720` High-CTR Thumbnails `10.8%` · `10/10` SHA-256/Ed25519 Verified `/premiere/:slug` · `24.52 MB` / `21`-File Empire `.zip`)
![1-Click Full Launch Empire Autopilot v6.3.0](docs/screenshots/76-launch-empire-autopilot-v63.png)

---

### 2. Grouped 5-Workspace Studio Dock + Sovereign Multi-Track NLE & Timeline Stitcher (`v6.2.0`)

#### Real 3-Clip `1080p` Multi-Studio RTX Showcase Reel (`Cold Storage` Sitcom → `VICE HORIZON VI` Trailer → `Not Bad for an AI` Music Video · `0.5s` Crossfades · De-AI Cinema LUT · `-14.2 LUFS` · Live HTTP `206` Scrubbing · `2.09 MB` `.zip` · 1-Click Cross-Studio Handoff)
![Sovereign Multi-Track NLE Timeline Stitcher and Workspace Dock v6.2.0](docs/screenshots/75-nle-stitcher-workspace-dock-v62.png)

---

### 2. Live Local RTX 5070 Character, Scene & Product Visual Engine + HTTP `206` Streaming (`v6.1.0`)

#### Real Local RTX 5070 Decoded Video Frames (`Cold Storage` 2D Sitcom Cast Two-Shot · `VICE HORIZON VI` UE5 Protagonist & Cybertruck · `ZESTA` 4:5 Commercial Product Shoot · `Not Bad for an AI` Neon Stage + Dual-State RTX Twin)
![Live RTX 5070 4-Studio Visual Verification Grid v6.1.0](docs/screenshots/74-rtx-4studio-visual-proof-grid-v61.png)

---

### 3. 5-Skill Modular Cartoon Show Bible & Voice-Timed Episode Engine (`v6.0.0`)

#### 5 Portable `SKILL.md` Files (`STYLE` vs `FINISH`) · `ffprobe` Voice-Timed Hard Cuts (`0.0s–14.1s`) + Mouthless Robot Lock · Broadcast `FINISH` (`-15.7 LUFS`) + `3s` Tail Continuity + `2.0m` Doorway Plate (`0.83 MB` `.zip`)
![5-Skill Modular Cartoon Show Bible and Voice-Timed Episode Engine v6.0.0](docs/screenshots/73-cartoon-5skill-show-bible-v60.png)

---

### 2. Music-First Game Trailer Architect & 8-Block Sequence Compiler (`v5.9.0`)

#### `110 BPM` Music-First Anchor · 2-View `18%` Neutral Gray Prop Sheet · 8-Block Multi-Shot Prompt · Shot #2 Critique Patch · `1920×1080` De-AI LUT Finalize (`-16.2 LUFS` · `0.79 MB` `.zip`)
![Music-First Game Trailer Architect and 8-Block Sequence Compiler v5.9.0](docs/screenshots/72-trailer-architect-8block-v59.png)

---

### 3. Cinematic Ad Studio, Label Authority & Ad Multiplier SKU Factory (`v5.8.0`)

#### Zero-Subject Style Block (`CLEAN ✓`) · `4:5` Product Sheet (`@Image1`) + Front Label Lock (`@Image2`) · 3 Deduplicated SKU Variants Locked to `8000ms` (`0ms` Drift · `-15.9 LUFS` · `0.88 MB` `.zip`)
![Cinematic Ad Studio Label Authority and Ad Multiplier v5.8.0](docs/screenshots/71-ad-multiplier-label-authority-v58.png)

---

### 4. AI Music Video Director & BPM Beat-Grid Studio (`v5.7.0`)

#### `124 BPM · 10 Beat Cuts` · Suno `Exclude Styles` Guard · Isolated Vocal-Only Stem + `2× <=15s` Lip-Sync Chunks · 8mm Dark-Room Fisheye RTX Twin (`-15.3 LUFS` · `2.56 MB` `.zip`)
![AI Music Video Director and BPM Beat-Grid Studio v5.7.0](docs/screenshots/70-music-video-director-v57.png)

---

### 5. Sovereign Avatar Clone Timeline Director & Dual-Anchor Outfit Lock (`v5.6.0`)

#### Dual-Anchor `@image_1 + @image_2` + Compiled 8-Section Verbatim Timeline Prompt (`FORMAT..ACTION` + `[pause 0.45s]`) + `2× <=13s` `.mp3` Audio Chunks + Dual-State RTX Twin Preview (`-14.7 LUFS` · `1.51 MB` `.zip` Kit)
![Sovereign Avatar Clone Timeline Director and Dual-Anchor Outfit Lock v5.6.0](docs/screenshots/69-avatar-clone-timeline-director-v56.png)

---

### 2. AI Influencer Realism Lab, `24mm` Phone-Cam Optical FX & 4-Stage Sovereign Voice Lock (`v5.5.0`)

#### Live RTX 5070 SDXL Candid UGC Persona (`15.8s` · Raw vs `24mm` Phone-Cam FX · Anti-AI `"freckles" → "melanin clustering"` Rewrite · `1.91 MB` `.zip` + `2.9s` `-14.4 LUFS` Voice Consistency Lock)
![AI Influencer Realism Lab 24mm Phone FX and Voice Lock v5.5.0](docs/screenshots/68-ugc-realism-voice-lock-v55.png)

---

### 2. Sovereign CTR Thumbnail A/B Lab & Hook Title Simulator (`v5.4.0`)

#### `0.6s` Local Render · 3 Competing `1280×720` High-CTR Thumbnails (`10.8% / 9.9% / 9.6% CTR`) + 5 Scored Viral Titles (`97/100`) + Live YouTube Desktop/Mobile Feed A/B Preview + `1.34 MB` `.zip`
![Sovereign CTR Thumbnail AB Lab and Hook Title Simulator v5.4.0](docs/screenshots/67-ctr-thumbnail-ab-lab-v54.png)

---

### 2. Split-Screen Reaction, Explainer & Tutorial Studio (`v5.3.0`)

#### `1280×720` Wireframe Tutorial Stage (`9:16` RTX 8-Bit Explainer Left · Speech-Reactive Dual-State RTX Neural Twin + Gold Halo Right · Bold All-Caps Kinetic Commentary · `-14.7 LUFS` in `28.8s`)
![Split-Screen Reaction Explainer and Tutorial Studio v5.3.0](docs/screenshots/66-split-screen-reaction-studio-v53.png)

---

### 2. 1-Click Faceless Channel Batch Factory & Content Calendar Autopilot (`v5.2.0`)

#### Scheduled 3-Day Channel Drop (`DAY 1 Sat · DAY 2 Mon · DAY 3 Wed @ 11:00 AM` · `UPLOAD_SCHEDULE.csv` · `-14.3 / -15.2 / -15.3 LUFS` · `2.36 MB` Channel Drop `.zip` + GlyphSmith Ed25519)
![1-Click Faceless Channel Batch Factory and Content Calendar Autopilot v5.2.0](docs/screenshots/65-channel-batch-calendar-autopilot-v52.png)

---

### 2. 8-Bit Retro Game Edutainment Studio & Last-Frame I2V Chaining Engine (`v5.1.0`)

#### Live RTX 5070 SDXL Nearest-Neighbor 8-Bit Anchor + `ffmpeg -sseof -0.1` Last-Frame Chain (`39.6s` · `2 Chained Scenes` · `NES Chiptune` · `-14.4 LUFS` · `11.50 MB` `.zip` Kit)
![8-Bit Retro Game Edutainment Studio and Last-Frame Chaining v5.1.0](docs/screenshots/64-pixel-explainer-lastframe-chain-v51.png)

---

### 2. 1-Click Viral Clip Extractor, `9:16` Auto-Reframe & YouTube Chapter Splitter (`v5.0.0`)

#### Viral Drop Theater (`6.8s` Local Render · `3× 720×1280` `9:16` Blurred-Pillar Clips · `96/93/91` Hook Scores · `-14.1/-13.9/-14.4 LUFS` · `CHAPTERS.txt` · `6.52 MB` `.zip`)
![1-Click Viral Clip Extractor and Chapter Splitter v5.0.0](docs/screenshots/63-viral-clip-extractor-chapters-v50.png)

---

### 2. Neural Twin Multi-Language Lip-Sync Re-Timing (`v4.9.0`)

#### Dual-State RTX Neural Twin (`⚡⚡ Dual RTX Cached` · `Talking` + `Idle/Blink` + Gold Speaking Halo) Re-Timed per Language (`ES` `-14.4 LUFS` + `JP` `-14.7 LUFS` in `19.4s` · `17.56 MB` `.zip`)
![Neural Twin Multi-Language Lip-Sync Re-Timing v4.9.0](docs/screenshots/62-neural-twin-multilang-lipsync-v49.png)

---

### 3. Multilingual Sovereign Premiere Screening Room (`/premiere/:slug` Language Switcher + WebVTT CC, `v4.8.0`)

#### Zero-Login Multilingual Theater (`🌐 3 LANGUAGES READY` · `ES / FR / JP / Original` · Live Japanese `CC ON · WebVTT` · `10/10` SHA-256 + Ed25519 + GlyphSmith Verified · `38.86 MB` Release Kit `.zip`)
![Multilingual Sovereign Premiere Screening Room v4.8.0](docs/screenshots/61-multilingual-premiere-screening-room-v48.png)

---

### 4. 1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio (`v4.7.0`)

#### Global Release Theater (`35.3s` Local Render · `Ollama llama3.1:8b` + Native `AlvaroNeural` / `HenriNeural` / `KeitaNeural` · `-14.5 / -14.7 LUFS` · `25.39 MB` Global `.zip` Kit + GlyphSmith Ed25519 Seal)
![1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio v4.7.0](docs/screenshots/60-global-multilanguage-dubbing-v47.png)

---

### 5. Speech-Reactive Dual-State RTX Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo, `v4.6.0`)

#### Pro Video Studio Master (`1280×720 @ 30fps · -14.5 LUFS`) with `⚡⚡ Dual` Speech-Reactive RTX `Wan 2.2` Twin & Luminous Gold Speaking Halo Ring
![Speech-Reactive Dual-State RTX Neural Twin with Gold Speaking Halo v4.6.0](docs/screenshots/59-speech-reactive-dual-state-twin-halo-v46.png)

---

### 6. Local RTX `Wan 2.2 TI2V 5B` Neural Moving Digital Twin Corner PiP (`v4.5.0`)

#### Pro Video Studio Master (`1280×720 @ 30fps · -14.5 LUFS`) with Cached `⚡ RTX Wan 2.2 Neural AI Video` Pure-Alpha Circular Corner PiP
![RTX Wan 2.2 Neural Moving Digital Twin Corner PiP v4.5.0](docs/screenshots/57-wan22-neural-twin-pip-v45.png)

#### Real RTX 5070 `Wan 2.2 TI2V 5B` Motion Triptych (`0.25s` Neutral → `1.40s` Blink + Head Tilt → `2.55s` Expressive Open Talking Mouth)
![RTX 5070 Wan 2.2 Neural Twin Motion Triptych v4.5.0](docs/screenshots/58-wan22-neural-twin-motion-triptych-v45.png)

---

### 7. Pixel-Locked Stylized Moving Digital Twin & Zero-Halo Corner PiP (`v4.4.0`)

#### Pro Video Studio Master (`1280×720 @ 30fps · -14.5 LUFS`) with Centered, Lip-Synced Stylized Digital Twin Corner PiP
![Stylized Moving Digital Twin Corner PiP v4.4.0](docs/screenshots/55-stylized-digital-twin-pip-v44.png)

#### Close-Up 30FPS Viseme Verification (Closed → Open `AA` → Open `OH` — 16-Strip Continuous Jaw/Goatee Warp & Curved Lip Aperture)
![Digital Twin 16-Strip Continuous Lip-Sync Triptych v4.4.0](docs/screenshots/56-digital-twin-lip-sync-triptych-v44.png)

---

### 8. Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio (`v4.3.0`)

#### Recorded 4-Cue Multi-Cam Program MP4 (`1280×720 · 30FPS · 12s · -13.7 LUFS` — FFmpeg Burned `LIVE STUDIO` Bug + Lower-Third Chyron + Cyan Host PiP + Scrolling Ticker + Switching EDL)
![Multi-Camera Virtual Set Broadcast Switcher & Live Chyrons v4.3.0](docs/screenshots/54-virtual-broadcast-switcher-chyrons-v43.png)

---

### 9. Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley Studio (`v4.2.0`)

#### 4-Lane Real PCM Waveform DAW Console (`edge-tts-neural` Dialogue + `118 BPM` Fraymus-Band + Procedural Turbofan Spool Foley + FFmpeg `sidechaincompress` Ducking + `-13.3 LUFS / -1.5 dBTP` Re-Muxed MP4)
![Multi-Track Broadcast Audio Mastering & Sidechain Ducking Studio v4.2.0](docs/screenshots/53-multitrack-audio-mastering-sidechain-v42.png)

---

### 10. Sovereign Premiere Delivery Portal, Offline SHA-256/Ed25519 Audit & `.zip` Release Kit (`v4.1.0`)

#### Zero-Login Client Screening Room (`/premiere/:slug` — `8/8` Files SHA-256 Verified · `Ed25519` + `GlyphSmith` Valid · `4.26 MB` `.zip` Kit · Live `APPROVED FOR LAUNCH` Sign-Off)
![Sovereign Premiere Screening Room v4.1.0](docs/screenshots/51-sovereign-premiere-screening-room-v41.png)

#### Live Synced Premiere Portals Vault & 6-Stage Autonomous Director Deck (`/media` — `PORTAL PUBLISHED · approved_for_launch` + On-Disk SHA-256 Verification)
![Published Premiere Portals Vault Synced v4.1.0](docs/screenshots/52-published-premiere-vault-sync-v41.png)

---

### 11. Sovereign Autonomous 6-Stage Film Director Agent (`v4.0.0`)

#### 1-Brief → 6-Stage Live Run (`27.1s` on Local Blender 5.3 + FFmpeg: `137-Part .glb`/Three.js + 48-Frame Cinema Orbit + `16:9`/`9:16`/`1:1` Social Pack + GlyphSmith Ed25519 + `/approve` Gate)
![Sovereign Autonomous 6-Stage Film Director Agent v4.0.0](docs/screenshots/50-autonomous-film-director-v4.png)

---

### 12. Social Multi-Export, 4-Angle Coverage, Showrunner VFX & `Blender-by-Parts` → Three.js (`v3.7`–`v3.9`)

![1-Click Social Multi-Export Pack Studio](docs/screenshots/48-social-multi-export-pack-studio.png)
![4-Angle Camera Coverage Sheet](docs/screenshots/49-four-angle-camera-coverage-sheet.png)
![Multi-Character Cartoon Episode Showrunner Studio](docs/screenshots/46-showrunner-multi-character-cartoon-studio.png)
![Episode Frame and Pure Green-Screen Digital Twin Moving-Video Composite](docs/screenshots/47-greenscreen-twin-composite-and-episode-cut.png)
![Sovereign Blender-by-Parts Live Three.js WebGL Exploded Jet Engine](docs/screenshots/44-blender-by-parts-threejs-exploded.png)
![Blender 5.3 Turbofan Hero Metal vs Color-Coded Section Pass](docs/screenshots/45-blender53-turbofan-metal-vs-sections.png)

---

<details>
<summary><strong>More Visual Proofs (`v2.6`–`v3.6`: Cinema NLE & Dual-Anchor Sweep, Phone-Cam QR, Cast & World Bible, Blender 5.3 Previz, Real-Face Digital Twin, LooseScrew, Fraymus-Band, GlyphSmith, FORGE Arena, Hypit, Shaped Player & PhotoCraft)</strong></summary>

- **Director's NLE Timeline, Dual Start→End Sweep & Ed25519 Cinema Seal (`v3.5`–`v3.6`)**  
  ![Director NLE Timeline, Dual-Anchor Sweep & Verified Ed25519 Cinema Seal](docs/screenshots/43-cinema-nle-dual-anchor-ed25519-seal.png)
  ![Cast-Locked Cinema Sequencer Director's Cut Filmstrip](docs/screenshots/42-cinema-sequencer-directors-cut-filmstrip.png)
- **Live LAN QR-Code Phone Gyro-to-Blender Handheld Camera (`v3.4.0`)**  
  ![Live LAN Phone-to-Blender QR Deck and Blender 5.3 Render](docs/screenshots/39-phone-cam-qr-radar-blender-take.png)
  ![Mobile Cinema Viewfinder](docs/screenshots/40-mobile-phone-cam-viewfinder.png)
- **Cast & World Reference Bible (`v3.3.0`)**  
  ![3-Panel 18% Gray Character Sheet](docs/screenshots/36-vaughn-3panel-18gray-character-sheet.png)
  ![4-Panel Location Reference Sheet](docs/screenshots/37-4panel-broadcast-location-sheet.png)
  ![Cast and World Bible Studio UI](docs/screenshots/38-world-bible-studio-ui.png)
- **Blender 5.3 3D Camera Previz × RTX Live-Action × 10-Block Director (`v3.2.0`)**  
  ![Blender 5.3 to RTX Live-Action Before and After](docs/screenshots/33-blender53-to-rtx-live-action.png)
  ![Blender 5.3 Previz Studio UI](docs/screenshots/34-blender53-previz-studio-ui.png)
  ![10-Block Structured Director Prompt Compiler](docs/screenshots/35-ten-block-director-compiler.png)
- **Real-Face Digital Twin, Face-Locked Studio Backdrops & Real-Voice Lip-Sync (`v3.0`–`v3.1`)**  
  ![Face-Locked RTX Studio Backdrop Swap](docs/screenshots/30-vaughn-face-locked-studio-backdrop.png)
  ![Pro Cinema Master with Real-Face Digital Twin PiP](docs/screenshots/31-pro-cinema-with-real-face-pip.png)
  ![RTX Wan 2.2 Real-Face Neural Talking-Head Filmstrip](docs/screenshots/27-vaughn-wan22-talking-twin-filmstrip.png)
  ![Animagine XL Real-Face Digital Twin with Landmark Calibrator](docs/screenshots/29-anime-twin-landmark-calibrator.png)
- **Pro Video Studio, Avatar Studio, LooseScrew, Fraymus-Band, GlyphSmith, FORGE Arena, Hypit, Shaped Player & PhotoCraft (`v2.6`–`v2.9`)**  
  ![Pro Video Studio Broadcast Compositor & Avatar PiP](docs/screenshots/23-pro-studio-compositor-pip.png)
  ![Sovereign Avatar Studio Multi-Rig Viseme Lip-Sync](docs/screenshots/24-avatar-studio-rigs-visemes.png)
  ![LooseScrew 60FPS Pixel Avatar Broadcast Deck](docs/screenshots/20-loosescrew-60fps-deck.png)
  ![Fraymus-Band Listening-Clock Groove Engine](docs/screenshots/21-fraymus-band-groove.png)
  ![GlyphSmith Ed25519 Emoji Stego](docs/screenshots/22-glyphsmith-ed25519-stego.png)
  ![FORGE Pitch Arena](docs/screenshots/16-forge-pitch-arena.png)
  ![Hypit Video Deconstructor](docs/screenshots/17-hypit-video-deconstructor.png)
  ![Shaped Player WebGL Preview](docs/screenshots/18-shaped-player-webgl.png)
  ![PhotoCraft Canvas Editor](docs/screenshots/19-photocraft-canvas-editor.png)

</details>

---

## Quick Start

### 1. Local Hardware & Engine Matrix

| Component | Required? | Purpose | Fallback When Offline |
| :--- | :---: | :--- | :--- |
| **Node.js `>= 22.5`** | Required | Built-in `node:sqlite`, HTTP/SSE server, Ed25519 & pure-Node PKZIP | — |
| **FFmpeg + FFprobe** | Recommended | Video mastering, sidechain ducking, `-14 LUFS`, `9:16` reframing, ASS burn, neural PiP | Blueprint/JSON mode |
| **Python `edge-tts`** | Recommended | Native multilingual neural voices across EN + 7 languages + WordBoundary timings | Deterministic tone fallback |
| **Local Ollama** (`:11434`) | Optional | Multi-model Fleet routing, 7-language translation (`llama3.1:8b`), viral hook scoring | Deterministic local translator & scorer |
| **Local ComfyUI** (`:8188`) | Optional | RTX `SDXL 1.0`, `Animagine XL 4.0`, `Wan 2.2 TI2V 5B` neural twins, `ACE-Step 1.5` music | Free-first image cascade + SVG storyboards |
| **Blender 5.x** | Optional | Headless 3D Previz, Phone-Cam Gyro takes, `Blender-by-Parts` `.glb`/`.blend` | Three.js procedural preview |

### 2. Install & Launch

```bash
git clone https://github.com/eyeoverthink/fraymus-logic-agent.git
cd fraymus-logic-agent
npm install
npm run build
npm start
```

Open **http://127.0.0.1:3001** (or set `PORT=3002`).  
For LAN Phone-Cam QR streaming from your iPhone/Android on the same Wi-Fi network:

```bash
HOST=0.0.0.0 PORT=3002 npm start
```

---

## Key API Endpoints (Highlights)

> See **[`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)** for the full endpoint specification across all subsystems.

| Method & Route | Description |
| :--- | :--- |
| `GET /api/health` | Runtime health, version (`8.3.0`), active provider, and SVA-Gate `fx_id` |
| `GET /showcase` | **v8.3** Zero-login Obsidian & Champagne-Gold Public Sovereign Creator Showcase & Portfolio Hub auto-populated from SQLite vault |
| `GET /api/media/apex-cockpit/summary` · `POST .../emissions` · `/roadside` | **v8.0 (Grand Touring)** Live RTX/Engine Telemetry Cluster, Auto-Drive Co-Pilot suggestions, Owner Registration Passport, 6-Point Ed25519 Emissions Gate (`STREET_LEGAL_PASS`) & Roadside Self-Healing Doctor |
| `POST /api/media/creator-vault/:id/extract-frame` · `/promote-twin` · `/captions` · `/publish-premiere` | **v7.2** Exact-timestamp frame crop, real-footage Digital Twin promotion, FFmpeg `silencedetect` `.vtt/.srt` captioning & 1-click Multilingual `/premiere/:slug` launch (`ES/FR/JA` + CTR + Ed25519 verify) |
| `GET/POST/DELETE /api/media/creator-vault/*` | **v7.1** Sovereign Creator Vault Importer (`yt-dlp` ingest + `<=12s` vocal/voice clip & hero frame extraction) & 4-Studio Real-Content Benchmark |
| `GET/POST /api/media/intelligence-loop/*` | **v7.0 (Wave 4)** Regression-Gated Think Loop (`/think`), Measured Model Pool (`/model-pool`), Offline Cited Knowledge Base (`/knowledge/query`, `/ingest`) & Pinned-Key RFC 6962 Merkle Vault (`/merkle`) |
| `GET /intake` · `POST /api/leads` · `/api/media/agency-factory/*` | **v6.9 (Wave 3)** Public No-Login Lead Intake Funnel, Tier A/B/C Classifier, 1-Click Promote to `/engagements`, Owned Standalone Node.js Agent `.zip` Factory & ECS Mission Audit Board |
| `GET/POST /api/media/creative-forge/*` | **v6.8 (Wave 2)** Pro Layer Thumbnail Forge (`EXAMPLE - REPLACE` guardrail), Physical Merch & Stencil Studio (Vinyl `.svg`, Mirrored HTV, Warhol 4-Panel, 3D Relief `.stl`) & `2-Bit Game Boy` / Comic Video Recipes + `ai_tools_log.txt` |
| `GET /.well-known/agent-card.json` · `/api/media/sva-hub/*` | **v6.7 (Wave 1)** Open Agentic Web Discovery, Split-Token StreamSeal, Unicode Stego, Spoken-PII Voice Shield, L0 CVE Scanner, Calibrated Epistemic Judge, 14-Attack Adversarial Lab & `server/sva-mcp.mjs` |
| `GET/POST/DELETE /api/media/render-queue/*` | **v6.6** 8-Point Local Stack Self-Diagnostics (incl. Ed25519 self-test), 4 Guided Starters & Serial Priority Background Render Queue with Live SSE + Completion Webhooks |
| `GET/POST/DELETE /api/media/backup-sync/*` | **v6.5** Portable Ed25519-Signed Studio Snapshots (`.zip` with secret redaction), Offline Verification, Safe Restore & Live LAN Wi-Fi QR Codes |
| `GET/POST/DELETE /api/media/distribution-command/*` | **v6.4** 5-Platform Signed Distribution Publisher (`HMAC-SHA256 + Ed25519`, `.zip`), Live RTX GPU/System Telemetry & Protected Media Vault Explorer/Pruner |
| `GET/POST/DELETE /api/media/launch-empire/*` | **v6.3** 1-Click Full Launch Empire Autopilot (6-stage SSE pipeline: NLE Master → Viral `9:16` Shorts → Global Dubs → CTR Lab → Verified `/premiere/:slug` → Unified Empire `.zip`) |
| `GET/POST/DELETE /api/media/nle-stitcher/*` | **v6.2** Multi-Track NLE Timeline Stitcher (`V1` trim/reorder/crossfade/dip-black, `V2` Corner RTX Twin PiP, `A2` sidechain music, De-AI/Broadcast LUT, `-14 LUFS`, `TIMELINE_EDL.json` & `.zip`) |
| `GET /api/media-files/:filename` | **v6.1** RFC 7233 HTTP `206 Partial Content` byte-range streaming (`Accept-Ranges: bytes`) for instant browser video/audio seeking |
| `GET/POST/DELETE /api/media/cartoon-bible/*` | **v6.0** 5-Skill Portable Cartoon Show Bible (`SKILL.md` + `visual-style.md`), Outfit-Only Edit, Empty `2.0m` Plate, Voice-Timed Cuts & `3s` Tail `.zip` |
| `GET/POST/DELETE /api/media/trailer/*` | **v5.9** Music-First Game Trailer Architect (`2-View 18% Gray Prop`, 8-Block Compiler, `480p` Draft → Shot Patch → `1080p` De-AI Master `.zip`) |
| `GET/POST/DELETE /api/media/ad-multiplier/*` | **v5.8** Cinematic Ad Studio (Zero-Subject Lookbook, `4:5` Sheet + `@Image2` Label Lock, SHA-256 Exact-ms SKU Multiplier `.zip`) |
| `GET/POST/DELETE /api/media/music-video/*` | **v5.7** AI Music Video Director (Multi-Voice Blueprint, Vocal-Only Stem Isolation & `<=15s` Chunks, 8mm Fisheye Swap & BPM-Grid Master `.zip`) |
| `GET/POST/DELETE /api/media/clone-director/*` | **v5.6** Sovereign Avatar Clone Timeline Director (Dual-Anchor Outfit Lock, 8-Section Timeline Prompt, `<=13s` Audio Chunker, Dual-State Preview & `.zip`) |
| `GET/POST/DELETE /api/media/realism-lab/*` | **v5.5** 9-Question UGC Realism Intake, Anti-AI Rewriter, `24mm` Phone-Cam Optical FX & 4-Stage Voice Consistency Lock |
| `GET/POST/DELETE /api/media/ctr-lab/*` | **v5.4** Sovereign CTR Thumbnail A/B Lab (`3× 1280×720` Thumbnails, 5 Scored Titles, Feed Preview & `.zip`) |
| `GET/POST/DELETE /api/media/reaction/*` | **v5.3** Split-Screen Reaction & Tutorial Studio (`16:9` Wireframe Stage + Dual-State RTX Twin + Kinetic Commentary) |
| `GET/POST/DELETE /api/media/channel-batch/*` | **v5.2** Faceless Channel Batch Autopilot (Live SSE queue, Publishing Calendar, `UPLOAD_SCHEDULE.csv` & Channel Drop `.zip`) |
| `GET/POST/DELETE /api/media/pixel-explainer/*` | **v5.1** 8-Bit Retro Game Edutainment Wizard (10-Idea Matrix, 2s Beat Sheets, RTX Nearest-Neighbor Anchor, `ffmpeg -sseof -0.1` Last-Frame Chain, NES Chiptune & `.zip`) |
| `GET/POST/DELETE /api/media/clips/*` | **v5.0** Viral Clip Extractor (`9:16` Blurred Pillars / Center-Crop, Hook AI, `CHAPTERS.txt` & `.zip`) |
| `GET/POST/DELETE /api/media/dubbing/*` | **v4.7–v4.9** 7-Language Auto-Dubbing (Ollama + `edge-tts` + per-language Dual-State RTX Neural Twin lip-sync + `.zip`) |
| `GET /premiere/:slug` · `POST /api/media/premieres/publish` · `/verify` · `/feedback` | **v4.1 / v4.8** Zero-login Multilingual Screening Rooms, WebVTT CC, `.zip` Release Kit & offline SHA-256/Ed25519 verification |
| `POST /api/media/avatar/twins/:id/neural-loop` | **v4.5–v4.6** Generate & cache seamless 6s RTX `Wan 2.2` Talking + Idle/Blink loops for speech-reactive PiP & Switcher `CAM 2` |
| `GET/POST /api/media/switcher/*` | **v4.3** 4-Cam Virtual Broadcast Switcher, burned chyrons, LIVE bug, ticker & EDL JSON |
| `GET/POST /api/media/audio-master/*` | **v4.2** 3-Track Broadcast DAW (Dialogue + sidechain Music + procedural Foley + 4-lane PCM waveforms + EBU R128) |
| `GET/POST /api/media/director-agent/*` | **v4.0** Autonomous 6-Stage Film Director Agent with live SSE telemetry |
| `GET/POST /api/media/projects` · `/cinema/*` · `/parts/*` · `/showrunner/*` · `/distribution/*` | **v2.6–v3.9** Pro Video Studio, Cinema NLE Sequencer, Blender-by-Parts/Three.js, Showrunner VFX & Social Multi-Export |
| `POST /api/runs/execute` · `/vote` · `/launch-pack` · `/api/ollama/models` · `/api/sva/*` | **v1.0–v2.5** 4-Stage Logic Chain, JEV Consensus, 29-Agent Ollama Auto-Wiring, Privacy Membrane & Skill Crystallizer |

---

## Configuration (`.env` or `/settings`)

| Variable | Description |
| :--- | :--- |
| `HOST` / `PORT` | Server bind address (`127.0.0.1` default, `0.0.0.0` for Wi-Fi Phone-Cam) and port (`3001` default) |
| `FRAYMUS_DB_PATH` | SQLite database path (default `./data/fraymus.db`) |
| `FRAYMUS_ACCESS_KEY` | Optional shared access key for public/VPS deployments (leave blank for local studio mode) |
| `LLM_PROVIDER` | `local` (default offline), `ollama`, `openai`, `anthropic`, `gemini`, `openrouter`, or `custom` |
| `OLLAMA_HOST` | Local Ollama endpoint (default `http://127.0.0.1:11434`) |
| `BLENDER_BIN` | Optional explicit path to `blender.exe` / `blender` binary |
| `LOCAL_IMAGE_URL` / `LOCAL_IMAGE_KIND` | Local `comfy`, `a1111`, `openai`, or `ollama` image backend (`http://127.0.0.1:8188` auto-probed) |
| `FRAYMUS_LIVE_FREE_IMAGES` | Set `1` to enable remote free-tier image cascade (`hfspace → pollinations`) by default |
| `VOICESTUDIO_URL` / `PHOTOCRAFT_BIN` | Optional local desktop MCP bridge endpoints |

---

## Release History (`v1.0.0` → `v8.3.0`)

- **`v8.3.0`**: Public Sovereign Creator Showcase & Portfolio Hub (`GET /showcase`, zero-login Obsidian & Champagne-Gold Eyeoverthink® Showroom linked from Owner Passport, `Ctrl+K` Command Wheel & Global Mission Drawer) + real RTX 5070 `Wan 2.2 TI2V 5B` Split-Screen Broadcast pairing *Arduino Nano WS2812B Fireplace* (`npAFCBkWvvI`) with promoted *Vaughn Scott · Live Acoustic Twin* (`-15.2 LUFS`)

- **`v8.2.0`**: Slide-Over Global Mission & Queue Drawer (`MissionDrawer.jsx`, accessible from every page), Whisper Spoken-Hook `9:16` Viral Shorts (`POST /api/media/creator-vault/:id/viral-whisper-shorts`, verified live `Hook 96/100` on real speech + *Arduino Nano WS2812B Fireplace* Short ingested), clickable `[MM:SS]` video-seek pills in `/premiere/:slug` review notes, and Grand Touring Obsidian & Champagne-Gold redesign of the public `/intake` Lead Funnel

- **`v8.1.0`**: Local `faster-whisper` Neural Speech-to-Text (`whisperTranscriber.js` + PyAV-free FFmpeg PCM `whisper_runner.py`, transcribing 90s of real `@eyeoverthink4709` audio into 17 timestamped `.vtt`/`.srt`/JSON phrases in `1.8s` locally) + Grand Touring Luxury `/premiere/:slug` Theater (Obsidian & Champagne-Gold styling, `0.75×–1.5×` playback speed, clickable live WebVTT transcript cue seeking, `@ Pin Current Time` frame-accurate review notes, Copy Share Link & `← Apex Cockpit`)

- **`v8.0.0` (Grand Touring · Apex Cockpit)**: Complete supercar experience wrapping all 41 sovereign studios — Obsidian Carbon Dark / Pearl Silver Light paint toggle, 5-Bay Garage Selector, global `Ctrl+K` Smart Steering Wheel + 4-Step First-Drive Tour, persistent Live `RTX 5070` Telemetry HUD, 6-Gear Cross-Studio Strip, Auto-Drive Co-Pilot, 6-Point Ed25519 Emissions Certificate (`6/6 PASS`), Owner Registration Passport (`Eyeoverthink®`), Cold-Backup Insurance & 1-Click Roadside Assistance Doctor

- **`v7.2.0`**: Real-Footage Creator-to-Digital-Twin Promoter, FFmpeg Silence-Segmented `.vtt`/`.srt` Phrase Captioner & 1-Click Multilingual Global Premiere Publisher (`ES/FR/JA` native dubs, promoted real Twin on `10.8% CTR` thumbnail, `10/10` SHA-256 + Ed25519 verified live `/premiere/:slug` in `32.6s`)

- **`v7.1.0`**: Sovereign Creator Vault Importer & Real-Content Multi-Studio Benchmark (Local `yt-dlp` ingest with pre-loaded `@eyeoverthink4709` 10-video catalog + custom YouTube URLs, auto-extracted `<=12s` vocal/voice clips & hero portrait frames, and 1-click 4-studio real-content benchmark verified live in `18.4s` across 40 sovereign studios)

- **`v7.0.0` (Wave 4)**: Self-Repairing Regression-Gated Think Loop (`compile → run → miss → rewrite → replay → commit`, automatic rollback on regression), Measured Model-Pool Latency Router (`Core` / `RTX ComfyUI` / `Ollama`) & Evidence-Citing Goal Engine, Offline Cited Knowledge Base (8s circuit breaker, zero hallucinated memory), and Pinned-Key Ed25519 + RFC 6962 Binary Merkle Inclusion Proof Vault
- **`v6.9.0` (Wave 3)**: Client Discovery Copilot, Zero-Login Public Lead Funnel (`GET /intake?src=...` + honeypot/rate-limited `POST /api/leads`), Tier A/B/C Opportunity Classifier + 1-Click Promote to `/engagements`, Client-Owned Standalone Node.js Agent Workspace `.zip` Factory (`0` lock-in), and Data-Driven Deterministic ECS Mission Audit Board
- **`v6.8.0` (Wave 2)**: Pro Layer Thumbnail Forge (`proof-stat-phones` with honest `EXAMPLE - REPLACE` guardrail), Physical Merch & Stencil Studio (Vinyl `.svg`, Mirrored HTV `.png`/`.svg`, 4-Panel Warhol `.png`, watertight 3D-Printable Relief `.stl`), and `2-Bit Game Boy` (`#0f380f`–`#9bbc0f`) & Motion Comic Halftone Video Recipes with `ai_tools_log.txt`
- **`v6.7.0` (Wave 1)**: SVA v2.1 Security Hub (Split-Token StreamSeal, Unicode Tag/VS Stego Scrubber, Spoken-PII Voice Shield, L0 Static CVE Sandbox Scanner), Calibrated Epistemic Judge (`82%` confidence cap, `4` named failure-mode checklists), 14-Attack Adversarial Red-Team Lab (`14/14 Blocked`), Open Agentic Web (`/.well-known/agent-card.json` & `/agent-manifest.json`), and Standalone 6-Tool Stdio MCP Server (`server/sva-mcp.mjs`)
- **`v6.6.0`**: Sovereign Render Queue, Overnight Background Job Scheduler & 8-Point Local Stack Self-Diagnostics (Live readiness check across Node/SQLite, FFmpeg, `edge-tts`, RTX 5070, ComfyUI, Ollama, Blender 5.3 & Ed25519 self-test + 4 Guided 1-Click Starter Blueprints + GPU-safe serial priority worker with Pause/Resume/Cancel/Retry, Live SSE & HMAC-SHA256 completion webhooks)
- **`v6.5.0`**: Sovereign Portable Studio Snapshots, Cold-Backup / Restore & Multi-Machine LAN Access (Ed25519-signed `.zip` export of SQLite + Digital Twin cast + Playbooks/EDLs with automatic API secret redaction, offline SHA-256/Ed25519 verifier, safe merge/replace restore, live Wi-Fi QR codes for Media Studio & Premiere Screening Rooms, and dedicated `docs/OPERATIONS_GUIDE.md`)
- **`v6.4.0`**: Sovereign Distribution Command, Signed Webhook Publisher & Live RTX Hardware/Vault Telemetry (5-Platform Drop Compiler + HMAC-SHA256/Ed25519 Signed Webhook & `.zip`, Live `nvidia-smi` RTX GPU/VRAM/Temp + CPU/RAM + ComfyUI/Ollama/Blender Telemetry, Live Premiere Client Sign-Off Rollup, and Protected Media Vault Explorer + Safe Temp Pruner)
- **`v6.3.0`**: 1-Click Full Launch Empire Autopilot (6-Stage Live SSE Orchestration: Auto-Stitched `1080p` Master Cut → 2× `9:16` Viral Shorts + `CHAPTERS.txt` → Multi-Language Auto-Dubbing + WebVTT → 3× `1280×720` High-CTR Thumbnails + 5 Scored Titles → `10/10` SHA-256 + Ed25519 Verified `/premiere/:slug` Portal → Unified `21`-File Launch Empire `.zip` + `LAUNCH_PLAYBOOK.md` in `33.7s` live)
- **`v6.2.0`**: Grouped 5-Workspace Studio Dock + Instant Tab Search across all 32 Studios + Sovereign Local Multi-Track NLE & Timeline Stitcher (`V1` Trim/Reorder/Crossfade/Dip-to-Black, `V2` Corner RTX Twin PiP, `A2` Sidechain-Ducked Music Bed, De-AI/Broadcast LUTs, `-14 LUFS`, `TIMELINE_EDL.json`, Master Kit `.zip` & 1-Click Cross-Studio Handoff)
- **`v6.1.0`**: Live Local RTX 5070 Character, Scene & Commercial Product Engine across `v5.7`–`v6.0` (real SDXL 2D sitcom cast hard-cuts, 4-shot UE5 trailer keyframes, luxury `4:5` product shoots + Fincher-lit hero commercials, 3-member `8mm` dark-room K-pop swap sheets) + HTTP `206 Partial Content` Byte-Range Video/Audio Streaming on `/api/media-files/*`
- **`v6.0.0`**: 5-Skill Modular Cartoon Show Bible & Voice-Timed Multi-Shot Episode Engine (5 Portable `SKILL.md` Files separating `STYLE` vs `FINISH`, Outfit-Only `@image1` Edit, Empty Location Plate + `2.0m` Doorway Scale Anchor, `ffprobe` Voice-Timed Hard Cuts, Mouthless Robot Lock, Broadcast `FINISH` Post-Processor & `3s` Tail Continuity `.zip`)
- **`v5.9.0`**: Music-First Game Trailer Architect & 8-Block Sequence Compiler (Soundtrack BPM Lock, 2-View `18%` Neutral Gray Prop/Vehicle Sheet, Location-Without-Reference Pure Text Trick, Video Character Elements + Phone-Speaker DSP, 8-Block Prompt, `480p` Draft → Shot Critique Patch → `1080p` De-AI Optical Depth/LUT Finalize)
- **`v5.8.0`**: Sovereign Cinematic Ad Studio, Label Authority & Ad Multiplier SKU Factory (Zero-Subject Lookbook Style Block + 3 Levers, `<=5s` `9:16` Scroll-Stopper vs Benefit Narrative, `4:5` Product Sheet + `@Image2` Label Authority + Shot-Scale Typography Guardrail, SHA-256 Deduplicated Exact-ms SKU Multiplier `.zip`)
- **`v5.7.0`**: Sovereign AI Music Video Director & BPM Beat-Grid Studio (Multi-Voice Song Blueprint, Suno v5.5 `Exclude Styles` Guard, Mandatory Vocal-Only Stem Isolation & `<=15s` Chunks, 6-Panel A-Pose & `8mm` Fisheye Swap Contact Sheet, BPM-Grid Beat-Synced Master at `-14 LUFS`)
- **`v5.6.0`**: Sovereign Avatar Clone Timeline Director & Dual-Anchor Outfit Lock (Dual-Anchor `@image_1 + @image_2`, 5 Clone Use-Case Formats, 4 Natural Gaze Choreography Presets, 8-Section Verbatim Timeline Prompt, `[pause 0.45s]` Natural Pause Injector, `<=13s` `.mp3` Audio Chunker, Dual-State RTX Twin Preview at `-14 LUFS`, GlyphSmith Ed25519 & Timeline Kit `.zip`)
- **`v5.5.0`**: AI Influencer Realism Lab, `24mm` Phone-Cam Optical FX & 4-Stage Sovereign Voice Consistency Lock (9-Question Realism Intake, Anti-AI Vocabulary Rewriter, 6 Skin Imperfection Anchors + 3-Layer Lived-In Room, RTX SDXL Candid Portrait + `24mm` Optical FX & 4-Stage Spectral Enhance + Ambience + `-14 LUFS` Voice Lock)
- **`v5.4.0`**: Sovereign CTR Thumbnail A/B Lab & Hook Title Simulator (`3× 1280×720` Thumbnails, 5 Scored Viral Titles, Live YouTube Desktop/Mobile Feed A/B Previewer & CTR Launch Pack `.zip`)
- **`v5.3.0`**: Split-Screen Reaction, Explainer & Tutorial Studio (`16:9` Dark Wireframe Stage, 3 Broadcast Layouts, Speech-Reactive Dual-State RTX Neural Twin & Bold All-Caps Kinetic Commentary)
- **`v5.2.0`**: 1-Click Faceless Channel Batch Factory & 7-Day Content Calendar Autopilot (Live SSE Episode Queue, Publishing Calendar, RFC-4180 `UPLOAD_SCHEDULE.csv` & Channel Drop `.zip`)
- **`v5.1.0`**: 8-Bit Retro Game Edutainment Studio & Last-Frame I2V Chaining Engine (4-Stage Fact-Grounded Wizard, Accuracy Guardrails, 2s Beat-Sheet Prompts, RTX SDXL Nearest-Neighbor 8-Bit Quantizer, `ffmpeg -sseof -0.1` Saved End-Frame Chaining, Pure-Node NES Chiptune WAV & `.zip` Kit)
- **`v5.0.0`**: 1-Click Viral Clip Extractor (`9:16` Blurred Pillars / Center-Crop), YouTube `CHAPTERS.txt` Splitter, Viral Drop Pack `.zip` & Extensive GitHub Documentation Suite
- **`v4.9.0`**: Neural Twin Multi-Language Lip-Sync Re-Timing (`Talking` + `Idle/Blink` + Gold Halo synced per language)
- **`v4.8.0`**: Multilingual Sovereign Premiere Screening Rooms (`/premiere/:slug` Language Switcher + WebVTT `CC ON/OFF`)
- **`v4.7.0`**: 1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio (7 languages, local Ollama + native `edge-tts`)
- **`v4.6.0`**: Speech-Reactive Dual-State RTX Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo), Switcher `CAM 2` Auto-Routing & Director PiP
- **`v4.5.0`**: Local RTX `Wan 2.2 TI2V 5B` Cached Neural Moving Digital Twin Corner PiP + Pure-RGBA `alphamerge`
- **`v4.4.0`**: Pixel-Locked Stylized Digital Twin, 16-Strip Continuous Jaw/Goatee Warp & Zero-Halo `despill=type=green`
- **`v4.3.0`**: OBS-Free Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio
- **`v4.2.0`**: Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley DAW
- **`v4.1.0`**: Sovereign Premiere Delivery Portals, Pure-Node `.zip` Release Kits, Offline SHA-256/Ed25519 Verification & Client Sign-Off
- **`v4.0.0`**: Sovereign Autonomous 6-Stage Film Director Agent with Live SSE Telemetry
- **`v3.7.0`–`v3.9.0`**: `Blender-by-Parts` × Interactive Three.js WebGL Showcase, Showrunner Style DNA & Green-Screen Twin VFX, 4-Angle Coverage, 7-Element B-Roll & 1-Click Social Multi-Export
- **`v3.0.0`–`v3.6.0`**: Real-Face Digital Twin Vault, Blender 5.3 Previz & 10-Block Director, Cast & World Bible, LAN QR Phone-Cam Gyro-to-Blender, NLE Cinema Sequencer & Dual Start→End RTX Sweep
- **`v1.0.0`–`v2.9.0`**: 4-Stage Logic Chain, 29-Agent Fleet, `@eyeoverthink/sva-gate` Ed25519 Receipts, Privacy Membrane, Skill Crystallizer, Pro Video Studio, `looseScrew`, Fraymus-Band & GlyphSmith

---

## Tests, Lint & Build

```bash
npm test         # Runs all 14 unit & HTTP E2E suites (v1.0.0 -> v7.0.0, 100% offline deterministic)
npm run lint     # ESLint (0 errors / 0 warnings)
npm run build    # Production Vite bundle -> dist/
```

---

## License

Licensed under the [Apache License 2.0](LICENSE). Built by **eyeoverthink** and verified by [`@eyeoverthink/sva-gate`](https://www.npmjs.com/package/@eyeoverthink/sva-gate).

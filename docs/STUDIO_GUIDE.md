# FRAYMUS Studio Operator's Guide (`v7.0.0`)

This guide walks through every production workflow inside **FRAYMUS Logic Agent (`v7.0.0`)** — covering all **39 sovereign Media & Design Studio workflows** organized inside the **Grouped 5-Workspace Studio Dock + Instant Tab Search**, spanning **Waves 1–4 (`v6.7`–`v7.0`: Think Loop/Model Pool/RAG/Merkle, Agency Factory/Leads/ECS, Creative Forge/Merch/STL/2-Bit, SVA v2.1 Security & Epistemic Judge)**, **Render Queue & Diagnostics (`v6.6`)**, **Backup, Restore & LAN Sync (`v6.5`)**, **Distribution & Hardware Ops (`v6.4`)**, **Launch Empire Autopilot (`v6.3`)**, **Multi-Track NLE (`v6.2`)**, **Live RTX 5070 Visual Engine (`v6.1`)**, 5-Skill Cartoon Show Bibles, Game Trailers, Ad Multiplier, AI Music Videos, Clone Timeline Direction, UGC Realism, Global Dubbing, Multilingual Premiere Screening Rooms, and Ed25519-verified Logic Chain execution.

---

## Table of Contents
1. [Global Navigation & Sovereign Pages](#1-global-navigation--sovereign-pages)
2. [Waves 1–4 Sovereign Expansion (`v6.7`–`v7.0`), Render Queue (`v6.6`), Backup/LAN (`v6.5`), Ops (`v6.4`), Launch Empire (`v6.3`) & NLE (`v6.2`)](#2-waves-14-sovereign-expansion-v67v70-render-queue-v66-backuplan-v65-ops-v64-launch-empire-v63--nle-v62)
3. [5-Skill Show Bible (`v6.0`), Trailer Architect (`v5.9`), Ad Multiplier (`v5.8`) & AI Music Video (`v5.7`)](#3-5-skill-show-bible-v60-trailer-architect-v59-ad-multiplier-v58--ai-music-video-v57)
3. [Clone Timeline Director (`v5.6`) & UGC Realism Lab + Voice Lock (`v5.5`)](#3-clone-timeline-director-v56--ugc-realism-lab--voice-lock-v55)
3. [CTR Thumbnail A/B Lab (`v5.4`), Split-Screen Reaction Studio (`v5.3`) & Channel Batch Autopilot (`v5.2`)](#3-ctr-thumbnail-ab-lab-v54-split-screen-reaction-studio-v53--channel-batch-autopilot-v52)
4. [8-Bit Retro Game Edutainment & Last-Frame Chain (`v5.1`)](#4-8-bit-retro-game-edutainment--last-frame-chain-v51)
5. [Viral Clips & Chapters (`v5.0`)](#5-viral-clips--chapters-v50)
6. [Global Dubbing & Neural Twin Lip-Sync (`v4.7`–`v4.9`)](#6-global-dubbing--neural-twin-lip-sync-v47v49)
7. [Multilingual Premiere Screening Rooms (`/premiere/:slug`, `v4.1`–`v4.8`)](#7-multilingual-premiere-screening-rooms-premiereslug-v41v48)
8. [Pro Video Studio & Speech-Reactive RTX Neural Twin (`v2.6`–`v4.6`)](#8-pro-video-studio--speech-reactive-rtx-neural-twin-v26v46)
9. [Live Virtual Broadcast Switcher (`v4.3`)](#9-live-virtual-broadcast-switcher-v43)
10. [Multi-Track Broadcast Audio Mastering & Foley DAW (`v4.2`)](#10-multi-track-broadcast-audio-mastering--foley-daw-v42)
11. [Autonomous 6-Stage Film Director Agent (`v4.0`–`v4.1`)](#11-autonomous-6-stage-film-director-agent-v40v41)
12. [Blender 5.3 Previz, Phone-Cam QR, World Bible, Cinema Sequencer & Three.js (`v3.2`–`v3.9`)](#12-blender-53-previz-phone-cam-qr-world-bible-cinema-sequencer--threejs-v32v39)
13. [Logic Chain, 29-Agent Fleet, `/approve` Queue & SVA-Gate (`v1.0`–`v2.5`)](#13-logic-chain-29-agent-fleet-approve-queue--sva-gate-v10v25)

---

## 1. Global Navigation & Sovereign Pages

| Route | Purpose |
| :--- | :--- |
| `/` | **Logic Chain**: 4-stage multi-model reasoning (`Architect → Algorithm → Critic → Integrator`), Privacy Membrane, JEV consensus & Ed25519 receipts |
| `/approve` | **Approve Queue**: 1-tap human-in-the-loop governance gate for Logic Chain votes, media renders, and Approve-to-Publish Premiere portals |
| `/media` | **Media & Design Studio**: All 39 sovereign local video, Waves 1–4 (`Think Loop/RAG/Merkle`, `Agency Factory/ECS`, `Merch/STL/2-Bit`, `SVA v2.1 Security`), Render Queue & Self-Diagnostics, Backup/LAN Sync, Distribution & Hardware Ops, Launch Empire Autopilot, NLE stitching, 3D, audio, avatar, music video, ad multiplier, trailer, show bible, dubbing, broadcast, and viral clipping tabs — organized by the **Grouped 5-Workspace Studio Dock** + **Instant Tab Search** |
| `/code` | **Code Forge**: Generate multi-file application packs directly from Logic Chain runs |
| `/engagements` | **Engagements**: Customer-owned handoff runbooks and auto-logged Premiere deliveries |
| `/skills` | **Skills**: Zero-LLM Leave-One-Out Skill Crystallizer and capability library |
| `/ledger` | **Ledger**: Append-only Never-Drop evidence and conflict-detection memory |
| `/fleet` | **Agent Fleet**: 29 seeded specialist slots (`24 Chandra` + `MD-01..MD-05`) with 1-click local Ollama multi-model auto-wiring |
| `/bus` | **Live Bus**: Real-time audit event stream (`chain.*`, `studio.*`, `webhook.*`) |
| `/stack` | **Chandra Stack**: Architecture, protocol manifests, and SVA-Gate diagnostics |
| `/settings` | **Engine & Keys**: Provider switching (`local`, `ollama`, `openai`, `anthropic`, `gemini`, `openrouter`, `custom`) and Privacy Membrane toggles |
| `/premiere/:slug` | **Standalone Client Screening Room**: Zero-login multilingual theater, Release Kit `.zip`, offline SHA-256/Ed25519 verification & Client Sign-Off |
| `/intake` | **Public Client Lead Intake Funnel (`v6.9`)**: Zero-login lead submission page (`?src=...`) with honeypot + per-IP rate limiting, Tier A/B/C scoring & 1-click promote to `/engagements` |
| `/phone-cam` | **Mobile Cinema Viewfinder**: Zero-install smartphone gyro + walk-pad controller linked via LAN QR code to Blender 5.3 |

---

## 2. Waves 1–4 Sovereign Expansion (`v6.7`–`v7.0`), Render Queue (`v6.6`), Backup/LAN (`v6.5`), Ops (`v6.4`), Launch Empire (`v6.3`) & NLE (`v6.2`)

- **Think Loop, Model Pool & RAG (`v7.0` — Wave 4)** (`/media` → `Think Loop, Model Pool & RAG (v7.0)`): Run regression-gated self-repair cycles (`compile → run → miss → rewrite → replay → commit`) with automatic rollback on regression, measure local Model-Pool latencies (`Deterministic Core` / `RTX ComfyUI` / `Ollama`), review Evidence-Citing Goals with explicit `"Done when:"` criteria, query the **Offline Cited Knowledge Base (8s circuit breaker)** across repo docs & notes, and audit the **Pinned-Key RFC 6962 Merkle Vault** root and inclusion proofs.

- **Agency Factory, Leads & ECS (`v6.9` — Wave 3)** (`/media` → `Agency Factory, Leads & ECS (v6.9)`): Capture leads via public `/intake`, classify into Tier A/B/C with tailored outreach drafts, 1-click promote leads into `/engagements`, export 100% client-owned standalone Node.js Agent Workspaces (`.zip` with tests + runbook + zero lock-in), and step the deterministic fixed-timestep ECS Mission Audit Board.

- **Creative Forge, Merch & 2-Bit (`v6.8` — Wave 2)** (`/media` → `Creative Forge, Merch & 2-Bit (v6.8)`): Build Pro Layer Thumbnails (`proof-stat-phones` with honest `EXAMPLE - REPLACE` guardrail), export physical fabrication assets (**Vinyl `.svg`**, **Mirrored HTV `.png`/`.svg`**, **4-Panel Warhol `.png`**, and watertight **3D-Printable Relief `.stl`**), and render **`2-Bit Game Boy`** or **Motion Comic Halftone** video packs with `ai_tools_log.txt`.

- **SVA v2.1 Security & Epistemic Judge (`v6.7` — Wave 1)** (`/media` → `SVA v2.1 Security & Epistemic Judge (v6.7)`): Test **Split-Token StreamSeal**, **Unicode Stego Scrubber**, **Spoken-PII Voice Shield**, and **L0 Static CVE Scanner**, run the **Calibrated Epistemic Judge (`<=82%` cap)**, launch the **14-Attack Adversarial Red-Team Lab (`14/14 Blocked`)**, inspect `/.well-known/agent-card.json`, and connect IDEs to `node server/sva-mcp.mjs`.

- **Render Queue & Diagnostics (`v6.6`)** (`/media` → `Render Queue & Diagnostics (v6.6)`): Run the 8-point Local Stack Self-Diagnostics audit (Node/SQLite, FFmpeg, `edge-tts`, NVIDIA RTX GPU, ComfyUI, Ollama, Blender 5.3, Ed25519 self-test), launch any of the 4 Guided 1-Click Starter Blueprints, or queue overnight priority jobs (`P1/P2/P3`) with Pause/Resume, Cancel, Retry, Live SSE worker telemetry, and optional HMAC-SHA256 completion webhooks.

- **Backup, Restore & LAN Sync (`v6.5`)** (`/media` → `Backup, Restore & LAN Sync (v6.5)`): Create Ed25519-signed Portable Studio Snapshot `.zip` backups (SQLite workspace + Digital Twin cast + Playbooks/EDLs with automatic API secret redaction), verify SHA-256 + Ed25519 integrity offline, run Safe Restore (Merge), and scan live Wi-Fi QR codes to open Media Studio or your latest Premiere Screening Room on any phone/tablet. See [`docs/OPERATIONS_GUIDE.md`](OPERATIONS_GUIDE.md) for full runbooks.

- **Distribution & Hardware Ops (`v6.4`)** (`/media` → `Distribution & Hardware Ops (v6.4)`):
  1. Monitor live local **NVIDIA RTX GPU** (`VRAM`, `°C`, `%` util), **Host System & SQLite**, **Local AI Engines** (`ComfyUI LIVE`, `Ollama`, `Blender 5.3`), and **Media Vault Storage** across the top telemetry ribbon, and click **`Prune Temp`** to safely reclaim orphaned temporary render files without touching any published Premiere or Launch Empire deliverables.
  2. Select any Launch Empire campaign, toggle target platforms (`YouTube 16:9`, `Shorts / TikTok / Reels`, `X / Twitter Thread`, `LinkedIn`, `Client Premiere Handoff`), optionally supply a self-hosted **n8n / Make / Discord / Slack** webhook URL, and click **`Compile 5-Platform Drop & Signed Bundle .zip`** to sign the payload (`HMAC-SHA256` + `Ed25519`), preview/copy per-platform copy, and download the 5-file Distribution Bundle `.zip`.
  3. Track live **Premiere Portals & Client Sign-Off** status and browse, filter, or manage files inside the **Sovereign Media Vault Explorer** (published assets carry a green protection lock).

- **1-Click Full Launch Empire Autopilot (`v6.3`)** (`/media` → `Launch Empire Autopilot (v6.3)`):
  1. Pick a Campaign Preset (`Sovereign RTX Multi-Studio Showcase Launch`, `Global Commercial & Brand Launch Drop`, or `Animated Series Global Premiere Pack`), confirm your Campaign Title, Channel, Client, Master Source (`Auto-Stitch Top RTX Renders` or `Existing Vault MP4`), Target Dub Languages (`ES/FR/JP/DE/BR/IT/IN`), and optional Digital Twin.
  2. Click **`Launch Full Sovereign Empire`** and watch the live **6-Stage SSE Progress Strip** execute Stage 1 (`Master NLE`), Stage 2 (`Viral 9:16 Shorts + CHAPTERS.txt`), Stage 3 (`Global Multi-Language Auto-Dubbing`), Stage 4 (`3× 1280×720 High-CTR Thumbnails + 5 Scored Titles`), Stage 5 (`Multilingual Premiere Portal + Offline SHA-256/Ed25519 Audit`), and Stage 6 (`Unified Launch Empire .zip + LAUNCH_PLAYBOOK.md`).
  3. Preview the `1080p` Master Cut, switch dubbed languages (`ES / FR / JP`), compare all 3 CTR Thumbnails, scrub both `9:16` Shorts, open the live `/premiere/:slug` Screening Room, or download the unified **Empire Kit `.zip`**.
- **Grouped 5-Workspace Studio Dock + Instant Tab Search (`v6.2`)** (`/media`): Use the top workspace pills (`All Studios (32)`, `Avatars & Clones`, `Shorts & Channels`, `Cinema, Trailers & Cartoons`, `Music, Ads & Audio`, `NLE, 3D & Broadcast`) or type into `Filter 32 studios...` to jump directly to any workflow without hunting across tabs.
- **Sovereign Multi-Track NLE & Timeline Stitcher (`v6.2`)** (`/media` → `Multi-Track NLE Stitcher (v6.2)`):
  1. Auto-seeds **V1** with your latest vault renders (or click `+` in the **Local Media Vault Bin** to append any `.mp4` from any studio).
  2. Reorder clips (`Up`/`Down`), trim exact `in_sec` / `out_sec` windows, and choose resolution (`1080p` / `720p`), transitions (`Hard Cut`, `Smooth Crossfade 0.5s`, `Dip-to-Black`), and Master Finish Grade (`Clean Broadcast`, `De-AI Cinema LUT`, `TV Broadcast Finish`).
  3. Optionally enable **V2 Corner RTX Neural Twin PiP** and **A2 Sidechain-Ducked Fraymus-Band Music Bed**, then render the `-14 LUFS` Master Cut + `TIMELINE_EDL.json` + GlyphSmith Ed25519-sealed **Master Kit `.zip`**.
  4. Scrub instantaneously via **HTTP `206 Partial Content`** byte-range streaming (`v6.1`), and trigger **1-Click Cross-Studio Handoff** directly into **Viral Clips (`v5.0`)**, **Global Dubbing (`v4.9`)**, or **CTR Thumbnail Lab (`v5.4`)**.

---

## 3. 5-Skill Show Bible (`v6.0`), Trailer Architect (`v5.9`), Ad Multiplier (`v5.8`) & AI Music Video (`v5.7`)

- **5-Skill Show Bible (`v6.0`)** (`/media` → `5-Skill Show Bible (v6.0)`): Pick a 2D cartoon bible preset, browse all 5 portable `SKILL.md` tabs (`/cartoon-master-style` separating `STYLE` vs `FINISH`, `/cartoon-character-sheet`, `/cartoon-location-plate`, `/cartoon-prop-sheet`, `/cartoon-animation-prompt`), edit the multi-speaker `SPEAKER: line` script and Outfit-Only turnaround wardrobe, and export a voice-timed Broadcast `FINISH` MP4 + `3s` Tail Continuity clip + Empty `2.0m` Doorway Plate + 5-Skill `.zip` pack.
- **Game Trailer Architect (`v5.9`)** (`/media` → `Game Trailer Architect (v5.9)`): Lock the **Music-First** soundtrack BPM & arc first, configure Hero Prop (`@image1`) and Location-Without-Reference text, run **Step 1 (480p Draft + 2-View 18% Gray Prop Sheet)**, apply surgical **Step 2 (Shot-Level Critique Patches)** without altering locked cast/props, and run **Step 3 (1080p De-AI Optical Depth + LUT Finalize & Master Kit `.zip`)**.
- **Ad Studio & Multiplier (`v5.8`)** (`/media` → `Ad Studio & Multiplier (v5.8)`): Choose a Zero-Subject Lookbook + Swappable Mood Levers, select Social Scroll-Stopper (`9:16`, `<=5s` interrupt) or Benefit Narrative (`16:9`), inspect the Shot-Scale Typography Guardrail, and produce a `4:5` Product Sheet (`@Image1`) + `@Image2` Front Label Authority PNGs + 3 SHA-256 deduplicated SKU variants trimmed to exact millisecond duration (`0ms` audio drift) + `.zip`.
- **AI Music Video Director (`v5.7`)** (`/media` → `AI Music Video Director (v5.7)`): Configure BPM, Suno `Exclude Styles` negative guard, and multi-voice `[Intro]/[Pre-Chorus]/[Chorus]/[Bridge]` lyrics, then produce an **Isolated Vocal-Only Stem** + `<=15s` lip-sync chunks + 6-Panel A-Pose & `8mm` Fisheye Swap Sheet + BPM-Grid beat-synced Master MP4 (`-14 LUFS`) + `.zip`.

---

## 3. Clone Timeline Director (`v5.6`) & UGC Realism Lab + Voice Lock (`v5.5`)

- **Clone Timeline Director (`v5.6`)** (`/media` → `Clone Timeline Director (v5.6)`):
  1. Select any Digital Twin from your vault and click **`Lock Outfit`** to bind a **Dual-Anchor (`@image_1` facial reference + `@image_2` full-body outfit lock)**.
  2. Pick one of **5 Clone Use-Case Formats** (`Studio Talking-Head`, `Tokyo Street Vlog`, `VFX Reel Hook`, `Brand Spec Ad`, `AI Podcast Host`) and one of **4 Natural Gaze Choreography Presets** (`Slow Look-Right + Self-Point`, `Handheld Vlog Glance`, `Executive Two-Beat Nod`, `Podcast Listener Reaction`).
  3. Enter your spoken script, keep **`Inject Natural Thinking Pauses ([pause 0.45s])`** enabled (and toggle **`I2V Reference Shortcut`** when omitting redundant environment/lighting lines), inspect the live **Compiled 8-Section Verbatim Timeline Prompt** (`FORMAT / SUBJECT / WARDROBE / ENVIRONMENT / STYLE ANCHOR / DELIVERY / LOGIC RULE / NEGATIVE PROMPT / ACTION`), and click **`Produce Clone Preview, <=13s Audio Chunks & Timeline Kit (v5.6)`**.
  4. Download the individual **`<=13s` `.mp3` Audio Reference Chunks** (strictly capped under 13s for Kling/Seedance/Wan lip-sync), preview the **Speech-Reactive Dual-State RTX Twin Clone Preview (`-14 LUFS`)**, or export the GlyphSmith Ed25519-sealed **Timeline Kit `.zip`**.
- **UGC Realism & Voice Lock (`v5.5`)** (`/media` → `UGC Realism & Voice Lock (v5.5)`):
  1. Complete the **9-Question Realism Intake** (persona, ethnicity, age, hair, outfit, candid pose, room setting, camera framing, mood) — FRAYMUS automatically runs the **Anti-AI Vocabulary Rewriter** (`"freckles"` → `"subtle melanin clustering with irregular sizing and organic depth"`) and locks **6 Skin Imperfection Anchors + 3-Layer Lived-In Room + Anti-Plastic Negative Prompt**.
  2. Generate the candid smartphone-selfie anchor on local **RTX SDXL** and compare **Raw vs `24mm` Phone-Cam Optical FX** (barrel distortion, vignette, indoor sensor grain) side-by-side, or export the **UGC Persona Pack `.zip`**.
  3. Use the **4-Stage Sovereign Voice Consistency Lock** panel to run Spectral Speech Enhance (`75–90%` wet/dry) + Locked Voice Identity + Procedural Room/Café/Car/Street Ambience Re-Injection + `-14 LUFS` MP4 re-mux.

---

## 3. CTR Thumbnail A/B Lab (`v5.4`), Split-Screen Reaction Studio (`v5.3`) & Channel Batch Autopilot (`v5.2`)

- **CTR Thumbnail A/B Lab (`v5.4`)** (`/media` → `CTR Thumbnail A/B Lab (v5.4)`): Enter a video topic, choose a vault MP4 hero frame and Digital Twin reaction cutout, and click **`Generate 3 Thumbnail Variants + 5 Scored Titles (v5.4)`**. Live-test any of the 3 `1280×720` thumbnails (`Curiosity Gold`, `Cyan/Crimson Split`, `Arcade Neon Pop`) against any of the 5 scored viral titles inside the **YouTube Desktop & Mobile Home Feed A/B Simulator**, then copy winning metadata or download the Ed25519-sealed **CTR Launch Pack `.zip`**.
- **Split-Screen Reaction Studio (`v5.3`)** (`/media` → `Split-Screen Reaction (v5.3)`): Pair any `9:16` Short or 8-Bit Explainer with your **Speech-Reactive Dual-State RTX Neural Twin** on a `1280×720` dark geometric wireframe stage (`Obsidian Cyber Grid`, `Emerald Tech`, `Tungsten Gold`) across 3 layouts (`Tutorial Wireframe`, `50/50 Duet`, `Center Spotlight`) with bold all-caps kinetic commentary captions at `-14 LUFS`.
- **Channel Batch Autopilot (`v5.2`)** (`/media` → `Channel Batch Autopilot (v5.2)`): Select 1 to 7 fact-grounded 8-bit episodes, pick a cadence (`3-Day Sprint`, `5-Day Workweek`, `7-Day Full Drop`), optionally enable bonus multi-language auto-dubbing (`ES/FR/JP`), and batch-produce an entire week's channel drop with live SSE progress, **`UPLOAD_SCHEDULE.csv`**, and one **Channel Drop `.zip`**.

---

## 3. 8-Bit Retro Game Edutainment & Last-Frame Chain (`v5.1`)

Located at **`/media` → `8-Bit Retro Explainer (v5.1)`**.

1. **Step 1 — Pick a Fact-Grounded Mystery (10 Curated or Ollama Custom Niche)**: Choose any everyday-science/tech mystery (e.g. `#8 Supermarket Barcode Scanners`, `#1 Octopus Camouflage`, `#10 Subsea Fiber-Optic Cables`) — or enter any custom niche to generate fresh ideas with local Ollama. Each card includes verified facts, cited sources, and an explicit **Accuracy Guardrail** against misconceptions.
2. **Step 2 — Parameter Lock**: Select duration (`10s → 1 scene`, `20s → 2 chained scenes`, `30s → 3 chained scenes`), dimensions (`9:16 Shorts/Reels` or `16:9 YouTube`), and one of 4 retro palettes (`NES 8-Bit Arcade`, `SNES 16-Bit Science Lab`, `Handheld Emerald CRT`, `Cyber-Pixel Synthwave`).
3. **Step 3 — Production Plan & 2-Second Beat Sheets**: Automatically compiles the 4-beat viral micro-story arc (`Mystery Hook → Mechanism/Scan → Digital Translation → Retro CRT Reveal`), Modular 6-Block Anchor Image Prompt, and time-sliced 2-second Scene Video Prompts (`0-2s`..`8-10s`) with a Consistency Lock clause.
4. **Step 4 — Produce via Last-Frame Extraction & Chaining**: Generates the RTX SDXL 8-bit nearest-neighbor Anchor Keyframe, animates Scene 1, extracts the exact final decoded frame via **`ffmpeg -sseof -0.1`**, feeds that saved end-frame directly into Scene 2..N, mixes a procedural pure-Node **NES Square-Wave Chiptune WAV** sidechain-ducked under `edge-tts` narration at `-14 LUFS`, burns the Retro Game HUD & CRT Reveal, and exports a 1-click GlyphSmith Ed25519-sealed **8-Bit Production Kit `.zip`**.

---

## 3. Viral Clips & Chapters (`v5.0`)

Located at **`/media` → `Viral Clips & Chapters (v5.0)`**.

1. **Select a Source Master Video**: Choose any mastered MP4 from your local Media Vault (`data/media/`).
2. **Provide Transcript / Script Context**: Local **Ollama** (`llama3.1:8b` / `hermes3:8b` / `qwen3:8b`, or deterministic offline retention scorer if Ollama is stopped) scores and slices the top 2–3 highest-retention viral hooks (`80–99/100`).
3. **Choose 9:16 Reframe Mode**:
   - **Cinema-Safe Blurred Pillars (`9:16`)**: Keeps 100% of widescreen cinema framing and corner Digital Twin PiPs visible inside a Gaussian-blurred vertical backdrop.
   - **Smart Center-Crop (`9:16`)**: Full-bleed edge-to-edge vertical framing for TikTok, Reels, and YouTube Shorts.
4. **Toggle Hook Banner & Captions**: Burns a high-contrast top Hook Banner + kinetic bottom captions into `720×1280 @ 30fps` and normalizes audio to `-14 LUFS` EBU R128.
5. **Export**: Click **`Extract Viral 9:16 Drop Pack & Chapters (v5.0)`** to preview every vertical clip, copy YouTube-ready **`CHAPTERS.txt`**, and download the Ed25519-sealed **Viral Drop Pack `.zip`**.

---

## 3. Global Dubbing & Neural Twin Lip-Sync (`v4.7`–`v4.9`)

Located at **`/media` → `Global Dubbing & Twin Lip-Sync (v4.9)`**.

1. **Choose Source Video & English Script**: Pick any vault MP4 and enter your narration script.
2. **Toggle Target Languages (Up to 7)**:
   - `ES` Spanish (`AlvaroNeural` / `DaliaNeural`)
   - `FR` French (`HenriNeural` / `DeniseNeural`)
   - `JP` Japanese (`KeitaNeural` / `NanamiNeural`, `Yu Gothic UI` CJK font)
   - `DE` German (`ConradNeural` / `KatjaNeural`)
   - `BR` Portuguese BR (`AntonioNeural` / `FranciscaNeural`)
   - `IT` Italian (`DiegoNeural` / `ElsaNeural`)
   - `IN` Hindi (`MadhurNeural` / `SwaraNeural`, `Nirmala UI` Devanagari font)
3. **Enable Speech-Reactive Neural Twin Lip-Sync Re-Timing (`v4.9`)**:
   - Check **`Re-Time Speech-Reactive RTX Neural Twin PiP per Language (v4.9)`** and choose your cached `⚡⚡ Dual RTX` Digital Twin + corner (`Bottom-Right` / `Bottom-Left`).
   - For each language, FRAYMUS compiles that language's exact `edge-tts` WordBoundary timings into FFmpeg `between(t,s,e)` speech spans — switching your twin between **Active Talking + Gold Speaking Halo** and **Calm Idle/Blink + Cyan Ring** in sync with the localized voice!
4. **Master & Ship**: Generates localized `.mp4` masters (`-14 LUFS` with sidechain-ducked music bed), `.srt` closed captions, `.mp3` voiceover stems, `TRANSLATED_SCRIPTS.md`, `GLOBAL_DUB_MANIFEST.json`, GlyphSmith Ed25519 seal, and a 1-click **Global Release `.zip`**.
5. **1-Click Multilingual Premiere (`v4.8`)**: Click **`Publish Multilingual Premiere (v4.8)`** in the Global Release Theater to immediately deploy `/premiere/:slug` with an in-player language switcher and WebVTT captions.

---

## 4. Multilingual Premiere Screening Rooms (`/premiere/:slug`, `v4.1`–`v4.8`)

Zero-login, self-contained screening rooms designed for client review and global launch distribution:
- **In-Player Language Switcher**: Switch between `ES`, `FR`, `JP`, `DE`, `BR`, `IT`, `IN`, and `Original Master` while preserving playback timestamp (`currentTime`).
- **Live Closed Captions (`CC ON · WebVTT`)**: Auto-converts `.srt` → `.vtt` and binds native HTML5 `<track kind="subtitles">` with a 1-click CC toggle and localized transcript panel.
- **Offline Cryptographic Verification (`Verify Now`)**: Re-hashes every deliverable file on disk (`SHA-256`) and verifies the canonical Ed25519 signature + GlyphSmith emoji provenance stamp offline.
- **Client Sign-Off**: Clients submit `Approved for Public Launch` or `Request Revision Notes`, updating the studio vault and emitting a `studio.premiere.client_signoff` Live Bus event.

---

## 5. Pro Video Studio & Speech-Reactive RTX Neural Twin (`v2.6`–`v4.6`)

Located at **`/media` → `Pro Video Studio`** and **`LooseScrew · Band · GlyphSmith`**.

- **Digital Twin Vault**: Upload or stylize a portrait, calibrate pixel-locked mouth/eye landmarks, or click **`Generate Dual-State RTX Loops`** to generate & cache both **Talking** and **Idle/Blink** 6-second seamless boomerang loops on local RTX ComfyUI (`wan2.2_ti2v_5B_fp16`).
- **Speech-Reactive Corner PiP (`v4.6`)**: Assemble any Pro Video Studio storyboard with `Avatar PiP = Bottom-Right / Bottom-Left` and `Motion = Speech-Reactive Dual-State RTX`. Pure-RGBA 1-frame `alphamerge` guarantees zero green fringe or jagged borders.
- **5 Cinema Look Presets + 8 Transitions + 8 Camera Motions**: Per-shot prompt editing, custom image uploads, per-shot Wan 2.2 motion toggles, ACE-Step 1.5 or Fraymus-Band stereo score, and `-14 LUFS` sidechain mastering.

---

## 6. Live Virtual Broadcast Switcher (`v4.3`)

Located at **`/media` → `Live Virtual Switcher (v4.3)`**.
- OBS-free local TV Control Room with Dual **`PVW` (Green Tally)** and **`PGM` (Red ON AIR)** monitors.
- 4-Camera Multiview Tally Deck (`CAM 2` auto-routes to your cached RTX Neural Twin loop!).
- 5 Broadcast Layouts: `Full Program`, `Host PiP`, `50/50 Split`, `2×2 Quad Multiview`, `Keynote OTS Box`.
- FFmpeg-burned **`LIVE STUDIO` bug**, Network Watermark, Lower-Third Chyron, scrolling bottom ticker, `-14 LUFS` EBU R128 MP4 recording, and downloadable Switching EDL JSON.

---

## 7. Multi-Track Broadcast Audio Mastering & Foley DAW (`v4.2`)

Located at **`/media` → `Audio Mastering & Foley (v4.2)`**.
- **CH 1 Dialogue/VO**: `edge-tts-neural` + 85Hz HPF + 3.2kHz presence EQ + broadcast compression.
- **CH 2 Music Bed**: Fraymus-Band / ACE-Step 1.5 / Vault audio ducked automatically by CH 1 via deadlock-free FFmpeg `sidechaincompress` (`Light -4 dB` / `Broadcast -9 dB` / `Cinema -14 dB`).
- **CH 3 Procedural Foley SFX**: 5 deterministic 44.1kHz stereo synthesis presets (`Turbofan Jet Spool`, `Cinema Riser & Boom`, `Studio Room Tone`, `Kinetic Whoosh`, `Neo-Noir Rain`).
- **4-Lane Real PCM SVG Waveforms**, EBU R128 loudness profiles (`-14 / -16 / -23 / -10 LUFS`), and 1-click MP4 video re-mux.

---

## 8. Autonomous 6-Stage Film Director Agent (`v4.0`–`v4.1`)

Located at **`/media` → `Autonomous Director & Premiere (v4.1)`**.
- Enter one brief and pick a pipeline: **3D Hardware Launch Commercial**, **Cast-Locked Cinema Short Film**, or **Multi-Character Cartoon Episode** (with optional **Neural Twin PiP**).
- Streams live SSE progress across 6 stages: Brief Lock → Zero-LLM Arithmetic Audit / Style DNA → Headless Blender 5.3 / RTX GPU → Master MP4 (`-14 LUFS`) → `16:9` / `9:16` / `1:1` Social Multi-Export Pack + Thumbnail → Ed25519 Premiere Dossier & `/approve` Gate.

---

## 9. Blender 5.3 Previz, Phone-Cam QR, World Bible, Cinema Sequencer & Three.js (`v3.2`–`v3.9`)

- **Blender 3D Previz & 10-Block (`v3.2` + `v3.4`)**: Headless Blender 5.3 scene blocking, 7 cinema camera rigs, Dan Kieft 10-Block prompt compiler, and **LAN QR-Code Phone-Cam Gyro-to-Blender** with 1-click downloadable Blender 5.3 live add-on `.py`.
- **Cast & World Bible (`v3.3`)**: 3-Panel `18% Neutral Gray` Character Turnaround Sheets (`1524×768`) + 4-Panel `16:9` Location Reference Sheets (`1536×864`).
- **Cinema Sequencer (`v3.5`–`v3.6`)**: Multi-shot NLE timeline, **Start→End Dual-Anchor RTX Sweep**, `480p Draft`, Beat-Sync Cuts, 5 Anti-AI Broadcast Finish filters, `2.39:1` Cinemascope master + offline Ed25519 verification.
- **3D Parts → Three.js (`v3.7` + `v3.9`)**: 4-View Ortho Sheet → `parts.json` → `<2ms` Arithmetic Inspector → Headless Blender 5.3 multi-section `.glb`/`.blend` → Blind Judge → Interactive Three.js WebGL viewer (`Metal` / `By Section` / `Blueprint` / `By Part` + `Explode` / `Throttle` + Standalone HTML export + Blender Cinema Filming).
- **Showrunner & VFX (`v3.8`)**: Source-free Master Style DNA Bibles, Multi-Voice `SPEAKER: line` episodes with 3s Tail Continuity, and `#00FF00` Green-Screen Digital Twin compositing over any moving MP4.
- **Coverage · B-Roll · Social (`v3.9`)**: 4-Angle Camera Coverage Sheets, 7-Element UGC Product B-Roll, and 1-click multi-aspect Social Export Packs.

---

## 10. Logic Chain, 29-Agent Fleet, `/approve` Queue & SVA-Gate (`v1.0`–`v2.5`)

- **4-Stage Logic Chain**: Runs `Architect → Algorithm → Critic → Integrator` with proactive memory/conflict recall from SQLite.
- **JEV Consensus & `/approve`**: Isolated reviewer voting with explicit veto rules and 1-tap human approval gates.
- **Skill Crystallizer**: Induces deterministic zero-LLM routing skills validated by Leave-One-Out cross-validation.
- **Privacy Membrane & Ed25519 Receipts**: Screens PII/secrets before provider calls and signs every run with `@eyeoverthink/sva-gate` (`SVA-ER/1`).

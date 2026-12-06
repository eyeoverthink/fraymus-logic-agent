# FRAYMUS Frontend Studio (`src/`)

React 19 + Vite 6 + TanStack Router + Tailwind CSS studio interface for **FRAYMUS Logic Agent (`v7.0.0`)**.

---

## Core Structure

| Path | Description |
| :--- | :--- |
| `src/lib/api.js` | Typed HTTP client wrapping every `/api/*` endpoint (`v1.0.0` → `v7.0.0`) |
| `src/lib/fleetSeeds.js` | 29 seeded specialist agents (`24 Chandra` + `MD-01..MD-05`) and starter workflows |
| `src/lib/skills.js` | Domain skill catalogs (`media`, `software`, `research`, `operations`, `governance`) |
| `src/lib/avatarRig.js` | 60FPS real-time Canvas Digital Twin renderer (pixel-locked crop projection + 16-strip continuous jaw/goatee mesh warp) |
| `src/components/AppShell.jsx` | Persistent Studio sidebar (`Standalone v7.0`), responsive mobile drawer, and live engine status header |

## Application Routes (`src/routes/`)

| Route File | Page |
| :--- | :--- |
| `src/routes/index.jsx` | 4-Stage Logic Chain Studio + SVA-Gate Receipt Viewer |
| `src/routes/approve.jsx` | 1-Tap `/approve` Governance Queue with video playback & Approve-to-Publish |
| `src/routes/media.jsx` | **Media & Design Studio** hosting all **39 flagship creative, security, agency & intelligence tabs** organized via the **Grouped 5-Workspace Studio Dock + Instant Tab Search** |
| `src/routes/code.jsx` | Code Forge multi-file generator |
| `src/routes/engagements.jsx` | Customer Engagements, Promoted Discovery Leads & Premiere Delivery Runbooks |
| `src/routes/skills.jsx` | Zero-LLM Skill Crystallizer & Library |
| `src/routes/ledger.jsx` | Never-Drop Evidence & Conflict Ledger |
| `src/routes/fleet.jsx` | 29-Agent Fleet Manager & 1-Click Local Ollama Auto-Wiring |
| `src/routes/bus.jsx` | Real-Time Live Event Bus (`chain.*`, `studio.*`, `webhook.*`) |
| `src/routes/stack.jsx` | Chandra Architecture Stack Inspector |
| `src/routes/settings.jsx` | Engine Providers, API Keys & Privacy Membrane Controls |

## Media Studio Panels (`src/components/media/`)

| Component | Studio Tab |
| :--- | :--- |
| `ApexCockpitPanel.jsx` · `CommandWheel.jsx` · `MissionDrawer.jsx` | **Apex Cockpit · Full Coverage (`v8.0`–`v8.2`)** — Obsidian/Pearl Paint Switcher, 5-Bay Garage Selector (41 Studios), `Ctrl+K` Smart Steering Wheel + 4-Step First-Drive Tour, Slide-Over Global Mission & Queue Drawer, Live RTX Telemetry HUD, 6-Gear Transmission Strip, Auto-Drive Co-Pilot, 6-Point Emissions Certificate, Owner Passport, Backup Insurance & Roadside Doctor |
| `CreatorVaultImporterPanel.jsx` | **Creator Vault & Global Launch (`v7.2`)** — Pre-loaded `@eyeoverthink4709` 10-video catalog + custom YouTube URL importer (`yt-dlp`), 1-click **Promote → Digital Twin**, `.vtt`/`.srt` phrase extractor, 4-Studio Real-Content Benchmark & Live Multilingual `/premiere/:slug` Launch Deck |
| `IntelligenceLoopPanel.jsx` | **Think Loop, Model Pool & RAG (`v7.0` — Wave 4)** — Regression-Gated Think & Self-Repair Loop, Measured Model-Pool Latency Router, Evidence-Citing Goal Engine, Offline Cited Knowledge Base (8s circuit breaker) & Pinned-Key RFC 6962 Merkle Vault |
| `AgencyFactoryHubPanel.jsx` | **Agency Factory, Leads & ECS (`v6.9` — Wave 3)** — Client Discovery Copilot, Public `/intake` Funnel & Tier A/B/C Lead Promoter, Owned Standalone Node.js Agent `.zip` Factory & Deterministic ECS Mission Audit Board |
| `CreativeForgeExpansionPanel.jsx` | **Creative Forge, Merch & 2-Bit (`v6.8` — Wave 2)** — Pro Layer Thumbnail Forge (`EXAMPLE - REPLACE` guardrail), Physical Merch & Stencil Studio (Vinyl `.svg`, Mirrored HTV, 4-Panel Warhol, 3D Relief `.stl`) & `2-Bit Game Boy` / Motion Comic Video Recipes |
| `SvaSecurityHubPanel.jsx` | **SVA v2.1 Security & Epistemic Judge (`v6.7` — Wave 1)** — Split-Token StreamSeal, Unicode Stego, Spoken-PII Voice Shield, L0 CVE Scanner, Calibrated Epistemic Judge (`<=82%` cap), 14-Attack Adversarial Lab, Open Agentic Web Card & Stdio MCP |
| `RenderQueueDiagnosticsPanel.jsx` | **Render Queue & Diagnostics (`v6.6`)** — 8-Point Local Stack Readiness Audit, 4 Guided 1-Click Starters & GPU-Safe Serial Priority Overnight Background Render Queue with Live SSE + Completion Webhooks |
| `BackupSyncPanel.jsx` | **Backup, Restore & LAN Sync (`v6.5`)** — Ed25519-Signed Portable Snapshot `.zip` Builder (Secret Auto-Redaction), Offline Verification Certificate, Safe Restore & Dual LAN Wi-Fi QR Codes |
| `DistributionCommandPanel.jsx` | **Distribution & Hardware Ops (`v6.4`)** — Live RTX GPU/System/Engine Telemetry Ribbon, 5-Platform Signed Webhook & `.zip` Publisher, Premiere Client Sign-Off Rollup & Protected Media Vault Explorer/Pruner |
| `LaunchEmpirePanel.jsx` | **Launch Empire Autopilot (`v6.3`)** — 1-Click 6-Stage SSE Command Deck (`1080p` Master + `9:16` Viral Shorts + Global Dubs + `3×` CTR Thumbnails + Verified `/premiere/:slug` + Unified Empire `.zip` + `LAUNCH_PLAYBOOK.md`) |
| `NleTimelineStitcherPanel.jsx` | **Multi-Track NLE Stitcher (`v6.2`)** — `V1` Clip Trim/Reorder (`Hard Cut`/`Crossfade`/`Dip-to-Black`), `V2` Corner RTX Twin PiP, `A2` Sidechain Music, De-AI/Broadcast LUTs, HTTP `206` Theater, `TIMELINE_EDL.json` `.zip` & 1-Click Cross-Studio Handoff |
| `CartoonSkillBiblePanel.jsx` | **5-Skill Show Bible (`v6.0`–`v6.1`)** — 5 Portable `SKILL.md` Files (`STYLE` vs `FINISH`), Live RTX `sd_xl_base_1.0` Sitcom Cast Hard-Cuts, Outfit-Only `@image1` Lock, Empty `2.0m` Plate, `ffprobe` Voice-Timed Hard Cuts & `3s` Tail `.zip` |
| `TrailerArchitectPanel.jsx` | **Game Trailer Architect (`v5.9`)** — Music-First Arc Lock, 2-View `18%` Gray Prop Sheet, 8-Block Prompt, `480p` Draft → Shot Critique Patch → `1080p` De-AI LUT Finalize `.zip` |
| `AdMultiplierPanel.jsx` | **Ad Studio & Multiplier (`v5.8`)** — Zero-Subject Style Block + Levers, `4:5` Sheet + `@Image2` Label Authority, Typography Guardrail & Exact-ms 3-SKU Multiplier `.zip` |
| `MusicVideoDirectorPanel.jsx` | **AI Music Video Director (`v5.7`)** — Multi-Voice Blueprint, Suno `Exclude Styles`, Isolated Vocal Stem + `<=15s` Chunks, 8mm Fisheye Swap & BPM-Grid Beat-Synced Master `.zip` |
| `AvatarCloneDirectorPanel.jsx` | **Clone Timeline Director (`v5.6`)** — Dual-Anchor Outfit Lock (`@image_1 + @image_2`), 5 Clone Use Cases, 4 Gaze Presets, 8-Section Verbatim Timeline Prompt, `<=13s` `.mp3` Audio Chunker, Dual-State RTX Twin Preview & `.zip` |
| `InfluencerRealismPanel.jsx` | **UGC Realism & Voice Lock (`v5.5`)** — 9-Question Realism Intake, Anti-AI Rewriter, RTX SDXL Raw vs `24mm` Phone-Cam Optical FX & 4-Stage Sovereign Voice Consistency Lock |
| `ThumbnailCtrLabPanel.jsx` | **CTR Thumbnail A/B Lab (`v5.4`)** — 3× `1280×720` High-CTR Thumbnails, 5 Scored Titles, live Desktop/Mobile YouTube Feed A/B Previewer & `.zip` |
| `SplitScreenReactionPanel.jsx` | **Split-Screen Reaction (`v5.3`)** — `16:9` Dark Wireframe Stage + Speech-Reactive Dual-State RTX Twin + Kinetic Commentary |
| `ChannelBatchPanel.jsx` | **Channel Batch Autopilot (`v5.2`)** — Multi-episode SSE batch queue, Publishing Calendar, `UPLOAD_SCHEDULE.csv` & Channel Drop `.zip` |
| `PixelExplainerPanel.jsx` | **8-Bit Retro Explainer (`v5.1`)** — 10-Idea Fact-Grounded Matrix, 2s Beat Sheets, RTX Nearest-Neighbor 8-Bit Anchor, live `Anchor → Clip 1 → Saved End-Frame → Clip 2` chain strip & NES Chiptune |
| `ViralClipExtractorPanel.jsx` | **Viral Clips & Chapters (`v5.0`)** — Ollama hook scorer, `9:16` Blurred Pillars / Center-Crop preview theater, `CHAPTERS.txt` & `.zip` Drop Pack |
| `GlobalDubbingPanel.jsx` | **Global Dubbing & Twin Lip-Sync (`v4.9`)** — 7-language Ollama + native `edge-tts` theater, per-language Dual-State RTX Neural Twin re-timing & 1-click Multilingual Premiere Publish (`v4.8`) |
| `VirtualSwitcherPanel.jsx` | **Live Virtual Switcher (`v4.3`)** — Dual `PVW`/`PGM`, 4-cam tally (`CAM 2` neural twin auto-route), 5 layouts, live chyrons & EDL |
| `AudioMasteringPanel.jsx` | **Audio Mastering & Foley (`v4.2`)** — 3-track sidechain-ducked DAW, 5 procedural Foley presets & 4-lane real PCM SVG waveforms |
| `AutonomousFilmAgentPanel.jsx` | **Autonomous Director & Premiere (`v4.1`)** — 1-brief 6-stage SSE pipeline + Premiere Portals Vault |
| `ProVideoStudio.jsx` | **Pro Video Studio (`v2.6`–`v4.6`)** — Shot-by-shot storyboard, RTX SDXL/Animagine/Wan 2.2, Speech-Reactive Dual-State RTX Neural Twin PiP & `-14 LUFS` master |
| `BroadcastBandGlyphPanel.jsx` | **LooseScrew · Band · GlyphSmith** — Digital Twin Vault (`⚡⚡ Dual RTX` loop generator), 60FPS deck, Fraymus-Band groove & GlyphSmith stego |
| `BlenderPrevizPanel.jsx` | **Blender 3D Previz & 10-Block** — Headless Blender 5.3 previz, Phone-Cam QR radar & 10-Block Director |
| `WorldBiblePanel.jsx` | **Cast & World Bible** — 3-Panel `18% Gray` Character Sheets & 4-Panel `16:9` Location Sheets |
| `CinemaSequencerPanel.jsx` | **Cinema Sequencer** — Director's NLE timeline, Dual Start→End RTX Sweep & Ed25519 Cinema Seal |
| `BlenderByPartsPanel.jsx` | **3D Parts → Three.js** — Ortho sheets, `<2ms` math audit, Blender 5.3 `.glb` & Interactive Three.js WebGL Viewer |
| `ShowrunnerStudioPanel.jsx` | **Showrunner & VFX** — Master Style DNA, multi-voice episodes & `#00FF00` green-screen twin compositing |
| `SocialCoveragePanel.jsx` | **Coverage · B-Roll · Social** — 4-Angle Coverage Sheets, 7-Element B-Roll & 1-click Social Multi-Export |
| `ForgeArenaAndDnaPanel.jsx` / `HypitReaShapedPanel.jsx` | **FORGE Arena & DNA** / **Hypit · Shaped · REA** — Pitch Arena, Creator DNA, video deconstructor, `<shaped-player>` & PhotoCraft |

See [`docs/STUDIO_GUIDE.md`](../docs/STUDIO_GUIDE.md) for full operator workflows.

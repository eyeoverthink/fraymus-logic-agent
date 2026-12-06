# FRAYMUS Frontend Studio (`src/`)

React 19 + Vite 6 + TanStack Router + Tailwind CSS studio interface for **FRAYMUS Logic Agent (`v5.6.0`)**.

---

## Core Structure

| Path | Description |
| :--- | :--- |
| `src/lib/api.js` | Typed HTTP client wrapping every `/api/*` endpoint (`v1.0.0` → `v5.6.0`) |
| `src/lib/fleetSeeds.js` | 29 seeded specialist agents (`24 Chandra` + `MD-01..MD-05`) and starter workflows |
| `src/lib/skills.js` | Domain skill catalogs (`media`, `software`, `research`, `operations`, `governance`) |
| `src/lib/avatarRig.js` | 60FPS real-time Canvas Digital Twin renderer (pixel-locked crop projection + 16-strip continuous jaw/goatee mesh warp) |
| `src/components/AppShell.jsx` | Persistent Studio sidebar (`Standalone v5.6`), responsive mobile drawer, and live engine status header |

## Application Routes (`src/routes/`)

| Route File | Page |
| :--- | :--- |
| `src/routes/index.jsx` | 4-Stage Logic Chain Studio + SVA-Gate Receipt Viewer |
| `src/routes/approve.jsx` | 1-Tap `/approve` Governance Queue with video playback & Approve-to-Publish |
| `src/routes/media.jsx` | **Media & Design Studio** hosting all 26 flagship creative tabs |
| `src/routes/code.jsx` | Code Forge multi-file generator |
| `src/routes/engagements.jsx` | Customer Engagements & Premiere Delivery Runbooks |
| `src/routes/skills.jsx` | Zero-LLM Skill Crystallizer & Library |
| `src/routes/ledger.jsx` | Never-Drop Evidence & Conflict Ledger |
| `src/routes/fleet.jsx` | 29-Agent Fleet Manager & 1-Click Local Ollama Auto-Wiring |
| `src/routes/bus.jsx` | Real-Time Live Event Bus (`chain.*`, `studio.*`, `webhook.*`) |
| `src/routes/stack.jsx` | Chandra Architecture Stack Inspector |
| `src/routes/settings.jsx` | Engine Providers, API Keys & Privacy Membrane Controls |

## Media Studio Panels (`src/components/media/`)

| Component | Studio Tab |
| :--- | :--- |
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

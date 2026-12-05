# FRAYMUS Logic Agent (`v4.9.0`)

[![Release: v4.9.0](https://img.shields.io/badge/release-v4.9.0-f59e0b.svg)](https://github.com/eyeoverthink/fraymus-logic-agent/releases)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Node.js: >=22.5](https://img.shields.io/badge/node-%3E%3D22.5-brightgreen.svg)](https://nodejs.org)
[![Verified by @eyeoverthink/sva-gate](https://img.shields.io/badge/SVA--Gate-@eyeoverthink%2Fsva--gate-6366f1.svg)](https://www.npmjs.com/package/@eyeoverthink/sva-gate)
[![Local Stack: Blender 5.3 + RTX ComfyUI + Ollama](https://img.shields.io/badge/local%20stack-Blender%205.3%20%C2%B7%20RTX%20ComfyUI%20%C2%B7%20Ollama-10b981.svg)](#architecture)

**A 100% sovereign local AI filmmaking, digital-twin avatar, and cryptographic multi-agent engineering workstation.**  
Zero cloud lock-in. Zero monthly video subscriptions. Zero proprietary backend SDKs. Everything runs locally on **Node.js 22.5+ (`node:sqlite`)**, **Blender 5.3**, **local RTX ComfyUI (`SDXL` · `Animagine XL 4.0` · `Wan 2.2 TI2V 5B` · `ACE-Step 1.5`)**, **local Ollama**, and **FFmpeg** — with optional routing across OpenAI, Anthropic, Google Gemini, OpenRouter, or MCP bridges.

---

## What Makes FRAYMUS `v4.9.0` Different

| Capability | What It Does Locally (`$0.00/sec`) |
| :--- | :--- |
| **Neural Twin Multi-Language Lip-Sync Re-Timing (`v4.9.0`)** | Automatically re-drives your cached **Speech-Reactive Dual-State RTX `Wan 2.2 TI2V 5B` Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo)** onto **each dubbed language's exact `edge-tts` WordBoundary speech spans (`between(t,s,e)`)** — so your stylized digital twin talks in sync in Spanish, French, Japanese, German, Portuguese, Italian, and Hindi with zero extra GPU render wait (`19.4s` for 2 languages live)! |
| **Multilingual Sovereign Premiere Screening Rooms (`/premiere/:slug` Language Switcher + WebVTT CC, `v4.8.0`)** | 1-Click publishes any Global Auto-Dubbing Pack straight into a zero-login **Multilingual Client Screening Room (`/premiere/:slug`)** with an interactive **In-Player Language Switcher (`ES / FR / JP / DE / BR / IT / IN / Original`)** that preserves playback position mid-sentence, auto-generated **WebVTT (`.vtt`) + `.srt` captions** with live **`CC ON/OFF` toggle**, localized transcript & downloads, and **offline `10/10` SHA-256 + Ed25519 + GlyphSmith verification** across every language deliverable! |
| **1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio (`v4.7.0`)** | Translates any video script locally via **Ollama (`llama3.1:8b` / `qwen3:8b` / `hermes3:8b`)** across **7 global languages** (`ES`, `FR`, `JP`, `DE`, `BR`, `IT`, `IN`), synthesizes **native-speaker Microsoft Neural voices (`edge-tts`)** with exact WordBoundary timings, burns **Unicode/CJK/Devanagari-safe ASS captions** + exports downloadable `.srt` subtitles, mixes a **sidechain-ducked broadcast music bed (`-14 LUFS` EBU R128)** onto any vault MP4, seals with **GlyphSmith Ed25519**, and packages every localized `.mp4` + `.srt` + `TRANSLATED_SCRIPTS.md` + `GLOBAL_DUB_MANIFEST.json` into a 1-click **Global Release `.zip` Kit** (`35.3s` for 3 full languages live)! |
| **Speech-Reactive Dual-State RTX Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo, `v4.6.0`)** | Generates & caches **two seamless RTX `Wan 2.2 TI2V 5B` states (`⚡⚡ Dual`)** per Digital Twin — **Active Talking** + **Calm Closed-Mouth Idle/Blink** — compiles exact voiceover word timings into FFmpeg `between(t,s,e)` speech spans so your twin **talks with a luminous gold speaking halo ring while you speak and shifts to calm blinking in a cyan ring during pauses**, PLUS auto-routes your moving neural twin to **`CAM 2`** in Live Virtual Switcher and adds 1-click **Neural Twin PiP** to Autonomous Film Director! |
| **Local RTX `Wan 2.2 TI2V 5B` Neural Moving Digital Twin Corner PiP (`v4.5.0`)** | Generates a **cached 6s forward+reverse seamless boomerang neural talking-head loop** (`640×640`, real AI blinking behind glasses, expressive head nods, natural mouth & jaw articulation) directly on your local **RTX 5070 ComfyUI (`wan2.2_ti2v_5B_fp16`)**, caches it per Digital Twin for instant zero-wait reuse (`⚡`), and composites it into Pro Video Studio Master MP4s via **1-frame pure-RGBA FFmpeg `alphamerge` + studio ring** (zero green screen, zero halo, zero jump cuts)! |
| **Pixel-Locked Stylized Moving Digital Twin & Zero-Halo Corner PiP (`v4.4.0`)** | Projects facial landmarks directly from source image pixel coordinates across any aspect ratio or zoom, animates the lower lip/chin/goatee with a **16-strip cosine-feathered continuous jaw mesh warp** + **anatomically curved lip-parting cavity**, adds organic head sway/nod, breathing zoom & eyewear glint sweep, centers portraits cleanly inside circular corner PiP badges, and eliminates green fringe with post-clip ring strokes + FFmpeg **`despill=type=green`**! |
| **Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio (`v4.3.0`)** | OBS-free local television Control Room with **Dual `PVW` (Green Tally) / `PGM` (Red ON AIR) Monitors**, **4-Camera Multiview Tally Deck**, **5 Broadcast Layouts** (`Full Program`, `Host PiP`, `50/50 Split`, `2×2 Quad Multiview`, `Keynote OTS Box`), live `CUT PVW → PGM`, multi-cue Switching Rundown, real FFmpeg-burned **`LIVE STUDIO` Bug + Network Watermark + Lower-Third Chyron + Smooth Scrolling Bottom Ticker**, **`-14 LUFS` EBU R128 Program MP4**, **GlyphSmith Ed25519 Seal**, and downloadable **Switching EDL JSON**! |
| **Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley Studio (`v4.2.0`)** | 3-channel local DAW mastering console combining **CH 1 Dialogue/VO** (`edge-tts-neural` + 85Hz HPF + 3.2kHz EQ + compressor), **CH 2 Music Bed** (`Fraymus-Band` / `ACE-Step 1.5` / Vault audio) with real FFmpeg **`sidechaincompress` auto-ducking** (`Light -4 dB` / `Broadcast -9 dB` / `Cinema -14 dB`), and **CH 3 Procedural 44.1kHz Stereo Foley SFX** (`Turbofan Jet Spool`, `Cinema Riser & Boom`, `Studio Room Tone`, `Kinetic Whoosh`, `Neo-Noir Rain`), rendered with **EBU R128 loudness normalization (`-14 / -16 / -23 / -10 LUFS`)**, **4-lane real PCM SVG waveform analysis**, **GlyphSmith Ed25519 stamping**, and 1-click **MP4 video re-mux**! |
| **Sovereign Premiere Delivery Portal, Rich `/approve` Video Review & 1-Click `.zip` Release Kit (`v4.1.0`)** | Reviewing a queued production in **`/approve`** renders a playable `16:9` master video preview and **1-click Approve-to-Publish**: hashes all deliverables (`SHA-256`), signs the manifest with **Ed25519 + GlyphSmith**, builds a pure-Node.js **Release Kit `.zip`** (`16:9`/`9:16`/`1:1` MP4s + Thumbnail + `.glb`/`.blend` + Three.js HTML + Captions + Verify Manifest), launches a zero-login **Client Screening Room (`/premiere/:slug`)** with live **Offline SHA-256/Ed25519 Verification** & **Client Sign-Off**, logs an Engagement handoff, and streams live **SSE 6-stage telemetry** during builds! |
| **Sovereign Autonomous 6-Stage Film Director Agent (`v4.0.0`)** | Give **one creative brief** and select one of 3 autonomous pipelines (**3D Hardware Launch Commercial**, **Cast-Locked Cinema Short Film**, or **Multi-Character Cartoon Episode**): automatically executes **Brief/Bible Lock → Zero-LLM Arithmetic Audit / Style DNA → Headless Blender 5.3 `.glb` / RTX GPU → Master MP4 (`-14 LUFS`) → `16:9` / `9:16` / `1:1` Social Multi-Export Pack + `1280×720` Thumb → GlyphSmith Ed25519 Premiere Dossier & 1-Tap `/approve` Governance Gate** in a single click (`27.1s` verified live!). |
| **1-Click Social Multi-Export, 4-Angle Coverage, 7-Element B-Roll & 3D→Cinema Film Bridge (`v3.9.0`)** | Exports any mastered MP4 into **`16:9` YouTube + `9:16` Shorts/Reels (cinema-safe blurred pillars or center-crop) + `1:1` LinkedIn/X + `1280×720` Thumbnail + GlyphSmith Ed25519-sealed platform captions** in 1 click; generates matched **4-Angle Camera Coverage Sheets (`1536×864`)**; builds **7-Element UGC Product B-Roll**; and **films any `Blender-by-Parts` `.blend` hero 3D model** with Cinema Camera Rigs or recorded Phone-Cam tracks! |
| **Sovereign Showrunner, Master Style DNA, Green-Screen Video Avatar & Beat-Sync Finish (`v3.8.0`)** | Synthesizes reusable source-free **Master Style DNA** Bibles (`2D Broadcast Sitcom`, `Vice Sunset Trailer`, `90s OVA Anime`, `Pixar 3D`, `A24 35mm`), produces **Multi-Character Voice-Locked Episodes** (`SPEAKER: line` + Robot DSP + `silenceremove` + auto **3s Tail Continuity MP4**), keys your **Pure `#00FF00` Green-Screen Real-Face Digital Twin (`chromakey + despill`)** over *any* moving MP4 backdrop, and adds **Beat-Sync Cuts**, **`480p Draft`**, and **5 Anti-AI Broadcast Finish Filters** to Cinema Sequencer. |
| **Sovereign `Blender-by-Parts` × Interactive Three.js Web Showcase (`v3.7.0`)** | Abstracts Chase AI's (`@Chase-H-AI`) 6-step 3D engineering pipeline 100% locally: **4-View Orthographic Flat Sheet (RTX SDXL)** → **Metric `parts.json`** → **Zero-LLM Arithmetic Inspector (`<2ms`, catches envelope breaches & floating parts)** → **Headless Blender 5.3 Multi-Section Builder (Hero Metal + By-Section Pass + WebGL `.glb` + `.blend` + 360° Turntable)** → **Isolated Blind Judge ("3 Tells")** → **Live Interactive Three.js Viewer** (`Metal` / `By Section` / `Blueprint` / `By Part` + `Explode` & `Throttle` sliders + 1-click Standalone HTML Web Exporter). |
| **Director's NLE Timeline, Dual Start→End Sweep & Ed25519 Provenance Seal (`v3.6.0`)** | Full multi-shot NLE editor (`+ Add Shot`, reorder `←/→`, inline scene/lens/rig/narration editor with live 10-Block recompile, `Clone`, `Delete`), **Start→End Dual-Anchor RTX Cinema Sweep** locking both `f1` and `f_last` Blender keyframes, **MP4 SHA-256 + Ed25519 Provenance Sealing**, **GlyphSmith invisible emoji stego captions**, and 1-click offline MP4 verification. |
| **Cast-Locked Multi-Shot Cinema Sequencer (`v3.5.0`)** | Locks your **18% Neutral Gray Character Sheet**, **4-Panel Location Sheet**, **Real-Face Digital Twin**, and **Phone-Cam Handheld Take** across a multi-shot storyboard; runs **Blender 5.3 → RTX Live-Action (`SDXL`/`Animagine XL`) + `Wan 2.2`** per shot; masters a **2.39:1 Cinemascope `-14 LUFS` Director's Cut MP4 + EDL JSON**. |
| **Live LAN QR-Code Phone Gyro-to-Blender (`v3.4.0`)** | Scan an offline LAN QR code from your iPhone/Android to open a zero-install **Mobile Cinema Viewfinder (`/phone-cam`)** with Gyroscope/touch look, `WALK PAD` joystick, `24–135mm` zoom, live `REC`, Desktop Top-Down Camera Radar, and a 1-click downloadable **Blender 5.3 GUI Live Add-on `.py`**. |
| **Cast & World Reference Bible (`v3.3.0`)** | Generates Dan Kieft–method **3-Panel `18% Neutral Gray` Character Turnaround Sheets (`1524×768`)** with **100% Real-Face-Locked Panel 3** and **4-Panel `16:9` Location Reference Sheets (`1536×864`)**. |
| **Blender 5.3 3D Camera Previz & 10-Block Director (`v3.2.0`)** | Headless Blender 5.3 color-coded low-poly scene blocking (5 presets + custom Claude/Copilot `bpy`), 7 cinema camera rigs (`24–85mm`), 1:1 Blender-to-RTX Live-Action conversion, and **10-Block Structured Director Prompt Compiler (`[GOAL]..[MAINTAIN CONSISTENCY]`)**. |
| **Real-Face Digital Twin & Voice Studio (`v3.0`–`v3.1`)** | Real-Face Digital Twin Vault with **100% Face-Locked RTX Studio Backdrop Swap**, **Real-Voice Mic Acoustic Formant Lip-Sync**, 60FPS photo-mesh jaw/eye calibrator, RTX `Wan 2.2` neural talking-head MP4, and lip-synced **Real-Face PiP** in Pro Video Studio. |
| **Creative & Broadcast Suite (`v2.6`–`v2.9`)** | **Pro Video Studio** (8 `xfade` transitions, 8 camera motions, `-14 LUFS`), **`looseScrew` 60FPS Broadcast Deck**, **Fraymus-Band** listening-clock stereo groove engine (`30ms` room entrainment), **GlyphSmith** invisible Ed25519 emoji steganography, **FORGE Pitch Arena + Creator DNA**, **Hypit** deconstructor, **`<shaped-player>`** WebGL alpha video, and **PhotoCraft** canvas editor. |
| **Logic Chain, 29-Agent Fleet & SVA-Gate (`v1.0`–`v2.5`)** | 4-stage multi-model Logic Chain, 29 seeded agents (24 Chandra + `MD-01..MD-05`), 1-tap `/approve` JEV voting queue, local Ollama auto-wiring, zero-LLM **Skill Crystallizer**, Privacy Membrane, and offline **Ed25519 `SVA-ER/1` receipts**. |

---

## Architecture

```mermaid
flowchart LR
  subgraph Cinema["Sovereign Autonomous Film Director, Audio DAW, Virtual Switcher & Premiere (v3.0 - v4.3)"]
    Director["Autonomous Film Director Agent (v4.0 - v4.1)\n1 Brief -> Live SSE 6 Stages -> /approve -> /premiere/:slug + .zip Kit"] --> Parts
    Director --> StyleDNA
    Director --> Seq
    StyleDNA["Master Style DNA & Showrunner\nMulti-Voice Episodes · 3s Tail Continuity · Green-Screen Twin"] --> Master["Broadcast Master, Live Virtual Switcher & Screening Room\n4-Cam Vision Mixer · Chyrons · 3-Track Sidechain DAW · -14 LUFS · Ed25519"]
    Parts["Blender-by-Parts Studio\n4-View Ortho -> parts.json -> 0-Token Math Audit"] --> Blender["Headless Blender 5.3\nMulti-Section .glb + Low-Poly Previz + Cinema Rigs"]
    Blender --> ThreeJS["Live Three.js WebGL Showcase\nMetal · Section · Blueprint · Part · Explode · HTML"]
    Bible["Cast & World Bible\n18% Gray 3-Panel + 4-Panel 16:9"] --> Seq["Director's NLE Cinema Sequencer\nReorder · Edit · 480p Draft · 10-Block Prompts"]
    Twin["Real-Face Digital Twin\nFace-Locked Backdrops + Pure #00FF00 Green-Screen"] --> Seq
    Phone["Phone-Cam QR Viewfinder\n/phone-cam · Gyro + Walk Pad + REC"] --> Blender
    Blender --> RTX["Local RTX ComfyUI\nSDXL · Animagine XL · Start->End Dual Sweep · Wan 2.2"]
    RTX --> Seq
    Band["Fraymus-Band / ACE-Step\nNeural VO + Robot DSP + Foley SFX"] --> Master
    Seq --> Master
  end

  subgraph Engine["FRAYMUS Logic Chain & SVA-Gate Engine"]
    Input["Prompt / Voice / Webhook"] --> Membrane["Privacy Membrane + Sentinel\n@eyeoverthink/sva-gate"]
    Membrane --> Chain["4-Stage Logic Chain\nArchitect -> Algorithm -> Critic -> Integrator"]
    Chain --> JEV["Isolated JEV Reviewers\n+ 1-Tap /approve Queue"]
    JEV --> Receipt["Ed25519 SVA-ER/1 Receipt\nSQLite Ledger + Live Bus"]
  end
```

---

## Flagship Showcase

### 1. Neural Twin Multi-Language Lip-Sync Re-Timing (`v4.9.0`)

#### Dual-State RTX Neural Twin (`⚡⚡ Dual RTX Cached` · `Talking` + `Idle/Blink` + Gold Speaking Halo) Re-Timed per Language (`ES` `-14.4 LUFS` + `JP` `-14.7 LUFS` in `19.4s` · `17.56 MB` `.zip`)
![Neural Twin Multi-Language Lip-Sync Re-Timing v4.9.0](docs/screenshots/62-neural-twin-multilang-lipsync-v49.png)

---

### 2. Multilingual Sovereign Premiere Screening Room (`/premiere/:slug` Language Switcher + WebVTT CC, `v4.8.0`)

#### Zero-Login Multilingual Theater (`🌐 3 LANGUAGES READY` · `ES / FR / JP / Original` · Live Japanese `CC ON · WebVTT` · `10/10` SHA-256 + Ed25519 + GlyphSmith Verified · `38.86 MB` Release Kit `.zip`)
![Multilingual Sovereign Premiere Screening Room v4.8.0](docs/screenshots/61-multilingual-premiere-screening-room-v48.png)

---

### 2. 1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio (`v4.7.0`)

#### Global Release Theater (`35.3s` Local Render · `Ollama llama3.1:8b` + Native `AlvaroNeural` / `HenriNeural` / `KeitaNeural` · `-14.5 / -14.7 LUFS` · `25.39 MB` Global `.zip` Kit + GlyphSmith Ed25519 Seal)
![1-Click Sovereign Multi-Language Auto-Dubbing & Global Release Studio v4.7.0](docs/screenshots/60-global-multilanguage-dubbing-v47.png)

---

### 2. Speech-Reactive Dual-State RTX Neural Twin (`Talking` + `Idle/Blink` + Gold Speaking Halo, `v4.6.0`)

#### Pro Video Studio Master (`1280×720 @ 30fps · -14.5 LUFS`) with `⚡⚡ Dual` Speech-Reactive RTX `Wan 2.2` Twin & Luminous Gold Speaking Halo Ring
![Speech-Reactive Dual-State RTX Neural Twin with Gold Speaking Halo v4.6.0](docs/screenshots/59-speech-reactive-dual-state-twin-halo-v46.png)

---

### 2. Local RTX `Wan 2.2 TI2V 5B` Neural Moving Digital Twin Corner PiP (`v4.5.0`)

#### Pro Video Studio Master (`1280×720 @ 30fps · -14.5 LUFS`) with Cached `⚡ RTX Wan 2.2 Neural AI Video` Pure-Alpha Circular Corner PiP
![RTX Wan 2.2 Neural Moving Digital Twin Corner PiP v4.5.0](docs/screenshots/57-wan22-neural-twin-pip-v45.png)

#### Real RTX 5070 `Wan 2.2 TI2V 5B` Motion Triptych (`0.25s` Neutral → `1.40s` Blink + Head Tilt → `2.55s` Expressive Open Talking Mouth)
![RTX 5070 Wan 2.2 Neural Twin Motion Triptych v4.5.0](docs/screenshots/58-wan22-neural-twin-motion-triptych-v45.png)

---

### 2. Pixel-Locked Stylized Moving Digital Twin & Zero-Halo Corner PiP (`v4.4.0`)

#### Pro Video Studio Master (`1280×720 @ 30fps · -14.5 LUFS`) with Centered, Lip-Synced Stylized Digital Twin Corner PiP
![Stylized Moving Digital Twin Corner PiP v4.4.0](docs/screenshots/55-stylized-digital-twin-pip-v44.png)

#### Close-Up 30FPS Viseme Verification (Closed → Open `AA` → Open `OH` — 16-Strip Continuous Jaw/Goatee Warp & Curved Lip Aperture)
![Digital Twin 16-Strip Continuous Lip-Sync Triptych v4.4.0](docs/screenshots/56-digital-twin-lip-sync-triptych-v44.png)

---

### 2. Multi-Camera Virtual Set Broadcast Switcher & Live Chyron Studio (`v4.3.0`)

#### Recorded 4-Cue Multi-Cam Program MP4 (`1280×720 · 30FPS · 12s · -13.7 LUFS` — FFmpeg Burned `LIVE STUDIO` Bug + Lower-Third Chyron + Cyan Host PiP + Scrolling Ticker + Switching EDL)
![Multi-Camera Virtual Set Broadcast Switcher & Live Chyrons v4.3.0](docs/screenshots/54-virtual-broadcast-switcher-chyrons-v43.png)

---

### 2. Multi-Track Broadcast Audio Mastering, Sidechain Ducking & Procedural Foley Studio (`v4.2.0`)

#### 4-Lane Real PCM Waveform DAW Console (`edge-tts-neural` Dialogue + `118 BPM` Fraymus-Band + Procedural Turbofan Spool Foley + FFmpeg `sidechaincompress` Ducking + `-13.3 LUFS / -1.5 dBTP` Re-Muxed MP4)
![Multi-Track Broadcast Audio Mastering & Sidechain Ducking Studio v4.2.0](docs/screenshots/53-multitrack-audio-mastering-sidechain-v42.png)

---

### 2. Sovereign Premiere Delivery Portal, Offline SHA-256/Ed25519 Audit & `.zip` Release Kit (`v4.1.0`)

#### Zero-Login Client Screening Room (`/premiere/:slug` — `8/8` Files SHA-256 Verified · `Ed25519` + `GlyphSmith` Valid · `4.26 MB` `.zip` Kit · Live `APPROVED FOR LAUNCH` Sign-Off)
![Sovereign Premiere Screening Room v4.1.0](docs/screenshots/51-sovereign-premiere-screening-room-v41.png)

#### Live Synced Premiere Portals Vault & 6-Stage Autonomous Director Deck (`/media` — `PORTAL PUBLISHED · approved_for_launch` + On-Disk SHA-256 Verification)
![Published Premiere Portals Vault Synced v4.1.0](docs/screenshots/52-published-premiere-vault-sync-v41.png)

---

### 2. Sovereign Autonomous 6-Stage Film Director Agent (`v4.0.0`)

#### 1-Brief → 6-Stage Live Run (`27.1s` on Local Blender 5.3 + FFmpeg: `137-Part .glb`/Three.js + 48-Frame Cinema Orbit + `16:9`/`9:16`/`1:1` Social Pack + GlyphSmith Ed25519 + `/approve` Gate)
![Sovereign Autonomous 6-Stage Film Director Agent v4.0.0](docs/screenshots/50-autonomous-film-director-v4.png)

---

### 2. 1-Click Social Multi-Export Pack, 4-Angle Camera Coverage & 3D→Cinema Filming (`v3.9.0`)

#### 1-Click Social Multi-Export Pack (`16:9` YouTube · `9:16` Shorts/Reels · `1:1` LinkedIn/X · `1280×720` Thumb · GlyphSmith Ed25519 Captions)
![1-Click Social Multi-Export Pack Studio](docs/screenshots/48-social-multi-export-pack-studio.png)

#### Matched 4-Angle Camera Coverage Sheet (`1536×864` — Front 50mm · Elevated Side 35mm · Over-the-Shoulder 85mm · Tight Close-Up 85mm)
![4-Angle Camera Coverage Sheet](docs/screenshots/49-four-angle-camera-coverage-sheet.png)

---

### 2. Sovereign Showrunner, Master Style DNA & Pure `#00FF00` Green-Screen Moving-Video Avatar (`v3.8.0`)

#### Multi-Character 2D Broadcast Sitcom Episode (`Animagine XL 4.0` · `VAUGHN` + `BRUISER` Robot DSP · `19.04s` · `-14.4 LUFS` + `3s Tail Continuity`)
![Multi-Character Cartoon Episode Showrunner Studio](docs/screenshots/46-showrunner-multi-character-cartoon-studio.png)

#### Live Episode Frame (Left) & Pure `#00FF00` Green-Screen Real-Face Digital Twin Keyed Over Moving Cinemascope Film (Right)
![Episode Frame and Pure Green-Screen Digital Twin Moving-Video Composite](docs/screenshots/47-greenscreen-twin-composite-and-episode-cut.png)

---

### 2. Sovereign `Blender-by-Parts` × Interactive Three.js Web Showcase (`v3.7.0`)

#### Live Exploded `60%` Three.js WebGL Viewer (`137 Objects` · `14,888 Tris` · `457.2 KB .glb` · `Metal | By Section | Blueprint | By Part`)
![Sovereign Blender-by-Parts Live Three.js WebGL Exploded Jet Engine](docs/screenshots/44-blender-by-parts-threejs-exploded.png)

#### Same-Camera Blender 5.3 Multi-Section QA: Hero PBR Metal Pass vs. Color-Coded 6-Section Pass
![Blender 5.3 Turbofan Hero Metal vs Color-Coded Section Pass](docs/screenshots/45-blender53-turbofan-metal-vs-sections.png)

---

### 2. Director's NLE Timeline, Dual Start→End Sweep & Ed25519 Cinema Provenance Seal (`v3.6.0`)

#### Verified `2.39:1` Cinemascope Master (`-14.6 LUFS`), `✓ SHA-256 Match · Ed25519 Valid · GlyphSmith Valid`, & `dual_ready` NLE Timeline (`/media`)
![Director NLE Timeline, Dual-Anchor Sweep & Verified Ed25519 Cinema Seal](docs/screenshots/43-cinema-nle-dual-anchor-ed25519-seal.png)

#### Mastered `2.39:1` Cinemascope Director's Cut 3-Cut Filmstrip (`1280×720` · `9s` · Blender 5.3 → RTX SDXL → Fraymus-Band)
![Cast-Locked Cinema Sequencer Director's Cut Filmstrip](docs/screenshots/42-cinema-sequencer-directors-cut-filmstrip.png)

---

### 2. Live LAN QR-Code Phone Gyro-to-Blender Handheld Camera (`v3.4.0`)

#### Desktop QR Bridge, Live Top-Down Camera Radar Trail & Real Blender 5.3 Phone-Take Render (`/media`)
![Live LAN Phone-to-Blender QR Deck and Blender 5.3 Render](docs/screenshots/39-phone-cam-qr-radar-blender-take.png)

#### Zero-App Standalone Mobile Cinema Viewfinder (`/phone-cam?session=...` — Gyro, Walk Pad, `24–135mm` & `REC`)
![Mobile Cinema Viewfinder](docs/screenshots/40-mobile-phone-cam-viewfinder.png)

---

### 3. Cast & World Reference Bible (`v3.3.0`)

#### Real-Face-Locked `18% Neutral Gray` 3-Panel Character Sheet (`1524×768`) & 4-Panel `16:9` Location Sheet (`1536×864`)
![3-Panel 18% Gray Character Sheet](docs/screenshots/36-vaughn-3panel-18gray-character-sheet.png)
![4-Panel Location Reference Sheet](docs/screenshots/37-4panel-broadcast-location-sheet.png)
![Cast and World Bible Studio UI](docs/screenshots/38-world-bible-studio-ui.png)

---

### 4. Blender 5.3 3D Camera Previz × RTX Live-Action × 10-Block Director (`v3.2.0`)

#### Blender 5.3 Color-Coded Low-Poly Blockout → 1:1 Photoreal RTX Live-Action Cinema (`$0.00/sec`)
![Blender 5.3 to RTX Live-Action Before and After](docs/screenshots/33-blender53-to-rtx-live-action.png)
![Blender 5.3 Previz Studio UI](docs/screenshots/34-blender53-previz-studio-ui.png)
![10-Block Structured Director Prompt Compiler](docs/screenshots/35-ten-block-director-compiler.png)

---

### 5. Real-Face Digital Twin, Face-Locked Studio Backdrops & Real-Voice Lip-Sync (`v3.0`–`v3.1`)

![Face-Locked RTX Studio Backdrop Swap](docs/screenshots/30-vaughn-face-locked-studio-backdrop.png)
![Pro Cinema Master with Real-Face Digital Twin PiP](docs/screenshots/31-pro-cinema-with-real-face-pip.png)
![RTX Wan 2.2 Real-Face Neural Talking-Head Filmstrip](docs/screenshots/27-vaughn-wan22-talking-twin-filmstrip.png)
![Animagine XL Real-Face Digital Twin with Landmark Calibrator](docs/screenshots/29-anime-twin-landmark-calibrator.png)

---

<details>
<summary><strong>More Studio & Broadcast Screenshots (`v2.6`–`v2.9`: Pro Video Studio, Avatar Studio, LooseScrew, Fraymus-Band, GlyphSmith, FORGE Arena, Hypit, Shaped Player & PhotoCraft)</strong></summary>

- **Pro Video Studio Broadcast Compositor & Avatar PiP (`v2.9.0`)**  
  ![Pro Video Studio Broadcast Compositor & Avatar PiP](docs/screenshots/23-pro-studio-compositor-pip.png)
- **Multi-Rig Avatar Studio & 30fps Avatar Broadcast MP4 Proof (`v2.9.0`)**  
  ![Sovereign Avatar Studio Multi-Rig Viseme Lip-Sync](docs/screenshots/24-avatar-studio-rigs-visemes.png)
  ![Real 30fps Avatar Broadcast MP4 Filmstrip](docs/screenshots/25-avatar-broadcast-mp4-filmstrip.png)
- **`looseScrew` 60FPS Deck · Fraymus-Band Groove · GlyphSmith Ed25519 Emoji Stego (`v2.8.0`)**  
  ![LooseScrew 60FPS Pixel Avatar Broadcast Deck](docs/screenshots/20-loosescrew-60fps-deck.png)
  ![Fraymus-Band Listening-Clock Groove Engine](docs/screenshots/21-fraymus-band-groove.png)
  ![GlyphSmith Ed25519 Emoji Stego](docs/screenshots/22-glyphsmith-ed25519-stego.png)
- **FORGE Pitch Arena · Hypit Video Deconstructor · `<shaped-player>` WebGL · PhotoCraft Canvas (`v2.7.0`)**  
  ![FORGE Pitch Arena](docs/screenshots/16-forge-pitch-arena.png)
  ![Hypit Video Deconstructor](docs/screenshots/17-hypit-video-deconstructor.png)
  ![Shaped Player WebGL Preview](docs/screenshots/18-shaped-player-webgl.png)
  ![PhotoCraft Canvas Editor](docs/screenshots/19-photocraft-canvas-editor.png)

</details>

---

## Quick Start

### Requirements
- **Node.js 22.5+** (built-in `node:sqlite`, zero native compilation)
- **Optional Local Creative Engines** (auto-detected when installed; graceful offline fallbacks when absent):
  - **Blender 5.x** (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` or `BLENDER_BIN`)
  - **Local ComfyUI** (`http://127.0.0.1:8188`) with `sd_xl_base_1.0`, `animagine-xl-4.0-opt`, `wan2.2_ti2v_5B_fp16`, `acestep_v1.5_turbo`
  - **Local Ollama** (`http://127.0.0.1:11434`)
  - **FFmpeg + FFprobe** on `PATH` and Python `edge-tts` for neural voiceovers

### 1. Install & Launch
```bash
git clone https://github.com/eyeoverthink/fraymus-logic-agent.git
cd fraymus-logic-agent
npm install
npm run build
npm start
```
Open **http://127.0.0.1:3001** (or set `PORT=3002`).

### 2. Wi-Fi Phone-to-Blender Camera Mode (LAN QR Scan)
Bind to all local network interfaces so your iPhone/Android on the same Wi-Fi can scan the QR code and stream live gyroscope + joystick camera motion straight into Blender 5.3:
```powershell
# Windows PowerShell
$env:HOST='0.0.0.0'; $env:PORT='3002'; node server/index.js
```
Open **Media Forge → `Blender 3D Previz & 10-Block` → `Start Phone-Cam QR Bridge`** and scan the QR code on your phone!

### 3. Development Mode (Hot Vite UI `:5173` + API `:3001`)
```bash
npm run dev
# Windows PowerShell (if npm.ps1 execution policy is restricted):
node scripts/dev.js
```

---

## API Overview

| Method & Route | Description |
| :--- | :--- |
| `GET /api/health` | Runtime health, version (`4.9.0`), active provider, and SVA-Gate `fx_id` |
| `GET /api/media/dubbing/context` | Load 7 target dubbing languages, live local Ollama translator status, vault MP4s & saved Global Dub Packs |
| `POST /api/media/dubbing/run` | Translate locally via Ollama, synthesize native neural voices + `.srt` + Unicode burned ASS captions, master `-14 LUFS` MP4s & build 1-click Global Release `.zip` |
| `DELETE /api/media/dubbing/:id` | Delete a saved Global Multi-Language Dub Pack |
| `POST /api/media/avatar/twins/:id/neural-loop` | Generate & cache seamless 6s boomerang `RTX Wan 2.2 TI2V 5B` loops (`state: "talking" \| "idle" \| "both"`) for speech-reactive dual-state PiP & Switcher `CAM 2` |
| `GET /api/media/switcher/context` | Load 5 broadcast layouts, 4 default cues, Media Vault cameras/audio & saved broadcast recordings |
| `POST /api/media/switcher/record` | Switch & record a multi-cue `1280×720` `30fps` Broadcast Program MP4 with chyrons, LIVE bug, ticker, `-14 LUFS` audio & EDL JSON |
| `DELETE /api/media/switcher/recordings/:id` | Delete a recorded Multi-Cam Broadcast Program |
| `GET /api/media/audio-master/context` | Load Foley SFX presets, EBU R128 loudness profiles, sidechain profiles, Band lessons, voices, vault videos/audio & saved masters |
| `POST /api/media/audio-master/foley` | Synthesize a standalone 44.1kHz stereo procedural Foley SFX WAV preview + 64-bar PCM waveform peaks |
| `POST /api/media/audio-master/mix` | Mix 3-track Dialogue + Music (`sidechaincompress` ducked) + Foley → EBU R128 MP3, 4-lane PCM waveforms & MP4 re-mux |
| `DELETE /api/media/audio-master/:id` | Delete a saved Broadcast Audio Master session |
| `GET /premiere/:slug` | Standalone zero-login **Client Premiere Screening Room** (16:9 / 9:16 / 1:1 Theater, Three.js 3D link, `.zip` Kit, SHA-256 Audit & Sign-Off) |
| `GET /api/media/premieres` | List all published Sovereign Premiere Portals, `.zip` Release Kits, and live client sign-off statuses |
| `POST /api/media/premieres/publish` | Hash deliverables (`SHA-256`), sign Ed25519 + GlyphSmith manifest, bundle pure-Node `.zip` Release Kit, and publish `/premiere/:slug` |
| `POST /api/media/premieres/:slug/verify` | Re-hash every deliverable on disk (`SHA-256`) and verify Ed25519 manifest + GlyphSmith seal offline |
| `POST /api/media/premieres/:slug/feedback` | Record client sign-off (`approved_for_launch` / `revision_requested`) and emit `studio.premiere.client_signoff` bus event |
| `DELETE /api/media/premieres/:slug` | Remove a published Premiere Portal entry |
| `GET /api/media/director-agent/runs` | Load Autonomous Film Director modes, local Blender/ComfyUI hardware status, presets, and saved Premiere runs |
| `POST /api/media/director-agent/run` | Execute 1-click 6-stage Autonomous Production (`product-3d-launch`, `cinema-film`, `cartoon-episode`) with live SSE telemetry → Master + Social Pack + `/approve` |
| `GET /api/media/director-agent/runs/:id/events` | Live SSE progress stream for 6-stage Autonomous Film Director orchestration |
| `DELETE /api/media/director-agent/runs/:id` | Delete a saved Autonomous Film Director Premiere run |
| `GET /api/media/distribution/context` | Load saved 4-Angle Coverage Sheets, Product B-Roll clips, Social Export Packs, 3D builds & MP4s |
| `POST /api/media/social/export-pack` | 1-Click multi-format export (`16:9` + `9:16` + `1:1` + `1280×720` Thumb + GlyphSmith Ed25519 sealed captions) |
| `POST /api/media/coverage/generate` | Render matched 4-Angle Camera Coverage Sheet (`1536×864` 2×2 + 4 individual angles) on local RTX SDXL |
| `POST /api/media/broll/generate` | Compile Dan Kieft's 7-Element UGC Product B-Roll + render still & 30fps macro B-Roll MP4 |
| `POST /api/media/parts/builds/:id/film` | Film any saved `Blender-by-Parts` `.blend` hero 3D model using Cinema Rigs or recorded Phone-Cam Gyro tracks |
| `GET /api/media/showrunner/context` | Load Master Style DNA vault, Broadcast Finish filters, Digital Twins, moving MP4 backdrops & episodes |
| `POST /api/media/showrunner/style` | Synthesize & persist a source-free custom Master Style DNA Bible |
| `POST /api/media/showrunner/episode` | Produce a Multi-Character Voice-Locked episode (`SPEAKER: line`, Robot DSP, `silenceremove`, 3s Tail Continuity & `-14 LUFS`) |
| `POST /api/media/avatar/green-composite` | Key a lip-synced `#00FF00` Green-Screen Real-Face Digital Twin (`chromakey + despill`) over any moving MP4 backdrop |
| `GET /api/media/parts/builds` | List `Blender-by-Parts` presets, PBR material palette, Blender 5.3 status, and saved builds |
| `POST /api/media/parts/ortho-sheet` | Generate 4-view Orthographic Engineering Flat Sheet (`1536×864`: Front/Side/Top/Rear) on local RTX SDXL |
| `POST /api/media/parts/audit` | Zero-LLM Deterministic Arithmetic Inspector (`<2ms`: envelope bounds, attachment graph & triangle budget) |
| `POST /api/media/parts/build` | Compile `parts.json` in headless Blender 5.3 → Hero Metal PNG, By-Section PNG, Web `.glb`, `.blend` & Standalone Three.js HTML |
| `POST /api/media/parts/judge` | Run isolated Blind Judge critique (`pro_score`, `three_tells`, `recommended_patches`) |
| `DELETE /api/media/parts/builds/:id` | Delete a saved `Blender-by-Parts` build |
| `GET/POST /api/media/cinema/sequences` | Load Cinema Sequencer context (templates, sheets, twins, phone sessions) or draft a Cast-Locked sequence |
| `PATCH /api/media/cinema/sequences/:id/shots` | NLE timeline mutations: `add`, `update` (auto-recompiles 10-Block prompt), `duplicate`, `move` (`left`/`right`), `delete` |
| `GET /api/media/cinema/sequences/:id/events` | Live SSE progress stream for per-shot Blender/RTX rendering and Director's Cut assembly |
| `POST /api/media/cinema/sequences/:id/shots/:idx/render` | Render Shot N via Blender 5.3 Previz, RTX Live-Action, **Start→End Dual-Anchor Sweep**, or `Wan 2.2` |
| `POST /api/media/cinema/sequences/:id/assemble` | Assemble final `2.39:1` Cinemascope `-14 LUFS` Master MP4 + EDL JSON + **Ed25519 & GlyphSmith Provenance Seal** |
| `POST /api/media/cinema/sequences/:id/verify` | Re-hash the Master MP4 on disk and verify its SHA-256, Ed25519 signature, and GlyphSmith invisible emoji seal offline |
| `DELETE /api/media/cinema/sequences/:id` | Delete a saved Cinema Sequence |
| `GET /phone-cam` | Zero-install Mobile Cinema Viewfinder HTML5 app (Gyro + Touch Look + Walk Pad + `24–135mm` + `REC`) |
| `POST /api/media/blender/phone/session` | Create a LAN QR-Code Phone-to-Blender camera session with auto-detected Wi-Fi IPv4 and offline PNG QR |
| `GET /api/media/blender/phone/:id/events` | Real-time SSE stream of live phone camera pose, lens zoom, and recorded take updates |
| `POST /api/media/blender/phone/:id/pose` | Stream 20Hz live `(x, y, z, rx, ry, rz, lens_mm)` telemetry from the mobile viewfinder |
| `POST /api/media/blender/phone/:id/take` | Commit a recorded human camera take (or synthetic arc take) for direct Blender 5.3 keyframing |
| `GET /api/media/blender/phone/:id/addon.py` | Download 1-click Live Blender 5.3 GUI Add-on (`bpy.app.timers` 20Hz poller) pre-wired to your session |
| `GET /api/media/sheets` | List all saved Cast & World Reference Bible sheets (Character + Location) |
| `POST /api/media/sheets/character` | Generate 3-Panel `18% Neutral Gray` Character Sheet (`1524×768`) with optional Real-Face-Locked Panel 3 |
| `POST /api/media/sheets/location` | Generate 4-Panel `16:9` Location Reference Sheet (`1536×864`, 1 wide + 3 material close-ups) |
| `POST /api/media/blender/previz` | Render headless Blender 5.3 color-coded low-poly 3D Previz MP4 + 3 hero keyframes + `.blend`/`.py` |
| `POST /api/media/blender/live-action` | Convert Blender 3D keyframe → photoreal RTX `SDXL`/`Animagine XL` live-action still (+ optional `Wan 2.2` video) |
| `POST /api/media/director/prompt` | Compile Dan Kieft's 10-Block Structured Director Prompt (`[GOAL]..[MAINTAIN CONSISTENCY]`) |
| `POST /api/media/avatar/backdrop` | 100% Face-Locked RTX SDXL background-only studio inpainting |
| `POST /api/media/avatar/voice-upload` | Ingest live mic recording or uploaded WAV/MP3 and extract 20Hz acoustic formant visemes |
| `GET/POST /api/media/avatar/twins` | List or save Real-Face Digital Twins with calibrated mouth/eye landmarks |
| `POST /api/media/avatar/stylize` | Convert a real face photo via local RTX ComfyUI `img2img` (Executive, Cyber, Anime XL, 3D Twin) |
| `POST /api/media/avatar/twin-video` | Render local RTX `Wan 2.2 TI2V 5B` neural talking-head MP4 from a real face photo (`-14 LUFS`) |
| `POST /api/media/avatar/speak` / `/render` | Neural Voiceover + 7-shape Viseme timeline and deterministic 30fps Avatar Broadcast MP4 |
| `POST /api/media/glyphsmith/stamp` / `/verify` | Invisible Ed25519 variation-selector emoji steganography (`U+FE00..FE0F` / `U+E0100..E01EF`) |
| `POST /api/media/band/jam` | Fraymus-Band 4-musician listening-clock entrainment jam (`30ms` room) → 44.1kHz stereo PCM WAV |
| `GET/POST /api/media/projects` | Pro Interactive Video Studio projects, per-shot rerolls, custom photo swaps & `-14 LUFS` assembly |
| `POST /api/media/forge/arena` / `/hypit/analyze` / `/shaped/export` / `/rea/teardown` | FORGE Pitch Arena, Hypit video deconstructor, `<shaped-player>` WebGL alpha exporter & REA teardown |
| `GET /api/ollama/models` / `POST /api/fleet/wire-ollama` | Live local Ollama open-weights discovery and 1-click multi-model Fleet auto-wiring |
| `POST /api/runs/execute` / `/vote` / `/launch-pack` | 4-stage Logic Chain with proactive memory recall, JEV voting, Ed25519 receipts & Launch Pack handoff |
| `POST /api/sva/membrane-test` / `/api/crystallizer/induce` | Live PII/secret Privacy Membrane tester and zero-LLM Leave-One-Out Skill Crystallizer |

---

## Configuration (`.env` or `/settings`)

| Variable | Description |
| :--- | :--- |
| `HOST` / `PORT` | Server bind address (`127.0.0.1` default, `0.0.0.0` for Wi-Fi Phone-Cam) and port (`3001` default) |
| `FRAYMUS_DB_PATH` | SQLite database path (default `./data/fraymus.db`) |
| `FRAYMUS_ACCESS_KEY` | Optional shared access key for public/VPS deployments (leave blank for local studio mode) |
| `LLM_PROVIDER` | `local` (default offline), `ollama`, `openai`, `anthropic`, `gemini`, `openrouter`, or `custom` |
| `BLENDER_BIN` | Optional explicit path to `blender.exe` / `blender` binary |
| `LOCAL_IMAGE_URL` / `LOCAL_IMAGE_KIND` | Local `comfy`, `a1111`, `openai`, or `ollama` image backend (`http://127.0.0.1:8188` auto-probed) |
| `FRAYMUS_LIVE_FREE_IMAGES` | Set `1` to enable remote free-tier image cascade (`hfspace → pollinations`) by default |
| `VOICESTUDIO_URL` / `PHOTOCRAFT_BIN` | Optional local desktop MCP bridge endpoints |

---

## Tests, Lint & Build

```bash
npm test         # runs all 14 unit & HTTP E2E suites (Logic Chain, SVA-Gate, Cinema Sequencer, Phone-Cam, World Bible, Blender, Pro Studio)
npm run lint     # ESLint (0 errors / 0 warnings)
npm run build    # Production Vite bundle
```

---

## License

Licensed under the [Apache License 2.0](LICENSE). Built by **eyeoverthink** and verified by [`@eyeoverthink/sva-gate`](https://www.npmjs.com/package/@eyeoverthink/sva-gate).

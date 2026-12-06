# FRAYMUS Sovereign Production Operations & Expansion Guide (`v6.1.0` → `v7.0.0`)

This guide covers the **Sovereign Production Operations Suite (`v6.1`–`v6.6`)** and the **4 Strategic Ecosystem Expansion Waves (`v6.7`–`v7.0`)** powering **FRAYMUS Logic Agent (`v7.0.0`)** — uniting local RTX 5070 rendering, multi-track NLE stitching, launch campaigns, signed webhooks, cold-backup/LAN QR sync, overnight render queues, SVA v2.1 Security & Stdio MCP, Physical Merch/3D `.stl` & `2-Bit` video recipes, Public `/intake` Lead Funnel + Owned Agent `.zip` Factory + ECS Board, and Regression-Gated Think Loops with Pinned-Key RFC 6962 Merkle Proofs.

---

## 1. Live Local RTX 5070 Visual Engine & HTTP `206` Byte-Range Streaming (`v6.1.0`)

- **Real Local Visual Rendering (`$0.00/sec`)**: Automatically routes character, scene, product photography, and concert stage generation through local **ComfyUI (`http://127.0.0.1:8188`)**:
  - `sd_xl_base_1.0.safetensors` for natural-language Western 2D sitcom cast hard-cuts (`Cold Storage`), UE5 game trailer keyframes (`VICE HORIZON VI`), luxury `4:5` commercial product photography (`ZESTA`), and `8mm` dark-room concert visuals.
  - `wan2.2_ti2v_5B_fp16.safetensors` for speech-reactive Dual-State Neural Digital Twin loops (`Talking` + `Idle/Blink`).
  - `acestep_v1.5_turbo.safetensors` + local Fraymus-Band for stereo musical beds.
- **RFC 7233 HTTP `206 Partial Content` Streaming**: Every media file served from `/api/media-files/*` advertises `Accept-Ranges: bytes` and serves exact byte slices (`Content-Range: bytes start-end/total`) for instant browser video/audio scrubbing with zero stall.

![Live RTX 5070 4-Studio Proof Grid](screenshots/74-rtx-4studio-visual-proof-grid-v61.png)

---

## 2. Grouped 5-Workspace Studio Dock & Multi-Track NLE Timeline Stitcher (`v6.2.0`)

- **Grouped 5-Workspace Studio Dock**: Organizes all **34 creative studios** into 5 clear workspaces (`Avatars & Clones`, `Shorts & Channels`, `Cinema, Trailers & Cartoons`, `Music, Ads & Audio`, `NLE, 3D & Broadcast`) paired with an **Instant Tab Search** filter (`Filter 34 studios...`).
- **Multi-Track NLE Stitcher (`/media` → `Multi-Track NLE Stitcher (v6.2)`)**:
  - **V1 Track**: Append any `.mp4` from the Local Media Vault Bin, reorder clips, and trim exact `in_sec` / `out_sec` windows.
  - **Transitions & Finish Grades**: `Hard Cut`, `Smooth Crossfade (0.5s)` (`xfade` + `acrossfade`), or `Dip-to-Black`, finished with `Clean Broadcast`, `De-AI Cinema LUT`, or `TV Broadcast Finish` at **`-14 LUFS`**.
  - **V2 & A2 Tracks**: Optional Corner RTX Neural Twin PiP (`V2`) and deadlock-free `sidechaincompress`-ducked Fraymus-Band music bed (`A2`).
  - **Export & Handoff**: Saves `TIMELINE_EDL.json`, Ed25519-sealed **Master Kit `.zip`**, and provides 1-click handoff buttons straight to Viral Clips (`v5.0`), Global Dubbing (`v4.9`), and CTR Thumbnail Lab (`v5.4`).

![Multi-Track NLE Timeline Stitcher](screenshots/75-nle-stitcher-workspace-dock-v62.png)

---

## 3. 1-Click Full Launch Empire Autopilot (`v6.3.0`)

Located at **`/media` → `Launch Empire Autopilot (v6.3)`**. From a single brief and campaign preset, FRAYMUS executes a live **6-Stage SSE Pipeline**:

| Stage | Subsystem Orchestrated | Deliverable Produced |
| :--- | :--- | :--- |
| **1. Master Cut Lock** | `v6.2` Multi-Track NLE Stitcher | `1920×1080` (`-14 LUFS`) stitched master MP4 + `TIMELINE_EDL.json` |
| **2. Viral `9:16` Shorts** | `v5.0` Viral Clip Extractor | Top `2–3` vertical `9:16` clips (`blurred-pillars` or `center-crop`) + `CHAPTERS.txt` |
| **3. Global Auto-Dubs** | `v4.7`–`v4.9` Global Dubbing | Local Ollama translations + native `edge-tts` tracks (`ES/FR/JA/DE/BR/IT/IN`) + `.srt`/`.vtt` |
| **4. CTR A/B Lab** | `v5.4` CTR Thumbnail Lab | `3× 1280×720` High-CTR Thumbnails (Master hero frame + Digital Twin cutout) + 5 scored titles |
| **5. Premiere Portal** | `v4.1` / `v4.8` Premiere Portal | Zero-login `/premiere/:slug` Screening Room + immediate offline **SHA-256 & Ed25519 Audit** |
| **6. Empire Kit `.zip`** | Pure-Node PKZIP + GlyphSmith | Unified downloadable `.zip` (`21+` files) + `LAUNCH_PLAYBOOK.md` + Ed25519 receipt |

![1-Click Full Launch Empire Autopilot](screenshots/76-launch-empire-autopilot-v63.png)

---

## 4. Multi-Platform Signed Distribution & Live Hardware/Vault Ops (`v6.4.0`)

Located at **`/media` → `Distribution & Hardware Ops (v6.4)`**:

- **Live Hardware Telemetry Ribbon**:
  - **Local RTX GPU**: Real-time `nvidia-smi` probe (`NVIDIA GeForce RTX 5070`, VRAM MB & `%`, temperature `°C`, GPU utilization `%`).
  - **Host System & SQLite**: CPU cores, RAM usage, Node.js runtime, and SQLite DB size.
  - **Local Sovereign Engines**: Live availability badges for **ComfyUI**, **Ollama**, and **Blender 5.3**.
  - **Media Vault**: File counts, total MB on disk, category breakdown (`MP4`, `ZIP`, `IMG`, `AUD`), and **1-Click Safe Temp-File Prune**.
- **5-Platform Distribution Publisher & Signed Webhooks**:
  - Compiles ready-to-post copy & metadata for **YouTube `16:9`**, **Shorts / TikTok / Reels CSV**, **X / Twitter 3-Part Thread**, **LinkedIn Executive Post**, and **Client Premiere HTML Email**.
  - Signs every outbound webhook envelope with **`HMAC-SHA256` (`X-Fraymus-Signature-256`) + Ed25519 Agency ID (`X-Fraymus-Fx-Id`)** behind an SSRF metadata-host guard for safe integration with self-hosted **n8n**, **Make**, **Discord**, or **Slack**.
  - Exports a 1-click **Distribution Bundle `.zip`** (`YOUTUBE_UPLOAD.json`, `SHORTS_SCHEDULE.csv`, `SOCIAL_POSTS.md`, `CLIENT_HANDOFF_EMAIL.html`, `WEBHOOK_PAYLOAD_SIGNED.json`).
- **Protected Vault Explorer & Premiere Client Sign-Off Rollup**: Tracks all published Screening Rooms and locks every file linked to a Premiere Portal or Launch Empire campaign (`409 Conflict` delete protection).

![Distribution Command and Hardware Telemetry](screenshots/77-distribution-hardware-ops-v64.png)

---

## 5. Sovereign Portable Studio Snapshots, Cold-Backup / Restore & LAN Sync (`v6.5.0`)

Located at **`/media` → `Backup, Restore & LAN Sync (v6.5)`**:

- **Ed25519-Signed Portable Snapshots (`.zip`)**:
  - Exports `DATABASE_EXPORT.json` (full SQLite workspace + sanitized `kv_settings`), Digital Twin cast portraits (`digital_twins/`), Playbooks/EDLs/Premiere Manifests (`docs/`), `RESTORE_GUIDE.md`, and `SNAPSHOT_MANIFEST.json`.
  - **Automatic Secret Redaction**: Any API keys, tokens, or secrets (`api_key`, `secret`, `token`, `password`, `private_key`, `seed_hex`) are automatically stripped before writing to disk so portable archives can be stored safely offline.
- **Offline Cryptographic Verification & Safe Restore**:
  - Clicking **Verify** checks `ZIP SHA-256`, `Manifest Hash`, `Ed25519 Signature`, and `DATABASE_EXPORT.json State Hash` offline — blocking any tampered archive before restore.
  - Clicking **Safe Restore (Merge)** restores missing or cleared studio state cleanly without clobbering newer local settings.
- **Multi-Machine LAN Studio QR Access**:
  - Automatically detects your local Wi-Fi IPv4 address (`http://<lan-ip>:<port>/media`) and renders two live QR codes: **Media Studio** and your **Latest Premiere Screening Room** for zero-install phone, iPad, or second-workstation review.
  - To enable LAN Wi-Fi connections from other devices on your network, start FRAYMUS with:

```bash
HOST=0.0.0.0 PORT=3002 npm start
```

![Portable Snapshots, Cold-Backup and LAN QR Sync](screenshots/78-backup-restore-lan-sync-v65.png)

---

## 6. Sovereign Render Queue, Overnight Scheduler & 8-Point Self-Diagnostics (`v6.6.0`)

Located at **`/media` → `Render Queue & Diagnostics (v6.6)`**:

- **8-Point Local Stack Self-Diagnostics**:
  - Verifies **Node.js & SQLite WAL**, **FFmpeg & FFprobe**, **Python `edge-tts` (`python -m edge_tts`)**, **NVIDIA RTX GPU (`nvidia-smi`)**, **Local RTX ComfyUI (`SDXL` / `Wan2.2` / `ACE-Step`)**, **Local Ollama LLM**, **Blender 5.3 Headless 3D**, and a live **Ed25519 Sign+Verify Cryptographic Round-Trip** (`fx_id`).
  - Displays an instant Readiness Score (`e.g. 88% Ready · 7/8 Live`) with actionable remediation hints for any optional offline engine.
- **4 Guided 1-Click Starter Blueprints**: Drop ready-to-run starter productions (`High-CTR Thumbnail Pack`, `9:16 Viral Shorts Drop`, `Ed25519 Cold Backup Snapshot`, `Full 6-Stage Launch Empire`) directly into the background queue in a single click.
- **GPU-Safe Serial Priority Background Worker**:
  - Executes queued pipelines strictly one-at-a-time by `(Priority P1..P3, FIFO)` so local GPU VRAM never thrashes or OOMs overnight.
  - Supports **Pause / Resume Worker**, **Cancel**, **Retry**, **Live SSE Telemetry** (`/api/media/render-queue/events`), SQLite job history, and optional **HMAC-SHA256 Signed Completion Webhooks**.

![Sovereign Render Queue and 8-Point Self-Diagnostics](screenshots/79-render-queue-diagnostics-v66.png)

---

## 7. Wave 1 — SVA v2.1 Security Hub, Calibrated Epistemic Judge, 14-Attack Lab & Stdio MCP Server (`v6.7.0`)

Located at **`/media` → `SVA v2.1 Security & Epistemic Judge (v6.7)`**:

- **4-Layer Defense-in-Depth Scanners**:
  - **Split-Token StreamSeal**: Reassembles secret fragments across chunk boundaries so split API keys or credentials cannot slip past streaming filters.
  - **Unicode Stego Scrubber**: Strips hidden Unicode Tag blocks (`U+E0000..E007F`), Variation Selectors (`U+FE00..FE0F`), and zero-width characters (`\p{Cf}`).
  - **Spoken-PII Voice Shield**: Detects and masks spoken digits, card numbers, SSNs, emails, and phones in voice transcripts before downstream synthesis or publishing.
  - **L0 Static CVE Sandbox Scanner**: Flags `eval`, child-process shell injection, path traversal, SQL injection, and SSRF patterns in generated code before execution.
- **Calibrated Epistemic Judge (`<=82%` Confidence Cap)**: Scores claims against **4 named failure modes** (overconfidence, unsupported precision, missing provenance, unverified extrapolation) and caps raw confidence so outputs never overclaim certainty.
- **14-Attack Adversarial Red-Team Lab**: Replays 14 real adversarial attack vectors live (`14/14 BLOCKED`) to verify every defense layer on demand.
- **Open Agentic Web & Stdio MCP Server**: Serves machine-discoverable `GET /.well-known/agent-card.json` and `GET /agent-manifest.json`, plus ships a standalone **6-Tool Stdio MCP Server** (`node server/sva-mcp.mjs`) ready for Claude Desktop, Cursor, and Windsurf.

![SVA v2.1 Security Hub and Epistemic Judge](screenshots/80-sva-security-epistemic-judge-v67.png)

---

## 8. Wave 2 — Pro Layer Thumbnail Forge, Physical Merch Stencil Studio (`.svg`/`.stl`) & `2-Bit Game Boy` Recipes (`v6.8.0`)

Located at **`/media` → `Creative Forge, Merch & 2-Bit (v6.8)`**:

- **Pro Layer Thumbnail Forge**: Adds 4 editorial/growth presets (including `proof-stat-phones`) with an explicit **`EXAMPLE - REPLACE` Honesty Guardrail** whenever sample revenue/metric placeholders are detected.
- **Physical Merch & Stencil Studio**: Converts any local Vault portrait or visual asset into fabrication-ready deliverables:
  - **Vinyl Cutter `.svg`** (clean high-contrast vector paths)
  - **Mirrored HTV Heat-Transfer `.png`/`.svg`** (horizontally flipped for iron-on vinyl presses)
  - **4-Panel Warhol Pop-Art `.png`** (classic quad chromatic grid)
  - **Watertight 3D-Printable Relief `.stl`** (real binary/ASCII heightmap mesh ready for PrusaSlicer / Bambu Studio)
- **`2-Bit Game Boy` & Motion Comic Video Recipes**: Renders classic 4-shade Game Boy LCD (`#0f380f`–`#9bbc0f` Bayer dither) and Motion Comic Halftone clips paired with a transparent **`ai_tools_log.txt`** disclosure manifest.

![Creative Forge, Physical Merch STL and 2-Bit Recipes](screenshots/81-creative-forge-merch-2bit-v68.png)

---

## 9. Wave 3 — Client Discovery Copilot, Public `/intake` Funnel, Owned Agent `.zip` Factory & ECS Board (`v6.9.0`)

Located at **`/media` → `Agency Factory, Leads & ECS (v6.9)`** and public **`GET /intake`**:

- **Zero-Login Public Lead Funnel (`GET /intake?src=...` + `POST /api/leads`)**: Embeddable intake form protected by an invisible honeypot field and per-IP rate limiting; automatically classifies incoming leads into **Tier A / B / C** opportunities, drafts personalized outreach, and supports **1-Click Promote** straight into `/engagements`.
- **Owned Standalone Node.js Agent Workspace `.zip` Factory**: Generates a 100% client-owned, zero-dependency Node.js agent workspace (`package.json`, `agent.mjs`, `agent.test.mjs`, `RUNBOOK.md`, `MANIFEST.json`) sealed in a pure-Node `.zip` with zero recurring SaaS lock-in.
- **Data-Driven ECS Mission Audit Board**: Deterministic fixed-timestep Entity-Component-System board tracking active deliveries with reproducible SHA-256 state checksums.

![Agency Factory, Discovery Copilot and ECS Board](screenshots/82-agency-factory-ecs-v69.png)

---

## 10. Wave 4 — Regression-Gated Think Loop, Measured Model Pool, Offline Cited Knowledge & Pinned-Key RFC 6962 Merkle Vault (`v7.0.0`)

Located at **`/media` → `Think Loop, Model Pool & RAG (v7.0)`**:

- **Regression-Gated Think & Self-Repair Loop**: Runs `1. COMPILE & RUN → 2. REWRITE → 3. REPLAY → 4. COMMIT` against a persisted operator table and verified goal suite — automatically **rolling back** any candidate rewrite that breaks even a single prior verified goal.
- **Measured Model-Pool Latency Router & Evidence-Citing Goal Engine**: Probes local backends live (`FRAYMUS Local Deterministic Core`, `Local RTX ComfyUI`, `Local Ollama`), routes to the fastest `ACTIVE` pool node, and proposes prioritized operational goals backed by live database evidence and explicit `"Done when:"` verification criteria.
- **Offline Cited Knowledge Base (8s Circuit Breaker)**: Indexes local repo docs (`README.md`, `docs/*.md`) plus ingested custom notes, answers queries with inline `[1]..[N]` section citations in milliseconds, and refuses ungrounded answers instead of hallucinating.
- **Pinned-Key Ed25519 + RFC 6962 Binary Merkle Vault**: Builds a true RFC 6962 binary Merkle tree over vault deliverables, verifies per-file inclusion proofs, and enforces pinned Agency Ed25519 public-key verification (rejecting unpinned or small-order keys).

![Wave 4 Intelligence Loop, Measured Model Pool, Cited Knowledge and Merkle Vault](screenshots/83-intelligence-loop-merkle-v70.png)

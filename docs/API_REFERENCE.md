# FRAYMUS Logic Agent (`v8.3.0` Grand Touring) — Complete HTTP, SSE & MCP API Reference

Base URL (default): `http://127.0.0.1:3001` (or `PORT=3002` during studio sessions).  
All JSON responses return `Cache-Control: no-store`. If `FRAYMUS_ACCESS_KEY` is configured, pass `X-Fraymus-Key: <key>` (or `Authorization: Bearer <key>`).

---

## 1. Core System, Health, Open Agentic Web & Static Media

| Method & Route | Description |
| :--- | :--- |
| `GET /api/health` | Returns `{ ok, app, version: "8.3.0", sva_gate, fx_id, membrane_enabled, provider, model, auth_required }` |
| `GET /showcase` | **v8.3** Zero-login Obsidian & Champagne-Gold Public Sovereign Creator Showcase & Portfolio Hub auto-populated from SQLite vault |
| `POST /api/media/creator-vault/:id/viral-whisper-shorts` | **v8.2** Runs local `faster-whisper` STT + Viral `9:16` Shorts extraction (`CHAPTERS.txt` + `.zip`) scored directly from real spoken transcript |
| `GET /api/media/apex-cockpit/summary` · `POST .../emissions` · `/roadside` | **v8.0 (Grand Touring)** Live RTX/Engine Telemetry Cluster, Auto-Drive Co-Pilot, Owner Registration Passport, 6-Point Ed25519 Emissions Certificate & 1-Click Roadside Assistance Doctor |
| `POST /api/media/creator-vault/:id/extract-frame` · `/promote-twin` · `/captions` · `/publish-premiere` | **v7.2** Exact-timestamp crop portrait extractor, real-footage Digital Twin promoter, `ffmpeg silencedetect` `.vtt/.srt` captioner & 1-click Multilingual `/premiere/:slug` global publisher |
| `GET /api/media/creator-vault/context` · `POST .../ingest` · `/ingest-starter` · `/benchmark` · `DELETE .../creator-vault/:id` | **v7.1** Sovereign Creator Vault Importer (`yt-dlp` ingest + `<=12s` vocal/voice clips & hero frames) & 4-Studio Real-Content Benchmark |
| `GET /.well-known/agent-card.json` · `/agent-manifest.json` | **v6.7 (Wave 1)** Open Agentic Web machine-readable agent discovery card & signed capability manifest |
| `node server/sva-mcp.mjs` | **v6.7 (Wave 1)** Standalone 6-Tool Stdio MCP Server (`sva_screen_text`, `sva_voice_shield`, `sva_scan_cve`, `sva_epistemic_judge`, `sva_adversarial_lab`, `sva_agent_card`) |
| `GET /api/media-files/:filename` | Streams generated `.mp4`, `.mp3`, `.wav`, `.png`, `.jpg`, `.svg`, `.stl`, `.srt`, `.vtt`, `.txt`, `.glb`, `.blend`, `.html`, `.zip`, `.json` assets from `data/media/` with full RFC 7233 **HTTP `206 Partial Content`** byte-range seeking (`Accept-Ranges: bytes`, `Content-Range`) |
| `GET /api/export` | Exports complete SQLite workspace snapshot (runs, ledger, fleet, workflows, bus, media, code, engagements, skills) |
| `GET /api/settings` / `PATCH /api/settings` | Read or update provider config, Privacy Membrane settings, and local endpoints |
| `POST /api/settings/test-provider` | Verifies connectivity to active AI provider (`local`, `ollama`, `openai`, `anthropic`, `gemini`, `openrouter`, `custom`) |

---

## 2. Waves 1–4 Sovereign Expansion (`v6.7.0` → `v7.0.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/intelligence-loop/context` | **v7.0 (Wave 4)** Returns `{ think_state, model_pool, proposed_goals, merkle_vault }` |
| `POST /api/media/intelligence-loop/think` | **v7.0** Runs Regression-Gated Think & Self-Repair Loop (`compile → run → miss → rewrite → replay → commit`; rolls back on any prior-goal regression) |
| `POST /api/media/intelligence-loop/model-pool` | **v7.0** Live-probes local Deterministic Core, RTX ComfyUI & Ollama latencies and selects fastest `ACTIVE` pool node |
| `POST /api/media/intelligence-loop/knowledge/query` · `/ingest` | **v7.0** Queries local repo docs + custom notes under an 8s circuit breaker with inline `[1]..[N]` citations (refuses ungrounded answers), or ingests a new local knowledge note |
| `POST /api/media/intelligence-loop/merkle` | **v7.0** Builds & verifies Pinned-Key Ed25519 + RFC 6962 binary Merkle tree and per-file inclusion proof (rejects unpinned/small-order keys) |
| `GET /intake` · `POST /api/leads` | **v6.9 (Wave 3)** Public zero-login Lead Intake HTML Funnel (`?src=...`) + honeypot/per-IP rate-limited lead capture with Tier A/B/C opportunity classification |
| `GET /api/media/agency-factory/context` · `POST .../leads/:id/promote` | **v6.9** Lists Discovery Copilot leads, owned agent bundles & ECS state; promotes any lead straight into `/engagements` |
| `POST /api/media/agency-factory/export-agent` · `POST .../ecs/tick` | **v6.9** Exports a 100% client-owned standalone Node.js Agent Workspace `.zip` (`0` lock-in, with `agent.mjs`, `agent.test.mjs`, `RUNBOOK.md`) or steps the deterministic fixed-timestep ECS Mission Board |
| `GET /api/media/creative-forge/context` | **v6.8 (Wave 2)** Returns Pro Thumbnail presets (`proof-stat-phones`), Physical Merch targets, `2-Bit Game Boy` / Motion Comic video recipes & generated forge assets |
| `POST /api/media/creative-forge/thumbnail` · `/merch` · `/video-recipe` | **v6.8** Generates layered thumbnails (with `EXAMPLE - REPLACE` guardrail), physical merch packs (Vinyl `.svg`, Mirrored HTV `.png`/`.svg`, 4-Panel Warhol `.png`, watertight 3D Relief `.stl`), or `2-Bit Game Boy` / Comic videos + `ai_tools_log.txt` |
| `GET /api/media/sva-hub/context` | **v6.7 (Wave 1)** Returns SVA v2.1 Security Hub config, Open Agentic Web card metadata & Stdio MCP launch snippet |
| `POST /api/media/sva-hub/inspect` · `/epistemic-judge` · `/adversarial-suite` | **v6.7** Runs 4-layer defense scanner (Split-Token StreamSeal, Unicode Stego, Spoken-PII Voice Shield, L0 CVE Scanner), Calibrated Epistemic Judge (`<=82%` cap, `4` failure modes), or 14-Attack Adversarial Red-Team Lab (`14/14 Blocked`) |

---

## 3. Render Queue & Diagnostics (`v6.6.0`), Backup & LAN Sync (`v6.5.0`), Ops (`v6.4.0`), Launch Empire (`v6.3.0`) & NLE (`v6.2.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/render-queue/context` | Returns `{ diagnostics, starters (4), job_types (5), paused, running_job_id, stats, jobs }` |
| `POST /api/media/render-queue/diagnostics` | Runs fresh 8-point Local Stack Self-Diagnostics (Node/SQLite, FFmpeg, `edge-tts`, RTX GPU, ComfyUI, Ollama, Blender, Ed25519 sign/verify self-test) |
| `POST /api/media/render-queue/enqueue` | Body: `{ title, job_type ("ctr-lab"\|"viral-clips"\|"nle-stitch"\|"studio-snapshot"\|"launch-empire"), priority (1..3), params?, webhook_url?, run_sync?, auto_start? }` → `201 { job, jobs }` |
| `POST /api/media/render-queue/pause` | Body: `{ paused: boolean }` → Pauses or resumes the serial GPU-safe background worker |
| `GET /api/media/render-queue/events` | Live SSE stream of worker lifecycle events (`job_enqueued`, `job_started`, `job_completed`, `job_failed`, `queue_paused`) |
| `POST /api/media/render-queue/:id/retry` · `/cancel` · `DELETE /api/media/render-queue/:id` | Re-queue, cancel queued job, or delete job record |
| `GET /api/media/backup-sync/context` | Returns `{ agency_fx_id, db_size_kb, counts, snapshots, lan: { lan_ip, studio_url, studio_qr_data_url, latest_premiere_url, premiere_qr_data_url } }` |
| `POST /api/media/backup-sync/snapshot` | Body: `{ label?, include_digital_twins?, include_playbooks_edls? }` → `201 { snapshot }` (Ed25519-signed portable `.zip` with automatic API secret redaction) |
| `POST /api/media/backup-sync/:id/verify` | Verifies ZIP SHA-256, Manifest Hash, Ed25519 Signature & State Hash offline → `200 { verification }` |
| `POST /api/media/backup-sync/:id/restore` | Body: `{ mode: "merge" \| "replace" }` → Verifies Ed25519/SHA-256 first, then restores sanitized studio settings → `200 { restored }` |
| `DELETE /api/media/backup-sync/:id` | Deletes snapshot archive, manifest, and index record |
| `GET /api/media/distribution-command/context` | Returns `{ platforms (5), empire_runs, premiere_rollup, dispatches, telemetry, vault }` |
| `GET /api/media/distribution-command/telemetry` | Live probe of NVIDIA RTX GPU (`nvidia-smi` VRAM/Temp/Util), host CPU/RAM/SQLite DB, ComfyUI, Ollama, Blender & Vault storage |
| `POST /api/media/distribution-command/dispatch` | Body: `{ empire_run_id?, premiere_slug?, title?, platforms, scheduled_date?, webhook_url?, webhook_secret?, dry_run? }` → `201 { dispatch }` (5-platform copy, HMAC-SHA256 + Ed25519 signed webhook delivery/dry-run & Distribution Bundle `.zip`) |
| `POST /api/media/distribution-command/vault/prune-temp` | Safely removes orphaned temporary render artifacts (`*_temp*`, `*_norm_*`, `*_raw_*`, `*_slate*`) while strictly protecting all published Premiere & Launch Empire files |
| `DELETE /api/media/distribution-command/vault/:filename` | Deletes an unprotected vault file (returns `409 Conflict` for protected Premiere/Empire deliverables) |
| `DELETE /api/media/distribution-command/:id` | Deletes a saved distribution dispatch record |
| `GET /api/media/launch-empire/context` | Returns `{ presets (3), languages (7), reframe_modes (2), transitions (3), finish_grades (3), available_videos, digital_twins, runs }` |
| `POST /api/media/launch-empire/run` | Body: `{ launch_id?, preset_id?, title, channel_name, client_name, campaign_script, source_mode ("auto-stitch"\|"existing-video"), source_video_url?, clips?, resolution, transition, finish_grade, clip_count (1..3), reframe_mode, target_languages, voice_gender, avatar_twin_id?, include_neural_twin_pip?, offline_only? }` → `201 { run }` (all 6 stages, Master MP4, Viral `9:16` Shorts + `CHAPTERS.txt`, Global Dubs + `.vtt`, 3× CTR Thumbnails + 5 Titles, verified `/premiere/:slug` portal, `LAUNCH_PLAYBOOK.md` & unified Empire `.zip`) |
| `GET /api/media/launch-empire/:id/events` | Live SSE telemetry stream emitting stage start/done events (`stage: 1..6`, `detail`, `duration_ms`) |
| `DELETE /api/media/launch-empire/:id` | Deletes a saved Launch Empire campaign run |
| `GET /api/media/nle-stitcher/context` | Returns `{ transitions (3), finish_grades (3), resolutions (2), available_videos, digital_twins, renders }` |
| `POST /api/media/nle-stitcher/render` | Body: `{ title, resolution ("1080p"\|"720p"), transition ("hard-cut"\|"crossfade"\|"dip-black"), transition_sec, finish_grade ("clean-broadcast"\|"de-ai-cinema-lut"\|"tv-broadcast-finish"), clips: [{ filename, in_sec, out_sec, label? }], include_twin_pip?, twin_id?, include_music_bed?, music_mood?, offline_only? }` → `201 { render }` (`1080p`/`720p` Master MP4 at `-14 LUFS`, `TIMELINE_EDL.json`, GlyphSmith Ed25519 `fx_id` & Master Kit `.zip`) |
| `DELETE /api/media/nle-stitcher/:id` | Deletes a saved NLE Timeline Stitcher render |
| `GET /api/media/cartoon-bible/context` | Returns `{ presets (3), default_cast (2), default_script, runs }` |
| `POST /api/media/cartoon-bible/compile` | Compiles 5 portable `SKILL.md` files + `references/visual-style.md` (`STYLE` vs `FINISH`), Outfit-Only `@image1` prompt & Empty `2.0m` Location Plate prompt |
| `POST /api/media/cartoon-bible/produce` | Synthesizes locked voices (+ Robot Bandpass DSP), auto-times hard-cut beats via `ffprobe`, renders Broadcast `FINISH` MP4 + `3s` Tail Continuity (`-sseof -3`) + Empty Plate + 5-Skill `.zip` → `201 { run }` |
| `DELETE /api/media/cartoon-bible/:id` | Deletes a saved 5-Skill Show Bible run |
| `GET /api/media/trailer/context` | Returns `{ soundtracks (3), default_shots (4), runs }` |
| `POST /api/media/trailer/compile` | Compiles 8-Block Multi-Shot Sequence (`[GOAL]..[MAINTAIN CONSISTENCY]`), 2-View `18%` Gray Prop prompt & Location-Without-Reference text prompt |
| `POST /api/media/trailer/draft` | Renders Music-First `480p` Draft MP4 + 2-View `18%` Gray Prop Sheet + Phone-Speaker Bandpass Dialogue (`-14 LUFS`) → `201 { run }` |
| `POST /api/media/trailer/:id/patch-shot` | Body: `{ shot_num, critique_note }` → Patches ONLY target `[SHOT N]` block without altering locked cast/prop refs |
| `POST /api/media/trailer/:id/finalize` | Upscales approved Draft to `1920×1080` + De-AI Optical Depth/LUT Finishing Pass + Master Kit `.zip` |
| `DELETE /api/media/trailer/:id` | Deletes a saved Trailer Architect run |
| `GET /api/media/ad-multiplier/context` | Returns `{ lookbooks (4), platform_modes (2), default_skus (3), available_videos, packs }` |
| `POST /api/media/ad-multiplier/blueprint` | Runs Zero-Subject Style Block validator, Swappable Mood Levers, SHA-256 SKU dedupe & Shot-Scale Typography Guardrail |
| `POST /api/media/ad-multiplier/produce` | Renders `4:5` Product Sheet (`@Image1`), `@Image2` Front Label Authority PNGs, and exact-ms trimmed (`-an` + Master Audio re-mux) SKU Variant MP4s + `.zip` → `201 { pack }` |
| `DELETE /api/media/ad-multiplier/:id` | Deletes a saved Ad Multiplier pack |
| `GET /api/media/music-video/context` | Returns `{ style_presets (4), default_cast (3), digital_twins, available_videos, runs }` |
| `POST /api/media/music-video/blueprint` | Compiles Multi-Voice lyrics, Suno `Exclude Styles` guard, `6-Panel A-Pose` & `8mm` Fisheye Swap prompts, and BPM-grid cut timing plan |
| `POST /api/media/music-video/produce` | Synthesizes Isolated Vocal-Only Stem + `<=15s` Lip-Sync Chunks + BPM Beat Track + 6-Panel Contact Sheet + BPM-Grid Beat-Synced Master MP4 (`-14 LUFS`) + `.zip` → `201 { run }` |
| `DELETE /api/media/music-video/:id` | Deletes a saved Music Video Director run |

---

## 3. Clone Timeline Director (`v5.6.0`) & AI Influencer Realism Lab + Voice Lock (`v5.5.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/clone-director/context` | Returns `{ use_cases (5), gaze_presets (4), digital_twins, voices, runs }` |
| `POST /api/media/clone-director/outfit-anchor` | Body: `{ twin_id, outfit_description, outfit_image_url? }` → Binds Dual-Anchor Face (`@image_1`) + Full-Body Outfit Lock (`@image_2`) onto a Digital Twin |
| `POST /api/media/clone-director/compile` | Body: `{ twin_id, use_case_id, gaze_preset_id, script_text, duration_sec, aspect, inject_pauses, i2v_shortcut }` → Returns live 8-Section Verbatim Timeline Prompt (`FORMAT..ACTION`), `[pause]` script & `<=13s` chunk plan |
| `POST /api/media/clone-director/produce` | Body: same as `/compile` + `{ voice_id, offline_only }` → `201 { run }` with `<=13s` `.mp3` Audio Reference Chunks, Dual-State RTX Neural Twin Clone Preview MP4 (`-14 LUFS`), GlyphSmith `fx_id` & Timeline Kit `.zip` |
| `DELETE /api/media/clone-director/:id` | Deletes a saved Clone Timeline Director run |
| `GET /api/media/realism-lab/context` | Returns `{ intake_questions (9), skin_anchors (6), ambience_presets, comfy_online, digital_twins, available_videos, personas, voice_locks }` |
| `POST /api/media/realism-lab/compile-prompt` | Body: `{ answers }` → Runs Anti-AI Vocabulary Rewriter (`"freckles"` → `"melanin clustering"`) + 6 Skin Imperfection Anchors + 3-Layer Lived-In Room + Anti-Plastic Negative Prompt |
| `POST /api/media/realism-lab/persona` | Body: `{ name, answers, apply_phone_24mm_fx, use_rtx_sdxl, save_as_twin, offline_only }` → `201 { persona }` with Raw + `24mm` Phone-Cam Optical FX portraits, optional Digital Twin Vault registration, GlyphSmith `fx_id` & `.zip` |
| `POST /api/media/realism-lab/voice-lock` | Body: `{ title, script_text, voice_id, speech_enhance_mix (0.75..0.90), ambience_preset, source_video_url?, offline_only }` → `201 { voice_lock }` with 4-Stage Spectral Enhance + Locked Voice + Procedural Ambience + `-14 LUFS` MP3/MP4 |
| `DELETE /api/media/realism-lab/personas/:id` · `DELETE /api/media/realism-lab/voice-locks/:id` | Deletes a saved UGC Realism Persona or Voice Lock session |

---

## 3. CTR Thumbnail A/B Lab (`v5.4.0`), Split-Screen Reaction (`v5.3.0`) & Channel Batch Autopilot (`v5.2.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/ctr-lab/context` | Returns `{ ollama_online, ollama_model, available_videos, digital_twins, packs }` |
| `POST /api/media/ctr-lab/generate` | Body: `{ topic, channel_name, source_video_url, avatar_twin_id, offline_only }` → `201 { pack }` with 3 `1280×720` Thumbnail PNGs, 5 scored viral titles, GlyphSmith `fx_id` & `.zip` |
| `DELETE /api/media/ctr-lab/:id` | Deletes a saved CTR A/B pack |
| `GET /api/media/reaction/context` | Returns `{ layouts (3), themes (3), available_videos, digital_twins, renders }` |
| `POST /api/media/reaction/render` | Body: `{ title, demo_video_url, commentary_script, layout_id, theme_id, avatar_twin_id, include_music_bed, offline_only }` → `201 { render }` (`1280×720` Wireframe Reaction MP4 with Dual-State RTX Twin + `-14 LUFS`) |
| `DELETE /api/media/reaction/:id` | Deletes a saved Split-Screen Reaction render |
| `GET /api/media/channel-batch/context` | Returns `{ ideas (10), palettes (4), cadences (3), batches }` |
| `POST /api/media/channel-batch/run` | Body: `{ batch_id?, channel_name, idea_ids (1..7), cadence, duration_sec, aspect, palette_id, use_rtx_anchor, auto_dub_languages, offline_only }` → `201 { batch }` with Publishing Calendar, `UPLOAD_SCHEDULE.csv`, GlyphSmith `fx_id` & `.zip` |
| `GET /api/media/channel-batch/:id/events` | Live SSE progress stream per scheduled episode |
| `DELETE /api/media/channel-batch/:id` | Deletes a saved channel batch |

---

## 3. 8-Bit Retro Game Edutainment & Last-Frame Chain (`v5.1.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/pixel-explainer/context` | Returns `{ ideas (10), palettes (4), ollama_online, ollama_model, comfy_online, comfy_has_sdxl, comfy_has_wan22, runs }` |
| `POST /api/media/pixel-explainer/ideas` | Body: `{ niche, offline_only }` → Generates fact-grounded science/tech idea matrix via local Ollama (or curated matrix) |
| `POST /api/media/pixel-explainer/plan` | Body: `{ idea, duration_sec (10\|20\|30), aspect ("9:16"\|"16:9"), palette_id }` → Compiles 4-beat arc, Accuracy Guardrail, Anchor Prompt & 2s Beat-Sheet Scene Prompts |
| `POST /api/media/pixel-explainer/produce` | Body: `{ idea_id, custom_idea?, duration_sec, aspect, palette_id, use_rtx_anchor, use_wan22_motion, burn_retro_hud, include_chiptune_bed, offline_only }` → `201 { run }` with RTX Nearest-Neighbor Anchor, `chain_links` (`ffmpeg -sseof -0.1` Saved End-Frames), procedural NES Chiptune WAV, `-14 LUFS` Master MP4, GlyphSmith `fx_id` & `.zip` Kit |
| `DELETE /api/media/pixel-explainer/:id` | Deletes a saved 8-bit explainer run → `{ deleted, items }` |

---

## 3. Viral Clip Extractor & Chapter Splitter (`v5.0.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/clips/context` | Returns `{ reframe_modes, ollama_online, ollama_model, available_videos, packs }` |
| `POST /api/media/clips/extract` | Body: `{ title, source_video_url, script_text, clip_count (1..3), reframe_mode ("blurred-pillars" \| "center-crop"), burn_hook_banner, offline_only }` → `201 { pack }` with 3 vertical `720×1280` `9:16` MP4s, hook scores, hashtags, `chapters_url` (`CHAPTERS.txt`), `zip_url`, and GlyphSmith `fx_id` |
| `DELETE /api/media/clips/:id` | Deletes a saved Viral Drop Pack → `{ deleted, items }` |

---

## 3. Global Multi-Language Auto-Dubbing & Neural Twin Lip-Sync (`v4.7.0`–`v4.9.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/dubbing/context` | Returns `{ languages (7), ollama_online, ollama_model, available_videos, digital_twins, runs }` |
| `POST /api/media/dubbing/run` | Body: `{ title, source_video_url, source_script, target_languages: ["es","fr","ja",...], voice_gender ("male"\|"female"), burn_subtitles, include_music_bed, band_lesson, include_neural_twin_pip, avatar_twin_id, pip_position ("bottom-right"\|"bottom-left"), offline_only }` → `201 { run }` with localized `.mp4`, `.srt`, `.mp3`, `neural_twin_retime` span metadata, `zip_url`, and GlyphSmith `fx_id` |
| `DELETE /api/media/dubbing/:id` | Deletes a saved Global Dub Pack → `{ deleted, items }` |

---

## 4. Multilingual Sovereign Premiere Screening Rooms (`v4.1.0`–`v4.8.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /premiere/:slug` | Serves standalone zero-login **Multilingual Screening Room HTML** (In-Player Language Switcher, `CC ON · WebVTT` toggle, Release Kit `.zip`, offline SHA-256/Ed25519 verification & Client Sign-Off) |
| `GET /api/media/premieres` | Lists all published Premiere Portals `{ items }` |
| `POST /api/media/premieres/publish` | Body: `{ run_id?, dub_run_id?, client_name, notes, create_engagement }` — hashes all deliverables (`SHA-256`), generates `.vtt` tracks, signs Ed25519 + GlyphSmith manifest, builds `.zip` Release Kit → `201 { portal }` |
| `POST /api/media/premieres/:slug/verify` | Offline audit re-hashing every file on disk (`SHA-256`) + Ed25519 & GlyphSmith check → `{ ok, checked_count, checked_files, signature_valid, glyph_valid, all_files_intact }` |
| `POST /api/media/premieres/:slug/feedback` | Body: `{ reviewer_name, verdict ("approved_for_launch"\|"revision_requested"), notes }` → `{ portal, feedback }` |
| `DELETE /api/media/premieres/:slug` | Removes a published Premiere Portal |

---

## 5. Live Virtual Broadcast Switcher (`v4.3.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/switcher/context` | Returns broadcast layouts, default cues, vault video/audio sources, `neural_twin_loop_url` (`CAM 2` auto-routing), and saved recordings |
| `POST /api/media/switcher/record` | Renders multi-cue `1280×720 @ 30fps` Program MP4 with burned `LIVE STUDIO` bug, lower-third chyrons, scrolling ticker, `-14 LUFS` audio & EDL JSON |
| `DELETE /api/media/switcher/recordings/:id` | Deletes a saved broadcast recording |

---

## 6. Multi-Track Broadcast Audio Mastering & Foley DAW (`v4.2.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/audio-master/context` | Returns 5 Foley presets, EBU R128 loudness profiles, sidechain ducking presets, Band lessons, voices, vault media, and saved masters |
| `POST /api/media/audio-master/foley` | Synthesizes standalone 44.1kHz stereo procedural Foley WAV + 64-bar PCM waveform peaks |
| `POST /api/media/audio-master/mix` | Mixes 3-track Dialogue + sidechain-ducked Music + Foley → EBU R128 MP3, 4-lane real PCM waveforms, GlyphSmith seal & optional MP4 video re-mux |
| `DELETE /api/media/audio-master/:id` | Deletes a saved Audio Master session |

---

## 7. Autonomous 6-Stage Film Director Agent (`v4.0.0`)

| Method & Route | Request / Response |
| :--- | :--- |
| `GET /api/media/director-agent/runs` | Lists pipeline modes (`product-3d-launch`, `cinema-film`, `cartoon-episode`), local GPU/Blender status, presets, and saved Premiere runs |
| `POST /api/media/director-agent/run` | Executes 6-stage autonomous production (supports `include_neural_twin_pip`, `avatar_twin_id`, `queue_approval`, `offline_only`) → `201 { run }` |
| `GET /api/media/director-agent/runs/:id/events` | Real-time SSE progress stream across stages 1–6 |
| `DELETE /api/media/director-agent/runs/:id` | Deletes a saved Autonomous Film Director run |

---

## 8. Digital Twin Vault, RTX Neural Loops & Broadcast Suite (`v2.7`–`v4.6`)

| Method & Route | Description |
| :--- | :--- |
| `GET /api/media/avatar/twins` / `POST /api/media/avatar/twins` / `DELETE /api/media/avatar/twins/:id` | Manage Digital Twins and pixel-locked facial landmarks (`mouthX`, `mouthY`, `mouthW`, `eyesY`, `jawDrop`, `eyewearMode`) |
| `POST /api/media/avatar/twins/:id/neural-loop` | Generates & caches seamless 6s boomerang RTX `Wan 2.2 TI2V 5B` loops (`state: "talking" \| "idle" \| "both"`) |
| `POST /api/media/avatar/backdrop` | 100% Face-Locked RTX SDXL background-only studio swap |
| `POST /api/media/avatar/stylize` | Local RTX ComfyUI `img2img` stylization (`Executive`, `Cyber`, `Anime XL`, `3D Twin`) |
| `POST /api/media/avatar/voice-upload` | Ingest live mic recording or WAV/MP3 and extract 20Hz acoustic formant visemes |
| `POST /api/media/avatar/speak` / `/render` / `/twin-video` / `/green-composite` | Viseme timelines, 30fps Avatar Broadcast MP4, Wan 2.2 talking-head MP4, and `#00FF00` green-screen video compositing |
| `POST /api/media/band/jam` | Fraymus-Band 4-musician listening-clock entrainment groove → 44.1kHz stereo WAV |
| `POST /api/media/glyphsmith/stamp` / `/verify` | Invisible Ed25519 variation-selector emoji steganography (`U+FE00..FE0F` / `U+E0100..E01EF`) |

---

## 9. Pro Video Studio, Blender 5.3, Phone-Cam QR, World Bible, Sequencer, 3D Parts, Showrunner & Social (`v2.6`–`v3.9`)

| Method & Route | Description |
| :--- | :--- |
| `GET/POST /api/media/projects` · `/shots/:idx/render` · `/shots/:idx/upload` · `/render-all` · `/assemble` · `/events` | Pro Interactive Video Studio with SSE progress, RTX SDXL/Animagine/Wan 2.2 shots, ACE-Step music, and Speech-Reactive Dual-State Neural Twin PiP |
| `GET /phone-cam` · `POST /api/media/blender/phone/session` · `/:id/pose` · `/:id/take` · `/:id/events` · `/:id/addon.py` | LAN QR-Code Phone Gyro-to-Blender Mobile Viewfinder + live Blender 5.3 GUI add-on |
| `POST /api/media/blender/previz` · `/live-action` · `POST /api/media/director/prompt` | Headless Blender 5.3 Previz, Blender→RTX Live-Action, and 10-Block Director Prompt Compiler |
| `GET /api/media/sheets` · `POST /api/media/sheets/character` · `/location` · `DELETE /:id` | 3-Panel `18% Gray` Character Turnaround Sheets & 4-Panel `16:9` Location Reference Sheets |
| `GET/POST /api/media/cinema/sequences` · `PATCH /:id/shots` · `POST /:id/shots/:idx/render` · `/:id/assemble` · `/:id/verify` | Director's NLE Cinema Sequencer, Dual Start→End RTX Sweep, `2.39:1` Cinemascope master & offline Ed25519 audit |
| `GET /api/media/parts/builds` · `POST /ortho-sheet` · `/audit` · `/build` · `/judge` · `/:id/film` | Blender-by-Parts (`<2ms` Arithmetic Inspector → Headless Blender `.glb`/`.blend` → Interactive Three.js HTML → Cinema Filming) |
| `GET /api/media/showrunner/context` · `POST /style` · `/episode` | Master Style DNA synthesis & Multi-Character Voice-Locked Episodes with 3s Tail Continuity |
| `GET /api/media/distribution/context` · `POST /coverage/generate` · `/broll/generate` · `/social/export-pack` | 4-Angle Camera Coverage Sheets, 7-Element UGC Product B-Roll & 1-Click `16:9` / `9:16` / `1:1` Social Multi-Export |

---

## 10. Logic Chain, Fleet, Ollama, SVA-Gate, Webhooks, Code & Engagements (`v1.0`–`v2.5`)

| Method & Route | Description |
| :--- | :--- |
| `POST /api/runs/execute` · `GET /api/runs` · `POST /api/runs/:id/vote` · `/:id/launch-pack` · `/:id/verify` | 4-Stage Logic Chain, JEV consensus voting, Launch Pack handoff, and Ed25519 `SVA-ER/1` receipt verification |
| `GET /api/ollama/models` · `POST /api/fleet/wire-ollama` | Local Ollama model discovery and 1-click multi-model Fleet auto-wiring across 29 agent slots |
| `POST /api/sva/membrane-test` · `POST /api/crystallizer/induce` · `POST /api/crystallizer/route` | Live Privacy Membrane PII/secret scanner and zero-LLM Skill Crystallizer |
| `POST /api/webhooks/:eventType` | Zero-polling external webhook ingress authenticated by `X-Webhook-Secret` |
| `GET/POST /api/code` · `GET/POST /api/engagements` · `GET /api/ledger` · `GET /api/bus` · `GET /api/fleet` | Code Forge, Customer Engagements, Never-Drop Ledger, Live Event Bus, and Agent Fleet CRUD |

# FRAYMUS Logic Agent (`v2.2.0`)

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Node.js: >=22.5](https://img.shields.io/badge/node-%3E%3D22.5-brightgreen.svg)](https://nodejs.org)
[![Verified by @eyeoverthink/sva-gate](https://img.shields.io/badge/SVA--Gate-@eyeoverthink%2Fsva--gate-6366f1.svg)](https://www.npmjs.com/package/@eyeoverthink/sva-gate)

**Run multi-model adversarial AI chains, catch contract conflicts from past memory, approve agent outputs in 1 tap on your phone, and verify every run with offline Ed25519 receipts — 100% self-hosted on local SQLite.**

Zero cloud lock-in. Zero proprietary backend SDKs. Runs offline out of the box or routes individual agent slots across **Ollama, OpenAI, Anthropic, Google Gemini, OpenRouter**, or any OpenAI-compatible server.

---

## Architecture

```mermaid
flowchart LR
  Input[Prompt / Voice / Webhook] --> Membrane[Privacy Membrane + Sentinel\n@eyeoverthink/sva-gate]
  Recall[(Proactive Memory & Never-Drop Recall)] --> A
  Membrane --> A[01 Architect\nper-slot provider:model]
  A --> B[02 Algorithm\nper-slot provider:model]
  B --> C[03 Critic\nConflict & Never-Drop Guard]
  C --> D[04 Integrator]
  D --> Ledger[(SQLite Accumulated Ledger\nComposite Dedup Index)]
  D --> JEV[3 Isolated JEV Reviewers\nCross-Model + SVA-JEV/1]
  JEV --> Approve[1-Tap / Swipe Approve Queue\nPWA + Keyboard Shortcuts]
  Approve --> Receipt[Ed25519 SVA-ER/1 Receipt\n+ OPEG/1 S4_COMMIT]
  Receipt --> Stack[Chandra Intelligence Stack\nMemories · Fossils · Forged Tools]
  Receipt --> Bus[Live Bus chain.* -> Zero-Polling Webhooks & Workflows]
```

---

## Key Capabilities

- **Multi-Model Per-Slot Routing (`/fleet` + `/settings`)**: Store API keys for OpenAI, Anthropic, Gemini, OpenRouter, and Ollama simultaneously in the Provider Vault and assign any Fleet slot a `provider:model` hint (e.g., `anthropic:claude-sonnet-4-20250514`, `openai:gpt-4o-mini`, `gemini:gemini-2.5-flash`) for true open-source cross-model adversarial debate and independent review.
- **Proactive Memory & Conflict Recall (`server/chain/memory.js`)**: Automatically retrieves relevant Memory Bridge rules and locked `never_drop` warnings before Stage 1 Architect and Stage 3 Critic execute (and during client Proposal drafting) so past commitments and operational constraints are proactively surfaced.
- **1-Tap Mobile JEV Approval Queue + Voice + PWA (`/approve`)**: Installable PWA with a swipe-right/swipe-left approval queue (`A` approve, `D` dispute, `S` skip) showing JEV recommendations, recalled constraints, and locked warnings — re-signing the Ed25519 `SVA-ER/1` receipt on every decision — plus browser voice dictation on `/`.
- **Zero-Polling External Webhook Ingress (`POST /api/webhooks/:eventType`)**: Trigger reactive `chain_event` workflows directly from external webhooks (GitHub, Stripe, email, calendar, Zapier) using `X-Webhook-Secret` with `{{payload}}` interpolation and zero polling tokens.
- **Cryptographic Verification via [`@eyeoverthink/sva-gate`](https://www.npmjs.com/package/@eyeoverthink/sva-gate)**:
  - **Privacy Membrane & Sentinel**: Automatically seals PII & secrets before outbound LLM calls, audits for residual egress leaks, flags prompt-injection patterns, and unseals responses locally.
  - **Ed25519 `SVA-ER/1` Execution Receipts & `OPEG/1` Gate**: Signs every chain run and its RFC 6962 Merkle event tree using a persistent local Ed25519 keypair, with one-click offline verification and downloadable receipt JSON.
  - **`SVA-JEV/1` Compliance & Factual Drift Scan**: Enforces author-excluded independent voting compliance and scans artifacts for factual term drift against the Accumulated Ledger.
  - **Zero-LLM Skill Crystallizer (`/skills`)**: Induces leave-one-out verified skill binders from examples and routes fresh prompts in `< 1 ms` at **0 LLM calls** while refusing near-miss traps.
- **Fail-Closed Weighted JEV Consensus (`server/chain/consensus.js`)**: Empty vote panels fail closed, explicit reject votes veto promotion, and human reviewers can approve or dispute runs with immediate receipt re-minting.
- **Evidence-Preserving SQLite Ledger (`server/db.js`, `server/chain/ledger.js`)**: Composite index on `(chain_run_id, dedup_key)` with strict `never_drop` Critic warning locks.
- **Reactive Workflows & Live Bus (`/bus`)**: Active `chain_event` workflow nodes automatically react to matching `chain.*` bus emissions with cycle/depth guards.
- **Media Forge (`/media`) & Code Forge (`/code`)**: Generates multi-file runnable code packs + tests and production media kits with locally stored hero frames (`data/media/`).
- **Client Engagements Runbook (`/engagements`)**: Five-stage agency delivery tracker with offline local QR code generation and AI-drafted Prep Brief, Proposal, and Handoff sheets.

---

## Requirements

- **Node.js 22.5+** (uses built-in `node:sqlite`, zero native compilation required)

---

## Quick Start

```bash
git clone https://github.com/eyeoverthink/fraymus-logic-agent.git
cd fraymus-logic-agent
npm install
cp .env.example .env   # optional — works offline out of the box in local deterministic mode
```

### Development (API `:3001` + Vite UI `:5173`)
```bash
npm run dev
# Windows PowerShell (if npm.ps1 is restricted):
node scripts/dev.js
```
Open **http://localhost:5173**.

### Production / Self-Hosted Single Process (`:3001`)
```bash
npm run build
npm start
# Windows PowerShell:
npm.cmd run build; node server/index.js
```
Open **http://127.0.0.1:3001** (or double-click `start-fraymus.bat` on Windows).

---

## Provider Configuration

Visit **Engine & Keys (`/settings`)** in the UI or configure `.env`:

| Variable | Description |
| :--- | :--- |
| `PORT` / `API_PORT` | HTTP server port (default `3001`) |
| `FRAYMUS_DB_PATH` | SQLite database path (default `./data/fraymus.db`) |
| `FRAYMUS_ACCESS_KEY` | Optional shared key to protect a public VPS deployment (leave blank for open local studio mode) |
| `LLM_PROVIDER` | `local` (default offline), `ollama`, `openai`, `anthropic`, `gemini`, `openrouter`, or `custom` |
| `LLM_BASE_URL` | Custom OpenAI-compatible base URL |
| `LLM_API_KEY` | Provider API key (or set `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`) |
| `LLM_MODEL` | Model identifier (e.g., `gpt-4o-mini`, `llama3.1`, `claude-sonnet-4-20250514`, `gemini-2.5-flash`) |

---

## Local Data & Backups

All runtime state is stored locally (and excluded from git):
- `data/fraymus.db` — SQLite WAL database containing runs, ledger, fleet, workflows, bus events, stack artifacts, engagements, receipts, crystallized skills, and settings.
- `data/media/` — Locally rendered Media Forge frames (`.svg` / `.png`).
- Full JSON workspace backup available anytime via `GET /api/export` or the **Export** button on `/settings`.

---

## Tests & Lint

```bash
npm test         # runs server/chain/engine.test.js via node --test
npm run lint     # runs ESLint
npm run build    # verifies production Vite bundle
```

---

## License

Licensed under the [Apache License 2.0](LICENSE). Built by **eyeoverthink** and powered by [`@eyeoverthink/sva-gate`](https://www.npmjs.com/package/@eyeoverthink/sva-gate).

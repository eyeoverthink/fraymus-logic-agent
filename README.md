# FRAYMUS Logic Agent (`v2.1.0`)

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Node.js: >=22.5](https://img.shields.io/badge/node-%3E%3D22.5-brightgreen.svg)](https://nodejs.org)
[![Verified by @eyeoverthink/sva-gate](https://img.shields.io/badge/SVA--Gate-@eyeoverthink%2Fsva--gate-6366f1.svg)](https://www.npmjs.com/package/@eyeoverthink/sva-gate)

**Standalone, self-hosted sequential agentic logic engine** with local **SQLite (`node:sqlite`)** persistence, **4-stage fleet orchestration**, **isolated weighted JEV consensus**, **reactive workflows**, **Media & Code Forges**, and first-class cryptographic verification powered by [`@eyeoverthink/sva-gate`](https://www.npmjs.com/package/@eyeoverthink/sva-gate).

Zero cloud lock-in. Zero proprietary backend SDKs. Runs offline out of the box or connects to **Ollama, OpenAI, Anthropic, Google Gemini, OpenRouter**, or any OpenAI-compatible server.

---

## Architecture

```mermaid
flowchart LR
  Prompt[User Task] --> Membrane[Privacy Membrane + Sentinel\n@eyeoverthink/sva-gate]
  Membrane --> A[01 Architect]
  A --> B[02 Algorithm]
  B --> C[03 Critic\nNever-Drop Warnings]
  C --> D[04 Integrator]
  D --> Ledger[(SQLite Accumulated Ledger\nComposite Dedup Index)]
  D --> JEV[3 Isolated JEV Reviewers\nWeighted + SVA-JEV/1]
  JEV --> Receipt[Ed25519 SVA-ER/1 Receipt\n+ OPEG/1 S4_COMMIT]
  Receipt --> Stack[Chandra Intelligence Stack\nMemories · Fossils · Forged Tools]
  Receipt --> Bus[Live Bus chain.* -> Reactive Workflows]
```

---

## Key Capabilities

- **4-Stage Sequential Logic Chain (`server/chain/engine.js`)**: Resolves real active `AgentSlot` records from SQLite (injecting each slot's `system_prompt` and tracking `runs_completed`), executes `Architect → Algorithm → Critic → Integrator` sequentially with real latency metrics, and maps domain skill packs cleanly (`software → code`, `media → media`, `research → agentic`).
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

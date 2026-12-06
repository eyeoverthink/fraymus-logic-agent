---
trigger: model_decision
description: Load when editing React 19 routes, studio panels, Vite bundling, CommandWheel, or Obsidian/Pearl themes.
---

# Frontend & UX Rules
- Lazy-load heavy studio panels via `React.lazy()` and keep vendor splits (`vendor-three`, `vendor-radix`, `vendor-router`, `vendor-icons`) clean in `vite.config.js`.
- Keep all 41 Media Studios discoverable in `CommandWheel.jsx` (`Ctrl+K`) and preserve cross-studio `handoffAsset` context when switching tabs.
- Never leak internal `/media` or admin links onto public zero-login portals (`/showcase`, `/premiere/:slug`, `/intake`).
- Support both Obsidian Carbon Dark and Pearl Silver Light themes cleanly.

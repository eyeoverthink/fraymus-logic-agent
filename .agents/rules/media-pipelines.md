---
trigger: model_decision
description: Load when editing server/media/* FFmpeg, RTX ComfyUI, Blender 5.3, Whisper STT, or STL/SVG fabrication engines.
---

# Media & Fabrication Rules
- Prefer non-blocking `runFfmpegAsync()` + `getPreferredVideoEncodeArgs()` from `server/media/asyncFfmpeg.js` (semaphore `concurrency = 2`, `h264_nvenc` probe with `libx264` CPU fallback).
- Never rely on paid cloud APIs or live GPU/Ollama servers in `npm test`; every pipeline must degrade cleanly offline.
- For Windows FFmpeg `drawtext`, always resolve an explicit font path (`resolveFontOpt()`).
- Keep 3D `.stl` exports closed genus-0 2-manifold (`V - E + F = 2`, `0` open/non-manifold edges) and `.svg` vinyl stencils as merged `<path fill-rule="evenodd"/>` contours.
- Gate `custom-bpy` Blender execution behind explicit `FRAYMUS_ALLOW_CUSTOM_BPY=1`.

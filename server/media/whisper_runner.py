#!/usr/bin/env python3
"""FRAYMUS v8.1.0 — Local faster-whisper neural speech-to-text runner ($0.00 local).
Decodes any media via local ffmpeg into 16kHz mono float32 PCM (avoids PyAV version breaks).
"""
import json
import subprocess
import sys
import time
import numpy as np
from faster_whisper import WhisperModel


def decode_audio_ffmpeg(media_path: str) -> np.ndarray:
    cmd = [
        "ffmpeg",
        "-v", "error",
        "-i", media_path,
        "-vn",
        "-ar", "16000",
        "-ac", "1",
        "-f", "f32le",
        "-",
    ]
    pcm = subprocess.check_output(cmd)
    if not pcm:
        return np.zeros(0, dtype=np.float32)
    return np.frombuffer(pcm, dtype=np.float32).copy()


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Usage: whisper_runner.py <media_path> [model_size]"}))
        sys.exit(2)

    media_path = sys.argv[1]
    model_size = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else "tiny.en"
    t0 = time.time()

    audio = decode_audio_ffmpeg(media_path)
    model = WhisperModel(model_size, device="cpu", compute_type="int8")

    def run_pass(use_vad: bool):
        segs_iter, inf = model.transcribe(audio, beam_size=3, vad_filter=use_vad)
        out_segs = []
        out_txt = []
        for idx, seg in enumerate(segs_iter, start=1):
            txt = (seg.text or "").strip()
            if not txt:
                continue
            out_segs.append({
                "index": idx,
                "start_sec": round(float(seg.start), 2),
                "end_sec": round(float(seg.end), 2),
                "duration_sec": round(max(0.1, float(seg.end) - float(seg.start)), 2),
                "text": txt,
            })
            out_txt.append(txt)
        return out_segs, out_txt, inf

    segments, texts, info = run_pass(True)
    if not segments and len(audio) > 0:
        segments, texts, info = run_pass(False)

    out = {
        "ok": True,
        "engine": f"faster-whisper:{model_size}",
        "language": getattr(info, "language", "en"),
        "language_probability": round(float(getattr(info, "language_probability", 1.0)), 3),
        "duration_sec": round(float(len(audio) / 16000.0), 2),
        "segment_count": len(segments),
        "full_text": " ".join(texts),
        "segments": segments,
        "elapsed_ms": int((time.time() - t0) * 1000),
    }
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()

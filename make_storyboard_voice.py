#!/usr/bin/env python3
"""Voiceover + timing data for the vertical storyboard (55s / 1650 frames / 30fps)."""
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent

SCENES = [
    (0, 5, "Pernah kebayang bikin aplikasi, tapi kamu nggak nulis kodenya sama sekali? Kenalin, ini namanya vibe coding."),
    (5, 13, "Jadi alih-alih pusing mikirin sintaks atau hafalin rumus bahasa pemrograman, kamu cukup ngobrol pakai bahasa sehari-hari ke AI."),
    (18, 15, "Misalnya: buatin halaman kasir sederhana, warna hijau gelap, tombolnya rapi. AI langsung buatin kodenya."),
    (33, 15, "Enaknya, bikin prototipe atau alat bantu jadi super cepat. Tapi ingat, kalau aplikasinya sudah dipakai banyak orang."),
    (48, 7, "Kalau kamu bisa bikin satu aplikasi lewat vibe coding hari ini, mau bikin aplikasi apa? Tulis di kolom komentar!"),
]

tmp = Path(tempfile.mkdtemp(prefix="story-voice-"))
processed = []
segments = []

for i, (start, duration, text) in enumerate(SCENES):
    raw = tmp / f"raw{i}.mp3"
    subprocess.run([
        "python3", "-m", "edge_tts", "--voice", "id-ID-ArdiNeural",
        f"--rate={'+3%' if i % 2 == 0 else '-2%'}",
        f"--pitch={'+2Hz' if i % 2 == 0 else '+4Hz'}",
        "--text", text, "--write-media", str(raw),
    ], check=True, capture_output=True)
    raw_dur = float(json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "json", str(raw),
    ]))["format"]["duration"])
    out = tmp / f"fit{i}.wav"
    # Fit the recording exactly into the scene slot (tempo or silence padding).
    if raw_dur > duration:
        factor = max(0.5, min(2.0, duration / raw_dur))
        af = f"atempo={factor:.4f}"
    else:
        af = f"apad=whole_dur={duration}"
    subprocess.run([
        "ffmpeg", "-y", "-i", str(raw), "-af", af, str(out),
    ], check=True, capture_output=True)
    processed.append(out)
    segments.append({"text": text, "start": start, "duration": duration})

inputs = []
for f in processed:
    inputs += ["-i", str(f)]
filters = []
for i, (start, duration, _) in enumerate(SCENES):
    filters.append(f"[{i}:a]adelay={start * 1000}|{start * 1000}[a{i}]")
filters.append("".join(f"[a{i}]" for i in range(len(SCENES))) + f"amix=inputs={len(SCENES)}:normalize=0,apad=whole_dur=55[out]")

(ROOT / "assets").mkdir(exist_ok=True)
subprocess.run([
    "ffmpeg", "-y", *inputs, "-filter_complex", ";".join(filters),
    "-map", "[out]", "-b:a", "192k", str(ROOT / "assets" / "voiceover.mp3"),
], check=True, capture_output=True)

(ROOT / "data.js").write_text(
    "window.__VIDEO_DATA=" + json.dumps(
        {"duration": 55, "mode": "storyboard", "segments": segments}, ensure_ascii=False,
    ) + ";\n",
    encoding="utf-8",
)
print("storyboard voiceover ready: 55s / 5 scenes")

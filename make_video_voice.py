#!/usr/bin/env python3
"""Build voiceover + caption timing data from assets/naskah.txt for the render workflow."""
import json
import re
import subprocess
import tempfile
from pathlib import Path

TARGET = 120.0  # fixed video length in seconds
VOICE = "id-ID-ArdiNeural"
GAP = 0.28

naskah = Path("assets/naskah.txt").read_text(encoding="utf-8").strip()
if not naskah:
    naskah = "Vibe coding adalah cara membuat aplikasi dengan bantuan AI."

# Flatten markdown tables / bullets into speakable sentences.
naskah = re.sub(r"\|\s*---.*", " ", naskah)
naskah = re.sub(r"[|#*`>]+", " ", naskah)
naskah = re.sub(r"\s+", " ", naskah)

parts = re.split(r"(?<=[.!?])\s+", naskah)
segments = []
buf = ""
for part in parts:
    part = part.strip()
    if not part:
        continue
    if len(buf) + len(part) < 170:
        buf = (buf + " " + part).strip()
    else:
        if buf:
            segments.append(buf)
        buf = part
if buf:
    segments.append(buf)
segments = segments[:40]

tmp = Path(tempfile.mkdtemp(prefix="naskah-"))
files, durations = [], []

for i, text in enumerate(segments):
    path = tmp / f"s{i:02d}.mp3"
    rate = "-3%" if i % 3 == 0 else ("+4%" if i % 3 == 1 else "+0%")
    pitch = "+2Hz" if i % 2 == 0 else "+4Hz"
    subprocess.run([
        "python3", "-m", "edge_tts", "--voice", VOICE,
        f"--rate={rate}", f"--pitch={pitch}",
        "--text", text, "--write-media", str(path),
    ], check=True, capture_output=True)
    files.append(path)
    d = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "json", str(path),
    ]))["format"]["duration"]
    durations.append(float(d))

raw_total = sum(durations) + GAP * (len(durations) - 1)
factor = max(0.7, min(1.8, TARGET / raw_total))

inputs = []
for f in files:
    inputs += ["-i", str(f)]
filters, idx, n = [], 0, 0
cursor = 0.0
scaled = []
for d in durations:
    ms = int(round(cursor * 1000))
    filters.append(f"[{idx}:a]adelay={ms}|{ms}[a{n}]")
    scaled.append({"text": segments[n], "start": cursor * factor, "duration": d * factor})
    cursor += d + GAP
    idx += 1
    n += 1
filters.append("".join(f"[a{i}]" for i in range(n)) + f"amix=inputs={n}:normalize=0[mixed]")

raw = tmp / "raw.wav"
subprocess.run([
    "ffmpeg", "-y", *inputs, "-filter_complex", ";".join(filters),
    "-map", "[mixed]", str(raw),
], check=True, capture_output=True)

Path("assets").mkdir(exist_ok=True)
subprocess.run([
    "ffmpeg", "-y", "-i", str(raw),
    "-af", f"atempo={factor:.4f},apad=whole_dur={TARGET}",
    "-b:a", "192k", "assets/voiceover.mp3",
], check=True, capture_output=True)

import os
mode = os.environ.get("VIDEO_MODE", "caption")
Path("data.js").write_text(
    "window.__VIDEO_DATA=" + json.dumps({"duration": TARGET, "mode": mode, "segments": scaled}, ensure_ascii=False) + ";\n",
    encoding="utf-8",
)
print(f"segments={len(segments)} raw={raw_total:.1f}s factor={factor:.3f} target={TARGET}s")

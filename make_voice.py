#!/usr/bin/env python3
"""Render a more natural Indonesian voiceover: per-sentence rate/pitch + pauses."""
import json
import subprocess
import tempfile
from pathlib import Path

OUT = Path("assets/voiceover.mp3")
VOICE = "id-ID-ArdiNeural"
GAP = 0.32  # seconds of silence between sentences

# (text, rate, pitch) — small variations give the narration human-like prosody.
SEGMENTS = [
    ("Vibe coding adalah cara membuat aplikasi, situs web, atau program komputer.", "-5%", "+3Hz"),
    ("Dengan mengandalkan AI sebagai tukang ketik kode utama.", "+3%", "+1Hz"),
    ("Kamu fokus pada ide, rasa, dan arah produk lewat percakapan bahasa sehari-hari.", "-2%", "+4Hz"),
    ("Istilah ini dipopulerkan oleh Andrej Karpathy pada awal 2025.", "-4%", "+2Hz"),
    ("Intinya: alih-alih menulis dan menghafal sintaks baris demi baris,", "+4%", "+0Hz"),
    ("kamu menjelaskan apa yang kamu mau, menjalankan hasilnya,", "-1%", "+3Hz"),
    ("lalu memberi tahu AI bagian mana yang perlu diubah.", "+2%", "+1Hz"),
    ("Cara kerjanya. Pertama, menyampaikan niat.", "-3%", "+4Hz"),
    ("Misalnya: buatkan halaman catatan harian dengan tema gelap yang tenang dan tombol simpan di bawah.", "+1%", "+2Hz"),
    ("Kedua, iterasi cepat. AI menghasilkan kodenya, lalu kamu langsung mencoba menjalankannya.", "-2%", "+3Hz"),
    ("Ketiga, mengoreksi lewat rasa dan gejala.", "+3%", "+2Hz"),
    ("Kalau tombol terasa sempit, warna kurang pas, atau muncul error, tinggal jelaskan masalahnya.", "-3%", "+4Hz"),
    ("Kelebihannya: sangat cepat membuat prototipe, alat bantu pribadi, dan eksperimen ide.", "+2%", "+2Hz"),
    ("Orang yang belum mahir menulis kode pun bisa mulai membangun sesuatu yang nyata.", "-2%", "+3Hz"),
    ("Keterbatasannya: kode AI bisa berantakan, kurang efisien, atau menyimpan celah keamanan.", "-4%", "+1Hz"),
    ("Untuk aplikasi besar dan sensitif, peninjauan kode tetap sangat diperlukan.", "+1%", "+2Hz"),
    ("Singkatnya, vibe coding membuat ngoding lebih luwes dan berbasis dialog.", "-3%", "+3Hz"),
    ("Cocok untuk eksplorasi cepat, tapi tetap hati-hati saat naik kelas ke sistem krusial.", "+2%", "+1Hz"),
]

tmp = Path(tempfile.mkdtemp(prefix="voice-"))
files = []
durations = []

for i, (text, rate, pitch) in enumerate(SEGMENTS):
    path = tmp / f"seg{i:02d}.mp3"
    cmd = [
        "python3", "-m", "edge_tts", "--voice", VOICE,
        f"--rate={rate}", f"--pitch={pitch}",
        "--text", text, "--write-media", str(path),
    ]
    subprocess.run(cmd, check=True, capture_output=True)
    files.append(path)
    dur = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "json", str(path),
    ]))["format"]["duration"]
    durations.append(float(dur))

# Build a filter graph: each sentence delayed to its cumulative start, then mixed.
inputs = []
for f in files:
    inputs += ["-i", str(f)]

offsets = []
cursor = 0.0
for d in durations:
    offsets.append(cursor)
    cursor += d + GAP

filters = []
for i, off in enumerate(offsets):
    ms = int(round(off * 1000))
    filters.append(f"[{i}:a]adelay={ms}|{ms}[a{i}]")
filters.append("".join(f"[a{i}]" for i in range(len(files))) +
               f"amix=inputs={len(files)}:duration=longest:normalize=0[out]")

OUT.parent.mkdir(parents=True, exist_ok=True)
subprocess.run([
    "ffmpeg", "-y", *inputs,
    "-filter_complex", ";".join(filters),
    "-map", "[out]", "-b:a", "192k", str(OUT),
], check=True, capture_output=True)

total = json.loads(subprocess.check_output([
    "ffprobe", "-v", "error", "-show_entries", "format=duration",
    "-of", "json", str(OUT),
]))["format"]["duration"]
print(f"segments={len(SEGMENTS)} duration={float(total):.3f}s -> {OUT}")

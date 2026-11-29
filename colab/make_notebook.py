import json
from pathlib import Path

cells = []
def md(text): cells.append({"cell_type": "markdown", "metadata": {}, "source": text.strip().splitlines(keepends=True)})
def code(text): cells.append({"cell_type": "code", "execution_count": None, "metadata": {}, "outputs": [], "source": text.strip().splitlines(keepends=True)})

md("""# 5 suara Bahasa Indonesia natural — 2 pria, 3 wanita

Model: **`grandhigh/Chatterbox-TTS-Indonesian`** (Apache 2.0, fine-tune Chatterbox 500M pada suara Indonesia: Espeak-ID, FLEURS, ind_famal).

Kenapa model ini: open-weight, lisensi komersial, fokus Bahasa Indonesia (prosodi lebih native daripada model multilingual umum), dan voice-cloning zero-shot dari clip referensi 5–10 detik.

Sebelum jalan: **Runtime → Change runtime type → T4 GPU**.

Referensi: 4 clip CC0 dari Common Voice Indonesia (`anak10thn/pocket-tts-indonesian/voices`) + 1 clip pria tambahan yang dipilih otomatis dari `grandhigh/SuaraGabungan-ID` berdasarkan F0 terendah. Semua referensi adalah penutur asli Indonesia.""")

code("""!pip -q install chatterbox-tts ml_dtypes soundfile requests numpy
import os, io, subprocess, numpy as np, requests, soundfile as sf
import torch
from IPython.display import Audio, display
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file
from chatterbox.tts import ChatterboxTTS

device = "cuda" if torch.cuda.is_available() else "cpu"
print("device:", device)
assert device == "cuda", "Ganti ke T4 GPU: Runtime > Change runtime type"
""")

code("""# --- Unduh 4 referensi CC0 Common Voice Indonesia ---
BASE = "https://huggingface.co/anak10thn/pocket-tts-indonesian/resolve/main/voices/"
PROMPTS = {
    "pria_1":   "common_voice_id_19961910.mp3",   # F0 ~114 Hz
    "wanita_1": "common_voice_id_20954552.mp3",   # F0 ~246 Hz
    "wanita_2": "common_voice_id_20954811.mp3",   # F0 ~190 Hz
    "wanita_3": "common_voice_id_22918082.mp3",   # F0 ~296 Hz
}
for name, filename in PROMPTS.items():
    mp3 = f"/content/{name}_src.mp3"
    with open(mp3, "wb") as f:
        f.write(requests.get(BASE + filename, timeout=60).content)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3,
                    "-ac", "1", "-ar", "24000", f"/content/{name}.wav"], check=True)
    print(name, "->", f"/content/{name}.wav")
""")

code("""# --- Cari 1 referensi pria tambahan dari SuaraGabungan-ID (F0 terendah) ---
def median_f0(path):
    x, sr = sf.read(path)
    if x.ndim > 1: x = x.mean(axis=1)
    x = x / (np.max(np.abs(x)) + 1e-9)
    win = sr // 10
    vals = []
    for i in range(0, len(x) - win, win // 2):
        w = x[i:i+win] * np.hanning(win)
        c = np.correlate(w, w, "full")[win-1:]
        lo, hi = int(sr / 300), int(sr / 70)
        if hi >= len(c): continue
        lag = lo + int(np.argmax(c[lo:hi]))
        if c[lag] > 0.3 * c[0]: vals.append(sr / lag)
    return float(np.median(vals)) if vals else 1e9

rows = requests.get(
    "https://datasets-server.huggingface.co/rows",
    params={"dataset": "grandhigh/SuaraGabungan-ID", "config": "default",
            "split": "train", "offset": 0, "length": 60}, timeout=60,
).json()["rows"]

best = None
for r in rows:
    url = r["row"]["audio"][0]["src"]
    tmp = "/content/candidate.mp3"
    with open(tmp, "wb") as f:
        f.write(requests.get(url, timeout=60).content)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp,
                    "-ac", "1", "-ar", "16000", "/content/candidate.wav"], check=True)
    dur = sf.info("/content/candidate.wav").duration
    if not (4 <= dur <= 12): continue
    f0 = median_f0("/content/candidate.wav")
    if 80 <= f0 <= 155 and (best is None or f0 < best[0]):
        best = (f0, url)

assert best is not None, "Tidak menemukan clip pria; naikkan length jadi 120"
with open("/content/pria_2_src.mp3", "wb") as f:
    f.write(requests.get(best[1], timeout=60).content)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/content/pria_2_src.mp3",
                "-ac", "1", "-ar", "24000", "/content/pria_2.wav"], check=True)
print("pria_2 F0:", round(best[0]), "Hz -> /content/pria_2.wav")
""")

code("""# --- Muat model Indonesia ---
model = ChatterboxTTS.from_pretrained(device=device)
ckpt = hf_hub_download(repo_id="grandhigh/Chatterbox-TTS-Indonesian", filename="t3_cfg.safetensors")
state = load_file(ckpt, device="cpu")
model.t3.load_state_dict(state)
model.eval()
torch.cuda.empty_cache()
print("model siap, sample rate:", model.sr)
""")

code("""# --- Generate 5 suara ---
VOICES = [
    {"id": "pria_1",   "label": "Pria muda, natural",        "prompt": "/content/pria_1.wav",   "exaggeration": 0.35, "cfg_weight": 0.50},
    {"id": "pria_2",   "label": "Pria dewasa, lebih dalam",  "prompt": "/content/pria_2.wav",   "exaggeration": 0.30, "cfg_weight": 0.55},
    {"id": "wanita_1", "label": "Wanita cerah",              "prompt": "/content/wanita_1.wav", "exaggeration": 0.40, "cfg_weight": 0.45},
    {"id": "wanita_2", "label": "Wanita kalem",              "prompt": "/content/wanita_2.wav", "exaggeration": 0.30, "cfg_weight": 0.50},
    {"id": "wanita_3", "label": "Wanita energik",            "prompt": "/content/wanita_3.wav", "exaggeration": 0.50, "cfg_weight": 0.45},
]

SAMPLE = ("Halo, selamat pagi. Ini adalah contoh suara Bahasa Indonesia yang alami. "
          "Kami bisa ngobrol pakai bahasa sehari-hari, dan hasilnya terdengar seperti orang bicara langsung.")

for v in VOICES:
    wav = model.generate(SAMPLE, audio_prompt_path=v["prompt"],
                         exaggeration=v["exaggeration"], cfg_weight=v["cfg_weight"])
    out = f"/content/{v['id']}.wav"
    sf.write(out, wav.numpy(), model.sr)
    print(v["id"], "-", v["label"])
    display(Audio(wav.numpy(), rate=model.sr))
""")

md("""## Fallback tanpa GPU

Cell di atas butuh T4. Kalau tidak ada GPU, jalankan cell ini: memanggil model Chatterbox-TTS-Indonesian yang sama lewat HF Space. Ini yang dipakai untuk menghasilkan file di `assets/voices_indonesia/`.""")
code("""!pip -q install gradio_client
from gradio_client import Client, handle_file
import shutil, os

TEXT = ("Halo, selamat pagi. Ini adalah contoh suara Bahasa Indonesia yang alami. "
        "Kami bisa ngobrol pakai bahasa sehari-hari, dan hasilnya terdengar seperti orang bicara langsung.")

space = Client("Alstears/chatterbox-id-clone-api", verbose=False)
for name in ["pria_1", "pria_2", "wanita_1", "wanita_2"]:
    r = space.predict(TEXT, handle_file(f"/content/{name}.wav"), "", api_name="/clone_voice")
    shutil.copyfile(r, f"/content/{name}.wav")

# Referensi 296 Hz sering jadi mask; pakai kontrol ekspresi di Space kedua.
space2 = Client("dhyield/suara-indonesia", verbose=False)
r = space2.predict(TEXT, handle_file("/content/wanita_1.wav"), 1, 1.0, 0.8, 0.2, 0.9, False, api_name="/buat")
shutil.copyfile(r[0] if isinstance(r, (list, tuple)) else r, "/content/wanita_3.wav")
print("selesai:", [f for f in os.listdir("/content") if f.endswith(".wav") and f.startswith(("pria", "wanita"))])
""")

code("""# --- Simpan / unduh hasil ---
!zip -j /content/suara_indonesia_5.zip /content/pria_1.wav /content/pria_2.wav /content/wanita_1.wav /content/wanita_2.wav /content/wanita_3.wav
from google.colab import files
files.download("/content/suara_indonesia_5.zip")
""")

md("""## Catatan
- Semua referensi berasal dari penutur asli Indonesia dengan lisensi CC0 / CC-BY.
- `exaggeration` dan `cfg_weight` dipakai untuk membedakan gaya antar-suara; ubah nilai di `VOICES` kalau mau karakter lain.
- Kalau ingin kualitas lebih tinggi dengan kontrol gender/umur eksplisit, alternatifnya `Zyphra/ZONOS3-Mini` (Apache 2.0, 43 bahasa termasuk Indonesia), tapi butuh Python 3.12 + uv dan weights ~9 GB.
""")

nb = {
    "cells": cells,
    "metadata": {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "version": "3.11"},
        "colab": {"provenance": []},
    },
    "nbformat": 4,
    "nbformat_minor": 5,
}

out = Path("/root/.config/openchamber/chats/2026-11-28/session-20c87a90-4b65-4959-8e4a-02ce0ae54338/vibe-coding-v2/colab/indonesian_5_voices.ipynb")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(nb, indent=1), encoding="utf-8")
print(out, out.stat().st_size)

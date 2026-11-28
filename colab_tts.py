"""Generate Indonesian voiceover on a Colab runtime with Meta MMS-TTS (id)."""
import numpy as np
import soundfile as sf
import torch
from transformers import AutoModelForTextToWaveform, AutoTokenizer

MODEL = "facebook/mms-tts-ind"
SENTENCES = [
    "Vibe coding adalah cara membuat aplikasi, situs web, atau program komputer.",
    "Dengan mengandalkan AI sebagai tukang ketik kode utama.",
    "Kamu fokus pada ide, rasa, dan arah produk lewat percakapan bahasa sehari-hari.",
    "Istilah ini dipopulerkan oleh Andrej Karpathy pada awal dua ribu dua puluh lima.",
    "Intinya, alih-alih menulis dan menghafal sintaks baris demi baris,",
    "kamu menjelaskan apa yang kamu mau, menjalankan hasilnya,",
    "lalu memberi tahu AI bagian mana yang perlu diubah.",
    "Cara kerjanya. Pertama, menyampaikan niat.",
    "Misalnya, buatkan halaman catatan harian dengan tema gelap yang tenang dan tombol simpan di bawah.",
    "Kedua, iterasi cepat. AI menghasilkan kodenya, lalu kamu langsung mencoba menjalankannya.",
    "Ketiga, mengoreksi lewat rasa dan gejala.",
    "Kalau tombol terasa sempit, warna kurang pas, atau muncul error, tinggal jelaskan masalahnya.",
    "Kelebihannya, sangat cepat membuat prototipe, alat bantu pribadi, dan eksperimen ide.",
    "Orang yang belum mahir menulis kode pun bisa mulai membangun sesuatu yang nyata.",
    "Keterbatasannya, kode AI bisa berantakan, kurang efisien, atau menyimpan celah keamanan.",
    "Untuk aplikasi besar dan sensitif, peninjauan kode tetap sangat diperlukan.",
    "Singkatnya, vibe coding membuat ngoding lebih luwes dan berbasis dialog.",
    "Cocok untuk eksplorasi cepat, tapi tetap hati-hati saat naik kelas ke sistem krusial.",
]

print("loading", MODEL, flush=True)
tokenizer = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForTextToWaveform.from_pretrained(MODEL)
model.eval()
sr = model.config.sampling_rate
print("sample rate", sr, flush=True)

chunks = []
silence = np.zeros(int(0.28 * sr), dtype=np.float32)

for i, text in enumerate(SENTENCES):
    inputs = tokenizer(text, return_tensors="pt")
    with torch.inference_mode():
        audio = model(**inputs).waveform
    wav = audio.squeeze().cpu().numpy().astype(np.float32)
    chunks.append(wav)
    chunks.append(silence)
    print(f"{i + 1}/{len(SENTENCES)}: {text[:38]}...", flush=True)

final = np.concatenate(chunks)
peak = np.max(np.abs(final))
if peak > 0:
    final = final / peak * 0.92
out = "/content/voiceover_colab.wav"
sf.write(out, final, sr)
print("SAVED", out, len(final) / sr, "seconds", flush=True)

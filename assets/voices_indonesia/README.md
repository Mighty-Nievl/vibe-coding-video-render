# 5 suara Bahasa Indonesia (2 pria, 3 wanita)

Model: `grandhigh/Chatterbox-TTS-Indonesian` (Apache 2.0, fine-tune Chatterbox 500M pada data suara Indonesia).

Dihasilkan 29 Nov 2026 lewat endpoint `/clone_voice` dari HF Space `Alstears/chatterbox-id-clone-api` (dan `/buat` dari `dhyield/suara-indonesia` untuk `wanita_3`), karena environment lokal tidak punya GPU. Model dan referensinya sama seperti notebook `colab/indonesian_5_voices.ipynb`.

| File | Gender | F0 terukur | Referensi |
|---|---|---|---|
| `pria_1.wav` | pria | 113 Hz | Common Voice ID 19961910 (CC0) |
| `pria_2.wav` | pria | 98 Hz | SuaraGabungan-ID, F0 terendah |
| `wanita_1.wav` | wanita | 226 Hz | Common Voice ID 20954552 (CC0) |
| `wanita_2.wav` | wanita | 180 Hz | Common Voice ID 20954811 (CC0) |
| `wanita_3.wav` | wanita | 231 Hz | Common Voice ID 20954552 + kontrol ekspresi |

Teks contoh yang dipakai semua voice:

> Halo, selamat pagi. Ini adalah contoh suara Bahasa Indonesia yang alami. Kami bisa ngobrol pakai bahasa sehari-hari, dan hasilnya terdengar seperti orang bicara langsung.

Semua file 24 kHz mono. F0 diukur dengan autocorrelation pada voice-activity frames.

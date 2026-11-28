# Vibe coding explainer v2

Versi dibuat ulang dari awal dengan:
- Visual diagram bertahap (node → connector → label), animasi deterministik dari `?t=` di `frame.html`.
- Narasi Indonesia dengan prosodi per segmen (`make_voice.py`, edge-tts `id-ID-ArdiNeural`, rate/pitch + jeda).
- Voiceover alternatif dari Google Colab (`facebook/mms-tts-ind`): `assets/voiceover_colab.wav`.
- Sound effect gratis (Pixabay license) dari `assets/sfx/`, dicampur di bawah narasi saat encode.

Durasi video: 101 detik, 1920x1080, 24 fps.

Render: GitHub Actions 8 shard paralel + ffmpeg encode dengan SFX. Repo yang sama dipakai kembali (tidak membuat repo baru).

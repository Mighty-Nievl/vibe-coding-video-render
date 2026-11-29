# Vibe coding explainer v2

Satu repo, tiga jalur render:

| Jalur | Output | Source | Workflow |
|---|---|---|---|
| HyperFrames | 30 s, 1920×1080, 30 fps, 5 SFX | `index.html`, `compositions/`, `lib/three.module.js` (three.js r186 ESM) | `render-hyperframes.yml` |
| Remotion | 55 s, 1080×1920, 30 fps, narasi + caption | `remotion/` (Remotion 4.0.547, React 19) | `render-remotion.yml` |
| Legacy Canvas | 120 s, 1920×1080, 24 fps | `frame.html`, `data.js` | `render.yml` |

Output terbaru:
- `output/vibe-coding-explainer-v2.mp4` — HyperFrames 30 detik.
- Video Remotion 55 detik tersedia di dashboard Cloudflare sebagai aset statis.

## Suara

- Narasi utama semua pipeline otomatis: **edge-tts** `id-ID-ArdiNeural` dengan prosodi per segmen (`make_storyboard_voice.py`, `make_video_voice.py`, `make_voice.py`).
- `colab/indonesian_5_voices.ipynb` — 5 suara Indonesia natural (**2 pria, 3 wanita**) dari Colab T4 memakai **`grandhigh/Chatterbox-TTS-Indonesian`** (Apache 2.0, fine-tune Chatterbox pada suara Indonesia). Repo ini private, jadi buka Colab → **File → Upload notebook** lalu pilih file tersebut (link `github/...` tidak akan terbaca tanpa akses repo). Hasilnya ada di `assets/voices_indonesia/` sebagai **contoh/reference voice**, bukan suara render.
- Voice preset di dashboard (`pria_1`, `pria_2`, `wanita_1`, `wanita_2`, `wanita_3`) dibuat dari naskah user lewat `edge-tts` dengan rate/pitch berbeda di `make_remotion_voice.py` — deterministik, tanpa backend AI/kuota.
- `colab_tts.py` + `assets/voiceover_colab.wav` — percobaan lama dengan `facebook/mms-tts-ind` (satu suara, CC-BY-NC). Disimpan sebagai cadangan, tidak dipakai workflow mana pun.
- `assets/sfx/` — sound effect gratis (Pixabay license), dicampur saat encode.

## Catatan render

- Style `pixel` memakai sprite sheet dari [`patch-gg/pixelfx`](https://github.com/patch-gg/pixelfx) (MIT): `cartoon-pow` di scene hook, `confetti` + `crt-off` di scene CTA. Sheet PNG/JSON disimpan di `remotion/public/fx/` dan dipilih per frame oleh `PixelFx.tsx`, tetap deterministik.
- Semua motion deterministik: waktu diturunkan dari frame/time yang diberikan runtime, bukan `Date.now()` / `Math.random()`.
- HyperFrames memakai protokol `hf-seek`; three.js diakses sebagai ES module lokal (tanpa fetch jaringan saat render).
- Remotion memakai `useCurrentFrame()` per `<Sequence>`, `@remotion/media` untuk audio, dan `@remotion/fonts` untuk font lokal.
- GitHub Actions adalah tempat render definitif; browser lokal sering kena batas WebGL/Chrome di environment ini.

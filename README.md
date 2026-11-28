# Vibe coding — 30 s video

Film 30 detik tentang vibe coding. Story: **A — The token machine** (lihat `STORYLINES.md`), dengan spesifikasi visual di `SPEC.md`.

## Status

Project ini dibuat dengan HyperFrames (`index.html` + `compositions/`), tapi renderer HyperFrames tidak bisa start di environment ini (Puppeteer/Chrome gagal launch). Karena itu frame dirender langsung lewat Chromium CLI dari `frame.html`, lalu digabung dengan ffmpeg.

- Visual: Canvas 2D dengan proyeksi perspektif, deterministik dari waktu `t` (pengganti scene Three.js/WebGL karena WebGL tidak tersedia di environment).
- Voiceover: Bahasa Indonesia (`id-ID-ArdiNeural`) via `edge-tts`, ~30 s.
- Tanpa music bed (katalog musik butuh sign-in HeyGen).

## Render ulang

```bash
# 1. frame (24 fps × 30 s = 720 frame)
/tmp/opencode/render-frames.sh

# 2. encode + voiceover
ffmpeg -framerate 24 -i frames/f_%04d.png -i assets/voiceover.mp3 \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 160k -af apad -shortest output/vibe-coding.mp4
```

## Edit

- Teks dan timing: `frame.html` (bagian overlay + `ovl(...)`).
- Story dan spec: `STORYLINES.md`, `SPEC.md`.
- Versi HyperFrames (untuk diedit di Studio): `index.html` dan `compositions/`.

# Video Generator Dashboard (Nuxt + Cloudflare)

Nuxt 4 SPA (`ssr: false`) deployed to Cloudflare Pages (Nitro `cloudflare_pages` preset).
State hidup di klien; tidak ada state bersama antar-request SSR.

## Fitur
- Form judul + naskah + opsi render (aspect ratio, durasi, gaya, template, voiceover) → trigger GitHub Actions (`workflow_dispatch`).
- Upload aset (gambar/audio) ke Tigris dan pilih aset saat generate; aset bisa dihapus.
- Riwayat job di Tigris; status & langkah GitHub disinkron dengan cache untuk menghindari rate limit.
- Progres asli dari step workflow, detail kegagalan, retry, konfirmasi hapus, filter/status/sort, pagination klien.
- Video, aset, dan metadata semuanya di Tigris. KV hanya dibaca sekali saat migrasi awal; runtime tidak menulis KV lagi. Preview & download memakai presigned URL ber-TTL 1 jam, tetap melewati auth edge.
- SSE sebagai satu sumber pembaruan; fallback polling hanya saat SSE putus. Notifikasi browser saat render selesai.
- Sesi httpOnly bertanda tangan (HMAC-SHA256, 12 jam), rate limit login/generate, mode terang/gelap.

## Setup
```bash
bun install
./node_modules/.bin/wrangler login
# Tigris: buat bucket privat di storage.new, lalu access key dengan role ReadWrite/Editor untuk bucket itu
# (migrasi data KV lama sudah selesai; binding KV tidak diperlukan lagi)
# secrets:
gh auth token | ./node_modules/.bin/wrangler pages secret put GITHUB_TOKEN
./node_modules/.bin/wrangler pages secret put DASH_KEY
# opsional, upload dari CI tanpa dashboard:
./node_modules/.bin/wrangler pages secret put CF_UPLOAD_TOKEN
# Tigris (S3):
for v in TIGRIS_ACCESS_KEY_ID TIGRIS_SECRET_ACCESS_KEY TIGRIS_BUCKET TIGRIS_ENDPOINT; do
  read -s -p "$v: " secret && printf '%s' "$secret" | ./node_modules/.bin/wrangler pages secret put "$v" && echo
done
# Pemecah naskah LLM (opsional, tanpa ini pakai heuristic lokal):
# CUSTOM_LLM_URL, CUSTOM_LLM_KEY, CUSTOM_LLM_MODEL, CUSTOM_LLM_TIMEOUT_MS, CUSTOM_LLM_MAX_TOKENS
# Contoh aktif: proxy Workers AI (gratis) di llm-proxy/, model ringan & cepat:
#   CUSTOM_LLM_URL=https://vd-llm-proxy.rezalh.workers.dev/v1
#   CUSTOM_LLM_KEY=<PROXY_KEY Worker>
#   CUSTOM_LLM_MODEL=@cf/meta/llama-3.1-8b-instruct-fast
#   CUSTOM_LLM_TIMEOUT_MS=30000 CUSTOM_LLM_MAX_TOKENS=1024
# Kompatibilitas lama: OPENROUTER_API_KEY / OPENROUTER_MODEL (dipakai bila CUSTOM_LLM_URL kosong)
# DeepSeek V4.1 Flash ada di HF (deepseek-ai/DeepSeek-V4.1-Flash), OpenRouter
# (deepseek/deepseek-v4.1-flash), dan Workers AI (@cf/deepseek-ai/deepseek-v4.1-flash-1017)
# tapi model ini hanya di paid plan — sisanya pakai llama-3.1-8b-instruct-fast.
bun run deploy
```

## Autentikasi
`POST /api/login` dengan `{ "key": "..." }` menetapkan cookie `dash_session` (httpOnly, secure, sameSite=lax, 12 jam). Semua endpoint selain `/api/health`, `/api/login`, `/api/logout`, `/api/featured` memeriksa cookie tersebut. Header `x-dashboard-key` tetap diterima untuk klien non-browser; **query `k` tidak dipakai lagi** agar kunci tidak bocor ke URL/log. Logout menghapus cookie di klien; token kedaluwarsa dengan sendirinya setelah 12 jam. Login dibatasi 10 percobaan/menit, generate 20 permintaan/jam per IP.

Aplikasi menolak berjalan dengan `500` bila `DASH_KEY` belum diset — disengaja agar dashboard tidak terbuka publik.

## Kontrak workflow `render-remotion.yml`
`NUXT_GITHUB_WORKFLOW` di `wrangler.toml` menunjuk ke `render-remotion.yml`. Endpoint mengirim `title`, `naskah`, `aspect`, `style`, `voice`, `template`, `duration`, dan `props` (JSON berisi scenes + assets + opsi). Workflow lama yang hanya menerima `title`/`naskah` akan menolak input tambahan dengan 422. Pipeline naskah arbitrer → visual/voiceover tetap bergantung pada implementasi di sisi renderer.

## Catatan renderer
- Style `pixel` memakai sprite sheet dari [`patch-gg/pixelfx`](https://github.com/patch-gg/pixelfx) (MIT): `cartoon-pow` di scene hook, `confetti` + `crt-off` di scene CTA. Sheet PNG/JSON disimpan di `remotion/public/fx/` dan dipilih per frame oleh `PixelFx.tsx`, tetap deterministik.
- Semua motion deterministik: waktu diturunkan dari frame/time yang diberikan runtime, bukan `Date.now()` / `Math.random()`.
- HyperFrames memakai protokol `hf-seek`; three.js diakses sebagai ES module lokal (tanpa fetch jaringan saat render).
- Remotion memakai `useCurrentFrame()` per `<Sequence>`, `@remotion/media` untuk audio, dan `@remotion/fonts` untuk font lokal.
- GitHub Actions adalah tempat render definitif; browser lokal sering kena batas WebGL/Chrome di environment ini.

## Endpoint
| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/health` | Status layanan (publik) |
| POST | `/api/login` | Verifikasi kunci + set cookie sesi |
| POST | `/api/logout` | Hapus cookie sesi |
| GET | `/api/featured` | Video contoh statis (publik) |
| GET | `/api/jobs` | Daftar job + sinkron GitHub |
| POST | `/api/generate` | Buat job baru |
| GET | `/api/status?run=` | Status satu job |
| DELETE | `/api/jobs?id=` | Hapus job |
| GET | `/api/stream` | SSE daftar job |
| GET | `/api/videos?limit=&cursor=` | Daftar video (pagination) |
| DELETE | `/api/videos?key=` | Hapus video/aset |
| GET | `/api/assets` | Daftar aset upload |
| POST | `/api/upload` | Upload video/aset (base64) |
| GET | `/api/preview?key=` | Preview video (range request) |
| GET | `/api/download?key=` | Download file |

## Development
```bash
bun run dev
bun run test
bun run typecheck   # setelah bun run build
bun run build
```

Verifikasi koneksi Tigris (butuh 4 env var di atas):
```bash
bun scripts/verify-tigris.ts
```
Harus keluar `LIST 200`, `PUT 200`, `GET 200 ok`, `DELETE 204`. Kalau `AccessDenied`, cek role access key untuk bucket-nya.

## Struktur
```
utils/dashboard-state.ts   state bersama (SPA)
utils/api.ts               wrapper fetch + penanganan 401
utils/session.ts           HMAC sesi (murni, ter-test)
utils/s3.ts                SigV4 S3 + presigned URL (murni, ter-test)
composables/useJobs.ts     job, submit, retry, filter
composables/useVideos.ts   video + preview
composables/useAssets.ts   upload & aset
composables/useStream.ts   SSE + fallback
composables/useAuth.ts     login/logout
composables/useTheme.ts    tema
composables/useToast.ts    notifikasi
composables/useDashboard.ts facade untuk komponen
server/utils/store.ts      auth, rate limit, Tigris, GitHub (fallback KV lokal)
server/utils/renderer.ts   kontrak trigger render (GitHub / renderer lain)
server/api/*               endpoint Nitro
```

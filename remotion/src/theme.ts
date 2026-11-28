export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DURATION = 55 * FPS;

export const C = {
  bg: '#0d1f1a',
  neon: '#3ef2c0',
  ink: '#f5f6f7',
  muted: '#8fb5a8',
  card: '#16352b',
  line: '#2f6551',
  warn: '#ffd166',
  dark: '#0a1713',
} as const;

export type SceneDef = {from: number; dur: number; caption: string};

export const SCENES: SceneDef[] = [
  {
    from: 0 * FPS,
    dur: 5 * FPS,
    caption:
      'Pernah kebayang bikin aplikasi, tapi kamu nggak nulis kodenya sama sekali? Kenalin, ini namanya vibe coding.',
  },
  {
    from: 5 * FPS,
    dur: 13 * FPS,
    caption:
      'Jadi alih-alih pusing mikirin sintaks atau hafalin rumus bahasa pemrograman, kamu cukup ngobrol pakai bahasa sehari-hari ke AI.',
  },
  {
    from: 18 * FPS,
    dur: 15 * FPS,
    caption:
      'Misalnya: buatin halaman kasir sederhana, warna hijau gelap, tombolnya rapi. AI langsung buatin kodenya.',
  },
  {
    from: 33 * FPS,
    dur: 15 * FPS,
    caption:
      'Enaknya, bikin prototipe atau alat bantu jadi super cepat. Tapi ingat, kalau aplikasinya sudah dipakai banyak orang.',
  },
  {
    from: 48 * FPS,
    dur: 7 * FPS,
    caption:
      'Kalau kamu bisa bikin satu aplikasi lewat vibe coding hari ini, mau bikin aplikasi apa? Tulis di kolom komentar!',
  },
];

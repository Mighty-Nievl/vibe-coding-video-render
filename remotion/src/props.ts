import type {SceneSpec} from '../types/scene';

export type SceneViewProps = {
  title: string;
  text: string;
  duration: number;
  style: string;
}

export type SceneProp = {text: string; duration?: number}

export type VideoProps = {
  title: string
  naskah: string
  aspect: '16:9' | '9:16' | '1:1' | '4:5'
  duration: number
  style: 'cinematic' | 'minimal' | 'tech' | 'story' | 'pixel'
  template: 'explainer' | 'showcase' | 'list' | 'custom' | 'cartoon'
  voice: 'id-ID' | 'en-US' | 'none'
  scenes: SceneSpec[]
  assets: string[]
}

export const defaultProps: VideoProps = {
  title: 'Vibe Coding Storyboard',
  naskah:
    'Pernah kebayang bikin aplikasi, tapi kamu nggak nulis kodenya sama sekali? Kenalin, ini namanya vibe coding. Jadi alih-alih pusing mikirin sintaks, kamu cukup ngobrol pakai bahasa sehari-hari ke AI. Misalnya: buatin halaman kasir sederhana, warna hijau gelap, tombolnya rapi. Enaknya, bikin prototipe jadi super cepat. Tapi ingat, kalau aplikasinya sudah dipakai banyak orang, tetap cek kode. Kalau kamu bisa bikin satu aplikasi lewat vibe coding hari ini, mau bikin aplikasi apa? Tulis di kolom komentar!',
  aspect: '9:16',
  duration: 55,
  style: 'cinematic',
  template: 'explainer',
  voice: 'id-ID',
  scenes: [],
  assets: [],
}

const ASPECTS: Record<VideoProps['aspect'], [number, number]> = {
  '16:9': [1920, 1080],
  '9:16': [1080, 1920],
  '1:1': [1080, 1080],
  '4:5': [1080, 1350],
}

export const dimensionsOf = (aspect: VideoProps['aspect']) =>
  ASPECTS[aspect] || ASPECTS['9:16']

export const clampDuration = (value: number) =>
  Math.min(300, Math.max(5, Math.round(Number(value) || 55)))

const STYLE_FILTER: Record<VideoProps['style'], string> = {
  cinematic: 'none',
  minimal: 'saturate(0.55) contrast(1.06)',
  tech: 'hue-rotate(18deg) saturate(1.25)',
  story: 'sepia(0.22) saturate(1.18)',
  pixel: 'contrast(1.05) saturate(0.92)',
}

export const styleFilter = (style: VideoProps['style']) =>
  STYLE_FILTER[style] || 'none'

export function splitText(text: string, max: number): string[] {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return ['Isi naskah belum tersedia.']
  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (sentences.length <= max) return sentences
  const size = Math.ceil(sentences.length / max)
  const merged: string[] = []
  for (let i = 0; i < sentences.length; i += size) {
    merged.push(sentences.slice(i, i + size).join(' '))
  }
  return merged.slice(0, max)
}

export type SceneTiming = {text: string; start: number; duration: number}

/** Scene selalu totalnya sama dengan durasi video, berapa pun jumlah scene-nya. */
export function buildScenes(props: VideoProps): SceneTiming[] {
  const total = clampDuration(props.duration)
  const supplied: any[] = Array.isArray(props.scenes) ? (props.scenes as any[]) : []
  const count = props.template === 'showcase' ? 3 : props.template === 'custom' && supplied.length ? supplied.length : 5
  const texts = supplied.length
    ? supplied.map((s) => String(s.text || '').trim()).filter(Boolean).slice(0, count)
    : splitText(props.naskah, count)
  const weights = supplied.length
    ? supplied.slice(0, texts.length).map((s) => Math.max(0.5, Number(s.duration) || 1))
    : texts.map((t) => Math.max(1, t.length))
  const sum = weights.reduce((a, b) => a + b, 0) || texts.length || 1
  let start = 0
  return texts.map((text, i) => {
    const duration = (weights[i] / sum) * total
    const scene = {text, start, duration}
    start += duration
    return scene
  })
}

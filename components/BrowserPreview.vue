<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'

const props = defineProps<{
  title: string
  naskah: string
  visualStyle: string
  aspect: string
  duration: number
  template: string
}>()

const wrap = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const playing = ref(false)
const time = ref(0)

let raf = 0
let last = 0
let skipped = false

const PALETTES: Record<string, {bg: string; accent: string; ink: string; muted: string; card: string}> = {
  cinematic: {bg: '#0d1f1a', accent: '#3ef2c0', ink: '#f5f6f7', muted: '#8fb5a8', card: '#16352b'},
  minimal: {bg: '#111318', accent: '#e8e8ea', ink: '#f7f7f8', muted: '#9a9aa2', card: '#1d2027'},
  tech: {bg: '#0b1020', accent: '#5eead4', ink: '#eef2ff', muted: '#93a4bd', card: '#16223c'},
  story: {bg: '#1a1410', accent: '#ffb86b', ink: '#fbf3e8', muted: '#b9a68f', card: '#2c2118'},
  pixel: {bg: '#0d1f1a', accent: '#9cff6b', ink: '#f2ffe8', muted: '#8fb58a', card: '#16352b'},
}

function size() {
  const map: Record<string, [number, number]> = {
    '16:9': [960, 540],
    '9:16': [540, 960],
    '1:1': [720, 720],
    '4:5': [768, 960],
  }
  return map[props.aspect] || map['9:16']
}

function clip(ctx: CanvasRenderingContext2D, v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v))
}

function ease(ctx: CanvasRenderingContext2D, v: number, a: number, b: number) {
  const u = clip(ctx, (v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

function sceneList() {
  const text = String(props.naskah || '').replace(/\s+/g, ' ').trim()
  if (!text) return [{text: 'Isi naskah untuk melihat pratinjau.', start: 0, duration: props.duration}]
  const parts = text.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 5)
  const total = Math.max(1, props.duration || 30)
  const weights = parts.map(p => Math.max(1, p.length))
  const sum = weights.reduce((a, b) => a + b, 0)
  let start = 0
  return parts.map((part, i) => {
    const duration = (weights[i] ?? 1) / sum * total
    const item = {text: part, start, duration}
    start += duration
    return item
  })
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, max: number, maxLines: number) {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const probe = line ? `${line} ${word}` : word
    if (ctx.measureText(probe).width > max && line) {
      lines.push(line)
      line = word
    } else line = probe
  }
  if (line) lines.push(line)
  return lines.slice(0, maxLines)
}

function drawCartoon(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  total: number,
  scenes: ReturnType<typeof sceneList>,
  idx: number,
  p: {bg: string; accent: string; ink: string; muted: string; card: string},
) {
  const story = String(props.naskah || '').toLowerCase()
  const rain = /hujan|ujan|rain/.test(story)
  const house = /rumah|kamar|gedung/.test(story)
  const plant = /bambu|pohon|tanaman|bibit|benih|tumbuh/.test(story)
  const year = /tahun|setahun|bulan|minggu/.test(story)
  const ground = H * 0.55
  const INK = '#2d2119'

  ctx.fillStyle = '#a9d2ea'
  ctx.fillRect(0, 0, W, ground)
  ctx.fillStyle = '#8ecb5a'
  ctx.fillRect(0, ground - 12, W, 26)
  ctx.fillStyle = '#8a5b3c'
  ctx.fillRect(0, ground + 14, W, H - ground - 14)
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.strokeRect(0, ground - 12, W, H - ground + 12)

  if (house) {
    ctx.fillStyle = '#f7e6b8'
    ctx.fillRect(W * 0.04, ground - W * 0.42, W * 0.4, W * 0.4)
    ctx.strokeRect(W * 0.04, ground - W * 0.42, W * 0.4, W * 0.4)
    ctx.fillStyle = '#d85c4a'
    ctx.beginPath()
    ctx.moveTo(W * 0.02, ground - W * 0.42)
    ctx.lineTo(W * 0.24, ground - W * 0.68)
    ctx.lineTo(W * 0.46, ground - W * 0.42)
    ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  if (plant) {
    ctx.fillStyle = '#6fbf57'
    ctx.beginPath()
    ctx.arc(W * 0.78, ground - W * 0.22, W * 0.16, 0, Math.PI * 2)
    ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#9a6a45'
    ctx.fillRect(W * 0.76, ground - W * 0.08, W * 0.04, W * 0.12)
    ctx.strokeRect(W * 0.76, ground - W * 0.08, W * 0.04, W * 0.12)
    ctx.fillStyle = '#8ed36a'
    ctx.fillRect(W / 2 - 5, ground + 40, 10, 40 + (t / total) * 90)
  }

  if (rain) {
    ctx.strokeStyle = '#6fc8f0'
    ctx.lineWidth = 2
    for (let i = 0; i < 36; i++) {
      const x = ((i * 97) % W) + 4
      const y = ((i * 53 + t * 260) % (ground - 20)) - 20
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 30); ctx.stroke()
    }
  }

  // simple flat character
  const cx = W * 0.5
  const cy = ground - W * 0.1
  ctx.fillStyle = '#e8b98c'
  ctx.beginPath(); ctx.arc(cx, cy - W * 0.13, W * 0.075, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#f7f4ec'
  ctx.fillRect(cx - W * 0.06, cy - W * 0.06, W * 0.12, W * 0.14)
  ctx.strokeRect(cx - W * 0.06, cy - W * 0.06, W * 0.12, W * 0.14)
  ctx.fillStyle = '#3b7f86'
  ctx.fillRect(cx - W * 0.07, cy + W * 0.07, W * 0.14, W * 0.12)
  ctx.strokeRect(cx - W * 0.07, cy + W * 0.07, W * 0.14, W * 0.12)

  if (year && idx > 0) {
    ctx.fillStyle = '#f7e6b8'
    ctx.strokeStyle = INK
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(W / 2 - W * 0.22, H * 0.07, W * 0.44, W * 0.12, 16)
    ctx.fill(); ctx.stroke()
    ctx.fillStyle = INK
    ctx.textAlign = 'center'
    ctx.font = `900 ${Math.round(W * 0.062)}px Inter, sans-serif`
    ctx.fillText(`Tahun ${idx + 1}`, W / 2, H * 0.07 + W * 0.08)
    ctx.textAlign = 'left'
  }

  ctx.fillStyle = '#1d2226'
  ctx.globalAlpha = 0.9
  ctx.fillRect(0, H * 0.84, W, H * 0.16)
  ctx.globalAlpha = 1
  ctx.fillStyle = '#f3f4f5'
  ctx.font = `800 ${Math.round(W * 0.05)}px Inter, sans-serif`
  wrapText(ctx, scenes[idx]?.text ?? '', W - 40, 3).forEach((line, i) =>
    ctx.fillText(line, 20, H * 0.84 + W * 0.055 + i * W * 0.062),
  )
  ctx.fillStyle = p.accent
  ctx.fillRect(20, H - 12, (W - 40) * (t / total), 4)
}

function draw(at = time.value) {
  const el = canvas.value
  if (!el) return
  const [W, H] = size() ?? [1080, 1920]
  if (el.width !== W || el.height !== H) {
    el.width = W
    el.height = H
  }
  const ctx = el.getContext('2d')
  if (!ctx) return
  const p = (PALETTES[props.visualStyle] ?? PALETTES.cinematic)!
  const total = Math.max(1, props.duration || 30)
  const t = clip(ctx, at, 0, total)
  const scenes = sceneList()
  let idx = 0
  for (let i = 0; i < scenes.length; i++) if (t >= (scenes[i]?.start ?? 0)) idx = i

  if (props.template === 'cartoon') {
    drawCartoon(ctx, W, H, t, total, scenes, idx, p)
    return
  }

  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, W, H)
  ctx.globalAlpha = 0.14
  ctx.strokeStyle = p.muted
  ctx.lineWidth = 1
  for (let x = 0; x <= W; x += Math.max(40, Math.round(W / 12))) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke()
  }
  for (let y = 0; y <= H; y += Math.max(40, Math.round(H / 16))) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
  }
  ctx.globalAlpha = 1

  if (props.visualStyle === 'pixel') {
    ctx.fillStyle = p.accent
    for (let i = 0; i < 12; i++) {
      const x = ((i * 97) % (W - 40)) + 20
      const y = ((i * 53) % (H - 40)) + 20
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 3 + i)
      ctx.fillRect(x, y, 8, 8)
    }
    ctx.globalAlpha = 1
  }

  const scene = scenes[idx] ?? {text: '', start: 0, duration: total}
  const local = t - scene.start
  const appear = ease(ctx, local, 0, Math.min(0.6, scene.duration / 3))

  ctx.save()
  ctx.globalAlpha = appear
  ctx.textAlign = 'center'
  ctx.fillStyle = p.accent
  ctx.font = `700 ${Math.round(W * 0.032)}px Inter, sans-serif`
  ctx.fillText('VIBE CODING', W / 2, H * 0.16)

  ctx.fillStyle = p.ink
  ctx.font = `900 ${Math.round(W * 0.072)}px Inter, sans-serif`
  const titleLines = wrapText(ctx, String(props.title || 'Vibe coding').toUpperCase(), W * 0.9, 3)
  titleLines.forEach((line, i) => ctx.fillText(line, W / 2, H * 0.3 + i * W * 0.08 * 1.1))
  ctx.restore()

  const cardP = ease(ctx, local, 0.3, 1.2)
  if (cardP > 0) {
    const cw = W * 0.84
    const ch = H * 0.26
    const cx = (W - cw) / 2
    const cy = H * 0.52
    ctx.save()
    ctx.globalAlpha = cardP
    ctx.strokeStyle = p.accent
    ctx.lineWidth = 3
    ctx.fillStyle = p.card
    ctx.beginPath()
    ctx.roundRect(cx, cy, cw, ch, 22)
    ctx.fill(); ctx.stroke()
    ctx.textAlign = 'left'
    ctx.fillStyle = p.muted
    ctx.font = `600 ${Math.round(W * 0.022)}px "JetBrains Mono", monospace`
    ctx.fillText(`SCENE ${idx + 1} / ${scenes.length}`, cx + 24, cy + 40)
    ctx.fillStyle = p.ink
    ctx.font = `700 ${Math.round(W * 0.032)}px Inter, sans-serif`
    wrapText(ctx, scene.text, cw - 48, 3).forEach((line, i) =>
      ctx.fillText(line, cx + 24, cy + 82 + i * W * 0.042),
    )
    ctx.restore()
  }

  const strip = H * 0.11
  ctx.fillStyle = p.card
  ctx.globalAlpha = 0.94
  ctx.fillRect(0, H - strip - 18, W, strip)
  ctx.globalAlpha = 1
  ctx.textAlign = 'left'
  ctx.fillStyle = p.ink
  ctx.font = `700 ${Math.round(W * 0.026)}px Inter, sans-serif`
  wrapText(ctx, scene.text, W - 48, 3).forEach((line, i) =>
    ctx.fillText(line, 24, H - strip - 18 + 30 + i * W * 0.034),
  )

  ctx.fillStyle = p.muted
  ctx.fillRect(24, H - 14, W - 48, 3)
  ctx.fillStyle = p.accent
  ctx.fillRect(24, H - 14, (W - 48) * (t / total), 3)
}

function tick(stamp: number) {
  if (!playing.value || skipped) return
  const dt = Math.max(0, (stamp - last) / 1000)
  last = stamp
  time.value = (time.value + dt) % Math.max(1, props.duration || 30)
  draw()
  raf = requestAnimationFrame(tick)
}

function play() {
  if (playing.value || skipped) return
  playing.value = true
  last = performance.now()
  raf = requestAnimationFrame(tick)
}

function pause() {
  playing.value = false
  cancelAnimationFrame(raf)
}

function seek(event: Event) {
  time.value = Number((event.target as HTMLInputElement).value)
  draw()
}

function onAutoState(event: Event) {
  skipped = Boolean((event as any).skipped)
  if (skipped) pause()
  else draw()
}

watch(
  () => ({...props}),
  () => { pause(); time.value = 0; draw() },
  {deep: true},
)

onMounted(() => {
  draw()
  wrap.value?.addEventListener('contentvisibilityautostatechange', onAutoState)
})

onBeforeUnmount(() => {
  pause()
  wrap.value?.removeEventListener('contentvisibilityautostatechange', onAutoState)
})
</script>

<template>
  <div
    ref="wrap"
    class="browser-preview"
    :style="{contentVisibility: 'auto', containIntrinsicSize: 'auto none auto 360px'}"
  >
    <div class="preview-head">
      <h3>Pratinjau di browser</h3>
      <span class="preview-hint">putar untuk melihat motion, MP4 final tetap dirender otomatis</span>
    </div>
    <canvas
      ref="canvas"
      class="preview-canvas"
      :style="{aspectRatio: `${(size() ?? [1080, 1920])[0]} / ${(size() ?? [1080, 1920])[1]}`}"
    />
    <div class="preview-controls">
      <button type="button" class="preview-btn" @click="playing ? pause() : play()">
        {{ playing ? '⏸ Jeda' : '▷ Putar' }}
      </button>
      <input
        type="range" min="0" :max="props.duration" step="0.05"
        :value="time" aria-label="Posisi pratinjau" @input="seek"
      />
      <span class="preview-time">{{ time.toFixed(1) }} / {{ props.duration }}s</span>
    </div>
  </div>
</template>

<style scoped>
.browser-preview {
  margin: 16px 0;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--card);
}
.preview-head {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  align-items: baseline;
  margin-bottom: 10px;
}
.preview-head h3 { font-size: 0.95rem; margin: 0; }
.preview-hint { color: var(--muted-foreground); font-size: 0.75rem; }
.preview-canvas {
  display: block;
  width: 100%;
  max-height: 420px;
  object-fit: contain;
  border-radius: 6px;
  background: #0d1f1a;
}
.preview-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}
.preview-controls input { flex: 1; min-width: 80px; }
.preview-btn {
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--background);
  color: var(--foreground);
  cursor: pointer;
}
.preview-time {
  font-variant-numeric: tabular-nums;
  font-size: 0.75rem;
  color: var(--muted-foreground);
  white-space: nowrap;
}
</style>

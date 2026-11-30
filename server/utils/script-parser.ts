import type {
  CharacterTraits,
  PropTraits,
  SettingTraits,
  UniversalCenterPropType,
  UniversalLeftAction,
  UniversalLeftAvatar,
  UniversalRightAction,
  UniversalRightAvatar,
  UniversalScene,
} from '../../remotion/types/scene'

const LEFT_AVATARS = ['elder', 'person', 'fox', 'robot', 'none']
const RIGHT_AVATARS = ['neighbor', 'person', 'turtle', 'boss', 'fox', 'robot', 'elder', 'none']
const LEFT_ACTIONS = ['idle', 'working', 'pointing', 'sad']
const RIGHT_ACTIONS = ['idle', 'laughing', 'cheering']
const CENTER_TYPES = ['none', 'plant_stage_1', 'plant_stage_2', 'plant_stage_3', 'chart_up', 'trophy', 'custom_image']

const FPS = 30

const SYSTEM = `Kamu adalah pemecah naskah video. Kembalikan HANYA JSON valid: {"scenes": UniversalScene[]}.
UniversalScene = {id:string, durationInFrames:number, narration:string, badgeText?:string,
leftActor?:{avatar:'elder'|'person'|'fox'|'turtle'|'robot'|'neighbor'|'boss'|'none', action:'idle'|'working'|'pointing'|'sad'|'laughing'|'cheering', speech?:string, character?:CharacterTraits},
rightActor?:{avatar:'neighbor'|'person'|'turtle'|'boss'|'fox'|'robot'|'elder'|'none', action:'idle'|'laughing'|'cheering'|'working'|'pointing'|'sad', speech?:string, character?:CharacterTraits},
CharacterTraits={name:string, body:'round'|'slim'|'tall'|'small'|'wide', ears:'pointed'|'long'|'round'|'none', tail:'long'|'short'|'none', horn:boolean, coat:'#rrggbb', accent:'#rrggbb', marking:'spots'|'stripes'|'none'},
centerProp?:{type:'none'|'plant_stage_1'|'plant_stage_2'|'plant_stage_3'|'chart_up'|'trophy'|'custom_image', imageUrl?:string, label?:string, traits?:PropTraits},
setting?:SettingTraits, basis?:string, referenceMediaUrl?:string}.
PropTraits={kind:string, name:string, shape:'round'|'tall'|'wide'|'flat'|'triangle', color:'#rrggbb', accent:'#rrggbb', size:'small'|'medium'|'large', bars:[{label:string,value:number}]},
SettingTraits={kind:string, top:'#rrggbb', bottom:'#rrggbb'}.
Contoh scene lengkap: {"id":"s1","durationInFrames":120,"narration":"Tangkuban Perahu adalah gunung di Jawa Barat.","captionText":"Tangkuban Perahu, gunung Jawa Barat.","setting":{"kind":"gunung","top":"#fdf1e3","bottom":"#b8dc8c"},"centerProp":{"type":"none","traits":{"kind":"gunung","name":"Tangkuban Perahu","shape":"triangle","color":"#8b6f47","accent":"#6fbf57","size":"large"}},"basis":"Legenda Sangkuriang.","leftActor":{"avatar":"none","action":"idle"}}.
Aturan: 3-6 scene; narration HANYA teks yang dibicarakan pengisi suara — buang catatan produksi seperti "Visual:", "Audio (VO)", "Teks di layar:", heading dan nomor bagian; untuk hewan/makhluk apa pun (kancil, rusa, burung, naga, dll.) isi 'character' dengan trait sesuai deskripsi dan set avatar='none' — karakter tidak dibatasi daftar tetap; centerProp.label boleh teks bebas; untuk benda/gunung/senjata/bangunan isi 'centerProp.traits' (bukan daftar tetap) dan 'setting' untuk latar; untuk foto produk nyata pakai 'centerProp.type:'custom_image'' dengan 'imageUrl' persis salah satu key aset yang diberikan; untuk pertanyaan 'mana yang terbaik' WAJIB isi 'bars' pada traits dengan label & nilai serta 'basis' berisi kriteria — nyatakan pendapat jika tanpa data, jangan mengarang fakta; scene yang menyebut benda/gunung/senjata/bangunan WAJIB mengisi 'setting' dan 'centerProp.traits', jangan dikosongkan; speech HANYA jika narration berisi seruan seperti wah/haha/yeay, jika tidak jangan isi; durationInFrames proporsional dengan jumlah kata dikali 30 fps. Jangan memasukkan URL Markdown selain key aset.`

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/** Ambil hanya teks yang dibicarakan dari naskah produksi yang mengandung catatan Visual/Audio. */
export function cleanNarration(raw: unknown): string {
  let text = String(raw || '').replace(/\r/g, '')
  const voBlocks = [...text.matchAll(/Audio\s*\(?[^)]*\)?\s*:\s*([\s\S]*?)(?=\n\s*\d+\.|\n\s*\(Visual\b|$)/gi)]
    .map((m) => m[1] || '')
  const spoken = voBlocks.flatMap((block) =>
    [...block.matchAll(/"([^"]{8,})"/g)].map((m) => m[1]),
  )
  if (spoken.length) text = spoken.join(' ')
  const lines = text.split('\n')
    .map((line) => line.trim())
    .filter((line) =>
      line
      && !/^\s*(?:[-*]?\s*)?(?:visual|audio|teks di layar|format|gaya bahasa|catatan|note|scene|adegan|hook|intro|outro|cta)\s*[:(\[]/i.test(line)
      && !/^\d+\.\s+/.test(line)
      && !/^[A-Z][A-Z\s/&]{4,}$/.test(line),
    )
  return lines.join(' ').replace(/\s+/g, ' ').trim()
}

/** Teks subtitle pendek; narration tetap utuh untuk TTS. */
export function captionOf(text: string, max = 60): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const stop = Math.max(cut.lastIndexOf(' '), Math.floor(max * 0.6))
  return `${clean.slice(0, stop).trimEnd()}…`
}

/** Validasi trait karakter dari LLM tanpa daftar karakter hardcoded. */
export function characterOf(value: unknown): CharacterTraits | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  const hex = (input: unknown) => {
    const color = String(input || '')
    return /^#[0-9a-f]{6}$/i.test(color) ? color : ''
  }
  const pick = <T extends string>(input: unknown, allowed: T[], fallback: T): T =>
    allowed.includes(input as T) ? input as T : fallback
  const traits: CharacterTraits = {
    name: String(v.name || '').trim().slice(0, 24),
    body: pick(v.body, ['round', 'slim', 'tall', 'small', 'wide'] as const, 'round'),
    ears: pick(v.ears, ['pointed', 'long', 'round', 'none'] as const, 'round'),
    tail: pick(v.tail, ['long', 'short', 'none'] as const, 'none'),
    horn: v.horn === true,
    coat: hex(v.coat),
    accent: hex(v.accent),
    marking: pick(v.marking, ['spots', 'stripes', 'none'] as const, 'none'),
  }
  return traits.name || traits.coat || traits.ears !== 'round' || traits.horn ? traits : undefined
}

export function propTraitsOf(value: unknown): PropTraits | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  const hex = (input: unknown) => {
    const color = String(input || '')
    return /^#[0-9a-f]{6}$/i.test(color) ? color : ''
  }
  const bars = Array.isArray(v.bars) ? v.bars.slice(0, 6).map((bar: any) => ({
    label: String(bar?.label || '').trim().slice(0, 18),
    value: Math.max(0, Math.min(100, Number(bar?.value) || 0)),
  })).filter((bar: any) => bar.label) : []
  const traits: PropTraits = {
    kind: String(v.kind || '').trim().slice(0, 24),
    name: String(v.name || '').trim().slice(0, 24),
    shape: (['round', 'tall', 'wide', 'flat', 'triangle'] as const).includes(v.shape as any)
      ? v.shape as PropTraits['shape'] : 'round',
    color: hex(v.color),
    accent: hex(v.accent),
    size: (['small', 'medium', 'large'] as const).includes(v.size as any)
      ? v.size as PropTraits['size'] : 'medium',
    ...(bars.length ? {bars} : {}),
  }
  return traits.name || traits.kind || traits.color || bars.length ? traits : undefined
}

export function settingOf(value: unknown): SettingTraits | undefined {
  if (!value || typeof value !== 'object') return undefined
  const v = value as Record<string, unknown>
  const hex = (input: unknown) => {
    const color = String(input || '')
    return /^#[0-9a-f]{6}$/i.test(color) ? color : ''
  }
  const setting: SettingTraits = {
    kind: String(v.kind || '').trim().slice(0, 24),
    top: hex(v.top),
    bottom: hex(v.bottom),
  }
  return setting.kind || setting.top || setting.bottom ? setting : undefined
}

/** Durasi minimum agar TTS tidak dipaksa mempercepat ucapan di luar batas wajar. */
export function estimateSeconds(scenes: {narration: string}[], perWord = 0.35): number {
  const words = scenes.reduce((total, scene) =>
    total + cleanNarration(scene.narration).split(/\s+/).filter(Boolean).length, 0)
  return Math.max(5, Math.min(300, Math.ceil(words * perWord) + 1))
}

/** Skalakan ulang frame agar total tetap pas dengan durasi baru. */
export function rescaleScenes<T extends {durationInFrames: number}>(scenes: T[], seconds: number): T[] {
  return proportionalFrames(
    scenes.map((scene) => Math.max(1, Number(scene.durationInFrames) || 1)),
    Math.max(1, seconds),
  ).map((frames, i) => ({...scenes[i], durationInFrames: frames})) as T[]
}

function proportionalFrames(weights: number[], durationSec: number): number[] {
  const total = Math.max(1, Math.round(durationSec * FPS))
  const sum = weights.reduce((a, b) => a + b, 0) || weights.length || 1
  let used = 0
  return weights.map((weight, i) => {
    const frames = i === weights.length - 1
      ? Math.max(1, total - used)
      : Math.max(1, Math.round((weight / sum) * total))
    used += frames
    return frames
  })
}

function detectAvatar(text: string, rightSide: boolean) {
  const lower = text.toLowerCase()
  if (/robot|mesin|kode|ai\b/.test(lower)) return 'robot'
  if (/anak|kids|lucu|fox|rubah/.test(lower)) return 'fox'
  if (/turtle|kura|lambat/.test(lower)) return 'turtle'
  if (/bos|manager|atasan|boss/.test(lower)) return 'boss'
  if (/nenek|kakek|tua|elder|petani/.test(lower)) return 'elder'
  if (/tetangga|teman|neighbor/.test(lower)) return 'neighbor'
  return rightSide ? 'neighbor' : 'person'
}

function detectAction(text: string, rightSide: boolean) {
  const lower = text.toLowerCase()
  if (/siram|air|tanam|tumbuh|kerja|bangun|working/.test(lower)) return 'working'
  if (/tunjuk|lihat|pointing/.test(lower)) return 'pointing'
  if (/sedih|sad|kecewa/.test(lower)) return 'sad'
  if (/tawa|lawa|lucu|ha ha|haha/.test(lower)) return rightSide ? 'laughing' : 'idle'
  if (/rayakan|yeay|sukses|cheer/.test(lower)) return rightSide ? 'cheering' : 'idle'
  return 'idle'
}

function detectCenter(text: string): UniversalScene['centerProp'] {
  const lower = text.toLowerCase()
  if (/grafik|chart|naik|pertumbuhan data/.test(lower)) return {type: 'chart_up'}
  if (/trophy|juara|menang|penghargaan/.test(lower)) return {type: 'trophy'}
  if (/akar|bawah tanah|mengakar/.test(lower)) return {type: 'plant_stage_3', label: 'Akar'}
  if (/kecambah|tumbuh|sprout/.test(lower)) return {type: 'plant_stage_2', label: 'Kecambah'}
  if (/biji|benih|tanam/.test(lower)) return {type: 'plant_stage_1', label: 'Biji'}
  return {type: 'none'}
}

function shortSpeech(text: string): string | undefined {
  const found = text.match(/\b(?:wah|wow|haha|hehe|mantap|yeay|astaga|oke|siap|hey)\b/ig)
  return found ? found.slice(0, 2).join(' ') : undefined
}

/** Fallback tanpa API key: pecah per kalimat, 3-6 scene, tetap frame-akurat. */
export function heuristicScenes(naskah: string, durationSec: number): UniversalScene[] {
  const sentences = cleanNarration(naskah)
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean)
  const target = clamp(sentences.length || 1, 3, 6)
  const size = Math.ceil((sentences.length || 1) / target)
  const chunks: string[] = []
  for (let i = 0; i < sentences.length; i += size) {
    chunks.push(sentences.slice(i, i + size).join(' '))
  }
  while (chunks.length < 3) chunks.push(chunks[chunks.length - 1] || 'Lanjut cerita.')
  const scenes = chunks.slice(0, 6)
  const frames = proportionalFrames(scenes.map(s => s.split(/\s+/).length), durationSec)

  return scenes.map((narration, i) => {
    const leftRaw = detectAction(narration, false)
    const rightRaw = detectAction(narration, true)
    const speech = shortSpeech(narration)
    return {
      id: `scene-${i}`,
      durationInFrames: frames[i] ?? Math.max(1, Math.round(durationSec * FPS)),
      narration,
      captionText: captionOf(narration),
      badgeText: i === 0 ? 'MULAI' : undefined,
      leftActor: {
        avatar: (LEFT_AVATARS.includes(detectAvatar(narration, false))
          ? detectAvatar(narration, false)
          : 'person') as UniversalLeftAvatar,
        action: (LEFT_ACTIONS.includes(leftRaw) ? leftRaw : 'idle') as UniversalLeftAction,
        ...(speech ? {speech} : {}),
      },
      rightActor: {
        avatar: (RIGHT_AVATARS.includes(detectAvatar(narration, true))
          ? detectAvatar(narration, true)
          : 'neighbor') as UniversalRightAvatar,
        action: (RIGHT_ACTIONS.includes(rightRaw) ? rightRaw : 'idle') as UniversalRightAction,
        ...(speech ? {speech} : {}),
      },
      centerProp: detectCenter(narration),
    }
  })
}

function sanitize(raw: unknown, naskah: string, durationSec: number): UniversalScene[] {
  const list = Array.isArray(raw) ? raw : []
  const scenes = list.slice(0, 6).filter(item => item && typeof item === 'object')
  if (scenes.length < 3) return heuristicScenes(naskah, durationSec)

  const frames = proportionalFrames(
    scenes.map((s: any) => Math.max(1, cleanNarration(s.narration || s.text || '').split(/\s+/).length)),
    durationSec,
  )

  return scenes.map((item: any, i: number) => {
    // LLM sering mengarang URL; hanya terima key aset/video milik dashboard.
    const mediaKey = (value: unknown) => {
      const key = String(value || '')
      return /^(assets|videos)\/[A-Za-z0-9._-]+$/.test(key) ? key : ''
    }
    const imageUrl = mediaKey(item?.centerProp?.imageUrl)
    const referenceMediaUrl = mediaKey(item?.referenceMediaUrl)
    const centerRaw = item?.centerProp?.type
    const centerType = centerRaw && CENTER_TYPES.includes(centerRaw) && (centerRaw !== 'custom_image' || imageUrl)
      ? centerRaw : 'none'
    const leftActionRaw = item?.leftActor?.action
    const rightActionRaw = item?.rightActor?.action
    const leftAction = leftActionRaw && LEFT_ACTIONS.includes(leftActionRaw) ? leftActionRaw : 'idle'
    const rightAction = rightActionRaw && RIGHT_ACTIONS.includes(rightActionRaw) ? rightActionRaw : 'idle'
    const narration = cleanNarration(item?.narration || item?.text || '') || `Bagian ${i + 1}`
    // Speech harus berasal dari narasi, bukan karangan LLM.
    const speech = shortSpeech(narration)
    const leftCharacter = characterOf(item?.leftActor?.character)
    const rightCharacter = characterOf(item?.rightActor?.character)
    const propTraits = propTraitsOf(item?.centerProp?.traits)
    const setting = settingOf(item?.setting)
    const basis = String(item?.basis || '').trim().slice(0, 200)
    return {
      id: String(item?.id || `scene-${i}`),
      durationInFrames: frames[i] ?? Math.max(1, Math.round(durationSec * FPS)),
      narration,
      captionText: captionOf(narration),
      badgeText: item?.badgeText ? String(item.badgeText).slice(0, 40) : undefined,
      leftActor: item?.leftActor
        ? {
          avatar: (LEFT_AVATARS.includes(item.leftActor.avatar)
            ? item.leftActor.avatar : leftCharacter ? 'none' : 'person') as UniversalLeftAvatar,
          action: leftAction as UniversalLeftAction,
          ...(speech ? {speech} : {}),
          ...(leftCharacter ? {character: leftCharacter} : {}),
        }
        : undefined,
      rightActor: item?.rightActor
        ? {
          avatar: (RIGHT_AVATARS.includes(item.rightActor.avatar)
            ? item.rightActor.avatar : rightCharacter ? 'none' : 'neighbor') as UniversalRightAvatar,
          action: rightAction as UniversalRightAction,
          ...(speech ? {speech} : {}),
          ...(rightCharacter ? {character: rightCharacter} : {}),
        }
        : undefined,
      centerProp: {
        type: centerType as UniversalCenterPropType,
        ...(imageUrl ? {imageUrl} : {}),
        ...(item?.centerProp?.label ? {label: String(item.centerProp.label).slice(0, 60)} : {}),
        ...(propTraits ? {traits: propTraits} : {}),
      },
      ...(setting ? {setting} : {}),
      ...(basis ? {basis} : {}),
      ...(referenceMediaUrl ? {referenceMediaUrl} : {}),
    }
  })
}

/** Bersihkan markdown fence / teks pengantar sebelum JSON.parse. */
export function extractJsonObject(rawText: string): string {
  const text = String(rawText || '')
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const source = fenced?.[1] ?? text
  const start = source.indexOf('{')
  const end = source.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return '{}'
  return source.slice(start, end + 1)
}

export type LlmConfig = {url?: string; key?: string; model?: string}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

function messagesFor(style: string, durationSec: number, naskah: string, assetKeys: string[] = []) {
  const aset = assetKeys.length
    ? `\nAset yang tersedia (boleh dipakai sebagai imageUrl): ${assetKeys.join(', ')}`
    : ''
  return [
    {role: 'system', content: SYSTEM},
    {role: 'user', content: `Gaya: ${style}. Durasi: ${durationSec} detik.\nNaskah:\n${naskah}${aset}`},
  ]
}

function contentOf(data: any): string {
  const content = data?.choices?.[0]?.message?.content
  return typeof content === 'string' ? content : ''
}

/** CF_* di dashboard: CUSTOM_LLM_URL / KEY / MODEL, dengan kompatibilitas lama. */
export type StoredLlmConfig = {
  enabled?: boolean
  url?: string
  model?: string
  key?: string
  timeoutMs?: number
  maxTokens?: number
}

export function resolveLlmConfig(
  override?: LlmConfig,
  runtimeEnv?: Record<string, any>,
  stored?: StoredLlmConfig | null,
) {
  // Prioritas: form override > pengaturan tersimpan > secret Pages > heuristic.
  const env = {...process.env, ...(runtimeEnv || {})} as Record<string, any>
  const clampTimeout = (value: unknown, fallback: number) =>
    Math.min(300_000, Math.max(1_000, Number(value) || fallback))
  const clampTokens = (value: unknown, fallback: number) =>
    Math.min(4096, Math.max(128, Number(value) || fallback))
  if (stored && stored.enabled === false) {
    return {
      url: '', key: '', model: '',
      timeout: clampTimeout(stored.timeoutMs, 15_000),
      maxTokens: clampTokens(stored.maxTokens, 1024),
    }
  }
  const url = String(override?.url || stored?.url || env.CUSTOM_LLM_URL || env.HF_SPACE_URL
    || (env.OPENROUTER_API_KEY ? OPENROUTER_URL : '') || '')
  const envKey = env.CUSTOM_LLM_KEY ?? env.HF_TOKEN ?? env.OPENROUTER_API_KEY ?? ''
  // Key kosong dari form bukan berarti "hapus key", tapi "pakai yang tersimpan".
  const key = String(override?.key || stored?.key || envKey)
  const legacyOpenRouter = !override?.url && !stored?.url && !env.CUSTOM_LLM_URL
    && !env.HF_SPACE_URL && Boolean(env.OPENROUTER_API_KEY)
  const model = String(override?.model || stored?.model || env.CUSTOM_LLM_MODEL || env.HF_MODEL
    || env.OPENROUTER_MODEL
    || (legacyOpenRouter ? 'google/gemini-2.0-flash-exp:free' : 'default'))
  // Model reasoning (mis. Qwen3) butuh ruang sebelum JSON akhir; default 1024 cukup untuk 6 scene.
  const timeout = clampTimeout(stored?.timeoutMs || env.CUSTOM_LLM_TIMEOUT_MS, 15_000)
  const maxTokens = clampTokens(stored?.maxTokens || env.CUSTOM_LLM_MAX_TOKENS, 1024)
  return {url, key, model, timeout, maxTokens}
}

async function callCustomProvider(
  naskah: string,
  style: string,
  durationSec: number,
  config: ReturnType<typeof resolveLlmConfig>,
  assetKeys: string[] = [],
): Promise<UniversalScene[]> {
  let url = config.url.replace(/\/$/, '')
  if (url.endsWith('/v1')) url += '/chat/completions'
  else if (!url.endsWith('/chat/completions')) url += '/v1/chat/completions'

  const isOpenRouter = url.startsWith(OPENROUTER_URL)
  const ask = async (messages: any[], temperature: number) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(config.key ? {authorization: `Bearer ${config.key}`} : {}),
        ...(isOpenRouter
          ? {'HTTP-Referer': 'https://video-dashboard-8q3.pages.dev', 'X-Title': 'Video Generator'}
          : {}),
      },
      // Payload standar: tanpa response_format agar open-weight/custom server tidak menolak.
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature,
        max_tokens: config.maxTokens,
      }),
      signal: AbortSignal.timeout(config.timeout),
    })
    if (!res.ok) throw new Error(`LLM ${res.status}`)
    return contentOf(await res.json())
  }

  const baseMessages = messagesFor(style, durationSec, naskah, assetKeys)
  const first = await ask(baseMessages, 0.3)
  let last = first
  let scenes = sanitize(JSON.parse(extractJsonObject(first))?.scenes, naskah, durationSec)

  // LLM kadang mengabaikan visual pendukung. Minta sekali lagi secara generik sebelum fallback.
  const hasVisual = scenes.some((scene) => scene.setting || scene.centerProp?.traits || scene.centerProp?.imageUrl)
  if (!hasVisual) {
    try {
      last = await ask([
        ...baseMessages,
        {role: 'assistant', content: first},
        {role: 'user', content: 'Lengkapi setting dan centerProp.traits pada SETIAP scene mengikuti contoh di instruksi sistem. Isi sesuai isi narration scene itu masing-masing. Jangan ubah narration, id, atau jumlah scene. Kembalikan HANYA JSON lengkap.'},
      ], 0.2)
      scenes = sanitize(JSON.parse(extractJsonObject(last))?.scenes, naskah, durationSec)
    } catch (e: any) {
      console.warn('[script-parser] retry visual gagal:', e.message)
      return scenes
    }
  }

  // Pertanyaan perbandingan butuh dasar & angka, bukan bar nol atau kriteria tanpa penjelasan.
  if (/terbaik|banding|mana yang|vs\b/i.test(naskah)) {
    const weak = scenes.some((scene) => !scene.basis
      || !(scene.centerProp?.traits?.bars || []).some((bar) => bar.value > 0))
    if (weak) {
      try {
        const retry = await ask([
          ...baseMessages,
          {role: 'assistant', content: last},
          {role: 'user', content: 'Untuk pertanyaan perbandingan, isi basis pada SETIAP scene dengan kriteria/justifikasi singkat dan beri setiap bars.value angka 1-100 sebagai estimasi pendapat (bukan fakta). Jangan ubah narration, id, atau jumlah scene. Kembalikan HANYA JSON lengkap.'},
        ], 0.2)
        scenes = sanitize(JSON.parse(extractJsonObject(retry))?.scenes, naskah, durationSec)
      } catch (e: any) {
        console.warn('[script-parser] retry perbandingan gagal:', e.message)
      }
    }
  }
  return scenes
}

/** Custom provider -> heuristic. Generate tidak pernah gagal karena LLM. */
export async function parseScriptToScenes(
  naskah: string,
  style: string,
  durationSec: number,
  override?: LlmConfig,
  runtimeEnv?: Record<string, any>,
  stored?: StoredLlmConfig | null,
  assetKeys: string[] = [],
): Promise<UniversalScene[]> {
  const config = resolveLlmConfig(override, runtimeEnv, stored)
  if (!config.url) return heuristicScenes(naskah, durationSec)
  try { return await callCustomProvider(naskah, style, durationSec, config, assetKeys) }
  catch (e: any) {
    console.warn('[script-parser] LLM gagal, pakai heuristic:', e.message)
    return heuristicScenes(naskah, durationSec)
  }
}

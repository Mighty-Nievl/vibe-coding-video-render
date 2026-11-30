import {afterEach, describe, expect, it, vi} from 'vitest'
import {
  captionOf, cleanNarration, estimateSeconds, extractJsonObject,
  parseScriptToScenes, propTraitsOf, rescaleScenes, resolveLlmConfig, settingOf,
} from '../server/utils/script-parser'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('extractJsonObject', () => {
  it('membaca JSON dari markdown code fence', () => {
    const raw = 'Berikut hasilnya:\n```json\n{"scenes":[{"id":"s1","narration":"Halo"}]}\n```\nSelesai.'
    expect(JSON.parse(extractJsonObject(raw))).toEqual({
      scenes: [{id: 's1', narration: 'Halo'}],
    })
  })

  it('membuang teks pengantar dan penutup', () => {
    const raw = 'Tentu, ini JSON-nya: {"scenes":[]} semoga membantu.'
    expect(JSON.parse(extractJsonObject(raw))).toEqual({scenes: []})
  })

  it('mengembalikan {} bila tidak ada objek', () => {
    expect(extractJsonObject('tidak ada json di sini')).toBe('{}')
  })
})

describe('prop & latar dinamis dari LLM', () => {
  it('menerima prop bebas, bars berlabel, dan latar', () => {
    const prop = propTraitsOf({
      kind: 'gunung', name: 'Tangkuban Perahu', shape: 'triangle',
      color: '#8b6f47', bars: [{label: 'A', value: 70}, {label: 'B', value: 40}],
    })
    expect(prop?.name).toBe('Tangkuban Perahu')
    expect(prop?.shape).toBe('triangle')
    expect(prop?.bars?.[0]).toEqual({label: 'A', value: 70})
    expect(settingOf({kind: 'hutan', top: '#fdf1e3', bottom: '#b8dc8c'})).toEqual({
      kind: 'hutan', top: '#fdf1e3', bottom: '#b8dc8c',
    })
  })

  it('menolak warna dan nilai bars yang tidak valid', () => {
    const prop = propTraitsOf({name: 'HP', color: 'red', bars: [{label: 'X', value: 999}]})
    expect(prop?.color).toBe('')
    expect(prop?.bars?.[0]?.value).toBe(100)
  })
})

describe('karakter dinamis dari LLM', () => {
  it('menerima trait character dan membuang speech yang tidak ada di narasi', async () => {
    const scenes = [
      {id: 'a', narration: 'Di hutan ada seekor kancil yang pintar.', leftActor: {
        avatar: 'person', speech: 'Haha',
        character: {name: 'Kancil', ears: 'long', tail: 'short', coat: '#a0522d', horn: false},
      }},
      {id: 'b', narration: 'Kancil itu berlari kecil.', centerProp: {type: 'none'}},
      {id: 'c', narration: 'Teman-temannya ikut bermain.', centerProp: {type: 'none'}},
    ]
    const content = JSON.stringify({scenes})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true, json: async () => ({choices: [{message: {content}}]}),
    }))
    const result = await parseScriptToScenes(
      'Di hutan ada kancil.', 'story', 9,
      {url: 'https://example.invalid/v1/chat/completions'},
    )
    expect(result[0]?.leftActor?.character?.name).toBe('Kancil')
    expect(result[0]?.leftActor?.character?.ears).toBe('long')
    expect(result[0]?.leftActor?.speech).toBeUndefined()
  })
})

describe('parseScriptToScenes LLM output', () => {
  it('membuang URL aset hasil karangan LLM', async () => {
    const content = JSON.stringify({scenes: [
      {id: 'a', narration: 'Satu.', centerProp: {type: 'custom_image', imageUrl: 'https://example.com/a.png'}},
      {id: 'b', narration: 'Dua.', centerProp: {type: 'trophy'}},
      {id: 'c', narration: 'Tiga.', centerProp: {type: 'none'}, referenceMediaUrl: 'https://example.com/v.mp4'},
    ]})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({choices: [{message: {content}}]}),
    }))
    const scenes = await parseScriptToScenes('Satu. Dua. Tiga.', 'pastel-kids', 9, {
      url: 'https://example.invalid/v1/chat/completions',
    })
    expect(scenes).toHaveLength(3)
    expect(scenes[0]?.centerProp?.type).toBe('none')
    expect(scenes[0]?.centerProp?.imageUrl).toBeUndefined()
    expect(scenes[2]?.referenceMediaUrl).toBeUndefined()
  })
})

describe('resolveLlmConfig', () => {
  it('membaca secret dari runtime env Cloudflare', () => {
    const config = resolveLlmConfig(undefined, {
      CUSTOM_LLM_URL: 'https://example.invalid/v1',
      CUSTOM_LLM_MODEL: 'fast-model',
      CUSTOM_LLM_MAX_TOKENS: '512',
    })
    expect(config.url).toBe('https://example.invalid/v1')
    expect(config.model).toBe('fast-model')
    expect(config.maxTokens).toBe(512)
  })

  it('setelan tersimpan mengalahkan env dan bisa mematikan LLM', () => {
    const saved = resolveLlmConfig(
      undefined,
      {CUSTOM_LLM_URL: 'https://env.invalid/v1'},
      {url: 'https://saved.invalid/v1', model: 'saved-model'},
    )
    expect(saved.url).toBe('https://saved.invalid/v1')
    expect(saved.model).toBe('saved-model')

    const off = resolveLlmConfig(
      undefined,
      {CUSTOM_LLM_URL: 'https://env.invalid/v1'},
      {enabled: false},
    )
    expect(off.url).toBe('')

    const fallbackKey = resolveLlmConfig(
      {url: 'https://saved.invalid/v1', key: ''},
      {CUSTOM_LLM_KEY: 'env-key'},
      {key: 'saved-key'},
    )
    expect(fallbackKey.key).toBe('saved-key')
  })
})

describe('naskah produksi & pacing', () => {
  it('membuang catatan Visual/Audio dan mengambil ucapan', () => {
    const raw = 'HOOK\n(Visual: Close-up ke kamera dengan ekspresi antusias.)\n'
      + 'Audio (VO/Talking Head):\n"Sekarang bikin aplikasi tanpa hafal sintaks."\n'
      + '2. PENJELASAN INTI\nAudio (VO): "Simpelnya gini, kamu jadi sutradara."'
    const clean = cleanNarration(raw)
    expect(clean).toContain('Sekarang bikin aplikasi')
    expect(clean).toContain('Simpelnya gini')
    expect(clean).not.toContain('Visual:')
    expect(clean).not.toContain('HOOK')
    expect(clean).not.toContain('PENJELASAN')
  })

  it('membatasi subtitle tanpa memotong narration', () => {
    const long = 'Ini adalah kalimat narasi yang sangat panjang dan terus berlanjut sampai melewati batas layar.'
    const caption = captionOf(long, 60)
    expect(caption.length).toBeLessThanOrEqual(60)
    expect(caption.endsWith('…')).toBe(true)
  })

  it('estimasi durasi dan rescale frame tetap pas', () => {
    const scenes = [
      {id: 'a', narration: 'satu', durationInFrames: 30},
      {id: 'b', narration: 'dua', durationInFrames: 60},
    ]
    const seconds = estimateSeconds(scenes)
    expect(seconds).toBeGreaterThanOrEqual(5)
    const scaled = rescaleScenes(scenes, 12)
    expect(scaled.reduce((sum, s) => sum + s.durationInFrames, 0)).toBe(360)
    expect(scaled[0]?.id).toBe('a')
  })
})

describe('parseScriptToScenes fallback', () => {
  it('pakai heuristic saat endpoint custom gagal', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const scenes = await parseScriptToScenes(
      'Cerita pertama. Cerita kedua. Cerita ketiga.',
      'pastel-kids',
      30,
      {url: 'https://example.invalid/v1/chat/completions'},
    )
    expect(scenes.length).toBeGreaterThanOrEqual(3)
    expect(scenes[0]?.narration).toContain('Cerita')
    expect(warn).toHaveBeenCalled()
  })
})

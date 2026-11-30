import {afterEach, describe, expect, it, vi} from 'vitest'
import {extractJsonObject, parseScriptToScenes, resolveLlmConfig} from '../server/utils/script-parser'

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

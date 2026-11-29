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

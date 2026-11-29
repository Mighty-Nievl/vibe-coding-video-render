import {afterEach, describe, expect, it, vi} from 'vitest'
import {extractJsonObject, parseScriptToScenes} from '../server/utils/script-parser'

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

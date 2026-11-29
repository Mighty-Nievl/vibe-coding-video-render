import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../utils/api'

afterEach(() => { vi.unstubAllGlobals() })

describe('api error messages', () => {
  it('uses statusMessage instead of the boolean error flag', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => ({ error: true, statusMessage: 'GitHub dispatch gagal: 403' }),
    }))
    await expect(api('/api/generate')).rejects.toThrow('GitHub dispatch gagal: 403')
  })

  it('falls back to message then status text', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: true, message: 'Naskah kosong' }),
    }))
    await expect(api('/api/generate')).rejects.toThrow('Naskah kosong')
  })
})

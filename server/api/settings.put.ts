import { publicSettings, readSettings, saveSettings, type LlmSettings } from '../utils/settings'

function text(value: unknown, max: number) {
  return String(value ?? '').trim().slice(0, max)
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const url = text(body?.url, 500)
  if (url && !/^https?:\/\//i.test(url)) {
    throw createError({ statusCode: 400, statusMessage: 'Endpoint harus http(s)' })
  }
  const previous = await readSettings(event)
  const value: LlmSettings = {
    enabled: body?.enabled !== false,
    url,
    model: text(body?.model, 200),
    // Field kosong = pertahankan key yang tersimpan.
    key: text(body?.key, 500) || previous?.key || '',
    timeoutMs: Math.min(300_000, Math.max(1_000, Number(body?.timeoutMs) || 30_000)),
    maxTokens: Math.min(4096, Math.max(128, Number(body?.maxTokens) || 1024)),
  }
  return publicSettings(await saveSettings(event, value))
})

import { envOf } from '../../utils/store'
import { readSettings } from '../../utils/settings'
import { resolveLlmConfig } from '../../utils/script-parser'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const stored = await readSettings(event)
  const override = body?.url ? {
    url: String(body.url).slice(0, 500),
    model: String(body?.model || '').slice(0, 200),
    key: String(body?.key || '').slice(0, 500),
  } : undefined
  const config = resolveLlmConfig(override, envOf(event), stored)
  if (!config.url) throw createError({ statusCode: 400, statusMessage: 'Provider belum dikonfigurasi' })

  let target = config.url.replace(/\/$/, '')
  if (target.endsWith('/v1')) target += '/chat/completions'
  else if (!target.endsWith('/chat/completions')) target += '/v1/chat/completions'

  const started = Date.now()
  try {
    const res = await fetch(target, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(config.key ? {authorization: `Bearer ${config.key}`} : {}),
      },
      body: JSON.stringify({
        model: config.model,
        messages: [{role: 'user', content: 'Balas hanya JSON: {"ok":true}'}],
        temperature: 0,
        max_tokens: 64,
      }),
      signal: AbortSignal.timeout(Math.min(config.timeout, 30_000)),
    })
    const raw = await res.text()
    let sample = ''
    try {
      const parsed = JSON.parse(raw)
      sample = String(parsed?.choices?.[0]?.message?.content || '').slice(0, 160)
    } catch { sample = raw.slice(0, 160) }
    return {
      ok: res.ok,
      status: res.status,
      latencyMs: Date.now() - started,
      model: config.model,
      sample,
    }
  } catch (e: any) {
    return {ok: false, status: 0, latencyMs: Date.now() - started,
      error: String(e?.message || e).slice(0, 200)}
  }
})

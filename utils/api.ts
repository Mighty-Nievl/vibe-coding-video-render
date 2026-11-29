import { invalidateSession } from './dashboard-state'

function timeoutFor(path: string, method: string) {
  if (method !== 'GET') return 60_000
  if (path.startsWith('/api/stream')) return 0
  return 15_000
}

/** Satu jalur fetch: cookie same-origin, timeout, dan parsing error h3 yang benar. */
export async function api(path: string, options: RequestInit = {}) {
  const method = options.method || 'GET'
  const ms = timeoutFor(path, method)
  const controller = ms ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), ms) : null

  try {
    const res = await fetch(path, {
      ...options,
      credentials: 'same-origin',
      ...(controller ? { signal: controller.signal } : {}),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      if (res.status === 401) {
        invalidateSession()
        throw new Error('Sesi berakhir. Silakan masuk lagi.')
      }
      const detail = [data.statusMessage, data.message, typeof data.error === 'string' ? data.error : '']
        .find(value => typeof value === 'string' && value.trim())
      throw new Error(String(detail || res.statusText || 'Permintaan gagal'))
    }
    return data
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('Permintaan timeout. Silakan coba lagi.')
    throw e
  } finally {
    if (timer) clearTimeout(timer)
  }
}

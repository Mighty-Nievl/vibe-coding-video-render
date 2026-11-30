import { watch } from 'vue'
import { api } from '~/utils/api'
import { authenticated, clearState } from '~/utils/dashboard-state'
import { notify } from './useToast'
import { connectStream, stopRealtime } from './useStream'
import { loadAssets } from './useAssets'
import { loadFeatured, loadVideos } from './useVideos'
import { refreshJobs } from './useJobs'

let guardInstalled = false

/** Sesi hangus harus menghentikan SSE dan timer fallback, bukan hanya menyembunyikan UI. */
export function installAuthGuard() {
  if (guardInstalled) return
  guardInstalled = true
  watch(authenticated, (value) => {
    if (!value) stopRealtime()
  })
}

export async function login(value: string) {
  const key = value.trim()
  if (!key) throw new Error('Kunci tidak boleh kosong')
  await api('/api/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key }),
  })
  authenticated.value = true
  try {
    await refreshJobs()
    await Promise.all([loadFeatured(), loadVideos(), loadAssets()])
    connectStream()
    notify('Berhasil masuk.', 'ok')
  } catch (e: any) {
    authenticated.value = false
    throw e
  }
}

export async function logout() {
  stopRealtime()
  try { await api('/api/logout', { method: 'POST' }) } catch { /* abaikan */ }
  clearState()
  // clearState() hanya mereset data; status login harus dimatikan eksplisit.
  authenticated.value = false
}

export function useAuth() {
  return { authenticated, login, logout }
}

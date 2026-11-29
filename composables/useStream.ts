import { jobFailure } from '~/utils/progress'
import {
  busy, current, jobs, jobsError, lastNotified, loadingJobs, status, streamStatus,
} from '~/utils/dashboard-state'
import { browserNotify, notify } from './useToast'
import { refreshJobs, syncCurrent } from './useJobs'
import { loadVideos } from './useVideos'

let source: EventSource | null = null
let listTimer: ReturnType<typeof setInterval> | null = null
let lastErrorToast = 0

function stopFallback() {
  if (listTimer) clearInterval(listTimer)
  listTimer = null
}

function reportError(message: string) {
  const now = Date.now()
  if (now - lastErrorToast < 30_000) return
  lastErrorToast = now
  jobsError.value = message
  notify(message, 'err')
}

export function stopRealtime() {
  stopFallback()
  if (source) source.close()
  source = null
  streamStatus.value = 'offline'
}

export function connectStream() {
  stopRealtime()
  source = new EventSource('/api/stream')

  source.addEventListener('stream-error', (e: any) => {
    try { reportError(JSON.parse(e.data).message || 'Gagal memuat status dari server') }
    catch { /* abaikan payload rusak */ }
  })

  source.addEventListener('jobs', (e: any) => {
    try {
      jobs.value = JSON.parse(e.data)
      jobsError.value = ''
      loadingJobs.value = false
      streamStatus.value = 'live'
      lastErrorToast = 0
      stopFallback()
      syncCurrent()
      const done = current.value
      if (done?.status === 'completed' && lastNotified.value !== String(done.id)) {
        lastNotified.value = String(done.id)
        const failed = jobFailure(done)
        const text = failed
          ? `Render gagal: ${failed}`
          : 'Render selesai. Video tersedia di daftar Video.'
        busy.value = false
        status.value = text
        notify(text, failed ? 'err' : 'ok')
        browserNotify(text)
        loadVideos()
      }
    } catch { /* abaikan payload rusak */ }
  })

  // EventSource akan retry sendiri; jangan ditutup di sini.
  source.onerror = () => {
    if (!source) return
    streamStatus.value = 'reconnecting'
    if (!listTimer) {
      listTimer = setInterval(() => {
        if (source?.readyState === 1) {
          stopFallback()
          streamStatus.value = 'live'
          return
        }
        streamStatus.value = 'polling'
        refreshJobs().catch(() => {})
      }, 15_000)
    }
  }
}

export function cleanupStream() { stopRealtime() }

export function useStream() {
  return { streamStatus, connectStream, stopRealtime }
}

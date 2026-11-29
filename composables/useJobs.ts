import { computed } from 'vue'
import { api } from '~/utils/api'
import {
  fmtDur, jobFailure, jobProgress, jobSteps, stepDuration, stepIcon,
} from '~/utils/progress'
import {
  activeTab, busy, current, formError, jobs, jobsError,
  lastNotified, loadingJobs, naskah, openJob, options, refreshingStatus, search, selectedAssets, status,
  statusFilter, sortOrder, title, visibleJobsCount,
} from '~/utils/dashboard-state'
import { notify, requestNotificationAccess } from './useToast'

export function syncCurrent() {
  if (!current.value) {
    const first = jobs.value[0]
    if (first) current.value = first
    return
  }
  const id = String(current.value?.id || '')
  const match = jobs.value.find(j => String(j.id) === id)
  if (match) current.value = match
}

export const progress = computed(() => jobProgress(current.value || {}))
export const steps = computed(() => jobSteps(current.value || {}))

export const currentSteps = computed(() => {
  const raw = current.value?.steps
  if (!Array.isArray(raw) || !raw.length) return []
  return raw.map((s: any) => ({
    ...s,
    done: s.status === 'completed',
    running: s.status === 'in_progress',
    failed: s.status === 'completed' && s.conclusion && s.conclusion !== 'success',
  }))
})

export const failure = computed(() => jobFailure(current.value))

export const filteredJobs = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = jobs.value.filter(j => {
    if (q && !String(j.title || '').toLowerCase().includes(q) && !String(j.id).includes(q)) return false
    if (statusFilter.value === 'done') return j.status === 'completed' && !jobFailure(j)
    if (statusFilter.value === 'failed') return Boolean(jobFailure(j))
    if (statusFilter.value === 'running') return j.status !== 'completed'
    return true
  })
  return [...list].sort((a, b) => {
    const diff = String(b.created_at || '').localeCompare(String(a.created_at || ''))
    return sortOrder.value === 'newest' ? diff : -diff
  })
})

export const visibleJobs = computed(() => filteredJobs.value.slice(0, visibleJobsCount.value))

export function showMoreJobs() { visibleJobsCount.value += 20 }

export function badgeClass(job: any) {
  if (job.status === 'completed') return job.conclusion === 'success' ? 'badge ok' : 'badge err'
  return 'badge run'
}

export function badgeText(job: any) {
  if (job.status === 'completed') {
    return job.conclusion === 'success' ? 'success' : String(job.conclusion || 'failed')
  }
  return String(job.status || 'queued')
}

export function escapeHtml(s: string) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c],
  )
}

export function elapsed(job: any) {
  if (!job?.created_at) return '—'
  const sec = Math.max(0, Math.floor((Date.now() - new Date(job.created_at).getTime()) / 1000))
  const m = Math.floor(sec / 60)
  return m > 0 ? `${m}m ${sec % 60}s` : `${sec}s`
}

export async function refreshJobs() {
  loadingJobs.value = true
  try {
    jobs.value = await api('/api/jobs')
    jobsError.value = ''
    syncCurrent()
  } catch (e: any) {
    if (/sesi berakhir|unauthorized|401/i.test(e.message)) throw e
    jobsError.value = `Gagal memuat job: ${e.message}`
  } finally {
    loadingJobs.value = false
  }
}

export async function refreshStatus(id: string) {
  try {
    current.value = await api(`/api/status?run=${encodeURIComponent(id)}`)
    syncCurrent()
  } catch (e: any) { jobsError.value = e.message }
}

export async function refreshCurrent() {
  const id = current.value?.id
  if (!id || refreshingStatus.value) return
  refreshingStatus.value = true
  try {
    await refreshStatus(String(id))
    await refreshJobs()
  } finally {
    refreshingStatus.value = false
  }
}

export async function submit(llmConfig?: {url?: string; key?: string; model?: string}) {
  formError.value = ''
  if (!naskah.value.trim()) {
    formError.value = 'Naskah wajib diisi.'
    return
  }
  busy.value = true
  requestNotificationAccess()
  status.value = 'Mengirim ke GitHub Actions...'
  try {
    const job = await api('/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: title.value.trim() || 'Vibe coding',
        naskah: naskah.value,
        ...options,
        assets: selectedAssets.value,
        ...(llmConfig ? {llmConfig} : {}),
      }),
    })
    status.value = `Job dibuat: ${job.id}`
    lastNotified.value = ''
    current.value = job
    activeTab.value = 'status'
    notify('Job berhasil dibuat.', 'ok')
    busy.value = false
    refreshStatus(job.id)
    refreshJobs()
  } catch (e: any) {
    status.value = 'Gagal: ' + e.message
    busy.value = false
    notify('Gagal: ' + e.message, 'err')
  }
}

export function retry(job: any) {
  if (busy.value) return
  title.value = job.title || title.value
  naskah.value = job.naskah || ''
  options.aspect = job.aspect || options.aspect
  options.style = job.style || options.style
  options.voice = job.voice || options.voice
  options.template = job.template || options.template
  options.duration = Number(job.duration) || options.duration
  selectedAssets.value = Array.isArray(job.assets) ? [...job.assets] : []
  activeTab.value = 'generate'
  formError.value = ''
  notify('Form diisi. Periksa naskah lalu tekan Generate.', 'ok')
}

export async function deleteJob(id: string) {
  if (!window.confirm('Hapus job ini? Tindakan ini tidak bisa dibatalkan.')) return
  try {
    await api(`/api/jobs?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
    jobs.value = jobs.value.filter(j => String(j.id) !== String(id))
    if (String(current.value?.id) === String(id)) current.value = null
    notify('Job dihapus.', 'ok')
  } catch (e: any) { notify(e.message, 'err') }
}

export function toggleJob(id: string) {
  openJob.value = openJob.value === id ? null : id
}

export function useJobs() {
  return {
    current, jobs, busy, loadingJobs, refreshingStatus, statusFilter, sortOrder, visibleJobsCount,
    jobsError, openJob, search, formError, status, title, naskah, options,
    progress, steps, currentSteps, failure, filteredJobs, visibleJobs,
    badgeClass, badgeText, escapeHtml, elapsed, syncCurrent, showMoreJobs, refreshJobs, refreshStatus, refreshCurrent,
    submit, retry, deleteJob, toggleJob,
    jobProgress, jobSteps, jobFailure, stepDuration, stepIcon, fmtDur,
  }
}

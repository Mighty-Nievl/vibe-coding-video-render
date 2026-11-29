import { computed, reactive, ref } from 'vue'
import type { AssetFile, Job, Video } from './types'

/** State bersama dashboard. Aplikasi berjalan SPA (ssr: false), jadi aman untuk modul state. */

export const title = ref('Vibe coding')
export const naskah = ref('')
export const formError = ref('')
export const status = ref('Siap.')
export const current = ref<Job | null>(null)
export const jobs = ref<Job[]>([])
export const videos = ref<Video[]>([])
export const assets = ref<AssetFile[]>([])
export const selectedAssets = ref<string[]>([])
export const featured = ref<Video | null>(null)
export const busy = ref(false)
export const pendingUploads = ref(0)
export const uploadStatuses = ref<Array<{ name: string; state: 'uploading' | 'done' | 'error' }>>([])
export const uploading = computed(() => pendingUploads.value > 0)
export const streamStatus = ref<'live' | 'reconnecting' | 'polling' | 'offline'>('offline')
export const loadingJobs = ref(true)
export const refreshingStatus = ref(false)
export const lastNotified = ref('')
export const loadingMore = ref(false)
export const videoCursor = ref<string | null>(null)
export const videoSearch = ref('')
export const videoSort = ref<'newest' | 'oldest' | 'size'>('newest')
export const statusFilter = ref<'all' | 'running' | 'done' | 'failed'>('all')
export const sortOrder = ref<'newest' | 'oldest'>('newest')
export const visibleJobsCount = ref(20)
export const jobsError = ref('')
export const videosError = ref('')
export const assetsError = ref('')
export const dark = ref(false)
export const entered = ref(false)
export const authenticated = ref(false)
export const toast = ref<{ text: string; kind: 'ok' | 'err' } | null>(null)
export const openJob = ref<string | null>(null)
export const search = ref('')
export const previewVideo = ref<{ key: string; id: string; url?: string } | null>(null)
export const dialogEl = ref<HTMLDialogElement | null>(null)
export const activeTab = ref<'generate' | 'status' | 'jobs' | 'videos' | 'settings'>('generate')

export const options = reactive({
  aspect: '16:9',
  style: 'cinematic',
  voice: 'id-ID',
  template: 'explainer',
  duration: 30,
})

export const tabs = [
  { id: 'generate', label: 'Buat', icon: '＋' },
  { id: 'status', label: 'Status', icon: '◌' },
  { id: 'jobs', label: 'Job', icon: '≡' },
  { id: 'videos', label: 'Video', icon: '▷' },
  { id: 'settings', label: 'Setelan', icon: '⚙' },
] as const

/** Dipanggil oleh lapisan API saat server menolak sesi. */
export function invalidateSession() {
  authenticated.value = false
}

export function clearState() {
  title.value = 'Vibe coding'
  naskah.value = ''
  formError.value = ''
  status.value = 'Siap.'
  current.value = null
  jobs.value = []
  videos.value = []
  assets.value = []
  featured.value = null
  selectedAssets.value = []
  openJob.value = null
  search.value = ''
  statusFilter.value = 'all'
  sortOrder.value = 'newest'
  visibleJobsCount.value = 20
  refreshingStatus.value = false
  lastNotified.value = ''
  pendingUploads.value = 0
  uploadStatuses.value = []
  streamStatus.value = 'offline'
  jobsError.value = ''
  videoSearch.value = ''
  videoSort.value = 'newest'
  videosError.value = ''
  assetsError.value = ''
  activeTab.value = 'generate'
}

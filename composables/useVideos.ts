import { computed } from 'vue'
import { api } from '~/utils/api'
import {
  dialogEl, featured, loadingMore, previewVideo, videoCursor, videoSearch,
  videoSort, videos, videosError,
} from '~/utils/dashboard-state'
import { notify } from './useToast'

export const filteredVideos = computed(() => {
  const q = videoSearch.value.trim().toLowerCase()
  const list = videos.value.filter(v =>
    !q || String(v.name || '').toLowerCase().includes(q) || String(v.id).toLowerCase().includes(q),
  )
  return [...list].sort((a, b) => {
    if (videoSort.value === 'size') return Number(b.size || 0) - Number(a.size || 0)
    const diff = String(b.created_at || '').localeCompare(String(a.created_at || ''))
    return videoSort.value === 'newest' ? diff : -diff
  })
})

export async function loadFeatured() {
  try {
    const data: any = await api('/api/featured')
    featured.value = data.featured ? { ...data.featured, featured: true } : null
  } catch { featured.value = null }
}

export async function loadVideos(reset = true) {
  try {
    const cursor = !reset && videoCursor.value
      ? `&cursor=${encodeURIComponent(videoCursor.value)}`
      : ''
    const data: any = await api(`/api/videos?limit=50${cursor}`)
    const stored = reset
      ? (data.videos || [])
      : [...videos.value, ...(data.videos || [])]
    const unique = stored.filter(
      (v: any, i: number, all: any[]) => all.findIndex(x => x.key === v.key) === i,
    )
    videos.value = unique
    videoCursor.value = data.cursor || null
    videosError.value = ''
  } catch (e: any) {
    videosError.value = `Gagal memuat video: ${e.message}`
  }
}

export async function loadMoreVideos() {
  if (!videoCursor.value || loadingMore.value) return
  loadingMore.value = true
  try { await loadVideos(false) }
  finally { loadingMore.value = false }
}

export async function deleteVideo(key: string) {
  if (!window.confirm('Hapus video ini? Tindakan ini tidak bisa dibatalkan.')) return
  try {
    await api(`/api/videos?key=${encodeURIComponent(key)}`, { method: 'DELETE' })
    videos.value = videos.value.filter(v => v.key !== key)
    notify('Video dihapus.', 'ok')
  } catch (e: any) { notify(e.message, 'err') }
}

export function openPreview(v: { key: string; id: string; url?: string }) {
  previewVideo.value = v
  dialogEl.value?.showModal()
}

export function closePreview() { dialogEl.value?.close() }

export function useVideos() {
  return {
    videos, featured, filteredVideos, videoCursor, videoSearch, videoSort,
    loadingMore, videosError, previewVideo, dialogEl,
    loadFeatured, loadVideos, loadMoreVideos, deleteVideo, openPreview, closePreview,
  }
}

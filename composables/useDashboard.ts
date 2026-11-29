import { watch, type WatchStopHandle } from 'vue'
import * as state from '~/utils/dashboard-state'
import { api } from '~/utils/api'
import { applyTheme, useTheme } from './useTheme'
import { cleanupToast, useToast } from './useToast'
import { refreshJobs, useJobs } from './useJobs'
import { loadFeatured, loadVideos, useVideos } from './useVideos'
import { loadAssets, useAssets } from './useAssets'
import { installAuthGuard, useAuth } from './useAuth'
import { cleanupStream, connectStream, useStream } from './useStream'

const TAB_IDS = ['generate', 'status', 'jobs', 'videos', 'settings'] as const
let tabSyncInstalled = false
let suppressTabPush = false
let tabStop: WatchStopHandle | null = null

function tabFromUrl(): typeof TAB_IDS[number] | null {
  if (typeof window === 'undefined') return null
  const value = new URLSearchParams(window.location.search).get('tab')
  return TAB_IDS.includes(value as any) ? value as typeof TAB_IDS[number] : null
}

function onPopState() {
  suppressTabPush = true
  state.activeTab.value = tabFromUrl() || 'generate'
  suppressTabPush = false
}

/** Facade: components memakai satu pintu, logika dibagi per domain. */
export function useDashboard() {
  function installTabSync() {
    if (tabSyncInstalled || typeof window === 'undefined') return
    tabSyncInstalled = true
    const initial = tabFromUrl()
    if (initial) state.activeTab.value = initial
    window.addEventListener('popstate', onPopState)
    tabStop = watch(state.activeTab, (tab) => {
      if (suppressTabPush) return
      const url = new URL(window.location.href)
      if (tab === 'generate') url.searchParams.delete('tab')
      else url.searchParams.set('tab', tab)
      window.history.pushState({ tab }, '', url)
    }, { flush: 'sync' })
  }
  function installDialogOutsideClick() {
    if ('closedBy' in HTMLDialogElement.prototype) return
    const dialog = state.dialogEl.value
    if (!dialog) return
    let pressedOutside = false
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY < r.bottom
    }
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e) })
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e)) dialog.close() })
  }

  function onVisibility() {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible' && state.authenticated.value) {
      refreshJobs()
    }
  }

  function onMountedDashboard() {
    installAuthGuard()
    installTabSync()
    document.addEventListener('visibilitychange', onVisibility)
    requestAnimationFrame(() => { state.entered.value = true })
    applyTheme(localStorage.getItem('dash-theme') !== 'light')
    installDialogOutsideClick()

    // Cek sesi lewat endpoint publik dulu; jangan panggil /api/jobs saat belum login.
    api('/api/session')
      .then(async (session: any) => {
        if (!session?.authenticated) {
          state.authenticated.value = false
          return
        }
        await refreshJobs()
        state.authenticated.value = true
        await Promise.all([loadFeatured(), loadVideos(), loadAssets()])
        connectStream()
      })
      .catch(() => state.invalidateSession())
  }

  function cleanup() {
    tabStop?.()
    tabStop = null
    tabSyncInstalled = false
    if (typeof window !== 'undefined') window.removeEventListener('popstate', onPopState)
    document.removeEventListener('visibilitychange', onVisibility)
    cleanupStream()
    cleanupToast()
  }

  return {
    ...state,
    api,
    ...useToast(),
    ...useJobs(),
    ...useVideos(),
    ...useAssets(),
    ...useTheme(),
    ...useAuth(),
    ...useStream(),
    onMountedDashboard,
    cleanup,
  }
}

import { ref } from 'vue'
import { toast } from '~/utils/dashboard-state'

let toastTimer: ReturnType<typeof setTimeout> | null = null
const copied = ref(false)

export async function copyToast() {
  if (!toast.value || typeof navigator === 'undefined' || !navigator.clipboard) return
  try {
    await navigator.clipboard.writeText(toast.value.text)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  } catch { copied.value = false }
}

export function notify(text: string, kind: 'ok' | 'err' = 'ok') {
  toast.value = { text, kind }
  copied.value = false
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = null }, 4500)
}

export function browserNotify(text: string) {
  if (typeof document === 'undefined' || !document.hidden) return
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  try { new Notification('Video Generator', { body: text }) } catch { /* diabaikan */ }
}

export function requestNotificationAccess() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {})
  }
}

export function cleanupToast() {
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = null
}

export function useToast() {
  return { toast, copied, notify, copyToast, browserNotify, requestNotificationAccess }
}

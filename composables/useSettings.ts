import { ref, watch } from 'vue'
import { api } from '~/utils/api'
import { notify } from './useToast'

export type SettingsView = {
  configured: boolean
  enabled: boolean
  url: string
  model: string
  hasKey: boolean
  timeoutMs: number
  maxTokens: number
  source: 'env' | 'settings'
  preset: string
  updatedAt: string | null
}

export type SettingsPayload = {
  enabled: boolean
  url: string
  model: string
  key: string
  timeoutMs: number
  maxTokens: number
}

export const settings = ref<SettingsView | null>(null)
export const settingsError = ref('')
export const settingsBusy = ref(false)
export const testBusy = ref(false)
export const testResult = ref<any>(null)

export async function loadSettings() {
  try {
    settings.value = await api('/api/settings') as SettingsView
    settingsError.value = ''
  } catch (e: any) {
    settingsError.value = e?.message || 'Gagal memuat setelan'
  }
}

export async function saveSettings(payload: SettingsPayload) {
  settingsBusy.value = true
  try {
    settings.value = await api('/api/settings', {
      method: 'PUT',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(payload),
    }) as SettingsView
    settingsError.value = ''
    notify('Setelan provider disimpan.', 'ok')
    return true
  } catch (e: any) {
    settingsError.value = e?.message || 'Gagal menyimpan setelan'
    notify(settingsError.value, 'err')
    return false
  } finally {
    settingsBusy.value = false
  }
}

export async function testProvider(payload: SettingsPayload) {
  testBusy.value = true
  testResult.value = null
  try {
    testResult.value = await api('/api/settings/test', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify(payload),
    })
    notify(testResult.value?.ok ? 'Koneksi provider berhasil.' : 'Uji koneksi gagal.',
      testResult.value?.ok ? 'ok' : 'err')
    return testResult.value
  } catch (e: any) {
    testResult.value = {ok: false, error: e?.message || 'Uji koneksi gagal'}
    return testResult.value
  } finally {
    testBusy.value = false
  }
}

/** Dipanggil sekali oleh facade dashboard. */
export function installSettingsSync() {
  watch(settings, (value) => {
    if (value) settingsError.value = ''
  })
}

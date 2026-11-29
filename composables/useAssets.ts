import { api } from '~/utils/api'
import {
  assets, assetsError, selectedAssets, pendingUploads, uploadStatuses, uploading,
} from '~/utils/dashboard-state'
import { notify } from './useToast'

export async function loadAssets() {
  try {
    const data: any = await api('/api/assets')
    assets.value = data.assets || []
    assetsError.value = ''
  } catch (e: any) {
    assetsError.value = `Gagal memuat aset: ${e.message}`
  }
}

export async function uploadAsset(file: File) {
  pendingUploads.value++
  const entry: { name: string; state: 'uploading' | 'done' | 'error' } = {
    name: file.name, state: 'uploading',
  }
  uploadStatuses.value.push(entry)
  try {
    const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    const sha256 = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
    const result: any = await api('/api/upload', {
      method: 'POST',
      headers: {
        'content-type': file.type || 'application/octet-stream',
        'x-upload-kind': 'asset',
        'x-file-name': encodeURIComponent(file.name),
        'x-file-id': file.name.replace(/[^A-Za-z0-9._-]/g, '_').replace(/\.[^.]+$/, ''),
        'x-file-sha256': sha256,
      },
      body: file,
    })
    entry.state = 'done'
    if (!selectedAssets.value.includes(result.key)) selectedAssets.value.push(result.key)
    await loadAssets()
    notify(`Aset ${file.name} diunggah.`, 'ok')
  } catch (e: any) {
    entry.state = 'error'
    notify(e.message, 'err')
  } finally {
    pendingUploads.value = Math.max(0, pendingUploads.value - 1)
  }
}

export async function deleteAsset(key: string) {
  if (!window.confirm('Hapus aset ini dari penyimpanan?')) return
  try {
    await api(`/api/videos?key=${encodeURIComponent(key)}`, { method: 'DELETE' })
    assets.value = assets.value.filter(a => a.key !== key)
    selectedAssets.value = selectedAssets.value.filter(k => k !== key)
    notify('Aset dihapus.', 'ok')
  } catch (e: any) { notify(e.message, 'err') }
}

export function toggleAsset(key: string) {
  selectedAssets.value = selectedAssets.value.includes(key)
    ? selectedAssets.value.filter(k => k !== key)
    : [...selectedAssets.value, key]
}

export function useAssets() {
  return {
    assets, assetsError, selectedAssets, pendingUploads, uploadStatuses, uploading,
    loadAssets, uploadAsset, deleteAsset, toggleAsset,
  }
}

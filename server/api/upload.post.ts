import { linkVideoToJob, putFile } from '../utils/store'

const EXT_BY_TYPE: Record<string, string> = {
  'video/mp4': 'mp4',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
}
const MAX_BYTES = 25 * 1024 * 1024

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export default defineEventHandler(async (event) => {

  const contentType: string = String(getHeader(event, 'content-type') || '')
  const kindHeader = String(getHeader(event, 'x-upload-kind') || '')
  let bytes: Uint8Array
  let name = ''
  let type = ''
  let kind = kindHeader
  let rawId = String(getQuery(event).id || '')
  let expectedHash = String(getHeader(event, 'x-file-sha256') || '')
  let jobId = String(getHeader(event, 'x-job-id') || '')

  if (contentType.includes('application/json')) {
    // Kompatibel dengan renderer/CI lama yang mengirim base64.
    const body = await readBody(event)
    const b64 = String(body?.data || '')
    if (!b64 || b64.length % 4 !== 0) {
      throw createError({ statusCode: 400, statusMessage: 'Data base64 tidak valid' })
    }
    bytes = fromBase64(b64)
    name = String(body?.name || '')
    rawId = String(body?.id || rawId)
    // Workflow lama mengirim {id, data} tanpa kind/type — itu adalah video render.
    const legacyRender = !body?.kind && !body?.name && !body?.type && /^\d+$/.test(String(body?.id || ''))
    kind = String(body?.kind || kindHeader || (legacyRender ? 'video' : ''))
    type = String(body?.type || (kind === 'video' ? 'video/mp4' : ''))
    expectedHash = String(body?.sha256 || expectedHash || '')
    jobId = String(body?.job_id || jobId || (legacyRender ? rawId : ''))
  } else {
    // Jalur utama: body biner mentah, tanpa overhead base64.
    const raw = await readRawBody(event, false)
    if (!raw) throw createError({ statusCode: 400, statusMessage: 'File kosong' })
    bytes = new Uint8Array(raw)
    type = String(contentType.split(';')[0] || '').trim()
    name = decodeURIComponent(String(getHeader(event, 'x-file-name') || ''))
    rawId = String(getHeader(event, 'x-file-id') || rawId)
  }

  if (!bytes.length) throw createError({ statusCode: 400, statusMessage: 'File kosong' })
  if (bytes.length > MAX_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'Ukuran file melebihi 25 MB' })
  }

  const actualHash = await sha256(bytes)
  if (expectedHash && expectedHash.toLowerCase() !== actualHash) {
    throw createError({ statusCode: 400, statusMessage: 'Checksum file tidak cocok' })
  }

  // Kind eksplisit lebih dipercaya daripada tebakan content-type.
  const isAsset = kind === 'asset' ? true : kind === 'video' ? false : !type.startsWith('video/')
  name = name.slice(0, 120).replace(/[^\w.\- ()]/g, '_') || 'upload'
  type = type || 'application/octet-stream'
  const id = rawId.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100)
    || `${isAsset ? 'asset' : 'video'}-${Date.now()}`
  const ext = EXT_BY_TYPE[type]
    || (name.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase()
    || (isAsset ? 'bin' : 'mp4')
  const key = `${isAsset ? 'assets' : 'videos'}/${id}.${ext}`

  const created_at = new Date().toISOString()
  await putFile(event, key, bytes, {
    type: EXT_BY_TYPE[type] ? type : 'application/octet-stream',
    name,
    created_at,
    extra: { sha256: actualHash, uploaded_at: created_at, ready: !isAsset },
  })

  if (!isAsset && jobId) await linkVideoToJob(event, jobId, key)
  return { key, id, name, size: bytes.length, created_at, sha256: actualHash }
})

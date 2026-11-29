import { signedMediaUrl } from '../utils/store'

export default defineEventHandler(async (event) => {
  const key = String(getQuery(event).key || '')
  if (!key.startsWith('videos/') || !/^videos\/[A-Za-z0-9._-]+$/.test(key)) {
    throw createError({ statusCode: 400, statusMessage: 'key tidak valid' })
  }

  // Presign murni lokal: tidak perlu HEAD Tigris yang bisa gagal sesekali.
  // Bila Tigris terset, selalu sajikan objek lewat URL bertanda tangan.
  let url: string | null = null
  try {
    url = await signedMediaUrl(event, key)
  } catch (e: any) {
    console.warn(`[preview] gagal menandatangani ${key}:`, e.message)
  }
  if (url) {
    return new Response(null, {
      status: 302,
      headers: { Location: url, 'cache-control': 'private, max-age=300' },
    })
  }

  const range = getHeader(event, 'range')
  const match = range ? /bytes=(\d+)-(\d*)/.exec(range) : null
  let offset = 0
  let length: number | undefined
  if (match) {
    offset = Number(match[1])
    length = match[2] ? Number(match[2]) - offset + 1 : undefined
  }

  const file = await readFile(event, key, length ? { offset, length } : undefined)
  if (!file) throw createError({ statusCode: 404, statusMessage: 'video tidak ditemukan' })

  const headers: Record<string, string> = {
    'content-type': key.startsWith('videos/') ? 'video/mp4' : file.type,
    'accept-ranges': 'bytes',
    'cache-control': 'public, max-age=3600',
    'content-length': String(file.bytes.length),
  }
  let status = 200
  if (match && length) {
    if (offset >= file.size) {
      throw createError({ statusCode: 416, statusMessage: 'Range tidak tersedia' })
    }
    const end = Math.min(offset + length - 1, file.size - 1)
    headers['content-range'] = `bytes ${offset}-${end}/${file.size}`
    status = 206
  }

  return new Response(file.bytes as any, { status, headers })
})

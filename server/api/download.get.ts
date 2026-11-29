import { remoteMeta, signedMediaUrl } from '../utils/store'

export default defineEventHandler(async (event) => {
  const key = String(getQuery(event).key || '')
  if (!/^(videos|assets)\/[A-Za-z0-9._-]+$/.test(key)) {
    throw createError({ statusCode: 400, statusMessage: 'key tidak valid' })
  }
  const remote = await remoteMeta(event, key)
  if (remote) {
    const rawName = remote.name || key.split('/').pop() || 'download'
    const name = rawName.replace(/\.bin$/i, '.mp4')
    const url = await signedMediaUrl(event, key, name)
    if (url) {
      return new Response(null, {
        status: 302,
        headers: { Location: url, 'cache-control': 'private, max-age=300' },
      })
    }
  }

  const file = await readFile(event, key)
  if (!file) throw createError({ statusCode: 404, statusMessage: 'file tidak ditemukan' })

  const name = (file.name || key.split('/').pop() || 'download').replace(/["\r\n]/g, '_')
  return new Response(file.bytes as any, {
    headers: {
      'content-type': file.type,
      'content-disposition': `attachment; filename="${name}"`,
      'content-length': String(file.bytes.length),
      'cache-control': 'private, max-age=3600',
    },
  })
})

import { encodeMeta, listObjects, signedRequest } from '../utils/s3'

const config = {
  endpoint: process.env.TIGRIS_ENDPOINT || 't3.storage.dev',
  bucket: process.env.TIGRIS_BUCKET || '',
  accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID || '',
  secretKey: process.env.TIGRIS_SECRET_ACCESS_KEY || '',
  region: 'auto',
}

async function clean(signed: { headers: Record<string, string> }) {
  const headers = { ...signed.headers }
  delete headers.host
  return headers
}

async function getBytes(key: string) {
  const signed = await signedRequest(config, { method: 'GET', key })
  const res = await fetch(signed.url, { headers: await clean(signed) })
  return res.ok ? new Uint8Array(await res.arrayBuffer()) : null
}

async function getText(key: string) {
  const signed = await signedRequest(config, { method: 'GET', key })
  const res = await fetch(signed.url, { headers: await clean(signed) })
  return res.ok ? await res.text() : null
}

async function put(key: string, bytes: Uint8Array, meta: any) {
  const signed = await signedRequest(config, {
    method: 'PUT', key, body: bytes,
    headers: { 'content-type': meta.type, 'x-amz-meta-info': encodeMeta(meta) },
  })
  const res = await fetch(signed.url, { method: 'PUT', headers: await clean(signed), body: bytes as any })
  return res.ok
}

const assets = await listObjects(config, { prefix: 'assets/', limit: 200 })
const moved: string[] = []
for (const item of assets.items) {
  const id = String(item.key.split('/').pop() || '').replace(/\.[^.]+$/, '')
  if (!/^\d+$/.test(id)) continue
  const bytes = await getBytes(item.key)
  if (!bytes) continue
  const meta = {
    type: 'video/mp4', name: '', created_at: item.lastModified || new Date().toISOString(),
    size: bytes.length, ready: true,
  }
  if (await put(`videos/${id}.mp4`, bytes, meta)) moved.push(id)
}

const raw = await getText('system/jobs-index.json')
if (raw) {
  const parsed = JSON.parse(raw)
  const jobs = Array.isArray(parsed) ? parsed : parsed.jobs || []
  let changed = false
  for (const job of jobs) {
    if (moved.includes(String(job.id)) && !job.video_key) {
      job.video_key = `videos/${job.id}.mp4`
      job.video_ready = true
      job.updated_at = new Date().toISOString()
      changed = true
    }
  }
  if (changed) {
    const data = new TextEncoder().encode(JSON.stringify({ jobs }))
    await put('system/jobs-index.json', data, {
      type: 'application/json', name: 'jobs-index', created_at: new Date().toISOString(),
      size: data.length, ready: true,
    })
  }
}
console.log('MOVED', moved.length, moved.join(', '))

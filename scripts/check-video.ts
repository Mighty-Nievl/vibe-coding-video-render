import { listObjects, presignedGet, signedRequest } from '../utils/s3'

const id = process.argv[2] || '46196243349'
const config = {
  endpoint: process.env.TIGRIS_ENDPOINT || 't3.storage.dev',
  bucket: process.env.TIGRIS_BUCKET || '',
  accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID || '',
  secretKey: process.env.TIGRIS_SECRET_ACCESS_KEY || '',
  region: 'auto',
}

async function get(key: string) {
  const signed = await signedRequest(config, { method: 'GET', key })
  const headers = { ...signed.headers }
  delete headers.host
  const res = await fetch(signed.url, { method: 'GET', headers })
  return { status: res.status, text: res.ok ? await res.text() : '' }
}

const job = await get(`jobs/${id}.json`)
console.log('JOB', id, job.status, job.text.slice(0, 400))

const videos = await listObjects(config, { prefix: 'videos/', limit: 200 })
const match = videos.items.filter(v => v.key.includes(id))
console.log('VIDEO MATCH', JSON.stringify(match, null, 2))
console.log('ALL VIDEOS', videos.items.map(v => `${v.key} (${v.size})`).join('\n'))

const url = await presignedGet(config, 'videos/46196243349.bin', 60, { 'response-content-type': 'video/mp4' })
const res = await fetch(url, { headers: { Range: 'bytes=0-1' } })
console.log('PREVIEW', res.status, res.headers.get('content-type'), (await res.arrayBuffer()).byteLength)

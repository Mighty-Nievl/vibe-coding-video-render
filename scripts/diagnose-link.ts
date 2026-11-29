import { listObjects, signedRequest } from '../utils/s3'

const config = {
  endpoint: process.env.TIGRIS_ENDPOINT || 't3.storage.dev',
  bucket: process.env.TIGRIS_BUCKET || '',
  accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID || '',
  secretKey: process.env.TIGRIS_SECRET_ACCESS_KEY || '',
  region: 'auto',
}

async function getText(key: string) {
  const signed = await signedRequest(config, { method: 'GET', key })
  const headers = { ...signed.headers }
  delete headers.host
  const res = await fetch(signed.url, { headers })
  return res.ok ? await res.text() : null
}

const videos = await listObjects(config, { prefix: 'videos/', limit: 200 })
console.log('VIDEOS', videos.items.map(v => `${v.key} (${v.size})`).join('\n'))

const index = await getText('system/jobs-index.json')
if (!index) { console.log('NO INDEX'); process.exit(0) }
const jobs = JSON.parse(index).jobs as any[]
console.log('JOBS', jobs.length)
console.log('COMPLETED', jobs.filter(j => j.status === 'completed' && j.conclusion === 'success').length)
console.log('LINKED', jobs.filter(j => j.video_key).map(j => `${j.id} -> ${j.video_key}`).join('\n') || '(none)')
console.log('UNLINKED IDS', jobs.filter(j => !j.video_key && j.status === 'completed').slice(0, 30).map(j => j.id).join(', '))

import { encodeMeta, listObjects, signedRequest } from '../utils/s3'

const config = {
  endpoint: process.env.TIGRIS_ENDPOINT || 't3.storage.dev',
  bucket: process.env.TIGRIS_BUCKET || '',
  accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID || '',
  secretKey: process.env.TIGRIS_SECRET_ACCESS_KEY || '',
  region: 'auto',
}
if (!config.bucket || !config.accessKeyId || !config.secretKey) throw new Error('kredensial tidak lengkap')

async function headers(signed: { headers: Record<string, string> }) {
  const copy = { ...signed.headers }
  delete copy.host
  return copy
}

const listed = await listObjects(config, { prefix: 'jobs/', limit: 200 })
const jobs: any[] = []
for (const item of listed.items) {
  const signed = await signedRequest(config, { method: 'GET', key: item.key })
  const res = await fetch(signed.url, { headers: await headers(signed) })
  if (!res.ok) { console.log('SKIP', item.key, res.status); continue }
  try { jobs.push(JSON.parse(await res.text())) }
  catch { console.log('SKIP invalid JSON', item.key) }
}

const key = 'system/jobs-index.json'
const payload = new TextEncoder().encode(JSON.stringify({ jobs }))
const meta = { type: 'application/json', created_at: new Date().toISOString(), name: 'jobs-index', size: payload.length, ready: true }
const put = await signedRequest(config, {
  method: 'PUT', key, body: payload,
  headers: { 'content-type': 'application/json', 'x-amz-meta-info': encodeMeta(meta) },
})
const res = await fetch(put.url, { method: 'PUT', headers: await headers(put), body: payload })
console.log('SEEDED', jobs.length, 'jobs ->', res.status)

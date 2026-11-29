import { presignedGet, signedRequest } from '../utils/s3'

const bucket = process.env.TIGRIS_BUCKET
const accessKeyId = process.env.TIGRIS_ACCESS_KEY_ID
const secretKey = process.env.TIGRIS_SECRET_ACCESS_KEY
if (!bucket || !accessKeyId || !secretKey) throw new Error('Kredensial Tigris tidak lengkap')

const config = {
  endpoint: process.env.TIGRIS_ENDPOINT || 't3.storage.dev',
  bucket,
  accessKeyId,
  secretKey,
  region: 'auto',
}
const rootHost = config.endpoint.replace(/^https?:\/\//, '').replace(/\/$/, '')
const list = await signedRequest(config, { method: 'GET', key: '' }, { host: rootHost, path: '/' })
const listRes = await fetch(list.url, { method: 'GET', headers: withoutHost(list.headers) })
console.log('LIST', listRes.status, (await listRes.text()).slice(0, 500))

const key = `health/${Date.now()}.txt`
const body = new TextEncoder().encode('ok')

function withoutHost(headers: Record<string, string>) {
  const copy = { ...headers }
  delete copy.host
  return copy
}

const put = await signedRequest(config, {
  method: 'PUT', key, body, headers: { 'content-type': 'text/plain' },
})
const putRes = await fetch(put.url, { method: 'PUT', headers: withoutHost(put.headers), body })
console.log('PUT', putRes.status, putRes.ok ? '' : (await putRes.text()).slice(0, 200))

const url = await presignedGet(config, key, 60)
const getRes = await fetch(url)
console.log('GET', getRes.status, await getRes.text())

const del = await signedRequest(config, { method: 'DELETE', key })
const delRes = await fetch(del.url, { method: 'DELETE', headers: withoutHost(del.headers) })
console.log('DELETE', delRes.status)

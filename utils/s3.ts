/** Penandatanganan AWS Signature Version 4 untuk S3 (Tigris), tanpa SDK. */

const encoder = new TextEncoder()

export type S3Config = {
  endpoint: string
  bucket: string
  accessKeyId: string
  secretKey: string
  region?: string
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('')
}

async function sha256(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === 'string' ? encoder.encode(data) : data
  return hex(await crypto.subtle.digest('SHA-256', bytes as BufferSource))
}

async function hmac(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', key as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  return crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(data))
}

export function encodeKey(key: string): string {
  return key.split('/').map(part =>
    encodeURIComponent(part).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`),
  ).join('/')
}

function canonicalQuery(query: Record<string, string>): string {
  return Object.keys(query).sort()
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(query[k] || '')}`)
    .join('&')
}

function amzDate() {
  const iso = new Date().toISOString()
  return { date: iso.replace(/[:-]|\.\d{3}/g, ''), short: iso.slice(0, 10).replace(/-/g, '') }
}

function hostOf(config: S3Config) {
  const endpoint = config.endpoint.replace(/^https?:\/\//, '').replace(/\/$/, '')
  return `${config.bucket}.${endpoint}`
}

function credentialScope(config: S3Config, short: string) {
  return `${short}/${config.region || 'auto'}/s3/aws4_request`
}

async function signingKey(config: S3Config, short: string) {
  let key = await hmac(encoder.encode(`AWS4${config.secretKey}`), short)
  key = await hmac(key, config.region || 'auto')
  key = await hmac(key, 's3')
  return hmac(key, 'aws4_request')
}

export async function signedRequest(config: S3Config, options: {
  method: 'GET' | 'PUT' | 'DELETE' | 'HEAD'
  key: string
  query?: Record<string, string>
  headers?: Record<string, string>
  body?: Uint8Array
}, overrides: { host?: string; path?: string } = {}) {
  const { date, short } = amzDate()
  const host = overrides.host || hostOf(config)
  const path = overrides.path ?? `/${encodeKey(options.key)}`
  const query = options.query || {}
  const payloadHash = options.body ? await sha256(options.body) : 'UNSIGNED-PAYLOAD'

  const requestHeaders: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': date,
    ...(options.headers || {}),
  }
  const signedHeaders = Object.keys(requestHeaders).sort()
  const canonicalHeaders = signedHeaders
    .map(name => `${name}:${String(requestHeaders[name]).trim()}\n`).join('')

  const canonicalRequest = [
    options.method,
    path,
    canonicalQuery(query),
    canonicalHeaders,
    signedHeaders.join(';'),
    payloadHash,
  ].join('\n')

  const scope = credentialScope(config, short)
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    date,
    scope,
    await sha256(canonicalRequest),
  ].join('\n')

  const signature = hex(await hmac(await signingKey(config, short), stringToSign))
  const qs = canonicalQuery(query)
  const authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, `
    + `SignedHeaders=${signedHeaders.join(';')}, Signature=${signature}`
  const finalHeaders: Record<string, string> = { ...requestHeaders, authorization }

  return {
    url: `https://${host}${path}${qs ? `?${qs}` : ''}`,
    headers: finalHeaders,
  }
}

/** Presigned GET; query ditandatangani sehingga browser bisa fetch langsung. */
export async function presignedGet(config: S3Config, key: string, expiresIn = 3600, extra: Record<string, string> = {}) {
  const { date, short } = amzDate()
  const host = hostOf(config)
  const query: Record<string, string> = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${config.accessKeyId}/${credentialScope(config, short)}`,
    'X-Amz-Date': date,
    'X-Amz-Expires': String(expiresIn),
    'X-Amz-SignedHeaders': 'host',
    ...extra,
  }
  const canonicalRequest = [
    'GET',
    `/${encodeKey(key)}`,
    canonicalQuery(query),
    `host:${host}\n`,
    'host',
    'UNSIGNED-PAYLOAD',
  ].join('\n')

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    date,
    credentialScope(config, short),
    await sha256(canonicalRequest),
  ].join('\n')
  const signature = hex(await hmac(await signingKey(config, short), stringToSign))
  return `https://${host}/${encodeKey(key)}?${canonicalQuery(query)}&X-Amz-Signature=${signature}`
}

type ListedObject = { key: string; size: number; lastModified: string | null }

function decodeXml(value: string) {
  return value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
}

export function parseListXml(xml: string): {
  items: ListedObject[]
  truncated: boolean
  cursor: string | null
} {
  // Beberapa provider S3 mengawali tag dengan namespace (<s3:Contents>).
  const normalized = xml.replace(/<(\/?)[A-Za-z_][\w-]*:/g, '<$1')
  const items: ListedObject[] = []
  for (const block of normalized.match(/<Contents>([\s\S]*?)<\/Contents>/g) || []) {
    const key = /<Key>([^<]*)<\/Key>/.exec(block)?.[1]
    if (!key) continue
    items.push({
      key: decodeXml(key),
      size: Number(/<Size>([^<]*)<\/Size>/.exec(block)?.[1] || 0),
      lastModified: /<LastModified>([^<]*)<\/LastModified>/.exec(block)?.[1] || null,
    })
  }
  return {
    items,
    truncated: /<IsTruncated>true<\/IsTruncated>/.test(normalized),
    cursor: decodeXml(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/.exec(normalized)?.[1] || '') || null,
  }
}

/** ListObjectsV2 dengan virtual-host style. */
export async function listObjects(config: S3Config, options: {
  prefix: string
  limit?: number
  cursor?: string
}) {
  const query: Record<string, string> = {
    'list-type': '2',
    prefix: options.prefix,
    'max-keys': String(options.limit || 100),
  }
  if (options.cursor) query['continuation-token'] = options.cursor
  // ListObjects wajib virtual-hosted; host root berarti ListBuckets.
  const signed = await signedRequest(config, { method: 'GET', key: '', query }, { path: '/' })
  const headers = { ...signed.headers }
  delete headers.host
  const res = await fetch(signed.url, { method: 'GET', headers })
  if (!res.ok) throw new Error(`Tigris LIST ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return parseListXml(await res.text())
}

/** Metadata objek dari header x-amz-meta-info (HEAD request). */
export async function headMeta(config: S3Config, key: string): Promise<Record<string, any> | null> {
  const signed = await signedRequest(config, { method: 'HEAD', key })
  const headers = { ...signed.headers }
  delete headers.host
  const res = await fetch(signed.url, { method: 'HEAD', headers })
  if (!res.ok) return null
  return decodeMeta(res.headers.get('x-amz-meta-info'))
}

export function encodeMeta(meta: Record<string, unknown>): string {
  return btoa(encodeURIComponent(JSON.stringify(meta)))
}

export function decodeMeta(value: string | null | undefined): Record<string, any> | null {
  if (!value) return null
  try { return JSON.parse(decodeURIComponent(atob(value))) }
  catch { return null }
}

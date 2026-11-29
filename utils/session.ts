const encoder = new TextEncoder()
const decoder = new TextDecoder()

function toBase64Url(bytes: Uint8Array): string {
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const pad = value.length % 4 ? '='.repeat(4 - (value.length % 4)) : ''
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/') + pad)
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function secretKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

/** Token sesi stateless: HMAC-SHA256 atas payload {v, exp}. */
export async function signSession(secret: string, ttlSeconds = 12 * 3600): Promise<string> {
  const payload = JSON.stringify({ v: 1, exp: Date.now() + ttlSeconds * 1000 })
  const body = toBase64Url(encoder.encode(payload))
  const signature = new Uint8Array(
    await crypto.subtle.sign('HMAC', await secretKey(secret), encoder.encode(body)),
  )
  return `${body}.${toBase64Url(signature)}`
}

export async function verifySession(secret: string, token: string): Promise<boolean> {
  const parts = token.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false
  const [body, signature] = parts
  try {
    const valid = await crypto.subtle.verify(
      'HMAC',
      await secretKey(secret),
      fromBase64Url(signature),
      encoder.encode(body),
    )
    if (!valid) return false
    const payload = JSON.parse(decoder.decode(fromBase64Url(body)))
    return payload.v === 1 && typeof payload.exp === 'number' && payload.exp > Date.now()
  } catch {
    return false
  }
}

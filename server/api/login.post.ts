import { signSession } from '../../utils/session'
import { expectedKey, rateLimit } from '../utils/store'

const SESSION_TTL = 12 * 3600

export default defineEventHandler(async (event) => {
  await rateLimit(event, 'login', 10, 60)
  const body = await readBody(event)
  const provided = String(body?.key || '')
  const expected = expectedKey(event)
  if (!expected) {
    throw createError({ statusCode: 500, statusMessage: 'DASH_KEY belum dikonfigurasi' })
  }
  if (!provided || provided !== expected) {
    throw createError({ statusCode: 401, statusMessage: 'Kunci salah.' })
  }

  setCookie(event, 'dash_session', await signSession(expected, SESSION_TTL), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL,
  })
  return { ok: true, expires_in: SESSION_TTL }
})

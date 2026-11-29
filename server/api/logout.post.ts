import { rateLimit } from '../utils/store'

export default defineEventHandler(async (event) => {
  await rateLimit(event, 'logout', 30, 60)
  deleteCookie(event, 'dash_session', { path: '/' })
  return { ok: true }
})

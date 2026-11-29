import { getCookie } from 'h3'
import { verifySession } from '../../utils/session'
import { expectedKey } from '../utils/store'

/** Probe sesi publik: tidak melempar 401 supaya UI bisa cek tanpa console error. */
export default defineEventHandler(async (event) => {
  const expected = expectedKey(event)
  const token = getCookie(event, 'dash_session')
  const authenticated = Boolean(expected && token && await verifySession(expected, token))
  return {authenticated}
})

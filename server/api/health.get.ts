import { storageReady } from '../utils/store'

export default defineEventHandler(async (event) => {
  const env = envOf(event)
  const auth = Boolean(env.DASH_KEY || useRuntimeConfig(event).dashKey)
  const storage = await storageReady(event)
  return {
    ok: auth && storage,
    auth,
    storage: storage ? 'tigris' : 'unavailable',
  }
})

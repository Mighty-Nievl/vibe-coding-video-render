import { requireAuth, requireUploadAccess } from '../utils/store'

/**
 * Auth default-deny untuk seluruh /api/*. Endpoint publik didaftarkan eksplisit.
 * Endpoint tidak boleh lagi memanggil requireAuth sendiri.
 */
const PUBLIC = new Set(['/api/health', '/api/login', '/api/featured', '/api/session'])

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname.replace(/\/+$/, '') || '/'
  if (!path.startsWith('/api/')) return
  if (PUBLIC.has(path)) return
  // Logout harus bisa dipanggil walau cookie sudah kedaluwarsa.
  if (path === '/api/logout') return
  if (path === '/api/upload') {
    await requireUploadAccess(event)
    return
  }
  await requireAuth(event)
})

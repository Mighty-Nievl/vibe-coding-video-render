/** Catch-all untuk /api/* yang tidak terdaftar: selalu balas JSON. */
export default defineEventHandler((event) => {
  throw createError({
    statusCode: 404,
    statusMessage: `Endpoint ${getRequestURL(event).pathname} tidak ditemukan`,
  })
})

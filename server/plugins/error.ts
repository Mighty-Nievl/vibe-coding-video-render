/** Satu tempat untuk logging error server; response tetap ditangani h3. */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('error', (error, { event }) => {
    const path = event ? getRequestURL(event).pathname : '-'
    console.error(`[nitro] ${path}:`, error.statusCode || 500, error.statusMessage || error.message)
  })
})

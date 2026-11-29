export default defineEventHandler(async (event) => {
  setHeader(event, 'content-type', 'text/event-stream; charset=utf-8')
  setHeader(event, 'cache-control', 'no-cache, no-transform')

  const encoder = new TextEncoder()
  let ticks = 0
  let signature = ''
  let timer: ReturnType<typeof setInterval> | null = null

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('retry: 10000\n: connected\n\n'))
      timer = setInterval(async () => {
        try {
          const jobs = await listJobs(event)
          const nextSignature = jobs.map(j =>
            `${j.id}:${j.status}:${j.conclusion || ''}:${j.steps?.length || 0}`,
          ).join('|')
          if (nextSignature !== signature) {
            signature = nextSignature
            controller.enqueue(encoder.encode(`event: jobs\ndata: ${JSON.stringify(jobs)}\n\n`))
          } else {
            controller.enqueue(encoder.encode(': heartbeat\n\n'))
          }
        } catch (e: any) {
          console.warn('[stream] gagal memuat job:', e.message)
          controller.enqueue(encoder.encode(`event: stream-error\ndata: ${JSON.stringify({ message: String(e.message || e) })}\n\n`))
        }
        ticks++
        if (ticks >= 180) {
          if (timer) clearInterval(timer)
          timer = null
          controller.close()
        }
      }, 10_000)
    },
    cancel() {
      if (timer) clearInterval(timer)
      timer = null
    },
  })

  return stream
})

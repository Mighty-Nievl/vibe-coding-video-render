import { deleteFile, readJobsIndex, upsertJobIndex, write } from '../utils/store'

export default defineEventHandler(async (event) => {
  if (event.method !== 'DELETE') throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
  const key = String(getQuery(event).key || '')
  if (!/^(videos|assets)\/[A-Za-z0-9._-]+$/.test(key)) {
    throw createError({ statusCode: 400, statusMessage: 'key tidak valid' })
  }

  // Bersihkan referensi di job bila video ini memang hasil render tersebut.
  const id = String(key.split('/').pop() || '').replace(/\.[^.]+$/, '')
  if (/^\d+$/.test(id)) {
    try {
      const jobs = await readJobsIndex(event) || []
      const job = jobs.find(j => String(j.id) === id)
      if (job && job.video_key === key) {
        job.video_key = null
        job.video_ready = false
        job.updated_at = new Date().toISOString()
        await upsertJobIndex(event, job)
        await write(event, `jobs/${id}.json`, JSON.stringify(job))
      }
    } catch (e: any) {
      console.warn(`[videos] gagal memperbarui job ${id}:`, e.message)
    }
  }

  await deleteFile(event, key)
  return { ok: true, key }
})

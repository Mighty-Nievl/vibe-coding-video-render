import { deleteFile, readJobsIndex, removeJobIndex } from '../utils/store'

export default defineEventHandler(async (event) => {
  if (event.method !== 'DELETE') throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
  const id = String(getQuery(event).id || '')
  if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) throw createError({ statusCode: 400, statusMessage: 'id tidak valid' })

  // Hapus video yang terikat supaya tidak menjadi objek yatim.
  try {
    const jobs = await readJobsIndex(event) || []
    const job = jobs.find(j => String(j.id) === id)
    if (job && typeof job.video_key === 'string'
      && /^(videos|assets)\/[A-Za-z0-9._-]+$/.test(job.video_key)) {
      await deleteFile(event, job.video_key)
    }
  } catch (e: any) {
    console.warn(`[jobs] gagal membersihkan video untuk ${id}:`, e.message)
  }

  await deleteFile(event, `jobs/${id}.json`)
  await removeJobIndex(event, id)
  return { ok: true, id }
})

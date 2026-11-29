import { readJobsIndex, upsertJobIndex, write } from '../utils/store'

export default defineEventHandler(async (event) => {
  const id = String(getQuery(event).run || '')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'run diperlukan' })

  const jobs = await readJobsIndex(event) || []
  let record: any = jobs.find(j => String(j.id) === id)
  if (!record) {
    const stored = await read(event, `jobs/${id}.json`)
    record = stored ? JSON.parse(stored) : { id }
  }

  const runs = await recentRuns(event)
  await syncJob(event, record, runs)
  record.updated_at = new Date().toISOString()

  // Index adalah sumber kebenaran; objek per-job ditulis untuk kompatibilitas.
  try {
    await upsertJobIndex(event, record)
    await write(event, `jobs/${id}.json`, JSON.stringify(record))
  } catch (e: any) {
    console.warn(`[status] gagal menyimpan ${id}:`, e.message)
  }
  return record
})

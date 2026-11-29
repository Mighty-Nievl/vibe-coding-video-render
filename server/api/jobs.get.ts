export default defineEventHandler(async (event) => {
  return await listJobs(event)
})

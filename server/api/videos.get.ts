export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 50))
  const cursor = typeof query.cursor === 'string' ? query.cursor : undefined
  const listed = await listFiles(event, 'videos/', limit, cursor)
  return {
    videos: listed.items.map(v => ({
      key: v.key,
      id: v.id,
      name: v.name,
      size: v.size,
      created_at: v.created_at,
    })),
    cursor: listed.cursor,
  }
})

export default defineEventHandler(async (event) => {
  const listed = await listFiles(event, 'assets/', 100)
  return {
    assets: listed.items.map(a => ({
      key: a.key,
      id: a.id,
      name: a.name,
      size: a.size,
      created_at: a.created_at,
    })),
  }
})

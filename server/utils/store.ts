import type { H3Event } from 'h3'
import { verifySession } from '../../utils/session'
import {
  encodeMeta, headMeta, listObjects, presignedGet, signedRequest, type S3Config,
} from '../../utils/s3'

/** Minimal bindings shapes; runtime types are provided by Cloudflare Workers. */
type KVListResult = {
  keys: Array<{ name: string; metadata?: any }>
  list_complete: boolean
  cursor: string
}
type KVNamespace = {
  get(key: string): Promise<string | null | any>
  getWithMetadata(key: string, type: 'text'): Promise<{ value: string | null; metadata: any }>
  put(key: string, value: any, options?: any): Promise<void>
  delete(key: string): Promise<void>
  list(options?: { prefix?: string; limit?: number; cursor?: string }): Promise<KVListResult>
}

export function envOf(event: H3Event): any {
  return (event.context as any).cloudflare?.env || {}
}

export function kv(event: H3Event): KVNamespace {
  const binding = envOf(event).JOBS
  if (!binding) throw new Error('KV binding JOBS tidak tersedia')
  return binding as KVNamespace
}

export function config(event: H3Event) {
  return useRuntimeConfig(event)
}

export async function read(event: H3Event, key: string): Promise<string | null> {
  const config = s3Config(event)
  if (config) {
    // 404 berarti tidak ada; error lain dilempar supaya tidak disangka kosong.
    const signed = await signedRequest(config, { method: 'GET', key })
    const headers = { ...signed.headers }
    delete headers.host
    const res = await fetch(signed.url, { method: 'GET', headers })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`Tigris GET ${key}: ${res.status} ${(await res.text()).slice(0, 120)}`)
    return await res.text()
  }
  const value = await kv(event).get(key)
  if (value == null) return null
  return typeof value === 'string' ? value : await (value as any).text()
}

/** Satu jalur tulis: Tigris bila aktif, KV hanya untuk development tanpa Tigris. */
export async function write(event: H3Event, key: string, value: string, meta: any = {}) {
  const config = s3Config(event)
  if (config) {
    const bytes = new TextEncoder().encode(value)
    await putObject(event, key, bytes, {
      type: meta.type || 'application/json',
      name: meta.name || '',
      created_at: meta.created_at || new Date().toISOString(),
      size: bytes.length,
    })
    return
  }
  await kv(event).put(key, value, { metadata: meta })
}

/* ------------------------------------------------------------------ auth */

export function expectedKey(event: H3Event): string | undefined {
  return envOf(event).DASH_KEY || (config(event).dashKey as string) || undefined
}

export async function requireAuth(event: H3Event) {
  const expected = expectedKey(event)
  if (!expected) {
    throw createError({ statusCode: 500, statusMessage: 'DASH_KEY belum dikonfigurasi' })
  }

  // Browser memakai cookie httpOnly; header dipertahankan untuk klien non-browser.
  const token = getCookie(event, 'dash_session')
  if (token && await verifySession(expected, token)) return

  const provided = getHeader(event, 'x-dashboard-key')
  if (provided === expected) return

  throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
}

/** Upload dipakai CI (CF_UPLOAD_TOKEN) maupun dashboard (cookie sesi). */
export async function requireUploadAccess(event: H3Event) {
  const expected = envOf(event).CF_UPLOAD_TOKEN || (config(event).uploadToken as string)
  const provided = getHeader(event, 'x-upload-token')
  if (expected && provided === expected) return
  await requireAuth(event)
}

function hashIp(ip: string): string {
  let hash = 2166136261
  for (let i = 0; i < ip.length; i++) {
    hash ^= ip.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

/**
 * Rate limit dalam memori per isolate. Tidak menulis KV: kuota tulis harian
 * terbatas dan terlalu berharga untuk counter. IP tidak disimpan mentah.
 */
const rateBuckets = new Map<string, { count: number; reset: number }>()

export function rateLimit(event: H3Event, action: string, limit: number, windowSec: number) {
  const cfIp = getHeader(event, 'cf-connecting-ip')
  const forwarded = getHeader(event, 'x-forwarded-for')
  const ip = (typeof cfIp === 'string' && cfIp)
    || (typeof forwarded === 'string' && (forwarded.split(',')[0] || '').trim())
    || 'unknown'
  const key = `${action}/${hashIp(ip)}`
  const now = Date.now()
  let state = rateBuckets.get(key)
  if (!state || now >= state.reset) state = { count: 0, reset: now + windowSec * 1000 }
  state.count++
  rateBuckets.set(key, state)
  if (rateBuckets.size > 1000) {
    for (const [bucketKey, bucket] of rateBuckets) {
      if (now >= bucket.reset) rateBuckets.delete(bucketKey)
      else break
    }
    while (rateBuckets.size > 1000) {
      const oldest = rateBuckets.keys().next().value
      if (oldest === undefined) break
      rateBuckets.delete(oldest)
    }
  }
  if (state.count > limit) {
    throw createError({ statusCode: 429, statusMessage: 'Terlalu banyak permintaan. Coba lagi nanti.' })
  }
}

/** Dipanggil upload renderer untuk mengikat video ke job yang menghasilkan. */
export async function linkVideoToJob(event: H3Event, jobId: string, key: string) {
  if (!/^\d+$/.test(jobId)) return
  const jobKey = `jobs/${jobId}.json`
  const value = await read(event, jobKey)
  if (!value) return
  try {
    const job = JSON.parse(value)
    job.video_key = key
    job.video_ready = true
    job.updated_at = new Date().toISOString()
    await write(event, jobKey, JSON.stringify(job))
    await upsertJobIndex(event, job)
  } catch (e: any) {
    console.warn(`[jobs] gagal mengikat video ke ${jobId}:`, e.message)
  }
}

/** Satu LIST S3 dipakai bersama untuk linking dan filter import. */
async function listVideoRefs(event: H3Event): Promise<Map<string, string>> {
  const config = s3Config(event)
  const byId = new Map<string, string>()
  if (!config) return byId
  try {
    const listed = await listObjects(config, { prefix: 'videos/', limit: 200 })
    for (const o of listed.items) {
      const id = String(o.key.split('/').pop() || '').replace(/\.[^.]+$/, '')
      if (/^\d+$/.test(id)) byId.set(id, o.key)
    }
  } catch (e: any) {
    console.warn('[tigris] gagal list videos:', e.message)
  }
  return byId
}

function linkVideosFromList(jobs: any[], byId: Map<string, string>): boolean {
  let changed = false
  for (const job of jobs) {
    if (job.video_key || job.status !== 'completed' || job.conclusion !== 'success') continue
    const key = byId.get(String(job.id))
    if (key) {
      job.video_key = key
      job.video_ready = true
      job.updated_at = new Date().toISOString()
      changed = true
    }
  }
  return changed
}

/* ------------------------------------------------------------ byte utils */

export function toBase64(bytes: Uint8Array): string {
  let text = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    text += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(text)
}

export function fromBase64(value: string): Uint8Array {
  const text = atob(value)
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  return bytes
}

/* ------------------------------------------------------------- s3 media */

function s3Config(event: H3Event): S3Config | null {
  const env = envOf(event)
  const accessKeyId = env.TIGRIS_ACCESS_KEY_ID
  const secretKey = env.TIGRIS_SECRET_ACCESS_KEY
  const bucket = env.TIGRIS_BUCKET
  if (!accessKeyId || !secretKey || !bucket) return null
  return {
    endpoint: env.TIGRIS_ENDPOINT || 't3.storage.dev',
    bucket,
    accessKeyId,
    secretKey,
    region: 'auto',
  }
}

/** Probe ringan: pastikan bucket Tigris bisa diakses. */
export async function storageReady(event: H3Event): Promise<boolean> {
  const config = s3Config(event)
  if (!config) return false
  try {
    const signed = await signedRequest(config, { method: 'HEAD', key: 'system/kv-migrated.json' })
    const headers = { ...signed.headers }
    delete headers.host
    const res = await fetch(signed.url, {
      method: 'HEAD', headers, signal: AbortSignal.timeout(3000),
    })
    return res.ok
  } catch { return false }
}

async function putObject(event: H3Event, key: string, bytes: Uint8Array, info: any) {
  const config = s3Config(event)
  if (!config) return false
  const signed = await signedRequest(config, {
    method: 'PUT',
    key,
    headers: {
      'content-type': String(info.type || 'application/octet-stream'),
      'x-amz-meta-info': encodeMeta(info),
    },
    body: bytes,
  })
  const headers = { ...signed.headers }
  delete headers.host
  const res = await fetch(signed.url, { method: 'PUT', headers, body: bytes as any })
  if (!res.ok) throw new Error(`Tigris PUT ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return true
}

async function deleteObject(event: H3Event, key: string) {
  const config = s3Config(event)
  if (!config) return
  try {
    const signed = await signedRequest(config, { method: 'DELETE', key })
    const headers = { ...signed.headers }
    delete headers.host
    const res = await fetch(signed.url, { method: 'DELETE', headers })
    if (!res.ok && res.status !== 404) console.warn(`[tigris] DELETE ${key}: ${res.status}`)
  } catch (e: any) {
    console.warn(`[tigris] gagal menghapus ${key}:`, e.message)
  }
}

/** URL presigned untuk preview/download; null berarti pakai fallback KV. */
export async function signedMediaUrl(event: H3Event, key: string, downloadName?: string) {
  const config = s3Config(event)
  if (!config) return null
  const extra: Record<string, string> = {}
  // Workflow lama mengirim video tanpa MIME dikenal (tersimpan .bin): paksa MP4 saat disajikan.
  if (key.startsWith('videos/')) extra['response-content-type'] = 'video/mp4'
  if (downloadName) extra['response-content-disposition'] = `attachment; filename="${downloadName}"`
  return presignedGet(config, key, 3600, extra)
}

/** Metadata record KV untuk objek yang blobs-nya ada di Tigris. */
export async function remoteMeta(event: H3Event, key: string): Promise<any | null> {
  const config = s3Config(event)
  if (config) {
    const meta = await headMeta(config, key)
    return meta ? { remote: true, ...meta } : null
  }
  const value = await read(event, key)
  if (!value) return null
  try {
    const parsed = JSON.parse(value)
    return parsed && parsed.remote ? parsed : null
  } catch { return null }
}

/* ---------------------------------------------------------- video store */

export type StoredFile = {
  bytes: Uint8Array
  size: number
  type: string
  name: string | null
  created_at: string | null
}

export type FileInfo = {
  key: string
  id: string
  size: number | null
  name: string | null
  created_at: string | null
}

function metaOf(key: string, fallback: any = {}) {
  return {
    key,
    id: key.split('/').pop() || key,
    size: Number(fallback.size) || null,
    name: fallback.name || null,
    created_at: fallback.created_at || null,
  }
}

/** Objek remot dilayani lewat presigned URL; hanya data lama yang masih base64 di KV. */
export async function readFile(
  event: H3Event,
  key: string,
  range?: { offset: number; length: number },
): Promise<StoredFile | null> {
  const stored = await kv(event).getWithMetadata(key, 'text')
  if (!stored.value) return null
  const value = String(stored.value)
  if (value.trimStart().startsWith('{')) return null
  const bytes = fromBase64(value)
  const meta: any = stored.metadata || {}
  const slice = range
    ? bytes.subarray(range.offset, Math.min(bytes.length, range.offset + range.length))
    : bytes
  return {
    bytes: slice,
    size: bytes.length,
    type: String(meta.type || 'video/mp4'),
    name: meta.name || null,
    created_at: meta.created_at || null,
  }
}

/** Blob masuk Tigris bila tersedia; KV tetap jadi indeks + metadata (dan fallback lama). */
export async function putFile(
  event: H3Event,
  key: string,
  bytes: Uint8Array,
  meta: { type?: string; name?: string; created_at?: string; extra?: Record<string, any> } = {},
): Promise<void> {
  const created_at = meta.created_at || new Date().toISOString()
  const type = meta.type || 'video/mp4'
  const info = {
    type, created_at, name: meta.name || '', size: bytes.length,
    ...(meta.extra || {}),
  }
  let remote = false
  try { remote = await putObject(event, key, bytes, info) }
  catch (e: any) { throw new Error(`Gagal menyimpan ${key} ke Tigris: ${e.message}`) }
  if (remote) return
  // Hanya dipakai saat Tigris tidak dikonfigurasi (development lokal).
  await kv(event).put(key, toBase64(bytes), {
    metadata: { ...info, ...(meta.extra || {}) },
  })
}

const fileMetaCache = new Map<string, { name: string | null; created_at: string | null }>()

export function invalidateFileMeta(key: string) {
  for (const cached of fileMetaCache.keys()) {
    if (cached === key || cached.startsWith(`${key}:`)) fileMetaCache.delete(cached)
  }
}

export async function listFiles(
  event: H3Event,
  prefix: string,
  limit = 50,
  cursor?: string,
): Promise<{ items: FileInfo[]; cursor: string | null }> {
  const config = s3Config(event)
  if (config) {
    try {
      const listed = await listObjects(config, { prefix, limit, cursor })
      const items = (await Promise.all(listed.items.map(async o => {
        const cacheKey = `${o.key}:${o.size}`
        let cached = fileMetaCache.get(cacheKey)
        if (!cached) {
          let meta: any = null
          try { meta = await headMeta(config, o.key) } catch { /* abaikan */ }
          if (prefix === 'videos/' && meta && meta.ready === false) return null
          cached = {
            name: meta?.name || null,
            created_at: meta?.created_at || (o.lastModified ? new Date(o.lastModified).toISOString() : null),
          }
          fileMetaCache.set(cacheKey, cached)
        }
        return {
          key: o.key,
          id: (o.key.split('/').pop() || o.key).replace(/\.bin$/i, '.mp4'),
          size: o.size,
          name: cached.name,
          created_at: cached.created_at,
        }
      }))).filter(Boolean) as FileInfo[]
      return { items, cursor: listed.truncated ? listed.cursor : null }
    } catch (e: any) {
      console.warn('[tigris] gagal list', prefix, e.message)
      return { items: [], cursor: null }
    }
  }
  const listed = await kv(event).list({ prefix, limit, cursor })
  return {
    items: listed.keys.map((k: any) => metaOf(k.name, (k.metadata as any) || {})),
    cursor: listed.list_complete ? null : listed.cursor,
  }
}

export async function deleteFile(event: H3Event, key: string): Promise<void> {
  const config = s3Config(event)
  if (config) {
    await deleteObject(event, key)
    invalidateFileMeta(key)
    invalidateJobCache(key)
    return
  }
  await kv(event).delete(key)
}

/* ---------------------------------------------------------------- github */

export async function github(event: H3Event, path: string, options: any = {}) {
  const token = envOf(event).GITHUB_TOKEN || config(event).githubToken
  if (!token) throw new Error('GITHUB_TOKEN belum di-set')
  const res = await fetch(`https://api.github.com${path}`, {
    method: options.method || 'GET',
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'video-dashboard-nuxt',
      'x-github-api-version': '2022-11-28',
      ...(options.body ? { 'content-type': 'application/json' } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res.status === 204 ? null : await res.json()
}

let runsCache: { at: number; data: Map<string, any> } = { at: 0, data: new Map() }

/** Satu request GitHub dipakai bersama selama 30 detik. */
export async function recentRuns(event: H3Event, force = false): Promise<Map<string, any>> {
  if (!force && Date.now() - runsCache.at < 30_000) return runsCache.data
  try {
    const data: any = await github(
      event,
      `/repos/${config(event).githubRepo}/actions/runs?per_page=100&event=workflow_dispatch`,
    )
    runsCache.data = new Map((data.workflow_runs || []).map((r: any) => [String(r.id), r]))
    runsCache.at = Date.now()
  } catch (e: any) {
    console.warn('[github] gagal memuat daftar runs:', e.message)
  }
  return runsCache.data
}

export function jobFailure(job: any): string {
  if (job?.status !== 'completed') return ''
  const conclusion = job.conclusion || 'failure'
  if (conclusion === 'success') return ''
  const failed = (job.steps || []).filter(
    (s: any) => s.conclusion && s.conclusion !== 'success',
  )
  const names = failed.slice(0, 2).map((s: any) => s.name).join(', ')
  return names ? `${conclusion} · ${names}` : conclusion
}

export async function syncJob(
  event: H3Event,
  job: any,
  runsMap?: Map<string, any>,
): Promise<any> {
  const id = String(job.id || '')
  if (!/^\d+$/.test(id)) return job

  let run: any = runsMap?.get(id)
  try {
    if (!run) {
      run = await github(event, `/repos/${config(event).githubRepo}/actions/runs/${id}`)
    }
    if (run) {
      job.status = run.status
      job.conclusion = run.conclusion
      job.html_url = run.html_url
      job.display_title = run.display_title || job.display_title
    }

    const active = ['queued', 'in_progress', 'waiting', 'requested', 'pending'].includes(job.status)
    const recent = Date.now() - new Date(run?.created_at || job.created_at || 0).getTime() < 2 * 3600_000
    const stale = !job.steps_synced_at || Date.now() - new Date(job.steps_synced_at).getTime() > 10 * 60_000
    if (!job.steps || ((active || recent) && stale)) {
      const data: any = await github(
        event,
        `/repos/${config(event).githubRepo}/actions/runs/${id}/jobs?per_page=100`,
      )
      const steps: any[] = []
      for (const j of data.jobs || []) {
        for (const s of j.steps || []) {
          const started = s.started_at ? new Date(s.started_at).getTime() : 0
          const ended = s.completed_at ? new Date(s.completed_at).getTime() : 0
          steps.push({
            name: `${j.name} · ${s.name}`,
            status: s.status,
            conclusion: s.conclusion,
            started_at: s.started_at || null,
            completed_at: s.completed_at || null,
            duration_s: started && ended ? Math.max(0, Math.round((ended - started) / 1000)) : null,
          })
        }
      }
      job.steps = steps
      job.steps_synced_at = new Date().toISOString()
    }
  } catch (e: any) {
    console.warn(`[github] gagal menyinkron job ${id}:`, e.message)
  }
  return job
}

let importCacheAt = 0

type JobRef = { key: string; modified: string | null }

async function jobRefs(event: H3Event): Promise<JobRef[]> {
  const config = s3Config(event)
  if (config) {
    try {
      const listed = await listObjects(config, { prefix: 'jobs/', limit: 200 })
      return listed.items.map(o => ({ key: o.key, modified: o.lastModified }))
    } catch (e: any) {
      console.warn('[tigris] gagal list jobs:', e.message)
      return []
    }
  }
  const listed = await kv(event).list({ prefix: 'jobs/', limit: 200 })
  return listed.keys.map(k => ({ key: k.name, modified: null }))
}

/** Cache per-objek: skip GET bila LastModified tidak berubah. */
const jobObjectCache = new Map<string, { modified: string | null; job: any }>()

export function invalidateJobCache(key: string) {
  jobObjectCache.delete(key)
}

const JOBS_INDEX_KEY = 'system/jobs-index.json'

/** Satu objek berisi seluruh job — menghindari limit subrequest Workers free (50). */
export async function readJobsIndex(event: H3Event): Promise<any[] | null> {
  const value = await read(event, JOBS_INDEX_KEY)
  if (!value) return null
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed.jobs) ? parsed.jobs : null
  } catch { return null }
}

export async function writeJobsIndex(event: H3Event, jobs: any[]) {
  await write(event, JOBS_INDEX_KEY, JSON.stringify({ jobs }))
}

export async function upsertJobIndex(event: H3Event, job: any) {
  const jobs = await readJobsIndex(event) || []
  const at = jobs.findIndex(j => String(j.id) === String(job.id))
  if (at >= 0) jobs[at] = job
  else jobs.unshift(job)
  await writeJobsIndex(event, jobs)
}

export async function removeJobIndex(event: H3Event, id: string) {
  const jobs = await readJobsIndex(event) || []
  await writeJobsIndex(event, jobs.filter(j => String(j.id) !== String(id)))
}

/** Job baru dari GitHub yang belum ada di index. */
export async function recentRunJobs(
  event: H3Event, knownIds: Set<string>, videoIds: Set<string>,
): Promise<any[]> {
  if (Date.now() - importCacheAt < 60_000) return []
  importCacheAt = Date.now()
  const runs = await recentRuns(event, true)
  const newest = Date.now() - 7 * 24 * 3600_000
  return [...runs.values()]
    .filter((run: any) =>
      new Date(run.created_at).getTime() >= newest
      && (/render|vibe coding/i.test(`${run.name || ''} ${run.display_title || ''}`)
        || videoIds.has(String(run.id)))
      && !knownIds.has(String(run.id)))
    .map((run: any) => ({
      id: String(run.id),
      title: run.display_title || 'Vibe coding',
      naskah: '',
      status: run.status,
      conclusion: run.conclusion,
      html_url: run.html_url,
      created_at: run.created_at,
    }))
}

/** Single source of truth: index + sync selektif + sort. */
export async function listJobs(event: H3Event): Promise<any[]> {
  const runs = await recentRuns(event)
  let jobs = await readJobsIndex(event)

  if (!jobs) {
    // Fallback sekali saja saat index belum ada; batasi agar tidak kena limit subrequest.
    const refs = await jobRefs(event)
    jobs = []
    for (const { key } of refs.slice(0, 12)) {
      try {
        const value = await read(event, key)
        if (value) jobs.push(JSON.parse(value))
      } catch (e: any) {
        console.warn(`[jobs] gagal membaca ${key}:`, e.message)
      }
    }
    if (jobs.length) await writeJobsIndex(event, jobs)
  }

  const videoRefs = await listVideoRefs(event)
  const known = new Set(jobs.map(j => String(j.id)))
  const imported = await recentRunJobs(event, known, new Set(videoRefs.keys()))
  if (imported.length) jobs = [...imported, ...jobs]

  let changed = imported.length > 0
  if (linkVideosFromList(jobs, videoRefs)) changed = true
  let syncChecks = 0
  const synced: any[] = []
  for (const job of jobs) {
    const before = JSON.stringify(job)
    let next = job
    // Job selesai dengan steps sudah final — tidak perlu sync GitHub tiap tick.
    const stable = job.status === 'completed' && Array.isArray(job.steps) && job.steps.length > 0
    if (!stable && syncChecks < 5) {
      syncChecks++
      next = await syncJob(event, { ...job }, runs)
    }
    if (JSON.stringify(next) !== before) {
      next.updated_at = new Date().toISOString()
      changed = true
    }
    synced.push(next)
  }

  if (changed) {
    try { await writeJobsIndex(event, synced) }
    catch (e: any) { console.warn('[jobs] gagal menulis index:', e.message) }
  }
  synced.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
  return synced
}

import { envOf, rateLimit, upsertJobIndex, write } from '../utils/store'
import { triggerRender } from '../utils/renderer'
import { estimateSeconds, parseScriptToScenes, rescaleScenes, type LlmConfig } from '../utils/script-parser'
import { readSettings } from '../utils/settings'

const ASPECTS = ['16:9', '9:16', '1:1', '4:5']
const STYLES = ['cinematic', 'minimal', 'tech', 'story', 'pixel', 'pastel-kids', 'dark-cyber', 'minimal-clean']
const VOICES = ['id-ID', 'pria_1', 'pria_2', 'wanita_1', 'wanita_2', 'wanita_3', 'en-US', 'none']
const TEMPLATES = ['explainer', 'showcase', 'list', 'custom', 'cartoon']

function pick(value: unknown, allowed: string[], fallback: string) {
  const s = String(value || '')
  return allowed.includes(s) ? s : fallback
}

export default defineEventHandler(async (event) => {
  await rateLimit(event, 'generate', 20, 3600)

  const body = await readBody(event)
  const title = String(body?.title || 'Vibe coding').trim().slice(0, 120)
  const naskah = String(body?.naskah || '').trim().slice(0, 20_000)
  if (!naskah) throw createError({ statusCode: 400, statusMessage: 'Naskah tidak boleh kosong' })

  const options = {
    aspect: pick(body?.aspect, ASPECTS, '16:9'),
    style: pick(body?.style, STYLES, 'cinematic'),
    voice: pick(body?.voice, VOICES, 'id-ID'),
    template: pick(body?.template, TEMPLATES, 'explainer'),
    duration: Math.min(300, Math.max(5, Math.round(Number(body?.duration) || 30))),
  }
  const assets = Array.isArray(body?.assets)
    ? body.assets
      .filter((key: unknown) => typeof key === 'string' && /^(assets|videos)\/[A-Za-z0-9._-]+$/.test(key))
      .slice(0, 10)
    : []

  const manualScenes = Array.isArray(body?.props?.scenes) && body.props.scenes.length
    ? body.props.scenes
    : null
  const llmConfig: LlmConfig | undefined = body?.llmConfig && typeof body.llmConfig === 'object'
    ? {
      ...(body.llmConfig.url ? {url: String(body.llmConfig.url).slice(0, 500)} : {}),
      ...(body.llmConfig.key ? {key: String(body.llmConfig.key).slice(0, 500)} : {}),
      ...(body.llmConfig.model ? {model: String(body.llmConfig.model).slice(0, 200)} : {}),
    }
    : undefined
  let scenes = manualScenes
    || await parseScriptToScenes(
      naskah, options.style, options.duration, llmConfig, envOf(event), await readSettings(event), assets,
    )

  // Durasi pengguna boleh lebih panjang, tapi jangan lebih pendek dari ucapan (TTS dipaksa 2x).
  const needed = estimateSeconds(scenes)
  if (needed > options.duration) {
    options.duration = Math.min(300, needed)
    scenes = rescaleScenes(scenes, options.duration)
  }

  const requestId = `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const dispatchedAt = new Date()
  const run = await triggerRender(event, {
    title, naskah, requestId, dispatchedAt, options, assets, scenes,
  })

  const record = {
    id: run.id,
    request_id: requestId,
    renderer: String(envOf(event).RENDERER || 'github'),
    attempt: 1,
    video_key: run.video_key || null,
    updated_at: dispatchedAt.toISOString(),
    title,
    naskah,
    ...options,
    assets,
    scenes,
    status: run.status,
    conclusion: run.conclusion,
    html_url: run.html_url,
    created_at: dispatchedAt.toISOString(),
    steps: [],
    steps_synced_at: null,
  }
  try {
    await write(event, `jobs/${record.id}.json`, JSON.stringify(record))
    await upsertJobIndex(event, record)
  } catch (e: any) {
    console.warn(`[generate] gagal menyimpan ${record.id}:`, e.message)
  }
  return record
})

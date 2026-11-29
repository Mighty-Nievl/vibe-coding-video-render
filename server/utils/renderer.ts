import type { H3Event } from 'h3'
import type { UniversalScene } from '../../remotion/types/scene'
import { envOf, github } from './store'

export type RenderOptions = {
  aspect: string
  style: string
  voice: string
  template: string
  duration: number
}

export type RenderJob = {
  title: string
  naskah: string
  requestId: string
  dispatchedAt: Date
  options?: RenderOptions
  assets?: string[]
  scenes?: UniversalScene[]
}

export type RenderRun = {
  id: string
  status: string
  conclusion: string | null
  html_url: string
  video_key?: string | null
}

const ASPECTS = ['16:9', '9:16', '1:1', '4:5']
const STYLES = ['cinematic', 'minimal', 'tech', 'story', 'pixel', 'pastel-kids', 'dark-cyber', 'minimal-clean']
const VOICES = ['id-ID', 'pria_1', 'pria_2', 'wanita_1', 'wanita_2', 'wanita_3', 'en-US', 'none']
const TEMPLATES = ['explainer', 'showcase', 'list', 'custom', 'cartoon']

function pick(value: unknown, allowed: string[], fallback: string) {
  const s = String(value || '')
  return allowed.includes(s) ? s : fallback
}

/** Inputs untuk render-remotion.yml. Field lama tetap dikirim supaya workflow lama kompatibel. */
export function buildInputs(job: RenderJob) {
  const options = job.options || {} as RenderOptions
  const aspect = pick(options.aspect, ASPECTS, '16:9')
  const style = pick(options.style, STYLES, 'cinematic')
  const voice = pick(options.voice, VOICES, 'id-ID')
  const template = pick(options.template, TEMPLATES, 'explainer')
  const duration = Math.min(300, Math.max(5, Math.round(Number(options.duration) || 55)))
  const assets = Array.isArray(job.assets) ? job.assets.slice(0, 10) : []

  const props = {
    title: job.title,
    naskah: job.naskah,
    aspect,
    style,
    voice,
    template,
    duration,
    scenes: Array.isArray(job.scenes) ? job.scenes.slice(0, 6) : [],
    assets,
  }

  return {
    title: job.title,
    naskah: job.naskah,
    aspect,
    style,
    voice,
    template,
    duration: String(duration),
    props: JSON.stringify(props),
  }
}

async function triggerGithub(event: H3Event, job: RenderJob): Promise<RenderRun> {
  const cfg = useRuntimeConfig(event)
  const repo = cfg.githubRepo as string
  const workflow = cfg.githubWorkflow as string

  let dispatch: any
  try {
    dispatch = await github(
      event,
      `/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`,
      { method: 'POST', body: { ref: 'main', inputs: buildInputs(job) } },
    )
  } catch (e: any) {
    throw createError({
      statusCode: 502,
      statusMessage: `GitHub dispatch gagal: ${String(e.message).slice(0, 250)}`,
    })
  }

  let id = dispatch?.workflow_run_id ? String(dispatch.workflow_run_id) : ''
  let run: any = null
  if (id) {
    try { run = await github(event, `/repos/${repo}/actions/runs/${id}`) }
    catch (e: any) { console.warn('[renderer] gagal memuat run:', e.message) }
  } else {
    try {
      const path = `/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/runs?per_page=10`
      for (let attempt = 0; attempt < 8 && !run; attempt++) {
        const data: any = await github(event, path)
        const candidate = (data.workflow_runs || []).find((r: any) =>
          r.event === 'workflow_dispatch'
          && new Date(r.created_at).getTime() >= job.dispatchedAt.getTime() - 15_000,
        )
        if (candidate) { id = String(candidate.id); run = candidate }
        else await new Promise(resolve => setTimeout(resolve, 1000))
      }
    } catch (e: any) {
      console.warn('[renderer] gagal mencari run:', e.message)
    }
  }

  return {
    id: id || `local-${Date.now()}`,
    status: run?.status || 'queued',
    conclusion: run?.conclusion || null,
    html_url: run?.html_url || dispatch?.html_url || `https://github.com/${repo}/actions`,
  }
}

/** Titik colok renderer. Semua input dashboard diteruskan sebagai props Remotion. */
export async function triggerRender(event: H3Event, job: RenderJob): Promise<RenderRun> {
  const name = String(envOf(event).RENDERER || 'github')
  if (name === 'github') return triggerGithub(event, job)
  throw createError({ statusCode: 500, statusMessage: `Renderer "${name}" belum terdaftar` })
}

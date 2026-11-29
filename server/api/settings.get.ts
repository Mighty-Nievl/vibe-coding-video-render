import { envOf } from '../utils/store'
import { publicSettings, readSettings } from '../utils/settings'

export default defineEventHandler(async (event) => {
  const stored = await readSettings(event)
  const view: any = publicSettings(stored)
  if (!stored) {
    const env = envOf(event)
    view.url = String(env.CUSTOM_LLM_URL || env.HF_SPACE_URL || '')
    view.model = String(env.CUSTOM_LLM_MODEL || env.HF_MODEL || '')
    view.hasKey = Boolean(env.CUSTOM_LLM_KEY || env.HF_TOKEN || env.OPENROUTER_API_KEY)
    view.enabled = Boolean(view.url)
    view.timeoutMs = Number(env.CUSTOM_LLM_TIMEOUT_MS) || view.timeoutMs
    view.maxTokens = Number(env.CUSTOM_LLM_MAX_TOKENS) || view.maxTokens
    view.source = 'env'
  }
  view.preset = view.url.includes('.workers.dev') ? 'workers-ai'
    : view.url.includes('pollinations') ? 'pollinations'
      : view.url ? 'custom' : 'off'
  return view
})

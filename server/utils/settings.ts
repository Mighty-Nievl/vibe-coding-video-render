import type { H3Event } from 'h3'
import { read, write } from './store'

export type LlmSettings = {
  enabled: boolean
  url: string
  model: string
  key: string
  timeoutMs: number
  maxTokens: number
  updatedAt?: string
}

const KEY = 'system/llm-settings.json'

export const LLM_DEFAULTS: LlmSettings = {
  enabled: true,
  url: '',
  model: '',
  key: '',
  timeoutMs: 30_000,
  maxTokens: 1024,
}

export async function readSettings(event: H3Event): Promise<LlmSettings | null> {
  const raw = await read(event, KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      enabled: parsed.enabled !== false,
      url: String(parsed.url || ''),
      model: String(parsed.model || ''),
      key: String(parsed.key || ''),
      timeoutMs: Number(parsed.timeoutMs) || LLM_DEFAULTS.timeoutMs,
      maxTokens: Number(parsed.maxTokens) || LLM_DEFAULTS.maxTokens,
      updatedAt: parsed.updatedAt || undefined,
    }
  } catch {
    return null
  }
}

export async function saveSettings(event: H3Event, value: LlmSettings): Promise<LlmSettings> {
  const saved = {...value, updatedAt: new Date().toISOString()}
  await write(event, KEY, JSON.stringify(saved), {type: 'application/json'})
  return saved
}

/** Key tidak pernah dikirim kembali ke browser, hanya ditandai ada/tidak. */
export function publicSettings(settings: LlmSettings | null) {
  if (!settings) return {configured: false, enabled: true, url: '', model: '', hasKey: false,
    timeoutMs: LLM_DEFAULTS.timeoutMs, maxTokens: LLM_DEFAULTS.maxTokens, source: 'env', updatedAt: null}
  return {
    configured: true,
    enabled: settings.enabled,
    url: settings.url,
    model: settings.model,
    hasKey: Boolean(settings.key),
    timeoutMs: settings.timeoutMs,
    maxTokens: settings.maxTokens,
    source: 'settings',
    updatedAt: settings.updatedAt || null,
  }
}

/** Kontrak data frontend. Index signature menjaga kompatibilitas dengan field baru dari renderer. */

export type Job = {
  id: string
  title?: string
  naskah?: string
  status?: string
  conclusion?: string | null
  html_url?: string
  created_at: string
  updated_at?: string | null
  steps?: any[]
  steps_synced_at?: string | null
  video_key?: string | null
  video_ready?: boolean
  [key: string]: any
}

export type Video = {
  key: string
  id: string
  name?: string | null
  size?: number | null
  created_at?: string | null
  url?: string
  featured?: boolean
  [key: string]: any
}

export type AssetFile = Video

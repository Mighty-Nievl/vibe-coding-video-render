export function jobProgress(job: { status?: string; steps?: any[]; conclusion?: string | null }): number {
  if (job.status === 'completed') return 100
  const steps = job.steps
  if (Array.isArray(steps) && steps.length) {
    const done = steps.filter(s => s.status === 'completed').length
    const running = steps.some(s => s.status === 'in_progress')
    const pct = Math.round((done / steps.length) * 100)
    return Math.max(4, Math.min(99, running ? Math.max(pct, 8) : pct))
  }
  if (job.status === 'in_progress') return 68
  if (job.status === 'queued') return 18
  return 6
}

export function jobSteps(job: { status?: string }) {
  const s = job.status
  return [
    { label: 'Queued', on: !!s },
    { label: 'Rendering', on: s === 'in_progress' || s === 'completed' },
    { label: 'Selesai', on: s === 'completed' },
  ]
}

export function jobFailure(job: any): string {
  if (!job || job.status !== 'completed') return ''
  const conclusion = job.conclusion || 'failure'
  if (conclusion === 'success') return ''
  const failed = (job.steps || []).filter((s: any) => s.conclusion && s.conclusion !== 'success')
  const names = failed.slice(0, 2).map((s: any) => s.name).join(', ')
  return names ? `${conclusion} · ${names}` : conclusion
}

export function fmtDur(sec: number): string {
  if (sec < 60) return `${sec}d`
  return `${Math.floor(sec / 60)}m ${sec % 60}d`
}

export function stepDuration(step: any, now: number = Date.now()): string {
  if (step.status === 'completed' && step.duration_s != null) return fmtDur(step.duration_s)
  if (step.status === 'in_progress' && step.started_at) {
    return `${fmtDur(Math.max(0, Math.floor((now - new Date(step.started_at).getTime()) / 1000)))} berjalan`
  }
  return '—'
}

export function stepIcon(step: any): string {
  if (step.status === 'completed') return step.conclusion === 'success' ? '✓' : '✕'
  if (step.status === 'in_progress') return '◌'
  return '·'
}

import { describe, expect, it } from 'vitest'
import { fmtDur, jobFailure, jobProgress, jobSteps, stepDuration, stepIcon } from '../utils/progress'

describe('jobProgress', () => {
  it('maps terminal and active states without step data', () => {
    expect(jobProgress({ status: 'completed' })).toBe(100)
    expect(jobProgress({ status: 'in_progress' })).toBe(68)
    expect(jobProgress({ status: 'queued' })).toBe(18)
    expect(jobProgress({})).toBe(6)
  })

  it('uses real workflow steps when available', () => {
    const steps = [
      { status: 'completed' }, { status: 'completed' },
      { status: 'in_progress' }, { status: 'queued' },
    ]
    expect(jobProgress({ status: 'in_progress', steps })).toBe(50)
    expect(jobProgress({ status: 'in_progress', steps: steps.slice(2) })).toBe(8)
    expect(jobProgress({ status: 'completed', steps })).toBe(100)
  })
})

describe('jobSteps', () => {
  it('marks all steps done on completion', () => {
    expect(jobSteps({ status: 'completed' }).every(s => s.on)).toBe(true)
  })
  it('keeps Selesai off while rendering', () => {
    const steps = jobSteps({ status: 'in_progress' })
    expect(steps[0]?.on).toBe(true)
    expect(steps[1]?.on).toBe(true)
    expect(steps[2]?.on).toBe(false)
  })
})

describe('jobFailure', () => {
  it('is empty for running and successful jobs', () => {
    expect(jobFailure({ status: 'in_progress' })).toBe('')
    expect(jobFailure({ status: 'completed', conclusion: 'success' })).toBe('')
  })
  it('names the failed steps', () => {
    expect(jobFailure({
      status: 'completed',
      conclusion: 'failure',
      steps: [
        { name: 'render · Remotion', status: 'completed', conclusion: 'failure' },
        { name: 'upload', status: 'completed', conclusion: 'success' },
      ],
    })).toBe('failure · render · Remotion')
  })
})

describe('fmtDur', () => {
  it('formats seconds and minutes', () => {
    expect(fmtDur(9)).toBe('9d')
    expect(fmtDur(65)).toBe('1m 5d')
  })
})

describe('stepDuration', () => {
  it('uses recorded duration for completed steps', () => {
    expect(stepDuration({ status: 'completed', duration_s: 72 })).toBe('1m 12d')
  })
  it('computes elapsed for running steps with a fixed clock', () => {
    const started = new Date('2026-01-01T00:00:00Z').getTime()
    const now = new Date('2026-01-01T00:00:30Z').getTime()
    expect(stepDuration({ status: 'in_progress', started_at: started }, now)).toBe('30d berjalan')
  })
  it('returns dash for pending steps', () => {
    expect(stepDuration({ status: 'queued' })).toBe('—')
  })
})

describe('stepIcon', () => {
  it('distinguishes success, failure, running and pending', () => {
    expect(stepIcon({ status: 'completed', conclusion: 'success' })).toBe('✓')
    expect(stepIcon({ status: 'completed', conclusion: 'failure' })).toBe('✕')
    expect(stepIcon({ status: 'in_progress' })).toBe('◌')
    expect(stepIcon({ status: 'queued' })).toBe('·')
  })
})

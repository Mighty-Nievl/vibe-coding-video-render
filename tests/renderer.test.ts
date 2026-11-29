import { describe, expect, it } from 'vitest'
import { buildInputs, type RenderJob } from '../server/utils/renderer'

const job: RenderJob = {
  title: 'Demo',
  naskah: 'Naskah',
  requestId: 'req-test',
  dispatchedAt: new Date('2026-11-28T00:00:00Z'),
  options: {
    aspect: '9:16', style: 'tech', voice: 'id-ID', template: 'explainer', duration: 45,
  },
  assets: ['assets/a.png'],
}

describe('renderer contract', () => {
  it('builds inputs for render-remotion.yml', () => {
    const inputs = buildInputs(job)
    expect(inputs.title).toBe('Demo')
    expect(inputs.naskah).toBe('Naskah')
    expect(inputs.aspect).toBe('9:16')
    expect(inputs.duration).toBe('45')
    expect(Object.keys(inputs)).toContain('props')
  })

  it('packs options and assets into props', () => {
    const inputs = buildInputs(job)
    const props = JSON.parse(inputs.props)
    expect(props.scenes).toEqual([])
    expect(props.assets).toEqual(['assets/a.png'])
    expect(props.duration).toBe(45)
  })

  it('falls back safely when options are missing', () => {
    const inputs = buildInputs({ ...job, options: undefined })
    expect(inputs.aspect).toBe('16:9')
    expect(inputs.duration).toBe('55')
  })
})

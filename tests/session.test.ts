import { describe, expect, it } from 'vitest'
import { signSession, verifySession } from '../utils/session'

describe('session token', () => {
  it('verifies a freshly signed token', async () => {
    const token = await signSession('rahasia', 3600)
    expect(await verifySession('rahasia', token)).toBe(true)
  })

  it('rejects a wrong secret', async () => {
    const token = await signSession('rahasia', 3600)
    expect(await verifySession('lain', token)).toBe(false)
  })

  it('rejects a tampered payload', async () => {
    const token = await signSession('rahasia', 3600)
    const [body, signature] = token.split('.')
    const tampered = `${body}x.${signature}`
    expect(await verifySession('rahasia', tampered)).toBe(false)
  })

  it('rejects an expired token', async () => {
    const token = await signSession('rahasia', -10)
    expect(await verifySession('rahasia', token)).toBe(false)
  })

  it('rejects malformed tokens', async () => {
    expect(await verifySession('rahasia', '')).toBe(false)
    expect(await verifySession('rahasia', 'abc')).toBe(false)
  })
})

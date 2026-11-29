import { describe, expect, it } from 'vitest'
import { decodeMeta, encodeKey, encodeMeta, parseListXml, presignedGet, signedRequest } from '../utils/s3'

const config = {
  endpoint: 't3.storage.dev',
  bucket: 'videodash-test',
  accessKeyId: 'tid_test',
  secretKey: 'tsec_test',
  region: 'auto',
}

describe('s3 helpers', () => {
  it('encodes keys per path segment', () => {
    expect(encodeKey('videos/my clip (1).mp4')).toBe('videos/my%20clip%20%281%29.mp4')
  })

  it('round-trips metadata through an ASCII-safe header', () => {
    const meta = { name: 'Vibe Coding — Remotion', created_at: '2026-11-28', size: 42 }
    const header = encodeMeta(meta)
    expect(header).toMatch(/^[A-Za-z0-9+/=]+$/)
    expect(decodeMeta(header)).toEqual(meta)
  })

  it('returns null for malformed metadata', () => {
    expect(decodeMeta('not-valid')).toBeNull()
  })

  it('signs a request with a virtual-hosted URL', async () => {
    const signed = await signedRequest(config, { method: 'PUT', key: 'videos/a.mp4', body: new Uint8Array([1, 2]) })
    expect(signed.url).toBe('https://videodash-test.t3.storage.dev/videos/a.mp4')
    expect(signed.headers.authorization).toContain('AWS4-HMAC-SHA256 Credential=tid_test/')
    expect(signed.headers['x-amz-date']).toMatch(/^\d{8}T\d{6}Z$/)
  })

  it('parses ListObjectsV2 XML', () => {
    const xml = '<ListBucketResult><IsTruncated>true</IsTruncated>'
      + '<NextContinuationToken>next&amp;token</NextContinuationToken>'
      + '<Contents><Key>jobs/1.json</Key><Size>42</Size>'
      + '<LastModified>2026-11-28T10:00:00Z</LastModified></Contents></ListBucketResult>'
    const parsed = parseListXml(xml)
    expect(parsed.items).toEqual([{
      key: 'jobs/1.json', size: 42, lastModified: '2026-11-28T10:00:00Z',
    }])
    expect(parsed.truncated).toBe(true)
    expect(parsed.cursor).toBe('next&token')
  })

  it('parses namespaced ListObjectsV2 XML', () => {
    const xml = '<s3:ListBucketResult xmlns:s3="http://s3.amazonaws.com/doc/2006-03-01/">'
      + '<s3:IsTruncated>false</s3:IsTruncated>'
      + '<s3:Contents><s3:Key>videos/a&amp;b.mp4</s3:Key><s3:Size>99</s3:Size></s3:Contents>'
      + '</s3:ListBucketResult>'
    expect(parseListXml(xml).items).toEqual([{
      key: 'videos/a&b.mp4', size: 99, lastModified: null,
    }])
  })

  it('builds a presigned GET with a signature', async () => {
    const url = await presignedGet(config, 'videos/a.mp4', 3600)
    expect(url).toContain('X-Amz-Algorithm=AWS4-HMAC-SHA256')
    expect(url).toContain('X-Amz-Expires=3600')
    expect(url).toContain('X-Amz-Signature=')
  })
})

import { describe, expect, it, vi } from 'vitest'
import { recognizeHumming } from '../../netlify/functions/recognize-hum.ts'
import { partitionWiderMatches } from '@/services/melody/wider'
import { wavFromPcm } from '@/services/melody/wav'

const secret = 'hum-secret-value'
const wav = wavFromPcm(new Float32Array([0, 0.5, -0.5, 0.25]), 16_000)

function configured() {
  return {
    host: 'identify-eu-west-1.acrcloud.com',
    accessKey: 'public-access-key',
    accessSecret: secret,
  }
}

describe('wider humming recognition', () => {
  it('writes a mono wav the service can read', () => {
    const header = Buffer.from(wav.subarray(0, 44)).toString('ascii')
    expect(header.slice(0, 4)).toBe('RIFF')
    expect(header.slice(8, 12)).toBe('WAVE')
    expect(wav.byteLength).toBe(44 + 8)
  })

  it('keeps an outside title out of the catalogue and plays one that is already here', () => {
    const split = partitionWiderMatches(
      [
        { title: 'Quiet Harbor', artist: 'Amara Cole', score: 0.9 },
        { title: 'Amazing Grace', artist: 'Unknown artist', score: 0.7 },
        { title: 'Amazing Grace', artist: 'Another', score: 0.4 },
      ],
      [{ id: 'quiet-harbor', title: 'Quiet Harbor' }],
    )
    expect(split.catalogueIds).toEqual(['quiet-harbor'])
    expect(split.outside).toEqual([{ title: 'Amazing Grace', artist: 'Unknown artist', score: 0.7 }])
  })

  it('stays quiet when the recognition service is not connected', async () => {
    const fetchImpl = vi.fn()
    const result = await recognizeHumming(wav, {}, fetchImpl)
    expect(result.statusCode).toBe(503)
    expect(result.body).toContain('not connected')
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('does not call a host outside the recognition service', async () => {
    const fetchImpl = vi.fn()
    const result = await recognizeHumming(wav, {
      host: 'https://evil.example',
      accessKey: 'public-access-key',
      accessSecret: secret,
    }, fetchImpl)
    expect(result.statusCode).toBe(503)
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(result.body).not.toContain(secret)
  })

  it('asks the humming catalogue and hides the secret', async () => {
    let sent: FormData | undefined
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      sent = init.body as FormData
      return new Response(JSON.stringify({
        status: { code: 0, msg: 'Success' },
        metadata: {
          humming: [{ title: 'Amazing Grace', artists: [{ name: 'A choir' }], score: '0.81' }],
        },
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    })
    const result = await recognizeHumming(wav, configured(), fetchImpl as typeof fetch)
    expect(sent?.get('access_key')).toBe('public-access-key')
    expect(sent?.get('data_type')).toBe('audio')
    expect(String(sent?.get('signature'))).not.toContain(secret)
    expect(result.statusCode).toBe(200)
    expect(JSON.parse(result.body)).toEqual({
      matches: [{ title: 'Amazing Grace', artist: 'A choir', score: 0.81 }],
    })
    expect(result.body).not.toContain(secret)
    expect(fetchImpl).toHaveBeenCalledOnce()
  })

  it('treats no match as an empty list', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      status: { code: 1001, msg: 'No result' },
    }), { status: 200 }))
    const result = await recognizeHumming(wav, configured(), fetchImpl as typeof fetch)
    expect(result.statusCode).toBe(200)
    expect(JSON.parse(result.body)).toEqual({ matches: [] })
  })
})

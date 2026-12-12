/**
 * Names a hummed melody that is not in this catalogue.
 * The access secret stays on the server. The browser receives only a title, an artist, and a score.
 */

import { createHmac } from 'node:crypto'

export type RecognizeEnv = {
  host?: string
  accessKey?: string
  accessSecret?: string
}

export type RecognizeResult = {
  statusCode: number
  body: string
}

type NetlifyEvent = {
  httpMethod: string
  headers: Record<string, string | string[] | undefined>
  body?: string | null
  isBase64Encoded?: boolean
}

type HumHit = {
  title?: string
  score?: string | number
  artists?: { name?: string }[]
}

const allowedOrigins = new Set([
  'https://twbsound.netlify.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

const unconnected = 'A wider recognition service is not connected.'
const unanswered = 'The wider recognition service did not return a name.'
const MAX_BYTES = 1_200_000

function reply(statusCode: number, payload: { message?: string; matches?: { title: string; artist: string; score: number }[] }): RecognizeResult {
  return { statusCode, body: JSON.stringify(payload) }
}

function clean(value: string, max: number): string {
  let text = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 || char === '<' || char === '>') continue
    text += char
  }
  return text.trim().slice(0, max)
}

function acrHost(value: string | undefined): string | null {
  const host = value?.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase() ?? ''
  if (!/^identify-[a-z0-9-]+\.acrcloud\.com$/.test(host)) return null
  return host
}

function header(headers: NetlifyEvent['headers'], name: string): string | undefined {
  const value = headers[name] ?? headers[name.toLowerCase()]
  if (Array.isArray(value)) return value[0]
  return value
}

function corsHeaders(origin: string | undefined): Record<string, string> {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'cache-control': 'no-store',
  }
  if (origin && allowedOrigins.has(origin)) {
    headers['access-control-allow-origin'] = origin
    headers['access-control-allow-headers'] = 'content-type'
    headers['access-control-allow-methods'] = 'POST, OPTIONS'
    headers.vary = 'Origin'
  }
  return headers
}

function signature(secret: string, accessKey: string, timestamp: string): string {
  const signed = ['POST', '/v1/identify', accessKey, 'audio', '1', timestamp].join('\n')
  return createHmac('sha1', secret).update(signed).digest('base64')
}

function hitsFrom(payload: unknown): HumHit[] {
  if (!payload || typeof payload !== 'object') return []
  const metadata = (payload as { metadata?: { humming?: HumHit[]; music?: HumHit[] } }).metadata
  if (Array.isArray(metadata?.humming) && metadata.humming.length > 0) return metadata.humming
  if (Array.isArray(metadata?.music)) return metadata.music
  return []
}

function toMatches(hits: HumHit[]): { title: string; artist: string; score: number }[] {
  const matches = []
  for (const hit of hits) {
    const title = clean(hit.title ?? '', 120)
    const artist = clean((hit.artists ?? []).map((person) => person.name ?? '').filter(Boolean).join(', '), 120)
    const score = Number(hit.score)
    if (!title || !Number.isFinite(score)) continue
    matches.push({
      title,
      artist: artist || 'Unknown artist',
      score: Math.max(0, Math.min(1, score)),
    })
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, 3)
}

export async function recognizeHumming(
  audio: Uint8Array,
  env: RecognizeEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<RecognizeResult> {
  const host = acrHost(env.host)
  const accessKey = env.accessKey?.trim() ?? ''
  const accessSecret = env.accessSecret?.trim() ?? ''
  if (!host || !accessKey || !accessSecret) return reply(503, { message: unconnected })
  const head = Buffer.from(audio.subarray(0, 12)).toString('ascii')
  if (audio.byteLength < 44 || audio.byteLength > MAX_BYTES || !head.startsWith('RIFF') || head.slice(8, 12) !== 'WAVE') {
    return reply(400, { message: 'That recording could not be sent.' })
  }

  const timestamp = String(Math.floor(Date.now() / 1000))
  const form = new FormData()
  const copy = new Uint8Array(audio.byteLength)
  copy.set(audio)
  form.append('sample', new Blob([copy], { type: 'audio/wav' }), 'hum.wav')
  form.append('access_key', accessKey)
  form.append('sample_bytes', String(audio.byteLength))
  form.append('timestamp', timestamp)
  form.append('signature', signature(accessSecret, accessKey, timestamp))
  form.append('data_type', 'audio')
  form.append('signature_version', '1')

  let response: Response
  try {
    response = await fetchImpl(`https://${host}/v1/identify`, {
      method: 'POST',
      body: form,
      headers: { 'user-agent': 'twbsound-hum' },
      signal: AbortSignal.timeout(12000),
    })
  } catch {
    return reply(502, { message: unanswered })
  }

  let payload: { status?: { code?: number } }
  try {
    payload = await response.json() as { status?: { code?: number } }
  } catch {
    return reply(502, { message: unanswered })
  }
  const code = payload.status?.code
  if (code === 1001) return reply(200, { matches: [] })
  if (!response.ok || code !== 0) return reply(502, { message: unanswered })
  return reply(200, { matches: toMatches(hitsFrom(payload)) })
}

function audioBytes(event: NetlifyEvent): Uint8Array | null {
  if (!event.body) return null
  const type = (header(event.headers, 'content-type') ?? '').split(';')[0]?.trim().toLowerCase()
  if (type !== 'audio/wav' && type !== 'audio/wave' && type !== 'audio/x-wav') return null
  const bytes = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64')
    : Buffer.from(event.body, 'latin1')
  return new Uint8Array(bytes)
}

export const handler = async (event: NetlifyEvent) => {
  const origin = header(event.headers, 'origin')
  const headers = corsHeaders(origin)
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ message: 'Use POST.' }) }
  }
  const audio = audioBytes(event)
  if (!audio) {
    return { statusCode: 400, headers, body: JSON.stringify({ message: 'That recording could not be sent.' }) }
  }
  const result = await recognizeHumming(audio, {
    host: process.env.ACRCLOUD_HOST,
    accessKey: process.env.ACRCLOUD_ACCESS_KEY,
    accessSecret: process.env.ACRCLOUD_ACCESS_SECRET,
  })
  return { statusCode: result.statusCode, headers, body: result.body }
}

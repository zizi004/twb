import type { AccountRole } from '@/services/auth-store'

export const MAX_AUDIO_BYTES = 8 * 1024 * 1024

const audioTypes = new Map<string, string>([
  ['audio/wav', 'wav'],
  ['audio/wave', 'wav'],
  ['audio/x-wav', 'wav'],
  ['audio/mpeg', 'mp3'],
  ['audio/mp3', 'mp3'],
  ['audio/mp4', 'm4a'],
  ['audio/webm', 'webm'],
  ['audio/ogg', 'ogg'],
  ['audio/aac', 'aac'],
])

const extensions = new Map<string, string>([
  ['wav', 'wav'],
  ['mp3', 'mp3'],
  ['m4a', 'm4a'],
  ['mp4', 'm4a'],
  ['webm', 'webm'],
  ['ogg', 'ogg'],
  ['aac', 'aac'],
])

export function canSubmitAudio(role: AccountRole | null): boolean {
  return role === 'creator' || role === 'church' || role === 'admin'
}

export function slugId(value: string, max = 40): string {
  const base = value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, max)
  return base || 'audio'
}

export type DraftText = {
  title: string
  description: string
  language: string
  speaker: string
  topics: string
  scripture: string
  lyrics: string
}

export function draftUpdate(input: DraftText): {
  title: string
  description: string
  language: string
  speaker: string | null
  topics: string[]
  scripture: string[]
  lyrics: string | null
  status: 'draft'
} | null {
  const title = input.title.trim()
  const description = input.description.trim()
  const language = input.language.trim()
  if (!title || title.length > 80) return null
  if (!description || description.length > 400) return null
  if (!language || language.length > 40) return null
  const speaker = input.speaker.trim()
  const lyrics = input.lyrics.trim()
  if (speaker.length > 80 || lyrics.length > 4000) return null
  if (input.topics.trim().length > 200 || input.scripture.trim().length > 200) return null
  return {
    title,
    description,
    language,
    speaker: speaker || null,
    topics: splitList(input.topics, 8),
    scripture: splitList(input.scripture, 8),
    lyrics: lyrics || null,
    status: 'draft',
  }
}

export function splitList(value: string, limit: number): string[] {
  const seen = new Set<string>()
  const items: string[] = []
  for (const part of value.split(/[,;\n]/)) {
    const item = part.trim()
    const key = item.toLowerCase()
    if (!item || seen.has(key)) continue
    seen.add(key)
    items.push(item)
    if (items.length >= limit) break
  }
  return items
}

export function audioExtension(file: { name: string; type: string }): string | null {
  const fromType = audioTypes.get(file.type)
  if (fromType) return fromType
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  return extensions.get(extension) ?? null
}

export function audioFileError(file: { name: string; type: string; size: number } | null): string | null {
  if (!file) return 'Choose an audio file.'
  if (file.size <= 0) return 'That file is empty.'
  if (file.size > MAX_AUDIO_BYTES) return 'Use a file of 8 MB or smaller.'
  if (!audioExtension(file)) return 'Use a WAV, MP3, M4A, WebM, OGG, or AAC file.'
  return null
}

export function centsFromAmount(amount: number): number | null {
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000) return null
  return Math.round(amount * 100)
}

export function formatRecordedAmount(cents: number, currency: string): string {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(cents / 100)
}

import meaningIndex from '@/data/meaning-index.json' with { type: 'json' }
import { moods, type Mood } from '@/data/moods'
import { normalizeText } from '@/lib/utils'
import { getArtist, getChurch, getTracks } from '@/services/catalogue'
import { getMessage } from '@/services/messages'
import type { AudioItem, AudioKind } from '@/types/catalogue'

export type SearchFilters = {
  query: string
  kind: AudioKind | 'all'
  creator: string
  period: 'any' | 'year' | 'older'
}

export type SearchMatch =
  | 'title'
  | 'artist'
  | 'church'
  | 'speaker'
  | 'topic'
  | 'scripture'
  | 'lyrics'
  | 'transcript'
  | 'summary'
  | 'description'
  | 'meaning'

export type MoodGroup = 'songs' | 'messages'

export type SearchHit = {
  item: AudioItem
  match: SearchMatch
  snippet: string | null
  score: number
}

const MATCH_LABEL: Record<SearchMatch, string> = {
  title: 'Title match',
  artist: 'Artist match',
  church: 'Church match',
  speaker: 'Speaker match',
  topic: 'Topic match',
  scripture: 'Scripture match',
  lyrics: 'Lyric match',
  transcript: 'Transcript match',
  summary: 'Summary match',
  description: 'Description match',
  meaning: 'Meaning match',
}

const MEANING_FLOOR = 0.28
const MEANING_GAP = 0.18

function meaningSimilarity(left: number[], right: number[]): number {
  const length = Math.min(left.length, right.length)
  let sum = 0
  for (let index = 0; index < length; index += 1) sum += (left[index] ?? 0) * (right[index] ?? 0)
  return sum
}

function meaningSnippet(item: AudioItem): string | null {
  const lyric = item.lyrics?.split('\n').map((line) => line.trim()).find(Boolean)
  if (lyric) return lyric.length > 120 ? `${lyric.slice(0, 117)}...` : lyric
  const line = getMessage(item.id)?.transcript[0]?.text
  return line || null
}

export function matchLabel(match: SearchMatch): string {
  return MATCH_LABEL[match]
}

function lyricSnippet(lyrics: string, query: string): string | null {
  const lines = lyrics.split('\n').map((line) => line.trim()).filter(Boolean)
  const direct = lines.find((line) => normalizeText(line).includes(query))
  if (direct) return direct
  const words = query.split(' ').filter((word) => word.length > 2)
  return lines.find((line) => words.some((word) => normalizeText(line).includes(word))) ?? null
}

function containsPhrase(text: string, phrase: string): boolean {
  const hay = normalizeText(text)
  const needle = normalizeText(phrase)
  if (needle.length < 3 || !hay) return false
  if (needle.includes(' ')) return hay.includes(needle)
  return hay.split(' ').some((token) => token === needle || (needle.length >= 4 && token.startsWith(needle)))
}

export function getMood(id: string): Mood | undefined {
  return moods.find((mood) => mood.id === id)
}

export function moodGroup(kind: AudioKind): MoodGroup {
  return kind === 'sermon' || kind === 'teaching' ? 'messages' : 'songs'
}

function messageText(item: AudioItem): { transcript: string; summary: string; scripture: string } {
  const message = getMessage(item.id)
  if (!message) return { transcript: '', summary: '', scripture: '' }
  return {
    transcript: message.transcript.map((line) => line.text).join('\n'),
    summary: [message.summary, ...message.chapters.map((chapter) => chapter.title)].join('\n'),
    scripture: message.scripture.map((note) => note.reference).join(' '),
  }
}

function passesFilters(item: AudioItem, filters: SearchFilters, now: Date): boolean {
  if (filters.kind !== 'all' && item.kind !== filters.kind) return false
  if (filters.creator.startsWith('artist:') && item.artistId !== filters.creator.slice(7)) return false
  if (filters.creator.startsWith('church:') && item.churchId !== filters.creator.slice(7)) return false

  if (filters.period !== 'any') {
    const published = new Date(`${item.publishedOn}T00:00:00`)
    const ageMs = now.getTime() - published.getTime()
    const yearMs = 1000 * 60 * 60 * 24 * 365
    if (filters.period === 'year' && ageMs > yearMs) return false
    if (filters.period === 'older' && ageMs <= yearMs) return false
  }
  return true
}

function scoreItem(item: AudioItem, query: string): SearchHit | null {
  const artist = getArtist(item.artistId)?.name ?? ''
  const church = item.churchId ? getChurch(item.churchId)?.name ?? '' : ''
  const candidates: Array<{ match: SearchMatch; score: number; snippet: string | null }> = []

  const add = (match: SearchMatch, text: string | null, score: number, snippet: string | null = null) => {
    if (!text) return
    if (normalizeText(text).includes(query)) candidates.push({ match, score, snippet })
  }

  add('title', item.title, 100)
  add('artist', artist, 70)
  add('speaker', item.speaker, 70)
  add('church', church, 55)
  add('topic', item.topics.join(' '), 60)
  const message = messageText(item)
  add('scripture', [item.scripture.join(' '), message.scripture].filter(Boolean).join(' '), 60)
  if (item.lyrics && normalizeText(item.lyrics).includes(query)) {
    candidates.push({ match: 'lyrics', score: 80, snippet: lyricSnippet(item.lyrics, query) })
  }
  if (message.transcript && normalizeText(message.transcript).includes(query)) {
    candidates.push({ match: 'transcript', score: 75, snippet: lyricSnippet(message.transcript, query) })
  }
  if (message.summary && normalizeText(message.summary).includes(query)) {
    candidates.push({ match: 'summary', score: 45, snippet: lyricSnippet(message.summary, query) })
  }
  add('description', item.description, 30)

  const best = candidates.sort((a, b) => b.score - a.score)[0]
  if (!best) return null
  return { item, match: best.match, snippet: best.snippet, score: best.score }
}

export function searchCatalogue(filters: SearchFilters, now = new Date()): SearchHit[] {
  const query = normalizeText(filters.query)
  const pool = getTracks().filter((item) => passesFilters(item, filters, now))
  if (!query) {
    return pool
      .slice()
      .sort((a, b) => b.publishedOn.localeCompare(a.publishedOn))
      .map((item) => ({ item, match: 'title' as const, snippet: null, score: 0 }))
  }
  if (query.length < 2) return []
  return pool
    .map((item) => scoreItem(item, query))
    .filter((hit): hit is SearchHit => hit !== null)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
}

function moodHit(item: AudioItem, mood: Mood): SearchHit | null {
  const topic = mood.topics.find((entry) => item.topics.includes(entry))
  if (topic) return { item, match: 'topic', snippet: `Topic: ${topic}`, score: 80 }

  const message = messageText(item)
  const fields: Array<{ match: SearchMatch; text: string; score: number }> = [
    { match: 'transcript', text: message.transcript, score: 70 },
    { match: 'lyrics', text: item.lyrics ?? '', score: 65 },
    { match: 'summary', text: message.summary, score: 50 },
    { match: 'description', text: item.description, score: 30 },
  ]
  for (const field of fields) {
    const phrase = mood.phrases.find((entry) => containsPhrase(field.text, entry))
    if (!phrase) continue
    const snippet = lyricSnippet(field.text, normalizeText(phrase))
    return { item, match: field.match, snippet, score: field.score }
  }
  return null
}

export function searchByMood(moodId: string, filters: Omit<SearchFilters, 'query'>, now = new Date()): SearchHit[] {
  const mood = getMood(moodId)
  if (!mood) return []
  const moodVector = meaningIndex.moods[moodId as keyof typeof meaningIndex.moods]
  const pool = getTracks().filter((item) => passesFilters(item, { ...filters, query: '' }, now))
  if (!moodVector) {
    return pool
      .map((item) => moodHit(item, mood))
      .filter((hit): hit is SearchHit => hit !== null)
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
  }
  const ranked = pool.flatMap((item) => {
    const vector = meaningIndex.tracks[item.id as keyof typeof meaningIndex.tracks]
    if (!vector) {
      const word = moodHit(item, mood)
      return word ? [{ hit: word, similarity: word.score / 100 }] : []
    }
    return [{
      hit: {
        item,
        match: 'meaning' as const,
        snippet: meaningSnippet(item),
        score: 0,
      },
      similarity: meaningSimilarity(moodVector, vector),
    }]
  })
  const top = ranked.reduce((best, entry) => Math.max(best, entry.similarity), 0)
  const floor = Math.max(MEANING_FLOOR, top - MEANING_GAP)
  return ranked
    .filter((entry) => entry.similarity >= floor)
    .map((entry) => ({ ...entry.hit, score: Math.round(entry.similarity * 100) }))
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
}

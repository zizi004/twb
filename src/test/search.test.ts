import { describe, expect, it } from 'vitest'
import { moodGroup, searchByMood, searchCatalogue } from '@/services/search'

const base = { kind: 'all' as const, creator: '', period: 'any' as const }

describe('searchCatalogue', () => {
  it('matches a title without caring about case', () => {
    const hits = searchCatalogue({ ...base, query: 'QUIET harbor' })
    expect(hits[0]?.item.id).toBe('quiet-harbor')
    expect(hits[0]?.match).toBe('title')
  })

  it('matches a lyric fragment and ignores punctuation', () => {
    const hits = searchCatalogue({ ...base, query: 'Hold me still!' })
    expect(hits.some((hit) => hit.item.id === 'quiet-harbor' && hit.match === 'lyrics')).toBe(true)
    expect(hits.find((hit) => hit.item.id === 'quiet-harbor')?.snippet).toMatch(/hold me still/i)
  })

  it('returns no invented match when nothing fits', () => {
    expect(searchCatalogue({ ...base, query: 'zzzzqqq' })).toEqual([])
  })

  it('filters hymns', () => {
    const hits = searchCatalogue({ ...base, query: '', kind: 'hymn' })
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every((hit) => hit.item.kind === 'hymn')).toBe(true)
  })

  it('matches a line from a sermon transcript', () => {
    const hits = searchCatalogue({ ...base, query: 'pretend you are fine' })
    expect(hits[0]?.item.id).toBe('a-word-for-weary-hearts')
    expect(hits[0]?.match).toBe('transcript')
  })

  it('ranks a feeling with the meaning model', () => {
    const hits = searchByMood('anxious', base)
    const songs = hits.filter((hit) => moodGroup(hit.item.kind) === 'songs')
    const messages = hits.filter((hit) => moodGroup(hit.item.kind) === 'messages')
    expect(songs.some((hit) => hit.item.id === 'courage-for-the-next-step')).toBe(true)
    expect(messages.some((hit) => hit.item.id === 'a-word-for-weary-hearts')).toBe(true)
    expect(hits.every((hit) => hit.match === 'meaning')).toBe(true)
    expect(searchByMood('weary', base)[0]?.item.id).toBe('a-word-for-weary-hearts')
    expect(searchByMood('guidance', base).map((hit) => hit.item.id)).toEqual(['lamp-for-the-path'])
    expect(searchByMood('not-a-feeling', base)).toEqual([])
  })

  it('filters by church', () => {
    const hits = searchCatalogue({ ...base, query: '', creator: 'church:harbor-light' })
    expect(hits.every((hit) => hit.item.churchId === 'harbor-light')).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { searchCatalogue } from '@/services/search'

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

  it('filters by church', () => {
    const hits = searchCatalogue({ ...base, query: '', creator: 'church:harbor-light' })
    expect(hits.every((hit) => hit.item.churchId === 'harbor-light')).toBe(true)
  })
})

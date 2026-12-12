import { describe, expect, it } from 'vitest'
import { adImageError, adIsDue, safeAdLink, seesAds } from '@/services/admin-rules'

describe('ads and plans', () => {
  it('shows ads to free listeners and guests, and hides them from premium accounts and admins', () => {
    expect(seesAds('free', 'listener')).toBe(true)
    expect(seesAds(null, null)).toBe(true)
    expect(seesAds('free', 'creator')).toBe(true)
    expect(seesAds('premium', 'listener')).toBe(false)
    expect(seesAds('premium', 'church')).toBe(false)
    expect(seesAds('free', 'admin')).toBe(false)
  })

  it('brings an ad back on every third page after it is closed', () => {
    expect(adIsDue(1, 0)).toBe(true)
    expect(adIsDue(2, 1)).toBe(false)
    expect(adIsDue(3, 1)).toBe(false)
    expect(adIsDue(4, 1)).toBe(true)
    expect(adIsDue(4, 4)).toBe(false)
  })

  it('keeps only https links on an ad', () => {
    expect(safeAdLink('https://twbsound.netlify.app/discover')).toBe('https://twbsound.netlify.app/discover')
    expect(safeAdLink('http://example.com')).toBeNull()
    expect(safeAdLink('javascript:alert(1)')).toBeNull()
    expect(safeAdLink('')).toBeNull()
  })

  it('rejects an image that is too large', () => {
    const huge = new File([new Uint8Array(1_048_577)], 'poster.jpg', { type: 'image/jpeg' })
    expect(adImageError(huge)).toMatch(/1 MB/)
    const fine = new File([new Uint8Array(20)], 'poster.png', { type: 'image/png' })
    expect(adImageError(fine)).toBeNull()
  })
})

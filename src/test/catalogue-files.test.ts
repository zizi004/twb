import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { artists, tracks } from '@/data/catalogue'

describe('sample media', () => {
  it('has an audio file for every catalogue track', () => {
    for (const track of tracks) {
      expect(existsSync(`public${track.audioSrc}`), track.id).toBe(true)
    }
  })

  it('has a cover photograph for every catalogue track', () => {
    for (const track of tracks) {
      expect(existsSync(`public/covers/${track.id}.jpg`), track.id).toBe(true)
    }
    expect(existsSync('public/covers/held-in-the-quiet.jpg')).toBe(true)
  })

  it('has a portrait for every catalogue artist', () => {
    for (const artist of artists) {
      expect(existsSync(`public/artists/${artist.id}.jpg`), artist.id).toBe(true)
    }
  })

  it('has the PWA icons and offline page', () => {
    expect(existsSync('public/icons/icon-192.png')).toBe(true)
    expect(existsSync('public/icons/icon-512.png')).toBe(true)
    expect(existsSync('public/icons/icon-maskable-512.png')).toBe(true)
    expect(existsSync('public/offline.html')).toBe(true)
  })
})

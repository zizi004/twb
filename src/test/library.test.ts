import { describe, expect, it } from 'vitest'
import { accountLibraryIsEmpty, chooseAccountLibrary } from '@/services/library-sync'
import { recommendForListener } from '@/services/recommendations'
import { addTrackToPlaylist, createPlaylist, getLibrary, rememberListen, toggleFavorite } from '@/services/library-store'
import { rankedTracks } from '@/services/charts'

describe('library and recommendations', () => {
  it('does not add the same track to a playlist twice', () => {
    const playlistId = createPlaylist('Sunday', 'A short list')
    addTrackToPlaylist(playlistId, 'quiet-harbor')
    addTrackToPlaylist(playlistId, 'quiet-harbor')
    expect(getLibrary().playlists[0]?.trackIds).toEqual(['quiet-harbor'])
  })

  it('explains a starter recommendation before any listening', () => {
    const [first] = recommendForListener(getLibrary())
    expect(first?.reason).toBe('A good place to start.')
  })

  it('explains a recommendation from a saved track', () => {
    toggleFavorite('quiet-harbor')
    const match = recommendForListener(getLibrary()).find((item) => item.reason.includes('Because you saved'))
    expect(match?.reason).toContain('peace')
  })

  it('explains a recommendation after listening', () => {
    rememberListen('quiet-harbor', 2)
    const match = recommendForListener(getLibrary()).find((item) => item.reason.includes('Because you listened'))
    expect(match?.item.artistId).toBe('amara-cole')
    expect(match?.item.id).not.toBe('quiet-harbor')
  })

  it('copies a device library only onto an empty account', () => {
    const device = {
      favoriteIds: ['quiet-harbor'],
      artistFollows: ['amara-cole'],
      churchFollows: [],
      history: [],
      playlists: [],
      recentSearches: ['peace'],
    }
    const empty = {
      favoriteIds: [],
      artistFollows: [],
      churchFollows: [],
      history: [],
      playlists: [],
      recentSearches: [],
    }
    const copied = chooseAccountLibrary(device, empty)
    expect(accountLibraryIsEmpty(empty)).toBe(true)
    expect(copied.keptDevice).toBe(false)
    expect(copied.library.favoriteIds).toEqual(['quiet-harbor'])

    const account = {
      ...empty,
      favoriteIds: ['morning-mercy'],
      recentSearches: [],
    }
    const kept = chooseAccountLibrary(device, account)
    expect(kept.keptDevice).toBe(true)
    expect(kept.library.favoriteIds).toEqual(['morning-mercy'])
    expect(kept.library.recentSearches).toEqual(['peace'])
  })

  it('ranks songs from the play counts it is given', () => {
    const weekly = rankedTracks(['song', 'worship'], { 'quiet-harbor': 2, 'we-bring-our-thanks': 1 })[0]
    const monthly = rankedTracks(['song', 'worship'], { 'quiet-harbor': 1, 'we-bring-our-thanks': 4 })[0]
    expect(weekly?.item.id).toBe('quiet-harbor')
    expect(monthly?.item.id).toBe('we-bring-our-thanks')
  })
})

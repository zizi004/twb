import { artists, churches, tracks } from '@/data/catalogue'
import type { Artist, AudioItem, AudioKind, Church } from '@/types/catalogue'

export function getArtists(): Artist[] {
  return artists
}

export function getChurches(): Church[] {
  return churches
}

export function getTracks(): AudioItem[] {
  return tracks
}

export function getArtist(id: string): Artist | undefined {
  return artists.find((artist) => artist.id === id)
}

export function getChurch(id: string): Church | undefined {
  return churches.find((church) => church.id === id)
}

export function getTrack(id: string): AudioItem | undefined {
  return tracks.find((track) => track.id === id)
}

export function tracksForArtist(artistId: string): AudioItem[] {
  return tracks.filter((track) => track.artistId === artistId)
}

export function tracksForChurch(churchId: string): AudioItem[] {
  return tracks.filter((track) => track.churchId === churchId)
}

export function tracksByKind(kinds: AudioKind[]): AudioItem[] {
  return tracks.filter((track) => kinds.includes(track.kind))
}

export function artistName(artistId: string): string {
  return getArtist(artistId)?.name ?? 'Unknown artist'
}

export function churchName(churchId: string | null): string | null {
  if (!churchId) return null
  return getChurch(churchId)?.name ?? null
}

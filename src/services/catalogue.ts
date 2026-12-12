import { artists as localArtists, churches as localChurches, tracks as localTracks } from '@/data/catalogue'
import type { Artist, AudioItem, AudioKind, Church } from '@/types/catalogue'

type CatalogueSnapshot = {
  artists: Artist[]
  churches: Church[]
  tracks: AudioItem[]
}

let snapshot: CatalogueSnapshot = {
  artists: localArtists,
  churches: localChurches,
  tracks: localTracks,
}
let version = 0
const listeners = new Set<() => void>()

export function getCatalogueVersion(): number {
  return version
}

export function subscribeCatalogue(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function replaceCatalogue(next: CatalogueSnapshot) {
  snapshot = next
  version += 1
  listeners.forEach((listener) => listener())
}

export function getArtists(): Artist[] {
  return snapshot.artists
}

export function getChurches(): Church[] {
  return snapshot.churches
}

export function getTracks(): AudioItem[] {
  return snapshot.tracks
}

export function getArtist(id: string): Artist | undefined {
  return snapshot.artists.find((artist) => artist.id === id)
}

export function getChurch(id: string): Church | undefined {
  return snapshot.churches.find((church) => church.id === id)
}

export function getTrack(id: string): AudioItem | undefined {
  return snapshot.tracks.find((track) => track.id === id)
}

export function tracksForArtist(artistId: string): AudioItem[] {
  return snapshot.tracks.filter((track) => track.artistId === artistId)
}

export function tracksForChurch(churchId: string): AudioItem[] {
  return snapshot.tracks.filter((track) => track.churchId === churchId)
}

export function tracksByKind(kinds: AudioKind[]): AudioItem[] {
  return snapshot.tracks.filter((track) => kinds.includes(track.kind))
}

export function artistName(artistId: string): string {
  return getArtist(artistId)?.name ?? 'Unknown artist'
}

export function churchName(churchId: string | null): string | null {
  if (!churchId) return null
  return getChurch(churchId)?.name ?? null
}

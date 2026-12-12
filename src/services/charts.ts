import type { ChartPeriod } from '@/data/charts'
import { getArtists, getTracks } from '@/services/catalogue'
import type { Artist, AudioItem, AudioKind } from '@/types/catalogue'

export type RankedTrack = {
  item: AudioItem
  plays: number
}

export function rankedTracks(kinds: AudioKind[], counts: Record<string, number>, limit = 4): RankedTrack[] {
  return getTracks()
    .filter((item) => kinds.includes(item.kind) && (counts[item.id] ?? 0) > 0)
    .map((item) => ({ item, plays: counts[item.id] ?? 0 }))
    .sort((a, b) => b.plays - a.plays || a.item.title.localeCompare(b.item.title))
    .slice(0, limit)
}

export function rankedArtists(counts: Record<string, number>): Array<{ artist: Artist; plays: number }> {
  return getArtists()
    .map((artist) => ({
      artist,
      plays: getTracks()
        .filter((track) => track.artistId === artist.id)
        .reduce((total, track) => total + (counts[track.id] ?? 0), 0),
    }))
    .filter((entry) => entry.plays > 0)
    .sort((a, b) => b.plays - a.plays || a.artist.name.localeCompare(b.artist.name))
}

export function newestTracks(limit = 4): AudioItem[] {
  return getTracks()
    .slice()
    .sort((a, b) => b.publishedOn.localeCompare(a.publishedOn))
    .slice(0, limit)
}

export type { ChartPeriod }

import { sampleListenCounts, type ChartPeriod } from '@/data/charts'
import { getArtists, getTracks } from '@/services/catalogue'
import type { Artist, AudioItem, AudioKind } from '@/types/catalogue'

export type RankedTrack = {
  item: AudioItem
  sampleListens: number
}

export function sampleListensFor(period: ChartPeriod, trackId: string): number {
  return sampleListenCounts[period][trackId as keyof (typeof sampleListenCounts)['weekly']] ?? 0
}

export function rankedTracks(period: ChartPeriod, kinds: AudioKind[], limit = 4): RankedTrack[] {
  return getTracks()
    .filter((item) => kinds.includes(item.kind))
    .map((item) => ({ item, sampleListens: sampleListensFor(period, item.id) }))
    .sort((a, b) => b.sampleListens - a.sampleListens || a.item.title.localeCompare(b.item.title))
    .slice(0, limit)
}

export function rankedArtists(period: ChartPeriod): Array<{ artist: Artist; sampleListens: number }> {
  return getArtists()
    .map((artist) => ({
      artist,
      sampleListens: getTracks()
        .filter((track) => track.artistId === artist.id)
        .reduce((total, track) => total + sampleListensFor(period, track.id), 0),
    }))
    .filter((entry) => entry.sampleListens > 0)
    .sort((a, b) => b.sampleListens - a.sampleListens || a.artist.name.localeCompare(b.artist.name))
}

export function newestTracks(limit = 4): AudioItem[] {
  return getTracks()
    .slice()
    .sort((a, b) => b.publishedOn.localeCompare(a.publishedOn))
    .slice(0, limit)
}

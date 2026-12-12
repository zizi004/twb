import type { Artist, AudioItem, AudioKind, Church } from '@/types/catalogue'
import { getSupabase } from '@/lib/supabase'
import { replaceCatalogue } from '@/services/catalogue'

const kinds = new Set<AudioKind>(['song', 'hymn', 'sermon', 'teaching', 'worship'])

export type AudioRow = {
  id: string
  kind: string
  title: string
  description: string
  artist_id: string
  church_id: string | null
  speaker: string | null
  language: string
  topics: string[] | null
  scripture: string[] | null
  duration_seconds: number
  audio_path: string
  published_on: string
  lyrics: string | null
}

export function mapAudioRow(row: AudioRow): AudioItem | null {
  if (!kinds.has(row.kind as AudioKind)) return null
  return {
    id: row.id,
    kind: row.kind as AudioKind,
    title: row.title,
    description: row.description,
    artistId: row.artist_id,
    churchId: row.church_id,
    speaker: row.speaker,
    language: row.language,
    topics: row.topics ?? [],
    scripture: row.scripture ?? [],
    durationSeconds: row.duration_seconds,
    audioSrc: row.audio_path,
    publishedOn: row.published_on.slice(0, 10),
    lyrics: row.lyrics,
  }
}

/** Loads published rows when an account service is configured. Otherwise the local catalogue stays in place. */
export async function loadRemoteCatalogue(): Promise<void> {
  const client = getSupabase()
  if (!client) return
  const [artistResult, churchResult, audioResult] = await Promise.all([
    client.from('artists').select('id, name, biography, genres, language'),
    client.from('churches').select('id, name, description, location'),
    client.from('audio_items').select('id, kind, title, description, artist_id, church_id, speaker, language, topics, scripture, duration_seconds, audio_path, published_on, lyrics').eq('status', 'published'),
  ])
  if (artistResult.error || churchResult.error || audioResult.error) return
  const tracks = (audioResult.data ?? []).flatMap((row) => {
    const item = mapAudioRow(row as AudioRow)
    return item ? [item] : []
  })
  if (tracks.length === 0) return
  const artists = (artistResult.data ?? []) as Artist[]
  const churches = (churchResult.data ?? []) as Church[]
  replaceCatalogue({ artists, churches, tracks })
}

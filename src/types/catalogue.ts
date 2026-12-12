export type AudioKind = 'song' | 'hymn' | 'sermon' | 'teaching' | 'worship'

export type Artist = {
  id: string
  name: string
  biography: string
  genres: string[]
  language: string
}

export type Church = {
  id: string
  name: string
  description: string
  location: string
}

export type ScripturePlacement = 'in-message' | 'further-reading'

export type MessageChapter = {
  title: string
  startSeconds: number
}

export type TranscriptLine = {
  startSeconds: number
  endSeconds: number
  text: string
}

/** A published sermon or teaching: summary, chapters, and the spoken text. */
export type MessageRecord = {
  audioId: string
  summary: string
  reviewStatus: 'approved' | 'in-review'
  chapters: MessageChapter[]
  transcript: TranscriptLine[]
  scripture: Array<{ reference: string; placement: ScripturePlacement }>
}

/** A catalogue item. Sermons and songs share this shape. */
export type AudioItem = {
  id: string
  kind: AudioKind
  title: string
  description: string
  artistId: string
  churchId: string | null
  speaker: string | null
  language: string
  topics: string[]
  scripture: string[]
  durationSeconds: number
  audioSrc: string
  publishedOn: string
  lyrics: string | null
}

export type Playlist = {
  id: string
  name: string
  description: string
  trackIds: string[]
  createdAt: string
}

export type HistoryEntry = {
  trackId: string
  positionSeconds: number
  updatedAt: string
}

export type LibraryState = {
  favoriteIds: string[]
  artistFollows: string[]
  churchFollows: string[]
  history: HistoryEntry[]
  playlists: Playlist[]
  recentSearches: string[]
}

import type { HistoryEntry, LibraryState, Playlist } from '@/types/catalogue'

const DEVICE_KEY = 'twb-sound.library.v1'

/**
 * The device library is what you see while signed out.
 * After sign-in, the visible library is the account library.
 * Recent searches stay on the device either way.
 */
let mode: 'device' | 'account' = 'device'
let accountUserId: string | null = null
let onAccountEdit: ((userId: string) => void) | null = null

export function watchAccountLibrary(listener: ((userId: string) => void) | null) {
  onAccountEdit = listener
}
function emptyState(): LibraryState {
  return {
    favoriteIds: [],
    artistFollows: [],
    churchFollows: [],
    history: [],
    playlists: [],
    recentSearches: [],
  }
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function accountKey(userId: string): string {
  return `twb-sound.library.account.v1.${userId}`
}

function readKey(key: string): LibraryState {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as Partial<LibraryState>
    const history: HistoryEntry[] = Array.isArray(parsed.history)
      ? parsed.history.flatMap((entry) => {
          if (!entry || typeof entry !== 'object') return []
          const record = entry as Partial<HistoryEntry>
          if (typeof record.trackId !== 'string') return []
          return [{
            trackId: record.trackId,
            positionSeconds: typeof record.positionSeconds === 'number' ? record.positionSeconds : 0,
            updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : new Date().toISOString(),
          }]
        })
      : []
    const playlists: Playlist[] = Array.isArray(parsed.playlists)
      ? parsed.playlists.flatMap((entry) => {
          if (!entry || typeof entry !== 'object') return []
          const record = entry as Partial<Playlist>
          if (typeof record.id !== 'string' || typeof record.name !== 'string') return []
          return [{
            id: record.id,
            name: record.name,
            description: typeof record.description === 'string' ? record.description : '',
            trackIds: asStringArray(record.trackIds),
            createdAt: typeof record.createdAt === 'string' ? record.createdAt : new Date().toISOString(),
          }]
        })
      : []
    return {
      favoriteIds: asStringArray(parsed.favoriteIds),
      artistFollows: asStringArray(parsed.artistFollows),
      churchFollows: asStringArray(parsed.churchFollows),
      history,
      playlists,
      recentSearches: asStringArray(parsed.recentSearches).slice(0, 5),
    }
  } catch {
    return emptyState()
  }
}

function loadState(): LibraryState {
  return readKey(DEVICE_KEY)
}

let state = loadState()
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function writeKey(key: string, value: LibraryState) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The tab can keep using memory when storage is blocked.
  }
}

function persist() {
  if (mode === 'account' && accountUserId) {
    writeKey(accountKey(accountUserId), state)
    const device = readKey(DEVICE_KEY)
    writeKey(DEVICE_KEY, { ...device, recentSearches: state.recentSearches })
    return
  }
  writeKey(DEVICE_KEY, state)
}

function update(recipe: (current: LibraryState) => LibraryState) {
  state = recipe(state)
  persist()
  emit()
  if (mode === 'account' && accountUserId) onAccountEdit?.(accountUserId)
}

export function showDeviceLibrary() {
  mode = 'device'
  accountUserId = null
  state = loadState()
  emit()
}

export function showAccountLibrary(next: LibraryState, userId: string) {
  mode = 'account'
  accountUserId = userId
  state = next
  persist()
  emit()
}

export function deviceLibrary(): LibraryState {
  return mode === 'device' ? state : readKey(DEVICE_KEY)
}

export function subscribeLibrary(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getLibrary(): LibraryState {
  return state
}

export function toggleFavorite(trackId: string): boolean {
  let saved = false
  update((current) => {
    saved = !current.favoriteIds.includes(trackId)
    return {
      ...current,
      favoriteIds: saved
        ? [trackId, ...current.favoriteIds]
        : current.favoriteIds.filter((id) => id !== trackId),
    }
  })
  return saved
}

export function toggleArtistFollow(artistId: string): boolean {
  let following = false
  update((current) => {
    following = !current.artistFollows.includes(artistId)
    return {
      ...current,
      artistFollows: following
        ? [artistId, ...current.artistFollows]
        : current.artistFollows.filter((id) => id !== artistId),
    }
  })
  return following
}

export function toggleChurchFollow(churchId: string): boolean {
  let following = false
  update((current) => {
    following = !current.churchFollows.includes(churchId)
    return {
      ...current,
      churchFollows: following
        ? [churchId, ...current.churchFollows]
        : current.churchFollows.filter((id) => id !== churchId),
    }
  })
  return following
}

export function rememberListen(trackId: string, positionSeconds = 0) {
  update((current) => {
    const next: HistoryEntry = {
      trackId,
      positionSeconds,
      updatedAt: new Date().toISOString(),
    }
    return {
      ...current,
      history: [next, ...current.history.filter((entry) => entry.trackId !== trackId)].slice(0, 30),
    }
  })
}

export function rememberPosition(trackId: string, positionSeconds: number) {
  update((current) => ({
    ...current,
    history: current.history.map((entry) => (
      entry.trackId === trackId
        ? { ...entry, positionSeconds, updatedAt: new Date().toISOString() }
        : entry
    )),
  }))
}

export function getTrackPosition(trackId: string): number {
  return state.history.find((entry) => entry.trackId === trackId)?.positionSeconds ?? 0
}

export function rememberSearch(query: string) {
  const trimmed = query.trim().slice(0, 80)
  if (trimmed.length < 2) return
  update((current) => ({
    ...current,
    recentSearches: [trimmed, ...current.recentSearches.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 5),
  }))
}

export function createPlaylist(name: string, description: string): string {
  const id = crypto.randomUUID()
  update((current) => ({
    ...current,
    playlists: [{
      id,
      name,
      description,
      trackIds: [],
      createdAt: new Date().toISOString(),
    }, ...current.playlists],
  }))
  return id
}

export function renamePlaylist(playlistId: string, name: string, description: string) {
  update((current) => ({
    ...current,
    playlists: current.playlists.map((playlist) => (
      playlist.id === playlistId ? { ...playlist, name, description } : playlist
    )),
  }))
}

export function deletePlaylist(playlistId: string) {
  update((current) => ({
    ...current,
    playlists: current.playlists.filter((playlist) => playlist.id !== playlistId),
  }))
}

export function addTrackToPlaylist(playlistId: string, trackId: string) {
  update((current) => ({
    ...current,
    playlists: current.playlists.map((playlist) => {
      if (playlist.id !== playlistId || playlist.trackIds.includes(trackId)) return playlist
      return { ...playlist, trackIds: [...playlist.trackIds, trackId] }
    }),
  }))
}

export function removeTrackFromPlaylist(playlistId: string, trackId: string) {
  update((current) => ({
    ...current,
    playlists: current.playlists.map((playlist) => (
      playlist.id === playlistId
        ? { ...playlist, trackIds: playlist.trackIds.filter((id) => id !== trackId) }
        : playlist
    )),
  }))
}

export function movePlaylistTrack(playlistId: string, trackId: string, direction: -1 | 1) {
  update((current) => ({
    ...current,
    playlists: current.playlists.map((playlist) => {
      if (playlist.id !== playlistId) return playlist
      const index = playlist.trackIds.indexOf(trackId)
      const target = index + direction
      if (index < 0 || target < 0 || target >= playlist.trackIds.length) return playlist
      const trackIds = playlist.trackIds.slice()
      const currentId = trackIds[index]
      const swapId = trackIds[target]
      if (!currentId || !swapId) return playlist
      trackIds[index] = swapId
      trackIds[target] = currentId
      return { ...playlist, trackIds }
    }),
  }))
}

export function resetLibraryForTests() {
  mode = 'device'
  accountUserId = null
  state = emptyState()
  persist()
  emit()
}

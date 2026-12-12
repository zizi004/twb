import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabase } from '@/lib/supabase'
import { getAuth, subscribeAuth } from '@/services/auth-store'
import { getTrack } from '@/services/catalogue'
import {
  deviceLibrary,
  getLibrary,
  showAccountLibrary,
  showDeviceLibrary,
  watchAccountLibrary,
} from '@/services/library-store'
import type { HistoryEntry, LibraryState, Playlist } from '@/types/catalogue'

export type LibrarySyncStatus = 'device' | 'account' | 'account-kept-device' | 'offline'

type SyncState = { status: LibrarySyncStatus }

let syncState: SyncState = { status: 'device' }
const listeners = new Set<() => void>()
let pushTimer = 0
let pushing = false
let dirty = false
let keptDevice = false
let activeUserId: string | null = null

function emit() {
  listeners.forEach((listener) => listener())
}

function setSync(status: LibrarySyncStatus) {
  syncState = { status }
  emit()
}

export function getLibrarySync(): SyncState {
  return syncState
}

export function subscribeLibrarySync(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function accountLibraryIsEmpty(library: LibraryState): boolean {
  return library.favoriteIds.length === 0
    && library.artistFollows.length === 0
    && library.churchFollows.length === 0
    && library.playlists.length === 0
    && library.history.length === 0
}

/** An empty account receives this device's library. An account that already has saves stays as it is. */
export function chooseAccountLibrary(device: LibraryState, account: LibraryState): {
  library: LibraryState
  keptDevice: boolean
} {
  if (accountLibraryIsEmpty(account)) {
    return { library: { ...device }, keptDevice: false }
  }
  const deviceHasLibrary = !accountLibraryIsEmpty(device)
  return {
    library: { ...account, recentSearches: device.recentSearches },
    keptDevice: deviceHasLibrary,
  }
}

function knownTrack(id: string): boolean {
  return Boolean(getTrack(id))
}

function asNumber(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) && number >= 0 ? number : 0
}

async function pullAccountLibrary(client: SupabaseClient, userId: string): Promise<LibraryState | null> {
  const [favorites, follows, playlists, items, history] = await Promise.all([
    client.from('favorites').select('audio_id, created_at').eq('user_id', userId),
    client.from('follows').select('target_type, target_id').eq('user_id', userId),
    client.from('playlists').select('id, name, description, created_at').eq('user_id', userId),
    client.from('playlist_items').select('playlist_id, audio_id, position'),
    client.from('listening_history').select('audio_id, position_seconds, updated_at').eq('user_id', userId),
  ])
  if (favorites.error || follows.error || playlists.error || items.error || history.error) return null

  const favoriteIds = (favorites.data ?? [])
    .filter((row) => typeof row.audio_id === 'string' && knownTrack(row.audio_id))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .map((row) => row.audio_id)

  const artistFollows: string[] = []
  const churchFollows: string[] = []
  for (const row of follows.data ?? []) {
    if (typeof row.target_id !== 'string') continue
    if (row.target_type === 'artist') artistFollows.push(row.target_id)
    if (row.target_type === 'church') churchFollows.push(row.target_id)
  }

  const tracksByPlaylist = new Map<string, Array<{ audioId: string; position: number }>>()
  for (const row of items.data ?? []) {
    if (typeof row.playlist_id !== 'string' || typeof row.audio_id !== 'string' || !knownTrack(row.audio_id)) continue
    const list = tracksByPlaylist.get(row.playlist_id) ?? []
    list.push({ audioId: row.audio_id, position: asNumber(row.position) })
    tracksByPlaylist.set(row.playlist_id, list)
  }

  const playlistRows: Playlist[] = (playlists.data ?? []).flatMap((row) => {
    if (typeof row.id !== 'string' || typeof row.name !== 'string') return []
    const tracks = (tracksByPlaylist.get(row.id) ?? []).sort((a, b) => a.position - b.position)
    return [{
      id: row.id,
      name: row.name,
      description: typeof row.description === 'string' ? row.description : '',
      trackIds: tracks.map((track) => track.audioId),
      createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    }]
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const historyRows: HistoryEntry[] = (history.data ?? []).flatMap((row) => {
    if (typeof row.audio_id !== 'string' || !knownTrack(row.audio_id)) return []
    return [{
      trackId: row.audio_id,
      positionSeconds: asNumber(row.position_seconds),
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
    }]
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 30)

  return {
    favoriteIds,
    artistFollows,
    churchFollows,
    history: historyRows,
    playlists: playlistRows,
    recentSearches: [],
  }
}

async function replaceRows(
  client: SupabaseClient,
  table: 'favorites' | 'follows' | 'listening_history',
  userId: string,
  rows: Record<string, string | number>[],
): Promise<boolean> {
  const removed = await client.from(table).delete().eq('user_id', userId)
  if (removed.error) return false
  if (rows.length === 0) return true
  const inserted = await client.from(table).insert(rows)
  return !inserted.error
}

async function pushAccountLibrary(client: SupabaseClient, userId: string, library: LibraryState): Promise<boolean> {
  const favoritesOk = await replaceRows(client, 'favorites', userId, library.favoriteIds.filter(knownTrack).map((audioId) => ({
    user_id: userId,
    audio_id: audioId,
  })))
  const followsOk = await replaceRows(client, 'follows', userId, [
    ...library.artistFollows.map((targetId) => ({ user_id: userId, target_type: 'artist', target_id: targetId })),
    ...library.churchFollows.map((targetId) => ({ user_id: userId, target_type: 'church', target_id: targetId })),
  ])
  const historyOk = await replaceRows(client, 'listening_history', userId, library.history.filter((entry) => knownTrack(entry.trackId)).map((entry) => ({
    user_id: userId,
    audio_id: entry.trackId,
    position_seconds: entry.positionSeconds,
    updated_at: entry.updatedAt,
  })))

  const playlistIds = library.playlists.map((playlist) => playlist.id)
  const existing = await client.from('playlists').select('id').eq('user_id', userId)
  if (existing.error) return false
  const stale = (existing.data ?? [])
    .map((row) => row.id)
    .filter((id): id is string => typeof id === 'string' && !playlistIds.includes(id))
  if (stale.length > 0) {
    const removed = await client.from('playlists').delete().eq('user_id', userId).in('id', stale)
    if (removed.error) return false
  }
  if (library.playlists.length > 0) {
    const saved = await client.from('playlists').upsert(library.playlists.map((playlist) => ({
      id: playlist.id,
      user_id: userId,
      name: playlist.name.slice(0, 80),
      description: playlist.description.slice(0, 200),
      created_at: playlist.createdAt,
    })))
    if (saved.error) return false
  }
  for (const playlist of library.playlists) {
    const cleared = await client.from('playlist_items').delete().eq('playlist_id', playlist.id)
    if (cleared.error) return false
    const rows = playlist.trackIds.filter(knownTrack).map((audioId, position) => ({
      playlist_id: playlist.id,
      audio_id: audioId,
      position,
    }))
    if (rows.length === 0) continue
    const inserted = await client.from('playlist_items').insert(rows)
    if (inserted.error) return false
  }
  return favoritesOk && followsOk && historyOk
}

function schedulePush(userId: string) {
  activeUserId = userId
  dirty = true
  window.clearTimeout(pushTimer)
  pushTimer = window.setTimeout(() => {
    void flushPush()
  }, 400)
}

async function flushPush() {
  if (pushing || !activeUserId) return
  const client = getSupabase()
  const userId = activeUserId
  if (!client) {
    setSync('offline')
    return
  }
  pushing = true
  dirty = false
  const ok = await pushAccountLibrary(client, userId, getLibrary())
  pushing = false
  if (activeUserId !== userId) return
  setSync(ok ? (keptDevice ? 'account-kept-device' : 'account') : 'offline')
  if (dirty && activeUserId) schedulePush(activeUserId)
}

async function openAccountLibrary(userId: string, stillCurrent: () => boolean) {
  const client = getSupabase()
  if (!client) {
    setSync('offline')
    return
  }
  const account = await pullAccountLibrary(client, userId)
  if (!stillCurrent()) return
  if (!account) {
    setSync('offline')
    return
  }
  const chosen = chooseAccountLibrary(deviceLibrary(), account)
  keptDevice = chosen.keptDevice
  showAccountLibrary(chosen.library, userId)
  setSync(chosen.keptDevice ? 'account-kept-device' : 'account')
  if (accountLibraryIsEmpty(account) && !accountLibraryIsEmpty(chosen.library)) schedulePush(userId)
}

export function startLibrarySync(): () => void {
  let ticket = 0
  watchAccountLibrary((userId) => {
    if (getAuth().status === 'signed-in' && getAuth().userId === userId) schedulePush(userId)
  })
  const current = getAuth()
  if (current.status === 'signed-in' && current.userId) {
    const userId = current.userId
    void openAccountLibrary(userId, () => activeUserId === userId || getAuth().userId === userId)
  }
  const stop = subscribeAuth(() => {
    const auth = getAuth()
    const nextId = auth.status === 'signed-in' ? auth.userId : null
    const current = ++ticket
    if (!nextId) {
      activeUserId = null
      keptDevice = false
      window.clearTimeout(pushTimer)
      showDeviceLibrary()
      setSync('device')
      return
    }
    void openAccountLibrary(nextId, () => current === ticket)
  })
  return () => {
    ticket += 1
    watchAccountLibrary(null)
    stop()
  }
}

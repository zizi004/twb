import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { useAuth } from '@/hooks/use-auth'
import { useLibrary, useLibrarySync } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { getArtist, getChurch, getTrack } from '@/services/catalogue'
import { formatStoredSize, getDownloads, removeDownload, storedDownloadBytes, subscribeDownloads } from '@/services/downloads'
import { PlaylistForm } from '@/features/library/playlist-form'

export function LibraryPage() {
  usePageTitle('Library')
  const library = useLibrary()
  const auth = useAuth()
  const sync = useLibrarySync()
  const libraryNote = auth.status !== 'signed-in' || sync.status === 'device'
    ? 'Saved on this device.'
    : sync.status === 'offline'
      ? 'Saved on this device. The account did not update.'
      : sync.status === 'account-kept-device'
        ? 'Saved with your account. Earlier saves on this device stay here after you sign out.'
        : 'Saved with your account.'
  const downloads = useSyncExternalStore(subscribeDownloads, getDownloads, getDownloads)
  const stored = storedDownloadBytes()
  const [creating, setCreating] = useState(false)
  const saved = library.favoriteIds.map((id) => getTrack(id)).filter((item) => item !== undefined)
  const history = library.history.map((entry) => getTrack(entry.trackId)).filter((item) => item !== undefined)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Library</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Saved audio, playlists, follows, and listening history. {libraryNote}
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Saved</h2>
        {saved.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="Nothing saved yet" body="Save a hymn or sermon and it will be listed here." />
          </div>
        ) : (
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {saved.map((item) => <TrackRow key={item.id} item={item} queue={saved} />)}
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Playlists</h2>
          <Button variant="secondary" size="sm" onClick={() => setCreating((open) => !open)}>
            {creating ? 'Close form' : 'New playlist'}
          </Button>
        </div>
        {creating ? (
          <div className="mt-3 rounded-2xl border border-line bg-surface p-4">
            <PlaylistForm onCreated={() => setCreating(false)} />
          </div>
        ) : null}
        {library.playlists.length === 0 ? (
          <p className="mt-3 text-sm text-muted">You have not created a playlist.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {library.playlists.map((playlist) => (
              <li key={playlist.id} className="px-4 py-3">
                <Link to={`/library/${playlist.id}`} className="font-semibold hover:text-brass">{playlist.name}</Link>
                <p className="text-sm text-muted">{playlist.trackIds.length} {playlist.trackIds.length === 1 ? 'track' : 'tracks'}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Recently played</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Play something and it will show up here.</p>
        ) : (
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {history.map((item) => <TrackRow key={item.id} item={item} queue={history} />)}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Following</h2>
        {library.artistFollows.length === 0 && library.churchFollows.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Follow an artist or church from their page.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {library.artistFollows.map((id) => {
              const artist = getArtist(id)
              return artist ? <li key={id}><Link className="font-semibold text-brass" to={`/artists/${id}`}>{artist.name}</Link></li> : null
            })}
            {library.churchFollows.map((id) => {
              const church = getChurch(id)
              return church ? <li key={id}><Link className="font-semibold text-brass" to={`/churches/${id}`}>{church.name}</Link></li> : null
            })}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Downloads</h2>
        <p className="mt-2 text-sm text-muted">
          Chosen audio stays on this device and can play while you are offline.
          {downloads.length > 0 && stored.bytes > 0
            ? ` ${stored.complete ? formatStoredSize(stored.bytes) : `At least ${formatStoredSize(stored.bytes)}`} is kept here.`
            : ''}
        </p>
        {downloads.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="No downloads" body="Open a track and choose Download." />
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {downloads.map((record) => {
              const item = getTrack(record.trackId)
              return (
                <li key={record.trackId} className="flex items-center gap-3 px-2">
                  <div className="min-w-0 flex-1">
                    {item ? <TrackRow item={item} queue={downloads.flatMap((entry) => {
                      const track = getTrack(entry.trackId)
                      return track ? [track] : []
                    })} /> : <p className="px-2 py-3 font-semibold">{record.title}</p>}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => void removeDownload(record.trackId)}>Remove</Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

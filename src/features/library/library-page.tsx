import { useState } from 'react'
import { Link } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { useLibrary } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { getArtist, getChurch, getTrack } from '@/services/catalogue'
import { PlaylistForm } from '@/features/library/playlist-form'

export function LibraryPage() {
  usePageTitle('Library')
  const library = useLibrary()
  const [creating, setCreating] = useState(false)
  const saved = library.favoriteIds.map((id) => getTrack(id)).filter((item) => item !== undefined)
  const history = library.history.map((entry) => getTrack(entry.trackId)).filter((item) => item !== undefined)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Library</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Saved audio, playlists, follows, and history stay in this browser. They are not synced to an account yet.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Saved</h2>
        {saved.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="Nothing saved yet" body="Save a hymn or sermon and it will be listed here on this device." />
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
          <p className="mt-3 text-sm text-muted">You have not created a playlist on this device.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {library.playlists.map((playlist) => (
              <li key={playlist.id} className="px-4 py-3">
                <Link to={`/library/${playlist.id}`} className="font-semibold hover:text-plum">{playlist.name}</Link>
                <p className="text-sm text-muted">{playlist.trackIds.length} {playlist.trackIds.length === 1 ? 'track' : 'tracks'}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Recently played</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Play something and it will be remembered on this device.</p>
        ) : (
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {history.map((item) => <TrackRow key={item.id} item={item} queue={history} />)}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Following</h2>
        {library.artistFollows.length === 0 && library.churchFollows.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Follow an artist or church from their page. The follow stays on this device.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {library.artistFollows.map((id) => {
              const artist = getArtist(id)
              return artist ? <li key={id}><Link className="font-semibold text-plum" to={`/artists/${id}`}>{artist.name}</Link></li> : null
            })}
            {library.churchFollows.map((id) => {
              const church = getChurch(id)
              return church ? <li key={id}><Link className="font-semibold text-plum" to={`/churches/${id}`}>{church.name}</Link></li> : null
            })}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Downloads</h2>
        <div className="mt-3">
          <EmptyState
            title="No offline audio yet"
            body="Downloads are not available in this version. Streaming plays while you are online. Choosing audio for offline listening comes later, and it will be an explicit action."
          />
        </div>
      </section>
    </div>
  )
}

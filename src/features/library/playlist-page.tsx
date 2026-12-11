import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { useLibrary } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { getTrack } from '@/services/catalogue'
import { deletePlaylist, movePlaylistTrack, removeTrackFromPlaylist } from '@/services/library-store'
import { playTrack } from '@/services/player-store'

export function PlaylistPage() {
  const { playlistId = '' } = useParams()
  const navigate = useNavigate()
  const library = useLibrary()
  const playlist = library.playlists.find((item) => item.id === playlistId)
  const [confirming, setConfirming] = useState(false)
  usePageTitle(playlist?.name ?? 'Playlist')

  if (!playlist) {
    return <EmptyState title="Playlist not found" body="That playlist is not on this device." action={<Link to="/library" className="font-semibold text-plum">Back to Library</Link>} />
  }

  const tracks = playlist.trackIds.map((id) => getTrack(id)).filter((item) => item !== undefined)

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-semibold text-plum"><Link to="/library">Library</Link></p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">{playlist.name}</h1>
      {playlist.description ? <p className="mt-2 text-sm leading-6 text-muted">{playlist.description}</p> : null}
      <p className="mt-2 text-sm text-muted">Private to this browser.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          disabled={tracks.length === 0}
          onClick={() => {
            const first = tracks[0]
            if (first) playTrack(first, tracks)
          }}
        >
          Play playlist
        </Button>
        <Button variant="danger" onClick={() => setConfirming(true)}>Delete playlist</Button>
      </div>
      {tracks.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="This playlist is empty" body="Open a track and add it here. Removing a track from a playlist does not delete it from the catalogue." />
        </div>
      ) : (
        <ol className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {tracks.map((item, index) => (
            <li key={item.id}>
              <TrackRow item={item} queue={tracks} />
              <div className="flex gap-2 px-3 pb-3">
                <Button size="sm" variant="ghost" disabled={index === 0} onClick={() => movePlaylistTrack(playlist.id, item.id, -1)}>Move up</Button>
                <Button size="sm" variant="ghost" disabled={index === tracks.length - 1} onClick={() => movePlaylistTrack(playlist.id, item.id, 1)}>Move down</Button>
                <Button size="sm" variant="ghost" onClick={() => removeTrackFromPlaylist(playlist.id, item.id)}>Remove</Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <Dialog open={confirming} title="Delete this playlist?" onClose={() => setConfirming(false)}>
        <p className="text-sm leading-6 text-muted">The audio stays in the catalogue. This only removes the playlist from this device.</p>
        <div className="mt-4 flex gap-2">
          <Button variant="danger" onClick={() => { deletePlaylist(playlist.id); navigate('/library') }}>Delete</Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Keep playlist</Button>
        </div>
      </Dialog>
    </div>
  )
}

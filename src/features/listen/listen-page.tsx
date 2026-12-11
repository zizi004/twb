import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { CoverArt } from '@/components/content/cover-art'
import { PlayButton } from '@/components/content/play-button'
import { SaveButton } from '@/components/content/save-button'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { PlaylistForm } from '@/features/library/playlist-form'
import { useLibrary } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { formatDate, kindLabel } from '@/lib/utils'
import { artistName, churchName, getTrack, tracksByKind } from '@/services/catalogue'
import { addTrackToPlaylist } from '@/services/library-store'

export function ListenPage() {
  const { trackId = '' } = useParams()
  const item = getTrack(trackId)
  const library = useLibrary()
  const [adding, setAdding] = useState(false)
  usePageTitle(item?.title ?? 'Not found')

  if (!item) {
    return (
      <EmptyState
        title="That audio is not in the catalogue"
        body="The link may be out of date. Browse the sample catalogue instead."
        action={<Link to="/discover" className="font-semibold text-plum">Discover audio</Link>}
      />
    )
  }

  const related = tracksByKind([item.kind]).filter((track) => track.id !== item.id).slice(0, 3)
  const church = churchName(item.churchId)

  return (
    <article className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row">
        <CoverArt seed={item.id} className="aspect-square w-full rounded-2xl sm:w-48" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <Badge tone="plum">{kindLabel(item.kind)}</Badge>
            <Badge tone="sample">Original sample audio</Badge>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">{item.title}</h1>
          <p className="mt-2 text-sm text-muted">
            <Link className="font-semibold text-plum" to={`/artists/${item.artistId}`}>{artistName(item.artistId)}</Link>
            {item.speaker ? ` · ${item.speaker}` : ''}
            {church && item.churchId ? <> · <Link className="font-semibold text-plum" to={`/churches/${item.churchId}`}>{church}</Link></> : null}
          </p>
          <p className="mt-3 text-sm leading-6">{item.description}</p>
          <p className="mt-2 text-sm text-muted">{item.language} · {formatDate(item.publishedOn)} · {item.durationSeconds} second sample</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <PlayButton item={item} queue={[item, ...related]} />
            <SaveButton trackId={item.id} title={item.title} />
            <Button variant="secondary" onClick={() => setAdding(true)}>Add to playlist</Button>
          </div>
        </div>
      </div>

      {item.topics.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Topics</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {item.topics.map((topic) => (
              <Link key={topic} to={`/search?q=${encodeURIComponent(topic)}`} className="rounded-full bg-lavender px-3 py-1.5 text-sm font-semibold text-plum">{topic}</Link>
            ))}
          </div>
        </section>
      ) : null}

      {item.scripture.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Scripture references</h2>
          <p className="mt-1 text-sm text-muted">References only. The verse text is not stored here.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {item.scripture.map((reference) => <li key={reference}><Badge>{reference}</Badge></li>)}
          </ul>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Lyrics</h2>
        {item.lyrics ? (
          <>
            <p className="mt-1 text-sm text-muted">Original sample lyrics written for this demo.</p>
            <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-line bg-surface p-4 font-sans text-sm leading-7">{item.lyrics}</pre>
          </>
        ) : (
          <p className="mt-2 text-sm leading-6 text-muted">
            This {kindLabel(item.kind).toLowerCase()} does not include lyrics. A transcript, chapters, and review tools will be added with the sermon workspace. Nothing on this page is an AI-generated transcript.
          </p>
        )}
      </section>

      {related.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">More like this</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {related.map((track) => (
              <li key={track.id}><Link className="font-semibold text-plum" to={`/listen/${track.id}`}>{track.title}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}

      <Dialog open={adding} title="Add to a playlist" onClose={() => setAdding(false)}>
        {library.playlists.length === 0 ? (
          <p className="text-sm text-muted">Create a playlist on this device, then the track is added.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {library.playlists.map((playlist) => {
              const already = playlist.trackIds.includes(item.id)
              return (
                <li key={playlist.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold">{playlist.name}</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={already}
                    onClick={() => addTrackToPlaylist(playlist.id, item.id)}
                  >
                    {already ? 'Added' : 'Add'}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="mt-4 border-t border-line pt-4">
          <PlaylistForm submitLabel="Create and continue" onCreated={(playlistId) => addTrackToPlaylist(playlistId, item.id)} />
        </div>
      </Dialog>
    </article>
  )
}

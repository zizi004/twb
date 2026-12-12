import { Link, useParams } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { useSyncExternalStore } from 'react'
import { useLibrary } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { initials } from '@/lib/utils'
import { getArtist, tracksForArtist } from '@/services/catalogue'
import { sampleListensFor } from '@/services/charts'
import { getListenCountVersion, recordedTotal, subscribeListenCounts } from '@/services/listen-counts'
import { toggleArtistFollow } from '@/services/library-store'

export function ArtistPage() {
  const { artistId = '' } = useParams()
  const artist = getArtist(artistId)
  const library = useLibrary()
  usePageTitle(artist?.name ?? 'Artist')
  useSyncExternalStore(subscribeListenCounts, getListenCountVersion, getListenCountVersion)

  if (!artist) {
    return <EmptyState title="Artist not found" body="That artist is not on TWB Sound." action={<Link to="/discover" className="font-semibold text-brass">Discover</Link>} />
  }

  const tracks = tracksForArtist(artist.id)
  const recorded = recordedTotal(tracks.map((track) => track.id))
  const stored = tracks.reduce((total, track) => total + sampleListensFor('monthly', track.id), 0)
  const following = library.artistFollows.includes(artist.id)

  return (
    <article className="mx-auto max-w-3xl">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="flex size-20 items-center justify-center rounded-full bg-soft text-lg font-semibold text-brass">{initials(artist.name)}</span>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{artist.name}</h1>
          <p className="text-sm text-muted">{artist.genres.join(' · ')} · {artist.language}</p>
        </div>
      </div>
      <p className="mt-4 text-sm leading-6">{artist.biography}</p>
      <p className="mt-3 text-sm text-muted">
        {recorded > 0
          ? `${recorded.toLocaleString('en')} play starts recorded in the app`
          : `${stored.toLocaleString('en')} stored listens this month`}
      </p>
      <Button className="mt-4" variant={following ? 'secondary' : 'primary'} aria-pressed={following} onClick={() => toggleArtistFollow(artist.id)}>
        {following ? 'Following' : 'Follow'}
      </Button>
      <section className="mt-8">
        <h2 className="text-lg font-semibold">Audio</h2>
        <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {tracks.map((item) => <TrackRow key={item.id} item={item} queue={tracks} />)}
        </div>
      </section>
    </article>
  )
}

import { Link, useParams } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { useLibrary } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { getChurch, tracksForChurch } from '@/services/catalogue'
import { toggleChurchFollow } from '@/services/library-store'

export function ChurchPage() {
  const { churchId = '' } = useParams()
  const church = getChurch(churchId)
  const library = useLibrary()
  usePageTitle(church?.name ?? 'Church')

  if (!church) {
    return <EmptyState title="Church not found" body="That church is not in the sample catalogue." action={<Link to="/discover" className="font-semibold text-plum">Discover</Link>} />
  }

  const tracks = tracksForChurch(church.id)
  const following = library.churchFollows.includes(church.id)

  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">{church.name}</h1>
      <p className="mt-2 text-sm text-muted">{church.location}</p>
      <p className="mt-4 text-sm leading-6">{church.description}</p>
      <Button className="mt-4" variant={following ? 'secondary' : 'primary'} aria-pressed={following} onClick={() => toggleChurchFollow(church.id)}>
        {following ? 'Following on this device' : 'Follow'}
      </Button>
      <section className="mt-8">
        <h2 className="text-lg font-semibold">Approved sample library</h2>
        {tracks.length === 0 ? (
          <p className="mt-3 text-sm text-muted">This church has no sample audio yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {tracks.map((item) => <TrackRow key={item.id} item={item} queue={tracks} />)}
          </div>
        )}
      </section>
    </article>
  )
}

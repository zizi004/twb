import { Link, useNavigate } from 'react-router'
import { ShelfCard } from '@/components/content/shelf-card'
import { Shelf } from '@/components/content/shelf'
import { TrackRow } from '@/components/content/track-row'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useLibrary } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { formatTime, initials } from '@/lib/utils'
import { getArtists, getChurches, getTrack, getTracks, tracksByKind } from '@/services/catalogue'
import { recommendForListener } from '@/services/recommendations'
import { playTrack } from '@/services/player-store'

export function HomePage() {
  usePageTitle('Home')
  const navigate = useNavigate()
  const library = useLibrary()
  const recommendations = recommendForListener(library)
  const continueEntry = library.history[0]
  const continueTrack = continueEntry ? getTrack(continueEntry.trackId) : undefined
  const hymns = tracksByKind(['hymn'])
  const worship = tracksByKind(['worship', 'song'])
  const messages = tracksByKind(['sermon', 'teaching'])
  const newest = getTracks().slice().sort((a, b) => b.publishedOn.localeCompare(a.publishedOn)).slice(0, 6)

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-sm font-semibold text-brass">Good to see you</p>
      <h1 className="mt-1 max-w-xl text-3xl font-semibold tracking-tight">Find the sound.</h1>
      <p className="mt-2 max-w-xl text-base leading-7 text-muted">
        Hear the message. Grow in faith. Search a title, a lyric, or how you are feeling.
      </p>
      <form
        className="mt-5"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const query = String(data.get('q') ?? '').trim()
          navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search')
        }}
      >
        <label htmlFor="home-search" className="text-sm font-medium">Search</label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id="home-search"
            name="q"
            type="search"
            placeholder="Try Quiet Harbor, or “hold me still”"
            className="min-h-12 w-full rounded-full border border-line bg-surface px-4 text-base"
          />
          <button type="submit" className="min-h-12 rounded-full bg-brass px-5 text-sm font-semibold text-on-brass hover:bg-brass-hover">
            Search
          </button>
        </div>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {[
          ['weary', 'Weary'],
          ['anxious', 'Anxious'],
          ['peace', 'Need peace'],
          ['waiting', 'Waiting'],
        ].map(([id, label]) => (
          <Link key={id} to={`/search?mood=${id}`} className="rounded-full bg-soft px-3 py-2 text-sm font-semibold text-brass">
            {label}
          </Link>
        ))}
        <Link to="/identify" className="rounded-full bg-soft px-3 py-2 text-sm font-semibold text-brass">
          Hum a melody
        </Link>
      </div>

      <Card className="mt-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        {continueTrack ? (
          <>
            <div className="min-w-0 flex-1">
              <Badge tone="brass">Continue listening</Badge>
              <h2 className="mt-2 text-xl font-semibold">{continueTrack.title}</h2>
              <p className="mt-1 text-sm text-muted">
                {continueEntry && continueEntry.positionSeconds >= 1
                  ? `Pick up at ${formatTime(continueEntry.positionSeconds)}.`
                  : 'You started this recently.'}
              </p>
            </div>
            <button
              type="button"
              className="min-h-11 rounded-full bg-brass px-5 text-sm font-semibold text-on-brass"
              onClick={() => playTrack(continueTrack, [continueTrack])}
            >
              Resume
            </button>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <Badge tone="brass">Featured</Badge>
              <h2 className="mt-2 text-xl font-semibold">Quiet Harbor</h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                A worship song for when you need a quieter place to pray.
              </p>
            </div>
            <button
              type="button"
              className="min-h-11 rounded-full bg-brass px-5 text-sm font-semibold text-on-brass"
              onClick={() => {
                const track = getTrack('quiet-harbor')
                if (track) playTrack(track, worship)
              }}
            >
              Play Quiet Harbor
            </button>
          </>
        )}
      </Card>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Recommended for you</h2>
        <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {recommendations.map((recommendation) => (
            <TrackRow
              key={recommendation.item.id}
              item={recommendation.item}
              queue={recommendations.map((entry) => entry.item)}
              detail={recommendation.reason}
            />
          ))}
        </div>
      </section>

      <Shelf title="Hymns" href="/search?kind=hymn">
        {hymns.map((item) => <ShelfCard key={item.id} item={item} queue={hymns} />)}
      </Shelf>
      <Shelf title="Worship songs" href="/search?kind=worship">
        {worship.map((item) => <ShelfCard key={item.id} item={item} queue={worship} />)}
      </Shelf>
      <Shelf title="Sermons and teachings" href="/discover#messages">
        {messages.map((item) => <ShelfCard key={item.id} item={item} queue={messages} />)}
      </Shelf>
      <Shelf title="New releases" href="/charts">
        {newest.map((item) => <ShelfCard key={item.id} item={item} queue={newest} />)}
      </Shelf>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Artists</h2>
        <div className="mt-3 flex gap-4 overflow-x-auto pb-2">
          {getArtists().map((artist) => (
            <Link key={artist.id} to={`/artists/${artist.id}`} className="flex w-28 shrink-0 flex-col items-center gap-2 text-center">
              <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-soft text-sm font-semibold text-brass">
                {initials(artist.name)}
              </span>
              <span className="text-sm font-semibold">{artist.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Churches</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {getChurches().map((church) => (
            <Link key={church.id} to={`/churches/${church.id}`} className="rounded-2xl border border-line bg-surface p-4">
              <h3 className="font-semibold">{church.name}</h3>
              <p className="mt-1 text-sm text-muted">{church.location}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Your playlists</h2>
        {library.playlists.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-muted">
            Playlists you create show up here.
            {' '}<Link to="/library" className="font-semibold text-brass">Open Library</Link>
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {library.playlists.map((playlist) => (
              <li key={playlist.id}>
                <Link to={`/library/${playlist.id}`} className="font-semibold text-brass">{playlist.name}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

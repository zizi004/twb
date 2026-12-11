import { Link } from 'react-router'
import { ShelfCard } from '@/components/content/shelf-card'
import { topics } from '@/data/catalogue'
import { usePageTitle } from '@/hooks/use-page-title'
import { tracksByKind } from '@/services/catalogue'

const groups = [
  { id: 'hymns', title: 'Hymns', kinds: ['hymn'] as const },
  { id: 'worship', title: 'Worship and songs', kinds: ['worship', 'song'] as const },
  { id: 'messages', title: 'Sermons and teachings', kinds: ['sermon', 'teaching'] as const },
]

export function DiscoverPage() {
  usePageTitle('Discover')

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-semibold tracking-tight">Discover</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Browse the sample catalogue by kind or topic. Every recording, lyric, artist, and church on this page was created for the demo.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {topics.map((topic) => (
          <Link key={topic} to={`/search?q=${encodeURIComponent(topic)}`} className="rounded-full bg-lavender px-3 py-2 text-sm font-semibold text-plum">
            {topic}
          </Link>
        ))}
      </div>
      {groups.map((group) => {
        const items = tracksByKind([...group.kinds])
        return (
          <section key={group.id} id={group.id} className="mt-8">
            <h2 className="text-lg font-semibold">{group.title}</h2>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {items.map((item) => <ShelfCard key={item.id} item={item} queue={items} />)}
            </div>
          </section>
        )
      })}
    </div>
  )
}

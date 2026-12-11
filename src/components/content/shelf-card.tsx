import { Link } from 'react-router'
import { CoverArt } from '@/components/content/cover-art'
import { PlayButton } from '@/components/content/play-button'
import { artistName } from '@/services/catalogue'
import type { AudioItem } from '@/types/catalogue'

export function ShelfCard({ item, queue }: { item: AudioItem; queue: AudioItem[] }) {
  return (
    <article className="w-40 shrink-0">
      <div className="relative">
        <Link to={`/listen/${item.id}`} className="block overflow-hidden rounded-2xl">
          <CoverArt seed={item.id} className="aspect-square w-full" />
          <span className="sr-only">{item.title}</span>
        </Link>
        <PlayButton item={item} queue={queue} className="absolute bottom-2 right-2" />
      </div>
      <h3 className="mt-2 line-clamp-2 text-sm font-semibold">
        <Link to={`/listen/${item.id}`}>{item.title}</Link>
      </h3>
      <p className="truncate text-xs text-muted">{artistName(item.artistId)}</p>
    </article>
  )
}

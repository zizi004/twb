import { Link } from 'react-router'
import { CoverArt } from '@/components/content/cover-art'
import { PlayButton } from '@/components/content/play-button'
import { SaveButton } from '@/components/content/save-button'
import { Badge } from '@/components/ui/badge'
import { artistName } from '@/services/catalogue'
import type { AudioItem } from '@/types/catalogue'
import { kindLabel } from '@/lib/utils'

export function TrackRow({
  item,
  queue,
  detail,
  meta,
}: {
  item: AudioItem
  queue?: AudioItem[]
  detail?: string | null
  meta?: string
}) {
  return (
    <article className="flex items-center gap-3 px-3 py-3">
      <CoverArt seed={item.id} className="size-14 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <Badge tone="brass">{kindLabel(item.kind)}</Badge>
          {meta ? <span className="text-xs text-muted">{meta}</span> : null}
        </div>
        <h3 className="truncate font-semibold">
          <Link to={`/listen/${item.id}`} className="hover:text-brass">{item.title}</Link>
        </h3>
        <p className="truncate text-sm text-muted">{artistName(item.artistId)}</p>
        {detail ? <p className="mt-1 text-sm text-brass">{detail}</p> : null}
      </div>
      <SaveButton trackId={item.id} title={item.title} />
      <PlayButton item={item} queue={queue} />
    </article>
  )
}

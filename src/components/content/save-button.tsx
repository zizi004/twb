import { Heart } from 'lucide-react'
import { useLibrary } from '@/hooks/use-library'
import { cn } from '@/lib/utils'
import { toggleFavorite } from '@/services/library-store'

export function SaveButton({ trackId, title }: { trackId: string; title: string }) {
  const library = useLibrary()
  const saved = library.favoriteIds.includes(trackId)

  return (
    <button
      type="button"
      className={cn(
        'inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface',
        saved ? 'text-brass' : 'text-muted',
      )}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`}
      onClick={() => toggleFavorite(trackId)}
    >
      <Heart aria-hidden="true" className="size-4" fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

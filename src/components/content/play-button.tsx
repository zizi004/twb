import { Pause, Play } from 'lucide-react'
import { usePlayerTransport } from '@/hooks/use-player'
import { cn } from '@/lib/utils'
import { playTrack, togglePlayback } from '@/services/player-store'
import type { AudioItem } from '@/types/catalogue'

export function PlayButton({
  item,
  queue,
  className,
}: {
  item: AudioItem
  queue?: AudioItem[]
  className?: string
}) {
  const transport = usePlayerTransport()
  const active = transport.queue[transport.index]?.id === item.id
  const playing = active && transport.isPlaying

  return (
    <button
      type="button"
      className={cn(
        'inline-flex size-11 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-hover',
        className,
      )}
      aria-label={playing ? `Pause ${item.title}` : `Play ${item.title}`}
      onClick={() => {
        if (playing) togglePlayback()
        else playTrack(item, queue)
      }}
    >
      {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
    </button>
  )
}

import { Badge } from '@/components/ui/badge'
import { usePlayerClock, usePlayerTransport } from '@/hooks/use-player'
import { cn, formatTime } from '@/lib/utils'
import { activeChapterIndex } from '@/services/messages'
import { playFrom } from '@/services/player-store'
import type { AudioItem, MessageRecord } from '@/types/catalogue'

export function MessagePanel({ item, message, queue }: { item: AudioItem; message: MessageRecord; queue: AudioItem[] }) {
  const transport = usePlayerTransport()
  const clock = usePlayerClock()
  const playingThis = transport.queue[transport.index]?.id === item.id
  const active = playingThis ? activeChapterIndex(message.chapters, clock.currentTime) : -1

  return (
    <div className="mt-8 flex flex-col gap-8">
      <section>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">Summary</h2>
          <Badge tone="brass">{message.reviewStatus === 'approved' ? 'Approved' : 'In review'}</Badge>
        </div>
        <p className="mt-2 text-sm leading-6">{message.summary}</p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Chapters</h2>
        <ol className="mt-3 overflow-hidden rounded-2xl border border-line bg-surface">
          {message.chapters.map((chapter, index) => (
            <li key={chapter.title} className="border-b border-line last:border-b-0">
              <button
                type="button"
                className={cn(
                  'flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm',
                  active === index ? 'bg-soft text-brass' : 'hover:bg-canvas',
                )}
                aria-current={active === index ? 'true' : undefined}
                onClick={() => playFrom(item, chapter.startSeconds, queue)}
              >
                <span className="w-10 font-semibold">{formatTime(chapter.startSeconds)}</span>
                <span className="font-semibold">{chapter.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Transcript</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {message.transcript.map((line) => (
            <li key={line.startSeconds}>
              <button
                type="button"
                className="text-left"
                onClick={() => playFrom(item, line.startSeconds, queue)}
              >
                <span className="text-xs font-semibold text-brass">{formatTime(line.startSeconds)}</span>
                <p className="mt-1 text-sm leading-6">{line.text}</p>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Scripture</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {message.scripture.map((note) => (
            <li key={note.reference} className="flex flex-wrap items-center gap-2">
              <Badge>{note.reference}</Badge>
              <span className="text-sm text-muted">{note.placement === 'in-message' ? 'In this message' : 'For further reading'}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

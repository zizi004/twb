import { Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react'
import { Link } from 'react-router'
import { CoverArt } from '@/components/content/cover-art'
import { usePlayerClock, usePlayerTransport } from '@/hooks/use-player'
import { artistName } from '@/services/catalogue'
import {
  cyclePlaybackRate,
  cycleRepeat,
  playNext,
  playPrevious,
  seekTo,
  setVolume,
  togglePlayback,
  toggleShuffle,
} from '@/services/player-store'
import { formatTime } from '@/lib/utils'

export function PlayerBar() {
  const transport = usePlayerTransport()
  const clock = usePlayerClock()
  const track = transport.queue[transport.index]
  if (!track) return null

  const repeatLabel = transport.repeat === 'off'
    ? 'Repeat is off'
    : transport.repeat === 'all'
      ? 'Repeat all'
      : 'Repeat this track'

  return (
    <section aria-label="Player" className="border-t border-line bg-surface">
      <label htmlFor="player-seek" className="sr-only">Seek through {track.title}</label>
      <input
        id="player-seek"
        className="h-1 w-full accent-brass"
        type="range"
        min={0}
        max={clock.duration || track.durationSeconds}
        step={0.1}
        value={Math.min(clock.currentTime, clock.duration || track.durationSeconds)}
        aria-valuetext={`${formatTime(clock.currentTime)} of ${formatTime(clock.duration || track.durationSeconds)}`}
        onChange={(event) => seekTo(Number(event.target.value))}
      />
      <div className="flex items-center gap-3 px-3 py-2">
        <CoverArt seed={track.id} className="size-12 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            <Link to={`/listen/${track.id}`}>{track.title}</Link>
          </p>
          <p className="truncate text-xs text-muted">{artistName(track.artistId)} · {formatTime(clock.currentTime)} / {formatTime(clock.duration || track.durationSeconds)}</p>
          {transport.error ? <p role="alert" className="text-xs text-danger">{transport.error}</p> : null}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className="hidden size-10 items-center justify-center rounded-full text-ink md:inline-flex" aria-label="Previous track" onClick={playPrevious}>
            <SkipBack aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-full bg-brass text-on-brass"
            aria-label={transport.isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
            onClick={togglePlayback}
          >
            {transport.isPlaying ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
          </button>
          <button type="button" className="inline-flex size-10 items-center justify-center rounded-full text-ink" aria-label="Next track" onClick={playNext}>
            <SkipForward aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 px-3 pb-2">
        <button type="button" className="min-h-9 rounded-full px-3 text-sm font-semibold text-brass" onClick={cyclePlaybackRate}>
          Speed {transport.playbackRate}×
        </button>
        <button
          type="button"
          className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-ink"
          aria-pressed={transport.shuffle}
          onClick={toggleShuffle}
        >
          <Shuffle aria-hidden="true" className="size-4" />
          {transport.shuffle ? 'Shuffle on' : 'Shuffle off'}
        </button>
        <button
          type="button"
          className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-ink"
          aria-pressed={transport.repeat !== 'off'}
          aria-label={repeatLabel}
          onClick={cycleRepeat}
        >
          {transport.repeat === 'one' ? <Repeat1 aria-hidden="true" className="size-4" /> : <Repeat aria-hidden="true" className="size-4" />}
          {repeatLabel}
        </button>
        <label className="ms-auto hidden items-center gap-2 text-xs text-muted md:flex">
          Volume
          <input
            className="accent-brass"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={transport.volume}
            aria-valuetext={`${Math.round(transport.volume * 100)} percent`}
            onChange={(event) => setVolume(Number(event.target.value))}
          />
        </label>
      </div>
    </section>
  )
}

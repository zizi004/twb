import { useState } from 'react'
import { Link } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { usePageTitle } from '@/hooks/use-page-title'
import { initials } from '@/lib/utils'
import { getChurches } from '@/services/catalogue'
import { newestTracks, rankedArtists, rankedTracks } from '@/services/charts'
import type { ChartPeriod } from '@/data/charts'

export function ChartsPage() {
  usePageTitle('Charts')
  const [period, setPeriod] = useState<ChartPeriod>('weekly')
  const songs = rankedTracks(period, ['song', 'worship'])
  const hymns = rankedTracks(period, ['hymn'])
  const messages = rankedTracks(period, ['sermon', 'teaching'])
  const artists = rankedArtists(period)
  const newest = newestTracks()

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Charts</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        These ranks use sample numbers so the screen has a shape. They are not live listener activity, editor measurements, or payout data.
      </p>
      <div className="mt-4 flex gap-2">
        <button type="button" className={periodButton(period === 'weekly')} aria-pressed={period === 'weekly'} onClick={() => setPeriod('weekly')}>This week</button>
        <button type="button" className={periodButton(period === 'monthly')} aria-pressed={period === 'monthly'} onClick={() => setPeriod('monthly')}>This month</button>
      </div>
      <p className="mt-3 text-sm text-muted">The week and the month use different sample numbers, so the order can change.</p>

      <ChartList title="Trending songs" rows={songs} />
      <ChartList title="Popular hymns" rows={hymns} />
      <ChartList title="Popular sermons and teachings" rows={messages} />

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Trending artists</h2>
        <ol className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {artists.map((entry, index) => (
            <li key={entry.artist.id} className="flex items-center gap-3 px-3 py-3">
              <span className="w-6 text-sm font-semibold text-muted">{index + 1}</span>
              <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-lavender text-xs font-semibold text-plum">{initials(entry.artist.name)}</span>
              <div className="min-w-0 flex-1">
                <Link to={`/artists/${entry.artist.id}`} className="font-semibold hover:text-plum">{entry.artist.name}</Link>
                <p className="text-xs text-muted">{entry.sampleListens.toLocaleString('en')} sample listens</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Featured churches</h2>
        <p className="mt-1 text-sm text-muted">An editor-style sample list, not a popularity rank.</p>
        <ul className="mt-3 grid gap-3">
          {getChurches().map((church) => (
            <li key={church.id}>
              <Link to={`/churches/${church.id}`} className="block rounded-2xl border border-line bg-surface p-4">
                <span className="text-xs font-semibold uppercase tracking-wide text-plum">Featured sample</span>
                <h3 className="mt-1 font-semibold">{church.name}</h3>
                <p className="text-sm text-muted">{church.location}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">New releases</h2>
        <p className="mt-1 text-sm text-muted">Ordered by the sample publication date. The week and month toggle does not change this list.</p>
        <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {newest.map((item) => <TrackRow key={item.id} item={item} queue={newest} meta="Sample release" />)}
        </div>
      </section>
    </div>
  )
}

function periodButton(active: boolean): string {
  return active
    ? 'min-h-11 rounded-full bg-plum px-4 text-sm font-semibold text-white'
    : 'min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink'
}

function ChartList({ title, rows }: { title: string; rows: ReturnType<typeof rankedTracks> }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ol className="mt-3 overflow-hidden rounded-2xl border border-line bg-surface">
        {rows.map((row, index) => (
          <li key={row.item.id} className="flex items-center gap-2 border-b border-line last:border-b-0">
            <span className="w-8 ps-3 text-sm font-semibold text-muted">{index + 1}</span>
            <div className="min-w-0 flex-1">
              <TrackRow item={row.item} queue={rows.map((entry) => entry.item)} meta={`${row.sampleListens.toLocaleString('en')} sample listens`} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

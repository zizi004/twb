import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { EmptyState } from '@/components/ui/empty-state'
import { LoadingState } from '@/components/ui/loading-state'
import { SelectField } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useLibrary } from '@/hooks/use-library'
import { usePageTitle } from '@/hooks/use-page-title'
import { getArtists, getChurches } from '@/services/catalogue'
import { rememberSearch } from '@/services/library-store'
import { matchLabel, searchCatalogue, type SearchFilters } from '@/services/search'
import type { AudioKind } from '@/types/catalogue'

const kinds: Array<{ value: AudioKind | 'all'; label: string }> = [
  { value: 'all', label: 'All types' },
  { value: 'song', label: 'Songs' },
  { value: 'hymn', label: 'Hymns' },
  { value: 'worship', label: 'Worship' },
  { value: 'sermon', label: 'Sermons' },
  { value: 'teaching', label: 'Teachings' },
]

export function SearchPage() {
  usePageTitle('Search')
  const library = useLibrary()
  const [params, setParams] = useSearchParams()
  const urlQuery = params.get('q') ?? ''
  const kind = (params.get('kind') as SearchFilters['kind'] | null) ?? 'all'
  const creator = params.get('creator') ?? ''
  const period = (params.get('period') as SearchFilters['period'] | null) ?? 'any'
  const [value, setValue] = useState(urlQuery)
  const debounced = useDebouncedValue(value, 300)
  const safeKind = kinds.some((option) => option.value === kind) ? kind : 'all'
  const safePeriod = period === 'year' || period === 'older' ? period : 'any'

  useEffect(() => {
    if (debounced === urlQuery) return
    const next = new URLSearchParams(params)
    if (debounced.trim()) next.set('q', debounced.trim())
    else next.delete('q')
    setParams(next, { replace: true })
  }, [debounced, params, setParams, urlQuery])

  useEffect(() => {
    if (debounced.trim().length >= 2) rememberSearch(debounced.trim())
  }, [debounced])

  const filters: SearchFilters = { query: debounced, kind: safeKind, creator, period: safePeriod }
  const results = useQuery({
    queryKey: ['search', filters],
    queryFn: () => searchCatalogue(filters),
    placeholderData: keepPreviousData,
  })

  const browsing = !debounced.trim() && safeKind === 'all' && !creator && safePeriod === 'any'
  const tooShort = debounced.trim().length === 1
  const pending = value.trim() !== debounced.trim()
  const hits = results.data ?? []

  function setFilter(key: string, nextValue: string) {
    const next = new URLSearchParams(params)
    if (!nextValue || nextValue === 'all' || nextValue === 'any') next.delete(key)
    else next.set(key, nextValue)
    setParams(next, { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Search</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        This searches titles, artists, churches, topics, Scripture references, and original sample lyrics. It is text matching, not AI semantic search.
      </p>
      <form className="mt-5" role="search" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="catalogue-search" className="text-sm font-medium">Search</label>
        <input
          id="catalogue-search"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Title, topic, or a few lyrics"
          className="mt-1.5 min-h-12 w-full rounded-full border border-line bg-white px-4 text-base"
        />
      </form>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <SelectField id="kind-filter" label="Content type" value={safeKind} onChange={(event) => setFilter('kind', event.target.value)}>
          {kinds.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </SelectField>
        <SelectField id="creator-filter" label="Artist or church" value={creator} onChange={(event) => setFilter('creator', event.target.value)}>
          <option value="">Anyone</option>
          <optgroup label="Artists">
            {getArtists().map((artist) => <option key={artist.id} value={`artist:${artist.id}`}>{artist.name}</option>)}
          </optgroup>
          <optgroup label="Churches">
            {getChurches().map((church) => <option key={church.id} value={`church:${church.id}`}>{church.name}</option>)}
          </optgroup>
        </SelectField>
        <SelectField id="period-filter" label="Published" value={safePeriod} onChange={(event) => setFilter('period', event.target.value)}>
          <option value="any">Any time</option>
          <option value="year">Past year</option>
          <option value="older">Older than a year</option>
        </SelectField>
      </div>

      {pending ? <div className="mt-4"><LoadingState label="Searching the sample catalogue" /></div> : null}

      {browsing ? (
        <div className="mt-6">
          <h2 className="text-base font-semibold">Recent searches</h2>
          {library.recentSearches.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Searches you make on this device will appear here.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {library.recentSearches.map((query) => (
                <button key={query} type="button" className="rounded-full border border-line bg-white px-3 py-2 text-sm font-semibold" onClick={() => setValue(query)}>
                  {query}
                </button>
              ))}
            </div>
          )}
          <h2 className="mt-6 text-base font-semibold">Try a topic</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {['peace', 'forgiveness', 'courage', 'hold me still'].map((suggestion) => (
              <button key={suggestion} type="button" className="rounded-full bg-lavender px-3 py-2 text-sm font-semibold text-plum" onClick={() => setValue(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {!browsing && results.isError ? (
        <div className="mt-6">
          <EmptyState title="Search did not finish" body="The catalogue search failed. Try the request again." action={<button type="button" className="font-semibold text-plum" onClick={() => void results.refetch()}>Retry</button>} />
        </div>
      ) : null}

      {!browsing && tooShort ? <p className="mt-6 text-sm text-muted">Type at least 2 letters.</p> : null}

      {!browsing && !tooShort && !results.isError && hits.length === 0 && !pending ? (
        <div className="mt-6">
          <EmptyState
            title="No matches"
            body={`No matches for "${debounced || 'that filter'}". Try a title, a topic such as peace, or a few words from a sample lyric.`}
            action={<button type="button" className="font-semibold text-plum" onClick={() => setValue('peace')}>Search for peace</button>}
          />
        </div>
      ) : null}

      {!browsing && hits.length > 0 ? (
        <section className="mt-6" aria-live="polite">
          <h2 className="text-sm font-semibold text-muted">{hits.length} {hits.length === 1 ? 'result' : 'results'}</h2>
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {hits.map((hit) => (
              <TrackRow
                key={hit.item.id}
                item={hit.item}
                queue={hits.map((entry) => entry.item)}
                detail={debounced.trim() ? [matchLabel(hit.match), hit.snippet].filter(Boolean).join(' · ') : null}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

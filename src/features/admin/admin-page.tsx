import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/input'
import { LoadingState } from '@/components/ui/loading-state'
import { StudioGate } from '@/features/studio/studio-gate'
import { usePageTitle } from '@/hooks/use-page-title'
import { kindLabel } from '@/lib/utils'
import { getChurches } from '@/services/catalogue'
import {
  loadAds,
  loadOverview,
  loadPeople,
  publishSong,
  setAdActive,
  setPlan,
  uploadAd,
  type AdRow,
  type Overview,
  type PersonRow,
} from '@/services/admin'
import { adImageError } from '@/services/admin-rules'
import { audioFileError } from '@/services/studio-rules'
import type { AudioKind } from '@/types/catalogue'

const kinds: AudioKind[] = ['song', 'hymn', 'worship', 'sermon', 'teaching']

const songSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title.').max(80, 'Use 80 characters or fewer.'),
  artistName: z.string().trim().min(1, 'Enter the artist or speaker name.').max(80, 'Use 80 characters or fewer.'),
  kind: z.enum(['song', 'hymn', 'sermon', 'teaching', 'worship']),
  description: z.string().trim().min(1, 'Enter a short description.').max(400, 'Use 400 characters or fewer.'),
  language: z.string().trim().min(1, 'Enter a language.').max(40, 'Use 40 characters or fewer.'),
  speaker: z.string().trim().max(80, 'Use 80 characters or fewer.'),
  topics: z.string().trim().max(200, 'Use 200 characters or fewer.'),
  scripture: z.string().trim().max(200, 'Use 200 characters or fewer.'),
  lyrics: z.string().trim().max(4000, 'Use 4000 characters or fewer.'),
  churchId: z.string().trim().max(80),
})

const adSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title.').max(80, 'Use 80 characters or fewer.'),
  body: z.string().trim().max(200, 'Use 200 characters or fewer.'),
  destination: z.string().trim().max(200, 'Use 200 characters or fewer.'),
})

export function AdminPage() {
  usePageTitle('Admin')
  return (
    <StudioGate title="Admin">
      {(account) => account.role === 'admin'
        ? <AdminDesk userId={account.userId} />
        : (
          <div className="mx-auto max-w-xl">
            <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
            <p className="mt-3 text-sm leading-6 text-muted">This page is for an admin account.</p>
            <Link to="/" className="mt-6 inline-flex font-semibold text-brass">Continue listening</Link>
          </div>
        )}
    </StudioGate>
  )
}

function AdminDesk({ userId }: { userId: string }) {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [ads, setAds] = useState<AdRow[]>([])
  const [people, setPeople] = useState<PersonRow[]>([])
  const [ready, setReady] = useState(false)

  async function refresh() {
    const [nextOverview, nextAds, nextPeople] = await Promise.all([loadOverview(), loadAds(), loadPeople()])
    setOverview(nextOverview)
    setAds(nextAds)
    setPeople(nextPeople)
    setReady(true)
  }

  useEffect(() => {
    let cancel = false
    void (async () => {
      const [nextOverview, nextAds, nextPeople] = await Promise.all([loadOverview(), loadAds(), loadPeople()])
      if (cancel) return
      setOverview(nextOverview)
      setAds(nextAds)
      setPeople(nextPeople)
      setReady(true)
    })()
    return () => {
      cancel = true
    }
  }, [])

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Publish a song, place an advertisement, and see what is on TWB Sound. Play starts are recorded by the app, one per person per day. Premium is a setting here. There is no payment page. A premium account does not see ads.
        </p>
      </div>
      {ready ? (overview ? <OverviewGrid overview={overview} /> : <p className="text-sm text-muted">The counts could not be loaded.</p>) : <LoadingState label="Loading the catalogue counts" />}
      <SongForm userId={userId} onPublished={() => void refresh()} />
      <AdForm userId={userId} ads={ads} onChanged={() => void refresh()} />
      <PeopleList people={people} onChanged={() => void refresh()} />
    </div>
  )
}

function OverviewGrid({ overview }: { overview: Overview }) {
  const cards = [
    ['Songs', overview.songs, 'Published audio'],
    ['Artists', overview.artists, 'Names on the catalogue'],
    ['Play starts', overview.streams, 'One per person per day'],
    ['Accounts', overview.listeners, 'People with a profile'],
    ['Premium', overview.premium, 'Accounts without ads'],
    ['Active ads', overview.ads, 'Shown to free accounts'],
  ] as const
  return (
    <section aria-label="Catalogue counts">
      <h2 className="text-lg font-semibold">On the app</h2>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        {cards.map(([label, value, note]) => (
          <div key={label} className="rounded-2xl border border-line bg-surface px-4 py-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value.toLocaleString('en')}</dd>
            <p className="text-xs text-muted">{note}</p>
          </div>
        ))}
      </dl>
    </section>
  )
}

function SongForm({ userId, onPublished }: { userId: string; onPublished: () => void }) {
  const churches = getChurches()
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(songSchema),
    defaultValues: {
      title: '',
      artistName: '',
      kind: 'worship' as const,
      description: '',
      language: 'English',
      speaker: '',
      topics: '',
      scripture: '',
      lyrics: '',
      churchId: '',
    },
  })

  return (
    <section>
      <h2 className="text-lg font-semibold">Upload a song</h2>
      <p className="mt-1 text-sm leading-6 text-muted">An admin upload is published straight away. The file must be 8 MB or smaller.</p>
      <form
        className="mt-4 flex flex-col gap-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setError(null)
          setMessage(null)
          const problem = audioFileError(file)
          setFileError(problem)
          if (problem || !file) return
          setPending(true)
          const result = await publishSong({ ...values, file, userId }, userId)
          setPending(false)
          if (!result.ok) {
            setError(result.message)
            return
          }
          reset()
          setFile(null)
          setMessage('Published.')
          onPublished()
        })}
      >
        <TextField id="admin-title" label="Title" maxLength={80} {...register('title')} error={errors.title?.message} />
        <TextField id="admin-artist" label="Artist or speaker" maxLength={80} {...register('artistName')} error={errors.artistName?.message} />
        <SelectField id="admin-kind" label="Kind" {...register('kind')}>
          {kinds.map((kind) => <option key={kind} value={kind}>{kindLabel(kind)}</option>)}
        </SelectField>
        <TextAreaField id="admin-description" label="Description" maxLength={400} {...register('description')} error={errors.description?.message} />
        <TextField id="admin-language" label="Language" maxLength={40} {...register('language')} error={errors.language?.message} />
        <TextField id="admin-speaker" label="Speaker, if this is a message" maxLength={80} {...register('speaker')} error={errors.speaker?.message} />
        <TextField id="admin-topics" label="Topics" maxLength={200} {...register('topics')} error={errors.topics?.message} />
        <TextField id="admin-scripture" label="Scripture references" maxLength={200} {...register('scripture')} error={errors.scripture?.message} />
        <TextAreaField id="admin-lyrics" label="Lyrics" maxLength={4000} {...register('lyrics')} error={errors.lyrics?.message} />
        <SelectField id="admin-church" label="Church" {...register('churchId')}>
          <option value="">None</option>
          {churches.map((church) => <option key={church.id} value={church.id}>{church.name}</option>)}
        </SelectField>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="admin-audio" className="text-sm font-medium">Audio file</label>
          <input
            id="admin-audio"
            type="file"
            accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg,.aac"
            className="text-sm"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null
              setFile(next)
              setFileError(audioFileError(next))
            }}
          />
          {fileError ? <p role="alert" className="text-sm text-danger">{fileError}</p> : null}
        </div>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        {message ? <p role="status" className="text-sm text-muted">{message}</p> : null}
        <Button type="submit" className="self-start" disabled={pending}>{pending ? 'Publishing…' : 'Publish song'}</Button>
      </form>
    </section>
  )
}

function AdForm({ userId, ads, onChanged }: { userId: string; ads: AdRow[]; onChanged: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(adSchema),
    defaultValues: { title: '', body: '', destination: '' },
  })

  return (
    <section>
      <h2 className="text-lg font-semibold">Advertisements</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        Free accounts see one of these every few pages. Premium accounts do not. Use a JPEG, PNG, or WebP image of 1 MB or smaller.
      </p>
      <form
        className="mt-4 flex flex-col gap-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setError(null)
          setMessage(null)
          const problem = adImageError(file)
          setFileError(problem)
          if (problem || !file) return
          setPending(true)
          const result = await uploadAd({ ...values, file, userId })
          setPending(false)
          if (!result.ok) {
            setError(result.message)
            return
          }
          reset()
          setFile(null)
          setMessage('Advertisement saved.')
          onChanged()
        })}
      >
        <TextField id="ad-title" label="Title" maxLength={80} {...register('title')} error={errors.title?.message} />
        <TextAreaField id="ad-body" label="Short line" maxLength={200} {...register('body')} error={errors.body?.message} />
        <TextField id="ad-link" label="https link, optional" maxLength={200} {...register('destination')} error={errors.destination?.message} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ad-image" className="text-sm font-medium">Image</label>
          <input
            id="ad-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="text-sm"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null
              setFile(next)
              setFileError(adImageError(next))
            }}
          />
          {fileError ? <p role="alert" className="text-sm text-danger">{fileError}</p> : null}
        </div>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        {message ? <p role="status" className="text-sm text-muted">{message}</p> : null}
        <Button type="submit" className="self-start" disabled={pending}>{pending ? 'Saving…' : 'Save advertisement'}</Button>
      </form>
      <ul className="mt-4 flex flex-col gap-3">
        {ads.length === 0 ? <li className="text-sm text-muted">No advertisements yet.</li> : null}
        {ads.map((ad) => (
          <li key={ad.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            <img src={ad.imagePath} alt="" className="size-14 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{ad.title}</p>
              <p className="text-xs text-muted">{ad.active ? 'Showing to free accounts' : 'Hidden'}</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void setAdActive(ad.id, !ad.active).then((result) => {
                if (result.ok) onChanged()
              })}
            >
              {ad.active ? 'Hide' : 'Show'}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PeopleList({ people, onChanged }: { people: PersonRow[]; onChanged: () => void }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">Plans</h2>
      <p className="mt-1 text-sm leading-6 text-muted">Free accounts see ads. Premium accounts do not.</p>
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {people.length === 0 ? <li className="px-4 py-3 text-sm text-muted">No accounts yet.</li> : null}
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{person.displayName}</p>
              <p className="text-xs text-muted">{person.role} · {person.plan === 'premium' ? 'Premium' : 'Free'}</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void setPlan(person.id, person.plan === 'premium' ? 'free' : 'premium').then((result) => {
                if (result.ok) onChanged()
              })}
            >
              {person.plan === 'premium' ? 'Make free' : 'Make premium'}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}

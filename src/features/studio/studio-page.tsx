import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { SelectField, TextAreaField, TextField } from '@/components/ui/input'
import { usePageTitle } from '@/hooks/use-page-title'
import { kindLabel } from '@/lib/utils'
import { getChurches } from '@/services/catalogue'
import type { AudioKind } from '@/types/catalogue'
import { audioFileError, canSubmitAudio } from '@/services/studio-rules'
import { claimFirstAdmin, loadMyDrafts, requestRole, submitAudio, updateDraft, type DraftRow } from '@/services/studio'
import { StudioGate } from '@/features/studio/studio-gate'

const kinds: AudioKind[] = ['song', 'hymn', 'worship', 'sermon', 'teaching']

const submissionSchema = z.object({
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

type SubmissionValues = z.infer<typeof submissionSchema>

const requestSchema = z.object({
  requestedRole: z.enum(['creator', 'church']),
  note: z.string().trim().max(200, 'Use 200 characters or fewer.'),
})

export function StudioPage() {
  usePageTitle('Studio')
  return (
    <StudioGate title="Studio">
      {(account) => <StudioBody userId={account.userId} role={account.role} />}
    </StudioGate>
  )
}

function StudioBody({ userId, role }: { userId: string; role: ReadyRole }) {
  const [revision, setRevision] = useState(0)
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Studio</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Submit audio for review. It stays off the catalogue until an admin approves it.
        The file address is public, and the file itself is limited to 8 MB.
      </p>
      <p className="mt-3 text-sm">
        <Link to="/studio/earnings" className="font-semibold text-brass">Recorded earnings</Link>
        {role === 'admin' ? <> · <Link to="/admin" className="font-semibold text-brass">Admin</Link></> : null}
        {role === 'admin' ? <> · <Link to="/studio/review" className="font-semibold text-brass">Review queue</Link></> : null}
      </p>
      {canSubmitAudio(role) ? <SubmitForm userId={userId} onSubmitted={() => setRevision((value) => value + 1)} /> : <ListenerPanel userId={userId} />}
      {canSubmitAudio(role) ? <DraftList userId={userId} revision={revision} onChanged={() => setRevision((value) => value + 1)} /> : null}
    </div>
  )
}

type ReadyRole = 'listener' | 'creator' | 'church' | 'admin'

function ListenerPanel({ userId }: { userId: string }) {
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [claiming, setClaiming] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(requestSchema),
    defaultValues: { requestedRole: 'creator' as const, note: '' },
  })

  return (
    <div className="mt-8 flex flex-col gap-8">
      <section>
        <h2 className="text-lg font-semibold">Ask for a role</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          A listener cannot submit audio. An admin can give you a creator or church role.
        </p>
        <form
          className="mt-4 flex max-w-md flex-col gap-4"
          noValidate
          onSubmit={handleSubmit(async (values) => {
            setError(null)
            setMessage(null)
            const result = await requestRole(userId, values.requestedRole, values.note)
            if (!result.ok) setError(result.message)
            else setMessage('Request sent. It waits for an admin.')
          })}
        >
          <SelectField id="requested-role" label="Role" {...register('requestedRole')}>
            <option value="creator">Creator</option>
            <option value="church">Church</option>
          </SelectField>
          <TextField id="role-note" label="Note" maxLength={200} {...register('note')} error={errors.note?.message} />
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          {message ? <p role="status" className="text-sm text-muted">{message}</p> : null}
          <Button type="submit" className="self-start" disabled={isSubmitting}>Send request</Button>
        </form>
      </section>
      <section>
        <h2 className="text-lg font-semibold">First admin</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          If this project has no admin yet, the first signed-in person can take that role once.
          Do that before the public site is open for other people.
        </p>
        <Button
          className="mt-4"
          variant="secondary"
          disabled={claiming}
          onClick={() => {
            setClaiming(true)
            setError(null)
            setMessage(null)
            void claimFirstAdmin().then((result) => {
              setClaiming(false)
              if (!result.ok) setError(result.message)
              else setMessage('You are the admin. Open the review queue when a submission arrives.')
            })
          }}
        >
          Take the admin role
        </Button>
        {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
        {message ? <p role="status" className="mt-3 text-sm text-muted">{message}</p> : null}
      </section>
    </div>
  )
}

function SubmitForm({ userId, onSubmitted }: { userId: string; onSubmitted: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [fileKey, setFileKey] = useState(0)
  const [fileError, setFileError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const churches = getChurches()
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<SubmissionValues>({
    resolver: zodResolver(submissionSchema),
    defaultValues: {
      title: '',
      artistName: '',
      kind: 'song',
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
    <form
      className="mt-8 flex max-w-xl flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null)
        setNotice(null)
        const problem = audioFileError(file)
        setFileError(problem)
        if (problem || !file) return
        const result = await submitAudio({ ...values, file, userId })
        if (!result.ok) {
          setFormError(result.message)
          return
        }
        setFile(null)
        setFileKey((value) => value + 1)
        reset()
        onSubmitted()
        setNotice('Submitted for review. It will not appear in the catalogue until an admin approves it.')
      })}
    >
      <TextField id="studio-title" label="Title" maxLength={80} {...register('title')} error={errors.title?.message} />
      <TextField id="studio-artist" label="Artist or speaker" maxLength={80} {...register('artistName')} error={errors.artistName?.message} />
      <SelectField id="studio-kind" label="Kind" {...register('kind')}>
        {kinds.map((kind) => <option key={kind} value={kind}>{kindLabel(kind)}</option>)}
      </SelectField>
      <TextAreaField id="studio-description" label="Description" maxLength={400} {...register('description')} error={errors.description?.message} />
      <TextField id="studio-language" label="Language" maxLength={40} {...register('language')} error={errors.language?.message} />
      <TextField id="studio-speaker" label="Speaker, if this is a sermon or teaching" maxLength={80} {...register('speaker')} error={errors.speaker?.message} />
      <TextField id="studio-topics" label="Topics, separated by commas" maxLength={200} {...register('topics')} error={errors.topics?.message} />
      <TextField id="studio-scripture" label="Scripture citations, separated by commas" maxLength={200} {...register('scripture')} error={errors.scripture?.message} />
      <TextAreaField id="studio-lyrics" label="Lyrics, if this is a song" maxLength={4000} {...register('lyrics')} error={errors.lyrics?.message} />
      <SelectField id="studio-church" label="Church" {...register('churchId')}>
        <option value="">None</option>
        {churches.map((church) => <option key={church.id} value={church.id}>{church.name}</option>)}
      </SelectField>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="studio-file" className="text-sm font-medium">Audio file</label>
        <input
          key={fileKey}
          id="studio-file"
          type="file"
          accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg,.aac"
          className="text-sm"
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null
            setFile(next)
            setFileError(audioFileError(next))
          }}
        />
        <p className="text-sm text-muted">8 MB or smaller. A summary is not written for you.</p>
        {fileError ? <p role="alert" className="text-sm text-danger">{fileError}</p> : null}
      </div>
      {formError ? <p role="alert" className="text-sm text-danger">{formError}</p> : null}
      {notice ? <p role="status" className="text-sm text-muted">{notice}</p> : null}
      <Button type="submit" className="self-start" disabled={isSubmitting}>Submit for review</Button>
    </form>
  )
}

function DraftList({ userId, revision, onChanged }: { userId: string; revision: number; onChanged: () => void }) {
  const [rows, setRows] = useState<DraftRow[] | null>(null)
  useEffect(() => {
    let closed = false
    void loadMyDrafts(userId).then((next) => {
      if (!closed) setRows(next)
    })
    return () => {
      closed = true
    }
  }, [userId, revision])

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Your submissions</h2>
      {rows === null ? <p className="mt-3 text-sm text-muted">Loading submissions.</p> : null}
      {rows && rows.length === 0 ? <p className="mt-3 text-sm text-muted">You have not submitted audio.</p> : null}
      {rows && rows.length > 0 ? (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {rows.map((row) => (
            <li key={row.id} className="px-4 py-3">
              <p className="font-semibold">{row.title}</p>
              <p className="text-sm text-muted">
                {row.status === 'published' ? 'Published' : 'Waiting for review'}
                {row.reviewStatus === 'rejected' ? ' · Not approved' : ''}
                {row.reviewStatus === 'approved' ? ' · Approved' : ''}
              </p>
              {row.notes ? <p className="text-sm text-muted">{row.notes}</p> : null}
              {row.status === 'draft' ? <DraftCorrector row={row} onSaved={onChanged} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

export function DraftCorrector({ row, onSaved }: { row: DraftRow; onSaved: () => void }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: {
      title: row.title,
      description: row.description,
      language: row.language || 'English',
      speaker: row.speaker,
      topics: row.topics,
      scripture: row.scripture,
      lyrics: row.lyrics,
    },
  })

  return (
    <div className="mt-3">
      <Button type="button" size="sm" variant="secondary" onClick={() => setOpen((value) => !value)}>
        {open ? 'Close correction' : 'Correct details'}
      </Button>
      {open ? (
        <form
          className="mt-3 flex max-w-xl flex-col gap-4"
          noValidate
          onSubmit={handleSubmit(async (values) => {
            setError(null)
            setNotice(null)
            const result = await updateDraft(row.id, values)
            if (!result.ok) {
              setError(result.message)
              return
            }
            setNotice('Details saved. It is still waiting for review.')
            onSaved()
          })}
        >
          <p className="text-sm leading-6 text-muted">The audio file stays as submitted. This does not publish the track.</p>
          <TextField id={`correct-title-${row.id}`} label="Title" maxLength={80} {...register('title')} />
          <TextAreaField id={`correct-description-${row.id}`} label="Description" maxLength={400} {...register('description')} />
          <TextField id={`correct-language-${row.id}`} label="Language" maxLength={40} {...register('language')} />
          <TextField id={`correct-speaker-${row.id}`} label="Speaker, if this is a sermon or teaching" maxLength={80} {...register('speaker')} />
          <TextField id={`correct-topics-${row.id}`} label="Topics, separated by commas" maxLength={200} {...register('topics')} />
          <TextField id={`correct-scripture-${row.id}`} label="Scripture citations, separated by commas" maxLength={200} {...register('scripture')} />
          <TextAreaField id={`correct-lyrics-${row.id}`} label="Lyrics, if this is a song" maxLength={4000} {...register('lyrics')} />
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          {notice ? <p role="status" className="text-sm text-muted">{notice}</p> : null}
          <Button type="submit" className="self-start" disabled={isSubmitting}>Save details</Button>
        </form>
      ) : null}
    </div>
  )
}

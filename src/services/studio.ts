import type { AudioKind } from '@/types/catalogue'
import { getSupabase } from '@/lib/supabase'
import { loadRemoteCatalogue } from '@/services/catalogue-remote'
import { refreshAccount } from '@/services/auth-store'
import { audioExtension, draftUpdate, slugId, splitList, type DraftText } from '@/services/studio-rules'

export type DraftRow = {
  id: string
  title: string
  kind: string
  status: string
  reviewStatus: string | null
  notes: string
  description: string
  language: string
  speaker: string
  topics: string
  scripture: string
  lyrics: string
}

export type RoleRequestRow = {
  id: number
  userId: string
  displayName: string
  requestedRole: 'creator' | 'church'
  note: string
}

export type ReviewRow = {
  id: number
  audioId: string
  title: string
  kind: string
  status: string
  notes: string
}

export type EarningRow = {
  id: number
  userId: string
  displayName: string
  periodLabel: string
  amountCents: number
  currency: string
  note: string
}

export type ProfileOption = {
  id: string
  displayName: string
  role: string
}

export type SubmissionInput = {
  title: string
  artistName: string
  kind: AudioKind
  description: string
  language: string
  speaker: string
  topics: string
  scripture: string
  lyrics: string
  churchId: string
  file: File
  userId: string
}

function fail(error: { message: string }): { ok: false; message: string } {
  const message = error.message
  if (/permission|policy|row-level|not allowed/i.test(message)) {
    return { ok: false, message: 'This account cannot do that yet.' }
  }
  if (/already exists|duplicate/i.test(message)) {
    return { ok: false, message: 'A matching row already exists.' }
  }
  return { ok: false, message: 'That did not save. Try again in a moment.' }
}

export async function claimFirstAdmin(): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const { error } = await client.rpc('claim_first_admin')
  if (error) {
    if (/already exists/i.test(error.message)) return { ok: false, message: 'An admin already exists.' }
    return fail(error)
  }
  await refreshAccount()
  return { ok: true }
}

export async function requestRole(userId: string, requestedRole: 'creator' | 'church', note: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const { error } = await client.from('role_requests').insert({
    user_id: userId,
    requested_role: requestedRole,
    note: note.slice(0, 200),
    status: 'pending',
  })
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, message: 'You already have a request waiting.' }
    return fail(error)
  }
  return { ok: true }
}

async function ensureArtist(name: string): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const id = slugId(name)
  const existing = await client.from('artists').select('id').eq('id', id).maybeSingle()
  if (existing.data && typeof existing.data.id === 'string') return { ok: true, id: existing.data.id }
  const inserted = await client.from('artists').insert({
    id,
    name: name.trim(),
    biography: '',
    genres: [],
    language: 'English',
  }).select('id').single()
  if (inserted.error || !inserted.data) {
    const again = await client.from('artists').select('id').eq('id', id).maybeSingle()
    if (again.data && typeof again.data.id === 'string') return { ok: true, id: again.data.id }
    return fail(inserted.error ?? { message: 'Artist was not saved.' })
  }
  return { ok: true, id: inserted.data.id }
}

export async function readAudioDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file)
  try {
    const seconds = await new Promise<number>((resolve, reject) => {
      const audio = new Audio()
      audio.preload = 'metadata'
      audio.onloadedmetadata = () => resolve(Math.round(audio.duration))
      audio.onerror = () => reject(new Error('unreadable'))
      audio.src = url
    })
    if (!Number.isFinite(seconds) || seconds < 1) throw new Error('short')
    return seconds
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function submitAudio(input: SubmissionInput): Promise<{ ok: true; audioId: string } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const extension = audioExtension(input.file)
  if (!extension) return { ok: false, message: 'Use a WAV, MP3, M4A, WebM, OGG, or AAC file.' }
  const artist = await ensureArtist(input.artistName)
  if (!artist.ok) return artist
  let duration = 0
  try {
    duration = await readAudioDuration(input.file)
  } catch {
    return { ok: false, message: 'That file could not be read as audio.' }
  }
  const audioId = `${slugId(input.title)}-${crypto.randomUUID().slice(0, 8)}`
  const path = `${input.userId}/${audioId}.${extension}`
  const uploaded = await client.storage.from('tracks').upload(path, input.file, {
    contentType: input.file.type || 'application/octet-stream',
    upsert: false,
  })
  if (uploaded.error) {
    return { ok: false, message: 'The audio file was not stored.' }
  }
  const publicUrl = client.storage.from('tracks').getPublicUrl(path).data.publicUrl
  const today = new Date().toISOString().slice(0, 10)
  const inserted = await client.from('audio_items').insert({
    id: audioId,
    kind: input.kind,
    title: input.title.trim(),
    description: input.description.trim(),
    artist_id: artist.id,
    church_id: input.churchId || null,
    speaker: input.speaker.trim() || null,
    language: input.language.trim(),
    topics: splitList(input.topics, 8),
    scripture: splitList(input.scripture, 8),
    duration_seconds: duration,
    audio_path: publicUrl,
    published_on: today,
    lyrics: input.lyrics.trim() || null,
    status: 'draft',
    created_by: input.userId,
  })
  if (inserted.error) {
    await client.storage.from('tracks').remove([path])
    return fail(inserted.error)
  }
  await client.from('audio_credits').insert({
    audio_id: audioId,
    person_name: input.artistName.trim(),
    role_name: input.kind === 'sermon' || input.kind === 'teaching' ? 'Speaker' : 'Artist',
  })
  const review = await client.from('content_reviews').insert({
    audio_id: audioId,
    status: 'pending',
    notes: '',
  })
  if (review.error) return fail(review.error)
  return { ok: true, audioId }
}

export async function loadMyDrafts(userId: string): Promise<DraftRow[]> {
  const client = getSupabase()
  if (!client) return []
  const audio = await client
    .from('audio_items')
    .select('id, title, kind, status, description, language, speaker, topics, scripture, lyrics')
    .eq('created_by', userId)
    .order('title')
  if (audio.error || !audio.data) return []
  const ids = audio.data.map((row) => row.id).filter((id): id is string => typeof id === 'string')
  const reviews = ids.length === 0
    ? { data: [] }
    : await client.from('content_reviews').select('audio_id, status, notes').in('audio_id', ids)
  const byAudio = new Map<string, { status: string; notes: string }>()
  for (const row of reviews.data ?? []) {
    if (typeof row.audio_id !== 'string') continue
    byAudio.set(row.audio_id, {
      status: typeof row.status === 'string' ? row.status : '',
      notes: typeof row.notes === 'string' ? row.notes : '',
    })
  }
  return audio.data.flatMap((row) => {
    if (typeof row.id !== 'string' || typeof row.title !== 'string') return []
    const review = byAudio.get(row.id)
    return [{
      id: row.id,
      title: row.title,
      kind: typeof row.kind === 'string' ? row.kind : '',
      status: typeof row.status === 'string' ? row.status : '',
      reviewStatus: review?.status ?? null,
      notes: review?.notes ?? '',
      description: typeof row.description === 'string' ? row.description : '',
      language: typeof row.language === 'string' ? row.language : '',
      speaker: typeof row.speaker === 'string' ? row.speaker : '',
      topics: textList(row.topics),
      scripture: textList(row.scripture),
      lyrics: typeof row.lyrics === 'string' ? row.lyrics : '',
    }]
  })
}

function textList(value: unknown): string {
  if (!Array.isArray(value)) return ''
  return value.filter((item): item is string => typeof item === 'string').join(', ')
}

export async function updateDraft(audioId: string, input: DraftText): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const payload = draftUpdate(input)
  if (!payload) return { ok: false, message: 'Check the title, description, and language, then try again.' }
  const updated = await client
    .from('audio_items')
    .update(payload)
    .eq('id', audioId)
    .eq('status', 'draft')
    .select('id')
  if (updated.error) return fail(updated.error)
  if (!updated.data || updated.data.length === 0) return { ok: false, message: 'That submission can no longer be changed.' }
  return { ok: true }
}

export async function loadReviewQueue(): Promise<{ requests: RoleRequestRow[]; reviews: ReviewRow[] }> {
  const client = getSupabase()
  if (!client) return { requests: [], reviews: [] }
  const [requests, reviews, profiles, audio] = await Promise.all([
    client.from('role_requests').select('id, user_id, requested_role, note, status').eq('status', 'pending'),
    client.from('content_reviews').select('id, audio_id, status, notes').eq('status', 'pending'),
    client.from('profiles').select('id, display_name'),
    client.from('audio_items').select('id, title, kind, status').eq('status', 'draft'),
  ])
  const names = new Map<string, string>()
  for (const row of profiles.data ?? []) {
    if (typeof row.id === 'string') names.set(row.id, typeof row.display_name === 'string' ? row.display_name : 'Listener')
  }
  const tracks = new Map<string, { title: string; kind: string }>()
  for (const row of audio.data ?? []) {
    if (typeof row.id === 'string' && typeof row.title === 'string') {
      tracks.set(row.id, { title: row.title, kind: typeof row.kind === 'string' ? row.kind : '' })
    }
  }
  return {
    requests: (requests.data ?? []).flatMap((row) => {
      if (typeof row.id !== 'number' || typeof row.user_id !== 'string') return []
      if (row.requested_role !== 'creator' && row.requested_role !== 'church') return []
      return [{
        id: row.id,
        userId: row.user_id,
        displayName: names.get(row.user_id) || 'Listener',
        requestedRole: row.requested_role,
        note: typeof row.note === 'string' ? row.note : '',
      }]
    }),
    reviews: (reviews.data ?? []).flatMap((row) => {
      if (typeof row.id !== 'number' || typeof row.audio_id !== 'string') return []
      const track = tracks.get(row.audio_id)
      if (!track) return []
      return [{
        id: row.id,
        audioId: row.audio_id,
        title: track.title,
        kind: track.kind,
        status: typeof row.status === 'string' ? row.status : 'pending',
        notes: typeof row.notes === 'string' ? row.notes : '',
      }]
    }),
  }
}

export async function decideRole(requestId: number, userId: string, role: 'creator' | 'church', approve: boolean): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  if (approve) {
    const updated = await client.from('profiles').update({ role }).eq('id', userId)
    if (updated.error) return fail(updated.error)
  }
  const request = await client.from('role_requests').update({ status: approve ? 'approved' : 'rejected' }).eq('id', requestId)
  if (request.error) return fail(request.error)
  return { ok: true }
}

export async function decideAudio(reviewId: number, audioId: string, reviewerId: string, approve: boolean): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  if (approve) {
    const today = new Date().toISOString().slice(0, 10)
    const published = await client.from('audio_items').update({ status: 'published', published_on: today }).eq('id', audioId)
    if (published.error) return fail(published.error)
  }
  const review = await client.from('content_reviews').update({
    status: approve ? 'approved' : 'rejected',
    reviewer_id: reviewerId,
    notes: approve ? 'Approved.' : 'Not approved.',
  }).eq('id', reviewId)
  if (review.error) return fail(review.error)
  if (approve) await loadRemoteCatalogue()
  return { ok: true }
}

export async function loadEarnings(userId: string, admin: boolean): Promise<EarningRow[]> {
  const client = getSupabase()
  if (!client) return []
  const query = client.from('earnings').select('id, user_id, period_label, amount_cents, currency, note').order('recorded_at', { ascending: false })
  const result = admin ? await query : await query.eq('user_id', userId)
  if (result.error || !result.data) return []
  const profiles = admin ? await client.from('profiles').select('id, display_name') : { data: [] }
  const names = new Map<string, string>()
  for (const row of profiles.data ?? []) {
    if (typeof row.id === 'string') names.set(row.id, typeof row.display_name === 'string' ? row.display_name : '')
  }
  return result.data.flatMap((row) => {
    if (typeof row.id !== 'number' || typeof row.user_id !== 'string') return []
    if (typeof row.period_label !== 'string' || typeof row.amount_cents !== 'number' || typeof row.currency !== 'string') return []
    return [{
      id: row.id,
      userId: row.user_id,
      displayName: names.get(row.user_id) || '',
      periodLabel: row.period_label,
      amountCents: row.amount_cents,
      currency: row.currency,
      note: typeof row.note === 'string' ? row.note : '',
    }]
  })
}

export async function loadPeople(): Promise<ProfileOption[]> {
  const client = getSupabase()
  if (!client) return []
  const { data, error } = await client.from('profiles').select('id, display_name, role')
  if (error || !data) return []
  return data.flatMap((row) => {
    if (typeof row.id !== 'string') return []
    return [{
      id: row.id,
      displayName: typeof row.display_name === 'string' && row.display_name ? row.display_name : 'Listener',
      role: typeof row.role === 'string' ? row.role : 'listener',
    }]
  })
}

export async function recordEarning(input: {
  userId: string
  periodLabel: string
  amountCents: number
  currency: string
  note: string
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const { error } = await client.from('earnings').insert({
    user_id: input.userId,
    period_label: input.periodLabel,
    amount_cents: input.amountCents,
    currency: input.currency,
    note: input.note,
  })
  if (error) return fail(error)
  return { ok: true }
}

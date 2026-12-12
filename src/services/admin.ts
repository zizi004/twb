import { getSupabase } from '@/lib/supabase'
import type { AccountRole } from '@/services/auth-store'
import { adImageError, safeAdLink } from '@/services/admin-rules'
import { decideAudio, submitAudio, type SubmissionInput } from '@/services/studio'
import { loadRemoteCatalogue } from '@/services/catalogue-remote'

export type Overview = {
  songs: number
  artists: number
  streams: number
  listeners: number
  premium: number
  ads: number
}

export type AdRow = {
  id: string
  title: string
  body: string
  imagePath: string
  destination: string
  active: boolean
}

export type PersonRow = {
  id: string
  displayName: string
  role: AccountRole
  plan: 'free' | 'premium'
}

function fail(error: { message: string }): { ok: false; message: string } {
  if (/permission|policy|row-level|not allowed|only an admin/i.test(error.message)) {
    return { ok: false, message: 'This account cannot do that yet.' }
  }
  return { ok: false, message: 'That did not save. Try again in a moment.' }
}

function count(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : 0
}

export async function loadOverview(): Promise<Overview | null> {
  const client = getSupabase()
  if (!client) return null
  const result = await client.rpc('admin_overview')
  if (result.error || !result.data || typeof result.data !== 'object') return null
  const row = result.data as Record<string, unknown>
  return {
    songs: count(row.songs),
    artists: count(row.artists),
    streams: count(row.streams),
    listeners: count(row.listeners),
    premium: count(row.premium),
    ads: count(row.ads),
  }
}

export async function publishSong(input: SubmissionInput, reviewerId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const submitted = await submitAudio(input)
  if (!submitted.ok) return submitted
  const client = getSupabase()
  if (!client) return { ok: false, message: 'The song was saved, and it is waiting in the review queue.' }
  const review = await client.from('content_reviews').select('id').eq('audio_id', submitted.audioId).maybeSingle()
  if (review.error || typeof review.data?.id !== 'number') {
    return { ok: false, message: 'The song was saved, and it is waiting in the review queue.' }
  }
  return decideAudio(review.data.id, submitted.audioId, reviewerId, true)
}

export async function loadAds(): Promise<AdRow[]> {
  const client = getSupabase()
  if (!client) return []
  const result = await client.from('ads').select('id, title, body, image_path, destination, active').order('created_at', { ascending: false })
  if (result.error || !result.data) return []
  return result.data.flatMap((row) => {
    if (typeof row.id !== 'string' || typeof row.title !== 'string' || typeof row.image_path !== 'string') return []
    return [{
      id: row.id,
      title: row.title,
      body: typeof row.body === 'string' ? row.body : '',
      imagePath: row.image_path,
      destination: typeof row.destination === 'string' ? row.destination : '',
      active: row.active === true,
    }]
  })
}

export async function uploadAd(input: {
  title: string
  body: string
  destination: string
  file: File
  userId: string
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const imageError = adImageError(input.file)
  if (imageError) return { ok: false, message: imageError }
  const destination = input.destination.trim()
  if (destination && !safeAdLink(destination)) return { ok: false, message: 'Use a full https link, or leave the link empty.' }
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const extension = input.file.type === 'image/png' ? 'png' : input.file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${input.userId}/${crypto.randomUUID()}.${extension}`
  const uploaded = await client.storage.from('ads').upload(path, input.file, {
    contentType: input.file.type || 'image/jpeg',
    upsert: false,
  })
  if (uploaded.error) return { ok: false, message: 'The image was not stored.' }
  const imagePath = client.storage.from('ads').getPublicUrl(path).data.publicUrl
  const inserted = await client.from('ads').insert({
    title: input.title.trim(),
    body: input.body.trim(),
    image_path: imagePath,
    destination: destination ? safeAdLink(destination) : '',
    active: true,
  })
  if (inserted.error) {
    await client.storage.from('ads').remove([path])
    return fail(inserted.error)
  }
  return { ok: true }
}

export async function setAdActive(id: string, active: boolean): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const updated = await client.from('ads').update({ active }).eq('id', id)
  if (updated.error) return fail(updated.error)
  return { ok: true }
}

export async function loadPeople(): Promise<PersonRow[]> {
  const client = getSupabase()
  if (!client) return []
  const result = await client.from('profiles').select('id, display_name, role, plan').order('display_name')
  if (result.error || !result.data) return []
  return result.data.flatMap((row) => {
    if (typeof row.id !== 'string') return []
    const role = row.role === 'creator' || row.role === 'church' || row.role === 'admin' ? row.role : 'listener'
    return [{
      id: row.id,
      displayName: typeof row.display_name === 'string' && row.display_name ? row.display_name : 'Listener',
      role,
      plan: row.plan === 'premium' ? 'premium' : 'free',
    }]
  })
}

export async function setPlan(userId: string, plan: 'free' | 'premium'): Promise<{ ok: true } | { ok: false; message: string }> {
  const client = getSupabase()
  if (!client) return { ok: false, message: 'Accounts are not connected on this site yet.' }
  const updated = await client.from('profiles').update({ plan }).eq('id', userId)
  if (updated.error) return fail(updated.error)
  await loadRemoteCatalogue()
  return { ok: true }
}

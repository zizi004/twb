import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mapAudioRow } from '@/services/catalogue-remote'
import { createAccount, requestPasswordReset, signIn, updatePassword } from '@/services/auth-store'

describe('accounts', () => {
  it('does not invent a session when the account service is absent', async () => {
    const result = await signIn('listener@example.com', 'quiet-harbor')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toMatch(/not connected/i)
    const created = await createAccount('listener@example.com', 'quiet-harbor', 'Ada')
    expect(created.ok).toBe(false)
    const reset = await requestPasswordReset('listener@example.com')
    expect(reset.ok).toBe(false)
    if (!reset.ok) expect(reset.message).toMatch(/not connected/i)
    const changed = await updatePassword('quiet-harbor')
    expect(changed.ok).toBe(false)
  })

  it('maps a published audio row into a track', () => {
    const track = mapAudioRow({
      id: 'quiet-harbor',
      kind: 'worship',
      title: 'Quiet Harbor',
      description: 'A worship song.',
      artist_id: 'amara-cole',
      church_id: 'harbor-light',
      speaker: null,
      language: 'English',
      topics: ['peace'],
      scripture: ['Psalm 46:1'],
      duration_seconds: 8,
      audio_path: '/audio/quiet-harbor.wav',
      published_on: '2026-02-12',
      lyrics: 'When the water rises',
    })
    expect(track).toMatchObject({
      id: 'quiet-harbor',
      artistId: 'amara-cole',
      churchId: 'harbor-light',
      audioSrc: '/audio/quiet-harbor.wav',
      publishedOn: '2026-02-12',
    })
  })

  it('locks every table with row level security', () => {
    const sql = readFileSync('supabase/migrations/20261212010000_initial.sql', 'utf8')
    const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((match) => match[1])
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table} enable row level security`)
    }
    expect(tables.length).toBeGreaterThan(10)
    expect(sql).toContain('Only an admin can change a role')
  })
})
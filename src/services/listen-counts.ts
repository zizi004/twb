import { getSupabase } from '@/lib/supabase'

let recorded: Record<string, number> | null = null
let version = 0
const listeners = new Set<() => void>()
const noted = new Set<string>()

function emit() {
  version += 1
  listeners.forEach((listener) => listener())
}

export function subscribeListenCounts(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getListenCountVersion(): number {
  return version
}

export function getRecordedPlays(): Record<string, number> | null {
  return recorded
}

export function recordedTotal(trackIds: string[]): number {
  if (!recorded) return 0
  return trackIds.reduce((total, id) => total + (recorded?.[id] ?? 0), 0)
}

export async function loadListenCounts(): Promise<void> {
  const client = getSupabase()
  if (!client) return
  const { data, error } = await client.from('listen_counts').select('audio_id, plays')
  if (error || !data) return
  const next: Record<string, number> = {}
  for (const row of data) {
    if (row && typeof row.audio_id === 'string' && typeof row.plays === 'number') {
      next[row.audio_id] = row.plays
    }
  }
  recorded = next
  emit()
}

/** Counts one play start for this browser session. The database also keeps one mark per person per day. */
export function notePlay(audioId: string) {
  if (noted.has(audioId)) return
  noted.add(audioId)
  const client = getSupabase()
  if (!client) return
  void client.rpc('record_play', { target: audioId }).then(({ error }) => {
    if (!error) void loadListenCounts()
  })
}

import type { ChartPeriod } from '@/data/charts'
import { getSupabase } from '@/lib/supabase'

let recorded: Record<string, number> | null = null
let periods: Record<ChartPeriod, Record<string, number>> = { weekly: {}, monthly: {} }
let periodsReady = false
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

export function getPeriodPlays(period: ChartPeriod): Record<string, number> {
  return periods[period]
}

export function periodPlaysReady(): boolean {
  return periodsReady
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

function countsFrom(rows: unknown): Record<string, number> {
  const next: Record<string, number> = {}
  if (!Array.isArray(rows)) return next
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const record = row as { audio_id?: unknown; plays?: unknown }
    const plays = typeof record.plays === 'number' ? record.plays : Number(record.plays)
    if (typeof record.audio_id === 'string' && Number.isFinite(plays)) next[record.audio_id] = plays
  }
  return next
}

export async function loadPeriodPlays(): Promise<void> {
  const client = getSupabase()
  if (!client) return
  const [weekly, monthly] = await Promise.all([
    client.rpc('period_plays', { span: 'weekly' }),
    client.rpc('period_plays', { span: 'monthly' }),
  ])
  if (weekly.error || monthly.error) return
  periods = { weekly: countsFrom(weekly.data), monthly: countsFrom(monthly.data) }
  periodsReady = true
  emit()
}

export function setPeriodPlaysForTests(next: Record<ChartPeriod, Record<string, number>> | null) {
  if (!next) {
    periods = { weekly: {}, monthly: {} }
    periodsReady = false
  } else {
    periods = next
    periodsReady = true
  }
  emit()
}

/** Counts one play start for this browser session. The database also keeps one mark per person per day. */
export function notePlay(audioId: string) {
  if (noted.has(audioId)) return
  noted.add(audioId)
  const client = getSupabase()
  if (!client) return
  void client.rpc('record_play', { target: audioId }).then(({ error }) => {
    if (!error) {
      void loadListenCounts()
      void loadPeriodPlays()
    }
  })
}

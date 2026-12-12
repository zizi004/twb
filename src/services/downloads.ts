import type { AudioItem } from '@/types/catalogue'

const STORAGE_KEY = 'twb-sound.downloads.v1'
const CACHE_NAME = 'twb-sound-audio'

export type DownloadRecord = {
  trackId: string
  audioSrc: string
  title: string
  savedAt: string
  bytes?: number
}

export type DownloadProgress = {
  loaded: number
  total: number | null
}

const listeners = new Set<() => void>()
const blobUrls = new Map<string, string>()

function readRecords(): DownloadRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item): DownloadRecord[] => {
      if (!item || typeof item !== 'object') return []
      const record = item as Partial<DownloadRecord>
      if (typeof record.trackId !== 'string'
        || typeof record.audioSrc !== 'string'
        || typeof record.title !== 'string'
        || typeof record.savedAt !== 'string') return []
      const bytes = typeof record.bytes === 'number' && Number.isFinite(record.bytes) && record.bytes >= 0
        ? record.bytes
        : undefined
      return [{
        trackId: record.trackId,
        audioSrc: record.audioSrc,
        title: record.title,
        savedAt: record.savedAt,
        ...(bytes === undefined ? {} : { bytes }),
      }]
    })
  } catch {
    return []
  }
}

let records = readRecords()

function emit() {
  listeners.forEach((listener) => listener())
}

function write(next: DownloadRecord[]) {
  records = next
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  emit()
}

export function getDownloads(): DownloadRecord[] {
  return records
}

export function subscribeDownloads(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function isDownloaded(trackId: string): boolean {
  return records.some((record) => record.trackId === trackId)
}

export function storedDownloadBytes(): { bytes: number; complete: boolean } {
  const known = records.reduce((sum, record) => sum + (record.bytes ?? 0), 0)
  return { bytes: known, complete: records.length > 0 && records.every((record) => typeof record.bytes === 'number') }
}

export function formatStoredSize(bytes: number): string {
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function rememberDownloadRecord(record: DownloadRecord) {
  write([record, ...records.filter((item) => item.trackId !== record.trackId)])
}

export async function playbackUrl(audioSrc: string): Promise<string> {
  if (typeof caches === 'undefined') return audioSrc
  try {
    const cache = await caches.open(CACHE_NAME)
    const hit = await cache.match(audioSrc)
    if (!hit) return audioSrc
    const existing = blobUrls.get(audioSrc)
    if (existing) return existing
    const url = URL.createObjectURL(await hit.blob())
    blobUrls.set(audioSrc, url)
    return url
  } catch {
    return audioSrc
  }
}

export async function saveDownload(
  track: AudioItem,
  onProgress?: (progress: DownloadProgress) => void,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (typeof caches === 'undefined') {
    return { ok: false, message: 'This browser cannot keep audio on the device.' }
  }
  try {
    const response = await fetch(track.audioSrc)
    if (!response.ok || !response.body) return { ok: false, message: 'This audio could not be saved on the device.' }
    const declared = Number(response.headers.get('content-length'))
    const total = Number.isFinite(declared) && declared > 0 ? declared : null
    const reader = response.body.getReader()
    const chunks: Uint8Array[] = []
    let loaded = 0
    onProgress?.({ loaded, total })
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      loaded += value.byteLength
      onProgress?.({ loaded, total })
    }
    if (loaded === 0) return { ok: false, message: 'This audio could not be saved on the device.' }
    const type = response.headers.get('content-type') ?? 'audio/wav'
    const body = new Uint8Array(loaded)
    let offset = 0
    for (const chunk of chunks) {
      body.set(chunk, offset)
      offset += chunk.byteLength
    }
    const blob = new Blob([body], { type })
    const cache = await caches.open(CACHE_NAME)
    await cache.put(track.audioSrc, new Response(blob, {
      headers: { 'Content-Type': type, 'Content-Length': String(blob.size) },
    }))
    rememberDownloadRecord({
      trackId: track.id,
      audioSrc: track.audioSrc,
      title: track.title,
      savedAt: new Date().toISOString(),
      bytes: blob.size,
    })
    return { ok: true }
  } catch {
    return { ok: false, message: 'This audio could not be saved on the device.' }
  }
}

export async function removeDownload(trackId: string): Promise<void> {
  const record = records.find((item) => item.trackId === trackId)
  write(records.filter((item) => item.trackId !== trackId))
  if (!record) return
  const blob = blobUrls.get(record.audioSrc)
  if (blob) {
    URL.revokeObjectURL(blob)
    blobUrls.delete(record.audioSrc)
  }
  if (typeof caches === 'undefined') return
  try {
    const cache = await caches.open(CACHE_NAME)
    await cache.delete(record.audioSrc)
  } catch {
    // The list entry is already gone. A leftover cache file is unused.
  }
}

export function resetDownloadsForTests() {
  records = []
  for (const url of blobUrls.values()) URL.revokeObjectURL(url)
  blobUrls.clear()
  localStorage.removeItem(STORAGE_KEY)
  emit()
}

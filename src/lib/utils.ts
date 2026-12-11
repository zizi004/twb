import type { AudioKind } from '@/types/catalogue'

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function kindLabel(kind: AudioKind): string {
  switch (kind) {
    case 'song':
      return 'Song'
    case 'hymn':
      return 'Hymn'
    case 'sermon':
      return 'Sermon'
    case 'teaching':
      return 'Teaching'
    case 'worship':
      return 'Worship'
  }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const minutes = Math.floor(total / 60)
  const remainder = total % 60
  return `${minutes}:${remainder.toString().padStart(2, '0')}`
}

export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

export function initials(name: string): string {
  const parts = name.split(' ').filter(Boolean).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('')
}

/** Lowercase, drop punctuation, and collapse spaces so lyric fragments still match. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

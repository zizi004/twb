import type { AccountRole } from '@/services/auth-store'

export type Plan = 'free' | 'premium'

export function seesAds(plan: Plan | null, role: AccountRole | null): boolean {
  if (role === 'admin') return false
  if (plan === 'premium') return false
  return true
}

/** An ad is due on the first page, then every third page after it was dismissed. */
export function adIsDue(visit: number, dismissedVisit: number): boolean {
  if (visit < 1 || visit <= dismissedVisit) return false
  return visit % 3 === 1
}

export function safeAdLink(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:') return null
    return url.toString()
  } catch {
    return null
  }
}

export function adImageError(file: File | null): string | null {
  if (!file) return 'Choose an image.'
  const allowed = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp'
  const named = /\.(jpe?g|png|webp)$/i.test(file.name)
  if (!allowed && !named) return 'Use a JPEG, PNG, or WebP image.'
  if (file.size > 1_048_576) return 'Use an image of 1 MB or smaller.'
  return null
}

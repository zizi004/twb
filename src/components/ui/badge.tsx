import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'brass' }) {
  return (
    <span className={cn(
      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
      tone === 'brass' && 'bg-soft text-brass',
      tone === 'neutral' && 'border border-line bg-canvas text-muted',
    )}>
      {children}
    </span>
  )
}

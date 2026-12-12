import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { LoadingState } from '@/components/ui/loading-state'
import { useAuth } from '@/hooks/use-auth'
import { isSupabaseConfigured } from '@/lib/config'
import type { AccountRole } from '@/services/auth-store'

export type ReadyAccount = {
  userId: string
  role: AccountRole
  displayName: string | null
}

export function StudioGate({ title, children }: { title: string; children: (account: ReadyAccount) => ReactNode }) {
  const auth = useAuth()
  if (!isSupabaseConfigured() || auth.status === 'local') {
    return (
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Accounts are not connected on this site yet. You can keep listening.
        </p>
        <Link to="/" className="mt-6 inline-flex font-semibold text-brass">Continue listening</Link>
      </div>
    )
  }
  if (auth.status === 'loading') return <LoadingState label="Loading account" />
  if (auth.status !== 'signed-in' || !auth.userId || !auth.role) return <Navigate to="/sign-in" replace />
  return children({ userId: auth.userId, role: auth.role, displayName: auth.displayName })
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/ui/loading-state'
import { TextField } from '@/components/ui/input'
import { useAuth } from '@/hooks/use-auth'
import { usePageTitle } from '@/hooks/use-page-title'
import { isSupabaseConfigured } from '@/lib/config'
import type { AccountRole } from '@/services/auth-store'
import { signOut, updateDisplayName } from '@/services/auth-store'

const nameSchema = z.object({
  displayName: z.string().trim().min(1, 'Enter a name.').max(80, 'Use 80 characters or fewer.'),
})

function roleLabel(role: AccountRole): string {
  switch (role) {
    case 'listener':
      return 'Listener'
    case 'creator':
      return 'Creator'
    case 'church':
      return 'Church'
    case 'admin':
      return 'Admin'
  }
}

export function AccountPage() {
  usePageTitle('Account')
  const auth = useAuth()
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(nameSchema),
    values: { displayName: auth.displayName ?? '' },
  })

  if (!isSupabaseConfigured() || auth.status === 'local') {
    return (
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Accounts are not connected on this site yet. You can keep listening.
        </p>
        <Link to="/" className="mt-6 inline-flex font-semibold text-brass">Continue listening</Link>
      </div>
    )
  }

  if (auth.status === 'loading') return <LoadingState label="Loading account" />
  if (auth.status !== 'signed-in' || !auth.role) return <Navigate to="/sign-in" replace />

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
      <p className="mt-2 text-sm text-muted">{auth.email}</p>
      <p className="mt-1 text-sm text-muted">{roleLabel(auth.role)} · {auth.plan === 'premium' ? 'Premium' : 'Free'}</p>
      <form
        className="mt-6 flex max-w-md flex-col gap-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setError(null)
          setMessage(null)
          const result = await updateDisplayName(values.displayName)
          if (!result.ok) setError(result.message)
          else setMessage('Name saved.')
        })}
      >
        <TextField
          {...register('displayName')}
          id="account-name"
          label="Name"
          autoComplete="name"
          maxLength={80}
          error={errors.displayName?.message}
        />
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        {message ? <p role="status" className="text-sm text-muted">{message}</p> : null}
        <Button type="submit" className="self-start">Save name</Button>
      </form>
      <div className="mt-8 flex flex-col items-start gap-2 text-sm">
        <Link to="/studio" className="font-semibold text-brass">Studio</Link>
        <Link to="/studio/earnings" className="font-semibold text-brass">Recorded earnings</Link>
        {auth.role === 'admin' ? <Link to="/admin" className="font-semibold text-brass">Admin</Link> : null}
        {auth.role === 'admin' ? <Link to="/studio/review" className="font-semibold text-brass">Review queue</Link> : null}
      </div>
      <Button className="mt-4" variant="secondary" onClick={() => void signOut()}>Sign out</Button>
    </div>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/ui/loading-state'
import { TextField } from '@/components/ui/input'
import { useAuth } from '@/hooks/use-auth'
import { usePageTitle } from '@/hooks/use-page-title'
import { requestPasswordReset, updatePassword } from '@/services/auth-store'

const emailSchema = z.object({
  email: z.email('Enter a valid email address.'),
})

const passwordSchema = z.object({
  password: z.string().min(8, 'Use at least 8 characters.'),
  confirm: z.string(),
}).refine((value) => value.password === value.confirm, {
  path: ['confirm'],
  message: 'Those passwords do not match.',
})

function recoveryLink(search: string, hash: string): 'ready' | 'expired' | 'none' {
  const params = new URLSearchParams(search)
  if (params.has('error')) return 'expired'
  if (params.has('code')) return 'ready'
  const fragment = new URLSearchParams(hash.replace(/^#/, ''))
  if (fragment.get('error')) return 'expired'
  if (fragment.get('type') === 'recovery' || fragment.has('access_token')) return 'ready'
  return 'none'
}

export function ResetPasswordPage() {
  usePageTitle('Reset password')
  const location = useLocation()
  const auth = useAuth()
  const link = recoveryLink(location.search, location.hash)
  const [waited, setWaited] = useState(false)

  useEffect(() => {
    if (link !== 'ready') return
    const timer = window.setTimeout(() => setWaited(true), 8000)
    return () => window.clearTimeout(timer)
  }, [link])

  if (link === 'expired') return <ExpiredLink />
  if (link === 'ready' && auth.status === 'signed-in') return <NewPassword />
  if (link === 'ready' && !waited) return <LoadingState label="Checking the reset link" />
  if (link === 'ready') return <ExpiredLink />
  return <RequestReset />
}

function RequestReset() {
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  })

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Reset password</h1>
      <form
        className="mt-6 flex max-w-md flex-col gap-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setError(null)
          setNotice(null)
          setPending(true)
          const result = await requestPasswordReset(values.email)
          setPending(false)
          if (!result.ok) setError(result.message)
          else setNotice(result.notice ?? 'Check your email.')
        })}
      >
        <TextField
          {...register('email')}
          id="reset-email"
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
        />
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        {notice ? <p role="status" className="text-sm text-muted">{notice}</p> : null}
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
      <Link to="/sign-in" className="mt-6 inline-flex text-sm font-semibold text-brass">Back to sign in</Link>
    </div>
  )
}

function NewPassword() {
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, setPending] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirm: '' },
  })

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">New password</h1>
      <form
        className="mt-6 flex max-w-md flex-col gap-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setError(null)
          setPending(true)
          const result = await updatePassword(values.password)
          setPending(false)
          if (!result.ok) setError(result.message)
          else setSaved(true)
        })}
      >
        <TextField
          {...register('password')}
          id="new-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
        />
        <TextField
          {...register('confirm')}
          id="confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
        />
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-sm text-muted">Password saved.</p> : null}
        {saved ? null : (
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? 'Saving…' : 'Save password'}
          </Button>
        )}
      </form>
      <Link to="/account" className="mt-6 inline-flex text-sm font-semibold text-brass">Go to your account</Link>
    </div>
  )
}

function ExpiredLink() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Reset password</h1>
      <p className="mt-3 text-sm leading-6 text-muted">This link has expired.</p>
      <Link to="/reset-password" className="mt-6 inline-flex text-sm font-semibold text-brass">Request a new link</Link>
    </div>
  )
}

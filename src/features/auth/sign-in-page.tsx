import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { AuthForm } from '@/features/auth/auth-form'
import { useAuth } from '@/hooks/use-auth'
import { usePageTitle } from '@/hooks/use-page-title'
import { isAuth0Configured } from '@/lib/config'
import { finishSocialSignIn, startGoogleSignIn } from '@/services/social-auth'

function socialErrorFrom(state: unknown): string | null {
  if (!state || typeof state !== 'object' || !('socialError' in state)) return null
  const message = state.socialError
  return typeof message === 'string' && message ? message : null
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="size-4">
      <path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z" />
      <path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.9 10.7A5.4 5.4 0 0 1 3.6 9c0-.6.1-1.2.3-1.7V5H.9a9 9 0 0 0 0 8l3-2.3z" />
      <path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.4 1.3L15.1 2A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z" />
    </svg>
  )
}

function GoogleButton({ label }: { label: 'Sign in with Google' | 'Sign up with Google' }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="mt-6 max-w-md">
      <Button
        variant="secondary"
        className="w-full"
        disabled={pending}
        onClick={() => {
          setPending(true)
          setError(null)
          void startGoogleSignIn().catch(() => {
            setPending(false)
            setError('Google did not open. Try again.')
          })
        }}
      >
        <GoogleMark />
        {pending ? 'Opening Google…' : label}
      </Button>
      {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
    </div>
  )
}

export function SignInPage() {
  const [mode, setMode] = useState<'sign-in' | 'create'>('sign-in')
  usePageTitle(mode === 'create' ? 'Create account' : 'Sign in')
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const returning = params.has('code') && params.has('state')
  const socialError = socialErrorFrom(location.state)
  const googleReady = isAuth0Configured()
  const socialPending = returning

  useEffect(() => {
    const search = new URLSearchParams(location.search)
    if (search.has('error')) {
      navigate('/sign-in', {
        replace: true,
        state: {
          socialError: search.get('error') === 'access_denied'
            ? 'Google sign-in was cancelled.'
            : 'Google sign-in did not finish. Try again.',
        },
      })
      return
    }
    if (!search.has('code') || !search.has('state')) return
    let cancelled = false
    void finishSocialSignIn().then((result) => {
      if (cancelled) return
      if (result.ok) {
        navigate('/account', { replace: true })
        return
      }
      navigate('/sign-in', { replace: true, state: { socialError: result.message } })
    })
    return () => {
      cancelled = true
    }
  }, [location.search, navigate])

  if (auth.status === 'signed-in' && !socialPending) return <Navigate to="/account" replace />

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">{mode === 'create' ? 'Create account' : 'Sign in'}</h1>
      {socialPending ? <p className="mt-6 text-sm text-muted">Signing you in…</p> : (
        <>
          {googleReady ? <GoogleButton label={mode === 'create' ? 'Sign up with Google' : 'Sign in with Google'} /> : null}
          {socialError ? <p role="alert" className="mt-4 text-sm text-danger">{socialError}</p> : null}
          <AuthForm mode={mode} onMode={setMode} />
        </>
      )}
    </div>
  )
}

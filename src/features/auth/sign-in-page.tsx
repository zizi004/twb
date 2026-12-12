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

function GoogleButton() {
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
            setError('Google sign-in did not start. Try again.')
          })
        }}
      >
        {pending ? 'Opening Google…' : 'Continue with Google'}
      </Button>
      {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
      <p className="mt-4 text-center text-sm text-muted">or use email</p>
    </div>
  )
}

export function SignInPage() {
  usePageTitle('Sign in')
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
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        {googleReady
          ? 'Use your email and password, or continue with Google. Your library stays with your account.'
          : 'Use your email and password. Your library stays with your account.'}
      </p>
      {socialPending ? <p className="mt-6 text-sm text-muted">Signing you in…</p> : (
        <>
          {googleReady ? <GoogleButton /> : null}
          {socialError ? <p role="alert" className="mt-4 text-sm text-danger">{socialError}</p> : null}
          <AuthForm />
        </>
      )}
    </div>
  )
}

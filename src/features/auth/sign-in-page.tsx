import { Navigate } from 'react-router'
import { AuthForm } from '@/features/auth/auth-form'
import { useAuth } from '@/hooks/use-auth'
import { usePageTitle } from '@/hooks/use-page-title'

export function SignInPage() {
  usePageTitle('Sign in')
  const auth = useAuth()
  if (auth.status === 'signed-in') return <Navigate to="/account" replace />

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Use your email and password. Your library stays with your account.
      </p>
      <AuthForm />
    </div>
  )
}

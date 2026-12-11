import { Link } from 'react-router'
import { usePageTitle } from '@/hooks/use-page-title'

export function SignInPage() {
  usePageTitle('Sign in')

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Accounts open here. Your library, playlists, and follows stay with you.
      </p>
      <Link to="/" className="mt-6 inline-flex font-semibold text-brass">Continue listening</Link>
    </div>
  )
}

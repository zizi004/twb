import { Link } from 'react-router'
import { usePageTitle } from '@/hooks/use-page-title'
import { isSupabaseConfigured } from '@/lib/config'

export function SignInPage() {
  usePageTitle('Sign in')
  const configured = isSupabaseConfigured()

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      {configured ? (
        <p className="mt-3 text-sm leading-6 text-muted">
          Supabase keys are present, but account screens are not connected yet. Listening, saves, and playlists still stay on this device.
        </p>
      ) : (
        <p className="mt-3 text-sm leading-6 text-muted">
          No Supabase project is connected. You can listen, save audio, and make playlists in this browser. When a project is added, sign-in will live here and those saves can move to an account.
        </p>
      )}
      <p className="mt-3 text-sm leading-6 text-muted">
        There is no password form on this screen, because a form that cannot sign anyone in would look finished when it is not.
      </p>
      <Link to="/" className="mt-6 inline-flex font-semibold text-plum">Continue listening</Link>
    </div>
  )
}

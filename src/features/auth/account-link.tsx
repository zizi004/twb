import { Link } from 'react-router'
import { useAuth } from '@/hooks/use-auth'

export function AccountLink({ className }: { className?: string }) {
  const auth = useAuth()
  if (auth.status === 'signed-in') {
    return <Link to="/account" className={className}>{auth.displayName || 'Account'}</Link>
  }
  return <Link to="/sign-in" className={className}>Sign in</Link>
}

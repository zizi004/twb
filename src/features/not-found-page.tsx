import { Link } from 'react-router'
import { usePageTitle } from '@/hooks/use-page-title'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-sm leading-6 text-muted">That address is not part of TWB Sound.</p>
      <Link to="/" className="mt-6 inline-flex font-semibold text-brass">Go home</Link>
    </div>
  )
}

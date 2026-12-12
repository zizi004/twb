import { Suspense, useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { PlayerBar } from '@/components/audio/player-bar'
import { AdSlot } from '@/components/content/ad-slot'
import { BottomNav } from '@/components/layout/bottom-nav'
import { Sidebar } from '@/components/layout/sidebar'
import { PwaUpdate } from '@/components/pwa-update'
import { ThemeToggle } from '@/components/theme-toggle'
import { LoadingState } from '@/components/ui/loading-state'
import { AccountLink } from '@/features/auth/account-link'
import { useOnline } from '@/hooks/use-online'
import { usePlayerTransport } from '@/hooks/use-player'
import { cn } from '@/lib/utils'
import { getCatalogueVersion, subscribeCatalogue } from '@/services/catalogue'

export function AppShell() {
  const online = useOnline()
  const transport = usePlayerTransport()
  const catalogueVersion = useSyncExternalStore(subscribeCatalogue, getCatalogueVersion, getCatalogueVersion)
  const hasTrack = transport.queue.length > 0

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Sidebar />
      <div className="md:pl-60" data-catalogue={catalogueVersion}>
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-canvas px-4 py-3 md:px-8">
          <NavLink to="/" className="text-lg font-semibold text-brass md:hidden">TWB Sound</NavLink>
          <p className="hidden text-sm text-muted md:block">Christian audio, in one place.</p>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AccountLink className="text-sm font-semibold text-brass" />
          </div>
        </header>
        {!online ? (
          <p role="status" className="border-b border-line bg-soft px-4 py-3 text-sm leading-6 text-brass md:px-8">
            You are offline. Downloaded audio can still play. Other audio needs a connection.
            {' '}<Link to="/offline.html" className="font-semibold underline">Offline help</Link>
          </p>
        ) : null}
        <PwaUpdate />
        <main id="main" className={cn('px-4 py-6 md:px-8', hasTrack ? 'pb-64 md:pb-48' : 'pb-24 md:pb-10')}>
          <AdSlot />
          <Suspense fallback={<LoadingState label="Loading page" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 md:left-60">
        {hasTrack ? <PlayerBar /> : null}
        <BottomNav />
      </div>
    </div>
  )
}

export function RouteError() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-3 px-6">
      <h1 className="text-2xl font-semibold">This page could not be opened</h1>
      <p className="text-sm leading-6 text-muted">The last action failed. Go back home and try a different path.</p>
      <Link to="/" className="font-semibold text-brass">Back home</Link>
    </main>
  )
}

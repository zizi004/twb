import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import { AppShell, RouteError } from '@/components/layout/app-shell'
import { LoadingState } from '@/components/ui/loading-state'

function LoadingPage() {
  return <LoadingState label="Loading page" />
}

function page(importer: () => Promise<Record<string, unknown>>, name: string) {
  return async () => {
    const module = await importer()
    const Component = module[name]
    if (typeof Component !== 'function') throw new Error(`Missing page ${name}`)
    return { Component: Component as ComponentType }
  }
}

export const appRoutes: RouteObject[] = [
  {
    path: '/',
    Component: AppShell,
    errorElement: <RouteError />,
    children: [
      { index: true, HydrateFallback: LoadingPage, lazy: page(() => import('@/features/home/home-page'), 'HomePage') },
      { path: 'discover', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/discover/discover-page'), 'DiscoverPage') },
      { path: 'search', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/search/search-page'), 'SearchPage') },
      { path: 'identify', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/identify/identify-page'), 'IdentifyPage') },
      { path: 'charts', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/charts/charts-page'), 'ChartsPage') },
      { path: 'library', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/library/library-page'), 'LibraryPage') },
      { path: 'library/:playlistId', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/library/playlist-page'), 'PlaylistPage') },
      { path: 'listen/:trackId', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/listen/listen-page'), 'ListenPage') },
      { path: 'artists/:artistId', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/artists/artist-page'), 'ArtistPage') },
      { path: 'churches/:churchId', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/churches/church-page'), 'ChurchPage') },
      { path: 'sign-in', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/auth/sign-in-page'), 'SignInPage') },
      { path: 'reset-password', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/auth/reset-password-page'), 'ResetPasswordPage') },
      { path: 'account', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/auth/account-page'), 'AccountPage') },
      { path: 'studio', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/studio/studio-page'), 'StudioPage') },
      { path: 'studio/review', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/studio/review-page'), 'ReviewPage') },
      { path: 'studio/earnings', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/studio/earnings-page'), 'EarningsPage') },
      { path: 'admin', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/admin/admin-page'), 'AdminPage') },
      { path: '*', HydrateFallback: LoadingPage, lazy: page(() => import('@/features/not-found-page'), 'NotFoundPage') },
    ],
  },
]

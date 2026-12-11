import { createBrowserRouter, RouterProvider } from 'react-router'
import { appRoutes } from '@/app/router'
import { AppProviders } from '@/app/providers'
import { AppErrorBoundary } from '@/components/error-boundary'

const router = createBrowserRouter(appRoutes)

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </AppErrorBoundary>
  )
}

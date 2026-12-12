import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { createQueryClient } from '@/lib/query-client'
import { loadRemoteCatalogue } from '@/services/catalogue-remote'
import { startAuth } from '@/services/auth-store'

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient)
  useEffect(() => {
    const stop = startAuth()
    void loadRemoteCatalogue()
    return stop
  }, [])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

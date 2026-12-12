import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { createQueryClient } from '@/lib/query-client'
import { loadRemoteCatalogue } from '@/services/catalogue-remote'
import { loadListenCounts, loadPeriodPlays } from '@/services/listen-counts'
import { startAuth } from '@/services/auth-store'
import { startLibrarySync } from '@/services/library-sync'

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient)
  useEffect(() => {
    const stopAuth = startAuth()
    const stopLibrary = startLibrarySync()
    void loadRemoteCatalogue()
    void loadListenCounts()
    void loadPeriodPlays()
    return () => {
      stopLibrary()
      stopAuth()
    }
  }, [])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

import { useSyncExternalStore } from 'react'
import { getLibrarySync, subscribeLibrarySync } from '@/services/library-sync'
import { getLibrary, subscribeLibrary } from '@/services/library-store'

export function useLibrary() {
  return useSyncExternalStore(subscribeLibrary, getLibrary, getLibrary)
}

export function useLibrarySync() {
  return useSyncExternalStore(subscribeLibrarySync, getLibrarySync, getLibrarySync)
}

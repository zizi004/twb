import { useSyncExternalStore } from 'react'
import { getLibrary, subscribeLibrary } from '@/services/library-store'

export function useLibrary() {
  return useSyncExternalStore(subscribeLibrary, getLibrary, getLibrary)
}

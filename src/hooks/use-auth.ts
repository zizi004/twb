import { useSyncExternalStore } from 'react'
import { getAuth, subscribeAuth } from '@/services/auth-store'

export function useAuth() {
  return useSyncExternalStore(subscribeAuth, getAuth, getAuth)
}

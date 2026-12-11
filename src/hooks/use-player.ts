import { useSyncExternalStore } from 'react'
import { getClock, getTransport, subscribeClock, subscribeTransport } from '@/services/player-store'

export function usePlayerTransport() {
  return useSyncExternalStore(subscribeTransport, getTransport, getTransport)
}

export function usePlayerClock() {
  return useSyncExternalStore(subscribeClock, getClock, getClock)
}

import { artistName } from '@/services/catalogue'
import { playbackUrl } from '@/services/downloads'
import { notePlay } from '@/services/listen-counts'
import { getTrackPosition, rememberListen, rememberPosition } from '@/services/library-store'
import type { AudioItem } from '@/types/catalogue'

export type RepeatMode = 'off' | 'one' | 'all'

export type PlayerTransport = {
  queue: AudioItem[]
  index: number
  isPlaying: boolean
  playbackRate: number
  volume: number
  repeat: RepeatMode
  shuffle: boolean
  error: string | null
}

export type PlayerClock = {
  currentTime: number
  duration: number
}

const RATES = [0.75, 1, 1.25, 1.5, 2]

function initialTransport(): PlayerTransport {
  return {
    queue: [],
    index: 0,
    isPlaying: false,
    playbackRate: 1,
    volume: 1,
    repeat: 'off',
    shuffle: false,
    error: null,
  }
}

function initialClock(): PlayerClock {
  return { currentTime: 0, duration: 0 }
}

let transport = initialTransport()
let clock = initialClock()
const transportListeners = new Set<() => void>()
const clockListeners = new Set<() => void>()
let audio: HTMLAudioElement | null = null
let loadedId: string | null = null
let playToken = 0
let lastPositionWrite = 0

function emitTransport() {
  transportListeners.forEach((listener) => listener())
}

function emitClock() {
  clockListeners.forEach((listener) => listener())
}

function setTransport(patch: Partial<PlayerTransport>) {
  transport = { ...transport, ...patch }
  emitTransport()
}

function setClock(patch: Partial<PlayerClock>) {
  clock = { ...clock, ...patch }
  emitClock()
}

export function subscribeTransport(listener: () => void): () => void {
  transportListeners.add(listener)
  return () => transportListeners.delete(listener)
}

export function subscribeClock(listener: () => void): () => void {
  clockListeners.add(listener)
  return () => clockListeners.delete(listener)
}

export function getTransport(): PlayerTransport {
  return transport
}

export function getClock(): PlayerClock {
  return clock
}

export function currentTrack(): AudioItem | undefined {
  return transport.queue[transport.index]
}

function attach(element: HTMLAudioElement) {
  element.addEventListener('timeupdate', () => {
    setClock({
      currentTime: element.currentTime,
      duration: Number.isFinite(element.duration) ? element.duration : clock.duration,
    })
    const track = currentTrack()
    const now = Date.now()
    if (track && now - lastPositionWrite > 2000) {
      lastPositionWrite = now
      rememberPosition(track.id, element.currentTime)
    }
  })
  element.addEventListener('durationchange', () => {
    if (Number.isFinite(element.duration)) setClock({ duration: element.duration })
  })
  element.addEventListener('ended', () => {
    const track = currentTrack()
    if (track) rememberPosition(track.id, 0)
    if (transport.repeat === 'one' && track) {
      playTrack(track, transport.queue, { keepOrder: true })
      return
    }
    const next = transport.queue[transport.index + 1]
    if (next) {
      playTrack(next, transport.queue, { keepOrder: true })
      return
    }
    if (transport.repeat === 'all' && transport.queue[0]) {
      playTrack(transport.queue[0], transport.queue, { keepOrder: true })
      return
    }
    setTransport({ isPlaying: false })
  })
  element.addEventListener('error', () => {
    setTransport({
      isPlaying: false,
      error: 'This audio file could not be loaded. Try again in a moment.',
    })
  })
}

function getAudio(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null
  if (!audio) {
    audio = new Audio()
    audio.preload = 'metadata'
    attach(audio)
  }
  return audio
}

function orderedQueue(track: AudioItem, queue: AudioItem[] | undefined, keepOrder: boolean): AudioItem[] {
  const base = queue && queue.length > 0 ? queue.slice() : [track]
  if (!base.some((item) => item.id === track.id)) base.unshift(track)
  if (!transport.shuffle || keepOrder) return base
  const rest = base.filter((item) => item.id !== track.id)
  for (let index = rest.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    const current = rest[index]
    const other = rest[swap]
    if (!current || !other) continue
    rest[index] = other
    rest[swap] = current
  }
  return [track, ...rest]
}

export function playTrack(track: AudioItem, queue?: AudioItem[], options?: { keepOrder?: boolean; startAt?: number }) {
  const nextQueue = orderedQueue(track, queue, options?.keepOrder ?? false)
  const index = Math.max(0, nextQueue.findIndex((item) => item.id === track.id))
  const token = ++playToken
  setTransport({ queue: nextQueue, index, error: null, isPlaying: false })
  setClock({ currentTime: 0, duration: track.durationSeconds })

  const element = getAudio()
  if (!element) {
    setTransport({ error: 'This browser cannot play audio.', isPlaying: false })
    return
  }

  element.playbackRate = transport.playbackRate
  element.volume = transport.volume
  const startAt = options?.startAt
  const position = startAt ?? getTrackPosition(track.id)
  rememberListen(track.id, position)

  let started = false
  const begin = () => {
    if (started || token !== playToken) return
    started = true
    if (startAt != null) {
      element.currentTime = startAt
      setClock({ currentTime: startAt })
    } else if (position > 1 && Number.isFinite(element.duration) && position < element.duration - 1.5) {
      element.currentTime = position
      setClock({ currentTime: position })
    }
    void element.play().then(() => {
      if (token !== playToken) return
      notePlay(track.id)
      setTransport({ isPlaying: true, error: null })
    }).catch(() => {
      if (token !== playToken) return
      setTransport({
        isPlaying: false,
        error: 'Playback did not start. Press play to try again.',
      })
    })
  }

  if (loadedId !== track.id) {
    loadedId = track.id
    void playbackUrl(track.audioSrc).then((src) => {
      if (token !== playToken || loadedId !== track.id) return
      element.src = src
      element.addEventListener('loadedmetadata', begin, { once: true })
      if (element.readyState >= 1) begin()
    })
  } else if (element.readyState >= 1) {
    begin()
  }

  if (typeof MediaMetadata !== 'undefined' && navigator.mediaSession) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: artistName(track.artistId),
      album: 'TWB Sound',
    })
  }
}

export function togglePlayback() {
  const track = currentTrack()
  if (!track) return
  const element = getAudio()
  if (transport.isPlaying && element) {
    element.pause()
    rememberPosition(track.id, element.currentTime)
    setTransport({ isPlaying: false })
    return
  }
  playTrack(track, transport.queue, { keepOrder: true })
}

export function playFrom(track: AudioItem, seconds: number, queue?: AudioItem[]) {
  const element = getAudio()
  if (currentTrack()?.id === track.id && element && loadedId === track.id) {
    seekTo(seconds)
    if (!transport.isPlaying) {
      void element.play().then(() => {
        setTransport({ isPlaying: true, error: null })
      }).catch(() => {
        setTransport({ isPlaying: false, error: 'Playback did not start. Press play to try again.' })
      })
    }
    return
  }
  playTrack(track, queue, { startAt: seconds })
}

export function seekTo(seconds: number) {
  const element = getAudio()
  const track = currentTrack()
  if (!element || !track) return
  const next = Math.max(0, seconds)
  element.currentTime = next
  setClock({ currentTime: next })
  rememberPosition(track.id, next)
}

export function playNext() {
  const next = transport.queue[transport.index + 1]
  if (next) {
    playTrack(next, transport.queue, { keepOrder: true })
    return
  }
  if (transport.repeat === 'all' && transport.queue[0]) {
    playTrack(transport.queue[0], transport.queue, { keepOrder: true })
  }
}

export function playPrevious() {
  const element = getAudio()
  if (element && element.currentTime > 3) {
    element.currentTime = 0
    setClock({ currentTime: 0 })
    return
  }
  const previous = transport.queue[transport.index - 1]
  if (previous) playTrack(previous, transport.queue, { keepOrder: true })
}

export function cyclePlaybackRate() {
  const currentIndex = RATES.indexOf(transport.playbackRate as (typeof RATES)[number])
  const next = RATES[(currentIndex + 1) % RATES.length] ?? 1
  const element = getAudio()
  if (element) element.playbackRate = next
  setTransport({ playbackRate: next })
}

export function setVolume(volume: number) {
  const next = Math.min(1, Math.max(0, volume))
  const element = getAudio()
  if (element) element.volume = next
  setTransport({ volume: next })
}

export function cycleRepeat() {
  const order: RepeatMode[] = ['off', 'all', 'one']
  const next = order[(order.indexOf(transport.repeat) + 1) % order.length] ?? 'off'
  setTransport({ repeat: next })
}

export function toggleShuffle() {
  setTransport({ shuffle: !transport.shuffle })
}

export function resetPlayerForTests() {
  playToken += 1
  audio?.pause()
  loadedId = null
  transport = initialTransport()
  clock = initialClock()
  emitTransport()
  emitClock()
}

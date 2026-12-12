import { Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { TrackRow } from '@/components/content/track-row'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { usePageTitle } from '@/hooks/use-page-title'
import { formatTime } from '@/lib/utils'
import { getTrack, getTracks } from '@/services/catalogue'
import { matchMelody, type MelodyHit } from '@/services/melody/match'
import { notesFromPcm } from '@/services/melody/pitch'
import { wavFromPcm } from '@/services/melody/wav'
import { partitionWiderMatches, recognizeWider, type OutsideMatch } from '@/services/melody/wider'

const MAX_SECONDS = 12

type WiderNote = 'stayed' | 'named' | 'none' | 'unconnected' | 'unavailable'

type Status =
  | { kind: 'idle' }
  | { kind: 'recording' }
  | { kind: 'matching' }
  | { kind: 'ready'; wider: WiderNote }
  | { kind: 'empty'; wider: WiderNote }
  | { kind: 'blocked' }
  | { kind: 'unsupported' }
  | { kind: 'failed' }

function canRecord(): boolean {
  return typeof MediaRecorder !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
}

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

export function IdentifyPage() {
  usePageTitle('Identify a song')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [elapsed, setElapsed] = useState(0)
  const [hits, setHits] = useState<MelodyHit[]>([])
  const [outside, setOutside] = useState<OutsideMatch[]>([])
  const [brought, setBrought] = useState<string[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const discardRef = useRef(false)
  const mountedRef = useRef(true)
  const startedAt = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      discardRef.current = true
      if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop()
      stopStream(streamRef.current)
    }
  }, [])

  useEffect(() => {
    if (status.kind !== 'recording') return undefined
    const timer = window.setInterval(() => {
      const seconds = (performance.now() - startedAt.current) / 1000
      setElapsed(seconds)
      if (seconds >= MAX_SECONDS && recorderRef.current?.state === 'recording') recorderRef.current.stop()
    }, 200)
    const onHide = () => {
      if (!document.hidden) return
      discardRef.current = true
      recorderRef.current?.stop()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [status.kind])

  async function finish(blob: Blob) {
    if (!mountedRef.current) return
    setStatus({ kind: 'matching' })
    try {
      const context = new AudioContext()
      const decoded = await context.decodeAudioData(await blob.arrayBuffer())
      await context.close()
      const channel = decoded.getChannelData(0)
      const notes = notesFromPcm(channel, decoded.sampleRate)
      if (!mountedRef.current) return
      const local = matchMelody(notes).filter((hit) => getTrack(hit.trackId))
      const strong = local.some((hit) => hit.confidence >= 0.85)
      let wider: WiderNote = 'stayed'
      let named: OutsideMatch[] = []
      let fromWider: string[] = []
      if (!strong) {
        try {
          const result = await recognizeWider(wavFromPcm(channel, decoded.sampleRate))
          if (!mountedRef.current) return
          if (!result.connected) wider = 'unconnected'
          else {
            const split = partitionWiderMatches(result.matches, getTracks())
            fromWider = split.catalogueIds.filter((id) => !local.some((hit) => hit.trackId === id))
            for (const id of fromWider) local.push({ trackId: id, confidence: 0.9 })
            named = split.outside
            wider = named.length > 0 || fromWider.length > 0 ? 'named' : 'none'
          }
        } catch {
          if (!mountedRef.current) return
          wider = 'unavailable'
        }
      }
      setHits(local)
      setOutside(named)
      setBrought(fromWider)
      setStatus({ kind: local.length > 0 || named.length > 0 ? 'ready' : 'empty', wider })
    } catch {
      if (!mountedRef.current) return
      setHits([])
      setStatus({ kind: 'failed' })
    }
  }

  async function start() {
    if (!canRecord()) {
      setStatus({ kind: 'unsupported' })
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      discardRef.current = false
      streamRef.current = stream
      recorderRef.current = recorder
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      })
      recorder.addEventListener('stop', () => {
        stopStream(stream)
        streamRef.current = null
        recorderRef.current = null
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        chunksRef.current = []
        if (!mountedRef.current || discardRef.current) {
          if (mountedRef.current) {
            setStatus({ kind: 'idle' })
            setElapsed(0)
          }
          return
        }
        void finish(blob)
      })
      startedAt.current = performance.now()
      setElapsed(0)
      setHits([])
      setOutside([])
      setBrought([])
      recorder.start()
      setStatus({ kind: 'recording' })
    } catch (error) {
      stopStream(streamRef.current)
      const name = error instanceof DOMException ? error.name : ''
      if (name === 'NotAllowedError' || name === 'SecurityError') setStatus({ kind: 'blocked' })
      else if (name === 'NotFoundError') setStatus({ kind: 'unsupported' })
      else setStatus({ kind: 'failed' })
    }
  }

  function cancel() {
    discardRef.current = true
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop()
    else {
      stopStream(streamRef.current)
      setStatus({ kind: 'idle' })
      setElapsed(0)
    }
  }

  const results = hits.flatMap((hit) => {
    const item = getTrack(hit.trackId)
    return item ? [{ hit, item }] : []
  })

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">Identify a song</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Hum or sing a short melody. The microphone is used only while the recording indicator is on.
        The recording is compared with songs, hymns, and worship in this catalogue on this device.
        If nothing here is close, and a wider recognition service is connected, the clip is sent to name music outside this catalogue, then discarded.
        Otherwise it stays on this device.
      </p>
      <p className="mt-2 text-sm leading-6 text-muted">Up to {MAX_SECONDS} seconds.</p>

      <div className="mt-6 flex flex-col items-start gap-3">
        {status.kind === 'recording' ? (
          <>
            <p className="flex items-center gap-2 text-sm font-semibold text-brass" role="status">
              <span className="size-2.5 animate-pulse rounded-full bg-danger" aria-hidden="true" />
              Recording {formatTime(elapsed)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => recorderRef.current?.stop()}>Stop and identify</Button>
              <Button variant="secondary" onClick={cancel}>Cancel</Button>
            </div>
          </>
        ) : (
          <Button onClick={() => void start()} disabled={status.kind === 'matching'}>
            <Mic className="size-4" aria-hidden="true" />
            {status.kind === 'matching' ? 'Comparing the melody' : 'Start recording'}
          </Button>
        )}
      </div>

      {status.kind === 'unsupported' ? (
        <p className="mt-4 text-sm leading-6 text-danger" role="alert">
          This browser cannot record from the microphone. You can still search by title or lyrics.
        </p>
      ) : null}
      {status.kind === 'blocked' ? (
        <p className="mt-4 text-sm leading-6 text-danger" role="alert">
          Microphone access was blocked. Allow the microphone for this site, or search by title or lyrics.
        </p>
      ) : null}
      {status.kind === 'failed' ? (
        <p className="mt-4 text-sm leading-6 text-danger" role="alert">
          That recording could not be read. Try again, or search by title or lyrics.
        </p>
      ) : null}

      {status.kind === 'empty' ? (
        <div className="mt-6">
          <EmptyState
            title="No close melody"
            body={
              status.wider === 'none'
                ? 'Nothing in this catalogue or the wider humming catalogue sat close enough. Try a little more of the tune, or search by title.'
                : status.wider === 'unavailable'
                  ? 'This catalogue had no close melody, and the wider recognition service did not answer. Try again, or search by title.'
                  : 'Nothing in this catalogue sat close enough to that hum. A wider recognition service is not connected. Try a little more of the tune, or search by title.'
            }
            action={<Link to="/search" className="font-semibold text-brass">Search instead</Link>}
          />
        </div>
      ) : null}

      {status.kind === 'ready' && results.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">In this catalogue</h2>
          <p className="mt-1 text-sm text-muted">
            {status.wider === 'stayed'
              ? 'This catalogue was close enough, so the recording stayed on this device. Play a result to hear whether it is the song you meant.'
              : 'Play a result to hear whether it is the song you meant.'}
          </p>
          {status.wider === 'unavailable' ? (
            <p className="mt-1 text-sm text-muted">The wider recognition service did not answer.</p>
          ) : null}
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {results.map(({ hit, item }) => (
              <TrackRow
                key={hit.trackId}
                item={item}
                queue={results.map((entry) => entry.item)}
                meta={hit.confidence >= 0.85 ? 'Close match' : 'Possible match'}
                detail={brought.includes(hit.trackId) ? 'Named outside this catalogue, and it is already here' : `${Math.round(hit.confidence * 100)}% fit with the catalogue melody`}
              />
            ))}
          </div>
        </section>
      ) : null}

      {status.kind === 'ready' && outside.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Outside this catalogue</h2>
          <p className="mt-1 text-sm text-muted">
            These names come from a wider humming catalogue. They are not in TWB Sound, so they cannot be played here.
          </p>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {outside.map((match) => (
              <li key={match.title} className="px-4 py-3">
                <p className="font-semibold">{match.title}</p>
                <p className="mt-1 text-sm text-muted">{match.artist}</p>
                <p className="mt-1 text-sm text-muted">{Math.round(match.score * 100)}% fit</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

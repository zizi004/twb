import { useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { getDownloads, isDownloaded, removeDownload, saveDownload, subscribeDownloads, type DownloadProgress } from '@/services/downloads'
import type { AudioItem } from '@/types/catalogue'

export function DownloadButton({ item }: { item: AudioItem }) {
  const downloads = useSyncExternalStore(subscribeDownloads, getDownloads, getDownloads)
  const saved = downloads.some((record) => record.trackId === item.id) || isDownloaded(item.id)
  const [pending, setPending] = useState(false)
  const [progress, setProgress] = useState<DownloadProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const percent = progress?.total ? Math.min(100, Math.round((progress.loaded / progress.total) * 100)) : null
  const label = pending
    ? percent === null ? 'Saving…' : `Saving ${percent}%`
    : error
      ? 'Try again'
      : saved
        ? 'Remove download'
        : 'Download'

  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        variant="secondary"
        disabled={pending}
        aria-busy={pending}
        onClick={() => {
          setError(null)
          setProgress(null)
          setPending(true)
          const action = saved ? removeDownload(item.id) : saveDownload(item, setProgress).then((result) => {
            if (!result.ok) setError(result.message)
          })
          void action.finally(() => {
            setPending(false)
            setProgress(null)
          })
        }}
      >
        {label}
      </Button>
      {error ? <span role="alert" className="text-sm text-danger">{error}</span> : null}
    </span>
  )
}

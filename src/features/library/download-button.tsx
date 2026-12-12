import { useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { getDownloads, isDownloaded, removeDownload, saveDownload, subscribeDownloads } from '@/services/downloads'
import type { AudioItem } from '@/types/catalogue'

export function DownloadButton({ item }: { item: AudioItem }) {
  const downloads = useSyncExternalStore(subscribeDownloads, getDownloads, getDownloads)
  const saved = downloads.some((record) => record.trackId === item.id) || isDownloaded(item.id)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <span className="inline-flex flex-col gap-1">
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => {
          setError(null)
          setPending(true)
          const action = saved ? removeDownload(item.id) : saveDownload(item).then((result) => {
            if (!result.ok) setError(result.message)
          })
          void action.finally(() => setPending(false))
        }}
      >
        {saved ? 'Remove download' : 'Download'}
      </Button>
      {error ? <span role="alert" className="text-sm text-danger">{error}</span> : null}
    </span>
  )
}

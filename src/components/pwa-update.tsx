import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'

export function PwaUpdate() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-lavender px-4 py-3 md:px-8">
      <p className="text-sm text-plum">A new version of TWB Sound is ready.</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => void updateServiceWorker(true)}>Update</Button>
        <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>Not now</Button>
      </div>
    </div>
  )
}

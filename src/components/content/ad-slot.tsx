import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { X } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { isSupabaseConfigured } from '@/lib/config'
import { loadAds, type AdRow } from '@/services/admin'
import { adIsDue, safeAdLink, seesAds } from '@/services/admin-rules'

let visit = 0
let lastPath = ''
let dismissedVisit = 0

function notePath(path: string): number {
  if (path !== lastPath) {
    lastPath = path
    visit += 1
  }
  return visit
}

export function AdSlot() {
  const auth = useAuth()
  const location = useLocation()
  const currentVisit = notePath(location.pathname)
  const [closedVisit, setClosedVisit] = useState(0)
  const [ads, setAds] = useState<AdRow[]>([])
  const due = seesAds(auth.plan, auth.role) && isSupabaseConfigured() && adIsDue(currentVisit, Math.max(dismissedVisit, closedVisit))

  useEffect(() => {
    if (!due) return
    let cancel = false
    void loadAds().then((rows) => {
      if (!cancel) setAds(rows.filter((row) => row.active))
    })
    return () => {
      cancel = true
    }
  }, [due])

  if (!due || ads.length === 0) return null
  const ad = ads[(currentVisit - 1) % ads.length]
  if (!ad) return null
  const link = safeAdLink(ad.destination)

  return (
    <aside className="mb-6 overflow-hidden rounded-2xl border border-line bg-surface" aria-label="Advertisement">
      <div className="flex items-center justify-between gap-3 px-4 py-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Advertisement</p>
        <button
          type="button"
          className="inline-flex size-9 items-center justify-center rounded-full text-muted hover:bg-soft hover:text-ink"
          aria-label="Close advertisement"
          onClick={() => {
            dismissedVisit = currentVisit
            setClosedVisit(currentVisit)
          }}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <AdBody ad={ad} link={link} />
    </aside>
  )
}

function AdBody({ ad, link }: { ad: AdRow; link: string | null }) {
  const picture = (
    <>
      <img src={ad.imagePath} alt="" className="aspect-[16/7] w-full object-cover" />
      <div className="px-4 py-3">
        <p className="font-semibold">{ad.title}</p>
        {ad.body ? <p className="mt-1 text-sm leading-6 text-muted">{ad.body}</p> : null}
      </div>
    </>
  )
  if (!link) return picture
  return (
    <a href={link} target="_blank" rel="noreferrer" className="block hover:bg-canvas">
      {picture}
    </a>
  )
}

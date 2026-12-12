import { initials } from '@/lib/utils'

const portraits: Record<string, string> = {
  'amara-cole': '/artists/amara-cole.jpg',
  'mercy-lane-choir': '/artists/mercy-lane-choir.jpg',
  'grace-ibekwe': '/artists/grace-ibekwe.jpg',
  'elias-ward': '/artists/elias-ward.jpg',
  'ada-mensah': '/artists/ada-mensah.jpg',
}

export function ArtistPortrait({ artistId, name, className }: { artistId: string; name: string; className?: string }) {
  const frame = `shrink-0 rounded-full ${className ?? ''}`
  const src = portraits[artistId]
  if (src) {
    return <img src={src} alt="" aria-hidden="true" className={`block object-cover ${frame}`} />
  }
  return (
    <span aria-hidden="true" className={`flex items-center justify-center bg-soft font-semibold text-brass ${frame}`}>
      {initials(name)}
    </span>
  )
}

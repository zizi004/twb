const palettes = [
  ['#40217C', '#F0EAFE'],
  ['#6D3CC8', '#E7DFFB'],
  ['#2C1658', '#F4EEFF'],
  ['#5A348F', '#FFFFFF'],
] as const

function paletteIndex(seed: string): number {
  let hash = 0
  for (const char of seed) hash = (hash + char.charCodeAt(0)) % palettes.length
  return hash
}

export function CoverArt({ seed, className }: { seed: string; className?: string }) {
  const palette = palettes[paletteIndex(seed)] ?? palettes[0]
  const [background, foreground] = palette
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" className={className}>
      <rect width="80" height="80" fill={background} />
      <circle cx="58" cy="20" r="10" fill={foreground} />
      <path d="M14 48c12-10 18-10 30 0s18 10 22 0" fill="none" stroke={foreground} strokeWidth="3" strokeLinecap="round" />
      <path d="M14 60c12-8 18-8 30 0s18 8 22 0" fill="none" stroke={foreground} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

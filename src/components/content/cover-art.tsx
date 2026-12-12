const palettes = [
  ['#1C140A', '#E4C48A'],
  ['#3A2A18', '#F6F0E6'],
  ['#241C14', '#C6A36A'],
  ['#4A3420', '#F3EEE6'],
] as const

const covers: Record<string, string> = {
  'quiet-harbor': '/covers/quiet-harbor.jpg',
  'morning-mercy': '/covers/morning-mercy.jpg',
  'lamp-for-the-path': '/covers/lamp-for-the-path.jpg',
  'we-bring-our-thanks': '/covers/we-bring-our-thanks.jpg',
  'still-small-voice': '/covers/still-small-voice.jpg',
  'tiens-moi-dans-la-paix': '/covers/tiens-moi-dans-la-paix.jpg',
  'courage-for-the-next-step': '/covers/courage-for-the-next-step.jpg',
  'a-word-for-weary-hearts': '/covers/a-word-for-weary-hearts.jpg',
  'forgiveness-at-the-table': '/covers/forgiveness-at-the-table.jpg',
  'learning-to-wait': '/covers/learning-to-wait.jpg',
  'held-in-the-quiet': '/covers/held-in-the-quiet.jpg',
  'rivers-of-mercy': '/covers/rivers-of-mercy.jpg',
  'worthy-of-praise': '/covers/worthy-of-praise.jpg',
  'great-is-your-love': '/covers/great-is-your-love.jpg',
  'here-in-your-presence': '/covers/here-in-your-presence.jpg',
}

function paletteIndex(seed: string): number {
  let hash = 0
  for (const char of seed) hash = (hash + char.charCodeAt(0)) % palettes.length
  return hash
}

function coverSrc(seed: string): string | undefined {
  if (covers[seed]) return covers[seed]
  if (seed.startsWith('held-in-the-quiet')) return covers['held-in-the-quiet']
  return undefined
}

export function CoverArt({ seed, className }: { seed: string; className?: string }) {
  const src = coverSrc(seed)
  if (src) {
    return <img src={src} alt="" aria-hidden="true" className={`block object-cover ${className ?? ''}`} />
  }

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

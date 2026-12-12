export type OutsideMatch = {
  title: string
  artist: string
  score: number
}

export type WiderResult =
  | { connected: false }
  | { connected: true; matches: OutsideMatch[] }

function clean(value: string, max: number): string {
  let text = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 || char === '<' || char === '>') continue
    text += char
  }
  return text.trim().slice(0, max)
}

function normalizeTitle(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

/** A wider name that is already in this catalogue becomes a playable track. */
export function partitionWiderMatches(
  matches: OutsideMatch[],
  tracks: { id: string; title: string }[],
): { catalogueIds: string[]; outside: OutsideMatch[] } {
  const byTitle = new Map(tracks.map((track) => [normalizeTitle(track.title), track.id]))
  const catalogueIds: string[] = []
  const outside: OutsideMatch[] = []
  const seen = new Set<string>()
  for (const match of matches) {
    const key = normalizeTitle(match.title)
    if (!key || seen.has(key)) continue
    seen.add(key)
    const catalogueId = byTitle.get(key)
    if (catalogueId) catalogueIds.push(catalogueId)
    else outside.push(match)
  }
  return { catalogueIds, outside }
}

export async function recognizeWider(wav: Uint8Array): Promise<WiderResult> {
  const response = await fetch('/.netlify/functions/recognize-hum', {
    method: 'POST',
    headers: { 'content-type': 'audio/wav' },
    body: new Blob([Uint8Array.from(wav)], { type: 'audio/wav' }),
  })
  if (response.status === 503) return { connected: false }
  const payload = await response.json() as { matches?: OutsideMatch[]; message?: string }
  if (!response.ok || !Array.isArray(payload.matches)) {
    throw new Error(clean(payload.message ?? '', 160) || 'The wider recognition service did not answer.')
  }
  return {
    connected: true,
    matches: payload.matches.flatMap((match) => {
      const title = clean(String(match.title ?? ''), 120)
      const artist = clean(String(match.artist ?? ''), 120)
      const score = Number(match.score)
      if (!title || !Number.isFinite(score)) return []
      return [{ title, artist: artist || 'Unknown artist', score: Math.max(0, Math.min(1, score)) }]
    }),
  }
}

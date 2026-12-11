import { getTrack, getTracks } from '@/services/catalogue'
import type { AudioItem, LibraryState } from '@/types/catalogue'

export type Recommendation = {
  item: AudioItem
  reason: string
}

const STARTER_IDS = ['quiet-harbor', 'a-word-for-weary-hearts', 'morning-mercy', 'learning-to-wait']

/**
 * Reasons come from the listener's on-device history and saves.
 * A new listener gets a fixed starter list. Nothing here calls an AI model.
 */
export function recommendForListener(library: LibraryState, limit = 4): Recommendation[] {
  const picked: Recommendation[] = []
  const used = new Set<string>()
  const recent = library.history[0] ? getTrack(library.history[0].trackId) : undefined
  const saved = library.favoriteIds[0] ? getTrack(library.favoriteIds[0]) : undefined

  const add = (item: AudioItem | undefined, reason: string) => {
    if (!item || used.has(item.id) || picked.length >= limit) return
    used.add(item.id)
    picked.push({ item, reason })
  }

  if (saved) {
    const topic = saved.topics[0]
    if (topic) {
      for (const item of getTracks()) {
        if (item.id === saved.id || !item.topics.includes(topic)) continue
        add(item, `Because you saved "${saved.title}", which shares the topic ${topic}.`)
      }
    }
  }

  if (recent) {
    for (const item of getTracks()) {
      if (item.id === recent.id || item.artistId !== recent.artistId) continue
      add(item, `Because you listened to "${recent.title}".`)
    }
  }

  for (const id of STARTER_IDS) {
    add(getTrack(id), 'A good place to start in the sample catalogue.')
  }

  return picked
}

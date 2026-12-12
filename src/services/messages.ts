import { messages } from '@/data/messages'
import type { MessageRecord } from '@/types/catalogue'

export function getMessage(audioId: string): MessageRecord | undefined {
  return messages.find((message) => message.audioId === audioId)
}

export function activeChapterIndex(chapters: MessageRecord['chapters'], seconds: number): number {
  let active = 0
  chapters.forEach((chapter, index) => {
    if (seconds >= chapter.startSeconds) active = index
  })
  return active
}

import { describe, expect, it } from 'vitest'
import { audioFileError, canSubmitAudio, centsFromAmount, draftUpdate, formatRecordedAmount, slugId, splitList } from '@/services/studio-rules'

describe('studio rules', () => {
  it('lets creators, churches, and admins submit audio', () => {
    expect(canSubmitAudio('listener')).toBe(false)
    expect(canSubmitAudio('creator')).toBe(true)
    expect(canSubmitAudio('church')).toBe(true)
    expect(canSubmitAudio('admin')).toBe(true)
    expect(canSubmitAudio(null)).toBe(false)
  })

  it('builds a short id and keeps lists tidy', () => {
    expect(slugId('Quiet Harbor!')).toBe('quiet-harbor')
    expect(splitList('Peace, peace; Hope', 8)).toEqual(['Peace', 'Hope'])
  })

  it('rejects an audio file that is too large or the wrong type', () => {
    expect(audioFileError(null)).toMatch(/choose/i)
    expect(audioFileError({ name: 'talk.txt', type: 'text/plain', size: 100 })).toMatch(/wav/i)
    expect(audioFileError({ name: 'talk.mp3', type: 'audio/mpeg', size: 9 * 1024 * 1024 })).toMatch(/8 MB/)
    expect(audioFileError({ name: 'talk.mp3', type: 'audio/mpeg', size: 1000 })).toBeNull()
  })

  it('keeps a correction on the draft and drops empty words', () => {
    expect(draftUpdate({
      title: '  Harbor ',
      description: 'A short song',
      language: 'English',
      speaker: ' ',
      topics: 'Peace, peace',
      scripture: '',
      lyrics: '  ',
    })).toEqual({
      title: 'Harbor',
      description: 'A short song',
      language: 'English',
      speaker: null,
      topics: ['Peace'],
      scripture: [],
      lyrics: null,
      status: 'draft',
    })
    expect(draftUpdate({
      title: '',
      description: 'A short song',
      language: 'English',
      speaker: '',
      topics: '',
      scripture: '',
      lyrics: '',
    })).toBeNull()
  })

  it('formats a recorded amount without treating it as a payout', () => {
    expect(centsFromAmount(12.5)).toBe(1250)
    expect(centsFromAmount(-1)).toBeNull()
    expect(formatRecordedAmount(1250, 'USD')).toMatch(/12\.50/)
  })
})

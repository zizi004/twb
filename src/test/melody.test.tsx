import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { melodyScores } from '@/data/melody-scores.mjs'
import { matchMelody } from '@/services/melody/match'
import { notesFromPcm } from '@/services/melody/pitch'
import { renderAt } from '@/test/render'

const SCALE = [0, 2, 4, 5, 7, 9, 11]

function midiFor(id: string): number[] {
  const score = melodyScores.find((entry) => entry.id === id)
  if (!score) throw new Error(`Missing melody ${id}`)
  return score.notes.map((degree) => {
    const octave = Math.floor(degree / 7)
    const step = ((degree % 7) + 7) % 7
    return score.root + (SCALE[step] ?? 0) + octave * 12
  })
}

function tone(midi: number, seconds: number, rate: number): Float32Array {
  const length = Math.floor(seconds * rate)
  const samples = new Float32Array(length)
  const frequency = 440 * 2 ** ((midi - 69) / 12)
  for (let i = 0; i < length; i += 1) {
    const attack = Math.min(1, i / (rate * 0.02))
    const release = Math.min(1, (length - i) / (rate * 0.04))
    samples[i] = Math.sin((2 * Math.PI * frequency * i) / rate) * 0.4 * Math.min(attack, release)
  }
  return samples
}

function sing(notes: number[]): Float32Array {
  const rate = 22050
  const pieces = notes.map((note) => tone(note, 0.42, rate))
  const total = pieces.reduce((sum, piece) => sum + piece.length, 0)
  const samples = new Float32Array(total)
  let offset = 0
  for (const piece of pieces) {
    samples.set(piece, offset)
    offset += piece.length
  }
  return samples
}

describe('melody matching', () => {
  it('identifies a catalogue melody and ignores the starting pitch', () => {
    const quiet = midiFor('quiet-harbor')
    const hits = matchMelody(quiet)
    expect(hits[0]?.trackId).toBe('quiet-harbor')
    expect(hits[0]?.confidence).toBeGreaterThan(0.85)

    const higher = quiet.map((note) => note + 5)
    expect(matchMelody(higher)[0]?.trackId).toBe('quiet-harbor')
  })

  it('keeps two different songs apart', () => {
    expect(matchMelody(midiFor('morning-mercy'))[0]?.trackId).toBe('morning-mercy')
    expect(matchMelody(midiFor('courage-for-the-next-step'))[0]?.trackId).toBe('courage-for-the-next-step')
  })

  it('matches a short opening without guessing a sermon', () => {
    const opening = matchMelody(midiFor('quiet-harbor').slice(0, 8))
    expect(opening[0]?.trackId).toBe('quiet-harbor')
    expect(matchMelody(midiFor('a-word-for-weary-hearts')).some((hit) => hit.trackId === 'a-word-for-weary-hearts')).toBe(false)
  })

  it('refuses a contour that is too short or unrelated', () => {
    expect(matchMelody([60, 62, 64])).toEqual([])
    expect(matchMelody([60, 72, 61, 73, 62, 74, 63, 75])).toEqual([])
  })

  it('hears a sung catalogue melody', () => {
    const heard = notesFromPcm(sing(midiFor('lamp-for-the-path')), 22050)
    expect(matchMelody(heard)[0]?.trackId).toBe('lamp-for-the-path')
  })

  it('explains the microphone and stays usable when recording is unavailable', async () => {
    const user = userEvent.setup()
    renderAt('/identify')
    expect(await screen.findByRole('heading', { name: 'Identify a song' })).toBeInTheDocument()
    expect(screen.getByText(/on this device/i)).toBeInTheDocument()
    expect(screen.getByText(/otherwise it stays on this device/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start recording' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot record/i)
  })
})

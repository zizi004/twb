import { melodyScores } from '@/data/melody-scores.mjs'

const SCALE = [0, 2, 4, 5, 7, 9, 11]
const MIN_INTERVALS = 4
const MAX_ERROR = 0.8

export type MelodyHit = {
  trackId: string
  confidence: number
}

type Score = {
  id: string
  kind: string
  root: number
  notes: number[]
}

const songKinds = new Set(['song', 'hymn', 'worship'])

function degreeToMidi(root: number, degree: number): number {
  const octave = Math.floor(degree / 7)
  const step = ((degree % 7) + 7) % 7
  return root + (SCALE[step] ?? 0) + octave * 12
}

export function intervalsFromNotes(notes: number[]): number[] {
  const intervals: number[] = []
  for (let i = 1; i < notes.length; i += 1) {
    intervals.push(Math.round((notes[i] ?? 0) - (notes[i - 1] ?? 0)))
  }
  return intervals
}

function referenceIntervals(score: Score): number[] {
  const midi = score.notes.map((degree) => degreeToMidi(score.root, degree))
  return intervalsFromNotes(midi)
}

function meanAbs(left: number[], right: number[]): number {
  let total = 0
  for (let i = 0; i < left.length; i += 1) total += Math.abs((left[i] ?? 0) - (right[i] ?? 0))
  return total / left.length
}

function windowedError(query: number[], reference: number[]): number {
  const shorter = query.length <= reference.length ? query : reference
  const longer = query.length <= reference.length ? reference : query
  let best = Number.POSITIVE_INFINITY
  const last = longer.length - shorter.length
  for (let start = 0; start <= last; start += 1) {
    best = Math.min(best, meanAbs(shorter, longer.slice(start, start + shorter.length)))
  }
  return best
}

function dtwMean(query: number[], reference: number[]): number {
  const rows = query.length
  const cols = reference.length
  const cost = Array.from({ length: rows + 1 }, () => new Float64Array(cols + 1).fill(Number.POSITIVE_INFINITY))
  const steps = Array.from({ length: rows + 1 }, () => new Uint16Array(cols + 1))
  cost[0]![0] = 0
  for (let i = 1; i <= rows; i += 1) {
    for (let j = 1; j <= cols; j += 1) {
      const step = Math.abs((query[i - 1] ?? 0) - (reference[j - 1] ?? 0))
      const choices = [
        { total: cost[i - 1]![j - 1]!, count: steps[i - 1]![j - 1]! },
        { total: cost[i - 1]![j]!, count: steps[i - 1]![j]! },
        { total: cost[i]![j - 1]!, count: steps[i]![j - 1]! },
      ]
      let best = choices[0]!
      for (const choice of choices) {
        if (choice.total < best.total) best = choice
      }
      cost[i]![j] = best.total + step
      steps[i]![j] = best.count + 1
    }
  }
  const path = steps[rows]![cols]! || 1
  return cost[rows]![cols]! / path
}

function contour(intervals: number[]): number[] {
  return intervals.filter((interval) => interval !== 0)
}

function alignmentError(query: number[], reference: number[]): number {
  const windowed = windowedError(query, reference)
  if (Math.abs(query.length - reference.length) > 3) return windowed
  return Math.min(windowed, dtwMean(query, reference))
}

function confidenceFor(error: number): number {
  return Math.max(0, Math.min(1, 1 - error / 1.7))
}

/**
 * Compares a hummed pitch contour with songs, hymns, and worship in this catalogue.
 * The match ignores the starting note, so a higher or lower hum can still fit.
 * A weak contour returns no hits instead of a guessed song.
 */
export function matchMelody(notes: number[]): MelodyHit[] {
  const query = contour(intervalsFromNotes(notes))
  if (query.length < MIN_INTERVALS) return []
  const hits: MelodyHit[] = []
  for (const score of melodyScores as Score[]) {
    if (!songKinds.has(score.kind)) continue
    const error = alignmentError(query, contour(referenceIntervals(score)))
    if (error > MAX_ERROR) continue
    hits.push({ trackId: score.id, confidence: confidenceFor(error) })
  }
  return hits.sort((a, b) => b.confidence - a.confidence).slice(0, 3)
}

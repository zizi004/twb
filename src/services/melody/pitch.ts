const ANALYSIS_RATE = 16000
const FRAME = 1024
const HOP = 256
const MIN_HZ = 80
const MAX_HZ = 900

function downsample(samples: Float32Array, fromRate: number): Float32Array {
  if (fromRate <= ANALYSIS_RATE + 1) return samples
  const ratio = fromRate / ANALYSIS_RATE
  const length = Math.floor(samples.length / ratio)
  const out = new Float32Array(length)
  for (let i = 0; i < length; i += 1) {
    const start = Math.floor(i * ratio)
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio))
    let sum = 0
    for (let j = start; j < end; j += 1) sum += samples[j] ?? 0
    out[i] = sum / Math.max(1, end - start)
  }
  return out
}

function yinPitch(frame: Float32Array, sampleRate: number): number {
  const tauMin = Math.max(2, Math.floor(sampleRate / MAX_HZ))
  const tauMax = Math.min(frame.length - 2, Math.floor(sampleRate / MIN_HZ))
  if (tauMax <= tauMin) return 0
  const diff = new Float32Array(tauMax + 1)
  for (let tau = 1; tau <= tauMax; tau += 1) {
    let sum = 0
    const limit = frame.length - tau
    for (let i = 0; i < limit; i += 1) {
      const delta = (frame[i] ?? 0) - (frame[i + tau] ?? 0)
      sum += delta * delta
    }
    diff[tau] = sum
  }
  const cmnd = new Float32Array(tauMax + 1)
  cmnd[0] = 1
  let running = 0
  for (let tau = 1; tau <= tauMax; tau += 1) {
    running += diff[tau] ?? 0
    cmnd[tau] = running === 0 ? 1 : ((diff[tau] ?? 0) * tau) / running
  }
  let tau = tauMin
  while (tau <= tauMax && (cmnd[tau] ?? 1) > 0.18) tau += 1
  if (tau > tauMax || tau <= 1) return 0
  const previous = cmnd[tau - 1] ?? 1
  const current = cmnd[tau] ?? 1
  const next = cmnd[tau + 1] ?? 1
  const denominator = previous - 2 * current + next
  const shift = denominator === 0 ? 0 : (previous - next) / (2 * denominator)
  const better = tau + Math.max(-1, Math.min(1, shift))
  return sampleRate / better
}

function foldOctaveErrors(notes: number[]): number[] {
  if (notes.length === 0) return []
  const folded = [notes[0] ?? 0]
  for (let i = 1; i < notes.length; i += 1) {
    let note = notes[i] ?? 0
    const previous = folded[i - 1] ?? note
    while (note - previous >= 10) note -= 12
    while (previous - note >= 10) note += 12
    folded.push(note)
  }
  return folded
}

/** Turns a microphone clip into MIDI note numbers. Silence returns an empty list. */
export function notesFromPcm(samples: Float32Array, sampleRate: number): number[] {
  const audio = downsample(samples, sampleRate)
  let peak = 0
  for (let i = 0; i < audio.length; i += 1) peak = Math.max(peak, Math.abs(audio[i] ?? 0))
  if (peak < 0.008) return []
  const gate = peak * 0.2
  const minFrames = 5
  const pitches: number[] = []
  for (let start = 0; start + FRAME < audio.length; start += HOP) {
    const frame = audio.subarray(start, start + FRAME)
    let energy = 0
    for (let i = 0; i < frame.length; i += 1) energy += (frame[i] ?? 0) ** 2
    const rms = Math.sqrt(energy / frame.length)
    pitches.push(rms < gate ? 0 : yinPitch(frame, ANALYSIS_RATE))
  }

  const notes: number[] = []
  let runMidi = 0
  let runLength = 0
  const commit = () => {
    if (runLength >= minFrames) notes.push(Math.round(runMidi))
    runLength = 0
  }
  for (const hz of pitches) {
    if (hz <= 0) {
      commit()
      continue
    }
    const midi = 69 + 12 * Math.log2(hz / 440)
    if (runLength === 0) {
      runMidi = midi
      runLength = 1
      continue
    }
    if (Math.abs(midi - runMidi) <= 0.7) {
      runMidi = (runMidi * runLength + midi) / (runLength + 1)
      runLength += 1
      continue
    }
    commit()
    runMidi = midi
    runLength = 1
  }
  commit()
  return foldOctaveErrors(notes)
}

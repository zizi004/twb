const TARGET_RATE = 16_000
const MAX_SECONDS = 12

function writeText(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i))
}

function downsample(samples: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate <= toRate) return samples
  const ratio = fromRate / toRate
  const length = Math.floor(samples.length / ratio)
  const output = new Float32Array(length)
  for (let i = 0; i < length; i += 1) {
    const start = Math.floor(i * ratio)
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio))
    let total = 0
    let count = 0
    for (let j = start; j < end; j += 1) {
      total += samples[j] ?? 0
      count += 1
    }
    output[i] = count > 0 ? total / count : 0
  }
  return output
}

/** A short mono WAV the recognition service can read. Longer audio is cut at 12 seconds. */
export function wavFromPcm(samples: Float32Array, sampleRate: number): Uint8Array {
  const rate = sampleRate > 0 ? sampleRate : TARGET_RATE
  const reduced = downsample(samples, rate, TARGET_RATE)
  const max = TARGET_RATE * MAX_SECONDS
  const clipped = reduced.length > max ? reduced.subarray(0, max) : reduced
  const dataBytes = clipped.length * 2
  const buffer = new ArrayBuffer(44 + dataBytes)
  const view = new DataView(buffer)
  writeText(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  writeText(view, 8, 'WAVE')
  writeText(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, TARGET_RATE, true)
  view.setUint32(28, TARGET_RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeText(view, 36, 'data')
  view.setUint32(40, dataBytes, true)
  let offset = 44
  for (let i = 0; i < clipped.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, clipped[i] ?? 0))
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
    offset += 2
  }
  return new Uint8Array(buffer)
}

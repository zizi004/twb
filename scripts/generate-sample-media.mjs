/**
 * Creates original demo audio and app icons.
 * These files are sample media for TWB Sound, not commercial recordings.
 * Run with: npm run generate:samples
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SAMPLE_RATE = 22050
const DURATION = 8
const SCALE = [0, 2, 4, 5, 7, 9, 11]

const pieces = [
  { file: 'quiet-harbor.wav', root: 60, step: 0.42, melodyGain: 0.16, droneGain: 0.045, notes: [0, 2, 4, 5, 4, 2, 0, 4, 5, 7, 5, 4, 2, 0, 2, 0] },
  { file: 'morning-mercy.wav', root: 65, step: 0.48, melodyGain: 0.15, droneGain: 0.04, notes: [4, 4, 5, 4, 2, 0, 2, 4, 5, 5, 4, 2, 0, 2, 4, 2] },
  { file: 'lamp-for-the-path.wav', root: 57, step: 0.5, melodyGain: 0.15, droneGain: 0.04, notes: [0, 0, 4, 4, 5, 4, 2, 2, 0, 4, 7, 4, 2, 0, 4, 0] },
  { file: 'we-bring-our-thanks.wav', root: 62, step: 0.36, melodyGain: 0.16, droneGain: 0.04, notes: [7, 7, 5, 4, 2, 4, 5, 4, 2, 0, 2, 4, 5, 4, 2, 0] },
  { file: 'still-small-voice.wav', root: 60, step: 0.55, melodyGain: 0.13, droneGain: 0.05, notes: [4, 2, 0, 2, 4, 5, 4, 2, 0, 4, 2, 0, 2, 0] },
  { file: 'tiens-moi-dans-la-paix.wav', root: 58, step: 0.5, melodyGain: 0.14, droneGain: 0.045, notes: [0, 2, 4, 2, 0, 5, 4, 2, 0, 2, 4, 5, 4, 2, 0, 0] },
  { file: 'courage-for-the-next-step.wav', root: 64, step: 0.34, melodyGain: 0.16, droneGain: 0.04, notes: [0, 4, 7, 4, 0, 4, 5, 7, 9, 7, 5, 4, 2, 4, 0, 0] },
  { file: 'a-word-for-weary-hearts.wav', root: 48, step: 0.95, melodyGain: 0.09, droneGain: 0.07, notes: [0, 2, 4, 2, 0, 4, 2, 0] },
  { file: 'forgiveness-at-the-table.wav', root: 50, step: 0.85, melodyGain: 0.09, droneGain: 0.07, notes: [4, 2, 0, 2, 5, 4, 2, 0] },
  { file: 'learning-to-wait.wav', root: 53, step: 0.75, melodyGain: 0.1, droneGain: 0.06, notes: [0, 0, 2, 4, 2, 0, 5, 4, 2, 0] },
]

function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12)
}

function degreeToMidi(rootNote, degree) {
  const octave = Math.floor(degree / 7)
  const step = ((degree % 7) + 7) % 7
  return rootNote + (SCALE[step] ?? 0) + octave * 12
}

function render(piece) {
  const length = SAMPLE_RATE * DURATION
  const samples = new Float32Array(length)
  const events = [
    { time: 0, dur: DURATION, freq: midiToFreq(piece.root - 12), gain: piece.droneGain, held: true },
    { time: 0, dur: DURATION, freq: midiToFreq(piece.root - 5), gain: piece.droneGain * 0.6, held: true },
  ]

  piece.notes.forEach((degree, index) => {
    if (degree === null) return
    events.push({
      time: index * piece.step,
      dur: piece.step * 0.95,
      freq: midiToFreq(degreeToMidi(piece.root, degree)),
      gain: piece.melodyGain,
      held: false,
    })
  })

  for (let i = 0; i < length; i += 1) {
    const t = i / SAMPLE_RATE
    let sample = 0
    for (const event of events) {
      const localTime = t - event.time
      if (localTime < 0 || localTime > event.dur) continue
      const attack = Math.min(1, localTime / 0.03)
      const release = Math.min(1, (event.dur - localTime) / 0.14)
      const shape = event.held ? Math.min(attack, release) : Math.min(attack, release) * Math.exp(-localTime * 1.6)
      sample += Math.sin(2 * Math.PI * event.freq * localTime) * shape * event.gain
      if (!event.held) {
        sample += Math.sin(2 * Math.PI * event.freq * 2 * localTime) * shape * event.gain * 0.12
      }
    }
    const edge = Math.min(1, t / 0.05, (DURATION - t) / 0.25)
    samples[i] = Math.tanh(sample * edge)
  }
  return samples
}

function writeWav(filePath, samples) {
  const dataSize = samples.length * 2
  const buffer = Buffer.alloc(44 + dataSize)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + dataSize, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(SAMPLE_RATE, 24)
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataSize, 40)
  for (let i = 0; i < samples.length; i += 1) {
    buffer.writeInt16LE(Math.round((samples[i] ?? 0) * 32767), 44 + i * 2)
  }
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, buffer)
}

const crcTable = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
  crcTable[n] = c
}

function crc32(buffer) {
  let c = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) c = crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const typeBuffer = Buffer.from(type)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crc])
}

function paintIcon(x, y, size, maskable) {
  const px = (x + 0.5) / size
  const py = (y + 0.5) / size
  let red = 0x1c
  let green = 0x14
  let blue = 0x0a
  const mark = maskable ? 0.62 : 1
  const bars = [
    { offset: -0.09 * mark, height: 0.11 * mark },
    { offset: 0, height: 0.2 * mark },
    { offset: 0.09 * mark, height: 0.11 * mark },
  ]
  for (const bar of bars) {
    const halfWidth = 0.02 * mark
    if (Math.abs(px - (0.5 + bar.offset)) <= halfWidth && Math.abs(py - 0.52) <= bar.height) {
      red = 0xe4
      green = 0xc4
      blue = 0x8a
    }
  }
  return [red, green, blue, 255]
}

function writePng(filePath, size, maskable) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1)
    raw[rowStart] = 0
    for (let x = 0; x < size; x += 1) {
      const [red, green, blue, alpha] = paintIcon(x, y, size, maskable)
      const pixel = rowStart + 1 + x * 4
      raw[pixel] = red
      raw[pixel + 1] = green
      raw[pixel + 2] = blue
      raw[pixel + 3] = alpha
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, png)
}

const audioDir = join(root, 'public', 'audio')
for (const piece of pieces) {
  writeWav(join(audioDir, piece.file), render(piece))
}

const iconDir = join(root, 'public', 'icons')
writePng(join(iconDir, 'icon-192.png'), 192, false)
writePng(join(iconDir, 'icon-512.png'), 512, false)
writePng(join(iconDir, 'icon-maskable-512.png'), 512, true)

console.log(`Wrote ${pieces.length} sample recordings and 3 icons.`)

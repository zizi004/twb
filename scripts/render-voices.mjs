/**
 * Renders the catalogue audio with sung worship vocals.
 * Songs, hymns, and worship use the same melodies the humming matcher knows.
 * Sermons and teachings speak their transcript over a quiet bed.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { melodyScores } from '../src/data/melody-scores.mjs'

const SR = 22050
const DURATION = 48
const SCALE = [0, 2, 4, 5, 7, 9, 11]

const lyrics = {
  'quiet-harbor': 'When the water rises, hold me still. You are the quiet harbor. I will trust your word until the night becomes tomorrow.',
  'morning-mercy': 'Morning mercy, new and wide, meet me at the start of day. What the night has left behind, let your kindness wash away.',
  'lamp-for-the-path': 'A lamp before my feet, a word to light the way. I do not need the whole road, only grace enough for today.',
  'we-bring-our-thanks': 'We bring our thanks with open hands, for daily bread and mercy planned. Receive the song we came to sing, and teach our hearts to rest again.',
  'still-small-voice': 'Not in the noise, not in the rush, I hear a still small voice. It calls me out of fear and fuss to make a quieter choice.',
  'tiens-moi-dans-la-paix': 'Tiens-moi dans la paix quand le jour est lourd. Ta parole reste vraie jusqu au bout du jour.',
  'courage-for-the-next-step': 'Give me courage for the next step, not the map of every year. When my heart is loud with worry, let your promise draw me near.',
  'rivers-of-mercy': 'Mercy flowing like a river, new with every morning light. I will wade into the water and trust you through the night.',
  'worthy-of-praise': 'You are worthy of the praise we bring, hearts awake and voices rising. Every breath becomes an offering. You are worthy of the song we sing.',
  'great-is-your-love': 'Great is your love, wider than the sky, faithful and sure when the road is long. We will remember and we will lift you high. Great is your love, and your love is strong.',
  'here-in-your-presence': 'Here in your presence I can breathe. The hurry fades, the noise grows thin. I lay the day down at your feet and let your peace come in again.',
}

const styles = {
  'quiet-harbor': 'solo',
  'morning-mercy': 'choir',
  'lamp-for-the-path': 'choir',
  'we-bring-our-thanks': 'praise',
  'still-small-voice': 'solo',
  'tiens-moi-dans-la-paix': 'choir',
  'courage-for-the-next-step': 'praise',
  'rivers-of-mercy': 'band',
  'worthy-of-praise': 'band',
  'great-is-your-love': 'band',
  'here-in-your-presence': 'band',
}

const spoken = {
  'a-word-for-weary-hearts': {
    voice: 'Microsoft David Desktop',
    lines: [
      'You have been carrying this longer than you have admitted.',
      'You do not have to walk in and pretend you are fine.',
      'Do not fear, for I am with you. I will strengthen you and help you.',
    ],
  },
  'forgiveness-at-the-table': {
    voice: 'Microsoft David Desktop',
    lines: [
      'Forgiveness begins where we tell the truth about what happened.',
      'It does not mean the harm was small, or that trust returns today.',
      'Forgive, as you have been forgiven, and leave the rest with God.',
    ],
  },
  'learning-to-wait': {
    voice: 'Microsoft Zira Desktop',
    lines: [
      'Waiting is part of the life of faith, not a sign that God has left.',
      'Going numb is not the same as being patient.',
      'The Lord is good to those who wait for him.',
    ],
  },
}

const formants = {
  a: [800, 1200, 2600],
  e: [450, 1900, 2650],
  i: [320, 2300, 3000],
  o: [500, 900, 2500],
  u: [350, 750, 2300],
  ah: [700, 1150, 2450],
}

function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12)
}

function degreeToMidi(root, degree) {
  const octave = Math.floor(degree / 7)
  const step = ((degree % 7) + 7) % 7
  return root + (SCALE[step] ?? 0) + octave * 12
}

function syllabify(text) {
  const words = text.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean)
  const syllables = []
  for (const word of words) {
    const parts = word.split(/(?<=[aeiouy])(?=[^aeiouy]*[aeiouy])/).filter(Boolean)
    const merged = []
    for (const part of parts.length ? parts : [word]) {
      if (merged.length > 0 && /^[aeiouy]$/.test(part)) merged[merged.length - 1] += part
      else merged.push(part)
    }
    for (const part of merged) {
      const vowelLetter = [...part].reverse().find((letter) => 'aeiouy'.includes(letter)) ?? 'a'
      const vowel = vowelLetter === 'y' ? 'i' : vowelLetter
      syllables.push({ text: part, vowel: formants[vowel] ? vowel : 'ah' })
    }
  }
  return syllables.length ? syllables : [{ text: 'ah', vowel: 'ah' }]
}

function resonator(freq, bandwidth) {
  const radius = Math.exp((-Math.PI * bandwidth) / SR)
  const coeff = 2 * radius * Math.cos((2 * Math.PI * freq) / SR)
  const pole = radius * radius
  let y1 = 0
  let y2 = 0
  return (input) => {
    const y = input + coeff * y1 - pole * y2
    y2 = y1
    y1 = y
    if (Math.abs(y1) > 4) {
      y1 = 0
      y2 = 0
    }
    return y
  }
}

function addSung(samples, start, length, freq, vowel, gain, detune) {
  const voiced = formants[vowel] ?? formants.ah
  const filters = voiced.map((peak, index) => resonator(peak * (1 + detune * 0.02), 90 + index * 40))
  let phase = Math.random()
  const sungFreq = freq * (1 + detune)
  for (let i = 0; i < length; i += 1) {
    const time = i / SR
    const attack = Math.min(1, time / 0.045)
    const release = Math.min(1, (length - i) / (SR * 0.09))
    const vibrato = 1 + 0.008 * Math.sin(2 * Math.PI * 5.2 * time)
    phase += (sungFreq * vibrato) / SR
    if (phase >= 1) phase -= 1
    const open = phase < 0.42 ? Math.sin((Math.PI * phase) / 0.42) ** 2 : 0
    const breath = (Math.random() * 2 - 1) * 0.04
    let shaped = 0
    for (const filter of filters) shaped += filter((open + breath) * 0.08)
    const at = start + i
    if (at >= 0 && at < samples.length) samples[at] += shaped * attack * release * gain
  }
}

function addPulse(samples, time, praise) {
  const start = Math.floor(time * SR)
  const length = Math.floor(0.09 * SR)
  for (let i = 0; i < length; i += 1) {
    const at = start + i
    if (at < 0 || at >= samples.length) continue
    const env = Math.exp(-i / (SR * 0.03))
    const thump = Math.sin(2 * Math.PI * (90 - i * 0.02) * (i / SR)) * env
    const hat = praise && i < SR * 0.02 ? (Math.random() * 2 - 1) * (1 - i / (SR * 0.02)) * 0.08 : 0
    samples[at] += (thump * 0.18 + hat) * (praise ? 1 : 0.45)
  }
}

function addTone(samples, start, length, freq, gain, decay) {
  for (let i = 0; i < length; i += 1) {
    const at = start + i
    if (at < 0 || at >= samples.length) continue
    const env = Math.exp(-i / (SR * decay))
    samples[at] += Math.sin(2 * Math.PI * freq * (i / SR)) * env * gain
  }
}

function addBandBeat(samples, time, beat, degree, root) {
  const start = Math.floor(time * SR)
  if (beat % 2 === 0) {
    const length = Math.floor(0.16 * SR)
    for (let i = 0; i < length; i += 1) {
      const at = start + i
      if (at < 0 || at >= samples.length) continue
      const env = Math.exp(-i / (SR * 0.04))
      const freq = 120 * Math.exp(-i / (SR * 0.05))
      samples[at] += Math.sin(2 * Math.PI * freq * (i / SR)) * env * 0.55
    }
  } else {
    const length = Math.floor(0.12 * SR)
    for (let i = 0; i < length; i += 1) {
      const at = start + i
      if (at < 0 || at >= samples.length) continue
      const env = Math.exp(-i / (SR * 0.03))
      samples[at] += (Math.random() * 2 - 1) * env * 0.12
    }
  }
  const hatLength = Math.floor(0.03 * SR)
  for (let i = 0; i < hatLength; i += 1) {
    const at = start + i
    if (at < 0 || at >= samples.length) continue
    samples[at] += (Math.random() * 2 - 1) * (1 - i / hatLength) * 0.05
  }
  const bass = midiToFreq(degreeToMidi(root, degree) - 12)
  addTone(samples, start, Math.floor(0.4 * SR), bass, 0.28, 0.18)
  if (beat % 4 === 0) {
    for (const chordDegree of [degree, degree + 2, degree + 4]) {
      addTone(samples, start, Math.floor(0.9 * SR), midiToFreq(degreeToMidi(root, chordDegree)), 0.07, 0.55)
    }
  }
}

function renderSong(score) {
  const length = SR * DURATION
  const samples = new Float32Array(length)
  const style = styles[score.id] ?? 'solo'
  const band = style === 'band'
  const syllables = syllabify(lyrics[score.id] ?? '')
  const phrase = score.notes.length * score.step
  const loops = Math.ceil(DURATION / phrase)
  let syllableIndex = 0
  const voices = band || style === 'praise' ? [-0.008, 0, 0.009] : style === 'choir' ? [-0.012, -0.004, 0.005, 0.014] : [-0.004, 0.005]

  for (let loop = 0; loop < loops; loop += 1) {
    score.notes.forEach((degree, index) => {
      const time = loop * phrase + index * score.step
      if (time >= DURATION - 0.08) return
      const syllable = syllables[syllableIndex % syllables.length] ?? syllables[0]
      syllableIndex += 1
      const freq = midiToFreq(degreeToMidi(score.root, degree))
      const start = Math.floor(time * SR)
      const noteLength = Math.floor(Math.min(score.step * 0.96, DURATION - time) * SR)
      voices.forEach((detune, voiceIndex) => {
        addSung(samples, start, noteLength, freq, syllable.vowel, voiceIndex === 0 ? 0.72 : 0.28, detune)
      })
      const harmony = midiToFreq(degreeToMidi(score.root, degree - 2))
      addSung(samples, start, noteLength, harmony, 'ah', style === 'solo' ? 0.12 : 0.18, 0.01)
      if (band) addBandBeat(samples, time, index, degree, score.root)
      else if (style !== 'solo' && index % 4 === 0) addPulse(samples, time, style === 'praise')
    })
  }

  if (!band) {
    for (let i = 0; i < length; i += 1) {
      const time = i / SR
      const root = midiToFreq(score.root - 12)
      const swell = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.08 * time)
      const organ = Math.sin(2 * Math.PI * root * time) + 0.35 * Math.sin(2 * Math.PI * root * 2 * time)
      const fifth = Math.sin(2 * Math.PI * midiToFreq(score.root - 5) * time)
      samples[i] += (organ * 0.045 + fifth * 0.03) * (0.75 + swell * 0.25)
    }
  }
  return reverb(samples)
}

function renderBed(score) {
  const length = SR * DURATION
  const samples = new Float32Array(length)
  for (let i = 0; i < length; i += 1) {
    const time = i / SR
    const root = midiToFreq(score.root - 12)
    const organ = Math.sin(2 * Math.PI * root * time) + 0.25 * Math.sin(2 * Math.PI * root * 1.5 * time)
    const air = (Math.random() * 2 - 1) * 0.008
    const edge = Math.min(1, time / 0.4, (DURATION - time) / 0.6)
    samples[i] = (organ * 0.05 + air) * edge
  }
  return samples
}

function reverb(samples) {
  const delays = [Math.floor(SR * 0.17), Math.floor(SR * 0.29), Math.floor(SR * 0.41)]
  const gains = [0.18, 0.12, 0.08]
  const lines = delays.map((size) => new Float32Array(size))
  const indexes = delays.map(() => 0)
  for (let i = 0; i < samples.length; i += 1) {
    let wet = 0
    for (let line = 0; line < lines.length; line += 1) {
      const buffer = lines[line]
      const index = indexes[line]
      wet += buffer[index] * gains[line]
      buffer[index] = samples[i] + buffer[index] * 0.28
      indexes[line] = (index + 1) % buffer.length
    }
    samples[i] += wet
  }
  let peak = 0
  for (let i = 0; i < samples.length; i += 1) peak = Math.max(peak, Math.abs(samples[i] ?? 0))
  const gain = peak > 0 ? 0.72 / peak : 1
  for (let i = 0; i < samples.length; i += 1) samples[i] = (samples[i] ?? 0) * gain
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
  buffer.writeUInt32LE(SR, 24)
  buffer.writeUInt32LE(SR * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataSize, 40)
  for (let i = 0; i < samples.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, samples[i] ?? 0))
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2)
  }
  writeFileSync(filePath, buffer)
}

function readSpeech(filePath) {
  const buffer = readFileSync(filePath)
  const rate = buffer.readUInt32LE(24)
  const channels = buffer.readUInt16LE(22)
  let offset = 12
  while (offset + 8 < buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4)
    const size = buffer.readUInt32LE(offset + 4)
    if (id === 'data') {
      const data = buffer.subarray(offset + 8, offset + 8 + size)
      const frame = channels * 2
      const frames = Math.floor(data.length / frame)
      const samples = new Float32Array(frames)
      for (let i = 0; i < frames; i += 1) samples[i] = data.readInt16LE(i * frame) / 32768
      return { rate, samples }
    }
    offset += 8 + size + (size % 2)
  }
  throw new Error(`No audio data in ${filePath}`)
}

function speak(text, voice, filePath) {
  const quote = (value) => `'${value.replaceAll("'", "''")}'`
  const command = [
    'Add-Type -AssemblyName System.Speech',
    '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer',
    '$synth.Rate = -1',
    `$synth.SelectVoice(${quote(voice)})`,
    `$synth.SetOutputToWaveFile(${quote(filePath)})`,
    `$synth.Speak(${quote(text)})`,
    '$synth.Dispose()',
  ].join('; ')
  execFileSync('powershell', ['-NoProfile', '-Command', command], { stdio: 'inherit' })
}

function mixSpeech(samples, clip, startSeconds) {
  const { rate, samples: speech } = clip
  const ratio = rate / SR
  const gain = 0.9
  for (let i = 0; i < speech.length / ratio; i += 1) {
    const at = Math.floor(startSeconds * SR) + i
    if (at < 0 || at >= samples.length) break
    const source = Math.floor(i * ratio)
    samples[at] += (speech[source] ?? 0) * gain
  }
  return speech.length / rate
}

export function writeCatalogueVocals(audioDir) {
  const folder = mkdtempSync(join(tmpdir(), 'twb-voice-'))
  const placements = {}
  for (const score of melodyScores) {
    if (lyrics[score.id]) {
      writeWav(join(audioDir, `${score.id}.wav`), renderSong(score))
      continue
    }
    const script = spoken[score.id]
    const bed = renderBed(score)
    let cursor = 1.2
    placements[score.id] = []
    script.lines.forEach((line, index) => {
      const filePath = join(folder, `${score.id}-${index}.wav`)
      speak(line, script.voice, filePath)
      const clip = readSpeech(filePath)
      const duration = mixSpeech(bed, clip, cursor)
      placements[score.id].push({ start: Number(cursor.toFixed(2)), end: Number((cursor + duration).toFixed(2)) })
      cursor += duration + 5.5
    })
    writeWav(join(audioDir, `${score.id}.wav`), reverb(bed))
  }
  return placements
}

const invoked = process.argv[1]?.replaceAll('\\', '/').endsWith('scripts/render-voices.mjs')
if (invoked) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const placements = writeCatalogueVocals(join(root, 'public', 'audio'))
  console.log(JSON.stringify(placements, null, 2))
}

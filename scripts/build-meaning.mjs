import { writeFile } from 'node:fs/promises'
import { pipeline } from '@huggingface/transformers'
import { moods } from '../src/data/moods.ts'
import { messages } from '../src/data/messages.ts'
import { tracks } from '../src/data/catalogue.ts'

function trackText(track) {
  const message = messages.find((entry) => entry.audioId === track.id)
  const transcript = message ? message.transcript.map((line) => line.text).join(' ') : ''
  return [
    track.title,
    track.description,
    track.topics.join(', '),
    track.lyrics ?? '',
    message?.summary ?? '',
    transcript,
  ].filter(Boolean).join('\n')
}

const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')

async function embed(text) {
  const output = await extractor(text, { pooling: 'mean', normalize: true })
  return Array.from(output.data, (value) => Number(value.toFixed(6)))
}

const trackVectors = {}
for (const track of tracks) {
  trackVectors[track.id] = await embed(trackText(track))
  console.log('track', track.id, trackVectors[track.id].length)
}

const moodVectors = {}
for (const mood of moods) {
  moodVectors[mood.id] = await embed(`${mood.label}. ${mood.prompt}`)
  console.log('mood', mood.id)
}

const index = {
  model: 'Xenova/all-MiniLM-L6-v2',
  tracks: trackVectors,
  moods: moodVectors,
}

await writeFile(new URL('../src/data/meaning-index.json', import.meta.url), `${JSON.stringify(index)}\n`)
console.log('wrote meaning index')

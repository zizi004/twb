/**
 * Writes the sung catalogue audio and the app icons.
 * Run with: npm run generate:samples
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { writeCatalogueVocals } from './render-voices.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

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

writeCatalogueVocals(join(root, 'public', 'audio'))

const iconDir = join(root, 'public', 'icons')
writePng(join(iconDir, 'icon-192.png'), 192, false)
writePng(join(iconDir, 'icon-512.png'), 512, false)
writePng(join(iconDir, 'icon-maskable-512.png'), 512, true)

console.log('Wrote the sung catalogue recordings and 3 icons.')

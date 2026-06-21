// Generates build/icon.png (512x512) with the NEXUS brand gradient + a diamond.
// Pure Node (zlib only) so it needs no native image dependencies.
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const SIZE = 512

// CRC32 for PNG chunks.
const crcTable = (() => {
  const t = []
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

// Geist monochrome mark: near-black rounded square + a single terminal-green ◈.
const BG = { r: 0x0a, g: 0x0a, b: 0x0a } // panel black
const AC = { r: 0x00, g: 0xff, b: 0x88 } // terminal-green accent

// RGBA pixel buffer.
const px = Buffer.alloc(SIZE * SIZE * 4)
const cx = SIZE / 2
const cy = SIZE / 2
const diamondR = SIZE * 0.3 // diamond "radius" (|dx|+|dy| <= R)
const innerR = SIZE * 0.11
const ringW = SIZE * 0.05 // ◈ stroke width

// Rounded-square (signed distance) so the icon reads cleanly in the taskbar.
const margin = SIZE * 0.05
const half = (SIZE - 2 * margin) / 2
const corner = SIZE * 0.22
const borderW = SIZE * 0.012
function roundRectSD(x, y) {
  const qx = Math.abs(x - cx) - (half - corner)
  const qy = Math.abs(y - cy) - (half - corner)
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  return outside + Math.min(Math.max(qx, qy), 0) - corner // <0 inside
}

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const sd = roundRectSD(x, y)
    // Anti-aliased alpha for the rounded outline.
    let a = 255
    if (sd > 0.75) a = 0
    else if (sd > -0.75) a = Math.round((0.75 - sd) / 1.5 * 255)

    let r = BG.r
    let g = BG.g
    let b = BG.b

    // Thin green border band hugging the rounded edge.
    if (sd <= 0 && sd >= -borderW) {
      r = AC.r
      g = AC.g
      b = AC.b
    }

    // Green ◈ mark: outer ring + inner dot.
    const d = Math.abs(x - cx) + Math.abs(y - cy)
    if ((d <= diamondR && d >= diamondR - ringW) || d <= innerR) {
      r = AC.r
      g = AC.g
      b = AC.b
    }

    const i = (y * SIZE + x) * 4
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
    px[i + 3] = a
  }
}

// Build raw scanlines with filter byte 0.
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0
  px.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4)
}

const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0)
ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8 // bit depth
ihdr[9] = 6 // color type RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
])

const out = path.join(__dirname, '..', 'build', 'icon.png')
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, png)
console.log('Wrote', out, png.length, 'bytes')

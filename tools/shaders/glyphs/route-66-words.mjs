// Writes the letter shapes and the words of US Route 66 Live's sign into its shader, between the
// "words table" marks: the eight places, and the 66 and the US on the shield. The words come from
// the still scene, so the two always agree. The letter shapes are the ones Good Vibes Live uses,
// with a 6 where its question mark was.
// node tools/shaders/glyphs/route-66-words.mjs [--print]
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACES, SHIELD } from '../../scenes/route-66-live.mjs'

const SHADER = join(dirname(fileURLToPath(import.meta.url)), '..', 'route-66-live.ts')

// A letter is drawn as lines on a grid of knots seven across and nine down (x 0 to 6, y 0 to 8,
// down the page). The shader joins neighboring knots with a stroke two squares thick, so a letter
// with its round ends fills eight squares by ten.
const LINES = {
  A: [[[0, 8], [0, 2], [2, 0], [4, 0], [6, 2], [6, 8]], [[0, 5], [6, 5]]],
  B: [[[0, 0], [0, 8]], [[0, 0], [4, 0], [5, 1], [5, 3], [4, 4], [0, 4]], [[4, 4], [5, 4], [6, 5], [6, 7], [5, 8], [0, 8]]],
  C: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 7], [1, 8], [5, 8], [6, 7]]],
  D: [[[0, 0], [0, 8]], [[0, 0], [4, 0], [6, 2], [6, 6], [4, 8], [0, 8]]],
  E: [[[6, 0], [0, 0], [0, 8], [6, 8]], [[0, 4], [4, 4]]],
  F: [[[6, 0], [0, 0], [0, 8]], [[0, 4], [4, 4]]],
  G: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 7], [1, 8], [5, 8], [6, 7], [6, 4], [3, 4]]],
  H: [[[0, 0], [0, 8]], [[6, 0], [6, 8]], [[0, 4], [6, 4]]],
  I: [[[3, 0], [3, 8]], [[1, 0], [5, 0]], [[1, 8], [5, 8]]],
  J: [[[6, 0], [6, 7], [5, 8], [1, 8], [0, 7], [0, 6]]],
  K: [[[0, 0], [0, 8]], [[6, 0], [2, 4], [6, 8]], [[0, 4], [2, 4]]],
  L: [[[0, 0], [0, 8], [6, 8]]],
  M: [[[0, 8], [0, 0], [3, 4], [6, 0], [6, 8]]],
  N: [[[0, 8], [0, 0], [6, 8], [6, 0]]],
  O: [[[1, 0], [5, 0], [6, 1], [6, 7], [5, 8], [1, 8], [0, 7], [0, 1], [1, 0]]],
  P: [[[0, 8], [0, 0], [5, 0], [6, 1], [6, 3], [5, 4], [0, 4]]],
  Q: [[[1, 0], [5, 0], [6, 1], [6, 7], [5, 8], [1, 8], [0, 7], [0, 1], [1, 0]], [[4, 6], [6, 8]]],
  R: [[[0, 8], [0, 0], [5, 0], [6, 1], [6, 3], [5, 4], [0, 4]], [[2, 4], [6, 8]]],
  S: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 3], [1, 4], [5, 4], [6, 5], [6, 7], [5, 8], [1, 8], [0, 7]]],
  T: [[[0, 0], [6, 0]], [[3, 0], [3, 8]]],
  U: [[[0, 0], [0, 7], [1, 8], [5, 8], [6, 7], [6, 0]]],
  V: [[[0, 0], [0, 3], [3, 8], [6, 3], [6, 0]]],
  W: [[[0, 0], [0, 7], [1, 8], [2, 8], [3, 7], [4, 8], [5, 8], [6, 7], [6, 0]], [[3, 7], [3, 3]]],
  X: [[[0, 0], [6, 8]], [[6, 0], [0, 8]]],
  Y: [[[0, 0], [0, 2], [3, 5], [6, 2], [6, 0]], [[3, 5], [3, 8]]],
  Z: [[[0, 0], [6, 0], [0, 8], [6, 8]]],
  '.': [[[1, 8], [1, 8]]],
  ',': [[[2, 6], [1, 8]]],
  '!': [[[3, 0], [3, 5]], [[3, 8], [3, 8]]],
  6: [[[5, 0], [1, 0], [0, 1], [0, 7], [1, 8], [5, 8], [6, 7], [6, 5], [5, 4], [0, 4]]],
  "'": [[[3, 0], [3, 2]]],
}
// The knots a letter's lines pass through, as nine rows of seven.
const knots = (lines) => {
  const grid = Array.from({ length: 9 }, () => Array(7).fill('.'))
  for (const line of lines) for (let i = 0; i + 1 < line.length || i === 0; i++) {
    const [x0, y0] = line[i], [x1, y1] = line[i + 1] ?? line[i]
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let k = 0; k <= steps; k++) grid[Math.round(y0 + ((y1 - y0) * k) / steps)][Math.round(x0 + ((x1 - x0) * k) / steps)] = 'X'
  }
  return grid.map((r) => r.join(''))
}
const SHAPES = Object.fromEntries(Object.entries(LINES).map(([ch, lines]) => [ch, knots(lines)]))
if (process.argv.includes('--shapes')) for (const [ch, rows] of Object.entries(SHAPES)) console.log(ch + '\n' + rows.join('\n') + '\n')
const ORDER = " ABCDEFGHIJKLMNOPQRSTUVWXYZ.,!6'"
if (ORDER.length !== 32) throw new Error('32 letters')
const code = (ch) => { const i = ORDER.indexOf(ch); if (i < 0) throw new Error('no shape for ' + JSON.stringify(ch)); return i }

// A letter: nine numbers, one a row of knots from the top, the left knot the high bit; three rows of four.
const font = []
for (const ch of ORDER) {
  const rows = ch === ' ' ? Array(9).fill('.......') : SHAPES[ch]
  if (rows.length !== 9 || rows.some((r) => r.length !== 7)) throw new Error('shape of ' + ch)
  const n = rows.map((r) => parseInt(r.replace(/X/g, '1').replace(/\./g, '0'), 2))
  font.push([n[0], n[1], n[2], n[3]], [n[4], n[5], n[6], n[7]], [n[8], 0, 0, 0])
}

// Letters go two to a number, the first in the low five bits.
const pairs = (text, count) => {
  const out = []
  for (let i = 0; i < count; i++) out.push(code(text[2 * i] ?? ' ') + 32 * code(text[2 * i + 1] ?? ' '))
  return out
}
if (PLACES.length !== 8) throw new Error('8 places')
// A place is seven rows: four lines of six numbers, then how long each line is.
const words = []
PLACES.forEach((lines, n) => {
  if (lines.length < 1 || lines.length > 4) throw new Error(`place ${n}: 1 to 4 rows`)
  for (const line of lines) if (line.length > 12 || line.length < 1) throw new Error(`place ${n}: "${line}" is ${line.length} long`)
  const flat = []
  for (let k = 0; k < 4; k++) flat.push(...pairs(lines[k] ?? '', 6))
  for (let k = 0; k < 4; k++) flat.push((lines[k] ?? '').length)
  for (let i = 0; i < 28; i += 4) words.push(flat.slice(i, i + 4))
})
// A word on the shield is three rows: eight numbers of letters, then its length.
for (const text of SHIELD) {
  if (text.length > 15) throw new Error('too long: ' + text)
  const flat = [...pairs(text, 8), text.length, 0, 0, 0]
  for (let i = 0; i < 12; i += 4) words.push(flat.slice(i, i + 4))
}

const rowsOf = (rows) => rows.map((r) => `  [${r.join(', ')}],`).join('\n')
const block = `// words table: start\nconst FONT = table([\n${rowsOf(font)}\n])\nconst WORDS = table([\n${rowsOf(words)}\n])\n// words table: end`
if (process.argv.includes('--print')) console.log(block)
else {
  const text = readFileSync(SHADER, 'utf8')
  const a = text.indexOf('// words table: start'), b = text.indexOf('// words table: end')
  if (a < 0 || b < 0) throw new Error('marks not found')
  writeFileSync(SHADER, text.slice(0, a) + block + text.slice(b + '// words table: end'.length))
  console.log(`font ${font.length} rows, words ${words.length} rows, biggest ${Math.max(...words.flat())}`)
}

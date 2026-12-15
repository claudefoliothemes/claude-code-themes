// The bent-glass letters, the little pictures and the words of Neon Words Live. A neon letter is a
// line with no thickness, so each one is drawn here as a path of short straight pieces, curves
// included. `node tools/shaders/glyphs/neon-strokes.mjs` lays the words out, two lines to a sign,
// and rewrites the tables between the two "neon table" marks in neon-words-live.ts. The fallback
// picture imports SIGNS from here, so both show the same words in the same letters.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Points along an arc, in degrees, at most 30 a piece.
const arc = (cx, cy, rx, ry, from, to) => {
  const n = Math.ceil(Math.abs(to - from) / 30)
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
}

// Each letter: how wide it is, then its paths, one unit tall with y going up.
const GLYPHS = {
  A: [0.68, [[0, 0], [0.34, 1], [0.68, 0]], [[0.12, 0.34], [0.56, 0.34]]],
  B: [0.6, [[0, 0], [0, 1], ...arc(0.3, 0.76, 0.25, 0.24, 90, -90), [0, 0.52]], [...arc(0.32, 0.26, 0.28, 0.26, 90, -90), [0, 0]]],
  C: [0.64, arc(0.36, 0.5, 0.36, 0.5, 50, 310)],
  D: [0.64, [[0, 0], [0, 1], ...arc(0.22, 0.5, 0.42, 0.5, 90, -90), [0, 0]]],
  E: [0.5, [[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.42, 0.52]]],
  G: [0.72, [...arc(0.36, 0.5, 0.36, 0.5, 50, 350), [0.72, 0.46], [0.42, 0.46]]],
  H: [0.62, [[0, 0], [0, 1]], [[0.62, 0], [0.62, 1]], [[0, 0.52], [0.62, 0.52]]],
  I: [0, [[0, 0], [0, 1]]],
  K: [0.56, [[0, 0], [0, 1]], [[0.54, 1], [0, 0.42]], [[0.2, 0.62], [0.56, 0]]],
  L: [0.48, [[0, 1], [0, 0], [0.48, 0]]],
  M: [0.78, [[0, 0], [0, 1], [0.39, 0.32], [0.78, 1], [0.78, 0]]],
  N: [0.62, [[0, 0], [0, 1], [0.62, 0], [0.62, 1]]],
  O: [0.76, arc(0.38, 0.5, 0.38, 0.5, 90, 450)],
  P: [0.56, [[0, 0], [0, 1], ...arc(0.28, 0.73, 0.28, 0.27, 90, -90), [0, 0.46]]],
  R: [0.58, [[0, 0], [0, 1], ...arc(0.28, 0.73, 0.28, 0.27, 90, -90), [0, 0.46]], [[0.26, 0.46], [0.58, 0]]],
  S: [0.56, [...arc(0.28, 0.75, 0.26, 0.25, 40, 270), ...arc(0.28, 0.25, 0.28, 0.25, 90, -140).slice(1)]],
  T: [0.6, [[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  U: [0.62, [[0, 1], ...arc(0.31, 0.31, 0.31, 0.31, 180, 360), [0.62, 1]]],
  V: [0.66, [[0, 1], [0.33, 0], [0.66, 1]]],
  W: [0.94, [[0, 1], [0.24, 0], [0.47, 0.72], [0.7, 0], [0.94, 1]]],
  Y: [0.62, [[0, 1], [0.31, 0.48], [0.62, 1]], [[0.31, 0.48], [0.31, 0]]],
  "'": [0, [[0, 1], [0, 0.78]]],
}
const GAP = 0.24
const SPACE = 0.46

// What the sign says, and which tube color it is lit in: 0 pink, 1 cyan, 2 amber, 3 violet, 4 green.
const WORDS = [
  ['KEEP', 'GOING', 0], ['ONE STEP', 'AT A TIME', 1], ['SHIP IT', 'TODAY', 2], ["YOU'VE", 'GOT THIS', 3],
  ['PROGRESS', 'ADDS UP', 4], ['BREATHE', 'THEN BUILD', 1], ['DREAM BIG', 'START NOW', 0], ['TRY IT', 'ONCE MORE', 2],
  ['STAY', 'CURIOUS', 3], ['BETTER', 'EVERY DAY', 4], ['MAKE IT', 'HAPPEN', 1], ['GOOD THINGS', 'TAKE TIME', 0],
]
// The little pictures that hang elsewhere on the wall, in the same units as a sign.
const star = Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.14 : 0.34; return [0.8 + r * Math.cos(a), 0.5 + r * Math.sin(a)] })
const PICTURES = [
  // A cup with steam.
  [[[0.56, 0.5], ...arc(0.7, 0.3, 0.12, 0.15, 190, 270), ...arc(0.86, 0.3, 0.12, 0.15, 270, 350), [1, 0.5], [0.56, 0.5]], [[0.99, 0.45], ...arc(1.03, 0.36, 0.08, 0.08, 80, -100), [0.97, 0.28]], [...arc(0.7, 0.63, 0.035, 0.06, 270, 90), ...arc(0.7, 0.75, 0.035, 0.06, -90, 90).slice(1)], [...arc(0.86, 0.63, 0.035, 0.06, 270, 90), ...arc(0.86, 0.75, 0.035, 0.06, -90, 90).slice(1)]],
  // A lightning bolt.
  [[[0.88, 0.86], [0.64, 0.46], [0.8, 0.46], [0.72, 0.14], [0.97, 0.56], [0.81, 0.56], [0.88, 0.86]]],
  // A star.
  [star],
  // A crescent moon.
  [[...arc(0.8, 0.5, 0.32, 0.32, 60, 300), ...arc(0.98, 0.5, 0.3, 0.277, 265, 95), [0.96, 0.777]]],
]

const CELL = 1.6 // a sign's width when it is one unit tall
const widthOf = (line) => [...line].reduce((w, c, i) => w + (c === ' ' ? SPACE : GLYPHS[c][0]) + (i ? GAP : 0), 0)
// Where every letter of a sign stands: { scale, color, letters: [{ char, x, y }] }.
export const SIGNS = WORDS.map(([top, low, color]) => {
  const scale = Math.min(1.24 / Math.max(widthOf(top), widthOf(low)), 0.3)
  const letters = []
  ;[top, low].forEach((line, n) => {
    let x = CELL / 2 - (widthOf(line) * scale) / 2
    const y = 0.5 + (n ? -1.22 : 0.22) * scale
    ;[...line].forEach((char) => {
      if (char !== ' ') letters.push({ char, x, y })
      x += ((char === ' ' ? SPACE : GLYPHS[char][0]) + GAP) * scale
    })
  })
  return { scale, color, letters }
})
export const PATHS = GLYPHS
export const ICONS = PICTURES

export function tables() {
  // Whole hundredths: a theme may only carry so many digits, and small whole numbers are cheap.
  const segs = [], glyphs = [], place = {}
  const add = (key, paths) => { const from = segs.length; for (const path of paths) for (let i = 1; i < path.length; i++) segs.push([...path[i - 1], ...path[i]].map((n) => Math.round(n * 100))); place[key] = glyphs.length; glyphs.push([from, segs.length - from]) }
  for (const [char, [, ...paths]] of Object.entries(GLYPHS)) add(char, paths)
  // A picture goes in path by path, so none of its parts is longer than a letter.
  PICTURES.forEach((paths, i) => paths.forEach((path, n) => add(`pic${i}.${n}`, [path])))
  const letters = [], signs = []
  for (const s of SIGNS) { signs.push([letters.length, s.letters.length, Math.round(s.scale * 500), s.color]); for (const l of s.letters) letters.push([place[l.char], Math.round(l.x * 250), l.y > 0.5 ? 1 : 0]) }
  PICTURES.forEach((paths, i) => { signs.push([letters.length, paths.length, 500, 0]); paths.forEach((_, n) => letters.push([place[`pic${i}.${n}`], 0, 2])) })
  return { segs, glyphs, letters, signs, mostPieces: Math.max(...glyphs.map((s) => s[1])), mostLetters: Math.max(...signs.map((s) => s[1])) }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { segs, glyphs, letters, signs, mostPieces, mostLetters } = tables()
  const rows = (list) => list.map((row) => `  [${row.join(', ')}],`).join('\n')
  const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'neon-words-live.ts')
  const text = readFileSync(file, 'utf8')
  const open = '// neon table: start\n', close = '// neon table: end'
  if (text.split(open).length !== 2 || text.split(close).length !== 2) throw new Error('neon table marks not found')
  writeFileSync(file, text.slice(0, text.indexOf(open) + open.length) +
    `// The pieces of every letter and picture, in hundredths: one end, then the other.\nconst PIECES = table([\n${rows(segs)}\n])\n` +
    `// Every letter and picture: its first piece and how many it has.\nconst GLYPHS = table([\n${rows(glyphs)}\n])\n` +
    `// Every letter of every sign: which it is, how far across (250 to a sheet's height), and whether\n// it is on the top line (1), the lower (0), or is a picture (2).\nconst LETTERS = table([\n${rows(letters)}\n])\n` +
    `// Every sign: its first letter, how many it has, how big they are (500 to a sheet's height),\n// and its color.\nconst SIGNS = table([\n${rows(signs)}\n])\n` +
    `const WORDS = ${WORDS.length}\nconst MOST_PIECES = ${mostPieces}\nconst MOST_LETTERS = ${mostLetters}\n` + text.slice(text.indexOf(close)))
  console.log(`${segs.length} pieces, ${letters.length} letters, ${signs.length} signs, at most ${mostPieces} pieces a letter and ${mostLetters} letters a sign`)
}

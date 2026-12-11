// The two small pictures Knit Sweater Live knits that are easier drawn than worked out: a
// reindeer, 14 stitches wide, and a heart, 7 wide. Each row is packed into one number (the
// leftmost stitch is the highest bit) and `node tools/shaders/glyphs/knit-motifs.mjs` rewrites
// the table between the two marks in ../knit-sweater-live.ts.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEER = `
.........#.#..
.........#.#..
..........###.
..........####
.........###..
.#########....
##########....
##########....
.########.....
.#.#...#.#....
.#.#...#.#....
.#.#...#.#....
.#.#...#.#....
`
const HEART = `
.##.##.
#######
#######
.#####.
..###..
...#...
`
const rows = (art, wide) => art.trim().split('\n').map((line) => { if (line.length !== wide) throw new Error(`a row is ${line.length} wide, not ${wide}: ${line}`); return [...line].reduce((n, c) => n * 2 + (c === '#' ? 1 : 0), 0) })
const body = `const DEER = table([${rows(DEER, 14).map((n) => `[${n}]`).join(', ')}])\nconst HEART = table([${rows(HEART, 7).map((n) => `[${n}]`).join(', ')}])\n`
const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'knit-sweater-live.ts')
const text = readFileSync(file, 'utf8')
const START = '// motif table: start\n', END = '// motif table: end\n'
const a = text.indexOf(START), b = text.indexOf(END)
if (a < 0 || b < a) throw new Error('marks not found in knit-sweater-live.ts')
writeFileSync(file, text.slice(0, a + START.length) + body + text.slice(b))
console.log('knit motifs written')

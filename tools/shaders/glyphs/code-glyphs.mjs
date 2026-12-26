// The marks and small letters Black Hole Live's falling code is made of, each 5 wide and 7 tall,
// drawn here by hand as rows of # and dots. A shader has no font, so the shapes travel as
// numbers: `node tools/shaders/glyphs/code-glyphs.mjs` packs each row into 5 bits (the leftmost
// pixel is 16) and rewrites the table between the two "code glyph table" marks in
// ../black-hole-live.ts. A glyph takes two table rows: its top four rows, then its bottom three
// and a 0.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ART = `
a .....|.....|.###.|....#|.####|#...#|.####
c .....|.....|.###.|#....|#....|#...#|.###.
d ....#|....#|.##.#|#..##|#...#|#...#|.####
e .....|.....|.###.|#...#|#####|#....|.###.
f ..##.|.#..#|.#...|###..|.#...|.#...|.#...
i ..#..|.....|.##..|..#..|..#..|..#..|.###.
l .##..|..#..|..#..|..#..|..#..|..#..|.###.
n .....|.....|#.##.|##..#|#...#|#...#|#...#
o .....|.....|.###.|#...#|#...#|#...#|.###.
r .....|.....|#.##.|##..#|#....|#....|#....
s .....|.....|.####|#....|.###.|....#|####.
t .#...|.#...|###..|.#...|.#...|.#..#|..##.
u .....|.....|#...#|#...#|#...#|#..##|.##.#
x .....|.....|#...#|.#.#.|..#..|.#.#.|#...#
p .....|.....|####.|#...#|####.|#....|#....
m .....|.....|##.#.|#.#.#|#.#.#|#...#|#...#
{ ..##.|.#...|.#...|#....|.#...|.#...|..##.
} .##..|...#.|...#.|....#|...#.|...#.|.##..
( ...#.|..#..|.#...|.#...|.#...|..#..|...#.
) .#...|..#..|...#.|...#.|...#.|..#..|.#...
[ .###.|.#...|.#...|.#...|.#...|.#...|.###.
] .###.|...#.|...#.|...#.|...#.|...#.|.###.
< ...#.|..#..|.#...|#....|.#...|..#..|...#.
> .#...|..#..|...#.|....#|...#.|..#..|.#...
/ ....#|....#|...#.|..#..|.#...|#....|#....
= .....|.....|#####|.....|#####|.....|.....
; .....|.##..|.##..|.....|.##..|..#..|.#...
: .....|.##..|.##..|.....|.##..|.##..|.....
. .....|.....|.....|.....|.....|.##..|.##..
+ .....|..#..|..#..|#####|..#..|..#..|.....
- .....|.....|.....|#####|.....|.....|.....
* .....|#.#.#|.###.|#####|.###.|#.#.#|.....
_ .....|.....|.....|.....|.....|.....|#####
! ..#..|..#..|..#..|..#..|..#..|.....|..#..
# .#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.
0 .###.|#...#|#..##|#.#.#|##..#|#...#|.###.
1 ..#..|.##..|..#..|..#..|..#..|..#..|.###.
2 .###.|#...#|....#|...#.|..#..|.#...|#####
7 #####|....#|...#.|..#..|.#...|.#...|.#...
" .#.#.|.#.#.|.#.#.|.....|.....|.....|.....
& .##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#
$ ..#..|.####|#.#..|.###.|..#.#|####.|..#..
`
  .trim()
  .split('\n')
  .map((line) => {
    const rows = line.slice(2).split('|')
    if (rows.length !== 7 || rows.some((r) => !/^[#.]{5}$/.test(r))) throw new Error('bad glyph: ' + line)
    return rows.map((r) => [...r].reduce((n, ch, i) => n + (ch === '#' ? 16 >> i : 0), 0))
  })

const body =
  `\nconst GLYPHS = ${ART.length}\nconst SHAPES = table([\n` +
  ART.map((rows) => `  [${rows.slice(0, 4).join(', ')}], [${rows.slice(4).join(', ')}, 0],`).join('\n') +
  `\n])\n`

const START = '// code glyph table: start'
const END = '// code glyph table: end'
const path = join(dirname(fileURLToPath(import.meta.url)), '..', 'black-hole-live.ts')
const text = readFileSync(path, 'utf8')
const a = text.indexOf(START)
const b = text.indexOf(END)
if (a < 0 || b < 0) throw new Error('marks not found in ' + path)
writeFileSync(path, text.slice(0, a + START.length) + body + text.slice(b))
console.log(ART.length, 'glyphs written')

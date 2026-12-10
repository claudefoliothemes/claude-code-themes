// The letters, digits and marks that ASCII Campfire Live and Split-Flap Live draw, each 5 wide and
// 7 tall, drawn here by hand as rows of # and dots. A shader has no font, so the shapes travel as
// numbers: `node tools/shaders/glyphs/ascii-font.mjs` packs each row into 5 bits (the leftmost
// pixel is 16) and rewrites the table between the two "font table" marks in each shader that has
// them. A glyph takes two table rows: its top four rows, then its bottom three and a 0. Glyph 0
// is the space. It also rewrites Split-Flap Live's board: what each row of the board can say.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ART = `
A .###.|#...#|#...#|#####|#...#|#...#|#...#
B ####.|#...#|#...#|####.|#...#|#...#|####.
C .###.|#...#|#....|#....|#....|#...#|.###.
D ####.|#...#|#...#|#...#|#...#|#...#|####.
E #####|#....|#....|####.|#....|#....|#####
F #####|#....|#....|####.|#....|#....|#....
G .###.|#...#|#....|#.###|#...#|#...#|.###.
H #...#|#...#|#...#|#####|#...#|#...#|#...#
I .###.|..#..|..#..|..#..|..#..|..#..|.###.
J ..###|...#.|...#.|...#.|...#.|#..#.|.##..
K #...#|#..#.|#.#..|##...|#.#..|#..#.|#...#
L #....|#....|#....|#....|#....|#....|#####
M #...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#
N #...#|##..#|#.#.#|#..##|#...#|#...#|#...#
O .###.|#...#|#...#|#...#|#...#|#...#|.###.
P ####.|#...#|#...#|####.|#....|#....|#....
Q .###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#
R ####.|#...#|#...#|####.|#.#..|#..#.|#...#
S .####|#....|#....|.###.|....#|....#|####.
T #####|..#..|..#..|..#..|..#..|..#..|..#..
U #...#|#...#|#...#|#...#|#...#|#...#|.###.
V #...#|#...#|#...#|#...#|#...#|.#.#.|..#..
W #...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#
X #...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#
Y #...#|#...#|.#.#.|..#..|..#..|..#..|..#..
Z #####|....#|...#.|..#..|.#...|#....|#####
0 .###.|#...#|#..##|#.#.#|##..#|#...#|.###.
1 ..#..|.##..|..#..|..#..|..#..|..#..|.###.
2 .###.|#...#|....#|...#.|..#..|.#...|#####
3 ####.|....#|....#|.###.|....#|....#|####.
4 ...#.|..##.|.#.#.|#..#.|#####|...#.|...#.
5 #####|#....|####.|....#|....#|#...#|.###.
6 .###.|#....|#....|####.|#...#|#...#|.###.
7 #####|....#|...#.|..#..|.#...|.#...|.#...
8 .###.|#...#|#...#|.###.|#...#|#...#|.###.
9 .###.|#...#|#...#|.####|....#|....#|.###.
. .....|.....|.....|.....|.....|.##..|.##..
, .....|.....|.....|.....|.##..|..#..|.#...
: .....|.##..|.##..|.....|.##..|.##..|.....
; .....|.##..|.##..|.....|.##..|..#..|.#...
' ..#..|..#..|.....|.....|.....|.....|.....
" .#.#.|.#.#.|.....|.....|.....|.....|.....
\` .#...|..#..|.....|.....|.....|.....|.....
- .....|.....|.....|#####|.....|.....|.....
_ .....|.....|.....|.....|.....|.....|#####
= .....|.....|#####|.....|#####|.....|.....
+ .....|..#..|..#..|#####|..#..|..#..|.....
* .....|#.#.#|.###.|#####|.###.|#.#.#|.....
# .#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.
% ##..#|##..#|...#.|..#..|.#...|#..##|#..##
@ .###.|#...#|#.###|#.#.#|#.###|#....|.####
/ ....#|....#|...#.|..#..|.#...|#....|#....
\\ #....|#....|.#...|..#..|...#.|....#|....#
| ..#..|..#..|..#..|..#..|..#..|..#..|..#..
( ...#.|..#..|.#...|.#...|.#...|..#..|...#.
) .#...|..#..|...#.|...#.|...#.|..#..|.#...
< ...#.|..#..|.#...|#....|.#...|..#..|...#.
> .#...|..#..|...#.|....#|...#.|..#..|.#...
^ ..#..|.#.#.|#...#|.....|.....|.....|.....
~ .....|.....|.#...|#.#.#|...#.|.....|.....
! ..#..|..#..|..#..|..#..|..#..|.....|..#..
o .....|.....|.###.|#...#|#...#|#...#|.###.
`.trim().split('\n').map((line) => {
  const name = line[0], rows = line.slice(2).split('|')
  if (rows.length !== 7 || rows.some((r) => r.length !== 5)) throw new Error(`bad glyph ${name}`)
  return { name, rows: rows.map((r) => [...r].reduce((n, c) => n * 2 + (c === '#' ? 1 : 0), 0)) }
})

// Glyph 0 is the space; the rest follow in the order drawn.
const INDEX = new Map([[' ', 0], ...ART.map((g, i) => [g.name, i + 1])])
const NAMES = { '.': 'DOT', ',': 'COMMA', ':': 'COLON', ';': 'SEMI', "'": 'TICK', '"': 'QUOTE', '`': 'BACKTICK', '-': 'DASH', _: 'UNDER', '=': 'EQUALS', '+': 'PLUS', '*': 'STAR', '#': 'HASH', '%': 'PERCENT', '@': 'AT', '/': 'SLASH', '\\': 'BACKSLASH', '|': 'BAR', '(': 'LPAREN', ')': 'RPAREN', '<': 'LESS', '>': 'MORE', '^': 'CARET', '~': 'TILDE', '!': 'BANG', o: 'SMALL_O' }

const font =
  `const FONT = table([\n  [0, 0, 0, 0], [0, 0, 0, 0],\n` +
  ART.map((g) => `  [${g.rows.slice(0, 4).join(', ')}], [${g.rows.slice(4).join(', ')}, 0],`).join('\n') +
  `\n])\n` +
  Object.entries(NAMES).map(([mark, name]) => `const G_${name} = ${INDEX.get(mark)}`).join('\n') + '\n'

// What Split-Flap Live's board can say: a time, where to, a gate, and how it stands. A row is 36
// tiles: 5 for the time, 16 for the destination, 3 for the gate and 9 for the status, with a
// blank tile between them. The last number of each row colors its status: 0 white, 1 green,
// 2 amber.
const BOARD = [
  ['06:30', 'FIRST COFFEE', 'A01', 'ON TIME', 0],
  ['07:15', 'CLEAR INBOX', 'A04', 'BOARDING', 2],
  ['08:00', 'DEEP WORK', 'B12', 'ON TIME', 0],
  ['09:20', 'FIRST DRAFT', 'B07', 'GATE OPEN', 2],
  ['10:05', 'SMALL WINS', 'C03', 'ON TIME', 0],
  ['10:45', 'BUG FIXED', 'C09', 'LANDED', 1],
  ['11:30', 'FRESH IDEA', 'D02', 'BOARDING', 2],
  ['12:15', 'LUNCH BREAK', 'D05', 'ON TIME', 0],
  ['13:00', 'SECOND WIND', 'E11', 'ON TIME', 0],
  ['13:40', 'FLOW STATE', 'E06', 'BOARDING', 2],
  ['14:25', 'TESTS PASSING', 'F08', 'LANDED', 1],
  ['15:10', 'SHIP IT', 'F01', 'GATE OPEN', 2],
  ['16:00', 'PULL REQUEST', 'G10', 'ON TIME', 0],
  ['16:45', 'MERGED', 'G03', 'LANDED', 1],
  ['17:30', 'LOG OFF', 'H07', 'ON TIME', 0],
  ['18:15', 'GOOD REST', 'H02', 'BOARDING', 2],
]
const HEAD = 'TIME  DESTINATION      GATE STATUS  '
const TITLE = 'DEPARTURES  '
const line = (text) => {
  if (text.length !== 36) throw new Error(`board row is ${text.length} long: ${text}`)
  return [...text].map((c) => { if (!INDEX.has(c)) throw new Error(`no glyph for ${c}`); return INDEX.get(c) })
}
const fours = (codes) => { let s = ''; for (let i = 0; i < 36; i += 4) s += `  [${codes.slice(i, i + 4).join(', ')}],\n`; return s }
const board =
  `// Nine table rows a board row, four tiles each.\nconst FLIGHTS = ${BOARD.length}\nconst WORDS = table([\n` +
  BOARD.map(([time, to, gate, status]) => fours(line(`${time} ${to.padEnd(16)} ${gate} ${status.padEnd(9)}`))).join('') +
  `])\nconst HEAD = table([\n${fours(line(HEAD))}])\nconst TITLE = table([\n${[0, 4, 8].map((i) => `  [${[...TITLE.slice(i, i + 4)].map((c) => INDEX.get(c)).join(', ')}],\n`).join('')}])\nconst STATUS = table([${BOARD.map((b) => `[${b[4]}]`).join(', ')}])\n`

const HERE = dirname(fileURLToPath(import.meta.url))
const put = (file, mark, body) => {
  const path = join(HERE, '..', file)
  const text = readFileSync(path, 'utf8')
  const START = `// ${mark}: start\n`, END = `// ${mark}: end\n`
  const a = text.indexOf(START), b = text.indexOf(END)
  if (a < 0 || b < a) throw new Error(`marks for ${mark} not found in ${file}`)
  writeFileSync(path, text.slice(0, a + START.length) + body + text.slice(b))
}
put('ascii-campfire-live.ts', 'font table', font)
put('split-flap-live.ts', 'font table', font)
put('split-flap-live.ts', 'board table', board)
console.log(`${ART.length + 1} glyphs and ${BOARD.length} board rows written`)

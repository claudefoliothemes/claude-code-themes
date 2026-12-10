// The departure board of an old airport, built of rows of hinged flaps, where every flight goes
// somewhere worth going today: DEEP WORK, FIRST DRAFT, SMALL WINS, SHIP IT. This picture is the
// theme on its own wherever shaders do not play; where they do,
// tools/shaders/split-flap-live.ts turns the flaps live.
// Our own artwork: tiles and monospaced text. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

const COLS = 36, ROWS = 8
const TW = (W * 0.9) / COLS, TH = TW * 1.5
const LEFT = W * 0.05, TOP = H * 0.49 - (ROWS * TH) / 2
// Two pages of the board, shown in turn: time, destination, gate, status, and the status color.
const PAGES = [
  [['06:30', 'FIRST COFFEE', 'A01', 'ON TIME', 0], ['07:15', 'CLEAR INBOX', 'A04', 'BOARDING', 2], ['08:00', 'DEEP WORK', 'B12', 'ON TIME', 0], ['09:20', 'FIRST DRAFT', 'B07', 'GATE OPEN', 2], ['10:05', 'SMALL WINS', 'C03', 'ON TIME', 0], ['10:45', 'BUG FIXED', 'C09', 'LANDED', 1], ['11:30', 'FRESH IDEA', 'D02', 'BOARDING', 2], ['12:15', 'LUNCH BREAK', 'D05', 'ON TIME', 0]],
  [['13:00', 'SECOND WIND', 'E11', 'ON TIME', 0], ['13:40', 'FLOW STATE', 'E06', 'BOARDING', 2], ['14:25', 'TESTS PASSING', 'F08', 'LANDED', 1], ['15:10', 'SHIP IT', 'F01', 'GATE OPEN', 2], ['16:00', 'PULL REQUEST', 'G10', 'ON TIME', 0], ['16:45', 'MERGED', 'G03', 'LANDED', 1], ['17:30', 'LOG OFF', 'H07', 'ON TIME', 0], ['18:15', 'GOOD REST', 'H02', 'BOARDING', 2]],
]
const INK = ['#ede6cc', '#73eb80', '#ffb833']

// One run of letters, a letter a tile, starting at a tile.
const run = (text, col, row, fill) => {
  let s = ''
  ;[...text].forEach((c, i) => { if (c !== ' ') s += `<text x="${f(LEFT + (col + i + 0.5) * TW)}" y="${f(TOP + (row + 0.74) * TH)}" fill="${fill}">${c}</text>` })
  return s
}

export default function scene() {
  let tiles = ''
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) tiles += `<rect x="${f(LEFT + c * TW + TW * 0.06)}" y="${f(TOP + r * TH + TH * 0.04)}" width="${f(TW * 0.88)}" height="${f(TH * 0.92)}"/>`
  let hinges = ''
  for (let r = 0; r < ROWS; r++) hinges += `<rect x="${f(LEFT)}" y="${f(TOP + (r + 0.5) * TH - 1)}" width="${f(COLS * TW)}" height="2"/>`
  const page = (rowsOf) => rowsOf.map(([time, to, gate, status, state], r) => run(time, 0, r, INK[0]) + run(to, 6, r, INK[0]) + run(gate, 23, r, INK[0]) + run(status, 27, r, INK[state])).join('')
  let heads = ''
  for (const [text, col] of [['TIME', 0], ['DESTINATION', 6], ['GATE', 23], ['STATUS', 28]]) [...text].forEach((c, i) => { heads += `<text x="${f(LEFT + (col + i + 0.5) * TW)}" y="${f(TOP - TH * 0.42)}">${c}</text>` })
  return svgDoc({
    defs: `<radialGradient id="s-lamp" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#1b1d26"/><stop offset="1" stop-color="#050609"/></radialGradient>`,
    css: `@keyframes s-a{0%,48%{opacity:1}50%,98%{opacity:0}100%{opacity:1}}@keyframes s-b{0%,48%{opacity:0}50%,98%{opacity:1}100%{opacity:0}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#s-lamp)"/>` +
      `<rect x="${f(LEFT - TW * 0.35)}" y="${f(TOP - TH * 3)}" width="${f((COLS + 0.7) * TW)}" height="${f((ROWS + 3.3) * TH)}" fill="#07080b"/>` +
      `<g fill="#14161c">${tiles}</g>` +
      `<g font-family="Consolas,Courier New,monospace" font-weight="700" text-anchor="middle">` +
      `<text x="${f(LEFT)}" y="${f(TOP - TH * 1.5)}" font-size="${f(TH * 1.25)}" fill="#f2b233" text-anchor="start">DEPARTURES</text>` +
      `<g font-size="${f(TH * 0.44)}" fill="#d99a29">${heads}</g>` +
      `<g font-size="${f(TH * 0.78)}"><g style="animation:s-a 24s steps(240,end) infinite">${page(PAGES[0])}</g><g style="animation:s-b 24s steps(240,end) infinite">${page(PAGES[1])}</g></g></g>` +
      `<g fill="#050609">${hinges}</g>`,
  })
}

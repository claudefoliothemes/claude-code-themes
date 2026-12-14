// A printed circuit board seen from above: dark teal, long straight traces that turn on the
// diagonal, gold rings where one ends or branches, a few black chips with silver legs, and small
// lamps that blink. This picture is the theme on its own wherever shaders do not play; where
// they do, tools/shaders/circuit-board-live.ts draws the same board live with pulses of light
// running along the traces. Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

const fract = (n) => n - Math.floor(n)
const hash = (x, y) => {
  const a = fract(x * 0.1031), b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const ROWS = 22
const C = H / ROWS
const COLS = Math.ceil(W / C)

// Whether a trace crosses from a square to the one on its right, or to the one above it. Runs
// are six squares along a row and five up a column.
const across = (i, j) => hash(Math.floor((i + Math.floor(hash(j + 0.5, 91.5) * 6)) / 6) + 0.5, j + 0.5) > 0.6
const upward = (i, j) => hash(i + 0.5, Math.floor((j + Math.floor(hash(i + 0.5, 47.5) * 5)) / 5) + 100.5) > 0.62
// The chip on a square's patch of board, if it has one: its lower left square.
const chipFor = (i, j) => {
  const bi = Math.floor(i / 12), bj = Math.floor(j / 8)
  if (hash(bi + 0.5, bj + 0.5) <= 0.42) return null
  return [bi * 12 + 2 + Math.floor(hash(bi + 5.5, bj + 1.5) * 5), bj * 8 + 2 + Math.floor(hash(bi + 9.5, bj + 7.5) * 3)]
}
const underChip = (i, j) => { const at = chipFor(i, j); return at && i >= at[0] && i < at[0] + 4 && j >= at[1] && j < at[1] + 3 }

export default function scene() {
  // Squares count up from the foot of the picture, as they do in the shader.
  const X = (g) => f(g * C), Y = (g) => f(H - g * C)
  let traces = '', rings = '', lamps = '', chips = '', css = '@keyframes cb-blink{0%,100%{opacity:1}55%{opacity:.12}}@keyframes cb-run{from{stroke-dashoffset:0}to{stroke-dashoffset:-1760}}'
  const runs = ['', '', '']
  for (let j = -1; j <= ROWS; j++) for (let i = -1; i <= COLS; i++) {
    if (underChip(i, j)) continue
    const left = across(i - 1, j), right = across(i, j), down = upward(i, j - 1), up = upward(i, j)
    const count = left + right + down + up
    if (!count) continue
    const cx = i + 0.5, cy = j + 0.5
    if (count === 2 && left !== right) {
      // Two edges that meet at a corner are joined on the diagonal.
      traces += `M${X(left ? i : i + 1)} ${Y(cy)}L${X(cx)} ${Y(down ? j : j + 1)}`
    } else {
      if (left) traces += `M${X(i)} ${Y(cy)}H${X(cx)}`
      if (right) traces += `M${X(cx)} ${Y(cy)}H${X(i + 1)}`
      if (down) traces += `M${X(cx)} ${Y(j)}V${Y(cy)}`
      if (up) traces += `M${X(cx)} ${Y(cy)}V${Y(j + 1)}`
    }
    // Where a run starts, a bright dash sets out along it.
    if (right && !left) { let end = i; while (across(end, j) && !underChip(end + 1, j) && end < COLS + 2) end++; if (end - i > 3) runs[(i + j * 2 + 60) % 3] += `M${X(cx)} ${Y(cy)}H${X(end + 0.5)}` }
    if (up && !down) { let end = j; while (upward(i, end) && !underChip(i, end + 1) && end < ROWS + 2) end++; if (end - j > 3) runs[(i + j * 2 + 61) % 3] += `M${X(cx)} ${Y(cy)}V${Y(end + 0.5)}` }
    const seed = hash(i + 0.5, j + 77.5)
    if (count === 1 && seed > 0.74) {
      const fill = seed > 0.92 ? '#ff3a30' : seed > 0.84 ? '#ffa640' : '#40ff78'
      lamps += `<rect x="${f(cx * C - C * 0.17)}" y="${f(H - cy * C - C * 0.17)}" width="${f(C * 0.34)}" height="${f(C * 0.34)}" fill="${fill}" style="animation:cb-blink ${onTick(2 + (1 - seed) * 8)}s steps(1,end) -${f(Math.floor(seed * 70) / 10)}s infinite"/>`
    } else if (count === 1 || count === 3) rings += `<circle cx="${X(cx)}" cy="${Y(cy)}" r="${f(C * 0.15)}"/>`
  }
  for (let bj = -1; bj <= Math.ceil(ROWS / 8); bj++) for (let bi = -1; bi <= Math.ceil(COLS / 12); bi++) {
    const at = chipFor(bi * 12, bj * 8)
    if (!at) continue
    const [x0, y0] = at
    let legs = ''
    for (let k = 0; k < 4; k++) legs += `<rect x="${f((x0 + k + 0.35) * C)}" y="${f(H - (y0 + 3) * C)}" width="${f(C * 0.3)}" height="${f(C * 3)}"/>`
    for (let k = 0; k < 3; k++) legs += `<rect x="${f(x0 * C)}" y="${f(H - (y0 + k + 0.65) * C)}" width="${f(C * 4)}" height="${f(C * 0.3)}"/>`
    chips += `<g fill="#8a9494">${legs}</g><rect x="${f((x0 + 0.24) * C)}" y="${f(H - (y0 + 2.76) * C)}" width="${f(C * 3.52)}" height="${f(C * 2.52)}" fill="#050607" stroke="#2c3839" stroke-width="2"/><circle cx="${f((x0 + 0.62) * C)}" cy="${f(H - (y0 + 2.38) * C)}" r="${f(C * 0.11)}" fill="#3a4648"/>`
  }
  const pulses = runs.map((d, n) => `<path d="${d}" style="animation:cb-run ${onTick(13 + n * 3)}s steps(${Math.round((13 + n * 3) * 10)},end) -${n * 4}s infinite"/>`).join('')
  return svgDoc({
    defs: `<radialGradient id="cb-board" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#062226"/><stop offset="1" stop-color="#020c0e"/></radialGradient>`,
    css,
    body:
      `<rect width="${W}" height="${H}" fill="url(#cb-board)"/>` +
      `<path d="${traces}" fill="none" stroke="#0d4f55" stroke-width="${f(C * 0.17)}" stroke-linecap="round"/>` +
      `<g fill="none" stroke="#9af5ee" stroke-width="${f(C * 0.17)}" stroke-linecap="round" stroke-dasharray="70 1690">${pulses}</g>` +
      `<g fill="#031316" stroke="#d1a23d" stroke-width="${f(C * 0.11)}">${rings}</g>${lamps}${chips}`,
  })
}

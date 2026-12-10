// A camp at night drawn in the characters of a terminal: a fire of dots, plus signs and at signs,
// pines of slashes and hashes, a tent, far mountains, grass of commas and quotes, stars, and a
// moon of letter Os. This picture is the theme on its own wherever shaders do not play; where
// they do, tools/shaders/ascii-campfire-live.ts draws the same camp live, with a fire that burns.
// Our own artwork: rows of monospaced text. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'

const COLS = 120, ROWS = 44
const CELL_W = W / COLS, CELL_H = H / ROWS
const GROUND = 35 // the row the ground starts on
const FIRE_X = 60

// Rows of text from a grid of [character, color]: runs of one color share a tspan.
const esc = (c) => (c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c === '"' ? '&quot;' : c)
const rows = (grid) => {
  let out = ''
  grid.forEach((line, y) => {
    // The app reads a slash and an asterisk side by side as the start of a comment and refuses the
    // picture, so an asterisk next to a slash becomes a plus sign.
    line.forEach((cell, x) => { if (cell[0] === '*' && ((x > 0 && line[x - 1][0] === '/') || (x + 1 < line.length && line[x + 1][0] === '/'))) cell[0] = '+' })
    let spans = '', run = '', color = null, first = -1
    const flush = () => { if (run.trim()) spans += `<tspan x="${(first * CELL_W).toFixed(1)}" fill="${color}">${run.trimEnd()}</tspan>`; run = '' }
    line.forEach(([c, col], x) => {
      if (c === ' ' && !run) return
      if (run && col !== color && c !== ' ') flush()
      if (!run) { first = x; color = col }
      run += esc(c)
    })
    flush()
    if (spans) out += `<text y="${((y + 0.78) * CELL_H).toFixed(1)}">${spans}</text>`
  })
  return out
}
const blank = () => Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => [' ', '#000']))

export default function scene() {
  const rnd = rng(0xa5c11)
  const land = blank()
  const put = (x, y, c, color) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS) land[y][x] = [c, color] }
  // Stars and the moon.
  for (let i = 0; i < 110; i++) put(Math.floor(rnd() * COLS), Math.floor(rnd() * 20), rnd() > 0.8 ? '*' : rnd() > 0.5 ? '+' : '.', '#9fb4f2')
  for (let y = -4; y <= 4; y++) for (let x = -8; x <= 8; x++) { const d = (x / 8) ** 2 + (y / 4) ** 2; if (d < 1) put(22 + x, 7 + y, d < 0.4 ? '@' : d < 0.75 ? 'O' : 'o', '#f2ebb8') }
  // Far mountains: slashes up, backslashes down, a caret on each peak.
  for (let x = 0, y = 27, dir = 1, run = 6; x < COLS; x++) {
    put(x, y, dir > 0 ? '/' : '\\', '#6b7ab8')
    for (let below = y + 1; below < GROUND; below++) if (rnd() > 0.93) put(x, below, rnd() > 0.5 ? ':' : '.', '#39436e')
    run--
    // At the end of a slope the next one starts on the same row, which is what makes a peak.
    if (run <= 0 || y - dir < 18 || y - dir > 31) { dir = -dir; run = 5 + Math.floor(rnd() * 8) } else y -= dir
  }
  // Pines on both sides of the clearing.
  const pine = (cx, tall, color) => {
    for (let k = 0; k < tall; k++) {
      const y = GROUND - 2 - k, half = Math.max(0, Math.floor(((tall - k) * 0.42) * (0.7 + 0.3 * (1 - ((k * 0.45) % 1)))))
      for (let x = -half; x <= half; x++) put(cx + x, y, k === tall - 1 ? '^' : x === -half ? '/' : x === half ? '\\' : rnd() > 0.5 ? '#' : rnd() > 0.5 ? '%' : '*', color)
    }
    put(cx, GROUND - 1, '|', '#6e4a2a')
  }
  for (const [x, t, c] of [[5, 15, '#3f9b58'], [16, 11, '#2f7a45'], [27, 8, '#255f38'], [92, 9, '#255f38'], [103, 13, '#3f9b58'], [114, 16, '#3f9b58'], [36, 6, '#1f4d2e'], [84, 6, '#1f4d2e']]) pine(x, t, c)
  // The tent.
  for (let k = 0; k < 7; k++) { put(80 - 7 + k, GROUND - 1 - k, '/', '#c79a62'); put(80 + 7 - k, GROUND - 1 - k, '\\', '#c79a62') }
  for (let k = 0; k < 4; k++) put(80, GROUND - 1 - k, '|', '#c79a62')
  // Grass, brighter and warmer near the fire.
  for (let y = GROUND; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const pick = rnd(), near = 1 / (1 + ((x - FIRE_X) / 22) ** 2 + ((y - GROUND) / 5) ** 2)
    if (pick > 0.45) put(x, y, pick > 0.9 ? '"' : pick > 0.75 ? ',' : pick > 0.55 ? '.' : '_', near > 0.5 ? '#e0a040' : near > 0.25 ? '#8c7a3a' : '#3d5a2c')
  }
  for (let x = -5; x <= 5; x++) put(FIRE_X + x, GROUND - 1, x % 2 ? '=' : '#', '#b0622a')
  // The fire, three times over, each a little different; they show in turn.
  const RAMP = ' .:-=+*#%@'
  const flame = (seed) => {
    const r = rng(seed), g = blank()
    for (let k = 0; k < 15; k++) {
      const half = Math.round((15 - k) * 0.5 + (r() - 0.5) * 1.6)
      for (let x = -half; x <= half; x++) {
        const heat = Math.max(0, (1 - k / 15) * (1 - Math.abs(x) / (half + 1.5)) + (r() - 0.5) * 0.25)
        const c = RAMP[Math.min(9, Math.floor(heat * 11))]
        if (c !== ' ') g[GROUND - 2 - k][FIRE_X + x] = [c, heat > 0.62 ? '#fff0a0' : heat > 0.4 ? '#ffb030' : heat > 0.2 ? '#ff6a18' : '#b82a10']
      }
    }
    for (let i = 0; i < 4; i++) g[GROUND - 18 - Math.floor(r() * 8)][FIRE_X - 5 + Math.floor(r() * 11)] = [r() > 0.5 ? '*' : "'", '#ffb050']
    return rows(g)
  }
  const fires = [flame(11), flame(23), flame(37)]
  return svgDoc({
    defs: `<radialGradient id="a-glow" cx=".5" cy=".74" r=".4"><stop offset="0" stop-color="#ff8a2a" stop-opacity=".16"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>`,
    css: `@keyframes a-1{0%,33%{opacity:1}34%,100%{opacity:0}}@keyframes a-2{0%,33%{opacity:0}34%,66%{opacity:1}67%,100%{opacity:0}}@keyframes a-3{0%,66%{opacity:0}67%,100%{opacity:1}}`,
    body:
      `<rect width="${W}" height="${H}" fill="#04050a"/><rect width="${W}" height="${H}" fill="url(#a-glow)"/>` +
      `<g font-family="Consolas,Courier New,monospace" font-size="${(CELL_H * 0.92).toFixed(1)}" font-weight="700" xml:space="preserve">${rows(land)}` +
      fires.map((f, i) => `<g style="animation:a-${i + 1} .9s steps(1,end) infinite">${f}</g>`).join('') + `</g>`,
  })
}

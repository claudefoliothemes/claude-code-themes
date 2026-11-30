// A space chase drawn like a 16-bit console scene: a small saucer freighter runs for it past a
// desert planet while a vast wedge-shaped warship fills the top of the sky behind it. Green bolts
// streak after the freighter and red ones answer, dart fighters weave in pursuit, a shield flares,
// engines flicker, stars and asteroids slide by, and a nebula glows behind it all.
// Our own ship designs. Original art on a 320 x 200 grid of 5-unit pixels.
// Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const HULL = ['#d4d8e2', '#b0b5c2', '#8a8f9e', '#666b7a', '#464a58', '#2c2f3a']

export default function scene() {
  const rnd = rng(0xb10c)
  const { px, V, finish } = canvas()
  const sky = bands(0, ROWS, ramp(['#04050c', '#070915', '#0a0d1e'], 0, ROWS, 3))

  // Stars on a drifting layer.
  const stars = layer()
  for (let i = 0; i < 230; i++) { const x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * ROWS); stars.set(x, y, mix('#070915', i % 9 === 0 ? '#ffd8b0' : i % 6 === 0 ? '#b0d0ff' : '#ffffff', [0.3, 0.55, 0.9][i % 3])); if (i % 21 === 0) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) stars.set(x + dx, y + dy, '#5a6088') }

  // A desert planet in the lower left, lit from the upper right, with a thin rim of air.
  const PX0 = 40, PY0 = 338, PR = 206
  for (let y = PY0 - PR; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const dx = x - PX0, dy = y - PY0, d2 = dx * dx + dy * dy; if (d2 > PR * PR) continue; const d = PR - Math.sqrt(d2), light = (dx * 0.6 - dy * 0.8) / PR, n = Math.sin(x * 0.07 + Math.sin(y * 0.11) * 2) + Math.sin(y * 0.13 + x * 0.04); let c = n > 0.8 ? '#e8b878' : n > 0 ? '#d09a5c' : n > -0.9 ? '#b47e48' : '#8e5e36'; c = light > 0.72 ? c : light > 0.55 ? mix(c, '#1a0e14', 0.3) : light > 0.4 ? mix(c, '#1a0e14', 0.6) : mix(c, '#0a0810', 0.85); if (d < 2 && light > 0.5) c = d < 1 ? '#ffe2b8' : '#f0c088'; px.set(x, y, c) }

  // The warship: a vast wedge that runs off the left edge, pale armor above, shadow below, a
  // trench of lights down its side, terraces and a command tower on top.
  const TIP = 228, TY = 100
  const top = (x) => TY - ((TIP - x) / 240) * 58, mid = (x) => TY - ((TIP - x) / 240) * 16, bot = (x) => TY + ((TIP - x) / 240) * 22
  const lights = [0, 1].map(() => layer())
  for (let x = 0; x <= TIP; x++) {
    const a = Math.round(top(x)), m = Math.round(mid(x)), b = Math.round(bot(x))
    for (let y = a; y <= b; y++) {
      const upper = y < m, cell = hash(Math.floor(x / 6) * 13 + Math.floor((y - a) / 3) * 7)
      let c = upper ? (y === a ? HULL[0] : cell > 0.78 ? HULL[2] : cell < 0.14 ? HULL[0] : HULL[1]) : y === m ? HULL[5] : cell > 0.7 ? HULL[4] : HULL[3]
      if (!upper && y > m && y === b) c = HULL[5]
      px.set(x, y, c)
    }
    if (x % 7 === 3 && x < TIP - 10) { px.set(x, m, '#8a7a3a'); lights[(x / 7) % 2 | 0].set(x, m, '#ffe08a') }
    if (x % 23 === 9 && x < TIP - 40) { const y = Math.round((a + m) / 2); px.set(x, y, '#8a7a3a'); lights[(x / 23) % 2 | 0].set(x, y, '#fff2c0') }
  }
  const deck = (x0, x1, h, tone) => { for (let x = x0; x <= x1; x++) { const base = Math.round(top(x)); for (let y = base - h; y < base; y++) px.set(x, y, y === base - h ? HULL[0] : x > x1 - 3 ? HULL[3] : hash(x * 5 + y * 3) > 0.8 ? HULL[tone + 1] : HULL[tone]) } }
  deck(8, 96, 6, 1); deck(20, 80, 12, 1); deck(34, 66, 20, 2)
  { const base = Math.round(top(50)) - 20; px.rect(46, base - 12, 8, 12, HULL[2]); px.rect(46, base - 12, 2, 12, HULL[1]); px.rect(36, base - 17, 28, 5, HULL[1]); px.rect(36, base - 17, 28, 1, HULL[0]); px.rect(36, base - 13, 28, 1, HULL[4]); for (let x = 38; x < 63; x += 3) px.set(x, base - 15, '#ffe08a'); px.rect(50, base - 27, 1, 10, HULL[2]); px.rect(57, base - 21, 5, 1, HULL[0]); px.rect(59, base - 20, 1, 3, HULL[2]) }
  for (let x = 104; x < 124; x++) px.set(x, Math.round(bot(x)) - 2, x % 2 ? '#5ae0ff' : '#2a8ab8')

  // The freighter: a pale saucer with twin prongs, a glass dome, a dish, and a blue engine band.
  const FX = 246, FY = 132
  const ship = [0, 1].map((k) => {
    const g = layer(), y0 = FY + k
    for (let dy = -9; dy <= 9; dy++) for (let dx = -23; dx <= 23; dx++) { const d = (dx / 23) ** 2 + (dy / 9) ** 2; if (d > 1) continue; const ring = Math.floor(Math.sqrt(d) * 4), spoke = Math.floor(((Math.atan2(dy * 2.5, dx) + Math.PI) / 6.283) * 12); let c = dy < -4 ? HULL[0] : dy > 4 ? HULL[3] : dx + dy * 2 < -8 ? HULL[0] : HULL[1]; if (d > 0.86) c = dy > 0 ? HULL[4] : HULL[2]; else if ((ring + spoke) % 5 === 0) c = HULL[2]; else if (ring === 2 && spoke % 4 === 1) c = '#c85a4a'; g.set(FX + dx, y0 + dy, c) }
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const w = Math.max(1, 3 - Math.floor(i / 5)); g.rect(FX + 16 + i, y0 + s * 4 - (s < 0 ? w - 1 : 0), 1, w, i > 11 ? HULL[2] : s < 0 ? HULL[0] : HULL[2]) }
    for (let dy = -3; dy <= 1; dy++) for (let dx = -5; dx <= 5; dx++) if ((dx / 5) ** 2 + ((dy + 1) / 2.6) ** 2 <= 1) g.set(FX + 2 + dx, y0 - 4 + dy, dx + dy < -3 ? '#c8f0ff' : dy > -1 ? '#2a6a9a' : '#5ab0e0')
    g.rect(FX - 12, y0 - 9, 1, 3, HULL[2]); g.rect(FX - 14, y0 - 11, 5, 2, HULL[0]); g.set(FX - 12, y0 - 12, HULL[1])
    for (let dy = -6; dy <= 6; dy++) { const x = FX - Math.round(23 * Math.sqrt(1 - (dy / 9) ** 2)); g.set(x, y0 + dy, '#e8fbff'); g.set(x - 1, y0 + dy, '#7ad8ff'); if ((dy + k + 20) % 2) g.set(x - 2, y0 + dy, '#3a8ad8'); if ((dy + k + 20) % 3 === 0) g.rect(x - 5 - k, y0 + dy, 3, 1, '#2a5aa8') }
    return g
  })

  // Dart fighters weaving after it.
  const dart = (g, x, y) => { g.rect(x, y, 5, 1, HULL[1]); g.rect(x + 1, y - 1, 3, 1, HULL[0]); g.rect(x + 1, y + 1, 3, 1, HULL[3]); g.set(x + 5, y, HULL[0]); g.set(x - 1, y - 1, HULL[2]); g.set(x - 1, y + 1, HULL[2]); g.set(x - 2, y - 1, '#ff9a4a'); g.set(x - 2, y + 1, '#ff9a4a'); g.set(x + 3, y, '#1a2a3a') }
  const darts = [0, 1].map((k) => { const g = layer(); for (const [x, y, s] of [[176, 124, 1], [156, 142, -1], [190, 152, 1]]) dart(g, x + k * 2, y + (k ? s : -s)); return g })

  // Green bolts chasing the freighter, red ones answering, and a shield flare.
  const bolt = (g, x, y, dx, dy, c, core) => { for (let i = 0; i < 8; i++) { const xx = Math.round(x + dx * i), yy = Math.round(y + dy * i); g.set(xx, yy, i > 5 ? core : c); g.set(xx, yy + 1, mix(c, '#070915', 0.55)) } }
  const fire = [0, 1, 2].map((k) => { const g = layer(); for (const [x0, y0, x1, y1] of [[150, 100, 250, 126], [118, 98, 262, 136], [196, 100, 232, 124]]) { for (const ph of [0, 0.5]) { const t = (k / 3 + ph + x0 * 0.01) % 1; bolt(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (x1 - x0) / 60, (y1 - y0) / 60, '#4aff7a', '#e8ffe8') } } for (const [x0, y0, x1, y1] of [[240, 124, 150, 106], [176, 122, 240, 130]]) { const t = (k / 3 + 0.3) % 1; bolt(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (x1 - x0) / 50, (y1 - y0) / 50, '#ff4a5a', '#ffe0e0') } return g })
  const flare = [0, 1, 2, 3].map((k) => { const g = layer(); if (k < 2) for (let a = 0; a < 24; a++) { const r = 3 + k * 3; g.set(Math.round(FX + 12 + Math.cos((a / 24) * 6.283) * r * 1.3), Math.round(FY - 6 + Math.sin((a / 24) * 6.283) * r), k ? '#7ad8ff' : '#e8fbff') } return g })

  // Asteroids tumbling past in the foreground.
  const rocks = layer()
  for (const [x, y, r] of [[40, 176, 7], [120, 190, 5], [214, 182, 9], [290, 170, 4], [262, 194, 6], [170, 168, 3]]) for (let dy = -r; dy <= r; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) if ((dx / (r + 1)) ** 2 + (dy / r) ** 2 <= 0.75 + hash(dx * 5 + dy * 9 + x) * 0.3) rocks.set(x + dx, y + dy, dx - dy > r * 0.5 ? '#9a8e88' : dx - dy < -r * 0.6 ? '#2e2a30' : hash(dx + dy * 7 + x) > 0.8 ? '#4a444a' : '#6a6064')

  const starSvg = stars.svg(P), rockSvg = rocks.svg(P)
  return svgDoc({
    defs: `<radialGradient id="neb1"><stop offset="0" stop-color="#7a3ab0" stop-opacity=".36"/><stop offset="1" stop-color="#7a3ab0" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="neb2"><stop offset="0" stop-color="#1a8ab8" stop-opacity=".3"/><stop offset="1" stop-color="#1a8ab8" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="neb3"><stop offset="0" stop-color="#d04a7a" stop-opacity=".22"/><stop offset="1" stop-color="#d04a7a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="eng"><stop offset="0" stop-color="#7ad8ff" stop-opacity=".55"/><stop offset="1" stop-color="#7ad8ff" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="rim" cx=".2" cy="1.1" r="1"><stop offset=".86" stop-color="#ffc890" stop-opacity="0"/><stop offset=".93" stop-color="#ffc890" stop-opacity=".22"/><stop offset="1" stop-color="#ffc890" stop-opacity="0"/></radialGradient>`,
    css: FRAME_CSS + `@keyframes drift{0%{transform:translate(0,0)}100%{transform:translate(-1600px,0)}}@keyframes flick{0%{opacity:1}50%{opacity:.7}}`,
    body:
      sky + `<ellipse cx="1180" cy="300" rx="560" ry="300" fill="url(#neb1)"/><ellipse cx="1380" cy="760" rx="460" ry="280" fill="url(#neb2)"/><ellipse cx="700" cy="620" rx="420" ry="220" fill="url(#neb3)"/>` +
      `<g style="animation:drift 160s steps(800,end) infinite">${starSvg}<g transform="translate(1600 0)">${starSvg}</g></g>` +
      finish() + frames(lights, 1.6) + frames(fire, 0.6) + frames(darts, 1.2) +
      `<g style="animation:flick .4s steps(1,end) infinite"><ellipse cx="${(FX - 24) * P}" cy="${FY * P}" rx="70" ry="60" fill="url(#eng)"/></g>` +
      frames(ship, 2.4) + frames(flare, 2.4) +
      `<g style="animation:drift 50s steps(500,end) infinite">${rockSvg}<g transform="translate(1600 0)">${rockSvg}</g></g>`,
  })
}

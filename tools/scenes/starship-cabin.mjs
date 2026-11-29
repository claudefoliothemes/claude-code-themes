// A cozy cabin on a starship, drawn like a 16-bit console scene: a wide window looks out on a ringed
// gas giant and its moon while stars drift by, string lights twinkle along the frame, monitors
// chart and sweep on the console, a mug steams, someone in headphones sits back in the pilot chair,
// a cat sleeps on the bunk, and a hanging plant sways under the vent.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const WALL = '#1c2032', WALL_L = '#2a3048', WALL_D = '#12151f'
const X0 = 44, Y0 = 22, X1 = 276, Y1 = 114, RAD = 16

export default function scene() {
  const rnd = rng(0x57a2)
  const { px, V, finish } = canvas()
  const spaceAt = ramp(['#04050c', '#070a18', '#0b1026', '#101634'], Y0 - 6, Y1 + 6, 5)
  const space = bands(Y0 - 6, Y1 + 8, spaceAt)
  // Is a cell inside the rounded window opening, grown by pad?
  const inside = (x, y, pad = 0) => { const x0 = X0 - pad, x1 = X1 + pad, y0 = Y0 - pad, y1 = Y1 + pad, r = RAD + pad; if (x < x0 || x > x1 || y < y0 || y > y1) return false; const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x, cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y; return (x - cx) ** 2 + (y - cy) ** 2 <= r * r }

  // Outside: drifting stars, then a ringed gas giant and a small moon in front of them.
  const stars = layer()
  for (let i = 0; i < 150; i++) { const x = Math.floor(rnd() * COLS), y = Y0 - 4 + Math.floor(rnd() * (Y1 - Y0 + 8)); stars.set(x, y, mix(spaceAt(y), i % 9 === 0 ? '#ffd8b0' : i % 6 === 0 ? '#b0d0ff' : '#ffffff', [0.35, 0.6, 0.9][i % 3])); if (i % 19 === 0) { stars.set(x - 1, y, '#6a78a8'); stars.set(x + 1, y, '#6a78a8'); stars.set(x, y - 1, '#6a78a8'); stars.set(x, y + 1, '#6a78a8') } }
  const planet = layer(), PX = 212, PY = 70, PR = 30, BANDS = ['#f0d4a0', '#dcae70', '#c88c54', '#e8c088', '#b8784a', '#dcae70', '#f0d4a0', '#c89460', '#a86a40']
  const ringAt = (dx, dy) => { const yy = dy - dx * 0.16, d = (dx / 54) ** 2 + (yy / 10) ** 2; return d >= 0.55 && d <= 1 ? [d, yy] : null }
  for (let dy = -PR - 14; dy <= PR + 14; dy++) for (let dx = -58; dx <= 58; dx++) {
    const r = ringAt(dx, dy), d2 = dx * dx + dy * dy
    if (r && r[1] < 0 && d2 > PR * PR) planet.set(PX + dx, PY + dy, r[0] > 0.78 && r[0] < 0.83 ? null : r[0] > 0.8 ? '#c8b890' : '#e8dcb8')
    if (d2 <= PR * PR) { const nx = dx / PR, ny = dy / PR, nz = Math.sqrt(1 - nx * nx - ny * ny), light = nx * -0.55 + ny * -0.5 + nz * 0.67, band = BANDS[Math.floor((ny * 0.5 + 0.5) * 8.99 + Math.sin(nx * 3 + ny * 9) * 0.35 + 9) % 9]; planet.set(PX + dx, PY + dy, light > 0.5 ? band : light > 0.2 ? mix(band, '#2a1430', 0.25) : light > -0.05 ? mix(band, '#2a1430', 0.55) : mix(band, '#0a0612', 0.85)) }
    if (r && r[1] >= 0) planet.set(PX + dx, PY + dy, r[0] > 0.78 && r[0] < 0.83 ? (d2 <= PR * PR ? mix(BANDS[3], '#2a1430', 0.4) : null) : r[0] > 0.8 ? '#c8b890' : '#f4e8c8')
  }
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 26) planet.set(92 + x, 46 + y, x + y < -3 ? '#e4e8f0' : x + y > 3 ? '#5a6078' : '#a8aec0')
  planet.set(90, 45, '#8a90a4'); planet.set(94, 48, '#8a90a4')

  // The cabin wall around the window, panel seams, and the bolted window frame.
  V(0, 0, COLS, Y0 - 5, WALL); V(0, Y1 + 6, COLS, 170 - Y1 - 6, WALL); V(0, Y0 - 5, X0 - 5, Y1 - Y0 + 11, WALL); V(X1 + 6, Y0 - 5, COLS - X1 - 6, Y1 - Y0 + 11, WALL)
  for (let y = Y0 - 5; y <= Y1 + 5; y++) for (let x = X0 - 5; x <= X1 + 5; x++) { if (inside(x, y)) continue; px.set(x, y, !inside(x, y, 5) ? WALL : y < Y0 || x < X0 ? (inside(x, y, 1) ? '#8a94b8' : '#5c6688') : inside(x, y, 1) ? '#20253a' : '#3a4260') }
  for (let x = X0 + 10; x < X1; x += 22) { px.set(x, Y0 - 3, '#aab4d4'); px.set(x, Y1 + 3, '#1a1e30') }
  V(0, 0, COLS, 6, WALL_D); V(96, 6, 128, 2, '#ffd890'); for (const x of [20, 300]) { V(x, 0, 1, 170, WALL_D); V(x + 1, 0, 1, 170, WALL_L) }
  V(0, 122, COLS, 1, WALL_L); V(0, 123, COLS, 1, WALL_D)
  // String lights across the top of the window.
  const bulbs = [0, 1, 2].map(() => layer())
  for (let x = X0 + 4, i = 0; x < X1 - 2; x += 9, i++) { const y = Y0 + 2 + Math.round(3 * Math.sin((((x - X0) % 58) / 58) * Math.PI)); px.set(x, y, '#3a3040'); px.set(x + 4, y + (i % 2), '#3a3040'); const c = ['#ffd24a', '#ff8a6a', '#8ae0ff', '#c8a0ff'][i % 4]; px.set(x, y + 1, mix(c, '#1a1420', 0.5)); bulbs[i % 3].set(x, y + 1, c); bulbs[i % 3].set(x, y + 2, mix(c, '#101426', 0.5)) }

  // The console under the window: monitors, switches, a mug, a plant, books.
  V(26, 126, 268, 5, '#4a5274'); V(26, 126, 268, 1, '#6a749c'); V(26, 131, 268, 30, '#262b42'); V(26, 131, 268, 1, WALL_D)
  for (let x = 34; x < 290; x += 32) V(x, 136, 28, 20, '#1e2236')
  const blink = [0, 1, 2].map(() => layer())
  for (let x = 38, i = 0; x < 288; x += 4, i++) { if ((x - 34) % 32 > 22) continue; const y = 140 + (i % 3) * 5, c = ['#ff5a5a', '#5aff9a', '#ffd24a', '#5ac8ff'][(i * 7) % 4]; px.set(x, y, mix(c, '#1e2236', 0.7)); if (hash(i) > 0.45) blink[i % 3].set(x, y, c) }
  const monitor = (x, w, h) => { px.rect(x, 126 - h - 3, w, h + 2, '#12151f'); px.rect(x + 1, 126 - h - 2, w - 2, h, '#0a2030'); px.rect(x + w / 2 - 2, 125, 5, 1, '#12151f'); px.rect(x, 126 - h - 3, w, 1, '#3a4260') }
  monitor(56, 34, 20); monitor(232, 30, 20)
  const graph = [0, 1, 2].map((k) => { const g = layer(); for (let i = 0; i < 30; i++) { const y = 116 - Math.round(6 + 5 * Math.sin((i + k * 4) / 3) + 3 * Math.sin((i + k * 7) / 1.7)); g.set(58 + i, y, '#5aff9a'); if (i % 5 === 0) g.set(58 + i, 121, '#1a6a5a') } g.rect(58, 104, 8 + k * 3, 1, '#5ac8ff'); return g })
  const radar = [0, 1, 2, 3].map((k) => { const g = layer(), cx = 247, cy = 113; for (let a = 0; a < 24; a++) { g.set(Math.round(cx + Math.cos((a / 24) * 6.283) * 8), Math.round(cy + Math.sin((a / 24) * 6.283) * 8), '#1a6a8a') } for (let r = 0; r < 8; r++) g.set(Math.round(cx + Math.cos((k / 4) * 6.283) * r), Math.round(cy + Math.sin((k / 4) * 6.283) * r), '#5ae0ff'); g.set(cx + 3, cy - 4, k % 2 ? '#ffd24a' : '#8a6a1a'); g.set(cx - 5, cy + 2, '#5ae0ff'); return g })
  px.rect(112, 119, 8, 7, '#e8dcc8'); px.rect(112, 119, 8, 1, '#fff6e6'); px.rect(120, 121, 2, 3, '#e8dcc8'); px.rect(113, 120, 6, 1, '#6a3a24')
  const steam = [0, 1, 2].map((k) => { const g = layer(); for (let i = 0; i < 4; i++) g.set(115 + ((i + k) % 2), 116 - i * 2 - k, mix('#e8dcc8', '#101426', 0.25 + i * 0.15)); return g })
  px.rect(198, 120, 9, 6, '#d8845a'); px.rect(198, 120, 9, 1, '#f0a880'); for (const [dx, dy] of [[0, -3], [3, -5], [6, -3], [1, -7], [5, -8], [3, -10]]) { px.rect(199 + dx, 120 + dy, 2, 3, '#62b658'); px.set(199 + dx, 120 + dy, '#96d870') }
  for (const [x, c, h] of [[136, '#a83a3a', 8], [139, '#3a6a9a', 9], [142, '#c8a24a', 7]]) { px.rect(x, 126 - h, 3, h, c); px.set(x, 126 - h, mix(c, '#ffffff', 0.35)) }
  px.rect(168, 122, 18, 4, '#2a2f48'); for (let x = 169; x < 185; x += 2) px.set(x, 123, '#7a84a8')

  // The pilot chair from behind, with someone in headphones leaning back.
  for (let y = 0; y < 52; y++) { const hw = y < 6 ? 12 + y : y < 40 ? 18 : 18 - Math.round((y - 40) * 0.4); for (let x = -hw; x <= hw; x++) px.set(160 + x, 122 + y, x < -hw + 3 ? '#3a7888' : x > hw - 4 ? '#1c3e4c' : y % 9 === 8 ? '#224c5a' : '#2a5c6c') }
  for (let y = -9; y <= 2; y++) for (let x = -8; x <= 8; x++) if (x * x + (y * 1.2) ** 2 <= 70) px.set(160 + x, 116 + y, x < -4 ? '#5a3c2c' : x > 4 ? '#2e1c14' : '#44291c')
  for (let a = 0; a < 20; a++) { const x = Math.round(160 + Math.cos(Math.PI + (a / 19) * Math.PI) * 10), y = Math.round(114 + Math.sin(Math.PI + (a / 19) * Math.PI) * 9); px.set(x, y, '#ff9a4a'); px.set(x, y - 1, '#ffb878') }
  px.rect(148, 111, 4, 8, '#e8782a'); px.rect(169, 111, 4, 8, '#b85a1a'); px.rect(148, 111, 1, 8, '#ffb878')
  for (const x of [136, 180]) { px.rect(x, 146, 6, 4, '#3a4260'); px.rect(x, 146, 6, 1, '#5c6688') }
  V(0, 170, COLS, 30, '#161926'); for (let x = 0; x < COLS; x += 8) V(x, 170, 1, 30, '#0e1018'); V(0, 170, COLS, 1, '#2a3048')
  for (let y = -6; y <= 6; y++) { const hw = Math.round(52 * Math.sqrt(1 - (y / 6.6) ** 2)); px.rect(160 - hw, 186 + y, hw * 2, 1, Math.abs(y) > 4 ? '#3c2848' : y % 3 === 0 ? '#7a4a8a' : '#5a3a6a') }
  px.rect(157, 174, 6, 10, '#12151f'); px.rect(146, 184, 28, 2, '#3a4260')

  // The bunk on the left with a sleeping cat, and lockers with a hanging plant on the right.
  V(0, 132, 24, 38, '#262b42'); V(0, 126, 26, 6, '#8a3a44'); V(0, 126, 26, 1, '#b85a62'); for (let x = 2; x < 26; x += 6) V(x, 127, 1, 5, '#6a2a34'); px.rect(0, 120, 12, 6, '#e8e4dc'); px.rect(0, 120, 12, 1, '#ffffff')
  const cat = [0, 1].map((k) => { const g = layer(); for (let y = -4 - k; y <= 0; y++) { const hw = Math.round(7 * Math.sqrt(Math.max(0, 1 - (y / (4.6 + k)) ** 2))); for (let x = -hw; x <= hw; x++) g.set(16 + x, 125 + y, (x + 20) % 4 === 0 ? '#c8763a' : y < -3 ? '#f4b070' : '#e8944e') } g.rect(21, 121, 4, 4, '#e8944e'); g.set(21, 120, '#e8944e'); g.set(24, 120, '#e8944e'); g.set(22, 123, '#3a2420'); g.set(24, 123, '#3a2420'); return g })
  px.rect(3, 96, 1, 14, '#6a749c'); px.rect(1, 94, 6, 3, '#ffd890'); px.rect(0, 93, 8, 1, '#c8a24a')
  for (const y of [40, 84]) { V(296, y, 24, 40, '#232840'); V(296, y, 24, 1, WALL_L); V(298, y + 4, 20, 2, WALL_D); V(298, y + 8, 20, 2, WALL_D); px.rect(314, y + 20, 2, 5, '#6a749c') }
  sprite(px, 302, 100, ['..y..', '.yyy.', 'yyyyy', '.y.y.'], { y: '#ffd24a' }); px.rect(300, 56, 8, 6, '#e85a6a'); px.rect(302, 58, 4, 2, '#ffffff')
  for (let y = 6; y < 30; y++) px.set(36, y, '#6a749c'); px.rect(31, 30, 11, 5, '#e8dcc8'); px.rect(31, 30, 11, 1, '#ffffff')
  const vines = [0, 1].map((k) => { const g = layer(); for (const [dx, L] of [[-3, 20], [0, 14], [3, 24], [5, 12]]) for (let i = 0; i < L; i++) { const x = Math.round(36 + dx + Math.sin(i / 4 + dx) * 1.2 + (k ? 1 : -1) * (i / L) * 1.6), y = 35 + i; g.set(x, y, '#3e9048'); if (i % 4 === 1) g.rect(x + 1, y, 2, 2, '#96d870'); if (i % 4 === 3) g.rect(x - 2, y, 2, 2, '#62b658') } return g })

  const starSvg = stars.svg(P)
  return svgDoc({
    defs: `<radialGradient id="neb"><stop offset="0" stop-color="#6a3a9a" stop-opacity=".34"/><stop offset=".6" stop-color="#2a5a8a" stop-opacity=".14"/><stop offset="1" stop-color="#2a5a8a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="warm"><stop offset="0" stop-color="#ffd890" stop-opacity=".3"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="cool"><stop offset="0" stop-color="#5ae0ff" stop-opacity=".22"/><stop offset="1" stop-color="#5ae0ff" stop-opacity="0"/></radialGradient>`,
    css: FRAME_CSS + `@keyframes drift{0%{transform:translate(0,0)}100%{transform:translate(-1600px,0)}}@keyframes comet{0%{opacity:0}96%{opacity:1}}`,
    body:
      space + `<ellipse cx="560" cy="330" rx="420" ry="230" fill="url(#neb)"/>` +
      `<g style="animation:drift 200s steps(800,end) infinite">${starSvg}<g transform="translate(1600 0)">${starSvg}</g></g>` +
      `<g style="animation:comet 12s steps(1,end) -4s infinite"><path d="M520 170L640 230" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><path d="M470 145L640 230" stroke="#9ac8ff" stroke-width="8" stroke-opacity=".22" stroke-linecap="round"/></g>` +
      planet.svg(P) + finish() + frames(bulbs, 1.8) + frames(blink, 1.2) + frames(graph, 1.2) + frames(radar, 1.6) + frames(steam, 1.2) + frames(cat, 2.4) + frames(vines, 3.2) +
      `<circle cx="20" cy="${96 * P}" r="170" fill="url(#warm)"/><ellipse cx="800" cy="20" rx="420" ry="60" fill="url(#warm)"/>` +
      `<circle cx="${73 * P}" cy="${114 * P}" r="130" fill="url(#cool)"/><circle cx="${247 * P}" cy="${114 * P}" r="130" fill="url(#cool)"/>`,
  })
}

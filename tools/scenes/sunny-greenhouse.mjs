// A light theme drawn like a 16-bit console scene: a sunny glass greenhouse full of plants. Clouds
// drift past the panes, hanging vines and palm fronds sway, butterflies flutter, a cat naps in a
// patch of sun, dust floats in the light, and a letter board on the potting bench swaps to a new
// line of encouragement every few seconds.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const G = ['#c8f09a', '#96d870', '#62b658', '#3e9048', '#2a6c3a']
const WOOD = ['#e6bd86', '#cc9a62', '#a87642', '#7e562e']
const WHITE = '#fbfcf8', FRAME_SH = '#cfd6d0'
const LINES = [['YOU ARE', 'DOING GREAT'], ['ONE STEP', 'AT A TIME'], ['KEEP', 'GROWING'], ['GOOD THINGS', 'TAKE ROOT'], ['BLOOM AT', 'YOUR PACE']]

export default function scene() {
  const rnd = rng(0x6e3a)
  const { px, V, finish } = canvas()
  const skyAt = ramp(['#86ccf4', '#aadffa', '#cfeefc', '#ecf9fe'], 0, 140, 6)
  const sky = bands(0, 142, skyAt)

  // Outside: drifting clouds (their own layer), soft hills, and a hedge.
  const clouds = layer()
  const cloud = (g, cx, cy, w, h) => { for (let i = 0; i < 5; i++) { const bx = cx - w / 2 + (i + 0.5) * (w / 5), r = h * (0.6 + 0.4 * hash(cx + i)); for (let y = -r; y <= r * 0.5; y++) for (let x = -r * 1.4; x <= r * 1.4; x++) if ((x / 1.4) ** 2 + y * y <= r * r) g.set(Math.round(bx + x), Math.round(cy + y), y < -r * 0.3 ? '#ffffff' : y > r * 0.2 ? '#dbe9f6' : '#f2f8fd') } }
  for (const [x, y, w, h] of [[40, 30, 44, 8], [130, 62, 34, 6], [210, 26, 50, 9], [290, 70, 36, 7]]) cloud(clouds, x, y, w, h)
  for (let x = 0; x < COLS; x++) { const hill = Math.round(118 - 8 * Math.sin(x / 41 + 1) - 4 * Math.sin(x / 17)); px.rect(x, hill, 1, 142 - hill, '#bfe4c0'); const hedge = Math.round(130 - 3 * Math.abs(Math.sin(x / 5)) - 2 * Math.sin(x / 23)); px.rect(x, hedge, 1, 142 - hedge, x % 7 < 3 ? '#8fcf86' : '#7cc078') }

  // The glass house: a gabled roof, mullions, and a low white wall. Drawn over the clouds.
  const frame = layer()
  const ridge = (x) => Math.round(6 + Math.abs(x - 160) * 0.24)
  for (let x = 0; x < COLS; x++) { frame.rect(x, ridge(x), 1, 3, WHITE); frame.set(x, ridge(x) + 3, FRAME_SH) }
  for (let x = 0; x < COLS; x += 40) { frame.rect(x, ridge(x), 2, 142 - ridge(x), WHITE); frame.rect(x + 2, ridge(x) + 3, 1, 139 - ridge(x), FRAME_SH) }
  frame.rect(318, ridge(318), 2, 100, WHITE)
  for (const y of [44, 92]) { frame.rect(0, y, COLS, 3, WHITE); frame.rect(0, y + 3, COLS, 1, FRAME_SH) }
  for (let x = 10; x < COLS; x += 40) for (let i = 0; i < 14; i++) frame.set(x + i, 60 + i, '#ffffff')

  // Low wall and a tiled floor with patches of sun.
  V(0, 140, COLS, 12, '#f1f3ec'); V(0, 140, COLS, 2, WHITE); V(0, 151, COLS, 1, '#c8cec6')
  for (let x = 0; x < COLS; x += 16) { px.rect(x, 145, 1, 6, '#d8ded6'); px.rect(x + 8, 142, 1, 3, '#d8ded6') } px.rect(0, 145, COLS, 1, '#d8ded6')
  for (let r = 0; r < 6; r++) for (let c = 0; c < 20; c++) V(c * 16, 152 + r * 8, 16, 8, (r + c) % 2 ? '#eec3a4' : '#e6b694')
  for (let r = 0; r < 6; r++) V(0, 152 + r * 8, COLS, 1, '#d3a380')

  // Plant helpers.
  const pot = (x, base, w, h, c) => { px.rect(x - w / 2 + 1, base - h, w - 2, h, c); px.rect(x - w / 2, base - h, w, 2, mix(c, '#ffffff', 0.3)); px.rect(x + w / 2 - 3, base - h + 2, 2, h - 2, mix(c, '#000000', 0.18)); px.rect(x - w / 2 + 2, base - 1, w - 4, 1, mix(c, '#000000', 0.3)) }
  const leaf = (g, x, y, rx, ry, tone = 2) => { for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) if ((xx / (rx + 0.3)) ** 2 + (yy / (ry + 0.3)) ** 2 <= 1) g.set(x + xx, y + yy, xx + yy < -(rx + ry) * 0.35 ? G[Math.max(0, tone - 1)] : xx + yy > (rx + ry) * 0.4 ? G[Math.min(4, tone + 1)] : G[tone]) }
  const cactus = (x, base) => { px.rect(x - 2, base - 15, 5, 15, G[2]); px.rect(x - 1, base - 16, 3, 1, G[2]); px.rect(x - 1, base - 15, 1, 14, G[1]); px.rect(x + 2, base - 14, 1, 13, G[3]); px.rect(x - 6, base - 9, 4, 2, G[2]); px.rect(x - 6, base - 12, 2, 4, G[2]); px.rect(x + 3, base - 7, 4, 2, G[2]); px.rect(x + 5, base - 11, 2, 5, G[2]); for (let y = base - 14; y < base - 1; y += 3) px.set(x + 1, y, '#f4f8e0'); px.rect(x - 1, base - 18, 3, 2, '#ff8ab0'); px.set(x, base - 18, '#ffd24a') }
  const snake = (x, base) => { for (const [dx, h, t] of [[-4, 14, 3], [-2, 19, 2], [0, 22, 3], [2, 18, 2], [4, 13, 3]]) for (let i = 0; i < h; i++) { const w = i > h - 4 ? 0 : 1; px.rect(x + dx - w, base - 1 - i, w * 2 + 1, 1, i % 4 === 0 ? G[4] : G[t]); px.set(x + dx - w, base - 1 - i, '#e6e27a') } }
  const fern = (g, x, base, sway = 0) => { for (let a = -3; a <= 3; a++) for (let i = 0; i < 13; i++) { const xx = Math.round(x + a * i * 0.55 + sway * (i / 13) * 2), yy = Math.round(base - i * 1.1 + (Math.abs(a) * i * i) / 26); g.set(xx, yy, G[3]); if (i > 2) { g.set(xx - 1, yy - 1, G[i % 2 ? 1 : 2]); g.set(xx + 1, yy - 1, G[2]) } } }
  const succulent = (x, base) => { leaf(px, x - 3, base - 2, 2, 1, 1); leaf(px, x + 3, base - 2, 2, 1, 2); leaf(px, x, base - 3, 2, 2, 1); px.set(x, base - 4, G[0]); px.set(x, base - 6, '#ff9ab8') }
  const tulips = (x, base) => { for (const [dx, h, c] of [[-4, 10, '#ff6a8a'], [0, 14, '#ffd24a'], [4, 11, '#c88aff']]) { for (let i = 0; i < h; i++) px.set(x + dx, base - i, G[3]); px.rect(x + dx - 1, base - h - 3, 3, 3, c); px.set(x + dx - 1, base - h - 4, c); px.set(x + dx + 1, base - h - 4, c); px.set(x + dx - 1, base - h - 3, mix(c, '#ffffff', 0.4)); px.rect(x + dx + 1, base - 5, 2, 1, G[2]) } }
  const vines = (g, x, top, len, sway = 0) => { for (const [dx, L] of [[-3, len], [0, len * 0.7], [3, len * 0.9], [5, len * 0.5]]) for (let i = 0; i < L; i++) { const xx = Math.round(x + dx + Math.sin(i / 4 + dx) * 1.2 + sway * (i / L) * 2), yy = top + i; g.set(xx, yy, G[3]); if (i % 4 === 1) { g.rect(xx + 1, yy, 2, 2, G[1]); g.set(xx + 2, yy + 1, G[2]) } if (i % 4 === 3) { g.rect(xx - 2, yy, 2, 2, G[2]); g.set(xx - 2, yy + 1, G[3]) } } }

  // Shelves on both sides, stocked with potted plants.
  const shelf = (x0) => { V(x0, 62, 3, 98, WOOD[2]); V(x0 + 53, 62, 3, 98, WOOD[3]); for (const y of [84, 110, 136]) { V(x0, y, 56, 3, WOOD[1]); V(x0, y, 56, 1, WOOD[0]); V(x0, y + 3, 56, 1, WOOD[3]) } }
  shelf(8); shelf(256)
  pot(20, 84, 10, 7, '#d8845a'); cactus(20, 77); pot(38, 84, 9, 6, '#f4f0e8'); succulent(38, 78); pot(54, 84, 10, 7, '#6aa8d8'); tulips(54, 77)
  pot(22, 110, 12, 8, '#f0c85a'); snake(22, 102); pot(48, 110, 12, 7, '#d8845a'); fern(px, 48, 103)
  pot(20, 136, 9, 6, '#f4f0e8'); succulent(20, 130); pot(36, 136, 10, 7, '#e88aa8'); tulips(36, 129); pot(54, 136, 9, 6, '#6aa8d8'); cactus(54, 130)
  pot(268, 84, 12, 8, '#d8845a'); snake(268, 76); pot(290, 84, 9, 6, '#f0c85a'); succulent(290, 78); pot(304, 84, 9, 6, '#f4f0e8'); cactus(304, 78)
  pot(270, 110, 10, 7, '#6aa8d8'); tulips(270, 103); pot(296, 110, 13, 8, '#d8845a'); fern(px, 296, 102)
  pot(268, 136, 10, 7, '#e88aa8'); cactus(268, 129); pot(284, 136, 9, 6, '#f4f0e8'); succulent(284, 130); pot(302, 136, 11, 7, '#f0c85a'); snake(302, 129)

  // The potting bench with the letter board, seedlings, a mug, and a watering can below.
  V(96, 126, 128, 4, WOOD[1]); V(96, 126, 128, 1, WOOD[0]); V(96, 130, 128, 1, WOOD[3]); V(100, 131, 4, 30, WOOD[2]); V(216, 131, 4, 30, WOOD[3]); V(104, 150, 112, 3, WOOD[2]); V(104, 150, 112, 1, WOOD[1])
  V(130, 84, 60, 42, WOOD[2]); V(130, 84, 60, 2, WOOD[0]); V(133, 87, 54, 36, '#262b32'); for (let y = 90; y < 122; y += 3) V(133, y, 54, 1, '#2e343c')
  px.rect(102, 121, 22, 5, '#8a6a4a'); px.rect(102, 121, 22, 1, '#a8845e'); for (let x = 105; x < 122; x += 4) { px.rect(x, 117, 1, 4, G[2]); px.set(x - 1, 117, G[1]); px.set(x + 1, 116, G[1]) }
  px.rect(198, 119, 8, 7, '#f4f0e8'); px.rect(198, 119, 8, 1, '#ffffff'); px.rect(206, 121, 2, 3, '#f4f0e8'); px.rect(199, 120, 6, 1, '#8a5a34'); pot(214, 126, 8, 5, '#d8845a'); succulent(214, 121)
  const steam = [0, 1, 2].map((k) => { const g = layer(); for (let i = 0; i < 3; i++) g.set(201 + ((i + k) % 2), 116 - i * 2 - k, '#ffffff'); return g })
  px.rect(118, 140, 14, 10, '#5aa0d8'); px.rect(118, 140, 14, 1, '#8cc4f0'); px.rect(128, 141, 3, 9, '#3c7eb8'); for (let i = 0; i < 9; i++) px.set(132 + i, 143 - Math.round(i * 0.5), '#5aa0d8'); px.rect(140, 137, 3, 3, '#8cc4f0'); px.rect(121, 136, 8, 1, '#3c7eb8'); px.rect(121, 137, 1, 3, '#3c7eb8'); px.rect(128, 137, 1, 3, '#3c7eb8')
  px.rect(160, 138, 20, 12, '#c8a070'); px.rect(160, 138, 20, 2, '#e0bc8c'); px.rect(164, 142, 12, 5, '#7a5a3a'); px.rect(186, 142, 14, 8, '#d8845a'); px.rect(186, 142, 14, 2, '#eaa27c')

  // Big floor plants: a monstera on the left and a palm on the right (its fronds sway).
  pot(82, 178, 18, 14, '#d8845a')
  for (const [dx, dy] of [[-10, -16], [8, -20], [0, -30], [-14, -30], [12, -34], [-4, -42]]) { for (let i = 0; i < 16; i++) px.set(Math.round(82 + (dx * i) / 16), Math.round(164 + (dy * i) / 16), G[3]); leaf(px, 82 + dx, 164 + dy, 8, 6, 2); for (let i = -6; i <= 6; i += 3) { px.g[164 + dy + 2][82 + dx + i] = null; px.g[164 + dy + 3][82 + dx + i] = null } px.rect(82 + dx - 5, 164 + dy, 10, 1, G[1]) }
  pot(244, 180, 16, 13, '#f4f0e8'); px.rect(243, 132, 3, 36, WOOD[3]); px.rect(243, 132, 1, 36, WOOD[2])
  const frond = (g, sway) => { for (const [ang, L] of [[-2.6, 26], [-2.1, 30], [-1.57, 28], [-1.05, 30], [-0.5, 26], [-2.9, 18], [-0.2, 18]]) for (let i = 2; i < L; i++) { const droop = (i * i) / 60, x = Math.round(244 + Math.cos(ang) * i + sway * (i / L) * 2), y = Math.round(132 + Math.sin(ang) * i + droop); g.set(x, y, G[3]); if (i % 2) { g.set(x, y - 1, G[1]); g.set(x - 1, y + 1, G[2]); g.set(x + 1, y + 1, G[2]) } } }
  // Hanging planters with trailing vines that sway.
  for (const x of [118, 202]) { for (let y = ridge(x) + 3; y < 58; y++) px.set(x, y, '#8a8a80'); px.rect(x - 6, 58, 13, 6, '#f4f0e8'); px.rect(x - 6, 58, 13, 1, '#ffffff'); px.rect(x - 5, 64, 11, 1, '#c8c8c0'); leaf(px, x - 3, 56, 3, 2, 1); leaf(px, x + 3, 55, 3, 2, 2) }
  const sway = [0, 1].map((k) => { const g = layer(); vines(g, 118, 64, 22, k ? 1 : -1); vines(g, 202, 64, 26, k ? -1 : 1); frond(g, k ? 1 : -1); return g })

  // A cat napping on a cushion in the sun, breathing.
  const CX = 152, CY = 182
  for (let y = -3; y <= 3; y++) { const hw = Math.round(17 * Math.sqrt(1 - (y / 3.6) ** 2)); px.rect(CX - hw, CY + 4 + y, hw * 2, 1, y < 0 ? '#8cb8e8' : '#6a9ad0') }
  const cat = [0, 1].map((k) => { const g = layer(); for (let y = -5 - k; y <= 2; y++) { const hw = Math.round(11 * Math.sqrt(Math.max(0, 1 - ((y + 1) / (5 + k)) ** 2))); for (let x = -hw; x <= hw; x++) g.set(CX + x, CY + y, y < -3 ? '#f4b070' : (x + 30) % 4 === 0 ? '#c8763a' : '#e8944e') } for (let y = -4; y <= 2; y++) for (let x = -4; x <= 4; x++) if (x * x + (y + 1) ** 2 <= 14) g.set(CX + 10 + x, CY - 1 + y, x < -1 ? '#f4b070' : '#e8944e'); for (const [x, y] of [[7, -5], [8, -6], [12, -5], [13, -6]]) g.set(CX + x, CY + y, '#e8944e'); g.set(CX + 8, CY - 2, '#3a2420'); g.set(CX + 9, CY - 1, '#3a2420'); g.set(CX + 11, CY - 1, '#3a2420'); g.set(CX + 12, CY - 2, '#3a2420'); g.set(CX + 10, CY, '#ff9ab0'); for (let x = -12; x < -2; x++) g.set(CX + x, CY + 3, x % 3 ? '#e8944e' : '#c8763a'); return g })

  // Butterflies and dust in the light.
  const fly = (c) => [0, 1].map((k) => { const g = layer(); sprite(g, 20, 100, k ? ['.a.a.', '.aba.', '..b..'] : ['a...a', 'aabaa', '.aba.'], { a: c, b: '#3a2a30' }); return g })
  const dust = [0, 1, 2].map((k) => { const g = layer(); for (let i = 0; i < 24; i++) g.set(20 + ((i * 43 + k * 11) % 250), 20 + ((i * 31 + k * 17) % 150), '#fffbe0'); return g })
  const board = LINES.map(([a, b], k) => `<g style="animation:f5 30s steps(1,end) -${((5 - k) % 5) * 6}s infinite" font-family="Courier New, Consolas, monospace" font-weight="700" font-size="38" fill="#fbfcf8" text-anchor="middle"><text x="800" y="510">${a}</text><text x="800" y="574">${b}</text></g>`).join('')
  const cloudSvg = clouds.svg(P)

  return svgDoc({
    defs: `<linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0" stop-opacity=".5"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="sun"><stop offset="0" stop-color="#fffbe0" stop-opacity=".9"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient>`,
    css: FRAME_CSS + `@keyframes f5{0%{opacity:1}20%{opacity:0}}@keyframes drift{0%{transform:translate(0,0)}100%{transform:translate(-1600px,0)}}` +
      `@keyframes fl1{0%{transform:translate(0,0)}25%{transform:translate(260px,-120px)}50%{transform:translate(520px,20px)}75%{transform:translate(240px,90px)}100%{transform:translate(0,0)}}` +
      `@keyframes fl2{0%{transform:translate(900px,-200px)}25%{transform:translate(1100px,-60px)}50%{transform:translate(1260px,-240px)}75%{transform:translate(1040px,-330px)}100%{transform:translate(900px,-200px)}}`,
    body:
      sky + `<circle cx="120" cy="60" r="330" fill="url(#sun)"/>` +
      `<g style="animation:drift 200s steps(200,end) infinite">${cloudSvg}<g transform="translate(1600 0)">${cloudSvg}</g></g>` +
      frame.svg(P) + finish() + frames(sway, 3.2) + frames(cat, 2.4) + frames(steam, 1.2) + board +
      `<path d="M0 60L420 60L1180 1000L560 1000Z" fill="url(#beam)"/><path d="M620 60L860 60L1600 880L1600 1000L1400 1000Z" fill="url(#beam)" opacity=".7"/>` +
      `<g style="animation:fl1 16s steps(40,end) infinite">${frames(fly('#ffd24a'), 0.4)}</g><g style="animation:fl2 20s steps(50,end) infinite">${frames(fly('#ff8ab0'), 0.4)}</g>` +
      frames(dust, 2.4),
  })
}

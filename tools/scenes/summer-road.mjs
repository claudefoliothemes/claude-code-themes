// A light theme, anime style, drawn like a 16-bit console scene: a seaside road on a bright summer
// day. Towering clouds stand over a sparkling sea, a girl in a straw hat watches the water with her
// hair and dress stirring, a bicycle leans on the guardrail, power lines run down the coast, a
// ferry crosses the horizon, gulls wheel, small clouds drift, and sunflowers nod in the breeze.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const CLOUD = ['#ffffff', '#f2f7fe', '#d8e6f8', '#b4caec', '#93aede']
const HZ = 122

export default function scene() {
  const rnd = rng(0x5a3e)
  const { px, V, finish } = canvas()
  const skyAt = ramp(['#2a82e6', '#4a9cf0', '#7cbff8', '#b4defc', '#e2f4ff'], 0, HZ, 7)
  const seaAt = ramp(['#3f8fe0', '#2f7cd4', '#2a70c8'], HZ, 150, 4)
  const sky = bands(0, HZ, skyAt) + bands(HZ, 150, seaAt)

  // A towering cloud: many overlapping puffs, shaded bright on top and blue underneath.
  const tower = (g, cx, base, w, h, seed) => {
    const puffs = []
    for (let i = 0; i < 80; i++) { const lvl = (i / 80) ** 1.25, spread = w * (1 - lvl) ** 0.8 * 0.95 + 8; puffs.push([cx + (hash(seed + i * 7) - 0.5) * spread + lvl * w * 0.08, base - lvl * h, 7 + hash(seed + i * 11) * (w * 0.09) * (1 - lvl * 0.5)]) }
    for (let y = Math.round(base - h - 16); y <= base; y++) for (let x = Math.round(cx - w / 2 - 16); x <= cx + w / 2 + 16; x++) { let best = 9; for (const [bx, by, r] of puffs) { const dx = x - bx, dy = y - by; if (dx * dx + dy * dy <= r * r) best = Math.min(best, Math.max(0, Math.min(4, Math.floor((dy / r) * 2.4 + (dx / r) * 1.1 + 1.5)))) } if (best < 9) g.set(x, y, y > base - 3 ? CLOUD[4] : CLOUD[best]) }
  }
  tower(px, 226, 118, 150, 96, 3); tower(px, 62, 116, 96, 50, 40); tower(px, 136, 119, 60, 22, 80)
  const drift = layer(); for (const [x, y, w] of [[40, 22, 26], [150, 12, 20], [270, 30, 30]]) for (let r = 0; r < 4; r++) drift.rect(x + [4, 0, 2, 7][r], y + r, w - [8, 0, 4, 14][r], 1, r === 3 ? CLOUD[2] : CLOUD[0])

  // A far cape, the horizon line, and sunlight glinting on the sea.
  for (let x = 0; x < 70; x++) { const top = HZ - Math.round(7 * Math.sin((x / 70) * Math.PI) ** 0.7 + Math.sin(x / 5)); px.rect(x, top, 1, HZ - top, x % 5 < 2 ? '#5aa878' : '#6cb888'); px.set(x, top, '#8ad09a') }
  px.rect(0, HZ, COLS, 1, '#d6efff')
  const glint = [0, 1].map((k) => { const g = layer(); for (let i = 0; i < 80; i++) { const x = Math.floor(hash(i * 5 + 1) * COLS), y = HZ + 2 + Math.floor(hash(i * 9 + 2) ** 1.6 * 26); if (i % 2 === k) g.rect(x, y, 2 + (i % 3), 1, i % 5 === 0 ? '#ffffff' : '#bfe2ff') } return g })
  const ferry = layer(); ferry.rect(10, HZ - 3, 14, 3, '#f6f8fb'); ferry.rect(13, HZ - 5, 8, 2, '#f6f8fb'); ferry.rect(16, HZ - 7, 2, 2, '#e85a4a'); ferry.rect(10, HZ - 1, 14, 1, '#3a6aa8'); for (let x = 12; x < 23; x += 2) ferry.set(x, HZ - 3, '#3a6aa8')

  // The guardrail, a low seawall, the road, and a grassy verge with wildflowers.
  V(0, 150, COLS, 6, '#e8ecf0'); V(0, 150, COLS, 1, '#ffffff'); V(0, 155, COLS, 1, '#b8c0cc')
  V(0, 144, COLS, 2, '#f8fafc'); V(0, 146, COLS, 1, '#c4ccd8'); for (let x = 6; x < COLS; x += 18) { V(x, 143, 2, 7, '#f8fafc'); V(x + 2, 144, 1, 6, '#c4ccd8') }
  V(0, 156, COLS, 4, '#d4d8de'); V(0, 160, COLS, 24, '#a2aab6'); V(0, 160, COLS, 1, '#8a929e'); V(0, 183, COLS, 1, '#eef0f2')
  for (let x = 8; x < COLS; x += 30) V(x, 171, 16, 2, '#f4f0d8')
  for (let i = 0; i < 60; i++) px.set(Math.floor(rnd() * COLS), 161 + Math.floor(rnd() * 22), rnd() < 0.5 ? '#98a0ac' : '#aeb6c2')
  V(0, 184, COLS, 16, '#68be5c'); for (let x = 0; x < COLS; x++) { const h = 1 + Math.round(Math.abs(Math.sin(x * 1.7)) * 2); px.rect(x, 184 - h, 1, h, x % 3 ? '#7ccc68' : '#58ae50') }
  for (let i = 0; i < 70; i++) { const x = Math.floor(rnd() * COLS), y = 185 + Math.floor(rnd() * 14); px.set(x, y, i % 4 === 0 ? ['#ffffff', '#ffe14a', '#ff9ac0'][i % 3] : '#4e9e48'); if (i % 4 !== 0) px.set(x, y - 1, '#8ad674') }

  // Utility poles with sagging wires, a few sparrows, and a bus stop.
  const POLES = [38, 148, 264]
  for (const x of POLES) { V(x, 56, 3, 100, '#7a6a5e'); V(x, 56, 1, 100, '#9a8a7c'); px.rect(x - 8, 62, 19, 2, '#6a5a50'); px.rect(x - 6, 70, 15, 2, '#6a5a50'); for (const dx of [-8, -2, 4, 10]) px.rect(x + dx, 60, 1, 2, '#d8dce0') }
  px.rect(152, 76, 6, 10, '#8a9098'); px.rect(152, 76, 6, 1, '#b4bac2')
  for (const [yo, sag] of [[62, 10], [70, 8]]) for (let x = -20; x < COLS + 20; x++) { let a = POLES[0] - 110, b = POLES[0]; for (let i = 0; i < POLES.length; i++) { if (x >= POLES[i]) { a = POLES[i]; b = POLES[i + 1] ?? POLES[i] + 116 } } const t = (x - a) / (b - a); px.set(x, Math.round(yo + sag * Math.sin(Math.PI * t)), '#4a4450') }
  for (const x of [88, 93, 101]) { px.rect(x, 69, 3, 2, '#7a5a3a'); px.set(x + 3, 69, '#7a5a3a'); px.set(x + 1, 68, '#5a3e28') }
  px.rect(104, 124, 2, 34, '#c8ccd4'); for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y <= 40) px.set(105 + x, 120 + y, x * x + y * y > 26 ? '#ffffff' : '#3a7ae0'); px.rect(102, 119, 7, 2, '#ffffff'); px.rect(100, 130, 11, 9, '#ffffff'); for (let y = 132; y < 138; y += 2) px.rect(102, y, 7, 1, '#9aa2b0')
  px.rect(114, 150, 26, 2, '#4a9ae0'); px.rect(114, 150, 26, 1, '#7abaf0'); px.rect(116, 152, 2, 6, '#8a929e'); px.rect(136, 152, 2, 6, '#8a929e'); px.rect(114, 142, 26, 2, '#4a9ae0'); px.rect(115, 144, 1, 6, '#8a929e'); px.rect(138, 144, 1, 6, '#8a929e')

  // A bicycle leaning on the rail.
  const ring = (cx, cy, r) => { for (let a = 0; a < 48; a++) px.set(Math.round(cx + Math.cos((a / 48) * 6.283) * r), Math.round(cy + Math.sin((a / 48) * 6.283) * r), '#3a3e4a'); for (let a = 0; a < 6; a++) px.set(Math.round(cx + Math.cos(a * 1.047) * (r - 3)), Math.round(cy + Math.sin(a * 1.047) * (r - 3)), '#c8ccd4'); px.set(cx, cy, '#8a929e') }
  ring(238, 152, 7); ring(262, 152, 7)
  for (let i = 0; i <= 12; i++) { px.set(238 + i, 152 - i, '#e84a4a'); px.set(250 + i, 140 + i, '#e84a4a') } px.rect(244, 140, 14, 1, '#e84a4a'); px.rect(250, 140, 1, 12, '#c83a3a'); px.rect(247, 137, 6, 2, '#3a2a24'); px.rect(259, 134, 1, 8, '#c8ccd4'); px.rect(256, 133, 7, 1, '#3a2a24'); px.rect(261, 137, 8, 6, '#c8a878'); px.rect(261, 137, 8, 1, '#e8c898')

  // The girl in a straw hat, seen from behind; her hair and hem stir in the breeze.
  const GX = 204, GY = 124
  sprite(px, GX, GY, [
    '....hhhhhhh....',
    '...hhhhhhhhh...',
    '..rrrrrrrrrrr..',
    'bbbbbbbbbbbbbbb',
    '.bbbbbbbbbbbbb.',
    '....kkkkkkk....',
    '....kkkkkkk....',
    '...skkkkkkks...',
    '..ssdkkkkkdss..',
    '..swddkkkddws..',
    '..swdddddddws..',
    '..swdddddddws..',
    '...sdddddddz...',
    '...ddddddddz...',
    '...ddddddddz...',
    '..dddddddddzz..',
    '..dddddddddzz..',
    '.ddddddddddzz..',
    '.dddddddddzzz..',
    '.dddddddddzzz..',
    '....ss...ss....',
    '....ss...ss....',
    '....ss...ss....',
    '....ss...ss....',
    '....ss...ss....',
    '...ooo..ooo....',
  ], { h: '#f6e2a0', b: '#e8cc82', r: '#e85a4a', k: '#2a2030', s: '#f6d2b0', w: '#f6d2b0', d: '#ffffff', z: '#d8e2f2', o: '#c88a5a' })
  for (let y = GY + 28; y < GY + 30; y++) px.rect(GX + 2, y, 12, 1, y === GY + 28 ? '#8a94a4' : '#98a2b0')
  const breeze = [0, 1].map((k) => { const g = layer(); for (let i = 0; i < 7; i++) { g.set(GX + 11 + k + Math.floor(i / 3), GY + 7 + i, '#2a2030'); if (i > 2) g.set(GX + 12 + k + Math.floor(i / 2), GY + 7 + i, '#2a2030') } for (let i = 0; i < 4; i++) { g.set(GX + 13 + k, GY + 16 + i, '#ffffff'); g.set(GX + 14 + k, GY + 17 + i, '#d8e2f2') } g.rect(GX + 13, GY + 2, 3 + k, 1, '#e85a4a'); g.set(GX + 15 + k, GY + 3, '#e85a4a'); return g })

  // Sunflowers in the foreground, nodding; gulls overhead.
  const flowers = [0, 1].map((k) => { const g = layer(); for (const [x, top, r] of [[14, 150, 7], [34, 162, 6], [300, 156, 7], [284, 168, 5]]) { const sw = k ? 1 : 0; for (let y = top; y < ROWS; y++) g.set(x + Math.round(sw * (1 - (y - top) / (ROWS - top))), y, '#3e9048'); for (const [dy, dir] of [[14, -1], [22, 1], [30, -1]]) for (let i = 1; i < 7; i++) { g.set(x + dir * i, top + dy - Math.round(i * 0.4), '#62b658'); g.set(x + dir * i, top + dy + 1 - Math.round(i * 0.4), '#3e9048') } const cx = x + sw; for (let a = 0; a < 14; a++) { const ax = Math.cos((a / 14) * 6.283), ay = Math.sin((a / 14) * 6.283); for (let d = r - 3; d <= r; d++) g.set(Math.round(cx + ax * d), Math.round(top + ay * d), d === r ? '#f6b820' : '#ffd84a') } for (let y = -r + 3; y <= r - 3; y++) for (let xx = -r + 3; xx <= r - 3; xx++) if (xx * xx + y * y <= (r - 3) ** 2 + 1) g.set(cx + xx, top + y, (xx + y) % 2 ? '#7a4a22' : '#5a3418') } return g })
  const gulls = [0, 1].map((k) => { const g = layer(); for (const [x, y] of [[10, 40], [22, 34], [30, 44]]) sprite(g, x, y, k ? ['w.....w', '.ww.ww.', '...w...'] : ['.......', 'www.www', '...w...'], { w: '#ffffff' }); return g })

  const driftSvg = drift.svg(P)
  return svgDoc({
    defs: `<radialGradient id="sun"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset=".25" stop-color="#fff8d8" stop-opacity=".45"/><stop offset="1" stop-color="#fff8d8" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="heat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".3"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`,
    css: FRAME_CSS + `@keyframes drift{0%{transform:translate(0,0)}100%{transform:translate(-1600px,0)}}@keyframes ferry{0%{transform:translate(-160px,0)}100%{transform:translate(1640px,0)}}@keyframes fly{0%{transform:translate(-200px,0)}100%{transform:translate(1800px,-60px)}}`,
    body:
      sky + `<circle cx="1420" cy="110" r="300" fill="url(#sun)"/>` +
      `<g style="animation:drift 240s steps(240,end) infinite">${driftSvg}<g transform="translate(1600 0)">${driftSvg}</g></g>` +
      `<g style="animation:ferry 180s steps(900,end) -70s infinite">${ferry.svg(P)}</g>` +
      finish() + frames(glint, 1.2) + `<rect y="${HZ * P}" width="${W}" height="60" fill="url(#heat)"/>` + frames(breeze, 1.6) + frames(flowers, 3.2) +
      `<g style="animation:fly 40s steps(400,end) -12s infinite">${frames(gulls, 0.6)}</g>`,
  })
}

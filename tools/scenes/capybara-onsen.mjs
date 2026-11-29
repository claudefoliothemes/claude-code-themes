// Capybaras soaking in a hot spring on a snowy evening, drawn like a 16-bit console scene: three
// sleepy capybaras and a baby sit chin-deep in a steaming rock pool, one balancing a yuzu on its
// head, one wearing a folded towel, one with a little bird perched on top. Yuzu bob on the water,
// ears twitch, a bamboo spout trickles, a stone lantern and paper lanterns glow, and snow falls.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const FUR = ['#d8a468', '#b98049', '#96622f', '#74481f', '#4e2e16']
const SNOW = ['#f6f9ff', '#dfe7f6', '#bcc8e6', '#96a4cc']
const ROCK = ['#8890ac', '#636a86', '#474d66', '#30354a']
const WL = 106 // where the water starts

// A capybara facing us, chin-deep: a boxy head with a pale muzzle, a broad nose, sleepy closed
// eyes, pink cheeks, and small round ears, with its back rising from the water behind.
function capy(g, cx, top, s, opts = {}) {
  const R = (v) => Math.round(v * s), hw0 = R(17), hh = R(31)
  const hwAt = (y) => { const t = y / hh; return Math.round(t < 0.24 ? hw0 * (0.58 + Math.sqrt(t / 0.24) * 0.42) : t < 0.74 ? hw0 : hw0 * (1 - ((t - 0.74) / 0.26) ** 2 * 0.2)) }
  for (let y = R(12); y < hh + R(3); y++) { const w = Math.round(R(27) * Math.sqrt(Math.max(0, 1 - ((y - hh) / R(15)) ** 2))); for (let x = -w; x <= w; x++) g.set(cx + x, top + y, y < R(15) ? FUR[1] : x > w * 0.5 ? FUR[3] : FUR[2]) }
  for (const sx of [-1, 1]) for (let y = -R(2); y <= R(2); y++) for (let x = -R(2); x <= R(2); x++) if (x * x + y * y <= R(2) ** 2 + 1) g.set(cx + sx * R(15) + x, top + R(5) + y, x * x + y * y < 2 ? FUR[4] : sx < 0 ? FUR[1] : FUR[2])
  for (let y = 0; y < hh; y++) { const hw = hwAt(y); for (let x = -hw; x <= hw; x++) g.set(cx + x, top + y, y > hh - R(3) ? FUR[3] : x > hw - R(4) ? FUR[2] : y < R(6) && x < hw * 0.3 ? FUR[0] : x < -hw + R(2) ? FUR[0] : FUR[1]) }
  for (let y = -R(6); y <= R(6); y++) for (let x = -R(10); x <= R(10); x++) if ((x / R(11)) ** 2 + (y / R(7)) ** 2 <= 1) g.set(cx + x, top + R(22) + y, y > R(4) ? FUR[1] : FUR[0])
  for (let y = 0; y < R(3); y++) for (let x = -R(4) + (y !== 1 ? 1 : 0); x <= R(4) - (y !== 1 ? 1 : 0); x++) g.set(cx + x, top + R(16) + y, y === 0 ? FUR[3] : FUR[4])
  g.set(cx - R(2), top + R(17), '#1c100a'); g.set(cx + R(2), top + R(17), '#1c100a')
  for (let y = 0; y < R(4); y++) g.set(cx, top + R(19) + y, FUR[3]); for (let x = -R(2); x <= R(2); x++) g.set(cx + x, top + R(23), FUR[3])
  for (const sx of [-1, 1]) { const ex = cx + sx * R(10), ey = top + R(11); for (let i = -R(2); i <= R(2); i++) g.set(ex + i, ey + (Math.abs(i) === R(2) ? 1 : 0), '#2a1810'); if (s > 0.8) g.rect(cx + sx * R(13) - 1, top + R(17), 2, 2, '#e89a8a'); else g.set(cx + sx * R(13), top + R(17), '#e89a8a') }
  const wy = top + hh + R(2)
  for (let x = -R(30); x <= R(30); x++) if ((x + 60) % 6 !== 0) g.set(cx + x, wy, '#b6efe6'); for (let x = -R(20); x <= R(20); x++) if ((x + 60) % 4 === 0) g.set(cx + x, wy + 2, '#8fdcd2')
  if (opts.yuzu) yuzu(g, cx, top - R(3), s > 0.8 ? 4 : 2)
  if (opts.towel) { g.rect(cx - R(9), top - R(3), R(18), R(4), '#f4f6fb'); g.rect(cx - R(9), top - R(3), R(18), 1, '#ffffff'); g.rect(cx - R(9), top, R(18), 1, '#c8d0e4'); g.rect(cx - R(2), top - R(3), 2, R(4), '#8ab4e8'); g.rect(cx + R(4), top - R(3), 2, R(4), '#8ab4e8') }
}
function yuzu(g, x, y, r) { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + 1) g.set(x + xx, y + yy, xx + yy < -r * 0.6 ? '#ffd858' : yy > r * 0.4 ? '#e2861a' : '#ffae2a'); g.set(x, y - r - 1, '#3a7a3a'); g.set(x + 1, y - r - 1, '#5aa84a'); g.set(x + 2, y - r, '#5aa84a') }

export default function scene() {
  const rnd = rng(0xca9c)
  const { px, V, finish } = canvas()
  const skyAt = ramp(['#10142e', '#182042', '#242c5a', '#363a72'], 0, 52, 5)
  const sky = bands(0, 54, skyAt)

  // Snowy mountains, pines, and bamboo behind a fence capped with snow.
  for (let x = 0; x < COLS; x++) { const top = Math.round(30 - 14 * Math.abs(Math.sin(x / 47 + 0.6)) - 5 * Math.abs(Math.sin(x / 19))); for (let y = top; y < 54; y++) px.set(x, y, y < top + 3 ? '#8e98c4' : '#39406e') }
  const pine = (x, base, h) => { for (let i = 0; i < h; i++) { const w = Math.floor((i % 9) * 0.9 + i * 0.16) + 1, y = base - h + i; px.rect(x - w, y, w * 2 + 1, 1, i % 9 < 2 ? SNOW[1] : i % 9 < 3 ? SNOW[2] : '#1c3a40'); if (i % 9 >= 3) px.set(x - w, y, '#2c5258') } }
  pine(22, 54, 40); pine(52, 54, 30); pine(268, 54, 36); pine(300, 54, 46)
  for (const [x, lean] of [[150, 0.1], [158, -0.05], [166, 0.18]]) for (let i = 0; i < 46; i++) { const xx = x + Math.round(i * lean), y = 54 - i; px.rect(xx, y, 2, 1, i % 9 === 0 ? '#2a4a34' : '#4a8a54'); if (i % 13 === 5) { px.rect(xx + 2, y, 5, 1, '#3a7446'); px.rect(xx + 3, y - 1, 4, 1, SNOW[1]) } }
  for (let x = 0; x < COLS; x += 4) { const tall = (x / 4) % 2; V(x, 50 - tall, 3, 44 + tall, tall ? '#6c6648' : '#7c7654'); V(x + 3, 51, 1, 42, '#3e3a2c') }
  V(0, 60, COLS, 2, '#4a4434'); V(0, 84, COLS, 2, '#4a4434')
  for (let x = 0; x < COLS; x++) { const h = 2 + Math.round(Math.abs(Math.sin(x / 6)) * 1.4); px.rect(x, 50 - h, 1, h, SNOW[0]); px.set(x, 49, SNOW[2]) }
  // A strip of snowy ground, a stone lantern, and paper lanterns on a rope.
  V(0, 92, COLS, 16, SNOW[1]); for (let x = 0; x < COLS; x++) { const d = Math.round(Math.sin(x / 15) * 1.5); px.rect(x, 91 + d, 1, 2, SNOW[0]) }
  const TX = 34
  px.rect(TX - 5, 98, 11, 3, ROCK[1]); px.rect(TX - 2, 84, 5, 14, ROCK[1]); px.rect(TX - 2, 84, 1, 14, ROCK[0]); px.rect(TX - 6, 80, 13, 4, ROCK[1]); px.rect(TX - 6, 80, 13, 1, ROCK[0])
  px.rect(TX - 5, 70, 11, 10, ROCK[2]); px.rect(TX - 3, 72, 7, 6, '#ffd070'); px.rect(TX - 3, 72, 7, 1, '#fff0b0'); px.rect(TX, 72, 1, 6, ROCK[2])
  px.poly([[TX - 9, 70], [TX + 10, 70], [TX + 1, 62]], ROCK[1]); px.rect(TX - 8, 68, 17, 1, SNOW[0]); px.rect(TX - 5, 66, 11, 2, SNOW[0]); px.rect(TX - 2, 64, 5, 2, SNOW[0]); px.rect(TX - 1, 60, 3, 3, ROCK[0])
  const rope = (x) => Math.round(8 + (x - 180) * 0.06 + 8 * Math.sin(((x - 180) / 140) * Math.PI))
  for (let x = 180; x < COLS; x++) px.set(x, rope(x), '#1a1418')
  const paper = [0, 1].map(() => layer())
  ;[[208, '#e8503a'], [248, '#f0903a'], [288, '#e8503a']].forEach(([x, c], i) => { const y0 = rope(x) + 1; paper.forEach((g, k) => { const dx = (k + i) % 2; for (let y = 0; y < 13; y++) { const hw = Math.round(5 * Math.sqrt(1 - ((y - 6) / 7) ** 2)); for (let xx = -hw; xx <= hw; xx++) g.set(x + dx + xx, y0 + 2 + y, xx < -hw / 2 ? mix(c, '#ffffff', 0.35) : xx > hw / 2 ? mix(c, '#000000', 0.3) : y % 3 === 0 ? mix(c, '#000000', 0.15) : c) } g.rect(x + dx - 2, y0 + 1, 5, 1, '#1a1418'); g.rect(x + dx - 2, y0 + 15, 5, 1, '#1a1418'); g.rect(x + dx - 3, y0 + 2, 7, 1, SNOW[0]) }) })

  // The pool fills the foreground; boulders with snow caps line its far edge and corners.
  const waterAt = ramp(['#66d4c4', '#48b4ae', '#32949c', '#26748a', '#1e5c78'], WL, ROWS, 6)
  for (let y = WL; y < ROWS; y += 2) V(0, y, COLS, 2, waterAt(y))
  const boulder = (x, y, r, snowy) => { for (let yy = -r; yy <= Math.round(r * 0.7); yy++) for (let xx = -r - 2; xx <= r + 2; xx++) { const d = (xx / (r + 2)) ** 2 + (yy / r) ** 2; if (d > 1) continue; let c = yy > r * 0.3 ? ROCK[3] : xx + yy * 1.5 < -r * 0.7 ? ROCK[0] : xx > r * 0.4 ? ROCK[2] : ROCK[1]; if (snowy && yy < -r * 0.3) c = d > 0.8 ? SNOW[2] : SNOW[0]; px.set(x + xx, y + yy, c) } }
  for (let x = -4; x < COLS + 8; x += 13) boulder(x + Math.round(hash(x) * 4), WL - 1 + Math.round(hash(x + 3) * 3), 6 + Math.round(hash(x + 9) * 3), true)
  for (let x = -8; x < COLS + 8; x++) if ((x + 80) % 7 > 1) px.set(x, WL + 5 + ((x + 80) % 11 === 0 ? 1 : 0), '#b6efe6')

  // The capybaras: the big one with a yuzu, one with a towel, one with a bird, and a baby in front.
  const A = [162, 112], B = [236, 122], C = [84, 120], K = [128, 156]
  capy(px, C[0], C[1], 0.9); capy(px, B[0], B[1], 0.9, { towel: true }); capy(px, A[0], A[1], 1.1, { yuzu: true }); capy(px, K[0], K[1], 0.55, { yuzu: true })
  sprite(px, C[0] - 3, C[1] - 5, ['.yyy.', 'yyyyyo', 'ywwy.', '.yy..'], { y: '#f4e070', w: '#fff8c8', o: '#e8882a' }); px.set(C[0] - 1, C[1] - 4, '#2a1810')
  const twitch = [0, 1, 2, 3].map((k) => { const g = layer(); if (k === 3) { for (const [cx, top, s] of [[A[0], A[1], 1.1], [K[0], K[1], 0.55]]) { const r = Math.round(2 * s); g.rect(cx - Math.round(15 * s) - r, top + Math.round(5 * s) - r - 1, r * 2 + 1, 1, FUR[1]); g.rect(cx - Math.round(15 * s) - r - 1, top + Math.round(5 * s) - r, 1, r + 1, FUR[1]) } g.set(C[0] + 2, C[1] - 5, '#e8882a') } return g })
  const bob = [0, 1].map((k) => { const g = layer(); for (const [x, y, ph, r] of [[36, 150, 0, 3], [196, 164, 1, 3], [282, 162, 0, 3], [62, 182, 1, 4], [246, 186, 1, 4], [170, 188, 0, 3]]) { const yy = y + ((k + ph) % 2); yuzu(g, x, yy, r); for (let i = -r - 3; i <= r + 3; i++) if ((i + 20) % 3) g.set(x + i, yy + r + 1, '#b6efe6') } return g })

  // Corner rocks in front, a bamboo spout trickling in, and a wooden bucket on a rock.
  boulder(8, 196, 16, true); boulder(30, 204, 12, false); boulder(310, 194, 18, true); boulder(286, 204, 11, false)
  const SPX = 296
  px.rect(SPX, 76, 4, 32, '#5a9a5c'); px.rect(SPX, 76, 1, 32, '#8ac87a'); for (const y of [84, 96]) px.rect(SPX, y, 4, 1, '#2f5a38'); px.rect(SPX - 1, 74, 6, 2, SNOW[0])
  for (let i = 0; i < 26; i++) { const x = SPX - i, y = 84 + Math.round(i * 0.2); px.rect(x, y, 1, 3, i % 8 === 0 ? '#2f5a38' : '#5a9a5c'); px.set(x, y, '#8ac87a') }
  const trickle = [0, 1].map((k) => { const g = layer(); for (let y = 92; y < 114; y++) g.set(SPX - 26 + ((y + k) % 3 === 0 ? 1 : 0), y, (y + k) % 2 ? '#d6fbf6' : '#8fe0d8'); for (const [dx, dy] of k ? [[-3, 0], [3, -1], [0, -2], [-5, 1]] : [[-2, -1], [2, 0], [4, -2], [5, 1]]) g.set(SPX - 26 + dx, 114 + dy, '#e8fffb'); return g })
  const BX = 298, BY = 168
  px.rect(BX, BY, 14, 10, '#b8875a'); px.rect(BX, BY, 14, 1, '#dcb07c'); for (const x of [BX + 3, BX + 7, BX + 11]) px.rect(x, BY + 1, 1, 9, '#8a6238'); px.rect(BX, BY + 3, 14, 1, '#4a3626'); px.rect(BX, BY + 8, 14, 1, '#4a3626')

  // Light on the water, falling snow, and soft steam.
  const shimmer = [0, 1].map((k) => { const g = layer(); for (let i = 0; i < 70; i++) { const x = Math.floor(hash(i * 3 + 1) * COLS), y = WL + 8 + Math.floor(hash(i * 7 + 2) * (ROWS - WL - 10)); if (i % 2 === k && !px.get(x, y) ) g.rect(x, y, 3 + (i % 4), 1, mix(waterAt(y), '#ffffff', 0.32)) } return g })
  const snow = [0, 1, 2].map((k) => { const g = layer(); for (let i = 0; i < 90; i++) { const x = (i * 67 + k * 23) % COLS, y = (i * 41 + k * 31) % (ROWS - 2); g.set(x, y, '#ffffff'); if (i % 4 === 0) g.set(x + 1, y, '#dfe7f6') } return g })
  const steam = [0, 1, 2].map((k) => `<g fill="#ffffff" style="animation:f3 3.6s steps(1,end) -${(((3 - k) % 3) * 1.2).toFixed(1)}s infinite">` +
    Array.from({ length: 11 }, (_, i) => { const x = 60 + i * 150 + ((i * 53 + k * 37) % 70), y = 600 - ((i * 71 + k * 100) % 300), r = 56 + ((i * 29) % 50); return `<ellipse cx="${x % W}" cy="${y}" rx="${r}" ry="${Math.round(r * 0.5)}" fill-opacity="${(0.07 + ((i + k) % 3) * 0.035).toFixed(2)}"/>` }).join('') + `</g>`).join('')

  return svgDoc({
    defs: `<radialGradient id="lamp"><stop offset="0" stop-color="#ffcc6a" stop-opacity=".45"/><stop offset="1" stop-color="#ffcc6a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2050" stop-opacity=".32"/><stop offset="1" stop-color="#1a2050" stop-opacity=".1"/></linearGradient>` +
      `<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8fffb" stop-opacity="0"/><stop offset=".5" stop-color="#e8fffb" stop-opacity=".16"/><stop offset="1" stop-color="#e8fffb" stop-opacity="0"/></linearGradient>`,
    css: FRAME_CSS + `@keyframes glow{0%{opacity:1}50%{opacity:.82}}`,
    body:
      sky + finish() + frames(paper, 3.2) + frames(shimmer, 1.6) + frames(bob, 2.4) + frames(twitch, 4.8) + frames(trickle, 0.4) +
      `<rect y="${48 * P}" width="${W}" height="${60 * P}" fill="url(#dusk)"/><rect y="${92 * P}" width="${W}" height="${40 * P}" fill="url(#mist)"/>` +
      `<g style="animation:glow 2.4s steps(1,end) infinite"><circle cx="${TX * P}" cy="${75 * P}" r="170" fill="url(#lamp)"/></g>` +
      [208, 248, 288].map((x) => `<circle cx="${x * P}" cy="${(rope(x) + 9) * P}" r="95" fill="url(#lamp)"/>`).join('') +
      steam + frames(snow, 1.5),
  })
}

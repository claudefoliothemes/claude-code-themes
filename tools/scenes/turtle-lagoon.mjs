// A sea turtle glides through a sunlit lagoon, drawn like a 16-bit console scene: it strokes its
// long front flippers and drifts across the reef while a smaller turtle crosses the other way far
// off. Shafts of light ripple down from the surface, a school of small fish turns over the coral,
// two butterflyfish cruise the reef, sea grass and an anemone sway, and bubbles rise from the sand.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const SAND = 174
const SHELL = ['#e6c67c', '#b98c46', '#8c6432', '#5c3e20']
const SKIN = ['#a8cc94', '#72a070', '#4c7656'], BELLY = '#eedfa6'

// One sea turtle centered on (cx, cy) with a shell `a` pixels long from middle to end. Returns the
// still body plus four frames each of the near flippers and the far front flipper. `haze` blends
// it toward the water color, for a turtle far away.
function turtle(cx, cy, a, flip = false, haze = 0) {
  const b = Math.round(a * 0.5), tone = (c) => (haze ? mix(c, '#1c8cc0', haze) : c)
  const put = (g, dx, dy, c) => g.set(cx + (flip ? -Math.round(dx) : Math.round(dx)), cy + Math.round(dy), tone(c))
  const body = layer(), gap = Math.max(4, Math.round(a / 3))
  // Tail and neck first, so the shell covers their roots.
  for (let i = 0; i < Math.max(2, a / 6); i++) put(body, -a - i, b * 0.12 + i * 0.3, SKIN[1])
  for (let dx = a - 3; dx <= a + a * 0.22; dx++) for (let dy = -b * 0.34; dy <= b * 0.22; dy++) put(body, dx, dy, dy > b * 0.05 ? BELLY : SKIN[1])
  // The shell: a high dome over a pale flat underside, with plate seams and a dark rim.
  for (let dx = -a; dx <= a; dx++) {
    const r = Math.sqrt(Math.max(0, 1 - (dx / a) ** 2)), top = -Math.round(b * r), bot = Math.round(b * 0.4 * r)
    for (let dy = top; dy <= bot; dy++) {
      const v = dy / b
      let c = v > 0.14 ? (dy === bot ? '#c4b07a' : BELLY) : v > 0 ? SHELL[3] : v < -0.7 ? SHELL[0] : v < -0.3 ? SHELL[1] : SHELL[2]
      if (v <= 0 && v > -0.92 && ((dx + Math.round(dy * 0.6) + 600) % gap === 0 || dy === -Math.round(b * 0.5 * r))) c = SHELL[3]
      if (v > 0 && v <= 0.14 && (dx + 600) % gap === Math.floor(gap / 2)) c = SHELL[1]
      put(body, dx, dy, c)
    }
  }
  // The head: rounded, speckled, pale under the chin, with a dark eye.
  const hx = a + a * 0.34, hy = -b * 0.12, rx = a * 0.3, ry = a * 0.21
  for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
    if ((dx / rx) ** 2 + (dy / ry) ** 2 > 1) continue
    put(body, hx + dx, hy + dy, dy > ry * 0.45 ? BELLY : dy < -ry * 0.55 ? SKIN[0] : hash(dx * 7 + dy * 13 + a) > 0.7 ? SKIN[2] : SKIN[1])
  }
  const ex = hx + rx * 0.4, ey = hy - ry * 0.25
  put(body, ex, ey, '#10141c'); if (a > 12) { put(body, ex + 1, ey, '#10141c'); put(body, ex, ey + 1, '#10141c'); put(body, ex + 1, ey + 1, '#10141c'); put(body, ex + 1, ey, '#f4fbff') }
  if (a > 12) for (let i = 0; i < rx * 0.5; i++) put(body, hx + rx * 0.5 + i, hy + ry * 0.4, SKIN[2])

  // A flipper is a tapering blade swept back from its root at `deg` below straight back.
  const blade = (g, ax, ay, len, deg, wid, far) => {
    const t0 = (deg * Math.PI) / 180
    for (let i = 0; i <= len; i++) {
      const t = i / len, ang = t0 + t * 0.35, x = ax - Math.cos(ang) * i, y = ay + Math.sin(ang) * i
      const w = Math.max(0.6, (wid / 2) * (t < 0.2 ? 0.55 + t * 2.25 : Math.pow(1 - (t - 0.2) / 0.8, 0.7)))
      for (let oy = -Math.ceil(w); oy <= Math.ceil(w); oy++) for (let ox = -Math.ceil(w); ox <= Math.ceil(w); ox++) {
        if (ox * ox + oy * oy > w * w + 0.6) continue
        const c = oy < -w * 0.3 ? SKIN[0] : hash(Math.round(x + ox) * 5 + Math.round(y + oy) * 11) > 0.72 ? SKIN[2] : SKIN[1]
        put(g, x + ox, y + oy, far ? mix(c, '#14507c', 0.45) : c)
      }
    }
  }
  const stroke = [-42, 4, 50, 4], kick = [12, 24, 36, 24]
  const near = stroke.map((deg, k) => { const g = layer(); blade(g, -a * 0.78, b * 0.2, a * 0.5, kick[k], a * 0.24, false); blade(g, a * 0.5, b * 0.12, a * 1.25, deg, a * 0.36, false); return g })
  const far = stroke.map((deg) => { const g = layer(); blade(g, a * 0.62, -b * 0.02, a * 1.1, deg + 12, a * 0.32, true); return g })
  return { body, near, far }
}

export default function scene() {
  const rnd = rng(0x40a0)
  const { px, V, finish } = canvas()
  const water = bands(0, SAND, ramp(['#5cdce2', '#34bcda', '#1e98ca', '#1476b0', '#0d5a92', '#0a4678'], 0, SAND, 6))

  // The surface seen from below: bright ripples that shift.
  const surface = [0, 1].map((k) => { const g = layer(); for (let x = 0; x < COLS; x++) { const w = Math.sin(x / 9 + k * 2.2) + Math.sin(x / 4.3 + k), y = Math.round(2 + w); if (w > 0.2) { g.set(x, y, '#d8fbfb'); g.set(x, y + 1, '#98ecee') } if (Math.sin(x / 6 + k * 1.4) > 0.75) g.set(x, 6 + (x % 3), '#84e4ea') } return g })

  // The reef: a hazy far ridge, a nearer ridge of rock, then pale rippled sand.
  for (let x = 0; x < COLS; x++) {
    const far = Math.round(138 - 14 * Math.abs(Math.sin(x / 37 + 0.6)) - 5 * Math.abs(Math.sin(x / 11)))
    for (let y = far; y < SAND; y++) px.set(x, y, y === far ? '#2a9cc8' : '#1c82b4')
    const mid = Math.round(158 - 10 * Math.abs(Math.sin(x / 23 + 2)) - 4 * Math.abs(Math.sin(x / 7 + 1)) - (x < 70 || x > 250 ? 8 : 0))
    for (let y = mid; y < SAND; y++) px.set(x, y, y === mid ? '#2a84ac' : y < mid + 3 ? '#16648e' : hash(x * 3 + y * 7) > 0.9 ? '#16648e' : '#0f5078')
  }
  V(0, SAND, COLS, ROWS - SAND, '#b9cfae')
  for (let y = SAND; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const wv = Math.sin(x / 7 + Math.sin(y / 3) * 1.6 + y * 0.7); if (y === SAND) px.set(x, y, '#d9e8c4'); else if (wv > 0.78) px.set(x, y, '#93b09c'); else if (wv < -0.92) px.set(x, y, '#dcebc8') }

  // Corals. Each grows up from a base point on the reef or the sand.
  const brain = (cx, base, r, c) => { for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) if (x * x + y * y * 1.5 <= r * r) px.set(cx + x, base + y, (x + Math.round(Math.sin(y * 0.9) * 2) + 40) % 4 === 0 ? c[2] : y < -r * 0.5 ? c[0] : c[1]) }
  const branch = (x, y, len, ang, w, c, seed) => { for (let i = 0; i < len; i++) { const xx = Math.round(x + Math.sin(ang) * i), yy = Math.round(y - Math.cos(ang) * i); px.rect(xx, yy, w, 1, c[1]); px.set(xx, yy, c[0]) } if (len > 4) { const ex = x + Math.sin(ang) * len, ey = y - Math.cos(ang) * len; branch(ex, ey, len * 0.68, ang - 0.5 - hash(seed) * 0.3, Math.max(1, w - 1), c, seed + 1); branch(ex, ey, len * 0.62, ang + 0.45 + hash(seed + 5) * 0.3, Math.max(1, w - 1), c, seed + 2) } }
  const fan = (cx, base, r, c) => { px.rect(cx, base - 4, 2, 5, c[1]); for (let y = -r; y <= 0; y++) for (let x = -r; x <= r; x++) { const d = Math.sqrt(x * x + y * y); if (d > r) continue; const spoke = Math.abs(((Math.atan2(-y, x) / Math.PI) * 11) % 1 - 0.5) > 0.36; if (spoke || Math.round(d) % 4 === 0) px.set(cx + x, base - 4 + y, Math.round(d) % 4 === 0 ? c[0] : c[1]) } }
  const tubes = (cx, base, c, seed) => { for (let i = 0; i < 4; i++) { const h = 7 + Math.floor(hash(seed + i) * 9), x = cx + i * 4 - 6; px.rect(x, base - h, 3, h, c[1]); px.rect(x, base - h, 1, h, c[0]); px.rect(x, base - h, 3, 1, c[2]) } }
  const table = (cx, base, w, c) => { px.rect(cx - 1, base - 7, 3, 7, c[2]); for (let x = -w; x <= w; x++) { const t = Math.round(2 * Math.sqrt(1 - (x / w) ** 2)); px.rect(cx + x, base - 8 - t, 1, t + 2, c[1]); px.set(cx + x, base - 8 - t, c[0]) } }
  const PINK = ['#ff9ab4', '#e8668c', '#b04470'], ORANGE = ['#ffc070', '#ff8a3c', '#c85a24'], VIOLET = ['#c8a0ff', '#9468e0', '#6440b0'], GOLD = ['#ffe680', '#ecc040', '#7a5a18'], TEAL = ['#7ae8c8', '#38b89c', '#1e7c74'], RED = ['#ff8a80', '#e04a50', '#a02c3c']
  brain(34, 172, 13, PINK); branch(60, 172, 13, -0.1, 3, ORANGE, 3); fan(86, 174, 15, VIOLET); tubes(14, 176, GOLD, 1); table(112, 176, 13, TEAL)
  brain(214, 176, 9, GOLD); fan(242, 172, 17, RED); branch(268, 170, 15, 0.08, 3, PINK, 9); brain(294, 172, 14, VIOLET); tubes(312, 178, ORANGE, 7); table(180, 180, 10, PINK); branch(140, 180, 9, 0, 2, TEAL, 21)
  // A starfish and a few shells and pebbles on the sand.
  for (const [x, y] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-2, 1], [2, 1], [-2, -1], [2, -1], [0, -2], [-1, 2], [1, 2]]) px.set(160 + x, 190 + y, x === 0 && y === 0 ? '#ffc070' : '#ff8a3c')
  for (let i = 0; i < 16; i++) { const x = Math.floor(rnd() * COLS), y = SAND + 4 + Math.floor(rnd() * 20); px.set(x, y, i % 3 ? '#e9f1d6' : '#8aa494'); if (i % 4 === 0) px.set(x + 1, y, '#f6f8e8') }
  // Dark rock in the front corners frames the view.
  for (let x = 0; x < 46; x++) { const h = Math.round(22 * Math.pow(1 - x / 46, 1.4) + 2 * Math.sin(x / 3)); for (let y = ROWS - h; y < ROWS; y++) { px.set(x, y, y === ROWS - h ? '#1c6c8c' : '#0a3a5c'); px.set(COLS - 1 - x, y, y === ROWS - h ? '#1c6c8c' : '#0a3a5c') } }

  // Sea grass and an anemone that sway, and light that ripples on the sand.
  const grass = [0, 1].map((k) => { const g = layer(); for (const [bx, h] of [[124, 16], [128, 21], [132, 14], [196, 18], [200, 23], [204, 15], [50, 12], [276, 14], [280, 19]]) for (let i = 0; i < h; i++) { const x = bx + Math.round(Math.sin(i / 4 + bx + (k ? 1.1 : 0)) * (1 + (i / h) * 2.4)); g.set(x, 182 - i, i > h - 3 ? '#7ce0a0' : '#2ea878'); g.set(x + 1, 182 - i, '#1e7c64') } return g })
  const anemone = [0, 1].map((k) => { const g = layer(), ax = 228, ay = 184; for (let x = -5; x <= 5; x++) g.rect(ax + x, ay - 2, 1, 3, Math.abs(x) > 3 ? '#a03c78' : '#c85094'); for (let t = -5; t <= 5; t++) for (let i = 0; i < 8; i++) { const x = ax + t + Math.round(Math.sin(i / 3 + t + (k ? 1.4 : 0)) * 1.2 + t * i * 0.06); g.set(x, ay - 3 - i, i > 5 ? '#ffd0ec' : '#ee7cc0') } return g })
  const caustic = [0, 1].map((k) => { const g = layer(); for (let y = SAND + 2; y < ROWS - 2; y += 3) for (let x = 0; x < COLS; x++) if (Math.sin(x / 5 + y * 1.3 + k * 2.6) + Math.sin(x / 13 - y + k * 1.7) > 1.55) g.set(x, y, '#f4fbe0'); return g })
  const bubbles = [0, 1, 2, 3].map((k) => { const g = layer(); for (const [bx, n] of [[100, 8], [236, 9], [300, 7]]) for (let i = 0; i < n; i++) { const y = 166 - i * 19 - k * 5, x = bx + Math.round(Math.sin(i * 1.3 + k) * 2); if (y > 8) { g.set(x, y, '#e0fbff'); if (i % 2) { g.set(x + 1, y, '#a4ecf4'); g.set(x, y - 1, '#ffffff') } } } return g })

  // Swimmers: the turtle up close, a second one far off, a school, and two butterflyfish.
  const hero = turtle(72, 92, 30), away = turtle(40, 40, 13, true, 0.4)
  const school = [0, 1].map((k) => { const g = layer(); for (let i = 0; i < 30; i++) { const x = 20 + Math.floor(hash(3 + i * 3) * 120), y = 118 + Math.floor(hash(3 + i * 7) * 34); g.rect(x, y, 3, 1, i % 3 ? '#ffb48c' : '#ffe0b4'); g.set(x + 1, y - 1, '#ffb48c'); g.set(x - 1, y + ((i + k) % 2 ? 0 : -1), '#f07c5c') } return g })
  const FISH = ['....yyy....', 't..yyyyyy..', 'tt.yyyyykw.', 'ttyyyyyykww', 'tt.yyyyykw.', 't..yyyyyy..', '....yyy....'], FPAL = { y: '#ffdc50', t: '#f2a832', k: '#1c2028', w: '#f6f6ee' }
  const pair = layer(); sprite(pair, 40, 150, FISH, FPAL, true); sprite(pair, 58, 156, FISH, FPAL, true)

  const turtleSvg = (t, period) => frames(t.far, period) + t.body.svg(P) + frames(t.near, period)
  return svgDoc({
    defs: `<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8fffb" stop-opacity=".38"/><stop offset="1" stop-color="#e8fffb" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a4678" stop-opacity="0"/><stop offset="1" stop-color="#062c54" stop-opacity=".5"/></linearGradient>`,
    css: FRAME_CSS +
      `@keyframes glide{0%{transform:translate(-560px,0)}100%{transform:translate(1700px,0)}}@keyframes bob{0%{transform:translateY(0)}25%{transform:translateY(-10px)}50%{transform:translateY(-20px)}75%{transform:translateY(-10px)}}` +
      `@keyframes back{0%{transform:translate(1560px,0)}100%{transform:translate(-460px,60px)}}@keyframes sch{0%{transform:translate(1600px,0)}100%{transform:translate(-800px,-40px)}}` +
      `@keyframes cruise{0%{transform:translate(1500px,0)}100%{transform:translate(-500px,-30px)}}@keyframes shim{0%{opacity:1}50%{opacity:.55}}`,
    body:
      water +
      `<g style="animation:shim 3.2s steps(1,end) infinite"><path d="M100 0L250 0L560 900L430 900ZM690 0L800 0L1000 800L900 800ZM1200 0L1350 0L1600 900L1470 900Z" fill="url(#ray)"/></g>` +
      `<g style="animation:shim 3.2s steps(1,end) -1.6s infinite"><path d="M400 0L490 0L720 760L650 760ZM940 0L1070 0L1320 860L1210 860Z" fill="url(#ray)"/></g>` +
      frames(surface, 1.2) +
      `<g style="animation:back 130s steps(650,end) -40s infinite">${turtleSvg(away, 3.2)}</g>` +
      finish() + frames(caustic, 1.6) +
      `<rect y="${120 * P}" width="${W}" height="${H - 120 * P}" fill="url(#deep)"/>` +
      `<g style="animation:sch 60s steps(300,end) -18s infinite">${frames(school, 0.6)}</g>` +
      `<g style="animation:cruise 80s steps(400,end) -50s infinite">${pair.svg(P)}</g>` +
      `<g style="animation:glide 96s steps(480,end) -30s infinite"><g style="animation:bob 9.6s steps(1,end) infinite">${turtleSvg(hero, 2.4)}</g></g>` +
      frames(grass, 2.4) + frames(anemone, 1.8) + frames(bubbles, 1.6),
  })
}

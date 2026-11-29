// The big tank at an aquarium, drawn like a 16-bit console scene: a whale shark glides past a wall
// of glass with a slow sweep of its tail, a manta ray flaps the other way, schools of fish turn
// together, bubbles rise, and shafts of light ripple down through deep blue water. Visitors watch in
// silhouette: a child points up beside a parent, a couple stands close, someone holds up a phone.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const FLOOR = 184, DARK = '#04060f', RIM = '#2c6cb8'

export default function scene() {
  const rnd = rng(0xa9a1)
  const { px, V, finish } = canvas()
  const waterAt = ramp(['#48a8e8', '#2c84d0', '#1a62b0', '#104488', '#0b2e62', '#08204a'], 0, FLOOR, 7)
  const water = bands(0, FLOOR, waterAt)

  // Rocks and coral along the tank floor, darker toward the front.
  const reef = layer()
  for (let x = 0; x < COLS; x++) { const far = Math.round(FLOOR - 22 - 10 * Math.abs(Math.sin(x / 31 + 1)) - 4 * Math.abs(Math.sin(x / 9))); reef.rect(x, far, 1, FLOOR - far, '#0f3468'); reef.set(x, far, '#1c4c8c'); const near = Math.round(FLOOR - 10 - 6 * Math.abs(Math.sin(x / 19)) - 3 * Math.abs(Math.sin(x / 5 + 2))); reef.rect(x, near, 1, FLOOR - near, '#0a2450'); reef.set(x, near, '#14407c') }
  for (const [x, h] of [[30, 16], [36, 11], [96, 14], [210, 18], [216, 12], [280, 15], [150, 10]]) for (let i = 0; i < h; i++) { const sx = Math.round(Math.sin(i / 3 + x) * 1.5); reef.rect(x + sx, FLOOR - 10 - i, 2, 1, '#123e74'); if (i % 4 === 2) { reef.rect(x + sx + 2, FLOOR - 10 - i, 3, 1, '#123e74'); reef.rect(x + sx - 3, FLOOR - 11 - i, 3, 1, '#0f3468') } }

  // The whale shark: broad flat head, pale belly, rows of white spots, tall dorsal fin.
  const shark = layer(), L = 128, SX = 10, SY = 72
  const half = (t) => 15 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)), 0.55) * (t > 0.93 ? 1 - (t - 0.93) * 4 : 1)
  for (let i = 0; i < L; i++) { const t = i / L, hh = Math.max(2, Math.round(half(t))); for (let y = -hh; y <= hh; y++) { const v = y / hh; let c = v > 0.45 ? (v > 0.8 ? '#7c9cc4' : '#a8c4e2') : v < -0.6 ? '#2e5a98' : '#1e4480'; if (v <= 0.4 && v > -0.9 && (i + Math.round(y * 1.5)) % 7 === 0 && (y + 40) % 4 === 0) c = '#e4f0ff'; if (v <= 0.4 && i % 14 === 3 && t > 0.2) c = mix(c, '#e4f0ff', 0.1); shark.set(SX + i, SY + y, c) } }
  for (let i = 0; i < 16; i++) shark.rect(SX + 62 - Math.round(i * 0.9), SY - Math.round(half(0.5)) - i, Math.max(1, 14 - i), 1, i < 2 ? '#2e5a98' : '#1e4480')
  for (let i = 0; i < 6; i++) shark.rect(SX + 30 - i, SY - Math.round(half(0.25)) - i, Math.max(1, 6 - i), 1, '#1e4480')
  for (let i = 0; i < 18; i++) shark.rect(SX + 86 - Math.round(i * 1.3), SY + 8 + i, Math.max(1, 12 - Math.round(i * 0.6)), 1, i < 3 ? '#16386c' : '#1a3e76')
  shark.set(SX + 118, SY - 3, '#04060f'); shark.set(SX + 119, SY - 3, '#e4f0ff'); shark.rect(SX + 120, SY + 3, 7, 1, '#0c2248'); for (const dx of [96, 100, 104]) shark.rect(SX + dx, SY - 4, 1, 8, '#16386c')
  const tail = [0, 1].map((k) => { const g = layer(), bx = SX + 2, sw = k ? 2 : -2; for (let i = 0; i < 24; i++) { g.rect(bx - Math.round(i * 0.7), SY - 2 - i + Math.round((sw * i) / 12), Math.max(2, 7 - Math.round(i * 0.2)), 1, '#1e4480'); if (i < 14) g.rect(bx - Math.round(i * 0.6), SY + 2 + i + Math.round((sw * i) / 12), Math.max(2, 6 - Math.round(i * 0.3)), 1, '#1a3e76') } return g })
  // A manta ray flapping its wings.
  const manta = [0, 1, 2].map((k) => { const g = layer(), mx = 280, my = 120, lift = [-8, 0, 7][k]; for (let x = -26; x <= 26; x++) { const a = Math.abs(x) / 26, wy = Math.round(lift * a * a), th = Math.max(1, Math.round(6 * (1 - a) ** 0.8)); for (let y = 0; y < th; y++) g.set(mx + x, my + wy + y - Math.round(th / 2), y === th - 1 && th > 2 ? '#c8dcf4' : a > 0.85 ? '#2a548e' : '#16305c') } for (let i = 0; i < 20; i++) g.set(mx + 6 + i, my + 1 + Math.round(Math.sin(i / 5) * 1), '#16305c'); g.rect(mx - 7, my - 4, 2, 3, '#16305c'); g.rect(mx - 3, my - 4, 2, 3, '#16305c'); return g })
  // Schools of small fish, each a short dash with a tail flick.
  const school = (n, w, h, c1, c2, seed) => [0, 1].map((k) => { const g = layer(); for (let i = 0; i < n; i++) { const x = 20 + Math.floor(hash(seed + i * 3) * w), y = 20 + Math.floor(hash(seed + i * 7) * h); g.rect(x, y, 3, 1, i % 3 ? c1 : c2); g.set(x + 1, y - 1, c1); g.set(x - 1, y + (((i + k) % 2) ? 0 : -1), c2) } return g })
  const bubbles = [0, 1, 2, 3].map((k) => { const g = layer(); for (const [bx, n] of [[44, 7], [200, 9], [268, 6]]) for (let i = 0; i < n; i++) { const y = 168 - i * 19 - k * 5, x = bx + Math.round(Math.sin(i * 1.3 + k) * 2); if (y > 8) { g.set(x, y, '#bfe4ff'); if (i % 2) { g.set(x + 1, y, '#8ac4f0'); g.set(x, y - 1, '#e8f6ff') } } } return g })

  // The gallery: glass mullions, a dark floor, and visitors in silhouette with a blue rim of light.
  V(0, 0, COLS, 6, DARK); for (const x of [0, 104, 212, 316]) { V(x, 0, 4, FLOOR, DARK); V(x + 4, 6, 1, FLOOR - 6, '#12305c') }
  V(0, FLOOR, COLS, ROWS - FLOOR, DARK); V(0, FLOOR, COLS, 1, '#163c70')
  const person = (g, x, h, o = {}) => {
    const hr = Math.max(3, Math.round(h * 0.1)), top = 194 - h, sw = Math.round(h * 0.17), put = (xx, yy, edge) => g.set(xx, yy, edge ? RIM : DARK)
    for (let y = -hr; y <= hr; y++) for (let xx = -hr; xx <= hr; xx++) if (xx * xx + y * y <= hr * hr + 1) put(x + xx, top + hr + y, xx * xx + y * y > (hr - 1) ** 2 && y < 1)
    if (o.hair) for (let y = 0; y < Math.round(h * 0.2); y++) for (let xx = -hr - 1; xx <= hr + 1; xx++) put(x + xx, top + hr + y, xx === -hr - 1)
    for (let y = hr * 2 + 1; y < h * 0.56; y++) { const w = o.skirt && y > h * 0.36 ? sw + Math.round((y - h * 0.36) * 0.5) : sw; for (let xx = -w; xx <= w; xx++) put(x + xx, top + y, xx === -w && top + y < FLOOR) }
    for (let y = Math.floor(h * 0.56); y < h; y++) for (const lx of [-Math.round(sw * 0.55), Math.round(sw * 0.55)]) for (let xx = -1; xx <= 1; xx++) put(x + lx + xx, top + y, false)
    return { top, hr, sw }
  }
  const crowd = px
  person(crowd, 58, 46); const kid = person(crowd, 76, 27, { skirt: true })
  person(crowd, 188, 47); person(crowd, 201, 43, { hair: true, skirt: true }); for (let i = 0; i < 6; i++) px.set(193 + i, 194 - 30 + Math.round(i * 0.3), DARK)
  const ph = person(crowd, 266, 45, { hair: true }); person(crowd, 132, 30)
  for (let i = 0; i < 10; i++) { px.set(266 + ph.sw + Math.round(i * 0.4), ph.top + ph.hr * 2 + 4 - i, DARK); px.set(267 + ph.sw + Math.round(i * 0.4), ph.top + ph.hr * 2 + 4 - i, DARK) }
  px.rect(275, ph.top + 1, 5, 7, DARK)
  for (let i = 0; i < 7; i++) { px.set(132 - 5 - i, 194 - 30 + 9 - i, DARK); px.set(132 + 5 + i, 194 - 30 + 9 - i, DARK); px.set(132 - 5 - i, 194 - 30 + 10 - i, DARK); px.set(132 + 5 + i, 194 - 30 + 10 - i, DARK) }
  // The child's arm lifts to point at the shark; the phone screen glows.
  const point = [0, 1].map((k) => { const g = layer(); for (let i = 0; i < 9; i++) { const x = 76 - kid.sw - Math.round(i * (k ? 0.5 : 0.9)), y = kid.top + kid.hr * 2 + 3 - Math.round(i * (k ? 1.1 : 0.6)); g.set(x, y, DARK); g.set(x, y + 1, DARK); g.set(x - 1, y, RIM) } return g })
  const phone = [0, 1].map((k) => { const g = layer(); g.rect(276, ph.top + 2, 3, 5, k ? '#bfe4ff' : '#8ac4f0'); return g })

  const sharkSvg = shark.svg(P) + frames(tail, 2.4)
  return svgDoc({
    defs: `<linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6f0ff" stop-opacity=".34"/><stop offset="1" stop-color="#d6f0ff" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c84d0" stop-opacity=".4"/><stop offset="1" stop-color="#2c84d0" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="glow"><stop offset="0" stop-color="#bfe4ff" stop-opacity=".5"/><stop offset="1" stop-color="#bfe4ff" stop-opacity="0"/></radialGradient>`,
    css: FRAME_CSS + `@keyframes swim{0%{transform:translate(-760px,0)}100%{transform:translate(1700px,0)}}@keyframes ray{0%{transform:translate(260px,0)}100%{transform:translate(-1740px,-120px)}}` +
      `@keyframes sch1{0%{transform:translate(1600px,0)}100%{transform:translate(-900px,60px)}}@keyframes sch2{0%{transform:translate(-800px,300px)}100%{transform:translate(1700px,220px)}}@keyframes shim{0%{opacity:1}50%{opacity:.55}}`,
    body:
      water +
      `<g style="animation:shim 3.2s steps(1,end) infinite"><path d="M120 0L260 0L520 850L400 850ZM700 0L800 0L960 760L880 760ZM1180 0L1330 0L1560 850L1440 850Z" fill="url(#ray)"/></g>` +
      `<g style="animation:shim 3.2s steps(1,end) -1.6s infinite"><path d="M420 0L500 0L700 700L640 700ZM960 0L1080 0L1300 800L1200 800Z" fill="url(#ray)"/></g>` +
      `<g style="animation:sch1 70s steps(350,end) -20s infinite">${frames(school(26, 110, 46, '#ffe07a', '#c8a23a', 5), 0.6)}</g>` +
      reef.svg(P) +
      `<g style="animation:swim 82s steps(410,end) -30s infinite">${sharkSvg}</g>` +
      `<g style="animation:ray 64s steps(320,end) -10s infinite">${frames(manta, 1.8)}</g>` +
      `<g style="animation:sch2 56s steps(280,end) -36s infinite">${frames(school(34, 130, 40, '#d6e8ff', '#8ab4e8', 60), 0.6)}</g>` +
      frames(bubbles, 1.6) + finish() + frames(point, 4.8) + frames(phone, 2.4) +
      `<rect y="${FLOOR * P}" width="${W}" height="${(ROWS - FLOOR) * P}" fill="url(#sheen)"/><circle cx="${277 * P}" cy="${(ph.top + 4) * P}" r="46" fill="url(#glow)"/>`,
  })
}

// Seoul at night from across the Han River, drawn like a 16-bit console scene: the tapered glass
// tower of Jamsil with its split lantern top, the gold slab of the 63 Building, and N Seoul Tower
// on Namsan changing color, in front of hazy city and far mountains. A bridge crosses the river
// with rainbow jets of water falling from its deck and a subway train running over it, apartment
// windows twinkle, beacons blink, a river boat passes, and the lights shimmer on the water.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp } from './_bit16.mjs'

const HZ = 148

export default function scene() {
  const rnd = rng(0x5e0a)
  const { px, V, finish } = canvas()
  const skyAt = ramp(['#04071a', '#081030', '#101e4a', '#1a3266', '#2a4a82', '#48689a', '#7482a6'], 0, HZ, 7)
  const waterAt = ramp(['#3a4c7c', '#1a2a5a', '#0c1638', '#060a20'], HZ, ROWS, 6)
  const sky = bands(0, HZ, skyAt) + bands(HZ, ROWS, waterAt)

  // Twinkling windows live in three frame layers; anything drawn later clears what it covers.
  const tw = [0, 1, 2].map(() => layer())
  const clear = (x, y) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS) for (const g of tw) g.g[y][x] = null }
  const dot = (x, y, c) => { px.set(x, y, c); clear(x, y) }
  const box = (x, y, w, h, c) => { V(x, y, w, h, c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) clear(x + i, y + j) }
  const win = (x, y, c, wall) => { const low = mix(c, wall, 0.4); if (rnd() < 0.07) { const s = Math.floor(rnd() * 3); tw.forEach((g, k) => { if (k !== s) { g.set(x, y, c); g.set(x, y + 1, low) } }) } else { px.set(x, y, c); px.set(x, y + 1, low) } }
  // An ordinary building: flat wall, lit left edge, and an orderly grid of windows.
  const tower = (x, w, top, wall, edge, lamp, p, roof = 0) => {
    box(x, top, w, HZ - top, wall); if (edge) box(x, top, 1, HZ - top, edge)
    if (roof === 1) box(x + Math.floor(w / 2), top - 6, 1, 6, wall)
    if (roof === 2) { box(x + 2, top - 3, w - 4, 3, wall) }
    if (!lamp) return
    for (let y = top + 3; y < HZ - 4; y += 4) { const busy = rnd() < 0.5; for (let xx = x + 2; xx < x + w - 1; xx += 3) if (rnd() < (busy ? p * 1.7 : p * 0.45)) win(xx, y, rnd() < 0.12 ? '#9ad8ff' : lamp, wall) }
  }

  // Stars, a half moon, and two thin clouds.
  const sparkle = [0, 1].map(() => layer())
  for (let i = 0; i < 50; i++) { const x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * 60); px.set(x, y, mix(skyAt(y), '#ffffff', 0.3 + (i % 3) * 0.25)); if (i % 8 === 0) { const g = sparkle[i % 2], s = mix(skyAt(y), '#ffffff', 0.45); g.set(x, y, '#ffffff'); g.set(x - 1, y, s); g.set(x + 1, y, s); g.set(x, y - 1, s); g.set(x, y + 1, s) } }
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y <= 49 && (x + 4) ** 2 + (y + 1) ** 2 > 44) px.set(196 + x, 24 + y, x - y > 3 ? '#fffbe8' : '#e8ecf8')
  for (const [x0, y, len] of [[14, 52, 70], [214, 70, 84]]) for (let r = 0; r < 3; r++) px.rect(x0 + [8, 0, 5][r], y + r, len - [16, 0, 10][r], 1, mix(skyAt(y), ['#1a2a5c', '#24387a', '#3a5694'][r], 0.6))

  // Far mountains, then a haze of distant city.
  for (let x = 0; x < COLS; x++) { const top = Math.round(116 - 16 * Math.abs(Math.sin(x / 47 + 1.2)) - 9 * Math.abs(Math.sin(x / 19 + 0.4)) - 4 * Math.sin(x / 7)); V(x, top, 1, HZ - top, '#1c2c5a') }
  for (let x = 0; x < COLS;) { const w = 8 + Math.floor(rnd() * 12), top = 112 + Math.floor(rnd() * 22); tower(x, w, top, '#2a3c70', null, null, 0, rnd() < 0.25 ? 1 : 0); if (rnd() < 0.7) px.set(x + 2 + Math.floor(rnd() * (w - 3)), top + 3 + Math.floor(rnd() * 8), '#c8d8f0'); x += w }

  // Namsan: a wooded hill in the middle of the city, with its tower on the top.
  const NX = 118, hill = (x) => 150 - 58 * Math.exp(-(((x - NX) / 44) ** 2)) - 2 * Math.sin(x / 5)
  for (let x = 40; x < 200; x++) { const top = Math.round(hill(x)); if (top >= HZ) continue; for (let y = top; y < HZ; y++) dot(x, y, y === top ? '#2c4a6a' : hash(x * 3 + y * 7) > 0.8 ? '#1a3450' : '#12263e') }
  for (let i = 0; i < 14; i++) { const x = 70 + Math.floor(rnd() * 96), y = Math.round(hill(x)) + 6 + Math.floor(rnd() * 26); if (y < HZ - 4) px.set(x, y, '#ffd890') }
  // The tower: a low base, a concrete shaft, the observation pod, and a tall mast.
  const TY = Math.round(hill(NX))
  for (let dx = -5; dx <= 5; dx++) for (let y = TY - 3; y <= TY; y++) dot(NX + dx, y, y === TY - 3 ? '#8a94b4' : '#4a567c')
  for (let y = TY - 30; y < TY - 3; y++) for (let dx = -1; dx <= 1; dx++) dot(NX + dx, y, dx < 0 ? '#c8d0e4' : dx === 0 ? '#a0aac8' : '#6a769c')
  const POD = [[5, 0], [9, 1], [11, 2], [11, 3], [11, 4], [9, 5], [7, 6], [5, 7]]
  for (const [w, r] of POD) for (let dx = -Math.floor(w / 2); dx <= Math.floor(w / 2); dx++) dot(NX + dx, TY - 38 + r, r === 2 || r === 3 ? '#fff4c8' : dx < 0 ? '#b4bed8' : '#7c88ac')
  for (let y = TY - 46; y < TY - 38; y++) for (let dx = -1; dx <= 1; dx++) dot(NX + dx, y, dx < 0 ? '#c8d0e4' : '#8a94b4')
  for (let y = TY - 70; y < TY - 46; y++) dot(NX, y, Math.floor((y - TY) / 4) % 2 ? '#e8ecf8' : '#d8544e')
  for (const [yy, w] of [[TY - 52, 2], [TY - 58, 1]]) for (let dx = -w; dx <= w; dx++) dot(NX + dx, yy, '#aab4d0')
  // The tower's color wash turns from blue to green to pink.
  const wash = ['#5ab0ff', '#6af0a8', '#ff7ab8'].map((c) => { const g = layer(); for (let y = TY - 30; y < TY - 3; y++) { g.set(NX - 1, y, mix(c, '#ffffff', 0.35)); g.set(NX, y, c); g.set(NX + 1, y, mix(c, '#101e4a', 0.4)) } for (const [w, r] of POD) if (r !== 2 && r !== 3) for (let dx = -Math.floor(w / 2); dx <= Math.floor(w / 2); dx++) g.set(NX + dx, TY - 38 + r, dx < 0 ? mix(c, '#ffffff', 0.25) : mix(c, '#101e4a', 0.3)); return g })

  // The middle of the city, kept below the hilltop.
  for (let x = 0; x < COLS;) { const w = 10 + Math.floor(rnd() * 10), top = 108 + Math.floor(rnd() * 26); tower(x, w, top, '#1c2a5c', '#2a3c78', '#ffe2a8', 0.22, Math.floor(rnd() * 3)); x += w + 2 }

  // The 63 Building: a tall gold slab whose glass flares out toward the ground.
  const SB = 38
  for (let y = 58; y < HZ; y++) { const t = (y - 58) / (HZ - 58), hw = 8 + Math.round(5 * t * t * t); for (let dx = -hw; dx <= hw; dx++) { let c = dx < -hw + 3 ? '#f2d28a' : dx > hw - 3 ? '#8a6a34' : (dx + 40) % 2 ? '#d2a65a' : '#b88c46'; if (y % 3 === 0) c = mix(c, '#5a4424', 0.3); dot(SB + dx, y, c) } }
  for (let dx = -8; dx <= 8; dx++) { dot(SB + dx, 57, '#fff0c0'); if (Math.abs(dx) < 5) dot(SB + dx, 56, '#c8a058') }
  for (let y = 62; y < HZ - 4; y += 3) for (let dx = -6; dx <= 6; dx += 2) if (rnd() < 0.16) win(SB + dx, y, '#fff6d8', '#b88c46')

  // The Jamsil tower: glass tapering to a split lantern top, edged in white light.
  const LT = 254, half = (y) => 2 + 8 * Math.pow((y - 12) / (HZ - 12), 0.9)
  for (let y = 12; y < HZ; y++) { const hw = Math.round(half(y)); for (let dx = -hw; dx <= hw; dx++) { if (y < 24 && dx === 0) continue; let c = Math.abs(dx) === hw ? '#e4f2ff' : dx < 0 ? '#7ea8dc' : '#4c78b4'; if (dx === 0 && y < 84) c = y < 40 ? '#f4faff' : '#1a2a54'; if ((y - 12) % 14 === 13) c = mix(c, '#ffffff', 0.45); dot(LT + dx, y, c) } }
  for (let y = 30; y < HZ - 4; y += 4) for (let dx = -8; dx <= 8; dx += 3) if (Math.abs(dx) < half(y) - 1 && dx !== 0 && rnd() < 0.14) win(LT + dx, y, '#eaf6ff', '#4c78b4')
  for (let y = 8; y < 12; y++) { dot(LT - 1, y, '#f4faff'); dot(LT + 1, y, '#f4faff') }

  // Apartment blocks along the river: plain slabs, close together, full of windows.
  for (let x = 0; x < COLS;) { const w = 9 + Math.floor(rnd() * 7), top = 122 + Math.floor(rnd() * 14); tower(x, w, top, '#10183c', '#1c2858', '#ffe2a8', 0.42, 0); x += w + 2 + (rnd() < 0.2 ? 6 : 0) }
  box(0, HZ - 1, COLS, 2, '#080c20'); for (let x = 3; x < COLS; x += 7) px.set(x, HZ - 1, '#ffd890')

  // The bridge: a long deck on piers with lamps along it.
  const BY = 158
  V(0, BY, COLS, 2, '#232c54'); for (let x = 0; x < COLS; x++) px.set(x, BY - 1, x % 4 === 1 ? '#ffe2a8' : '#3a4674')
  for (let x = 12; x < COLS; x += 28) { V(x, BY + 2, 3, 9, '#161c3c'); px.rect(x - 1, BY + 2, 5, 1, '#2c3660') }
  // Steel arches over each span, with hangers down to the deck.
  for (let x0 = 13; x0 < COLS; x0 += 28) for (let i = 0; i <= 28; i++) { const x = x0 + i, top = BY - 2 - Math.round(7 * Math.sin((Math.PI * i) / 28)); if (x >= COLS) break; px.set(x, top, '#7084bc'); if (i % 4 === 2) for (let y = top + 1; y < BY - 1; y++) px.set(x, y, '#3c4a7c') }
  // Rainbow jets fall from the deck and their colors travel along it.
  const RAINBOW = ['#ff5a6a', '#ffa64a', '#ffe85a', '#5af08a', '#5ab8ff', '#b07aff']
  const jets = [0, 1, 2].map((k) => { const g = layer(); for (let x = 60, i = 0; x < 250; x += 3, i++) { const c = RAINBOW[(Math.floor(i / 4) + k * 2) % 6]; g.set(x, BY + 2, c); g.set(x + 1, BY + 3, c); g.set(x + 1, BY + 4, mix(c, waterAt(BY + 4), 0.3)); g.set(x + 2, BY + 5 + ((i + k) % 2), mix(c, waterAt(BY + 6), 0.55)) } return g })
  // A subway train crossing: a dark body with a row of lit windows.
  const train = layer(); train.rect(0, BY - 3, 40, 2, '#4a587e'); for (let x = 1; x < 39; x++) if (x % 5 !== 0) train.set(x, BY - 3, '#fff6d0'); train.set(39, BY - 2, '#ffe890')

  // Beacons, soft reflections under the landmarks, and glints that shimmer.
  const beacon = [0, 1].map((k) => { const g = layer(); if (!k) for (const [x, y] of [[NX, TY - 71], [LT - 1, 7], [LT + 1, 7], [SB, 55]]) { g.set(x, y, '#ff4a5a'); g.set(x, y + 1, '#ff8a8a') } return g })
  const glow = [[LT, 10, '#bfe0ff', 44], [SB, 12, '#ffd98a', 40], [NX, 6, '#9ad0ff', 30]]
  const columns = glow.map(([x, hw, c, depth], i) => `<rect x="${(x - hw) * P}" y="${(HZ + 1) * P}" width="${(hw * 2 + 1) * P}" height="${depth * P}" fill="url(#rf${i})"/>`).join('')
  const shimmer = [0, 1].map(() => layer())
  for (let i = 0; i < 90; i++) { const [x, hw, c, depth] = glow[i % 3], xx = x - hw + Math.floor(rnd() * (hw * 2 + 1)), y = HZ + 3 + Math.floor(rnd() * depth); if (y >= BY - 3 && y <= BY + 2) continue; shimmer[i % 2].rect(xx, y, 1 + (i % 3), 1, mix(waterAt(y), c, Math.max(0.2, 0.7 - (y - HZ) / (depth * 1.3)))) }
  for (let i = 0; i < 60; i++) { const x = Math.floor(rnd() * COLS), y = BY + 8 + Math.floor(rnd() * 30); shimmer[i % 2].rect(x, y, 2 + (i % 3), 1, mix(waterAt(y), i % 5 === 0 ? RAINBOW[i % 6] : '#ffe2a8', 0.4)) }
  for (let y = 172; y < ROWS; y += 6) for (let x = (y * 17) % 43; x < COLS; x += 43) px.rect(x, y, 7, 1, mix(waterAt(y), '#ffffff', 0.07))

  // A river boat with a string of colored lights.
  const boat = layer()
  boat.rect(8, 180, 22, 3, '#e8ecf6'); boat.rect(4, 183, 32, 3, '#c8d0e4'); boat.rect(5, 186, 30, 1, '#2a3458'); boat.rect(14, 177, 10, 3, '#e8ecf6')
  for (let x = 10; x < 29; x += 2) boat.set(x, 181, '#ffe2a8'); for (let x = 6; x < 35; x += 3) boat.set(x, 184, RAINBOW[(x / 3) % 6 | 0]); for (const [x, y] of [[36, 187], [38, 186], [39, 187]]) boat.set(x, y, '#e8f0ff')

  return svgDoc({
    defs: glow.map(([, , c], i) => `<linearGradient id="rf${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".3"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('') +
      `<radialGradient id="halo"><stop offset="0" stop-color="#eaf6ff" stop-opacity=".3"/><stop offset="1" stop-color="#eaf6ff" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb47a" stop-opacity="0"/><stop offset="1" stop-color="#ffb47a" stop-opacity=".16"/></linearGradient>`,
    css: FRAME_CSS + `@keyframes boat{0%{transform:translate(1640px,0)}100%{transform:translate(-240px,0)}}@keyframes train{0%{transform:translate(-220px,0)}100%{transform:translate(1620px,0)}}`,
    body:
      sky + frames(sparkle, 2.4) + finish() + frames(tw, 3.6) + frames(wash, 9) + frames(beacon, 1.6) +
      `<rect y="${104 * P}" width="${W}" height="${44 * P}" fill="url(#haze)"/>` +
      `<circle cx="${LT * P}" cy="${22 * P}" r="130" fill="url(#halo)"/><circle cx="${NX * P}" cy="${(TY - 34) * P}" r="80" fill="url(#halo)"/>` +
      columns + frames(shimmer, 1.2) + frames(jets, 1.2) +
      `<g style="animation:train 46s steps(230,end) -12s infinite">${train.svg(P)}</g>` +
      `<g style="animation:boat 84s steps(420,end) -40s infinite">${boat.svg(P)}</g>`,
  })
}

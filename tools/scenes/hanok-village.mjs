// A hanok village on a Seoul hillside at dusk, drawn like a 16-bit console scene: tiled roofs with
// upturned eaves step down the slope, paper windows glow, silk lanterns sway on a line over a
// stone wall and a wooden gate, a ginkgo sheds yellow leaves, smoke rises from a chimney, a cat
// flicks its tail on the wall, and magpies cross a sky going from orange to deep blue. Far off,
// the city and the tower on Namsan light up.
// Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const HAZE = '#6a4a78'

export default function scene() {
  const rnd = rng(0x4a0c)
  const { px, V, finish } = canvas()
  const skyAt = ramp(['#10163a', '#1e2254', '#3c2c6c', '#74407a', '#c45e6c', '#f29a66', '#ffd09a'], 0, 112, 7)
  const sky = bands(0, 112, skyAt)

  // Stars high up, a full moon, and long clouds lit from below.
  const sparkle = [0, 1].map(() => layer())
  for (let i = 0; i < 30; i++) { const x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * 34); px.set(x, y, mix(skyAt(y), '#ffffff', 0.35 + (i % 3) * 0.2)); if (i % 6 === 0) { const g = sparkle[i % 2]; g.set(x, y, '#ffffff'); g.set(x - 1, y, mix(skyAt(y), '#ffffff', 0.4)); g.set(x + 1, y, mix(skyAt(y), '#ffffff', 0.4)) } }
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 81) px.set(262 + x, 30 + y, hash(x * 7 + y * 13) > 0.86 ? '#f0dcc0' : x + y < -5 ? '#fffdf0' : '#fff4d8')
  for (const [x0, y, len] of [[20, 58, 96], [150, 70, 120], [236, 52, 70]]) for (let r = 0; r < 4; r++) px.rect(x0 + [10, 3, 0, 6][r], y + r, len - [20, 6, 0, 12][r], 1, [mix(skyAt(y), '#3a2a5c', 0.5), mix(skyAt(y), '#5a3470', 0.5), mix(skyAt(y), '#e8788a', 0.55), mix(skyAt(y), '#ffc890', 0.7)][r])

  // The far city in haze, and Namsan with its tower.
  for (let x = 0; x < COLS;) { const w = 6 + Math.floor(rnd() * 10), top = 86 + Math.floor(rnd() * 16); V(x, top, w, 112 - top, '#7a4c80'); if (rnd() < 0.6) px.set(x + 1 + Math.floor(rnd() * (w - 1)), top + 2 + Math.floor(rnd() * 6), '#ffe2a8'); x += w }
  const NX = 84, hill = (x) => 114 - 34 * Math.exp(-(((x - NX) / 40) ** 2))
  for (let x = 20; x < 160; x++) { const top = Math.round(hill(x)); for (let y = top; y < 114; y++) px.set(x, y, y === top ? '#6a4a80' : '#4a3468') }
  const TY = Math.round(hill(NX))
  for (let y = TY - 14; y < TY; y++) px.set(NX, y, '#d8c8e0'); for (const [w, r] of [[3, 0], [5, 1], [5, 2], [3, 3]]) for (let dx = -Math.floor(w / 2); dx <= Math.floor(w / 2); dx++) px.set(NX + dx, TY - 18 + r, r === 1 ? '#fff4c8' : '#c8b4d8')
  for (let y = TY - 30; y < TY - 18; y++) px.set(NX, y, (y - TY) % 4 < -1 ? '#e8e0f0' : '#d8605a')
  const beacon = [0, 1].map((k) => { const g = layer(); if (!k) { g.set(NX, TY - 31, '#ff4a5a'); g.set(NX, TY - 30, '#ff9a9a') } return g })

  // One hanok seen from the front: a tiled roof with upturned eaves over a plaster wall with
  // wooden posts and paper windows. `far` (0 to 1) fades it toward the evening haze.
  const glowing = [0, 1].map(() => layer())
  const hanok = (cx, base, hw, wallH, roofH, far, lit) => {
    const f = (c) => mix(c, HAZE, far * 0.55), eave = base - wallH
    // The wall: stone foot, plaster, posts, a beam, and lit windows between the posts.
    for (let y = eave; y < base; y++) for (let dx = -hw + 3; dx <= hw - 3; dx++) {
      const post = (dx + hw) % Math.max(6, Math.round(hw / 3)) === 3
      px.set(cx + dx, y, f(y >= base - 2 ? (hash(dx * 5 + y) > 0.5 ? '#8a8490' : '#6e6878') : post || y === eave + Math.floor(wallH / 2) ? '#5a3a2a' : '#e2d2b4'))
    }
    if (lit) for (let dx = -hw + 5; dx <= hw - 6; dx++) { const span = Math.max(6, Math.round(hw / 3)), k = (dx + hw) % span; if (k > 3 && k < span && Math.floor((dx + hw) / span) % 2 === lit % 2) for (let y = eave + 2; y < base - 3; y++) { if (y === eave + Math.floor(wallH / 2)) continue; const c = (k + y) % 3 === 0 ? '#c88a3c' : '#ffd27a'; px.set(cx + dx, y, f(c)); if ((k + y) % 3 !== 0 && hash(cx + dx * 3 + y) > 0.5) glowing[(dx + y + 400) % 2].set(cx + dx, y, f('#ffe6a4')) } }
    // The roof: tiles in rows running down the slope, a pale ridge, and a curled eave line.
    for (let dx = -hw; dx <= hw; dx++) {
      const t = Math.abs(dx) / hw, lift = Math.round(4 * t * t * t * (hw / 24)), top = eave - roofH + Math.round(roofH * Math.max(0, t - 0.62) * 2.2)
      for (let y = top; y <= eave - lift; y++) {
        let c = y === top ? '#8a94ac' : y === top + 1 ? '#5c6680' : (dx + 400) % 3 === 0 ? '#2c3448' : y % 2 ? '#3c465e' : '#465068'
        if (y === eave - lift) c = (dx + 400) % 2 ? '#aab4c8' : '#5c6680'
        px.set(cx + dx, y, f(c))
      }
      if (Math.abs(dx) < hw - 2) px.set(cx + dx, eave - lift + 1, f((dx + 400) % 3 === 0 ? '#8a5a34' : '#2a1c18'))
    }
    for (const s of [-1, 1]) { px.set(cx + s * Math.round(hw * 0.62), eave - roofH - 1, f('#aab4c8')); px.set(cx + s * hw, eave - Math.round(4 * (hw / 24)) - 1, f('#aab4c8')) }
  }
  // Trees between the houses.
  const pine = (x, base, h, far) => { const f = (c) => mix(c, HAZE, far * 0.5); for (let y = 0; y < h; y++) px.set(x, base - y, f('#3a2a22')); for (const [oy, w] of [[h, 5], [h - 4, 7], [h - 8, 6]]) for (let dx = -w; dx <= w; dx++) for (let dy = 0; dy < 3; dy++) if (Math.abs(dx) <= w - dy * 2) px.set(x + dx + (oy % 3) - 1, base - oy - dy, f(dy === 2 ? '#3c6a4c' : '#24483a')) }
  const ginkgo = (x, base, h, r, far) => { const f = (c) => mix(c, HAZE, far * 0.5); for (let y = 0; y < h; y++) px.rect(x, base - y, 2, 1, f('#4a3426')); for (let dy = -r; dy <= r; dy++) for (let dx = -r - 2; dx <= r + 2; dx++) if (dx * dx * 0.7 + dy * dy <= r * r + hash(dx * 9 + dy * 5) * 6) px.set(x + dx, base - h - r + 2 + dy, f(dy < -r / 3 ? '#ffd84a' : hash(dx + dy * 7) > 0.6 ? '#c88a1c' : '#eab02a')) }

  // Ground that the rows stand on, then three rows of houses stepping down toward us.
  V(0, 112, COLS, 26, '#4a3a5c')
  for (const [cx, hw] of [[30, 20], [78, 22], [128, 19], [176, 23], [226, 20], [276, 22], [316, 18]]) hanok(cx, 118, hw, 7, 8, 0.75, cx % 2)
  pine(104, 118, 14, 0.7); pine(250, 119, 12, 0.7)
  V(0, 124, COLS, 22, '#3c2e4c')
  for (const [cx, hw] of [[8, 28], [72, 30], [140, 27], [206, 31], [272, 29], [326, 26]]) hanok(cx, 138, hw, 10, 11, 0.4, 1 + (cx % 2))
  ginkgo(106, 138, 12, 8, 0.4); pine(240, 139, 16, 0.4)
  V(0, 146, COLS, 30, '#2e2438')
  for (const [cx, hw] of [[46, 40], [146, 38], [246, 42]]) hanok(cx, 164, hw, 14, 15, 0.1, cx === 146 ? 2 : 1)
  // A chimney by the middle house.
  px.rect(196, 138, 4, 14, '#7a6a64'); px.rect(195, 137, 6, 2, '#9a8a80')

  // The near wall across the bottom: fitted stones, a band of plaster, and a little tiled cap.
  V(0, 176, COLS, 24, '#5c5560')
  for (let y = 180; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const row = Math.floor((y - 180) / 5), bx = (x + row * 7) % 14; px.set(x, y, bx === 0 || (y - 180) % 5 === 0 ? '#3e3844' : hash(Math.floor((x + row * 7) / 14) * 13 + row * 7) > 0.55 ? '#7c7480' : '#6a6370') }
  for (let x = 0; x < COLS; x++) { px.set(x, 176, '#d8c8aa'); px.set(x, 177, '#c4b294'); px.set(x, 178, x % 6 < 3 ? '#b85a3c' : '#c4b294'); px.set(x, 179, '#c4b294'); for (let y = 171; y < 176; y++) px.set(x, y, y === 171 ? '#8a94ac' : y === 175 ? (x % 2 ? '#aab4c8' : '#5c6680') : x % 3 === 0 ? '#2c3448' : '#3c465e') }
  // The gate: taller than the wall, with its own roof and two plank doors.
  const GX = 44
  for (let y = 150; y < ROWS; y++) for (let dx = -17; dx <= 17; dx++) px.set(GX + dx, y, Math.abs(dx) > 14 ? '#3a241a' : dx === 0 ? '#2a1a14' : (dx + 40) % 5 === 0 ? '#5a3826' : '#7a4c30')
  for (const s of [-5, 5]) { px.rect(GX + s - 1, 176, 3, 3, '#c8a44e'); px.set(GX + s, 177, '#3a241a') }
  for (let dx = -23; dx <= 23; dx++) { const t = Math.abs(dx) / 23, lift = Math.round(3 * t * t * t), top = 139 + Math.round(8 * Math.max(0, t - 0.6) * 2.2); for (let y = top; y <= 150 - lift; y++) px.set(GX + dx, y, y === top ? '#8a94ac' : y === 150 - lift ? ((dx + 40) % 2 ? '#aab4c8' : '#5c6680') : (dx + 40) % 3 === 0 ? '#2c3448' : '#3c465e') }

  // A ginkgo behind the wall on the right, and its leaves coming down.
  ginkgo(292, 174, 34, 20, 0)
  const leaves = [0, 1, 2, 3].map((k) => { const g = layer(); for (let i = 0; i < 12; i++) { const x = 250 + Math.floor(hash(i * 3 + 1) * 66) - k * 2, y = 126 + ((Math.floor(hash(i * 7 + 2) * 60) + k * 11) % 50); g.set(x, y, i % 3 ? '#ffd84a' : '#eab02a'); if ((i + k) % 2) g.set(x + 1, y, '#c88a1c') } return g })

  // Silk lanterns on a line from the gate to the tree: red above, blue below, lit from inside.
  const lanterns = [0, 1].map((k) => { const g = layer(); for (let i = 0; i < 7; i++) { const x = 74 + i * 28, sag = Math.round(7 * Math.sin((Math.PI * (i + 0.5)) / 7)), y = 150 + sag + ((i + k) % 2 ? 0 : 1); g.set(x + 1, y - 1, '#2a1c18'); g.rect(x, y, 3, 2, '#e04a4a'); g.rect(x, y + 2, 3, 1, k ? '#fff0b0' : '#ffd86a'); g.rect(x, y + 3, 3, 2, '#3a6ad8'); g.set(x + 1, y + 5, '#ffd86a') } return g })
  for (let x = 62; x < 272; x++) px.set(x, 149 + Math.round(7 * Math.sin((Math.PI * (x - 62)) / 210)), '#2a1c18')

  // Smoke from the chimney, a cat on the wall, and two magpies crossing.
  const smoke = [0, 1, 2, 3].map((k) => { const g = layer(); for (let i = 0; i < 5; i++) { const y = 132 - i * 7 - k * 2, x = 197 + Math.round(Math.sin(i * 0.9 + k * 0.6) * 3) + i; if (y > 96) { g.rect(x, y, 3 + (i % 2), 2, mix('#d8ccd8', skyAt(y), i * 0.16)); g.set(x + 1, y - 1, mix('#f0e8f0', skyAt(y), i * 0.16)) } } return g })
  sprite(px, 150, 163, ['.k...k...', '.kkkkk...', '.kwkwk...', '.kkkkkkk.', '..kkkkkkk', '..kkkkkkk', '..kkkkkkk', '.kk..k.kk'], { k: '#1c1a22', w: '#ffd84a' })
  const tail = [0, 1].map((k) => { const g = layer(); for (let i = 0; i < 5; i++) g.set(159 + i, k ? 168 - i : 169 - Math.round(i * 0.4), '#1c1a22'); return g })
  const BIRD = [['..k......', '.kkk.w...', 'kkkkkkkkk', '..wkk....'], ['.........', '..kk.w...', 'kkkkkkkkk', '.kwkk....']]
  const magpies = [0, 1].map((k) => { const g = layer(); sprite(g, 40, 40, BIRD[k], { k: '#16161e', w: '#f0f0f6' }); sprite(g, 58, 48, BIRD[1 - k], { k: '#16161e', w: '#f0f0f6' }); return g })

  return svgDoc({
    defs: `<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb07a" stop-opacity="0"/><stop offset="1" stop-color="#ffb07a" stop-opacity=".22"/></linearGradient>` +
      `<radialGradient id="moon"><stop offset="0" stop-color="#fff4d8" stop-opacity=".35"/><stop offset="1" stop-color="#fff4d8" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="lamp"><stop offset="0" stop-color="#ffd27a" stop-opacity=".3"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1430" stop-opacity="0"/><stop offset="1" stop-color="#1a1430" stop-opacity=".4"/></linearGradient>`,
    css: FRAME_CSS + `@keyframes fly{0%{transform:translate(-400px,0)}100%{transform:translate(1500px,-90px)}}`,
    body:
      sky + `<circle cx="${262 * P}" cy="${30 * P}" r="150" fill="url(#moon)"/>` + frames(sparkle, 2.4) +
      `<g style="animation:fly 70s steps(350,end) -20s infinite">${frames(magpies, 0.4)}</g>` +
      finish() + frames(beacon, 1.6) + frames(glowing, 2.4) +
      `<rect y="${84 * P}" width="${W}" height="${34 * P}" fill="url(#dusk)"/>` +
      frames(smoke, 2.4) +
      `<rect y="${146 * P}" width="${W}" height="${54 * P}" fill="url(#night)"/>` +
      `<ellipse cx="${172 * P}" cy="${156 * P}" rx="560" ry="70" fill="url(#lamp)"/>` +
      frames(lanterns, 1.6) + frames(tail, 3.2) + frames(leaves, 2.4),
  })
}

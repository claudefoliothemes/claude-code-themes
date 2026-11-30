// A spiral galaxy hangs over the curve of a red planet at sunrise, drawn like a 16-bit console
// scene: pink and blue arms wind around a bright core, a small moon floats above the horizon, the
// sun breaks over the limb, and banks of cloud slide along the planet's surface while stars and
// the galaxy's bright knots sparkle. Original art on a 320 x 200 grid of 5-unit pixels.
// Every change lands on the shared 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp } from './_bit16.mjs'

const BG = '#0a0810'
const hz = (x) => 66 + x * 0.25 // the planet's limb, falling to the right
const CLOUD = ['#fff2e2', '#ecccb4', '#bc988a', '#806460', '#523e40']

export default function scene() {
  const rnd = rng(0x6a1a)
  const { px, V, finish } = canvas()
  const sky = bands(0, ROWS, ramp(['#08070d', '#0b0910', '#120b12', '#1e0f16'], 0, 150, 4))

  // Stars.
  const sparkle = [0, 1].map(() => layer())
  for (let i = 0; i < 300; i++) { const x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * 150); if (y > hz(x)) continue; px.set(x, y, mix(BG, i % 8 === 0 ? '#ffd8c0' : i % 5 === 0 ? '#c0d0ff' : '#ffffff', [0.3, 0.55, 0.85][i % 3])); if (i % 23 === 0) { const g = sparkle[i % 2]; g.set(x, y, '#ffffff'); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.set(x + dx, y + dy, '#7a7890') } }

  // The galaxy: two logarithmic arms around a bright core, tilted, with dust lanes and bright knots.
  const GX = 186, GY = 58, GS = 1.5, knots = [0, 1].map(() => layer())
  for (let dy = -84; dy <= 88; dy++) for (let dx = -144; dx <= 144; dx++) {
    const u = (dx * 0.92 + dy * 0.39) / GS, v = (dy * 0.92 - dx * 0.39) / 0.46 / GS, r = Math.sqrt(u * u + v * v)
    if (r > 92) continue
    const th = Math.atan2(v, u), arm = 0.5 + 0.5 * Math.cos(2 * (th - 1.9 * Math.log(r / 6 + 1))), n = hash(dx * 31 + dy * 17)
    const level = Math.pow(arm, 1.6) * Math.exp(-r / 42) * 1.5 + Math.exp(-r / 8) * 1.7 + Math.exp(-r / 30) * 0.28 + (n - 0.5) * 0.16
    const tint = r < 22 ? '#e0a088' : r < 46 ? '#c08ac0' : '#8a9ee0'
    let c = null
    if (level > 1.5) c = '#fffbe6'; else if (level > 1.05) c = '#ffe6ae'; else if (level > 0.74) c = '#f6bc8c'; else if (level > 0.5) c = tint; else if (level > 0.33) c = mix(BG, tint, 0.55); else if (level > 0.2) c = mix(BG, tint, 0.28)
    if (!c) continue
    if (arm < 0.2 && r > 9 && r < 62 && level > 0.3) c = mix(c, '#2a1418', 0.55)
    const x = GX + dx, y = GY + dy
    if (x < 0 || x >= COLS || y < 0) continue
    px.set(x, y, c)
    if (arm > 0.82 && r > 14 && n > 0.94) { px.set(x, y, '#e06a94'); knots[(dx + dy + 400) % 2].set(x, y, '#ffb0cc') } else if (level > 0.3 && n < 0.025) { px.set(x, y, '#c8d6ff'); knots[(dx + 400) % 2].set(x, y, '#ffffff') }
  }

  // A small moon, lit from the lower right by the rising sun.
  const MX = 150, MY = 84, MR = 12
  for (let y = -MR; y <= MR; y++) for (let x = -MR; x <= MR; x++) { const d2 = x * x + y * y; if (d2 > MR * MR) continue; const nz = Math.sqrt(1 - d2 / (MR * MR)), light = (x / MR) * 0.62 + (y / MR) * 0.5 + nz * 0.42, spot = hash(x * 5 + y * 11) > 0.84; px.set(MX + x, MY + y, light > 0.62 ? (spot ? '#c8a078' : '#e4c296') : light > 0.3 ? (spot ? '#9a7458' : '#b48c68') : light > 0.02 ? '#6e5244' : '#2c2022') }

  // The planet: a bright limb, red-brown land with dark basins, darker away from the sun.
  const land = (x, y) => Math.sin(x * 0.09 + Math.sin(y * 0.13) * 2) + Math.sin(y * 0.17 - x * 0.05) + Math.sin((x + y) * 0.045)
  for (let x = 0; x < COLS; x++) for (let y = Math.round(hz(x)); y < ROWS; y++) {
    const d = y - hz(x), n = land(x, y)
    let c = d < 1 ? '#ffd8b0' : d < 3 ? '#f4966c' : d < 6 ? '#cc6646' : n > 0.9 ? '#aa583c' : n > 0.2 ? '#8c4230' : n > -0.6 ? '#6a3026' : '#482019'
    const shade = Math.min(3, Math.floor(((COLS - x) / COLS) * 2.2 + d / 70))
    if (d >= 3 && shade > 0) c = mix(c, '#170b0e', shade * 0.2)
    px.set(x, y, c)
  }

  // Cloud banks on a layer of their own, so they can slide along the limb.
  const clouds = layer()
  const bank = (cx, cy, w, n, seed) => { const puffs = []; for (let i = 0; i < n; i++) puffs.push([cx + (hash(seed + i * 7) - 0.5) * w, cy + (hash(seed + i * 7) - 0.5) * w * 0.25 + (hash(seed + i * 5) - 0.5) * w * 0.18, 5 + hash(seed + i * 11) * w * 0.2]); const shade = Math.min(2, Math.floor(((COLS - cx) / COLS) * 2.4)); for (let y = Math.round(cy - w * 0.4); y <= cy + w * 0.4; y++) for (let x = Math.round(cx - w * 0.75); x <= cx + w * 0.75; x++) { let best = 9; for (const [bx, by, r] of puffs) { const ex = x - bx, ey = (y - by) * 1.5; if (ex * ex + ey * ey <= r * r) best = Math.min(best, Math.max(0, Math.min(4, Math.floor((ey / r) * 2 - (ex / r) * 1.2 + 1.7)))) } if (best < 9 && y > hz(((x % COLS) + COLS) % COLS) + 5) clouds.set(x, y, CLOUD[Math.min(4, best + shade)]) } }
  for (const [x, d, w, n] of [[40, 22, 44, 22], [120, 15, 30, 14], [200, 26, 50, 24], [282, 17, 36, 16], [70, 60, 76, 34], [206, 68, 90, 40], [306, 50, 56, 24], [8, 98, 64, 26], [140, 110, 100, 44]]) bank(x, hz(x) + d, w, n, x * 3 + d)

  const cloudSvg = clouds.svg(P)
  return svgDoc({
    defs: `<radialGradient id="core"><stop offset="0" stop-color="#ffe6ae" stop-opacity=".5"/><stop offset=".4" stop-color="#e08a9a" stop-opacity=".14"/><stop offset="1" stop-color="#e08a9a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="sun"><stop offset="0" stop-color="#fffbe6" stop-opacity="1"/><stop offset=".12" stop-color="#ffd8a0" stop-opacity=".75"/><stop offset=".45" stop-color="#ff9a6a" stop-opacity=".22"/><stop offset="1" stop-color="#ff9a6a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="air" gradientUnits="userSpaceOnUse" x1="800" y1="${hz(160) * P}" x2="824" y2="${hz(160) * P - 96}"><stop offset="0" stop-color="#ff9a6a" stop-opacity=".42"/><stop offset=".35" stop-color="#e0607a" stop-opacity=".14"/><stop offset="1" stop-color="#e0607a" stop-opacity="0"/></linearGradient>` +
      `<clipPath id="below"><path d="M0 ${hz(0) * P + 10}L${W} ${hz(COLS) * P + 10}V${H}H0Z"/></clipPath>`,
    css: FRAME_CSS + `@keyframes slide{0%{transform:translate(0,0)}100%{transform:translate(-1600px,-400px)}}@keyframes pulse{0%{opacity:1}50%{opacity:.82}}@keyframes shoot{0%{opacity:0}96%{opacity:1}}`,
    body:
      sky + `<ellipse cx="${GX * P}" cy="${GY * P}" rx="520" ry="300" fill="url(#core)" transform="rotate(-23 ${GX * P} ${GY * P})"/>` +
      `<g style="animation:shoot 11s steps(1,end) -5s infinite"><path d="M300 90L420 150" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><path d="M250 65L420 150" stroke="#ffd8c0" stroke-width="8" stroke-opacity=".2" stroke-linecap="round"/></g>` +
      frames(sparkle, 2.4) + finish() + frames(knots, 1.6) +
      `<g clip-path="url(#below)"><g style="animation:slide 240s steps(480,end) infinite">${cloudSvg}<g transform="translate(1600 400)">${cloudSvg}</g></g></g>` +
      `<path d="M0 ${hz(0) * P}L${W} ${hz(COLS) * P}V${hz(COLS) * P - 110}L0 ${hz(0) * P - 110}Z" fill="url(#air)"/>` +
      `<g style="animation:pulse 3.2s steps(1,end) infinite"><circle cx="${292 * P}" cy="${hz(292) * P - 6}" r="430" fill="url(#sun)"/><rect x="${200 * P}" y="${hz(292) * P - 9}" width="${120 * P}" height="5" fill="#fff2d0" fill-opacity=".5"/></g>`,
  })
}

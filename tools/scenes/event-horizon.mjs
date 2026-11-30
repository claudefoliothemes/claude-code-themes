// A man in a dark suit walks a stone road that rises from the Earth and curves away through a
// field of stars to a black hole, drawn like a 16-bit console scene. He walks without ever
// arriving; the black hole's bright disk slowly churns, stars sparkle, and the blue Earth glows
// below. Original art on a 320 x 200 grid of 5-unit pixels. Every change lands on the 0.1 s tick.
import { H, W, rng, svgDoc } from './_lib.mjs'
import { COLS, FRAME_CSS, P, ROWS, bands, canvas, frames, hash, layer, mix, ramp, sprite } from './_bit16.mjs'

const BH = [262, 36]
const ROAD = [[160, 204], [150, 130], [196, 96], [258, 40]]

export default function scene() {
  const rnd = rng(0xe0e0)
  const { px, V, finish } = canvas()
  const skyAt = ramp(['#050509', '#07070d', '#0a0a14'], 0, ROWS, 3)
  const sky = bands(0, ROWS, skyAt)

  // A dense field of stars, like flecks of white paint, with a few that sparkle.
  const sparkle = [0, 1].map(() => layer())
  for (let i = 0; i < 620; i++) { const x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * ROWS), b = [0.35, 0.6, 0.9, 1][i % 4]; px.set(x, y, mix('#07070d', '#ffffff', b)); if (i % 9 === 0) px.set(x + 1, y, mix('#07070d', '#ffffff', b * 0.8)); if (i % 31 === 0) { const g = sparkle[i % 2]; g.set(x, y, '#ffffff'); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.set(x + dx, y + dy, '#8a8aa0') } }

  // The black hole: a tilted disk of fire around a dark core, in three frames that churn.
  const DISK = ['#fff6c8', '#ffd86a', '#ffa83a', '#f0722a', '#c8401e', '#7e2014', '#3e100c']
  const disk = (k) => { const g = layer(); for (let dy = -40; dy <= 44; dy++) for (let dx = -62; dx <= 62; dx++) { const u = dx * 0.92 + dy * 0.38, v = (dy * 0.92 - dx * 0.38) * 1.75, r = Math.sqrt(u * u + v * v); if (r > 60 || r < 9) continue; const ang = Math.atan2(v, u), swirl = Math.sin(ang * 3 + r * 0.16 - k * 2.094) * 0.9 + Math.sin(ang * 7 - r * 0.3) * 0.35, idx = Math.max(0, Math.min(6, Math.floor((r - 9) / 7.4 + swirl * 0.8))); if (r > 54 && hash(dx * 7 + dy * 13) > (60 - r) / 6) continue; g.set(BH[0] + dx, BH[1] + dy, DISK[idx]) } return g }
  const disks = [0, 1, 2].map(disk)
  const hole = layer(); for (let dy = -10; dy <= 10; dy++) for (let dx = -12; dx <= 12; dx++) { const d = (dx / 12) ** 2 + (dy / 9) ** 2; if (d <= 1) hole.set(BH[0] + dx + 2, BH[1] + dy, d > 0.8 ? (dx + dy < 0 ? '#fff6c8' : '#ffa83a') : '#040406') }

  // The Earth below: blue ocean, white swirls of cloud, a thin bright rim of air.
  const EY = 580, ER = 430
  const cloudy = (x, y) => Math.sin(x * 0.11 + Math.sin(y * 0.2) * 1.8) + Math.sin(y * 0.3 + x * 0.05) + Math.sin((x - y) * 0.07)
  for (let x = 0; x < COLS; x++) { const top = Math.round(EY - Math.sqrt(ER * ER - (x - 160) ** 2)); for (let y = top; y < ROWS; y++) { const d = y - top, c = cloudy(x, y); px.set(x, y, d < 1 ? '#c8f0ff' : d < 3 ? '#6ac0f0' : c > 1.1 ? '#ffffff' : c > 0.75 ? '#cfe6f8' : d < 9 ? '#3a94dc' : c < -1 ? '#1a5aa6' : '#2878c4') } }

  // The road: stone slabs in perspective, lit on top, with a dark edge, narrowing as it climbs.
  const at = (s) => { const u = 1 - s; return [0, 1].map((k) => u * u * u * ROAD[0][k] + 3 * u * u * s * ROAD[1][k] + 3 * u * s * s * ROAD[2][k] + s * s * s * ROAD[3][k]) }
  const width = (s) => 1.2 + 72 * Math.pow(1 - s, 2.0)
  const rows = new Map()
  for (let s = 0; s <= 1; s += 0.0006) { const [x, y] = at(s), yy = Math.round(y); if (yy < 0 || yy >= ROWS) continue; const w = width(s), cur = rows.get(yy); if (!cur || w > cur[1]) rows.set(yy, [x, w, s]) }
  for (const [y, [x, w, s]] of rows) { const dist = -Math.log(1 - Math.min(0.985, s)), seam = (dist * 5.2) % 1 < 0.1; for (let xx = Math.round(x - w / 2); xx <= Math.round(x + w / 2); xx++) { const e = (xx - (x - w / 2)) / Math.max(1, w); let c = seam ? '#565a66' : e < 0.08 ? '#c2c6d0' : e > 0.8 ? '#6e727e' : hash(xx * 3 + y * 7) > 0.86 ? '#8a8e9a' : '#9a9eaa'; if (s > 0.8) c = mix(c, '#ffb060', (s - 0.8) * 2.2); px.set(xx, y, c) } if (w > 4) { px.set(Math.round(x + w / 2) + 1, y, '#3a3c48'); px.set(Math.round(x + w / 2) + 2, y, '#2a2c36') } }

  // The man in the suit, seen from behind, walking in place: legs swing, arms follow.
  const MY = 124, MX = Math.round(rows.get(MY + 38)[0]) - 7
  const suit = { h: '#3a2a22', H: '#52392c', s: '#e8c4a0', j: '#1c1e2a', J: '#2c3040', k: '#12131c', p: '#15161f', o: '#0a0a10', w: '#e8e8f0' }
  const TOP = ['.....hHHhh.....', '....hHHHhhh....', '....hHHhhhh....', '....hhhhhhh....', '.....shhhs.....', '......sss......', '...JJjwwjjjj...', '..JJjjjjjjjjk..', '.JJjjjjjjjjjjk.', '.Jjjjjjjjjjjjk.', '.Jjj.jjjjjj.jk.', '.Jjj.jjjjjj.jk.', '.Jjj.jjjjjj.jk.', '.Jjj.jjjjjj.jk.', '.Jjj.jjjjjj.jk.', '.Jjj.jjjjjj.jk.']
  const walk = [0, 1, 2, 3].map((k) => {
    const g = layer(), bob = k % 2 ? 0 : 1
    sprite(g, MX, MY + bob, TOP, suit)
    const armL = k === 0 ? 2 : k === 2 ? -1 : 0, armR = -armL
    for (const [x, d] of [[MX + 1, armL], [MX + 11, armR]]) { g.rect(x, MY + bob + 16, 3, 3 + d, x < MX + 6 ? '#2c3040' : '#12131c'); g.rect(x, MY + bob + 19 + d, 3, 2, suit.s) }
    g.rect(MX + 5, MY + bob + 16, 6, 4, suit.j); g.rect(MX + 4, MY + bob + 20, 7, 3, suit.p)
    const legs = [[10, 14], [12, 12], [14, 10], [12, 12]][k]
    g.rect(MX + 4, MY + bob + 23, 3, legs[0], suit.p); g.rect(MX + 8, MY + bob + 23, 3, legs[1], '#0e0f16')
    g.rect(MX + 3, MY + bob + 23 + legs[0], 4, 2, suit.o); g.rect(MX + 8, MY + bob + 23 + legs[1], 4, 2, suit.o)
    return g
  })
  for (let x = -9; x <= 9; x++) px.set(MX + 7 + x, MY + 40, Math.abs(x) > 6 ? '#7a7e8a' : '#5e626e')

  return svgDoc({
    defs: `<radialGradient id="fire"><stop offset="0" stop-color="#ffb060" stop-opacity=".5"/><stop offset=".5" stop-color="#f0722a" stop-opacity=".18"/><stop offset="1" stop-color="#f0722a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="air" cx=".5" cy="1" r=".9"><stop offset="0" stop-color="#6ac0f0" stop-opacity=".32"/><stop offset="1" stop-color="#6ac0f0" stop-opacity="0"/></radialGradient>`,
    css: FRAME_CSS + `@keyframes glow{0%{opacity:1}50%{opacity:.8}}`,
    body:
      sky + `<g style="animation:glow 3.2s steps(1,end) infinite"><circle cx="${BH[0] * P}" cy="${BH[1] * P}" r="430" fill="url(#fire)"/></g>` +
      frames(disks, 3.6) + hole.svg(P) + `<rect y="${130 * P}" width="${W}" height="${70 * P}" fill="url(#air)"/>` +
      frames(sparkle, 2.4) + finish() + frames(walk, 1.2),
  })
}

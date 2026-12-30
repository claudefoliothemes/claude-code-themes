// Aqua Splash Live's picture for wherever its shader (tools/shaders/aqua-splash-live.ts) does not
// play: the same pool from straight above, drawn from the same measures. Blue-green water over a
// floor of small square tiles, the dark lane line and its crossbar, the net of light as the same
// meshes the shader lays (their meeting lines, some bright and some thin), the stone coping and
// its shade, the red and white swim ring with its shadow, and three white blossoms. The net sways
// a little, the swim ring drifts and turns, the blossoms turn, and now and then a ring runs out
// where a drop fell, all in steps on the shared 0.1 s tick. Over the chat and the list of sessions
// a pale veil keeps dark text easy to read.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

// As in the shader: placed from the middle of the chat across, in window heights, y up.
const X = (x) => 928 + x * 1000
const Y = (y) => 1000 - y * 1000
const PALE = '#f4fafa'
const TILE = 24.5
const MESH = 0.088

const fract = (v) => v - Math.floor(v)
const hash = (x, y) => { const a = fract(x * 0.1031), b = fract(y * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); return fract((a + b + 2 * d) * (a + d)) }

// The net of light. Each mesh has a point of its own, the shader's; the lines run where two
// neighbors' points are equally far. A mesh is cut out of a square by its neighbors, one at a time.
const site = (cx, cy) => { const own = hash(cx + 7, cy + 13); return [cx + 0.5 + 0.56 * (own - 0.5), cy + 0.5 + 0.56 * (fract(own * 57.31) - 0.5)] }
const cut = (shape, [ax, ay], [bx, by]) => {
  // Keeps the side of the shape nearer a than b.
  const mx = (ax + bx) / 2, my = (ay + by) / 2, nx = bx - ax, ny = by - ay
  const side = ([x, y]) => (x - mx) * nx + (y - my) * ny
  const out = []
  for (let i = 0; i < shape.length; i++) {
    const p = shape[i], q = shape[(i + 1) % shape.length], sp = side(p), sq = side(q)
    if (sp <= 0) out.push(p)
    if ((sp < 0 && sq > 0) || (sp > 0 && sq < 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }
  }
  return out
}
// The swell bends the lines; here a fixed, gentle bend stands in for it.
const bend = ([mx, my]) => {
  const x = mx * MESH, y = my * MESH * 0.78
  return [X(x + 0.011 * Math.sin(y * 21 + 1) + 0.007 * Math.sin(x * 13 + y * 9)), Y(y + 0.011 * Math.sin(x * 19 + 2) + 0.006 * Math.sin(y * 15 - x * 7))]
}
const net = () => {
  const seen = new Set()
  const lines = ['', '', '']
  for (let cy = -1; cy <= 15; cy++) for (let cx = -12; cx <= 8; cx++) {
    const here = site(cx, cy)
    let shape = [[here[0] - 2, here[1] - 2], [here[0] + 2, here[1] - 2], [here[0] + 2, here[1] + 2], [here[0] - 2, here[1] + 2]]
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i || j) shape = cut(shape, here, site(cx + i, cy + j))
    for (let i = 0; i < shape.length; i++) {
      const p = shape[i], q = shape[(i + 1) % shape.length]
      const key = [p, q].map(([x, y]) => `${Math.round(x * 500)},${Math.round(y * 500)}`).sort().join(' ')
      if (seen.has(key)) continue
      seen.add(key)
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2
      // As in the shader: some stretches are bright and thick, others thin out to nothing.
      const strong = Math.min(1, Math.max(0.06, 0.55 + 0.5 * Math.sin(mx * 2.1 + 1.6 * Math.sin(my * 1.4)) + 0.25 * Math.sin(my * 3.3 - mx * 1.1)))
      if (strong < 0.14) continue
      const parts = Math.hypot((q[0] - p[0]) * 88, (q[1] - p[1]) * 69) > 55 ? 3 : 2
      let d = ''
      let inside = false
      for (let k = 0; k <= parts; k++) {
        const [x, y] = bend([p[0] + ((q[0] - p[0]) * k) / parts, p[1] + ((q[1] - p[1]) * k) / parts])
        if (x > -40 && x < W + 40 && y > -40 && y < H + 40) inside = true
        d += `${k ? 'L' : 'M'}${Math.round(x)} ${Math.round(y)}`
      }
      if (inside) lines[strong > 0.72 ? 0 : strong > 0.42 ? 1 : 2] += d
    }
  }
  return lines
}

// The floor's grout as one path of straight lines, a tile apart, in step with the shader's tiles.
const grout = () => {
  let d = ''
  for (let x = 928 - 38 * TILE; x <= W; x += TILE) d += `M${f(x)} 0V${H}`
  for (let y = 1000; y >= 0; y -= TILE) d += `M0 ${f(y)}H${W}`
  return d
}

// A blossom: five white petals round a yellow heart, with its shade on the floor up and left.
const blossom = (x, y, big, turn, wait) => {
  const petals = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${f(x)}" cy="${f(y - big * 0.5)}" rx="${f(big * 0.34)}" ry="${f(big * 0.52)}" transform="rotate(${a + turn} ${f(x)} ${f(y)})"/>`).join('')
  return (
    `<circle cx="${f(x - 20)}" cy="${f(y - 20)}" r="${f(big * 0.85)}" fill="#12606f" fill-opacity=".2" filter="url(#aqSoft)"/>` +
    `<g style="transform-origin:${f(x)}px ${f(y)}px;animation:aq-spin ${onTick(125.6)}s steps(1256,end) -${onTick(wait)}s infinite reverse">` +
    `<g fill="#fdfbf4" stroke="#e6e2d6" stroke-width=".8">${petals}</g><circle cx="${f(x)}" cy="${f(y)}" r="${f(big * 0.36)}" fill="url(#aqHeart)"/></g>`
  )
}

// A ring where a drop fell: it grows and fades over nine ticks, then waits its turn again.
const DRIP_FRAMES = Array.from({ length: 10 }, (_, k) => {
  const age = k / 10
  const live = Math.exp(-age * 2.2) * (age < 0.7 ? 1 : Math.max(0, (0.95 - age) / 0.25))
  return `${f((k / 240) * 100)}%{transform:scale(${f((20 + 400 * age) / 380)});opacity:${f(0.85 * live)}}`
}).join('')
const drip = (x, y, wait) => `<circle cx="${x}" cy="${y}" r="380" fill="none" stroke="#f8ffff" stroke-width="12" opacity="0" style="transform-origin:${x}px ${y}px;animation:aq-drip 24s steps(1,end) -${wait}s infinite"/>`

export default function scene() {
  const [bright, mid, thin] = net()
  const ringX = 1425
  const ringY = 560
  const joints = [18, 228, 438, 648, 858, 1068, 1278, 1488].map((x) => `M${x} 934V1000`).join('') + [820, 610, 400, 190].map((y) => `M1540 ${y}H1600`).join('')
  return svgDoc({
    defs:
      `<linearGradient id="aqWater" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#55b7c2"/><stop offset=".55" stop-color="#6cc4cb"/><stop offset="1" stop-color="#7fcdd1"/></linearGradient>` +
      `<linearGradient id="aqFootShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d5868" stop-opacity="0"/><stop offset=".38" stop-color="#0d5868" stop-opacity=".3"/><stop offset="1" stop-color="#0d5868" stop-opacity=".34"/></linearGradient>` +
      `<linearGradient id="aqSideShade"><stop offset="0" stop-color="#0d5868" stop-opacity="0"/><stop offset=".38" stop-color="#0d5868" stop-opacity=".3"/><stop offset="1" stop-color="#0d5868" stop-opacity=".34"/></linearGradient>` +
      `<radialGradient id="aqHeart"><stop offset="0" stop-color="#ffcf3a"/><stop offset=".6" stop-color="#ffdf70"/><stop offset="1" stop-color="#fdf6d8" stop-opacity="0"/></radialGradient>` +
      `<filter id="aqSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>` +
      `<linearGradient id="aqCalm"><stop offset="0" stop-color="${PALE}" stop-opacity=".62"/><stop offset=".15" stop-color="${PALE}" stop-opacity=".62"/><stop offset=".185" stop-color="${PALE}" stop-opacity=".31"/><stop offset=".22" stop-color="${PALE}" stop-opacity="0"/><stop offset=".26" stop-color="${PALE}" stop-opacity="0"/><stop offset=".3" stop-color="${PALE}" stop-opacity=".15"/><stop offset=".335" stop-color="${PALE}" stop-opacity=".39"/><stop offset=".41" stop-color="${PALE}" stop-opacity=".78"/><stop offset=".76" stop-color="${PALE}" stop-opacity=".78"/><stop offset=".83" stop-color="${PALE}" stop-opacity=".39"/><stop offset=".9" stop-color="${PALE}" stop-opacity="0"/></linearGradient>`,
    css:
      '@keyframes aq-sx{to{transform:translate(34px,0)}}@keyframes aq-sy{to{transform:translate(0,-26px)}}' +
      '@keyframes aq-rx{from{transform:translate(-14px,0)}to{transform:translate(14px,0)}}@keyframes aq-ry{from{transform:translate(0,-50px)}to{transform:translate(0,50px)}}' +
      '@keyframes aq-spin{to{transform:rotate(360deg)}}' +
      `@keyframes aq-drip{${DRIP_FRAMES}4.17%{transform:scale(1);opacity:0}100%{transform:scale(1);opacity:0}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#aqWater)"/>` +
      // The lane line and its crossbar, in deep blue-green tiles.
      `<path d="M364.5 0H413.5V755H487V804H291V755H364.5Z" fill="#17637c"/>` +
      `<path d="${grout()}" fill="none" stroke="#c4e9ea" stroke-width="3.2" stroke-opacity=".55"/>` +
      // The net of light, swaying.
      `<g style="animation:aq-sx ${onTick(23)}s steps(230,end) infinite alternate"><g style="animation:aq-sy ${onTick(17)}s steps(170,end) infinite alternate" fill="none" stroke="#f6ffff" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="${thin}" stroke-width="2.4" stroke-opacity=".34"/><path d="${mid}" stroke-width="3.6" stroke-opacity=".62"/><path d="${bright}" stroke-width="5" stroke-opacity=".9"/></g></g>` +
      // The coping's shade on the water, along the foot and beside the right edge.
      `<rect x="0" y="862" width="${W}" height="72" fill="url(#aqFootShade)"/><rect x="1468" y="0" width="72" height="934" fill="url(#aqSideShade)"/>` +
      blossom(339.2, 380, 30, 0, 0) + blossom(467.2, 530, 25, 31, 40) + blossom(315.2, 670, 27, 58, 85) +
      drip(376, 260, 0) + drip(1440, 200, 16) + drip(456, 640, 8) +
      // The stone coping: pale slabs, joints between them, and a darker lip on the water's side.
      `<path d="M0 934H1540V0H1600V1000H0Z" fill="#ede8dd"/><path d="${joints}" fill="none" stroke="#d2ccbf" stroke-width="5"/>` +
      `<path d="M0 937.5H1543.5V0" fill="none" stroke="#bdb7a9" stroke-width="7" stroke-opacity=".75"/><path d="M0 952H1558V0" fill="none" stroke="#fbf8f1" stroke-width="12" stroke-opacity=".55"/>` +
      // The swim ring and its shadow on the floor, drifting; its bands turn.
      `<g style="animation:aq-rx ${onTick(24.2)}s steps(242,end) infinite alternate"><g style="animation:aq-ry ${onTick(34.9)}s steps(349,end) -${onTick(12)}s infinite alternate">` +
      `<circle cx="${ringX - 50}" cy="${ringY - 50}" r="59.5" fill="none" stroke="#0f5a6a" stroke-width="40" stroke-opacity=".3" filter="url(#aqSoft)"/>` +
      `<circle cx="${ringX}" cy="${ringY}" r="59.5" fill="none" stroke="#f7f4ee" stroke-width="37"/>` +
      `<circle cx="${ringX}" cy="${ringY}" r="59.5" fill="none" stroke="#e03c3e" stroke-width="37" stroke-dasharray="35.9 38.87" style="transform-origin:${ringX}px ${ringY}px;animation:aq-spin ${onTick(62.8)}s steps(628,end) infinite"/>` +
      `<circle cx="${ringX}" cy="${ringY}" r="75.5" fill="none" stroke="#5a1418" stroke-width="5" stroke-opacity=".16"/><circle cx="${ringX}" cy="${ringY}" r="43.5" fill="none" stroke="#5a1418" stroke-width="5" stroke-opacity=".16"/>` +
      `<path d="M${ringX + 16} ${ringY + 62}A64 64 0 0 0 ${ringX + 62} ${ringY + 16}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-opacity=".75"/>` +
      `<path d="M${ringX - 58} ${ringY - 30}A66 66 0 0 1 ${ringX - 30} ${ringY - 58}" fill="none" stroke="#3a0c10" stroke-width="12" stroke-linecap="round" stroke-opacity=".12"/></g></g>` +
      `<rect width="${W}" height="${H}" fill="url(#aqCalm)"/>`,
  })
}

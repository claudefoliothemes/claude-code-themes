// A 1920s poster of a city in gold line on black: stepped towers with fluted fronts and spires,
// a sunburst behind them under two arcs, and a band of scalloped fans along the foot. This picture
// is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/art-deco-live.ts draws the same poster live, with a sheen that crosses the gold.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const GOLD = '#d9aa52'
const BASE = 885
// Each tower, far ones first: how far from the middle, half its width, its height, how strong.
const TOWERS = [[1420, 70, 300, 0.5], [1160, 60, 400, 0.5], [860, 60, 360, 0.5], [640, 55, 500, 0.5], [340, 50, 560, 0.5], [1300, 65, 200, 1], [1020, 70, 270, 1], [750, 60, 300, 1], [490, 62, 420, 1], [210, 66, 600, 1], [0, 78, 680, 1]]
// Where each step starts (as a share of the height) and how wide the tower is from there up.
const STEPS = [[0, 1], [0.6, 0.74], [0.78, 0.5], [0.9, 0.26], [0.98, 0.045]]

export default function scene() {
  const rnd = rng(0x0dec0)
  let stars = ''
  for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * 760, s = 2 + rnd() * 3.5; stars += `<path d="M${f(x)} ${f(y - s)}l${f(s)} ${f(s)}l${f(-s)} ${f(s)}l${f(-s)} ${f(-s)}z" fill-opacity="${f(0.3 + rnd() * 0.6)}"/>` }

  // The sunburst: forty rays, every other gap filled a shade lighter, a half sun, two arcs with
  // a row of beads between them.
  let rays = '', gaps = '', beads = ''
  for (let k = 0; k < 40; k++) { const a = ((k + 0.5) / 40) * Math.PI; rays += `M${f(190 * Math.cos(a))} ${f(-190 * Math.sin(a))}L${f(1500 * Math.cos(a))} ${f(-1500 * Math.sin(a))}` }
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI, b = ((k + 0.5) / 20) * Math.PI; gaps += `M${f(190 * Math.cos(a))} ${f(-190 * Math.sin(a))}L${f(1500 * Math.cos(a))} ${f(-1500 * Math.sin(a))}L${f(1500 * Math.cos(b))} ${f(-1500 * Math.sin(b))}L${f(190 * Math.cos(b))} ${f(-190 * Math.sin(b))}z` }
  for (let k = 0; k < 90; k++) { const a = ((k + 0.5) / 90) * Math.PI; beads += `<circle cx="${f(832.5 * Math.cos(a))}" cy="${f(-832.5 * Math.sin(a))}" r="3.2"/>` }

  // Searchlights behind the far towers, each swinging in steps.
  let css = '@keyframes d-on{0%,100%{opacity:1}50%{opacity:.15}}', beams = ''
  ;[[-1140, 21, 0], [-640, 26, 4], [640, 23, 9], [1140, 28, 2]].forEach(([x, secs, late], i) => {
    const half = onTick(secs / 2)
    css += `@keyframes d-beam${i}{from{transform:rotate(${x < 0 ? 6 : -6}deg)}to{transform:rotate(${x < 0 ? 52 : -52}deg)}}`
    beams += `<g transform="translate(${x} 0)"><path d="M-5 0L-78 -1000L78 -1000L5 0z" fill="url(#d-beam)" style="animation:d-beam${i} ${half}s steps(${Math.round(half * 2.5)},end) -${late}s infinite alternate"/></g>`
  })

  // The towers. Each side of the city is the same.
  let towers = ''
  TOWERS.forEach(([at, wide, high, strong], n) => {
    const sides = at === 0 ? [0] : [-at, at]
    sides.forEach((cx, side) => {
      const w = (k) => wide * STEPS[k][1], y = (k) => -high * STEPS[k][0]
      let shape = `M${f(cx - wide)} 0`
      for (let k = 0; k < 5; k++) shape += `L${f(cx - w(k))} ${f(y(k))}` + (k < 4 ? `L${f(cx - w(k))} ${f(y(k + 1))}` : `L${f(cx - w(4))} ${f(-high * 1.16)}L${f(cx + w(4))} ${f(-high * 1.16)}`)
      for (let k = 4; k >= 0; k--) shape += `L${f(cx + w(k))} ${f(y(k))}` + (k > 0 ? `L${f(cx + w(k - 1))} ${f(y(k))}` : '')
      const count = wide > 64 ? 5 : 3
      let flutes = '', panes = '', zig = `M${f(cx - wide)} ${f(-high * 0.6 + 20)}`
      for (let k = 0; k < 3; k++) for (let j = -Math.floor(count / 2); j <= Math.floor(count / 2); j++) { const x = cx + (w(k) * 2 * j) / count; flutes += `M${f(x)} ${f(y(k))}V${f(y(k + 1))}` }
      for (let j = 1; j <= 12; j++) zig += `L${f(cx - wide + (j * wide) / 6)} ${f(-high * 0.6 + 20 - (j % 2 ? 0.9 * (wide / 6) : 0))}`
      for (let c = 0; c < count; c++) for (let r = 0; r * 21 < high * 0.56 - 14; r++) {
        if (rnd() > 0.34) continue
        const x = cx - wide + ((c + 0.5) * 2 * wide) / count, tall = 11.8, across = (0.8 * wide) / count
        const blink = rnd() < 0.16 ? ` style="animation:d-on ${onTick(8 + rnd() * 14)}s steps(1,end) -${f(Math.floor(rnd() * 80) / 10)}s infinite"` : ''
        panes += `<rect x="${f(x - across / 2)}" y="${f(-(r + 0.5) * 21 - tall / 2)}" width="${f(across)}" height="${tall}" fill-opacity="${f((0.3 + rnd() * 0.6) * (0.5 + 0.5 * strong))}"${blink}/>`
      }
      towers += `<g stroke="${GOLD}" stroke-opacity="${strong}"><path d="${shape}z" fill="${strong > 0.9 ? '#050505' : '#0a0908'}" stroke-width="2.4"/><path d="${flutes}" fill="none" stroke-width="1.3" stroke-opacity="${f(strong * 0.6)}"/><path d="${zig}" fill="none" stroke-width="1.5" stroke-opacity="${f(strong * 0.8)}"/></g><g fill="#f2c26b">${panes}</g>`
    })
  })

  // The fans along the foot, the lower row over the upper.
  let fans = ''
  for (let k = 0; k < 2; k++) for (let n = -8; n <= 8; n++) {
    const cx = 115 * (n + 0.5 - k * 0.5), cy = 69.5 + k * 57.5
    let spokes = ''
    for (let m = 0; m < 18; m++) { const a = ((m + 0.5) / 9) * Math.PI; spokes += `M${f(cx + 14.4 * Math.cos(a))} ${f(cy + 14.4 * Math.sin(a))}L${f(cx + 57.5 * Math.cos(a))} ${f(cy + 57.5 * Math.sin(a))}` }
    fans += `<circle cx="${f(cx)}" cy="${f(cy)}" r="57.5" fill="#050505" stroke-width="2.4"/><circle cx="${f(cx)}" cy="${f(cy)}" r="14.4"/><circle cx="${f(cx)}" cy="${f(cy)}" r="28.75"/><circle cx="${f(cx)}" cy="${f(cy)}" r="43.1"/><path d="${spokes}" stroke-opacity=".6" stroke-width="1.1"/>`
  }

  return svgDoc({
    defs: `<linearGradient id="d-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070606"/><stop offset="1" stop-color="#130e07"/></linearGradient>` +
      `<linearGradient id="d-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".16"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient>`,
    css,
    body:
      `<rect width="${W}" height="${H}" fill="url(#d-sky)"/><g fill="#f0d9a0">${stars}</g>` +
      `<g transform="translate(${W / 2} ${BASE})">` +
      `<path d="${gaps}" fill="${GOLD}" fill-opacity=".045"/><path d="${rays}" stroke="${GOLD}" stroke-width="1.6" stroke-opacity=".6" fill="none"/>` +
      `<path d="M-165 0A165 165 0 0 1 165 0z" fill="${GOLD}" fill-opacity=".1"/>` +
      `<g fill="none" stroke="${GOLD}"><path d="M-190 0A190 190 0 0 1 190 0" stroke-width="2.4"/><path d="M-165 0A165 165 0 0 1 165 0" stroke-width="1.6" stroke-opacity=".7"/><path d="M-820 0A820 820 0 0 1 820 0" stroke-width="2.8" stroke-opacity=".85"/><path d="M-845 0A845 845 0 0 1 845 0" stroke-width="1.8" stroke-opacity=".6"/></g>` +
      `<g fill="${GOLD}" fill-opacity=".7">${beads}</g>${beams}${towers}` +
      `<rect x="-900" y="12" width="1800" height="120" fill="#050505"/>` +
      `<g fill="none" stroke="${GOLD}" stroke-width="1.5">${fans}</g>` +
      `<path d="M-900 0H900" stroke="${GOLD}" stroke-width="3"/><path d="M-900 7H900" stroke="${GOLD}" stroke-width="1.6" stroke-opacity=".7"/></g>`,
  })
}

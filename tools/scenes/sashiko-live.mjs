// A quilt of indigo patches worked all over in white running stitch, each in a pattern of its own:
// overlapping waves, hemp leaves, linked circles, nested squares, crosses, a diamond lattice, and
// plain rows, a few in red or gold thread. This picture is the theme on its own wherever shaders
// do not play; where they do, tools/shaders/sashiko-live.ts lights the same quilt live and sews
// its patches stitch by stitch. Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const PW = 330, PH = 300
const THREADS = ['#b4b8b6', '#c98f38', '#c43a2c']
const DYES = ['#070f26', '#0f1d3c', '#0b1630', '#1a2f58', '#0d1a37', '#142648', '#091229', '#213a68']

// Each pattern is one tile that repeats: how big it is, and its lines as a path.
const ring = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0`

const TILES = [
  // Waves: only the top of each circle shows over the row in front of it.
  () => { const s = 112; let d = ''; for (const [cx, cy] of [[0, s / 2], [s, s / 2], [s / 2, s / 4], [0, 0], [s, 0], [s / 2, s * 0.75], [0, s], [s, s]]) for (const r of [0.47, 0.32, 0.17]) d += `M${f(cx - r * s * 0.87)} ${f(cy - r * s * 0.5)}A${f(r * s)} ${f(r * s)} 0 0 1 ${f(cx + r * s * 0.87)} ${f(cy - r * s * 0.5)}`; return [s, s / 2, d] },
  // Hemp leaves: triangles with a line from each corner in to the middle.
  () => {
    const s = 110, h = s * 0.866
    const tri = (x, y, up) => { const k = up ? -1 : 1, cx = x + s / 2, cy = y + (k * h) / 3; return `M${f(x)} ${f(y)}H${f(x + s)}M${f(x)} ${f(y)}L${f(cx)} ${f(cy)}M${f(x + s)} ${f(y)}L${f(cx)} ${f(cy)}M${f(x + s / 2)} ${f(y + k * h)}L${f(cx)} ${f(cy)}M${f(x)} ${f(y)}L${f(x + s / 2)} ${f(y + k * h)}L${f(x + s)} ${f(y)}` }
    return [s, h * 2, tri(0, h, true) + tri(0, h, false) + tri(-s / 2, 0, false) + tri(s / 2, 0, false) + tri(-s / 2, h * 2, true) + tri(s / 2, h * 2, true)]
  },
  // Linked circles.
  () => { const s = 82, r = s * 0.7071; return [s, s, [[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => ring(x, y, r)).join('')] },
  // Nested squares.
  () => { const s = 100; return [s, s, [0.44, 0.28, 0.12].map((k) => `M${f(s * (0.5 - k))} ${f(s * (0.5 - k))}h${f(s * k * 2)}v${f(s * k * 2)}h${f(-s * k * 2)}z`).join('')] },
  // Crosses.
  () => { const s = 40; return [s, s * 2, [[s / 2, s / 2], [0, s * 1.5], [s, s * 1.5]].map(([x, y]) => `M${x - 9} ${y}h18M${x} ${y - 9}v18`).join(''), true] },
  // A diamond lattice in double lines.
  () => { const a = 140, b = 84, o = 8; return [a, b, `M0 ${o}L${a / 2 - o} ${b / 2 + 4}M0 ${-o}L${a} ${b - o * 1.2}M0 ${o}L${a} ${b + o * 1.2}M0 ${b - o}L${a} ${-o}M0 ${b + o}L${a} ${o}`] },
  // Plain rows.
  () => [160, 39, 'M0 10H160M8 29.5H168'],
]

export default function scene() {
  const rnd = rng(0x5a51c)
  let defs = '', patches = ''
  TILES.forEach((make, k) => {
    const [w, h, d, whole] = make()
    THREADS.forEach((color, c) => {
      defs += `<pattern id="sk-${k}-${c}" width="${f(w)}" height="${f(h)}" patternUnits="userSpaceOnUse"><path d="${d}" fill="none" stroke="${color}" stroke-width="3.8" stroke-linecap="round"${whole ? '' : ' stroke-dasharray="6.6 9.2"'}/></pattern>`
    })
  })
  defs += '<pattern id="sk-weave" width="4.4" height="4.4" patternUnits="userSpaceOnUse"><path d="M0 0h2.2v2.2h-2.2zM2.2 2.2h2.2v2.2h-2.2z" fill="#fff" fill-opacity=".05"/><path d="M2.2 0h2.2v2.2h-2.2z" fill="#000" fill-opacity=".18"/></pattern>' +
    '<radialGradient id="sk-edge" cx=".5" cy=".5" r=".75"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>'
  let last = -1
  for (let i = 0; i * PW < W; i++) {
    const drop = -rnd() * PH
    for (let j = 0; drop + j * PH < H; j++) {
      let kind = Math.floor(rnd() * TILES.length)
      if (kind === last) kind = (kind + 1) % TILES.length
      last = kind
      const pick = rnd(), c = pick > 0.86 ? 2 : pick > 0.74 ? 1 : 0, x = i * PW, y = drop + j * PH, dye = DYES[Math.floor(rnd() * DYES.length)]
      const secs = onTick(40 + rnd() * 50)
      // Now and then a patch is bare for a little while, and is then sewn over again in one go.
      patches += `<g transform="translate(${x} ${f(y)})"><rect width="${PW}" height="${PH}" fill="${dye}"/><rect width="${PW}" height="${PH}" fill="url(#sk-weave)"/><rect x="2.5" y="2.5" width="${PW - 5}" height="${PH - 5}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="5"/>` +
        `<g style="animation:sk-sew ${secs}s steps(1,end) -${f(Math.floor(rnd() * secs * 10) / 10)}s infinite"><rect x="19" y="19" width="${PW - 38}" height="${PH - 38}" fill="url(#sk-${kind}-${c})"/><rect x="10.5" y="10.5" width="${PW - 21}" height="${PH - 21}" fill="none" stroke="${THREADS[c]}" stroke-width="3.8" stroke-linecap="round" stroke-dasharray="6.6 9.2"/></g></g>`
    }
  }
  return svgDoc({
    defs,
    css: '@keyframes sk-sew{0%,100%{opacity:1}92%{opacity:.25}94%{opacity:0}97%{opacity:.5}98.5%{opacity:1}}',
    body: `<rect width="${W}" height="${H}" fill="#070f26"/>${patches}<rect width="${W}" height="${H}" fill="url(#sk-edge)"/>`,
  })
}

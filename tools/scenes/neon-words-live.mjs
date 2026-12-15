// A dark brick wall at night with a neon sign on it that says something worth hearing, and a neon
// cup, bolt, star, and moon elsewhere on the wall. This picture is the theme on its own wherever
// shaders do not play; where they do, tools/shaders/neon-words-live.ts lights the same signs
// live, throws their color on the bricks, and lets the pointer hold a lamp to the wall.
// Our own artwork, vector; the letters are paths, so no font is needed. Every change lands on the
// shared 0.1 s tick.
import { ICONS, PATHS, SIGNS } from '../shaders/glyphs/neon-strokes.mjs'
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const TUBES = ['#ff5c9c', '#4fe3ff', '#ffae3d', '#b874ff', '#58ff94']
const EACH = 20 // seconds a sign stays up
// The same places as in the shader: middle (shares of the window, y up), height in windows, color.
const HUNG = [[0.245, 0.3, 0.3, 2], [0.925, 0.74, 0.24, 1], [0.265, 0.79, 0.2, 0], [0.5, 0.2, 0.17, 3]]
const SIGN = [0.755, 0.36, 0.36]

// Paths in a sheet's units (1.6 wide, one tall, y up) as one `d`, placed on the wall.
const place = ([cx, cy, tall]) => (x, y) => `${f(cx * W + (x - 0.8) * tall * H)} ${f((1 - cy) * H - (y - 0.5) * tall * H)}`
const draw = (paths, at) => paths.map((path) => 'M' + path.map(([x, y]) => at(x, y)).join('L')).join('')
// A tube: two soft wide strokes, then the glass, then its white-hot middle.
const tube = (d, color, w) =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${color}" stroke-opacity=".1" stroke-width="${f(w * 7)}"/><path d="${d}" stroke="${color}" stroke-opacity=".22" stroke-width="${f(w * 3.2)}"/>` +
  `<path d="${d}" stroke="${color}" stroke-width="${f(w)}"/><path d="${d}" stroke="#fff" stroke-opacity=".75" stroke-width="${f(w * 0.36)}"/></g>`

export default function scene() {
  const rnd = rng(0x4e0)
  const tall = 42, long = tall * 2.7
  let bricks = ''
  for (let j = 0; j * tall < H; j++) for (let i = -1; i * long < W; i++) {
    const shade = Math.round(13 + rnd() * 13)
    bricks += `<rect x="${f(i * long + (j % 2) * long * 0.5 + 3)}" y="${j * tall + 2.5}" width="${f(long - 6)}" height="${tall - 5}" fill="rgb(${shade + 3},${shade - 2},${shade + 2})"/>`
  }
  const total = SIGNS.length * EACH
  // One sign at a time: dark for a moment, two stutters, then lit for the rest of its turn.
  const pct = (s) => f((s / total) * 100)
  const css = `@keyframes nw-turn{0%,${pct(0.4)}%{opacity:0}${pct(0.5)}%{opacity:.85}${pct(0.7)}%{opacity:.1}${pct(0.9)}%{opacity:.85}${pct(1.1)}%{opacity:.1}${pct(1.3)}%{opacity:1}${pct(EACH)}%,100%{opacity:0}}` +
    '@keyframes nw-buzz{0%,100%{opacity:1}96%{opacity:.2}97%{opacity:1}98%{opacity:.3}99%{opacity:1}}'
  const at = place(SIGN)
  const signs = SIGNS.map((sign, n) => {
    const paths = sign.letters.flatMap(({ char, x, y }) => PATHS[char].slice(1).map((path) => path.map(([a, b]) => [x + a * sign.scale, y + b * sign.scale])))
    const color = TUBES[sign.color]
    return `<g style="opacity:${n === 0 ? 1 : 0};animation:nw-turn ${total}s steps(1,end) ${f(n * EACH - 2)}s infinite"><ellipse cx="${SIGN[0] * W}" cy="${(1 - SIGN[1]) * H}" rx="560" ry="400" fill="url(#nw-${sign.color})"/>${tube(draw(paths, at), color, 8)}</g>`
  }).join('')
  const hung = ICONS.map((paths, n) => {
    const [cx, cy, size, color] = HUNG[n]
    return `<g style="animation:nw-buzz ${[17, 23, 29, 19][n]}s steps(1,end) -${n * 4}s infinite"><circle cx="${f(cx * W)}" cy="${f((1 - cy) * H)}" r="${f(size * 760)}" fill="url(#nw-${color})" fill-opacity=".5"/>${tube(draw(paths, place(HUNG[n])), TUBES[color], 24 * size)}</g>`
  }).join('')
  return svgDoc({
    defs: TUBES.map((color, i) => `<radialGradient id="nw-${i}"><stop offset="0" stop-color="${color}" stop-opacity=".3"/><stop offset=".45" stop-color="${color}" stop-opacity=".1"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join(''),
    css,
    body: `<rect width="${W}" height="${H}" fill="#070609"/>${bricks}${hung}${signs}`,
  })
}

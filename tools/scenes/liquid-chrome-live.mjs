// A pool of black liquid metal in a dark studio, folded over itself, with white, cold blue, and rose
// lights running along the folds. This picture is the theme on its own wherever shaders do not play;
// where they do, tools/shaders/liquid-chrome-live.ts sets the same metal flowing. The folds are
// worked out the way the shader does it, then traced as stacked shapes, a few to each light, so the
// light falls off in soft steps. Our own artwork, vector. Every change lands on the shared 0.1 s
// tick.
import { H, W, f, svgDoc } from './_lib.mjs'

const COLS = 256, ROWS = 160, AT = 21
const fract = (v) => v - Math.floor(v)
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const swell = (x, y) => {
  let a = x * 1.9 + y * 1.15 + 1.7, b = y * 2.5 - x * 1.05 + 0.4
  for (let i = 1; i < 5; i++) {
    a += (0.72 / i) * Math.sin(i * 1.45 * b + AT * 0.05 * (i + 1) + i * 2.1)
    b += (0.66 / i) * Math.sin(i * 1.3 * a - AT * 0.043 * (i + 1) + i * 4.4)
  }
  return 0.55 * Math.sin(a * 1.9) + 0.45 * Math.sin(b * 1.7 + a * 0.6)
}
// How much of each light shows at a place on the pool.
const lights = (u, v) => {
  const wide = W / H, x = u * wide, y = v, e = 0.004, h = swell(x, y)
  const calm = 0.4 + 0.6 * smooth(0.1, 0.42, Math.abs(u - 0.56) + 0.25 * Math.abs(y - 0.5))
  let sx = ((swell(x + e, y) - h) / e) * 0.16 * calm, sy = ((swell(x, y + e) - h) / e) * 0.16 * calm
  const steep = Math.hypot(sx, sy) + 0.0001, ease = (1.25 * Math.tanh(steep * 0.8)) / steep
  sx *= ease; sy *= ease
  const nz = 1 / Math.sqrt(1 + sx * sx + sy * sy)
  const rx = -2 * sx * nz * nz + (u - 0.5) * 0.34 * wide * 0.6, ry = -2 * sy * nz * nz + (v - 0.5) * 0.3
  const s1 = fract(ry * 1.05 - rx * 0.62 + 0.34), s2 = fract(0.18 - ry * 0.72 - rx * 0.95), side = rx * 0.95 + ry * 0.25
  const white = smooth(0, 0.12, s1) * (0.8 * (1 - s1) ** 2.3 + 0.45 * (1 - s1) ** 14) * (0.4 + 0.75 * smooth(-0.9, 0.7, ry - rx * 0.4))
  const behind = 1 - Math.min(white * 1.3, 1)
  return { white, cold: behind * smooth(0, 0.12, s2) * (1 - s2) ** 5, warm: behind * smooth(0.5, 0.72, side) * smooth(1.02, 0.9, side) * 0.6, film: (1 - nz) * (0.5 + 0.5 * Math.sin(6.283 * ((1 - nz) * 2.2 + h * 0.22 + (u + v) * 0.25))) }
}

// A line with every point left out that it passes within `off` of anyway.
const thinned = (pts, off) => {
  if (pts.length < 3) return pts
  const [a, b] = [pts[0], pts[pts.length - 1]], lx = b[0] - a[0], ly = b[1] - a[1], l = Math.hypot(lx, ly) || 1
  let far = 0, at = 0
  pts.forEach((p, n) => { const d = Math.abs((p[0] - a[0]) * ly - (p[1] - a[1]) * lx) / l; if (d > far) { far = d; at = n } })
  return far < off ? [a, b] : [...thinned(pts.slice(0, at + 1), off).slice(0, -1), ...thinned(pts.slice(at), off)]
}

// The outline of everywhere a field stands above a level, as closed curves: marching squares, its
// pieces joined end to end, with the points a line this smooth can do without left out.
const trace = (field, level) => {
  const at = (i, j) => (i < 0 || j < 0 || i > COLS || j > ROWS ? -1 : field[j][i]) - level
  const next = new Map(), where = new Map()
  const cross = (i, j, k, l) => {
    const key = `${i},${j},${k},${l}`
    if (!where.has(key)) { const a = at(i, j), b = at(k, l), t = Math.min(0.98, Math.max(0.02, a / (a - b))); where.set(key, [((i + (k - i) * t) * W) / COLS, ((j + (l - j) * t) * H) / ROWS]) }
    return key
  }
  for (let j = -1; j <= ROWS; j++) for (let i = -1; i <= COLS; i++) {
    const on = [at(i, j) > 0, at(i + 1, j) > 0, at(i + 1, j + 1) > 0, at(i, j + 1) > 0]
    const top = () => cross(i, j, i + 1, j), right = () => cross(i + 1, j, i + 1, j + 1), foot = () => cross(i, j + 1, i + 1, j + 1), left = () => cross(i, j, i, j + 1)
    const link = (a, b) => next.set(a, b)
    // The lit side is kept on the right, so the pieces join into rings.
    const code = on.reduce((n, v, k) => n + (v ? 1 << k : 0), 0)
    if (code === 1) link(top(), left())
    else if (code === 2) link(right(), top())
    else if (code === 3) link(right(), left())
    else if (code === 4) link(foot(), right())
    else if (code === 5) { link(top(), left()); link(foot(), right()) }
    else if (code === 6) link(foot(), top())
    else if (code === 7) link(foot(), left())
    else if (code === 8) link(left(), foot())
    else if (code === 9) link(top(), foot())
    else if (code === 10) { link(right(), top()); link(left(), foot()) }
    else if (code === 11) link(right(), foot())
    else if (code === 12) link(left(), right())
    else if (code === 13) link(top(), right())
    else if (code === 14) link(left(), top())
  }
  let d = ''
  while (next.size) {
    const start = next.keys().next().value, ring = []
    for (let k = start; next.has(k);) { ring.push(where.get(k)); const n = next.get(k); next.delete(k); k = n }
    let size2 = 0
    ring.forEach(([x, y], n) => { const [u, v] = ring[(n + 1) % ring.length]; size2 += x * v - u * y })
    if (Math.abs(size2) < 1400) continue
    const pts = [...thinned(ring.slice(0, ring.length >> 1), 1), ...thinned(ring.slice(ring.length >> 1), 1)]
    let px = Math.round(pts[0][0]), py = Math.round(pts[0][1])
    d += `M${px} ${py}l`
    for (const [x, y] of pts.slice(1)) { const nx = Math.round(x), ny = Math.round(y); d += `${nx - px} ${ny - py} `; px = nx; py = ny }
    d = d.trimEnd() + 'z'
  }
  return d
}

export default function scene() {
  const grid = Array.from({ length: ROWS + 1 }, (_, j) => Array.from({ length: COLS + 1 }, (_, i) => lights(i / COLS, 1 - j / ROWS)))
  // Eased a little between neighbors, so a hard edge traces as a clean line and not as stairs.
  const soft = (g) => g.map((row, j) => row.map((v, i) => { let sum = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const w = (2 - Math.abs(a)) * (2 - Math.abs(b)), q = g[j + b]?.[i + a]; if (q !== undefined) { sum += q * w; n += w } } return sum / n }))
  const field = (key) => soft(soft(soft(grid.map((row) => row.map((v) => v[key])))))
  const stack = (key, color, levels, opacity) => { const g = field(key); return `<g fill="${color}" fill-rule="evenodd">${levels.map((l, n) => `<path d="${trace(g, l)}" fill-opacity="${opacity[n]}"/>`).join('')}</g>` }
  return svgDoc({
    defs: `<radialGradient id="lc-room" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#0b0d14"/><stop offset="1" stop-color="#020306"/></radialGradient>` +
      `<radialGradient id="lc-edge" cx=".5" cy=".5" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>`,
    css: `@keyframes lc-breathe{0%,100%{opacity:1}50%{opacity:.62}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#lc-room)"/>` +
      stack('film', '#7a3fae', [0.1, 0.2, 0.3], [0.14, 0.18, 0.22]) +
      stack('cold', '#2b52e6', [0.05, 0.14, 0.28, 0.46, 0.66], [0.16, 0.2, 0.24, 0.3, 0.36]) +
      `<g style="animation:lc-breathe 12s steps(40,end) infinite">${stack('warm', '#f0708a', [0.06, 0.18, 0.34, 0.5], [0.16, 0.2, 0.24, 0.26])}</g>` +
      stack('white', '#dfe6fa', [0.09, 0.15, 0.22, 0.31, 0.42, 0.54, 0.68], [0.09, 0.11, 0.14, 0.18, 0.24, 0.36, 0.6]) +
      `<rect width="${W}" height="${H}" fill="url(#lc-edge)"/>`,
  })
}

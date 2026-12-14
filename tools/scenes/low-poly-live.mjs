// A mountain lake at dusk built out of flat triangles: an indigo sky running down to orange, a
// big sun low on the left, four ranges of peaks with their sunward slopes lit, and still water
// at the foot. This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/low-poly-live.ts draws the same model live and lets the pointer light its faces.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

const fract = (n) => n - Math.floor(n)
const hash = (x, y) => {
  const a = fract(x * 0.1031), b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const mix = (a, b, t) => a + (b - a) * t
const clamp = (n) => Math.max(0, Math.min(1, n))

// All of this is in window heights, as the shader has it: x from the middle, y up from the foot.
const CELL = 0.062, SUN_X = -0.34, SUN_Y = 0.63, SUN = 0.125, SHORE = 0.185
const RANGES = [[0.4, 0.34, 1.25, 11], [0.35, 0.26, 1.9, 23], [0.27, 0.2, 2.7, 37], [0.2, 0.12, 3.9, 51]]
const SHADES = [[0.56, 0.32, 0.52], [0.35, 0.19, 0.45], [0.19, 0.115, 0.33], [0.075, 0.055, 0.17]]
const peaks = (x, row) => (1 - Math.abs(2 * fract(x) - 1)) * (0.4 + 0.6 * hash(Math.floor(x) + 0.5, row))
const crestAt = (x, [foot, tall, close, row]) => foot + tall * (0.68 * peaks(x * close + row, row) + 0.32 * peaks(x * close * 2.3 + 7, row + 5))

// The color of a face whose middle is at (x, y), and whether it is water.
const face = (x, y, s) => {
  const up = clamp((y - 0.46) / 0.54), low = clamp(up / 0.42), high = clamp((up - 0.42) / 0.58)
  const sx = x - SUN_X, far = Math.hypot(sx, y - SUN_Y), warm = clamp(1 - far / 0.6) ** 2, facet = 0.9 + 0.2 * s
  let c = [mix(mix(0.98, 0.6, low), 0.09, high) * facet + warm * 0.22, mix(mix(0.5, 0.2, low), 0.065, high) * facet + warm * 0.13, mix(mix(0.27, 0.42, low), 0.25, high) * facet + warm * 0.02]
  if (far < SUN) c = [1, 0.62 + 0.1 * s, 0.36 + 0.12 * s]
  RANGES.forEach((range, k) => {
    const top = crestAt(x, range)
    if (y >= top) return
    const lit = (crestAt(x + 0.012, range) - top) * (x - SUN_X) > 0 ? 1 : 0
    const crest = clamp(1 - (top - y) / 0.11), haze = (3 - k) * 0.06, body = (0.7 + 0.42 * lit) * (0.9 + 0.2 * s)
    c = [SHADES[k][0] * body + haze * 0.9 + crest * lit * 0.4 * (1 - k * 0.22), SHADES[k][1] * body + haze * 0.45 + crest * lit * 0.17 * (1 - k * 0.22), SHADES[k][2] * body + haze * 0.4 + crest * lit * 0.05]
  })
  const water = y < SHORE
  if (water) {
    const road = clamp(1 - Math.abs(sx) / (0.06 + (SHORE - y) * 0.8)), shore = clamp(y / SHORE)
    c = [0.06 + 0.3 * shore * shore + 0.1 * s + road * (0.5 + 0.4 * s), 0.05 + 0.09 * shore * shore + 0.05 * s + road * (0.24 + 0.2 * s), 0.17 + 0.16 * shore + 0.1 * s + road * 0.06]
  }
  return { fill: '#' + c.map((n) => Math.round(clamp(n) * 255).toString(16).padStart(2, '0')).join(''), water }
}

export default function scene() {
  const wide = W / H
  const corner = (i, j) => [(i + (hash(i + 0.5, j + 0.5) - 0.5) * 0.56) * CELL, (j + (hash(i + 31.5, j + 17.5) - 0.5) * 0.56) * CELL]
  const px = ([x, y]) => `${f((x + wide / 2) * H)} ${f((1 - y) * H)}`
  let land = '', lake = ['', '', '']
  for (let j = -1; j <= Math.ceil(1 / CELL); j++) for (let i = Math.floor(-wide / 2 / CELL) - 1; i <= Math.ceil(wide / 2 / CELL); i++) {
    const a = corner(i, j), b = corner(i + 1, j), q = corner(i, j + 1), d = corner(i + 1, j + 1)
    const flip = hash(i + 7.5, j + 3.5) > 0.5
    const pair = flip ? [[a, b, d], [a, d, q]] : [[a, b, q], [b, d, q]]
    pair.forEach((tri, n) => {
      const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3
      const s = n ? hash(i + 80.5, j + 0.5) : hash(i + 0.5, j + 60.5)
      const { fill, water } = face(mx, my, s)
      // Each face is stroked in its own color so no hairline shows between neighbors.
      const shape = `<path d="M${px(tri[0])}L${px(tri[1])}L${px(tri[2])}z" fill="${fill}" stroke="${fill}"/>`
      if (water) lake[Math.floor(s * 3)] += shape
      else land += shape
    })
  }
  // The water glints: its faces go a little brighter and back, in three groups out of step.
  const glint = lake.map((faces, n) => `<g style="animation:lp-glint ${onTick(5.2 + n * 1.3)}s steps(1,end) -${n * 1.7}s infinite">${faces}</g>`).join('')
  return svgDoc({
    css: '@keyframes lp-glint{0%,100%{filter:none}50%{filter:brightness(1.25)}}',
    body: `<rect width="${W}" height="${H}" fill="#150f2e"/><g stroke-width="1.2" stroke-linejoin="round">${land}${glint}</g>`,
  })
}

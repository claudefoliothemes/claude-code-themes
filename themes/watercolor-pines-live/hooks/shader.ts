// Watercolor Pines Live. A light theme: a pine forest in morning mist, painted in watercolor on
// cream paper. Four rows of pines stand one behind another, the far ones pale blue-gray and the
// near ones deep green, each wash fading into the white of the mist below it. The paint behaves
// like paint: pigment gathers darker along the edge of every wash, grain shows where it settled
// into the paper, and the edges wobble. A pale sun sits in a wash of peach. The mist drifts between
// the rows, the sun's bloom breathes, and two birds cross the sky. A pointer is a wet brush: it
// lifts the pigment around it into a bloom with a darker rim, and a press drops water on the page
// that spreads out in a ring.
// One buffer and a picture. "page" is the painting itself, which holds still: it is painted once
// and kept. The picture reads it where it stands, which costs almost nothing, and adds what moves.
import { abs, buffer, clamp, exp, floor, fract, max, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Soft noise: a number for every whole point, eased between them.
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = x - ix
  const fy = y - iy
  const ex = fx * fx * (3 - 2 * fx)
  const ey = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ex), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ex), ey)
}

// The rows of pines, far to near. foot: how high the row stands, as a share of the window's
// height. tall: the height of its tallest trees. apart: how far apart they stand. The color is
// the wash at full strength.
type Row = { foot: number; tall: number; apart: number; r: number; g: number; b: number; seed: number }
const ROWS: Row[] = [
  { foot: 0.5, tall: 0.13, apart: 0.052, r: 0.66, g: 0.76, b: 0.8, seed: 3 },
  { foot: 0.38, tall: 0.19, apart: 0.07, r: 0.45, g: 0.62, b: 0.65, seed: 29 },
  { foot: 0.25, tall: 0.26, apart: 0.094, r: 0.24, g: 0.45, b: 0.45, seed: 61 },
  { foot: 0.1, tall: 0.36, apart: 0.13, r: 0.1, g: 0.27, b: 0.27, seed: 97 },
]

// The painting, as it dried.
const page = buffer({ scale: 1, once: true, filter: 'linear' }, p => {
  const x = (p.uv.x * size.x) / size.y
  const y = p.uv.y
  const wide = size.x / size.y

  // The paper and its grain, and two sizes of unevenness in how the washes dried.
  const grain = noise(x * 210, y * 210) * 0.6 + noise(x * 520 + 7, y * 520) * 0.4
  const pool = noise(x * 5 + 3, y * 5 + 1)
  const wobble = (noise(x * 34, y * 34 + 9) - 0.5) * 0.008

  // The sky: bare paper at the top, a wash of peach around a pale sun, and a little blue above.
  const sunX = x - 0.3 * wide
  const sunY = y - 0.74
  const sunFar = sqrt(sunX * sunX + sunY * sunY)
  const peach = exp(-sunFar * sunFar * 7) * 0.5 * (0.8 + 0.4 * pool)
  const blue = smoothstep(0.55, 1, y) * 0.16 * (0.6 + 0.8 * noise(x * 2.4 + 5, y * 3.1))
  let r = 0.975 - 0.02 * peach - 0.22 * blue
  let g = 0.96 - 0.2 * peach - 0.1 * blue
  let b = 0.925 - 0.36 * peach + 0.02 * blue
  // The sun: paper left almost bare, with the wash gathered in a faint rim around it.
  const disc = smoothstep(0.062, 0.056, sunFar + wobble)
  const rim = exp(-(sunFar - 0.062) * (sunFar - 0.062) / 0.00004) * 0.12
  r = mix(r, 0.995, disc * 0.85) - rim * 0.02
  g = mix(g, 0.95, disc * 0.85) - rim * 0.22
  b = mix(b, 0.82, disc * 0.85) - rim * 0.36

  // The rows of pines, far to near. Each is one wash: the ground it stands on and the trees, two
  // staggered lines of them, strongest along the treetops and fading into the mist below.
  for (const row of ROWS) {
    const ground = row.foot + 0.022 * sin(x * (2 + row.seed * 0.03) + row.seed) + wobble
    let depth = ground - y
    for (const line of [0, 1]) {
      const at = x / row.apart + line * 0.5 + row.seed
      const tree = floor(at)
      const aside = abs(fract(at) - 0.5) * row.apart
      const own = hash(tree + line * 40, row.seed)
      const high = row.tall * (0.45 + 0.55 * own) * (line > 0.5 ? 0.8 : 1)
      const up = (y - ground + 0.01) / high
      // A pine: narrow at the top, wider toward the foot, in drooping tiers.
      const girth = row.apart * 0.46 * (1 - up) * (0.5 + 0.5 * (1 - fract(up * 6 + own * 3))) + row.apart * 0.02
      depth = max(depth, up > 0 && up < 1 ? girth - aside + wobble * 0.6 : -1)
    }
    if (depth > 0) {
      // Pigment gathers along the edge of the wash, and thins where the mist lies.
      const edge = exp(-depth / 0.0035)
      const mist = 0.5 + 0.5 * noise(x * 3 + row.seed, y * 6)
      const fade = smoothstep(row.foot - 0.19 - 0.06 * mist, row.foot + 0.03, y)
      const wash = clamp(fade * (0.74 + 0.3 * pool + 0.22 * edge - 0.2 * grain), 0, 1)
      r = mix(r, row.r - 0.06 * edge, wash)
      g = mix(g, row.g - 0.06 * edge, wash)
      b = mix(b, row.b - 0.05 * edge, wash)
    }
  }

  // A few spatters of the darkest green, flicked from the brush.
  const dotX = floor(x / 0.07)
  const dotY = floor(y / 0.07)
  const dot = hash(dotX + 11, dotY + 5)
  const ox = x - (dotX + 0.2 + 0.6 * fract(dot * 23.1)) * 0.07
  const oy = y - (dotY + 0.2 + 0.6 * fract(dot * 61.7)) * 0.07
  const spatter = dot > 0.86 ? smoothstep(0.0000009 + 0.000012 * fract(dot * 7.3), 0, ox * ox + oy * oy) * 0.5 : 0
  r = mix(r, 0.2, spatter)
  g = mix(g, 0.38, spatter)
  b = mix(b, 0.38, spatter)

  // The grain of the paper over everything.
  return vec4(r - 0.03 * grain, g - 0.03 * grain, b - 0.034 * grain, 1)
})

const forest = picture(p => {
  const tall = size.y
  const x = p.point.x / tall
  const y = p.point.y / tall
  const wide = size.x / tall
  const dried = page.sample(vec2(p.point.x / size.x, y))
  let r = dried.x
  let g = dried.y
  let b = dried.z

  // What the pointers do: a wet brush lifts the pigment, and a press drops water that spreads.
  let wet = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.5, 0, 1) * (1 - clamp(finger.gone / 1.5, 0, 1))
    const dx = x - finger.at.x / tall
    const dy = y - finger.at.y / tall
    const d2 = dx * dx + dy * dy
    wet = max(wet, here * exp(-d2 / 0.006))
    const d = sqrt(d2) - 0.02 - finger.age * 0.16
    ring = max(ring, finger.down * exp(-finger.age * 1.4) * exp(-(d * d) / 0.00012))
  }

  // The sun's bloom breathes.
  const sunX = x - 0.3 * wide
  const sunY = y - 0.74
  const breath = exp(-(sunX * sunX + sunY * sunY) * 7) * 0.06 * sin(time * 0.5)
  g = g - breath * 0.4
  b = b - breath * 0.7

  // Mist drifts through the forest, thickest at the foot of each row.
  let low = 0
  for (const row of ROWS) {
    const off = y - row.foot + 0.05
    low = max(low, exp(-(off * off) / 0.0022))
  }
  const fog = low * smoothstep(0.38, 0.8, noise(x * 2.6 + time * 0.035, y * 5 - time * 0.008)) * 0.55
  r = mix(r, 0.955, fog)
  g = mix(g, 0.957, fog)
  b = mix(b, 0.94, fog)

  // Two birds, each two short strokes, crossing slowly.
  for (const k of [0, 1]) {
    const bx = x - fract(time * 0.011 + 0.33 + k * 0.09) * (wide + 0.2) + 0.1
    const by = y - 0.83 + k * 0.05 - 0.012 * sin(time * 0.4 + k * 2)
    const flap = 0.5 + 0.35 * sin(time * 5 + k * 1.7)
    const wing = abs(by - abs(bx) * flap)
    const bird = abs(bx) < 0.016 ? smoothstep(0.003, 0.001, wing) * 0.6 : 0
    r = mix(r, 0.3, bird)
    g = mix(g, 0.36, bird)
    b = mix(b, 0.4, bird)
  }

  // The brush lifts the paint back toward bare paper, and leaves a darker rim where the lifted
  // pigment settled; a drop's ring is the same thing, spreading.
  const lifted = 0.72 * wet
  const settled = wet * (1 - wet) * 0.5 + ring * 0.3
  r = mix(r, 0.965, lifted) - settled * 0.2
  g = mix(g, 0.95, lifted) - settled * 0.14
  b = mix(b, 0.915, lifted) - settled * 0.12
  return vec4(r, g, b, 1)
})

export default shader({ fps: 30, passes: [page, forest] })

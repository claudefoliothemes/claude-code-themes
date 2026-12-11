// Fairy Lights Live. Strings of warm lights seen the way a camera sees them when it is focused
// on something else: big soft discs of gold and amber, a few rose and pale blue, in four
// depths, each with the bright rim an out-of-focus light has, drifting slowly past each other
// and glimmering. Two strings hang across in focus, their small bulbs sharp against the blur.
// Bring the pointer near and the lights around it pull into focus, shrinking to bright points,
// and a press sends a ripple of brightness out through all of them.
// One pass. Each depth is a grid with one light in each cell, a little off-center, so a pixel
// only ever has to ask about one light a depth, however many are on screen.
import {
  abs, clamp, floor, fract, max, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec4,
} from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Each depth, far to near: how big its cells are in points, how fast it drifts, how bright its
// lights are, and how many of its cells hold one.
const DEPTHS = table([
  [84, 2, 0.5, 0.6],
  [128, 3.6, 0.62, 0.52],
  [190, 6, 0.74, 0.46],
  [280, 9, 0.86, 0.4],
])
// Each depth's grid is turned a different way, so the rows of one never line up with another's:
// the cosine and sine of its turn.
const TURN = table([
  [0.966, 0.259, 0, 0],
  [0.848, -0.53, 0, 0],
  [0.914, 0.407, 0, 0],
  [0.731, -0.682, 0, 0],
])

const lights = picture((p): vec4 => {
  const x = p.point.x
  const y = p.point.y
  const now = time * (1 - 0.8 * still)

  // How much the lights at this spot are pulled into focus by a pointer, and the ripple of a
  // press passing through.
  let focus = 0
  let ripple = 0
  for (const finger of pointers) {
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const far = sqrt(dx * dx + dy * dy)
    const live = clamp(1 - finger.gone * 2, 0, 1)
    const near = clamp(1 - far / 300, 0, 1)
    focus = max(focus, near * near * live)
    const reach = finger.age * 700
    ripple = max(ripple, finger.down * clamp(1 - abs(far - reach) / 70, 0, 1) * clamp(1.2 - finger.age, 0, 1))
  }

  // The dark behind: warm, a shade lighter low down, like a room with one lamp on.
  let r = 0.05 + 0.05 * (1 - y / size.y)
  let g = 0.026 + 0.022 * (1 - y / size.y)
  let b = 0.018

  for (let i = 0; i < 4; i++) {
    const depth = DEPTHS.at(i)
    const turn = TURN.at(i)
    const sx = x + now * depth.y + i * 37
    const sy = y + 6 * sin(now * 0.13 + i * 2)
    const gx = (sx * turn.x - sy * turn.y) / depth.x
    const gy = (sx * turn.y + sy * turn.x) / depth.x
    const cx = floor(gx)
    const cy = floor(gy)
    const seed = hash(cx + i * 17.1, cy + i * 5.3)
    const kind = hash(cx + 9.1, cy + i * 2.2)
    const ox = gx - cx - 0.5 - 0.44 * (kind - 0.5)
    const oy = gy - cy - 0.5 - 0.44 * (hash(cx + 4.4, cy + i * 9.9) - 0.5)
    // An out-of-focus light is not quite round: it has the six sides of the lens that blurs it.
    const round = sqrt(ox * ox + oy * oy)
    const sided = max(abs(ox) * 0.866 + abs(oy) * 0.5, abs(oy))
    const big = (0.13 + 0.14 * seed / depth.w) * (1 - 0.62 * focus)
    const off = mix(round, sided, 0.22) / big
    const body = clamp((1 - off) * 6, 0, 1)
    const rim = clamp(1 - abs(off - 0.88) * 7, 0, 1) * 0.5
    const glimmer = 0.72 + 0.28 * sin(now * (0.5 + seed * 1.2) + seed * 40)
    const lit = (seed < depth.w ? 1 : 0) * body * (0.5 + rim) * glimmer * depth.z * (1 + 1.6 * focus + 0.9 * ripple)
    // Mostly gold and amber; now and then rose, or pale blue.
    const rose = kind > 0.84 ? 1 : 0
    const blue = kind < 0.1 ? 1 : 0
    r += lit * mix(mix(1.0, 1.0, rose), 0.55, blue)
    g += lit * mix(mix(0.6 + 0.24 * kind, 0.45, rose), 0.78, blue)
    b += lit * mix(mix(0.16 + 0.2 * kind, 0.5, rose), 1.0, blue)
  }

  // Two strings in focus: a thin wire that sags between its hooks, and a small bulb every so
  // often with a tight glow.
  for (let i = 0; i < 2; i++) {
    const span = size.x / (2.4 + 0.7 * i)
    const along = fract((x + i * 170) / span)
    const high = size.y * (0.86 - 0.7 * i) - (58 - 22 * i) * 4 * along * (1 - along)
    const wire = clamp(1 - abs(y - high) / 1.1, 0, 1) * 0.55
    r = mix(r, 0.012, wire)
    g = mix(g, 0.01, wire)
    b = mix(b, 0.01, wire)
    const count = 6
    const which = floor(along * count)
    const mid = (which + 0.5) / count
    const bx = (along - mid) * span
    const by = y - (size.y * (0.86 - 0.7 * i) - (58 - 22 * i) * 4 * mid * (1 - mid)) + 7
    const d2 = bx * bx + by * by
    const core = clamp(1 - d2 / 30, 0, 1)
    const halo = clamp(1 - d2 / 1500, 0, 1)
    const flicker = 0.85 + 0.15 * sin(now * 1.3 + which * 2.7 + i)
    const glow = (core * 2.4 + halo * halo * halo * 0.8) * flicker * (1 + 0.8 * ripple)
    r += glow
    g += glow * 0.78
    b += glow * 0.42
  }

  // Film: the brightest lights roll off instead of clipping, and the corners fall away.
  r = r / (1 + 0.55 * r)
  g = g / (1 + 0.55 * g)
  b = b / (1 + 0.55 * b)
  const ax = x / size.x - 0.5
  const ay = y / size.y - 0.5
  const edge = clamp(1.08 - 0.75 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [lights] })

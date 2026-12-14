// Low Poly Live. A mountain lake at dusk built out of flat triangles, the way a low-poly model
// is: an indigo sky running down through magenta to orange, a big sun low on the left, four
// ranges of peaks one behind another with the sunward faces lit warm, and still water at the
// foot holding the sun's reflection. Light moves slowly across the faces like a breeze, the water
// glints, the sun breathes, and small stars twinkle high up. The faces near the pointer catch
// the light, and a press sends a ring of brightness out across the whole model.
// Two buffers and a picture. "spot" finds, once, which triangle each pixel lies in, and keeps
// that triangle's middle and a number of its own. "tone" colors each triangle, once, by what the
// scene holds at its middle, which is what makes every face flat. The picture lays the moving
// light over those.
import {
  abs, buffer, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// How big a triangle's square is, in window heights, and where the sun sits.
const CELL = 0.062
const SUN_X = -0.34
const SUN_Y = 0.63
const SUN = 0.125
const SHORE = 0.185
// Each range, far to near: how high its foot is, how tall its peaks are, and how close together
// (the last number only makes each range different).
const RANGES = table([
  [0.4, 0.34, 1.25, 11],
  [0.35, 0.26, 1.9, 23],
  [0.27, 0.2, 2.7, 37],
  [0.2, 0.12, 3.9, 51],
])
// Their colors, hazy mauve at the back down to near-black in front.
const SHADES = table([
  [0.56, 0.32, 0.52, 0],
  [0.35, 0.19, 0.45, 0],
  [0.19, 0.115, 0.33, 0],
  [0.075, 0.055, 0.17, 0],
])

const pace = () => 1 - 0.8 * still
// Where a corner of the mesh is pushed to, so no two triangles are alike.
const pushX = (i: number, j: number) => (hash(i + 0.5, j + 0.5) - 0.5) * 0.56
const pushY = (i: number, j: number) => (hash(i + 31.5, j + 17.5) - 0.5) * 0.56
// Which side of the line from a to b a point is on.
const side = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => (bx - ax) * (py - ay) - (by - ay) * (px - ax)
// A line of peaks, each a different height, and the crest of a whole range: big peaks with
// smaller ones on their shoulders.
const peaks = (x: number, row: number) => (1 - abs(2 * fract(x) - 1)) * (0.4 + 0.6 * hash(floor(x) + 0.5, row))
const crestAt = (x: number, foot: number, tall: number, close: number, row: number) =>
  foot + tall * (0.68 * peaks(x * close + row, row) + 0.32 * peaks(x * close * 2.3 + 7, row + 5))

const spot: Buffer = buffer({ scale: 1, once: true, float: 16, filter: 'nearest' }, (p): vec4 => {
  const wide = size.x / size.y
  const gx = (p.point.x / size.y - wide * 0.5) / CELL
  const gy = p.point.y / size.y / CELL
  const bi = floor(gx)
  const bj = floor(gy)
  let cx = gx
  let cy = gy
  let seed = 0.5
  // The pushed corners can carry a square over into its neighbors' ground, so look in all nine.
  for (let k = 0; k < 9; k++) {
    const i = bi + (k - 3 * floor(k / 3)) - 1
    const j = bj + floor(k / 3) - 1
    const ax = i + pushX(i, j)
    const ay = j + pushY(i, j)
    const bx = i + 1 + pushX(i + 1, j)
    const by = j + pushY(i + 1, j)
    const qx = i + pushX(i, j + 1)
    const qy = j + 1 + pushY(i, j + 1)
    const dx = i + 1 + pushX(i + 1, j + 1)
    const dy = j + 1 + pushY(i + 1, j + 1)
    // Each square is cut corner to corner, one way or the other.
    const flip = hash(i + 7.5, j + 3.5) > 0.5 ? 1 : 0
    const ex = mix(qx, dx, flip)
    const ey = mix(qy, dy, flip)
    const fx = mix(bx, ax, flip)
    const fy = mix(by, ay, flip)
    const in1 = side(gx, gy, ax, ay, bx, by) >= 0 && side(gx, gy, bx, by, ex, ey) >= 0 && side(gx, gy, ex, ey, ax, ay) >= 0
    const in2 = side(gx, gy, fx, fy, dx, dy) >= 0 && side(gx, gy, dx, dy, qx, qy) >= 0 && side(gx, gy, qx, qy, fx, fy) >= 0
    if (in1) {
      cx = (ax + bx + ex) / 3
      cy = (ay + by + ey) / 3
      seed = hash(i + 0.5, j + 60.5)
    }
    if (in2) {
      cx = (fx + dx + qx) / 3
      cy = (fy + dy + qy) / 3
      seed = hash(i + 80.5, j + 0.5)
    }
  }
  return vec4(cx * CELL, cy * CELL, seed, 1)
})

// The fourth lane says what the face is: 0 sky, a quarter sun, a half mountain, three quarters water.
const tone: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const at = spot.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  const x = at.x
  const y = at.y
  const s = at.z
  // The sky: orange at the horizon, magenta above it, indigo at the top, warmer round the sun.
  const up = clamp((y - 0.46) / 0.54, 0, 1)
  const low = clamp(up / 0.42, 0, 1)
  const high = clamp((up - 0.42) / 0.58, 0, 1)
  const sx = x - SUN_X
  const sy = y - SUN_Y
  const far = sqrt(sx * sx + sy * sy)
  const warm = clamp(1 - far / 0.6, 0, 1)
  const facet = 0.9 + 0.2 * s
  let r = mix(mix(0.98, 0.6, low), 0.09, high) * facet + warm * warm * 0.22
  let g = mix(mix(0.5, 0.2, low), 0.065, high) * facet + warm * warm * 0.13
  let b = mix(mix(0.27, 0.42, low), 0.25, high) * facet + warm * warm * 0.02
  let kind = 0
  if (far < SUN) {
    r = 1
    g = 0.62 + 0.1 * s
    b = 0.36 + 0.12 * s
    kind = 0.25
  }
  for (let k = 0; k < 4; k++) {
    const range = RANGES.at(k)
    const shade = SHADES.at(k)
    const top = crestAt(x, range.x, range.y, range.z, range.w)
    const next = crestAt(x + 0.012, range.x, range.y, range.z, range.w)
    if (y < top) {
      // A slope that faces the sun is lit, warmest near the crest; one that faces away is in
      // shadow.
      const lit = (next - top) * (x - SUN_X) > 0 ? 1 : 0
      const crest = clamp(1 - (top - y) / 0.11, 0, 1)
      const haze = (3 - k) * 0.06
      const body = (0.7 + 0.42 * lit) * (0.9 + 0.2 * s)
      r = shade.x * body + haze * 0.9 + crest * lit * 0.4 * (1 - k * 0.22)
      g = shade.y * body + haze * 0.45 + crest * lit * 0.17 * (1 - k * 0.22)
      b = shade.z * body + haze * 0.4 + crest * lit * 0.05
      kind = 0.5
    }
  }
  if (y < SHORE) {
    // The lake: dark, a little of the sky in it, and the sun's road straight down from the sun.
    const road = clamp(1 - abs(sx) / (0.06 + (SHORE - y) * 0.8), 0, 1)
    const shore = clamp(y / SHORE, 0, 1)
    r = 0.06 + 0.3 * shore * shore + 0.1 * s + road * (0.5 + 0.4 * s)
    g = 0.05 + 0.09 * shore * shore + 0.05 * s + road * (0.24 + 0.2 * s)
    b = 0.17 + 0.16 * shore + 0.1 * s + road * 0.06
    kind = 0.75
  }
  return vec4(r, g, b, kind)
})

const model = picture((p): vec4 => {
  const wide = size.x / size.y
  const uv = vec2(p.point.x / size.x, p.point.y / size.y)
  // The color is read at four places round the pixel, which smooths the edge between two faces.
  const hx = 0.36 / size.x
  const hy = 0.36 / size.y
  const mid = tone.sample(uv)
  const c1 = tone.sample(vec2(uv.x - hx, uv.y - hy))
  const c2 = tone.sample(vec2(uv.x + hx, uv.y - hy))
  const c3 = tone.sample(vec2(uv.x - hx, uv.y + hy))
  const c4 = tone.sample(vec2(uv.x + hx, uv.y + hy))
  const face = vec4((c1.x + c2.x + c3.x + c4.x) * 0.25, (c1.y + c2.y + c3.y + c4.y) * 0.25, (c1.z + c2.z + c3.z + c4.z) * 0.25, mid.w)
  const at = spot.sample(uv)
  const now = time * pace()
  const water = face.w > 0.6 ? 1 : 0
  const sun = face.w > 0.2 && face.w < 0.3 ? 1 : 0
  const sky = face.w < 0.1 ? 1 : 0

  // Light crossing the faces, quicker on the water, and the sun breathing.
  let gain = 1 + 0.07 * sin(at.x * 5 + at.y * 3 - now * 0.5 + at.z * 6.28)
  gain += water * 0.24 * sin(now * 1.5 + at.z * 40)
  gain += sun * 0.05 * sin(now * 0.6)

  // The faces near a pointer catch the light, and a press sends a ring out across them.
  let lift = 0
  for (const finger of pointers) {
    const dx = at.x - (finger.at.x / size.y - wide * 0.5)
    const dy = at.y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy)
    const live = clamp(1 - finger.gone * 2.5, 0, 1)
    const near = clamp(1 - far / 0.24, 0, 1)
    lift = max(lift, near * near * live * (0.25 + 0.5 * at.z))
    lift = max(lift, finger.down * clamp(1 - abs(far - finger.age * 0.9) / 0.07, 0, 1) * clamp(1.5 - finger.age, 0, 1) * 0.6)
  }

  // Dusk leaning a little warmer, then a little cooler, over a couple of minutes.
  const lean = sin(now * 0.05)
  let r = face.x * gain * (1 + 0.05 * lean) + lift * 0.5
  let g = face.y * gain + lift * 0.34
  let b = face.z * gain * (1 - 0.05 * lean) + lift * 0.22

  // Stars, high up.
  const tx = floor(p.point.x / 34)
  const ty = floor(p.point.y / 34)
  const seed = hash(tx + 0.5, ty + 0.5)
  const ox = abs(p.point.x / 34 - tx - 0.5)
  const oy = abs(p.point.y / 34 - ty - 0.5)
  const wink = 0.5 + 0.5 * sin(now * (0.7 + seed * 2) + seed * 40)
  const star = (seed > 0.82 ? 1 : 0) * clamp(1 - (ox + oy) / (0.05 + 0.06 * fract(seed * 9)), 0, 1) * wink * sky * clamp((p.point.y / size.y - 0.66) * 5, 0, 1)
  r += star * 0.9
  g += star * 0.85
  b += star

  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const edge = clamp(1.06 - 0.5 * (ex * ex + ey * ey), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [spot, tone, model] })

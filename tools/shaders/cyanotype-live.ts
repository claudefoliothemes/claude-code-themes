// Cyanotype Live. A botanist's sun print: ferns, leafy sprigs, lacy flower heads and a few open
// daisies laid on paper brushed with blue, so that everything they covered stayed white. The
// sharp plants in front lie flat on the paper and the pale ones behind were lifted off it, the
// brush strokes show in the blue, and the paper is bare where the brush stopped short of the
// edge. The plants sway as if the print still had a breeze in it, and seeds float up past them.
// The stems lean away from the pointer, and a press sends a ripple through the print as though
// it were back in its rinsing bath.
// One buffer and a picture. "plate" is the print with everything upright, worked out once and
// kept, the front plants in one lane, the back ones in another, and the brushwork in a third.
// The picture reads it through a gentle bend, so the plants move and nothing is drawn again.
import {
  abs, atan, buffer, clamp, cos, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const ease = (t: number) => t * t * (3 - 2 * t)
const cloud = (x: number, y: number) => {
  const i = floor(x)
  const j = floor(y)
  const u = ease(x - i)
  return mix(mix(hash(i + 0.5, j + 0.5), hash(i + 1.5, j + 0.5), u), mix(hash(i + 0.5, j + 1.5), hash(i + 1.5, j + 1.5), u), ease(y - j))
}

// Fronds and sprigs. Where each springs from (across as a share of the window, up in hundredths
// of its height), which way it leans (hundredths of a radian) and how long it is (hundredths).
const ROOTS = table([
  [8, -4, 12, 78],
  [17, -6, 34, 62],
  [1, 18, 70, 46],
  [97, -5, -22, 84],
  [88, -6, -48, 58],
  [100, 34, -86, 44],
  [66, -5, 8, 50],
  [30, -5, -14, 46],
  [52, -6, 22, 38],
  [40, -5, 10, 70],
  [76, -6, -10, 74],
  [24, -5, 4, 88],
])
// The same ones: how far each bends by its tip, how wide it is, how many leaves a side, how plump
// they are (all hundredths but the count). The last three stand at the back.
const LEAVES = table([
  [22, 17, 30, 80],
  [34, 14, 26, 80],
  [-18, 11, 22, 80],
  [-26, 18, 32, 80],
  [-30, 13, 24, 80],
  [20, 10, 20, 80],
  [10, 7, 11, 68],
  [-12, 6, 10, 72],
  [8, 5, 10, 70],
  [-16, 13, 24, 80],
  [18, 12, 14, 70],
  [-14, 14, 28, 80],
])
// The lacy heads: where (share across, hundredths up), how big, and how the stem bends below it.
const HEADS = table([
  [79, 62, 12, 10],
  [71, 44, 8, -12],
  [86, 40, 7, 14],
  [23, 56, 10, -10],
  [33, 36, 7, 10],
  [58, 34, 7, 12],
])
// The daisies, the same way, with the last lane how many petals.
const DAISIES = table([
  [92, 60, 7, 13],
  [14, 34, 6, 12],
  [47, 24, 5, 11],
])

const pace = () => 1 - 0.8 * still

const plate: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const fine = 1 / size.y
  let front = 0
  let back = 0

  for (let k = 0; k < 12; k++) {
    const root = ROOTS.at(k)
    const leaf = LEAVES.at(k)
    const dx = x - root.x * 0.01 * wide
    const dy = y - root.y * 0.01
    const ca = cos(root.z * 0.01)
    const sa = sin(root.z * 0.01)
    const long = root.w * 0.01
    const s = dx * sa + dy * ca
    const t = s / long
    const side = dx * ca - dy * sa - leaf.x * 0.01 * long * t * t
    const m = abs(side)
    const soft = k > 8.5 ? 0.0045 : fine
    if (t > -0.02 && t < 0.97 && m < 0.2) {
      const stem = clamp((0.0021 * (1.15 - t) + 0.0004 - m) / soft + 0.5, 0, 1)
      // The leaf this is nearest: they stand forward of the stem, so look back down along one.
      const step = long / leaf.z
      const start = s - m * 0.52 + (side > 0 ? step * 0.5 : 0)
      const n = floor(start / step + 0.5)
      const ti = n / leaf.z
      const reach = leaf.y * 0.01 * clamp(ti * 5 + 0.25, 0, 1) * sqrt(max(1 - ti, 0)) * (1 - 0.35 * ti)
      const out = m / 0.887
      const q = out / max(reach, 0.0001)
      const ferny = leaf.z > 18 ? 1 : 0
      // A fern's leaves are notched along both edges; a sprig's are smooth ovals on short stalks.
      const notch = 0.66 + 0.34 * abs(sin(out / step * 7.5))
      const fern = 0.5 * step * sqrt(max(1 - q, 0)) * notch
      const oval = 0.36 * step * sqrt(max(1 - (2 * q - 1.06) * (2 * q - 1.06), 0)) * leaf.w * 0.0125
      const half = ferny > 0.5 ? fern : max(oval, q < 0.2 ? 0.0009 : 0)
      const across = abs(start - n * step) * 0.887
      const blade = q < 1 && ti > 0.04 && ti < 1 ? clamp((half - across) / soft + 0.5, 0, 1) : 0
      // The rib down each leaf let a little more light through.
      const rib = 1 - 0.3 * clamp(1 - across / 0.0013, 0, 1)
      const ink = max(stem, blade * rib * (0.84 + 0.16 * hash(n + 0.5, k + (side > 0 ? 50.5 : 0.5))))
      // Where two lie over each other less light got through, so the print is whiter there.
      if (k < 8.5) front = 1 - (1 - front) * (1 - ink * 0.74)
      else back = max(back, ink)
    }
  }

  for (let k = 0; k < 6; k++) {
    const head = HEADS.at(k)
    const big = head.z * 0.01
    const dx = x - head.x * 0.01 * wide
    const dy = y - head.y * 0.01
    const low = max(-dy, 0)
    const stalk = dy < 0 ? clamp((0.0017 + low * 0.0016 - abs(dx - head.w * 0.01 * low * low * 2)) / fine + 0.5, 0, 1) : 0
    let ink = stalk
    const r = sqrt(dx * dx + dy * dy)
    if (r < big * 1.3 && dy > -big * 0.3) {
      // Fifteen fine rays, each ending in a small round spray of florets.
      const gap = 0.2
      const lean = atan(dx, dy)
      const n = clamp(floor(lean / gap + 0.5), -7, 7)
      const tip = big * (0.97 - 0.0046 * n * n + 0.06 * hash(n + 9.5, k + 0.5))
      const ray = r < tip ? clamp((0.0009 - abs(lean - n * gap) * r) / fine + 0.5, 0, 1) : 0
      ink = max(ink, ray * 0.9)
      for (let j = -1; j < 2; j++) {
        const c = clamp(n + j, -7, 7)
        const end = big * (0.97 - 0.0046 * c * c + 0.06 * hash(c + 9.5, k + 0.5))
        const fx = dx - sin(c * gap) * end
        const fy = dy - cos(c * gap) * end
        const fr = sqrt(fx * fx + fy * fy)
        const spray = big * 0.125
        const turn = atan(fy, fx)
        // Two rings of dots and one in the middle.
        const ring = fr > spray * 0.72 ? spray : spray * 0.5
        const many = fr > spray * 0.72 ? 10 : 6
        const slot = (fract(turn / 6.2832 * many + c * 0.37) - 0.5) / many * 6.2832 * ring
        const off = sqrt(slot * slot + (fr - ring) * (fr - ring))
        const dot = clamp((big * 0.026 - min(off, fr)) / fine + 0.5, 0, 1)
        ink = max(ink, dot)
      }
    }
    front = max(front, ink * 0.96)
  }

  for (let k = 0; k < 3; k++) {
    const daisy = DAISIES.at(k)
    const big = daisy.z * 0.01
    const dx = x - daisy.x * 0.01 * wide
    const dy = y - daisy.y * 0.01
    const low = max(-dy, 0)
    const stalk = dy < 0 ? clamp((0.0021 - abs(dx - sin(low * 5 + k) * 0.03 * low * 2)) / fine + 0.5, 0, 1) : 0
    const r = sqrt(dx * dx + dy * dy)
    const turn = fract(atan(dy, dx) / 6.2832 * daisy.w + 0.5) - 0.5
    const long = big * (0.9 + 0.1 * hash(floor(atan(dy, dx) / 6.2832 * daisy.w + 0.5) + 20.5, k + 0.5))
    // Petals: narrow at the middle, broad and blunt at the end.
    const q = r / long
    const half = (0.1 + 0.36 * q) * sqrt(max(1 - q * q * q * q, 0))
    const petal = q > 0.2 && q < 1 ? clamp((half - abs(turn)) * r * 6.2832 / daisy.w / fine + 0.5, 0, 1) : 0
    const vein = 1 - 0.28 * clamp(1 - abs(abs(turn) - 0.13) * r * 6.2832 / daisy.w / 0.0012, 0, 1)
    const eye = clamp((big * 0.2 - r) / fine + 0.5, 0, 1) * (0.45 + 0.4 * hash(floor(dx * 420) + 0.5, floor(dy * 420) + 0.5))
    front = max(max(front * (r < big ? 1 - petal : 1), stalk * 0.95), max(petal * vein * 0.95, eye))
  }

  // The blue, brushed on from side to side: long streaks, a few dry ones, and clouding where it
  // pooled. The fourth lane is how far the brush reached.
  const streak = cloud(x * 2.2, y * 70) * 0.6 + cloud(x * 6 + 9, y * 190) * 0.4
  const pool = cloud(x * 3.1 + 4, y * 3.4) * 0.6 + cloud(x * 8, y * 8 + 5) * 0.4
  const ragged = 0.018 + 0.03 * cloud(x * 5, y * 62 + 3) + 0.012 * cloud(x * 40, y * 40)
  const edge = min(min(x, wide - x), min(y, 1 - y) * 1.15)
  const brushed = clamp((edge - ragged) / 0.009, 0, 1)
  return vec4(front, back, streak * 0.55 + pool * 0.45, brushed)
})

const print = picture((p): vec4 => {
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const now = time * pace()

  // Leaning away from a pointer, and the rings of a press.
  let leanX = 0
  let ringX = 0
  let ringY = 0
  let glow = 0
  for (const finger of pointers) {
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far2 = dx * dx + dy * dy
    const far = sqrt(far2) + 0.0001
    const near = clamp(1 - finger.gone * 2, 0, 1) / (1 + far2 * 40)
    leanX += clamp(dx * 9, -1, 1) * near * 0.022
    glow = max(glow, near)
    const since = far - finger.age * 0.6
    const wave = finger.down * clamp(1 - abs(since) / 0.16, 0, 1) * clamp(1.8 - finger.age, 0, 1) * sin(since * 70)
    ringX += dx / far * wave * 0.006
    ringY += dy / far * wave * 0.006
    glow += wave * 0.16
  }

  // The breeze. Nothing moves at the foot, and the tops move most.
  const high = clamp(y, 0, 1)
  const breeze = sin(now * 0.62 + x * 2.1 + y)
  const sway = high * high * 0.018 * breeze + leanX * clamp(high * 3, 0, 1)
  const u = p.point.x / size.x
  const k = size.y / size.x
  const front = plate.sample(vec2(u - (sway + ringX) * k, y - ringY))
  const back = front.y
  const paper = plate.sample(vec2(u, y))

  // Blue, deeper where more of the wash lay, and slowly clouding as if light still moved on it.
  const wash = clamp(paper.z * 1.25 - 0.12 + 0.07 * sin(x * 1.6 + y * 1.3 - now * 0.12), 0, 1)
  let r = mix(0.012, 0.05, wash) + glow * 0.035
  let g = mix(0.07, 0.185, wash) + glow * 0.1
  let b = mix(0.2, 0.37, wash) + glow * 0.14

  // The plants at the back, half exposed, then the ones that lay flat.
  const pale = back * 0.26
  r = mix(r, 0.36, pale)
  g = mix(g, 0.62, pale)
  b = mix(b, 0.78, pale)
  const white = front.x * (0.83 + 0.12 * glow + 0.1 * (wash - 0.5))
  r = mix(r, 0.76, white)
  g = mix(g, 0.88, white)
  b = mix(b, 0.93, white)

  // Seeds on the air, each a dot with a few fine hairs over it.
  for (let n = 0; n < 2; n++) {
    const grid = 0.3 - n * 0.09
    const sx = x / grid + 0.22 * sin(now * 0.24 + y * 3 + n * 3) - now * 0.018
    const lane = floor(sx)
    const sy = y / grid - now * (0.07 + 0.05 * hash(lane + 0.5, n + 0.5)) + hash(lane + 0.5, n + 5.5) * 7
    const seed = hash(lane + 0.5, floor(sy) + n * 23 + 0.5)
    const fx = (sx - lane - 0.3 - 0.4 * seed) * grid
    const fy = (fract(sy) - 0.5) * grid
    const far = sqrt(fx * fx + fy * fy)
    // Five hairs: one straight up, two either side of it.
    const ax = abs(fx)
    const hair = min(ax, min(abs(ax - fy * 0.5) * 0.9, abs(ax - fy * 1.3) * 0.61))
    const tuft = fy > 0 && far < 0.013 ? clamp(1 - hair * size.y / 1.1, 0, 1) : 0
    const grain = clamp((0.0022 - sqrt(fx * fx + (fy + 0.001) * (fy + 0.001))) * size.y + 0.5, 0, 1)
    const on = (seed > 0.45 ? 1 : 0) * max(tuft * 0.6, grain) * (0.8 - 0.25 * n)
    r = mix(r, 0.76, on)
    g = mix(g, 0.88, on)
    b = mix(b, 0.93, on)
  }

  // Bare paper where the brush never reached.
  const bare = 1 - paper.w
  const fiber = 0.9 + 0.1 * hash(p.point.x + 0.5, p.point.y + 0.5)
  r = mix(r, 0.62 * fiber, bare)
  g = mix(g, 0.61 * fiber, bare)
  b = mix(b, 0.56 * fiber, bare)
  return vec4(r, g, b, 1)
})

export default shader({ fps: 30, passes: [plate, print] })

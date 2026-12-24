// Wood Inlay Live. A mountain river at sundown, made the slow way: a few hundred pieces of wood, each
// cut from a plank with the right color and grain, rounded at its edges, and fitted to the next.
// The sun is pale maple in a ring of padauk, with cherry and walnut fanning out from it for the sky.
// The peaks are walnut and ash with holly for snow, the pines and the river are stained, and a bear
// and a cub, in walnut, walk the bank beside the chat. The light moves round as a day
// does, so the grain and the rounded edges catch it differently from hour to hour, and the river
// glints as it runs. A pointer is a lamp held close to the wood, and a press sends a ring of polish
// out across it.
// Every piece is cut once, with its height; the picture lights it.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

const TAU = 6.28318
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x: number, y: number) => {
  const i = floor(x)
  const j = floor(y)
  const u = x - i
  const v = y - j
  const s = u * u * (3 - 2 * u)
  const t = v * v * (3 - 2 * v)
  return mix(mix(hash(i, j), hash(i + 1, j), s), mix(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}
const oval = (x: number, y: number, w: number, h: number) => (sqrt((x * x) / (w * w) + (y * y) / (h * h)) - 1) * min(w, h)
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = abs(x) - w + r
  const qy = abs(y) - h + r
  const ox = max(qx, 0)
  const oy = max(qy, 0)
  return min(max(qx, qy), 0) + sqrt(ox * ox + oy * oy) - r
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
const SUN_AT = -0.53
const SUN_UP = 0.785
// Peaks: across, up, how steep, and how near.
const PEAKS = table([[-0.36, 0.63, 1.1, 0], [0.62, 0.66, 1.0, 0], [0.02, 0.665, 1.25, 0], [-0.62, 0.545, 0.95, 1], [0.27, 0.745, 1.15, 1], [-0.15, 0.56, 1.0, 1]])
// Pines: across, up (the foot), and size.
const PINES = table([[-0.35, 0.33, 0.062], [-0.42, 0.3, 0.09], [-0.675, 0.3, 0.1], [-0.6, 0.255, 0.128], [-0.49, 0.225, 0.112], [0.39, 0.36, 0.06], [0.7, 0.34, 0.085], [0.32, 0.37, 0.042]])
const riverAt = (y: number) => 0.0 + 0.115 * sin(y * 11.5 + 1.1) * (0.55 - y) + 0.1 * (0.45 - y)
const riverWide = (y: number) => 0.012 + 0.31 * (0.44 - y) * (0.44 - y) * 2.4 + 0.05 * (0.44 - y)

// xyz: color. w: height.
const cut = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  // The piece on top here: its color, the way its grain runs (as a cosine and a sine), which plank
  // it is from, how proud it stands, how far inside it this is, and how near the edge of any piece
  // laid over it.
  let r = 0
  let g = 0
  let b = 0
  let c = 1
  let s = 0
  let seed = 0
  let high = 0
  let deep = 0
  let near = 1
  const piece = (d: number, cr: number, cg: number, cb: number, cosine: number, sine: number, plank: number, proud: number) => {
    if (d < 0) {
      r = cr
      g = cg
      b = cb
      c = cosine
      s = sine
      seed = plank
      high = proud
      deep = d
      near = 1
    } else {
      near = min(near, d)
    }
  }

  // The sky: wedges that fan out from the sun, cut across in rings, paler near it.
  const sx = x - SUN_AT
  const sy = y - SUN_UP
  const sd = sqrt(sx * sx + sy * sy)
  const angle = atan(sy, sx)
  const wedge = floor((angle / TAU + 0.5) * 30)
  const band = floor(sqrt(max(sd - 0.075, 0)) * 5.2 + 0.4 * hash(wedge, 9))
  const mid = ((wedge + 0.5) / 30 - 0.5) * TAU
  const offAngle = (0.5 - abs(fract((angle / TAU + 0.5) * 30) - 0.5)) * (TAU / 30) * sd
  const edge = (band - 0.4 * hash(wedge, 9)) / 5.2
  const edge2 = (band + 1 - 0.4 * hash(wedge, 9)) / 5.2
  const offBand = min(band > 0 ? sd - 0.075 - edge * edge : 9, 0.075 + edge2 * edge2 - sd)
  const own = hash(wedge + 3, band + 11)
  const warm = exp(-sd / 0.42)
  piece(-min(offAngle, offBand), mix(0.17, 0.62, warm) * (0.82 + 0.4 * own), mix(0.095, 0.27, warm) * (0.82 + 0.4 * own), mix(0.07, 0.105, warm) * (0.82 + 0.4 * own), cos(mid), sin(mid), wedge + band * 31, 0.05 + 0.06 * own)
  piece(sd - 0.1, 0.62, 0.17, 0.07, 1, 0, 4, 0.32)
  piece(sd - 0.08, 0.92, 0.7, 0.4, 0.94, 0.34, 7, 0.45)

  // The peaks: a light face, a dark face, a zigzag between them, and holly snow at the top.
  for (const i of range(6)) {
    const k = PEAKS.at(i)
    const dx = x - k.x
    const slope = abs(dx) * k.z
    const crag = 0.012 * (abs(fract(dx * 9 + i * 0.3) - 0.5) - 0.25) + 0.006 * (abs(fract(dx * 23) - 0.5) - 0.25)
    const d = (y - k.y + slope + crag * 3) / sqrt(1 + k.z * k.z)
    const ridge = dx + 0.022 * (abs(fract(y * 13 + i * 0.37) - 0.5) - 0.25) * 4 * (k.y - y) * 5
    const isNear = k.w > 0.5 ? 1 : 0
    piece(max(d, ridge), mix(0.3, 0.42, isNear), mix(0.21, 0.27, isNear), mix(0.17, 0.17, isNear), 0.66, 0.75, i * 5 + 40, 0.2 + 0.14 * isNear)
    // The light face is in two pieces, split by a line down it.
    const split = dx - 0.33 * (k.y - y) - 0.012 * (abs(fract(y * 17) - 0.5) - 0.25) * 4
    piece(max(max(d, -ridge), split), mix(0.16, 0.19, isNear), mix(0.105, 0.115, isNear), mix(0.09, 0.08, isNear), 0.6, -0.8, i * 5 + 41, 0.2 + 0.14 * isNear)
    piece(max(max(d, -ridge), -split), mix(0.21, 0.27, isNear), mix(0.14, 0.16, isNear), mix(0.115, 0.1, isNear), 0.75, -0.66, i * 5 + 42, 0.2 + 0.14 * isNear)
    const snow = k.y - 0.078 - 0.024 * (abs(fract(dx * 17 + 0.2) - 0.5) - 0.25) * 4 - y
    piece(max(max(d, ridge), snow), 0.82, 0.74, 0.58, 0.8, 0.6, i * 5 + 43, 0.3 + 0.14 * isNear)
    piece(max(max(d, -ridge), snow - 0.012), 0.58, 0.5, 0.4, 0.8, -0.6, i * 5 + 44, 0.3 + 0.14 * isNear)
  }

  // Foothills in olive and stained oak, each split where the grain turns.
  for (const k of range(3)) {
    const line = 0.425 - 0.055 * k + 0.03 * sin(x * (5 + k) + k * 2.2) + 0.014 * sin(x * 11 + k * 4)
    const n = floor((x + 0.1 * k + 0.16 * (y - 0.3)) / 0.235)
    const f = fract((x + 0.1 * k + 0.16 * (y - 0.3)) / 0.235)
    const side = min(f, 1 - f) * 0.235
    const tint = hash(n + 9, k * 3 + 1)
    piece(max(y - line, -side), 0.24 - 0.04 * k + 0.07 * tint, 0.215 - 0.025 * k + 0.05 * tint, 0.1 - 0.01 * k, 0.97, 0.22 * (tint > 0.5 ? 1 : -1), n * 3 + k * 17 + 90, 0.4 + 0.07 * k)
  }

  // The river, in long strips that follow the current, blue stain and pale ash by turns.
  const flow = x - riverAt(y)
  const half = riverWide(y)
  if (y < 0.44) {
    const lane = (flow / half) * 4.5 + 0.35 * sin(y * 30)
    const n = floor(lane)
    const f = lane - n
    const width = half / 4.5
    // Each strip is cut to a length.
    const long = y * 7 + hash(n + 20, 4) * 5
    const m = floor(long)
    const ends = min(fract(long), 1 - fract(long)) / 7
    const kind = hash(n + 30, m + 5)
    const slant = 0.9 * cos(y * 11.5 + 1.1)
    const norm = 1 / sqrt(1 + slant * slant)
    piece(max(abs(flow) - half, -min(min(f, 1 - f) * width, ends)), kind > 0.72 ? 0.62 : 0.1 + 0.07 * kind, kind > 0.72 ? 0.66 : 0.25 + 0.12 * kind, kind > 0.72 ? 0.62 : 0.4 + 0.16 * kind, slant * norm * 0.6, 0.92, n * 7 + m * 13 + 130, 0.5)
  }

  // The near banks, in walnut, and stones along the water.
  const left = y - 0.215 - 0.14 * smoothstep(-0.12, -0.6, x) - 0.012 * sin(x * 19)
  const right = y - 0.2 - 0.1 * smoothstep(0.2, 0.55, x) - 0.012 * sin(x * 17 + 1)
  const isLeft = flow < 0
  const bank = max(isLeft ? left : right, half - abs(flow))
  const bn = floor((x + (isLeft ? 0.5 : -0.4) * y) / 0.19)
  const bf = fract((x + (isLeft ? 0.5 : -0.4) * y) / 0.19)
  const bt = hash(bn + 60, isLeft ? 2 : 6)
  piece(max(bank, -min(bf, 1 - bf) * 0.17), 0.2 + 0.1 * bt, 0.125 + 0.05 * bt, 0.062 + 0.02 * bt, 0.96, isLeft ? -0.28 : 0.28, bn * 3 + (isLeft ? 170 : 210), 0.68)
  for (const k of range(9)) {
    const up = 0.035 + 0.042 * k
    const way = k % 2 === 0 ? -1 : 1
    const ox = x - riverAt(up) - way * (riverWide(up) + 0.004) 
    const oy = y - up
    const big = 0.021 + 0.013 * hash(k + 3, 8)
    piece(oval(ox, oy, big * 1.45, big * 0.82), 0.36 + 0.16 * hash(k, 5), 0.27 + 0.1 * hash(k, 5), 0.2 + 0.05 * hash(k, 5), 0.9, 0.43, k + 230, 0.82)
  }

  // Pines: a trunk, and boughs in tiers, each cut in two so the grain runs down and out.
  for (const i of range(8)) {
    const t = PINES.at(i)
    const tx = x - t.x
    const ty = y - t.y
    if (abs(tx) < t.z * 0.9 && ty > -0.03 && ty < t.z * 3) {
      piece(max(abs(tx) - t.z * 0.085, abs(ty - t.z * 0.2) - t.z * 0.36), 0.25, 0.13, 0.07, 0.05, 1, i + 260, 0.86)
      for (const k of range(4)) {
        const up = ty - t.z * (0.36 + 0.5 * k)
        const d = max(abs(tx) * 0.82 + up * 0.57 - t.z * (0.5 - 0.085 * k), 0.24 * abs(tx) - up)
        const tone = 0.85 + 0.12 * k
        piece(max(d, tx), 0.115 * tone, 0.2 * tone, 0.105 * tone, 0.6, 0.8, i * 9 + k + 270, 0.9 + 0.06 * k)
        piece(max(d, -tx), 0.075 * tone, 0.145 * tone, 0.085 * tone, 0.6, -0.8, i * 9 + k + 274, 0.9 + 0.06 * k)
      }
    }
  }

  // The bears: the big one, and the cub in front. Each is a dozen pieces, laid from the far side to the near.
  for (const k of [0, 1]) {
    const big = k === 0 ? 0.218 : 0.112
    const bx = (x - (k === 0 ? 0.532 : 0.428)) / big
    const by = (y - (k === 0 ? 0.318 : 0.186)) / big
    if (abs(bx) < 0.85 && abs(by) < 0.62) {
      const cr = k === 0 ? 0.2 : 0.3
      const cg = k === 0 ? 0.118 : 0.175
      const cb = k === 0 ? 0.08 : 0.105
      const from = 400 + k * 40
      piece(box(bx + 0.09, by + 0.27, 0.068, 0.2, 0.05) * big, cr * 0.7, cg * 0.7, cb * 0.7, 0.1, 1, from, 1.0)
      piece(box(bx - 0.17, by + 0.27, 0.075, 0.2, 0.05) * big, cr * 0.7, cg * 0.7, cb * 0.7, 0.1, 1, from + 1, 1.0)
      piece(oval(bx + 0.45, by - 0.29, 0.052, 0.055) * big, cr * 0.8, cg * 0.8, cb * 0.8, 0.3, 0.95, from + 2, 1.05)
      piece(oval(bx - 0.02, by - 0.045, 0.4, 0.225) * big, cr, cg, cb, 0.98, -0.18, from + 3, 1.12)
      piece(oval(bx - 0.29, by - 0.015, 0.25, 0.265) * big, cr * 1.18, cg * 1.18, cb * 1.18, 0.62, -0.78, from + 4, 1.2)
      piece(box(bx - 0.36, by + 0.275, 0.088, 0.205, 0.06) * big, cr * 1.1, cg * 1.1, cb * 1.1, 0.14, 0.99, from + 5, 1.24)
      piece(oval(bx + 0.23, by - 0.075, 0.215, 0.255) * big, cr * 1.24, cg * 1.24, cb * 1.24, 0.5, 0.86, from + 6, 1.26)
      piece(box(bx + 0.265, by + 0.275, 0.08, 0.205, 0.055) * big, cr * 1.15, cg * 1.15, cb * 1.15, 0.12, 0.99, from + 7, 1.3)
      piece(oval(bx + 0.555, by - 0.262, 0.05, 0.055) * big, cr * 1.3, cg * 1.3, cb * 1.3, 0.3, 0.95, from + 8, 1.36)
      piece(oval(bx + 0.5, by - 0.145, 0.158, 0.138) * big, cr * 1.32, cg * 1.32, cb * 1.32, 0.88, 0.47, from + 9, 1.4)
      piece(oval(bx + 0.638, by - 0.098, 0.09, 0.066) * big, cr * 2.4, cg * 2.3, cb * 2.1, 0.97, 0.22, from + 10, 1.5)
      piece(oval(bx + 0.708, by - 0.118, 0.027, 0.023) * big, 0.035, 0.026, 0.024, 1, 0, from + 11, 1.66)
      piece(oval(bx + 0.545, by - 0.182, 0.0155, 0.0165) * big, 0.02, 0.015, 0.015, 1, 0, from + 12, 1.6)
    }
  }

  // The grain, worked out once for the piece on top: slow rings drawn long, with fine pores along
  // them. A dark line shows where the saw went, and the edge is rounded over with sandpaper.
  const along = x * c + y * s + seed * 3.1
  const across = y * c - x * s + seed * 1.7
  const wave = noise(along * 2.6, across * 9 + seed)
  const ring = 0.5 + 0.5 * sin((across * 62 + wave * 7.5) * 2)
  const pore = noise(along * 26, across * 620)
  const tone = 0.7 + 0.36 * ring + 0.2 * (pore - 0.5) + 0.22 * (hash(seed * 17.3, 3) - 0.5)
  const seam = 0.16 + 0.84 * smoothstep(-0.0003, -0.0022, deep) * smoothstep(0, 0.0016, near)
  return vec4(r * tone * seam, g * tone * seam, b * tone * seam, high + 0.3 * smoothstep(0, 0.0125, -deep) + 0.018 * (pore - 0.5))
})

// x and y: which way a pointer's lamp lies, times its strength. z: its strength. w: the ring of a press.
const lamp = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let lx = 0
  let ly = 0
  let power = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.05)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
    const off = far - finger.age * 0.6
    ring = max(ring, finger.down * exp(-finger.age * 0.9) * exp(-(off * off) / 0.006))
  }
  return vec4(lx, ly, power, ring)
})

const board = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const here = cut.sample(vec2(u, v))
  const slopeX = cut.sample(vec2(u + 1.2 / size.x, v)).w - cut.sample(vec2(u - 1.2 / size.x, v)).w
  const slopeY = cut.sample(vec2(u, v + 1.2 / size.y)).w - cut.sample(vec2(u, v - 1.2 / size.y)).w
  const tall = cut.sample(vec2(u - 0.005, v + 0.0095)).w
  const shade = 1 - 0.5 * smoothstep(0.1, 0.5, tall - here.w)
  const work = lamp.sample(vec2(u, v))
  // The light goes slowly from one side to the other and back.
  const way = 0.62 * sin(time * 0.09)
  const key = clamp(0.62 + 1.75 * (slopeX * (0.35 - way) - slopeY * 0.8), 0.04, 2.6) * shade
  const rake = clamp(work.z * 0.75 - 2.5 * (slopeX * work.x + slopeY * work.y), 0, 3)
  // Oil on the wood: a broad glow from the sun's side, and a gloss on the rounded edges.
  const sx = x - SUN_AT
  const sy = v - SUN_UP
  const sun = exp(-sqrt(sx * sx + sy * sy) / 0.5)
  const gloss = max(key - 1.35, 0)
  const lit = key * (1.75 + 0.9 * sun) + rake * 1.7 + work.w * 1.5
  let r = here.x * lit + gloss * 0.14 + work.w * 0.03
  let g = here.y * lit * 0.98 + gloss * 0.115 + work.w * 0.025
  let b = here.z * lit * 0.95 + gloss * 0.085 + work.w * 0.018

  // The river glints where it runs.
  const water = smoothstep(0.02, 0.1, here.z - here.x) + (abs(x - riverAt(v)) < riverWide(v) && v < 0.43 && here.w < 0.83 && here.w > 0.45 ? 0.35 : 0)
  if (water > 0) {
    const run = noise((x - riverAt(v)) * 60 / (0.4 + riverWide(v) * 5), v * 46 + time * 0.85)
    const glint = smoothstep(0.62, 0.86, run) * min(water, 1)
    r = r + glint * 0.26
    g = g + glint * 0.24
    b = b + glint * 0.19
  }

  const calm = 1 - 0.58 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.7 * (ex * ex + ey * ey))
  r = 1 - exp(-r * 1.3)
  g = 1 - exp(-g * 1.3)
  b = 1 - exp(-b * 1.3)
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [cut, lamp, board] })

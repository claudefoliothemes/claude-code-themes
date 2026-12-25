// Roman Mosaic Live. The floor of a seaside villa, laid in small squares of stone the way the
// Romans did it: every tile is one flat color, cut by hand, a little crooked, and set in pale
// mortar a hair higher or lower than the next. Two dolphins leap at the sides of the chat, slate
// on top and white below with terracotta fins, over short strokes of sea. Small fish swim above
// them, a compass star in a toothed ring lies behind the chat, and a two-strand braid runs along
// the top and the foot, with a row of curling waves over the lower one. A thin sheet of water lies
// on the floor, so bright lines of light wander over the stone, and the daylight moves slowly from
// one side to the other.
// A pointer is a lamp held close, with a small ripple under it, and a press sends a ring of water
// out across the floor that leaves the tiles wet and shining for a moment.
// The floor is laid once: each spot finds its tile, the tile takes the color of the design at
// its own middle, and the buffer keeps that color with the tile's height. The picture lights it.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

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
// An oval whose long side lies along the direction (c, s).
const leaf = (x: number, y: number, cx: number, cy: number, c: number, s: number, w: number, h: number) => oval((x - cx) * c + (y - cy) * s, (y - cy) * c - (x - cx) * s, w, h)
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = abs(x) - w + r
  const qy = abs(y) - h + r
  const ox = max(qx, 0)
  const oy = max(qy, 0)
  return min(max(qx, qy), 0) + sqrt(ox * ox + oy * oy) - r
}
// How far a spot is from the line between two points.
const stick = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), 0, 1)
  const dx = x - ax - (bx - ax) * t
  const dy = y - ay - (by - ay) * t
  return sqrt(dx * dx + dy * dy)
}
// 1, 2, 4 and so on, for reading one tile out of a row of a pattern.
const two = (k: number) => (k < 0.5 ? 1 : k < 1.5 ? 2 : k < 2.5 ? 4 : k < 3.5 ? 8 : k < 4.5 ? 16 : k < 5.5 ? 32 : k < 6.5 ? 64 : k < 7.5 ? 128 : k < 8.5 ? 256 : 512)

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// A tile: ninety-six rows of them fill the window's height.
const T = 1 / 96

// xyz: color. w: height.
const cut = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x0 = (p.uv.x - MIDDLE) * wide
  const y0 = p.uv.y
  // Rows laid by hand wander a little.
  const wx = x0 + T * (0.9 * (noise(x0 * 6.1 + 3.7, y0 * 6.1) - 0.5) + 0.3 * (noise(x0 * 23 + 1.3, y0 * 23 + 8.1) - 0.5))
  const wy = y0 + T * (0.9 * (noise(x0 * 6.1 + 11.2, y0 * 6.1 + 5.4) - 0.5) + 0.3 * (noise(x0 * 23 + 4.6, y0 * 23 + 2.9) - 0.5))
  const i = floor(wx / T)
  const j = floor(wy / T)
  // The middle of this spot's tile: the design is asked there, so a tile is one color.
  const x = (i + 0.5) * T
  const y = (j + 0.5) * T
  let r = 0.56
  let g = 0.475
  let b = 0.335
  const put = (d: number, cr: number, cg: number, cb: number) => {
    if (d < 0) {
      r = cr
      g = cg
      b = cb
    }
  }

  // The ground: cream limestone, laid in fans whose edges are a shade darker.
  const fanWide = 0.125
  const row = floor(y / (fanWide * 0.5))
  const shift = (row - 2 * floor(row / 2)) * fanWide * 0.5
  const fx0 = x - (floor((x + shift) / fanWide) + 0.5) * fanWide + shift
  const fy0 = y - row * fanWide * 0.5
  put(abs(sqrt(fx0 * fx0 + fy0 * fy0) - fanWide * 0.5) - T * 0.55, 0.47, 0.36, 0.21)

  // The star behind the chat, in a ring of teeth.
  const mx = x
  const my = y - 0.53
  const far = sqrt(mx * mx + my * my)
  if (far < 0.31) {
    const turn = atan(my, mx) / TAU + 0.5
    put(far - 0.306, 0.055, 0.055, 0.06)
    put(far - 0.293, 0.55, 0.49, 0.38)
    const tooth = 1 - abs(2 * fract(turn * 36) - 1)
    put(max(far - 0.293, (far - 0.252) / 0.041 - tooth), 0.4, 0.15, 0.085)
    put(far - 0.252, 0.055, 0.055, 0.06)
    put(far - 0.24, 0.55, 0.49, 0.38)
    // Eight short points in terracotta and cream, then eight long ones in ochre and slate.
    const f2 = fract(turn * 8 + 0.5)
    const short = mix(0.165, 0.07, abs(2 * f2 - 1))
    put(far - short - T * 0.9, 0.055, 0.055, 0.06)
    put(far - short, f2 < 0.5 ? 0.4 : 0.6, f2 < 0.5 ? 0.15 : 0.52, f2 < 0.5 ? 0.085 : 0.38)
    const f1 = fract(turn * 8)
    const long = mix(0.228, 0.085, abs(2 * f1 - 1))
    put(far - long - T * 0.9, 0.055, 0.055, 0.06)
    put(far - long, f1 < 0.5 ? 0.47 : 0.11, f1 < 0.5 ? 0.31 : 0.17, f1 < 0.5 ? 0.1 : 0.25)
    put(far - 0.052, 0.055, 0.055, 0.06)
    put(far - 0.04, 0.6, 0.52, 0.38)
    put(far - 0.02, 0.4, 0.15, 0.085)
  }

  // The sea at the sides: short zigzag strokes in slate and green, four rows of them.
  if (abs(x) > 0.385) {
    for (const k of [0, 1, 2, 3]) {
      const zig = abs(fract(x / 0.0625 + 0.25 * k) - 0.5) * 2 - 0.5
      const stroke = abs(y - 0.224 - 0.0313 * k - 0.0125 * zig * 2) - T * 0.5
      const isDash = fract(x / 0.25 + 0.37 * k) < 0.74
      put(isDash ? stroke : 1, k % 2 === 0 ? 0.1 : 0.09, k % 2 === 0 ? 0.165 : 0.24, k % 2 === 0 ? 0.255 : 0.2)
    }
  }

  // A fish, nose to the right, about one unit long.
  const fish = (px: number, py: number, line: number, warm: number) => {
    const body = oval(px - 0.06, py, 0.4, 0.2 * (1 - 0.35 * smoothstep(0, 0.4, -px)))
    const tail = min(leaf(px, py, -0.43, 0.1, -0.74, 0.67, 0.16, 0.058), leaf(px, py, -0.43, -0.1, -0.74, -0.67, 0.16, 0.058))
    put(min(body, tail) - line, 0.055, 0.055, 0.06)
    put(tail, 0.4, 0.15, 0.085)
    put(body, mix(0.5, 0.11, warm), mix(0.33, 0.2, warm), mix(0.1, 0.27, warm))
    put(max(body, abs(px + 0.05) - 0.06), 0.4, 0.15, 0.085)
    put(max(body, py + 0.07), 0.7, 0.68, 0.6)
    put(sqrt((px - 0.2) * (px - 0.2) + (py - 0.04) * (py - 0.04)) - 0.05, 0.04, 0.04, 0.045)
  }
  // A dolphin in the middle of a leap, nose to the right, about one unit long. It is bent along
  // a round arc: `t` runs along the body from the tail, and `n` is how far off the arc, back side up.
  const dolphin = (px: number, py: number, line: number) => {
    const qy = py + 0.55
    const t = (2.35619 - atan(qy, px)) * 0.62
    const n = sqrt(px * px + qy * qy) - 0.62
    const lean = (t - 0.62) / 0.33
    const girth = t < 0.62 ? 0.03 + 0.125 * smoothstep(0, 0.62, t) : 0.155 * sqrt(max(1 - lean * lean, 0))
    const body = t < 0 ? max(abs(n) - 0.03, -t) : t > 0.95 ? sqrt(n * n + (t - 0.95) * (t - 0.95)) : abs(n) - girth
    const beak = stick(t, n, 0.9, -0.035, 1.085, -0.06) - 0.032
    const back = leaf(t, n, 0.46, 0.2, -0.788, 0.616, 0.135, 0.055)
    const flipper = leaf(t, n, 0.6, -0.185, 0.829, 0.559, 0.125, 0.048)
    const fluke = min(leaf(t, n, -0.075, 0.09, -0.656, 0.755, 0.125, 0.045), leaf(t, n, -0.075, -0.09, -0.656, -0.755, 0.125, 0.045))
    put(min(min(min(body, beak), min(back, flipper)), fluke) - line, 0.055, 0.055, 0.06)
    put(min(min(back, flipper), fluke), 0.4, 0.15, 0.085)
    put(min(body, beak), 0.11, 0.17, 0.25)
    put(max(body, n + 0.22 * girth), 0.7, 0.68, 0.6)
    const ex = t - 0.8
    const ey = n - 0.05
    put(sqrt(ex * ex + ey * ey) - 0.04, 0.68, 0.66, 0.6)
    put(sqrt(ex * ex + ey * ey) - 0.017, 0.04, 0.04, 0.045)
  }

  // At the left: a fish and a small one above the dolphin, which leaps toward the chat.
  if (x < -0.38) {
    fish((x + 0.585) / 0.2, (y - 0.815) / 0.2, (T * 0.95) / 0.2, 0)
    fish((x + 0.79) / 0.14, (y - 0.775) / 0.14, (T * 0.95) / 0.14, 1)
    const ax = x + 0.66
    const ay = y - 0.555
    dolphin((ax * 0.866 + ay * 0.5) / 0.46, (ay * 0.866 - ax * 0.5) / 0.46, (T * 0.95) / 0.46)
  }
  // At the right: the second dolphin, rising nose first toward the chat, and a fish above it.
  if (x > 0.34) {
    fish(-(x - 0.505) / 0.18, (y - 0.805) / 0.18, (T * 0.95) / 0.18, 1)
    const bx = 0.485 - x
    const by = y - 0.52
    dolphin((bx * 0.1736 + by * 0.9848) / 0.345, (by * 0.1736 - bx * 0.9848) / 0.345, (T * 0.95) / 0.345)
  }

  // The borders, counted in tiles from each edge.
  const fromLeft = floor((x + MIDDLE * wide) / T)
  const fromRight = floor(((1 - MIDDLE) * wide - x) / T)
  const side = min(fromLeft, fromRight)
  const fromBottom = max(j, 0)
  const fromTop = max(95 - j, 0)
  const band = min(fromBottom, fromTop)
  if (side < 4.5) {
    // Down the sides: a dark line, a row of terracotta blocks, and a dark line.
    const block = floor(j / 2) + side
    const isRed = block - 2 * floor(block / 2) < 0.5
    r = side < 0.5 ? 0.56 : side < 1.5 || side > 3.5 ? 0.055 : isRed ? 0.4 : 0.58
    g = side < 0.5 ? 0.475 : side < 1.5 || side > 3.5 ? 0.055 : isRed ? 0.15 : 0.51
    b = side < 0.5 ? 0.335 : side < 1.5 || side > 3.5 ? 0.06 : isRed ? 0.085 : 0.38
  } else if (band < 10.5) {
    // Along the top and the foot: a braid of two strands on dark stone, one strand terracotta
    // and one ochre, each with a pale middle, crossing over and under by turns.
    r = band < 0.5 ? 0.56 : 0.055
    g = band < 0.5 ? 0.475 : 0.055
    b = band < 0.5 ? 0.335 : 0.06
    if (band > 1.5 && band < 9.5) {
      const across = band - 5.5
      const turn = (TAU * (i + 0.5)) / 16
      const swing = 2.1 * sin(turn)
      const one = abs(across - swing)
      const other = abs(across + swing)
      const isOneOver = cos(turn) > 0
      const under = isOneOver ? other : one
      const over = isOneOver ? one : other
      put(under - 1.45, isOneOver ? 0.5 : 0.4, isOneOver ? 0.33 : 0.15, isOneOver ? 0.1 : 0.085)
      put(under - 0.55, 0.66, 0.6, 0.47)
      put(over - 2.1, 0.055, 0.055, 0.06)
      put(over - 1.45, isOneOver ? 0.4 : 0.5, isOneOver ? 0.15 : 0.33, isOneOver ? 0.085 : 0.1)
      put(over - 0.55, 0.66, 0.6, 0.47)
      // A pale stud in each eye of the braid.
      put(abs(sin(turn)) > 0.9 && abs(across) < 0.8 && over > 1.45 && under > 1.45 ? -1 : 1, 0.66, 0.6, 0.47)
    }
  } else if (fromBottom < 17.5 && fromBottom > 11.5) {
    // Above the lower braid: a row of waves, each curling over.
    const up = fromBottom - 12
    const bits = up < 0.5 ? 1023 : up < 1.5 ? 124 : up < 2.5 ? 440 : up < 3.5 ? 432 : up < 4.5 ? 480 : 192
    const col = i - 10 * floor(i / 10)
    const isWave = floor(bits / two(col)) - 2 * floor(bits / two(col) / 2) > 0.5
    r = isWave ? 0.1 : 0.56
    g = isWave ? 0.17 : 0.475
    b = isWave ? 0.26 : 0.335
  }

  // The tile itself: a small square, a little crooked, with a tone of its own. Blue and green
  // tiles are glass, and sit less evenly than stone.
  const h1 = hash(i + 311, j + 127)
  const h2 = hash(i + 77, j + 413)
  const h3 = hash(i + 191, j + 59)
  const h4 = hash(i + 23, j + 271)
  const glass = b > r * 1.15 ? 1 : 0
  const lx = wx / T - i - 0.5 - (h2 - 0.5) * 0.07
  const ly = wy / T - j - 0.5 - (h3 - 0.5) * 0.07
  const spin = (h1 - 0.5) * 0.24
  const tx = lx * cos(spin) + ly * sin(spin)
  const ty = ly * cos(spin) - lx * sin(spin)
  const d = box(tx, ty, 0.44 - 0.05 * h4, 0.44 - 0.05 * h1, 0.1)
  const on = smoothstep(0.03, -0.05, d)
  const tone = (0.83 + 0.34 * h1) * (0.92 + 0.16 * noise(x0 * 610, y0 * 610))
  const mortar = 0.78 + 0.4 * noise(x0 * 330, y0 * 330)
  const tilt = 0.7 + 0.9 * glass
  const top = 0.56 + 0.22 * (h2 - 0.5) + tilt * ((h3 - 0.5) * tx + (h4 - 0.5) * ty)
  return vec4(
    mix(0.4 * mortar, r * tone * (1 + 0.1 * (h2 - 0.5)), on),
    mix(0.35 * mortar, g * tone, on),
    mix(0.28 * mortar, b * tone * (1 + 0.16 * (h3 - 0.5)), on),
    mix(0.24, top, smoothstep(0.03, -0.08, d)),
  )
})

// x and y: which way a pointer's lamp lies, times its strength. z: its strength.
const lamp = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let lx = 0
  let ly = 0
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.05)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
  }
  return vec4(lx, ly, power, 1)
})

// The water a pointer stirs. x: how high the ripples stand here. y: how wet a press has left the tiles.
const water = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  let ripple = 0
  let wet = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    ripple = ripple + 0.5 * here * sin(far * 110 - time * 7) * exp(-(far * far) / 0.006)
    const reach = finger.age * 0.55
    const off = far - reach
    const fade = finger.down * exp(-finger.age * 0.8)
    ripple = ripple + fade * sin(off * 95) * exp(-(off * off) / 0.004)
    wet = max(wet, fade * smoothstep(reach + 0.02, reach - 0.06, far))
  }
  return vec4(ripple, wet, 0, 1)
})

const villa = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  // The sheet of water: two slow swells, and where they are level with each other the light
  // gathers into a bright line. The stone under it seems to shift a hair.
  const one = noise(x * 5.2 + time * 0.11, v * 5.2 - time * 0.07)
  const other = noise(x * 5.2 - time * 0.08 + 7.3, v * 5.2 + time * 0.1 + 2.1)
  const pool = water.sample(vec2(u, v))
  const ru = u + clamp((one - 0.5) * 0.0014 + pool.x * 0.0022, -0.004, 0.004)
  const rv = v + clamp((other - 0.5) * 0.0014 + pool.x * 0.0022, -0.004, 0.004)
  const here = cut.sample(vec2(ru, rv))
  const slopeX = cut.sample(vec2(ru + 1.2 / size.x, rv)).w - cut.sample(vec2(ru - 1.2 / size.x, rv)).w
  const slopeY = cut.sample(vec2(ru, rv + 1.2 / size.y)).w - cut.sample(vec2(ru, rv - 1.2 / size.y)).w
  const tall = cut.sample(vec2(ru - 0.0022, rv + 0.004)).w
  const shade = 1 - 0.38 * smoothstep(0.08, 0.4, tall - here.w)
  const work = lamp.sample(vec2(u, v))
  // The daylight goes slowly from one side to the other and back.
  const way = 0.62 * sin(time * 0.09)
  const key = clamp(0.74 + 1.5 * (slopeX * (0.35 - way) - slopeY * 0.8), 0.05, 2.6) * shade
  const rake = clamp(work.z * 0.75 - 2.5 * (slopeX * work.x + slopeY * work.y), 0, 3)
  const bright = smoothstep(0.5, 1, 1 - abs(one - other) * 8)
  const crest = max(pool.x, 0)
  const gloss = max(key - 1.25, 0) * (1 + 3 * pool.y)
  const lit = max(key * 1.7 + rake * 1.5 + bright * 0.4 + crest * 0.9 + min(pool.x, 0) * 0.35, 0.05) * (1 - 0.3 * pool.y)
  let r = here.x * lit + gloss * 0.2 + bright * 0.035 + crest * 0.08
  let g = here.y * lit + gloss * 0.2 + bright * 0.04 + crest * 0.085
  let b = here.z * lit + gloss * 0.19 + bright * 0.045 + crest * 0.09

  const calm = 1 - 0.74 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  // The list of sessions lies over the left edge, so the floor is darker there too.
  const side = 1 - 0.45 * smoothstep(0.2, 0.14, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * side * (1 - 0.7 * (ex * ex + ey * ey))
  r = 1 - exp(-r * 1.3)
  g = 1 - exp(-g * 1.3)
  b = 1 - exp(-b * 1.3)
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [cut, lamp, water, villa] })

// Black Hole Live. A black hole beside the chat, with code falling into it. Its disk of hot gas is
// seen from a little above, and the hole's pull bends the light of the far side up and over the
// top, the way a real one would look. Out past the gas the disk is made of code: lines of it wind
// inward along the spiral, shrinking and heating from cool editor colors to orange as they go,
// until they stretch into streaks and are gone. A pointer carries a small black hole of its own
// that bends whatever is behind it. A press feeds the big one: its ring flares and a wave of
// light runs out through the disk.
// The bending is worked out once: for each spot on the screen a ray of light is walked back past
// the hole, and where it meets the disk is kept. The picture only has to color those places.
import { atan, buffer, clamp, cos, exp, floor, fract, log, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

const TAU = 6.28318
// Where the hole sits, as parts of the window (across, and up from the bottom).
const HOLE_U = 0.895
const HOLE_V = 0.6
// How far above the disk's edge the view is (about 36 degrees), and how the disk leans.
const RISE_SIN = 0.5878
const RISE_COS = 0.809
const LEAN_SIN = 0.2079
const LEAN_COS = 0.9781
// The inner edge of the gas, in hole radii.
const INNER = 3
// The code's spiral: lines round the disk, glyphs a turn along each, and the pitch they give.
const LINES = 190
const ALONG = 319
const PITCH_SIN = 0.6428
const PITCH_COS = 0.766
// Below this many radii the code is pulled long.
const STRETCH = 34
// How many steps each ray of light is walked.
const STEPS = 64

// code glyph table: start
const GLYPHS = 42
const SHAPES = table([
  [0, 0, 14, 1], [15, 17, 15, 0],
  [0, 0, 14, 16], [16, 17, 14, 0],
  [1, 1, 13, 19], [17, 17, 15, 0],
  [0, 0, 14, 17], [31, 16, 14, 0],
  [6, 9, 8, 28], [8, 8, 8, 0],
  [4, 0, 12, 4], [4, 4, 14, 0],
  [12, 4, 4, 4], [4, 4, 14, 0],
  [0, 0, 22, 25], [17, 17, 17, 0],
  [0, 0, 14, 17], [17, 17, 14, 0],
  [0, 0, 22, 25], [16, 16, 16, 0],
  [0, 0, 15, 16], [14, 1, 30, 0],
  [8, 8, 28, 8], [8, 9, 6, 0],
  [0, 0, 17, 17], [17, 19, 13, 0],
  [0, 0, 17, 10], [4, 10, 17, 0],
  [0, 0, 30, 17], [30, 16, 16, 0],
  [0, 0, 26, 21], [21, 17, 17, 0],
  [6, 8, 8, 16], [8, 8, 6, 0],
  [12, 2, 2, 1], [2, 2, 12, 0],
  [2, 4, 8, 8], [8, 4, 2, 0],
  [8, 4, 2, 2], [2, 4, 8, 0],
  [14, 8, 8, 8], [8, 8, 14, 0],
  [14, 2, 2, 2], [2, 2, 14, 0],
  [2, 4, 8, 16], [8, 4, 2, 0],
  [8, 4, 2, 1], [2, 4, 8, 0],
  [1, 1, 2, 4], [8, 16, 16, 0],
  [0, 0, 31, 0], [31, 0, 0, 0],
  [0, 12, 12, 0], [12, 4, 8, 0],
  [0, 12, 12, 0], [12, 12, 0, 0],
  [0, 0, 0, 0], [0, 12, 12, 0],
  [0, 4, 4, 31], [4, 4, 0, 0],
  [0, 0, 0, 31], [0, 0, 0, 0],
  [0, 21, 14, 31], [14, 21, 0, 0],
  [0, 0, 0, 0], [0, 0, 31, 0],
  [4, 4, 4, 4], [4, 0, 4, 0],
  [10, 10, 31, 10], [31, 10, 10, 0],
  [14, 17, 19, 21], [25, 17, 14, 0],
  [4, 12, 4, 4], [4, 4, 14, 0],
  [14, 17, 1, 2], [4, 8, 31, 0],
  [31, 1, 2, 4], [8, 8, 8, 0],
  [10, 10, 10, 0], [0, 0, 0, 0],
  [12, 18, 20, 8], [21, 18, 13, 0],
  [4, 15, 20, 14], [5, 30, 4, 0],
])
// code glyph table: end

// The colors code is written in, far out where it is still cool.
const INKS = table([[0.72, 0.82, 1, 0], [0.3, 0.82, 1, 0], [0.4, 1, 0.62, 0], [0.74, 0.55, 1, 0], [1, 0.74, 0.36, 0]])

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)

// 1 where a glyph has ink at one of its 5 by 7 pixels, 0 elsewhere and outside it.
const inkAt = (glyph: number, col: number, row: number) => {
  const part = SHAPES.at(glyph * 2 + (row > 3.5 ? 1 : 0))
  const r = row > 3.5 ? row - 4 : row
  const bits = r < 0.5 ? part.x : r < 1.5 ? part.y : r < 2.5 ? part.z : part.w
  const place = col < 0.5 ? 16 : col < 1.5 ? 8 : col < 2.5 ? 4 : col < 3.5 ? 2 : 1
  return row > -0.5 && row < 6.5 && col > -0.5 && col < 4.5 && fract(floor(bits / place) * 0.5) > 0.25 ? 1 : 0
}

// How many window points one hole radius is.
const radius = () => 0.044 * min(size.y, size.x / 1.6)

// Where each ray of light meets the disk. x and y: the first meeting (the log of how far out,
// and the angle round). z and w: the second, for light that went round the back. No meeting is
// -9. The second angle has 10 added when the ray ended in the hole.
const lens = buffer({ scale: 1, once: true, float: 32, filter: 'nearest' }, p => {
  const unit = radius()
  const sx = (p.uv.x - HOLE_U) * size.x / unit
  const sy = (p.uv.y - HOLE_V) * size.y / unit
  let px = sx * LEAN_COS + sy * LEAN_SIN
  let py = sy * LEAN_COS - sx * LEAN_SIN
  let pz = 40
  let vx = 0
  let vy = 0
  let vz = -1
  const swing = px * px + py * py
  let alive = 1
  // Which side of the disk the ray is on, and how far toward the back of it.
  let side = py * RISE_COS + pz * RISE_SIN
  let back = py * RISE_SIN - pz * RISE_COS
  let got1 = 0
  let x1 = 0
  let y1 = 0
  let got2 = 0
  let x2 = 0
  let y2 = 0
  for (const step of range(STEPS)) {
    const r2 = px * px + py * py + pz * pz
    // Long steps far out, where the path is all but straight, and short ones by the hole.
    const dt = alive * clamp(0.06 * sqrt(r2) + 0.012 * r2, 0.03, 9)
    const pull = (-1.5 * swing * dt) / (r2 * r2 * sqrt(r2))
    vx = vx + pull * px
    vy = vy + pull * py
    vz = vz + pull * pz
    const nx = px + vx * dt
    const ny = py + vy * dt
    const nz = pz + vz * dt
    const side2 = ny * RISE_COS + nz * RISE_SIN
    const back2 = ny * RISE_SIN - nz * RISE_COS
    const through = side * side2 < 0 ? 1 : 0
    const part = side / (through > 0.5 ? side - side2 : 1)
    const cx = px + (nx - px) * part
    const cb = back + (back2 - back) * part
    const met = through > 0.5 && cx * cx + cb * cb > INNER * INNER ? 1 : 0
    const first = met * (1 - got1)
    const second = met * got1 * (1 - got2)
    x1 = first > 0.5 ? cx : x1
    y1 = first > 0.5 ? cb : y1
    x2 = second > 0.5 ? cx : x2
    y2 = second > 0.5 ? cb : y2
    got2 = max(got2, second)
    got1 = max(got1, first)
    px = nx
    py = ny
    pz = nz
    side = side2
    back = back2
    alive = nx * nx + ny * ny + nz * nz < 1.02 ? 0 : alive + 0 * step
  }
  return vec4(got1 > 0.5 ? 0.5 * log(x1 * x1 + y1 * y1) : -9, atan(y1, x1), got2 > 0.5 ? 0.5 * log(x2 * x2 + y2 * y2) : -9, atan(y2, x2) + 10 * (1 - alive))
})

// What the pointers do, the same all over: where the newest one is (x and y, as parts of the
// window), how strong it is (z), and how long ago the newest press was (w).
const probe = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0.5
  let atY = 0.5
  let power = 0
  let age = 9
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    atX = mix(atX, finger.at.x / size.x, here > power ? 1 : 0)
    atY = mix(atY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
    age = finger.down > 0.5 && finger.age < age ? finger.age : age
  }
  return vec4(atX + 0 * p.uv.x, atY, power, age)
})

// Where on the disk the pointer's own hole sits (x and y, as the lens keeps them), and how wide
// its pull reaches there (z).
const over = buffer({ scale: 0.02, float: 32, filter: 'nearest' }, p => {
  const hit = probe.sample(vec2(0.5, 0.5))
  const at = lens.sample(vec2(hit.x, hit.y))
  return vec4(at.x + 0 * p.uv.x, at.y, 1.3 * exp(-2 * at.x), 0)
})

// The hot gas at one place on the disk: its color (x, y, z) and how much it hides (w).
const gas = (lr: number, ang: number, clock: number, wave: number) => {
  const fall = exp(-1.7 * (lr - 1.16))
  const edge = smoothstep(1.1, 1.28, lr) * smoothstep(2.85, 2.0, lr)
  const turn = ang - clock * 0.21
  const bands = 0.62 + 0.2 * sin(3 * turn + 7 * lr) + 0.18 * sin(7 * (ang - clock * 0.13) - 17 * lr + 1.3)
  const rings = 0.8 + 0.2 * sin(lr * 38 + 1.6 * sin(2 * turn))
  // The side turning toward the viewer is brighter.
  const beam = 1 - 0.5 * cos(ang)
  const heat = fall * edge * bands * rings * beam * beam * (3.4 + 6 * wave)
  const warm = clamp(fall * beam * 0.9, 0, 1)
  return vec4(heat, heat * mix(0.26, 0.8, warm), heat * mix(0.04, 0.5, warm * warm), clamp(edge * fall * 3, 0, 0.94))
}

// The same gas where its light has gone round the back of the hole: too thin there to show detail.
const glow = (lr: number, ang: number) => {
  const fall = exp(-1.7 * (lr - 1.16))
  const edge = smoothstep(1.1, 1.28, lr) * smoothstep(2.85, 2.0, lr)
  const beam = 1 - 0.5 * cos(ang)
  const heat = fall * edge * beam * beam * 2.6
  return vec4(heat, heat * 0.72, heat * 0.4, clamp(edge * fall * 3, 0, 0.94))
}

// The code at one place on the disk: its color (x, y, z).
const code = (lr: number, ang: number, clock: number, wave: number) => {
  const out2 = exp(2 * lr)
  const deep = 0.5 * log(out2 + STRETCH)
  const a = (deep * PITCH_COS - ang * PITCH_SIN) / (TAU * PITCH_SIN / ALONG)
  const b = (deep * PITCH_SIN + (ang + clock * 0.012) * PITCH_COS) / (TAU * PITCH_COS / LINES)
  const row = floor(b)
  const line = row - LINES * floor(row / LINES)
  const lap = (row - line) / LINES
  const mark = hash(line, 1.3)
  const along = a + ALONG * lap + clock * (1.6 + 2.4 * fract(mark * 17.3)) + 97 * fract(mark * 71.7)
  const nth = floor(along)
  const key = mod(nth, 4096)
  const x = fract(along)
  const y = fract(b)
  // Lines come and go along the spiral, and each is broken into words.
  const word = hash(line + 31, floor(key / 5))
  const one = hash(line + 0.7, key)
  const written = mark > 0.34 && hash(line + 17, floor(key / 48)) > 0.3 && word > 0.24 ? 1 : 0
  const ink = inkAt(floor(one * GLYPHS), floor((1 - x) * 6), floor(y * 9) - 1)
  // Close in, a glyph is pulled into a streak down the middle of its line.
  const torn = smoothstep(2.35, 1.95, lr)
  const streak = smoothstep(0.34, 0.12, y > 0.5 ? y - 0.5 : 0.5 - y) * (0.45 + 0.55 * fract(one * 91.1))
  const shape = mix(ink, streak, torn) * written
  const hot = smoothstep(2.9, 2.0, lr)
  const tint = INKS.at(floor(fract(word * 13.7) * 5))
  const lit = shape * smoothstep(1.55, 2.0, lr) * smoothstep(4.3, 3.7, lr) * (0.8 + 1.5 * hot + 3 * wave) * (0.7 + 0.3 * fract(one * 57.3))
  return vec4(lit * mix(tint.x, 1, hot), lit * mix(tint.y, 0.62, hot), lit * mix(tint.z, 0.26, hot), shape)
}

const hole = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const unit = radius()
  const hit = probe.sample(vec2(0.5, 0.5))
  const clock = mod(time, 1800)

  // The pointer's own small hole: light from behind it is pushed outward round it. The stars
  // are bent on the screen, and the disk where the pointer lies on it.
  const mx = (u - hit.x) * wide
  const my = v - hit.y
  const m2 = mx * mx + my * my
  const md = sqrt(m2)
  const bend = 1 - min(hit.z * 0.0022 / (m2 + 0.0006), 1.6)
  const su = hit.x + mx * bend / wide
  const sv = hit.y + my * bend

  const ray = lens.sample(vec2(u, v))
  const caught = ray.w > 5 ? 1 : 0
  const a2 = ray.w - 10 * caught
  const mine = over.sample(vec2(0.5, 0.5))
  const dl = ray.x - mine.x
  const turned = ray.y - mine.y
  const da = turned - TAU * floor(turned / TAU + 0.5)
  const curl = 1 - min(hit.z * mine.z / (dl * dl + da * da + 0.3 * mine.z), 1.6)
  const lr = mine.x + dl * curl
  const ang = mine.y + da * curl

  // From here to the hole, in hole radii.
  const qx = (su - HOLE_U) * size.x / unit
  const qy = (sv - HOLE_V) * size.y / unit
  const q2 = qx * qx + qy * qy
  const q = sqrt(q2)
  const lx = qx * LEAN_COS + qy * LEAN_SIN

  // A press: a wave of light that runs out through the disk.
  const front = 3 + 15 * hit.w
  const fade = hit.w < 6 ? exp(-hit.w * 0.75) : 0
  const d1 = exp(lr) - front
  const wave1 = fade * exp(-(d1 * d1) / (3 + 5 * hit.w))

  const near = gas(lr, ang, clock, wave1)
  const text = code(lr, ang, clock, wave1)
  const far = glow(ray.z, a2)

  // Stars behind, pushed outward round the hole so the ones near it smear into arcs.
  const push = 1 - 5.5 / (q2 + 1)
  const gx = qx * push / 0.95
  const gy = qy * push / 0.95
  const cellX = floor(gx)
  const cellY = floor(gy)
  const seed = hash(cellX, cellY)
  const ox = fract(gx) - (0.25 + 0.5 * fract(seed * 37.1))
  const oy = fract(gy) - (0.25 + 0.5 * fract(seed * 83.7))
  const star = (seed > 0.45 ? 1 : 0) * exp(-(ox * ox + oy * oy) / (0.0008 + 0.004 * seed * seed * seed)) * (0.35 + 0.65 * seed) * (0.7 + 0.3 * sin(clock * (0.8 + 3 * seed) + seed * 40))
  const sky = (1 - caught) * star

  // The thin ring of light that has circled the hole, and the glow the gas throws round it.
  const side = 1 - 0.45 * lx / (q + 0.5)
  const ring = exp(-((q - 2.66) * (q - 2.66)) / 0.006) * side * (0.55 + 6 * fade * (hit.w < 0.6 ? 1 : 0))
  const halo = (1 - caught) * (0.07 * exp(-q2 / 90) + 0.16 * exp(-((q - 3.2) * (q - 3.2)) / 1.4) * side)

  const ripple = wave1 * smoothstep(1.1, 1.4, lr) * 0.3
  let r = ripple + near.x + text.x + (1 - near.w) * (far.x + (1 - far.w) * sky) + ring + halo
  let g = ripple * 0.6 + near.y + text.y + (1 - near.w) * (far.y + (1 - far.w) * sky * 0.96) + ring * 0.84 + halo * 0.5
  let b = ripple * 0.24 + near.z + text.z + (1 - near.w) * (far.z + (1 - far.w) * sky * 1.08) + ring * 0.6 + halo * 0.17

  // The pointer's hole: black, with its own thin ring.
  const mini = hit.z * smoothstep(0.02, 0.0175, md)
  const rim = hit.z * exp(-((md - 0.0215) * (md - 0.0215)) / 0.000006)
  r = r * (1 - mini) + rim * 1.0
  g = g * (1 - mini) + rim * 0.82
  b = b * (1 - mini) + rim * 0.6

  const calm = (1 - 0.62 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.78, u)) * (1 - 0.4 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.4 * (ex * ex + ey * ey))
  r = 1 - exp(-r * 1.5)
  g = 1 - exp(-g * 1.5)
  b = 1 - exp(-b * 1.5)
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [lens, probe, over, hole] })

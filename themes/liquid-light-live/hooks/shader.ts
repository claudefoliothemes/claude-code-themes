// Liquid Light Live. Colored ink turning in dark water, lit from above like the oil-and-water
// light shows of the sixties: magenta, cyan, gold, and violet folding into each other, with a wet
// shine along the edges and a soft glow around the brightest parts. Three slow stirrers keep it
// moving by themselves. Every pointer drags the water along and leaves a ribbon of color behind
// it, and a press drops a bloom of ink that pushes the rest outward.
// This one remembers. Three buffers last between frames: "flow" and "level" hold which way the
// water is moving at each spot, and "dye" holds the ink. Each frame the water carries itself and the ink a little
// further, so a stir keeps turning long after the pointer has left. The picture only lights the
// ink: its slope gives the shine, and a blurred copy of it (the dye buffer's own mipmaps) the glow.
import {
  abs, buffer, clamp, cos, dt, exp, max, min, mix, picture, pointers, pow, shader, sin, size, sqrt, still, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Under Reduce Motion the stirrers creep and the ink settles.
const pace = () => 1 - 0.85 * still

// Where stirrer n is at second t, in points: slow loops that never quite repeat.
const stirX = (n: number, t: number) =>
  size.x * (0.5 + 0.36 * sin(t * (0.21 + 0.037 * n) + n * 2.1) + 0.1 * sin(t * 0.53 + n * 4.7))
const stirY = (n: number, t: number) =>
  size.y * (0.5 + 0.32 * cos(t * (0.17 + 0.029 * n) + n * 1.3) + 0.12 * sin(t * 0.47 + n * 3.1))

// A color from a wheel that runs magenta, gold, green, cyan, violet and back: a cosine a lane.
const wheelR = (t: number) => 0.5 + 0.5 * cos(6.2832 * (t + 0.0))
const wheelG = (t: number) => 0.5 + 0.5 * cos(6.2832 * (t + 0.33))
const wheelB = (t: number) => 0.5 + 0.5 * cos(6.2832 * (t + 0.67))

const STIRRERS = 4

// The standing current: eddies of three sizes that drift through each other, so ink caught in
// them is stretched and folded into ribbons. It is the slope of one smooth surface turned a
// quarter turn, which is what keeps it from ever bunching the ink up or pulling it apart.
const eddyX = (x: number, y: number, t: number) =>
  34 * sin(x * 0.0058 + 0.11 * t) * cos(y * 0.0071 - 0.08 * t) +
  24 * sin(x * 0.0131 - 0.17 * t + 1.7) * cos(y * 0.0149 + 0.13 * t + 0.6) +
  13 * sin(x * 0.0293 + 0.23 * t + 4.1) * cos(y * 0.0317 - 0.19 * t + 2.9)
const eddyY = (x: number, y: number, t: number) =>
  -(34 * 0.0058 / 0.0071) * cos(x * 0.0058 + 0.11 * t) * sin(y * 0.0071 - 0.08 * t) -
  (24 * 0.0131 / 0.0149) * cos(x * 0.0131 - 0.17 * t + 1.7) * sin(y * 0.0149 + 0.13 * t + 0.6) -
  (13 * 0.0293 / 0.0317) * cos(x * 0.0293 + 0.23 * t + 4.1) * sin(y * 0.0317 - 0.19 * t + 2.9)

// Which way the water moves, in points a second, before the push of the water around it is
// taken off: "level" below works that push out, and `moving` reads the two together.
const flow: Buffer = buffer({ scale: 0.25, float: 16, filter: 'linear' }, (p): vec4 => {
  const u = p.uv.x
  const v = p.uv.y
  // The water carries its own motion along: look back to where this water was a frame ago.
  const a = moving(u, v)
  const c = moving(u - (a.x * dt) / size.x, v - (a.y * dt) / size.y)
  const calm = exp(-0.22 * dt)
  let vx = c.x * calm
  let vy = c.y * calm

  // The stirrers pull the water along with them.
  const now = time * pace()
  for (let n = 0; n < STIRRERS; n++) {
    const px = stirX(n, now)
    const py = stirY(n, now)
    const mx = (px - stirX(n, now - 0.1)) * 10 * pace()
    const my = (py - stirY(n, now - 0.1)) * 10 * pace()
    const dx = p.point.x - px
    const dy = p.point.y - py
    const near = exp(-(dx * dx + dy * dy) / 4200)
    vx = mix(vx, mx * 2.2, near * 0.4)
    vy = mix(vy, my * 2.2, near * 0.4)
  }

  // A pointer drags the water the way it moves; a press shoves it outward in a ring.
  for (const finger of pointers) {
    const dx = p.point.x - finger.at.x
    const dy = p.point.y - finger.at.y
    const d2 = dx * dx + dy * dy
    const near = exp(-d2 / 3600) * clamp(1 - finger.gone * 4, 0, 1)
    const mx = clamp((finger.at.x - finger.was.x) / max(dt, 0.004), -1400, 1400)
    const my = clamp((finger.at.y - finger.was.y) / max(dt, 0.004), -1400, 1400)
    vx = mix(vx, mx * 0.8, near * 0.6)
    vy = mix(vy, my * 0.8, near * 0.6)
    const burst = finger.down * clamp(1 - finger.age * 5, 0, 1) * exp(-d2 / 14000)
    const far = sqrt(d2) + 12
    vx += (burst * 2600 * dx) / far
    vy += (burst * 2600 * dy) / far
  }
  const fast = sqrt(vx * vx + vy * vy)
  const hold = min(1, 900 / max(fast, 1))
  return vec4(vx * hold, vy * hold, 0, 1)
})

// Water can't pile up. Where the flow tries to bunch it, the water there pushes back, and that
// push is what turns a straight shove into a pair of whirls. This buffer is how hard each spot
// pushes: each of its twelve runs a frame evens it out with the four texels around, starting
// from last frame's answer.
const level: Buffer = buffer({ scale: 0.25, float: 16, filter: 'linear', repeat: 12 }, (p): vec4 => {
  const x = p.cell.x
  const y = p.cell.y
  const bunch = 0.5 * (flow.at(vec2(x + 1, y)).x - flow.at(vec2(x - 1, y)).x + flow.at(vec2(x, y + 1)).y - flow.at(vec2(x, y - 1)).y)
  const around = level.at(vec2(x - 1, y)).x + level.at(vec2(x + 1, y)).x + level.at(vec2(x, y - 1)).x + level.at(vec2(x, y + 1)).x
  return vec4((around - bunch) / 4, 0, 0, 1)
})

// The water's real motion at a spot: the flow, less the slope of the push.
const moving = (u: number, v: number): vec4 => {
  const ex = 1 / flow.size.x
  const ey = 1 / flow.size.y
  const w = flow.sample(vec2(u, v))
  const slopeX = 0.5 * (level.sample(vec2(u + ex, v)).x - level.sample(vec2(u - ex, v)).x)
  const slopeY = 0.5 * (level.sample(vec2(u, v + ey)).x - level.sample(vec2(u, v - ey)).x)
  return vec4(w.x - slopeX, w.y - slopeY, 0, 0)
}

// The ink: red, green and blue, more than 1 where it is thick. The water carries it, it thins as
// it goes, and each stirrer and pointer bleeds its own color in.
const dye: Buffer = buffer({ scale: 0.5, float: 16, filter: 'mipmap' }, (p): vec4 => {
  const u = p.uv.x
  const v = p.uv.y
  const w = moving(u, v)
  const tide = time * pace()
  const wx = w.x + pace() * eddyX(p.point.x, p.point.y, tide)
  const wy = w.y + pace() * eddyY(p.point.x, p.point.y, tide)
  const c = dye.sample(vec2(u - (wx * dt) / size.x, v - (wy * dt) / size.y))
  const thin = exp(-0.07 * dt)
  let r = c.x * thin
  let g = c.y * thin
  let b = c.z * thin

  const now = time * pace()
  for (let n = 0; n < STIRRERS; n++) {
    const dx = p.point.x - stirX(n, now)
    const dy = p.point.y - stirY(n, now)
    const drop = exp(-(dx * dx + dy * dy) / 2600) * 1.7 * dt * pace()
    const hue = n * 0.14 + time * 0.012
    r += drop * wheelR(hue)
    g += drop * wheelG(hue)
    b += drop * wheelB(hue)
  }

  let i = 0
  for (const finger of pointers) {
    const dx = p.point.x - finger.at.x
    const dy = p.point.y - finger.at.y
    const d2 = dx * dx + dy * dy
    const moved = abs(finger.at.x - finger.was.x) + abs(finger.at.y - finger.was.y)
    const live = clamp(1 - finger.gone * 4, 0, 1)
    const trail = exp(-d2 / 900) * min(1, moved * 0.12) * 7 * dt * live
    const bloom = finger.down * clamp(1 - finger.age * 4, 0, 1) * exp(-d2 / 5200) * 16 * dt
    const hue = 0.5 + i * 0.27 + time * 0.07
    r += (trail + bloom) * wheelR(hue)
    g += (trail + bloom) * wheelG(hue)
    b += (trail + bloom) * wheelB(hue)
    i += 1
  }
  return vec4(min(r, 3), min(g, 3), min(b, 3), 1)
})

const weight = (r: number, g: number, b: number) => 0.3 * r + 0.55 * g + 0.15 * b

const pool = picture((p): vec4 => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const c = dye.sample(vec2(u, v))
  // The glow: the same ink, read from two coarse levels of its own mipmaps.
  const soft = dye.sample(vec2(u, v), 4)
  const wide = dye.sample(vec2(u, v), 6)
  // The shine: thick ink stands a little proud of the water, and a lamp up and to the left
  // catches the slopes that face it.
  const e = 3
  const cr = dye.sample(vec2(u + e / size.x, v))
  const ct = dye.sample(vec2(u, v + e / size.y))
  const high = weight(c.x, c.y, c.z)
  const slopeX = (weight(cr.x, cr.y, cr.z) - high) * 9
  const slopeY = (weight(ct.x, ct.y, ct.z) - high) * 9
  const flat = 1 / sqrt(slopeX * slopeX + slopeY * slopeY + 1)
  const lit = clamp((0.42 * slopeX - 0.5 * slopeY + 0.76) * flat, 0, 1)
  const gloss = pow(clamp((0.3 * slopeX - 0.36 * slopeY + 0.9) * flat, 0, 1), 28) * min(1, high * 2.2)

  const shade = 0.42 + 0.78 * lit
  let r = c.x * shade + 0.3 * soft.x + 0.2 * wide.x + 0.42 * gloss
  let g = c.y * shade + 0.3 * soft.y + 0.2 * wide.y + 0.42 * gloss
  let b = c.z * shade + 0.3 * soft.z + 0.2 * wide.z + 0.46 * gloss
  // Film: thick ink rolls off toward white instead of clipping, and the corners fall away.
  r = 1 - exp(-1.25 * r)
  g = 1 - exp(-1.25 * g)
  b = 1 - exp(-1.25 * b)
  const ax = u - 0.5
  const ay = v - 0.5
  const edge = clamp(1.08 - 0.75 * (ax * ax + ay * ay), 0, 1)
  return vec4((0.012 + r) * edge, (0.01 + g) * edge, (0.032 + b) * edge, 1)
})

export default shader({ fps: 30, passes: [flow, level, dye, pool] })

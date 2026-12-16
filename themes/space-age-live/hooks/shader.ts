// Space Age Live. A travel poster from the 1950s idea of the future, in flat teal, orange,
// mustard, and cream: a great banded planet with a tilted ring, a red-finned silver rocket going
// round it on a long dashed orbit, atomic starbursts on thin rays, a cratered moon, and at the
// foot a moon colony of glass domes, needle towers, and landing lights. The planet's bands drift,
// shadows are laid in printed dots, the starbursts twinkle, and the rocket passes behind the
// planet and out the other side. The starbursts nearest the pointer open up, and a press sends a
// ring of cream out across the sky.
// Two buffers and a picture. "sheet" is everything on the poster that stands still, worked out
// once and kept, with a lane that says what is sky, what is ring, and what is ground. "fly" is
// a row of texels worked out once a frame: where the rocket is and which way it points, then how
// far open each starburst is. The picture adds what moves.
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

// The planet: across (share of the window from the middle), up, and how big; its tilt; its ring.
const PLANET = 0.255
const PLANET_Y = 0.5
const BIG = 0.2
const TILT_C = 0.9511
const TILT_S = 0.309
const FLAT = 0.24
// The rocket's orbit, tilted the same way: half as long and half as high as this, and its pace.
const ORBIT = 0.47
const ORBIT_FLAT = 0.4
const LAP = 46

// The starbursts: across and up (shares of the window), how big (thousandths), and which kind:
// 0 eight rays with a bead on each, 1 a four-pointed star.
const BURSTS = table([
  [0.08, 0.86, 44, 0],
  [0.215, 0.66, 30, 1],
  [0.31, 0.9, 26, 1],
  [0.45, 0.74, 36, 0],
  [0.585, 0.92, 30, 1],
  [0.93, 0.87, 46, 0],
  [0.955, 0.56, 26, 1],
  [0.06, 0.5, 26, 1],
  [0.4, 0.46, 24, 1],
])
// The towers: across, how high the saucer stands, and how wide it is.
const TOWERS = table([
  [0.215, 0.36, 0.05],
  [0.31, 0.27, 0.034],
  [0.9, 0.25, 0.036],
])
// The domes: across, up, how big.
const DOMES = table([
  [0.125, 0.12, 0.075],
  [0.265, 0.112, 0.05],
  [0.4, 0.1, 0.06],
  [0.83, 0.1, 0.055],
])

const pace = () => 1 - 0.8 * still
const crisp = (inside: number) => clamp(inside * size.y + 0.5, 0, 1)

// The fourth lane: 0 sky, 0.3 the ring behind the planet, 0.6 the ring in front, 1 ground.
const sheet: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const px = x - (0.5 + PLANET) * wide
  const py = y - PLANET_Y
  const out = sqrt(px * px + py * py)

  // The sky: deep teal in broad flat rings round the planet, a shade lighter each step in.
  const step = floor(clamp(out / 0.21, 0, 6))
  let r = 0.026 + 0.007 * (6 - step)
  let g = 0.085 + 0.021 * (6 - step)
  let b = 0.108 + 0.022 * (6 - step)
  // Rays between the rings, every other one, very faint.
  const ray = fract((atan(py, px) / 6.2832 + 0.5) * 22) < 0.5 ? 1 : 0
  r += ray * 0.004
  g += ray * 0.011
  b += ray * 0.012
  // Fine stars.
  const sx = floor(x / 0.045)
  const sy = floor(y / 0.045)
  const seed = hash(sx + 0.5, sy + 0.5)
  const fx = (x / 0.045 - sx - 0.2 - 0.6 * fract(seed * 13)) * 0.045
  const fy = (y / 0.045 - sy - 0.2 - 0.6 * fract(seed * 29)) * 0.045
  const dot = seed > 0.62 ? crisp(0.0007 + 0.0011 * fract(seed * 47) - sqrt(fx * fx + fy * fy)) * 0.75 : 0
  r = mix(r, 0.93, dot)
  g = mix(g, 0.86, dot)
  b = mix(b, 0.7, dot)

  // The rocket's orbit, in dashes.
  const ox = px * TILT_C + py * TILT_S
  const oy = (py * TILT_C - px * TILT_S) / ORBIT_FLAT
  const ro = sqrt(ox * ox + oy * oy)
  const slope = sqrt(ox * ox + oy * oy / (ORBIT_FLAT * ORBIT_FLAT)) / max(ro, 0.001)
  const dash = fract((atan(oy, ox) / 6.2832 + 0.5) * 84) < 0.5 ? 1 : 0
  const path = dash * crisp(0.0008 - abs(ro - ORBIT) / slope) * 0.42
  r = mix(r, 0.93, path)
  g = mix(g, 0.84, path)
  b = mix(b, 0.66, path)

  // The moon, with craters, and its dark side laid in dots.
  const mx = x - 0.135 * wide
  const my = y - 0.69
  const mr = sqrt(mx * mx + my * my)
  const moon = crisp(0.072 - mr)
  const dots = sqrt((fract((x + y) / 0.0092) - 0.5) * (fract((x + y) / 0.0092) - 0.5) + (fract((x - y) / 0.0092) - 0.5) * (fract((x - y) / 0.0092) - 0.5))
  const dusk = clamp((mx * 0.75 - my * 0.66) / 0.072 * 0.5 + 0.24, 0, 1)
  const inked = dots < dusk * 0.78 ? 1 : 0
  const c1 = sqrt((mx + 0.024) * (mx + 0.024) + (my - 0.022) * (my - 0.022)) < 0.017 ? 1 : 0
  const c2 = sqrt((mx - 0.014) * (mx - 0.014) + (my + 0.012) * (my + 0.012)) < 0.023 ? 1 : 0
  const c3 = sqrt((mx + 0.03) * (mx + 0.03) + (my + 0.03) * (my + 0.03)) < 0.011 ? 1 : 0
  const pit = max(c1, max(c2, c3))
  r = mix(r, mix(mix(0.9, 0.74, pit), 0.2, inked), moon)
  g = mix(g, mix(mix(0.82, 0.63, pit), 0.3, inked), moon)
  b = mix(b, mix(mix(0.64, 0.45, pit), 0.32, inked), moon)
  let part = 0

  // The planet's ring: three flat bands with gaps between them.
  const wy = (py * TILT_C - px * TILT_S) / FLAT
  const rr = sqrt(ox * ox + wy * wy) / BIG
  const band = rr > 1.32 && rr < 1.5 ? 1 : rr > 1.55 && rr < 1.78 ? 2 : rr > 1.83 && rr < 1.9 ? 3 : 0
  if (band > 0.5) {
    const groove = fract(rr * 26) < 0.16 ? 0.82 : 1
    r = (band < 1.5 ? 0.86 : band < 2.5 ? 0.92 : 0.82) * groove
    g = (band < 1.5 ? 0.6 : band < 2.5 ? 0.83 : 0.36) * groove
    b = (band < 1.5 ? 0.2 : band < 2.5 ? 0.62 : 0.17) * groove
    part = wy > 0 ? 0.3 : 0.6
  }

  // The colony. Two ridges of moon, then towers and domes standing on them.
  const ridge = 0.135 + 0.028 * sin(x * 3.1 + 0.8) + 0.012 * sin(x * 9.3)
  const near = 0.07 + 0.02 * sin(x * 2.3 + 3.4) + 0.008 * sin(x * 12.1 + 1)
  if (y < ridge) {
    r = 0.07
    g = 0.2
    b = 0.215
    part = 1
  }
  for (let k = 0; k < 3; k++) {
    const t = TOWERS.at(k)
    const tx = abs(x - t.x * wide)
    const high = t.y
    const w = t.z
    // Two legs that pinch together at the waist, two saucers, the upper one with a deck, a needle.
    const up = clamp(y / high, 0, 1)
    const leg = abs(tx - w * (0.1 + 0.42 * (1 - up) * (1 - up))) - 0.0022
    const dish = sqrt(tx * tx / (w * w) + (y - high) * (y - high) / (0.0081 * 0.0081)) - 1
    const low = high * 0.68
    const plate = sqrt(tx * tx / (w * w * 0.36) + (y - low) * (y - low) / (0.0058 * 0.0058)) - 1
    const deck = max(tx - w * 0.5, abs(y - high - 0.0135) - 0.0065)
    const spike = max(tx - 0.0013 * (1.6 - (y - high) / 0.1), max(high - y, y - high - 0.105))
    const bead = sqrt(tx * tx + (y - high - 0.107) * (y - high - 0.107)) - 0.0042
    if ((leg < 0 && y < high && y > 0.05) || spike < 0) {
      r = 0.78
      g = 0.72
      b = 0.58
      part = 1
    }
    if (deck < 0) {
      const lit = fract(tx / w * 5 + 0.25) < 0.55 && abs(y - high - 0.0135) < 0.004 ? 1 : 0
      r = mix(0.12, 0.96, lit)
      g = mix(0.3, 0.74, lit)
      b = mix(0.32, 0.28, lit)
      part = 1
    }
    if (dish < 0) {
      r = y > high ? 0.9 : 0.8
      g = y > high ? 0.42 : 0.3
      b = y > high ? 0.2 : 0.14
      part = 1
    }
    if (plate < 0) {
      r = 0.9
      g = y > low ? 0.66 : 0.54
      b = y > low ? 0.26 : 0.18
      part = 1
    }
    if (bead < 0) {
      r = 0.95
      g = 0.72
      b = 0.26
      part = 1
    }
  }
  for (let k = 0; k < 4; k++) {
    const dome = DOMES.at(k)
    const dx = x - dome.x * wide
    const dy = y - dome.y
    const dr = sqrt(dx * dx + dy * dy)
    if (dy > 0 && dr < dome.z) {
      // Ribs up the glass, a shine down one side, and a row of lit windows at the foot.
      const lean = dx / sqrt(max(dome.z * dome.z - dy * dy, 0.00001))
      const rib = abs(fract(lean * 2.5) - 0.5) > 0.465 || dome.z - dr < 0.0022 || abs(dy - dome.z * 0.42) < 0.0011 ? 1 : 0
      const shine = lean < -0.45 && lean > -0.72 ? 1 : 0
      const win = dy > dome.z * 0.12 && dy < dome.z * 0.3 && abs(fract(lean * 5) - 0.5) < 0.3 ? 1 : 0
      r = mix(mix(0.11 + 0.1 * shine, 0.95, win), 0.8, rib)
      g = mix(mix(0.36 + 0.14 * shine, 0.72, win), 0.76, rib)
      b = mix(mix(0.38 + 0.13 * shine, 0.28, win), 0.62, rib)
      part = 1
    }
  }
  if (y < near) {
    const shade = dots < 0.42 * clamp((near - y) / 0.05, 0, 1) ? 1 : 0
    r = mix(0.042, 0.02, shade)
    g = mix(0.125, 0.06, shade)
    b = mix(0.145, 0.075, shade)
    part = 1
  }
  return vec4(r, g, b, part)
})

// Texel 0: where the rocket is, from the planet's middle, and the way it is going. Texels 1 to 9:
// where each starburst is and how big it is now. Each opens and closes a little, and opens wide
// near a pointer.
const fly: Buffer = buffer({ size: [10, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const k = max(p.cell.x - 1, 0)
  const burst = BURSTS.at(k)
  const bx = burst.x * size.x / size.y
  let big = burst.z * 0.001 * (0.86 + 0.14 * sin(time * pace() * (0.7 + k * 0.11) + k * 2.1))
  for (const finger of pointers) {
    const fx = bx - finger.at.x / size.y
    const fy = burst.y - finger.at.y / size.y
    big *= 1 + 0.75 * clamp(1 - finger.gone * 2, 0, 1) * clamp(1 - (fx * fx + fy * fy) / 0.05, 0, 1)
  }
  const rocket = p.cell.x < 0.5 ? 1 : 0
  const turn = 6.2832 * (time * pace() / LAP) + 1.5
  const ax = ORBIT * cos(turn)
  const ay = ORBIT * ORBIT_FLAT * sin(turn)
  const vx = -ORBIT * sin(turn)
  const vy = ORBIT * ORBIT_FLAT * cos(turn)
  const speed = sqrt(vx * vx + vy * vy)
  return vec4(
    mix(bx, ax * TILT_C - ay * TILT_S, rocket), mix(burst.y, ax * TILT_S + ay * TILT_C, rocket),
    mix(big, (vx * TILT_C - vy * TILT_S) / speed, rocket), mix(burst.w, (vx * TILT_S + vy * TILT_C) / speed, rocket),
  )
})

const poster = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const now = time * pace()
  const base = sheet.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  const ground = base.w > 0.8 ? 1 : 0
  let r = base.x
  let g = base.y
  let b = base.z

  // The starbursts.
  let cream = 0
  for (let k = 0; k < 9; k++) {
    const s = fly.at(vec2(k + 1, 0))
    const big = s.z
    const dx = abs(x - s.x)
    const dy = abs(y - s.y)
    if (dx < big && dy < big) {
      const far = max(dx, dy)
      const near = min(dx, dy)
      // The nearest of eight rays; the slanting four are shorter.
      const slant = (far - near) * 0.7071
      const along = near < slant ? far : (far + near) * 0.7071
      const reach = near < slant ? big * 0.92 : big * 0.62
      const off = min(near, slant)
      const line = along < reach ? crisp(0.0009 - off) : 0
      const bx = along - reach
      const bead = crisp(0.0033 - sqrt(bx * bx + off * off))
      const star = crisp((big * 0.3 - sqrt(dx * big) * 0.3 - sqrt(dy * big) * 0.3) * 0.5)
      cream = max(cream, s.w < 0.5 ? max(max(line, bead), crisp(0.0055 - sqrt(dx * dx + dy * dy))) : star)
    }
  }
  const open = 1 - clamp(base.w * 4, 0, 1)
  r = mix(r, 0.97, cream * open)
  g = mix(g, 0.8, cream * open)
  b = mix(b, 0.46, cream * open)

  const px = x - (0.5 + PLANET) * wide
  const py = y - PLANET_Y
  const at = fly.at(vec2(0, 0))
  const hidden = at.y * TILT_C - at.x * TILT_S > 0 ? 1 : 0

  // The planet: flat bands that wander and drift, its night side in dots.
  const out = sqrt(px * px + py * py)
  const disc = crisp(BIG - out) * (base.w > 0.5 ? 0 : 1)
  const lon = (px * TILT_C + py * TILT_S) / BIG
  const lat = (py * TILT_C - px * TILT_S) / BIG
  const bulge = lon / sqrt(max(1.02 - lat * lat, 0.02))
  const wave = lat * 4.6 + 0.2 * sin(bulge * 2.6 + now * 0.16) + 0.1 * sin(bulge * 5.3 - now * 0.11 + lat * 5)
  const n = floor(wave + 10)
  const kind = n - 5 * floor(n / 5)
  const pr = kind < 0.5 ? 0.83 : kind < 1.5 ? 0.91 : kind < 2.5 ? 0.88 : kind < 3.5 ? 0.16 : 0.69
  const pg = kind < 0.5 ? 0.34 : kind < 1.5 ? 0.81 : kind < 2.5 ? 0.6 : kind < 3.5 ? 0.46 : 0.22
  const pb = kind < 0.5 ? 0.15 : kind < 1.5 ? 0.58 : kind < 2.5 ? 0.2 : kind < 3.5 ? 0.47 : 0.13
  // One long storm, going round.
  const roll = fract(now / 90 + 0.1) * 3.4 - 1.7
  const gx = (bulge - roll) / 0.3
  const gy = (lat + 0.3) / 0.1
  const storm = gx * gx + gy * gy < 1 ? 1 : 0
  const eye = gx * gx + gy * gy < 0.4 ? 1 : 0
  const qx = fract((x + y) / 0.0092) - 0.5
  const qy = fract((x - y) / 0.0092) - 0.5
  const night = clamp((px * 0.72 - py * 0.6) / BIG * 0.62 + 0.14, 0, 1)
  const inked = sqrt(qx * qx + qy * qy) < night * 0.8 ? 1 : 0
  const cr = mix(mix(mix(pr, 0.93, storm), 0.83, eye), 0.085, inked)
  const cg = mix(mix(mix(pg, 0.84, storm), 0.34, eye), 0.17, inked)
  const cb = mix(mix(mix(pb, 0.62, storm), 0.15, eye), 0.2, inked)
  r = mix(r, cr, disc)
  g = mix(g, cg, disc)
  b = mix(b, cb, disc)

  // The rocket, in its own frame: t runs from its tail to its nose, side is across it.
  const rx = px - at.x
  const ry = py - at.y
  const t = (rx * at.z + ry * at.w) / 0.1 + 0.5
  const side = abs(rx * at.w - ry * at.z) / 0.1
  const free = (1 - ground) * (1 - hidden * clamp(disc + (base.w > 0.2 ? 1 : 0), 0, 1))
  if (t > -1.6 && t < 1.05 && side < 0.4) {
    const one = size.y * 0.1
    const trail = t < 0.04 ? clamp((0.05 * clamp(1 + t / 1.6, 0, 1) - side) * one + 0.5, 0, 1) * clamp(1 + t / 1.6, 0, 1) * 0.6 : 0
    const puff = 0.5 + 0.5 * sin(now * 21)
    const tail = -0.22 - 0.14 * puff
    const flame = t < 0.06 && t > tail ? clamp((0.075 * (1 - t / tail * 0.9) - side) * one + 0.5, 0, 1) : 0
    const hull = t > 0 && t < 1 ? 0.15 * sqrt(max(1 - (1.7 * t - 0.7) * (1.7 * t - 0.7), 0)) * (t < 0.41 ? 0.72 + 0.28 * t / 0.41 : 1) : 0
    const body = t > 0.03 && t < 1 ? clamp((hull - side) * one + 0.5, 0, 1) : 0
    const fin = t > -0.12 && t < 0.34 ? clamp((min(0.29 - 0.62 * max(t, 0), 0.24 + t * 0.9) - side) * one + 0.5, 0, 1) : 0
    const glass = clamp((0.055 - sqrt((t - 0.6) * (t - 0.6) + side * side)) * one + 0.5, 0, 1)
    const nose = t > 0.79 || (t > 0.3 && t < 0.35) ? 1 : 0
    const under = (rx * at.w - ry * at.z) > 0.0035 ? 0.8 : 1
    r = mix(mix(mix(r, 0.95, trail * free), 0.97, flame * free), 0.8, fin * free)
    g = mix(mix(mix(g, 0.84, trail * free), mix(0.5, 0.76, puff), flame * free), 0.25, fin * free)
    b = mix(mix(mix(b, 0.62, trail * free), 0.2, flame * free), 0.14, fin * free)
    r = mix(r, mix(mix(0.95, 0.8, nose) * under, 0.1, glass), body * free)
    g = mix(g, mix(mix(0.9, 0.27, nose) * under, 0.4, glass), body * free)
    b = mix(b, mix(mix(0.78, 0.15, nose) * under, 0.43, glass), body * free)
  }

  // Landing lights along the near ridge, running one after another.
  const post = x / 0.075
  const lamp = floor(post)
  const near = 0.07 + 0.02 * sin((lamp + 0.5) * 0.075 * 2.3 + 3.4) + 0.008 * sin((lamp + 0.5) * 0.075 * 12.1 + 1)
  const lx = (post - lamp - 0.5) * 0.075
  const ly = y - near - 0.004
  const beat = fract(now * 0.5 - lamp * 0.125) < 0.2 ? 1 : 0.28
  const light = crisp(0.0032 - sqrt(lx * lx + ly * ly)) * beat
  r = mix(r, 0.98, light)
  g = mix(g, 0.7, light)
  b = mix(b, 0.26, light)

  // The ring of a press, and the tooth of the paper.
  for (const finger of pointers) {
    const fx = x - finger.at.x / size.y
    const fy = y - finger.at.y / size.y
    const far = sqrt(fx * fx + fy * fy) - finger.age * 0.8
    const ring = finger.down * (crisp(0.0022 - abs(far)) + 0.6 * crisp(0.0011 - abs(far + 0.022))) * clamp(1.4 - finger.age, 0, 1) * (1 - ground)
    r = mix(r, 0.95, clamp(ring, 0, 1))
    g = mix(g, 0.86, clamp(ring, 0, 1))
    b = mix(b, 0.66, clamp(ring, 0, 1))
  }
  const tooth = 0.93 + 0.14 * hash(floor(p.point.x) + 0.5, floor(p.point.y) + 0.5)
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const edge = clamp(1.05 - 0.5 * (ex * ex + ey * ey), 0, 1) * tooth
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [sheet, fly, poster] })

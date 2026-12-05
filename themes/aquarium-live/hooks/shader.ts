// Aquarium Live. A reef tank from the inside: shafts of light slant down through blue water,
// bright ripples play over the sand, sea grass sways, bubbles climb in streams, a far school of
// small fish drifts past, and seven reef fish in orange, blue, yellow, pink and violet swim
// through at their own depths, tails beating. Every fish swims around a pointer, and a press
// rings the water with light.
// Two passes. "fish" is a tiny table of where every fish is, worked out once a frame, already
// pushed aside by the pointers; the picture draws each fish only inside a box around it.
import {
  abs, buffer, clamp, exp, floor, fract, max, mix, picture, pointers, range, shader, sin, size, sqrt, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
// One texel a fish: where it is, in points, its length (negative when it swims left), and a
// number of its own that picks its colour and markings. Each keeps to a depth of its own,
// bobbing a little, and is pushed away from any pointer that comes near.
const FISH = 7
const fish: Buffer = buffer({ size: [FISH, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const pick = hash(n + 4, 23)
  const way = fract(n * 0.5) < 0.25 ? 1 : -1
  const long = 22 + 26 * fract(pick * 13.7)
  const span = size.x + 320
  let fx = fract(fract(pick * 91.1) + (time * way * (16 + 30 * fract(pick * 47.3))) / span) * span - 160
  let fy = size.y * (0.2 + 0.68 * fract(n * 0.618 + 0.13)) + 14 * sin(time * 0.5 + n * 1.9)
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = fx - finger.at.x
    const dy = fy - finger.at.y
    const d2 = dx * dx + dy * dy
    const shove = (here * 150 * exp(-d2 / 45000)) / sqrt(d2 + 500)
    fx = fx + dx * shove
    fy = fy + dy * shove
  }
  return vec4(fx, fy, long * way, pick)
})
// Fish colours: orange, blue, yellow, rose, silver-teal, violet.
const SCALES = table([
  [1, 0.5, 0.14, 0],
  [0.16, 0.42, 0.96, 0],
  [1, 0.84, 0.2, 0],
  [0.96, 0.38, 0.48, 0],
  [0.62, 0.86, 0.9, 0],
  [0.62, 0.42, 0.92, 0],
])

const tank = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y
  const deep = 1 - y / h

  // The ring a press sends out through the water.
  let ring = 0
  for (const finger of pointers) {
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d = sqrt(dx * dx + dy * dy)
    ring = max(ring, finger.down * exp(-finger.age * 1.3) * clamp(1 - abs(d - finger.age * 420) / 30, 0, 1))
  }

  // The water: bright teal near the surface, deep blue below, with slanting shafts of light.
  let red = mix(0.05, 0.01, deep)
  let green = mix(0.38, 0.07, deep)
  let blue = mix(0.58, 0.2, deep)
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const slant = x + y * 0.38
  const shafts = (0.5 + 0.5 * sin(slant * 0.011 + time * 0.2)) * (0.5 + 0.5 * sin(slant * 0.027 - time * 0.13 + 2))
  const ray = shafts * shafts * (1 - deep) * 0.26
  red = red + ray * 0.5
  green = green + ray * 0.9
  blue = blue + ray

  // A far school: small dark fish, one to a cell, all drifting the same way.
  if (y > h * 0.3) {
    const fx = x - time * 22
    const sc = floor(fx / 64)
    const sr = floor(y / 36)
    const sp = hash(sc + 9, sr + 2)
    const sdx = fx - (sc + 0.25 + 0.5 * fract(sp * 13.7)) * 64
    const sdy = y - (sr + 0.3 + 0.4 * fract(sp * 47.3)) * 36
    const far = sp > 0.55 ? clamp((1 - (sdx * sdx) / 60 - (sdy * sdy) / 7) * 2, 0, 1) : 0
    paint(0.02, 0.16, 0.3, far * 0.55)
  }

  // Everything that stands on the bottom is only worked out in the lower part of the tank.
  if (y < h * 0.44) {
    // The light that ripples over the bottom.
    const mesh = sin(x * 0.05 + time) + sin(x * 0.031 - time * 0.7 + y * 0.06) + sin((x + y) * 0.043 + time * 0.5)
    const lines = clamp(1 - abs(mesh) / 0.9, 0, 1)
    const ripple = lines * lines

    // Coral mounds, each a colour of its own, dotted with polyps.
    const turn = x * 0.0075 + 1.3
    const hump = sin(turn)
    const mound = h * (0.07 + 0.15 * hump * hump + 0.012 * sin(x * 0.06))
    if (y < mound) {
      const which = fract(floor(turn / 3.1416) * 0.618)
      const polyp = hash(floor(x / 8), floor(y / 8)) > 0.7 ? 1.25 : 1
      const shade = (0.45 + 0.55 * (y / mound)) * polyp * (1 + 0.5 * ripple)
      paint((which < 0.33 ? 0.85 : which < 0.66 ? 0.95 : 0.5) * shade, (which < 0.33 ? 0.3 : which < 0.66 ? 0.5 : 0.32) * shade, (which < 0.33 ? 0.5 : which < 0.66 ? 0.25 : 0.8) * shade, 1)
    }

    // Sea grass: blades that widen and narrow up their length and lean with the swell.
    const blade = floor(x / 44)
    const grow = hash(blade, 3)
    const top = h * (0.16 + 0.26 * grow)
    if (grow > 0.4 && y < top) {
      const up = y / top
      const lean = (blade + 0.5) * 44 + 16 * up * up * sin(time * 0.8 + blade * 1.7)
      const wide = (2 + 5 * abs(sin(y * 0.045 + blade))) * (1 - 0.7 * up)
      paint(0.08 + 0.1 * up, 0.42 + 0.25 * up, 0.28, clamp(wide - abs(x - lean) + 0.5, 0, 1))
    }

    // The sand in front, pale, dappled with the rippling light.
    const dune = h * (0.085 + 0.022 * sin(x * 0.004 + 1) + 0.009 * sin(x * 0.013))
    const grain = 0.94 + 0.06 * sin(x * 0.23 + 2 * sin(y * 0.31))
    const sand = clamp(dune - y + 0.5, 0, 1)
    paint((0.4 + 0.3 * ripple) * grain, (0.46 + 0.3 * ripple) * grain, (0.46 + 0.2 * ripple) * grain, sand)
  }

  // Bubbles: streams in some columns, each bubble a thin bright ring with a glint.
  const lane = floor(x / 210)
  const stream = hash(lane, 31)
  const by = y - time * 46 * (0.7 + 0.6 * fract(stream * 13.7))
  const brow = floor(by / 74)
  const bp = hash(lane + 5, brow)
  const br = 2.5 + 5 * fract(bp * 91.1)
  const bdx = x - (lane + 0.5) * 210 - 26 * (fract(bp * 13.7) - 0.5) - 5 * sin(time * 2 + brow)
  const bdy = by - (brow + 0.5) * 74
  const bd = sqrt(bdx * bdx + bdy * bdy)
  const bubble = stream > 0.45 && bp > 0.35 ? clamp(1 - abs(bd - br) / 1.3, 0, 1) * (0.45 + 0.5 * clamp((bdy - bdx) / br, 0, 1)) : 0
  red = red + bubble * 0.7
  green = green + bubble * 0.9
  blue = blue + bubble

  // The fish, from the table: a tail that beats, a body, a pale belly, a white bar on
  // some, and an eye.
  // Tails beat in four different steps, from two waves worked out once.
  const beatA = 0.4 * sin(time * 7)
  const beatB = 0.4 * sin(time * 7 + 1.6)
  for (const n of range(FISH)) {
    const at = fish.at(vec2(n, 0))
    const long = abs(at.z)
    const dx = x - at.x
    const dy = y - at.y
    if (abs(dx) < long * 1.9 && abs(dy) < long * 0.95) {
      const qx = (dx / long) * (at.z > 0 ? 1 : -1)
      const qy = dy / long
      const k = long * 0.3
      const back = -0.75 - qx
      const tail = back > 0 && back < 1 && abs(qy - back * (fract(n * 0.5) < 0.25 ? beatA : beatB)) < 0.1 + 0.42 * back ? 1 : 0
      const body = 1 - qx * qx - qy * qy * 4.34
      const cover = max(clamp(body * k + 0.5, 0, 1), tail)
      const tone = SCALES.at(floor(fract(n / 6 + 0.02) * 6))
      // A white bar on some, a pale belly on all, and an eye: a white round with a dark middle.
      const striped = fract(n * 0.5) < 0.25 && tail < 0.5 && abs(qx - 0.2) < 0.1 ? 0.97 : 0
      const belly = (0.8 + 0.2 * clamp(qy * 2 + 0.5, 0, 1)) * (1 - striped)
      const ex = qx - 0.6
      const ey = qy - 0.1
      const e2 = ex * ex + ey * ey
      const eye = clamp((0.0144 - e2) * long * 22 + 0.5, 0, 1)
      const white = e2 < 0.0045 ? 0.05 : 1
      paint(mix(tone.x * belly + striped, white, eye), mix(tone.y * belly + striped, white, eye), mix(tone.z * belly + striped, white, eye), cover)
    }
  }

  // The light of a press's ring.
  const lift = ring * 0.3
  return vec4(clamp(red + lift * 0.6, 0, 1), clamp(green + lift, 0, 1), clamp(blue + lift, 0, 1), 1)
})

export default shader({ fps: 30, passes: [fish, tank] })

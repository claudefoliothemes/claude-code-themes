// Light Ribbons Live. Three four-cornered loops of light drifting in the dark, their corners
// bouncing off the edges of the screen, each leaving a fan of its own earlier shapes behind it
// that cools from bright to dim, the way an idle monitor passed the time in the 1990s. The loops
// change color slowly as they go, and their lines glow a little on the black around them. The
// corners swing away from the pointer, and a press sends a ring of light out that the loops
// drag into their trails.
// Two buffers and a picture. "corners" is a row of texels for each loop, worked out once a frame:
// where its four corners are. "screen" lasts between frames. Ten times a second the loops are
// drawn into it as fine lines, and what was there before fades, which is all a trail is. The
// picture shows it, with a soft copy laid over for the glow and the loops as they are right now.
import {
  abs, buffer, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, dt, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const LOOPS = 3
// Lines laid down a second, and how much of a trail is gone in one.
const BEATS = 9
const COOL = 0.42

const pace = () => 1 - 0.8 * still
// The colors each loop goes through and back: two ends, for each of the three.
const FROM = table([
  [0.1, 0.85, 0.95],
  [1, 0.36, 0.55],
  [0.72, 0.95, 0.32],
])
const TO = table([
  [0.5, 0.36, 1],
  [1, 0.72, 0.22],
  [0.1, 0.8, 0.66],
])
const bounce = (t: number) => abs(fract(t) * 2 - 1)

// Columns are corners, rows are loops. In window heights; the third lane is the mix of the
// loop's two colors.
const corners: Buffer = buffer({ size: [4, LOOPS], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.y
  // Corners of one loop keep near each other in time, so it stays a loop and not a tangle.
  const c = p.cell.x
  const now = time * pace() + 40
  const wide = size.x / size.y
  const fx = 0.026 + 0.017 * hash(n * 4 + c + 0.5, 3.5)
  const fy = 0.031 + 0.021 * hash(n * 4 + c + 0.5, 9.5)
  let x = (0.03 + 0.94 * bounce(now * fx + hash(n + 0.5, 17.5) + c * 0.13)) * wide
  let y = 0.04 + 0.92 * bounce(now * fy + hash(n + 0.5, 27.5) + c * 0.17)
  for (const finger of pointers) {
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far2 = dx * dx + dy * dy
    const push = clamp(1 - finger.gone * 1.4, 0, 1) * clamp(finger.age * 1.5, 0, 1) * 0.16 / (1 + far2 * 14) / sqrt(far2 + 0.01)
    x += dx * push
    y += dy * push
  }
  return vec4(x, y, 0.5 + 0.5 * sin(now * 0.11 + n * 2.1), 1)
})

// How bright one loop's outline is here, as a line `thin` window heights to each side.
const outline = (x: number, y: number, n: number, thin: number) => {
  let near = 9
  for (let k = 0; k < 4; k++) {
    const a = corners.at(vec2(k, n))
    const b = corners.at(vec2((k + 1) % 4, n))
    const ex = b.x - a.x
    const ey = b.y - a.y
    const t = clamp(((x - a.x) * ex + (y - a.y) * ey) / max(ex * ex + ey * ey, 0.00001), 0, 1)
    const dx = x - a.x - ex * t
    const dy = y - a.y - ey * t
    near = min(near, dx * dx + dy * dy)
  }
  return clamp((thin - sqrt(near)) * size.y + 0.5, 0, 1)
}

// The fourth lane counts the beats, so each is drawn once.
const trail: Buffer = buffer({ scale: 0.8, float: 16, filter: 'mipmap' }, (p): vec4 => {
  const old = trail.at(p.cell)
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const beat = floor(time * pace() * BEATS) % 64
  const due = abs(beat - old.w) > 0.5 ? 1 : 0
  const keep = max(1 - min(dt, 0.1) * COOL * pace(), 0)
  let r = max(old.x * keep - 0.0004, 0)
  let g = max(old.y * keep - 0.0004, 0)
  let b = max(old.z * keep - 0.0004, 0)
  if (due > 0.5) {
    for (let n = 0; n < LOOPS; n++) {
      const on = outline(x, y, n, 0.00065)
      const from = FROM.at(n)
      const to = TO.at(n)
      const blend = corners.at(vec2(0, n)).z
      r = mix(r, mix(from.x, to.x, blend) * 0.82, on)
      g = mix(g, mix(from.y, to.y, blend) * 0.82, on)
      b = mix(b, mix(from.z, to.z, blend) * 0.82, on)
    }
    for (const finger of pointers) {
      const fx = x - finger.at.x / size.y
      const fy = y - finger.at.y / size.y
      const ring = finger.down * clamp((0.0008 - abs(sqrt(fx * fx + fy * fy) - finger.age * 0.7)) * size.y + 0.5, 0, 1) * clamp(1.5 - finger.age, 0, 1)
      r = mix(r, 0.85, ring)
      g = mix(g, 0.9, ring)
      b = mix(b, 1, ring)
    }
  }
  return vec4(r, g, b, beat)
})

const monitor = picture((p): vec4 => {
  const uv = vec2(p.point.x / size.x, p.point.y / size.y)
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const sharp = trail.sample(uv)
  const soft = trail.sample(uv, 3.2)
  const wash = trail.sample(uv, 5.6)

  // The dark, a little blue toward the middle.
  const ex = uv.x - 0.5
  const ey = uv.y - 0.5
  const mid = clamp(1 - (ex * ex + ey * ey) * 2.6, 0, 1)
  let r = 0.008 + 0.012 * mid + sharp.x + soft.x * 0.55 + wash.x * 0.8
  let g = 0.009 + 0.013 * mid + sharp.y + soft.y * 0.55 + wash.y * 0.8
  let b = 0.02 + 0.032 * mid + sharp.z + soft.z * 0.55 + wash.z * 0.8

  // The loops as they are now, brighter and a little thicker than what they leave.
  for (let n = 0; n < LOOPS; n++) {
    const on = outline(x, y, n, 0.0012)
    const from = FROM.at(n)
    const to = TO.at(n)
    const blend = corners.at(vec2(0, n)).z
    r = mix(r, mix(from.x, to.x, blend) * 0.8 + 0.25, on)
    g = mix(g, mix(from.y, to.y, blend) * 0.8 + 0.25, on)
    b = mix(b, mix(from.z, to.z, blend) * 0.8 + 0.25, on)
  }
  const edge = clamp(1.05 - 0.6 * (ex * ex + ey * ey), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [corners, trail, monitor] })

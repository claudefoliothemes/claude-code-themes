// Pastel Dawn Live. A light theme with almost nothing in it: morning light through frosted glass.
// Soft washes of peach, pink, lavender, and pale sky blue lie in the margins round the chat on a
// near-white ground and drift so slowly that you notice they have moved more than you see them
// move. A pale sun sits low on the left with three hair-thin rings round it, a paler moon is still
// up on the right, and wide bands of brighter light slide across like light through ribbed glass.
// A fine paper grain keeps it from looking like a flat web gradient. A pointer carries a soft pool
// of warm light, and a press lets a ring of color spread out and fade.
// Behind the chat and under the list of sessions everything fades toward white, so dark text
// reads on it.
import { buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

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

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// The ground, and what everything fades toward behind the chat: a warm white.
const PALE_R = 0.992
const PALE_G = 0.984
const PALE_B = 0.978
// The sun, low in the left margin, and the moon, high in the right one.
const SUN_X = -0.535
const SUN_Y = 0.2
const SUN_R = 0.098
const MOON_X = 0.56
const MOON_Y = 0.8
const MOON_R = 0.03

// What a pointer does, on a coarse grid that is read smoothly: x the pool of light under it,
// y the ring of a press.
const touch = buffer({ scale: 0.1, float: 16, filter: 'linear' }, p => {
  let pool = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far2 = dx * dx + dy * dy
    pool = pool + here * exp(-far2 / 0.026)
    const off = sqrt(far2) - 0.03 - finger.age * 0.3
    ring = max(ring, finger.down * exp(-finger.age * 0.85) * (1 - clamp(finger.gone / 0.9, 0, 1)) * exp(-(off * off) / (0.0022 + 0.004 * finger.age)))
  }
  return vec4(min(pool, 1.2), ring, 0, 1)
})

const dawn = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const feel = touch.sample(vec2(u, v))

  // The washes lie on a sheet that bends slowly, so their edges wander instead of staying round.
  const wx = x + 0.15 * sin(v * 2.1 + time * 0.05) + 0.07 * sin(v * 4.3 - time * 0.037 + 1.3)
  const wy = v + 0.13 * sin(x * 1.7 - time * 0.043 + 0.7) + 0.06 * sin(x * 3.7 + time * 0.031 + 2.1)
  // Peach low on the left, where the sun is.
  const ax = wx + 0.57 - 0.07 * sin(time * 0.05)
  const ay = wy - 0.2 - 0.05 * cos(time * 0.041)
  const peach = exp(-(ax * ax) / 0.19 - (ay * ay) / 0.15)
  // Pink above it.
  const bx = wx + 0.63 - 0.06 * sin(time * 0.043 + 2)
  const by = wy - 0.8 - 0.06 * sin(time * 0.052)
  const pink = exp(-(bx * bx) / 0.13 - (by * by) / 0.12)
  // Lavender high on the right.
  const cx = wx - 0.63 - 0.06 * sin(time * 0.047 + 1)
  const cy = wy - 0.8 - 0.05 * cos(time * 0.036)
  const lilac = exp(-(cx * cx) / 0.16 - (cy * cy) / 0.13)
  // Pale blue below it.
  const dx = wx - 0.61 - 0.07 * cos(time * 0.04)
  const dy = wy - 0.22 - 0.06 * sin(time * 0.05 + 3)
  const sky = exp(-(dx * dx) / 0.17 - (dy * dy) / 0.13)
  // And a low band of rose that slides along the foot of the window.
  const ex = wx - 0.25 * sin(time * 0.03)
  const ey = wy + 0.05
  const rose = exp(-(ex * ex) / 0.5 - (ey * ey) / 0.035)

  let r = PALE_R
  let g = PALE_G
  let b = PALE_B
  r = mix(r, 1, peach * 0.92)
  g = mix(g, 0.81, peach * 0.92)
  b = mix(b, 0.67, peach * 0.92)
  r = mix(r, 1, pink * 0.9)
  g = mix(g, 0.73, pink * 0.9)
  b = mix(b, 0.83, pink * 0.9)
  r = mix(r, 0.8, lilac * 0.9)
  g = mix(g, 0.755, lilac * 0.9)
  b = mix(b, 1, lilac * 0.9)
  r = mix(r, 0.7, sky * 0.9)
  g = mix(g, 0.865, sky * 0.9)
  b = mix(b, 1, sky * 0.9)
  r = mix(r, 1, rose * 0.75)
  g = mix(g, 0.77, rose * 0.75)
  b = mix(b, 0.8, rose * 0.75)

  // Light through ribbed glass: wide soft bands of brighter light, sliding slowly.
  const ribs = sin((x * 0.8 + v * 1.9) * 3.4 + 1.2 * sin(v * 1.6 + time * 0.02) + time * 0.045)
  const shine = smoothstep(0.3, 1, ribs) * 0.4
  r = mix(r, 1, shine)
  g = mix(g, 1, shine)
  b = mix(b, 1, shine)

  // The sun: a pale warm disc with a soft glow, and three thin rings round it.
  const sx = x - SUN_X
  const sy = v - SUN_Y - 0.012 * sin(time * 0.07)
  const sd = sqrt(sx * sx + sy * sy)
  const glow = exp(-((sd - SUN_R) * (sd - SUN_R)) / 0.01) * (sd > SUN_R ? 0.5 : 0)
  const disc = smoothstep(SUN_R + 0.004, SUN_R - 0.004, sd)
  const sun = max(disc * 0.92, glow)
  r = mix(r, 1, sun)
  g = mix(g, 0.965, sun)
  b = mix(b, 0.9, sun)
  const hair = 1.3 / size.y
  const rings = smoothstep(hair * 1.6, hair * 0.4, sd > 0.168 ? sd - 0.168 : 0.168 - sd) * 0.8 + smoothstep(hair * 1.6, hair * 0.4, sd > 0.25 ? sd - 0.25 : 0.25 - sd) * 0.62 + smoothstep(hair * 1.6, hair * 0.4, sd > 0.35 ? sd - 0.35 : 0.35 - sd) * 0.45
  // The moon: a small white disc with one ring.
  const mx = x - MOON_X
  const my = v - MOON_Y
  const md = sqrt(mx * mx + my * my)
  const moon = smoothstep(MOON_R + 0.003, MOON_R - 0.003, md) * 0.85 + smoothstep(hair * 1.6, hair * 0.4, md > 0.058 ? md - 0.058 : 0.058 - md) * 0.6
  const white = min(rings + moon, 1)
  r = mix(r, 1, white)
  g = mix(g, 1, white)
  b = mix(b, 1, white)

  // A pointer's pool of warm light, and the ring of a press: lavender at its crest, pink beside it.
  const pool = feel.x * 0.5
  r = mix(r, 1, pool)
  g = mix(g, 0.945, pool)
  b = mix(b, 0.85, pool)
  const ring = clamp(feel.y, 0, 1)
  r = mix(r, mix(1, 0.8, ring), ring * 0.7)
  g = mix(g, mix(0.72, 0.74, ring), ring * 0.7)
  b = mix(b, mix(0.82, 1, ring), ring * 0.7)

  // Behind the chat, and under the list of sessions, everything fades toward white.
  // Along the foot of the window a little more color is let through.
  const calm = 1 - 0.78 * smoothstep(0.24, 0.43, u) * smoothstep(0.93, 0.75, u) * (0.6 + 0.4 * smoothstep(0.0, 0.2, v))
  const fx = u - 0.5
  const fy = v - 0.5
  const frame = calm * (1 - 0.55 * smoothstep(0.25, 0.11, u)) * (1 - 0.1 * (fx * fx + fy * fy))
  // Paper: a fine grain a pixel wide, which also keeps the slow washes from showing steps, and
  // faint fibers lying across.
  const grain = (hash(floor(p.point.x * 2) + 0.5, floor(p.point.y * 2) + 0.5) - 0.5) * 0.016
  const fibers = (noise(p.point.x * 0.22, p.point.y * 1.1) - 0.5) * 0.012
  const paper = grain + fibers
  return vec4(clamp(mix(PALE_R, r, frame) + paper, 0, 1), clamp(mix(PALE_G, g, frame) + paper, 0, 1), clamp(mix(PALE_B, b, frame) + paper, 0, 1), 1)
})

export default shader({ fps: 30, passes: [touch, dawn] })

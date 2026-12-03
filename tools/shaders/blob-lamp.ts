// Blob Lamp. Warm wax rising and sinking in a tall glass of violet liquid, lit from below: blobs
// stretch, meet, merge and part. Every pointer is a blob of its own that the others melt into,
// bigger while pressed.
// Two passes. "cast" is a tiny table of where every blob is, worked out once a frame, so the
// picture does no trigonometry per pixel. Written with plain numbers, so it is cheap on any GPU.
import {
  buffer, clamp, exp, min, mix, picture, pointers, range, shader, sin, size, smoothstep, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// The blobs: where each lives across the window (a share of its width), how big it is (a share of
// the window's shorter side), how fast it rises and falls, and where in its cycle it starts.
const BLOBS = 11
const HOME = [0.06, 0.17, 0.29, 0.41, 0.52, 0.63, 0.74, 0.85, 0.95, 0.23, 0.69]
const GIRTH = [0.085, 0.06, 0.075, 0.05, 0.07, 0.055, 0.08, 0.06, 0.07, 0.045, 0.05]
const PACE = [0.031, 0.043, 0.027, 0.05, 0.036, 0.047, 0.029, 0.052, 0.034, 0.061, 0.057]
const START = [0.3, 2.1, 4.4, 1.2, 3.3, 5.2, 0.9, 2.8, 4, 5.9, 1.7]

// One texel a blob: its middle (x, y, in points) and its radius squared.
const cast: Buffer = buffer({ size: [BLOBS, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const who = p.cell.x
  const side = min(size.x, size.y)
  let cx = 0
  let cy = 0
  let r = 0
  for (const n of range(BLOBS)) {
    if (who > n - 0.5 && who < n + 0.5) {
      r = side * GIRTH[n]!
      cx = size.x * HOME[n]! + side * 0.035 * sin(time * PACE[n]! * 2.3 + START[n]! * 2)
      cy = size.y * (0.5 + 0.47 * sin(time * PACE[n]! + START[n]!))
    }
  }
  return vec4(cx, cy, r * r, 1)
})

const lamp = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const side = min(size.x, size.y)

  // The wax is wherever this sum passes 1: each blob adds a lot near itself and a little far off,
  // so two that come close run together.
  let wax = 0
  for (const n of range(BLOBS)) {
    const blob = cast.at(vec2(n, 0))
    const dx = x - blob.x
    // Blobs are a little taller than wide, as rising wax is.
    const dy = (y - blob.y) * 0.82
    wax = wax + blob.z / (dx * dx + dy * dy + 1)
  }
  // Wax pooled at the foot of the lamp, and a thinner skin under its cap.
  wax = wax + clamp(1.3 - y / (side * 0.075), 0, 1.3) + clamp(1.15 - (size.y - y) / (side * 0.04), 0, 1.15)
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.5, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const r = side * (0.05 + 0.035 * finger.down) * here
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    wax = wax + (r * r) / (dx * dx + dy * dy + 1)
  }

  const inside = smoothstep(0.94, 1.02, wax)
  const halo = smoothstep(0.3, 0.98, wax)
  const core = clamp((wax - 1) * 0.5, 0, 1)
  const rim = inside * (1 - smoothstep(1.02, 1.3, wax))
  const height = clamp(y / size.y, 0, 1)
  // The bulb in the base: its light is strongest at the foot and reaches about a third of the way up.
  const bulb = exp(-height / 0.34)

  // The liquid: deep violet, warmer near the bulb, glowing a little around each blob.
  let red = mix(0.2, 0.055, height) + 0.3 * bulb + 0.34 * halo
  let green = mix(0.035, 0.02, height) + 0.07 * bulb + 0.05 * halo
  let blue = mix(0.2, 0.15, height) + 0.06 * bulb + 0.2 * halo
  // The wax: yellow-orange where the bulb heats it, deepening to red-orange as it climbs and cools,
  // brighter in the middle of a blob and along its lit edge.
  red = mix(red, mix(1, 0.93, height) + 0.03 * rim, inside)
  green = mix(green, mix(0.74, 0.3, height) + 0.2 * core + 0.12 * rim, inside)
  blue = mix(blue, mix(0.26, 0.2, height) + 0.3 * core + 0.1 * rim, inside)
  // The glass darkens toward the sides.
  const across = x / size.x - 0.5
  const glass = 1 - 1.1 * across * across
  return vec4(clamp(red * glass, 0, 1), clamp(green * glass, 0, 1), clamp(blue * glass, 0, 1), 1)
})

export default shader({ fps: 30, passes: [cast, lamp] })

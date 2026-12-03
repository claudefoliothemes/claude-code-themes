// Deep Space. A nebula in violet, rose and teal drifting behind three depths of stars, with a
// ringed planet low at the right. Every pointer bends the stars away from itself like a lens, and
// a press sends a ring of light out through the dust.
// One pass, plain numbers. The nebula is two layers of smooth noise that move very slowly.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = fract(x)
  const fy = fract(y)
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ux), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux), uy)
}

const space = picture(p => {
  const w = size.x
  const h = size.y
  // A pointer is a lens: everything behind it is read from a little further out.
  let x = p.point.x
  let y = p.point.y
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = p.point.x - finger.at.x
    const dy = p.point.y - finger.at.y
    const d2 = dx * dx + dy * dy
    const lens = here * (30 + 24 * finger.down) * exp(-d2 / 20000) / sqrt(d2 + 900)
    x = x + dx * lens
    y = y + dy * lens
    ring = max(ring, finger.down * exp(-finger.age * 1.4) * clamp(1 - abs(sqrt(d2) - finger.age * 480) / 40, 0, 1))
  }

  // The nebula: a broad cloud shaped by slow noise, thicker in a band from lower left to upper right.
  const drift = time * 0.012
  const cloud = noise(x / 330 + drift, y / 330 - drift * 0.6) * 0.65 + noise(x / 120 - drift, y / 120 + 9) * 0.35
  const band = exp(-((y / h - 0.25 - 0.55 * (x / w)) * (y / h - 0.25 - 0.55 * (x / w))) / 0.09)
  const dust = smoothstep(0.34, 0.78, cloud) * (0.35 + 0.65 * band)
  const tint = noise(x / 520 + 4, y / 520 + drift * 2)
  let red = 0.012 + dust * mix(0.42, 0.1, tint)
  let green = 0.014 + dust * mix(0.12, 0.34, tint)
  let blue = 0.04 + dust * mix(0.5, 0.42, tint)
  // Brighter knots where the cloud is thickest, and the ring of a press lighting the dust.
  const knot = smoothstep(0.7, 0.95, cloud) * band
  red = red + knot * 0.3 + ring * dust * 0.8
  green = green + knot * 0.18 + ring * dust * 0.7
  blue = blue + knot * 0.26 + ring * (0.1 + dust)

  // Stars in three depths: one to a cell, most cells empty, the near ones bigger with a soft glow.
  const stars = (cell: number, seed: number, bright: number, big: number) => {
    const col = floor(x / cell)
    const row = floor(y / cell)
    const there = hash(col + seed, row + 3) > 0.62 ? 1 : 0
    const dx = x - (col + 0.15 + 0.7 * hash(col, row + seed)) * cell
    const dy = y - (row + 0.15 + 0.7 * hash(row, col + seed * 5)) * cell
    const d = sqrt(dx * dx + dy * dy)
    const twinkle = 0.75 + 0.25 * sin(time * (0.5 + hash(col, row)) + 6.28 * hash(row, col))
    const light = there * bright * twinkle * (clamp(1.2 - d / big, 0, 1) + 0.3 * exp(-d / (big * 2.2)))
    const warm = hash(col + 9, row + seed)
    red = red + light * (0.8 + 0.2 * warm)
    green = green + light * 0.86
    blue = blue + light * (1 - 0.25 * warm)
  }
  stars(34, 3, 0.5, 0.9)
  stars(64, 19, 0.8, 1.4)
  stars(150, 41, 1.1, 2.6)

  // The planet: a banded ball lit from the upper left, and its ring, seen at a tilt.
  const px = x - w * 0.83
  const py = y - h * 0.2
  const pr = min(w, h) * 0.13
  const pd = sqrt(px * px + py * py)
  const ball = clamp(pr - pd + 0.5, 0, 1)
  const lightSide = clamp(0.6 + (py - px) / (pr * 1.9), 0.08, 1)
  const stripes = 0.5 + 0.5 * sin((py + px * 0.25) / pr * 9 + 2 * noise(px / pr * 2, 4))
  // The ring is an ellipse; the part behind the ball is hidden.
  const rx = (px * 0.94 + py * 0.34) / (pr * 2.1)
  const ry = (py * 0.94 - px * 0.34) / (pr * 0.42)
  const rd = sqrt(rx * rx + ry * ry)
  const ringBand = rd > 0.62 && rd < 1 ? 0.55 + 0.45 * sin(rd * 40) : 0
  const behind = ry > 0 && pd < pr ? 0 : 1
  const ringLight = ringBand * behind * 0.75
  red = mix(red, mix(0.5, 0.92, stripes) * lightSide, ball) + ringLight * 0.85
  green = mix(green, mix(0.3, 0.62, stripes) * lightSide, ball) + ringLight * 0.72
  blue = mix(blue, mix(0.42, 0.5, stripes) * lightSide, ball) + ringLight * 0.6
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [space] })

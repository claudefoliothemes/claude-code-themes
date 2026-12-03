// Snow Night. Snow falls in three depths over pine hills and a cabin with one lit window, under a
// moon. Every pointer is a breath of wind: the flakes swirl away from it, further while pressed.
// One pass, plain numbers, cheap on any GPU.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const night = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y

  // The sky: deep blue, paler toward the hills, with a moon and its halo at the upper left.
  const up = clamp(y / h, 0, 1)
  let red = mix(0.13, 0.025, up)
  let green = mix(0.17, 0.045, up)
  let blue = mix(0.3, 0.12, up)
  const mx = x - w * 0.16
  const my = y - h * 0.82
  const moonAt = sqrt(mx * mx + my * my)
  const halo = 0.2 * exp(-moonAt / (h * 0.16))
  const moon = clamp((h * 0.045 - moonAt) * 0.7, 0, 1)
  red = red + halo + moon * 0.85
  green = green + halo + moon * 0.86
  blue = blue + halo * 1.2 + moon * 0.8
  // A few stars, steady, away from the moon.
  const sx = floor(x / 46)
  const sy = floor(y / 46)
  const sdx = x - (sx + 0.2 + 0.6 * hash(sx, sy)) * 46
  const sdy = y - (sy + 0.2 + 0.6 * hash(sy + 3, sx)) * 46
  const star = hash(sx + 9, sy + 4) > 0.82 && up > 0.4 ? clamp(1.4 - sqrt(sdx * sdx + sdy * sdy), 0, 1) : 0
  red = red + star * 0.7
  green = green + star * 0.75
  blue = blue + star * 0.85

  // Two ridges of snowy hill, the far one hazier, each with a row of pines along its crest.
  const hill = (base: number, swell: number, seed: number, pineTall: number, lightness: number) => {
    const crest = h * (base + swell * sin(x * 0.0031 + seed) + swell * 0.4 * sin(x * 0.0083 + seed * 2.3))
    // Pines: one every so often, a stack of three tiers that narrow toward the tip.
    const lane = 34 + pineTall * 0.4
    const slot = floor(x / lane)
    const tall = pineTall * (0.55 + 0.6 * hash(slot, seed * 10 + 1)) * (hash(slot + 4, seed * 10 + 2) > 0.35 ? 1 : 0)
    const off = abs(x - (slot + 0.5) * lane)
    const rise = (y - crest + 6) / max(tall, 1)
    const wide = (1 - rise) * (0.55 + 0.45 * fract(rise * 3)) * tall * 0.3
    const pine = rise > 0 && rise < 1 && off < wide ? 1 : 0
    const snowOnPine = pine * (off < wide * 0.5 && fract(rise * 3) > 0.6 ? 1 : 0)
    const ground = clamp(crest - y + 0.5, 0, 1)
    // Snow on the ground is lighter along the crest and bluer below it.
    const depth = clamp((crest - y) / (h * 0.2), 0, 1)
    red = mix(red, mix(0.62, 0.3, depth) * lightness, ground)
    green = mix(green, mix(0.68, 0.37, depth) * lightness, ground)
    blue = mix(blue, mix(0.84, 0.56, depth) * lightness, ground)
    red = mix(red, mix(0.05, 0.6, snowOnPine) * lightness, pine)
    green = mix(green, mix(0.1, 0.66, snowOnPine) * lightness, pine)
    blue = mix(blue, mix(0.12, 0.8, snowOnPine) * lightness, pine)
  }
  hill(0.3, 0.035, 1.7, 60, 0.72)
  hill(0.17, 0.045, 4.2, 96, 1)

  // The cabin on the near hill: a dark wall, a snowy roof, and a window that glows.
  const cx = x - w * 0.74
  const cy = y - h * 0.215
  const wall = abs(cx) < 46 && cy > 0 && cy < 46 ? 1 : 0
  const roof = cy >= 46 && cy < 80 && abs(cx) < 58 - (cy - 46) * 1.6 ? 1 : 0
  red = mix(red, 0.12, wall)
  green = mix(green, 0.09, wall)
  blue = mix(blue, 0.1, wall)
  red = mix(red, 0.8, roof)
  green = mix(green, 0.85, roof)
  blue = mix(blue, 0.95, roof)
  const pane = abs(cx + 12) < 11 && abs(cy - 22) < 11 ? 1 : 0
  const flicker = 0.92 + 0.08 * sin(time * 2.1)
  const glow = 0.45 * exp(-((cx + 12) * (cx + 12) + (cy - 22) * (cy - 22)) / 5200) * flicker
  red = mix(red, 1, pane) + glow
  green = mix(green, 0.8, pane) + glow * 0.62
  blue = mix(blue, 0.42, pane) + glow * 0.22

  // Wind from the pointers: flakes are pushed away, so the snow is read a little back toward each.
  let pushX = 0
  let pushY = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d2 = dx * dx + dy * dy
    const shove = here * (70 + 90 * finger.down) * exp(-d2 / 26000) / sqrt(d2 + 400)
    pushX = pushX + dx * shove
    pushY = pushY + dy * shove
  }

  // Snow: one flake to a cell, in three depths. Near flakes are bigger, faster and brighter.
  let snow = 0
  const fall = (cell: number, speed: number, seed: number, bright: number) => {
    const fx = x - pushX + 18 * sin(time * 0.45 + y * 0.006 + seed) + time * speed * 0.18
    const fy = y - pushY + time * speed
    const col = floor(fx / cell)
    const row = floor(fy / cell)
    const there = hash(col + seed, row) > 0.38 ? 1 : 0
    const dx = fx - (col + 0.2 + 0.6 * hash(col, row + seed)) * cell
    const dy = fy - (row + 0.2 + 0.6 * hash(row, col + seed * 3)) * cell
    const r = cell * (0.045 + 0.06 * hash(col + 1, row + 2))
    snow = snow + there * bright * clamp(1.15 - sqrt(dx * dx + dy * dy) / r, 0, 1)
  }
  fall(30, 34, 3, 0.4)
  fall(46, 58, 17, 0.7)
  fall(72, 92, 31, 1)
  const flake = clamp(snow, 0, 1)
  return vec4(clamp(mix(red, 0.95, flake), 0, 1), clamp(mix(green, 0.97, flake), 0, 1), clamp(mix(blue, 1, flake), 0, 1), 1)
})

export default shader({ fps: 30, passes: [night] })

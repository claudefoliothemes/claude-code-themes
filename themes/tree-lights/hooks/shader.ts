// Tree Lights. A tall Christmas tree at night, strung with coloured lights that glow and fade
// each at its own pace, a star at the top, and snow falling past. Every pointer warms the lights
// near it to gold, and a press sends a wave out through the tree that lights every bulb it passes.
// One pass, plain numbers, cheap on any GPU.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const tree = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y

  // What the pointers add here: warmth nearby, and a press's wave.
  let near = 0
  let wave = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d = sqrt(dx * dx + dy * dy)
    near = max(near, here * exp(-(d * d) / 26000))
    wave = max(wave, finger.down * exp(-finger.age * 1.3) * clamp(1 - abs(d - finger.age * 520) / 60, 0, 1))
  }

  // Night behind the tree: deep blue, a little lighter low down, with a snowy floor.
  const up = clamp(y / h, 0, 1)
  let red = mix(0.07, 0.02, up)
  let green = mix(0.1, 0.035, up)
  let blue = mix(0.2, 0.09, up)
  const floorLine = h * 0.09 + 10 * sin(x * 0.004)
  const onFloor = clamp(floorLine - y + 0.5, 0, 1)
  red = mix(red, 0.5, onFloor)
  green = mix(green, 0.56, onFloor)
  blue = mix(blue, 0.72, onFloor)

  // The tree: five tiers, each a triangle with a ragged hem, wider toward the ground.
  const midX = w * 0.5
  const foot = h * 0.1
  const tall = h * 0.8
  const off = abs(x - midX)
  let inTree = 0
  let shade = 0
  for (const n of range(5)) {
    const low = foot + tall * (0.17 * n)
    const high = foot + tall * (0.17 * n + 0.34)
    const reach = tall * (0.34 - 0.052 * n)
    const t = (y - low) / (high - low)
    const hem = 10 * fract(x / 26 + n * 0.37)
    const wide = reach * (1 - t) + (t < 0.12 ? hem : 0)
    if (t > 0 && t < 1 && off < wide) {
      inTree = 1
      shade = 0.55 + 0.45 * (1 - off / max(wide, 1)) - 0.25 * t
    }
  }
  const trunk = abs(x - midX) < tall * 0.03 && y > foot - tall * 0.05 && y < foot + 4 ? 1 : 0
  red = mix(red, 0.2, trunk)
  green = mix(green, 0.12, trunk)
  blue = mix(blue, 0.08, trunk)
  const needle = 0.85 + 0.3 * hash(floor(x / 5), floor(y / 7))
  red = mix(red, 0.02 * needle + 0.03 * shade, inTree)
  green = mix(green, 0.1 * needle + 0.2 * shade, inTree)
  blue = mix(blue, 0.07 * needle + 0.1 * shade, inTree)

  // The lights: one bulb to a cell of the tree, each one of four colours, glowing and fading at
  // its own slow pace. A bulb shows only where the tree is.
  const cell = 54
  const cy = floor(y / cell)
  // Every other row sits half a cell along, so the bulbs do not line up in columns.
  const shift = fract(cy * 0.5) > 0.25 ? 0.5 : 0
  const cx = floor(x / cell + shift)
  const bx = (cx - shift + 0.36 + 0.28 * hash(cx, cy)) * cell
  const by = (cy + 0.36 + 0.28 * hash(cy + 7, cx)) * cell
  // Is the bulb's own place on the tree? Asked of the same five tiers.
  let bulbOnTree = 0
  for (const n of range(5)) {
    const low = foot + tall * (0.17 * n)
    const high = foot + tall * (0.17 * n + 0.34)
    const t = (by - low) / (high - low)
    if (t > 0.04 && t < 0.96 && abs(bx - midX) < tall * (0.34 - 0.052 * n) * (1 - t) - 8) bulbOnTree = 1
  }
  const kind = floor(hash(cx + 3, cy + 5) * 4)
  const pace = 0.25 + 0.5 * hash(cx + 11, cy + 2)
  const breathe = 0.55 + 0.45 * sin(time * pace * 2 + 6.28 * hash(cx, cy + 9))
  const lit = bulbOnTree * clamp(breathe + near * 0.8 + wave, 0, 1.4)
  const dx = x - bx
  const dy = y - by
  const d = sqrt(dx * dx + dy * dy)
  const bulb = clamp(1.4 - d / 4.2, 0, 1)
  // The halo ends before the edge of the bulb's cell, so no cell shows as a square.
  const reach = clamp(1 - d / 19, 0, 1)
  const halo = reach * reach * 0.9
  // Red, gold, green, blue; a pointer nearby turns them all toward gold.
  const br = mix(kind < 0.5 ? 1 : kind < 1.5 ? 1 : kind < 2.5 ? 0.25 : 0.3, 1, near)
  const bg = mix(kind < 0.5 ? 0.22 : kind < 1.5 ? 0.78 : kind < 2.5 ? 0.95 : 0.55, 0.85, near)
  const bb = mix(kind < 0.5 ? 0.2 : kind < 1.5 ? 0.25 : kind < 2.5 ? 0.4 : 1, 0.45, near)
  const shine = lit * (bulb + halo)
  red = red + br * shine
  green = green + bg * shine
  blue = blue + bb * shine

  // The star at the top, with four soft points and a glow.
  const sx = x - midX
  const sy = y - (foot + tall * 1.03)
  const sd = sqrt(sx * sx + sy * sy)
  const points = clamp(1 - (abs(sx) * abs(sy)) / 60 - sd / 46, 0, 1)
  const star = clamp(points * 1.6 + exp(-sd / 30) * (0.5 + 0.2 * sin(time * 1.3)), 0, 1.5)
  red = red + star
  green = green + star * 0.86
  blue = blue + star * 0.45

  // Snow in two depths, drifting down and a little sideways.
  let snow = 0
  const fall = (size0: number, speed: number, seed: number, bright: number) => {
    const fx = x + 16 * sin(time * 0.4 + y * 0.007 + seed) + time * speed * 0.15
    const fy = y + time * speed
    const col = floor(fx / size0)
    const row = floor(fy / size0)
    const there = hash(col + seed, row) > 0.45 ? 1 : 0
    const qx = fx - (col + 0.2 + 0.6 * hash(col, row + seed)) * size0
    const qy = fy - (row + 0.2 + 0.6 * hash(row, col + seed * 3)) * size0
    snow = snow + there * bright * clamp(1.15 - sqrt(qx * qx + qy * qy) / (size0 * 0.07), 0, 1)
  }
  fall(40, 40, 5, 0.5)
  fall(66, 70, 23, 0.9)
  const flake = clamp(snow, 0, 1)
  return vec4(clamp(mix(red, 0.95, flake), 0, 1), clamp(mix(green, 0.97, flake), 0, 1), clamp(mix(blue, 1, flake), 0, 1), 1)
})

export default shader({ fps: 30, passes: [tree] })

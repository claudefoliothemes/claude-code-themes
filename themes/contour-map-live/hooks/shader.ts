// Contour Map Live. A topographic map that is alive. The land is a height field: a few layers of
// smooth noise that drift very slowly, with hills set where the art has room, beside the chat and
// along the bottom, and low ground behind the chat. A line is drawn wherever the land crosses a
// level, the same width everywhere, and every fifth one is an index line, heavier and brighter.
// The lines take their color from their height: deep teal in the valleys, cyan and blue on the
// slopes, and warm gold and orange on the highest ground. Between the lines the land is shaded a
// little, lit from the upper left, so it reads as land.
// The map has its furniture: a faint survey grid with small crosses, a mark on every summit that
// follows the real top of its hill as the land moves, short ticks that point downhill from the
// index lines, and a scale bar and a north arrow at the lower left.
// Under a pointer the ground swells, so the lines bend round it like a hill, and the lines near it
// brighten. A press sends a ring of height out across the map, like a survey ping, and the index
// lines flash as it passes.
import { abs, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// Lines to one unit of height, and how many lines from one index line to the next.
const LEVELS = 22
const INDEX = 5

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
// A layer of noise, smooth enough that a line drawn through it has no corners: its value (x) and
// how fast it rises across and up (y, z), worked out with it so the land is only asked once.
const noise = (x: number, y: number) => {
  const i = floor(x)
  const j = floor(y)
  const u = x - i
  const v = y - j
  const s = u * u * u * (u * (u * 6 - 15) + 10)
  const t = v * v * v * (v * (v * 6 - 15) + 10)
  const a = hash(i, j)
  const b = hash(i + 1, j)
  const c = hash(i, j + 1)
  const d = hash(i + 1, j + 1)
  return vec4(mix(mix(a, b, s), mix(c, d, s), t), 30 * u * u * (u - 1) * (u - 1) * mix(b - a, d - c, t), 30 * v * v * (v - 1) * (v - 1) * mix(c - a, d - b, s), 0)
}
const line = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const wx = bx - ax
  const wy = by - ay
  const t = clamp(((x - ax) * wx + (y - ay) * wy) / (wx * wx + wy * wy), 0, 1)
  const dx = x - ax - wx * t
  const dy = y - ay - wy * t
  return sqrt(dx * dx + dy * dy)
}

// Hills: across, up, how tall, and how broad. The first seven have a summit mark; the last is the
// low ground behind the chat.
const SUMMITS = 7
const HILLS = table([
  [-0.555, 0.735, 0.52, 0.17],
  [0.555, 0.61, 0.54, 0.165],
  [-0.47, 0.315, 0.36, 0.13],
  [0.5, 0.2, 0.36, 0.13],
  [-0.83, 0.5, 0.32, 0.16],
  [0.03, 0.02, 0.3, 0.19],
  [-0.3, 0.07, 0.2, 0.11],
  [0.02, 0.63, -0.2, 0.3],
])
const hillX = (i: number) => 0.03 * sin(time * 0.05 + i * 1.7)
const hillY = (i: number) => 0.025 * cos(time * 0.043 + i * 2.9)
// How far the broad layers of noise pull a hill out of round, across and up.
const PULL_X = 0.15
const PULL_Y = 0.2

// The land at a spot: its height (x) and how fast it rises across and up (y, z). Each layer of
// noise drifts its own way, so the land changes shape instead of sliding past. Each hill wanders a
// little and breathes, and the two broad layers pull the hills out of round.
const land = (x: number, y: number) => {
  const a = noise(x * 1.3 + 3.1 + time * 0.006, y * 1.3 + 1.7 - time * 0.004)
  const b = noise((x * 0.8 + y * 0.6) * 2.7 + 9.2 - time * 0.007, (y * 0.8 - x * 0.6) * 2.7 + time * 0.005)
  const c = noise((x * 0.6 - y * 0.8) * 5.6 + 4.4, (y * 0.6 + x * 0.8) * 5.6 + time * 0.008)
  const ax = 1.3 * a.y
  const ay = 1.3 * a.z
  const bx = 2.16 * b.y - 1.62 * b.z
  const by = 1.62 * b.y + 2.16 * b.z
  let h = 0.2 + 0.26 * a.x + 0.13 * b.x + 0.045 * c.x
  let hx = 0.26 * ax + 0.13 * bx + 0.045 * (3.36 * c.y + 4.48 * c.z)
  let hy = 0.26 * ay + 0.13 * by + 0.045 * (3.36 * c.z - 4.48 * c.y)
  const px = x + PULL_X * (b.x - 0.5)
  const py = y + PULL_Y * (a.x - 0.5)
  for (const i of range(8)) {
    const k = HILLS.at(i)
    const dx = px - k.x - hillX(i)
    const dy = py - k.y - hillY(i)
    const part = k.z * (1 + 0.1 * sin(time * 0.031 + i * 2.3)) * exp(-(dx * dx + dy * dy) / (k.w * k.w))
    const q = (-2 * part) / (k.w * k.w)
    h = h + part
    hx = hx + q * (dx * (1 + PULL_X * bx) + dy * PULL_Y * ax)
    hy = hy + q * (dx * PULL_X * by + dy * (1 + PULL_Y * ay))
  }
  return vec4(h, hx, hy, 0)
}

// What the pointers do to the land at a spot, as height and rise like the land itself (x, y, z): a
// swell under each, and the ring a press sends out. And the light they add to the lines there (w).
const touch = (x: number, y: number) => {
  let h = 0
  let hx = 0
  let hy = 0
  let light = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = x - (finger.at.x - MIDDLE * size.x) / size.y
    const dy = y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy) + 0.00001
    const off = far - finger.age * 0.5
    const swell = here * 0.16 * exp(-(far * far) / 0.014)
    const wave = finger.down * 0.075 * exp(-finger.age * 1.2) * exp(-(off * off) / 0.0012)
    const pull = (-2 * swell) / 0.014 - (2 * wave * off) / (0.0012 * far)
    h = h + swell + wave
    hx = hx + pull * dx
    hy = hy + pull * dy
    light = light + here * exp(-(far * far) / 0.03) + 2 * finger.down * exp(-finger.age * 1.2) * exp(-(off * off) / 0.003)
  }
  return vec4(h, hx, hy, light)
}

// One texel a summit: where the top of its hill really is right now (x, y) and how high (z). It
// starts from the hill's own middle and climbs, a few short steps, to where the land stops rising.
const peaks: Buffer = buffer({ size: [SUMMITS, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const k = HILLS.at(p.cell.x)
  let x = k.x + hillX(p.cell.x)
  let y = k.y + hillY(p.cell.x)
  for (const n of range(10)) {
    const at = land(x, y)
    const step = 0.024 - 0.001 * n
    x = x + clamp(at.y * step, -0.025, 0.025)
    y = y + clamp(at.z * step, -0.025, 0.025)
  }
  return vec4(x, y, land(x, y).x, 1)
})

// The whole map's land, worked out on a coarse grid each frame and read between its points: the
// height (x), how fast it rises across and up (y, z), and the pointers' light (w), with what the
// pointers do to the land added in. The
// land is smooth, so a grid this fine places every line to a fraction of a point.
const field: Buffer = buffer({ size: [560, 350], float: 32, filter: 'linear' }, (p): vec4 => {
  const x = ((p.uv.x - MIDDLE) * size.x) / size.y
  const earth = land(x, p.uv.y)
  const hand = touch(x, p.uv.y)
  return vec4(earth.x + hand.x, earth.y + hand.y, earth.z + hand.z, hand.w)
})

// The parts of the map that never move, drawn once: the survey grid and its crosses (x), the scale
// bar and the north arrow (y), and a patch of clear ground kept under those two (z).
const sheet = buffer({ scale: 1, once: true, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  const point = 1 / size.y
  // Faint lines an eighth of the height apart, with a small cross where two meet.
  const GRID = 0.125
  const toX = (abs(fract(x / GRID + 0.5) - 0.5) * GRID) / point
  const toY = (abs(fract(y / GRID + 0.5) - 0.5) * GRID) / point
  const grid = max(clamp(1 - toX, 0, 1), clamp(1 - toY, 0, 1)) * 0.1
  const cross = clamp(1.3 - min(toX, toY), 0, 1) * (max(toX, toY) < 7 ? 0.9 : 0)
  // The bar, at the lower left beside the chat: four lengths, filled and open by turns, with a
  // tick at each joint.
  const bx = x - (0.186 - MIDDLE) * wide
  const by = y - 0.062
  const bar = max(abs(bx - 0.1) - 0.1, abs(by) - 0.0034)
  const full = bar < 0 && fract(floor(bx / 0.05) * 0.5) < 0.25 ? 0.8 : 0
  const rim = clamp(1 - abs(bar) / point, 0, 1)
  const joint = abs(fract(bx / 0.05 + 0.5) - 0.5) * 0.05
  const post = bx > -0.002 && bx < 0.202 && by > 0 && by < 0.0115 ? clamp(1 - joint / point, 0, 1) : 0
  // The arrow: a shaft, a head whose left half is filled, a ring at its foot, and an N on top.
  const ax = bx - 0.016
  const shaft = clamp(1 - line(ax, by, 0, 0.05, 0, 0.112) / point, 0, 1)
  const head = max(abs(ax) * 0.94 + (by - 0.142) * 0.342, 0.108 - by)
  const arrow = max(clamp(1 - abs(head) / point, 0, 1), head < 0 && ax < 0 ? 0.8 : 0)
  const foot = clamp(1 - abs(sqrt(ax * ax + (by - 0.044) * (by - 0.044)) - 0.006) / point, 0, 1)
  const letter = clamp(1.1 - min(min(line(ax, by, -0.0065, 0.153, -0.0065, 0.172), line(ax, by, -0.0065, 0.172, 0.0065, 0.153)), line(ax, by, 0.0065, 0.153, 0.0065, 0.172)) / point, 0, 1)
  const sign = max(max(max(full, rim), max(post, shaft)), max(max(arrow, foot), letter))
  // Clear ground: round the bar, and round the arrow.
  const overBar = max(abs(bx - 0.1) - 0.1, abs(by - 0.003) - 0.004)
  const overArrow = max(abs(ax) - 0.004, abs(by - 0.108) - 0.064)
  const patch = max(smoothstep(0.03, 0.012, overBar), smoothstep(0.03, 0.012, overArrow))
  return vec4(min(grid + cross, 1), sign, patch, 1)
})

// The ink a line at this height is drawn in.
const ink = (h: number) => {
  const a = smoothstep(0.22, 0.46, h)
  const b = smoothstep(0.46, 0.66, h)
  const c = smoothstep(0.66, 0.84, h)
  const d = smoothstep(0.88, 1.04, h)
  return vec4(
    mix(mix(mix(mix(0.03, 0.1, a), 0.3, b), 1, c), 1, d),
    mix(mix(mix(mix(0.52, 0.84, a), 0.54, b), 0.76, c), 0.48, d),
    mix(mix(mix(mix(0.5, 0.9, a), 1, b), 0.3, c), 0.14, d),
    1,
  )
}

const map = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const y = v
  const point = 1 / size.y

  // The land here and which way it rises.
  const earth = field.sample(vec2(u, v))
  const slope = sqrt(earth.y * earth.y + earth.z * earth.z)
  const fixed = sheet.sample(vec2(u, v))

  // The nearest line, and how far off it is across the ground, in points. Dividing by the slope is
  // what keeps a line one width on steep ground and gentle.
  const level = earth.x * LEVELS
  const n = floor(level + 0.5)
  const dist = abs(level - n) / LEVELS / max(slope, 0.03) / point
  const isIndex = abs(n - INDEX * floor(n / INDEX + 0.5)) < 0.5 ? 1 : 0
  const hue = ink(n / LEVELS)
  const core = clamp(mix(0.85, 1.45, isIndex) - dist, 0, 1) * mix(0.84, 1.2, isIndex)
  const glow = exp(-dist / mix(2.8, 5.5, isIndex)) * mix(0.13, 0.25, isIndex)
  // Near a pointer the lines brighten, and where the ring of a press is passing they flash, the
  // index lines most.
  let lines = (core + glow) * (1 + earth.w * (1.1 + 1.6 * isIndex))

  // Ticks that point downhill from the index lines. The map is cut into squares; each asks whether an
  // index line passes near its middle, and if one does, draws a short stroke from the line downhill.
  const SQUARE = 0.056
  const sx = floor(x / SQUARE)
  const sy = floor(y / SQUARE)
  const mx = (sx + 0.5 + 0.2 * (hash(sx + 40, sy + 7) - 0.5)) * SQUARE
  const my = (sy + 0.5 + 0.2 * (hash(sx + 3, sy + 51) - 0.5)) * SQUARE
  const there = field.sample(vec2(mx / wide + MIDDLE, my))
  const steep = sqrt(there.y * there.y + there.z * there.z) + 0.0001
  const away = (there.x - (floor((there.x * LEVELS) / INDEX + 0.5) * INDEX) / LEVELS) / steep
  const fx = x - mx + (there.y / steep) * away
  const fy = y - my + (there.z / steep) * away
  const down = clamp(-(fx * there.y + fy * there.z) / steep, 0.001, 0.0095)
  const ox = fx + (there.y / steep) * down
  const oy = fy + (there.z / steep) * down
  lines = lines + (abs(away) < SQUARE * 0.25 ? clamp(1 - sqrt(ox * ox + oy * oy) / point, 0, 1) * 0.5 : 0)

  // A mark on the summit nearest here: a small triangle in a ring, blinking slowly.
  let far = 9
  let tx = 0
  let ty = 0
  let which = 0
  for (const i of range(SUMMITS)) {
    const top = peaks.at(vec2(i, 0))
    const dx = x - top.x
    const dy = y - top.y
    const d = dx * dx + dy * dy
    if (d < far) {
      far = d
      tx = dx
      ty = dy
      which = i
    }
  }
  const ring = clamp(1.1 - abs(sqrt(far) - 0.019) / point, 0, 1)
  const flag = clamp(0.8 - (max(abs(tx) * 0.866 + ty * 0.5, -ty) - 0.0042) / point, 0, 1)
  const mark = (ring * 0.85 + flag) * (0.72 + 0.28 * sin(time * 1.4 + which * 2.1))

  // The land between the lines: a shade lighter the higher it is, lit from the upper left. Then the
  // lines in their ink, the summit mark paler, and the grid, the bar, and the arrow in a cool white.
  const band = floor(level) / LEVELS
  const wash = (0.02 + 0.08 * band * band) * (0.35 + 1.3 * clamp(0.5 + 0.085 * (earth.y - earth.z), 0, 1))
  const drawn = (wash + lines) * (1 - 0.86 * fixed.z)
  const pale = fixed.x * 0.29 + fixed.y * 0.78
  let r = 0.007 + hue.x * drawn + mix(hue.x, 1, 0.45) * mark + pale * 0.62
  let g = 0.012 + hue.y * drawn + mix(hue.y, 1, 0.45) * mark + pale * 0.86
  let b = 0.022 + hue.z * drawn + mix(hue.z, 1, 0.45) * mark + pale * 0.92

  // Quiet behind the chat, darker toward the corners, with a fine grain.
  const calm = 1 - 0.62 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.8 * (ex * ex + ey * ey))
  const grain = (hash(p.point.x * 1.31 + 11, p.point.y * 1.17 + 5) - 0.5) * 0.014
  r = (r * frame * 1.25) / (1 + r * frame * 0.42)
  g = (g * frame * 1.25) / (1 + g * frame * 0.42)
  b = (b * frame * 1.25) / (1 + b * frame * 0.42)
  return vec4(clamp(r + grain, 0, 1), clamp(g + grain, 0, 1), clamp(b + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [peaks, field, sheet, map] })

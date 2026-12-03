// Digital Rain Live. Columns of green code fall in three depths: mirrored katakana, digits and a
// few letters and marks, each stream a white head with a glow and a long fading tail whose glyphs
// change as they fall. Every pointer lights the code around itself, and a press sends a ring out
// through the rain that lights every glyph it crosses.
// A shader has no font, so each glyph is a 5 by 7 shape kept as numbers in a table (drawn by hand
// in ./glyphs/rain-glyphs.mjs, which writes the table below) and read with smoothing, so the
// strokes come out rounded instead of blocky. One pass, plain numbers.
import { abs, clamp, exp, floor, fract, max, picture, pointers, shader, size, smoothstep, sqrt, table, time, vec4 } from 'claude-code/shader'

// glyph table: start
const GLYPHS = 73
const SHAPES = table([
  [31, 1, 5, 6], [4, 4, 8, 0],
  [1, 2, 4, 12], [20, 4, 4, 0],
  [4, 31, 17, 1], [2, 4, 8, 0],
  [0, 31, 4, 4], [4, 31, 0, 0],
  [2, 31, 2, 6], [10, 18, 2, 0],
  [8, 31, 9, 9], [9, 17, 18, 0],
  [4, 31, 4, 31], [4, 4, 4, 0],
  [15, 9, 17, 1], [2, 4, 8, 0],
  [8, 15, 18, 2], [2, 4, 8, 0],
  [0, 31, 1, 1], [1, 31, 0, 0],
  [10, 31, 10, 10], [2, 4, 8, 0],
  [0, 24, 1, 25], [1, 2, 28, 0],
  [0, 31, 1, 2], [4, 10, 17, 0],
  [8, 31, 9, 10], [8, 8, 7, 0],
  [0, 17, 9, 1], [2, 4, 8, 0],
  [15, 9, 21, 3], [2, 4, 8, 0],
  [2, 28, 4, 31], [4, 4, 8, 0],
  [0, 21, 21, 1], [2, 4, 8, 0],
  [14, 0, 31, 4], [4, 4, 8, 0],
  [8, 8, 8, 12], [10, 8, 8, 0],
  [4, 4, 31, 4], [4, 8, 16, 0],
  [0, 14, 0, 0], [0, 31, 0, 0],
  [0, 31, 1, 10], [4, 10, 16, 0],
  [4, 31, 2, 4], [14, 21, 4, 0],
  [1, 1, 1, 2], [2, 4, 24, 0],
  [0, 4, 10, 10], [17, 17, 17, 0],
  [16, 16, 30, 16], [16, 16, 15, 0],
  [0, 31, 1, 1], [2, 4, 24, 0],
  [0, 8, 20, 2], [1, 0, 0, 0],
  [4, 31, 4, 21], [21, 21, 4, 0],
  [0, 31, 1, 10], [4, 2, 0, 0],
  [14, 0, 14, 0], [14, 0, 1, 0],
  [4, 4, 8, 8], [18, 31, 1, 0],
  [0, 1, 10, 4], [10, 16, 0, 0],
  [14, 8, 31, 8], [8, 8, 7, 0],
  [8, 31, 9, 10], [4, 4, 4, 0],
  [0, 14, 2, 2], [2, 31, 0, 0],
  [0, 31, 1, 30], [1, 31, 0, 0],
  [14, 0, 31, 1], [1, 2, 12, 0],
  [17, 17, 17, 17], [1, 2, 12, 0],
  [4, 20, 20, 20], [21, 22, 20, 0],
  [16, 16, 16, 17], [18, 20, 24, 0],
  [0, 31, 17, 17], [17, 31, 0, 0],
  [31, 17, 17, 1], [2, 4, 8, 0],
  [31, 1, 31, 1], [2, 4, 8, 0],
  [0, 24, 1, 1], [2, 4, 24, 0],
  [14, 17, 19, 21], [25, 17, 14, 0],
  [4, 12, 4, 4], [4, 4, 14, 0],
  [14, 17, 1, 2], [4, 8, 31, 0],
  [31, 2, 4, 2], [1, 17, 14, 0],
  [2, 6, 10, 18], [31, 2, 2, 0],
  [31, 16, 30, 1], [1, 17, 14, 0],
  [6, 8, 16, 30], [17, 17, 14, 0],
  [31, 1, 2, 4], [8, 8, 8, 0],
  [14, 17, 17, 14], [17, 17, 14, 0],
  [14, 17, 17, 15], [1, 2, 12, 0],
  [31, 1, 2, 4], [8, 16, 31, 0],
  [31, 4, 4, 4], [4, 4, 4, 0],
  [31, 16, 16, 30], [16, 16, 31, 0],
  [17, 27, 21, 21], [17, 17, 17, 0],
  [17, 17, 17, 21], [21, 27, 17, 0],
  [14, 17, 16, 16], [16, 17, 14, 0],
  [7, 2, 2, 2], [2, 18, 12, 0],
  [17, 17, 10, 4], [10, 17, 17, 0],
  [0, 12, 12, 0], [12, 12, 0, 0],
  [0, 0, 31, 0], [31, 0, 0, 0],
  [0, 4, 4, 31], [4, 4, 0, 0],
  [0, 21, 14, 31], [14, 21, 0, 0],
  [0, 0, 0, 31], [0, 0, 0, 0],
  [2, 4, 8, 16], [8, 4, 2, 0],
  [8, 4, 2, 1], [2, 4, 8, 0],
  [4, 4, 4, 4], [4, 4, 4, 0],
  [10, 10, 10, 0], [0, 0, 0, 0],
])
// glyph table: end

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// 1 where a glyph has ink at one of its 5 by 7 pixels, 0 elsewhere and outside it. Glyphs are
// read mirrored, left to right, as the code in the film is.
const inkAt = (glyph: number, col: number, row: number) => {
  const part = SHAPES.at(glyph * 2 + (row > 3.5 ? 1 : 0))
  const r = row > 3.5 ? row - 4 : row
  const bits = r < 0.5 ? part.x : r < 1.5 ? part.y : r < 2.5 ? part.z : part.w
  const place = col < 0.5 ? 1 : col < 1.5 ? 2 : col < 2.5 ? 4 : col < 3.5 ? 8 : 16
  const on = fract(floor(bits / place) * 0.5) > 0.25 ? 1 : 0
  return col > -0.5 && col < 4.5 && row > -0.5 && row < 6.5 ? on : 0
}

const rain = picture(p => {
  const x = p.point.x
  const fromTop = size.y - p.point.y

  // What the pointers add at this pixel: a glow that lights the code nearby, and a press's ring.
  let near = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = x - finger.at.x
    const dy = p.point.y - finger.at.y
    const d = sqrt(dx * dx + dy * dy)
    near = max(near, here * exp(-(d * d) / 22000))
    const reach = finger.age * 560
    ring = max(ring, finger.down * exp(-finger.age * 1.5) * clamp(1 - abs(d - reach) / 34, 0, 1))
  }

  let green = 0
  let white = 0
  let bloom = 0
  // One depth of rain: cells this many points wide, streams about this many rows a second.
  const layer = (cell: number, pace: number, seed: number, strength: number, isNear: boolean) => {
    const tall = cell * 1.28
    const col = floor(x / cell)
    const row = floor(fromTop / tall)
    const u = fract(x / cell)
    const v = fract(fromTop / tall)
    const rows = size.y / tall

    // The column's stream: a head that falls, loops, and drags a tail behind it. A third of the
    // columns carry a second, shorter stream half a loop behind the first.
    const pick = hash(col, seed)
    // The column's other numbers are spun out of the one hash, to save working out more.
    const tail = 12 + 26 * fract(pick * 13.7)
    const span = rows + tail + 10 * pick
    const head = fract((time * pace * (0.55 + 0.9 * pick)) / span + fract(pick * 47.3)) * span
    const second = fract(head / span + 0.5) * span
    const behindFirst = head - row
    const behindSecond = fract(pick * 29.1) > 0.66 ? second - row : -1
    const first = behindFirst > 0 && behindFirst < tail ? 1 - behindFirst / tail : 0
    const other = behindSecond > 0 && behindSecond < tail * 0.6 ? 1 - behindSecond / (tail * 0.6) : 0
    const inTail = max(first, other)
    const isHead = (behindFirst > 0 && behindFirst < 1) || (behindSecond > 0 && behindSecond < 1) ? 1 : 0

    // The cell's glyph changes now and then, at a rate of its own; the head's changes ten times a second.
    const turn = isHead > 0.5 ? floor(time * 10) : floor(time * (0.25 + 1.4 * hash(col + 17, row)) + 9 * hash(row, col + 5))
    const roll = hash(col * 7 + turn * 3, row * 13 + seed)
    const glyph = floor(roll * GLYPHS)
    // The near depth is read with smoothing between the glyph's pixels, then sharpened, so its
    // strokes are round. The two far depths are too small to show the difference, and read one
    // pixel each, which costs a quarter as much.
    const gx = u * 7.4 - 1.7
    const gy = v * 9.6 - 1.8
    const c0 = floor(gx)
    const r0 = floor(gy)
    const fx = gx - c0
    const fy = gy - r0
    let ink = 0
    if (isNear) {
      const top = inkAt(glyph, c0, r0) * (1 - fx) + inkAt(glyph, c0 + 1, r0) * fx
      const low = inkAt(glyph, c0, r0 + 1) * (1 - fx) + inkAt(glyph, c0 + 1, r0 + 1) * fx
      ink = smoothstep(0.3, 0.62, top * (1 - fy) + low * fy)
    } else {
      ink = inkAt(glyph, floor(gx + 0.5), floor(gy + 0.5))
    }

    // Lit by its stream (some glyphs brighter than their neighbors), by a pointer nearby, or by
    // a ring passing through. Each lit cell also glows a little around its middle.
    const spark = 0.55 + 0.45 * fract(roll * 37.7)
    const lit = max(inTail * (0.25 + 0.75 * inTail) * spark, max(near * 0.5, ring * 0.9))
    const du = u - 0.5
    const dv = v - 0.5
    const soft = exp(-(du * du + dv * dv) * 7)
    green = green + ink * lit * strength
    white = white + ink * max(isHead, ring * 0.7) * strength
    bloom = bloom + soft * strength * (lit * 0.22 + isHead * 0.55)
  }
  layer(11, 15, 11, 0.28, false)
  layer(16, 12, 29, 0.6, false)
  layer(23, 9, 47, 1, true)

  // A faint green wash rising from the foot of the window, and the glow under each pointer.
  const wash = 0.04 * (1 - p.point.y / size.y) + 0.07 * near
  return vec4(
    clamp(0.005 + 0.14 * green + 0.82 * white + 0.1 * bloom, 0, 1),
    clamp(0.02 + wash + 0.95 * green + 0.95 * white + 0.5 * bloom, 0, 1),
    clamp(0.012 + 0.3 * wash + 0.42 * green + 0.86 * white + 0.24 * bloom, 0, 1),
    1,
  )
})

export default shader({ fps: 30, passes: [rain] })

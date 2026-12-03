// Digital Rain Live. Columns of green code fall in two layers, each stream a bright head and a
// fading tail of glyphs that change as they fall. Every pointer lights the code around itself, and
// a press sends a ring out through the rain that lights every glyph it crosses.
// The glyphs are not letters: each is a handful of strokes picked by a hash of its cell, so no
// font is needed. One pass, plain numbers, cheap on any GPU.
import { abs, clamp, exp, floor, fract, max, min, picture, pointers, shader, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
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
  // One layer of rain: cells this many points wide, streams about this many rows a second.
  const layer = (cell: number, pace: number, seed: number, strength: number) => {
    const tall = cell * 1.3
    const col = floor(x / cell)
    const row = floor(fromTop / tall)
    const u = fract(x / cell)
    const v = fract(fromTop / tall)
    const rows = size.y / tall

    // The column's stream: a head that falls, loops, and drags a tail behind it.
    const pick = hash(col, seed)
    const tail = 9 + 20 * hash(col, seed + 7)
    const span = rows + tail + 8 * pick
    const head = fract((time * pace * (0.55 + 0.9 * pick)) / span + hash(col, seed + 3)) * span
    const behind = head - row
    const inTail = behind > 0 && behind < tail ? 1 - behind / tail : 0
    const isHead = behind > 0 && behind < 1.15 ? 1 : 0

    // The cell's glyph: nine possible strokes, each on or off by a bit of the cell's hash. It
    // changes now and then, at a rate of its own.
    const turn = floor(time * (0.35 + 1.6 * hash(col + 17, row)) + 9 * hash(row, col + 5))
    const g = hash(col * 7 + turn * 3, row * 13 + seed)
    const across = abs(u - 0.5) - 0.27
    const bar = (at: number, bit: number) => (fract(g * bit) > 0.5 ? max(abs(v - at), across) : 9)
    const post = (at: number, top: number, bit: number) =>
      fract(g * bit) > 0.42 ? max(abs(u - at), abs(v - top) - 0.18) : 9
    let gap = min(bar(0.14, 2), min(bar(0.5, 4), bar(0.86, 8)))
    gap = min(gap, min(post(0.23, 0.32, 16), post(0.23, 0.68, 32)))
    gap = min(gap, min(post(0.77, 0.32, 64), post(0.77, 0.68, 128)))
    gap = min(gap, min(post(0.5, 0.32, 256), post(0.5, 0.68, 512)))
    const ink = clamp((0.075 - gap) * 16, 0, 1)

    // Lit by its stream, by a pointer nearby, or by a ring passing through.
    const lit = max(inTail * inTail, max(near * 0.55, ring * 0.9))
    green = green + ink * lit * strength
    white = white + ink * max(isHead, ring * 0.7) * strength
  }
  layer(15, 13, 11, 0.4)
  layer(24, 9, 47, 1)

  // A faint green wash rising from the foot of the window, and the glow under each pointer.
  const wash = 0.05 * (1 - p.point.y / size.y) + 0.07 * near
  return vec4(
    clamp(0.01 + 0.1 * green + 0.78 * white, 0, 1),
    clamp(0.03 + wash + 0.95 * green + 0.95 * white, 0, 1),
    clamp(0.02 + 0.3 * wash + 0.32 * green + 0.82 * white, 0, 1),
    1,
  )
})

export default shader({ fps: 30, passes: [rain] })

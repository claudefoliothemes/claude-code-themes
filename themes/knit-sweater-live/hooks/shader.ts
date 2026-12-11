// Knit Sweater Live. The front of a Nordic winter sweater, close enough to count the stitches:
// bands of snowflakes on deep red, pines under gold stars on midnight blue, reindeer on forest
// green, and hearts, with zigzag borders between, every stitch a little V of wool with its own
// shadow and fuzz. Snow falls through the bands a stitch at a time, the stars on the pines
// glint, and the knitting breathes very slightly. Run the pointer over it and the wool under it
// plumps up and catches the light, and a press sends a ring out through the stitches.
// One pass. The window is cut into stitches. A stitch's color comes from where it sits in the
// pattern, which repeats every 68 rows; its shape is the same V drawn in every cell. The
// reindeer and the heart are small pictures kept as numbers, one row a number, written below by
// ./glyphs/knit-motifs.mjs; the snowflake and the pines are worked out from arithmetic.
import {
  abs, clamp, floor, fract, max, min, mix, picture, pointers, pow, shader, sin, size, sqrt, still, table, time, vec4,
} from 'claude-code/shader'

// motif table: start
const DEER = table([[20], [20], [14], [15], [28], [8176], [16368], [16368], [8160], [5200], [5200], [5200], [5200]])
const HEART = table([[54], [127], [127], [62], [28], [8]])
// motif table: end

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
// The remainder that is never negative.
const wrap = (a: number, n: number) => a - floor(a / n) * n
// 1 if a row's picture, `bits`, has a stitch at column c of `wide`.
const bit = (bits: number, c: number, wide: number) =>
  c > -0.5 && c < wide - 0.5 && fract(floor(bits / pow(2, wide - 1 - c)) * 0.5) > 0.25 ? 1 : 0

// A stitch, in points, and how many rows the whole pattern takes before it repeats.
const STITCH_W = 13
const STITCH_H = 11
const PERIOD = 68

const sweater = picture((p): vec4 => {
  const fromTop = size.y - p.point.y
  const col = floor(p.point.x / STITCH_W)
  const line = floor(fromTop / STITCH_H)
  const row = wrap(line, PERIOD)
  const u = fract(p.point.x / STITCH_W)
  const v = fract(fromTop / STITCH_H)
  const now = time * (1 - 0.8 * still)

  // Which band this row is in, and how far down the band. Borders are three rows of zigzag;
  // between them come snowflakes, pines, reindeer, and hearts.
  const inFlakes = row > 2.5 && row < 19.5 ? 1 : 0
  const inPines = row > 22.5 && row < 38.5 ? 1 : 0
  const inDeer = row > 41.5 && row < 56.5 ? 1 : 0
  const inHearts = row > 59.5 ? 1 : 0
  const inBorder = 1 - max(max(inFlakes, inPines), max(inDeer, inHearts))
  const down = row - (inFlakes > 0 ? 3 : inPines > 0 ? 23 : inDeer > 0 ? 42 : inHearts > 0 ? 60 : row < 3 ? 0 : row < 23 ? 20 : row < 42 ? 39 : 57)

  // Border: a stitch every fourth column, every second, then every fourth again, shifted.
  const zig = down < 0.5 ? (wrap(col, 4) < 0.5 ? 1 : 0) : down < 1.5 ? (wrap(col, 2) > 0.5 ? 1 : 0) : wrap(col, 4) > 1.5 && wrap(col, 4) < 2.5 ? 1 : 0

  // Snowflake: eight arms from the middle, a diamond at the heart, and a barb on each of the
  // four straight arms.
  const fa = abs(wrap(col, 18) - 9)
  const fb = abs(down - 8)
  const flake =
    (fa < 0.5 && fb < 7.5) || (fb < 0.5 && fa < 7.5) || (abs(fa - fb) < 0.5 && fa < 5.5) || fa + fb < 2.5 || (abs(fa + fb - 7) < 0.5 && min(fa, fb) > 0.5 && min(fa, fb) < 2.5) ? 1 : 0

  // Pine: three tiers, each wider than the one above, on a trunk, with a gold star on top.
  const pc = abs(wrap(col, 12) - 6)
  const pj = down - 1
  const tier = floor(pj / 4)
  const boughs = pj > -0.5 && pj < 10.5 && pc < pj - tier * 4 + tier + 0.5 ? 1 : 0
  const trunk = pj > 10.5 && pj < 13.5 && pc < 0.5 ? 1 : 0
  const star = down < 0.5 && pc < 0.5 ? 1 : 0

  // Reindeer: every other one faces the other way.
  const dc = wrap(col, 18)
  const facing = wrap(floor(col / 18), 2) > 0.5 ? 15 - dc : dc - 2
  const deer = bit(DEER.at(clamp(down - 1, 0, 12)), facing, 14) * (down > 0.5 && down < 13.5 ? 1 : 0)
  // Heart.
  const heart = bit(HEART.at(clamp(down - 1, 0, 5)), wrap(col, 9) - 1, 7) * (down > 0.5 && down < 6.5 ? 1 : 0)

  // Snow comes down through the pines and the reindeer one stitch at a time, and only where
  // there is no picture to cover.
  const falling = hash(col + 0.5, line - floor(now * 1.2) + 0.5) > 0.945 ? 1 : 0
  const twinkle = 0.6 + 0.4 * sin(now * 1.7 + col * 2.1)

  // The wool: ground color for the band, then the color of the picture on it.
  const on = inFlakes * flake + inPines * max(boughs, trunk) + inDeer * deer + inHearts * heart + inBorder * zig
  const snow = max(inPines * (1 - max(max(boughs, trunk), star)), inDeer * (1 - deer)) * falling
  let r = inFlakes * 0.5 + inPines * 0.07 + inDeer * 0.05 + inHearts * 0.5 + inBorder * 0.07
  let g = inFlakes * 0.07 + inPines * 0.09 + inDeer * 0.2 + inHearts * 0.07 + inBorder * 0.09
  let b = inFlakes * 0.09 + inPines * 0.2 + inDeer * 0.14 + inHearts * 0.09 + inBorder * 0.2
  // Pictures are cream, except the pines (green, with a brown trunk) and the border (gold).
  const cream = inFlakes + inDeer + inHearts
  r = mix(r, cream * 0.9 + inPines * mix(0.14, 0.36, trunk) + inBorder * 0.86, on)
  g = mix(g, cream * 0.85 + inPines * mix(0.48, 0.22, trunk) + inBorder * 0.64, on)
  b = mix(b, cream * 0.74 + inPines * mix(0.3, 0.12, trunk) + inBorder * 0.26, on)
  r = mix(mix(r, 0.88, snow * 0.85), 1.0, inPines * star * twinkle)
  g = mix(mix(g, 0.88, snow * 0.85), 0.8, inPines * star * twinkle)
  b = mix(mix(b, 0.92, snow * 0.85), 0.3, inPines * star * twinkle)

  // The pointer plumps the wool under it; a press sends a ring out through the stitches.
  let plump = 0
  for (const finger of pointers) {
    const dx = (col + 0.5) * STITCH_W - finger.at.x
    const dy = size.y - (line + 0.5) * STITCH_H - finger.at.y
    const far = sqrt(dx * dx + dy * dy)
    const live = clamp(1 - finger.gone * 3, 0, 1)
    const near = clamp(1 - far / 110, 0, 1)
    const reach = finger.age * 520
    const ring = finger.down * clamp(1 - abs(far - reach) / 26, 0, 1) * clamp(1.1 - finger.age, 0, 1)
    plump = max(plump, max(near * near * live, ring))
  }

  // The stitch: two strands that lean together into a V, round on top and dark between, wider
  // where the wool is plumped. The whole fabric swells and settles a hair as it breathes.
  const breathe = 0.02 * sin(now * 0.5 + line * 0.21 + col * 0.05)
  const out = abs(u - 0.5) * 2
  const strand = abs(out - (0.2 + 0.5 * (1 - v)))
  const wool = clamp(1 - strand / (0.34 + 0.16 * plump + breathe), 0, 1)
  const round = sqrt(wool)
  const fuzz = 0.93 + 0.12 * fract(sin(p.point.x * 12.9898 + p.point.y * 78.233) * 43758.5453)
  const shade = (0.3 + 0.7 * round) * fuzz * (1 + 0.45 * plump)
  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.05 - 0.5 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * shade * edge, g * shade * edge, b * shade * edge, 1)
})

export default shader({ fps: 30, passes: [sweater] })

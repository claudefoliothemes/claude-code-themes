// Good Vibes Live. A seventies wall in deep plum. A ribbon of five stripes (pink, orange, mustard,
// cream, teal) comes down the left of the chat, rounds a corner, runs along the foot of the window
// and lifts toward the right edge, swaying slowly as it goes. A sun of rings sits in the top right
// corner, daisies turn beside them, and sparkles come and go. To the right of the chat a short
// line of encouragement stands in thick rounded letters with a shadow stacked three deep, under a
// greeting for the time of day. There are twenty-four lines, one for each hour of this computer's
// clock, and the wall is warmer by day and darker by night. A pointer sends ripples down the
// ribbon and perks up the daisies near it; a press sends rings of color out from where it landed,
// spins every daisy once, and makes the letters jump.
// The time arrives as `values`: where the hour stands on a 24-hour dial, set by the mod once a
// minute. A shader has no font, so each letter is kept as numbers: the knots its strokes pass
// through, on a grid seven across and nine down. Three things are worked out once and kept:
// "letters" lays every line out in knots, "inked" joins the knots with thick round strokes and
// keeps how far each spot is from a letter's edge, and "plan" measures the ribbon and marks where
// the sparkles and daisies are. "hold" remembers which line is up and when it went up, so a
// change of hour is a small move and never a flicker, and "sign" draws that one line each frame.
import { abs, atan, buffer, clamp, exp, first, floor, fract, max, min, mix, picture, pointers, pow, range, shader, sin, size, smoothstep, sqrt, table, time, values, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const clock = values({ dayX: [-1, 1], dayY: [-1, 1] })

// words table: start
const FONT = table([
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [28, 34, 65, 65],
  [65, 127, 65, 65],
  [65, 0, 0, 0],
  [124, 66, 66, 66],
  [126, 65, 65, 65],
  [126, 0, 0, 0],
  [62, 65, 64, 64],
  [64, 64, 64, 65],
  [62, 0, 0, 0],
  [124, 66, 65, 65],
  [65, 65, 65, 66],
  [124, 0, 0, 0],
  [127, 64, 64, 64],
  [124, 64, 64, 64],
  [127, 0, 0, 0],
  [127, 64, 64, 64],
  [124, 64, 64, 64],
  [64, 0, 0, 0],
  [62, 65, 64, 64],
  [79, 65, 65, 65],
  [62, 0, 0, 0],
  [65, 65, 65, 65],
  [127, 65, 65, 65],
  [65, 0, 0, 0],
  [62, 8, 8, 8],
  [8, 8, 8, 8],
  [62, 0, 0, 0],
  [1, 1, 1, 1],
  [1, 1, 65, 65],
  [62, 0, 0, 0],
  [65, 66, 68, 72],
  [112, 72, 68, 66],
  [65, 0, 0, 0],
  [64, 64, 64, 64],
  [64, 64, 64, 64],
  [127, 0, 0, 0],
  [65, 99, 83, 85],
  [73, 65, 65, 65],
  [65, 0, 0, 0],
  [65, 97, 81, 81],
  [73, 69, 67, 67],
  [65, 0, 0, 0],
  [62, 65, 65, 65],
  [65, 65, 65, 65],
  [62, 0, 0, 0],
  [126, 65, 65, 65],
  [126, 64, 64, 64],
  [64, 0, 0, 0],
  [62, 65, 65, 65],
  [65, 65, 69, 67],
  [63, 0, 0, 0],
  [126, 65, 65, 65],
  [126, 72, 68, 66],
  [65, 0, 0, 0],
  [62, 65, 64, 64],
  [62, 1, 1, 65],
  [62, 0, 0, 0],
  [127, 8, 8, 8],
  [8, 8, 8, 8],
  [8, 0, 0, 0],
  [65, 65, 65, 65],
  [65, 65, 65, 65],
  [62, 0, 0, 0],
  [65, 65, 65, 65],
  [34, 34, 20, 20],
  [8, 0, 0, 0],
  [65, 65, 65, 73],
  [73, 73, 73, 73],
  [54, 0, 0, 0],
  [65, 34, 18, 20],
  [8, 20, 18, 34],
  [65, 0, 0, 0],
  [65, 65, 65, 34],
  [20, 8, 8, 8],
  [8, 0, 0, 0],
  [127, 2, 2, 4],
  [8, 16, 16, 32],
  [127, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [32, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 16, 16],
  [32, 0, 0, 0],
  [8, 8, 8, 8],
  [8, 8, 0, 0],
  [8, 0, 0, 0],
  [62, 65, 1, 1],
  [14, 8, 0, 0],
  [8, 0, 0, 0],
  [8, 8, 8, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
])
const WORDS = table([
  [301, 452, 233, 648],
  [0, 0, 137, 37],
  [19, 296, 20, 0],
  [292, 198, 581, 453],
  [884, 0, 0, 0],
  [0, 0, 0, 0],
  [8, 9, 10, 0],
  [659, 393, 12, 168],
  [178, 27, 659, 393],
  [12, 487, 143, 0],
  [641, 640, 296, 883],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [11, 10, 8, 0],
  [505, 21, 449, 4],
  [276, 5, 675, 626],
  [591, 416, 353, 5],
  [1, 487, 143, 640],
  [37, 877, 0, 0],
  [0, 0, 0, 0],
  [11, 11, 12, 0],
  [578, 705, 5, 488],
  [597, 0, 500, 64],
  [309, 140, 0, 0],
  [499, 173, 276, 457],
  [871, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 8, 10, 0],
  [294, 626, 20, 300],
  [263, 20, 617, 480],
  [14, 649, 19, 0],
  [55, 889, 608, 15],
  [577, 5, 505, 885],
  [0, 0, 0, 0],
  [11, 9, 11, 4],
  [505, 21, 162, 641],
  [0, 0, 276, 5],
  [691, 14, 533, 27],
  [302, 163, 736, 591],
  [875, 0, 0, 0],
  [0, 0, 0, 0],
  [8, 11, 10, 0],
  [174, 23, 36, 921],
  [0, 0, 174, 23],
  [259, 449, 163, 0],
  [500, 416, 353, 5],
  [649, 0, 503, 370],
  [27, 0, 0, 0],
  [8, 10, 10, 5],
  [500, 36, 25, 40],
  [19, 0, 505, 597],
  [448, 417, 5, 0],
  [463, 288, 884, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [9, 9, 6, 0],
  [659, 577, 20, 173],
  [627, 889, 294, 24],
  [649, 32, 19, 0],
  [505, 21, 487, 27],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [12, 9, 7, 0],
  [505, 21, 459, 751],
  [0, 0, 493, 178],
  [640, 40, 14, 0],
  [505, 21, 276, 457],
  [875, 0, 0, 0],
  [0, 0, 0, 0],
  [8, 9, 10, 0],
  [487, 143, 736, 591],
  [11, 0, 617, 256],
  [513, 176, 302, 238],
  [306, 263, 20, 168],
  [178, 27, 0, 0],
  [0, 0, 0, 0],
  [9, 12, 11, 0],
  [276, 5, 596, 105],
  [811, 0, 48, 658],
  [288, 19, 494, 0],
  [45, 116, 8, 486],
  [18, 0, 505, 885],
  [0, 0, 0, 0],
  [10, 10, 9, 4],
  [296, 263, 448, 495],
  [14, 0, 449, 4],
  [505, 21, 577, 5],
  [275, 457, 457, 871],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [9, 11, 8, 0],
  [171, 517, 640, 168],
  [0, 0, 487, 143],
  [608, 692, 198, 0],
  [483, 301, 238, 27],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [8, 10, 7, 0],
  [609, 11, 276, 5],
  [0, 0, 689, 613],
  [308, 463, 27, 0],
  [649, 288, 19, 1],
  [0, 0, 487, 143],
  [480, 174, 27, 0],
  [7, 9, 7, 9],
  [505, 21, 45, 171],
  [0, 0, 40, 146],
  [640, 296, 238, 19],
  [492, 367, 128, 47],
  [386, 869, 0, 0],
  [0, 0, 0, 0],
  [8, 11, 12, 0],
  [276, 5, 294, 24],
  [617, 0, 387, 623],
  [581, 640, 40, 14],
  [649, 384, 495, 619],
  [27, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 11, 9, 0],
  [487, 140, 453, 256],
  [687, 882, 487, 140],
  [453, 736, 591, 875],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [12, 12, 0, 0],
  [499, 173, 276, 457],
  [7, 0, 503, 370],
  [19, 494, 23, 0],
  [276, 641, 128, 137],
  [448, 655, 162, 486],
  [178, 27, 0, 0],
  [9, 9, 12, 7],
  [505, 597, 288, 164],
  [609, 0, 577, 5],
  [503, 658, 8, 0],
  [276, 5, 197, 486],
  [658, 27, 0, 0],
  [0, 0, 0, 0],
  [10, 9, 11, 0],
  [675, 306, 623, 649],
  [25, 0, 492, 367],
  [19, 487, 143, 0],
  [463, 800, 687, 27],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [9, 10, 7, 0],
  [302, 263, 20, 493],
  [164, 0, 617, 480],
  [878, 608, 15, 0],
  [577, 5, 505, 885],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 9, 8, 0],
  [659, 577, 19, 577],
  [5, 0, 687, 884],
  [608, 15, 617, 0],
  [505, 597, 64, 613],
  [20, 0, 276, 457],
  [299, 238, 27, 0],
  [9, 10, 9, 9],
  [45, 171, 288, 20],
  [0, 0, 183, 585],
  [868, 416, 353, 5],
  [649, 800, 687, 626],
  [27, 0, 0, 0],
  [0, 0, 0, 0],
  [7, 11, 9, 0],
  [487, 143, 416, 591],
  [302, 238, 0, 0],
  [12, 0, 0, 0],
  [487, 143, 32, 646],
  [581, 494, 463, 0],
  [14, 0, 0, 0],
  [487, 143, 160, 182],
  [302, 238, 0, 0],
  [12, 0, 0, 0],
  [44, 180, 448, 233],
  [648, 0, 0, 0],
  [10, 0, 0, 0],
])
// words table: end

const TAU = 6.28318

// The daisies: how far across the window, how much further in window heights, how far down, and
// how big. Then how many petals each has, how fast it turns, and where it starts.
const DAISIES = table([[0.2275, 0.165, 0.76, 0.058], [0.2275, 0.115, 0.14, 0.036], [0.2275, 0.125, 0.46, 0.026], [0.915, 0, 0.4, 0.045], [0.94, 0, 0.84, 0.052], [0.76, 0.215, 0.6, 0.024]])
const PETALS = table([[11, 0.12, 0.14, 0], [9, -0.16, 0.35, 0], [8, 0.2, 0, 0], [10, -0.13, 0.2, 0], [12, 0.1, 0.07, 0], [8, -0.22, 0.5, 0]])

// The ribbon: where its middle comes down (a share of the window's width), the radius of its
// corner, how far down its run along the foot is, and how wide a stripe is, in window heights.
const RIBBON_AT = 0.2275
const BEND = 0.16
const FLOOR = 0.925
const STRIPE = 0.028
// Where the run starts to lift, and how sharply.
const RISE_AT = 0.82
const RISE = 1.9
// The sun's middle, and the room each ring and the gap before it take.
const SUN = 0.085
const RING = 0.045
// The words: where their middle is across the window, where the line's block and the greeting
// start down it, and the size of a square of each, in window heights.
const WORDS_AT = 0.76
const WORDS_TOP = 0.56
const SQUARE = 0.0033
const GREETING_TOP = 0.522
const SMALL = 0.0019
// A line stays up at least this long, so the hours of a fast clock do not flicker past.
const STAYS = 2

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// One of a row's four numbers.
const pick = (row: vec4, i: number) => (i < 0.5 ? row.x : i < 1.5 ? row.y : i < 2.5 ? row.z : row.w)

// The ribbon's five colors from its outer edge in: pink, orange, mustard, cream, teal. A press's
// rings and the sun's rings use them too.
const red = (i: number) => (i < 0.5 ? 0.84 : i < 1.5 ? 0.89 : i < 2.5 ? 0.918 : i < 3.5 ? 0.96 : 0.165)
const green = (i: number) => (i < 0.5 ? 0.31 : i < 1.5 ? 0.4 : i < 2.5 ? 0.678 : i < 3.5 ? 0.9 : 0.6)
const blue = (i: number) => (i < 0.5 ? 0.47 : i < 1.5 ? 0.165 : i < 2.5 ? 0.22 : i < 3.5 ? 0.76 : 0.55)

// Every line laid out in knots, one square a texel: 28 blocks, four across and seven up, each
// 140 squares by 56. The first 24 are the hours' lines and the last four the greetings. A line's
// rows are centered across the block and start three squares from its top; a letter takes nine
// squares across and a row thirteen down.
const letters: Buffer = buffer({ size: [560, 392], once: true, filter: 'nearest' }, (p): vec4 => {
  const bi = floor(p.cell.x / 140)
  const bj = floor(p.cell.y / 56)
  const n = bj * 4 + bi
  const across = p.cell.x - bi * 140
  const down = 55 - (p.cell.y - bj * 56)
  const isGreeting = n > 23.5
  const base = isGreeting ? 168 + (n - 24) * 3 : n * 7
  const line = floor((down - 3) / 13)
  const row = down - 4 - line * 13
  const k = clamp(line, 0, 3)
  const lengthAt = isGreeting ? 8 : 24 + k
  const length = pick(WORDS.at(base + floor(lengthAt / 4)), lengthAt - 4 * floor(lengthAt / 4))
  const from = floor((141 - 9 * length) / 2)
  const nth = floor((across - from) / 9)
  const col = across - from - nth * 9 - 1
  const c = clamp(nth, 0, 14)
  const pairAt = (isGreeting ? 0 : 6 * k) + floor(c / 2)
  const both = pick(WORDS.at(base + floor(pairAt / 4)), pairAt - 4 * floor(pairAt / 4))
  const second = floor(both / 32)
  const letter = c - 2 * floor(c / 2) > 0.5 ? second : both - second * 32
  const r = clamp(row, 0, 8)
  const bits = pick(FONT.at(letter * 3 + floor(r / 4)), r - 4 * floor(r / 4))
  const place = floor(pow(2, 6 - clamp(col, 0, 6)) + 0.5)
  const isKnot = line > -0.5 && line < (isGreeting ? 0.5 : 3.5) && row > -0.5 && row < 8.5 && nth > -0.5 && nth < length - 0.5 && col > -0.5 && col < 6.5 && fract(floor(bits / place) * 0.5) > 0.25
  return vec4(isKnot ? 1 : 0, 0, 0, 1)
})

// How far a spot is, squared, from the stroke that joins a knot to its neighbor, when both are there.
const stroke = (qx: number, qy: number, here: number, ax: number, ay: number, ex: number, ey: number) => {
  const there = letters.at(vec2(ax + ex, ay + ey)).x
  const far = clamp((qx * ex + qy * ey) / (ex * ex + ey * ey), 0, 1)
  const dx = qx - far * ex
  const dy = qy - far * ey
  return here > 0.5 && there > 0.5 ? dx * dx + dy * dy : 9
}

// The same sheet at two texels a square, inked: each knot is joined to its neighbors (beside,
// above, and on both slants) by a stroke two squares thick with round ends. It keeps how far each
// spot is from the middle of the nearest stroke: 1 on it, 0.5 at the letter's edge, 0 far away.
const inked: Buffer = buffer({ size: [1120, 784], once: true, filter: 'linear' }, (p): vec4 => {
  const gx = (p.cell.x + 0.5) / 2
  const gy = (p.cell.y + 0.5) / 2
  const cx = floor(gx)
  const cy = floor(gy)
  let near = 9
  for (const j of range(3)) {
    for (const i of range(3)) {
      const ax = cx + i - 1
      const ay = cy + j - 1
      const qx = gx - ax - 0.5
      const qy = gy - ay - 0.5
      const here = letters.at(vec2(ax, ay)).x
      near = min(near, here > 0.5 ? qx * qx + qy * qy : 9)
      near = min(near, min(stroke(qx, qy, here, ax, ay, 1, 0), stroke(qx, qy, here, ax, ay, 0, 1)))
      near = min(near, min(stroke(qx, qy, here, ax, ay, 1, 1), stroke(qx, qy, here, ax, ay, -1, 1)))
    }
  }
  return vec4(clamp((2 - sqrt(near)) / 2, 0, 1), 0, 0, 1)
})

// What "inked" holds at a spot of a block.
const inkAt = (n: number, across: number, down: number) => {
  const bi = n - 4 * floor(n / 4)
  const bj = floor(n / 4)
  return inked.sample(vec2((bi * 140 + clamp(across, 0.5, 139.5)) / 560, (bj * 56 + 56 - clamp(down, 0.5, 55.5)) / 392)).x
}

// A sparkle's shape: a soft middle and four thin points.
const star = (x: number, t: number, atX: number, atY: number, big: number) => {
  const dx = (x - atX) / big
  const dy = (t - atY) / big
  const d = dx * dx + dy * dy
  return 0.7 * exp(-d * 9) + exp(-abs(dx * dy) * 30 - d)
}

// What holds still, measured once. x: how far a spot is from the ribbon's middle line (toward the
// corner's center is up). y: how far along the ribbon it is: straight down, round the corner,
// then along the foot and up a little. z: the sparkles' shapes. w: which daisy is near, if any.
const plan = buffer({ scale: 0.5, once: true, float: 16, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const t = 1 - p.uv.y
  const xL = RIBBON_AT * wide
  const cornerX = xL + BEND
  const cornerY = FLOOR - BEND
  const ddx = x - cornerX
  const ddy = t - cornerY
  const m = max(x - RISE_AT * wide, 0)
  const slope = 2 * RISE * m
  const run = (FLOOR - RISE * m * m - t) / sqrt(1 + slope * slope)
  const isRun = x > cornerX
  const isDown = t < cornerY
  const off = isRun ? run : isDown ? x - xL : BEND - sqrt(ddx * ddx + ddy * ddy)
  const s = isRun ? cornerY + BEND * 1.5708 + ddx : isDown ? t : cornerY + BEND * atan(ddy, 0.0001 - ddx)
  const sparkles =
    star(x, t, 0.305 * wide, 0.3, 0.02) + star(x, t, 0.318 * wide, 0.6, 0.016) + star(x, t, 0.3 * wide, 0.05, 0.015) + star(x, t, 0.86 * wide, 0.33, 0.018) +
    star(x, t, 0.97 * wide, 0.52, 0.02) + star(x, t, 0.855 * wide, 0.47, 0.014) + star(x, t, 0.975 * wide, 0.68, 0.016) + star(x, t, 0.955 * wide, 0.61, 0.013)
  let which = -1
  for (const i of range(6)) {
    const at = DAISIES.at(i)
    const ax = x - at.x * wide - at.y
    const ay = t - at.z
    which = ax * ax + ay * ay < at.w * at.w * 2.9 ? i : which
  }
  return vec4(off, s, sparkles, which)
})

// Which hour's line is up (x), the one before it (y), when it changed (z), and which greeting
// goes with the time (w): morning from five, afternoon from noon, evening from five, and late
// night from nine. The line follows the clock, but never changes twice within STAYS seconds.
const hold: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = hold.at(vec2(0, 0))
  const clockAt = fract(atan(clock.dayX, clock.dayY) / TAU + 1) * 24
  const hour = floor(clockAt)
  const isNew = first || was.w < 0.5
  const isDue = !isNew && time - was.z > STAYS && abs(hour - was.x) > 0.5
  const shown = isNew || isDue ? hour : was.x
  const before = isNew ? hour : isDue ? was.x : was.y
  const since = isNew ? -99 : isDue ? time : was.z
  const greeting = clockAt > 5 && clockAt < 12 ? 24 : clockAt > 11.99 && clockAt < 17 ? 25 : clockAt > 16.99 && clockAt < 21 ? 26 : 27
  return vec4(shown + 0 * p.uv.x, before, since, greeting)
})

// What the pointers do, the same all over: where the newest one is (x and y, as parts of the
// window), and how strongly it is felt (z).
const touch = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0.5
  let atY = 0.5
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    atX = mix(atX, finger.at.x / size.x, here > power ? 1 : 0)
    atY = mix(atY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
  }
  return vec4(atX + 0 * p.uv.x, atY, power, 1)
})

// The newest press: where it landed (x and y) and how long ago (z).
const press = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0.5
  let atY = 0.5
  let age = 9
  for (const finger of pointers) {
    const isNewer = finger.down > 0.5 && finger.age < age
    atX = isNewer ? finger.at.x / size.x : atX
    atY = isNewer ? finger.at.y / size.y : atY
    age = isNewer ? finger.age : age
  }
  return vec4(atX + 0 * p.uv.x, atY, age, 1)
})

// The line that is up, drawn small each frame: 140 squares by 56 at two texels a square, and
// over it a strip 16 squares tall for the greeting. Each lane is the letters again, a step
// further down and to the right: the face, then the three shadows behind it. When the hour
// changes the old line thins away as it sinks and the new one fills out as it drops in; a press
// makes the letters jump and the steps spread.
const sign = buffer({ size: [280, 144], filter: 'linear' }, (p): vec4 => {
  const now = hold.at(vec2(0, 0))
  const pop = exp(-press.sample(vec2(0.5, 0.5)).z * 3)
  const fresh = time - now.z
  const isGoing = fresh < 0.3
  const show = isGoing ? 1 - fresh / 0.3 : clamp((fresh - 0.3) / 0.35, 0, 1)
  const isGreeting = p.cell.y > 111.5
  const across = (p.cell.x + 0.5) / 2
  const down = isGreeting ? 72 - (p.cell.y + 0.5) / 2 : 56 - (p.cell.y + 0.5) / 2 + 1.6 * pop + (1 - show) * (isGoing ? -2.5 : 2.5)
  const block = isGreeting ? now.w : isGoing ? now.y : now.x
  const step = isGreeting ? 0.9 : 0.8 + 0.5 * pop
  const thin = isGreeting ? 0 : 1 - show
  return vec4(
    inkAt(block, across, down) - thin,
    inkAt(block, across - step, down - step) - thin,
    inkAt(block, across - 2 * step, down - 2 * step) - thin,
    inkAt(block, across - 3 * step, down - 3 * step) - thin,
  )
})

const wall = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = u * wide
  // Down from the top, in window heights.
  const t = 1 - v
  const one = 1 / size.y
  const hit = touch.sample(vec2(0.5, 0.5))
  const tap = press.sample(vec2(0.5, 0.5))
  const lay = plan.sample(vec2(u, v))
  const hx = x - hit.x * wide
  const hy = t - 1 + hit.y
  const near = hx * hx + hy * hy
  // How strongly a pointer is felt here.
  const feel = hit.z * exp(-near / 0.02)
  const tx = x - tap.x * wide
  const ty = t - 1 + tap.y
  const away = sqrt(tx * tx + ty * ty)
  const age = tap.z
  const pop = exp(-age * 3)

  // The time of day: 1 while the sun is up, and 1 around six in the morning and evening.
  const day = smoothstep(-0.35, 0.35, -clock.dayY)
  const edge = 1 - clock.dayY * clock.dayY

  // The wall: night plum, warmer by day, with a little grain and a warm patch behind the ribbon's
  // corner and the sun.
  const grit = hash(floor(p.point.x * 1.3), floor(p.point.y * 1.3)) - 0.5
  const sunX = wide - x
  const sunFar = sunX * sunX + t * t
  const px = x - RIBBON_AT * wide - 0.1
  const patchA = max(1 - (px * px + (t - 0.8) * (t - 0.8)) / 0.4, 0)
  const patchB = max(1 - sunFar / 0.45, 0)
  const patch = patchA * patchA + patchB * patchB
  // A faint print of dots, as on wallpaper, each row set half a step from the last.
  const dotY = t * 42
  const dotX = x * 42 + 0.5 * floor(dotY)
  const dx = fract(dotX) - 0.5
  const dy = fract(dotY) - 0.5
  const dots = 0.022 * smoothstep(0.05, 0.03, dx * dx + dy * dy)
  let r = mix(0.052, 0.112, day) + 0.03 * edge * edge + grit * 0.012 + 0.06 * patch + dots
  let g = mix(0.034, 0.056, day) + grit * 0.01 + 0.012 * patch + dots * 0.5
  let b = mix(0.082, 0.072, day) + 0.012 * edge * edge + grit * 0.012 + 0.024 * patch + dots * 0.7

  // The ribbon. It sways as it goes, and ripples where a pointer is.
  const s = lay.y
  const sway = 0.011 * sin(s * 7.5 - time * 0.55) + 0.005 * sin(s * 17 + time * 0.8)
  const ripple = feel * 0.012 * sin(sqrt(near) * 70 - time * 6)
  const q = (lay.x + sway + ripple) / STRIPE + 2.5
  const soft = (1.3 * one) / STRIPE
  const qa = q - 0.5
  const i0 = clamp(floor(qa), 0, 4)
  const i1 = min(i0 + 1, 4)
  const blend = smoothstep(0.5 - soft, 0.5 + soft, qa - i0)
  const band = smoothstep(-soft, soft, q) * smoothstep(5 + soft, 5 - soft, q)
  const sheen = 0.94 + 0.06 * sin(s * 5 - time * 0.7) + grit * 0.05
  // Its shadow on the wall, and a thin mustard line a little way off each side.
  const outside = max(-q, q - 5) * STRIPE
  const shade = mix(0.6, 1, smoothstep(0, 0.035, outside))
  const pin = 0.55 * (smoothstep(0.1 + soft, 0.1 - soft, abs(q + 0.75)) + smoothstep(0.1 + soft, 0.1 - soft, abs(q - 5.75)))
  r = mix(mix(r * shade, 0.918, pin), mix(red(i0), red(i1), blend) * sheen, band)
  g = mix(mix(g * shade, 0.678, pin), mix(green(i0), green(i1), blend) * sheen, band)
  b = mix(mix(b * shade, 0.22, pin), mix(blue(i0), blue(i1), blend) * sheen, band)

  // The sun in the corner: a middle and three rings (orange, pink, teal) that breathe. By night
  // it pales to a moon.
  const sunAt = sqrt(sunFar) + 0.004 * sin(time * 0.7 - sunFar * 60)
  const ringAt = (sunAt - SUN) / RING
  const ringNo = floor(ringAt)
  const ringIn = ringAt - ringNo
  const ringSoft = (1.3 * one) / RING
  const isRing = ringAt > 0 && ringNo < 2.5 ? smoothstep(0.33 - ringSoft, 0.33 + ringSoft, ringIn) * smoothstep(1, 1 - 2 * ringSoft, ringIn) : 0
  const glow = 0.62 + 0.38 * day
  r = mix(r, (ringNo < 0.5 ? 0.89 : ringNo < 1.5 ? 0.84 : 0.165) * glow, isRing)
  g = mix(g, (ringNo < 0.5 ? 0.4 : ringNo < 1.5 ? 0.31 : 0.6) * glow, isRing)
  b = mix(b, (ringNo < 0.5 ? 0.165 : ringNo < 1.5 ? 0.47 : 0.55) * glow, isRing)
  const isSun = smoothstep(SUN + one, SUN - one, sunAt)
  r = mix(r, mix(0.9, 0.918, day), isSun)
  g = mix(g, mix(0.86, 0.678, day), isSun)
  b = mix(b, mix(0.76, 0.22, day), isSun)

  // Sparkles, each coming and going in its own time, brighter at night and near a pointer.
  const lit = max(sin(time * 0.9 + x * 9 + t * 13), 0)
  const twinkle = lay.z * lit * lit * (1.1 - 0.5 * day + 0.6 * feel)
  r = r + twinkle * 0.96
  g = g + twinkle * 0.9
  b = b + twinkle * 0.74

  // The daisy this spot may be on. It grows a little near a pointer and at a press.
  const which = floor(lay.w + 0.5)
  const at = DAISIES.at(max(which, 0))
  const kind = PETALS.at(max(which, 0))
  const fx = x - at.x * wide - at.y
  const fy = at.z - t
  const fr = at.w * (1 + 0.22 * feel + 0.3 * pop)
  const rho = sqrt(fx * fx + fy * fy) / fr
  if (which > -0.5 && rho < 1) {
    // It turns slowly, wobbles under a pointer, and spins once round after a press.
    const turned = atan(fy, fx) + kind.z * TAU + time * kind.y + TAU * (1 - smoothstep(0, 1.4, min(age, 1.4))) + 0.25 * feel * sin(time * 5)
    // One petal's worth of the turn, measured from the petal's middle line.
    const fold = ((fract((turned * kind.x) / TAU) - 0.5) * TAU) / kind.x
    const out = rho * (1 - fold * fold * 0.5 + fold * fold * fold * fold * 0.0417)
    const side = (rho * fold * (1 - fold * fold * 0.1667) * kind.x) / 1.8
    const oval = ((out - 0.6) / 0.4) * ((out - 0.6) / 0.4) + side * side
    const fine = (1.6 * one) / fr
    const petal = smoothstep(1 + 3 * fine, 1 - 3 * fine, oval)
    const tone = 0.84 + 0.16 * smoothstep(1, 0.45, oval)
    const base = smoothstep(0.62, 0.3, rho)
    r = mix(r, mix(0.97, 0.94, base) * tone, petal)
    g = mix(g, mix(0.93, 0.74, base) * tone, petal)
    b = mix(b, mix(0.84, 0.5, base) * tone, petal)
    const rim = smoothstep(0.3 + fine, 0.3 - fine, rho)
    const heart = smoothstep(0.23 + fine, 0.23 - fine, rho)
    const seed = 0.9 + 0.2 * hash(floor((fx / fr) * 24), floor((fy / fr) * 24))
    r = mix(mix(r, 0.86, rim), 0.93 * seed, heart)
    g = mix(mix(g, 0.4, rim), 0.69 * seed, heart)
    b = mix(mix(b, 0.15, rim), 0.2 * seed, heart)
  }

  // A press: four rings of color run out from where it landed and fade. A pointer warms the wall.
  const ringsAt = (age * 0.5 - away) / 0.02
  const ringNth = floor(ringsAt)
  const ringPart = ringsAt - ringNth
  const rings = age < 3 && ringsAt > 0 && ringsAt < 4 ? smoothstep(0, 0.12, ringPart) * smoothstep(1, 0.88, ringPart) * exp(-age * 1.1) * 0.9 : 0
  r = mix(r, red(ringNth), rings) + feel * 0.09
  g = mix(g, green(ringNth), rings) + feel * 0.07
  b = mix(b, blue(ringNth), rings) + feel * 0.05

  // Quiet behind the chat and the list of sessions, and a little darker toward the corners.
  const calm = 1 - 0.6 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const list = 1 - 0.45 * smoothstep(0.2, 0.14, u)
  const ex = u - 0.5
  const ey = t - 0.5
  const frame = calm * list * (1 - 0.4 * (ex * ex + ey * ey))
  r = r * frame
  g = g * frame
  b = b * frame

  // The line for the hour: cream letters, and behind them the same shapes three deep in orange,
  // pink, and teal, with a dark line between the face and the first of them.
  const across = (x - WORDS_AT * wide) / SQUARE + 70
  const down = (t - WORDS_TOP) / SQUARE
  if (across > 0 && across < 140 && down > 0 && down < 56) {
    const ink = sign.sample(vec2(across / 140, min((56 - down) / 72, 0.774)))
    const fine = (0.7 * one) / SQUARE
    const front = 1 - 2 * ink.x
    const first1 = smoothstep(fine, -fine, 1 - 2 * ink.y)
    const second = smoothstep(fine, -fine, 1 - 2 * ink.z)
    const third = smoothstep(fine, -fine, 1 - 2 * ink.w)
    const gap = smoothstep(fine, -fine, front - 0.36)
    const face = smoothstep(fine, -fine, front)
    r = mix(mix(mix(mix(mix(r, 0.15, third), 0.8, second), 0.87, first1), 0.1, gap), 0.95, face)
    g = mix(mix(mix(mix(mix(g, 0.55, third), 0.3, second), 0.4, first1), 0.05, gap), 0.89, face)
    b = mix(mix(mix(mix(mix(b, 0.5, third), 0.45, second), 0.17, first1), 0.07, gap), 0.75, face)
  }

  // The greeting above it, in small mustard letters.
  const smallAcross = (x - WORDS_AT * wide) / SMALL + 70
  const smallDown = (t - GREETING_TOP) / SMALL + 3
  if (smallAcross > 0 && smallAcross < 140 && smallDown > 0.5 && smallDown < 15.5) {
    const ink = sign.sample(vec2(smallAcross / 140, max((72 - smallDown) / 72, 0.782)))
    const fine = (0.7 * one) / SMALL
    const cast = smoothstep(fine, -fine, 1 - 2 * ink.y) * 0.8
    const face = smoothstep(fine, -fine, 1 - 2 * ink.x)
    r = mix(mix(r, 0.07, cast), 0.9, face)
    g = mix(mix(g, 0.035, cast), 0.66, face)
    b = mix(mix(b, 0.05, cast), 0.22, face)
  }

  return vec4(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1), 1)
})

export default shader({ fps: 30, passes: [letters, inked, plan, hold, touch, press, sign, wall] })

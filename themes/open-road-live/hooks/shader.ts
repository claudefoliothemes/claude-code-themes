// Open Road Live. A two-lane highway runs away across a desert plain to far mountains, seen from
// the road, and keeps rolling toward you: the yellow dashes and the marker posts on the shoulders
// come past, so it always feels like moving forward. The sky follows this computer's clock: dawn
// colors in the morning, a clear day, a long sunset, and a starry night with the road lit as if
// by headlights. Beside the road, to the right of the chat, a green highway sign on two posts
// carries a short line of encouragement in white capitals, one for each hour, under a small
// plate with a greeting for the time of day. A pointer is a warm light on whatever is under it
// and steers the headlights; a press is a burst of speed, with the dashes rushing and the stars
// streaking for a moment.
// The time arrives as `values`: where the hour stands on a 24-hour dial, set by the mod once a
// minute. A shader has no font, so each letter is kept as numbers: the knots its strokes pass
// through, on a grid seven across and nine down (the shapes Good Vibes Live uses). Two things are
// worked out once and kept: "letters" lays every line out in knots, and "inked" joins the knots
// with thick round strokes and keeps how far each spot is from a letter's edge. "hold" remembers
// which line is up and when it went up, so a change of hour is a small move and never a flicker,
// "trip" keeps how far the road has rolled, and "sign" draws the one line that is up each frame.
import { abs, atan, buffer, clamp, dt, exp, first, floor, fract, max, min, mix, picture, pointers, pow, range, shader, sin, size, smoothstep, sqrt, table, time, values, vec2, vec4 } from 'claude-code/shader'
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
  [689, 169, 20, 498],
  [129, 28, 387, 37],
  [18, 168, 129, 27],
  [171, 517, 224, 303],
  [238, 27, 0, 0],
  [0, 0, 0, 0],
  [11, 11, 11, 0],
  [276, 5, 498, 129],
  [288, 19, 385, 12],
  [505, 597, 19, 0],
  [500, 302, 263, 884],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [11, 9, 8, 0],
  [168, 129, 300, 263],
  [628, 0, 275, 751],
  [160, 494, 245, 8],
  [486, 18, 276, 5],
  [174, 664, 659, 517],
  [27, 0, 0, 0],
  [10, 11, 12, 5],
  [492, 238, 256, 673],
  [908, 0, 659, 498],
  [238, 0, 0, 0],
  [294, 302, 275, 27],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 6, 7, 0],
  [36, 471, 288, 19],
  [682, 659, 719, 581],
  [640, 168, 0, 0],
  [174, 664, 256, 393],
  [876, 0, 0, 0],
  [0, 0, 0, 0],
  [12, 8, 10, 0],
  [294, 626, 20, 463],
  [5, 463, 276, 5],
  [498, 129, 0, 0],
  [500, 36, 889, 448],
  [105, 869, 0, 0],
  [0, 0, 0, 0],
  [12, 8, 12, 0],
  [582, 613, 8, 52],
  [366, 28, 582, 613],
  [8, 659, 577, 884],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [11, 12, 0, 0],
  [304, 355, 32, 384],
  [449, 5, 449, 4],
  [674, 393, 4, 0],
  [499, 173, 276, 457],
  [871, 0, 0, 0],
  [0, 0, 0, 0],
  [11, 9, 10, 0],
  [487, 143, 736, 591],
  [11, 0, 257, 37],
  [868, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [9, 6, 0, 0],
  [709, 581, 25, 483],
  [429, 649, 617, 32],
  [416, 393, 5, 0],
  [45, 370, 581, 27],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [12, 9, 7, 0],
  [505, 21, 577, 5],
  [0, 0, 45, 299],
  [238, 0, 0, 0],
  [487, 143, 640, 425],
  [869, 0, 0, 0],
  [0, 0, 0, 0],
  [7, 6, 10, 0],
  [173, 242, 5, 311],
  [276, 0, 483, 206],
  [137, 453, 163, 27],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 11, 0, 0],
  [40, 204, 55, 25],
  [0, 0, 276, 581],
  [5, 449, 4, 0],
  [498, 396, 457, 871],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [7, 9, 8, 0],
  [498, 245, 8, 48],
  [116, 968, 505, 21],
  [40, 182, 0, 0],
  [276, 5, 596, 37],
  [4, 0, 486, 18],
  [649, 27, 0, 0],
  [12, 8, 9, 7],
  [164, 500, 597, 19],
  [0, 0, 659, 393],
  [12, 167, 20, 0],
  [505, 21, 276, 581],
  [869, 0, 0, 0],
  [0, 0, 0, 0],
  [7, 9, 10, 0],
  [494, 384, 425, 649],
  [480, 14, 487, 143],
  [288, 164, 609, 27],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [11, 11, 0, 0],
  [276, 5, 174, 664],
  [0, 0, 294, 24],
  [617, 320, 629, 20],
  [533, 640, 168, 576],
  [47, 868, 0, 0],
  [0, 0, 0, 0],
  [8, 11, 12, 0],
  [691, 622, 645, 384],
  [495, 619, 487, 143],
  [480, 14, 1, 0],
  [36, 25, 207, 736],
  [591, 875, 0, 0],
  [0, 0, 0, 0],
  [12, 9, 12, 0],
  [276, 641, 736, 609],
  [32, 0, 492, 20],
  [207, 576, 47, 868],
  [183, 396, 128, 306],
  [182, 878, 0, 0],
  [0, 0, 0, 0],
  [10, 12, 12, 0],
  [279, 641, 800, 687],
  [0, 0, 674, 393],
  [20, 500, 36, 25],
  [659, 393, 12, 690],
  [622, 27, 0, 0],
  [0, 0, 0, 0],
  [8, 11, 11, 0],
  [659, 37, 804, 0],
  [0, 0, 279, 165],
  [620, 736, 457, 0],
  [492, 238, 640, 306],
  [624, 27, 0, 0],
  [0, 0, 0, 0],
  [6, 10, 11, 0],
  [302, 263, 20, 371],
  [921, 0, 527, 453],
  [576, 47, 900, 0],
  [290, 7, 137, 37],
  [883, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 10, 10, 0],
  [505, 597, 736, 591],
  [11, 0, 596, 705],
  [389, 19, 0, 0],
  [38, 658, 168, 18],
  [276, 449, 505, 21],
  [276, 457, 875, 0],
  [9, 7, 12, 10],
  [463, 5, 493, 178],
  [0, 0, 301, 172],
  [480, 6, 0, 0],
  [487, 143, 96, 143],
  [869, 0, 0, 0],
  [0, 0, 0, 0],
  [8, 7, 10, 0],
  [487, 143, 416, 591],
  [302, 238, 0, 0],
  [12, 0, 0, 0],
  [487, 143, 32, 646],
  [581, 494, 463, 0],
  [14, 0, 0, 0],
  [487, 143, 160, 182],
  [302, 238, 0, 0],
  [12, 0, 0, 0],
  [302, 263, 20, 580],
  [713, 5, 0, 0],
  [11, 0, 0, 0],
])
// words table: end

const TAU = 6.28318
const PI = 3.14159

// How far down the horizon is, in window heights, and where the road runs to on it, as a share
// of the window's width.
const HORIZON = 0.6
const VP_AT = 0.27
// The road's left edge, middle line and right edge: how far each stands from that point for
// every step down from the horizon. The view is from the right-hand lane.
const LEFT = -2.0
const MID = -0.45
const RIGHT = 1.1
// How far down from the horizon the spot one dash-and-gap ahead lies.
const DEPTH = 0.12
// The sign: where its middle is across the window, where its words start down it, and the size
// of one square of a letter on the panel and on the small plate, in window heights.
const SIGN_AT = 0.785
const SIGN_TOP = 0.475
const SQUARE = 0.0026
const PLATE = 0.0015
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

// A flat-topped rise where a wave is high: the buttes.
const plateau = (s: number) => smoothstep(0.5, 0.68, s)

// Every line laid out in knots, one square a texel: 28 blocks, four across and seven up, each
// 140 squares by 56. The first 24 are the hours' lines and the last four the greetings. A line's
// rows are centered across the block and down it; a letter takes nine squares across and a row
// thirteen down.
const letters: Buffer = buffer({ size: [560, 392], once: true, filter: 'nearest' }, (p): vec4 => {
  const bi = floor(p.cell.x / 140)
  const bj = floor(p.cell.y / 56)
  const n = bj * 4 + bi
  const across = p.cell.x - bi * 140
  const isGreeting = n > 23.5
  const base = isGreeting ? 168 + (n - 24) * 3 : n * 7
  // How many rows the line has, to set it in the middle of the panel.
  const counts = WORDS.at(min(base + 6, 167))
  const rows = (counts.x > 0.5 ? 1 : 0) + (counts.y > 0.5 ? 1 : 0) + (counts.z > 0.5 ? 1 : 0) + (counts.w > 0.5 ? 1 : 0)
  const down = 55 - (p.cell.y - bj * 56) - (isGreeting ? 0 : floor((4 - rows) * 6.5))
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

// Which hour's line is up (x), the one before it (y), when it changed (z), and which greeting
// goes with the time (w): morning from five, afternoon from noon, evening from five, and the
// night's from nine. The line follows the clock, but never changes twice within STAYS seconds.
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

// How far the road has rolled, in dash-and-gaps (x), and how much of a press's burst of speed is
// left (y). It starts over every sixty, which every pattern on the road divides evenly.
const trip: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = trip.at(vec2(0, 0))
  const rush = exp(-press.sample(vec2(0.5, 0.5)).z * 1.1)
  const gone = first ? 0 : was.x + dt * (0.55 + 3.2 * rush)
  return vec4(fract(gone / 60) * 60 + 0 * p.uv.x, rush, 0, 1)
})

// The line that is up, drawn small each frame: 140 squares by 56 at two texels a square, and
// over it a strip 16 squares tall for the greeting. x is the letters and y the same a step down
// and to the right, for their shade on the panel. When the hour changes the old line thins away
// as it sinks and the new one fills out as it drops in; a press makes the letters jump.
const sign = buffer({ size: [280, 144], filter: 'linear' }, (p): vec4 => {
  const now = hold.at(vec2(0, 0))
  const pop = exp(-press.sample(vec2(0.5, 0.5)).z * 3)
  const fresh = time - now.z
  const isGoing = fresh < 0.3
  const show = isGoing ? 1 - fresh / 0.3 : clamp((fresh - 0.3) / 0.35, 0, 1)
  const isGreeting = p.cell.y > 111.5
  const across = (p.cell.x + 0.5) / 2
  const down = isGreeting ? 72 - (p.cell.y + 0.5) / 2 : 56 - (p.cell.y + 0.5) / 2 + 1.2 * pop + (1 - show) * (isGoing ? -2.5 : 2.5)
  const block = isGreeting ? now.w : isGoing ? now.y : now.x
  const thin = isGreeting ? 0 : 1 - show
  return vec4(inkAt(block, across, down) - thin, inkAt(block, across - 0.9, down - 0.9) - thin, 0, 1)
})

// How far a spot is outside a box with round corners (less than 0 inside it).
const box = (px: number, py: number, halfX: number, halfY: number, round: number) => {
  const ox = abs(px) - halfX + round
  const oy = abs(py) - halfY + round
  const mx = max(ox, 0)
  const my = max(oy, 0)
  return sqrt(mx * mx + my * my) + min(max(ox, oy), 0) - round
}

const road = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = u * wide
  // Down from the top, in window heights.
  const t = 1 - v
  const one = 1 / size.y
  const hit = touch.sample(vec2(0.5, 0.5))
  const run = trip.at(vec2(0, 0))
  const gone = run.x
  const rush = run.y
  const hx = x - hit.x * wide
  const hy = t - 1 + hit.y
  // How strongly a pointer is felt here.
  const feel = hit.z * exp(-(hx * hx + hy * hy) / 0.02)

  // The hour, and from it how high the sun stands: 1 at midday, 0 on the horizon, below 0 at night.
  const hour = fract(atan(clock.dayX, clock.dayY) / TAU + 1) * 24
  const sunWay = (hour - 6) / 13
  const high = sin(PI * sunWay)
  const daylight = smoothstep(-0.08, 0.32, high)
  const dusk = exp(-high * high * 14)
  const night = 1 - smoothstep(-0.32, 0, high)
  const sunX = (0.1 + 0.82 * sunWay) * wide
  const sunT = HORIZON - 0.02 - high * 0.46

  // Across from where the road ends, and how far a spot is from there.
  const mx = x - VP_AT * wide
  const amx = abs(mx)
  const my = t - HORIZON
  const reach = sqrt(mx * mx + my * my)

  // The sky: dark blue at night, a deep blue by day, lighter toward the horizon, with a band of
  // orange low down and violet above it while the sun is near the horizon, strongest on its side.
  const up = clamp(-my / HORIZON, 0, 1)
  const top = up * (2 - up)
  const low = (1 - up) * (1 - up)
  const sideX = x - sunX
  const side = 0.35 + 0.65 * exp(-(sideX * sideX) / 0.6)
  const warm = dusk * side
  let r = mix(mix(0.04, 0.012, top), mix(0.32, 0.05, top), daylight) * (1 - 0.15 * dusk) + warm * 0.8 * low + dusk * 0.16 * up * (1 - up)
  let g = mix(mix(0.07, 0.02, top), mix(0.5, 0.16, top), daylight) * (1 - 0.3 * dusk) + warm * 0.38 * low + dusk * 0.03 * up
  let b = mix(mix(0.16, 0.06, top), mix(0.66, 0.36, top), daylight) * (1 - 0.2 * dusk) + warm * 0.18 * low + dusk * 0.2 * up
  // The same sky right at the horizon, which the far land fades toward.
  const hazeR = mix(0.04, 0.32, daylight) * (1 - 0.15 * dusk) + warm * 0.8
  const hazeG = mix(0.07, 0.5, daylight) * (1 - 0.3 * dusk) + warm * 0.38
  const hazeB = mix(0.16, 0.66, daylight) * (1 - 0.2 * dusk) + warm * 0.18

  // Stars, one to a patch of sky at most, each twinkling at its own pace. Out at night only. A
  // press pulls each one into a short streak away from where the road ends.
  const patchX = floor(x / 0.02)
  const patchY = floor(t / 0.02)
  const seed = hash(patchX + 7, patchY + 13)
  const ox = x - (patchX + 0.2 + 0.6 * fract(seed * 17.3)) * 0.02
  const oy = t - (patchY + 0.2 + 0.6 * fract(seed * 91.1)) * 0.02
  const along = (ox * mx + oy * my) / max(reach, 0.01)
  const off = ox * ox + oy * oy - along * along * (1 - 1 / (1 + 40 * rush))
  const twinkle = 0.6 + 0.4 * sin(time * (1 + 3 * fract(seed * 53)) + seed * 40)
  const star = seed > 0.9 ? exp(-off / (0.0000014 + 0.000003 * fract(seed * 7))) * twinkle * night * (0.7 + 0.9 * feel + 0.6 * rush) : 0
  r = r + star * 0.95
  g = g + star * 0.95
  b = b + star

  // The moon: a thin crescent that rises as the sun sets and is down again by six.
  const moonWay = (fract((hour - 19) / 24 + 1) * 24) / 11
  const moonX = x - (0.1 + 0.82 * moonWay) * wide
  const moonT = t - (moonWay < 1.1 ? HORIZON - 0.02 - sin(PI * moonWay) * 0.42 : 2)
  const moon = smoothstep(0.027, 0.0255, sqrt(moonX * moonX + moonT * moonT)) * smoothstep(0.022, 0.0245, sqrt((moonX - 0.011) * (moonX - 0.011) + (moonT + 0.007) * (moonT + 0.007))) * night
  r = mix(r, 0.9, moon)
  g = mix(g, 0.92, moon)
  b = mix(b, 0.96, moon)

  // The sun: a disc that reddens as it sinks, with a wide glow.
  const sy = t - sunT
  const sun2 = sideX * sideX + sy * sy
  const glow = (exp(-sun2 * 26) * 0.5 + exp(-sun2 * 3) * 0.2) * (daylight * 0.45 + dusk)
  const disc = smoothstep(0.036, 0.0335, sqrt(sun2)) * smoothstep(-0.25, -0.1, high)
  r = mix(r + glow, 1, disc)
  g = mix(g + glow * (0.75 - 0.3 * dusk), 0.93 - 0.3 * dusk, disc)
  b = mix(b + glow * (0.45 - 0.3 * dusk), 0.72 - 0.45 * dusk, disc)

  // The far range, hazy, dipping where the road goes through it; and nearer buttes with flat tops.
  const farTop = (0.045 + 0.042 * abs(sin(mx * 2.3 + 0.7)) + 0.024 * abs(sin(mx * 5.3 + 2.1)) + 0.007 * sin(mx * 13 + 1)) * (0.45 + 0.55 * smoothstep(0.02, 0.3, amx))
  const mesaTop = (0.012 + 0.07 * plateau(sin(mx * 1.9 + 0.4)) + 0.04 * plateau(sin(mx * 4.7 + 2.6))) * (0.2 + 0.8 * smoothstep(0.08, 0.35, amx))
  const isFar = smoothstep(one, -one, -my - farTop)
  const isMesa = smoothstep(one, -one, -my - mesaTop)
  r = mix(r, mix(mix(0.035, 0.27, daylight), hazeR, 0.42) + warm * 0.06, isFar)
  g = mix(g, mix(mix(0.045, 0.2, daylight), hazeG, 0.42), isFar)
  b = mix(b, mix(mix(0.1, 0.27, daylight), hazeB, 0.42), isFar)
  const face = 0.82 + 0.5 * clamp(-my / max(mesaTop, 0.001), 0, 1) * daylight
  r = mix(r, (mix(0.024, 0.36, daylight) + warm * 0.1) * face, isMesa)
  g = mix(g, (mix(0.028, 0.19, daylight) + warm * 0.02) * face, isMesa)
  b = mix(b, (mix(0.055, 0.13, daylight)) * face, isMesa)

  // The ground. s: how far across the road a spot is, in the road's own measure. q: how far
  // along it. z: the same, counted on the road as it rolls.
  if (my > 0) {
    const dy = max(my, 0.0004)
    const s = mx / dy
    const q = DEPTH / dy
    const z = q + gone
    const fineS = one / dy
    const fineZ = (one * q) / dy
    // The headlights: a pool of light on the road ahead once the sun is low, steered by a pointer.
    const lamp = 1 - daylight
    const aim = 0.1 + 0.5 * hit.z * clamp((hit.x * wide - VP_AT * wide) / 0.4 - 0.1, -1.4, 1.4)
    const beam = lamp * exp(-q * 0.42) * exp(-((s - aim) * (s - aim)) / 1.1)

    // The plain: sand that fades into the sky's color far off, with tufts of brush rolling past.
    const cellS = floor(s * 2.5)
    const cellZ = floor(z * 5)
    const tuftSeed = hash(cellS + 31, cellZ - 300 * floor(cellZ / 300) + 5)
    const ts = fract(s * 2.5) - 0.2 - 0.6 * fract(tuftSeed * 13.7)
    const tz = fract(z * 5) - 0.2 - 0.6 * fract(tuftSeed * 71.3)
    const tuft = tuftSeed > 0.62 ? smoothstep(0.03, 0.008, ts * ts + tz * tz * 7) * smoothstep(0.004, 0.03, dy) : 0
    const grit = hash(floor(p.point.x * 1.2), floor(p.point.y * 1.2)) - 0.5
    const haze = 0.5 * exp(-dy * 10)
    let gr = (mix(0.03, 0.31, daylight) + warm * 0.12 + beam * 0.1) * (1 - 0.4 * tuft) + grit * 0.014
    let gg = (mix(0.034, 0.19, daylight) + warm * 0.03 + beam * 0.085) * (1 - 0.3 * tuft) + grit * 0.012
    let gb = (mix(0.055, 0.11, daylight) + beam * 0.06) * (1 - 0.3 * tuft) + grit * 0.01

    // The road: dark tarmac, a white line down each edge, and yellow dashes down the middle that
    // come toward you. Far off the dashes run together.
    const tar = mix(0.02, 0.088, daylight) + grit * 0.016 + beam * 0.11
    const isRoad = smoothstep(-fineS, fineS, s - LEFT) * smoothstep(fineS, -fineS, s - RIGHT)
    gr = mix(gr, tar, isRoad)
    gg = mix(gg, tar * 1.03, isRoad)
    gb = mix(gb, tar * 1.12, isRoad)
    const shine = mix(0.16, 0.7, daylight) + 1.1 * beam
    const edge = smoothstep(0.032 + fineS, 0.032 - fineS, abs(s - RIGHT + 0.2)) + smoothstep(0.032 + fineS, 0.032 - fineS, abs(s - LEFT - 0.2))
    const part = fract(z)
    const dash = mix(smoothstep(0, fineZ, part) * smoothstep(0.45, 0.45 - fineZ, part), 0.45, smoothstep(0.12, 0.45, fineZ))
    const mid = smoothstep(0.032 + fineS, 0.032 - fineS, abs(s - MID)) * dash
    gr = mix(mix(gr, 0.86 * shine, edge), 0.95 * shine, mid)
    gg = mix(mix(gg, 0.87 * shine, edge), 0.72 * shine, mid)
    gb = mix(mix(gb, 0.86 * shine, edge), 0.18 * shine, mid)

    r = mix(gr, hazeR, haze)
    g = mix(gg, hazeG, haze)
    b = mix(gb, hazeB, haze)
  }

  // Marker posts down both shoulders, the nearest three a side, each with an amber reflector
  // that catches the headlights. They come past and fade as they reach you.
  const lap = gone - 5 * floor(gone / 5)
  for (const n of range(3)) {
    const zn = 5 * n + 5 - lap
    const dn = DEPTH / zn
    const wn = 0.035 * dn + 0.35 * one
    const toRight = abs(x - VP_AT * wide - (RIGHT + 0.14) * dn)
    const toLeft = abs(x - VP_AT * wide - (LEFT - 0.14) * dn)
    const column = max(smoothstep(wn + one, wn - one, toRight), smoothstep(wn + one, wn - one, toLeft)) * smoothstep(0.62, 0.42, dn) * smoothstep(0.004, 0.012, dn)
    const body = column * (my > 0.14 * dn && my < dn ? 1 : 0)
    const glint = column * (my > 0.2 * dn && my < 0.33 * dn ? 1 : 0)
    const lit = mix(0.1, 0.62, daylight) + ((1 - daylight) * 0.5) / (1 + zn * 0.35)
    r = mix(mix(r, 0.8 * lit, body), 0.95 * min(lit * 1.6, 1), glint)
    g = mix(mix(g, 0.81 * lit, body), 0.62 * min(lit * 1.6, 1), glint)
    b = mix(mix(b, 0.83 * lit, body), 0.16 * min(lit * 1.6, 1), glint)
  }

  // A pointer is a warm light on whatever is under it.
  r = r + feel * 0.1
  g = g + feel * 0.075
  b = b + feel * 0.045

  // Quiet behind the chat and the list of sessions, and a little darker toward the corners.
  const calm = 1 - 0.6 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const list = 1 - 0.45 * smoothstep(0.2, 0.14, u)
  const ex = u - 0.5
  const ey = t - 0.5
  const frame = calm * list * (1 - 0.4 * (ex * ex + ey * ey))
  r = r * frame
  g = g * frame
  b = b * frame

  // The sign: two posts standing on the shoulder, a green panel with a white line round it, and
  // a small plate on top. By night it shows up as a sign does in headlights.
  const cx = x - SIGN_AT * wide
  const panelTop = SIGN_TOP - 3 * SQUARE
  const halfX = 62 * SQUARE
  const halfY = 31 * SQUARE
  const glowing = mix(0.74, 1, daylight) + 0.12 * feel
  const legs = smoothstep(0.0055 + one, 0.0055 - one, abs(abs(cx) - 0.11)) * (t > panelTop + 0.02 && t < 0.8 ? 1 : 0)
  const footX = cx / 0.16
  const footT = (t - 0.802) / 0.008
  const foot = 0.3 * smoothstep(1, 0.4, footX * footX + footT * footT)
  r = mix(r * (1 - foot), 0.5 * glowing, legs)
  g = mix(g * (1 - foot), 0.52 * glowing, legs)
  b = mix(b * (1 - foot), 0.54 * glowing, legs)
  const panel = box(cx, t - panelTop - halfY, halfX, halfY, 0.0075)
  const plateX = cx - halfX + 70 * PLATE
  const plateTop = panelTop - 0.0285
  const plate = box(plateX, t - plateTop - 0.013, 70 * PLATE, 0.013, 0.003)
  const isBoard = smoothstep(one, -one, min(panel, plate))
  const shade = 1 - 0.22 * clamp((t - panelTop) / (2 * halfY), 0, 1)
  r = mix(r, 0.035 * glowing * shade, isBoard)
  g = mix(g, 0.43 * glowing * shade, isBoard)
  b = mix(b, 0.27 * glowing * shade, isBoard)
  const rim = max(smoothstep(0.0016 + one, 0.0016 - one, abs(panel + 0.0055)), smoothstep(0.001 + one, 0.001 - one, abs(plate + 0.001)))
  r = mix(r, 0.93 * glowing, rim)
  g = mix(g, 0.95 * glowing, rim)
  b = mix(b, 0.92 * glowing, rim)

  // The line for the hour, in white capitals with a little shade behind them.
  const across = cx / SQUARE + 70
  const down = (t - SIGN_TOP) / SQUARE
  if (across > 0 && across < 140 && down > 0 && down < 56) {
    const ink = sign.sample(vec2(across / 140, min((56 - down) / 72, 0.774)))
    const fine = (0.7 * one) / SQUARE
    const cast = smoothstep(fine, -fine, 1 - 2 * ink.y) * 0.45
    const white = smoothstep(fine, -fine, 1 - 2 * ink.x)
    r = mix(mix(r, 0.01, cast), 0.95 * glowing, white)
    g = mix(mix(g, 0.2, cast), 0.96 * glowing, white)
    b = mix(mix(b, 0.12, cast), 0.93 * glowing, white)
  }

  // The greeting on the plate, in small letters.
  const smallAcross = plateX / PLATE + 70
  const smallDown = (t - plateTop) / PLATE + 0.6
  if (smallAcross > 0 && smallAcross < 140 && smallDown > 0.5 && smallDown < 15.5) {
    const ink = sign.sample(vec2(smallAcross / 140, max((72 - smallDown) / 72, 0.782)))
    const fine = (0.7 * one) / PLATE
    const white = smoothstep(fine, -fine, 1 - 2 * ink.x)
    r = mix(r, 0.95 * glowing, white)
    g = mix(g, 0.96 * glowing, white)
    b = mix(b, 0.93 * glowing, white)
  }

  return vec4(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1), 1)
})

export default shader({ fps: 30, passes: [letters, inked, hold, touch, press, trip, sign, road] })

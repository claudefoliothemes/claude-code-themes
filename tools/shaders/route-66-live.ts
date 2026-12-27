// US Route 66 Live. The view down a two-lane road that keeps rolling, and one day on this
// computer's clock is the whole drive west. From five it is Chicago at dawn, a skyline ahead and
// street lamps beside the road. From eight the Midwest: green hills, a barn, telephone poles, and
// the arch at St. Louis far off. From eleven the plains: wheat, a grain elevator, a water tower, a
// windmill, and huge clouds. From two New Mexico: mesas, red earth, an adobe house, yucca. From
// four Arizona: red buttes, a snow peak, pines. From six California: the Mojave and its Joshua
// trees, with the sun going down at the end of the road. And from eight until dawn Santa Monica at
// night: the road has reached the beach and stops rolling, palms stand beside it, and ahead are
// the pier, a lit Ferris wheel, a small roller coaster, the ocean, and the moon. Each stretch
// fades into the next over half an hour. A green road sign to the right of the chat names the
// place, under a black and white US 66 shield. A pointer is a warm light and steers the
// headlights; a press is a burst of speed, and at the pier it sets the wheel's lights chasing.
// The time arrives as `values`: where the hour stands on a 24-hour dial, set by the mod once a
// minute. "far" draws the sky and everything on the horizon at half sharpness, since none of it
// has fine edges; the picture adds the stars, the ground, the road, whatever stands beside it, and
// the sign. The sign's letters are kept as numbers, as in Good Vibes Live: "letters" lays the
// lines out in knots and "inked" joins them with thick round strokes, once; "hold" remembers
// which place is up, "trip" how far the road has rolled, and "sign" draws the line that is up.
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
  [62, 64, 64, 64],
  [126, 65, 65, 65],
  [62, 0, 0, 0],
  [8, 8, 8, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
])
const WORDS = table([
  [259, 105, 225, 911],
  [0, 0, 393, 300],
  [494, 617, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [8, 8, 0, 0],
  [659, 27, 492, 309],
  [915, 0, 301, 627],
  [687, 306, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 8, 0, 0],
  [692, 620, 897, 0],
  [0, 0, 367, 44],
  [488, 45, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [6, 8, 0, 0],
  [417, 577, 393, 492],
  [28, 0, 180, 56],
  [19, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [9, 5, 0, 0],
  [51, 654, 1, 166],
  [28, 0, 174, 23],
  [173, 312, 483, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [9, 10, 0, 0],
  [390, 225, 659, 193],
  [902, 0, 577, 841],
  [463, 1, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 7, 0, 0],
  [34, 626, 500, 919],
  [0, 0, 35, 300],
  [486, 466, 41, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [8, 10, 0, 0],
  [51, 654, 1, 493],
  [302, 35, 453, 4],
  [207, 640, 168, 0],
  [498, 129, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [12, 10, 4, 0],
  [990, 0, 0, 0],
  [0, 0, 0, 0],
  [2, 0, 0, 0],
  [629, 0, 0, 0],
  [0, 0, 0, 0],
  [2, 0, 0, 0],
  [493, 180, 12, 0],
  [0, 0, 0, 0],
  [5, 0, 0, 0],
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
// At Santa Monica: how far ahead the tarmac ends and the pier's boards begin.
const SHORE = 1.6
// The sign: where its middle is across the window, where its words start down it, and the size
// of one square of a letter, in window heights.
const SIGN_AT = 0.785
const SIGN_TOP = 0.475
const SQUARE = 0.0026
// A line stays up at least this long, so the hours of a fast clock do not flicker past.
const STAYS = 0.7

// The stretches of the road, in order: Chicago, the Midwest, the plains, New Mexico, Arizona,
// California, Santa Monica. The ground's color in daylight, and how strongly crops are in rows.
const GROUND = table([
  [0.2, 0.2, 0.22, 0],
  [0.15, 0.3, 0.1, 0.5],
  [0.42, 0.33, 0.12, 0.4],
  [0.4, 0.2, 0.12, 0],
  [0.44, 0.22, 0.13, 0],
  [0.4, 0.33, 0.22, 0],
  [0.3, 0.27, 0.2, 0],
])
// What stands beside the road on each stretch: street lamps, telephone poles (twice), yucca,
// pines, Joshua trees, palms. How tall (in heights of the eye above the road), half the trunk's
// width, how far apart, and how big the crown is.
const THINGS = table([
  [6.5, 0.05, 4, 0],
  [6.5, 0.06, 5, 0],
  [6.5, 0.06, 6, 0],
  [1.2, 0.05, 3, 0.62],
  [5.5, 0.08, 2.5, 1.3],
  [2.7, 0.14, 3.5, 0.95],
  [8, 0.08, 4, 1.7],
])
// The same things' tops: how many points the crown has, its kind (0 round, 1 a cone in tiers, 2
// three tufts on a split trunk), whether there are crossbars, and whether there is a lamp on an arm.
const TOPS = table([[0, 0, 0, 1], [0, 0, 1, 0], [0, 0, 1, 0], [13, 0, 0, 0], [0, 1, 0, 0], [9, 2, 0, 0], [11, 0, 0, 0]])
// Their color in daylight, and how far out from the road's edge they stand.
const TINTS = table([[0.34, 0.35, 0.38, 0.14], [0.3, 0.2, 0.13, 0.5], [0.3, 0.2, 0.13, 0.5], [0.36, 0.45, 0.28, 0.7], [0.08, 0.22, 0.12, 0.9], [0.3, 0.34, 0.18, 0.9], [0.13, 0.22, 0.11, 0.45]])

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// One of a row's four numbers.
const pick = (row: vec4, i: number) => (i < 0.5 ? row.x : i < 1.5 ? row.y : i < 2.5 ? row.z : row.w)

// A flat-topped rise where a wave is high: mesas and buttes.
const plateau = (s: number) => smoothstep(0.5, 0.68, s)
// 1 below a height, 0 above it, soft over `e`.
const under = (h: number, top: number, e: number) => smoothstep(top + e, top - e, h)
// 1 within `half` of the middle, 0 outside, soft over `e`.
const within = (d: number, half: number, e: number) => smoothstep(half + e, half - e, abs(d))

// The hour on the clock, 0 to 24.
const hourNow = () => fract(atan(clock.dayX, clock.dayY) / TAU + 1) * 24
// Where along the drive an hour is: 0 Chicago (from five), 1 the Midwest (eight), 2 the plains
// (eleven), 3 New Mexico (two), 4 Arizona (four), 5 California (six), 6 Santa Monica (eight until
// dawn), and 7 is Chicago again. Each change takes half an hour.
const legOf = (hour: number) => {
  const h = hour < 5.25 ? hour + 24 : hour
  return smoothstep(7.75, 8.25, h) + smoothstep(10.75, 11.25, h) + smoothstep(13.75, 14.25, h) + smoothstep(15.75, 16.25, h) + smoothstep(17.75, 18.25, h) + smoothstep(19.75, 20.25, h) + smoothstep(28.75, 29.25, h)
}
// How much of stretch `i` shows at a place along the drive.
const share = (at: number, i: number) => {
  const a = floor(at)
  const f = at - a
  const b = a > 5.5 ? a - 6 : a + 1
  const first7 = a > 6.5 ? 0 : a
  return (abs(first7 - i) < 0.5 ? 1 - f : 0) + (abs(b - i) < 0.5 && a < 6.5 ? f : 0)
}

// What the hour comes to, worked out once a frame so no spot has to: where along the drive it is
// (x), how much daylight there is (y), how near sunrise or sunset it is (z), and how much night (w).
const light = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, p => {
  const hour = hourNow()
  const high = sin((PI * (hour - 6)) / 13)
  return vec4(legOf(hour) + 0 * p.uv.x, smoothstep(-0.08, 0.32, high), exp(-high * high * 14), 1 - smoothstep(-0.32, 0, high))
})
// And the rest: the hour (x), how far the sun has come round to the front (y), and where the moon
// is, as a share of the window's width (z) and down from the top (w).
const orbit = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, p => {
  const hour = hourNow()
  const moonWay = (fract((hour - 19) / 24 + 1) * 24) / 11
  return vec4(hour + 0 * p.uv.x, smoothstep(11, 13, hour), 0.1 + 0.82 * moonWay, moonWay < 1.1 ? HORIZON - 0.02 - sin(PI * moonWay) * 0.42 : 2)
})

// Every line laid out in knots, one square a texel: 12 blocks, four across and three up, each
// 140 squares by 56. The first eight are the places, the next two the shield's 66 and US, and
// the one after a motel's sign. A
// line's rows are centered across the block and down it; a letter takes nine squares across and
// a row thirteen down.
const letters: Buffer = buffer({ size: [560, 168], once: true, filter: 'nearest' }, (p): vec4 => {
  const bi = floor(p.cell.x / 140)
  const bj = floor(p.cell.y / 56)
  const n = bj * 4 + bi
  const across = p.cell.x - bi * 140
  const isShield = n > 7.5
  const base = isShield ? 56 + (min(n, 10) - 8) * 3 : n * 7
  const counts = WORDS.at(min(base + 6, 55))
  const rows = (counts.x > 0.5 ? 1 : 0) + (counts.y > 0.5 ? 1 : 0) + (counts.z > 0.5 ? 1 : 0) + (counts.w > 0.5 ? 1 : 0)
  const down = 55 - (p.cell.y - bj * 56) - (isShield ? 0 : floor((4 - rows) * 6.5))
  const line = floor((down - 3) / 13)
  const row = down - 4 - line * 13
  const k = clamp(line, 0, 3)
  const lengthAt = isShield ? 8 : 24 + k
  const length = pick(WORDS.at(base + floor(lengthAt / 4)), lengthAt - 4 * floor(lengthAt / 4))
  const from = floor((141 - 9 * length) / 2)
  const nth = floor((across - from) / 9)
  const col = across - from - nth * 9 - 1
  const c = clamp(nth, 0, 14)
  const pairAt = (isShield ? 0 : 6 * k) + floor(c / 2)
  const both = pick(WORDS.at(base + floor(pairAt / 4)), pairAt - 4 * floor(pairAt / 4))
  const second = floor(both / 32)
  const letter = c - 2 * floor(c / 2) > 0.5 ? second : both - second * 32
  const r = clamp(row, 0, 8)
  const bits = pick(FONT.at(letter * 3 + floor(r / 4)), r - 4 * floor(r / 4))
  const place = floor(pow(2, 6 - clamp(col, 0, 6)) + 0.5)
  const isKnot = n < 10.5 && line > -0.5 && line < (isShield ? 0.5 : 3.5) && row > -0.5 && row < 8.5 && nth > -0.5 && nth < length - 0.5 && col > -0.5 && col < 6.5 && fract(floor(bits / place) * 0.5) > 0.25
  return vec4(isKnot ? 1 : 0, 0, 0, 1)
})

// How far a spot is, squared, from the stroke that joins a knot to its neighbor, when both are there.
const stroke = (qx: number, qy: number, here: number, ax: number, ay: number, ex: number, ey: number) => {
  const there = letters.at(vec2(ax + ex, ay + ey)).x
  const far1 = clamp((qx * ex + qy * ey) / (ex * ex + ey * ey), 0, 1)
  const dx = qx - far1 * ex
  const dy = qy - far1 * ey
  return here > 0.5 && there > 0.5 ? dx * dx + dy * dy : 9
}

// The same sheet at two texels a square, inked: each knot is joined to its neighbors (beside,
// above, and on both slants) by a stroke two squares thick with round ends. It keeps how far each
// spot is from the middle of the nearest stroke: 1 on it, 0.5 at the letter's edge, 0 far away.
const inked: Buffer = buffer({ size: [1120, 336], once: true, filter: 'linear' }, (p): vec4 => {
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
  return inked.sample(vec2((bi * 140 + clamp(across, 0.5, 139.5)) / 560, (bj * 56 + 56 - clamp(down, 0.5, 55.5)) / 168)).x
}

// Which place's line is up (x), the one before it (y), and when it changed (z). Chicago from
// five, St. Louis from eight, Tulsa from eleven, Amarillo from one, Santa Fe from two, Flagstaff
// from four, Barstow from six, and Santa Monica from eight until dawn. It follows the clock, but
// never changes twice within STAYS seconds.
const hold: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = hold.at(vec2(0, 0))
  const h = hourNow()
  const place = h < 5 ? 7 : h < 8 ? 0 : h < 11 ? 1 : h < 13 ? 2 : h < 14 ? 3 : h < 16 ? 4 : h < 18 ? 5 : h < 20 ? 6 : 7
  const isNew = first || was.w < 0.5
  const isDue = !isNew && time - was.z > STAYS && abs(place - was.x) > 0.5
  const shown = isNew || isDue ? place : was.x
  const before = isNew ? place : isDue ? was.x : was.y
  const since = isNew ? -99 : isDue ? time : was.z
  return vec4(shown + 0 * p.uv.x, before, since, 1)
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
// left (y). It starts over every sixty, which every pattern on the road divides evenly, and it
// slows to a stop at Santa Monica.
const trip: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = trip.at(vec2(0, 0))
  const rush = exp(-press.sample(vec2(0.5, 0.5)).z * 1.1)
  const parked = share(legOf(hourNow()), 6)
  const gone = first ? 0 : was.x + dt * (0.55 + 3.2 * rush) * (1 - parked)
  return vec4(fract(gone / 60) * 60 + 0 * p.uv.x, rush, 0, 1)
})

// The line that is up, drawn small each frame: 140 squares by 56 at two texels a square (x the
// letters, y the same a step down and to the right for their shade), and over it two strips 16
// squares tall for the shield's 66 and its US. When the place changes the old line thins away as
// it sinks and the new one fills out as it drops in; a press makes the letters jump.
const sign = buffer({ size: [280, 176], filter: 'linear' }, (p): vec4 => {
  const now = hold.at(vec2(0, 0))
  const pop = exp(-press.sample(vec2(0.5, 0.5)).z * 3)
  const fresh = time - now.z
  const isGoing = fresh < 0.3
  const show = isGoing ? 1 - fresh / 0.3 : clamp((fresh - 0.3) / 0.35, 0, 1)
  const isTop = p.cell.y > 143.5
  const isStrip = p.cell.y > 111.5
  const across = (p.cell.x + 0.5) / 2
  const down = isTop ? 88 - (p.cell.y + 0.5) / 2 : isStrip ? 72 - (p.cell.y + 0.5) / 2 : 56 - (p.cell.y + 0.5) / 2 + 1.2 * pop + (1 - show) * (isGoing ? -2.5 : 2.5)
  const block = isTop ? 9 : isStrip ? 8 : isGoing ? now.y : now.x
  const thin = isStrip ? 0 : 1 - show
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

// A big cloud: four round heaps on a flat base. 1 inside it.
const cloud = (dx: number, dy: number) => {
  const a = 0.42 - sqrt((dx + 0.55) * (dx + 0.55) + dy * dy)
  const b = 0.62 - sqrt(dx * dx + (dy + 0.28) * (dy + 0.28))
  const c = 0.45 - sqrt((dx - 0.55) * (dx - 0.55) + (dy + 0.05) * (dy + 0.05))
  const d = 0.5 - sqrt((dx - 0.15) * (dx - 0.15) + (dy - 0.05) * (dy - 0.05))
  return smoothstep(0, 0.07, max(max(a, b), max(c, d))) * smoothstep(0.2, 0.13, dy)
}

// The sky and everything that stands on the horizon, at half sharpness: the sky for the hour,
// the sun ahead in the afternoon, and each stretch's skyline, hills, mesas or pier.
const far: Buffer = buffer({ scale: 0.5, float: 16, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const t = 1 - p.uv.y
  const e = 2.2 / size.y
  const mx = x - VP_AT * wide
  const hgt = HORIZON - t

  // The hour, and from it how high the sun stands: 1 at midday, 0 on the horizon, below 0 at night.
  const sky1 = light.at(vec2(0, 0))
  const sky2 = orbit.at(vec2(0, 0))
  const hour = sky2.x
  const high = sin((PI * (hour - 6)) / 13)
  const daylight = sky1.y
  const dusk = sky1.z
  const lamp = 1 - daylight
  const lightOn = mix(0.1, 1, daylight) * (1 - 0.3 * dusk)
  // The drive is westward: the morning sun is behind you, and from noon it comes down ahead to
  // set at the end of the road.
  const ahead = sky2.y
  const sunX = mx - 0.02
  const sunT = t - (HORIZON - 0.02 - high * 0.5)
  const side = mix(0.6, 0.3 + 0.7 * exp(-(sunX * sunX) / 0.5), ahead)
  const warm = dusk * side

  // The sky: dark blue at night, a deep blue by day, lighter toward the horizon, with a band of
  // orange low down and violet above it while the sun is near the horizon.
  const up = clamp(hgt / HORIZON, 0, 1)
  const top = up * (2 - up)
  const low = (1 - up) * (1 - up)
  let r = mix(mix(0.04, 0.012, top), mix(0.32, 0.05, top), daylight) * (1 - 0.15 * dusk) + warm * 0.8 * low + dusk * 0.16 * up * (1 - up)
  let g = mix(mix(0.07, 0.02, top), mix(0.5, 0.16, top), daylight) * (1 - 0.3 * dusk) + warm * 0.38 * low + dusk * 0.03 * up
  let b = mix(mix(0.16, 0.06, top), mix(0.66, 0.36, top), daylight) * (1 - 0.2 * dusk) + warm * 0.18 * low + dusk * 0.2 * up
  const hazeR = mix(0.04, 0.32, daylight) * (1 - 0.15 * dusk) + warm * 0.8
  const hazeG = mix(0.07, 0.5, daylight) * (1 - 0.3 * dusk) + warm * 0.38
  const hazeB = mix(0.16, 0.66, daylight) * (1 - 0.2 * dusk) + warm * 0.18
  const sun2 = sunX * sunX + sunT * sunT
  const glow = (exp(-sun2 * 26) * 0.5 + exp(-sun2 * 3) * 0.2) * (daylight * 0.45 + dusk) * ahead
  const disc = smoothstep(0.036, 0.033, sqrt(sun2)) * smoothstep(-0.25, -0.1, high) * ahead
  r = mix(r + glow, 1, disc)
  g = mix(g + glow * (0.75 - 0.3 * dusk), 0.93 - 0.3 * dusk, disc)
  b = mix(b + glow * (0.45 - 0.3 * dusk), 0.72 - 0.45 * dusk, disc)

  // The moon: a thin crescent that rises as the sun sets and is down again by six.
  const moonX = x - sky2.z * wide
  const moonT = t - sky2.w
  const moon = smoothstep(0.0275, 0.025, sqrt(moonX * moonX + moonT * moonT)) * smoothstep(0.0215, 0.025, sqrt((moonX - 0.011) * (moonX - 0.011) + (moonT + 0.007) * (moonT + 0.007))) * sky1.w
  r = mix(r, 0.9, moon)
  g = mix(g, 0.92, moon)
  b = mix(b, 0.96, moon)

  const at = sky1.x
  const strata = 0.86 + 0.14 * sin(hgt * 430)

  // Chicago: two rows of towers, a few tall ones with masts, and windows still lit at dawn.
  const w0 = share(at, 0)
  if (w0 > 0.003 && hgt > -0.01) {
    const env = 0.3 + exp(-((mx - 0.22) * (mx - 0.22)) / 0.1)
    const farAt = (mx + 4) / 0.028
    const farTop = (0.025 + 0.07 * hash(floor(farAt), 3)) * env
    const farRow = under(hgt, farTop, e) * (fract(farAt) > 0.08 ? 1 : 0) * w0
    r = mix(r, mix(0.16 * lightOn, hazeR, 0.55), farRow)
    g = mix(g, mix(0.19 * lightOn, hazeG, 0.55), farRow)
    b = mix(b, mix(0.26 * lightOn, hazeB, 0.55), farRow)
    const nearAt = (mx + 4.013) / 0.043
    const nearTop = (0.03 + 0.11 * hash(floor(nearAt), 9)) * env
    const d1 = mx - 0.17
    const tall1 = max(max(within(d1, 0.022, e) * under(hgt, 0.2, e), within(d1, 0.016, e) * under(hgt, 0.25, e)), max(within(d1, 0.01, e) * under(hgt, 0.285, e), within(abs(d1) - 0.006, 0.0012, e) * under(hgt, 0.345, e)))
    const d2 = mx - 0.31
    const tall2 = within(d2, 0.015, e) * under(hgt, 0.215 - d2 * 1.2, e)
    const d3 = mx - 0.055
    const tall3 = max(within(d3, 0.017 - 0.02 * hgt, e) * under(hgt, 0.235, e), within(abs(d3) - 0.006, 0.0011, e) * under(hgt, 0.3, e))
    const city = max(max(under(hgt, nearTop, e) * (fract(nearAt) > 0.07 ? 1 : 0), tall1), max(tall2, tall3)) * w0
    const pane = (hash(floor(x / 0.0085), floor(hgt / 0.011)) > 0.58 ? 1 : 0) * (fract(x / 0.0085) > 0.3 ? 1 : 0) * (fract(hgt / 0.011) > 0.35 ? 1 : 0)
    const lit = pane * (lamp * 0.75 + daylight * 0.06)
    r = mix(r, 0.075 * lightOn + lit + warm * 0.05, city)
    g = mix(g, 0.09 * lightOn + lit * 0.8, city)
    b = mix(b, 0.13 * lightOn + lit * 0.45, city)
  }

  // The Midwest: far hills, the arch at St. Louis, nearer hills with trees, and a red barn with a silo.
  const w1 = share(at, 1)
  if (w1 > 0.003 && hgt > -0.01) {
    const hill = under(hgt, 0.028 + 0.02 * sin(mx * 3 + 1) + 0.012 * sin(mx * 7.3 + 2), e) * w1
    r = mix(r, mix(0.16 * lightOn, hazeR, 0.45), hill)
    g = mix(g, mix(0.3 * lightOn, hazeG, 0.45), hill)
    b = mix(b, mix(0.2 * lightOn, hazeB, 0.45), hill)
    const da = (mx - 0.075) / 0.033
    const db = (mx - 0.075) / 0.027
    const arch = under(hgt, 0.066 * (1 - da * da), e) * (1 - under(hgt, 0.058 * (1 - db * db), e)) * (abs(da) < 1 ? 1 : 0) * w1
    r = mix(r, 0.72 * lightOn + warm * 0.15, arch)
    g = mix(g, 0.78 * lightOn + warm * 0.08, arch)
    b = mix(b, 0.84 * lightOn, arch)
    const woods = 0.007 * abs(sin(mx * 43)) * smoothstep(0.1, 0.5, sin(mx * 5.2 + 1))
    const knoll = under(hgt, 0.012 + 0.012 * sin(mx * 4.1 + 0.3) + 0.005 * sin(mx * 11 + 1) + woods, e) * w1
    r = mix(r, 0.1 * lightOn, knoll)
    g = mix(g, 0.26 * lightOn, knoll)
    b = mix(b, 0.09 * lightOn, knoll)
    const dbarn = mx + 0.16
    const barn = max(within(dbarn, 0.021, e) * under(hgt, 0.024, e), within(dbarn, 0.024, e) * under(hgt, min(0.024 + 0.9 * (0.024 - abs(dbarn)), 0.038), e)) * w1
    r = mix(r, 0.5 * lightOn, barn)
    g = mix(g, 0.11 * lightOn, barn)
    b = mix(b, 0.09 * lightOn, barn)
    const door = within(dbarn, 0.005, e) * under(hgt, 0.013, e) * w1
    const dsilo = dbarn - 0.034
    const silo = max(within(dsilo, 0.0065, e) * under(hgt, 0.036 + sqrt(max(0.0000423 - dsilo * dsilo, 0)), e), door)
    r = mix(r, 0.64 * lightOn, silo * w1)
    g = mix(g, 0.65 * lightOn, silo * w1)
    b = mix(b, 0.68 * lightOn, silo * w1)
  }

  // The plains: huge clouds, a flat horizon of wheat, a grain elevator, a water tower, and a
  // windmill turning in the right margin.
  const w2 = share(at, 2)
  if (w2 > 0.003 && hgt > -0.01) {
    const c1x = (x - 0.19 * wide) / 0.17
    const c1y = (t - 0.3) / 0.17
    const c2x = (x - 0.93 * wide) / 0.14
    const c2y = (t - 0.2) / 0.14
    const c3x = (x - 0.6 * wide) / 0.21
    const c3y = (t - 0.34) / 0.21
    const puffs = max(max(cloud(c1x, c1y), cloud(c2x, c2y)), cloud(c3x, c3y)) * 0.92 * w2
    const shade = 1 - 0.3 * smoothstep(0.3, 0.6, t)
    r = mix(r, 0.9 * lightOn * shade + warm * 0.2, puffs)
    g = mix(g, 0.91 * lightOn * shade + warm * 0.08, puffs)
    b = mix(b, 0.94 * lightOn * shade, puffs)
    const de = mx + 0.15
    const tubes = within(de + 0.012, 0.02, e) * under(hgt, 0.058, e)
    const house = within(de - 0.018, 0.009, e) * under(hgt, 0.09, e)
    const gallery = within(de + 0.012, 0.018, e) * under(hgt, 0.068, e)
    const elevator = max(max(tubes, house), gallery) * w2
    const round = 0.84 + 0.16 * abs(sin((de + 0.032) * 314))
    r = mix(r, 0.78 * lightOn * round, elevator)
    g = mix(g, 0.77 * lightOn * round, elevator)
    b = mix(b, 0.73 * lightOn * round, elevator)
    const dt1 = mx - 0.07
    const tx = dt1 / 0.017
    const ty = (hgt - 0.062) / 0.011
    const tank = smoothstep(1.15, 0.9, tx * tx + ty * ty)
    const legs = (within(abs(dt1) - 0.005 - 0.009 * (1 - hgt / 0.055), 0.0011, e) + within(dt1, 0.0013, e)) * under(hgt, 0.056, e)
    const tower = max(tank, min(legs, 1)) * w2
    r = mix(r, 0.8 * lightOn, tower)
    g = mix(g, 0.82 * lightOn, tower)
    b = mix(b, 0.84 * lightOn, tower)
    const dw = x - 0.94 * wide
    const fy = hgt - 0.158
    const fr = sqrt(dw * dw + fy * fy)
    const frame = within(abs(dw) - 0.013 * (1 - hgt / 0.16), 0.0013, e) * under(hgt, 0.155, e)
    const fan = (fr < 0.027 && fr > 0.006 ? 1 : 0) * (fract((atan(fy, dw) / TAU) * 16 + time * 0.25) < 0.55 ? 1 : 0)
    const vane = (dw > 0 && dw < 0.046 ? 1 : 0) * within(fy, 0.0015 + 0.15 * dw, e)
    const mill = max(max(frame, fan), max(vane, smoothstep(0.006, 0.004, fr))) * w2
    r = mix(r, 0.5 * lightOn, mill)
    g = mix(g, 0.51 * lightOn, mill)
    b = mix(b, 0.53 * lightOn, mill)
  }

  // New Mexico: a far blue range, red mesas in layers, and an adobe house.
  const w3 = share(at, 3)
  if (w3 > 0.003 && hgt > -0.01) {
    const range3 = under(hgt, 0.03 + 0.022 * abs(sin(mx * 2.1 + 0.5)) + 0.008 * sin(mx * 6 + 1), e) * w3
    r = mix(r, mix(0.3 * lightOn, hazeR, 0.5), range3)
    g = mix(g, mix(0.26 * lightOn, hazeG, 0.5), range3)
    b = mix(b, mix(0.4 * lightOn, hazeB, 0.5), range3)
    const mesa = under(hgt, (0.015 + 0.075 * plateau(sin(mx * 1.9 + 0.4)) + 0.04 * plateau(sin(mx * 4.7 + 2.6))) * (0.25 + 0.75 * smoothstep(0.06, 0.3, abs(mx))), e) * w3
    r = mix(r, (0.5 * lightOn + warm * 0.1) * strata, mesa)
    g = mix(g, 0.23 * lightOn * strata, mesa)
    b = mix(b, 0.14 * lightOn * strata, mesa)
    const dh = mx + 0.14
    const adobe = max(within(dh, 0.03, e) * under(hgt, 0.022, e), within(dh + 0.008, 0.014, e) * under(hgt, 0.034, e)) * w3
    const beams = fract(dh / 0.006) < 0.3 && abs(hgt - 0.0185) < 0.0016 ? 0.55 : 1
    r = mix(r, 0.62 * lightOn * beams + warm * 0.08, adobe)
    g = mix(g, 0.42 * lightOn * beams, adobe)
    b = mix(b, 0.26 * lightOn * beams, adobe)
    const door3 = within(dh - 0.012, 0.0035, e) * under(hgt, 0.012, e) * w3
    r = mix(r, 0.08 * lightOn, door3)
    g = mix(g, 0.45 * lightOn, door3)
    b = mix(b, 0.46 * lightOn, door3)
    // A roadside motel in the right margin: a low white row of rooms with colored doors, and a
    // tall sign that says only what it is.
    const dm = x - 0.948 * wide
    const rooms = within(dm, 0.062, e) * under(hgt, 0.021, e) * w3
    const doors = fract(dm / 0.0155) < 0.28 && hgt < 0.014 ? 1 : 0
    const eave = hgt > 0.0175 ? 1 : 0
    r = mix(r, mix(mix(0.78, 0.1, doors), 0.55, eave) * lightOn, rooms)
    g = mix(g, mix(mix(0.76, 0.5, doors), 0.16, eave) * lightOn, rooms)
    b = mix(b, mix(mix(0.7, 0.52, doors), 0.12, eave) * lightOn, rooms)
    const pole = within(dm, 0.0022, e) * under(hgt, 0.17, e) * w3
    r = mix(r, 0.4 * lightOn, pole)
    g = mix(g, 0.41 * lightOn, pole)
    b = mix(b, 0.43 * lightOn, pole)
    const board = within(dm, 0.06, e) * within(hgt - 0.188, 0.02, e) * w3
    const word = smoothstep(0.42, 0.58, inkAt(10, 70 + dm / 0.0022, 8 + (0.188 - hgt) / 0.0022))
    const arrow = within(hgt - 0.222 - 0.5 * abs(dm), 0.006, e) * (abs(dm) < 0.03 ? 1 : 0) * w3
    r = mix(mix(r, mix(0.08, 0.98, word) * lightOn, board), 0.95 * lightOn, arrow)
    g = mix(mix(g, mix(0.46, 0.95, word) * lightOn, board), 0.75 * lightOn, arrow)
    b = mix(mix(b, mix(0.5, 0.9, word) * lightOn, board), 0.2 * lightOn, arrow)
  }

  // Arizona: a far peak with snow on it, red buttes, and a dark line of pines.
  const w4 = share(at, 4)
  if (w4 > 0.003 && hgt > -0.01) {
    const dp = mx - 0.1
    const peakTop = 0.135 * max(1 - abs(dp) / 0.21, 0) + 0.01 * sin(dp * 41) + 0.005 * sin(dp * 97 + 1)
    const peak = under(hgt, peakTop, e) * w4
    const snow = smoothstep(0.088, 0.098, hgt + 0.012 * sin(dp * 63))
    r = mix(r, mix(mix(0.27, 0.9, snow) * lightOn + warm * 0.1 * snow, hazeR, 0.4), peak)
    g = mix(g, mix(mix(0.3, 0.92, snow) * lightOn, hazeG, 0.4), peak)
    b = mix(b, mix(mix(0.42, 0.96, snow) * lightOn, hazeB, 0.4), peak)
    const open = 0.3 + 0.7 * smoothstep(0.1, 0.3, abs(mx))
    const butte = under(hgt, 0.012 + (0.12 * plateau(sin(mx * 2.9 + 1)) + 0.07 * plateau(sin(mx * 6.3 + 0.2))) * open, e) * w4
    r = mix(r, (0.6 * lightOn + warm * 0.15) * strata, butte)
    g = mix(g, 0.25 * lightOn * strata, butte)
    b = mix(b, 0.13 * lightOn * strata, butte)
    const stand = smoothstep(-0.05, -0.12, mx) + smoothstep(0.25, 0.4, mx)
    const pines = under(hgt, (0.01 + 0.014 * abs(sin(mx * 95)) * (0.5 + 0.5 * sin(mx * 13 + 2))) * stand, e) * w4
    r = mix(r, 0.05 * lightOn, pines)
    g = mix(g, 0.15 * lightOn, pines)
    b = mix(b, 0.08 * lightOn, pines)
  }

  // California: the bare ranges of the Mojave, with a gap where the road and the sun go through.
  const w5 = share(at, 5)
  if (w5 > 0.003 && hgt > -0.01) {
    const range5 = under(hgt, (0.035 + 0.04 * abs(sin(mx * 2.6 + 0.9)) + 0.014 * abs(sin(mx * 7.7 + 2))) * (0.4 + 0.6 * smoothstep(0.02, 0.25, abs(mx))), e) * w5
    r = mix(r, mix(0.36 * lightOn, hazeR, 0.5), range5)
    g = mix(g, mix(0.27 * lightOn, hazeG, 0.5), range5)
    b = mix(b, mix(0.36 * lightOn, hazeB, 0.5), range5)
    const foot = under(hgt, 0.01 + 0.022 * abs(sin(mx * 4.3 + 2.2)) * smoothstep(0.05, 0.3, abs(mx)) + 0.006 * sin(mx * 15), e) * w5
    r = mix(r, 0.34 * lightOn + warm * 0.06, foot)
    g = mix(g, 0.25 * lightOn, foot)
    b = mix(b, 0.2 * lightOn, foot)
  }

  // Santa Monica at night: the coast's lights to the right, the pier's sheds, a roller coaster,
  // and the Ferris wheel with its lights running. A press sets them chasing.
  const w6 = share(at, 6)
  if (w6 > 0.003 && hgt > -0.01) {
    const boost = exp(-press.sample(vec2(0.5, 0.5)).z * 0.45)
    const coast = under(hgt, 0.012 + 0.03 * smoothstep(0.25, 1.1, mx) * (1 + 0.25 * sin(mx * 9)), e) * (mx > 0.16 ? 1 : 0) * w6
    const town = hash(floor(x / 0.004), floor(hgt / 0.004)) > 0.88 ? 0.75 : 0
    r = mix(r, 0.03 + town, coast)
    g = mix(g, 0.035 + town * 0.8, coast)
    b = mix(b, 0.06 + town * 0.5, coast)
    const sheds = under(hgt, 0.016 + (fract(mx / 0.03) > 0.5 ? 0.01 : 0), e) * (mx > 0.008 && mx < 0.13 ? 1 : 0) * w6
    const panes = fract(mx / 0.006) > 0.4 && abs(hgt - 0.008) < 0.003 ? 0.8 : 0
    r = mix(r, 0.05 + panes, sheds)
    g = mix(g, 0.05 + panes * 0.75, sheds)
    b = mix(b, 0.08 + panes * 0.4, sheds)
    // The roller coaster: a track of humps on thin legs, with a bulb every so often.
    const xx = mx + 0.095
    const track = 0.02 + 0.034 * abs(sin(xx * 21 + 0.4)) * smoothstep(-0.2, -0.12, xx) * smoothstep(0.1, 0.03, xx)
    const inPark = xx > -0.2 && xx < 0.1 ? 1 : 0
    const rail = within(hgt - track, 0.0016, e) * inPark
    const posts = under(hgt, track, e) * (fract(xx / 0.011) < 0.14 ? 1 : 0) * inPark
    const bulbs = within(hgt - track, 0.003, e) * (fract(xx / 0.007) < 0.35 ? 1 : 0) * inPark
    const ride = max(rail, posts) * w6
    r = mix(r, 0.1, ride) + bulbs * w6 * 0.9
    g = mix(g, 0.1, ride) + bulbs * w6 * 0.55
    b = mix(b, 0.14, ride) + bulbs * w6 * 0.25
    // The wheel: a rim, twenty spokes, two legs, and rows of bulbs along the spokes in three colors.
    const dy = hgt - 0.12
    const rw = sqrt(xx * xx + dy * dy)
    const turn = (atan(dy, xx) / TAU) * 20 + time * 0.03
    const part = fract(turn)
    const off = min(part, 1 - part) * rw * 0.314
    const isIn = rw < 0.09 ? 1 : 0
    const spoke = smoothstep(0.0016, 0.0005, off) * isIn
    const rim = within(rw - 0.088, 0.0018, e) + within(rw - 0.07, 0.0012, e)
    const stand = within(abs(xx) - 0.045 * (1 - hgt / 0.12), 0.002, e) * under(hgt, 0.12, e)
    const wheel = min(max(spoke, max(rim, stand)), 1) * w6
    r = mix(r, 0.12, wheel)
    g = mix(g, 0.12, wheel)
    b = mix(b, 0.17, wheel)
    const ring = floor(rw / 0.0126)
    const chase = fract((floor(turn) / 20) * 2 + ring * 0.14 - time * (0.3 + 1.8 * boost))
    const bulb = smoothstep(0.0042, 0.0014, off) * (abs(fract(rw / 0.0126) - 0.5) < 0.24 ? 1 : 0) * isIn * (0.5 + 0.5 * sin(chase * TAU)) * w6 * (1 + 0.5 * boost)
    const hue = floor(chase * 3)
    const rimBulb = within(rw - 0.088, 0.003, e) * (fract(turn * 2) > 0.3 ? 1 : 0) * w6 * 0.8
    r = r + bulb * (hue < 0.5 ? 1 : hue < 1.5 ? 0.2 : 1) + rimBulb + exp(-rw * rw / 0.00005) * w6
    g = g + bulb * (hue < 0.5 ? 0.25 : hue < 1.5 ? 0.85 : 0.8) + rimBulb * 0.9 + exp(-rw * rw / 0.00005) * w6
    b = b + bulb * (hue < 0.5 ? 0.5 : hue < 1.5 ? 1 : 0.3) + rimBulb * 0.8 + exp(-rw * rw / 0.00005) * w6
  }

  return vec4(r, g, b, 1)
})

// One of the things beside the road, drawn in its own measure: lx across from its foot and ly up
// from the ground, in heights of the eye above the road. x is how much of the spot it covers and
// y the glow of its lamp, if it has one.
const thing = (lx: number, ly: number, soft: number, tall: number, half: number, crown: number, points: number, kind: number, bar: number, lamp: number, dir: number) => {
  const isFir = kind > 0.5 && kind < 1.5
  const isFork = kind > 1.5
  // How far outside each part a spot is (less than 0 inside it); the nearest part is the one drawn.
  const trunkTop = tall - crown * (isFir ? 1.4 : 0.5)
  const trunk = ly > 0 && ly < trunkTop ? abs(lx) - half : 9
  const upper = bar > 0.5 && abs(lx) < 0.85 ? abs(ly - tall + 0.5) - 0.07 : 9
  const lower = bar > 0.5 && abs(lx) < 0.6 ? abs(ly - tall + 1.15) - 0.06 : 9
  const arm = lamp > 0.5 && lx * dir > -0.05 && lx * dir < 1.15 ? abs(ly - tall) - 0.06 : 9
  // A crown with points: a yucca, a palm's fronds (wider than tall), or a Joshua tree's three tufts.
  const cy = (ly - tall + crown * 0.55) * (points > 10 ? 1.45 : 1)
  const round = abs(lx) + abs(cy) + 0.0001
  const turn = cy > 0 ? 1 - lx / round : 3 + lx / round
  const deep = points > 7 ? 0.5 : 0.25
  const spiky = 1 - deep + deep * abs(sin(turn * points * 0.785 + 0.6))
  const mainAt = (lx * lx + cy * cy) / (isFork ? 0.27 : 1)
  const leftAt = ((lx + 0.62 * crown) * (lx + 0.62 * crown) + (cy + 0.8 * crown) * (cy + 0.8 * crown)) / 0.176
  const rightAt = ((lx - 0.6 * crown) * (lx - 0.6 * crown) + (cy + 0.5 * crown) * (cy + 0.5 * crown)) / 0.194
  const ball = crown > 0.01 && !isFir ? sqrt(isFork ? min(mainAt, min(leftAt, rightAt)) : mainAt) - crown * spiky : 9
  // A cone in tiers: a pine.
  const down = (tall - ly) / (tall * 0.8)
  const fir = isFir && down > 0 && down < 1 ? abs(lx) - crown * down * (0.72 + 0.28 * fract(ly * 1.3)) : 9
  const nearest = min(min(min(trunk, upper), min(lower, arm)), min(ball, fir))
  const head = lamp / (1 + 30 * ((lx - dir * 1.1) * (lx - dir * 1.1) + (ly - tall + 0.12) * (ly - tall + 0.12)))
  return vec2(smoothstep(soft, -soft, nearest), head)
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

  const sky1 = light.at(vec2(0, 0))
  const sky2 = orbit.at(vec2(0, 0))
  const daylight = sky1.y
  const dusk = sky1.z
  const night = sky1.w
  const lamp = 1 - daylight

  // Across from where the road ends, and how far a spot is from there.
  const mx = x - VP_AT * wide
  const my = t - HORIZON
  const reach = sqrt(mx * mx + my * my)

  // Where along the drive this is: the stretch it is on, the next, and how far between them.
  const at = sky1.x
  const legA = floor(at) > 6.5 ? 0 : floor(at)
  const blend = at - floor(at)
  const legB = legA > 5.5 ? 0 : legA + 1
  const sea = (legA > 5.5 ? 1 - blend : 0) + (legB > 5.5 ? blend : 0)
  const city = (legA < 0.5 ? 1 - blend : 0) + (legB < 0.5 ? blend : 0)

  // The sky and the horizon, as "far" drew them.
  const back = far.sample(vec2(u, v))
  let r = back.x
  let g = back.y
  let b = back.z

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
  const star = seed > 0.9 && my < -0.11 ? exp(-off / (0.0000014 + 0.000003 * fract(seed * 7))) * twinkle * night * (0.7 + 0.9 * feel + 0.6 * rush) : 0
  r = r + star * 0.95
  g = g + star * 0.95
  b = b + star

  // Across from the moon, for its light on the sea.
  const moonX = x - sky2.z * wide

  // The headlights' reach, worked out here because what stands beside the road catches them too.
  const aim = 0.1 + 0.5 * hit.z * clamp((hit.x * wide - VP_AT * wide) / 0.4 - 0.1, -1.4, 1.4)

  // The ground. s: how far across the road a spot is, in the road's own measure. q: how far
  // along it. z: the same, counted on the road as it rolls.
  if (my > 0) {
    const dy = max(my, 0.0004)
    const s = mx / dy
    const q = DEPTH / dy
    const z = q + gone
    const fineS = one / dy
    const fineZ = (one * q) / dy
    const warm = dusk * mix(0.6, 0.3 + 0.7 * exp(-(mx * mx) / 0.5), sky2.y)
    const hazeR = mix(0.04, 0.32, daylight) * (1 - 0.15 * dusk) + warm * 0.8
    const hazeG = mix(0.07, 0.5, daylight) * (1 - 0.3 * dusk) + warm * 0.38
    const hazeB = mix(0.16, 0.66, daylight) * (1 - 0.2 * dusk) + warm * 0.18
    const beam = lamp * exp(-q * 0.42) * exp(-((s - aim) * (s - aim)) / 1.1)
    const lightOn = mix(0.1, 1, daylight) * (1 - 0.25 * dusk)

    // The land for this stretch: its color, crops in rows where there are crops, tufts of brush
    // where it is dry, the Painted Desert's bands in Arizona, and the sea at Santa Monica.
    const landA = GROUND.at(legA)
    const landB = GROUND.at(legB)
    const landR = mix(landA.x, landB.x, blend)
    const landG = mix(landA.y, landB.y, blend)
    const landB2 = mix(landA.z, landB.z, blend)
    const rows = mix(landA.w, landB.w, blend) * (0.5 + 0.5 * sin(s * 34)) * smoothstep(0.012, 0.07, dy)
    const cellS = floor(s * 2.5)
    const cellZ = floor(z * 5)
    const tuftSeed = hash(cellS + 31, cellZ - 300 * floor(cellZ / 300) + 5)
    const ts = fract(s * 2.5) - 0.2 - 0.6 * fract(tuftSeed * 13.7)
    const tz = fract(z * 5) - 0.2 - 0.6 * fract(tuftSeed * 71.3)
    const tuft = tuftSeed > 0.62 ? smoothstep(0.03, 0.008, ts * ts + tz * tz * 7) * smoothstep(0.004, 0.03, dy) * (1 - city) * (1 - sea) : 0
    const grit = hash(floor(p.point.x * 1.2), floor(p.point.y * 1.2)) - 0.5
    const dark = (1 - 0.35 * tuft) * (1 - 0.22 * rows)
    let gr = (landR * lightOn + warm * 0.1 + beam * 0.1 + sea * 0.03) * dark + grit * 0.014
    let gg = (landG * lightOn + warm * 0.03 + beam * 0.085 + sea * 0.028) * dark + grit * 0.012
    let gb = (landB2 * lightOn + beam * 0.06 + sea * 0.03) * dark + grit * 0.01
    const desert = (abs(legA - 4) < 0.5 ? 1 - blend : 0) + (abs(legB - 4) < 0.5 ? blend : 0)
    if (desert > 0.003) {
      const painted = desert * smoothstep(0.11, 0.03, dy) * (0.5 + 0.5 * sin(q * 2.3 + 0.6 * sin(s * 0.7))) * 0.6
      gr = mix(gr, 0.62 * lightOn, painted)
      gg = mix(gg, 0.5 * lightOn, painted)
      gb = mix(gb, 0.56 * lightOn, painted)
    }
    // The sea beyond the sand: dark water, a line of surf, and the moon's light broken on it.
    if (sea > 0.003) {
      const water = sea * smoothstep(SHORE - 0.15, SHORE + 0.15, q)
      const wave = q - SHORE - 0.1 * sin(s * 2.5 + time * 0.7)
      const surf = exp(-(wave * wave) / 0.012) * 0.3
      const glitter = (hash(floor(x / 0.005), floor(q * 30 + time * 0.6)) > 0.78 ? 1 : 0) * exp(-(moonX * moonX) / 0.006) * night * 0.5
      const lights = (hash(floor(x / 0.006), floor(q * 22 + time * 0.4)) > 0.7 ? 1 : 0) * exp(-((mx + 0.095) * (mx + 0.095)) / 0.008) * 0.35
      gr = mix(gr, 0.02 + glitter + lights + surf, water)
      gg = mix(gg, 0.05 + glitter + lights * 0.5 + surf, water)
      gb = mix(gb, 0.09 + glitter + lights * 0.7 + surf, water)
    }

    // The road: dark tarmac, a white line down each edge, and yellow dashes down the middle that
    // come toward you. Far off the dashes run together. At Santa Monica it becomes the pier's
    // boards where the sand ends, with a rail of small lights down each side.
    const onPier = sea * smoothstep(SHORE - 0.1, SHORE + 0.1, q)
    const tar = mix(0.02, 0.088, daylight) + grit * 0.016 + beam * 0.11
    const board = 0.16 * (fract(z * 9) < 0.14 ? 0.6 : 1) + 0.06
    const isRoad = smoothstep(-fineS, fineS, s - LEFT) * smoothstep(fineS, -fineS, s - RIGHT)
    gr = mix(gr, mix(tar, board * 1.5, onPier), isRoad)
    gg = mix(gg, mix(tar * 1.03, board, onPier), isRoad)
    gb = mix(gb, mix(tar * 1.12, board * 0.6, onPier), isRoad)
    const shine = (mix(0.16, 0.7, daylight) + 1.1 * beam) * (1 - onPier)
    const edge = smoothstep(0.032 + fineS, 0.032 - fineS, abs(s - RIGHT + 0.2)) + smoothstep(0.032 + fineS, 0.032 - fineS, abs(s - LEFT - 0.2))
    const part = fract(z)
    const dash = mix(smoothstep(0, fineZ, part) * smoothstep(0.45, 0.45 - fineZ, part), 0.45, smoothstep(0.12, 0.45, fineZ))
    const mid = smoothstep(0.032 + fineS, 0.032 - fineS, abs(s - MID)) * dash
    gr = mix(mix(gr, 0.86 * shine, edge * (1 - onPier)), 0.95 * shine, mid * (1 - onPier))
    gg = mix(mix(gg, 0.87 * shine, edge * (1 - onPier)), 0.72 * shine, mid * (1 - onPier))
    gb = mix(gb, 0.86 * shine, edge * (1 - onPier)) * (1 - mid * (1 - onPier)) + 0.18 * shine * mid * (1 - onPier)
    const rail = onPier * (smoothstep(0.1, 0.04, abs(s - RIGHT - 0.05)) + smoothstep(0.1, 0.04, abs(s - LEFT + 0.05))) * (fract(q * 3) < 0.4 ? 1 : 0.25)
    gr = gr + rail * 0.9
    gg = gg + rail * 0.7
    gb = gb + rail * 0.35

    const haze = 0.5 * exp(-dy * 10) * (1 - 0.8 * sea)
    const ground = smoothstep(0, 1.5 * one, my)
    r = mix(r, mix(gr, hazeR, haze), ground)
    g = mix(g, mix(gg, hazeG, haze), ground)
    b = mix(b, mix(gb, hazeB, haze), ground)
  }

  // What stands beside the road, on both sides and all the way to the horizon: for each side,
  // the two nearest in depth to this spot. They change kind halfway through a change of stretch.
  const kind = blend < 0.5 ? legA : legB
  const fade = smoothstep(0, 0.5, abs(1 - 2 * blend))
  const shape = THINGS.at(kind)
  const tops = TOPS.at(kind)
  const tint = TINTS.at(kind)
  const lap = gone - shape.z * floor(gone / shape.z)
  const lightAll = mix(0.16, 1, daylight) * (1 - 0.3 * dusk)
  // A spot right of where the road ends can only be on the right-hand row, and so for the left.
  const isRight = mx > 0
  const sP = isRight ? RIGHT + tint.w : LEFT - tint.w
  const dir = isRight ? -1 : 1
  const col = max(mx / sP, 0.0012)
  const zc = DEPTH / col
  const z1 = shape.z * floor((zc + lap) / shape.z) - lap
  // Tall things fade sooner as they come near, so no trunk sweeps across the chat.
  const closest = clamp(0.95 / shape.x, 0.14, 0.45)
  let cover = 0
  let glow = 0
  for (const j of range(2)) {
    const zn = z1 + shape.z * j
    const dn = DEPTH / max(zn, 0.05)
    const show = (zn > 0.1 ? 1 : 0) * smoothstep(closest, closest * 0.55, dn) * smoothstep(0.0025, 0.006, dn)
    const drawn = thing((mx - sP * dn) / dn, (dn - my) / dn, one / dn, shape.x, shape.y, shape.w, tops.x, tops.y, tops.z, tops.w, dir)
    cover = max(cover, drawn.x * show)
    glow = max(glow, drawn.y * show)
  }
  // Wires from pole to pole, which all run to where the road ends.
  const lift = (1.5 - shape.x) * col
  const thick = 0.0009 + 0.012 * col
  const wires = tops.z * smoothstep(thick, 0, min(abs(my - (lift * sP) / (sP + 0.8 * dir)), abs(my - (lift * sP) / (sP - 0.8 * dir)))) * smoothstep(closest, closest * 0.55, col)
  // At the pier the left-hand row is left out, so the wheel stands clear.
  const rowOn = isRight ? 1 : 1 - (kind > 5.5 ? 1 : 0)
  const body = max(cover, wires * 0.55) * fade * rowOn
  r = mix(r, tint.x * lightAll, body) + glow * fade * rowOn * lamp * 0.9
  g = mix(g, tint.y * lightAll, body) + glow * fade * rowOn * lamp * 0.75
  b = mix(b, tint.z * lightAll, body) + glow * fade * rowOn * lamp * 0.45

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

  // The sign: two posts standing on the shoulder and a green panel with a white line round it.
  // By night it shows up as a sign does in headlights.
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
  const isBoard = smoothstep(one, -one, panel)
  const shade = 1 - 0.22 * clamp((t - panelTop) / (2 * halfY), 0, 1)
  r = mix(r, 0.035 * glowing * shade, isBoard)
  g = mix(g, 0.43 * glowing * shade, isBoard)
  b = mix(b, 0.27 * glowing * shade, isBoard)
  const rim = smoothstep(0.0016 + one, 0.0016 - one, abs(panel + 0.0055))
  r = mix(r, 0.93 * glowing, rim)
  g = mix(g, 0.95 * glowing, rim)
  b = mix(b, 0.92 * glowing, rim)

  // The place, in white capitals with a little shade behind them.
  const across = cx / SQUARE + 70
  const down = (t - SIGN_TOP) / SQUARE
  if (across > 0 && across < 140 && down > 0 && down < 56) {
    const ink = sign.sample(vec2(across / 140, min((56 - down) / 88, 0.633)))
    const fine = (0.7 * one) / SQUARE
    const cast = smoothstep(fine, -fine, 1 - 2 * ink.y) * 0.45
    const white = smoothstep(fine, -fine, 1 - 2 * ink.x)
    r = mix(mix(r, 0.01, cast), 0.95 * glowing, white)
    g = mix(mix(g, 0.2, cast), 0.96 * glowing, white)
    b = mix(mix(b, 0.12, cast), 0.93 * glowing, white)
  }

  // The route shield on top of the sign: white with a black edge, a point at the foot and three
  // at the head, a small US and a large 66.
  const sx = (cx - halfX + 0.042) / 0.064
  const sy = (t - panelTop + 0.075) / 0.07
  if (sx > -0.6 && sx < 0.6 && sy > -0.1 && sy < 1.1) {
    const headOut = 0.09 * abs(sin(sx * TAU))
    const sideOut = sy < 0.4 ? 0.5 : 0.5 * (1 - ((sy - 0.4) / 0.6) * ((sy - 0.4) / 0.6) * sqrt((sy - 0.4) / 0.6))
    const outer = (sy > headOut && sy < 1 ? 1 : 0) * smoothstep(sideOut + 0.02, sideOut - 0.02, abs(sx))
    const sx2 = sx / 0.84
    const sy2 = (sy - 0.075) / 0.84
    const headIn = 0.09 * abs(sin(sx2 * TAU))
    const sideIn = sy2 < 0.4 ? 0.5 : 0.5 * (1 - ((sy2 - 0.4) / 0.6) * ((sy2 - 0.4) / 0.6) * sqrt((sy2 - 0.4) / 0.6))
    const inner = (sy2 > headIn && sy2 < 1 ? 1 : 0) * smoothstep(sideIn + 0.02, sideIn - 0.02, abs(sx2))
    r = mix(mix(r, 0.03, outer), 0.95 * glowing, inner)
    g = mix(mix(g, 0.03, outer), 0.95 * glowing, inner)
    b = mix(mix(b, 0.04, outer), 0.93 * glowing, inner)
    // 66
    const bigAcross = (sx * 0.064) / 0.0021 + 70
    const bigDown = ((sy - 0.36) * 0.07) / 0.0021
    if (bigDown > 0.5 && bigDown < 15.5 && bigAcross > 55 && bigAcross < 85) {
      const ink = sign.sample(vec2(bigAcross / 140, (72 - bigDown) / 88))
      const fine = (0.7 * one) / 0.0021
      const black = smoothstep(fine, -fine, 1 - 2 * ink.x)
      r = mix(r, 0.03, black)
      g = mix(g, 0.03, black)
      b = mix(b, 0.04, black)
    }
    // US
    const smallAcross = (sx * 0.064) / 0.001 + 70
    const smallDown = ((sy - 0.13) * 0.07) / 0.001
    if (smallDown > 0.5 && smallDown < 15.5 && smallAcross > 55 && smallAcross < 85) {
      const ink = sign.sample(vec2(smallAcross / 140, (88 - smallDown) / 88))
      const fine = (0.7 * one) / 0.001
      const black = smoothstep(fine, -fine, 1 - 2 * ink.x)
      r = mix(r, 0.03, black)
      g = mix(g, 0.03, black)
      b = mix(b, 0.04, black)
    }
  }

  return vec4(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1), 1)
})

export default shader({ fps: 30, passes: [letters, inked, light, orbit, hold, touch, press, trip, sign, far, road] })

// Letter Board Live. A desk at night in pixel art, and on it a felt letter board in an oak frame
// with a few words of encouragement in white letters. Every eighteen seconds the letters come off
// and the next saying goes up one letter at a time, twelve sayings in all. Warm fairy lights hang
// along the ceiling and around the board, rain runs down a window with the city behind it, a mug
// steams, and a candle burns. A pointer warms what is near it and wakes the lights there, and a
// press makes every light come on and the letters jump.
// One buffer and a picture. "desk" is everything that holds still, drawn once on a grid 240 rows
// tall and kept. The picture reads it where it stands and adds what changes: the letters, the
// lights, the rain, the steam, and the flame. A shader has no font, so the letters are 5 by 7
// shapes kept as numbers, and the sayings are numbers too (./glyphs/board-text.mjs writes both).
import { abs, buffer, clamp, floor, fract, max, min, picture, pointers, shader, sin, size, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// board table: start
const SAYINGS = 12
const FONT = table([
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [14, 17, 17, 31],
  [17, 17, 17, 0],
  [30, 17, 17, 30],
  [17, 17, 30, 0],
  [14, 17, 16, 16],
  [16, 17, 14, 0],
  [30, 17, 17, 17],
  [17, 17, 30, 0],
  [31, 16, 16, 30],
  [16, 16, 31, 0],
  [31, 16, 16, 30],
  [16, 16, 16, 0],
  [14, 17, 16, 23],
  [17, 17, 14, 0],
  [17, 17, 17, 31],
  [17, 17, 17, 0],
  [14, 4, 4, 4],
  [4, 4, 14, 0],
  [7, 2, 2, 2],
  [2, 18, 12, 0],
  [17, 18, 20, 24],
  [20, 18, 17, 0],
  [16, 16, 16, 16],
  [16, 16, 31, 0],
  [17, 27, 21, 21],
  [17, 17, 17, 0],
  [17, 25, 21, 19],
  [17, 17, 17, 0],
  [14, 17, 17, 17],
  [17, 17, 14, 0],
  [30, 17, 17, 30],
  [16, 16, 16, 0],
  [14, 17, 17, 17],
  [21, 18, 13, 0],
  [30, 17, 17, 30],
  [20, 18, 17, 0],
  [15, 16, 16, 14],
  [1, 1, 30, 0],
  [31, 4, 4, 4],
  [4, 4, 4, 0],
  [17, 17, 17, 17],
  [17, 17, 14, 0],
  [17, 17, 17, 17],
  [17, 10, 4, 0],
  [17, 17, 17, 21],
  [21, 27, 17, 0],
  [17, 17, 10, 4],
  [10, 17, 17, 0],
  [17, 17, 10, 4],
  [4, 4, 4, 0],
  [31, 1, 2, 4],
  [8, 16, 31, 0],
  [4, 4, 8, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 12, 12, 0],
  [4, 4, 4, 4],
  [4, 0, 4, 0],
  [0, 0, 0, 0],
  [12, 4, 8, 0],
  [14, 17, 1, 2],
  [4, 0, 4, 0],
])
const TEXT = table([
  [352, 165, 16, 487],
  [457, 7, 4, 0],
  [0, 800, 687, 603],
  [5, 0, 4, 0],
  [387, 623, 581, 640],
  [40, 14, 4, 1],
  [800, 687, 640, 296],
  [366, 0, 4, 1],
  [480, 174, 608, 45],
  [396, 0, 4, 1],
  [0, 0, 659, 517],
  [0, 0, 4, 0],
  [0, 608, 308, 396],
  [0, 0, 4, 1],
  [0, 96, 687, 654],
  [19, 0, 4, 0],
  [0, 484, 174, 288],
  [19, 0, 3, 1],
  [162, 660, 581, 640],
  [40, 14, 3, 1],
  [0, 176, 210, 101],
  [20, 0, 3, 1],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
  [0, 608, 52, 658],
  [0, 0, 3, 1],
  [0, 736, 168, 178],
  [0, 0, 3, 1],
  [0, 505, 21, 577],
  [5, 0, 3, 1],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
  [0, 592, 239, 178],
  [627, 0, 3, 0],
  [0, 0, 719, 581],
  [0, 0, 3, 0],
  [512, 581, 166, 643],
  [489, 14, 3, 0],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
  [505, 885, 182, 128],
  [463, 5, 3, 1],
  [40, 146, 640, 296],
  [238, 19, 3, 1],
  [0, 64, 197, 591],
  [5, 0, 3, 0],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
  [0, 578, 37, 276],
  [901, 0, 3, 0],
  [640, 168, 14, 162],
  [295, 14, 3, 0],
  [0, 32, 39, 457],
  [28, 0, 3, 0],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
  [0, 45, 171, 288],
  [20, 0, 4, 1],
  [736, 591, 907, 640],
  [168, 14, 4, 0],
  [0, 45, 171, 288],
  [20, 0, 4, 1],
  [0, 162, 660, 581],
  [28, 0, 4, 1],
  [0, 500, 36, 25],
  [617, 0, 3, 0],
  [32, 224, 495, 4],
  [36, 25, 3, 0],
  [0, 640, 15, 596],
  [25, 0, 3, 0],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
  [384, 649, 404, 5],
  [802, 0, 4, 1],
  [0, 384, 649, 404],
  [5, 0, 4, 0],
  [0, 162, 483, 173],
  [19, 0, 4, 1],
  [0, 32, 384, 655],
  [0, 0, 4, 1],
  [0, 162, 512, 498],
  [149, 0, 3, 0],
  [480, 6, 488, 23],
  [38, 18, 3, 0],
  [505, 885, 182, 96],
  [431, 5, 3, 1],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
  [0, 178, 659, 288],
  [19, 0, 3, 1],
  [0, 48, 658, 480],
  [6, 0, 3, 1],
  [0, 276, 5, 503],
  [370, 0, 3, 0],
  [0, 0, 0, 0],
  [0, 0, 3, 0],
])
// board table: end

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// 1 where a letter has ink at one of its 5 by 7 pixels. A column off either side is given a place
// no row's number reaches, and a row past the foot lands on the table's spare 0.
const inkAt = (letter: number, col: number, row: number) => {
  const part = FONT.at(letter * 2 + (row > 3.5 ? 1 : 0))
  const r = row > 3.5 ? row - 4 : row
  const bits = r < 0.5 ? part.x : r < 1.5 ? part.y : r < 2.5 ? part.z : part.w
  const place = col < -0.5 ? 64 : col < 0.5 ? 16 : col < 1.5 ? 8 : col < 2.5 ? 4 : col < 3.5 ? 2 : col < 4.5 ? 1 : 64
  return row > -0.5 && fract(floor(bits / place) * 0.5) > 0.25 ? 1 : 0
}

// The room is this many squares tall, and the desk top is at this row.
const ROWS = 240
const DESK = 38
// Where things stand, as shares of the window's width. The board is low and right of the middle,
// clear of a panel that may be open at the right edge.
const BOARD_AT = 0.785
const WINDOW_AT = 0.25
// Each saying stays this long, and goes up and comes off at these rates, in letters a second.
const STAYS = 18
const PLACED = 15
const CLEARED = 42

const desk: Buffer = buffer({ scale: 1, once: true, filter: 'nearest' }, (p): vec4 => {
  const px = size.y / ROWS
  const gx = floor((p.uv.x * size.x) / px)
  const gy = floor((p.uv.y * size.y) / px)
  const cols = size.x / px
  const bx = floor(cols * BOARD_AT)
  const wx = floor(cols * WINDOW_AT)

  let r = 0
  let g = 0
  let b = 0
  const put = (on: boolean, cr: number, cg: number, cb: number) => {
    r = on ? cr : r
    g = on ? cg : g
    b = on ? cb : b
  }
  const box = (x0: number, y0: number, x1: number, y1: number) => gx >= x0 && gx < x1 && gy >= y0 && gy < y1

  // A wall of painted boards, and the desk: its top edge, then its front with a drawer.
  r = 0.2
  g = 0.19
  b = 0.33
  put(fract(gx / 18) < 0.06, 0.16, 0.15, 0.27)
  put(gy < DESK, 0.42, 0.26, 0.16)
  put(gy < DESK - 5 && hash(floor(gx / 5), gy) > 0.86, 0.38, 0.23, 0.14)
  put(gy >= DESK - 5 && gy < DESK, 0.62, 0.42, 0.26)
  put(gy >= DESK - 1 && gy < DESK, 0.72, 0.5, 0.32)
  put(gy >= DESK - 6 && gy < DESK - 5, 0.3, 0.18, 0.11)

  // The window: a pale frame and sill, and behind the glass a city at dusk in the rain.
  const dxW = gx - wx
  put(box(wx - 29, 104, wx + 29, 207), 0.78, 0.76, 0.84)
  const inGlass = box(wx - 26, 107, wx + 26, 204) && abs(dxW) >= 1 && !(gy >= 154 && gy < 156)
  const up = (gy - 107) / 97
  put(inGlass, 0.3 - 0.22 * up, 0.17 - 0.1 * up, 0.38 - 0.16 * up)
  const block = floor((gx + 400) / 9)
  const roof = 122 + floor(46 * hash(block, 4))
  const far = 136 + floor(40 * hash(floor((gx + 404) / 13), 9))
  put(inGlass && gy < far, 0.16, 0.11, 0.26)
  put(inGlass && gy < roof, 0.07, 0.06, 0.14)
  const pane = hash(floor(gx / 2), floor(gy / 3))
  put(inGlass && gy < roof - 2 && pane > 0.74 && fract(gx / 2) < 0.4, 0.98, 0.78, 0.42)
  put(inGlass && gy < roof - 2 && pane > 0.93 && fract(gx / 2) < 0.4, 0.55, 0.85, 0.95)
  put(box(wx - 32, 101, wx + 32, 104), 0.86, 0.84, 0.9)
  // A cactus in a pot on the sill.
  put(box(wx + 12, 104, wx + 20, 110), 0.78, 0.42, 0.3)
  put(box(wx + 11, 109, wx + 21, 111), 0.86, 0.5, 0.36)
  put(box(wx + 14, 111, wx + 18, 123) || box(wx + 11, 115, wx + 14, 117) || box(wx + 11, 117, wx + 12, 120) || box(wx + 18, 113, wx + 21, 115) || box(wx + 20, 115, wx + 21, 119), 0.32, 0.62, 0.42)
  put(box(wx + 15, 111, wx + 16, 123), 0.44, 0.74, 0.52)

  // Books and a mug on the desk under it.
  const books = floor(cols * 0.185)
  put(box(books - 15, DESK, books + 13, DESK + 5), 0.24, 0.52, 0.56)
  put(box(books - 13, DESK + 5, books + 14, DESK + 10), 0.9, 0.68, 0.3)
  put(box(books - 14, DESK + 10, books + 11, DESK + 15), 0.82, 0.4, 0.46)
  put(box(books - 15, DESK + 2, books + 13, DESK + 3) || box(books - 13, DESK + 7, books + 14, DESK + 8) || box(books - 14, DESK + 12, books + 11, DESK + 13), 0.96, 0.94, 0.88)
  const mug = floor(cols * 0.3)
  put(box(mug + 5, DESK + 3, mug + 9, DESK + 9) && !box(mug + 5, DESK + 5, mug + 7, DESK + 7), 0.93, 0.9, 0.84)
  put(box(mug - 5, DESK, mug + 6, DESK + 11), 0.93, 0.9, 0.84)
  put(box(mug - 5, DESK + 4, mug + 6, DESK + 6), 0.9, 0.5, 0.42)
  put(box(mug - 4, DESK + 10, mug + 5, DESK + 11), 0.36, 0.2, 0.12)

  // The letter board, standing on the desk against the wall: its shadow, an oak frame, and black
  // felt in fine ridges.
  put(box(bx - 38, DESK, bx + 45, DESK + 61) && gy >= DESK, 0.13, 0.12, 0.23)
  put(box(bx - 41, DESK, bx + 41, DESK + 58), 0.74, 0.54, 0.32)
  put(box(bx - 41, DESK + 57, bx + 41, DESK + 58) || box(bx - 41, DESK, bx - 40, DESK + 58), 0.86, 0.66, 0.42)
  put(box(bx - 41, DESK, bx + 41, DESK + 1) || box(bx + 40, DESK, bx + 41, DESK + 58), 0.56, 0.38, 0.22)
  const felt = box(bx - 38, DESK + 3, bx + 38, DESK + 55)
  put(felt, 0.085, 0.085, 0.1)
  put(felt && fract(gy / 2) < 0.4, 0.06, 0.06, 0.075)

  // A shelf over it: a row of books, a small clock, and a plant that trails off the end.
  put(box(bx - 31, 126, bx - 29, 132) || box(bx + 29, 126, bx + 31, 132), 0.36, 0.22, 0.14)
  put(box(bx - 37, 132, bx + 37, 135), 0.62, 0.42, 0.26)
  put(box(bx - 37, 134, bx + 37, 135), 0.74, 0.52, 0.33)
  put(box(bx - 32, 135, bx - 28, 150), 0.86, 0.42, 0.4)
  put(box(bx - 28, 135, bx - 25, 147), 0.94, 0.9, 0.82)
  put(box(bx - 25, 135, bx - 20, 152), 0.26, 0.5, 0.6)
  put(box(bx - 20, 135, bx - 17, 148), 0.92, 0.7, 0.32)
  put(box(bx - 17, 135, bx - 13, 150), 0.5, 0.4, 0.7)
  put(box(bx - 32, 145, bx - 28, 146) || box(bx - 25, 147, bx - 20, 148) || box(bx - 17, 145, bx - 13, 146), 0.97, 0.95, 0.9)
  const dial = (gx - bx - 2) * (gx - bx - 2) + (gy - 141) * (gy - 141)
  put(dial < 40 || box(bx - 2, 135, bx, 137) || box(bx + 4, 135, bx + 6, 137), 0.5, 0.8, 0.74)
  put(dial < 24, 0.97, 0.95, 0.9)
  put(box(bx + 2, 141, bx + 3, 145) || box(bx + 2, 141, bx + 5, 142), 0.2, 0.18, 0.26)
  put(box(bx + 18, 135, bx + 28, 143) && abs(gx - bx - 22.5) < 4 + (gy - 135) * 0.2, 0.94, 0.9, 0.82)
  const vine = box(bx + 17, 143, bx + 30, 148) || (box(bx + 27, 108, bx + 36, 146) && hash(floor(gx / 2), floor(gy / 3)) > 0.42 && gy > 108 + (gx - bx - 27) * 3)
  put(vine, 0.24, 0.56, 0.38)
  put(vine && hash(gx + 3, gy + 8) > 0.66, 0.34, 0.68, 0.46)

  // A candle in a jar and a plant to its right.
  const jar = bx + 52
  put(box(jar - 4, DESK, jar + 5, DESK + 9), 0.74, 0.5, 0.26)
  put(box(jar - 3, DESK + 1, jar + 4, DESK + 6), 0.95, 0.88, 0.7)
  put(box(jar - 4, DESK + 8, jar + 5, DESK + 9), 0.86, 0.64, 0.36)
  const pot = bx + 70
  put(box(pot - 7, DESK, pot + 7, DESK + 11) && abs(gx - pot + 0.5) < 5 + (gy - DESK) * 0.2, 0.8, 0.44, 0.3)
  put(box(pot - 8, DESK + 10, pot + 8, DESK + 12), 0.88, 0.52, 0.36)
  const leaf = (lx: number, ly: number, wide: number, tall: number) => ((gx - lx) * (gx - lx)) / (wide * wide) + ((gy - ly) * (gy - ly)) / (tall * tall) < 1
  const leaves = leaf(pot - 7, DESK + 22, 5, 9) || leaf(pot + 6, DESK + 25, 5, 11) || leaf(pot, DESK + 31, 4, 13) || leaf(pot - 12, DESK + 31, 4, 7) || leaf(pot + 12, DESK + 34, 4, 7)
  put(leaves, 0.2, 0.5, 0.36)
  put(leaves && hash(gx + 1, gy + 4) > 0.7, 0.28, 0.62, 0.44)
  put(leaves && (abs(gx - pot + 7) < 0.6 || abs(gx - pot - 6) < 0.6 || abs(gx - pot) < 0.6), 0.14, 0.38, 0.27)

  // Three photos pegged to a cord on the wall above them.
  const photo = (cx: number, top: number, cr: number, cg: number, cb: number) => {
    put(box(cx - 7, top - 18, cx + 7, top), 0.95, 0.94, 0.9)
    put(box(cx - 5, top - 13, cx + 5, top - 2), cr, cg, cb)
    put(box(cx - 5, top - 13, cx + 5, top - 9) || (box(cx - 5, top - 13, cx + 5, top - 4) && abs(gx - cx + 0.5) * 1.4 < top - 5 - gy), cr * 0.55, cg * 0.6, cb * 0.6)
    put(box(cx - 1, top - 2, cx + 1, top + 2), 0.8, 0.6, 0.36)
  }
  const cord = floor(cols * 0.905)
  put(box(cord - 34, 182, cord + 34, 183), 0.5, 0.46, 0.5)
  photo(cord - 21, 182, 0.96, 0.66, 0.46)
  photo(cord, 181, 0.5, 0.76, 0.9)
  photo(cord + 21, 182, 0.76, 0.6, 0.9)

  return vec4(r, g, b, 1)
})

const board = picture(p => {
  const px = size.y / ROWS
  const gx = floor(p.point.x / px)
  const gy = floor(p.point.y / px)
  const cols = size.x / px
  const bx = floor(cols * BOARD_AT)
  const wx = floor(cols * WINDOW_AT)

  const still = desk.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  let r = still.x
  let g = still.y
  let b = still.z

  // What the pointers do: warm and wake what is near, and on a press, light everything.
  let near = 0
  let flash = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const dx = (p.point.x - finger.at.x) / px
    const dy = (p.point.y - finger.at.y) / px
    const reach = max(1 - (dx * dx + dy * dy) / 4200, 0)
    near = max(near, here * reach * reach)
    flash = max(flash, finger.down * max(1 - finger.age / 0.8, 0))
  }

  // The light in the room: cool and dim, warm under the lights along the ceiling and around the
  // board. The night in the window makes its own.
  const dxW = gx - wx
  const inGlass = abs(dxW) < 26 && gy >= 107 && gy < 204
  const dxB = gx - bx
  const dyB = gy - DESK - 34
  const boardGlow = 1 / (1 + (dxB * dxB * 0.5 + dyB * dyB) / 2600)
  const ceiling = max((gy - 110) / 130, 0)
  const warm = 0.5 * ceiling * ceiling + 0.75 * boardGlow + 0.6 * near + 0.5 * flash
  r = inGlass ? r : min(r * (0.5 + 1.1 * warm), 1)
  g = inGlass ? g : min(g * (0.5 + 0.82 * warm), 1)
  b = inGlass ? b : min(b * (0.68 + 0.42 * warm), 1)

  // Rain: streaks coming down outside, and the city's lights wavering through them.
  if (inGlass && abs(dxW) >= 1 && !(gy >= 154 && gy < 156)) {
    const streak = hash(gx + 9, floor((gy + time * 90) / 7)) > 0.9 && hash(gx + 9, 2) > 0.45
    r = streak ? r + 0.16 : r
    g = streak ? g + 0.2 : g
    b = streak ? b + 0.28 : b
    const drop = hash(floor(gx / 2) + 31, floor((gy + time * 11 * (0.4 + hash(floor(gx / 2), 6))) / 5)) > 0.96
    r = drop ? r + 0.3 : r
    g = drop ? g + 0.34 : g
    b = drop ? b + 0.4 : b
  }

  // The letters. Which saying is up, and how long it has been: the letters go on in reading order
  // and come off the same way just before the next. A press makes them jump a square.
  const turn = floor(time / STAYS)
  const since = time - turn * STAYS
  const saying = turn - SAYINGS * floor(turn / SAYINGS)
  const hop = flash > 0.75 ? 1 : 0
  const feltTop = DESK + 55
  const count = TEXT.at(saying * 8 + 1).z
  const top = feltTop - 26 + count * 5 - 2 + hop
  const down = top - gy
  const line = floor(down / 10)
  const row = down - line * 10
  if (abs(dxB) < 37 && line > -0.5 && line < count - 0.5 && row < 6.5) {
    const tail = TEXT.at((saying * 4 + line) * 2 + 1)
    const across = gx - (bx - 36) - tail.w * 3
    const nth = floor(across / 6)
    const col = across - nth * 6
    const head = TEXT.at((saying * 4 + line) * 2)
    const pair = floor(nth / 2)
    const both = pair < 0.5 ? head.x : pair < 1.5 ? head.y : pair < 2.5 ? head.z : pair < 3.5 ? head.w : pair < 4.5 ? tail.x : tail.y
    const second = floor(both / 32)
    const letter = nth - pair * 2 > 0.5 ? second : both - second * 32
    const order = line * 12 + nth
    const isUp = since * PLACED > order + 1 && (STAYS - since) * CLEARED > 49 - order
    const ink = nth > -0.5 && nth < 11.5 && isUp ? inkAt(letter, col, row) : 0
    const cast = nth > -0.5 && nth < 11.5 && isUp ? inkAt(letter, col - 1, row - 1) : 0
    r = ink > 0.5 ? 0.97 : cast > 0.5 ? r * 0.35 : r
    g = ink > 0.5 ? 0.95 : cast > 0.5 ? g * 0.35 : g
    b = ink > 0.5 ? 0.9 : cast > 0.5 ? b * 0.35 : b
  }

  // A warm bulb: how brightly it burns just now, and its glow on what is near.
  let lamp = 0
  const bulb = (far: number, pick: number) => {
    const burn = clamp(0.72 + 0.28 * sin(time * (0.7 + 1.6 * pick) + pick * 40) + 0.5 * near + 0.6 * flash, 0.2, 1.5)
    const isCore = far < 1.2
    r = isCore ? 1 : r
    g = isCore ? 0.86 + 0.1 * burn : g
    b = isCore ? 0.5 + 0.2 * burn : b
    const halo = isCore ? 0 : max(1 - far / 7, 0)
    lamp = lamp + halo * halo * burn
  }

  // Fairy lights along the ceiling, sagging between hooks.
  if (gy > 200) {
    const span = fract(gx / 66)
    const wire = 232 - floor(11 * (1 - (2 * span - 1) * (2 * span - 1)) + 0.5)
    const isWire = gy >= wire && gy < wire + 1
    r = isWire ? 0.1 : r
    g = isWire ? 0.09 : g
    b = isWire ? 0.12 : b
    const nth = floor(gx / 11)
    const offX = fract(gx / 11) * 11 - 5
    const offY = gy - wire + 2
    bulb(abs(offX) + abs(offY), hash(nth, 3))
  }

  // And a strand over the top of the board and down both its sides.
  if (abs(dxB) < 52 && gy >= DESK && gy < DESK + 70) {
    const overTop = gy >= DESK + 58
    const nth = overTop ? floor((dxB + 500) / 10) : floor(gy / 10) + (dxB < 0 ? 40 : 80)
    const offX = overTop ? fract((dxB + 500) / 10) * 10 - 4.5 : abs(dxB) - 44
    const offY = overTop ? gy - DESK - 61 : fract(gy / 10) * 10 - 4.5
    const isWire = (overTop && gy >= DESK + 59 && gy < DESK + 60 && abs(dxB) < 45) || (!overTop && abs(abs(dxB) - 43.5) < 0.6 && gy > DESK + 4)
    r = isWire ? 0.1 : r
    g = isWire ? 0.09 : g
    b = isWire ? 0.12 : b
    bulb(abs(dxB) < 49 && (overTop || gy > DESK + 6) ? abs(offX) + abs(offY) : 99, hash(nth, 11))
  }

  // Steam off the mug, and the candle's flame.
  const mug = floor(cols * 0.3)
  const lift = gy - DESK - 12
  if (lift >= 0 && lift < 22 && abs(gx - mug) < 9) {
    const wisp = floor(2.4 * sin(lift * 0.42 - time * 1.7) + 0.5)
    const other = floor(2 * sin(lift * 0.5 - time * 1.3 + 2) + 0.5)
    const thin = (1 - lift / 22) * 0.34
    const isSteam = (abs(gx - mug + 2 - wisp) < 0.6 || abs(gx - mug - 2 - other) < 0.6) && fract((lift - time * 6) / 5) < 0.7
    r = isSteam ? r + thin : r
    g = isSteam ? g + thin : g
    b = isSteam ? b + thin : b
  }
  const jar = bx + 52
  const beat = floor(time * 9)
  const burnt = 3 + (hash(beat, 5) > 0.5 ? 1 : 0)
  const isFlame = abs(gx - jar) < 1.2 && gy >= DESK + 6 && gy < DESK + 6 + burnt && (gy < DESK + 8 || abs(gx - jar) < 0.6)
  r = isFlame ? 1 : r
  g = isFlame ? (gy < DESK + 8 ? 0.93 : 0.72) : g
  b = isFlame ? (gy < DESK + 8 ? 0.62 : 0.22) : b
  const away = (gx - jar) * (gx - jar) + (gy - DESK - 7) * (gy - DESK - 7)
  const candle = isFlame ? 0 : max(1 - away / 220, 0)
  lamp = lamp + candle * candle * (0.75 + 0.1 * hash(beat, 9))

  // The lamps' glow lands on whatever is near them, and the corners fall away a little.
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const frame = 1 - 0.55 * (ex * ex + ey * ey)
  return vec4(min(r + lamp * 0.52, 1) * frame, min(g + lamp * 0.36, 1) * frame, min(b + lamp * 0.14, 1) * frame, 1)
})

export default shader({ fps: 30, passes: [desk, board] })

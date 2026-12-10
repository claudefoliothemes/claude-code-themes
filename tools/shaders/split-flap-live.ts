// Split-Flap Live. The departure board of an old airport, the kind built of rows of little
// hinged flaps, but every flight on it goes somewhere worth going today: DEEP WORK, FIRST DRAFT,
// SMALL WINS, TESTS PASSING, SHIP IT, LOG OFF, GOOD REST, each with a time, a gate, and how it
// stands. Every few seconds the board moves up a line: the flaps of one row at a time fall over
// in a wave from left to right and the next flight shows. The lamp over the board follows the
// pointer, and a press sends a wave of flaps falling out from the spot.
// One pass. The window is cut into tiles. For each tile the shader works out which character it
// shows now and which it showed before, and, while the tile is turning, draws the flap between
// them: the old top half falls forward, foreshortened and in shadow, over the new one, and then
// comes down over the old bottom half as the new one. A shader has no font, so the letters are
// 5 by 7 dots kept as numbers, read with smoothing so their corners come out round; the table
// and the board's words are written below by ./glyphs/ascii-font.mjs.
import {
  abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, size, smoothstep, sqrt, still, table, time, vec4,
} from 'claude-code/shader'

// font table: start
const FONT = table([
  [0, 0, 0, 0], [0, 0, 0, 0],
  [14, 17, 17, 31], [17, 17, 17, 0],
  [30, 17, 17, 30], [17, 17, 30, 0],
  [14, 17, 16, 16], [16, 17, 14, 0],
  [30, 17, 17, 17], [17, 17, 30, 0],
  [31, 16, 16, 30], [16, 16, 31, 0],
  [31, 16, 16, 30], [16, 16, 16, 0],
  [14, 17, 16, 23], [17, 17, 14, 0],
  [17, 17, 17, 31], [17, 17, 17, 0],
  [14, 4, 4, 4], [4, 4, 14, 0],
  [7, 2, 2, 2], [2, 18, 12, 0],
  [17, 18, 20, 24], [20, 18, 17, 0],
  [16, 16, 16, 16], [16, 16, 31, 0],
  [17, 27, 21, 21], [17, 17, 17, 0],
  [17, 25, 21, 19], [17, 17, 17, 0],
  [14, 17, 17, 17], [17, 17, 14, 0],
  [30, 17, 17, 30], [16, 16, 16, 0],
  [14, 17, 17, 17], [21, 18, 13, 0],
  [30, 17, 17, 30], [20, 18, 17, 0],
  [15, 16, 16, 14], [1, 1, 30, 0],
  [31, 4, 4, 4], [4, 4, 4, 0],
  [17, 17, 17, 17], [17, 17, 14, 0],
  [17, 17, 17, 17], [17, 10, 4, 0],
  [17, 17, 17, 21], [21, 27, 17, 0],
  [17, 17, 10, 4], [10, 17, 17, 0],
  [17, 17, 10, 4], [4, 4, 4, 0],
  [31, 1, 2, 4], [8, 16, 31, 0],
  [14, 17, 19, 21], [25, 17, 14, 0],
  [4, 12, 4, 4], [4, 4, 14, 0],
  [14, 17, 1, 2], [4, 8, 31, 0],
  [30, 1, 1, 14], [1, 1, 30, 0],
  [2, 6, 10, 18], [31, 2, 2, 0],
  [31, 16, 30, 1], [1, 17, 14, 0],
  [14, 16, 16, 30], [17, 17, 14, 0],
  [31, 1, 2, 4], [8, 8, 8, 0],
  [14, 17, 17, 14], [17, 17, 14, 0],
  [14, 17, 17, 15], [1, 1, 14, 0],
  [0, 0, 0, 0], [0, 12, 12, 0],
  [0, 0, 0, 0], [12, 4, 8, 0],
  [0, 12, 12, 0], [12, 12, 0, 0],
  [0, 12, 12, 0], [12, 4, 8, 0],
  [4, 4, 0, 0], [0, 0, 0, 0],
  [10, 10, 0, 0], [0, 0, 0, 0],
  [8, 4, 0, 0], [0, 0, 0, 0],
  [0, 0, 0, 31], [0, 0, 0, 0],
  [0, 0, 0, 0], [0, 0, 31, 0],
  [0, 0, 31, 0], [31, 0, 0, 0],
  [0, 4, 4, 31], [4, 4, 0, 0],
  [0, 21, 14, 31], [14, 21, 0, 0],
  [10, 10, 31, 10], [31, 10, 10, 0],
  [25, 25, 2, 4], [8, 19, 19, 0],
  [14, 17, 23, 21], [23, 16, 15, 0],
  [1, 1, 2, 4], [8, 16, 16, 0],
  [16, 16, 8, 4], [2, 1, 1, 0],
  [4, 4, 4, 4], [4, 4, 4, 0],
  [2, 4, 8, 8], [8, 4, 2, 0],
  [8, 4, 2, 2], [2, 4, 8, 0],
  [2, 4, 8, 16], [8, 4, 2, 0],
  [8, 4, 2, 1], [2, 4, 8, 0],
  [4, 10, 17, 0], [0, 0, 0, 0],
  [0, 0, 8, 21], [2, 0, 0, 0],
  [4, 4, 4, 4], [4, 0, 4, 0],
  [0, 0, 14, 17], [17, 17, 14, 0],
])
const G_DOT = 37
const G_COMMA = 38
const G_COLON = 39
const G_SEMI = 40
const G_TICK = 41
const G_QUOTE = 42
const G_BACKTICK = 43
const G_DASH = 44
const G_UNDER = 45
const G_EQUALS = 46
const G_PLUS = 47
const G_STAR = 48
const G_HASH = 49
const G_PERCENT = 50
const G_AT = 51
const G_SLASH = 52
const G_BACKSLASH = 53
const G_BAR = 54
const G_LPAREN = 55
const G_RPAREN = 56
const G_LESS = 57
const G_MORE = 58
const G_CARET = 59
const G_TILDE = 60
const G_BANG = 61
const G_SMALL_O = 62
// font table: end

// board table: start
// Nine table rows a board row, four tiles each.
const FLIGHTS = 16
const WORDS = table([
  [27, 33, 39, 30],
  [27, 0, 6, 9],
  [18, 19, 20, 0],
  [3, 15, 6, 6],
  [5, 5, 0, 0],
  [0, 0, 0, 1],
  [27, 28, 0, 15],
  [14, 0, 20, 9],
  [13, 5, 0, 0],
  [27, 34, 39, 28],
  [32, 0, 3, 12],
  [5, 1, 18, 0],
  [9, 14, 2, 15],
  [24, 0, 0, 0],
  [0, 0, 0, 1],
  [27, 31, 0, 2],
  [15, 1, 18, 4],
  [9, 14, 7, 0],
  [27, 35, 39, 27],
  [27, 0, 4, 5],
  [5, 16, 0, 23],
  [15, 18, 11, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 2],
  [28, 29, 0, 15],
  [14, 0, 20, 9],
  [13, 5, 0, 0],
  [27, 36, 39, 29],
  [27, 0, 6, 9],
  [18, 19, 20, 0],
  [4, 18, 1, 6],
  [20, 0, 0, 0],
  [0, 0, 0, 2],
  [27, 34, 0, 7],
  [1, 20, 5, 0],
  [15, 16, 5, 14],
  [28, 27, 39, 27],
  [32, 0, 19, 13],
  [1, 12, 12, 0],
  [23, 9, 14, 19],
  [0, 0, 0, 0],
  [0, 0, 0, 3],
  [27, 30, 0, 15],
  [14, 0, 20, 9],
  [13, 5, 0, 0],
  [28, 27, 39, 31],
  [32, 0, 2, 21],
  [7, 0, 6, 9],
  [24, 5, 4, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 3],
  [27, 36, 0, 12],
  [1, 14, 4, 5],
  [4, 0, 0, 0],
  [28, 28, 39, 30],
  [27, 0, 6, 18],
  [5, 19, 8, 0],
  [9, 4, 5, 1],
  [0, 0, 0, 0],
  [0, 0, 0, 4],
  [27, 29, 0, 2],
  [15, 1, 18, 4],
  [9, 14, 7, 0],
  [28, 29, 39, 28],
  [32, 0, 12, 21],
  [14, 3, 8, 0],
  [2, 18, 5, 1],
  [11, 0, 0, 0],
  [0, 0, 0, 4],
  [27, 32, 0, 15],
  [14, 0, 20, 9],
  [13, 5, 0, 0],
  [28, 30, 39, 27],
  [27, 0, 19, 5],
  [3, 15, 14, 4],
  [0, 23, 9, 14],
  [4, 0, 0, 0],
  [0, 0, 0, 5],
  [28, 28, 0, 15],
  [14, 0, 20, 9],
  [13, 5, 0, 0],
  [28, 30, 39, 31],
  [27, 0, 6, 12],
  [15, 23, 0, 19],
  [20, 1, 20, 5],
  [0, 0, 0, 0],
  [0, 0, 0, 5],
  [27, 33, 0, 2],
  [15, 1, 18, 4],
  [9, 14, 7, 0],
  [28, 31, 39, 29],
  [32, 0, 20, 5],
  [19, 20, 19, 0],
  [16, 1, 19, 19],
  [9, 14, 7, 0],
  [0, 0, 0, 6],
  [27, 35, 0, 12],
  [1, 14, 4, 5],
  [4, 0, 0, 0],
  [28, 32, 39, 28],
  [27, 0, 19, 8],
  [9, 16, 0, 9],
  [20, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 6],
  [27, 28, 0, 7],
  [1, 20, 5, 0],
  [15, 16, 5, 14],
  [28, 33, 39, 27],
  [27, 0, 16, 21],
  [12, 12, 0, 18],
  [5, 17, 21, 5],
  [19, 20, 0, 0],
  [0, 0, 0, 7],
  [28, 27, 0, 15],
  [14, 0, 20, 9],
  [13, 5, 0, 0],
  [28, 33, 39, 31],
  [32, 0, 13, 5],
  [18, 7, 5, 4],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 7],
  [27, 30, 0, 12],
  [1, 14, 4, 5],
  [4, 0, 0, 0],
  [28, 34, 39, 30],
  [27, 0, 12, 15],
  [7, 0, 15, 6],
  [6, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 8],
  [27, 34, 0, 15],
  [14, 0, 20, 9],
  [13, 5, 0, 0],
  [28, 35, 39, 28],
  [32, 0, 7, 15],
  [15, 4, 0, 18],
  [5, 19, 20, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 8],
  [27, 29, 0, 2],
  [15, 1, 18, 4],
  [9, 14, 7, 0],
])
const HEAD = table([
  [20, 9, 13, 5],
  [0, 0, 4, 5],
  [19, 20, 9, 14],
  [1, 20, 9, 15],
  [14, 0, 0, 0],
  [0, 0, 0, 7],
  [1, 20, 5, 0],
  [19, 20, 1, 20],
  [21, 19, 0, 0],
])
const TITLE = table([
  [4, 5, 16, 1],
  [18, 20, 21, 18],
  [5, 19, 0, 0],
])
const STATUS = table([[0], [2], [0], [2], [0], [1], [2], [0], [0], [2], [1], [2], [0], [1], [0], [2]])
// board table: end

// 1 where a glyph has ink at one of its 5 by 7 dots, 0 elsewhere and outside it.
const inkAt = (glyph: number, col: number, row: number) => {
  const part = FONT.at(glyph * 2 + (row > 3.5 ? 1 : 0))
  const r = row > 3.5 ? row - 4 : row
  const bits = r < 0.5 ? part.x : r < 1.5 ? part.y : r < 2.5 ? part.z : part.w
  const place = col < 0.5 ? 16 : col < 1.5 ? 8 : col < 2.5 ? 4 : col < 3.5 ? 2 : 1
  const on = fract(floor(bits / place) * 0.5) > 0.25 ? 1 : 0
  return col > -0.5 && col < 4.5 && row > -0.5 && row < 6.5 ? on : 0
}
// A letter read between its dots and sharpened, so slopes and corners come out round. `gx` and
// `gy` are in dots from the letter's top left.
const letter = (glyph: number, gx: number, gy: number) => {
  const x = gx - 0.5
  const y = gy - 0.5
  const c = floor(x)
  const r = floor(y)
  const fx = x - c
  const fy = y - r
  const top = inkAt(glyph, c, r) * (1 - fx) + inkAt(glyph, c + 1, r) * fx
  const low = inkAt(glyph, c, r + 1) * (1 - fx) + inkAt(glyph, c + 1, r + 1) * fx
  return smoothstep(0.38, 0.6, top * (1 - fy) + low * fy)
}
// One tile of a board row: which glyph flight `f` shows at column `c`.
const word = (f: number, c: number) => {
  const four = WORDS.at(f * 9 + floor(c / 4))
  const k = c - floor(c / 4) * 4
  return k < 0.5 ? four.x : k < 1.5 ? four.y : k < 2.5 ? four.z : four.w
}

const COLS = 36
const ROWS = 8
const EVERY = 12 // seconds between a row's changes
const STAGGER = 1.4 // seconds from one row's change to the next row's

const board = picture((p): vec4 => {
  const fromTop = size.y - p.point.y
  // The board: 36 tiles across nine tenths of the window, eight rows, a little above the middle.
  const tw = (size.x * 0.9) / COLS
  const th = tw * 1.5
  const left = size.x * 0.05
  const top = size.y * 0.49 - (ROWS * th) / 2
  const bx = (p.point.x - left) / tw
  const by = (fromTop - top) / th
  const col = floor(bx)
  const row = floor(by)
  const u = bx - col
  const v = by - row
  const onBoard = bx > 0 && bx < COLS && by > 0 && by < ROWS ? 1 : 0
  const now = time * (1 - 0.7 * still)

  // The lamp: it hangs over the middle of the board and leans toward a pointer.
  let lampX = size.x * 0.5
  let lampY = size.y * 0.55
  let wave = 0
  for (const finger of pointers) {
    const live = clamp(1 - finger.gone * 2, 0, 1)
    lampX = mix(lampX, finger.at.x, 0.7 * live)
    lampY = mix(lampY, finger.at.y, 0.7 * live)
    // A press: every tile falls over once as the wave from the spot reaches it.
    const tx = left + (col + 0.5) * tw - finger.at.x
    const ty = size.y - (top + (row + 0.5) * th) - finger.at.y
    const since = finger.age - sqrt(tx * tx + ty * ty) / 1100
    wave = max(wave, finger.down * (since > 0 && since < 0.42 ? since / 0.42 : 0))
  }
  const lx = (p.point.x - lampX) / size.y
  const ly = (p.point.y - lampY) / size.y
  const lamp = 0.5 + 0.6 * exp(-(lx * lx + ly * ly) * 2.2)

  // The wall behind the board, and the board's frame.
  const frame = bx > -0.35 && bx < COLS + 0.35 && by > -3 && by < ROWS + 0.3 ? 1 : 0
  let r = mix(0.028, 0.012, frame) * lamp
  let g = mix(0.03, 0.012, frame) * lamp
  let b = mix(0.04, 0.014, frame) * lamp

  // The column names over the board, small and amber.
  const hx = bx
  const hy = (by + 0.95) / 0.62
  if (hx > 0 && hx < COLS && hy > 0 && hy < 1) {
    const hc = floor(hx)
    const four = HEAD.at(floor(hc / 4))
    const k = hc - floor(hc / 4) * 4
    const name = k < 0.5 ? four.x : k < 1.5 ? four.y : k < 2.5 ? four.z : four.w
    const ink = letter(name, ((hx - hc) - 0.2) / 0.6 * 5, (hy - 0.12) / 0.76 * 7)
    r += ink * 0.85 * lamp
    g += ink * 0.6 * lamp
    b += ink * 0.16 * lamp
  }

  // The board's name, larger, over the column names.
  const nx = bx / 1.35
  const ny = (by + 2.75) / 1.45
  if (nx > 0 && nx < 10 && ny > 0 && ny < 1) {
    const nc = floor(nx)
    const four = TITLE.at(floor(nc / 4))
    const k = nc - floor(nc / 4) * 4
    const name = k < 0.5 ? four.x : k < 1.5 ? four.y : k < 2.5 ? four.z : four.w
    const ink = letter(name, ((nx - nc) - 0.14) / 0.72 * 5, (ny - 0.12) / 0.76 * 7)
    r += ink * 0.95 * lamp
    g += ink * 0.7 * lamp
    b += ink * 0.2 * lamp
  }

  if (onBoard > 0) {
    // Which flight this row shows now, which it showed before, and how far this tile has got
    // through turning from one to the other. The turn runs along the row from the left.
    const turned = floor((now - row * STAGGER) / EVERY)
    const began = turned * EVERY + row * STAGGER + col * 0.03
    const flight = (row + turned + FLIGHTS * 64) % FLIGHTS
    const before = (row + turned - 1 + FLIGHTS * 64) % FLIGHTS
    const shows = word(flight, col)
    const showed = word(before, col)
    const same = abs(shows - showed) < 0.5 ? 1 : 0
    const turning = clamp((now - began) / 0.38, 0, 1)
    // A tile whose character does not change stays put, unless a press's wave turns it.
    const q = max(same > 0 ? 1 : turning, 0) * (wave > 0 ? 0 : 1) + wave
    const old = wave > 0 ? shows : showed

    // The flap. Above the hinge the old top half falls forward over the new one; below it the
    // new bottom half comes down over the old one. `squash` is how much of the half the flap
    // still covers, which is also how square-on it faces the lamp.
    const above = v < 0.5 ? 1 : 0
    const off = abs(v - 0.5)
    const squash = above > 0 ? clamp(1 - 2 * q, 0, 1) : clamp(2 * q - 1, 0, 1)
    const onFlap = (q < 1 ? 1 : 0) * (off < 0.5 * squash ? 1 : 0)
    const flapV = above > 0 ? 0.5 - off / max(squash, 0.001) : 0.5 + off / max(squash, 0.001)
    // Off the flap: above the hinge the new character already shows; below it the old one still
    // does until the flap has come all the way down.
    const glyph = onFlap > 0 ? (above > 0 ? old : shows) : above > 0 ? shows : q < 1 ? old : shows
    const readV = onFlap > 0 ? flapV : v

    // The tile: dark, a shade lighter toward its top, with a hinge line and a gap around it.
    const inTile = u > 0.06 && u < 0.94 && v > 0.04 && v < 0.96 ? 1 : 0
    const hinge = abs(v - 0.5) < 0.012 ? 1 : 0
    const tilt = onFlap > 0 ? 0.45 + 0.55 * squash : 1
    const face = (0.05 + 0.02 * (1 - v)) * tilt
    const ink = letter(glyph, (u - 0.2) / 0.6 * 5, (readV - 0.16) / 0.68 * 7) * inTile * (1 - hinge)
    // What a row's status says colors it: landed green, boarding and gate open amber.
    const state = STATUS.at(flight)
    const inStatus = col > 26.5 ? 1 : 0
    const ir = mix(0.8, state > 1.5 ? 0.95 : state > 0.5 ? 0.4 : 0.8, inStatus)
    const ig = mix(0.77, state > 1.5 ? 0.66 : state > 0.5 ? 0.85 : 0.77, inStatus)
    const ib = mix(0.68, state > 1.5 ? 0.18 : state > 0.5 ? 0.45 : 0.68, inStatus)
    r = mix(r, (face + ink * ir * tilt) * lamp * (1 - 0.7 * hinge), inTile)
    g = mix(g, (face + ink * ig * tilt) * lamp * (1 - 0.7 * hinge), inTile)
    b = mix(b, (face * 1.15 + ink * ib * tilt) * lamp * (1 - 0.7 * hinge), inTile)
  }

  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.05 - 0.6 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [board] })

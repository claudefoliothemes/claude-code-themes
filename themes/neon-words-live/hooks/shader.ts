// Neon Words Live. A dark brick wall at night with a neon sign on it that says something worth
// hearing: KEEP GOING, ONE STEP AT A TIME, YOU'VE GOT THIS, and nine more. Every twenty seconds
// the sign goes out, stutters, and strikes again with the next words in another color, and the
// bricks around it take that color. A neon cup, bolt, star, and moon hang elsewhere on the wall,
// and one of them buzzes now and then. The pointer is a lamp held to the wall, and a press makes
// every tube surge and sends a ring of light out over the bricks.
// Two buffers and a picture. "bench" draws every sign and picture once, sixteen to a sheet, and
// keeps two numbers for each spot: how far it is from the nearest tube, and how much light all
// the tubes together throw on it. "power" is five texels worked out once a frame: how brightly
// the sign and each picture burn. The picture hangs the right ones on the wall. The letters are
// paths, not a font; ./glyphs/neon-strokes.mjs writes the tables below.
import {
  abs, buffer, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// neon table: start
// The pieces of every letter and picture, in hundredths: one end, then the other.
const PIECES = table([
  [0, 0, 34, 100],
  [34, 100, 68, 0],
  [12, 34, 56, 34],
  [0, 0, 0, 100],
  [0, 100, 30, 100],
  [30, 100, 43, 97],
  [43, 97, 52, 88],
  [52, 88, 55, 76],
  [55, 76, 52, 64],
  [52, 64, 43, 55],
  [43, 55, 30, 52],
  [30, 52, 0, 52],
  [32, 52, 46, 49],
  [46, 49, 56, 39],
  [56, 39, 60, 26],
  [60, 26, 56, 13],
  [56, 13, 46, 3],
  [46, 3, 32, 0],
  [32, 0, 0, 0],
  [59, 88, 43, 99],
  [43, 99, 25, 98],
  [25, 98, 10, 84],
  [10, 84, 1, 62],
  [1, 62, 1, 38],
  [1, 38, 10, 16],
  [10, 16, 25, 2],
  [25, 2, 43, 1],
  [43, 1, 59, 12],
  [0, 0, 0, 100],
  [0, 100, 22, 100],
  [22, 100, 43, 93],
  [43, 93, 58, 75],
  [58, 75, 64, 50],
  [64, 50, 58, 25],
  [58, 25, 43, 7],
  [43, 7, 22, 0],
  [22, 0, 0, 0],
  [50, 100, 0, 100],
  [0, 100, 0, 0],
  [0, 0, 50, 0],
  [0, 52, 42, 52],
  [59, 88, 42, 99],
  [42, 99, 24, 97],
  [24, 97, 8, 82],
  [8, 82, 1, 59],
  [1, 59, 2, 33],
  [2, 33, 13, 12],
  [13, 12, 30, 1],
  [30, 1, 48, 3],
  [48, 3, 64, 18],
  [64, 18, 71, 41],
  [71, 41, 72, 46],
  [72, 46, 42, 46],
  [0, 0, 0, 100],
  [62, 0, 62, 100],
  [0, 52, 62, 52],
  [0, 0, 0, 100],
  [0, 0, 0, 100],
  [54, 100, 0, 42],
  [20, 62, 56, 0],
  [0, 100, 0, 0],
  [0, 0, 48, 0],
  [0, 0, 0, 100],
  [0, 100, 39, 32],
  [39, 32, 78, 100],
  [78, 100, 78, 0],
  [0, 0, 0, 100],
  [0, 100, 62, 0],
  [62, 0, 62, 100],
  [38, 100, 19, 93],
  [19, 93, 5, 75],
  [5, 75, 0, 50],
  [0, 50, 5, 25],
  [5, 25, 19, 7],
  [19, 7, 38, 0],
  [38, 0, 57, 7],
  [57, 7, 71, 25],
  [71, 25, 76, 50],
  [76, 50, 71, 75],
  [71, 75, 57, 93],
  [57, 93, 38, 100],
  [0, 0, 0, 100],
  [0, 100, 28, 100],
  [28, 100, 42, 96],
  [42, 96, 52, 87],
  [52, 87, 56, 73],
  [56, 73, 52, 60],
  [52, 60, 42, 50],
  [42, 50, 28, 46],
  [28, 46, 0, 46],
  [0, 0, 0, 100],
  [0, 100, 28, 100],
  [28, 100, 42, 96],
  [42, 96, 52, 87],
  [52, 87, 56, 73],
  [56, 73, 52, 60],
  [52, 60, 42, 50],
  [42, 50, 28, 46],
  [28, 46, 0, 46],
  [26, 46, 58, 0],
  [48, 91, 37, 98],
  [37, 98, 25, 100],
  [25, 100, 13, 95],
  [13, 95, 4, 86],
  [4, 86, 2, 73],
  [2, 73, 6, 62],
  [6, 62, 15, 53],
  [15, 53, 28, 50],
  [28, 50, 41, 47],
  [41, 47, 52, 38],
  [52, 38, 56, 27],
  [56, 27, 53, 14],
  [53, 14, 45, 5],
  [45, 5, 32, 0],
  [32, 0, 18, 2],
  [18, 2, 7, 9],
  [0, 100, 60, 100],
  [30, 100, 30, 0],
  [0, 100, 0, 31],
  [0, 31, 4, 15],
  [4, 15, 15, 4],
  [15, 4, 31, 0],
  [31, 0, 47, 4],
  [47, 4, 58, 15],
  [58, 15, 62, 31],
  [62, 31, 62, 100],
  [0, 100, 33, 0],
  [33, 0, 66, 100],
  [0, 100, 24, 0],
  [24, 0, 47, 72],
  [47, 72, 70, 0],
  [70, 0, 94, 100],
  [0, 100, 31, 48],
  [31, 48, 62, 100],
  [31, 48, 31, 0],
  [0, 100, 0, 78],
  [56, 50, 58, 27],
  [58, 27, 60, 21],
  [60, 21, 65, 17],
  [65, 17, 70, 15],
  [70, 15, 86, 15],
  [86, 15, 91, 17],
  [91, 17, 96, 21],
  [96, 21, 98, 27],
  [98, 27, 100, 50],
  [100, 50, 56, 50],
  [99, 45, 104, 44],
  [104, 44, 108, 42],
  [108, 42, 111, 39],
  [111, 39, 111, 35],
  [111, 35, 109, 31],
  [109, 31, 106, 28],
  [106, 28, 102, 28],
  [102, 28, 97, 28],
  [70, 57, 68, 58],
  [68, 58, 67, 60],
  [67, 60, 66, 63],
  [66, 63, 67, 66],
  [67, 66, 68, 68],
  [68, 68, 70, 69],
  [70, 69, 72, 70],
  [72, 70, 73, 72],
  [73, 72, 74, 75],
  [74, 75, 73, 78],
  [73, 78, 72, 80],
  [72, 80, 70, 81],
  [86, 57, 84, 58],
  [84, 58, 83, 60],
  [83, 60, 83, 63],
  [83, 63, 83, 66],
  [83, 66, 84, 68],
  [84, 68, 86, 69],
  [86, 69, 88, 70],
  [88, 70, 89, 72],
  [89, 72, 90, 75],
  [90, 75, 89, 78],
  [89, 78, 88, 80],
  [88, 80, 86, 81],
  [88, 86, 64, 46],
  [64, 46, 80, 46],
  [80, 46, 72, 14],
  [72, 14, 97, 56],
  [97, 56, 81, 56],
  [81, 56, 88, 86],
  [80, 84, 72, 61],
  [72, 61, 48, 61],
  [48, 61, 67, 46],
  [67, 46, 60, 22],
  [60, 22, 80, 36],
  [80, 36, 100, 22],
  [100, 22, 93, 46],
  [93, 46, 112, 61],
  [112, 61, 88, 61],
  [88, 61, 80, 84],
  [96, 78, 80, 82],
  [80, 82, 64, 78],
  [64, 78, 52, 66],
  [52, 66, 48, 50],
  [48, 50, 52, 34],
  [52, 34, 64, 22],
  [64, 22, 80, 18],
  [80, 18, 96, 22],
  [96, 22, 95, 22],
  [95, 22, 82, 27],
  [82, 27, 72, 37],
  [72, 37, 68, 50],
  [68, 50, 72, 63],
  [72, 63, 82, 73],
  [82, 73, 95, 78],
  [95, 78, 96, 78],
])
// Every letter and picture: its first piece and how many it has.
const GLYPHS = table([
  [0, 3],
  [3, 16],
  [19, 9],
  [28, 9],
  [37, 4],
  [41, 12],
  [53, 3],
  [56, 1],
  [57, 3],
  [60, 2],
  [62, 4],
  [66, 3],
  [69, 12],
  [81, 9],
  [90, 10],
  [100, 16],
  [116, 2],
  [118, 8],
  [126, 2],
  [128, 4],
  [132, 3],
  [135, 1],
  [136, 10],
  [146, 8],
  [154, 12],
  [166, 12],
  [178, 6],
  [184, 10],
  [194, 16],
])
// Every letter of every sign: which it is, how far across (250 to a sheet's height), and whether
// it is on the top line (1), the lower (0), or is a picture (2).
const LETTERS = table([
  [8, 94, 1],
  [4, 154, 1],
  [4, 209, 1],
  [13, 265, 1],
  [5, 58, 0],
  [12, 130, 0],
  [7, 205, 0],
  [11, 223, 0],
  [5, 288, 0],
  [12, 55, 1],
  [11, 102, 1],
  [4, 142, 1],
  [15, 208, 1],
  [16, 245, 1],
  [4, 284, 1],
  [13, 319, 1],
  [0, 45, 0],
  [16, 88, 0],
  [0, 159, 0],
  [16, 234, 0],
  [7, 273, 0],
  [10, 284, 0],
  [4, 332, 0],
  [15, 46, 1],
  [6, 104, 1],
  [7, 167, 1],
  [13, 184, 1],
  [7, 293, 1],
  [16, 311, 1],
  [16, 45, 0],
  [12, 106, 0],
  [3, 179, 0],
  [0, 243, 0],
  [20, 310, 0],
  [20, 87, 1],
  [12, 132, 1],
  [17, 183, 1],
  [21, 228, 1],
  [18, 240, 1],
  [4, 287, 1],
  [5, 45, 0],
  [12, 95, 0],
  [16, 146, 0],
  [16, 226, 0],
  [6, 269, 0],
  [7, 314, 0],
  [15, 326, 0],
  [13, 45, 1],
  [14, 83, 1],
  [12, 122, 1],
  [5, 170, 1],
  [14, 216, 1],
  [4, 255, 1],
  [15, 290, 1],
  [15, 328, 1],
  [0, 66, 0],
  [3, 110, 0],
  [3, 152, 0],
  [15, 194, 0],
  [17, 266, 0],
  [13, 307, 0],
  [1, 83, 1],
  [14, 118, 1],
  [4, 153, 1],
  [0, 185, 1],
  [16, 224, 1],
  [6, 259, 1],
  [4, 296, 1],
  [16, 45, 0],
  [6, 81, 0],
  [4, 117, 0],
  [11, 149, 0],
  [1, 215, 0],
  [17, 251, 0],
  [7, 287, 0],
  [9, 297, 0],
  [3, 328, 0],
  [3, 62, 1],
  [14, 97, 1],
  [4, 130, 1],
  [0, 160, 1],
  [10, 197, 1],
  [1, 266, 1],
  [7, 300, 1],
  [5, 309, 1],
  [15, 45, 0],
  [16, 77, 0],
  [0, 111, 0],
  [14, 148, 0],
  [16, 181, 0],
  [11, 243, 0],
  [12, 277, 0],
  [19, 317, 0],
  [16, 116, 1],
  [14, 151, 1],
  [20, 185, 1],
  [7, 249, 1],
  [16, 259, 1],
  [12, 45, 0],
  [11, 86, 0],
  [2, 122, 0],
  [4, 158, 0],
  [10, 217, 0],
  [12, 259, 0],
  [14, 301, 0],
  [4, 334, 0],
  [15, 106, 1],
  [16, 153, 1],
  [0, 203, 1],
  [20, 258, 1],
  [2, 45, 0],
  [17, 97, 0],
  [14, 148, 0],
  [7, 197, 0],
  [12, 211, 0],
  [17, 271, 0],
  [15, 322, 0],
  [1, 101, 1],
  [4, 137, 1],
  [16, 169, 1],
  [16, 206, 1],
  [4, 242, 1],
  [14, 274, 1],
  [4, 45, 0],
  [18, 77, 0],
  [4, 116, 0],
  [14, 148, 0],
  [20, 183, 0],
  [3, 251, 0],
  [0, 289, 0],
  [20, 328, 0],
  [10, 45, 1],
  [0, 108, 1],
  [8, 165, 1],
  [4, 214, 1],
  [7, 303, 1],
  [16, 318, 1],
  [6, 54, 0],
  [0, 107, 0],
  [13, 164, 0],
  [13, 213, 0],
  [4, 262, 0],
  [11, 308, 0],
  [5, 45, 1],
  [12, 79, 1],
  [12, 114, 1],
  [3, 149, 1],
  [16, 204, 1],
  [6, 233, 1],
  [7, 263, 1],
  [11, 272, 1],
  [5, 302, 1],
  [15, 335, 1],
  [16, 85, 0],
  [0, 114, 0],
  [8, 146, 0],
  [4, 174, 0],
  [16, 224, 0],
  [7, 254, 0],
  [10, 262, 0],
  [4, 298, 0],
  [22, 0, 2],
  [23, 0, 2],
  [24, 0, 2],
  [25, 0, 2],
  [26, 0, 2],
  [27, 0, 2],
  [28, 0, 2],
])
// Every sign: its first letter, how many it has, how big they are (500 to a sheet's height),
// and its color.
const SIGNS = table([
  [0, 9, 150, 0],
  [9, 14, 93, 1],
  [23, 11, 146, 2],
  [34, 13, 103, 3],
  [47, 14, 95, 4],
  [61, 16, 85, 1],
  [77, 16, 80, 0],
  [93, 13, 82, 2],
  [106, 11, 119, 3],
  [117, 14, 86, 4],
  [131, 12, 124, 1],
  [143, 18, 70, 0],
  [161, 4, 500, 0],
  [165, 1, 500, 0],
  [166, 1, 500, 0],
  [167, 1, 500, 0],
])
const WORDS = 12
const MOST_PIECES = 16
const MOST_LETTERS = 18
// neon table: end

const TUBES = table([
  [1, 0.2, 0.52, 0],
  [0.16, 0.86, 1, 0],
  [1, 0.6, 0.14, 0],
  [0.66, 0.36, 1, 0],
  [0.24, 1, 0.5, 0],
])
// The pictures: where each hangs (across and up, as shares of the window), how tall it is in
// window heights, and its color.
const HUNG = table([
  [0.245, 0.3, 0.3, 2],
  [0.925, 0.74, 0.24, 1],
  [0.265, 0.79, 0.2, 0],
  [0.5, 0.2, 0.17, 3],
])
// The sign: where its middle is and how tall its sheet is.
const SIGN_X = 0.755
const SIGN_Y = 0.36
const SIGN_TALL = 0.36
const EVERY = 20

const pace = () => 1 - 0.7 * still
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Four across and four up, each 1.6 units wide and one tall.
const bench: Buffer = buffer({ size: [640, 400], float: 16, filter: 'linear', once: true }, (p): vec4 => {
  const sx = (p.cell.x + 0.5) / 160
  const sy = (p.cell.y + 0.5) / 100
  const col = floor(sx)
  const row = floor(sy)
  const x = (sx - col) * 1.6
  const y = sy - row
  const sign = SIGNS.at(row * 4 + col)
  const scale = sign.z / 500
  let near = 9
  let light = 0
  for (let i = 0; i < MOST_LETTERS; i++) {
    if (i < sign.y) {
      const letter = LETTERS.at(sign.x + i)
      const glyph = GLYPHS.at(letter.x)
      const foot = letter.z > 1.5 ? 0 : 0.5 + (letter.z > 0.5 ? 0.22 : -1.22) * scale
      const lx = (x - letter.y / 250) / scale
      const ly = (y - foot) / scale
      for (let k = 0; k < MOST_PIECES; k++) {
        if (k < glyph.y) {
          const s = PIECES.at(glyph.x + k)
          const ax = s.x / 100
          const ay = s.y / 100
          const ex = s.z / 100 - ax
          const ey = s.w / 100 - ay
          const long = ex * ex + ey * ey
          const t = clamp(((lx - ax) * ex + (ly - ay) * ey) / long, 0, 1)
          const dx = lx - ax - t * ex
          const dy = ly - ay - t * ey
          const far = (dx * dx + dy * dy) * scale * scale
          near = min(near, far)
          light += (sqrt(long) * scale) / (far + 0.004)
        }
      }
    }
  }
  return vec4(sqrt(near), light * 0.004, 0, 1)
})

// Texel 0: how lit the sign is, and which words it shows. Texels 1 to 4: how lit each picture is.
const power: Buffer = buffer({ size: [5, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const now = time * pace()
  const blink = hash(floor(now * 17) + 0.5, 3.5)
  // The sign goes dark for a moment when its words change, then stutters on.
  const turn = floor((now - 3) / EVERY)
  const since = now - 3 - turn * EVERY
  const strike = since < 0.45 ? 0 : since < 1.5 ? (blink > 0.45 ? 0.85 : 0.08) : 1
  const ending = since > EVERY - 0.35 ? (blink > 0.5 ? 0.6 : 0.05) : 1
  const hum = 0.96 + 0.04 * sin(now * 31)
  // One of the pictures buzzes for a second now and then.
  const spell = floor(now / 5)
  const faulty = abs(floor(hash(spell + 0.5, 8.5) * 7) + 1 - n) < 0.5 && now - spell * 5 < 1.1 ? 1 : 0
  const buzz = faulty > 0.5 && hash(floor(now * 14) + 0.5, n + 20.5) < 0.5 ? 0.15 : 1
  let surge = 0
  for (const finger of pointers) surge = max(surge, finger.down * clamp(1 - finger.age * 1.1, 0, 1))
  return vec4(n < 0.5 ? strike * ending * hum * (1 + surge * 0.7) : buzz * 0.72 * (1 + surge * 0.8), turn - WORDS * floor(turn / WORDS), 0, 1)
})

// A spot on the sheet, kept off its neighbors' edges, and nothing outside it.
const sheet = (n: number, u: number, v: number) => vec2((n - 4 * floor(n / 4) + clamp(u, 0.01, 0.99)) / 4, (floor(n / 4) + clamp(v, 0.01, 0.99)) / 4)
const rim = (u: number, v: number) => clamp(min(min(u, 1 - u), min(v, 1 - v)) * 7, 0, 1)

const street = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y

  // The lamp the pointer holds, and the ring of light a press sends out.
  let lamp = 0
  for (const finger of pointers) {
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far2 = dx * dx + dy * dy
    lamp += clamp(1 - finger.gone * 2.5, 0, 1) / (1 + far2 * 26)
    lamp += finger.down * clamp(1 - abs(sqrt(far2) - finger.age * 0.9) / 0.09, 0, 1) * clamp(1.5 - finger.age, 0, 1)
  }

  // The bricks: rows laid half over each other, every brick its own shade, with a rough face.
  const tall = 0.042
  const br = floor(y / tall)
  const shift = fract(br * 0.5)
  const bx = x / (tall * 2.7) + shift
  const bc = floor(bx)
  const inX = abs(fract(bx) - 0.5)
  const inY = abs(fract(y / tall) - 0.5)
  const joint = clamp(max((inX - 0.474) * 34, (inY - 0.43) * 13), 0, 1)
  const brick = hash(bc + 0.5, br + 0.5)
  const rough = hash(floor(p.point.x * 0.5) + 0.5, floor(p.point.y * 0.5) + 0.5)
  const face = (0.6 + 0.5 * brick + 0.22 * (rough - 0.5)) * (1 - 0.62 * joint)
  // The top edge of each brick catches light from a tube above it, the foot lies in shade.
  const lip = (1 - joint) * clamp((fract(y / tall) - 0.8) * 5, 0, 1)

  // The sign.
  const main = power.at(vec2(0, 0))
  const on = main.x
  const words = main.y
  const color = TUBES.at(SIGNS.at(words).w)
  const su = (x - SIGN_X * wide) / (SIGN_TALL * 1.6) + 0.5
  const sv = (y - SIGN_Y) / SIGN_TALL + 0.5
  const made = bench.sample(sheet(words, su, sv), 0)
  const inSign = rim(su, sv)

  // Light thrown on the wall, then the tubes themselves, gathered over everything that hangs.
  const ox = x - SIGN_X * wide
  const oy = (y - SIGN_Y) * 1.25
  const wash = 0.34 / (1 + (ox * ox + oy * oy) * 9)
  const thrown = (wash + inSign * made.y * 0.55) * on
  let wr = color.x * thrown
  let wg = color.y * thrown
  let wb = color.z * thrown
  const px = 1 / size.y / SIGN_TALL
  const glass = inSign * clamp((0.0125 - made.x) / px + 0.5, 0, 1)
  const core = inSign * clamp(1 - made.x / 0.0095, 0, 1)
  const halo = inSign * clamp(1 - made.x / 0.075, 0, 1)
  let tr = halo * halo * color.x * 0.5 * on
  let tg = halo * halo * color.y * 0.5 * on
  let tb = halo * halo * color.z * 0.5 * on
  let tube = glass
  let cr = mix(0.07, color.x * 0.86 + 0.14 + core * 0.5, clamp(on, 0, 1.4))
  let cg = mix(0.07, color.y * 0.86 + 0.14 + core * 0.5, clamp(on, 0, 1.4))
  let cb = mix(0.08, color.z * 0.86 + 0.14 + core * 0.5, clamp(on, 0, 1.4))

  // The cup, the bolt, the star and the moon.
  for (let i = 0; i < 4; i++) {
    const h = HUNG.at(i)
    const hu = (x - h.x * wide) / (h.z * 1.6) + 0.5
    const hv = (y - h.y) / h.z + 0.5
    const inside = rim(hu, hv)
    const t = TUBES.at(h.w)
    const lit = power.at(vec2(i + 1, 0)).x
    const cut = bench.sample(sheet(WORDS + i, hu, hv), 0)
    const qx = x - h.x * wide
    const qy = y - h.y
    const spill = (0.1 / (1 + (qx * qx + qy * qy) * 26) + inside * cut.y * 0.5) * lit
    wr += t.x * spill
    wg += t.y * spill
    wb += t.z * spill
    const body = inside * clamp((0.0135 - cut.x) * size.y * h.z + 0.5, 0, 1)
    const ring = inside * clamp(1 - cut.x / 0.085, 0, 1)
    tr += ring * ring * t.x * 0.36 * lit
    tg += ring * ring * t.y * 0.36 * lit
    tb += ring * ring * t.z * 0.36 * lit
    const heart = clamp(1 - cut.x / 0.011, 0, 1) * 0.45
    cr = mix(cr, (t.x * 0.86 + 0.12 + heart) * lit, body)
    cg = mix(cg, (t.y * 0.86 + 0.12 + heart) * lit, body)
    cb = mix(cb, (t.z * 0.86 + 0.12 + heart) * lit, body)
    tube = max(tube, body)
  }

  const shine = face * (1 + lip * 0.5)
  let r = shine * (0.05 + wr * 0.62 + lamp * 0.24) + tr
  let g = shine * (0.036 + wg * 0.52 + lamp * 0.17) + tg
  let b = shine * (0.05 + wb * 0.62 + lamp * 0.12) + tb
  r = mix(r, cr, tube)
  g = mix(g, cg, tube)
  b = mix(b, cb, tube)

  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.08 - 0.8 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [bench, power, street] })

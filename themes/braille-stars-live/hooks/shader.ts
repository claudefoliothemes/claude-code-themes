// Braille Stars Live. A night sky set in braille: every star is a dot of a braille cell, on the
// grid a terminal would print them on, thick along a band that crosses the sky like the Milky Way.
// The stars twinkle, each at its own pace; a shooting star crosses now and then, lighting the dots
// it passes one cell after another; and at the top right a constellation spells "stars" in braille
// letters, joined by thin lines, breathing slowly. A pointer fills in the dots around it, as if the
// sky were denser there than it looked, and a press sends a ring out through the grid.
// One pass, plain numbers. A pixel asks only about the one dot it is nearest to.
import { abs, clamp, exp, floor, fract, max, min, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The grid, in thousandths of the window's height: cells CELL apart across and LINE apart down,
// each two dots wide and four tall, DOT apart.
const CELL = 19
const LINE = 38
const DOT = 8

// "stars" in six-dot braille. Each letter is two dots wide and three tall; `dots` are its raised
// dots as column and row, and `lines` join them the way a constellation is drawn.
type Raised = { c: number; r: number }
type Join = { ac: number; ar: number; bc: number; br: number }
type Letter = { at: number; dots: Raised[]; lines: Join[] }
const S_DOTS: Raised[] = [{ c: 0, r: 1 }, { c: 0, r: 2 }, { c: 1, r: 0 }]
const S_LINES: Join[] = [{ ac: 1, ar: 0, bc: 0, br: 1 }, { ac: 0, ar: 1, bc: 0, br: 2 }]
const WORD: Letter[] = [
  { at: 0, dots: S_DOTS, lines: S_LINES },
  { at: 1, dots: [{ c: 0, r: 1 }, { c: 0, r: 2 }, { c: 1, r: 0 }, { c: 1, r: 1 }], lines: [{ ac: 1, ar: 0, bc: 1, br: 1 }, { ac: 1, ar: 1, bc: 0, br: 1 }, { ac: 0, ar: 1, bc: 0, br: 2 }] },
  { at: 2, dots: [{ c: 0, r: 0 }], lines: [] },
  { at: 3, dots: [{ c: 0, r: 0 }, { c: 0, r: 1 }, { c: 0, r: 2 }, { c: 1, r: 1 }], lines: [{ ac: 0, ar: 0, bc: 0, br: 1 }, { ac: 0, ar: 1, bc: 0, br: 2 }, { ac: 0, ar: 1, bc: 1, br: 1 }] },
  { at: 4, dots: S_DOTS, lines: S_LINES },
]
// The word's dots are SPELL apart and its letters LETTER apart.
const SPELL = 24
const LETTER = 60

// How far a point is from the line between two others.
const toLine = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const px = x - ax
  const py = y - ay
  const lx = bx - ax
  const ly = by - ay
  const along = clamp((px * lx + py * ly) / (lx * lx + ly * ly), 0, 1)
  const ox = px - lx * along
  const oy = py - ly * along
  return sqrt(ox * ox + oy * oy)
}

const sky = picture(p => {
  const unit = size.y / 1000
  const wide = size.x / unit
  const x = p.point.x / unit
  // Down the window from its top, as a page is read.
  const y = 1000 - p.point.y / unit

  // What the pointers do: fill in the dots near them, and on a press send a ring out.
  let near = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - (1000 - finger.at.y / unit)
    const d2 = dx * dx + dy * dy
    near = max(near, here * exp(-d2 / 20000))
    const d = sqrt(d2) - finger.age * 560
    ring = max(ring, finger.down * exp(-finger.age * 1.1) * exp(-(d * d) / 1500))
  }

  // The dark: indigo at the top, nearly black at the foot, with a faint haze at the upper right.
  const down = y / 1000
  const upper = clamp(down / 0.55, 0, 1)
  const lower = clamp((down - 0.55) / 0.45, 0, 1)
  const hx = x / wide - 0.78
  const hy = down - 0.12
  const haze = 0.55 * max(1 - sqrt(hx * hx + hy * hy) / 0.7, 0)
  let r = 0.055 - 0.016 * upper - 0.015 * lower
  let g = 0.078 - 0.023 * upper - 0.02 * lower
  let b = 0.204 - 0.082 * upper - 0.044 * lower
  r = r + (0.149 - r) * haze
  g = g + (0.188 - g) * haze
  b = b + (0.416 - b) * haze

  // The one dot this pixel is nearest to: its cell, then its place in the cell.
  const col = floor((x + 5.5 - 6) / CELL)
  const row = floor((y + 7 - 8) / LINE)
  const lx = x - 6 - col * CELL
  const ly = y - 8 - row * LINE
  const i = lx < 4 ? 0 : 1
  const j = clamp(floor(ly / DOT + 0.5), 0, 3)
  const dotX = 6 + col * CELL + i * DOT
  const dotY = 8 + row * LINE + j * DOT
  const ox = x - dotX
  const oy = y - dotY
  const off = sqrt(ox * ox + oy * oy)

  // How likely a dot is to be a star here: thin everywhere, thick along a band from the lower left
  // to the upper right and in three loose clusters, thinner behind the chat.
  const across = (dotX / wide) * 1600
  const band = abs(-820 * across - 1600 * dotY + 1216000) / 1798
  const c1x = across - 340
  const c1y = dotY - 300
  const c2x = across - 1180
  const c2y = dotY - 560
  const c3x = across - 760
  const c3y = dotY - 860
  let chance = 0.045 + 0.26 * exp(-(band * band) / 25600) + 0.3 * exp(-(c1x * c1x + c1y * c1y) / 9000) + 0.24 * exp(-(c2x * c2x + c2y * c2y) / 14000) + 0.2 * exp(-(c3x * c3x + c3y * c3y) / 6000)
  chance = chance * (across > 520 && across < 1080 ? 0.47 : 0.65)

  // The dot's own numbers: whether it is a star, its color, its size, and how it twinkles.
  const id = hash(col * 2 + i + 17, row * 4 + j + 31)
  const kind = hash(col * 2 + i + 91, row * 4 + j + 57)
  const size2 = fract(kind * 37.7)
  const pace = fract(kind * 113.3)
  const isStar = id < chance
  const isBright = size2 > 0.97
  const twinkles = isBright || pace < 0.22
  const wink = 0.56 + 0.44 * sin(time * (0.5 + 2.4 * pace) + kind * 60)
  let light = isStar ? (size2 < 0.84 ? 0.6 : size2 < 0.97 ? 0.85 : 1) * (twinkles ? 0.14 + 0.86 * wink : 1) : 0
  let radius = size2 < 0.84 ? 1.4 : size2 < 0.97 ? 1.9 : 2.4

  // A pointer fills in dots that were not stars, and a ring lights every dot it passes.
  const found = id < chance + 0.5 * near ? 0.75 * near : 0
  light = max(light * (1 + 0.6 * near), max(found, ring > 0.2 ? ring : 0))

  // A shooting star every few seconds: it lights the dots along its way, brightest at its head.
  const pass = floor(time / 7)
  const part = fract(time / 7) / 0.13
  const headX = (0.05 + 0.5 * hash(pass, 3)) * wide + 828 * part
  const headY = 30 + 260 * hash(pass, 9) + 351 * part
  const mx = dotX - headX
  const my = dotY - headY
  const behind = mx * 0.92 + my * 0.39
  const aside = abs(my * 0.92 - mx * 0.39)
  const streak = part < 1 && aside < 5.5 && behind < 3 && behind > -230 ? 1 + behind / 230 : 0
  light = max(light, streak)
  radius = streak > 0.01 ? max(radius, 1.2 + 1.8 * streak) : radius

  const cr = kind < 0.7 ? 0.84 : kind < 0.88 ? 0.62 : 1
  const cg = kind < 0.7 ? 0.87 : kind < 0.88 ? 0.71 : 0.86
  const cb = kind < 0.7 ? 0.99 : kind < 0.88 ? 1 : 0.68
  const disc = clamp(radius - off + 0.5, 0, 1) * light
  const halo = isStar && isBright ? 0.2 * clamp(6.5 - off, 0, 1) * (0.3 + 0.7 * wink) : 0
  const star = min(disc + halo, 1)
  r = r + (cr - r) * star
  g = g + (cg - g) * star
  b = b + (cb - b) * star

  // The constellation: five braille letters at the upper right, their dots joined by thin lines.
  const wordX = wide - 330
  const wordY = 130
  if (x > wordX - 30 && x < wordX + 4 * LETTER + SPELL + 30 && y > wordY - 30 && y < wordY + 2 * SPELL + 30) {
    const breath = 0.6 + 0.4 * sin(time * 0.9)
    let line = 0
    let dots = 0
    let glow = 0
    for (const letter of WORD) {
      const left = wordX + letter.at * LETTER
      for (const join of letter.lines) {
        line = max(line, clamp(1.1 - toLine(x, y, left + join.ac * SPELL, wordY + join.ar * SPELL, left + join.bc * SPELL, wordY + join.br * SPELL), 0, 1))
      }
      for (const dot of letter.dots) {
        const ex = x - left - dot.c * SPELL
        const ey = y - wordY - dot.r * SPELL
        const e = sqrt(ex * ex + ey * ey)
        dots = max(dots, clamp(3.5 - e, 0, 1))
        glow = max(glow, clamp(1 - e / 10, 0, 1))
      }
    }
    const lines = line * (0.3 + 0.3 * near)
    r = r + (0.73 - r) * lines
    g = g + (0.78 - g) * lines
    b = b + (1 - b) * lines
    const aura = glow * glow * (0.1 + 0.16 * breath + 0.2 * near)
    r = r + (0.79 - r) * aura
    g = g + (0.83 - g) * aura
    b = b + (1 - b) * aura
    r = r + (0.96 - r) * dots
    g = g + (0.95 - g) * dots
    b = b + (1 - b) * dots
  }

  // A little light where the pointer is and where a ring passes.
  g = g + 0.012 * near + 0.02 * ring
  b = b + 0.03 * near + 0.045 * ring
  return vec4(r, g, b, 1)
})

export default shader({ fps: 30, passes: [sky] })

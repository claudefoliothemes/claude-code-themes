// Digital Rain Daylight. Digital Rain V2 turned inside out for light mode: the same code falling
// like real rain at four distances, but as green ink on white paper instead of light in the dark.
// Each stream is a string of mirrored katakana, digits and a few letters that slides down whole,
// its leading glyph nearly black and the rest thinning out behind it. It goes into pale water
// where its distance meets it, the water shows every stream upside down, and rings spread from
// where each one goes in. Behind the chat and the sidebar the ink thins, so dark text stays easy
// to read. The rain parts around a pointer like a curtain and darkens there, and a press sends a
// wave out over everything.
// A shader has no font, so each glyph is a 5 by 7 shape kept as numbers in a table (drawn by hand
// in ./glyphs/rain-glyphs.mjs, which writes the table below), the same ones Digital Rain Live reads.
import { abs, buffer, clamp, exp, floor, fract, max, min, picture, pointers, shader, sin, size, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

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
// read mirrored, left to right, as the code in the film is. A column off either side is given a
// place no row's number reaches, and a row past the foot lands on the table's spare 0, so only a
// row above the top has to be asked about.
const inkAt = (glyph: number, col: number, row: number) => {
  const part = SHAPES.at(glyph * 2 + (row > 3.5 ? 1 : 0))
  const r = row > 3.5 ? row - 4 : row
  const bits = r < 0.5 ? part.x : r < 1.5 ? part.y : r < 2.5 ? part.z : part.w
  const place = col < -0.5 ? 64 : col < 0.5 ? 1 : col < 1.5 ? 2 : col < 2.5 ? 4 : col < 3.5 ? 8 : col < 4.5 ? 16 : 32
  return row > -0.5 && fract(floor(bits / place) * 0.5) > 0.25 ? 1 : 0
}

// What the pointers do, on a coarse grid that is read smoothly: how far they push the rain aside
// here (x), how much they light it (y), and the wave a press sends out (z).
const touch = buffer({ scale: 0.1, float: 16, filter: 'linear' }, p => {
  const unit = size.y / 1000
  const x = p.uv.x * size.x
  const y = p.uv.y * size.y
  let push = 0
  let near = 0
  let wave = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    // Below the pointer the gap stays open a while, as under an umbrella.
    const long = dy < 0 ? 0.35 : 1
    const bell = here * exp(-(dx * dx + dy * dy * long) / (unit * unit * 16000))
    push = push + (dx > 0 ? 1 : -1) * bell * (1 - exp(-abs(dx) / (74 * unit)))
    near = max(near, here * exp(-(dx * dx + dy * dy) / (unit * unit * 52000)))
    const d = sqrt(dx * dx + dy * dy) / unit - finger.age * 620
    wave = max(wave, finger.down * exp(-finger.age * 1.3) * exp(-(d * d) / 2600))
  }
  return vec4(push, near, wave, 1)
})

// The four distances, far to near. cell: how tall a glyph's cell is, in thousandths of the window's
// height. thin: the share of columns with a stream. fog: how much light gets here. isRound and
// isSoft: how its glyphs are read. The far ones are too small to show smoothing and are read a pixel each, which
// costs a quarter as much; the nearest is so close it is out of focus.
type Sheet = { cell: number; thin: number; seed: number; pace: number; fog: number; rings: boolean; isRound: boolean; isSoft: boolean }
const SHEETS: Sheet[] = [
  { cell: 17, thin: 0.42, seed: 47, pace: 6.6, fog: 0.6, rings: true, isRound: false, isSoft: false },
  { cell: 28, thin: 0.3, seed: 37, pace: 5.8, fog: 0.95, rings: true, isRound: false, isSoft: false },
  { cell: 44, thin: 0.25, seed: 23, pace: 5.2, fog: 1.3, rings: true, isRound: true, isSoft: false },
  { cell: 80, thin: 0.12, seed: 11, pace: 4.6, fog: 0.5, rings: false, isRound: false, isSoft: true },
]
// A column is this wide, in cells.
const PITCH = 0.78
const HORIZON = 0.36
const groundOf = (cell: number) => size.y * (HORIZON - 0.345 * (cell / 80))
const swayOf = (cell: number) => ((sin(time * 0.11) * 26 + sin(time * 0.047 + 1) * 34) * size.y * cell) / 80000

// The stream in one column of a sheet: whether there is one, how long, and where its front sign is.
const streamAt = (sheet: Sheet, col: number) => {
  const cell = (sheet.cell * size.y) / 1000
  const pick = hash(col + 311, sheet.seed)
  const other = fract(pick * 91.7)
  const tail = 9 + 17 * other
  const speed = cell * sheet.pace * (0.75 + 0.6 * fract(pick * 37.3))
  const top = size.y - groundOf(sheet.cell)
  const span = top + (tail + 2) * cell
  const lap = (time * speed) / span + fract(pick * 53.9)
  // From just over the window down into the water.
  return { on: pick < sheet.thin ? 1 : 0, pick, other, tail, speed, lap, front: top - fract(lap) * span }
}

// Rings on the water where streams go in, seen almost from the side. They are soft, so they are
// worked out on a coarse grid, where looking at three columns a sheet costs little.
const pool = buffer({ scale: 0.3, filter: 'linear' }, p => {
  let light = 0
  const x = p.uv.x * size.x
  const y = p.uv.y * size.y
  for (const sheet of SHEETS) {
    if (!sheet.rings) continue
    const cell = (sheet.cell * size.y) / 1000
    const pitch = cell * PITCH
    const along = (x + swayOf(sheet.cell)) / pitch
    const foam = (y - groundOf(sheet.cell)) / (0.2 * cell)
    for (const k of [-1, 0, 1]) {
      const col = floor(along) + k
      const stream = streamAt(sheet, col)
      const since = -stream.front / stream.speed
      const dx = (along - col - 0.5) * PITCH
      const away = sqrt(dx * dx + foam * foam)
      const open = max(1 - since * 0.5, 0)
      const wide = since * 1.15
      const rings = max(1 - abs(away - wide) * 5, 0) + 0.6 * max(1 - abs(away - wide * 0.55) * 6, 0)
      const spot = max(1 - away * away * 5, 0) * max(1 - since * 2.4, 0)
      light = light + (since > 0 ? stream.on * sheet.fog * (open * rings * 0.8 + spot * 1.3) : 0)
    }
  }
  return vec4(light * 0.5, 0, 0, 1)
})

const rain = picture(p => {
  const unit = size.y / 1000
  const x = p.point.x
  const y = p.point.y
  const horizon = size.y * HORIZON

  const felt = touch.sample(vec2(x / size.x, y / size.y))
  const push = felt.x
  const near = felt.y
  const wave = felt.z

  // The light of the rain here, added up over the distances: its green streams, its violet ones,
  // and the white of the fronts.
  let green = 0
  let violet = 0
  let white = 0
  // One set of small waves for the whole water, which each distance's mirror is pulled sideways by.
  const swell = sin(y * 0.2 / unit - time * 2.6 + x * 0.013)
  for (const sheet of SHEETS) {
    const cell = sheet.cell * unit
    const pitch = cell * PITCH
    const ground = groundOf(sheet.cell)
    const isBelow = y < ground
    const deep = ground - y
    // Over the water: how high this point is. Under its line: the height it mirrors, which the
    // water's waves pull sideways more the further from the line it is.
    const high = isBelow ? deep * 1.12 : y - ground
    const ripple = isBelow ? swell * cell * 0.055 * min(deep / cell, 3) : 0
    const along = x + swayOf(sheet.cell) + ripple - push * 44 * unit + wave * 7 * unit
    const col = floor(along / pitch)
    const u = fract(along / pitch)

    const { on, pick, other, tail, lap, front } = streamAt(sheet, col)
    const turn = floor(lap)
    const a = (high - front) / cell
    const nth = floor(a)
    const v = 1 - fract(a)

    // Which glyph, and now and then another one.
    const change = floor(time * (0.35 + other) + pick * 40 + nth * 0.37)
    const roll = hash(col * 7 + nth * 3 + turn * 11, sheet.seed * 13 + change)
    const glyph = floor(roll * GLYPHS)
    const gx = u * 7.4 - 1.7
    const gy = v * 9.6 - 1.8
    let line = 0
    if (sheet.isSoft) {
      // Out of focus: read between two pixels across, which is enough to blur it.
      const c0 = floor(gx)
      const fx = gx - c0
      const row = floor(gy + 0.5)
      const cover = inkAt(glyph, c0, row) * (1 - fx) + inkAt(glyph, c0 + 1, row) * fx
      const fy = abs(gy - row) * 2
      line = cover * (1 - fy * fy * 0.75) * 0.7
    } else if (sheet.isRound) {
      // Read between the glyph's pixels, then sharpened, so the strokes come out round. In the
      // water they are left a little softer.
      const c0 = floor(gx)
      const r0 = floor(gy)
      const fx = gx - c0
      const fy = gy - r0
      const upper = inkAt(glyph, c0, r0) * (1 - fx) + inkAt(glyph, c0 + 1, r0) * fx
      const lower = inkAt(glyph, c0, r0 + 1) * (1 - fx) + inkAt(glyph, c0 + 1, r0 + 1) * fx
      const cover = upper * (1 - fy) + lower * fy
      line = clamp((cover - (isBelow ? 0.16 : 0.3)) / (isBelow ? 0.6 : 0.32), 0, 1)
    } else {
      line = inkAt(glyph, floor(gx + 0.5), floor(gy + 0.5))
    }
    // Each lit cell glows a little around its middle.
    const du = u - 0.5
    const dv = v - 0.5
    const rim = max(1 - (du * du + dv * dv) * 4.4, 0)
    const halo = rim * rim * 0.42

    const isIn = a > 0 && a < tail ? 1 : 0
    const fade = isIn * (1 - a / tail)
    const first = max(1 - a * 0.42, 0)
    const lead = isIn * first * first
    const body = fade * (0.35 + 0.65 * fract(roll * 31.7))
    // The mirror is dimmer, and goes out with depth.
    const steep = deep / cell
    const mirror = isBelow ? 0.8 / (1 + steep * steep * 0.06) : 1
    const lit = on * sheet.fog * mirror
    const glow = lit * (body * (1 + 1.6 * near + 2.2 * wave) + 0.02 * isIn) * (line + halo * 0.42)
    // One stream in nine is a soft violet.
    const isOdd = other > 0.89 ? 1 : 0
    violet = violet + glow * isOdd
    green = green + glow * (1 - isOdd)
    white = white + lit * lead * (1 + wave) * (line + halo * 0.3)
  }

  // Ink on paper: green near the water, a bluer green higher up, and the leading glyph nearly
  // black. Behind the chat and the sidebar the ink thins so dark text stays easy to read.
  const lift = clamp(abs(y - horizon) / (size.y * 0.6), 0, 1)
  const across = x / size.x
  const inChat = clamp((across - 0.25) / 0.09, 0, 1) * clamp((0.9 - across) / 0.07, 0, 1)
  const calm = (1 - 0.84 * inChat) * (1 - 0.5 * clamp((0.2 - across) / 0.06, 0, 1))
  const ink = green * 2.1 * calm
  const plum = violet * 2.1 * calm
  const dark = white * 1.5 * calm

  // The air and the water: a pale sky that is whiter toward the light behind the horizon, and
  // paler green water under it with its small waves and the rings.
  const up = (y - horizon) / size.y
  const side = (across - 0.76) * 1.7
  const spread = up > 0 ? side * side + up * up * 5.5 : side * side * (1 + 10 * max(0.3 + up, 0)) + up * up * 2.2
  const dawn = 1 / (1 + spread * 11)
  const edge = 1 / (1 + up * up * 60000)
  const waves = up < 0 ? 0.62 + 0.38 * sin(720 * up / (0.16 - up) + sin(x * 0.012 + time * 0.8) * 1.6 + time * 1.4) : 1
  const rings = up < 0 ? pool.sample(vec2(across, y / size.y)).x * 2 * calm : 0
  const shade = up < 0 ? 0.03 + 0.05 * (1 - waves) : 0
  const line = 0.05 * edge * (1 - dawn)
  let r = 0.93 + 0.055 * dawn - shade * 1.3 - line - 0.16 * rings
  let g = 0.955 + 0.035 * dawn - shade * 0.7 - line * 0.6 - 0.07 * rings
  let b = 0.945 + 0.045 * dawn - shade * 0.9 - line * 0.7 - 0.09 * rings
  r = r * exp(-(2.4 - 0.2 * lift) * ink - 1.0 * plum - 2.8 * dark)
  g = g * exp(-(0.8 + 0.25 * lift) * ink - 1.8 * plum - 1.8 * dark)
  b = b * exp(-(1.6 - 0.6 * lift) * ink - 0.45 * plum - 2.2 * dark)

  // The corners fall away a little.
  const ex = across - 0.5
  const ey = y / size.y - 0.5
  const frame = 1 - 0.1 * (ex * ex + ey * ey)
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [touch, pool, rain] })

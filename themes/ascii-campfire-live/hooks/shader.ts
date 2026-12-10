// ASCII Campfire Live. A camp at night drawn entirely in the characters of a terminal: a fire of
// dots, colons, plus signs and at signs that climbs and breaks apart, logs of equals signs, sparks
// that are single asterisks and ticks, pines built from slashes and carets, a tent, far mountains
// drawn with slashes and underscores, grass of commas and quotes, and stars that are periods and
// plus signs, under a moon of letter Os. The fire lights what stands near it and its light
// wavers. Hold the pointer in the flames to feed them, anywhere else and it is a lantern that
// lights the characters around it, and press to throw a puff of fire up.
// A buffer and a picture. "fire" is the heat of the flames on a small grid, carried from frame to
// frame: every frame each spot takes the heat from just below it, a step to one side or the
// other, and loses a little, which is the old demo-scene way to make fire. The picture cuts the
// window into character cells, works out for each cell which character stands there and in what
// color, and inks that character's shape from a table of 5 by 7 dot letters, drawn by hand in
// ./glyphs/ascii-font.mjs, which writes the table below.
import {
  abs, buffer, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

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

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = fract(x)
  const fy = fract(y)
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ux), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux), uy)
}

// 1 where a glyph has ink at one of its 5 by 7 dots, 0 elsewhere and outside it.
const inkAt = (glyph: number, col: number, row: number) => {
  const part = FONT.at(glyph * 2 + (row > 3.5 ? 1 : 0))
  const r = row > 3.5 ? row - 4 : row
  const bits = r < 0.5 ? part.x : r < 1.5 ? part.y : r < 2.5 ? part.z : part.w
  const place = col < 0.5 ? 16 : col < 1.5 ? 8 : col < 2.5 ? 4 : col < 3.5 ? 2 : 1
  const on = fract(floor(bits / place) * 0.5) > 0.25 ? 1 : 0
  return col > -0.5 && col < 4.5 && row > -0.5 && row < 6.5 ? on : 0
}

// A character cell, in points.
const CELL_W = 10
const CELL_H = 18
// The camp, in window heights: the ground line, and how wide and tall the fire's grid lies.
const GROUND = 0.2
const FIRE_W = 0.34
const FIRE_H = 0.44
const FIRE_COLS = 72
const FIRE_ROWS = 54
// The characters of the flames, coolest to hottest.
const RAMP = table([[G_DOT], [G_COLON], [G_DASH], [G_EQUALS], [G_PLUS], [G_STAR], [G_HASH], [G_PERCENT], [G_AT]])

const pace = () => 1 - 0.8 * still

// The heat of the fire. Each spot takes its heat from the row below, a step to the left or right
// at random, and cools a little; the bottom row is the bed of the fire, hot in the middle.
const fire: Buffer = buffer({ size: [FIRE_COLS, FIRE_ROWS], float: 16, filter: 'linear' }, (p): vec4 => {
  const x = p.cell.x
  const y = p.cell.y
  const tick = floor(time * 30)
  const roll = hash(x + tick * 3.7, y + tick * 1.3)
  const lean = roll < 0.33 ? -1 : roll > 0.66 ? 1 : 0
  const below = fire.at(vec2(x + lean, y - 1)).x
  const beside = fire.at(vec2(x - lean, y - 1)).x
  const under = fire.at(vec2(x, y - 2)).x
  const cool = 0.006 + 0.034 * hash(x + tick, y * 1.7 + tick * 0.3)
  let heat = max(0, (below * 2 + beside + under) / 4 - cool)
  const off = (x - FIRE_COLS / 2) / 21
  const bed = clamp(1 - off * off, 0, 1) * (0.6 + 0.4 * noise(x * 0.4 + time * 2.3, time * 3.1))
  heat = y < 1.5 ? bed : heat
  // A pointer in the flames feeds them; a press is a puff.
  const wide = size.x / size.y
  for (const finger of pointers) {
    const fu = ((finger.at.x / size.y - wide * 0.5) / FIRE_W + 0.5) * FIRE_COLS
    const fv = ((finger.at.y / size.y - GROUND - 0.01) / FIRE_H) * FIRE_ROWS
    const d2 = (x - fu) * (x - fu) + (y - fv) * (y - fv)
    const live = clamp(1 - finger.gone * 3, 0, 1)
    heat += 0.3 * exp(-d2 / 9) * live + finger.down * clamp(1 - finger.age * 3, 0, 1) * exp(-d2 / 70) * 0.5
  }
  return vec4(min(heat, 1.15), 0, 0, 1)
})

// The far ridge, in window heights, at a spot across the window: two rows of sharp peaks added
// together, steep enough that their sides are slashes.
const ridge = (sx: number) => 0.34 + 0.25 * abs(fract(sx * 1.25 + 0.13) - 0.5) * 2 * (0.8 + 0.2 * sin(sx * 2.9 + 1)) + 0.03 * abs(fract(sx * 3.3 + 0.7) - 0.5) * 2

// A row of pines: which part of a tree stands at a spot. 0 none, 1 its left edge, 2 its right
// edge, 3 its tip, 4 its boughs, 5 its trunk. `slot` is how far apart they stand, `tall` scales
// them, `n` tells one row from another, and none grow in the clearing around the fire.
const pine = (sx: number, sy: number, slot: number, tall: number, n: number, cw: number, ch: number, fireX: number) => {
  const at = floor(sx / slot)
  const tx = (at + 0.5 + 0.34 * (hash(at + n * 9.1, 1.1) - 0.5)) * slot
  const high = tall * (0.62 + 0.5 * hash(at + n * 4.3, 2.2))
  const grows = (abs(tx - fireX) > 0.33 ? 1 : 0) * (hash(at + n, 7.3) > 0.18 ? 1 : 0)
  const foot = GROUND - 0.008
  const u = (sy - foot - 0.045) / high
  const dx = sx - tx
  const half = 0.2 * high * (1 - u) * (0.7 + 0.3 * (1 - fract(u * 4.5))) + cw * 0.5
  const inside = u > 0 && u < 1 && abs(dx) < half ? 1 : 0
  const tip = inside * (u > 1 - (ch * 1.2) / high ? 1 : 0)
  const edge = inside * (abs(dx) > half - cw ? 1 : 0)
  const trunk = sy > foot && u <= 0 && abs(dx) < cw * 0.6 ? 1 : 0
  return grows * max(trunk * 5, inside * (tip > 0 ? 3 : edge > 0 ? (dx < 0 ? 1 : 2) : 4))
}

const camp = picture((p): vec4 => {
  const fromTop = size.y - p.point.y
  const col = floor(p.point.x / CELL_W)
  const row = floor(fromTop / CELL_H)
  // The middle of this cell, in window heights from the left and from the bottom.
  const sx = ((col + 0.5) * CELL_W) / size.y
  const sy = (size.y - (row + 0.5) * CELL_H) / size.y
  const cw = CELL_W / size.y
  const ch = CELL_H / size.y
  const wide = size.x / size.y
  const fireX = wide * 0.5
  const now = time * pace()
  const pick = hash(col + 0.5, row + 0.5)

  // How much of the fire's light reaches this cell.
  const fdx = sx - fireX
  const fdy = sy - GROUND - 0.06
  const waver = 0.84 + 0.16 * sin(now * 5.1) * sin(now * 3.3 + 1)
  const light = waver / (1 + (fdx * fdx + fdy * fdy) * 13)

  let glyph = 0
  let r = 0
  let g = 0
  let b = 0

  // Stars, and the moon.
  if (sy > 0.5) {
    const kind = pick > 0.987 ? G_STAR : pick > 0.968 ? G_PLUS : G_DOT
    const twinkle = 0.55 + 0.45 * sin(now * (0.8 + pick * 2.6) + pick * 70)
    glyph = pick > 0.945 ? kind : 0
    r = 0.62 * twinkle
    g = 0.7 * twinkle
    b = 0.95 * twinkle
  }
  const mx = sx - wide * 0.2
  const my = sy - 0.8
  const moon = mx * mx + my * my
  if (moon < 0.0052) {
    glyph = moon < 0.0022 ? G_AT : moon < 0.0038 ? 15 : G_SMALL_O
    r = 0.95
    g = 0.92
    b = 0.72
  }

  // The far mountains: slashes up, backslashes down, underscores along the top.
  const top = ridge(sx)
  if (sy < top) {
    const climb = ridge(sx + cw) - top
    const onEdge = sy > top - ch ? 1 : 0
    const peak = ridge(sx - cw) < top && climb < 0 ? 1 : 0
    const line = peak > 0 ? G_CARET : climb > ch * 0.1 ? G_SLASH : climb < -ch * 0.1 ? G_BACKSLASH : G_UNDER
    glyph = onEdge > 0 ? line : pick > 0.955 ? G_COLON : pick > 0.9 ? G_DOT : 0
    r = 0.2 + 0.2 * onEdge
    g = 0.25 + 0.22 * onEdge
    b = 0.42 + 0.28 * onEdge
  }

  // Two rows of pines, the far one smaller and dimmer.
  const far = pine(sx, sy, 0.105, 0.2, 1, cw, ch, fireX)
  const near = pine(sx + 0.05, sy, 0.19, 0.36, 2, cw, ch, fireX)
  const tree = near > 0 ? near : far
  if (tree > 0) {
    const boughs = pick > 0.55 ? G_HASH : pick > 0.25 ? G_PERCENT : G_STAR
    glyph = tree < 1.5 ? G_SLASH : tree < 2.5 ? G_BACKSLASH : tree < 3.5 ? G_CARET : tree < 4.5 ? boughs : G_BAR
    const depth = near > 0 ? 1 : 0.55
    const wood = tree > 4.5 ? 1 : 0
    r = mix(0.07 + 0.1 * pick, 0.34, wood) * depth + 0.75 * light
    g = mix(0.34 + 0.22 * pick, 0.2, wood) * depth + 0.4 * light
    b = mix(0.16 + 0.08 * pick, 0.1, wood) * depth + 0.1 * light
  }

  // The tent, to the right of the fire: two slopes and a door.
  const tx = sx - fireX - 0.43
  const tv = (sy - GROUND + 0.005) / 0.14
  const slope = 0.12 * (1 - tv)
  if (tv > 0 && tv < 1 && abs(tx) < slope + cw * 0.5) {
    const onSlope = abs(tx) > slope - cw * 0.6 ? 1 : 0
    glyph = onSlope > 0 ? (tx < 0 ? G_SLASH : G_BACKSLASH) : abs(tx) < cw * 0.6 && tv < 0.6 ? G_BAR : pick > 0.82 ? G_DOT : 0
    r = 0.42 + 1.2 * light
    g = 0.33 + 0.75 * light
    b = 0.26 + 0.3 * light
  }

  // The ground: grass of commas, quotes, periods and underscores.
  if (sy < GROUND + 0.012 * noise(sx * 9, 2.2)) {
    glyph = pick > 0.9 ? G_QUOTE : pick > 0.76 ? G_COMMA : pick > 0.56 ? G_DOT : pick > 0.46 ? G_UNDER : 0
    r = 0.1 + 1.25 * light
    g = 0.2 + 0.72 * light
    b = 0.1 + 0.2 * light
  }
  // The logs.
  if (abs(fdx) < 0.078 && sy > GROUND - 0.012 && sy < GROUND + 0.026) {
    glyph = pick > 0.5 ? G_EQUALS : G_HASH
    r = 0.42 + 0.4 * waver
    g = 0.2 + 0.16 * waver
    b = 0.08
  }

  // The fire: the hotter the spot, the heavier the character, from dark red up to white.
  const fu = fdx / FIRE_W + 0.5
  const fv = (sy - GROUND - 0.01) / FIRE_H
  const inFire = fu > 0 && fu < 1 && fv > 0 && fv < 1 ? 1 : 0
  const heat = fire.sample(vec2(clamp(fu, 0, 1), clamp(fv, 0, 1))).x * inFire
  if (heat > 0.09) {
    glyph = RAMP.at(floor(clamp(heat, 0, 0.999) * 9))
    r = min(1, 0.35 + heat * 2)
    g = min(1, heat * heat * 1.7)
    b = min(1, heat * heat * heat * heat * 1.1)
  }
  // Smoke, thin and gray, where the flames give out.
  const smoke = noise(sx * 11 + now * 0.25, sy * 8 - now * 0.5)
  if (heat <= 0.09 && sy > GROUND + 0.3 && sy < 0.92 && abs(fdx - 0.07 * (sy - 0.5)) < 0.03 + 0.11 * (sy - GROUND - 0.3) && smoke > 0.6 && pick > 0.55) {
    glyph = G_TILDE
    r = 0.3
    g = 0.3
    b = 0.34
  }
  // Sparks: each one a single character that rises, sways, and burns down from * to ' to .
  for (let i = 0; i < 8; i++) {
    const life = fract(now * (0.19 + 0.02 * i) + i * 0.37)
    const px = fireX + 0.045 * sin(i * 4.7 + 1) + 0.06 * sin(now * 1.3 + i * 2.1) * life
    const py = GROUND + 0.13 + life * 0.5
    if (abs(sx - px) < cw * 0.5 && abs(sy - py) < ch * 0.5) {
      glyph = life < 0.4 ? G_STAR : life < 0.75 ? G_TICK : G_DOT
      r = 1
      g = 0.75 - 0.45 * life
      b = 0.25 - 0.2 * life
    }
  }

  // A pointer away from the fire is a lantern.
  let lamp = 0
  for (const finger of pointers) {
    const dx = p.point.x - finger.at.x
    const dy = p.point.y - finger.at.y
    lamp = max(lamp, exp(-(dx * dx + dy * dy) / 9000) * clamp(1 - finger.gone * 3, 0, 1))
  }

  // Ink the cell's character: 5 dots and a gap across, 7 dots and two gaps down.
  const ink = inkAt(glyph, floor(fract(p.point.x / CELL_W) * 6), floor(fract(fromTop / CELL_H) * 9) - 1)
  const lift = 1 + 0.9 * lamp
  // The flames glow behind their characters, which keeps the fire one steady shape of light
  // while the characters in it change.
  const ember = heat > 0.09 ? 0.36 : 0
  const air = 0.05 * light
  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.05 - 0.5 * (ax * ax + ay * ay), 0, 1)
  return vec4(
    (0.012 + air + r * (ember + (1 - ember) * ink) * lift) * edge,
    (0.012 + air * 0.55 + g * (ember + (1 - ember) * ink) * lift) * edge,
    (0.02 + air * 0.2 + b * (ember + (1 - ember) * ink) * lift) * edge,
    1,
  )
})

export default shader({ fps: 30, passes: [fire, camp] })

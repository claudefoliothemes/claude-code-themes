// Lofi Rain Live. A rainy night seen through a window: the city beyond is out of focus, every
// lamp a soft disc of amber, red, teal or pink, with traffic drifting along the street. Beads of
// water sit on the glass and larger drops run down it in fits and starts, each one a small lens
// that turns the lights behind it upside down, leaving a clear trail in the mist. Every pointer
// wipes the mist from the glass around it, and a press sends a ripple out across the pane.
// One pass, plain numbers. The drops are worked out first, as how far each bends the view; the
// city is then drawn once, at the place the glass makes this pixel look.
import { abs, clamp, exp, floor, fract, max, picture, pointers, shader, sin, size, sqrt, table, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The colours of the lamps: amber, red, teal, pink, cool white, yellow.
const LAMPS = table([
  [1, 0.6, 0.24, 0],
  [1, 0.24, 0.2, 0],
  [0.24, 0.85, 0.8, 0],
  [0.95, 0.32, 0.7, 0],
  [0.8, 0.88, 1, 0],
  [1, 0.84, 0.4, 0],
])

const rain = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const h = size.y

  // What the pointers do here: wipe the mist, and a press's ripple.
  let wiped = 0
  let ripple = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d2 = dx * dx + dy * dy
    wiped = max(wiped, here * 0.85 * exp(-d2 / 14000))
    const d = sqrt(d2)
    ripple = ripple + finger.down * exp(-finger.age * 1.3) * clamp(1 - abs(d - finger.age * 420) / 40, 0, 1) * sin(d * 0.3 - finger.age * 14)
  }

  // The water on the glass. offX and offY are how far it bends the view at this pixel, wet is
  // how clear of mist the glass is here, glint is light caught on a drop's shoulder and rim is
  // the dark edge of a drop.
  let offX = ripple * 14
  let offY = ripple * 14
  let wet = 0
  let glint = 0
  let rim = 0

  // Beads that sit still: one to a small cell, most cells empty.
  const bc = floor(x / 23)
  const br = floor(y / 23)
  const bp = hash(bc + 3, br + 7)
  const bead = 1.6 + 3.6 * fract(bp * 91.1)
  const bdx = x - (bc + 0.25 + 0.5 * fract(bp * 13.7)) * 23
  const bdy = y - (br + 0.25 + 0.5 * fract(bp * 47.3)) * 23
  const inBead = bp > 0.62 ? clamp((1 - (bdx * bdx + bdy * bdy) / (bead * bead)) * 2.5, 0, 1) : 0
  offX = offX - inBead * bdx * 5
  offY = offY - inBead * bdy * 5
  wet = max(wet, inBead)
  glint = glint + 0.55 * inBead * clamp(1 - ((bdx + bead * 0.3) * (bdx + bead * 0.3) + (bdy - bead * 0.35) * (bdy - bead * 0.35)) / (bead * bead * 0.2), 0, 1)
  rim = max(rim, inBead * (1 - inBead) * 2)

  // Drops that run: one to a column, sliding down in fits and starts along a path that wanders,
  // with a trail above it that narrows and dries.
  const running = (slot: number, seed: number, girth: number) => {
    const c = floor(x / slot)
    const pick = hash(c, seed)
    const r = girth * (0.7 + 0.5 * fract(pick * 91.1))
    const cx = (c + 0.3 + 0.4 * fract(pick * 13.7)) * slot + 4 * sin(y * 0.021 + pick * 30)
    const turn = fract(time / (5 + 8 * fract(pick * 47.3)) + pick)
    const fall = turn + 0.05 * sin(turn * 18.85)
    const dx = x - cx
    const dy = y - (h * 1.15 - fall * h * 1.35)
    // A drop is rounder below and drawn out above.
    const stretch = dy > 0 ? 2.6 : 1.3
    const inDrop = clamp((1 - (dx * dx) / (r * r) - (dy * dy) / (r * r * stretch)) * 3, 0, 1)
    const trail = dy > 0 ? clamp(1 - abs(dx) / (r * 0.42), 0, 1) * clamp(1 - dy / (h * 0.42), 0, 1) : 0
    offX = offX - inDrop * dx * 2.4 - trail * dx * 1.2
    offY = offY - inDrop * dy * 1.6
    wet = max(wet, max(inDrop, trail * 0.8))
    glint = glint + inDrop * clamp(1 - ((dx + r * 0.3) * (dx + r * 0.3) + (dy - r * 0.5) * (dy - r * 0.5)) / (r * r * 0.1), 0, 1)
    rim = max(rim, inDrop * (1 - inDrop) * 2)
  }
  running(70, 17, 12)
  running(41, 41, 7)

  // The city, at the place the glass makes this pixel look: night blue, a warm haze along the
  // street, and lamps as soft discs, each with a brighter edge the way a lens draws them.
  const bx = x + offX
  const by = y + offY
  const height = by / h
  const street = exp(-(height - 0.22) * (height - 0.22) / 0.03)
  let red = 0.02 + 0.09 * street
  let green = 0.024 + 0.045 * street
  let blue = 0.06 + 0.05 * street - 0.02 * height
  const lamps = (cell: number, seed: number, least: number, more: number, gain: number, moving: number) => {
    const row = floor(by / cell)
    // The lowest rows are the street: their lamps drift, one row each way.
    const drift = (row + 0.5) * cell < h * 0.3 ? moving * time * (fract(row * 0.5) > 0.25 ? 1 : -1) : 0
    const col = floor((bx + drift) / cell)
    const pick = hash(col + seed, row + 3)
    const r = least + more * fract(pick * 91.1)
    const dx = bx + drift - (col + 0.5 + 0.3 * (fract(pick * 13.7) - 0.5)) * cell
    const dy = by - (row + 0.5 + 0.3 * (fract(pick * 47.3) - 0.5)) * cell
    const d = sqrt(dx * dx + dy * dy)
    // Fewer lamps higher up, judged by the row, so no disc is cut where the odds change.
    const there = pick > 0.5 + 0.45 * clamp(((row + 0.5) * cell) / h - 0.45, 0, 1) ? 1 : 0
    const halo = clamp(1 - d / (r * 2.2), 0, 1)
    const disc = there * (clamp((r - d) / 9, 0, 1) * (0.62 + 0.38 * clamp((d - r * 0.5) / (r * 0.5), 0, 1)) + 0.4 * halo * halo)
    const tone = LAMPS.at(floor(fract(pick * 7.7) * 6))
    const lit = disc * gain * (0.72 + 0.28 * sin(time * (0.3 + pick) + pick * 50))
    red = red + lit * tone.x
    green = green + lit * tone.y
    blue = blue + lit * tone.z
  }
  lamps(170, 5, 34, 16, 0.6, 16)
  lamps(96, 23, 14, 12, 0.72, 26)

  // The mist on the glass: a grey veil that dulls the lamps, gone where water has run or a
  // pointer has wiped. Then the light and shade of the drops themselves.
  const mist = (1 - wet) * (1 - wiped)
  const here = y / h
  const veil = mist * (0.05 + 0.2 * exp(-(here - 0.22) * (here - 0.22) / 0.05))
  const inWater = wet * 0.05
  red = red * (1 - mist * 0.3) + veil * 1.1 + glint * 0.75 - rim * 0.04 + inWater
  green = green * (1 - mist * 0.3) + veil * 0.8 + glint * 0.78 - rim * 0.04 + inWater
  blue = blue * (1 - mist * 0.3) + veil * 0.95 + glint * 0.82 - rim * 0.03 + inWater * 1.4
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [rain] })

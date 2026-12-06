// CRT TV Live. A living room at night with the television on: a charcoal set with a thick bezel
// and a rounded glass screen on a wooden stand, a tape deck under it showing the time in green,
// a pair of aerials on top, a table lamp glowing at one side, a plant at the other, and wood
// panelling behind, lit warm by the lamp and cold by the screen. The set plays three channels in
// turn, colour bars, hills rolling past a low sun, and stars round a ringed planet, with a burst
// of static and a roll of the picture at every change. Every pointer is a magnet held to the
// glass: it drags the picture round itself and stains the colours. A press knocks the set into
// static for a moment.
// One pass, plain numbers. Shapes are boxes with rounded corners, measured as a distance so their
// edges are smooth and they can cast soft shadows.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const tv = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y

  // How far this pixel is outside a box with rounded corners (below 0 inside). The middle and
  // half-width are fractions of the window's width, the heights of its height; the corner is in
  // points.
  const far = (cx: number, cy: number, hx: number, hy: number, r: number) => {
    const qx = abs(x - w * cx) - w * hx + r
    const qy = abs(y - h * cy) - h * hy + r
    return sqrt(max(qx, 0) * max(qx, 0) + max(qy, 0) * max(qy, 0)) + min(max(qx, qy), 0) - r
  }
  let red = 0
  let green = 0
  let blue = 0
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  // Fill a shape given its distance, and lay a soft shadow round one.
  const fill = (d: number, r: number, g: number, b: number) => paint(r, g, b, clamp(0.5 - d, 0, 1))
  const shade = (d: number, soft: number, dark: number) => paint(0.02, 0.015, 0.02, dark * clamp(1 - d / soft, 0, 1))

  // What is on: a new channel every fourteen seconds, with static and a roll as it comes in.
  // The screen's light on the room follows the channel and flickers a little.
  const slot = time / 14
  const channel = floor(fract((floor(slot) + 2) / 3 + 0.01) * 3)
  const into = fract(slot) * 14
  const flick = 0.9 + 0.1 * sin(time * 9) * sin(time * 5.3)
  const castR = (channel < 0.5 ? 0.5 : channel < 1.5 ? 0.6 : 0.2) * flick
  const castG = (channel < 0.5 ? 0.52 : channel < 1.5 ? 0.36 : 0.26) * flick
  const castB = (channel < 0.5 ? 0.55 : channel < 1.5 ? 0.4 : 0.5) * flick

  // The wall: wood panelling in planks with a slow grain, lit warm by the lamp at the left and
  // by the screen in the middle, darker toward the corners.
  const plank = floor(x / (w * 0.052))
  const groove = fract(x / (w * 0.052)) < 0.03 ? 0.6 : 1
  const grain = 0.9 + 0.1 * sin(y * 0.045 + 5 * sin(x * 0.012 + plank * 2.3) + plank)
  const lampX = x - w * 0.195
  const lampY = y - h * 0.5
  const lampLight = exp(-(lampX * lampX + lampY * lampY) / (h * h * 0.12))
  const scrX = x - w * 0.5
  const scrY = y - h * 0.6
  const screenLight = exp(-(scrX * scrX * 0.5 + scrY * scrY) / (h * h * 0.16))
  const wood = groove * grain * (0.5 + 0.2 * fract(plank * 0.618))
  red = wood * (0.2 + 0.62 * lampLight) + 0.16 * castR * screenLight
  green = wood * (0.13 + 0.36 * lampLight) + 0.16 * castG * screenLight
  blue = wood * (0.11 + 0.12 * lampLight) + 0.16 * castB * screenLight

  // A framed print on the wall at the right: a pale sky over dark hills.
  if (x > w * 0.82 && y > h * 0.58 && y < h * 0.88) {
    const frame = far(0.905, 0.73, 0.062, 0.12, 3)
    shade(frame, 14, 0.4)
    fill(frame, 0.3, 0.2, 0.12)
    const inner = far(0.905, 0.73, 0.052, 0.103, 1)
    const v = (y - h * 0.63) / (h * 0.2)
    const hills = v < 0.38 + 0.1 * sin(x * 0.05) ? 1 : 0
    fill(inner, mix(0.78, 0.2, hills) * (0.6 + 0.5 * lampLight + 0.2), mix(0.62, 0.26, hills) * (0.6 + 0.3 * lampLight + 0.2), mix(0.5, 0.3, hills) * 0.75)
  }

  // The carpet, with a skirting board above it, lit by the lamp and the screen.
  if (y < h * 0.175) {
    const tuft = 0.85 + 0.3 * hash(floor(x / 3), floor(y / 3))
    const spill = exp(-(scrX * scrX) / (w * w * 0.07)) * (y / (h * 0.175))
    paint((0.1 + 0.16 * lampLight + 0.2 * castR * spill) * tuft, (0.085 + 0.09 * lampLight + 0.2 * castG * spill) * tuft, (0.11 + 0.04 * lampLight + 0.2 * castB * spill) * tuft, 1)
    paint(0.17 + 0.2 * lampLight, 0.1 + 0.1 * lampLight, 0.07, y > h * 0.155 ? 1 : 0)
  }

  // The lamp on its side table: a wooden table, a round ceramic base, and a shade that glows.
  if (x > w * 0.13 && x < w * 0.27 && y > h * 0.1 && y < h * 0.6) {
    shade(far(0.195, 0.135, 0.055, 0.02, 8), 16, 0.5)
    fill(far(0.195, 0.31, 0.052, 0.014, 3), 0.42, 0.26, 0.15)
    fill(far(0.157, 0.22, 0.007, 0.08, 1), 0.3, 0.18, 0.1)
    fill(far(0.233, 0.22, 0.007, 0.08, 1), 0.3, 0.18, 0.1)
    fill(far(0.195, 0.24, 0.045, 0.008, 2), 0.3, 0.18, 0.1)
    const bx = (x - w * 0.195) / (h * 0.034)
    const by = (y - h * 0.375) / (h * 0.05)
    const pot = clamp((1 - bx * bx - by * by) * 12 + 0.5, 0, 1)
    paint(0.25 + 0.3 * clamp(0.5 - bx, 0, 1), 0.42 + 0.2 * clamp(0.5 - bx, 0, 1), 0.44, pot)
    fill(far(0.195, 0.432, 0.004, 0.012, 1), 0.5, 0.42, 0.2)
    const up = (y - h * 0.44) / (h * 0.1)
    const lampShade = up > 0 && up < 1 ? clamp(h * (0.062 - 0.02 * up) - abs(x - w * 0.195) + 0.5, 0, 1) : 0
    const glow = 0.82 + 0.18 * (1 - abs(x - w * 0.195) / (h * 0.06)) - 0.15 * up
    paint(1 * glow, 0.82 * glow, 0.52 * glow, lampShade)
  }

  // A plant at the right: a clay pot on the carpet and long leaves fanning up.
  if (x > w * 0.83 && y > h * 0.1 && y < h * 0.56) {
    shade(far(0.905, 0.125, 0.04, 0.016, 8), 14, 0.45)
    const up = (y - h * 0.13) / (h * 0.11)
    paint(0.55 + 0.2 * lampLight, 0.3, 0.22, up > 0 && up < 1 && abs(x - w * 0.905) < h * (0.034 + 0.012 * up) ? 1 : 0)
    const lift = (y - h * 0.24) / (h * 0.3)
    if (lift > 0 && lift < 1) {
      const lean = (x - w * 0.905) / (h * 0.16)
      // Five leaves, each a curve that bends away from the middle as it rises.
      const leaf = (bend: number, long: number) => {
        const mid = bend * lift * (0.5 + lift)
        const wide = 0.07 * sin(clamp(lift / long, 0, 1) * 3.1416)
        return lift < long ? clamp((wide - abs(lean - mid)) * h * 0.16 + 0.5, 0, 1) : 0
      }
      const leaves = max(max(leaf(-0.62, 0.8), leaf(-0.28, 1)), max(max(leaf(0.05, 0.9), leaf(0.36, 1)), leaf(0.66, 0.75)))
      const vein = 0.75 + 0.25 * sin(lean * 60 + lift * 9)
      paint(0.1 * vein + 0.1 * castR * 0.5, 0.36 * vein, 0.2 * vein, leaves)
    }
  }

  // The stand: a low wooden cabinet with a tape deck in one bay and tapes in the other.
  shade(far(0.5, 0.135, 0.275, 0.02, 10), 22, 0.55)
  if (x > w * 0.22 && x < w * 0.78 && y > h * 0.12 && y < h * 0.33) {
    const body = far(0.5, 0.225, 0.262, 0.085, 5)
    const tone = 0.85 + 0.15 * sin(y * 0.6 + 3 * sin(x * 0.02))
    fill(body, 0.4 * tone, 0.24 * tone, 0.13 * tone)
    fill(far(0.5, 0.215, 0.246, 0.058, 3), 0.1, 0.06, 0.04)
    fill(far(0.5, 0.215, 0.004, 0.058, 0), 0.34, 0.2, 0.11)
    // The deck: a dark box, a tape slot, and the time in green bars, its colon blinking.
    fill(far(0.365, 0.2, 0.115, 0.032, 3), 0.09, 0.09, 0.1)
    fill(far(0.325, 0.207, 0.06, 0.007, 1), 0.02, 0.02, 0.03)
    // It reads twelve o'clock and blinks, as a deck does when nobody has set it.
    const digit = (x - w * 0.415) / (w * 0.012)
    const row = (y - h * 0.188) / (h * 0.03)
    if (digit > 0 && digit < 4.6 && row > 0 && row < 1 && fract(time * 0.5) < 0.6) {
      const isColon = digit > 2 && digit < 2.6 ? 1 : 0
      const place = digit < 2 ? floor(digit) : floor(digit - 0.6)
      const u = digit < 2 ? fract(digit) : fract(digit - 0.6)
      const inside = u > 0.15 && u < 0.8 ? 1 : 0
      const top = row > 0.86 ? 1 : 0
      const middle = abs(row - 0.5) < 0.07 ? 1 : 0
      const bottom = row < 0.14 ? 1 : 0
      const leftSide = u < 0.32 ? 1 : 0
      const rightSide = u > 0.63 ? 1 : 0
      const upper = row > 0.5 ? 1 : 0
      // One, two, nought, nought.
      const one = rightSide
      const two = max(max(top, middle), max(bottom, max(rightSide * upper, leftSide * (1 - upper))))
      const nought = max(max(top, bottom), max(leftSide, rightSide))
      const bars = place < 0.5 ? one : place < 1.5 ? two : nought
      const dots = abs(digit - 2.3) < 0.1 && (abs(row - 0.3) < 0.08 || abs(row - 0.7) < 0.08) ? 1 : 0
      paint(0.2, 1, 0.5, 0.9 * (isColon > 0.5 ? dots : bars * inside))
    }
    // Tapes on their sides, each with a label.
    const tape = (x - w * 0.53) / (w * 0.023)
    const tapeRow = (y - h * 0.16) / (h * 0.09)
    if (tape > 0 && tape < 9 && tapeRow > 0 && tapeRow < 1) {
      const which = floor(tape)
      const tall = 0.72 + 0.26 * fract(which * 0.618)
      const spine = fract(tape) > 0.08 && fract(tape) < 0.92 && tapeRow < tall ? 1 : 0
      const label = spine * (tapeRow > tall * 0.3 && tapeRow < tall * 0.8 && fract(tape) > 0.25 && fract(tape) < 0.75 ? 1 : 0)
      const hue = fract(which * 0.381)
      paint(mix(0.08, hue < 0.33 ? 0.9 : hue < 0.66 ? 0.95 : 0.4, label), mix(0.08, hue < 0.33 ? 0.85 : hue < 0.66 ? 0.5 : 0.75, label), mix(0.1, hue < 0.33 ? 0.7 : hue < 0.66 ? 0.3 : 0.85, label), spine)
    }
  }

  // The aerials: two thin rods rising from a small dome on top of the set.
  if (y > h * 0.88 && abs(x - w * 0.5) < w * 0.1) {
    const rise = (y - h * 0.885) / (h * 0.1)
    const rod = rise > 0 && rise < 1 ? clamp(1.8 - abs(abs(x - w * 0.5) - w * 0.075 * rise), 0, 1) : 0
    paint(0.6, 0.6, 0.64, rod)
    fill(far(0.5, 0.888, 0.012, 0.008, 5), 0.16, 0.16, 0.18)
  }

  // The set: a charcoal box, lighter on top, with a control strip under the screen: speaker
  // slots, a row of buttons, and a red light.
  const cabinet = far(0.5, 0.6, 0.245, 0.285, 14)
  shade(far(0.5, 0.585, 0.255, 0.29, 14), 26, 0.5)
  if (cabinet < 2) {
    const sheen = 0.75 + 0.5 * clamp((y - h * 0.3) / (h * 0.58), 0, 1)
    fill(cabinet, 0.15 * sheen, 0.15 * sheen, 0.17 * sheen)
    if (y < h * 0.385) {
      fill(far(0.5, 0.385, 0.232, 0.002, 0), 0.05, 0.05, 0.06)
      const slots = x > w * 0.285 && x < w * 0.42 && y > h * 0.332 && y < h * 0.37 && fract(x / 6) < 0.45 ? 1 : 0
      paint(0.04, 0.04, 0.05, slots)
      const button = (x - w * 0.5) / (w * 0.022)
      const press = button > 0 && button < 6 && fract(button) > 0.2 && fract(button) < 0.8 && abs(y - h * 0.35) < h * 0.009 ? 1 : 0
      paint(0.3, 0.3, 0.33, press)
      const ledX = x - w * 0.69
      const ledY = y - h * 0.35
      paint(1, 0.2, 0.15, clamp(3.5 - sqrt(ledX * ledX + ledY * ledY), 0, 1))
    }
  }

  // The screen: black glass with very round corners, the picture a little inside it.
  const glass = far(0.5, 0.63, 0.222, 0.225, 30)
  fill(glass, 0.015, 0.015, 0.02)
  const tube = far(0.5, 0.63, 0.211, 0.212, 34)
  if (tube < 1) {
    // Where this pixel is on the picture, from -1 to 1 each way; the glass bulges.
    const gx = (x - w * 0.5) / (w * 0.211)
    const gy = (y - h * 0.63) / (h * 0.212)
    const out = gx * gx + gy * gy
    let ux = gx * (1 + 0.05 * out)
    let uy = gy * (1 + 0.07 * out)
    // Magnets: each pointer swirls the picture round itself and stains it; a press is a knock.
    let stain = 0
    let knock = 0
    for (const finger of pointers) {
      const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
      const dx = ux - (finger.at.x - w * 0.5) / (w * 0.211)
      const dy = uy - (finger.at.y - h * 0.63) / (h * 0.212)
      const pull = here * (0.6 + 0.4 * finger.down) * exp(-(dx * dx + dy * dy) / 0.12)
      ux = ux - dy * pull * 0.5 + dx * pull * 0.2
      uy = uy + dx * pull * 0.5 + dy * pull * 0.2
      stain = max(stain, pull)
      knock = max(knock, finger.down * clamp(1 - finger.age / 0.7, 0, 1))
    }
    const snow = max(clamp(1 - into / 0.6, 0, 1), knock)
    const roll = clamp(1 - into / 1.2, 0, 1)
    const line = floor(y / 3)
    const px = ux * 0.5 + 0.5 + (hash(line, floor(time * 30)) - 0.5) * (0.003 + 0.04 * snow)
    const py = fract(clamp(uy * 0.5 + 0.5, 0.002, 0.998) + roll * roll * 0.6 + knock * 0.3)
    let pr = 0
    let pg = 0
    let pb = 0
    if (channel < 0.5) {
      // Colour bars: seven tall bars, a strip of their opposites, and a row of blocks.
      const bar = floor(clamp(px, 0, 0.999) * 7)
      const even = fract(bar * 0.5) < 0.25 ? 1 : 0
      if (py > 0.33) {
        pr = fract(floor(bar / 2) * 0.5) < 0.25 ? 0.78 : 0
        pg = bar < 3.5 ? 0.78 : 0
        pb = even * 0.78
      }
      if (py > 0.25 && py <= 0.33) {
        const pair = floor(bar / 2)
        pr = even * (pair > 0.5 && pair < 1.5 ? 0.78 : pair > 2.5 ? 0.78 : 0)
        pg = even * (pair > 1.5 ? 0.78 : 0)
        pb = even * 0.78
      }
      if (py <= 0.25) {
        const block = floor(clamp(px, 0, 0.999) * 6)
        pr = block < 0.5 ? 0 : block < 1.5 ? 1 : block < 2.5 ? 0.2 : 0.04
        pg = block < 0.5 ? 0.13 : block < 1.5 ? 1 : block < 2.5 ? 0 : 0.04
        pb = block < 0.5 ? 0.3 : block < 1.5 ? 1 : block < 2.5 ? 0.42 : 0.04
      }
    }
    if (channel > 0.5 && channel < 1.5) {
      // Evening: a low sun, and three ranges of hills sliding past at different speeds.
      const sdx = (px - 0.68) * 1.5
      const sdy = py - 0.56
      const sun = sdx * sdx + sdy * sdy < 0.016 ? 1 : 0
      pr = mix(mix(0.98, 0.3, clamp(py * 1.3 - 0.2, 0, 1)), 1, sun)
      pg = mix(mix(0.6, 0.12, clamp(py * 1.3 - 0.2, 0, 1)), 0.9, sun)
      pb = mix(mix(0.3, 0.4, clamp(py * 1.3 - 0.2, 0, 1)), 0.6, sun)
      const range1 = py < 0.5 + 0.07 * sin((px + time * 0.01) * 9) + 0.03 * sin((px + time * 0.01) * 23) ? 1 : 0
      const range2 = py < 0.38 + 0.08 * sin((px + time * 0.025) * 7 + 2) + 0.03 * sin((px + time * 0.025) * 19) ? 1 : 0
      const range3 = py < 0.22 + 0.07 * sin((px + time * 0.06) * 6 + 4) + 0.02 * sin((px + time * 0.06) * 27) ? 1 : 0
      pr = mix(mix(mix(pr, 0.5, range1), 0.28, range2), 0.1, range3)
      pg = mix(mix(mix(pg, 0.2, range1), 0.1, range2), 0.05, range3)
      pb = mix(mix(mix(pb, 0.42, range1), 0.3, range2), 0.14, range3)
    }
    if (channel > 1.5) {
      // Stars drifting past in two depths, round a banded planet with a ring.
      const sky = (depth: number, cell: number, speed: number) => {
        const sxp = (px + time * speed) * w * 0.46
        const syp = py * h * 0.42
        const col = floor(sxp / cell)
        const rowAt = floor(syp / cell)
        const pick = hash(col + depth, rowAt)
        const dx = sxp - (col + 0.2 + 0.6 * fract(pick * 13.7)) * cell
        const dy = syp - (rowAt + 0.2 + 0.6 * fract(pick * 47.3)) * cell
        return pick > 0.45 ? clamp(1.4 + 2 * fract(pick * 91.1) - (dx * dx + dy * dy) * 0.5, 0, 1) : 0
      }
      const star = 0.55 * sky(3, 22, 0.008) + sky(40, 44, 0.03)
      const qx = (px - 0.68) * 1.5
      const qy = py - 0.58
      const globe = qx * qx + qy * qy < 0.03 ? 1 : 0
      const band = 0.5 + 0.5 * sin(qy * 55 + qx * 9)
      const sunlit = clamp(0.75 - (qx - qy) * 2.8, 0.12, 1)
      const tilt = qy + qx * 0.32
      const hoop = abs(tilt) < 0.01 && abs(qx) < 0.34 && (globe < 0.5 || tilt < 0) ? 1 : 0
      pr = mix(0.01 + star * 0.9, mix(0.55, 0.95, band) * sunlit, globe) + hoop * 0.8
      pg = mix(0.015 + star * 0.92, mix(0.32, 0.66, band) * sunlit, globe) + hoop * 0.7
      pb = mix(0.08 + star, mix(0.46, 0.5, band) * sunlit, globe) + hoop * 0.55
    }
    // Snow: always a trace, a blizzard in static. Then a magnet's stain, which swaps the colours.
    const flake = hash(floor(x / 2.5) + floor(time * 60) * 13, floor(y / 2.5) + floor(time * 60) * 7)
    pr = mix(pr, flake, snow * 0.92) + (flake - 0.5) * 0.05
    pg = mix(pg, flake, snow * 0.92) + (flake - 0.5) * 0.05
    pb = mix(pb, flake, snow * 0.92) + (flake - 0.5) * 0.05
    const dye = clamp(stain * 1.4, 0, 1)
    const sr = mix(pr, pg, dye) + dye * 0.18 * sin(stain * 22)
    const sg = mix(pg, pb, dye) + dye * 0.18 * sin(stain * 22 + 2.1)
    const sb = mix(pb, pr, dye) + dye * 0.18 * sin(stain * 22 + 4.2)
    // The tube: scanlines, the grille's three stripes, a hum bar creeping upward, darker
    // corners, and the lamp's reflection lying across the glass at the upper left.
    const scan = 0.82 + 0.18 * sin(y * 2.094)
    const stripe = fract(x / 3)
    const hum = 1 + 0.07 * clamp(1 - abs(fract(gy * 0.5 - time * 0.07) - 0.5) * 6, 0, 1)
    const level = scan * hum * (1.05 - 0.3 * out)
    const glare = 0.07 * clamp(1 - abs(gx + gy * 0.6 + 0.75) * 3, 0, 1) * clamp(gy + 0.9, 0, 1)
    const edge = clamp(0.5 - tube, 0, 1)
    paint(sr * level * (stripe < 0.333 ? 1.18 : 0.9) + glare, sg * level * (stripe > 0.333 && stripe < 0.667 ? 1.18 : 0.9) + glare, sb * level * (stripe > 0.667 ? 1.18 : 0.9) + glare, edge)
  }
  // The screen's light on the bezel round it.
  const halo = glass > 0 ? 0.35 * exp(-glass / 16) : 0
  red = red + halo * castR
  green = green + halo * castG
  blue = blue + halo * castB

  // The corners of the room fall away into the dark.
  const cornerX = x / w - 0.5
  const cornerY = y / h - 0.5
  const dim = 1 - 0.75 * (cornerX * cornerX + cornerY * cornerY)
  return vec4(clamp(red * dim, 0, 1), clamp(green * dim, 0, 1), clamp(blue * dim, 0, 1), 1)
})

export default shader({ fps: 30, passes: [tv] })

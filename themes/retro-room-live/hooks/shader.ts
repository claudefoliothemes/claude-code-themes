// Retro Room Live. A nineties bedroom at night, the way they really were: every bit of wall
// papered with posters, a string of fairy lights sagging along the top, a television glowing on
// a wooden dresser with a platform game running, a console and its controller on the carpet, a
// bed under a plaid cover, a window with half-drawn blinds, and a desk in the corner with a beige
// computer, a lava lamp and a lamp that throws warm light over everything near it. The little
// figure in the game runs to wherever the pointer is and jumps on a press, and the television's
// light flickers across the room.
// One pass, plain numbers. Shapes are boxes with rounded corners, measured as a distance so their
// edges are smooth and they can cast soft shadows; everything takes its colour from the lamp, the
// television and the fairy lights.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const room = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y

  // Where the pointer is, for the figure in the game to run to, and whether it has just pressed.
  let seen = 0
  let ptrX = w * 0.5
  let jump = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1.5, 0, 1))
    seen = max(seen, here)
    ptrX = mix(ptrX, finger.at.x, here)
    jump = max(jump, finger.down * clamp(1 - finger.age / 0.6, 0, 1))
  }

  // How far this pixel is outside a box with rounded corners (below 0 inside). The middle and
  // half-width are fractions of the window's width, the heights of its height; the corner is in
  // points.
  const far = (cx: number, cy: number, hx: number, hy: number, r: number) => {
    const qx = abs(x - w * cx) - w * hx + r
    const qy = abs(y - h * cy) - h * hy + r
    return sqrt(max(qx, 0) * max(qx, 0) + max(qy, 0) * max(qy, 0)) + min(max(qx, qy), 0) - r
  }

  // The light in the room at this pixel: a warm lamp on the desk at the right, the cold flicker
  // of the television at the left, and the fairy lights along the top.
  const flick = 0.88 + 0.12 * sin(time * 9) * sin(time * 5.3)
  const lampX = x - w * 0.9
  const lampY = y - h * 0.5
  const lamp = exp(-(lampX * lampX * 0.6 + lampY * lampY) / (h * h * 0.22))
  const tvX = x - w * 0.25
  const tvY = y - h * 0.52
  const tele = flick * exp(-(tvX * tvX + tvY * tvY) / (h * h * 0.16))
  const fairy = clamp((y / h - 0.45) * 1.1, 0, 0.5)
  const lightR = 0.3 + 0.9 * lamp + 0.2 * tele + 0.34 * fairy
  const lightG = 0.26 + 0.58 * lamp + 0.36 * tele + 0.24 * fairy
  const lightB = 0.38 + 0.26 * lamp + 0.52 * tele + 0.12 * fairy

  let red = 0
  let green = 0
  let blue = 0
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  // A thing that glows by itself, a thing lit by the room, and a soft shadow.
  const glow = (d: number, r: number, g: number, b: number) => paint(r, g, b, clamp(0.5 - d, 0, 1))
  const coat = (d: number, r: number, g: number, b: number) => paint(r * lightR, g * lightG, b * lightB, clamp(0.5 - d, 0, 1))
  const shade = (d: number, soft: number, dark: number) => paint(0.02, 0.015, 0.03, dark * clamp(1 - d / soft, 0, 1))

  // The wall: striped paper under all the posters.
  const paper = fract(x / 34) < 0.5 ? 1 : 0.9
  red = 0.5 * paper * lightR
  green = 0.4 * paper * lightG
  blue = 0.42 * paper * lightB

  // Posters, edge to edge: one to a cell, each a size, colour and design of its own. Bands with
  // a sun, rays from a corner, zigzags, a field of dots, or a few bold shapes.
  if (y > h * 0.4 && y < h * 0.93 && x > w * 0.14) {
    const cellW = w * 0.108
    const cellH = h * 0.265
    const col = floor(x / cellW)
    const row = floor((y - h * 0.4) / cellH)
    const pick = hash(col + 7, row + 3)
    const a = fract(pick * 13.7)
    const b = fract(pick * 47.3)
    const c = fract(pick * 91.1)
    const u = (fract(x / cellW) - 0.5) / (0.4 + 0.08 * a) + 0.1 * (b - 0.5)
    const v = (fract((y - h * 0.4) / cellH) - 0.5) / (0.4 + 0.08 * b) + 0.1 * (a - 0.5)
    if (abs(u) < 1 && abs(v) < 1) {
      // Two inks per poster, from six.
      const inkA = floor(c * 6)
      const inkB = floor(fract(c * 7.3) * 6)
      const ar = inkA < 1 ? 0.95 : inkA < 2 ? 0.98 : inkA < 3 ? 0.2 : inkA < 4 ? 0.55 : inkA < 5 ? 0.1 : 0.95
      const ag = inkA < 1 ? 0.3 : inkA < 2 ? 0.78 : inkA < 3 ? 0.75 : inkA < 4 ? 0.3 : inkA < 5 ? 0.12 : 0.92
      const ab = inkA < 1 ? 0.45 : inkA < 2 ? 0.2 : inkA < 3 ? 0.75 : inkA < 4 ? 0.8 : inkA < 5 ? 0.2 : 0.85
      const br = inkB < 1 ? 0.1 : inkB < 2 ? 0.2 : inkB < 3 ? 0.95 : inkB < 4 ? 0.98 : inkB < 5 ? 0.9 : 0.25
      const bg = inkB < 1 ? 0.15 : inkB < 2 ? 0.45 : inkB < 3 ? 0.55 : inkB < 4 ? 0.9 : inkB < 5 ? 0.25 : 0.2
      const bb = inkB < 1 ? 0.35 : inkB < 2 ? 0.85 : inkB < 3 ? 0.15 : inkB < 4 ? 0.6 : inkB < 5 ? 0.3 : 0.5
      const kind = floor(a * 5)
      const disc = u * u + (v - 0.15) * (v - 0.15) < 0.16 ? 1 : 0
      const design = kind < 1 ? (disc > 0.5 && fract(v * 7) > 0.3 ? 1 : v < -0.25 ? 0.6 : 0.15 + 0.35 * (v + 1) * 0.5)
        : kind < 2 ? (fract((u + 1.2) / (v + 1.25) * 2.2) < 0.5 ? 1 : 0)
        : kind < 3 ? (fract(v * 3 + abs(u) * 2.2) < 0.5 ? 1 : 0)
        : kind < 4 ? (fract(u * 4) < 0.45 && fract(v * 5) < 0.45 ? 1 : 0)
        : max(disc, u > 0 && v < -0.2 && v > -0.9 && u < (v + 0.9) * 1.1 ? 0.6 : 0)
      const edge = abs(u) > 0.92 || abs(v) > 0.94 ? 1 : 0
      const pr = mix(mix(br, ar, design), 0.92, edge * (b > 0.5 ? 1 : 0))
      const pg = mix(mix(bg, ag, design), 0.9, edge * (b > 0.5 ? 1 : 0))
      const pb = mix(mix(bb, ab, design), 0.86, edge * (b > 0.5 ? 1 : 0))
      paint(pr * lightR * 0.85, pg * lightG * 0.85, pb * lightB * 0.85, 1)
    }
  }

  // The window: a frame, night outside, blinds drawn halfway, and a curtain to each side.
  if (x > w * 0.46 && x < w * 0.69 && y > h * 0.44 && y < h * 0.93) {
    const frame = far(0.575, 0.69, 0.085, 0.215, 3)
    shade(frame, 10, 0.4)
    coat(frame, 0.75, 0.7, 0.66)
    const pane = far(0.575, 0.69, 0.075, 0.2, 1)
    const blind = y > h * 0.66 ? 1 : 0
    const slat = fract(y / (h * 0.022)) < 0.74 ? 1 : 0.55
    const star = hash(floor(x / 4), floor(y / 4)) > 0.985 ? 0.8 : 0
    glow(pane, mix(0.03 + star, 0.62 * slat * lightR, blind), mix(0.05 + star, 0.6 * slat * lightG, blind), mix(0.16 + star, 0.56 * slat * lightB, blind))
    coat(far(0.575, 0.69, 0.003, 0.2, 0), 0.75, 0.7, 0.66)
    // Curtains, in folds.
    const fold = 0.72 + 0.28 * sin(x * 0.35)
    coat(far(0.482, 0.68, 0.02, 0.235, 2), 0.2 * fold, 0.45 * fold, 0.5 * fold)
    coat(far(0.668, 0.68, 0.02, 0.235, 2), 0.2 * fold, 0.45 * fold, 0.5 * fold)
    coat(far(0.575, 0.918, 0.118, 0.008, 2), 0.36, 0.22, 0.14)
  }

  // Fairy lights along the top of the wall: a wire that sags between hooks, a bulb every so
  // often, each with a halo, a few of them dimming and brightening.
  if (y > h * 0.86) {
    const span = x / (w * 0.15)
    const sag = h * 0.965 - h * 0.035 * (1 - (2 * fract(span) - 1) * (2 * fract(span) - 1))
    paint(0.05, 0.04, 0.05, clamp(1.1 - abs(y - sag), 0, 1))
    const n = floor(x / (w * 0.0215))
    const bx = (fract(x / (w * 0.0215)) - 0.5) * w * 0.0215
    const by = y - sag + 5
    const dist = bx * bx + by * by
    const lit = (0.6 + 0.4 * sin(time * 1.2 + n * 2.4)) * (clamp(1 - dist / 14, 0, 1) + 0.45 * exp(-dist / 130))
    red = red + lit
    green = green + lit * 0.82
    blue = blue + lit * 0.45
  }

  // The carpet, with a skirting board above it and a round rug in rings.
  if (y < h * 0.19) {
    const tuft = 0.82 + 0.36 * hash(floor(x / 3), floor(y / 3))
    paint(0.3 * tuft * lightR, 0.34 * tuft * lightG, 0.42 * tuft * lightB, 1)
    paint(0.7 * lightR, 0.66 * lightG, 0.6 * lightB, y > h * 0.172 ? 1 : 0)
    const rx = (x - w * 0.27) / (w * 0.13)
    const ry = (y - h * 0.075) / (h * 0.06)
    const rug = rx * rx + ry * ry
    if (rug < 1) {
      const ring = floor(rug * 4)
      paint((ring < 1 ? 0.95 : ring < 2 ? 0.2 : ring < 3 ? 0.98 : 0.55) * lightR, (ring < 1 ? 0.35 : ring < 2 ? 0.7 : ring < 3 ? 0.8 : 0.3) * lightG, (ring < 1 ? 0.5 : ring < 2 ? 0.72 : ring < 3 ? 0.25 : 0.75) * lightB, 1)
    }
  }

  // The dresser at the left: wood, two drawers with knobs, and a row of game boxes on top
  // beside the set.
  shade(far(0.25, 0.168, 0.115, 0.02, 8), 18, 0.5)
  if (x > w * 0.13 && x < w * 0.37 && y > h * 0.15 && y < h * 0.43) {
    const grain = 0.86 + 0.14 * sin(y * 0.7 + 3 * sin(x * 0.02))
    coat(far(0.25, 0.285, 0.108, 0.115, 4), 0.72 * grain, 0.44 * grain, 0.24 * grain)
    coat(far(0.25, 0.335, 0.098, 0.045, 3), 0.6 * grain, 0.36 * grain, 0.19 * grain)
    coat(far(0.25, 0.225, 0.098, 0.045, 3), 0.6 * grain, 0.36 * grain, 0.19 * grain)
    coat(far(0.21, 0.335, 0.006, 0.008, 3), 0.9, 0.8, 0.5)
    coat(far(0.29, 0.335, 0.006, 0.008, 3), 0.9, 0.8, 0.5)
    coat(far(0.21, 0.225, 0.006, 0.008, 3), 0.9, 0.8, 0.5)
    coat(far(0.29, 0.225, 0.006, 0.008, 3), 0.9, 0.8, 0.5)
  }

  // The television on the dresser: a charcoal set with a rounded screen, a strip of buttons,
  // and a platform game playing.
  shade(far(0.245, 0.4, 0.09, 0.012, 6), 12, 0.5)
  const cabinet = far(0.245, 0.535, 0.088, 0.135, 9)
  if (cabinet < 1) {
    const sheen = 0.8 + 0.4 * clamp((y - h * 0.4) / (h * 0.27), 0, 1)
    glow(cabinet, 0.13 * sheen, 0.13 * sheen, 0.15 * sheen)
    const button = (x - w * 0.2) / (w * 0.012)
    paint(0.3, 0.3, 0.34, button > 0 && button < 5 && fract(button) > 0.25 && fract(button) < 0.75 && abs(y - h * 0.418) < h * 0.006 ? 1 : 0)
    const ledX = x - w * 0.315
    const ledY = y - h * 0.418
    paint(1, 0.2, 0.15, clamp(2.6 - sqrt(ledX * ledX + ledY * ledY), 0, 1))
    glow(far(0.245, 0.552, 0.078, 0.108, 16), 0.015, 0.015, 0.02)
    const tube = far(0.245, 0.552, 0.073, 0.1, 18)
    if (tube < 1) {
      const u = (x - w * 0.172) / (w * 0.146)
      const v = (y - h * 0.452) / (h * 0.2)
      // Sky, clouds drifting, hills, and a floor of bricks sliding past.
      let sr = 0.35 + 0.2 * v
      let sg = 0.62 + 0.15 * v
      let sb = 0.98
      const cu = fract(u * 1.4 + time * 0.03) - 0.5
      const cloud = cu * cu * 9 + (v - 0.78) * (v - 0.78) * 60 < 0.5 ? 1 : 0
      const hill = v < 0.3 + 0.16 * sin((u + time * 0.05) * 7) ? 1 : 0
      sr = mix(mix(sr, 1, cloud), 0.2, hill)
      sg = mix(mix(sg, 1, cloud), 0.7, hill)
      sb = mix(mix(sb, 1, cloud), 0.35, hill)
      const slide = u + time * 0.16
      if (v < 0.2) {
        const mortar = fract(slide * 9 + floor(v * 18) * 0.5) < 0.1 || fract(v * 18) < 0.16 ? 1 : 0
        sr = mix(0.72, 0.3, mortar)
        sg = mix(0.36, 0.14, mortar)
        sb = mix(0.2, 0.08, mortar)
      }
      // Blocks to jump at, and coins that turn.
      const block = v > 0.52 && v < 0.62 && fract(slide * 1.3) < 0.26 ? 1 : 0
      sr = mix(sr, fract(slide * 1.3 * 3.84) < 0.1 ? 0.5 : 0.98, block)
      sg = mix(sg, fract(slide * 1.3 * 3.84) < 0.1 ? 0.3 : 0.76, block)
      sb = mix(sb, 0.2, block)
      const coinU = (fract(slide * 1.3 + 0.5) - 0.13) * (0.4 + 0.6 * abs(sin(time * 4)) + 0.2) * 9
      const coin = coinU * coinU + (v - 0.75) * (v - 0.75) * 110 < 0.4 ? 1 : 0
      sr = mix(sr, 1, coin)
      sg = mix(sg, 0.85, coin)
      sb = mix(sb, 0.2, coin)
      // The figure: a small round fellow with two eyes, who runs to the pointer and hops.
      const heroU = mix(0.3 + 0.08 * sin(time * 0.7), clamp((ptrX / w - 0.1) * 1.25, 0.1, 0.9), seen)
      const hop = 0.2 + 0.1 * abs(sin(time * 5)) + 0.28 * sin(clamp(jump, 0, 1) * 3.1416)
      const hu = (u - heroU) / 0.05
      const hv = (v - hop - 0.07) / 0.075
      const hero = hu * hu + hv * hv < 1 ? 1 : 0
      const eyes = hero * (abs(abs(hu - 0.25) - 0.3) < 0.14 && abs(hv - 0.2) < 0.22 ? 1 : 0)
      sr = mix(mix(sr, 0.95, hero), 1, eyes)
      sg = mix(mix(sg, 0.3, hero), 1, eyes)
      sb = mix(mix(sb, 0.55, hero), 1, eyes)
      // The tube: scanlines, a hum bar, darker corners, and a streak of the lamp on the glass.
      const scan = 0.84 + 0.16 * sin(y * 2.094)
      const du = u - 0.5
      const dv = v - 0.5
      const level = scan * flick * (1.08 - 1.1 * (du * du + dv * dv))
      const glare = 0.1 * clamp(1 - abs(du + dv * 0.6 + 0.55) * 5, 0, 1)
      glow(tube, sr * level + glare, sg * level + glare, sb * level + glare)
    }
  }
  // Game boxes standing beside the set, and the screen's light on the wall round it.
  if (x > w * 0.335 && x < w * 0.36 && y > h * 0.4 && y < h * 0.5) {
    const box = floor((x - w * 0.335) / (w * 0.0062))
    const tint = fract(box * 0.381)
    coat(far(0.3381 + box * 0.0062, 0.435 + 0.01 * fract(box * 0.618), 0.0026, 0.035 + 0.01 * fract(box * 0.618), 1), tint < 0.33 ? 0.9 : tint < 0.66 ? 0.25 : 0.95, tint < 0.33 ? 0.3 : tint < 0.66 ? 0.6 : 0.8, tint < 0.33 ? 0.35 : tint < 0.66 ? 0.9 : 0.3)
  }

  // The console on the rug: a grey box with two buttons and a slot, a controller, and a cord.
  if (x > w * 0.17 && x < w * 0.37 && y > h * 0.04 && y < h * 0.16) {
    shade(far(0.25, 0.085, 0.05, 0.012, 6), 10, 0.45)
    coat(far(0.25, 0.11, 0.045, 0.026, 4), 0.78, 0.78, 0.82)
    coat(far(0.25, 0.127, 0.03, 0.006, 2), 0.3, 0.3, 0.36)
    coat(far(0.232, 0.1, 0.008, 0.007, 2), 0.55, 0.4, 0.8)
    coat(far(0.268, 0.1, 0.008, 0.007, 2), 0.55, 0.4, 0.8)
    paint(0.06, 0.05, 0.08, abs(y - h * (0.085 + 0.012 * sin(x * 0.05))) < 1.3 && x > w * 0.295 && x < w * 0.325 ? 1 : 0)
    shade(far(0.345, 0.062, 0.024, 0.008, 6), 8, 0.4)
    coat(far(0.345, 0.075, 0.021, 0.016, 8), 0.78, 0.78, 0.82)
    coat(far(0.336, 0.076, 0.004, 0.006, 2), 0.2, 0.2, 0.25)
    coat(far(0.354, 0.076, 0.003, 0.0045, 3), 0.9, 0.3, 0.35)
  }

  // The bed along the wall: a wooden headboard, a pillow, and a plaid cover that hangs to the
  // floor, its folds catching the light.
  if (x > w * 0.38 && x < w * 0.8 && y < h * 0.4) {
    shade(far(0.59, 0.03, 0.2, 0.02, 10), 20, 0.5)
    coat(far(0.775, 0.2, 0.012, 0.19, 4), 0.62, 0.36, 0.2)
    const cover = far(0.585, 0.14, 0.185, 0.14, 16)
    if (cover < 1) {
      // Plaid: broad and narrow stripes both ways, darker where they cross.
      const sx = fract(x / (w * 0.036))
      const sy = fract(y / (h * 0.058))
      const wideX = sx < 0.38 ? 1 : 0
      const wideY = sy < 0.38 ? 1 : 0
      const thin = abs(sx - 0.7) < 0.05 || abs(sy - 0.7) < 0.05 ? 1 : 0
      const fold = 0.82 + 0.18 * sin(x * 0.05 + 2 * sin(y * 0.03)) - 0.25 * clamp((h * 0.06 - y) / (h * 0.06), 0, 1)
      const cr = mix(mix(0.75, 0.45, max(wideX, wideY)), 0.2, wideX * wideY)
      const cg = mix(mix(0.2, 0.12, max(wideX, wideY)), 0.1, wideX * wideY)
      const cb = mix(mix(0.2, 0.2, max(wideX, wideY)), 0.3, wideX * wideY)
      coat(cover, mix(cr, 0.95, thin) * fold, mix(cg, 0.85, thin) * fold, mix(cb, 0.5, thin) * fold)
    }
    shade(far(0.715, 0.29, 0.05, 0.03, 12), 10, 0.3)
    coat(far(0.715, 0.305, 0.045, 0.034, 14), 0.92, 0.9, 0.88)
  }

  // The desk in the corner: a beige monitor with green text climbing its screen, a keyboard, a
  // lava lamp, and the lamp that lights the room.
  if (x > w * 0.8 && y > h * 0.15 && y < h * 0.75) {
    shade(far(0.91, 0.168, 0.1, 0.018, 8), 16, 0.5)
    const grain = 0.86 + 0.14 * sin(y * 0.7 + 3 * sin(x * 0.02))
    coat(far(0.91, 0.335, 0.1, 0.012, 3), 0.7 * grain, 0.43 * grain, 0.24 * grain)
    coat(far(0.818, 0.25, 0.007, 0.085, 2), 0.55, 0.33, 0.18)
    coat(far(0.997, 0.25, 0.007, 0.085, 2), 0.55, 0.33, 0.18)
    // The monitor.
    shade(far(0.9, 0.35, 0.05, 0.008, 5), 8, 0.4)
    coat(far(0.9, 0.365, 0.03, 0.02, 3), 0.8, 0.76, 0.66)
    coat(far(0.9, 0.48, 0.055, 0.105, 7), 0.86, 0.82, 0.72)
    glow(far(0.9, 0.49, 0.046, 0.082, 9), 0.02, 0.05, 0.03)
    if (abs(x - w * 0.9) < w * 0.042 && abs(y - h * 0.49) < h * 0.074) {
      const u = (x - w * 0.858) / (w * 0.084)
      const lineAt = (y - h * 0.416) / (h * 0.0135) - time * 0.9
      const long = 0.15 + 0.75 * hash(floor(lineAt), 5)
      const text = u > 0.06 && u < 0.06 + long * 0.86 && fract(lineAt) > 0.3 && fract(lineAt) < 0.72 && fract(u * 30) < 0.7 ? 1 : 0
      paint(0.02 + text * 0.25, 0.06 + text * 0.9, 0.04 + text * 0.45, 1)
    }
    coat(far(0.895, 0.352, 0.042, 0.006, 2), 0.82, 0.78, 0.68)
    // The lava lamp: a metal foot and cap, and glowing wax rising and sinking in the glass.
    const lx = x - w * 0.828
    const up = (y - h * 0.347) / (h * 0.21)
    if (abs(lx) < h * 0.03 && up > 0 && up < 1) {
      const isGlass = up > 0.2 && up < 0.82 ? 1 : 0
      const glassHalf = h * (0.022 - 0.012 * clamp((up - 0.2) / 0.62, 0, 1))
      const metalHalf = up < 0.2 ? h * (0.027 - 0.03 * up) : h * (0.01 - 0.03 * (up - 0.82))
      paint(0.6 * lightR, 0.6 * lightG, 0.66 * lightB, isGlass < 0.5 && abs(lx) < metalHalf ? 1 : 0)
      const one = up - 0.5 - 0.22 * sin(time * 0.33)
      const two = up - 0.5 - 0.24 * sin(time * 0.21 + 2)
      const wax = clamp(max(1 - (lx * lx) / (h * h * 0.00013) - (one * one) / 0.006, 1 - ((lx - h * 0.004) * (lx - h * 0.004)) / (h * h * 0.00009) - (two * two) / 0.004) * 4, 0, 1)
      paint(mix(0.75, 1, wax), mix(0.12, 0.6, wax), mix(0.5, 0.15, wax), isGlass * clamp(glassHalf - abs(lx) + 0.5, 0, 1))
    }
    // The table lamp at the end of the desk: a foot, a stem, and a shade that glows.
    coat(far(0.978, 0.352, 0.012, 0.006, 3), 0.5, 0.36, 0.2)
    coat(far(0.978, 0.4, 0.003, 0.045, 1), 0.5, 0.36, 0.2)
    const sx = x - w * 0.978
    const sy = (y - h * 0.44) / (h * 0.085)
    const shadeAt = sy > 0 && sy < 1 ? clamp(h * (0.05 - 0.018 * sy) - abs(sx) + 0.5, 0, 1) : 0
    const lampGlow = 0.85 + 0.15 * (1 - abs(sx) / (h * 0.05)) - 0.12 * sy
    paint(1 * lampGlow, 0.8 * lampGlow, 0.5 * lampGlow, shadeAt)
  }
  // A shelf over the desk, with books leaning along it.
  if (x > w * 0.83 && y > h * 0.76 && y < h * 0.9) {
    coat(far(0.92, 0.775, 0.085, 0.008, 2), 0.62, 0.38, 0.21)
    const book = (x - w * 0.845) / (w * 0.011)
    if (book > 0 && book < 11 && y > h * 0.783) {
      const which = floor(book)
      const tall = h * (0.06 + 0.035 * fract(which * 0.618))
      const tint = fract(which * 0.381)
      const spine = fract(book) > 0.06 && fract(book) < 0.94 && y < h * 0.783 + tall ? 1 : 0
      paint((tint < 0.25 ? 0.8 : tint < 0.5 ? 0.2 : tint < 0.75 ? 0.9 : 0.35) * lightR, (tint < 0.25 ? 0.25 : tint < 0.5 ? 0.5 : tint < 0.75 ? 0.75 : 0.3) * lightG, (tint < 0.25 ? 0.25 : tint < 0.5 ? 0.6 : tint < 0.75 ? 0.3 : 0.6) * lightB, spine)
    }
  }

  // The glow of the lamp's bulb, the television and the lava lamp in the air round them.
  const bloomX = x - w * 0.978
  const bloomY = y - h * 0.48
  const warm = 0.22 * exp(-(bloomX * bloomX + bloomY * bloomY) / (h * h * 0.02))
  const coolAir = 0.14 * flick * exp(-(tvX * tvX + (y - h * 0.55) * (y - h * 0.55)) / (h * h * 0.05))
  const lavaX = x - w * 0.828
  const lavaY = y - h * 0.45
  const pink = 0.2 * exp(-(lavaX * lavaX + lavaY * lavaY) / (h * h * 0.012))
  // The corners of the room fall away into the dark.
  const cornerX = x / w - 0.5
  const cornerY = y / h - 0.5
  const dim = 1 - 0.7 * (cornerX * cornerX + cornerY * cornerY)
  return vec4(
    clamp((red + warm + coolAir * 0.5 + pink) * dim, 0, 1),
    clamp((green + warm * 0.75 + coolAir * 0.8 + pink * 0.25) * dim, 0, 1),
    clamp((blue + warm * 0.4 + coolAir + pink * 0.5) * dim, 0, 1),
    1,
  )
})

export default shader({ fps: 30, passes: [room] })

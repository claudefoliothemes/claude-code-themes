// London Live. London on a rainy evening, seen from the south bank of the Thames. Left of the
// chat Big Ben stands at the end of Westminster Bridge, its lit clock face showing this
// computer's real time, with the London Eye turning slowly behind the bridge and the Palace of
// Westminster running off to the right. Right of the chat Tower Bridge crosses the river on its
// two stone towers, blue chains, and high walkways, with the Shard rising behind it and a few
// City towers beside it. Every light lies mirrored in the river and is broken up by the rain. A
// red double-decker crosses Westminster Bridge, a black cab crosses Tower Bridge, a river boat
// passes now and then, and on the near embankment an old lamp lights a red telephone box.
// The pointer is an umbrella: rain parts around it and the water under it calms. A press strikes
// the hour: the clock face flares warm, a soft ring of light runs out over the water, and a few
// birds lift off the tower. Now and then the bell strikes without a press.
// "city" draws everything that holds still, once, mirror images in the river included;
// "shelter" keeps where the pointer has been; "bell" remembers when the bell last struck and
// when the birds last took off; the picture adds what moves.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, time, values, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights are parts of the window from its foot; widths are in window heights. The far
// waterline, the top of the far river wall, and the top of the near embankment wall.
const WATER = 0.34
const BANK = 0.362
const QUAY = 0.094
// Westminster Bridge: the top of its deck, the width of one arch, and where its arches start.
const DECK = 0.392
const SPAN = 0.086
const SHIFT = 0.02
// Big Ben: how far right of the sidebar's edge its middle is, and the middle and size of its
// clock face. The birds' perch is its belfry.
const BEN_X = 0.186
const FACE_Y = 0.648
const FACE_R = 0.0185
const PERCH = 0.7
// The London Eye: its hub from the sidebar's edge, how high, and its size.
const EYE_X = -0.02
const EYE_Y = 0.522
const EYE_R = 0.142
// Tower Bridge, from the right edge: the middle of each tower, half a tower, and its road.
const TOWER_A = 0.05
const TOWER_B = 0.206
const TOWER_HALF = 0.028
const ROAD = 0.384
// The Shard's middle, from the right edge.
const SHARD_X = 0.118
// The near lamps, from the sidebar's edge and from the right edge, and the telephone box.
const LAMP_L = 0.118
const LAMP_R = 0.142
const BOX_X = 0.052
// How often the bell strikes without a press, when in that round, and how long the birds fly.
const STORY = 80
const CUE = 21.2
const FLIGHT = 9

// Where the clock's hands point, set by the theme from this computer's time once a minute: each
// hand as the two parts of its direction (across, then up).
const hands = values({ hourX: [-1, 1], hourY: [-1, 1], minuteX: [-1, 1], minuteY: [-1, 1] })

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
// 1 inside a box, 0 outside, soft over `e` at the edge.
const box = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, e: number) =>
  smoothstep(x0 - e, x0 + e, x) * smoothstep(x1 + e, x1 - e, x) * smoothstep(y0 - e, y0 + e, y) * smoothstep(y1 + e, y1 - e, y)
// How far a spot is from the line from a to b.
const dseg = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
  const qx = px - dx * h
  const qy = py - dy * h
  return sqrt(qx * qx + qy * qy)
}
const disc = (x: number, y: number, cx: number, cy: number, r: number, e: number) =>
  smoothstep(r + e, r - e, sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)))
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))

// Everything that holds still. x, y, z: its color. w: below 0, open water (with whatever is
// mirrored in it); 0, the sky; 0.5, solid things; above 0.5, how much a thing shines by its own
// light.
const city = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide

  let r = 0
  let g = 0
  let b = 0
  let kind = 0
  // The sky at a height: the city's glow low down, violet above it, near black overhead, under
  // low cloud that the lights below color orange and violet.
  const sky = (h: number) => {
    const s1 = smoothstep(0.34, 0.5, h)
    const s2 = smoothstep(0.45, 0.72, h)
    const s3 = smoothstep(0.66, 1.02, h)
    r = mix(mix(mix(0.58, 0.31, s1), 0.13, s2), 0.045, s3)
    g = mix(mix(mix(0.29, 0.17, s1), 0.09, s2), 0.04, s3)
    b = mix(mix(mix(0.18, 0.29, s1), 0.2, s2), 0.1, s3)
    const drift = sin(xa * 2.1 + sin(h * 9.3) * 1.3 + 0.4) * sin(h * 14 + xa * 1.9 + sin(xa * 4.7) * 0.9)
    const puff = sin(xa * 6.3 + h * 21 + sin(xa * 2.9 + h * 7) * 1.7)
    const cloud = smoothstep(-0.1, 0.8, drift + 0.35 * puff) * smoothstep(0.36, 0.5, h)
    const low = smoothstep(0.8, 0.42, h)
    r = mix(r, mix(0.25, 0.74, low), 0.58 * cloud)
    g = mix(g, mix(0.16, 0.4, low), 0.58 * cloud)
    b = mix(b, mix(0.32, 0.28, low), 0.58 * cloud)
  }

  // The river mirrors the sky, and is dark and brown-green the more steeply you look into it.
  const deep = clamp((WATER - v) / WATER, 0, 1)
  sky(v > WATER ? v : WATER + (WATER - v) * 1.1 + 0.004)
  const murk = v > WATER ? 0 : 0.42 + 0.4 * deep
  r = mix(r, 0.02, murk)
  g = mix(g, 0.03, murk)
  b = mix(b, 0.045, murk)
  kind = v > WATER ? 0 : -1

  // Whatever stands on the far bank is drawn the right way up above the waterline and upside
  // down below it, where it is laid into the water more faintly the farther down it reaches.
  let y = v
  let wet = 0
  let seep = 0
  const stand = (base: number, reach: number) => {
    wet = v < base ? 1 : 0
    y = v < base ? base + (base - v) * 1.07 : v
    seep = 0.8 * exp(-(base - v) * reach)
  }
  // Paint: a color laid over what is there, where `m` is 1; `shine` is what it is (see above).
  const lay = (m: number, cr: number, cg: number, cb: number, shine: number) => {
    const k = clamp(m, 0, 1) * mix(1, seep, wet)
    r = mix(r, mix(cr, cr * 0.66 + 0.006, wet), k)
    g = mix(g, mix(cg, cg * 0.68 + 0.01, wet), k)
    b = mix(b, mix(cb, cb * 0.72 + 0.016, wet), k)
    kind = mix(kind, shine, clamp(m, 0, 1) * (1 - wet))
  }
  // A lamp's light: round in the air, and drawn out long where the water mirrors it.
  const light = (dx: number, dy: number, reach: number, cr: number, cg: number, cb: number, much: number) => {
    const far = dx * dx + dy * dy * mix(1, 0.02, wet)
    const m = much * exp(-far / reach) * mix(1, 0.85 * exp(-max(dy, 0) * 9), wet)
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  // The far river wall, and the ordinary roofs behind it: blocks of chance heights with a few
  // lit windows.
  stand(WATER, 6)
  const above = y > WATER - e ? 1 : 0
  const course = fract(y * 260) > 0.2 ? 1 : 0.7
  const plot = floor(xa / 0.052)
  const tall = 0.03 + 0.085 * hash(plot, 3.3) * hash(plot, 8.1) + 0.02 * hash(plot, 1.7)
  const roofs = above * (y < BANK + tall ? 1 : 0) * smoothstep(0.485, 0.465, abs(fract(xa / 0.052) - 0.5))
  lay(roofs, 0.075, 0.065, 0.09, 0.5)
  const wx = fract(xa / 0.0065)
  const wy = fract(y / 0.0085)
  const isOn = hash(floor(xa / 0.0065), floor(y / 0.0085)) > 0.64 ? 1 : 0
  const pane = isOn * box(wx, wy, 0.25, 0.75, 0.25, 0.7, 0.08)
  lay(roofs * pane * (y < BANK + tall - 0.006 && y > BANK + 0.004 ? 1 : 0), 1, 0.78, 0.45, 0.9)
  lay(above * (y < BANK ? 1 : 0), 0.2 * course, 0.19 * course, 0.2 * course, 0.5)

  // The Palace of Westminster, behind the chat: a long river front of buttresses and tall
  // windows under a row of pinnacles, floodlit gold, the Central Tower's spire, and the square
  // Victoria Tower with a turret at each corner.
  // In a narrow window it stops short of Tower Bridge.
  if (xl > 0.2 && xl < 0.86 && xr > 0.47) {
    stand(WATER, 5)
    const hy = y - BANK
    const flood = 1.2 - 4 * hy
    const bay = fract((xl - 0.215) / 0.0125)
    const spike = 0.012 * max(1 - abs(bay - 0.08) / 0.08, 0)
    const front = (xl > 0.215 && xl < 0.82 && hy > -0.004 ? 1 : 0) * smoothstep(0.082 + spike + e, 0.082 + spike - e, hy)
    lay(front, 0.6 * flood, 0.43 * flood, 0.19 * flood, 0.5)
    lay(front * (bay < 0.16 ? 1 : 0), 0.78 * flood, 0.58 * flood, 0.28 * flood, 0.5)
    const isRow = (hy > 0.012 && hy < 0.034) || (hy > 0.044 && hy < 0.07) ? 1 : 0
    const isLit = hash(floor((xl - 0.215) / 0.0125), floor(hy / 0.038)) > 0.6 ? 1 : 0
    lay(front * isRow * (bay > 0.4 && bay < 0.78 ? 1 : 0), mix(0.2, 1, isLit), mix(0.13, 0.82, isLit), mix(0.07, 0.48, isLit), mix(0.5, 0.9, isLit))
    const cx = abs(xl - 0.5)
    const lantern = hy > 0.07 && hy < 0.108 && cx < 0.016 ? 1 : 0
    const point = 0.016 * clamp(1 - (hy - 0.108) / 0.13, 0, 1)
    lay(lantern + (hy >= 0.108 && hy < 0.238 ? 1 : 0) * smoothstep(point + e, point - e, cx), 0.5 * flood + 0.16, 0.37 * flood + 0.1, 0.17 * flood + 0.06, 0.5)
    const vx = abs(xl - 0.77)
    const keep = box(vx, hy, -1, 0.036, -0.004, 0.25, e)
    const turret = box(vx, hy, 0.029, 0.043, -0.004, 0.275, e)
    const cap = (hy >= 0.275 && hy < 0.297 ? 1 : 0) * smoothstep(0.007 * (1 - (hy - 0.275) / 0.022) + e, 0.007 * (1 - (hy - 0.275) / 0.022) - e, abs(vx - 0.036))
    const rib = fract(vx / 0.012) < 0.25 ? 1.2 : 1
    lay(max(keep, max(turret, cap)), 0.55 * rib * (flood + 0.25), 0.4 * rib * (flood + 0.25), 0.18 * rib * (flood + 0.25), 0.5)
    lay(box(vx, hy, -1, 0.0012, 0.25, 0.3, e), 0.3, 0.26, 0.2, 0.5)
  }

  if (xl < 0.172) {
    // A long stone building under the wheel, with lit windows.
    stand(WATER, 5)
    const hall = (xl < 0.03 && y > BANK - 0.002 ? 1 : 0) * smoothstep(BANK + 0.074 + e, BANK + 0.074 - e, y)
    lay(hall, 0.2, 0.165, 0.13, 0.5)
    lay(hall * pane * (y > BANK + 0.006 && y < BANK + 0.066 ? 1 : 0), 1, 0.8, 0.5, 0.9)
    // The London Eye: a rim, cables to its hub, and two legs, lit cool white and blue.
    const ex = xl - EYE_X
    const ey = y - EYE_Y
    const ed = sqrt(ex * ex + ey * ey)
    const leg = min(dseg(ex, y, 0, EYE_Y, -0.058, BANK), dseg(ex, y, 0, EYE_Y, 0.058, BANK))
    lay(smoothstep(0.0026 + e, 0.0026 - e, leg) * (y > BANK ? 1 : 0), 0.42, 0.47, 0.56, 0.5)
    const cable = abs(fract((atan(ey, ex) / 6.2832) * 32) - 0.5) * 0.19635 * ed
    lay(0.34 * smoothstep(0.0011, 0.0004, cable) * (ed < EYE_R - 0.009 ? 1 : 0), 0.55, 0.68, 0.9, 0.5)
    const rim = max(smoothstep(0.0024, 0.001, abs(ed - EYE_R)), 0.75 * smoothstep(0.0017, 0.0006, abs(ed - EYE_R + 0.009)))
    lay(rim, 0.62, 0.8, 1, 0.92)
    lay(disc(ex, ey, 0, 0, 0.0075, e), 0.8, 0.88, 1, 0.92)
    light(ex, ey, 0.03, 0.18, 0.3, 0.75, 0.2 * smoothstep(EYE_R + 0.06, EYE_R - 0.02, ed))

    // Westminster Bridge: low green iron arches on stone piers, a parapet, and a lamp standard
    // with three globes over every pier.
    stand(WATER, 6)
    const along = (xa + SHIFT) / SPAN
    const ax = fract(along) - 0.5
    const crown = WATER + (DECK - 0.017 - WATER) * sqrt(max(1 - (ax / 0.43) * (ax / 0.43), 0))
    const isBridge = (y > WATER - e && xl < 0.16 ? 1 : 0) * smoothstep(DECK + e, DECK - e, y)
    const open = (abs(ax) < 0.43 ? 1 : 0) * smoothstep(crown + e, crown - e, y)
    const body = isBridge * (1 - open)
    lay(isBridge * open, 0.03, 0.04, 0.05, 0.5)
    lay(body, 0.1, 0.22, 0.15, 0.5)
    lay(body * (abs(ax) < 0.43 ? 1 : 0) * smoothstep(0.0042, 0.002, abs(y - crown)), 0.3, 0.54, 0.34, 0.5)
    lay(body * (abs(ax) > 0.43 && y < DECK - 0.013 ? 1 : 0), 0.36, 0.33, 0.29, 0.5)
    lay(isBridge * (y > DECK - 0.011 ? 1 : 0), 0.15, 0.3, 0.2, 0.5)
    lay(isBridge * (y > DECK - 0.0026 ? 1 : 0), 0.34, 0.5, 0.36, 0.5)
    const lx = (fract(along + 0.5) - 0.5) * SPAN
    const isLamp = xl < 0.16 ? 1 : 0
    lay(isLamp * box(lx, y, -0.0012, 0.0012, DECK, DECK + 0.023, e), 0.1, 0.17, 0.13, 0.5)
    light(lx, y - DECK - 0.026, 0.00011, 1, 0.85, 0.6, 0.85 * isLamp)
    lay(isLamp * max(disc(lx, y, 0, DECK + 0.027, 0.0034, e), disc(abs(lx), y, 0.0062, DECK + 0.0215, 0.0027, e)), 1, 0.93, 0.72, 1)
  }

  // Big Ben, the Elizabeth Tower: a tall paneled shaft floodlit gold, the clock stage with its
  // lit face (the hands are the picture's), the belfry, a roof in two steps with a lantern
  // between them, and a finial.
  if (xl > 0.13 && xl < 0.242) {
    stand(WATER, 3.4)
    const bx = xl - BEN_X
    const by = y - BANK
    const side = abs(bx)
    const flood = 1.25 - 1.3 * by
    const panel = fract((bx + 0.027) / 0.0108)
    const recess = (panel > 0.22 && panel < 0.78 ? 0.72 : 1) * (fract(by / 0.062) < 0.07 ? 1.22 : 1)
    lay(box(bx, by, -0.027, 0.027, -0.004, 0.25, e), 0.66 * flood * recess, 0.47 * flood * recess, 0.2 * flood * recess, 0.5)
    lay(box(bx, by, -0.0325, 0.0325, 0.246, 0.325, e), 0.74 * flood, 0.54 * flood, 0.25 * flood, 0.5)
    lay(max(box(bx, by, -0.034, 0.034, 0.246, 0.2495, e), box(bx, by, -0.034, 0.034, 0.3215, 0.325, e)), 0.4, 0.28, 0.12, 0.5)
    const fy = by - FACE_Y + BANK
    const far = sqrt(bx * bx + fy * fy)
    lay(smoothstep(FACE_R + 0.0042 + e, FACE_R + 0.0042 - e, far), 0.36, 0.26, 0.1, 0.5)
    lay(smoothstep(FACE_R + e, FACE_R - e, far), 1, 0.94, 0.76, 1)
    const mark = abs(fract((atan(bx, fy) / 6.2832) * 12 + 0.5) - 0.5)
    lay(smoothstep(FACE_R - 0.001, FACE_R - 0.0022, far) * smoothstep(0.0128, 0.0142, far) * smoothstep(0.12, 0.06, mark), 0.14, 0.1, 0.07, 0.85)
    lay(smoothstep(0.0011, 0.0005, abs(far - 0.0116)), 0.36, 0.28, 0.18, 0.9)
    lay(box(bx, by, -0.0305, 0.0305, 0.325, 0.354, e), 0.6 * flood, 0.43 * flood, 0.19 * flood, 0.5)
    const louver = fract((bx + 0.0305) / 0.00872)
    lay(box(bx, by, -0.028, 0.028, 0.329, 0.349, e) * (louver > 0.26 && louver < 0.74 ? 1 : 0), 1, 0.8, 0.42, 0.95)
    const t1 = clamp((by - 0.354) / 0.042, 0, 1)
    const half1 = mix(0.0315, 0.0175, t1)
    const isRoof1 = by > 0.354 && by < 0.396 ? 1 : 0
    lay(isRoof1 * smoothstep(half1 + e, half1 - e, side), 0.13, 0.12, 0.14, 0.5)
    lay(isRoof1 * smoothstep(0.0024, 0.001, abs(side - half1 + 0.0015)), 0.62, 0.46, 0.2, 0.5)
    lay(box(bx, by, -0.0172, 0.0172, 0.396, 0.424, e), 0.62, 0.46, 0.2, 0.5)
    const slot = fract((bx + 0.0172) / 0.0086)
    lay(box(bx, by, -0.015, 0.015, 0.402, 0.418, e) * (slot > 0.28 && slot < 0.72 ? 1 : 0), 1, 0.86, 0.5, 0.95)
    const t2 = clamp((by - 0.424) / 0.066, 0, 1)
    const half2 = 0.018 * (1 - t2)
    const isRoof2 = by > 0.424 && by < 0.49 ? 1 : 0
    lay(isRoof2 * smoothstep(half2 + e, half2 - e, side), 0.13, 0.12, 0.14, 0.5)
    lay(isRoof2 * smoothstep(0.0022, 0.001, abs(side - half2 + 0.0013)), 0.62, 0.46, 0.2, 0.5)
    lay(box(bx, by, -0.0011, 0.0011, 0.488, 0.507, e), 0.72, 0.56, 0.26, 0.5)
    lay(disc(bx, by, 0, 0.499, 0.0028, e), 0.82, 0.64, 0.3, 0.5)
    light(bx, fy, 0.0013, 1, 0.8, 0.5, 0.42)
  }

  // The City's towers, behind the chat's right edge: a tall slab, a wedge, a tower that widens
  // toward its top, and a rounded one with a diamond lattice.
  if (xr > 0.25 && xr < 0.59) {
    stand(WATER, 4.4)
    const hy = y - BANK
    const up = hy > -0.004 ? 1 : 0
    const slab = box(xr, hy, 0.515, 0.57, -0.004, 0.3, e)
    const slope = 0.435 + 0.058 * clamp(hy / 0.27, 0, 1)
    const wedge = up * (hy < 0.27 ? 1 : 0) * smoothstep(slope - e, slope + e, xr) * smoothstep(0.497 + e, 0.497 - e, xr)
    const wt = clamp(hy / 0.19, 0, 1)
    const fat = 0.019 + 0.011 * wt * wt
    const brow = 0.19 + 0.011 * (1 - ((xr - 0.385) / 0.03) * ((xr - 0.385) / 0.03))
    const walkie = up * smoothstep(fat + e, fat - e, abs(xr - 0.385)) * smoothstep(brow + e, brow - e, hy)
    const towers = max(slab, max(wedge, walkie))
    lay(towers, 0.07, 0.095, 0.14, 0.5)
    const cell = hash(floor(xr / 0.005), floor(y / 0.0062)) > 0.56 ? 1 : 0
    lay(towers * cell * box(fract(xr / 0.005), fract(y / 0.0062), 0.2, 0.8, 0.25, 0.75, 0.08), 0.72, 0.86, 1, 0.9)
    const gx = xr - 0.292
    const gt = clamp(hy / 0.235, 0, 1)
    const girth = 0.027 * sqrt(max(1 - gt * gt * gt, 0)) * (0.8 + 0.2 * sin(3.1416 * clamp(gt * 1.5, 0, 1)))
    const gherkin = up * (hy < 0.235 ? 1 : 0) * smoothstep(girth + e, girth - e, abs(gx))
    lay(gherkin, 0.06, 0.1, 0.13, 0.5)
    const weave = max(smoothstep(0.78, 0.96, abs(sin(gx * 330 + hy * 150))), smoothstep(0.78, 0.96, abs(sin(gx * 330 - hy * 150))))
    lay(gherkin * weave * 0.6, 0.5, 0.82, 0.76, 0.8)
  }

  // The Shard: a tall glass spire that narrows to a broken point, its top lit.
  if (xr > 0.04 && xr < 0.2) {
    stand(WATER, 3.2)
    const hy = y - BANK
    const sx = xr - SHARD_X
    const st = clamp(hy / 0.57, 0, 1)
    const taper = 0.06 * (1 - st) * (sx > 0 ? 1 : 0.86)
    const tip = sx > 0 ? smoothstep(1, 0.985, st) : smoothstep(0.955, 0.94, st)
    const split = st > 0.9 ? smoothstep(0.0005, 0.0016, abs(sx + 0.0004)) : 1
    const shard = (hy > -0.004 ? 1 : 0) * smoothstep(taper + e, taper - e, abs(sx)) * tip * split
    const facet = sx > 0 ? 0.78 : 1.18
    const floors = fract(y / 0.0058) > 0.3 ? 1 : 0.8
    lay(shard, 0.085 * facet * floors, 0.125 * facet * floors, 0.19 * facet * floors, 0.5)
    const isHome = hash(floor(y / 0.0058), floor(sx / 0.012) + 31) > 0.72 ? 1 : 0
    lay(shard * isHome * (fract(y / 0.0058) > 0.3 && st < 0.86 ? 1 : 0) * 0.55, 0.8, 0.9, 1, 0.9)
    lay(shard * smoothstep(0.86, 0.93, st), 0.8, 0.92, 1, 1)
    light(sx, hy - 0.555, 0.0008, 0.6, 0.8, 1, 0.42)
  }

  // Tower Bridge: two stone towers on piers, each with corner turrets and a steep roof, high
  // walkways between them, the lifting road below, and blue chains sweeping down to each bank.
  if (xr < 0.46) {
    stand(WATER, 4.4)
    const ty = y - ROAD
    const tx = abs(xr - TOWER_A) < abs(xr - TOWER_B) ? xr - TOWER_A : xr - TOWER_B
    const out = xr > TOWER_B ? xr - TOWER_B - TOWER_HALF : TOWER_A - TOWER_HALF - xr
    const gap = abs(xr - (TOWER_A + TOWER_B) / 2) / ((TOWER_B - TOWER_A) / 2 - TOWER_HALF)
    const isOut = out > 0 && out < 0.19 ? 1 : 0
    const s = clamp(out / 0.19, 0, 1)
    const low = 0.014 + 0.148 * (1 - s) * (1 - s)
    const high = 0.03 + 0.142 * (1 - s)
    const web = (ty > low && ty < high ? 1 : 0) * smoothstep(0.84, 0.97, abs(sin(out * 250 + ty * 70)))
    const rod = (ty > 0 && ty < low ? 1 : 0) * smoothstep(0.11, 0.05, abs(fract(out / 0.0125) - 0.5))
    const chain = max(max(smoothstep(0.004, 0.002, abs(ty - low)), smoothstep(0.0034, 0.0017, abs(ty - high))), max(0.7 * web, 0.5 * rod))
    lay(isOut * chain, 0.42, 0.7, 1, 0.85)
    const under = -0.021 + 0.011 * (1 - gap * gap)
    const road = (isOut > 0.5 || out > 0.19 ? (ty > -0.011 ? 1 : 0) : gap < 1 ? smoothstep(under - e, under + e, ty) : 0) * smoothstep(e, -e, ty) * (out < 0.21 ? 1 : 0)
    lay(road, 0.2, 0.34, 0.52, 0.5)
    lay(road * (ty > -0.003 ? 1 : 0), 0.5, 0.72, 0.95, 0.8)
    const post = (fract(xr / 0.019) - 0.5) * 0.019
    light(post, ty - 0.006, 0.00003, 1, 0.86, 0.6, 0.7 * (out < 0.2 ? 1 : 0))
    // An abutment tower at the far end of the left side span.
    lay(box(out, ty, 0.186, 0.214, -0.05, 0.062, e), 0.5, 0.47, 0.4, 0.5)
    // The piers and the towers.
    lay((abs(tx) < 0.038 && y > WATER - e ? 1 : 0) * smoothstep(e, -e, ty), 0.45, 0.42, 0.36, 0.5)
    const flood = 1.2 - 2.2 * ty
    const stone = fract(ty / 0.048) < 0.07 ? 1.25 : 1
    const shaft = box(tx, ty, -TOWER_HALF, TOWER_HALF, 0, 0.19, e)
    lay(shaft, 0.74 * flood * stone, 0.69 * flood * stone, 0.56 * flood * stone, 0.5)
    lay(shaft * (abs(tx) < 0.011 && ty < 0.046 - abs(tx) * 1.5 ? 1 : 0), 0.06, 0.06, 0.08, 0.5)
    lay(shaft * (abs(abs(tx) - 0.012) < 0.0022 && ty > 0.062 && fract(ty / 0.048) > 0.3 && fract(ty / 0.048) < 0.78 ? 1 : 0), 0.2, 0.18, 0.17, 0.5)
    lay(box(abs(tx), ty, TOWER_HALF - 0.0055, TOWER_HALF + 0.0055, 0, 0.215, e), 0.84 * flood, 0.79 * flood, 0.66 * flood, 0.5)
    const capT = clamp((ty - 0.215) / 0.022, 0, 1)
    lay((ty > 0.215 && ty < 0.237 ? 1 : 0) * smoothstep(0.0062 * (1 - capT) + e, 0.0062 * (1 - capT) - e, abs(abs(tx) - TOWER_HALF)), 0.3, 0.37, 0.47, 0.5)
    const roofT = clamp((ty - 0.19) / 0.072, 0, 1)
    lay((ty > 0.19 && ty < 0.262 ? 1 : 0) * smoothstep(0.021 * (1 - roofT) + e, 0.021 * (1 - roofT) - e, abs(tx)), 0.2, 0.27, 0.38, 0.5)
    lay(box(tx, ty, -0.0011, 0.0011, 0.256, 0.277, e), 0.72, 0.62, 0.36, 0.5)
    lay(disc(tx, ty, 0, 0.2775, 0.0024, e), 0.86, 0.72, 0.4, 0.5)
    lay(shaft * (ty > 0.142 && ty < 0.147 ? 1 : 0), 0.9, 0.86, 0.74, 0.5)
    lay((abs(tx) < 0.038 && y > WATER - e && y < WATER + 0.007 ? 1 : 0), 0.2, 0.2, 0.2, 0.5)
    // The high walkways.
    const isWalk = gap < 1 ? 1 : 0
    const chord = max(smoothstep(0.003, 0.0014, abs(ty - 0.15)), smoothstep(0.003, 0.0014, abs(ty - 0.173)))
    const brace = (ty > 0.15 && ty < 0.173 ? 1 : 0) * max(smoothstep(0.82, 0.97, abs(sin(xr * 420 + ty * 270))), smoothstep(0.82, 0.97, abs(sin(xr * 420 - ty * 270))))
    lay(isWalk * max(chord, 0.6 * brace), 0.56, 0.8, 1, 0.9)
  }

  // The near embankment, which nothing mirrors: wet paving, a granite wall, two old lamps on
  // it, and a red telephone box.
  if (v < 0.27) {
    stand(-1, 1)
    const joint = fract(xa / 0.045 + floor(v / 0.011) * 0.5) < 0.04 || fract(v / 0.011) < 0.1 ? 0.72 : 1
    lay(v < QUAY ? 1 : 0, 0.15 * joint, 0.14 * joint, 0.16 * joint, 0.5)
    lay(v < QUAY && v > QUAY - 0.007 ? 1 : 0, 0.25, 0.24, 0.26, 0.5)
    lay(v < 0.058 ? 1 : 0, 0.06, 0.055, 0.075, 0.5)
    const dl = min(abs(xl - LAMP_L), abs(xr - LAMP_R))
    // The pool of light a lamp lays on the wall and the wet paving.
    const pool = (v < QUAY ? 1 : 0) * exp(-(dl * dl) / 0.0045) * (0.55 + 0.45 * smoothstep(0.058, 0.05, v))
    r = lit(r, 0.34 * pool)
    g = lit(g, 0.27 * pool)
    b = lit(b, 0.15 * pool)
    lay(box(dl, v, -1, 0.0075, QUAY, QUAY + 0.014, e), 0.07, 0.07, 0.08, 0.5)
    const stem = 0.0026 + 0.0022 * smoothstep(0.135, 0.108, v)
    lay((v > QUAY && v < 0.216 ? 1 : 0) * smoothstep(stem + e, stem - e, dl), 0.06, 0.06, 0.07, 0.5)
    lay(max(box(dl, v, -1, 0.013, 0.196, 0.1995, e), box(dl, v, -1, 0.006, 0.212, 0.219, e)), 0.06, 0.06, 0.07, 0.5)
    light(dl, v - 0.232, 0.0011, 1, 0.82, 0.52, 0.6)
    light(dl, v - 0.232, 0.007, 1, 0.78, 0.46, 0.16)
    lay(disc(dl, v, 0, 0.232, 0.0115, e), 1, 0.93, 0.72, 1)
    lay(box(dl, v, -1, 0.0042, 0.2425, 0.248, e), 0.06, 0.06, 0.07, 0.5)

    const kx = xl - BOX_X
    const ky = v - 0.022
    const lamplight = 0.85 + 5 * kx
    const dome = 0.086 + 0.011 * sqrt(max(1 - (kx / 0.0178) * (kx / 0.0178), 0))
    lay(box(kx, ky, -0.0195, 0.0195, -0.003, 0.005, e), 0.05, 0.05, 0.06, 0.5)
    lay((ky > 0.004 ? 1 : 0) * smoothstep(dome + e, dome - e, ky) * smoothstep(0.0178 + e, 0.0178 - e, abs(kx)), 0.66 * lamplight, 0.055 * lamplight, 0.05 * lamplight, 0.5)
    const paneX = fract((kx + 0.0126) / 0.0084)
    const paneY = fract((ky - 0.014) / 0.0098)
    lay(box(kx, ky, -0.0126, 0.0126, 0.014, 0.0728, e) * box(paneX, paneY, 0.14, 0.86, 0.14, 0.86, 0.05), 1, 0.92, 0.72, 0.95)
    lay(box(kx, ky, -0.0126, 0.0126, 0.0765, 0.0835, e), 1, 0.95, 0.82, 0.95)
    light(kx, ky - 0.045, 0.0007, 1, 0.85, 0.6, 0.28)
  }
  return vec4(r, g, b, kind)
})

// Where the pointer's umbrella keeps the rain off: 1 under it, fading once it has moved on. An
// umbrella is round overhead and leaves a long dry patch below.
const shelter: Buffer = buffer({ scale: 0.1, float: 16, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const was = shelter.sample(p.uv)
  let s = first ? 0 : was.x * exp(-dt * 2.2)
  const qx = p.uv.x * wide
  const qy = p.uv.y
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.2, 0, 1) * (finger.gone > 0 ? 0 : 1)
    const dx = qx - finger.at.x / size.y
    const dy = qy - finger.at.y / size.y
    const down = dy < 0 ? dy * 0.42 : dy * 1.3
    s = max(s, here * exp(-(dx * dx + down * down) / 0.0042))
  }
  return vec4(s, 0, 0, 1)
})

// The bell. The first texel keeps when it last struck (x), when the birds last took off (y),
// and 1 once the count has begun (w); the second keeps how many times it has struck (x).
const bell: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = bell.at(vec2(0, 0))
  const count = bell.at(vec2(1, 0))
  const isNew = first || was.w < 0.5
  let pressed = 0
  for (const finger of pointers) {
    pressed = finger.down > 0.5 && finger.age < 0.1 ? 1 : pressed
  }
  // Without a press: once every STORY seconds.
  const beat = mod(time, STORY)
  const isCue = beat >= CUE && beat - dt < CUE
  const isStruck = !isNew && ((pressed > 0.5 && time - was.x > 1.2) || (isCue && time - was.x > 6))
  const isOff = isStruck && time - was.y > FLIGHT
  const isCount = p.cell.x > 0.5
  return vec4(
    isCount ? (isNew ? 0 : count.x + (isStruck ? 1 : 0)) : isNew ? -99 : isStruck ? time : was.x,
    isCount ? 0 : isNew ? -99 : isOff ? time : was.y,
    0,
    1,
  )
})

const night = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide

  const here = city.sample(vec2(u, v))
  const sea = clamp(-here.w, 0, 1)
  const own = clamp(here.w * 2 - 1, 0, 1)
  // 1 where nothing near stands in the way: the lamps, the wall, and the telephone box do.
  const clear = v > 0.27 || here.w < 0.2 ? 1 : 0
  let r = here.x
  let g = here.y
  let b = here.z
  const shine = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }
  const paint = (m: number, cr: number, cg: number, cb: number) => {
    const k = clamp(m, 0, 1)
    r = mix(r, cr, k)
    g = mix(g, cg, k)
    b = mix(b, cb, k)
  }
  const dry = shelter.sample(vec2(u, v)).x
  const rang = bell.at(vec2(0, 0))
  const since = time - rang.x
  const flown = time - rang.y

  // Lamps and lit windows waver a little.
  const waver = 0.9 + 0.1 * sin(time * 1.9 + xa * 31 + sin(time * 0.7 + xa * 7) * 2)
  const lamplit = mix(1, waver, own)
  r = r * lamplit
  g = g * lamplit
  b = b * lamplit

  if (v < WATER + 0.004 && v > QUAY - 0.006) {
    // The river breaks what it mirrors into ripples that widen toward the viewer, and calms
    // under the umbrella.
    const depth = max(WATER - v, 0)
    const calmed = 1 - 0.85 * dry
    const ripple = (sin(v * 360 + time * 1.6 + xa * 6) * 0.0011 + sin(v * 131 - time * 1.1 + xa * 12) * 0.0019) * (1 + depth * 14) * calmed
    const swell = 0.0013 * sin(v * 64 - time * 0.7 + xa * 3) * (1 + depth * 6) * calmed
    const bent = city.sample(vec2(u + ripple / wide, v + swell))
    const isSea = sea * clamp(-bent.w, 0, 1)
    r = mix(r, bent.x, isSea)
    g = mix(g, bent.y, isSea)
    b = mix(b, bent.z, isSea)
    const roll = sin((v * 230) / (1 + depth * 4.5) + sin(xa * 9 + time * 0.3) * 1.3 - time * 0.7) * sin((v * 90) / (1 + depth * 2.5) + xa * 4.7 + time * 0.5)
    const ruffle = 1 + 0.1 * sea * roll * calmed
    r = r * ruffle
    g = g * ruffle
    b = b * ruffle
    // Rain rings: one to a patch of water, opening and fading.
    const cx = xa / (0.03 + depth * 0.05)
    const cy = v / (0.011 + depth * 0.018)
    const ix = floor(cx)
    const iy = floor(cy)
    const h1 = hash(ix, iy)
    const h2 = hash(iy + 7, ix + 3)
    const life = fract(time * (0.45 + 0.4 * h1) + h2 * 7)
    const dx = fract(cx) - 0.3 - 0.4 * h2
    const dy = fract(cy) - 0.3 - 0.4 * hash(ix + 5, iy + 9)
    const ring = smoothstep(0.05, 0, abs(sqrt(dx * dx + dy * dy) - 0.27 * life)) * (1 - life) * (1 - dry)
    const glint = 0.3 * r + 0.5 * g + 0.2 * b
    shine(sea * ring * (0.1 + 1.1 * glint), 0.8, 0.86, 1)
    // The bell's ring of light, running out over the water from the foot of the tower.
    const reach = sqrt((xl - BEN_X) * (xl - BEN_X) + (depth / 0.4) * (depth / 0.4))
    const front = reach - 0.11 * since
    const wave = exp(-(front * front) / 0.0009) * exp(-since / 2.8) * (since > 0 && since < 9 ? 1 : 0)
    shine(0.8 * sea * wave, 1, 0.82, 0.5)
  }

  // A river boat passes now and then, its windows lit and their light on the water under it.
  if (v > 0.165 && v < 0.25) {
    const qx = xa - wide - 0.25 + 0.03 * mod(time + 119.7, 130)
    const qy = v - 0.188 - 0.0012 * sin(time * 0.9)
    const hullTop = 0.012 * smoothstep(-0.088, -0.068, qx)
    const hull = clear * (abs(qx) < 0.088 && qy > 0 ? 1 : 0) * smoothstep(hullTop + e, hullTop - e, qy)
    paint(hull, 0.08, 0.085, 0.11)
    paint(hull * (qy > 0.0085 ? 1 : 0), 0.75, 0.78, 0.82)
    const cabin = clear * box(qx, qy, -0.06, 0.066, 0.012, 0.03, e)
    paint(cabin, 0.1, 0.11, 0.14)
    const glass = fract((qx + 0.06) / 0.009)
    paint(cabin * (glass > 0.15 && glass < 0.85 && qy > 0.016 && qy < 0.027 ? 1 : 0), 1, 0.9, 0.62)
    paint(clear * box(qx, qy, -0.064, 0.07, 0.03, 0.0325, e), 0.8, 0.82, 0.86)
    const under = sea * clear * (qy < 0 && abs(qx) < 0.066 ? 1 : 0) * exp(qy * 38) * (0.55 + 0.45 * sin(qy * 900 + time * 3 + qx * 60))
    shine(0.5 * under, 1, 0.85, 0.55)
  }

  // A red double-decker crosses Westminster Bridge, behind its lamps.
  if (v > DECK - 0.004 && v < DECK + 0.04 && xl < 0.17) {
    const bx = xa + 0.08 - 0.0125 * mod(time + 9.3, 60)
    const by = v - DECK - 0.001
    const lx = (fract((xa + SHIFT) / SPAN + 0.5) - 0.5) * SPAN
    const seen = (xl < 0.158 ? 1 : 0) * (abs(lx) < 0.0016 && by < 0.023 ? 0 : 1) * (abs(lx) < 0.0095 && by > 0.017 && by < 0.031 ? 0 : 1)
    const body = seen * box(bx, by, -0.032, 0.032, 0.0025, 0.0315, e)
    paint(body, 0.74, 0.07, 0.055)
    paint(body * (by > 0.029 ? 1 : 0), 0.5, 0.05, 0.045)
    const win = fract((bx + 0.032) / 0.008)
    const isGlass = win > 0.16 && win < 0.84 ? 1 : 0
    paint(body * isGlass * (by > 0.0195 && by < 0.0265 ? 1 : 0), 1, 0.9, 0.62)
    paint(body * isGlass * (by > 0.008 && by < 0.0155 && bx < 0.024 ? 1 : 0), 1, 0.88, 0.58)
    paint(seen * max(disc(bx, by, -0.02, 0.0035, 0.0036, e), disc(bx, by, 0.02, 0.0035, 0.0036, e)), 0.03, 0.03, 0.035)
    shine(seen * exp(-((bx - 0.034) * (bx - 0.034) + (by - 0.006) * (by - 0.006)) / 0.00003), 1, 0.95, 0.8)
  }

  // A black cab crosses Tower Bridge, out of sight while it is inside a tower.
  if (xr < 0.46 && v > ROAD - 0.002 && v < ROAD + 0.022) {
    const cx = xr + 0.04 - 0.021 * mod(time + 24.6, 40)
    const cy = v - ROAD
    const seen = abs(xr - TOWER_A) < TOWER_HALF + 0.004 || abs(xr - TOWER_B) < TOWER_HALF + 0.004 ? 0 : 1
    const top = 0.0125 - 0.0045 * smoothstep(0.004, 0.014, abs(cx - 0.001))
    const cab = seen * (abs(cx) < 0.0155 && cy > 0.001 ? 1 : 0) * smoothstep(top + e, top - e, cy)
    paint(cab, 0.035, 0.035, 0.045)
    paint(cab * (cy > 0.007 && cy < 0.0105 && abs(cx) < 0.0075 ? 1 : 0), 0.35, 0.4, 0.5)
    shine(seen * exp(-(cx * cx + (cy - 0.0145) * (cy - 0.0145)) / 0.000004), 1, 0.7, 0.2)
    shine(seen * exp(-((cx - 0.0165) * (cx - 0.0165) + (cy - 0.005) * (cy - 0.005)) / 0.000012), 1, 0.95, 0.85)
    shine(seen * 0.7 * exp(-((cx + 0.016) * (cx + 0.016) + (cy - 0.005) * (cy - 0.005)) / 0.000008), 1, 0.15, 0.1)
  }

  // The Eye's capsules, going round very slowly.
  if (xl > -0.19 && xl < 0.15 && v > 0.425 && v < 0.69) {
    const kx = xl - EYE_X
    const ky = v - EYE_Y
    const kd = sqrt(kx * kx + ky * ky)
    const along = (fract((atan(ky, kx) / 6.2832) * 32 + time * 0.012) - 0.5) * 0.19635 * kd
    const off = kd - EYE_R - 0.0055
    shine(exp(-(along * along + off * off) / 0.000014), 0.8, 0.92, 1)
  }

  // The clock: its hands at the real time, and the warm flare when the bell strikes.
  if (abs(xl - BEN_X) < 0.13 && v > 0.5 && v < 0.8) {
    const tx = xl - BEN_X
    const fy = v - FACE_Y
    const toll = since > 0 ? exp(-since / 1.5) : 0
    shine(0.75 * toll * exp(-(tx * tx + fy * fy) / 0.003), 1, 0.76, 0.4)
    if (abs(tx) < 0.024 && abs(fy) < 0.024) {
      const hand = (hx: number, hy: number, reach: number, thick: number) => {
        const long = sqrt(hx * hx + hy * hy) + 0.001
        const tipX = (reach * hx) / long
        const tipY = (reach * hy) / long
        const t = clamp((tx * tipX + fy * tipY) / (reach * reach), 0, 1)
        return smoothstep(thick + e, thick - e, sqrt((tx - tipX * t) * (tx - tipX * t) + (fy - tipY * t) * (fy - tipY * t)))
      }
      paint(max(max(hand(hands.hourX, hands.hourY, 0.0098, 0.0019), hand(hands.minuteX, hands.minuteY, 0.0158, 0.0013)), disc(tx, fy, 0, 0, 0.0022, e)), 0.07, 0.055, 0.05)
    }
  }

  // The birds the bell sends up: off the belfry one after another, round, and back.
  if (xl > -0.14 && xl < 0.56 && v > 0.52) {
    for (let i = 0; i < 5; i++) {
      const s = clamp((flown - 0.35 * i) / (FLIGHT - 1.6), 0, 1)
      const isUp = s > 0 && s < 1 ? 1 : 0
      const turn = 6.2832 * s
      const way = mod(i, 2) < 0.5 ? 1 : -1
      const px = BEN_X + way * (0.1 + 0.03 * i) * 0.5 * (1 - cos(turn)) + 0.01 * sin(turn * 3 + i)
      const py = PERCH + (0.055 + 0.011 * i) * sin(turn) + 0.035 * sin(3.1416 * s)
      const flap = sin(time * 8.5 + i * 2.1)
      const wing = dseg(abs(xl - px), v - py, 0, 0, 0.008, 0.004 * flap + 0.0008)
      paint(0.9 * isUp * smoothstep(0.0014 + e, 0.0014 - e, wing), 0.86, 0.82, 0.74)
    }
  }

  // Rain, in three depths, showing most against the lights; none under the umbrella.
  const fall = (scale: number, speed: number, slant: number, seed: number) => {
    const rx = (xa + v * slant) * scale
    const col = floor(rx)
    const drop = fract(v * scale * 0.085 + time * speed * (0.8 + 0.4 * hash(col, seed + 2.3)) + hash(col, seed + 5.1) * 9)
    return (hash(col, seed) > 0.45 ? 1 : 0) * smoothstep(0.09, 0.03, abs(fract(rx) - 0.5)) * smoothstep(0, 0.06, drop) * smoothstep(0.34, 0.2, drop)
  }
  const rain = fall(64, 5, 0.13, 1.7) + 0.7 * fall(104, 4.2, 0.1, 4.1) + 0.45 * fall(168, 3.4, 0.08, 7.9)
  const bright = 0.3 * r + 0.5 * g + 0.2 * b
  // The rain the umbrella sheds runs off its edge, so it falls thicker just outside.
  const runoff = smoothstep(0.08, 0.3, dry) * smoothstep(0.62, 0.38, dry)
  const streak = rain * (1 - dry) * (1 + 1.8 * runoff) * (0.05 + 0.6 * bright)
  shine(streak, 0.75, 0.8, 0.9)

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.74 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ox = u - 0.5
  const oy = v - 0.5
  const frame = calm * (1 - 0.28 * (ox * ox + oy * oy))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp((b + 0.02 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [city, shelter, bell, night] })

// Great Wall Live. The Great Wall of China at dusk in autumn. Right of the chat a watchtower in
// gray brick stands close by, with arched windows, battlements, and red lanterns in its windows,
// and the wall's stepped walkway runs down from its door toward you between two parapets. Left of
// the chat the wall climbs a steep ridge to a far tower in front of a large rising moon, a twisted
// pine leans in from the corner, and cranes fly past. Between them the wall runs from ridge to
// ridge and tower to tower into blue haze, with red and gold trees on the slopes and mist lying in
// the valleys, under a sky that goes from ember at the horizon to indigo with stars.
// The pointer parts the mist and makes the lanterns near it flare. A press lights the signal fire
// on the watchtower nearest to it, and the towers along the wall answer one after another, burn
// for a while, and die down. Now and then the near tower lights its fire without any help.
// "land" draws what holds still, once; "signal" remembers the last two times a fire was lit and
// at which tower; "cues" works out, once a frame, where each tower's fire is, how high it burns,
// and what the pointer is doing; the picture adds what moves.
import { abs, buffer, clamp, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights are parts of the window from its foot; widths are in window heights.
// The moon: how far right of the sidebar's edge, how high, and how big.
const MOON_X = 0.15
const MOON_Y = 0.725
const MOON_R = 0.088
// The near watchtower: its middle from the right edge, half its width at the foot, where it
// stands, and the top of its wall under the battlements.
const NEAR = 0.13
const HALF = 0.085
const FOOT = 0.3
const TOP = 0.62
// The height the walkway's edges run to, a little over the tower's foot.
const VANISH = 0.33
// Seconds between one tower's fire and the next one's, how long a fire burns, how long it takes
// to die, how often the near tower lights up by itself, and when in that round it does.
const DELAY = 0.9
const BURN = 15
const FADE = 5
const STORY = 150
const CUE = 21

// The watchtowers along the wall, nearest first. x: where it stands (above 0, from the sidebar's
// edge; below 0, from the right edge). y: which ridge it is on (0 the near tower, 1 the middle
// ridge, 2 and 3 the far ones). z: half its width. w: its height.
const TOWERS = 9
const POST = table([
  [-0.13, 0, 0.085, 0.32],
  [-0.47, 1, 0.014, 0.036],
  [-0.8, 1, 0.012, 0.03],
  [0.45, 1, 0.012, 0.03],
  [0.15, 1, 0.02, 0.054],
  [0.56, 2, 0.008, 0.02],
  [-0.62, 2, 0.008, 0.02],
  [-0.33, 3, 0.005, 0.013],
  [0.72, 3, 0.005, 0.013],
])

// The pine: each limb from one end to the other (from the sidebar's edge, and up from the foot of
// the window), and how thick it is at each end.
const LIMBS = 16
const BOUGH = table([
  [-0.05, -0.02, -0.03, 0.11],
  [-0.03, 0.11, 0.0, 0.21],
  [0.0, 0.21, -0.012, 0.3],
  [-0.012, 0.3, 0.022, 0.38],
  [0.022, 0.38, 0.016, 0.45],
  [0.0, 0.21, 0.055, 0.238],
  [0.055, 0.238, 0.105, 0.232],
  [-0.012, 0.3, -0.065, 0.328],
  [-0.065, 0.328, -0.115, 0.322],
  [0.022, 0.38, 0.075, 0.408],
  [0.075, 0.408, 0.122, 0.402],
  [0.016, 0.45, -0.018, 0.488],
  [-0.018, 0.488, -0.062, 0.492],
  [0.016, 0.45, 0.048, 0.492],
  [-0.03, 0.11, -0.075, 0.135],
  [0.016, 0.45, 0.01, 0.52],
])
const GIRTH = table([
  [0.021, 0.017, 0, 0],
  [0.017, 0.014, 0, 0],
  [0.014, 0.012, 0, 0],
  [0.012, 0.009, 0, 0],
  [0.009, 0.006, 0, 0],
  [0.008, 0.005, 0, 0],
  [0.005, 0.003, 0, 0],
  [0.007, 0.005, 0, 0],
  [0.005, 0.003, 0, 0],
  [0.006, 0.004, 0, 0],
  [0.004, 0.0025, 0, 0],
  [0.005, 0.0035, 0, 0],
  [0.0035, 0.002, 0, 0],
  [0.004, 0.0025, 0, 0],
  [0.006, 0.003, 0, 0],
  [0.004, 0.002, 0, 0],
])
// Its pads of needles: the middle of each, and half its width and height.
const PADS = 8
const PAD = table([
  [0.105, 0.24, 0.058, 0.017],
  [-0.115, 0.33, 0.052, 0.016],
  [0.125, 0.41, 0.052, 0.016],
  [-0.058, 0.499, 0.05, 0.016],
  [0.052, 0.499, 0.036, 0.013],
  [0.008, 0.527, 0.034, 0.012],
  [-0.082, 0.142, 0.04, 0.013],
  [0.045, 0.262, 0.03, 0.01],
])

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
// 1 inside a box, 0 outside, soft over `e` at the edge.
const box = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, e: number) =>
  smoothstep(x0 - e, x0 + e, x) * smoothstep(x1 + e, x1 - e, x) * smoothstep(y0 - e, y0 + e, y) * smoothstep(y1 + e, y1 - e, y)
// How far outside a limb a spot is (below 0 inside): a line from a to b, `ra` thick at a and
// `rb` thick at b.
const limb = (x: number, y: number, ax: number, ay: number, bx: number, by: number, ra: number, rb: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
  const qx = px - dx * h
  const qy = py - dy * h
  return sqrt(qx * qx + qy * qy) - mix(ra, rb, h)
}
// How far outside a round-headed opening a spot is (below 0 inside). `ax` is how far the spot is
// from the opening's middle; the opening is 2w wide, stands on y0, and its head starts at ys.
const arch = (ax: number, y: number, w: number, y0: number, ys: number) => {
  const dy = max(y - ys, 0)
  return max(max(ax - w, y0 - y), sqrt(ax * ax + dy * dy) - w)
}
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))

// Tree tops seen from far off, in staggered rows: which of four colors the one over a spot is
// (the whole part of the answer) and how much light that spot of it gets (the rest, 0 between
// trees).
const crown = (x: number, y: number, cw: number, seed: number) => {
  const j = floor(y / (cw * 0.8))
  const gx = x / cw + 0.5 * mod(j, 2) + seed
  const i = floor(gx)
  const h = hash(i + seed * 7.1, j + seed * 3.3)
  const dx = gx - i - 0.5 - 0.36 * (h - 0.5)
  const dy = y / (cw * 0.8) - j - 0.5 - 0.3 * (fract(h * 31.7) - 0.5)
  const rad = 0.5 + 0.16 * fract(h * 17.3)
  const mask = smoothstep(rad + 0.08, rad - 0.14, sqrt(dx * dx + dy * dy))
  return floor(h * 3.999) + 0.99 * mask * (0.42 + 0.58 * smoothstep(-0.45, 0.35, dy - 0.3 * dx))
}

// The lines of the ridges, far to near. Each is given two ways, measured from the sidebar's edge
// (xl) and from the right edge (xr), so that what stands beside the chat keeps its place in a
// window of any width; `s` goes from the one to the other behind the chat.
const farA = (xl: number, xr: number, s: number) => mix(0.43 + 0.03 * sin(xl * 3.1 + 0.5) + 0.016 * sin(xl * 7.3 + 1.9), 0.425 + 0.034 * sin(xr * 2.7 + 2.2) + 0.015 * sin(xr * 8.1 + 0.3), s)
const farB = (xl: number, xr: number, s: number) => mix(0.385 + 0.045 * sin(xl * 2.3 + 0.4) + 0.02 * sin(xl * 6.1 + 0.9) + 0.007 * sin(xl * 17), 0.385 + 0.045 * sin(xr * 2.9 + 1) + 0.018 * sin(xr * 6.7 + 2.7) + 0.007 * sin(xr * 15 + 1), s)
const farC = (xl: number, xr: number, s: number) => mix(0.335 + 0.05 * sin(xl * 2 + 5.2) + 0.022 * sin(xl * 5.3 + 1.1) + 0.007 * sin(xl * 13.7), 0.335 + 0.045 * sin(xr * 2.4 + 0.6) + 0.02 * sin(xr * 5.9 + 0.4) + 0.007 * sin(xr * 14.3 + 2), s)
const midD = (xl: number, xr: number, s: number) => mix(0.225 + 0.3 * exp(-((xl - 0.15) * (xl - 0.15)) / 0.02) + 0.13 * exp(-((xl - 0.36) * (xl - 0.36)) / 0.03) + 0.1 * exp(-((xl + 0.07) * (xl + 0.07)) / 0.012) + 0.012 * sin(xl * 11 + 0.7) + 0.006 * sin(xl * 29 + 1), 0.25 + 0.035 * sin(xr * 3.3 + 0.8) + 0.015 * sin(xr * 8.7 + 2), s)
const nearE = (xl: number, xr: number, s: number) => mix(0.13 + 0.045 * sin(xl * 2.6 + 1.3) + 0.012 * sin(xl * 9.1), 0.15 + 0.16 * exp(-((xr - NEAR) * (xr - NEAR)) / 0.035) + 0.012 * sin(xr * 6 + 1), s)

// Whether a tower is there at all: in a narrow window, one measured from the far edge would land
// on top of another, so it is left out.
const stands = (k: number, wide: number) => {
  const t = POST.at(k)
  return t.x > 0 ? (0.165 + t.x / wide < 0.66 ? 1 : 0) : 1 + t.x / wide > 0.4 ? 1 : 0
}
// Everything that holds still. x, y, z: its color. w: below 0, open sky; from 0 to 1, land, and
// how much it shines by its own light; from 2 to 3, the same for what stands close by, which the
// mist does not cover.
const land = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const s = smoothstep(0.42, 0.6, u)
  // How much of the afterglow a place gets: most right of the middle, least on the moon's side.
  const west = exp(-((xr - 0.45) * (xr - 0.45)) / 0.7)

  // The sky: ember at the horizon, then rose, violet, and indigo overhead, cooler on the moon's
  // side.
  const k1 = smoothstep(0.38, 0.5, v)
  const k2 = smoothstep(0.5, 0.64, v)
  const k3 = smoothstep(0.64, 0.82, v)
  const k4 = smoothstep(0.82, 1, v)
  const cool = (1 - west) * (1 - k3)
  let r = mix(mix(mix(mix(0.98, 0.66, k1), 0.3, k2), 0.075, k3), 0.02, k4) * (1 - 0.42 * cool)
  let g = mix(mix(mix(mix(0.46, 0.24, k1), 0.15, k2), 0.07, k3), 0.03, k4) * (1 - 0.2 * cool)
  let b = mix(mix(mix(mix(0.17, 0.33, k1), 0.38, k2), 0.22, k3), 0.11, k4) + 0.08 * cool
  let shine = -1
  // Paint: a new color laid over what is there, where `m` is 1.
  const put = (m: number, cr: number, cg: number, cb: number, cs: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
    shine = mix(shine, cs, m)
  }
  // A slope's color, warmer where the afterglow reaches and bluer on the moon's side.
  const hill = (m: number, cr: number, cg: number, cb: number) => put(m, cr * (0.7 + 0.3 * west), cg * (0.86 + 0.14 * west), cb * (1.12 - 0.12 * west), 0)
  // Light added to what is there.
  const glow = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  // Long thin clouds low in the sky, lit from under.
  const streak = smoothstep(0.55, 1, 0.5 + 0.5 * sin(xa * 2.6 + sin(v * 31 + xa * 1.7) * 0.8 + v * 40)) * smoothstep(0.44, 0.52, v) * smoothstep(0.7, 0.58, v)
  glow(0.2 * streak, 1, 0.5, 0.36)
  // The moon's light in the air, the stars away from it, and the moon with its gray seas, a
  // little gold because it has only just risen.
  const mx = xl - MOON_X
  const my = v - MOON_Y
  const fromMoon = sqrt(mx * mx + my * my)
  const air = 0.22 * exp(-(fromMoon * fromMoon) / 0.1) + 0.3 * exp(-(fromMoon * fromMoon) / 0.018)
  glow(air, 1, 0.88, 0.66)
  const sx = xa / 0.021
  const sy = v / 0.021
  const sdx = fract(sx) - 0.2 - 0.6 * hash(floor(sx) + 3.1, floor(sy))
  const sdy = fract(sy) - 0.2 - 0.6 * hash(floor(sx), floor(sy) + 7.7)
  const star = (hash(floor(sx), floor(sy)) > 0.94 ? 1 : 0) * smoothstep(0.0017, 0.0004, sqrt(sdx * sdx + sdy * sdy) * 0.021) * (0.3 + 0.7 * hash(floor(sx) + 9.2, floor(sy) + 1.3))
  glow(star * smoothstep(0.56, 0.74, v) * (1 - clamp(air * 2.4, 0, 1)), 0.85, 0.86, 1)
  const seas = smoothstep(0.05, 0.8, sin(mx * 37 + 1.2) * sin(my * 31 + 0.4) + 0.4 * sin(mx * 83 + my * 47 + 2))
  const rim = 1 - 0.2 * (fromMoon / MOON_R) * (fromMoon / MOON_R)
  const moon = smoothstep(MOON_R + e, MOON_R - e, fromMoon)
  r = mix(r, mix(1, 0.86, 0.6 * seas) * rim, moon)
  g = mix(g, mix(0.94, 0.75, 0.6 * seas) * rim, moon)
  b = mix(b, mix(0.8, 0.58, 0.6 * seas) * rim, moon)

  // The ridges here, and how steep the three that carry the wall are.
  const ra = farA(xl, xr, s)
  const rb = farB(xl, xr, s)
  const rc = farC(xl, xr, s)
  const rd = midD(xl, xr, s)
  const re = nearE(xl, xr, s)
  const steepC = (farC(xl + 0.004, xr - 0.004, s) - rc) / 0.004
  const steepD = (midD(xl + 0.004, xr - 0.004, s) - rd) / 0.004
  const steepE = (nearE(xl + 0.004, xr - 0.004, s) - re) / 0.004
  // The wall along each: taller where the ridge is steep, with notches along its top.
  const topB = rb + 0.0042
  const topC = rc + 0.0075 * sqrt(1 + steepC * steepC) * (fract(xa / 0.0075) < 0.56 ? 1 : 0.76)
  const topD = rd + 0.017 * sqrt(1 + steepD * steepD) * (fract(xa / 0.0125) < 0.56 ? 1 : 0.74)
  // The near wall leaves the tower's side, runs down its hill, and goes over the crest out of
  // sight.
  const leaving = smoothstep(0.66, 0.34, xr) * (xr > NEAR + HALF ? 1 : 0)
  const topE = re + 0.03 * leaving * sqrt(1 + steepE * steepE) * (fract(xa / 0.021) < 0.56 ? 1 : 0.76)

  // Four ranges into the haze, each paler at its foot where the mist lies, with the wall a thin
  // line along the far ones.
  hill(smoothstep(ra + e, ra - e, v), mix(0.56, 0.78, smoothstep(ra, ra - 0.07, v)), mix(0.27, 0.4, smoothstep(ra, ra - 0.07, v)), mix(0.31, 0.36, smoothstep(ra, ra - 0.07, v)))
  hill(smoothstep(topB + e, topB - e, v), 0.5, 0.31, 0.43)
  hill(smoothstep(rb + e, rb - e, v), mix(0.35, 0.56, smoothstep(rb, rb - 0.08, v)), mix(0.2, 0.32, smoothstep(rb, rb - 0.08, v)), mix(0.36, 0.42, smoothstep(rb, rb - 0.08, v)))
  hill(smoothstep(topC + e, topC - e, v), 0.3, 0.215, 0.37)
  hill(smoothstep(topC + e, topC - e, v) * smoothstep(topC - 0.0028 - e, topC - 0.0028 + e, v), 0.66, 0.43, 0.45)
  hill(smoothstep(rc + e, rc - e, v), mix(0.2, 0.38, smoothstep(rc, rc - 0.09, v)), mix(0.14, 0.26, smoothstep(rc, rc - 0.09, v)), mix(0.32, 0.43, smoothstep(rc, rc - 0.09, v)))

  // The middle ridge: its wall, lit along the top, and red and gold trees down its slope, dim
  // on the side away from the afterglow, with the moon along the crest beside it.
  hill(smoothstep(topD + e, topD - e, v), 0.27, 0.24, 0.38)
  hill(smoothstep(topD + e, topD - e, v) * smoothstep(topD - 0.004 - e, topD - 0.004 + e, v), 0.82, 0.6, 0.56)
  const frill = 0.004 * (sin(xa * 173) + sin(xa * 97 + 1.3))
  const c1 = crown(xa, v, 0.016, 0)
  const c2 = crown(xa + 0.0061, v + 0.0052, 0.019, 2.7)
  const cd = fract(c1) >= fract(c2) ? c1 : c2
  const th = floor(cd)
  const lightD = (0.05 + 0.36 * fract(cd)) * (0.55 + 0.45 * west)
  const mistD = 0.8 * smoothstep(rd - 0.03, rd - 0.17, v)
  const moonlit = 0.2 * smoothstep(rd - 0.03, rd, v) * exp(-((xl - 0.15) * (xl - 0.15)) / 0.06)
  hill(
    smoothstep(rd + frill + e, rd + frill - e, v),
    mix((th < 0.5 ? 0.78 : th < 1.5 ? 0.95 : th < 2.5 ? 0.98 : 0.2) * lightD, 0.24, mistD) + moonlit * 0.5,
    mix((th < 0.5 ? 0.15 : th < 1.5 ? 0.42 : th < 2.5 ? 0.68 : 0.3) * lightD, 0.18, mistD) + moonlit * 0.56,
    mix((th < 0.5 ? 0.1 : th < 1.5 ? 0.1 : th < 2.5 ? 0.2 : 0.18) * lightD, 0.34, mistD) + moonlit * 0.8,
  )

  // The near slopes, the same trees closer to, and the wall that leaves the tower's side.
  hill(smoothstep(topE + e, topE - e, v) * leaving, 0.17, 0.15, 0.27)
  hill(smoothstep(topE + e, topE - e, v) * smoothstep(topE - 0.006 - e, topE - 0.006 + e, v) * leaving, 0.72, 0.46, 0.4)
  const frillE = 0.007 * (sin(xa * 91) + sin(xa * 53 + 2.1))
  const n1 = crown(xa, v, 0.03, 5.3)
  const n2 = crown(xa + 0.011, v + 0.0097, 0.036, 9.1)
  const ne = fract(n1) >= fract(n2) ? n1 : n2
  const nh = floor(ne)
  const lightE = (0.045 + 0.5 * fract(ne)) * (0.6 + 0.4 * west) * (0.5 + 0.5 * smoothstep(re - 0.16, re, v))
  hill(
    smoothstep(re + frillE + e, re + frillE - e, v),
    (nh < 0.5 ? 0.8 : nh < 1.5 ? 0.97 : nh < 2.5 ? 1 : 0.18) * lightE,
    (nh < 0.5 ? 0.13 : nh < 1.5 ? 0.4 : nh < 2.5 ? 0.66 : 0.28) * lightE,
    (nh < 0.5 ? 0.09 : nh < 1.5 ? 0.08 : nh < 2.5 ? 0.16 : 0.16) * lightE,
  )

  // The far watchtowers, each on its ridge and behind the ridges in front of it: a block with
  // notches along its top and lit windows.
  for (let k = 1; k < TOWERS; k++) {
    const t = POST.at(k)
    const tu = t.x > 0 ? 0.165 + t.x / wide : 1 + t.x / wide
    const txl = (tu - 0.165) * wide
    const txr = (1 - tu) * wide
    const ts = smoothstep(0.42, 0.6, tu)
    const base = t.y < 1.5 ? midD(txl, txr, ts) : t.y < 2.5 ? farC(txl, txr, ts) : farB(txl, txr, ts)
    const dx = xa - tu * wide
    const up = v - base
    const notch = abs(fract(dx / (t.z * 0.667) + 0.5) - 0.5) < 0.3 ? 1 : 0
    const body = max(box(dx, up, -t.z, t.z, -0.012, t.w, e), box(dx, up, -t.z, t.z, t.w - 0.001, t.w + 0.3 * t.z, e) * notch)
    const seen = stands(k, wide) * (t.y < 1.5 ? (v > topE ? 1 : 0) : t.y < 2.5 ? (v > topD && v > topE ? 1 : 0) : v > topC && v > topD && v > topE ? 1 : 0)
    const tone = t.y < 1.5 ? 1 : t.y < 2.5 ? 1.7 : 2.6
    const moonside = smoothstep(-t.z, t.z, -dx)
    hill(body * seen, 0.105 * tone * (1 + 0.5 * moonside), 0.092 * tone * (1 + 0.6 * moonside), 0.17 * tone * (0.8 + 0.5 * moonside))
    // Two small arched windows on the nearer towers, one on the far ones.
    const pane = t.y < 1.5 ? arch(abs(abs(dx) - 0.42 * t.z), up, 0.2 * t.z, 0.52 * t.w, 0.68 * t.w) : arch(abs(dx), up, 0.3 * t.z, 0.45 * t.w, 0.62 * t.w)
    put(smoothstep(e, -e, pane) * seen, 1, 0.66, 0.3, 0.9)
    glow(0.3 * exp(-(dx * dx + (up - 0.6 * t.w) * (up - 0.6 * t.w)) / (t.z * t.z * 1.6)) * seen, 1, 0.55, 0.2)
  }

  if (xr < 0.86 && v < 0.72) {
    // The walkway down from the tower's door, drawn the way it narrows with distance: stone
    // steps between two parapets with notches along their tops.
    const t = VANISH - v
    if (v < FOOT + 0.002 && t > 0.03) {
      const hw = 0.036 + 0.75 * (t - 0.03)
      const c = NEAR + 0.45 * (t - 0.03) * sqrt(t - 0.03)
      const ax = xr - c
      const away = 1 / t
      const pw = 0.3 * hw * (fract(away / 1.2) < 0.6 ? 1 : 0.62)
      const out = abs(ax) - hw
      const near = smoothstep(0.03, 0.33, t)
      // The parapets: the left one catches the afterglow, the right one the moon.
      const wallIn = smoothstep(-e, e, out) * smoothstep(pw + e, pw - e, out)
      const course = 1 - 0.22 * smoothstep(0.78, 1, fract((out / (0.3 * hw)) * 5)) - 0.14 * smoothstep(0.86, 1, fract(away * 2.5 + 0.5 * floor((out / (0.3 * hw)) * 5)))
      const cap = smoothstep(pw * 0.8 - e, pw * 0.8 + e, out)
      put(wallIn, (ax > 0 ? 0.36 : 0.15) * course * (1 + 0.5 * cap), (ax > 0 ? 0.22 : 0.16) * course * (1 + 0.5 * cap), (ax > 0 ? 0.22 : 0.28) * course * (1 + 0.4 * cap), 2)
      // The steps: a dark riser to each, paler treads, and joints between the stones.
      const step = fract(away * 2)
      const stone = 0.82 + 0.18 * hash(floor(away * 2), floor((ax / hw) * 3 + 0.5 * floor(away * 2)))
      const joint = 1 - 0.3 * smoothstep(0.9, 1, fract((ax / hw) * 3 + 0.5 * floor(away * 2)))
      const tread = stone * joint * (0.55 + 0.45 * smoothstep(0.02, 0.2, step)) * (1.25 - 0.5 * near)
      put(smoothstep(e, -e, out), 0.27 * tread, 0.23 * tread, 0.3 * tread, 2)
      // Warm light out of the door, down the first of the steps.
      glow(0.55 * smoothstep(e, -e, out) * exp(-((t - 0.03) * (t - 0.03)) / 0.0016), 1, 0.56, 0.22)
    }

    // The near watchtower. `m` is how far a spot is left of its middle.
    const m = xr - NEAR
    const rise = clamp((v - FOOT) / (TOP - FOOT), 0, 1)
    const half = mix(HALF, HALF - 0.008, rise)
    if (m > -0.1 && m < 0.14 && v > FOOT - 0.01) {
      const course = 1 - 0.2 * smoothstep(0.8, 1, fract(v / 0.012))
      const bond = 1 - 0.14 * smoothstep(0.9, 1, fract(m / 0.03 + 0.5 * floor(v / 0.012)))
      const block = 0.88 + 0.12 * hash(floor(m / 0.03 + 0.5 * floor(v / 0.012)), floor(v / 0.012))
      const tone = course * bond * block
      const moonward = smoothstep(-HALF, HALF, m)
      // Its left side, turned to the moon, seen a little from the walkway.
      const q = (m - half) / 0.04
      const side = (q > 0 && q < 1 ? 1 : 0) * smoothstep(FOOT - 0.004 + 0.022 * q - e, FOOT - 0.004 + 0.022 * q + e, v) * smoothstep(TOP - 0.012 * q + e, TOP - 0.012 * q - e, v)
      put(side, 0.3 * tone, 0.32 * tone, 0.47 * tone, 2)
      const slit = arch(abs(q - 0.5) * 0.04, v, 0.006, 0.525, 0.56)
      put(side * smoothstep(e, -e, slit), 0.04, 0.035, 0.07, 2)
      // Its front: gray brick over a foot of bigger stones, paler toward the moon, with the
      // afterglow down its right edge.
      const front = smoothstep(half + e, half - e, abs(m)) * (v >= FOOT - 0.004 && v <= TOP ? 1 : 0)
      put(front, mix(0.13, 0.25, moonward) * tone, mix(0.125, 0.25, moonward) * tone, mix(0.2, 0.37, moonward) * tone, 2)
      const big = (1 - 0.24 * smoothstep(0.86, 1, fract((v - FOOT) / 0.025))) * (1 - 0.18 * smoothstep(0.93, 1, fract(m / 0.05 + 0.5 * floor((v - FOOT) / 0.025))))
      put(front * (v < FOOT + 0.075 ? 1 : 0), mix(0.2, 0.34, moonward) * big, mix(0.19, 0.33, moonward) * big, mix(0.27, 0.45, moonward) * big, 2)
      glow(0.5 * front * smoothstep(-half + 0.012, -half, m), 1, 0.5, 0.26)
      // A band of stone under the windows and another under the battlements.
      const bands = max(box(abs(m), v, -1, half + 0.003, 0.49, 0.498, e), box(abs(m), v, -1, half + 0.005, TOP - 0.007, TOP + 0.004, e))
      put(bands, mix(0.22, 0.4, moonward), mix(0.21, 0.4, moonward), mix(0.3, 0.54, moonward), 2)
      // The battlements, each with a slit in it.
      const mm = abs(fract(m / 0.0325 + 0.5) - 0.5)
      const merlon = (mm < 0.33 ? 1 : 0) * box(abs(m), v, -1, half + 0.004, TOP + 0.002, TOP + 0.038, e)
      put(merlon, mix(0.14, 0.27, moonward) * course, mix(0.135, 0.27, moonward) * course, mix(0.21, 0.4, moonward) * course, 2)
      put(merlon * (mm < 0.055 && v > TOP + 0.012 && v < TOP + 0.027 ? 1 : 0), 0.04, 0.035, 0.07, 2)
      put(merlon * smoothstep(TOP + 0.0335 - e, TOP + 0.0335 + e, v), 0.42, 0.4, 0.52, 2)
      // The iron basket the signal fire burns in, on three legs.
      const basket = max((v > TOP + 0.04 && v < TOP + 0.057 ? 1 : 0) * smoothstep(e, -e, abs(m) - 0.012 - (v - TOP - 0.04) * 0.5), max(box(abs(abs(m) - 0.012), v, -1, 0.0016, TOP + 0.004, TOP + 0.042, e), box(abs(m), v, -1, 0.0016, TOP + 0.004, TOP + 0.042, e)))
      put(basket, 0.035, 0.03, 0.055, 2)
      // Three arched windows; the outer two hold red lanterns.
      const which = m < -0.025 ? -0.05 : m > 0.025 ? 0.05 : 0
      const win = arch(abs(m - which), v, 0.0135, 0.52, 0.566)
      put(smoothstep(e, -e, win - 0.0045), mix(0.2, 0.38, moonward), mix(0.19, 0.38, moonward), mix(0.28, 0.52, moonward), 2)
      put(smoothstep(e, -e, win), 0.045, 0.035, 0.07, 2)
      const isLamp = abs(which) > 0.01 ? 1 : 0
      const lx = m - which
      const ly = v - 0.547
      const paper = sqrt((lx * lx) / (0.0088 * 0.0088) + (ly * ly) / (0.0112 * 0.0112))
      glow(0.5 * isLamp * exp(-(lx * lx + ly * ly) / 0.0012), 1, 0.32, 0.14)
      put(isLamp * box(abs(lx), v, -1, 0.0007, 0.556, 0.58, e), 0.1, 0.05, 0.05, 2)
      put(isLamp * smoothstep(1 + e / 0.01, 1 - e / 0.01, paper), mix(1, 0.86, smoothstep(0.2, 1, paper)), mix(0.56, 0.1, smoothstep(0.1, 0.9, paper)), mix(0.26, 0.06, smoothstep(0.1, 0.9, paper)), 3)
      put(isLamp * smoothstep(1, 0.9, paper) * smoothstep(0.8, 1, abs(fract(lx / 0.0044 + 0.5) - 0.5) * 2), 0.62, 0.06, 0.05, 2.7)
      put(isLamp * max(box(abs(lx), v, -1, 0.0042, 0.557, 0.5595, e), box(abs(lx), v, -1, 0.0042, 0.5345, 0.537, e)), 0.95, 0.72, 0.3, 2.6)
      put(isLamp * box(abs(lx), v, -1, 0.0008, 0.524, 0.535, e), 0.9, 0.3, 0.1, 2.4)
      // The door, with a lamp burning somewhere inside.
      const door = arch(abs(m), v, 0.024, FOOT - 0.004, FOOT + 0.058)
      put(smoothstep(e, -e, door - 0.006), mix(0.25, 0.42, moonward), mix(0.24, 0.42, moonward), mix(0.33, 0.56, moonward), 2)
      put(smoothstep(e, -e, door), mix(0.95, 0.2, smoothstep(FOOT, FOOT + 0.07, v)), mix(0.52, 0.07, smoothstep(FOOT, FOOT + 0.07, v)), mix(0.2, 0.05, smoothstep(FOOT, FOOT + 0.07, v)), 2.7)
      glow(0.34 * exp(-(max(door, 0) * max(door, 0)) / 0.0006), 1, 0.52, 0.2)
    }

    // Red lanterns on posts along the left parapet, smaller with distance.
    for (let i = 0; i < 4; i++) {
      const lt = i < 0.5 ? 0.215 : i < 1.5 ? 0.128 : i < 2.5 ? 0.083 : 0.056
      const lhw = 0.036 + 0.75 * (lt - 0.03)
      const lc = NEAR + 0.45 * (lt - 0.03) * sqrt(lt - 0.03)
      const big = lt * 0.1
      const px = xr - (lc + lhw * 1.24)
      const py = v - (VANISH - lt + lhw * 0.22 + big * 2.2)
      const paper = sqrt((px * px) / (big * big * 0.62) + (py * py) / (big * big))
      glow(0.42 * exp(-(px * px + py * py) / (big * big * 7)), 1, 0.34, 0.14)
      put(box(abs(px), py, -1, big * 0.09, -big * 2.2, -big, e), 0.05, 0.04, 0.07, 2)
      put(smoothstep(1 + e / big, 1 - e / big, paper), mix(1, 0.84, smoothstep(0.2, 1, paper)), mix(0.56, 0.1, smoothstep(0.1, 0.9, paper)), mix(0.26, 0.06, smoothstep(0.1, 0.9, paper)), 3)
      put(max(box(abs(px), py, -1, big * 0.4, big * 0.94, big * 1.16, e), box(abs(px), py, -1, big * 0.4, -big * 1.16, -big * 0.94, e)), 0.95, 0.72, 0.3, 2.6)
    }
  }

  // The twisted pine in the near corner: its limbs, lit a little on the moon's side, and flat
  // pads of needles with the moon along their tops.
  if (xl > -0.2 && xl < 0.2 && v < 0.57) {
    let bark = 0
    let lightSide = 0
    for (let k = 0; k < LIMBS; k++) {
      const seg = BOUGH.at(k)
      const fat = GIRTH.at(k)
      const px = xl - seg.x
      const py = v - seg.y
      const dx = seg.z - seg.x
      const dy = seg.w - seg.y
      const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
      const qx = px - dx * h
      const qy = py - dy * h
      const thick = mix(fat.x, fat.y, h)
      const d = sqrt(qx * qx + qy * qy) - thick
      const inside = smoothstep(e, -e, d)
      bark = max(bark, inside)
      lightSide = max(lightSide, inside * clamp(qx / thick - 0.1, 0, 1) * smoothstep(0.004, 0.012, thick))
    }
    const rough = 0.8 + 0.2 * sin(v * 420 + xl * 90)
    put(bark, mix(0.03, 0.16 * rough, lightSide), mix(0.024, 0.13 * rough, lightSide), mix(0.04, 0.16 * rough, lightSide), 2)
    let needles = 0
    let crown = 0
    for (let k = 0; k < PADS; k++) {
      const pad = PAD.at(k)
      const px = (xl - pad.x) / pad.z
      const py = (v - pad.y) / pad.w
      // Flat underneath, heaped on top, ragged at the edge.
      const ragged = 0.1 * sin(px * 23 + k * 2.7) + 0.06 * sin(px * 51 + k)
      const d = sqrt(px * px + py * py * (py > 0 ? 0.55 : 2.6)) - 1 - ragged
      const inside = smoothstep(e / pad.w, -e / pad.w, d)
      needles = max(needles, inside)
      crown = max(crown, inside * smoothstep(-0.2, 0.55, py) * (0.5 + 0.5 * sin(px * 37 + py * 9 + k)))
    }
    put(needles, mix(0.02, 0.1, crown), mix(0.045, 0.19, crown), mix(0.05, 0.17, crown), 2)
  }
  return vec4(r, g, b, shine)
})

// Where a tower's fire burns: how far it is from the window's left edge (x, in window heights),
// how high (y), and how big it is (z).
const fireX = (k: number, wide: number) => {
  const t = POST.at(k)
  return t.x > 0 ? 0.165 * wide + t.x : wide + t.x
}
const fireY = (k: number, wide: number) => {
  const t = POST.at(k)
  const tu = (t.x > 0 ? 0.165 * wide + t.x : wide + t.x) / wide
  const txl = (tu - 0.165) * wide
  const txr = (1 - tu) * wide
  const ts = smoothstep(0.42, 0.6, tu)
  const base = t.y < 1.5 ? midD(txl, txr, ts) : t.y < 2.5 ? farC(txl, txr, ts) : farB(txl, txr, ts)
  return t.y < 0.5 ? TOP + 0.054 : base + t.w + 0.3 * t.z
}

// What the fires remember. First texel: when a fire was last lit (x), at which tower (y), and a
// 1 once it is set (z). Second texel: the same for the time before, so that fires still burning
// from it are not put out.
const signal: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const wide = size.x / size.y
  const now = signal.at(vec2(0, 0))
  const old = signal.at(vec2(1, 0))
  const isNew = first || now.z < 0.5
  let pressed = 0
  let atX = 0.5
  let atY = 0.5
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    pressed = max(pressed, isPress ? 1 : 0)
    atX = isPress ? finger.at.x / size.x : atX
    atY = isPress ? finger.at.y / size.y : atY
  }
  // The tower nearest to the press.
  let nearest = 0
  let least = 99
  for (let k = 0; k < TOWERS; k++) {
    const dx = atX * wide - fireX(k, wide)
    const dy = atY - fireY(k, wide) + (k < 0.5 ? 0.18 : 0)
    const d = dx * dx + dy * dy
    nearest = d < least ? k : nearest
    least = min(d, least)
  }
  const beat = mod(time, STORY)
  const isStory = beat >= CUE && beat - dt < CUE && time - now.x > BURN + FADE + TOWERS * DELAY
  const isPress = pressed > 0.5 && time - now.x > 0.4
  const isLit = isPress || isStory
  const litAt = isNew ? -999 : isLit ? time : now.x
  const start = isNew ? 0 : isPress ? nearest : isStory ? 0 : now.y
  const wasAt = isNew ? -999 : isLit ? now.x : old.x
  const wasStart = isNew ? 0 : isLit ? now.y : old.y
  const isFirst = p.cell.x < 0.5
  return vec4(isFirst ? litAt : wasAt, isFirst ? start : wasStart, 1, 1)
})

// What the picture needs each frame, worked out once so that no spot has to. A texel to each
// tower: where its fire is (x and y), how big (z), and how high it burns (w, 0 to 1). The last
// texel is the pointer: where the newest one is (x and y, as parts of the window) and how strong
// it is (z).
const cues = buffer({ size: [TOWERS + 1, 1], float: 32, filter: 'nearest' }, p => {
  const wide = size.x / size.y
  const now = signal.at(vec2(0, 0))
  const old = signal.at(vec2(1, 0))
  let atX = 0.5
  let atY = 0.5
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    atX = mix(atX, finger.at.x / size.x, here > power ? 1 : 0)
    atY = mix(atY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
  }
  const k = min(p.cell.x, TOWERS - 1)
  const t = POST.at(k)
  const since = time - now.x - abs(k - now.y) * DELAY
  const before = time - old.x - abs(k - old.y) * DELAY
  const burn = max(smoothstep(0, 0.6, since) * (1 - smoothstep(BURN, BURN + FADE, since)), smoothstep(0, 0.6, before) * (1 - smoothstep(BURN, BURN + FADE, before)))
  const isTower = p.cell.x < TOWERS - 0.5
  return vec4(isTower ? fireX(k, wide) : atX, isTower ? fireY(k, wide) : atY, isTower ? (t.y < 0.5 ? 0.03 : t.z * 1.2) : power, isTower ? burn * stands(k, wide) : 1)
})

// The fires and their light, at half the window's sharpness, which is plenty for flames. x: the
// light they throw. y: the flames of the far towers. z: the near tower's flame. w: how near the
// hot middle of a flame a spot is.
const fires = buffer({ scale: 0.5, float: 16, filter: 'linear' }, p => {
  const xa = (p.uv.x * size.x) / size.y
  const v = p.uv.y
  let halo = 0
  let far = 0
  let near = 0
  let heart = 0
  for (let k = 0; k < TOWERS; k++) {
    const fire = cues.at(vec2(k, 0))
    const dx = xa - fire.x
    const dy = v - fire.y
    const big = fire.z
    const q = dy / (big * (k < 0.5 ? 2.7 : 2))
    const off = abs(dx - big * 0.24 * sin(time * 8.3 + k * 2.1 + q * 5) * q)
    const girth = big * (k < 0.5 ? 0.74 : 0.95) * (1 - q) * smoothstep(-0.06, 0.16, q)
    const flame = fire.w * (q > -0.06 && q < 1 ? 1 : 0) * smoothstep(girth + 0.002, girth * 0.4, off)
    const from = dx * dx + (dy - big * 0.9) * (dy - big * 0.9)
    const fall = 1 / (1 + from / (big * big * 16))
    halo = halo + fire.w * (0.75 * fall * fall + 0.1 * fall)
    near = k < 0.5 ? flame : near
    far = k < 0.5 ? far : max(far, flame)
    heart = max(heart, flame * smoothstep(girth * 0.55, 0, off) * (1 - q))
  }
  return vec4(halo, far, near, heart)
})

const dusk = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const hand = cues.at(vec2(TOWERS, 0))

  const here = land.sample(vec2(u, v))
  const isClose = here.w > 1.5 ? 1 : 0
  const own = clamp(here.w - 2 * isClose, 0, 1)
  const sky = clamp(-here.w, 0, 1)
  let r = here.x
  let g = here.y
  let b = here.z
  const west = exp(-((xr - 0.45) * (xr - 0.45)) / 0.7)
  const hx = xa - hand.x * wide
  const hy = v - hand.y
  const reach = hx * hx + hy * hy

  // Mist lying in the valleys and drifting along them, gold where the afterglow is and blue on
  // the moon's side. The pointer parts it.
  const mxs = xa * 2.1 - time * 0.02
  const drift = 0.5 + 0.5 * sin(mxs * 1.3 + sin(mxs * 0.47 + v * 9) * 1.3)
  const wisp = 0.5 + 0.5 * sin(mxs * 3.7 - v * 23 + sin(mxs * 1.1 + 2) * 2)
  const lying = 0.8 * smoothstep(0.17, 0.272, v) * smoothstep(0.39, 0.272, v) + 0.4 * smoothstep(0.1, 0.19, v) * smoothstep(0.27, 0.19, v)
  const mist = clamp(lying * (0.3 + 0.7 * drift) * (0.55 + 0.45 * wisp), 0, 1) * (1 - isClose) * (1 - sky) * (1 - 0.85 * hand.z * exp(-reach / 0.02))
  r = mix(r, mix(0.42, 0.78, west), 0.62 * mist)
  g = mix(g, mix(0.46, 0.5, west), 0.62 * mist)
  b = mix(b, mix(0.7, 0.5, west), 0.62 * mist)

  // The lanterns and the lit windows come on from the near tower outward, waver like flames,
  // and flare when the pointer is near.
  const lamp = smoothstep(0.35, 0.8, own)
  const on = smoothstep(0, 1, time * 0.3 - xr - 0.3)
  const waver = (0.92 + 0.06 * sin(time * 2.3 + xa * 40 + v * 17) + 0.04 * sin(time * 4.1 + xa * 13)) * (0.12 + 0.88 * on) * (1 + 0.7 * hand.z * exp(-reach / 0.03))
  r = clamp(r * mix(1, waver, lamp), 0, 1)
  g = clamp(g * mix(1, waver, lamp), 0, 1)
  b = clamp(b * mix(1, waver, lamp), 0, 1)

  // Three cranes crossing the sky in front of the moon, one behind another: a long neck out in
  // front, legs trailing, and slow wings.
  if (xl > -0.25 && xl < 0.85 && v > 0.66 && v < 0.94) {
    let bird = 0
    let tip = 0
    for (let i = 0; i < 3; i++) {
      const cx = -0.3 + mod(time * 0.022 + 0.3, 1.2) - i * 0.062
      const cy = 0.845 - 0.026 * i + 0.012 * sin(time * 0.4 + i * 1.7) - 0.05 * (cx - 0.1)
      const px = xl - cx
      const py = v - cy
      const beat = sin(time * 4.4 + i * 1.9)
      const wing = 0.004 + 0.02 * beat
      const body = limb(px, py, -0.012, 0, 0.011, 0.002, 0.0042, 0.0034)
      const neck = limb(px, py, 0.011, 0.002, 0.034, 0.006, 0.0022, 0.0012)
      const bill = limb(px, py, 0.034, 0.006, 0.042, 0.005, 0.001, 0.0003)
      const legs = limb(px, py, -0.012, 0, -0.04, -0.004, 0.0015, 0.0006)
      const wingIn = limb(px, py, 0.001, 0.002, -0.006, 0.002 + 0.55 * wing, 0.005, 0.004)
      const wingOut = limb(px, py, -0.006, 0.002 + 0.55 * wing, -0.02, 0.002 + wing, 0.004, 0.0008)
      const d = min(min(min(body, neck), min(bill, legs)), min(wingIn, wingOut))
      bird = max(bird, smoothstep(e, -e, d))
      tip = max(tip, smoothstep(e, -e, min(wingOut + 0.0012, neck + 0.0004)))
    }
    // Pale, with dark necks and wing tips, and dark all over against the moon.
    r = mix(r, mix(0.5, 0.1, tip), bird)
    g = mix(g, mix(0.5, 0.09, tip), bird)
    b = mix(b, mix(0.62, 0.16, tip), bird)
  }

  // The signal fires: a flame on each tower that is lit, and its light on everything round it.
  // A far fire does not show through what stands close by.
  const fire = fires.sample(vec2(u, v))
  const halo = fire.x * (0.92 + 0.08 * sin(time * 4.7))
  const flame = max(fire.z, fire.y * (1 - isClose))
  r = mix(lit(r, halo), 1, flame)
  g = mix(lit(g, halo * 0.5), mix(0.48, 0.93, fire.w), flame)
  b = mix(lit(b, halo * 0.13), mix(0.07, 0.6, fire.w), flame)

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.72 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.3 * (ex * ex + ey * ey))
  // A grain finer than a screen's steps, so the wide glows do not show bands.
  const grain = (hash(p.point.x, p.point.y) - 0.5) / 140
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp((b + 0.02 * quiet) * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [land, signal, cues, fires, dusk] })

// Ha Long Bay Live. Ha Long Bay in northern Vietnam a little after sunset. Limestone islands
// with sheer sides and green tops stand out of calm jade water, layer behind layer, fading into
// mist under a sky that goes from peach at the horizon to deep teal-blue, with the first stars.
// Left of the chat a wooden junk rides at anchor under three ribbed red sails, lanterns lit along
// her deckhouse; right of it a tall island stands over a floating fishing village, and someone in
// a conical hat paddles a round basket boat. The pointer leaves a soft wake and parts the mist.
// A press sets a lotus lantern afloat where it landed: it drifts and burns down. Now and then
// one is set afloat without a press.
// "bay" draws everything that holds still, once, mirror images in the water included; "wake"
// keeps the pointer's trail; "lamps" keeps the lanterns afloat; the picture adds what moves.
import { abs, buffer, clamp, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights, as parts of the window from its foot: where the far water ends, and the waterlines
// of the near islands, the village, the junk, and the basket boat.
const HORIZON = 0.4
const LEFT_Y = 0.318
const RIGHT_Y = 0.31
const VILLAGE_Y = 0.292
const JUNK_Y = 0.258
const BOAT_Y = 0.152
// The junk: how far right of the sidebar's edge her middle is, and half her length, in window
// heights. The basket boat and the afterglow: how far from the right edge, and from the sidebar.
const JUNK_X = 0.126
const HALF = 0.098
const BOAT_X = 0.152
const GLOW_X = 0.24
// Lanterns afloat at once, how many seconds one burns, how far it drifts in a second, and how
// often two are set afloat without a press.
const LAMPS = 5
const LIFE = 46
const DRIFT = 0.0022
const STORY = 75
// The highest a lantern can be set down: just in front of the junk.
const NEAR = 0.236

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
// A pointed petal standing on its foot: 1 inside. `lean` tips its point to one side.
const petal = (x: number, y: number, half: number, tall: number, lean: number, e: number) => {
  const t = clamp(y / tall, 0, 1)
  const wide = half * sqrt(max(t, 0)) * (1 - t * t) * 2.2
  return (y > 0 && y < tall ? 1 : 0) * smoothstep(wide + e, wide - e, abs(x - lean * t * t))
}

// Everything that holds still. x, y, z: its color. w: below 0, open water (with whatever is
// mirrored in it); 0, the sky and the far islands, which the mist drifts across; 0.5, near
// things, which stand in front of the mist; above 0.5, how much a thing shines by its own light.
const bay = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const glowAt = 0.165 * wide + GLOW_X

  let r = 0
  let g = 0
  let b = 0
  let kind = 0
  // The sky at a height: peach where the sun went down, rose, mauve, teal, and deep blue
  // overhead, with a few thin streaks of cloud lit from below.
  const sky = (h: number) => {
    const s1 = smoothstep(0.4, 0.47, h)
    const s2 = smoothstep(0.45, 0.6, h)
    const s3 = smoothstep(0.55, 0.78, h)
    const s4 = smoothstep(0.72, 1.04, h)
    r = mix(mix(mix(mix(1, 0.95, s1), 0.56, s2), 0.13, s3), 0.035, s4)
    g = mix(mix(mix(mix(0.74, 0.56, s1), 0.4, s2), 0.3, s3), 0.1, s4)
    b = mix(mix(mix(mix(0.5, 0.47, s1), 0.53, s2), 0.43, s3), 0.21, s4)
    const from = (xa - glowAt) * (xa - glowAt) + (h - 0.39) * (h - 0.39) * 2.2
    const glow = exp(-from / 0.11)
    r = lit(r, 0.4 * glow)
    g = lit(g, 0.26 * glow)
    b = lit(b, 0.08 * glow)
    const streak = smoothstep(0.45, 1, sin(xa * 3.1 + sin(h * 9) * 1.4 + 0.6) * sin(h * 53 + xa * 1.3)) * smoothstep(0.43, 0.5, h) * smoothstep(0.72, 0.56, h)
    r = mix(r, mix(1, 0.6, s2), 0.34 * streak)
    g = mix(g, mix(0.62, 0.36, s2), 0.34 * streak)
    b = mix(b, mix(0.5, 0.5, s2), 0.34 * streak)
  }

  // The water mirrors the sky, and is jade the more steeply you look into it.
  const deep = clamp((HORIZON - v) / HORIZON, 0, 1)
  sky(v > HORIZON ? v : HORIZON + (HORIZON - v) * 1.15 + 0.004)
  const jade = v > HORIZON ? 0 : 0.3 + 0.45 * deep
  r = mix(r, 0.03, jade)
  g = mix(g, 0.25, jade)
  b = mix(b, 0.23, jade)
  kind = v > HORIZON ? 0 : -1

  // Whatever stands in the water is drawn the right way up above its waterline and upside
  // down below it, where it is laid into the water more faintly the farther down it reaches.
  let y = v
  let wet = 0
  let seep = 0
  const stand = (base: number, reach: number) => {
    wet = v < base ? 1 : 0
    y = v < base ? base + (base - v) * 1.07 : v
    seep = 0.78 * exp(-(base - v) * reach)
  }
  // Paint: a color laid over what is there, where `m` is 1; `shine` is what it is (see above).
  const lay = (m: number, cr: number, cg: number, cb: number, shine: number) => {
    const k = m * mix(1, seep, wet)
    r = mix(r, mix(cr, cr * 0.6 + 0.008, wet), k)
    g = mix(g, mix(cg, cg * 0.72 + 0.03, wet), k)
    b = mix(b, mix(cb, cb * 0.7 + 0.03, wet), k)
    kind = mix(kind, shine, m * (1 - wet))
  }
  // A lamp's light: round in the air, and drawn out long where the water mirrors it.
  const light = (dx: number, dy: number, reach: number, cr: number, cg: number, cb: number, much: number) => {
    const far = dx * dx + dy * dy * mix(1, 0.022, wet)
    const m = much * exp(-far / reach) * mix(1, 0.8 * exp(-max(dy, 0) * 26), wet)
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  // A limestone island: where its middle is, half its width, how tall it is, a number of its
  // own, and how far off it is (0 near, 1 lost in the mist). Sheer sides, a round wooded top,
  // gray streaked cliffs, a notch the sea has cut round its foot, and the last light on the
  // side toward where the sun went down.
  const isle = (base: number, cx: number, half: number, tall: number, seed: number, far: number) => {
    stand(base, 5 + 6 * far)
    const t = (xa - cx) / half
    const side = abs(t)
    const cube = side * side * side
    const dome = sqrt(max(1 - cube * cube, 0))
    const lump = 0.8 + 0.15 * abs(sin(t * 2.3 + seed * 9.1)) + 0.07 * abs(sin(t * 5.9 + seed * 4.3))
    const trees = 0.004 * (1 - far) * abs(sin(xa * 120 + seed * 30)) * (0.5 + 0.5 * sin(xa * 41 + seed * 11))
    const top = base + tall * dome * lump + trees
    const h = (y - base) / max(tall * dome * lump, 0.0001)
    const notch = 1 - 0.05 * smoothstep(0.03, 0, (y - base) / max(tall, 0.0001))
    const m = smoothstep(top + e, top - e, y) * smoothstep(notch + 0.012, notch - 0.012, side) * (y > base - e ? 1 : 0) * (tall > 0.001 ? 1 : 0)
    const streak = sin(xa * 240 + sin(xa * 37 + seed) * 1.6 + sin(y * 7 + seed) * 0.8) * (0.6 + 0.4 * sin(xa * 67 + seed * 2)) * (0.65 + 0.35 * sin(y * 21 + xa * 8 + seed))
    const wood = smoothstep(0.52, 0.8, h + 0.2 * sin(xa * 47 + seed * 3) + 0.17 * sin(xa * 19 + y * 26 + seed))
    const toward = clamp(((glowAt - cx) / half) * t, 0, 1)
    const last = 0.22 * smoothstep(0.3, 1, toward) * (1 - 0.6 * wood)
    const rockR = 0.17 + 0.035 * streak + 0.3 * last
    const rockG = 0.165 + 0.034 * streak + 0.16 * last
    const rockB = 0.195 + 0.034 * streak + 0.09 * last
    const nearR = mix(rockR, 0.04 + 0.08 * last, wood)
    const nearG = mix(rockG, 0.105 + 0.06 * last, wood)
    const nearB = mix(rockB, 0.08 + 0.03 * last, wood)
    // Distance takes its color toward the haze: peach low down, blue-gray higher up.
    const lift = smoothstep(HORIZON, HORIZON + 0.3, y)
    const away = far + (1 - far) * 0.25 * far * smoothstep(0.3, 0, h)
    lay(m, mix(nearR, mix(0.8, 0.36, lift), away), mix(nearG, mix(0.55, 0.39, lift), away), mix(nearB, mix(0.52, 0.52, lift), away), far > 0.2 ? 0 : 0.5)
  }
  // A row of far islands, set out by chance, as plain shapes in the haze: how wide a plot
  // each has, how tall the tallest is, and how far off the row is.
  const row = (base: number, plot: number, tallest: number, seed: number, far: number) => {
    stand(base, 11)
    const here = floor(xa / plot)
    let top = base
    for (let k = 0; k < 3; k++) {
      const n = here + k - 1
      const t = (xa - (n + 0.5 + 0.5 * (hash(n, seed) - 0.5)) * plot) / (plot * (0.3 + 0.4 * hash(n, seed + 1.7)))
      const cube = abs(t * t * t)
      const tall = hash(n, seed + 5.3) > 0.3 ? tallest * (0.35 + 0.65 * hash(n, seed + 3.1)) : 0
      top = max(top, base + tall * sqrt(max(1 - cube * cube, 0)) * (0.8 + 0.15 * abs(sin(t * 2.3 + n * 2.7)) + 0.07 * abs(sin(t * 5.9 + n * 1.3))))
    }
    const lift = smoothstep(HORIZON, HORIZON + 0.3, y)
    const m = smoothstep(top + e, top - e, y) * (y > base - e ? 1 : 0) * (top > base + 0.002 ? 1 : 0)
    lay(m, mix(mix(0.3, 0.26, lift), mix(0.86, 0.4, lift), far), mix(mix(0.24, 0.26, lift), mix(0.6, 0.42, lift), far), mix(mix(0.27, 0.32, lift), mix(0.55, 0.54, lift), far), 0)
  }
  row(HORIZON + 0.003, 0.21, 0.085, 3.1, 0.86)
  row(HORIZON - 0.004, 0.33, 0.15, 7.7, 0.6)
  // Four nearer ones behind the chat, and a haze of mist along the far water.
  isle(0.374, 0.165 * wide + 0.4, 0.085, 0.2, 1.3, 0.36)
  isle(0.381, 0.5 * wide, 0.1, 0.13, 2.9, 0.44)
  isle(0.376, 0.66 * wide, 0.07, 0.22, 4.2, 0.38)
  isle(0.37, wide - 0.4, 0.085, 0.17, 5.8, 0.33)

  // The two near islands: one at the sidebar's edge, behind the junk's stern, and the tall one
  // at the right with the village at its foot.
  isle(LEFT_Y, 0.165 * wide - 0.16, 0.1, 0.3, 6.6, 0.07)
  isle(LEFT_Y, 0.165 * wide - 0.055, 0.1, 0.44, 8.4, 0.05)
  isle(RIGHT_Y + 0.003, wide - 0.285, 0.07, 0.2, 9.3, 0.09)
  isle(RIGHT_Y, wide + 0.04, 0.11, 0.36, 11.9, 0.05)
  isle(RIGHT_Y, wide - 0.1, 0.15, 0.47, 10.7, 0.04)

  // The floating village: four small houses on rafts with pitched roofs and a lit doorway
  // each, and two moored boats.
  stand(VILLAGE_Y, 9)
  const vy = y - VILLAGE_Y
  const house = (at: number, half: number, tall: number, roofR: number, roofG: number, roofB: number) => {
    const hx = xr - at
    lay(box(hx, vy, -half - 0.01, half + 0.01, -0.002, 0.004, e), 0.1, 0.075, 0.06, 0.5)
    lay(box(hx, vy, -half, half, 0.004, tall, e), 0.17, 0.14, 0.13, 0.5)
    const eave = tall + 0.017 * (1 - abs(hx) / (half + 0.007))
    lay((vy > tall - 0.001 ? 1 : 0) * smoothstep(eave + e, eave - e, vy) * (abs(hx) < half + 0.007 ? 1 : 0), roofR, roofG, roofB, 0.5)
    lay(box(hx, vy, -0.0036, 0.0036, 0.004, 0.0145, e), 1, 0.78, 0.42, 0.95)
    lay(box(hx, vy, half * 0.5, half * 0.5 + 0.004, 0.009, 0.014, e), 1, 0.82, 0.5, 0.9)
    light(hx, vy - 0.009, 0.00022, 1, 0.66, 0.3, 0.55)
  }
  house(0.046, 0.014, 0.021, 0.1, 0.27, 0.29)
  house(0.093, 0.017, 0.025, 0.4, 0.19, 0.12)
  house(0.142, 0.013, 0.019, 0.13, 0.21, 0.36)
  house(0.189, 0.016, 0.023, 0.16, 0.25, 0.25)
  const moored = (at: number) => {
    const hx = xr - at
    const hullTop = 0.007 + 0.006 * smoothstep(0.012, 0.021, abs(hx))
    lay((abs(hx) < 0.021 && vy > 0.0005 ? 1 : 0) * smoothstep(hullTop + e, hullTop - e, vy), 0.09, 0.06, 0.055, 0.5)
  }
  moored(0.232)
  moored(0.118)

  // The junk, bow to the right: a long hull that sweeps up to a high stern, a deckhouse with
  // lit windows and a row of lanterns under its eaves, three masts, and three ribbed fan sails.
  stand(JUNK_Y, 6.5)
  const jx = xl - JUNK_X
  const jy = y - JUNK_Y
  const s = jx / HALF
  // A sail on its mast: where the mast is, the height of its foot, how wide and tall it is,
  // and how many ribs it has. It reaches aft of the mast, its ribs rising toward the stern.
  const sail = (mast: number, foot: number, across: number, tall: number, ribs: number) => {
    const px = mast - jx
    const q = jy - foot - 0.27 * px
    const t = q / tall
    const belly = (0.7 + 0.3 * sin(3.1416 * clamp(t * 1.15, 0, 1))) * (1 - 0.55 * smoothstep(0.55, 1, t))
    const leech = across * belly * (1 + 0.045 * abs(sin(3.1416 * t * ribs)))
    const luff = across * (0.19 - 0.1 * t)
    const cloth = smoothstep(-e, e, q) * smoothstep(tall + e, tall - e, q) * smoothstep(leech + e, leech - e, px) * smoothstep(-luff - e, -luff + e, px)
    const panel = fract(t * ribs)
    const fold = 0.66 + 0.34 * panel
    const high = smoothstep(0, 1, t)
    const low = smoothstep(0.4, 0, t)
    lay(cloth, 0.52 * fold + 0.2 * high + 0.2 * low, 0.075 * fold + 0.06 * high + 0.07 * low, 0.06 * fold + 0.02 * high, 0.5)
    const ribbed = max(smoothstep(0.1, 0.05, panel) * smoothstep(0, 0.02, panel + (t < 0.03 ? 1 : 0)), smoothstep(0.965, 0.98, t))
    lay(cloth * ribbed, 0.21, 0.035, 0.035, 0.5)
  }
  const mastMain = 0.004
  const mastFore = 0.06 + 0.07 * (jy - 0.03)
  const mastAft = -0.071
  lay(box(jx, jy, mastAft - 0.0016, mastAft + 0.0016, 0.06, 0.208, e), 0.085, 0.05, 0.04, 0.5)
  sail(mastAft, 0.088, 0.044, 0.1, 5)
  lay(box(jx, jy, mastMain - 0.002, mastMain + 0.002, 0.05, 0.312, e), 0.085, 0.05, 0.04, 0.5)
  sail(mastMain, 0.078, 0.07, 0.212, 8)
  lay(box(jx - mastFore, jy, -0.0017, 0.0017, 0.03, 0.222, e), 0.085, 0.05, 0.04, 0.5)
  sail(mastFore, 0.05, 0.054, 0.15, 6)
  // The hull: dark planks, a paler strake under the rail, and a pointed bow that lifts.
  const sheer = 0.028 + 0.046 * smoothstep(0.3, 0.95, -s) + 0.026 * smoothstep(0.3, 1.06, s) * smoothstep(0.3, 1.06, s)
  const keel = 0.054 * smoothstep(0.6, 1.07, s) * smoothstep(0.6, 1.07, s) + 0.03 * smoothstep(0.84, 1, -s)
  const stern = -0.93 - 0.11 * clamp(jy / 0.074, 0, 1)
  const hull = smoothstep(sheer + e, sheer - e, jy) * smoothstep(keel - e, keel + e, jy) * smoothstep(stern - 0.01, stern + 0.01, s) * (s < 1.07 ? 1 : 0)
  const plank = 0.85 + 0.15 * sin(jy * 1500)
  lay(hull, 0.15 * plank, 0.085 * plank, 0.055 * plank, 0.5)
  lay(hull * smoothstep(sheer - 0.0105, sheer - 0.0085, jy), 0.36, 0.2, 0.1, 0.5)
  lay(hull * smoothstep(sheer - 0.003, sheer - 0.002, jy), 0.56, 0.36, 0.18, 0.5)
  lay(hull * smoothstep(0.007, 0.002, jy), 0.06, 0.04, 0.04, 0.5)
  // The deckhouse: a wall with a row of lit windows, a roof that overhangs it, and lanterns.
  const house0 = -0.56 * HALF
  const house1 = 0.2 * HALF
  lay(box(jx, jy, house0, house1, sheer - 0.004, 0.066, e) * (jy > sheer - 0.004 ? 1 : 0), 0.21, 0.115, 0.07, 0.5)
  const pane = fract((jx - house0) / 0.0125)
  const isLit = hash(floor((jx - house0) / 0.0125), 4.4) > 0.22 ? 1 : 0
  lay(box(jx, jy, house0 + 0.003, house1 - 0.003, 0.048, 0.06, e) * box(pane, jy, 0.2, 0.8, 0.048, 0.06, 0.06) * isLit, 1, 0.8, 0.44, 0.95)
  lay(box(jx, jy, house0 - 0.006, house1 + 0.006, 0.066, 0.0705, e), 0.1, 0.055, 0.04, 0.5)
  lay(box(jx, jy, house0 - 0.004, house1 + 0.004, 0.0705, 0.0725, e), 0.34, 0.2, 0.1, 0.5)
  const hang = (fract((jx - house0 + 0.004) / 0.0215) - 0.5) * 0.0215
  const isHung = jx > house0 - 0.006 && jx < house1 + 0.008 ? 1 : 0
  light(hang, jy - 0.0605, 0.00011, 1, 0.56, 0.2, 0.75 * isHung)
  lay(isHung * disc(hang, jy, 0, 0.0605, 0.0034, e), 1, 0.68, 0.3, 1)
  // A lantern on a post at the stern, and one at the bow.
  lay(box(jx, jy, -0.1005, -0.0985, 0.07, 0.094, e), 0.085, 0.05, 0.04, 0.5)
  light(jx + 0.0995, jy - 0.097, 0.00016, 1, 0.56, 0.2, 0.8)
  lay(disc(jx, jy, -0.0995, 0.097, 0.0042, e), 1, 0.7, 0.32, 1)
  light(jx - 0.094, jy - 0.064, 0.00012, 1, 0.56, 0.2, 0.7)
  lay(disc(jx, jy, 0.094, 0.064, 0.0036, e), 1, 0.7, 0.32, 1)

  // The basket boat: a round woven bowl, low in the water, and one rower in a conical hat,
  // seen from the side, with a paddle.
  stand(BOAT_Y, 9)
  const bx = xr - BOAT_X
  const by = y - BOAT_Y
  const bowl = (bx / 0.037) * (bx / 0.037) + ((by - 0.017) / 0.021) * ((by - 0.017) / 0.021)
  lay(smoothstep(0.0022 + e, 0.0022 - e, dseg(bx, by, 0.002, 0.034, -0.034, 0.004)), 0.16, 0.1, 0.06, 0.5)
  lay(box(bx, by, 0.0015, 0.0125, 0.012, 0.04, e), 0.1, 0.13, 0.22, 0.5)
  lay(disc(bx, by, 0.007, 0.0445, 0.0056, e), 0.2, 0.14, 0.11, 0.5)
  const brim = 0.049 + 0.0165 * (1 - abs(bx - 0.007) / 0.0185)
  lay((by > 0.0475 ? 1 : 0) * smoothstep(brim + e, brim - e, by) * (abs(bx - 0.007) < 0.0185 ? 1 : 0), 0.86 - 9 * (bx - 0.007), 0.72 - 9 * (bx - 0.007), 0.47 - 7 * (bx - 0.007), 0.5)
  const weave = 0.82 + 0.18 * sin(bx * 900 + by * 700) * sin(bx * 900 - by * 700)
  lay(smoothstep(1 + 0.04, 1 - 0.04, bowl) * (by < 0.017 && by > 0 ? 1 : 0), 0.3 * weave, 0.22 * weave, 0.14 * weave, 0.5)
  lay(box(bx, by, -0.037, 0.037, 0.0158, 0.0182, e), 0.5, 0.38, 0.22, 0.5)
  return vec4(r, g, b, kind)
})

// The pointer's trail on the water: 1 where it is, fading behind it.
const wake: Buffer = buffer({ scale: 0.1, float: 16, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const was = wake.sample(p.uv)
  let w = first ? 0 : was.x * exp(-dt * 1.5)
  const qx = p.uv.x * wide
  const qy = p.uv.y
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.15, 0, 1) * (finger.gone > 0 ? 0 : 1)
    // The stretch the pointer moved along since the last frame, so a fast one leaves no gaps.
    const ax = (finger.age > 0 ? finger.was.x : finger.at.x) / size.y
    const ay = (finger.age > 0 ? finger.was.y : finger.at.y) / size.y
    const ex = finger.at.x / size.y - ax
    const ey = finger.at.y / size.y - ay
    const run = ex * ex + ey * ey
    const along = clamp(((qx - ax) * ex + (qy - ay) * ey) / (run + 0.000001), 0, 1)
    const dx = qx - ax - ex * along
    const dy = qy - ay - ey * along
    w = max(w, here * exp(-(dx * dx + dy * dy * 3) / 0.0026))
  }
  return vec4(w, 0, 0, 1)
})

// The lanterns afloat, one a texel: where it was set down (x across, in window heights, and y
// up, as a part of the window), when (z), and a number of its own (w). The last texel keeps
// count: which texel the next lantern takes (x), when the last one was set down (y), and 1 once
// the count has begun (w).
const lamps: Buffer = buffer({ size: [LAMPS + 1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const wide = size.x / size.y
  const n = p.cell.x
  const was = lamps.at(vec2(n, 0))
  const count = lamps.at(vec2(LAMPS, 0))
  const isNew = first || count.w < 0.5
  let pressed = 0
  let atX = 0
  let atY = 0
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    pressed = isPress ? 1 : pressed
    atX = isPress ? finger.at.x / size.y : atX
    atY = isPress ? finger.at.y / size.y : atY
  }
  // Without a press: one by the junk, then one by the basket boat, every STORY seconds.
  const beat = mod(time, STORY)
  const isFirst = beat >= 12 && beat - dt < 12
  const isSecond = beat >= 17 && beat - dt < 17
  const isPressed = pressed > 0.5 && time - count.y > 0.3
  const isSet = !isNew && (isPressed || ((isFirst || isSecond) && time - count.y > 0.5))
  const setX = isPressed ? atX : isFirst ? 0.165 * wide + 0.08 : wide - 0.075
  // A lantern goes on the near water, in front of the junk and the islands: a press higher up
  // sets it down on the water below.
  const setY = isPressed ? clamp(atY, 0.03, NEAR) : isFirst ? 0.125 : 0.066
  const isMine = isSet && abs(n - count.x) < 0.5
  const isCount = n > LAMPS - 0.5
  const next = isNew ? 0 : isSet ? mod(count.x + 1, LAMPS) : count.x
  const last = isNew ? -99 : isSet ? time : count.y
  return vec4(
    isCount ? next : isMine ? setX : isNew ? 0 : was.x,
    isCount ? last : isMine ? setY : isNew ? 0 : was.y,
    isCount ? 0 : isMine ? time : isNew ? -999 : was.z,
    isCount ? 1 : isMine ? fract(time * 7.31) : isNew ? 0 : was.w,
  )
})

const dusk = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide

  // The junk and the basket boat ride the swell a little.
  const bobJunk = 0.0016 * sin(time * 0.7) * smoothstep(0.2, 0.14, abs(xl - JUNK_X)) * smoothstep(0.02, 0.06, v) * smoothstep(0.62, 0.58, v)
  const bobBoat = 0.002 * sin(time * 0.95 + 1.3) * smoothstep(0.075, 0.05, abs(xr - BOAT_X)) * smoothstep(0.26, 0.23, v) * smoothstep(0.02, 0.05, v)
  const ride = bobJunk + bobBoat
  const here = bay.sample(vec2(u, v + ride))
  const sea = clamp(-here.w, 0, 1)
  const own = clamp(here.w * 2 - 1, 0, 1)
  const front = smoothstep(0.1, 0.4, here.w)
  let r = here.x
  let g = here.y
  let b = here.z
  const shine = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  // Lamps and lit windows waver.
  const waver = 0.86 + 0.14 * sin(time * 2.1 + xa * 37 + sin(time * 0.83 + xa * 9) * 2)
  const lamplit = mix(1, waver, own)
  r = r * lamplit
  g = g * lamplit
  b = b * lamplit

  // The first stars, high up, coming and going slowly.
  if (v > 0.68) {
    const sx = floor(xa * 38)
    const sy = floor(v * 38)
    const px = (fract(xa * 38) - 0.2 - 0.6 * hash(sx, sy)) / 38
    const py = (fract(v * 38) - 0.2 - 0.6 * hash(sy, sx + 7)) / 38
    const isStar = hash(sx + 3, sy + 11) > 0.93 ? 1 : 0
    const twinkle = 0.65 + 0.35 * sin(time * (0.5 + hash(sx, sy + 5)) + sx * 1.7)
    const star = isStar * (1 - front) * (1 - sea) * smoothstep(0.68, 0.9, v) * twinkle * exp(-(px * px + py * py) / 0.0000022)
    shine(star, 0.95, 0.95, 1)
  }

  let trail = 0
  if (v < HORIZON + 0.14) {
    trail = wake.sample(vec2(u, v)).x
  }
  if (v < HORIZON + 0.004) {
    // The water breaks what it mirrors into ripples that widen toward the viewer, and the
    // afterglow lies on it in glints.
    const depth = max(HORIZON - v, 0)
    const ripple = (sin(v * 330 + time * 1.3 + xa * 5) * 0.001 + sin(v * 124 - time * 0.9 + xa * 11) * 0.0017) * (1 + depth * 15)
    const swell = 0.0012 * sin(v * 60 - time * 0.6 + xa * 3) * (1 + depth * 6)
    const bent = bay.sample(vec2(u + ripple / wide, v + ride + swell))
    const isSea = sea * clamp(-bent.w, 0, 1)
    r = mix(r, bent.x, isSea)
    g = mix(g, bent.y, isSea)
    b = mix(b, bent.z, isSea)
    const roll = sin(v * 210 / (1 + depth * 4.5) + sin(xa * 9 + time * 0.3) * 1.3 - time * 0.6) * sin(v * 83 / (1 + depth * 2.5) + xa * 4.7 + time * 0.4 + sin(xa * 2.3 + 1) * 2)
    const ruffle = 1 + 0.085 * sea * roll
    r = r * ruffle
    g = g * ruffle
    b = b * ruffle
    const glowAt = 0.165 * wide + GLOW_X
    const path = exp(-((xa - glowAt) * (xa - glowAt)) / (0.004 + depth * depth * 0.45))
    const dash = sin(v * 1150 / (1 + depth * 8) + sin(xa * 23 + time * 0.7) * 1.4 + time * 1.3) * sin(xa * 105 / (1 + depth * 2.5) + sin(v * 170 + time * 0.9) * 2.4)
    const glint = sea * path * smoothstep(0.55, 0.97, dash)
    shine(0.7 * glint, 0.9, 0.56, 0.36)
    // The pointer's wake: a few bright rings of ripple where it has been.
    const rings = smoothstep(0.1, 0.9, sin(v * 560 / (1 + depth * 5) + sin(xa * 50 + time) * 1.5 - time * 5)) * trail
    shine(0.62 * sea * rings + 0.16 * sea * trail, 0.62, 0.9, 0.84)

    // The lanterns afloat: a lotus of pink paper round a candle, its glow, and the long broken
    // light it lays on the water under it. Each drifts, bobs, and burns down.
    for (let i = 0; i < LAMPS; i++) {
      const lamp = lamps.at(vec2(i, 0))
      const age = time - lamp.z
      const lx = lamp.x + DRIFT * age * (0.6 + 0.8 * lamp.w) + 0.004 * sin(age * 0.37 + lamp.w * 6)
      const ly = lamp.y + 0.0016 * sin(time * 1.2 + lamp.w * 9)
      const big = mix(0.55, 1.35, clamp((HORIZON - ly) / HORIZON, 0, 1))
      const dying = smoothstep(LIFE, LIFE - 9, age)
      const candle = (age > 0 && age < LIFE ? 1 : 0) * smoothstep(0, 0.7, age) * dying * (0.84 + 0.16 * sin(time * (2 + lamp.w) + lamp.w * 20) * mix(2.2, 1, dying))
      const dx = (xa - lx) / big
      const dy = (v - ly) / big
      const under = sea * (dy < 0 ? 1 : 0) * exp(-(dx * dx) / (0.00005 + dy * dy * 0.012)) * exp(dy * 9) * (0.55 + 0.45 * sin(dy * 620 * big + time * 2.6 + lamp.w * 5))
      shine(candle * (0.85 * under + 0.6 * exp(-(dx * dx + dy * dy) / 0.0013)), 1, 0.62, 0.32)
      const leaf = max(petal(abs(dx) - 0.011, dy + 0.001, 0.0062, 0.017, 0.009, e / big), petal(abs(dx) - 0.0055, dy, 0.0066, 0.024, 0.0035, e / big))
      const heart = petal(dx, dy, 0.0068, 0.028, 0, e / big)
      // The basket boat hides a lantern that is beyond it.
      const hidden = front * (ly > BOAT_Y ? 1 : 0) * (abs(xr - BOAT_X) < 0.06 && v < 0.24 ? 1 : 0)
      const paper = max(leaf, heart) * (age > 0 && age < LIFE ? 1 : 0) * smoothstep(0, 0.4, age) * (1 - hidden)
      const warm = candle * exp(-(dx * dx + (dy - 0.008) * (dy - 0.008)) / 0.00016)
      r = mix(r, mix(0.3, 1, candle) * (0.86 + 0.14 * heart), paper)
      g = mix(g, mix(0.12, 0.5, candle) + 0.4 * warm, paper)
      b = mix(b, mix(0.16, 0.58, candle) - 0.2 * warm, paper)
    }
  }

  // Low mist drifts between the islands and along the far water, behind whatever is near,
  // and thins where the pointer has been.
  if (v > 0.27 && v < 0.6) {
    const far = exp(-((v - HORIZON - 0.012) * (v - HORIZON - 0.012)) / 0.0007)
    const low = exp(-((v - 0.352) * (v - 0.352)) / 0.0005)
    const high = exp(-((v - HORIZON - 0.075) * (v - HORIZON - 0.075)) / 0.0012)
    const one = 0.5 + 0.5 * sin(xa * 2.9 + time * 0.045 + sin(xa * 7.1 - time * 0.03) * 1.3)
    const two = 0.5 + 0.5 * sin(xa * 5.3 - time * 0.06 + sin(xa * 12.7 + v * 30 + time * 0.04) * 1.1)
    const three = 0.5 + 0.5 * sin(xa * 4.1 + time * 0.035 + 2 + sin(xa * 9.3 + v * 22) * 1.2)
    const mist = (0.62 * far * (0.45 + 0.55 * one) + 0.4 * low * two * two + 0.3 * high * three * three) * (1 - front) * (1 - 0.85 * clamp(trail * 1.4, 0, 1))
    const lift = smoothstep(HORIZON - 0.03, HORIZON + 0.12, v)
    r = mix(r, mix(0.93, 0.6, lift), mist)
    g = mix(g, mix(0.72, 0.56, lift), mist)
    b = mix(b, mix(0.62, 0.66, lift), mist)
  }

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.74 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.28 * (ex * ex + ey * ey))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp((b + 0.02 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [bay, wake, lamps, dusk] })

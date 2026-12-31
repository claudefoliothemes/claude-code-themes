// Dragon Dance Live. An old town street on Lunar New Year's night, in the Year of the Goat. Left
// of the chat a shopfront stands under a tiled roof with an upturned corner: two big red lanterns
// at its columns, a round paper window with a red paper-cut goat in it, a long string of
// firecrackers at the corner, and a table with oranges and a teapot. Right of the chat a gold and
// red dragon, held up on poles by dancers seen from behind, weaves up and down the street with
// its mane flying; its body runs back behind the chat. Strings of round red lanterns cross the
// street, plum branches bloom in the top corners, and fireworks open over the roofs.
// The pointer makes the lanterns near it swing and glow, and the dragon turns its head toward it.
// A press opens a firework where it lands (over the roofs) and sets off the firecrackers, which
// burn up the string in small sparks and smoke. Fireworks also open by themselves, and now and
// then the firecrackers go off without any help.
// "town" draws what holds still, once; "memo" remembers the last three pressed fireworks, when
// the firecrackers were lit, and which way the dragon is looking; "cues" works out, once a
// frame, where every firework is and what the pointer is doing; "bloom" draws the fireworks at
// less than half the window's sharpness; the picture adds what moves.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights are parts of the window from its foot; widths are in window heights. What stands left
// of the chat is measured from the sidebar's edge, what stands right of it from the right edge.
// Where the shopfront meets the street, its eave, and its ridge.
const GROUND = 0.17
const EAVE = 0.655
const RIDGE = 0.8
// Its two columns and its round window.
const COL_A = 0.007
const COL_B = 0.192
const WIN_X = 0.098
const WIN_Y = 0.455
const WIN_R = 0.07
// The firecrackers: where the string hangs, its top and its foot, how long it takes to burn, and
// how long before a new string is up.
const CR_X = 0.238
const CR_TOP = 0.7
const CR_FOOT = 0.3
const RUN = 5
const REST = 12
// How often the firecrackers go off by themselves, and when in that round.
const STORY = 90
const CUE = 21
// The dragon: where its head is held (from the right edge), where its body starts, the first
// follower's pole, and the gap between poles.
const HEAD = 0.135
const NECK = 0.17
const POLE = 0.31
const GAP = 0.16
// Fireworks: how many at once (three by themselves, three pressed), how long one lasts, and how
// many arms it has.
const BURSTS = 6
const LIFE = 2.9
const ARMS = 22

// The plum branch in each top corner: every limb from one end to the other, measured from the
// corner's own edge, and how thick it is at each end.
const TWIGS = 8
const TWIG = table([
  [-0.03, 1.02, 0.035, 0.955],
  [0.035, 0.955, 0.1, 0.925],
  [0.1, 0.925, 0.165, 0.9],
  [0.165, 0.9, 0.225, 0.858],
  [0.06, 0.945, 0.085, 0.99],
  [0.1, 0.925, 0.115, 0.87],
  [0.165, 0.9, 0.2, 0.93],
  [0.035, 0.955, 0.02, 0.9],
])
const BARK = table([
  [0.012, 0.009, 0, 0],
  [0.009, 0.007, 0, 0],
  [0.007, 0.005, 0, 0],
  [0.005, 0.0022, 0, 0],
  [0.005, 0.002, 0, 0],
  [0.005, 0.002, 0, 0],
  [0.004, 0.0015, 0, 0],
  [0.005, 0.002, 0, 0],
])
// Its blossoms: the middle of each and how big it is.
const BLOOMS = 9
const BLOOM = table([
  [0.087, 0.992, 0.014, 0],
  [0.116, 0.866, 0.014, 0],
  [0.202, 0.933, 0.013, 0],
  [0.228, 0.855, 0.012, 0],
  [0.019, 0.896, 0.014, 0],
  [0.136, 0.912, 0.011, 0],
  [0.062, 0.94, 0.011, 0],
  [0.172, 0.884, 0.008, 0],
  [0.103, 0.957, 0.008, 0],
])
// The paper-cut goat in the round window, from the window's middle: every limb from one end to
// the other and how thick it is at each end. Neck, head, ear, beard, tail, four legs, and the
// strip of ground it stands on.
const CUTS = 10
const CUT = table([
  [0.016, 0.004, 0.027, 0.023],
  [0.028, 0.027, 0.043, 0.019],
  [0.024, 0.031, 0.013, 0.036],
  [0.038, 0.012, 0.037, 0.0],
  [-0.032, 0.006, -0.041, 0.019],
  [0.016, -0.014, 0.02, -0.046],
  [0.007, -0.016, 0.003, -0.046],
  [-0.021, -0.014, -0.027, -0.046],
  [-0.012, -0.016, -0.01, -0.046],
  [-0.044, -0.05, 0.044, -0.05],
])
const SNIP = table([
  [0.011, 0.008, 0, 0],
  [0.0095, 0.0062, 0, 0],
  [0.004, 0.002, 0, 0],
  [0.003, 0.001, 0, 0],
  [0.0042, 0.002, 0, 0],
  [0.0042, 0.003, 0, 0],
  [0.0042, 0.003, 0, 0],
  [0.0042, 0.003, 0, 0],
  [0.0042, 0.003, 0, 0],
  [0.0028, 0.0028, 0, 0],
])
// The people watching from the near side of the street, seen from behind: where each stands
// (above 0, from the sidebar's edge; below 0, from the right edge), how high the head is, and
// how big.
const CROWD = 6
const WATCH = table([
  [0.35, 0.098, 0.025, 0],
  [0.297, 0.052, 0.018, 0],
  [0.57, 0.078, 0.024, 0],
  [0.76, 0.06, 0.022, 0],
  [-0.02, 0.074, 0.026, 0],
  [-0.226, 0.058, 0.023, 0],
])

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
const sq = (x: number) => x * x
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
// How far outside a round thing a spot is, in the thing's own measure (below 1 inside).
const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => sqrt(sq((x - cx) / rx) + sq((y - cy) / ry))
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))

// The shopfront's eave, which sweeps up at the corner, and the top of its roof.
const eaveL = (xl: number) => EAVE + 0.09 * sq(smoothstep(0.1, 0.3, xl))
const topL = (xl: number) => mix(RIDGE, 0.75, clamp((xl - 0.21) / 0.09, 0, 1))
// The same for the house across the street.
const eaveR = (xr: number) => 0.58 + 0.055 * sq(smoothstep(0.2, 0.38, xr))
const topR = (xr: number) => mix(0.675, 0.64, clamp((xr - 0.3) / 0.08, 0, 1))
// The dragon's back: how high it is at a place (measured from the right edge), now.
const wave = (x: number) => 0.4 + 0.055 * sin(x * 8.5 - time * 1.5) + 0.02 * sin(x * 3.7 + time * 0.6)
// How thick its body is there: it thins to a tail toward the shopfront.
const girth = (x: number, wide: number) => 0.031 * smoothstep(0.3, 0.56, wide * 0.835 - x) * (0.78 + 0.22 * smoothstep(1.1, 0.2, x))

// Everything that holds still. x, y, z: its color. w: below 0, open sky; from 0 to 1, what
// stands across the street, and how much it shines by its own light; from 2 to 3, the same for
// what stands close by.
const town = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide

  // The sky: night blue overhead, and the red of the street's lights low down.
  const low = smoothstep(0.92, 0.42, v)
  let r = 0.018 + 0.2 * low * low
  let g = 0.024 + 0.055 * low * low
  let b = 0.085 + 0.06 * low
  let shine = -1
  // Paint: a new color laid over what is there, where `m` is 1.
  const put = (m: number, cr: number, cg: number, cb: number, cs: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
    shine = mix(shine, cs, m)
  }
  // Light added to what is there.
  const glow = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }
  // A few stars high up.
  const sx = xa / 0.023
  const sy = v / 0.023
  const sdx = fract(sx) - 0.2 - 0.6 * hash(floor(sx) + 3.1, floor(sy))
  const sdy = fract(sy) - 0.2 - 0.6 * hash(floor(sx), floor(sy) + 7.7)
  const star = (hash(floor(sx), floor(sy)) > 0.95 ? 1 : 0) * smoothstep(0.0017, 0.0004, sqrt(sdx * sdx + sdy * sdy) * 0.023) * (0.3 + 0.7 * hash(floor(sx) + 9.2, floor(sy) + 1.3))
  glow(star * smoothstep(0.66, 0.84, v), 0.8, 0.85, 1)

  // The far side of the street: a row of houses with roofs that turn up at both ends, lit
  // windows, and small red lanterns under each eave.
  if (v > 0.2 && v < 0.64) {
    const hx = xa / 0.21 + 0.37
    const c = floor(hx)
    const fx = hx - c
    const ax = abs(fx - 0.5) * 2
    const h = hash(c, 3.1)
    const wallTop = 0.41 + 0.1 * h
    const ax6 = sq(ax * ax * ax)
    const under = wallTop + 0.04 * ax6
    const over = wallTop + 0.07 - 0.045 * ax * ax + 0.035 * ax6
    const wall = (ax < 0.84 ? 1 : 0) * smoothstep(wallTop + e, wallTop - e, v)
    put(wall, 0.085, 0.042, 0.055, 0)
    const wx = fx * 6
    const wy = (v - 0.25) / 0.062
    const isOn = hash(c * 7.3 + floor(wx), floor(wy) + 2.2) > 0.5 ? 1 : 0
    const pane = box(fract(wx), fract(wy), 0.25, 0.75, 0.2, 0.75, 0.06) * isOn * (ax < 0.76 ? 1 : 0) * (v < wallTop - 0.035 ? 1 : 0) * (v > 0.26 ? 1 : 0)
    put(pane * wall, 0.95, 0.58, 0.24, 0.7)
    const roof = smoothstep(under - e, under + e, v) * smoothstep(over + e, over - e, v)
    const cap = smoothstep(over - 0.011, over - 0.004, v)
    put(roof, 0.055 + 0.06 * cap, 0.045 + 0.04 * cap, 0.08 + 0.05 * cap, 0)
    const lx = ((fract(fx * 8) - 0.5) / 8) * 0.21
    const ly = v - (wallTop - 0.017)
    const isUnder = ax < 0.8 ? 1 : 0
    glow(0.45 * exp(-(lx * lx + ly * ly) / 0.0004) * isUnder, 1, 0.3, 0.12)
    put(smoothstep(0.0066, 0.0046, sqrt(lx * lx + ly * ly * 0.8)) * isUnder, 1, 0.42, 0.16, 0.85)
  }

  // The street: stone slabs running away from you, wet, with the lights lying on them.
  if (v < 0.25) {
    const t = 0.262 - v
    const away = 1 / t
    const vx = 0.58 * wide
    const row = floor(away * 1.7)
    const across = ((xa - vx) / t) * 0.8 + 0.5 * row
    const stone = 0.8 + 0.2 * hash(row, floor(across))
    const joint = 1 - 0.28 * max(smoothstep(0.9, 0.97, fract(away * 1.7)), smoothstep(0.94, 0.98, fract(across)))
    const tone = stone * joint
    put(smoothstep(0.24 + e, 0.24 - e, v), 0.125 * tone, 0.07 * tone, 0.085 * tone, 0)
    const wet = 0.82 + 0.18 * sin(xa * 46 + sin(v * 33) * 1.4)
    glow(0.36 * wet * exp(-sq(xl - 0.1) / 0.03), 1, 0.5, 0.2)
    glow(0.24 * wet * exp(-sq(xr - 0.28) / 0.14), 1, 0.7, 0.25)
    glow(0.14 * wet * exp(-sq(xa - vx) / 0.3) * smoothstep(0.1, 0.24, v), 1, 0.4, 0.2)
  }

  // The house across the street on the right, behind the dragon: red posts, a lit band of
  // lattice under the eave, a tiled roof that turns up at its near end, and a row of lanterns.
  if (xr < 0.4 && v > 0.19 && v < 0.72) {
    const ev = eaveR(xr)
    const tp = topR(xr)
    const wall = (xr < 0.33 ? 1 : 0) * smoothstep(0.205 - e, 0.205 + e, v) * smoothstep(ev + e, ev - e, v)
    const plank = 1 - 0.25 * smoothstep(0.9, 1, fract(xr / 0.027))
    put(wall, 0.1 * plank, 0.042 * plank, 0.045 * plank, 0)
    const post = abs(fract(xr / 0.16 + 0.5) - 0.5) * 0.16
    put(wall * smoothstep(0.008 + e, 0.008 - e, post), 0.3, 0.06, 0.05, 0)
    const lattice = box(xr, v, -1, 0.322, 0.527, 0.563, e)
    const fret = max(smoothstep(0.78, 0.9, abs(fract(xr / 0.014) - 0.5) * 2), smoothstep(0.7, 0.86, abs(fract(v / 0.0145) - 0.5) * 2))
    put(lattice * wall, mix(0.7, 0.16, fret), mix(0.4, 0.06, fret), mix(0.15, 0.05, fret), mix(0.75, 0.1, fret))
    const roof = (xr < 0.38 ? 1 : 0) * smoothstep(ev - e, ev + e, v) * smoothstep(tp + e, tp - e, v)
    const rib = smoothstep(0.25, 0.4, abs(fract(xr / 0.0105) - 0.5) * 2)
    const warm = 0.5 * smoothstep(ev + 0.05, ev, v)
    put(roof, mix(mix(0.13, 0.065, rib), 0.26, warm), mix(mix(0.1, 0.055, rib), 0.1, warm), mix(mix(0.14, 0.085, rib), 0.09, warm), 0)
    put(roof * smoothstep(tp - 0.011, tp - 0.006, v), 0.17, 0.13, 0.16, 0)
    put((xr < 0.38 ? 1 : 0) * box(0, v, -1, 1, ev - 0.009, ev + 0.002, e), 0.42, 0.08, 0.06, 0)
    const hx = (fract(xr / 0.055 + 0.5) - 0.5) * 0.055
    const hy = v - (ev - 0.034)
    const isUnder = xr < 0.31 ? 1 : 0
    glow(0.5 * exp(-(hx * hx + hy * hy) / 0.0012) * isUnder, 1, 0.3, 0.12)
    put(box(abs(hx), v, -1, 0.0008, ev - 0.024, ev - 0.008, e) * isUnder, 0.1, 0.04, 0.04, 0)
    put(smoothstep(1.08, 0.92, oval(hx, hy, 0, 0, 0.0125, 0.011)) * isUnder, mix(1, 0.86, smoothstep(0.004, 0.012, abs(hx))), mix(0.5, 0.1, smoothstep(0.002, 0.011, abs(hx))), mix(0.22, 0.06, smoothstep(0.002, 0.011, abs(hx))), 0.9)
  }

  // The dancers under the dragon, seen from behind: red shirts, a gold sash, dark trousers, and
  // both arms up on the pole. One holds the head; the others follow, a pole's gap apart.
  if (v > 0.06 && v < 0.3 && xl > 0.3) {
    const k = floor((xr - POLE + GAP * 0.5) / GAP)
    const isLead = xr < POLE - GAP * 0.5 ? 1 : 0
    const mid = isLead > 0.5 ? HEAD : POLE + GAP * k
    const isThere = isLead > 0.5 ? 1 : wide * 0.835 - mid > 0.44 ? 1 : 0
    const mx = xr - mid
    const legs = min(limb(mx, v, -0.009, 0.152, -0.013, 0.082, 0.0085, 0.0065), limb(mx, v, 0.009, 0.152, 0.014, 0.082, 0.0085, 0.0065))
    const body = limb(mx, v, 0, 0.156, 0, 0.212, 0.0165, 0.0185)
    const arms = min(limb(mx, v, -0.017, 0.214, -0.004, 0.268, 0.0062, 0.005), limb(mx, v, 0.017, 0.214, 0.004, 0.25, 0.0062, 0.005))
    const head = sqrt(sq(mx) + sq(v - 0.243)) - 0.0135
    const rim = smoothstep(-0.006, 0.004, mx * 0.5 + (v - 0.2) * 0.2)
    put(smoothstep(e, -e, legs) * isThere, 0.075, 0.045, 0.06, 2)
    put(smoothstep(e, -e, min(body, arms)) * isThere, mix(0.3, 0.52, rim), mix(0.05, 0.1, rim), mix(0.05, 0.07, rim), 2)
    put(smoothstep(e, -e, body) * box(0, v, -1, 1, 0.158, 0.168, e) * isThere, 0.85, 0.6, 0.2, 2)
    put(smoothstep(e, -e, head) * isThere, 0.05, 0.03, 0.04, 2)
  }

  // The shopfront on the left, close by.
  if (xl < 0.34 && v > 0.1 && v < 0.86) {
    const ev = eaveL(xl)
    const tp = topL(xl)
    // Its wall of dark planks, and the stone step it stands on.
    const wall = (xl < 0.2 ? 1 : 0) * (v > GROUND ? 1 : 0) * smoothstep(ev + e, ev - e, v)
    const plank = 1 - 0.3 * smoothstep(0.9, 1, fract(xl / 0.031))
    const lamplight = 0.5 * exp(-(sq(xl - WIN_X) + sq(v - WIN_Y)) / 0.05)
    put(wall, (0.15 + 0.2 * lamplight) * plank, (0.05 + 0.07 * lamplight) * plank, (0.045 + 0.03 * lamplight) * plank, 2)
    put(box(xl, v, -1, 0.216, GROUND - 0.014, GROUND + 0.003, e), 0.23, 0.18, 0.18, 2)
    // A band of gold fretwork under a painted beam.
    const fret = max(smoothstep(0.62, 0.8, abs(fract(xl / 0.0195) - 0.5) * 2), smoothstep(0.55, 0.78, abs(fract(v / 0.0165 + 0.1) - 0.5) * 2))
    put(wall * box(0, v, -1, 1, 0.585, 0.618, e), mix(0.12, 0.86, fret), mix(0.04, 0.6, fret), mix(0.04, 0.2, fret), 2 + 0.15 * fret)
    const diamond = abs(fract(xl / 0.03) - 0.5) * 2 + abs((v - 0.6355) / 0.0175) * 2
    put(wall * (v > 0.618 ? 1 : 0), mix(0.92, 0.06, smoothstep(0.7, 0.8, diamond)), mix(0.68, 0.24, smoothstep(0.7, 0.8, diamond)), mix(0.24, 0.25, smoothstep(0.7, 0.8, diamond)), 2)
    // The two red columns, on stone feet.
    const pillar = min(abs(xl - COL_A), abs(xl - COL_B))
    const offCol = abs(xl - COL_A) < abs(xl - COL_B) ? xl - COL_A : xl - COL_B
    const turned = 1 - 0.45 * sq(clamp(offCol / 0.009, -1, 1))
    put(smoothstep(0.009 + e, 0.009 - e, pillar) * (v > GROUND ? 1 : 0) * (v < 0.63 ? 1 : 0), 0.62 * turned, 0.1 * turned, 0.07 * turned, 2)
    put(smoothstep(0.012 + e, 0.012 - e, pillar) * box(0, v, -1, 1, GROUND, GROUND + 0.022, e), 0.3, 0.26, 0.26, 2)

    // The round window: a wooden ring, lit paper, and a red paper-cut of a goat pasted on it
    // inside a scalloped border.
    const gx = xl - WIN_X
    const gy = v - WIN_Y
    const gd = sqrt(gx * gx + gy * gy)
    if (gd < WIN_R + 0.03) {
      glow(0.3 * exp(-sq(max(gd - WIN_R, 0)) / 0.0004), 1, 0.6, 0.25)
      put(smoothstep(WIN_R + 0.014 + e, WIN_R + 0.014 - e, gd), 0.34, 0.09, 0.06, 2)
      put(smoothstep(0.0022 + e, 0.0022 - e, abs(gd - WIN_R - 0.0075)), 0.92, 0.66, 0.25, 2.2)
      const paper = smoothstep(WIN_R + e, WIN_R - e, gd)
      const far = gd / WIN_R
      put(paper, mix(1, 0.94, far), mix(0.82, 0.55, far * far), mix(0.5, 0.2, far), 2.9)
      const scallop = WIN_R - 0.005 - 0.0045 * abs(sin(atan(gy, gx) * 11))
      const edge = smoothstep(scallop - 0.0065 - e, scallop - 0.0065 + e, gd) * smoothstep(scallop + e, scallop - e, gd)
      let goat = oval(gx, gy, -0.004, -0.003, 0.031, 0.02) - 1
      goat = goat * 0.02
      for (let k = 0; k < CUTS; k++) {
        const c = CUT.at(k)
        const w = SNIP.at(k)
        goat = min(goat, limb(gx, gy, c.x, c.y, c.z, c.w, w.x, w.y))
      }
      // The horn curls back over the neck; small tufts of grass stand on the strip of ground.
      const hornAt = sqrt(sq(gx - 0.014) + sq(gy - 0.038))
      const horn = max(abs(hornAt - 0.0125) - 0.0032, gx - 0.014 > 0.004 && gy - 0.038 < -0.002 ? 1 : -1)
      goat = min(goat, horn)
      const tuft = max(abs(fract(gx / 0.022 + 0.5) - 0.5) * 0.022 - 0.0032 * (1 - (gy + 0.05) / 0.013), max(gy + 0.037, -0.05 - gy))
      goat = min(goat, max(tuft, abs(gx) - 0.043))
      // What is snipped out of it: an eye, a flower on its side, and two curls of wool.
      const petal = sqrt(sq(gx + 0.004) + sq(gy + 0.003))
      const flower = min(petal - 0.0026, max(abs(petal - 0.0078) - 0.0026, 0.6 - abs(sin(atan(gy + 0.003, gx + 0.004) * 2.5))))
      const eye = sqrt(sq(gx - 0.031) + sq(gy - 0.0275)) - 0.0019
      const curlA = max(abs(sqrt(sq(gx + 0.022) + sq(gy - 0.002)) - 0.006) - 0.0014, -(gx + 0.022))
      const curlB = max(abs(sqrt(sq(gx - 0.012) + sq(gy - 0.003)) - 0.0055) - 0.0014, gx - 0.012)
      const snipped = min(min(flower, eye), min(curlA, curlB))
      const cut = max(smoothstep(e, -e, goat) * smoothstep(-e, e, snipped), edge)
      put(paper * cut, 0.74, 0.065, 0.05, 2.45)
    }

    // The table in front: a red cloth with a gold hem, a dish of oranges, and a clay teapot.
    if (xl > 0.01 && xl < 0.2 && v < 0.3) {
      put(max(box(xl, v, 0.042, 0.05, 0.1, 0.15, e), box(xl, v, 0.15, 0.158, 0.1, 0.15, e)), 0.16, 0.07, 0.05, 2)
      const hem = 0.136 + 0.005 * abs(sin(xl * 260))
      const fold = 0.85 + 0.15 * sin(xl * 95)
      put(box(xl, v, 0.03, 0.17, hem, 0.202, e), 0.7 * fold, 0.07 * fold, 0.06 * fold, 2)
      put(box(xl, v, 0.03, 0.17, hem, hem + 0.008, e), 0.95, 0.7, 0.25, 2.2)
      put(box(xl, v, 0.026, 0.174, 0.2, 0.209, e), 0.9, 0.62, 0.22, 2.2)
      // The dish, and six oranges heaped on it with a leaf on top.
      put(box(xl, v, 0.05, 0.11, 0.209, 0.2145, e), 0.95, 0.9, 0.82, 2)
      for (let i = 0; i < 6; i++) {
        const ox = i < 2.5 ? 0.062 + 0.018 * i : i < 4.5 ? 0.071 + 0.018 * (i - 3) : 0.08
        const oy = i < 2.5 ? 0.2275 : i < 4.5 ? 0.2495 : 0.271
        const od = sqrt(sq(xl - ox) + sq(v - oy))
        const light = smoothstep(0.013, 0, sqrt(sq(xl - ox - 0.003) + sq(v - oy - 0.004)))
        put(smoothstep(0.013 + e, 0.013 - e, od), mix(0.86, 1, light), mix(0.36, 0.68, light), mix(0.04, 0.2, light), 2.3)
      }
      put(smoothstep(e, -e, limb(xl, v, 0.082, 0.284, 0.093, 0.29, 0.0045, 0.001)), 0.2, 0.5, 0.2, 2)
      // The teapot: a round body, a spout, a handle, and a lid with a knob.
      const pot = oval(xl, v, 0.136, 0.233, 0.023, 0.02)
      const handle = max(abs(sqrt(sq(xl - 0.113) + sq(v - 0.236)) - 0.0115) - 0.003, xl - 0.115)
      const spout = limb(xl, v, 0.154, 0.232, 0.171, 0.251, 0.0055, 0.003)
      const lid = min(oval(xl, v, 0.136, 0.2535, 0.012, 0.0045) - 1, (sqrt(sq(xl - 0.136) + sq(v - 0.2605)) - 0.0042) / 0.0042)
      const sheen = smoothstep(0.02, 0, sqrt(sq(xl - 0.129) + sq(v - 0.241)))
      put(max(smoothstep(e, -e, min(handle, spout)), max(smoothstep(1 + e / 0.02, 1 - e / 0.02, pot), smoothstep(e / 0.004, -e / 0.004, lid))), mix(0.5, 0.86, sheen), mix(0.2, 0.5, sheen), mix(0.13, 0.36, sheen), 2)
      put(box(xl, v, 0.114, 0.158, 0.2305, 0.2335, e) * smoothstep(1 + e / 0.02, 1 - e / 0.02, pot), 0.9, 0.66, 0.26, 2)
    }

    // The roof: rows of tiles with round ends along the eave, a red board under them, and a
    // ridge that ends in an upturned finial.
    const roof = (xl < 0.3 ? 1 : 0) * smoothstep(ev - e, ev + e, v) * smoothstep(tp + e, tp - e, v)
    const rib = smoothstep(0.25, 0.42, abs(fract(xl / 0.0115) - 0.5) * 2)
    const course = 1 - 0.18 * smoothstep(0.85, 1, fract((v - ev) / 0.016))
    const warm = 0.6 * smoothstep(ev + 0.07, ev, v)
    put(roof, mix(mix(0.17, 0.075, rib) * course, 0.36, warm), mix(mix(0.14, 0.06, rib) * course, 0.13, warm), mix(mix(0.2, 0.1, rib) * course, 0.1, warm), 2)
    put(roof * smoothstep(tp - 0.014, tp - 0.008, v), 0.24, 0.18, 0.21, 2)
    put(smoothstep(e, -e, limb(xl, v, 0.198, RIDGE - 0.004, 0.238, RIDGE + 0.034, 0.009, 0.003)), 0.24, 0.18, 0.21, 2)
    const tx = (fract(xl / 0.0115) - 0.5) * 0.0115
    put((xl < 0.298 ? 1 : 0) * smoothstep(0.0048 + e, 0.0048 - e, sqrt(tx * tx + sq(v - ev - 0.003))), 0.56, 0.36, 0.16, 2)
    put((xl < 0.3 ? 1 : 0) * box(0, v, -1, 1, ev - 0.012, ev - 0.001, e), 0.5, 0.085, 0.065, 2)
  }

  // The people watching from this side of the street, seen from behind: a head and shoulders
  // each, dark against the lights, and a child with a small round lantern on a stick.
  if (v < 0.2) {
    let folk = 1
    let onTop = 0
    for (let k = 0; k < CROWD; k++) {
      const w = WATCH.at(k)
      const mx = w.x > 0 ? xl - w.x : xr + w.x
      const isThere = w.x > 0 ? (w.x < wide * 0.835 - 0.3 || w.x < 0.4 ? 1 : 0) : 1
      const head = sqrt(sq(mx) + sq(v - w.y)) - w.z
      const body = limb(mx, v, 0, w.y - w.z * 3.1, 0, w.y - w.z * 7, w.z * 2.1, w.z * 2.4)
      const d = isThere > 0.5 ? min(head, body) : 1
      onTop = d < folk ? smoothstep(-w.z * 0.5, 0, d) * (head < body ? smoothstep(-0.2, 0.9, (v - w.y) / w.z) : smoothstep(-3.4, -1.6, (v - w.y) / w.z)) : onTop
      folk = min(folk, d)
    }
    const stick = limb(xl, v, 0.288, 0.03, 0.262, 0.118, 0.0016, 0.0016)
    put(smoothstep(e, -e, stick), 0.2, 0.12, 0.08, 2)
    glow(0.5 * exp(-(sq(xl - 0.262) + sq(v - 0.136)) / 0.0014), 1, 0.36, 0.14)
    put(smoothstep(1 + e / 0.016, 1 - e / 0.016, oval(xl, v, 0.262, 0.136, 0.0175, 0.0155)), mix(1, 0.85, smoothstep(0.004, 0.016, abs(xl - 0.262))), mix(0.55, 0.1, smoothstep(0.002, 0.015, abs(xl - 0.262))), mix(0.25, 0.06, smoothstep(0.002, 0.015, abs(xl - 0.262))), 2.9)
    put(smoothstep(e, -e, folk), mix(0.05, 0.34, onTop), mix(0.03, 0.14, onTop), mix(0.05, 0.1, onTop), 2)
  }

  // A plum branch in bloom in each top corner: dark limbs and five-petaled blossoms, pale pink
  // with a deeper heart.
  if (v > 0.82 && (xl < 0.3 || xr < 0.3)) {
    const isLeft = xl < 0.3 ? 1 : 0
    const bx = isLeft > 0.5 ? xl : xr * 1.06 - 0.004
    const by = isLeft > 0.5 ? v : v + 0.012
    let wood = 1
    for (let k = 0; k < TWIGS; k++) {
      const t = TWIG.at(k)
      const w = BARK.at(k)
      wood = min(wood, limb(bx, by, t.x, t.y, t.z, t.w, w.x, w.y))
    }
    put(smoothstep(e, -e, wood), mix(0.1, 0.22, smoothstep(-0.006, 0, wood)), mix(0.06, 0.12, smoothstep(-0.006, 0, wood)), mix(0.07, 0.1, smoothstep(-0.006, 0, wood)), 2)
    let nearest = 9
    let fx = 0
    let fy = 0
    let big = 0.01
    for (let k = 0; k < BLOOMS; k++) {
      const f = BLOOM.at(k)
      const d = sqrt(sq(bx - f.x) + sq(by - f.y)) / f.z
      fx = d < nearest ? bx - f.x : fx
      fy = d < nearest ? by - f.y : fy
      big = d < nearest ? f.z : big
      nearest = min(nearest, d)
    }
    if (nearest < 1.2) {
      const lobe = 0.62 + 0.38 * abs(cos(atan(fy, fx) * 2.5 + big * 300))
      const petal = smoothstep(lobe + e / big, lobe - e / big, nearest)
      put(petal, mix(0.98, 1, nearest), mix(0.5, 0.82, smoothstep(0.1, 0.7, nearest)), mix(0.58, 0.86, smoothstep(0.1, 0.7, nearest)), 2.2)
      put(smoothstep(0.24, 0.16, nearest), 1, 0.85, 0.35, 2.3)
    }
  }
  return vec4(r, g, b, shine)
})

// What is remembered. The first three texels: the last three fireworks a press opened; when (x),
// where across in window heights (y), how high (z), and which color and shape (w). The fourth:
// when the firecrackers were last lit (x), and a 1 once it is set (z). The fifth: which way the
// dragon's head is turned (x).
const memo: Buffer = buffer({ size: [5, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const wide = size.x / size.y
  const b0 = memo.at(vec2(0, 0))
  const b1 = memo.at(vec2(1, 0))
  const b2 = memo.at(vec2(2, 0))
  const lit0 = memo.at(vec2(3, 0))
  const look = memo.at(vec2(4, 0))
  const isNew = first || lit0.z < 0.5
  let pressed = 0
  let atX = 0.5
  let atY = 0.5
  let handY = 0.45
  let power = 0
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    pressed = max(pressed, isPress ? 1 : 0)
    atX = isPress ? finger.at.x / size.x : atX
    atY = isPress ? finger.at.y / size.y : atY
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    handY = mix(handY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
  }
  const isPress = pressed > 0.5 && time - b0.x > 0.35
  // A firework opens where the press was, or above it if the press was under the roofs.
  const upY = atY > 0.62 ? min(atY, 0.95) : 0.68 + 0.2 * hash(time, atX * 7)
  const seed = floor(hash(time * 3.1, atY) * 2.999) + 0.999 * hash(atX * 91, time)
  const beat = mod(time, STORY)
  const isIdle = time - lit0.x > RUN + REST
  const isStory = beat >= CUE && beat - dt < CUE
  const isLit = (isPress || isStory) && isIdle
  // The head turns to look at the pointer, a little at a time.
  const want = power * clamp((handY - wave(NECK + 0.02) - 0.02) * 2.4, -0.5, 0.5)
  const turned = isNew ? 0 : look.x + (want - look.x) * min(1, dt * 4)
  // On a press each firework moves down one place and the new one takes the first.
  const k = p.cell.x
  const isBurst = k < 2.5
  const keepX = k < 0.5 ? b0.x : k < 1.5 ? b1.x : b2.x
  const keepY = k < 0.5 ? b0.y : k < 1.5 ? b1.y : b2.y
  const keepZ = k < 0.5 ? b0.z : k < 1.5 ? b1.z : b2.z
  const keepW = k < 0.5 ? b0.w : k < 1.5 ? b1.w : b2.w
  const nextX = k < 0.5 ? time : k < 1.5 ? b0.x : b1.x
  const nextY = k < 0.5 ? atX * wide : k < 1.5 ? b0.y : b1.y
  const nextZ = k < 0.5 ? upY : k < 1.5 ? b0.z : b1.z
  const nextW = k < 0.5 ? seed : k < 1.5 ? b0.w : b1.w
  const x = isBurst ? (isNew ? -999 : isPress ? nextX : keepX) : k < 3.5 ? (isNew ? -999 : isLit ? time : lit0.x) : turned
  const y = isBurst ? (isPress ? nextY : keepY) : 0
  const z = isBurst ? (isPress ? nextZ : keepZ) : 1
  const w = isBurst ? (isPress ? nextW : keepW) : 1
  return vec4(x, y, z, w)
})

// What the picture needs each frame, worked out once so that no spot has to. Texel 0: the
// pointer; where the newest one is (x and y, as parts of the window) and how strong (z). Texels
// 1 to 6: the fireworks, three that open by themselves and three from presses; where (x in
// window heights, y), how old in seconds (z), and which color and shape (w). Texel 7: the
// firecrackers; how much of the string has burned (x), how much of a string is there (y), and
// how long ago it was lit (z). Texel 8: the light of all the fireworks together (x, y, z).
// Texel 9: the dragon's head; how high it is (x) and which way it is turned (y and z).
const cues = buffer({ size: [10, 1], float: 32, filter: 'nearest' }, p => {
  const wide = size.x / size.y
  let atX = 0.5
  let atY = 0.5
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    atX = mix(atX, finger.at.x / size.x, here > power ? 1 : 0)
    atY = mix(atY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
  }
  const k = p.cell.x
  // A firework that opens by itself: each of three keeps its own time, and takes a new place
  // and color every round.
  const j = clamp(k - 1, 0, 2)
  const every = j < 0.5 ? 3.4 : j < 1.5 ? 4.3 : 5.9
  const shift = j < 0.5 ? 0.2 : j < 1.5 ? 3.2 : 2.6
  const n = floor((time + shift) / every)
  const age = time + shift - n * every
  const pick = hash(n + j * 17.3, 1.7 + j)
  const ix = j < 0.5 ? 0.165 * wide + 0.1 + 0.26 * pick : j < 1.5 ? wide - 0.06 - 0.3 * pick : wide * (0.3 + 0.5 * pick)
  const iy = (j < 0.5 ? 0.86 : 0.76) + 0.1 * hash(n * 1.3 + j * 5.1, 9.2)
  const iw = floor(hash(n + j * 3.3, 4.4) * 2.999) + 0.999 * hash(n, j + 11.1)
  // One a press opened.
  const m = memo.at(vec2(clamp(k - 4, 0, 2), 0))
  // The firecrackers.
  const since = time - memo.at(vec2(3, 0)).x
  const isUp = since < RUN + REST - 2.5
  const burned = isUp ? clamp(since / RUN, 0, 1) : 0
  const there = isUp ? 1 : smoothstep(RUN + REST - 2.5, RUN + REST - 0.5, since)
  // The light of every firework that is open.
  let red = 0
  let green = 0
  let blue = 0
  for (let i = 0; i < BURSTS; i++) {
    const jj = clamp(i, 0, 2)
    const ev = jj < 0.5 ? 3.4 : jj < 1.5 ? 4.3 : 5.9
    const sh = jj < 0.5 ? 0.2 : jj < 1.5 ? 3.2 : 2.6
    const nn = floor((time + sh) / ev)
    const mm = memo.at(vec2(clamp(i - 3, 0, 2), 0))
    const old = i < 2.5 ? time + sh - nn * ev : time - mm.x
    const kind = i < 2.5 ? floor(hash(nn + jj * 3.3, 4.4) * 2.999) : floor(mm.w)
    const bright = old > 0 && old < LIFE ? smoothstep(0, 0.25, old) * (1 - smoothstep(LIFE * 0.35, LIFE, old)) : 0
    red = red + bright * (kind < 0.5 ? 1 : kind < 1.5 ? 1 : 0.35)
    green = green + bright * (kind < 0.5 ? 0.78 : kind < 1.5 ? 0.25 : 1)
    blue = blue + bright * (kind < 0.5 ? 0.35 : kind < 1.5 ? 0.18 : 0.55)
  }
  const turned = memo.at(vec2(4, 0)).x + 0.07 * sin(time * 0.8)
  const isHand = k < 0.5
  const isOwn = k > 0.5 && k < 3.5
  const isPressed = k > 3.5 && k < 6.5
  const isCrack = k > 6.5 && k < 7.5
  const isLight = k > 7.5 && k < 8.5
  return vec4(
    isHand ? atX : isOwn ? ix : isPressed ? m.y : isCrack ? burned : isLight ? red : wave(NECK + 0.02) + 0.02,
    isHand ? atY : isOwn ? iy : isPressed ? m.z : isCrack ? there : isLight ? green : cos(turned),
    isHand ? power : isOwn ? age : isPressed ? time - m.x : isCrack ? since : isLight ? blue : sin(turned),
    isHand ? 1 : isOwn ? iw : isPressed ? m.w : 1,
  )
})

// The fireworks, at less than half the window's sharpness, which is plenty for them. x: gold light. y: red. z: green. w: the white
// heads of the arms and the flash a firework opens with.
const bloom = buffer({ scale: 0.4, float: 16, filter: 'linear' }, p => {
  const xa = (p.uv.x * size.x) / size.y
  const v = p.uv.y
  let gold = 0
  let red = 0
  let green = 0
  let white = 0
  if (v > 0.5) {
    for (let k = 0; k < BURSTS; k++) {
      const burst = cues.at(vec2(1 + k, 0))
      const t = burst.z
      const live = t > 0 && t < LIFE ? 1 : 0
      const kind = floor(burst.w)
      const rnd = fract(burst.w)
      // The arms fly out fast and slow down, and all of it sinks a little as it fades.
      const dx = xa - burst.x
      const dy = v - (burst.y - 0.028 * t * t)
      const d = sqrt(dx * dx + dy * dy)
      const reach = (0.15 + 0.07 * rnd) * (1 - exp(-3.4 * t))
      const turn = (atan(dy, dx) / 6.28318) * ARMS + rnd * 7
      const arm = floor(turn)
      const tip = reach * (0.55 + 0.45 * hash(arm, kind * 3.1 + rnd * 40))
      const side = ((abs(fract(turn) - 0.5) * 6.28318) / ARMS) * d
      const fade = live * (1 - smoothstep(LIFE * 0.4, LIFE, t))
      const tail = clamp((tip - d) / (reach * 0.5 + 0.004), 0, 1)
      const streak = smoothstep(0.0058, 0.001, side) * (d < tip ? 1 : 0) * (1 - tail) * (1 - tail)
      const inner = reach * (0.3 + 0.2 * hash(arm + 31, rnd * 17))
      const short = smoothstep(0.005, 0.001, side) * (d < inner ? 1 : 0) * sq(1 - clamp((inner - d) / (reach * 0.3 + 0.004), 0, 1))
      const head = exp(-(sq(d - tip) + side * side) / 0.000028)
      const light = fade * (1.5 * streak * (0.78 + 0.22 * sin(time * 9 + arm * 2.4)) + 0.14 * exp(-(d * d) / (reach * reach * 0.8 + 0.0004)))
      gold = gold + (kind < 0.5 ? light : 0)
      red = red + (kind > 0.5 && kind < 1.5 ? light : 0)
      green = green + (kind > 1.5 ? light : 0)
      white = white + fade * (head + 0.8 * short) + live * 0.5 * exp(-t * 7) * exp(-(d * d) / 0.003)
    }
  }
  return vec4(gold, red, green, white)
})

const night = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const hand = cues.at(vec2(0, 0))
  const flash = cues.at(vec2(8, 0))

  const here = town.sample(vec2(u, v))
  const isClose = here.w > 1.5 ? 1 : 0
  const own = clamp(here.w - 2 * isClose, 0, 1)
  const sky = clamp(-here.w, 0, 1)
  let r = here.x
  let g = here.y
  let b = here.z
  // Paint and light, as in the still part.
  const put = (m: number, cr: number, cg: number, cb: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
  }
  const glow = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  // The fireworks, in the open sky, and a little of their light on the roofs and the street.
  const fw = bloom.sample(vec2(u, v))
  r = lit(r, sky * (fw.x + 1.1 * fw.y + 0.3 * fw.z + fw.w))
  g = lit(g, sky * (0.78 * fw.x + 0.22 * fw.y + 1.15 * fw.z + 0.95 * fw.w))
  b = lit(b, sky * (0.35 * fw.x + 0.18 * fw.y + 0.55 * fw.z + 0.85 * fw.w))
  const spill = 0.07 * (1 - sky) * (1 - 0.6 * isClose)
  glow(spill, flash.x, flash.y, flash.z)

  // The lit windows and the small lanterns waver like flames.
  const lamp = smoothstep(0.35, 0.8, own)
  const waver = 0.94 + 0.04 * sin(time * 2.3 + xa * 40 + v * 17) + 0.03 * sin(time * 4.1 + xa * 13)
  r = clamp(r * mix(1, waver, lamp), 0, 1)
  g = clamp(g * mix(1, waver, lamp), 0, 1)
  b = clamp(b * mix(1, waver, lamp), 0, 1)

  // A round paper lantern hanging from a knot at (kx, ky): `big` is its size, `i` which one it
  // is, and `dim` how far off. It swings a little by itself and more when the pointer is near,
  // which also makes it glow.
  const lantern = (kx: number, ky: number, big: number, i: number, dim: number) => {
    const midY = ky - big * 2.1
    const close = hand.z * exp(-(sq(kx - hand.x * wide) + sq(midY - hand.y)) / 0.03)
    const swing = (0.07 + 0.5 * close) * sin(time * (1.5 + 1.6 * close) + i * 1.9)
    const px = xa - kx
    const py = v - ky
    const lean = 1 - 0.5 * swing * swing
    const lx = px * lean + py * swing
    const ly = py * lean - px * swing + big * 2.1
    const ax = abs(lx)
    const paper = sqrt(sq(lx / (big * 1.14)) + sq(ly / big))
    const warmth = dim * (1 + 0.8 * close)
    glow(0.42 * warmth * exp(-(lx * lx + ly * ly) / (big * big * 3.2)), 1, 0.34, 0.14)
    // The cord it hangs by, and the tassel under it.
    const isCord = ax < big * 0.075 && ly > -big * 1.9 && ly < big * 2.1 ? 1 : 0
    const isTuft = ax < big * 0.22 && ly > -big * 2.75 && ly < -big * 1.8 ? 1 : 0
    put(max(isCord, isTuft), 0.84 * dim, 0.13 * dim, 0.08 * dim)
    // The paper: lit from inside, with dark ribs, and a gold cap above and below.
    const ribs = 1 - 0.28 * smoothstep(0.7, 0.95, abs(fract(lx / (big * 0.46) + 0.5) - 0.5) * 2)
    const shade = min(1, warmth * 1.05)
    put(smoothstep(1 + e / big, 1 - e / big, paper), mix(1, 0.86, smoothstep(0.2, 1, paper)) * shade, mix(0.58, 0.1, smoothstep(0.1, 0.9, paper)) * ribs * shade, mix(0.28, 0.06, smoothstep(0.1, 0.9, paper)) * shade)
    put(ax < big * 0.46 && abs(abs(ly) - big * 1.01) < big * 0.11 ? 1 : 0, 0.95 * dim, 0.72 * dim, 0.3 * dim)
  }
  // The same from far off: only the light, the paper, and a tassel.
  const bulb = (kx: number, ky: number, big: number, i: number, dim: number) => {
    const swing = 0.07 * sin(time * 1.5 + i * 1.9)
    const lx = xa - kx + (v - ky) * swing
    const ly = v - ky + big * 2.1
    const paper = sqrt(sq(lx / (big * 1.14)) + sq(ly / big))
    glow(0.42 * dim * exp(-(lx * lx + ly * ly) / (big * big * 3.2)), 1, 0.34, 0.14)
    put(abs(lx) < big * 0.12 && ly > -big * 2.6 && ly < big * 2.1 ? 1 : 0, 0.8 * dim, 0.13 * dim, 0.08 * dim)
    put(smoothstep(1 + e / big, 1 - e / big, paper), mix(1, 0.86, smoothstep(0.2, 1, paper)) * dim, mix(0.58, 0.1, smoothstep(0.1, 0.9, paper)) * dim, mix(0.28, 0.06, smoothstep(0.1, 0.9, paper)) * dim)
  }
  // A string of them across the street, sagging in the middle.
  const strung = (y0: number, sag: number, gap: number, big: number, phase: number, dim: number, seen: number) => {
    const line = y0 - sag * 4 * u * (1 - u)
    const i = floor(xa / gap + phase)
    const kx = (i + 0.5 - phase) * gap
    const ku = kx / wide
    const ky = y0 - sag * 4 * ku * (1 - ku)
    put(smoothstep(0.0013 + e, 0.0013 - e, abs(v - line)) * seen, 0.13, 0.06, 0.05)
    // A little of the light of the one beside it, so that there is no seam between them.
    const side = xa > kx ? kx + gap : kx - gap
    glow(0.42 * dim * seen * exp(-(sq(xa - side) + sq(v - ky + big * 2.1)) / (big * big * 3.2)), 1, 0.34, 0.14)
    if (seen > 0.5) lantern(kx, ky, big, i + phase * 9, dim)
  }
  if (v > 0.58 && v < 0.78) {
    const line = 0.76 - 0.4 * u * (1 - u)
    const i = floor(xa / 0.1 + 0.1)
    const kx = (i + 0.4) * 0.1
    const ky = 0.76 - 0.4 * (kx / wide) * (1 - kx / wide)
    put(smoothstep(0.0013 + e, 0.0013 - e, abs(v - line)) * (1 - isClose), 0.13, 0.06, 0.05)
    if (isClose < 0.5) bulb(kx, ky, 0.0125, i, 0.72)
  }
  if (v > 0.58 && v < 0.88) strung(0.86, 0.17, 0.14, 0.019, 0.65, 0.86, 1 - isClose)
  if (v > 0.6) strung(0.955, 0.2, 0.19, 0.027, 0.3, 1, 1)
  // The two big ones at the shopfront's columns.
  if (xl < 0.27 && v > 0.44 && v < 0.67) {
    lantern(0.165 * wide + (xl < 0.1 ? 0.012 : 0.186), 0.652, 0.031, xl < 0.1 ? 3 : 8, 1)
  }

  // The dragon. Its body is a gold ribbon of scales with a red fin along the back, a pale
  // belly, and a fringe underneath, carried on poles.
  if (v > 0.19 && v < 0.68 && xl > 0.26) {
    const head = cues.at(vec2(9, 0))
    const yb = wave(xr)
    const steep = (wave(xr + 0.004) - yb) / 0.004
    const thick = girth(xr, wide) * (xr > NECK ? 1 : 0)
    // The poles, behind the body.
    const k = floor((xr - POLE + GAP * 0.5) / GAP)
    const px = POLE + GAP * max(k, 0)
    const isPole = wide * 0.835 - px > 0.44 ? 1 : 0
    const poleTop = wave(px) - girth(px, wide) * 0.5
    put(isPole * box(abs(xr - px), v, -1, 0.0036, 0.2, poleTop, e), 0.42, 0.26, 0.13)
    put(box(abs(xr - HEAD), v, -1, 0.0036, 0.2, head.x - 0.05, e), 0.42, 0.26, 0.13)
    if (thick > 0.002) {
      const q = (v - yb) / (thick * sqrt(1 + steep * steep))
      const s = xr / 0.021
      const fin = 1 - abs(fract(s * 0.5) - 0.5) * 2
      const inFin = (q > 0.9 ? 1 : 0) * smoothstep(0.02, -0.02, (q - 1) / 0.75 - fin)
      const inBody = smoothstep(1 + e / thick, 1 - e / thick, abs(q))
      const inFringe = (q < -0.9 ? 1 : 0) * smoothstep(1.42, 1.34, -q) * (fract(s * 2.3) < 0.55 ? 1 : 0)
      glow(0.3 * exp(-sq(max(abs(q) - 1, 0)) / 0.9), 1, 0.66, 0.2)
      put(inFringe, 1, 0.86, 0.52)
      put(inFin, mix(1, 0.95, fin), mix(0.72, 0.2, smoothstep(0.1, 0.5, (q - 1) / 0.75 + 0.25)), 0.1)
      // Scales in staggered rows, each with a dark edge; redder toward the back.
      const row = floor((q + 1) * 2.5)
      const sc = fract(s + 0.5 * mod(row, 2))
      const rim = smoothstep(0.24, 0.08, sc)
      const round = 0.72 + 0.28 * (1 - q * q)
      put(inBody, mix(1, 0.86, rim) * round, mix(0.74, 0.38, rim) * round, mix(0.2, 0.07, rim) * round)
      put(inBody * smoothstep(0.62, 0.74, q), 0.92, 0.16, 0.1)
      const belly = smoothstep(-0.5, -0.62, q)
      put(inBody * belly, mix(1, 0.9, smoothstep(0.86, 0.94, fract(s * 0.5))), mix(0.9, 0.3, smoothstep(0.86, 0.94, fract(s * 0.5))), mix(0.62, 0.2, smoothstep(0.86, 0.94, fract(s * 0.5))))
    }

    // Its head, held high on the leader's pole and turned toward the pointer: a mane of red and
    // orange tufts, antlers, a gold face with a red nose and brow, a big round eye, an open
    // mouth with teeth and a tongue, whiskers, and a pale beard.
    if (xr < 0.33) {
      const lx = HEAD - xr
      const ly = v - head.x
      const fx = lx * head.y + ly * head.z
      const fy = -lx * head.z + ly * head.y
      const fly = sin(time * 2.1)
      const flap = sin(time * 2.1 + 1.3)
      // The mane, flying back.
      let maneA = 1
      let maneB = 1
      for (let i = 0; i < 5; i++) {
        const lift = 0.016 * sin(time * 2.1 + i * 1.3)
        const d = limb(fx, fy, -0.03, 0.045 - 0.026 * i, -0.125 - 0.012 * mod(i, 2), 0.075 - 0.04 * i + lift, 0.016, 0.002)
        maneA = mod(i, 2) < 0.5 ? min(maneA, d) : maneA
        maneB = mod(i, 2) > 0.5 ? min(maneB, d) : maneB
      }
      put(smoothstep(e, -e, maneA), mix(0.95, 1, smoothstep(-0.006, 0, maneA)), mix(0.16, 0.5, smoothstep(-0.006, 0, maneA)), 0.1)
      put(smoothstep(e, -e, maneB), 1, mix(0.5, 0.78, smoothstep(-0.006, 0, maneB)), mix(0.1, 0.25, smoothstep(-0.006, 0, maneB)))
      // The antlers.
      const antler = min(min(limb(fx, fy, -0.035, 0.036, -0.082, 0.092, 0.0075, 0.003), limb(fx, fy, -0.02, 0.04, -0.06, 0.107, 0.008, 0.0038)), limb(fx, fy, -0.043, 0.079, -0.018, 0.109, 0.005, 0.002))
      put(smoothstep(e, -e, antler), mix(0.8, 1, smoothstep(-0.005, 0, antler)), mix(0.6, 0.9, smoothstep(-0.005, 0, antler)), mix(0.3, 0.6, smoothstep(-0.005, 0, antler)))
      // The beard and the whiskers.
      const beard = min(min(limb(fx, fy, 0.008, -0.055, -0.008, -0.108 + 0.004 * fly, 0.011, 0.002), limb(fx, fy, 0.034, -0.064, 0.024, -0.112 + 0.006 * flap, 0.009, 0.002)), limb(fx, fy, 0.058, -0.066, 0.055, -0.1, 0.007, 0.002))
      put(smoothstep(e, -e, beard), 1, 0.93, 0.78)
      const whisker = min(limb(fx, fy, 0.094, -0.004, 0.134, 0.022 + 0.008 * fly, 0.0042, 0.003), limb(fx, fy, 0.134, 0.022 + 0.008 * fly, 0.16, 0.062 + 0.014 * flap, 0.003, 0.0012))
      put(smoothstep(e, -e, whisker), 0.95, 0.2, 0.12)
      // The lower jaw, the inside of the mouth, and the tongue.
      const jaw = limb(fx, fy, -0.012, -0.038, 0.072, -0.064, 0.0175, 0.011)
      put(smoothstep(e, -e, jaw), mix(0.86, 1, smoothstep(-0.008, 0, jaw)), mix(0.5, 0.8, smoothstep(-0.008, 0, jaw)), mix(0.14, 0.4, smoothstep(-0.008, 0, jaw)))
      put(smoothstep(e, -e, limb(fx, fy, 0.0, -0.03, 0.076, -0.041, 0.0125, 0.0115)), 0.42, 0.04, 0.05)
      put(smoothstep(e, -e, limb(fx, fy, 0.022, -0.046, 0.074, -0.048, 0.006, 0.004)), 0.96, 0.3, 0.24)
      // The neck, the skull, and the snout, darker underneath.
      const face = min(min(sqrt(sq(fx + 0.046) + sq(fy + 0.012)) - 0.041, (oval(fx, fy, -0.005, 0.006, 0.052, 0.046) - 1) * 0.046), limb(fx, fy, 0.02, 0.0, 0.082, -0.007, 0.03, 0.0245))
      const under = 0.8 + 0.2 * smoothstep(-0.05, 0.03, fy)
      const edge = smoothstep(-0.006, 0, face)
      put(smoothstep(e, -e, face), mix(1, 0.8, edge) * under, mix(0.76, 0.42, edge) * under, mix(0.22, 0.08, edge) * under)
      // Scales on the neck.
      const neck = smoothstep(-0.02, -0.035, fx) * smoothstep(e, -e, face + 0.006)
      put(neck * smoothstep(0.26, 0.1, fract(fx / 0.02 + 0.5 * floor(fy / 0.016))), 0.86, 0.4, 0.08)
      // Teeth along the upper lip.
      const tooth = 1 - abs(fract(fx / 0.0125) - 0.5) * 2
      put((fx > 0.03 && fx < 0.098 ? 1 : 0) * (fy < -0.0305 ? 1 : 0) * smoothstep(0.03, -0.03, (-0.0305 - fy) / 0.013 - tooth), 1, 0.97, 0.9)
      // The nose, the brow, a red ball on the forehead, and the eye.
      put(smoothstep(e, -e, sqrt(sq(fx - 0.099) + sq(fy - 0.006)) - 0.0135), 0.92, 0.15, 0.1)
      put(smoothstep(e, -e, sqrt(sq(fx - 0.104) + sq(fy - 0.004)) - 0.004), 0.3, 0.03, 0.04)
      const brow = min(limb(fx, fy, -0.004, 0.045, 0.05, 0.041, 0.0085, 0.0045), limb(fx, fy, 0.05, 0.041, 0.067, 0.054, 0.0045, 0.001))
      put(smoothstep(e, -e, brow), 0.95, mix(0.18, 0.5, smoothstep(-0.005, 0, brow)), 0.1)
      put(smoothstep(e, -e, sqrt(sq(fx + 0.002) + sq(fy - 0.062)) - 0.0095), 0.95, 0.16, 0.12)
      const eyeAt = sqrt(sq(fx - 0.022) + sq(fy - 0.021))
      put(smoothstep(e, -e, eyeAt - 0.0195), 0.6, 0.12, 0.06)
      put(smoothstep(e, -e, eyeAt - 0.0165), 1, 0.98, 0.94)
      put(smoothstep(e, -e, sqrt(sq(fx - 0.026) + sq(fy - 0.02)) - 0.009), 0.05, 0.03, 0.04)
      put(smoothstep(e, -e, sqrt(sq(fx - 0.029) + sq(fy - 0.024)) - 0.003), 1, 1, 1)
    }
  }

  // The firecrackers: two rows of small red tubes down a cord, a gold knot at the top. When
  // they are lit the string burns from the foot up in small sparks, with smoke drifting off.
  if (xl > 0.155 && xl < 0.325 && v > 0.24 && v < 0.78) {
    const crack = cues.at(vec2(7, 0))
    const burnt = CR_FOOT + crack.x * (CR_TOP - CR_FOOT)
    const dx = abs(xl - CR_X)
    const along = (CR_TOP - v) / 0.0125
    const rowY = CR_TOP - (floor(along) + 0.5) * 0.0125
    const unburnt = rowY > burnt && v < CR_TOP && v > CR_FOOT ? crack.y : 0
    // One tube each side of the cord in every row, leaning out and down.
    const ax = dx - 0.0085
    const ay = (fract(along) - 0.5) * 0.0125
    const tx = ax * 0.906 + ay * 0.423
    const ty = -ax * 0.423 + ay * 0.906
    const tube = box(tx, ty, -0.0065, 0.0065, -0.0034, 0.0034, e)
    put((dx < 0.0012 && v > burnt && v < CR_TOP + 0.012 ? 1 : 0) * crack.y, 0.25, 0.14, 0.08)
    put(tube * unburnt, mix(0.95, 0.62, smoothstep(-0.002, 0.003, ty)), mix(0.16, 0.05, smoothstep(-0.002, 0.003, ty)), 0.07)
    put(tube * unburnt * (tx > 0.0055 ? 1 : 0), 0.95, 0.72, 0.3)
    put(smoothstep(0.0075 + e, 0.0075 - e, sqrt(sq(xl - CR_X) + sq(v - CR_TOP - 0.012))) * crack.y, 0.95, 0.72, 0.3)
    const since = crack.z
    if (since < RUN + 3) {
      const isOn = since > 0 && since < RUN ? 1 : 0
      // A small steady light where it is burning, and sparks thrown out of it.
      glow(0.75 * isOn * exp(-(sq(xl - CR_X) + sq(v - burnt)) / 0.0005), 1, 0.8, 0.45)
      for (let i = 0; i < 6; i++) {
        const turn = since / 0.34 + i / 6
        const born = floor(turn)
        const old = fract(turn)
        const aim = 6.28318 * hash(born + i * 7.7, 2.3)
        const fast = 0.03 + 0.05 * hash(born, i + 5.5)
        const from = CR_FOOT + clamp(((born - i / 6) * 0.34) / RUN, 0, 1) * (CR_TOP - CR_FOOT)
        const sx = CR_X + cos(aim) * fast * old
        const sy = from + sin(aim) * fast * old - 0.06 * old * old
        const isBorn = born * 0.34 < RUN && since > i * 0.057 ? 1 : 0
        glow(isBorn * (1 - old) * smoothstep(0.0032, 0.001, sqrt(sq(xl - sx) + sq(v - sy))), 1, 0.9, 0.6)
      }
      // The smoke.
      for (let i = 0; i < 2; i++) {
        const turn = since / 1.8 + i / 2
        const old = fract(turn)
        const from = CR_FOOT + clamp(((floor(turn) - i / 2) * 1.8) / RUN, 0, 1) * (CR_TOP - CR_FOOT)
        const cx = CR_X + 0.012 * sin(i * 2.1 + old * 4) + 0.035 * old
        const cy = from + 0.02 + 0.12 * old
        const fat = 0.016 + 0.04 * old
        const isBorn = floor(turn) * 1.8 < RUN + 0.6 && since > i * 0.9 ? 1 : 0
        const puff = isBorn * 0.3 * (1 - old) * smoothstep(0, 0.15, old) * exp(-(sq(xl - cx) + sq(v - cy)) / (fat * fat))
        put(puff, 0.62, 0.56, 0.56)
      }
    }
  }

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.72 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.3 * (ex * ex + ey * ey))
  // A grain finer than a screen's steps, so the wide glows do not show bands.
  const grain = (hash(p.point.x, p.point.y) - 0.5) / 140
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp((b + 0.012 * quiet) * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [town, memo, cues, bloom, night] })

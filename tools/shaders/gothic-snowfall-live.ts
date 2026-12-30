// Gothic Snowfall Live. A gothic cathedral on a winter night, quiet and cold. Right of the chat
// its west front stands in the moonlight: two towers with spires, pinnacles, and crockets, tall
// pointed windows lit amber from inside, and a rose window glowing crimson, violet, and gold over
// the door. Left of the chat a bare, twisted tree stands in front of a large pale moon with three
// ravens on its limbs, beside an iron fence and an old lamp whose halo shows up the snow. Far
// roofs and small spires lie along the foot of the sky, thin cloud drifts over the moon, and snow
// comes down at five distances. The pointer leans the snowfall its way and parts the flakes round
// it. A press startles the ravens: they take off one after another, circle the moon, and settle
// again, while a gust turns the snow about the place that was pressed. Now and then something far
// off startles them without any help.
// "stone" draws what holds still, once; "flock" remembers when the ravens last took off and where
// the last gust began; "cues" works out, once a frame, where each raven is and what the wind and
// the pointer are doing; the picture adds what moves.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights are parts of the window from its foot; widths are in window heights. Where the snow
// lies.
const GROUND = 0.085
// The moon: how far right of the sidebar's edge, how high, and how big.
const MOON_X = 0.105
const MOON_Y = 0.74
const MOON_R = 0.08
// The lamp: how far right of the sidebar's edge it stands, and how high its flame is.
const LAMP_X = 0.203
const LAMP_Y = 0.353
// The west front: its middle from the right edge, half its middle bay, how far out each tower's
// middle is, and half a tower.
const FRONT = 0.128
const BAY = 0.04
const TOWER = 0.078
const HALF = 0.038
// Up the front: the top of the towers, the tip of the spires, the foot and the top of the gable,
// and the middle and size of the rose window.
const EAVES = 0.74
const TIP = 0.955
const GABLE = 0.548
const PEAK = 0.662
const ROSE_Y = 0.462
const ROSE_R = 0.034
// Seconds the ravens stay up, how often something startles them by itself, and when in that
// round it does.
const FLY = 8.6
const STORY = 150
const CUE = 23
// The middle of the ravens' round, from the sidebar's edge and from the foot of the window.
const ROUND_X = 0.2
const ROUND_Y = 0.725

// tree table: start
const LIMBS = 54
const SEG = table([
  [0.07, 0.07, 0.063, 0.16],
  [0.063, 0.16, 0.078, 0.245],
  [0.078, 0.245, 0.069, 0.325],
  [0.069, 0.325, 0.082, 0.4],
  [0.068, 0.092, 0.043, 0.078],
  [0.073, 0.092, 0.1, 0.079],
  [0.071, 0.325, 0.04, 0.405],
  [0.04, 0.405, 0.006, 0.452],
  [0.006, 0.452, -0.035, 0.515],
  [-0.035, 0.515, -0.058, 0.6],
  [0.006, 0.452, -0.024, 0.444],
  [-0.024, 0.444, -0.052, 0.47],
  [-0.035, 0.515, -0.076, 0.532],
  [-0.076, 0.532, -0.102, 0.58],
  [0.04, 0.405, 0.021, 0.475],
  [0.021, 0.475, 0.031, 0.535],
  [0.031, 0.535, 0.013, 0.598],
  [0.082, 0.4, 0.093, 0.49],
  [0.093, 0.49, 0.074, 0.57],
  [0.074, 0.57, 0.088, 0.66],
  [0.088, 0.66, 0.07, 0.75],
  [0.07, 0.75, 0.083, 0.84],
  [0.083, 0.84, 0.072, 0.925],
  [0.074, 0.57, 0.047, 0.612],
  [0.047, 0.612, 0.013, 0.626],
  [0.013, 0.626, -0.02, 0.655],
  [-0.02, 0.655, -0.05, 0.71],
  [-0.05, 0.71, -0.066, 0.78],
  [0.088, 0.66, 0.128, 0.7],
  [0.128, 0.7, 0.176, 0.706],
  [0.176, 0.706, 0.214, 0.742],
  [0.214, 0.742, 0.234, 0.8],
  [0.07, 0.75, 0.036, 0.8],
  [0.036, 0.8, 0.021, 0.87],
  [0.083, 0.84, 0.111, 0.884],
  [0.111, 0.884, 0.105, 0.94],
  [0.128, 0.7, 0.146, 0.762],
  [0.146, 0.762, 0.171, 0.802],
  [-0.02, 0.655, -0.026, 0.716],
  [-0.026, 0.716, -0.01, 0.764],
  [0.073, 0.305, 0.114, 0.384],
  [0.114, 0.384, 0.158, 0.424],
  [0.158, 0.424, 0.204, 0.43],
  [0.204, 0.43, 0.25, 0.46],
  [0.25, 0.46, 0.284, 0.52],
  [0.158, 0.424, 0.174, 0.49],
  [0.174, 0.49, 0.2, 0.534],
  [0.2, 0.534, 0.195, 0.59],
  [0.25, 0.46, 0.276, 0.446],
  [0.276, 0.446, 0.305, 0.456],
  [0.114, 0.384, 0.136, 0.36],
  [0.136, 0.36, 0.166, 0.356],
  [0.204, 0.43, 0.225, 0.47],
  [0.225, 0.47, 0.222, 0.512],
])
const FAT = table([
  [0.0205, 0.0183, 0.0775, 0],
  [0.0183, 0.0163, 0.1738, 0],
  [0.0163, 0.0143, 0.1118, 0],
  [0.0143, 0.0125, 0.1708, 0],
  [0.011, 0.004, 0.8725, 0],
  [0.011, 0.004, 0.901, 0],
  [0.0105, 0.0083, 0.3613, 0],
  [0.0083, 0.0068, 0.5861, 0],
  [0.0068, 0.0049, 0.5455, 0],
  [0.0049, 0.0026, 0.2612, 0],
  [0.004, 0.0028, 0.9662, 0],
  [0.0028, 0.0013, 0.7328, 0],
  [0.004, 0.0028, 0.9237, 0],
  [0.0028, 0.0013, 0.4763, 0],
  [0.005, 0.0037, 0.262, 0],
  [0.0037, 0.0025, 0.1644, 0],
  [0.0025, 0.0013, 0.2747, 0],
  [0.0122, 0.0105, 0.1213, 0],
  [0.0105, 0.0089, 0.2311, 0],
  [0.0089, 0.0071, 0.1537, 0],
  [0.0071, 0.0054, 0.1961, 0],
  [0.0054, 0.0036, 0.143, 0],
  [0.0036, 0.002, 0.1283, 0],
  [0.0062, 0.0053, 0.5408, 0],
  [0.0053, 0.0047, 0.9247, 0],
  [0.0047, 0.0039, 0.7512, 0],
  [0.0039, 0.0028, 0.4789, 0],
  [0.0028, 0.0016, 0.2228, 0],
  [0.0062, 0.005, 0.7071, 0],
  [0.005, 0.004, 0.9923, 0],
  [0.004, 0.0029, 0.726, 0],
  [0.0029, 0.0016, 0.326, 0],
  [0.004, 0.0027, 0.5623, 0],
  [0.0027, 0.0012, 0.2095, 0],
  [0.0034, 0.0023, 0.5369, 0],
  [0.0023, 0.0011, 0.1065, 0],
  [0.0034, 0.0021, 0.2788, 0],
  [0.0021, 0.0011, 0.53, 0],
  [0.003, 0.002, 0.0979, 0],
  [0.002, 0.0011, 0.3162, 0],
  [0.0102, 0.008, 0.4606, 0],
  [0.008, 0.0065, 0.7399, 0],
  [0.0065, 0.0053, 0.9916, 0],
  [0.0053, 0.0039, 0.8376, 0],
  [0.0039, 0.0022, 0.493, 0],
  [0.0044, 0.0032, 0.2356, 0],
  [0.0032, 0.0023, 0.5087, 0],
  [0.0023, 0.0013, 0.0889, 0],
  [0.003, 0.0021, 0.8805, 0],
  [0.0021, 0.0011, 0.9454, 0],
  [0.0034, 0.0022, 0.6757, 0],
  [0.0022, 0.0011, 0.9912, 0],
  [0.003, 0.002, 0.4648, 0],
  [0.002, 0.0011, 0.0712, 0],
])
const PERCH = table([
  [0.181, 0.4321, -1, 5.3],
  [0.031, 0.6232, 1, 2.4],
  [0.152, 0.7067, -1, 0.4],
])
// tree table: end

// The snow's five distances, far to near: how many of a flake's squares fit in the window's
// height, how many squares it falls in a second, how big the flake is in its square (squared),
// and how bright.
const SNOW = table([
  [37.04, 1.037, 0.00269, 0.42],
  [26.32, 1.105, 0.00277, 0.62],
  [17.86, 1.143, 0.00287, 0.82],
  [11.36, 1.091, 0.0025, 0.9],
  [6.25, 0.9375, 0.0025, 0.52],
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
// How far outside a pointed opening a spot is (below 0 inside). `ax` is how far the spot is from
// the opening's middle; the opening is 2w wide, stands on y0, and its sides turn in at ys. `k`
// sets the point: 1 is a round head, 2 a point as tall as an even triangle, 3 a lancet.
const arch = (ax: number, y: number, w: number, y0: number, ys: number, k: number) => {
  const cx = ax + (k - 1) * w
  const dy = max(y - ys, 0)
  return max(max(ax - w, y0 - y), sqrt(cx * cx + dy * dy) - k * w)
}
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))

// A raven sitting, seen from the side and facing right, its feet at 0: how far outside it a spot
// is. `nod` tips its head (0 to 1).
const sitter = (x: number, y: number, nod: number) => {
  const hx = 0.0105 + 0.002 * nod
  const hy = 0.039 - 0.002 * nod
  const body = limb(x, y, -0.0115, 0.0125, 0.004, 0.0255, 0.0068, 0.0108)
  const neck = limb(x, y, 0.004, 0.0275, hx, hy, 0.0092, 0.0076)
  const tail = limb(x, y, -0.0105, 0.0135, -0.028, -0.0005, 0.0056, 0.003)
  const beak = limb(x, y, hx + 0.004, hy + 0.0012, hx + 0.0155, hy - 0.003 - 0.003 * nod, 0.0036, 0.0008)
  const legs = min(limb(x, y, -0.0005, 0, 0.0005, 0.012, 0.0013, 0.002), limb(x, y, 0.0045, 0, 0.004, 0.012, 0.0013, 0.002))
  return min(min(body, neck), min(min(tail, beak), legs))
}
// A raven flying to the right, its middle at 0. `near` and `far` are how high its two wings are
// (-1 down to 1 up).
const flyer = (x: number, y: number, near: number, far: number) => {
  const body = limb(x, y, -0.013, 0, 0.009, 0.0015, 0.0042, 0.0046)
  const head = limb(x, y, 0.009, 0.0015, 0.0215, 0, 0.0038, 0.0008)
  const tail = limb(x, y, -0.013, 0, -0.0275, -0.0015, 0.003, 0.0044)
  const tipA = 0.003 + 0.031 * near
  const tipB = 0.003 + 0.027 * far
  const wingIn = limb(x, y, 0.003, 0.003, -0.005, 0.003 + 0.55 * (tipA - 0.003), 0.0058, 0.0046)
  const wingOut = limb(x, y, -0.005, 0.003 + 0.55 * (tipA - 0.003), -0.019, tipA, 0.0046, 0.0008)
  const wingFar = limb(x, y, 0.004, 0.003, -0.012, tipB, 0.005, 0.0009)
  return min(min(min(body, head), tail), min(min(wingIn, wingOut), wingFar))
}

// Everything that holds still. x, y, z: its color. w: above 0, how much it shines by its own
// light; below 0, open sky.
const stone = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide

  // The sky: deep blue low down, blue-black overhead.
  const high = smoothstep(0.06, 1, v)
  let r = mix(0.11, 0.024, high)
  let g = mix(0.19, 0.05, high)
  let b = mix(0.4, 0.14, high)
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

  // The moon's light in the air, a few stars away from it, and the moon with its gray seas.
  const mx = xl - MOON_X
  const my = v - MOON_Y
  const fromMoon = sqrt(mx * mx + my * my)
  const air = 0.3 * exp(-(fromMoon * fromMoon) / 0.1) + 0.32 * exp(-(fromMoon * fromMoon) / 0.017)
  glow(air, 0.5, 0.68, 0.98)
  // A little mist low down, and the night a shade lighter behind the cathedral so it stands out.
  glow(0.16 * exp(-((v - 0.14) * (v - 0.14)) / 0.02) + 0.13 * exp(-((xr - FRONT) * (xr - FRONT)) / 0.09 - ((v - 0.62) * (v - 0.62)) / 0.3), 0.4, 0.56, 0.95)
  const sx = xa / 0.021
  const sy = v / 0.021
  const sdx = fract(sx) - 0.2 - 0.6 * hash(floor(sx) + 3.1, floor(sy))
  const sdy = fract(sy) - 0.2 - 0.6 * hash(floor(sx), floor(sy) + 7.7)
  const star = (hash(floor(sx), floor(sy)) > 0.955 ? 1 : 0) * smoothstep(0.0017, 0.0004, sqrt(sdx * sdx + sdy * sdy) * 0.021) * (0.3 + 0.7 * hash(floor(sx) + 9.2, floor(sy) + 1.3))
  glow(star * smoothstep(0.24, 0.42, v) * (1 - clamp(air * 2.4, 0, 1)), 0.75, 0.82, 1)
  const seas = smoothstep(0.05, 0.8, sin(mx * 37 + 1.2) * sin(my * 31 + 0.4) + 0.4 * sin(mx * 83 + my * 47 + 2))
  const rim = 1 - 0.22 * (fromMoon / MOON_R) * (fromMoon / MOON_R)
  const moon = smoothstep(MOON_R + e, MOON_R - e, fromMoon)
  r = mix(r, mix(0.9, 0.6, 0.6 * seas) * rim, moon)
  g = mix(g, mix(0.94, 0.67, 0.6 * seas) * rim, moon)
  b = mix(b, mix(1, 0.82, 0.6 * seas) * rim, moon)

  // Far roofs and small spires along the foot of the sky, in two rows, the nearer with a few lit
  // windows. Snow lies on every roof.
  if (v < 0.37) {
    const la = xa / 0.052 + 2.3
    const ia = floor(la)
    const fa = abs(fract(la) - 0.5)
    const wallA = 0.166 + 0.045 * hash(ia, 1.7)
    const roofA = wallA + (hash(ia, 4.2) > 0.25 ? 0.042 : 0.012) * (1 - fa * 2)
    const spireA = hash(ia, 9.1) > 0.82 ? wallA + 0.15 * clamp(1 - fa / 0.12, 0, 1) : 0
    const topA = max(roofA, spireA)
    put(smoothstep(topA + e, topA - e, v), 0.062, 0.1, 0.205, 0)
    put(smoothstep(roofA + e, roofA - e, v) * smoothstep(roofA - 0.008 - e, roofA - 0.008 + e, v), 0.2, 0.28, 0.48, 0)
    const lb = xa / 0.083 + 5.6
    const ib = floor(lb)
    const fb = fract(lb)
    const wallB = 0.13 + 0.045 * hash(ib, 6.3)
    const roofB = wallB + (hash(ib, 2.8) > 0.4 ? 0.06 * (1 - abs(fb - 0.5) * 2) : abs(fb - 0.5) < 0.42 ? 0.034 : 0)
    const house = smoothstep(roofB + e, roofB - e, v)
    put(house, 0.03, 0.044, 0.09, 0)
    put(house * smoothstep(roofB - 0.0095 - e, roofB - 0.0095 + e, v), 0.4, 0.5, 0.75, 0)
    const wx = fb * 5
    const wy = (v - 0.092) / 0.019
    const lampB = hash(ib * 7 + floor(wx), floor(wy))
    put(house * box(fract(wx), fract(wy), 0.3, 0.7, 0.25, 0.75, 0.09) * (lampB > 0.7 && v < wallB - 0.004 && fb > 0.1 && fb < 0.9 ? 1 : 0), 1, 0.74, 0.4, 0.55)
  }

  if (xr < 0.72) {
    // The nave, running back from the west front: a snowy roof, a wall of lit pointed windows, a
    // lower aisle with its own roof, and a pier with a pinnacle and a flying buttress to each bay.
    // It stops short of the tree when the window is narrow.
    const back = xr - 0.24
    if (back > 0 && xl > 0.36) {
      const ridge = 0.585 - 0.2 * back
      const eave = 0.462 - 0.15 * back
      const lean = 0.335 - 0.1 * back
      const aisle = 0.272 - 0.08 * back
      const bay = (xr - 0.262) / 0.064
      const across = (fract(bay) - 0.5) * 0.064
      const slate = 0.86 + 0.14 * smoothstep(0.3, 0.7, fract(xr / 0.011 + v * 20))
      put(smoothstep(ridge + e, ridge - e, v), 0.4 * slate, 0.5 * slate, 0.78 * slate, 0)
      put(smoothstep(eave + e, eave - e, v), 0.06, 0.082, 0.15, 0)
      put(box(xr, v, 0.24, 9, eave - 0.008, eave, e), 0.11, 0.15, 0.25, 0)
      const win = arch(abs(across), v, 0.0115, lean + 0.022, eave - 0.052, 2)
      glow(0.3 * exp(-(max(win, 0) * max(win, 0)) / 0.00012), 1, 0.62, 0.25)
      put(smoothstep(e, -e, win), mix(1, 0.86, smoothstep(lean, eave, v)), 0.7, 0.36, 0.85)
      put(smoothstep(e, -e, win) * (abs(across) < 0.0011 || fract(v / 0.016) < 0.1 ? 1 : 0), 0.05, 0.05, 0.09, 0)
      put(smoothstep(lean + e, lean - e, v), 0.3, 0.39, 0.64, 0)
      put(smoothstep(aisle + e, aisle - e, v), 0.045, 0.062, 0.115, 0)
      // The piers stand in front, between the bays.
      const pier = abs(fract(bay + 0.5) - 0.5) * 0.064
      const head = lean + 0.045
      const strut = limb(across, v, -0.032, head - 0.012, -0.004, eave - 0.03, 0.0038, 0.0034)
      put(smoothstep(e, -e, strut), 0.03, 0.042, 0.082, 0)
      put(smoothstep(e, -e, strut - 0.0006) * smoothstep(-e, e, strut + 0.0016) * (v - (head - 0.012) > (across + 0.032) * ((eave - 0.03 - head + 0.012) / 0.028) ? 1 : 0), 0.6, 0.7, 0.92, 0)
      put(smoothstep(0.0062 + e, 0.0062 - e, pier) * (v < head ? 1 : 0), 0.038, 0.052, 0.1, 0)
      put(smoothstep(e, -e, pier - 0.0058 * (1 - (v - head) / 0.052)) * (v >= head && v < head + 0.052 ? 1 : 0), 0.03, 0.042, 0.085, 0)
      put(smoothstep(0.0075 + e, 0.0075 - e, pier) * box(xr, v, 0, 9, head - 0.004, head + 0.0025, e), 0.62, 0.72, 0.94, 0)
    }

    // The west front. `m` is how far a spot is from its middle, `tm` how far from the middle of a
    // tower, and `sun` how much of the moon's light the stone there gets.
    const m = abs(xr - FRONT)
    const side = xr > FRONT ? 1 : -1
    const tm = m - TOWER
    const course = 1 - 0.2 * smoothstep(0.84, 1, fract(v / 0.0115))
    const block = 0.9 + 0.1 * hash(floor(xr / 0.019 + floor(v / 0.0115) * 0.5), floor(v / 0.0115))
    const sunT = smoothstep(-HALF, HALF, tm * side)
    const sunB = smoothstep(-BAY, BAY, xr - FRONT)
    const tone = course * block
    // The middle bay and its gable, with snow down the gable's lit side.
    const slope = v - GABLE - (BAY + 0.004 - m) * ((PEAK - GABLE) / (BAY + 0.004))
    const front = max(box(m, v, -1, BAY, GROUND - 0.012, GABLE, e), (v >= GABLE - 0.001 ? 1 : 0) * smoothstep(e, -e, slope))
    put(front, mix(0.034, 0.09, sunB) * tone, mix(0.047, 0.124, sunB) * tone, mix(0.094, 0.21, sunB) * tone, 0)
    put(front * (v >= GABLE ? 1 : 0) * smoothstep(-0.0075 - e, -0.0075 + e, slope), mix(0.3, 0.66, sunB), mix(0.38, 0.76, sunB), mix(0.6, 0.96, sunB), 0)
    const trefoil = sqrt(m * m + (v - 0.586) * (v - 0.586))
    put(smoothstep(0.0105 + e, 0.0105 - e, trefoil), 0.035, 0.045, 0.085, 0)
    put(smoothstep(0.0075 + e, 0.0075 - e, trefoil), 0.95, 0.6, 0.3, 0.7)
    // The finial on the gable.
    put(max(box(m, v, -1, 0.0016, PEAK - 0.006, PEAK + 0.03, e), smoothstep(0.0048 + e, 0.0048 - e, sqrt(m * m + (v - PEAK - 0.013) * (v - PEAK - 0.013)))), 0.045, 0.062, 0.115, 0)

    // The towers, their corner buttresses stepping in as they rise, and the spires with crockets
    // down their edges, a small lit window low on each, and a finial on top.
    const inTower = box(tm, v, -HALF, HALF, GROUND - 0.012, EAVES, e)
    put(inTower, mix(0.04, 0.125, sunT) * tone, mix(0.056, 0.168, sunT) * tone, mix(0.11, 0.285, sunT) * tone, 0)
    const setback = v < 0.3 ? 0.012 : v < 0.51 ? 0.008 : 0.004
    const butt = box(tm, v, HALF - 0.002, HALF + setback, GROUND - 0.012, 0.728, e)
    put(butt, mix(0.05, 0.14, sunT), mix(0.068, 0.188, sunT), mix(0.13, 0.31, sunT), 0)
    put(butt * max(box(tm, v, HALF + 0.008, 1, 0.297, 0.3025, e), box(tm, v, HALF + 0.004, 1, 0.507, 0.5125, e)), 0.62, 0.72, 0.94, 0)
    const rise = v - EAVES
    const part = clamp(rise / (TIP - EAVES), 0, 1)
    const crocket = 0.0034 * smoothstep(0.45, 1, sin(rise * 261.8 + 1.2)) * (part > 0.04 && part < 0.93 ? 1 : 0)
    const spire = (rise > 0 ? 1 : 0) * smoothstep(e, -e, abs(tm) - 0.0345 * (1 - part) - crocket) * (v < TIP ? 1 : 0)
    const face = smoothstep(-0.004, 0.004, tm * side)
    put(spire, mix(0.034, 0.13, face), mix(0.047, 0.175, face), mix(0.096, 0.3, face), 0)
    put(spire * smoothstep(0.0012 + e, 0.0012 - e, abs(tm)) * 0.6, 0.02, 0.03, 0.06, 0)
    // Snow dusts the edge the moon is on.
    put(spire * smoothstep(0.0052, 0.0018, 0.0345 * (1 - part) - tm * side) * (part < 0.96 ? 0.75 : 0), 0.56, 0.66, 0.9, 0)
    const lucarne = arch(abs(tm), v, 0.0052, EAVES + 0.022, EAVES + 0.04, 2)
    put(smoothstep(e, -e, lucarne - 0.0022), 0.03, 0.042, 0.085, 0)
    put(smoothstep(e, -e, lucarne), 1, 0.72, 0.36, 0.9)
    const knob = sqrt(tm * tm + (v - TIP - 0.004) * (v - TIP - 0.004))
    put(max(smoothstep(0.0046 + e, 0.0046 - e, knob), box(tm, v, -0.0013, 0.0013, TIP - 0.004, TIP + 0.03, e)), 0.05, 0.068, 0.125, 0)
    // A pinnacle at each corner of a tower's top.
    const pm = abs(abs(tm) - 0.0325)
    const spike = max(box(pm, v, -1, 0.0072, EAVES - 0.012, EAVES + 0.01, e), (v > EAVES && v < EAVES + 0.082 ? 1 : 0) * smoothstep(e, -e, pm - 0.0064 * (1 - (v - EAVES) / 0.082)))
    put(spike, mix(0.06, 0.17, sunT), mix(0.082, 0.225, sunT), mix(0.155, 0.36, sunT), 0)

    // Bands of stone round the front at three heights, each with snow on it.
    const band = max(box(m, v, -1, TOWER + HALF + 0.012, 0.292, 0.299, e), max(box(tm, v, -HALF - 0.003, HALF + 0.008, 0.508, 0.515, e), box(tm, v, -HALF - 0.004, HALF + 0.004, 0.728, EAVES, e)))
    put(band, 0.1, 0.136, 0.23, 0)
    const snowy = max(box(m, v, -1, TOWER + HALF + 0.012, 0.299, 0.303, e), max(box(tm, v, -HALF - 0.003, HALF + 0.008, 0.515, 0.519, e), box(tm, v, -HALF - 0.004, HALF + 0.004, EAVES, EAVES + 0.004, e) * (abs(tm) > 0.0345 ? 1 : 0)))
    put(snowy, 0.64, 0.74, 0.95, 0)
    put(box(m, v, -1, BAY, GABLE - 0.006, GABLE, e), 0.1, 0.136, 0.23, 0)

    // The towers' windows: two lit lancets, and two dark openings with louvres for the bells.
    const q = abs(abs(tm) - 0.0165)
    const lancet = arch(q, v, 0.0086, 0.332, 0.44, 3)
    glow(0.36 * exp(-(max(lancet, 0) * max(lancet, 0)) / 0.00016), 1, 0.6, 0.22)
    put(smoothstep(e, -e, lancet - 0.0024), 0.11, 0.145, 0.24, 0)
    put(smoothstep(e, -e, lancet), mix(1, 0.92, smoothstep(0.33, 0.46, v)), mix(0.8, 0.6, smoothstep(0.33, 0.46, v)), mix(0.46, 0.28, smoothstep(0.33, 0.46, v)), 1)
    put(smoothstep(e, -e, lancet) * (q < 0.001 || fract(v / 0.0172) < 0.1 ? 1 : 0), 0.06, 0.05, 0.07, 0)
    const bell = arch(q, v, 0.0094, 0.552, 0.666, 3)
    put(smoothstep(e, -e, bell - 0.0024), 0.11, 0.145, 0.24, 0)
    put(smoothstep(e, -e, bell), 0.014, 0.02, 0.04, 0)
    put(smoothstep(e, -e, bell) * (fract(v / 0.0125) < 0.34 ? 1 : 0), 0.05, 0.068, 0.125, 0)
    // A door in the foot of each tower, with a lit light over it.
    const sideDoor = arch(abs(tm), v, 0.0165, 0.1, 0.166, 2)
    glow(0.25 * exp(-(max(sideDoor, 0) * max(sideDoor, 0)) / 0.00012) * (v > 0.15 ? 1 : 0), 1, 0.6, 0.22)
    put(smoothstep(e, -e, sideDoor - 0.0028), 0.105, 0.14, 0.235, 0)
    put(smoothstep(e, -e, sideDoor), 0.034, 0.026, 0.032, 0)
    put(smoothstep(e, -e, sideDoor) * (v > 0.168 ? 1 : 0) * (fract(abs(tm) / 0.0055) > 0.2 ? 1 : 0), 1, 0.74, 0.38, 0.9)
    const eye = sqrt(tm * tm + (v - 0.247) * (v - 0.247))
    put(smoothstep(0.0105 + e, 0.0105 - e, eye), 0.105, 0.14, 0.235, 0)
    put(smoothstep(0.0078 + e, 0.0078 - e, eye) * (abs(tm) > 0.0009 && abs(v - 0.247) > 0.0009 ? 1 : 0), 1, 0.7, 0.34, 0.8)

    // The middle bay: a row of small lit arches, and the rose window over them.
    const ga = abs(fract((xr - FRONT) / 0.0152 + 0.5) - 0.5) * 0.0152
    const gallery = max(arch(ga, v, 0.0052, 0.314, 0.35, 2), m - 0.037)
    put(smoothstep(e, -e, gallery), 1, 0.72, 0.36, 0.8)
    const rx = xr - FRONT
    const ry = v - ROSE_Y
    const rr = sqrt(rx * rx + ry * ry) / ROSE_R
    const turn = atan(ry, rx) / 0.5236 + 12
    const petal = floor(turn)
    const off = fract(turn) - 0.5
    const hue = mod(petal, 3)
    const bloom = exp(-(max(rr - 1, 0) * max(rr - 1, 0)) / 0.22)
    glow(0.34 * bloom, 0.85, 0.3, 0.5)
    put(smoothstep(1.2 + e / ROSE_R, 1.2 - e / ROSE_R, rr), 0.11, 0.145, 0.24, 0)
    const pane = smoothstep(1.04 + e / ROSE_R, 1.04 - e / ROSE_R, rr)
    // Violet and blue glass between the spokes, a gold or crimson roundel in each, amber petals
    // round a crimson heart.
    put(pane, hue < 0.5 ? 0.46 : hue < 1.5 ? 0.2 : 0.62, hue < 0.5 ? 0.2 : hue < 1.5 ? 0.32 : 0.16, hue < 0.5 ? 0.86 : hue < 1.5 ? 0.9 : 0.62, 1)
    const round = sqrt((rr - 0.74) * (rr - 0.74) + off * rr * 0.5236 * off * rr * 0.5236)
    put(pane * smoothstep(0.2, 0.17, round), mod(petal, 2) < 0.5 ? 1 : 0.92, mod(petal, 2) < 0.5 ? 0.76 : 0.13, mod(petal, 2) < 0.5 ? 0.3 : 0.2, 1)
    put(pane * (rr < 0.44 ? 1 : 0), 1, mod(petal, 2) < 0.5 ? 0.66 : 0.82, mod(petal, 2) < 0.5 ? 0.24 : 0.42, 1)
    put(pane * smoothstep(0.17, 0.14, rr), 0.92, 0.12, 0.2, 1)
    // The stone that holds the glass: the spokes, the rings, and the rims of the roundels.
    const tracery = max(max(smoothstep(0.036, 0.022, abs(off) * rr * 0.5236) * (rr > 0.18 ? 1 : 0), smoothstep(0.035, 0.02, abs(rr - 0.45))), max(smoothstep(0.035, 0.02, abs(rr - 0.2)), smoothstep(0.035, 0.02, abs(round - 0.2)) * (rr > 0.45 ? 1 : 0)))
    put(pane * tracery, 0.05, 0.05, 0.085, 0)

    // The great door: a deep pointed arch in three orders, glass over it, and the doors a hand's
    // width open on the light inside.
    const porch = arch(m, v, 0.031, 0.1, 0.2, 2)
    glow(0.3 * exp(-(max(porch, 0) * max(porch, 0)) / 0.0003), 1, 0.58, 0.2)
    put(smoothstep(e, -e, porch - 0.003), 0.115, 0.15, 0.25, 0)
    put(smoothstep(e, -e, porch), 0.04, 0.05, 0.09, 0)
    put(smoothstep(e, -e, porch) * smoothstep(0.0011, 0.0004, abs(abs(porch + 0.0045) - 0.0016)), 0.1, 0.13, 0.215, 0)
    const door = arch(m, v, 0.021, 0.1, 0.2, 2)
    put(smoothstep(e, -e, door), 0.05, 0.034, 0.034, 0)
    put(smoothstep(e, -e, door) * (v < 0.196 ? 1 : 0) * (abs(fract(v / 0.03) - 0.5) < 0.05 ? 1 : 0), 0.02, 0.016, 0.022, 0)
    put(smoothstep(e, -e, door) * (v > 0.2 ? 1 : 0) * (fract(m / 0.0058) > 0.18 ? 1 : 0), 1, mix(0.78, 0.6, smoothstep(0.2, 0.235, v)), mix(0.42, 0.26, smoothstep(0.2, 0.235, v)), 1)
    put(smoothstep(0.0017 + e, 0.0017 - e, m) * (v > 0.1 && v < 0.198 ? 1 : 0), 1, 0.84, 0.52, 1)
    glow(0.3 * exp(-(m * m) / 0.00003) * (v > 0.1 && v < 0.198 ? 1 : 0), 1, 0.66, 0.26)

    // The steps, with snow on them.
    put(box(m, v, -1, TOWER + HALF + 0.016, GROUND - 0.012, 0.1, e), mix(0.05, 0.11, sunB), mix(0.068, 0.148, sunB), mix(0.125, 0.25, sunB), 0)
    put(box(m, v, -1, TOWER + HALF + 0.016, 0.0965, 0.1015, e) * (m > 0.022 ? 1 : 0), 0.62, 0.72, 0.94, 0)
    glow(0.5 * exp(-(m * m) / 0.0016 - ((v - 0.094) * (v - 0.094)) / 0.0006), 1, 0.62, 0.24)
  }

  // The snow on the ground, brighter along its top and where the moon is, with warm light on it
  // under the lamp and before the great door.
  const drift = GROUND + 0.006 * sin(xa * 4.3 + 0.7) + 0.003 * sin(xa * 13.1) - 0.014 * exp(-((xr - FRONT) * (xr - FRONT)) / 0.02)
  const crest = smoothstep(drift - 0.03, drift, v)
  const moonward = exp(-((xl - 0.1) * (xl - 0.1)) / 0.5)
  put(smoothstep(drift + e, drift - e, v), mix(0.17, 0.4, crest) + 0.12 * moonward * crest, mix(0.24, 0.5, crest) + 0.13 * moonward * crest, mix(0.42, 0.74, crest) + 0.14 * moonward * crest, 0)
  const lx = xl - LAMP_X
  const pool = exp(-(lx * lx) / 0.011 - ((v - GROUND + 0.01) * (v - GROUND + 0.01)) / 0.0011)
  glow(0.42 * pool * (v < drift ? 1 : 0), 1, 0.66, 0.3)
  glow(0.3 * exp(-((xr - FRONT) * (xr - FRONT)) / 0.004 - ((v - 0.07) * (v - 0.07)) / 0.0006) * (v < drift ? 1 : 0), 1, 0.62, 0.26)

  // The bare tree: every piece of every limb, lit a little on the moon's side, with snow lying
  // along the top of the ones that are not too steep.
  if (xl > -0.13 && xl < 0.33 && v > 0.05 && v < 0.96) {
    let bark = 0
    let lightSide = 0
    let cap = 0
    for (let k = 0; k < LIMBS; k++) {
      const s = SEG.at(k)
      const fat = FAT.at(k)
      const px = xl - s.x
      const py = v - s.y
      const dx = s.z - s.x
      const dy = s.w - s.y
      const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
      const qx = px - dx * h
      const qy = py - dy * h
      const thick = mix(fat.x, fat.y, h)
      const d = sqrt(qx * qx + qy * qy) - thick
      const inside = smoothstep(e, -e, d)
      bark = max(bark, inside)
      lightSide = max(lightSide, inside * clamp(-qx / thick - 0.25, 0, 1) * smoothstep(0.004, 0.012, thick))
      cap = max(cap, fat.z * fat.z * (qy > 0 ? 1 : 0) * smoothstep(-0.55 * thick - e, -0.55 * thick + e, d) * smoothstep(0.0018 + e, 0.0018 - e, d))
    }
    put(bark, mix(0.016, 0.085, lightSide), mix(0.022, 0.115, lightSide), mix(0.046, 0.2, lightSide), 0)
    put(cap, 0.7, 0.8, 0.98, 0)
    // Snow heaped round its foot.
    const heap = sqrt(((xl - 0.071) * (xl - 0.071)) / 0.0042 + ((v - 0.072) * (v - 0.072)) / 0.0006)
    put(smoothstep(1.04, 0.96, heap), mix(0.3, 0.52, smoothstep(0.06, 0.1, v)), mix(0.38, 0.62, smoothstep(0.06, 0.1, v)), mix(0.6, 0.88, smoothstep(0.06, 0.1, v)), 0)
  }

  // The iron fence: bars with spear points, two rails, a post with a ball on it every so often,
  // and a stone pier where it meets the cathedral's steps. Snow lies on the top rail.
  if (v < 0.21 && xr > 0.262) {
    const bar = abs(fract(xa / 0.0125) - 0.5) * 0.0125
    const post = abs(fract(xa / 0.15 + 0.31) - 0.5) * 0.15
    const point = (v > 0.164 && v < 0.182 ? 1 : 0) * smoothstep(e, -e, bar - 0.0032 * (1 - abs(v - 0.171) / (v > 0.171 ? 0.011 : 0.007)))
    const iron = max(max(smoothstep(0.0011 + e, 0.0011 - e, bar) * (v > GROUND - 0.02 && v < 0.168 ? 1 : 0), point), max(max(box(xa, v, -1, 9, 0.103, 0.108, e), box(xa, v, -1, 9, 0.151, 0.156, e)), max(smoothstep(0.0036 + e, 0.0036 - e, post) * (v > GROUND - 0.02 && v < 0.188 ? 1 : 0), smoothstep(0.0062 + e, 0.0062 - e, sqrt(post * post + (v - 0.193) * (v - 0.193))))))
    put(iron * (xr > 0.29 ? 1 : 0), 0.012, 0.017, 0.034, 0)
    put(max(box(xa, v, -1, 9, 0.156, 0.1588, e), smoothstep(0.0062 + e, 0.0062 - e, sqrt(post * post + (v - 0.193) * (v - 0.193))) * (v > 0.1955 ? 1 : 0)) * (xr > 0.29 ? 1 : 0), 0.62, 0.72, 0.94, 0)
    put(box(xr, v, 0.264, 0.29, GROUND - 0.02, 0.2, e), 0.07, 0.096, 0.17, 0)
    put(box(xr, v, 0.261, 0.293, 0.2, 0.2065, e), 0.64, 0.74, 0.95, 0)
  }

  // The lamp: a post on a foot, a crossbar, and a lantern with its flame, a cap, and snow on it.
  if (abs(lx) < 0.03 && v < 0.43) {
    const postL = max(max(box(lx, v, -0.0034, 0.0034, GROUND - 0.02, 0.33, e), box(lx, v, -0.009, 0.009, GROUND - 0.02, 0.112, e)), max(max(box(lx, v, -0.0062, 0.0062, 0.112, 0.138, e), box(lx, v, -0.0056, 0.0056, 0.2, 0.207, e)), box(lx, v, -0.015, 0.015, 0.303, 0.3075, e)))
    put(postL, 0.014, 0.018, 0.034, 0)
    const pane = (v > 0.33 && v < 0.377 ? 1 : 0) * smoothstep(e, -e, abs(lx) - 0.0092 - (v - 0.33) * 0.13)
    put(pane, 1, 0.8, 0.46, 1)
    const flame = sqrt(lx * lx * 2.2 + (v - LAMP_Y) * (v - LAMP_Y))
    put(pane * smoothstep(0.012, 0.004, flame), 1, 0.96, 0.8, 1)
    put(pane * (abs(lx) < 0.0009 || abs(abs(lx) - 0.0092 - (v - 0.33) * 0.13) < 0.0013 ? 1 : 0), 0.014, 0.018, 0.034, 0)
    const cap = max(max(box(lx, v, -0.019, 0.019, 0.377, 0.383, e), (v >= 0.383 && v < 0.404 ? 1 : 0) * smoothstep(e, -e, abs(lx) - 0.015 * (1 - (v - 0.383) / 0.021))), max(box(lx, v, -0.0012, 0.0012, 0.4, 0.416, e), box(lx, v, -0.0105, 0.0105, 0.325, 0.33, e)))
    put(cap, 0.014, 0.018, 0.034, 0)
    put((v >= 0.3835 && v < 0.404 ? 1 : 0) * smoothstep(e, -e, abs(lx + 0.002) - 0.012 * (1 - (v - 0.3835) / 0.019)) * smoothstep(0.3875, 0.39, v + abs(lx) * 0.2), 0.66, 0.76, 0.96, 0)
  }
  // The lamp's halo on everything near it.
  const fromLamp = lx * lx + (v - LAMP_Y) * (v - LAMP_Y)
  glow((0.3 * exp(-fromLamp / 0.0032) + 0.27 * exp(-fromLamp / 0.034)) * (shine < 0.5 ? 1 : 0), 1, 0.68, 0.32)
  return vec4(r, g, b, shine)
})

// What the ravens and the wind remember. First texel: when the ravens last took off (x), when
// the last gust began (y), and a 1 once they are set (z). Second texel: where the gust began (x
// and y, as parts of the window).
const flock: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = flock.at(vec2(0, 0))
  const where = flock.at(vec2(1, 0))
  const isNew = first || was.z < 0.5
  let pressed = 0
  let atX = where.x
  let atY = where.y
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    pressed = max(pressed, isPress ? 1 : 0)
    atX = isPress ? finger.at.x / size.x : atX
    atY = isPress ? finger.at.y / size.y : atY
  }
  const beat = mod(time, STORY)
  const isStory = beat >= CUE && beat - dt < CUE
  const isPress = pressed > 0.5 && time - was.y > 0.3
  const isAloft = time - was.x < FLY
  const tookOff = isNew ? -99 : isAloft ? was.x : isPress || isStory ? time : was.x
  const gustAt = isNew ? -99 : isPress ? time : was.y
  const isFirst = p.cell.x < 0.5
  return vec4(isFirst ? tookOff : isNew ? 0.5 : atX, isFirst ? gustAt : isNew ? 0.5 : atY, 1, 1)
})

// What the picture needs each frame, worked out once so that no spot has to. Texels 0 to 2, a
// raven each: where it is (x from the sidebar's edge and y from the foot of the window, in window
// heights), which way it faces (z: 1 right, -1 left), and whether it is in the air (w). Texel 3,
// the wind: how far the snow leans (x), how strong the gust is (y), and where the gust began (z
// and w, as parts of the window). Texel 4, the pointer: where the newest one is (x and y, as
// parts of the window) and how strong it is (z).
const cues = buffer({ size: [5, 1], float: 32, filter: 'nearest' }, p => {
  const memory = flock.at(vec2(0, 0))
  const where = flock.at(vec2(1, 0))
  let atX = 0.5
  let atY = 0.5
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    atX = mix(atX, finger.at.x / size.x, here > power ? 1 : 0)
    atY = mix(atY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
  }
  // A raven sits on its limb until something startles the flock; then it takes off a little
  // after the one before, swings out onto a round past the moon, and comes back.
  const i = min(p.cell.x, 2)
  const perch = PERCH.at(i)
  const since = time - memory.x - i * 0.32
  const s = clamp(since / (FLY - 0.7), 0, 1)
  const isAloft = since > 0 && s < 1
  const out = smoothstep(0, 0.24, s) * smoothstep(1, 0.74, s)
  const angle = 7.6 * s + perch.w
  const bx = mix(perch.x, ROUND_X + (0.19 + 0.04 * i) * cos(angle), out)
  const by = mix(perch.y, ROUND_Y + (0.1 - 0.018 * i) * sin(angle) + 0.02 * sin(angle * 2 + i), out)
  // Which way it is heading: where it will be a moment on.
  const s2 = s + 0.012
  const out2 = smoothstep(0, 0.24, s2) * smoothstep(1, 0.74, s2)
  const bx2 = mix(perch.x, ROUND_X + (0.19 + 0.04 * i) * cos(7.6 * s2 + perch.w), out2)
  const facing = isAloft ? (bx2 > bx ? 1 : -1) : perch.z
  const age = time - memory.y
  const gust = smoothstep(0, 0.4, age) * exp(-age / 2.4)
  const isBird = p.cell.x < 2.5
  const isWind = p.cell.x < 3.5
  return vec4(isBird ? bx : isWind ? (atX - 0.5) * 0.3 * power : atX, isBird ? by : isWind ? gust : atY, isBird ? facing : isWind ? where.x : power, isBird ? (isAloft ? 1 : 0) : isWind ? where.y : 1)
})

const night = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const wind = cues.at(vec2(3, 0))
  const hand = cues.at(vec2(4, 0))

  const here = stone.sample(vec2(u, v))
  const own = clamp(here.w, 0, 1)
  const sky = clamp(-here.w, 0, 1)
  let r = here.x
  let g = here.y
  let b = here.z

  // Thin cloud drifting over the sky and the moon, silver near the moon and slate far from it.
  const mx = xl - MOON_X
  const my = v - MOON_Y
  const nearMoon = exp(-(mx * mx + my * my) / 0.05)
  const cx = xa * 1.25 - time * 0.011
  const cy = v * 3.1 + sin(cx * 0.8) * 0.4
  const veil = smoothstep(0.42, 1, (0.5 + 0.5 * sin(cx * 2.3 + sin(cy * 1.7 + cx * 0.6) * 1.4)) * 0.72 + (0.5 + 0.5 * sin(cx * 5.1 - cy * 2.2 + sin(cx * 1.3 + 2) * 2)) * 0.42) * smoothstep(0.28, 0.5, v)
  const cover = sky * veil * (0.34 + 0.44 * nearMoon)
  r = mix(r, mix(0.08, 0.6, nearMoon), cover)
  g = mix(g, mix(0.115, 0.7, nearMoon), cover)
  b = mix(b, mix(0.22, 0.9, nearMoon), cover)

  // The lit glass wavers like candlelight behind it, and the lamp's flame breathes.
  const waver = 0.9 + 0.07 * sin(time * 2.1 + xr * 90 + v * 40) + 0.04 * sin(time * 4.7 + v * 130 + xa * 31)
  const glass = mix(1, waver, smoothstep(0.45, 0.9, own))
  r = r * glass
  g = g * glass
  b = b * glass
  const lx = xl - LAMP_X
  const ly = v - LAMP_Y
  const lamplit = exp(-(lx * lx + ly * ly) / 0.009)
  const breath = 0.05 * sin(time * 1.9) + 0.03 * sin(time * 5.3 + 1)
  r = r + breath * lamplit
  g = g + 0.68 * breath * lamplit
  b = b + 0.3 * breath * lamplit

  // The ravens. Only the part of the window they keep to has to think about them, and each spot
  // there draws just the one nearest to it: sitting, with a nod of the head now and then, or
  // flying, with a few beats of the wings and then a glide.
  let ink = 0
  let edge = 0
  if (xl > -0.13 && xl < 0.53 && v > 0.37 && v < 0.92) {
    const b0 = cues.at(vec2(0, 0))
    const b1 = cues.at(vec2(1, 0))
    const b2 = cues.at(vec2(2, 0))
    const d0 = (xl - b0.x) * (xl - b0.x) + (v - b0.y - 0.015) * (v - b0.y - 0.015)
    const d1 = (xl - b1.x) * (xl - b1.x) + (v - b1.y - 0.015) * (v - b1.y - 0.015)
    const d2 = (xl - b2.x) * (xl - b2.x) + (v - b2.y - 0.015) * (v - b2.y - 0.015)
    const which = d0 < d1 && d0 < d2 ? 0 : d1 < d2 ? 1 : 2
    const px = (xl - (which < 0.5 ? b0.x : which < 1.5 ? b1.x : b2.x)) * (which < 0.5 ? b0.z : which < 1.5 ? b1.z : b2.z)
    const py = v - (which < 0.5 ? b0.y : which < 1.5 ? b1.y : b2.y)
    const aloft = which < 0.5 ? b0.w : which < 1.5 ? b1.w : b2.w
    if (abs(px) < 0.05 && py > -0.058 && py < 0.058) {
      if (aloft > 0.5) {
        const beat = time * 13 + which * 2.3
        const glide = smoothstep(0.55, 0.9, sin(time * 0.9 + which * 1.9))
        const d = 1.45 * flyer(px / 1.45, py / 1.45, mix(sin(beat), 0.32, glide), mix(sin(beat - 0.7), 0.24, glide))
        ink = smoothstep(e, -e, d)
        edge = 0.55 * ink * smoothstep(-0.003, 0, d)
      } else {
        const nod = smoothstep(0.75, 1, sin(time * 0.6 + which * 2.4)) * (0.5 + 0.5 * sin(time * 3.1 + which))
        const d = sitter(px, py, nod)
        ink = smoothstep(e, -e, d)
        edge = 0.25 * ink * smoothstep(-0.003, 0, d)
      }
    }
  }
  // Black, with a little of the moon along their edges.
  r = mix(r, 0.012 + 0.1 * edge, ink)
  g = mix(g, 0.016 + 0.13 * edge, ink)
  b = mix(b, 0.034 + 0.2 * edge, ink)

  // The snow. The pointer leans it and parts it; a press turns it about the place it landed.
  const hx = xa - hand.x * wide
  const hy = v - hand.y
  const reach = hx * hx + hy * hy + 0.0121
  const part = (0.000123 * hand.z) / (reach * reach)
  const gx = xa - wind.z * wide
  const gy = v - wind.w
  const round = gx * gx + gy * gy + 0.07
  const swirl = (0.0037 * wind.y) / (round * round)
  const fx = xa + wind.x * (1 - v) - hx * part + gy * swirl
  const fy = v - hy * part - gx * swirl
  let snow = 0
  const sway = 0.3 * sin(time * 0.33 + fy * 2.3)
  for (let i = 0; i < 5; i++) {
    const layer = SNOW.at(i)
    const sx = fx * layer.x + i * 7.3 + sway * (1.3 - 0.55 * i)
    const sy = fy * layer.x + time * layer.y + i * 3.1
    const ix = floor(sx)
    const iy = floor(sy)
    const dice = hash(ix + 0.37 * i, iy + 1.7 * i)
    const dx = sx - ix - 0.14 - 0.72 * dice
    const dy = sy - iy - 0.14 - 0.72 * fract(dice * 57.31)
    const some = fract(dice * 113.7) < 0.64 ? 1 : 0
    const blink = 0.7 + 0.6 * abs(fract(dice * 9 + time * 0.3) - 0.5)
    snow = max(snow, some * smoothstep(layer.z, layer.z * 0.1, dx * dx + dy * dy) * layer.w * blink)
  }
  r = lit(r, snow * (0.82 + 0.9 * lamplit))
  g = lit(g, snow * (0.88 + 0.5 * lamplit))
  b = lit(b, snow * (1 - 0.2 * lamplit))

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

export default shader({ fps: 30, passes: [stone, flock, cues, night] })

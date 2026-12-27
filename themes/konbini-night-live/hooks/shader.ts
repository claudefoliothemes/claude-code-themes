// Konbini Night Live. A small all-night convenience store on a quiet street in the rain, in the
// flat, clean look of anime background art. Warm white light pours out through its glass front
// onto the wet pavement: shelves, a drinks fridge, and a counter inside, a lit sign over the
// canopy, a bicycle and an umbrella stand outside, and a cat sitting out the rain under the
// awning. Across the street's other margin three vending machines glow under a street lamp with
// moths round it, and wires run from a utility pole over the roofs. Rain falls in three layers,
// the road shows the lights upside down, and rings open in the puddles. A pointer is an umbrella:
// the rain parts around it and the puddles near it brighten. A press is the door chime: the doors
// slide open, the light spills wider, and the cat looks up.
// Two passes do the work. "shop" draws everything that holds still, once; the picture adds what
// moves (the doors, the rain, the reflections, the moths, the cat's eyes) and the glow in the air.
// The sign is a plain "24" and the ordinary word for a convenience store; no real shop's colors.
import { abs, buffer, clamp, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

// Where the shop and the machines stand, where the kerb is, and how wide the shop is (in window
// heights, measured from the window's right edge).
const GROUND = 0.3
const ROAD = 0.24
const SHOP = 0.62

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)

// 1 inside a box, 0 outside, soft over `e` at the edge.
const box = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, e: number) =>
  smoothstep(x0 - e, x0 + e, x) * smoothstep(x1 + e, x1 - e, x) * smoothstep(y0 - e, y0 + e, y) * smoothstep(y1 + e, y1 - e, y)
// 1 within `t` of the line from a to b.
const seg = (x: number, y: number, ax: number, ay: number, bx: number, by: number, t: number, e: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
  const qx = px - dx * h
  const qy = py - dy * h
  return smoothstep(t + e, t - e, sqrt(qx * qx + qy * qy))
}
const disc = (x: number, y: number, cx: number, cy: number, r: number, e: number) =>
  smoothstep(r + e, r - e, sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)))
const ring = (x: number, y: number, cx: number, cy: number, r: number, t: number, e: number) =>
  smoothstep(t + e, t - e, abs(sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r))
// Everything that holds still. x, y, z: its color. w: how much it shines by its own light.
const shop = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, from the right edge, and along the shop.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const sx = SHOP - xr

  // The sky, with the town's glow low down.
  const low = exp(-((v - 0.36) * (v - 0.36)) / 0.03)
  const cloud = smoothstep(0.25, 0.9, sin(xa * 2.3 + sin(v * 9) * 1.4) * sin(v * 13 + xa * 0.9)) * smoothstep(0.5, 0.8, v)
  let r = 0.016 + 0.03 * (1 - v) + 0.06 * low + 0.012 * cloud
  let g = 0.026 + 0.04 * (1 - v) + 0.022 * low + 0.016 * cloud
  let b = 0.075 + 0.095 * (1 - v) + 0.075 * low + 0.03 * cloud
  // How much a thing shines by its own light.
  let shine = 0
  // Paint: a new color laid over what is there, where `m` is 1.
  const put = (m: number, cr: number, cg: number, cb: number, cs: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
    shine = mix(shine, cs, m)
  }
  // One vending machine, its left edge at x0: a lit window of drinks, buttons, a coin panel, a tray.
  const vend = (x0: number, cr: number, cg: number, cb: number) => {
    put(box(xl, v, x0, x0 + 0.073, GROUND, 0.585, e), cr * 0.5, cg * 0.5, cb * 0.5, 0.05)
    put(box(xl, v, x0 + 0.068, x0 + 0.073, GROUND, 0.585, e), cr * 0.28, cg * 0.28, cb * 0.28, 0)
    put(box(xl, v, x0, x0 + 0.073, 0.568, 0.585, e), cr * 0.72, cg * 0.72, cb * 0.72, 0.1)
    put(box(xl, v, x0 + 0.01, x0 + 0.05, 0.5735, 0.58, e), 0.95, 0.95, 0.97, 0.5)
    const glass = box(xl, v, x0 + 0.007, x0 + 0.066, 0.425, 0.562, e)
    put(glass, 0.98, 0.97, 0.9, 1)
    const px = ((xl - x0 - 0.007) / 0.059) * 5
    const py = ((v - 0.425) / 0.137) * 3
    const seed = hash(floor(px) + x0 * 310, floor(py) + 2)
    const bottle = box(fract(px), fract(py), 0.24, 0.76, 0.24, 0.84, 0.05) * glass
    put(bottle, 0.25 + 0.7 * seed, 0.25 + 0.7 * fract(seed * 7.3), 0.25 + 0.7 * fract(seed * 13.7), 0.55)
    put(box(fract(px), fract(py), 0.34, 0.66, 0.78, 0.9, 0.05) * glass, 0.97, 0.97, 0.97, 0.6)
    put((fract(py) < 0.16 ? 1 : 0) * glass, 0.2, 0.2, 0.26, 0.1)
    put(box(fract(px), fract(py), 0.36, 0.64, 0.04, 0.12, 0.04) * glass, fract(seed * 3.1) > 0.3 ? 0.35 : 1, fract(seed * 3.1) > 0.3 ? 0.75 : 0.35, fract(seed * 3.1) > 0.3 ? 1 : 0.3, 1)
    put(box(xl, v, x0 + 0.007, x0 + 0.04, 0.36, 0.408, e), cr * 0.66, cg * 0.66, cb * 0.66, 0.05)
    put(box(xl, v, x0 + 0.011, x0 + 0.036, 0.378, 0.39, e), 0.94, 0.94, 0.96, 0.4)
    put(box(xl, v, x0 + 0.045, x0 + 0.066, 0.355, 0.41, e), 0.08, 0.085, 0.12, 0)
    put(box(xl, v, x0 + 0.05, x0 + 0.061, 0.391, 0.399, e), 0.4, 1, 0.6, 1)
    put(box(xl, v, x0 + 0.053, x0 + 0.058, 0.365, 0.38, e), 0.5, 0.52, 0.6, 0.1)
    put(box(xl, v, x0 + 0.012, x0 + 0.061, 0.314, 0.344, e), 0.015, 0.016, 0.03, 0)
  }

  // Far blocks with a few lit windows.
  const lot = floor(xa / 0.13)
  const fx = fract(xa / 0.13)
  const roof = 0.44 + 0.3 * hash(lot, 7.3)
  const far = smoothstep(roof + e, roof - e, v) * smoothstep(0.02, 0.05, fx) * smoothstep(0.98, 0.95, fx)
  put(far, 0.026, 0.032, 0.068, 0)
  const wx = fx * 4
  const wy = v / 0.028
  const lamp = hash(lot * 4 + floor(wx), floor(wy))
  const pane = box(fract(wx), fract(wy), 0.26, 0.74, 0.24, 0.7, 0.06) * far * (lamp > 0.82 ? 1 : 0) * (v < roof - 0.03 ? 1 : 0)
  put(pane, lamp > 0.93 ? 0.45 : 0.8, lamp > 0.93 ? 0.62 : 0.6, lamp > 0.93 ? 0.85 : 0.3, 0.3)

  // The flats behind the shop: balconies, lit rooms, a water tank, and a neon sign down one side.
  const flats = box(xr, v, -0.3, 0.34, GROUND, 0.965, e)
  put(flats, 0.04, 0.045, 0.088, 0)
  const fy = (v - 0.75) / 0.058
  const fcol = xr / 0.062
  const room = hash(floor(fcol) + 40, floor(fy))
  put(flats * (fract(fy) < 0.3 ? 1 : 0), 0.062, 0.07, 0.122, 0)
  const lit = box(fract(fcol), fract(fy), 0.14, 0.86, 0.38, 0.92, 0.05) * flats * (v > 0.76 ? 1 : 0) * (room > 0.58 ? 1 : 0)
  put(lit, room > 0.9 ? 0.45 : 0.92, room > 0.9 ? 0.68 : 0.72, room > 0.9 ? 0.95 : 0.42, 0.4)
  put(lit * (fract(fcol) < 0.5 ? 1 : 0) * (room > 0.74 ? 1 : 0), 0.7, 0.42, 0.3, 0.25)
  put(box(xr, v, 0.07, 0.125, 0.965, 0.993, e), 0.035, 0.04, 0.078, 0)
  put(box(xr, v, 0.211, 0.254, 0.774, 0.956, e), 0.06, 0.02, 0.07, 0.1)
  const tube = box(xr, v, 0.214, 0.251, 0.777, 0.953, e) - box(xr, v, 0.2175, 0.2475, 0.7805, 0.9495, e)
  put(clamp(tube, 0, 1), 1, 0.32, 0.62, 1)
  const ny = (0.94 - v) / 0.05
  const nx = (xr - 0.221) / 0.023
  const mark = floor(ny)
  const inMark = (ny > 0 && ny < 3 && nx > 0 && nx < 1 ? 1 : 0) * (fract(ny) > 0.12 && fract(ny) < 0.88 ? 1 : 0)
  // Three plain marks made of bars: two lines, a square bracket, and a cross.
  const bars = mark < 0.5 ? (abs(fract(ny) - 0.3) < 0.07 && abs(nx - 0.5) < 0.3 ? 1 : 0) + (abs(fract(ny) - 0.7) < 0.07 ? 1 : 0)
    : mark < 1.5 ? (abs(fract(ny) - 0.22) < 0.07 || abs(fract(ny) - 0.78) < 0.07 || nx < 0.24 ? 1 : 0)
    : (abs(fract(ny) - 0.5) < 0.07 || abs(nx - 0.5) < 0.13 ? 1 : 0)
  put(clamp(bars, 0, 1) * inMark, 1, 0.86, 0.93, 1)

  // The house behind the machines: boarded wall, a tiled eave, and a lit room upstairs.
  put(box(xl, v, -0.7, 0.3, GROUND, 0.64, e), fract(v / 0.021) < 0.12 ? 0.04 : 0.056, fract(v / 0.021) < 0.12 ? 0.046 : 0.064, fract(v / 0.021) < 0.12 ? 0.085 : 0.11, 0)
  put(box(xl, v, -0.7, 0.215, 0.672, 0.885, e), 0.05, 0.057, 0.1, 0)
  put(box(xl, v, -0.7, 0.24, 0.885, 0.915, e), 0.028, 0.032, 0.062, 0)
  put(box(xl, v, -0.7, 0.325, 0.64, 0.675, e), fract(xl / 0.014) < 0.2 ? 0.02 : 0.032, fract(xl / 0.014) < 0.2 ? 0.024 : 0.037, fract(xl / 0.014) < 0.2 ? 0.05 : 0.07, 0)
  put(box(xl, v, 0.046, 0.129, 0.731, 0.834, e), 0.03, 0.033, 0.06, 0)
  put(box(xl, v, 0.05, 0.125, 0.735, 0.83, e), 1, 0.8, 0.46, 0.6)
  put(box(xl, v, 0.05, 0.078, 0.735, 0.83, e), 0.9, 0.56, 0.32, 0.45)
  put(max(box(xl, v, 0.086, 0.089, 0.735, 0.83, e), box(xl, v, 0.05, 0.125, 0.781, 0.784, e)), 0.03, 0.033, 0.06, 0)

  // Wires from the pole: three across to the right, two off to the left.
  const pole = 0.165 + 0.262 / wide
  const tr = clamp((u - pole) / (1.06 - pole), 0, 1)
  const tl = clamp((pole - u) / (pole + 0.06), 0, 1)
  const side = u > pole ? 1 : 0
  const dip = 4 * tr * (1 - tr)
  const dipL = 4 * tl * (1 - tl)
  const w1 = side > 0.5 ? 0.905 + 0.03 * tr - 0.06 * dip : 0.905 - 0.02 * tl - 0.03 * dipL
  const w2 = side > 0.5 ? 0.862 + 0.02 * tr - 0.07 * dip : 0.862 + 0.03 * tl - 0.035 * dipL
  const w3 = 0.885 - 0.1 * tr - 0.045 * dip
  const wires = max(max(smoothstep(0.0016 + e, 0.0016 - e, abs(v - w1)), smoothstep(0.0016 + e, 0.0016 - e, abs(v - w2))), side * smoothstep(0.0014 + e, 0.0014 - e, abs(v - w3)))
  put(wires, 0.008, 0.01, 0.024, 0)

  // The road, the kerb, and the pavement, with the light of the shop and the machines lying on it.
  put(v < ROAD + 0.005 ? 1 : 0, 0.02, 0.024, 0.042, 0)
  put(box(xa, v, -1, 9, 0.203, 0.209, e), 0.16, 0.17, 0.2, 0)
  put(box(xa, v, -1, 9, ROAD - 0.006, ROAD + 0.006, e), 0.07, 0.076, 0.11, 0)
  const walk = box(xa, v, -1, 9, ROAD + 0.006, GROUND + 0.002, e)
  const joint = fract(xa / 0.046) < 0.04 ? 0.8 : 1
  const fall = exp(-max(GROUND - v, 0) / 0.04)
  const fromShop = smoothstep(-0.03, 0.06, sx) * fall
  const fromMachines = smoothstep(-0.03, 0.03, xl) * smoothstep(0.3, 0.24, xl) * fall
  put(walk, (0.085 + 0.5 * fromShop + 0.2 * fromMachines) * joint, (0.092 + 0.46 * fromShop + 0.23 * fromMachines) * joint, (0.14 + 0.34 * fromShop + 0.3 * fromMachines) * joint, 0.15 * fromShop)
  put(box(xa, v, -1, 9, ROAD + 0.006, ROAD + 0.011, e), 0.17 + 0.3 * fromShop, 0.18 + 0.28 * fromShop, 0.25 + 0.2 * fromShop, 0)

  // The shop: wall, roof, the lit sign, the canopy, and the room behind the glass.
  put(box(sx, v, 0, 0.72, GROUND, 0.745, e), 0.105, 0.115, 0.18, 0)
  put(box(sx, v, -0.006, 0.72, 0.74, 0.751, e), 0.17, 0.18, 0.27, 0)
  put(box(sx, v, 0.1, 0.18, 0.751, 0.792, e), fract(v / 0.008) < 0.3 ? 0.035 : 0.06, fract(v / 0.008) < 0.3 ? 0.04 : 0.066, fract(v / 0.008) < 0.3 ? 0.07 : 0.11, 0)
  const sign = box(sx, v, 0, 0.72, 0.605, 0.7, e)
  put(sign, 0.96, 0.96, 1, 1)
  put(box(sx, v, 0, 0.72, 0.683, 0.7, e), 1, 0.7, 0.18, 1)
  put(box(sx, v, 0, 0.72, 0.605, 0.619, e), 0.48, 0.36, 0.98, 1)
  // "24"
  let ink = max(max(box(sx, v, 0.368, 0.396, 0.6665, 0.674, e), box(sx, v, 0.3885, 0.396, 0.651, 0.674, e)), max(box(sx, v, 0.368, 0.396, 0.6475, 0.655, e), max(box(sx, v, 0.368, 0.3755, 0.628, 0.651, e), box(sx, v, 0.368, 0.396, 0.628, 0.6355, e))))
  ink = max(ink, max(box(sx, v, 0.403, 0.4105, 0.6475, 0.674, e), max(box(sx, v, 0.403, 0.431, 0.6475, 0.655, e), box(sx, v, 0.4235, 0.431, 0.628, 0.674, e))))
  put(ink, 0.42, 0.3, 0.95, 1)
  // The word, in four signs: ko, n, bi, ni.
  let word = max(max(box(sx, v, 0.449, 0.477, 0.6665, 0.674, e), box(sx, v, 0.4695, 0.477, 0.628, 0.674, e)), box(sx, v, 0.447, 0.477, 0.628, 0.6355, e))
  word = max(word, max(seg(sx, v, 0.489, 0.669, 0.497, 0.661, 0.0036, e), seg(sx, v, 0.488, 0.632, 0.515, 0.668, 0.0037, e)))
  word = max(word, max(max(box(sx, v, 0.527, 0.5345, 0.628, 0.668, e), seg(sx, v, 0.531, 0.652, 0.55, 0.657, 0.0036, e)), box(sx, v, 0.527, 0.553, 0.628, 0.6355, e)))
  word = max(word, max(disc(sx, v, 0.5475, 0.6715, 0.0026, e), disc(sx, v, 0.5545, 0.6715, 0.0026, e)))
  word = max(word, max(box(sx, v, 0.572, 0.59, 0.659, 0.6665, e), box(sx, v, 0.566, 0.596, 0.63, 0.6375, e)))
  put(word, 0.13, 0.11, 0.36, 1)
  // The canopy and its small lights.
  put(box(sx, v, -0.012, 0.72, 0.578, 0.605, e), 0.07, 0.076, 0.13, 0)
  put(box(fract((sx - 0.02) / 0.1), v, 0.43, 0.57, 0.5735, 0.579, e) * (sx > 0 ? 1 : 0), 1, 0.97, 0.85, 1)
  // Inside: the back wall, the strip lights, the floor.
  const inside = box(sx, v, 0.03, 0.6, GROUND, 0.578, e)
  put(inside, 0.95, 0.93, 0.84, 0.85)
  put(inside * (v > 0.558 ? 1 : 0), 0.8, 0.79, 0.72, 0.6)
  put(inside * box(fract(sx / 0.085), v, 0.12, 0.88, 0.548, 0.558, e), 1, 1, 0.96, 1)
  put(inside * (v < 0.338 ? 1 : 0), fract(sx / 0.03) < 0.06 ? 0.66 : 0.78, fract(sx / 0.03) < 0.06 ? 0.65 : 0.77, fract(sx / 0.03) < 0.06 ? 0.6 : 0.7, 0.7)
  // The drinks fridge on the back wall.
  const fridge = box(sx, v, 0.045, 0.17, 0.35, 0.535, e)
  put(fridge, 0.8, 0.93, 1, 0.95)
  const bx = ((sx - 0.045) / 0.125) * 9
  const by = ((v - 0.35) / 0.185) * 4
  const drink = hash(floor(bx) + 11, floor(by))
  put(fridge * box(fract(bx), fract(by), 0.2, 0.8, 0.16, 0.82, 0.06), 0.2 + 0.75 * drink, 0.2 + 0.75 * fract(drink * 5.3), 0.2 + 0.75 * fract(drink * 11.9), 0.6)
  put(fridge * (fract(by) < 0.1 ? 1 : 0), 0.9, 0.96, 1, 0.9)
  put(fridge * (fract((sx - 0.045) / 0.0417) < 0.07 ? 1 : 0), 0.3, 0.36, 0.46, 0.2)
  // Shelves of goods, left of the door and in the window right of it.
  const shelves = max(box(sx, v, 0.19, 0.335, 0.338, 0.506, e), box(sx, v, 0.492, 0.598, 0.338, 0.506, e))
  put(shelves, 0.72, 0.71, 0.65, 0.7)
  const gx = sx / 0.0115
  const gy = (v - 0.338) / 0.042
  const item = hash(floor(gx), floor(gy) + 3)
  put(shelves * box(fract(gx), fract(gy), 0.1, 0.9, 0.16, 0.52 + 0.4 * item, 0.07), 0.25 + 0.72 * fract(item * 3.7), 0.25 + 0.72 * fract(item * 9.1), 0.25 + 0.72 * fract(item * 17.3), 0.6)
  put(shelves * (fract(gy) < 0.15 ? 1 : 0), 0.9, 0.89, 0.84, 0.75)
  // Through the door: the counter with its warm case and the till, and the wall of small packets.
  const wall = box(sx, v, 0.36, 0.475, 0.45, 0.536, e)
  const packet = hash(floor(sx / 0.008) + 7, floor(v / 0.0143))
  put(wall, 0.7, 0.69, 0.64, 0.7)
  put(wall * box(fract(sx / 0.008), fract(v / 0.0143), 0.12, 0.88, 0.16, 0.86, 0.08), 0.3 + 0.65 * packet, 0.3 + 0.65 * fract(packet * 4.9), 0.3 + 0.65 * fract(packet * 12.3), 0.6)
  put(box(sx, v, 0.383, 0.475, 0.338, 0.406, e), 0.9, 0.88, 0.8, 0.75)
  put(box(sx, v, 0.383, 0.475, 0.374, 0.386, e), 0.5, 0.38, 0.95, 0.6)
  put(box(sx, v, 0.389, 0.421, 0.406, 0.437, e), 0.3, 0.2, 0.14, 0.3)
  put(box(sx, v, 0.392, 0.418, 0.409, 0.434, e), 1, 0.74, 0.34, 1)
  put(box(sx, v, 0.432, 0.457, 0.406, 0.441, e), 0.13, 0.14, 0.2, 0.1)
  put(box(sx, v, 0.436, 0.451, 0.42, 0.434, e), 0.4, 0.92, 0.7, 1)
  // Posters on the glass.
  put(box(sx, v, 0.2, 0.243, 0.345, 0.405, e), 0.93, 0.27, 0.27, 0.45)
  put(box(sx, v, 0.2, 0.243, 0.378, 0.39, e), 1, 0.88, 0.35, 0.5)
  put(box(sx, v, 0.562, 0.594, 0.34, 0.39, e), 1, 0.84, 0.25, 0.5)
  put(box(sx, v, 0.562, 0.594, 0.375, 0.39, e), 0.9, 0.28, 0.3, 0.45)
  // The low panels under the windows, the frames, the sign over the door, and the tiled piers.
  put(max(box(sx, v, 0.03, 0.35, GROUND, 0.326, e), box(sx, v, 0.48, 0.6, GROUND, 0.326, e)), 0.16, 0.17, 0.25, 0)
  let frame = max(max(box(sx, v, 0.183, 0.188, 0.326, 0.578, e), box(sx, v, 0.345, 0.356, GROUND, 0.578, e)), box(sx, v, 0.474, 0.485, GROUND, 0.578, e))
  frame = max(frame, max(box(sx, v, 0.356, 0.474, 0.54, 0.551, e), box(sx, v, 0.03, 0.6, 0.324, 0.329, e) * (sx < 0.345 || sx > 0.485 ? 1 : 0)))
  put(frame, 0.13, 0.14, 0.21, 0)
  put(box(sx, v, 0.394, 0.436, 0.556, 0.572, e), 0.25, 0.95, 0.55, 1)
  put(box(sx, v, 0.4, 0.43, 0.5625, 0.5655, e), 0.95, 1, 0.97, 1)
  const pier = max(box(sx, v, 0, 0.03, GROUND, 0.578, e), box(sx, v, 0.6, 0.72, GROUND, 0.578, e))
  const tile = fract(v / 0.023) < 0.1 || fract(sx / 0.015) < 0.12 ? 0.75 : 1
  put(pier, 0.17 * tile, 0.185 * tile, 0.27 * tile, 0)

  // The machines, under a tin awning.
  put(box(xl, v, 0, 0.257, 0.598, 0.612, e), 0.1, 0.11, 0.17, 0)
  vend(0.012, 0.86, 0.14, 0.17)
  vend(0.092, 0.9, 0.92, 0.96)
  vend(0.172, 0.12, 0.47, 0.8)

  // The pole: striped at the foot, two arms and a can up top, and the lamp on its bracket.
  put(box(xl, v, 0.256, 0.269, GROUND - 0.03, 1.1, e), xl < 0.2595 ? 0.13 : 0.07, xl < 0.2595 ? 0.135 : 0.074, xl < 0.2595 ? 0.17 : 0.1, 0)
  put(box(xl, v, 0.256, 0.269, 0.33, 0.41, e) * (fract((v - 0.33 + (xl - 0.256) * 0.9) / 0.02) < 0.5 ? 1 : 0), 0.62, 0.5, 0.1, 0)
  put(max(box(xl, v, 0.214, 0.312, 0.9, 0.91, e), box(xl, v, 0.226, 0.3, 0.857, 0.866, e)), 0.06, 0.064, 0.09, 0)
  put(max(max(box(xl, v, 0.218, 0.224, 0.91, 0.921, e), box(xl, v, 0.302, 0.308, 0.91, 0.921, e)), max(box(xl, v, 0.23, 0.236, 0.866, 0.876, e), box(xl, v, 0.29, 0.296, 0.866, 0.876, e))), 0.3, 0.31, 0.36, 0)
  put(box(xl, v, 0.269, 0.299, 0.752, 0.817, e), xl < 0.275 ? 0.15 : 0.085, xl < 0.275 ? 0.155 : 0.09, xl < 0.275 ? 0.19 : 0.12, 0)
  put(max(box(xl, v, 0.203, 0.257, 0.797, 0.803, e), box(xl, v, 0.187, 0.227, 0.786, 0.798, e)), 0.08, 0.085, 0.12, 0)
  put(box(xl, v, 0.191, 0.223, 0.7805, 0.7865, e), 1, 0.95, 0.8, 1)

  // Outside the shop: a bicycle against the window, the umbrella stand, and the cat.
  let bike = max(ring(sx, v, 0.115, 0.342, 0.039, 0.003, e), ring(sx, v, 0.217, 0.342, 0.039, 0.003, e))
  bike = max(bike, max(seg(sx, v, 0.152, 0.344, 0.142, 0.4, 0.0027, e), seg(sx, v, 0.152, 0.344, 0.199, 0.39, 0.0027, e)))
  bike = max(bike, max(seg(sx, v, 0.144, 0.384, 0.199, 0.39, 0.0027, e), seg(sx, v, 0.115, 0.342, 0.152, 0.344, 0.0024, e)))
  bike = max(bike, max(seg(sx, v, 0.115, 0.342, 0.143, 0.39, 0.0022, e), seg(sx, v, 0.217, 0.342, 0.201, 0.41, 0.0027, e)))
  bike = max(bike, max(seg(sx, v, 0.191, 0.416, 0.212, 0.41, 0.003, e), box(sx, v, 0.129, 0.157, 0.4, 0.409, e)))
  bike = max(bike, max(seg(sx, v, 0.102, 0.386, 0.14, 0.386, 0.0022, e), max(disc(sx, v, 0.115, 0.342, 0.005, e), disc(sx, v, 0.217, 0.342, 0.005, e))))
  bike = max(bike, max(disc(sx, v, 0.152, 0.344, 0.007, e), seg(sx, v, 0.152, 0.344, 0.16, 0.325, 0.0022, e)))
  put(bike, 0.018, 0.02, 0.036, 0)
  const basket = box(sx, v, 0.207, 0.243, 0.386, 0.418, e)
  put(basket * (fract(sx / 0.006) < 0.3 || fract(v / 0.008) < 0.25 || v > 0.413 ? 1 : 0), 0.018, 0.02, 0.036, 0)
  put(box(sx, v, 0.4775, 0.4935, GROUND, 0.343, e), 0.07, 0.074, 0.11, 0)
  put(box(sx, v, 0.4792, 0.4822, 0.33, 0.404, e), 0.78, 0.2, 0.26, 0)
  put(box(sx, v, 0.4842, 0.4872, 0.33, 0.39, e), 0.72, 0.8, 0.88, 0)
  put(box(sx, v, 0.4892, 0.4922, 0.33, 0.398, e), 0.92, 0.76, 0.2, 0)
  put(max(box(sx, v, 0.4792, 0.4862, 0.404, 0.4075, e), box(sx, v, 0.4892, 0.4952, 0.398, 0.4015, e)), 0.2, 0.2, 0.24, 0)
  const cx = (sx - 0.54) / 0.0225
  const cy = (v - 0.3335) / 0.034
  let cat = smoothstep(1.06, 0.95, sqrt(cx * cx + cy * cy))
  cat = max(cat, disc(sx, v, 0.54, 0.3755, 0.0186, e))
  const earL = smoothstep(-e, e, (0.4085 - v) * 0.55 - abs(sx - 0.5277)) * (v > 0.383 ? 1 : 0)
  const earR = smoothstep(-e, e, (0.4085 - v) * 0.55 - abs(sx - 0.5523)) * (v > 0.383 ? 1 : 0)
  cat = max(cat, max(earL, earR))
  cat = max(cat, max(seg(sx, v, 0.557, 0.3085, 0.588, 0.3065, 0.0048, e), seg(sx, v, 0.588, 0.3065, 0.597, 0.322, 0.004, e)))
  put(cat, 0.03, 0.028, 0.04, 0)
  const bx2 = (sx - 0.54) / 0.0085
  const by2 = (v - 0.339) / 0.0155
  put(smoothstep(1.1, 0.85, sqrt(bx2 * bx2 + by2 * by2)), 0.5, 0.5, 0.54, 0)
  return vec4(r, g, b, shine)
})

// What the pointers do, the same all over: where the newest one is (x and y, as parts of the
// window), how strong it is (z), and how long ago the newest press was (w).
const probe = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0.5
  let atY = 0.5
  let power = 0
  let age = 9
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    atX = mix(atX, finger.at.x / size.x, here > power ? 1 : 0)
    atY = mix(atY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
    age = finger.down > 0.5 && finger.age < age ? finger.age : age
  }
  return vec4(atX + 0 * p.uv.x, atY, power, age)
})

const night = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const sx = SHOP - xr
  const hit = probe.sample(vec2(0.5, 0.5))
  // The doors: open quickly after a press, wait, and close again.
  const open = smoothstep(0, 0.4, hit.w) * smoothstep(3.8, 2.8, hit.w)
  const pdx = (u - hit.x) * wide
  const pdy = v - hit.y
  const pd2 = pdx * pdx + pdy * pdy

  const here = shop.sample(vec2(u, v))
  let r = here.x
  let g = here.y
  let b = here.z

  // The sign over the shop stutters now and then, and the neon down the flats buzzes.
  const stutter = hash(floor(time * 11), 1.7) > 0.95 ? 0.6 : 1
  const onSign = sx > 0 && v > 0.603 && v < 0.702 ? 1 : 0
  const buzz = (0.84 + 0.16 * sin(time * 3.1 + sin(time * 13))) * (hash(floor(time * 7), 5.1) > 0.92 ? 0.45 : 1)
  const onNeon = xr > 0.209 && xr < 0.256 && v > 0.772 && v < 0.958 ? 1 : 0
  const dim = mix(1, stutter, onSign) * mix(1, buzz, onNeon)
  r = r * dim
  g = g * dim
  b = b * dim

  // The sliding doors, two panes of glass that part.
  const slide = 0.053 * open
  const doorway = sx > 0.356 && sx < 0.474 ? 1 : 0
  const paneL = box(sx + slide, v, 0.357, 0.4147, 0.302, 0.54, e) * doorway
  const paneR = box(sx - slide, v, 0.4153, 0.473, 0.302, 0.54, e) * doorway
  const glassL = box(sx + slide, v, 0.3607, 0.411, 0.306, 0.5362, e) * doorway
  const glassR = box(sx - slide, v, 0.419, 0.4693, 0.306, 0.5362, e) * doorway
  const glass = max(glassL, glassR)
  const rail = clamp(max(paneL - glassL, paneR - glassR), 0, 1)
  const grip = max(box(sx + slide, v, 0.4045, 0.4082, 0.4, 0.462, e), box(sx - slide, v, 0.4218, 0.4255, 0.4, 0.462, e)) * doorway
  const badge = max(disc(sx + slide, v, 0.386, 0.47, 0.0075, e), disc(sx - slide, v, 0.444, 0.47, 0.0075, e)) * doorway
  r = mix(mix(mix(mix(r, r * 0.8 + 0.03, glass), 0.48, badge), 0.12, rail), 0.8, grip)
  g = mix(mix(mix(mix(g, g * 0.82 + 0.05, glass), 0.36, badge), 0.13, rail), 0.82, grip)
  b = mix(mix(mix(mix(b, b * 0.86 + 0.08, glass), 0.98, badge), 0.2, rail), 0.86, grip)

  // The cat's eyes: they blink, and at the chime they open wide and look up.
  const lid = fract(time / 5.7) < 0.03 && open < 0.2 ? 0 : 1
  const eyeY = 0.3775 + 0.003 * open
  const eyeR = 0.003 * (1 + 0.5 * open)
  const eyes = max(disc(sx, v, 0.533, eyeY, eyeR, e), disc(sx, v, 0.547, eyeY, eyeR, e)) * lid
  r = mix(r, 1, eyes)
  g = mix(g, 0.84, eyes)
  b = mix(b, 0.36, eyes)

  // How much light hangs in the air here: round the shop's glass and sign, round the machines,
  // and in the cone under the lamp. The rain and the mist show by it.
  const sdx = max(abs(xr - 0.31) - 0.29, 0)
  const sdy = max(abs(v - 0.5) - 0.2, 0)
  const byShop = exp(-(sdx * sdx + sdy * sdy) / 0.022) * (1 + 0.35 * open)
  const mdx = max(abs(xl - 0.128) - 0.115, 0)
  const mdy = max(abs(v - 0.47) - 0.1, 0)
  const byMachines = exp(-(mdx * mdx + mdy * mdy) / 0.012)
  const ldx = xl - 0.207
  const ldy = 0.784 - v
  const cone = ldy > 0 ? exp(-(ldx * ldx) / (0.0006 + 0.05 * ldy * ldy)) * exp(-ldy * 1.5) : exp(-(ldx * ldx + ldy * ldy) / 0.0009)
  const air = byShop * 0.8 + byMachines * 0.55 + cone * 0.9

  // The wet road: everything above it upside down, rippling, clearest in the puddles.
  const deep = ROAD - v
  const wet = deep > 0 ? 1 : 0
  const wobble = sin(v * 190 + time * 2 + xa * 6) * 0.0011 + sin(v * 61 - time * 1.2 + xa * 13) * 0.0016
  const up = shop.sample(vec2(u + (wobble * (1 + deep * 5)) / wide, ROAD + 0.008 + deep * 1.06))
  const puddle = smoothstep(0.05, 0.5, sin(xa * 9 + sin(v * 41) * 0.8) * sin(v * 47 + xa * 3.1))
  const near = hit.z * exp(-pd2 / 0.02)
  const hold = wet * (0.2 + 0.5 * puddle + 0.4 * near) * exp(-deep * 2.2)
  const glint = 0.45 + 1.25 * up.w
  // The open doors throw their own bar of light down the road.
  const spillX = sx - 0.415
  const below = max(GROUND - v, 0)
  const spill = open * (v < GROUND ? 1 : 0) * exp(-(spillX * spillX) / (0.004 + 0.05 * below) - below * 3.5)
  r = r + up.x * glint * hold + spill * 0.5
  g = g + up.y * glint * hold + spill * 0.46
  b = b + up.z * glint * hold + spill * 0.34
  // Rings where drops land.
  const cellX = xa / 0.06
  const cellY = v / 0.022
  const drop = hash(floor(cellX), floor(cellY))
  const grow = fract(time * (0.5 + 0.5 * drop) + drop * 9)
  const rx = fract(cellX) - (0.3 + 0.4 * fract(drop * 7.7))
  const ry = fract(cellY) - (0.3 + 0.4 * fract(drop * 3.3))
  const reach = sqrt(rx * rx + ry * ry) - grow * 0.4
  const rings = wet * (drop > 0.58 ? 1 : 0) * exp(-(reach * reach) / 0.0028) * (1 - grow) * (0.05 + 0.7 * (up.x + up.y + up.z) * 0.33 + 0.3 * near)
  r = r + rings * 0.7
  g = g + rings * 0.78
  b = b + rings * 0.95

  // Mist round the lights.
  const bulb = exp(-(ldx * ldx + ldy * ldy) / 0.0005)
  r = r + byShop * 0.12 + byMachines * 0.045 + cone * 0.17 + bulb * 0.5
  g = g + byShop * 0.108 + byMachines * 0.06 + cone * 0.15 + bulb * 0.46
  b = b + byShop * 0.085 + byMachines * 0.09 + cone * 0.09 + bulb * 0.34

  // Moths round the lamp.
  let moths = 0
  for (const i of range(3)) {
    const a = time * (1.3 + 0.37 * i) + i * 1.7
    const mx = xl - (0.207 + 0.03 * sin(a) * sin(a * 0.31 + i + 1.57))
    const my = v - (0.772 + 0.017 * sin(a * 1.7 + i))
    moths = moths + exp(-(mx * mx + my * my) / 0.0000055)
  }
  r = r + moths * 0.9
  g = g + moths * 0.86
  b = b + moths * 0.7

  // Rain in three layers, slanting a little. Under the pointer's umbrella it is dry, and drops
  // spatter along its rim.
  let rain = 0
  for (const i of range(3)) {
    const fine = 30 + 19 * i
    const lane = (xa + v * 0.14) * fine
    const streak = hash(floor(lane), 3.1 + i * 7)
    const along = fract(v * fine * 0.22 + time * (1.9 + 0.75 * i) + streak * 31)
    const thin = max(1 - abs(fract(lane) - 0.5) * 13, 0)
    rain = rain + (streak > 0.4 ? 1 : 0) * thin * thin * smoothstep(0, 0.12, along) * smoothstep(0.42, 0.12, along) * (1 - 0.28 * i)
  }
  const pd = sqrt(pd2)
  const under = pdy > 0 ? smoothstep(0.074, 0.066, pd) : smoothstep(0.074, 0.066, abs(pdx + pdy * 0.14)) * smoothstep(-0.55, -0.15, pdy)
  const rim = hit.z * (pdy > -0.004 ? 1 : 0) * exp(-((pd - 0.071) * (pd - 0.071)) / 0.000012) * (0.55 + 0.45 * sin(pdx * 520 + time * 23))
  rain = rain * (1 - hit.z * under)
  const shown = rain * (0.045 + 0.8 * clamp(air, 0, 1.3)) + rim * (0.12 + 0.5 * clamp(air, 0, 1))
  r = r + shown * 0.6
  g = g + shown * 0.66
  b = b + shown * 0.78

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const calm = (1 - 0.7 * smoothstep(0.26, 0.41, u) * smoothstep(0.865, 0.8, u)) * (1 - 0.42 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.35 * (ex * ex + ey * ey))
  return vec4(clamp((1 - exp(-r * 1.9)) * frame, 0, 1), clamp((1 - exp(-g * 1.9)) * frame, 0, 1), clamp((1 - exp(-b * 1.9)) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [shop, probe, night] })

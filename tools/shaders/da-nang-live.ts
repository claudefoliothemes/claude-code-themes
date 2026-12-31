// Da Nang Live. Da Nang in central Vietnam on a warm night, the sea on one side and the river
// on the other (a composed view, not a map). Left of the chat is My Khe Beach: pale sand, three
// leaning coconut palms, round woven basket boats pulled up out of the surf, and across the bay
// the dark Son Tra peninsula under a full moon. Right of the chat the Dragon Bridge crosses the
// Han River: a long steel dragon arching along it in humps, its head raised at the near end,
// with the city's towers behind it and all of it mirrored in the river. In the hills behind,
// small and far, the Golden Bridge rests in two great stone hands. The dragon's lights go slowly
// from gold to green to blue. The pointer leaves a wake on the water and sways the nearest palm.
// A press makes the dragon breathe fire, as the real one does on weekend nights, and then a fan
// of water. Now and then it does so without a press.
// "shore" draws everything that holds still, once, mirror images in the water included;
// "props" holds the palms (so the picture can sway them) and the dragon's lights (so it can
// color them); "wake" keeps the pointer's trail; "breath" remembers when the dragon last
// breathed fire and where the pointer is; the picture adds what moves.
import { abs, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights, as parts of the window from its foot: the far waterline (the sea's horizon and the
// city's bank), the waterline the bridge stands on, and the top of its deck.
const HORIZON = 0.4
const BRIDGE_Y = 0.33
const DECK = 0.392
// The dragon: how far its head is from the right edge and how high, how long one arch of its
// body is, how far behind the head the neck comes down to the first pier, and how long it is.
const HEAD_X = 0.125
const HEAD_Y = DECK + 0.1
const ARCH = 0.15
const NECK = 0.07
const LONG = 0.67
// The moon, right of the sidebar's edge. The Golden Bridge, from the right edge.
const MOON_X = 0.2
const MOON_Y = 0.77
const GOLD_X = 0.122
const GOLD_Y = 0.672
// Where the palms' crowns are, right of the sidebar's edge and up.
const PALM1_X = 0.022
const PALM1_Y = 0.8
const PALM2_X = 0.128
const PALM2_Y = 0.655
const PALM3_X = 0.232
const PALM3_Y = 0.5
// The string of lamps hung from palm to palm: where it is tied to each trunk.
const TIE1_X = -0.021
const TIE1_Y = 0.5
const TIE2_X = 0.04
const TIE2_Y = 0.42
const TIE3_X = 0.154
const TIE3_Y = 0.33
// How many seconds the fire lasts, and the water after it, and how often and when in each
// round the dragon breathes fire without a press.
const FIRE = 4.6
const SPRAY = 3.6
const STORY = 60
const CUE = 21

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
// 1 inside a box, 0 outside, soft over `e` at the edge.
const box = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, e: number) =>
  smoothstep(x0 - e, x0 + e, x) * smoothstep(x1 + e, x1 - e, x) * smoothstep(y0 - e, y0 + e, y) * smoothstep(y1 + e, y1 - e, y)
const disc = (x: number, y: number, cx: number, cy: number, r: number, e: number) =>
  smoothstep(r + e, r - e, sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)))
// A rod from a to b that is `ra` thick at a and `rb` at b: 1 inside.
const rod = (x: number, y: number, ax: number, ay: number, bx: number, by: number, ra: number, rb: number, e: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
  const qx = px - dx * h
  const qy = py - dy * h
  const thick = mix(ra, rb, h)
  return smoothstep(thick + e, thick - e, sqrt(qx * qx + qy * qy))
}
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))
// Where the sea meets the sand, at a spot right of the sidebar's edge.
const shoreAt = (xl: number) => 0.3 * smoothstep(0.46, -0.25, xl) + 0.004 * sin(xl * 21 + 1)
// How high the dragon's spine is, `s` behind its head: arches over the deck that dip under it at
// each pier, a neck that climbs to the head, and a tail that lifts.
const spine = (s: number) => DECK + 0.022 - 0.046 * cos((6.2832 * (s - NECK)) / ARCH) + 0.029 * smoothstep(NECK, 0, s) + 0.05 * smoothstep(LONG - 0.08, LONG, s)
// The dragon: 1 where its body, neck, or head is, at a spot `xr` from the right edge and `y` up.
const dragon = (xr: number, y: number, e: number) => {
  const s = xr - HEAD_X
  const slope = (spine(s + 0.004) - spine(s - 0.004)) / 0.008
  const thick = (0.0072 + 0.0022 * smoothstep(NECK, 0, s)) * smoothstep(LONG, LONG - 0.1, s)
  const body = (s > -0.004 && s < LONG ? 1 : 0) * smoothstep(thick + e, thick - e, abs(y - spine(s)) / sqrt(1 + slope * slope))
  // The head, facing right: a long skull and upper jaw, a lower jaw that hangs open, three
  // plates of a crest swept back, the curl on its snout, and a beard of two plates.
  const hx = -s
  const hy = y - HEAD_Y
  let head = rod(hx, hy, -0.008, 0.004, 0.034, 0.004, 0.0095, 0.0036, e)
  head = max(head, rod(hx, hy, -0.002, -0.007, 0.028, -0.0135, 0.0042, 0.0022, e))
  head = max(head, rod(hx, hy, 0.002, 0.011, -0.022, 0.034, 0.0034, 0.0008, e))
  head = max(head, rod(hx, hy, -0.006, 0.008, -0.034, 0.02, 0.0034, 0.0008, e))
  head = max(head, rod(hx, hy, -0.008, 0, -0.032, 0.004, 0.003, 0.0008, e))
  head = max(head, rod(hx, hy, 0.032, 0.006, 0.047, 0.022, 0.0022, 0.0009, e))
  head = max(head, rod(hx, hy, 0.004, -0.011, -0.012, -0.027, 0.003, 0.0008, e))
  head = max(head, rod(hx, hy, 0.014, -0.014, 0.006, -0.03, 0.0026, 0.0008, e))
  return max(body, head)
}

// A palm's nine fronds: the way each sets out (x across, y up), how long it is beside the
// others, and how far it droops.
const FRONDS = table([
  [0.96, 0.3, 1, 0.8],
  [0.72, 0.7, 0.94, 0.92],
  [0.36, 0.93, 0.86, 1],
  [-0.34, 0.94, 0.88, 0.98],
  [-0.7, 0.71, 0.96, 0.88],
  [-0.95, 0.31, 1.02, 0.78],
  [0.97, -0.24, 0.86, 0.62],
  [-0.96, -0.27, 0.9, 0.64],
  [0.9, 0.02, 1.08, 0.72],
])

// Everything that holds still. x, y, z: its color. w: below 0, open water (with whatever is
// mirrored in it); 0, the sky; 0.25, far land and the moon; 0.5, near things; above 0.5, how
// much a thing shines by its own light.
const shore = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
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
  // The night sky at a height: deep blue overhead, paler toward the sea, warm over the city,
  // moonlit round the moon, with a few thin streaks of cloud.
  const sky = (h: number) => {
    const up = smoothstep(HORIZON, 1, h)
    const low = exp(-(h - HORIZON) * 7.5)
    const town = smoothstep(1.25, 0.05, xr)
    const high = exp(-(h - HORIZON) * 2.4) * town
    r = mix(0.04, 0.014, up) + low * mix(0.07, 0.2, town) + 0.115 * high
    g = mix(0.07, 0.026, up) + low * mix(0.1, 0.12, town) + 0.07 * high
    b = mix(0.15, 0.075, up) + low * mix(0.13, 0.17, town) + 0.115 * high
    const mx = xl - MOON_X
    const my = h - MOON_Y
    const glow = exp(-(mx * mx + my * my) / 0.022)
    r = lit(r, 0.09 * glow)
    g = lit(g, 0.12 * glow)
    b = lit(b, 0.16 * glow)
    const streak = smoothstep(0.5, 1, sin(xa * 2.7 + sin(h * 8) * 1.2 + 1.9) * sin(h * 47 + xa * 1.1)) * smoothstep(0.5, 0.6, h) * smoothstep(0.93, 0.72, h)
    r = mix(r, 0.1 + 0.3 * glow, 0.3 * streak)
    g = mix(g, 0.13 + 0.3 * glow, 0.3 * streak)
    b = mix(b, 0.2 + 0.3 * glow, 0.3 * streak)
  }

  // The water mirrors the sky, and is dark the more steeply you look into it.
  const deep = clamp((HORIZON - v) / HORIZON, 0, 1)
  sky(v > HORIZON ? v : HORIZON + (HORIZON - v) * 1.1 + 0.004)
  const murk = v > HORIZON ? 0 : 0.42 + 0.4 * deep
  r = mix(r, 0.012, murk)
  g = mix(g, 0.04, murk)
  b = mix(b, 0.066, murk)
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
    r = mix(r, mix(cr, cr * 0.7 + 0.006, wet), k)
    g = mix(g, mix(cg, cg * 0.72 + 0.016, wet), k)
    b = mix(b, mix(cb, cb * 0.74 + 0.026, wet), k)
    kind = mix(kind, shine, m * (1 - wet))
  }
  // A lamp's light: round in the air, and drawn out long where the water mirrors it.
  const light = (dx: number, dy: number, reach: number, cr: number, cg: number, cb: number, much: number) => {
    const far = dx * dx + dy * dy * mix(1, 0.022, wet)
    const m = much * exp(-far / reach) * mix(1, 0.8 * exp(-max(dy, 0) * 22), wet)
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  if (xl < 0.5) {
    // The full moon.
    if (v > 0.7) {
      const mx = xl - MOON_X
      const my = v - MOON_Y
      const seas = 0.94 + 0.06 * sin(mx * 120 + 1) * sin(my * 95 + 2) - 0.05 * smoothstep(0.012, 0, sqrt((mx + 0.006) * (mx + 0.006) + (my - 0.005) * (my - 0.005)))
      const moon = disc(mx, my, 0, 0, 0.024, e)
      r = mix(r, 0.98 * seas, moon)
      g = mix(g, 0.95 * seas, moon)
      b = mix(b, 0.85 * seas, moon)
      kind = mix(kind, 0.25, moon)
    }
    // The Son Tra peninsula across the bay: one long dark hill, with a few lights at its foot.
    if (v > 0.26 && v < 0.52) {
      stand(HORIZON, 8)
      const t = (xl + 0.34) / 0.68
      const top = HORIZON + 0.003 + 0.088 * sqrt(max(sin(3.1416 * clamp(t, 0, 1)), 0)) * (0.82 + 0.18 * sin(t * 8.5 + 0.8)) + 0.0025 * sin(xa * 70)
      const hill = smoothstep(top + e, top - e, y) * (y > HORIZON - e ? 1 : 0) * (t > 0 && t < 1 ? 1 : 0)
      const moonlit = smoothstep(0.3, 1, t) * smoothstep(HORIZON, top, y)
      lay(hill, 0.026 + 0.03 * moonlit, 0.044 + 0.04 * moonlit, 0.062 + 0.05 * moonlit, 0.25)
      const n = floor(xl / 0.045)
      const lampX = xl - (n + 0.2 + 0.6 * hash(n, 2.2)) * 0.045
      const isOn = hash(n, 5.1) > 0.35 && t > 0.1 && t < 0.9 ? 1 : 0
      light(lampX, y - HORIZON - 0.006, 0.00003, 1, 0.76, 0.45, 0.55 * isOn)
      lay(disc(lampX, y, 0, HORIZON + 0.006, 0.0015, e) * isOn, 1, 0.86, 0.6, 0.95)
    }
  }

  if (xr < 1.02) {
    // Where the land begins, right of the open sea.
    const land = min(smoothstep(0.99, 0.93, xr), smoothstep(0.3, 0.38, xl))
    // The hills behind the city: one great ridge that climbs toward the right edge, and the
    // Marble Mountains as humps on the skyline behind the chat.
    stand(HORIZON, 9)
    const ridge = HORIZON + land * (0.05 + 0.262 * smoothstep(0.58, 0, xr) + 0.012 * sin(xr * 31 + 2) + 0.005 * sin(xr * 83) + 0.055 * smoothstep(0.35, 1, sin(xr * 12.5 + 0.5)) * smoothstep(0.5, 0.62, xr))
    const haze = smoothstep(HORIZON + 0.16, HORIZON, y)
    const crest = (0.05 + 0.02 * sin(xr * 260) * sin(xr * 97 + 1)) * smoothstep(ridge - 0.014, ridge, y)
    lay(smoothstep(ridge + e, ridge - e, y) * (y > HORIZON - e ? 1 : 0), mix(0.016, 0.085, 0.8 * haze) + crest, mix(0.024, 0.075, 0.8 * haze) + crest, mix(0.045, 0.11, 0.8 * haze) + 1.3 * crest, 0.25)

    // The Golden Bridge on the ridge: a thin gold walkway in a shallow arc, resting in two
    // great weathered stone hands that reach up out of the hillside.
    if (xr < 0.27 && v > 0.58 && v < 0.76) {
      const gx = (GOLD_X - xr) / 1.3
      const gy = (v - GOLD_Y) / 1.3
      const ge = e / 1.3
      const hand = (cx: number, side: number) => {
        const hx = gx - cx
        let stone = rod(hx, gy, 0, -0.05, 0, -0.012, 0.0085, 0.0125, ge)
        stone = max(stone, rod(hx, gy, 0, -0.012, 0, -0.003, 0.0145, 0.0165, ge))
        for (let k = 0; k < 4; k++) {
          const off = (k - 1.5) * 0.0092
          stone = max(stone, rod(hx, gy, off, -0.004, off * 1.25 - side * 0.002, 0.027 + 0.005 * (1.5 - abs(k - 1.5)), 0.0034, 0.0025, ge))
        }
        stone = max(stone, rod(hx, gy, -side * 0.013, -0.014, -side * 0.027, 0.008, 0.0038, 0.0026, ge))
        const worn = (0.86 + 0.14 * sin(hx * 900 + sin(gy * 260) * 2) * sin(gy * 170 + hx * 300)) * (0.78 + 0.5 * smoothstep(0.014, -0.014, hx))
        lay(stone * smoothstep(-0.046, -0.026, gy), 0.27 * worn, 0.29 * worn, 0.28 * worn, 0.5)
      }
      hand(-0.04, 1)
      hand(0.038, -1)
      const arc = 0.0125 - 1.5 * gx * gx
      const walk = (abs(gx) < 0.086 ? 1 : 0) * smoothstep(0.0027 + ge, 0.0027 - ge, abs(gy - arc))
      lay(walk, 0.74, 0.53, 0.17, 0.62)
      const post = (fract(gx / 0.0085) - 0.5) * 0.0085
      lay((abs(gx) < 0.084 ? 1 : 0) * disc(post, gy, 0, arc + 0.0052, 0.0013, ge), 1, 0.86, 0.5, 1)
      light(0, (gy - arc) * 1.3, 0.00003, 1, 0.7, 0.25, 0.28 * (abs(gx) < 0.086 ? 1 : 0))
    }

    // The city along the far bank: two rows of towers with lit windows, tallest beside the
    // dragon's first arch and low behind its head, and lamps along the embankment.
    if (v > 0.1 && v < 0.72) {
      stand(HORIZON, 4.2)
      const tallest = land * (0.045 + 0.17 * smoothstep(0.145, 0.225, xr) * smoothstep(0.54, 0.32, xr) + 0.035 * smoothstep(0.95, 0.5, xr))
      const towers = (plot: number, seed: number, cr: number, cg: number, cb: number, lights: number) => {
        const n = floor(xr / plot)
        const half = plot * (0.3 + 0.17 * hash(n, seed))
        const tall = tallest * (0.4 + 0.6 * hash(n, seed + 3.3))
        const hx = xr - (n + 0.5) * plot
        const hy = y - HORIZON
        const wall = box(hx, hy, -half, half, -0.002, tall, e)
        lay(wall, cr, cg, cb, 0.25)
        const col = floor((hx + half) / 0.0046)
        const floorAt = floor(hy / 0.0064)
        const isLit = hash(col + n * 17, floorAt + seed * 13) > 0.52 ? 1 : 0
        const cool = hash(floorAt + n, col + 9) > 0.72 ? 1 : 0
        const pane = box(fract((hx + half) / 0.0046), fract(hy / 0.0064), 0.22, 0.78, 0.25, 0.75, 0.1) * (hy > 0.006 && hy < tall - 0.004 && abs(hx) < half - 0.001 ? 1 : 0)
        lay(wall * pane * isLit * lights, mix(1, 0.72, cool), mix(0.78, 0.88, cool), mix(0.46, 1, cool), 0.8)
      }
      towers(0.041, 7.7, 0.05, 0.058, 0.1, 0.6)
      towers(0.029, 2.3, 0.028, 0.033, 0.06, 1)
      const lampX = (fract(xr / 0.019) - 0.5) * 0.019
      light(lampX, y - HORIZON - 0.0035, 0.00002, 1, 0.7, 0.35, 0.5 * land)
      lay(disc(lampX, y, 0, HORIZON + 0.0035, 0.0014, e) * land, 1, 0.82, 0.5, 1)
    }

    // The Dragon Bridge: piers where the dragon's body dips, the dragon itself, the thin
    // hangers under its arches, a deck with a strip of blue light along its edge, and lamps.
    if (xr < 1.1 && v > 0.12 && v < 0.6) {
      stand(BRIDGE_Y, 6.5)
      const s = xr - HEAD_X
      const end = min(HEAD_X + LONG + 0.12, 0.835 * wide - 0.4)
      const isSpan = xr < end ? 1 : 0
      const head = BRIDGE_Y + (DECK + 0.004 - BRIDGE_Y) * smoothstep(end + 0.155, end + 0.045, xr)
      lay((xr > end - 0.03 ? 1 : 0) * smoothstep(head + e, head - e, y) * (y > BRIDGE_Y - e ? 1 : 0), 0.035, 0.04, 0.06, 0.5)
      const near = mod(s - NECK + ARCH * 0.5, ARCH) - ARCH * 0.5
      const isPier = s > -0.1 && s < LONG + 0.05 ? 1 : 0
      const pier = max(box(near, y, -0.0065, 0.0065, BRIDGE_Y - 0.002, DECK - 0.008, e), box(near, y, -0.012, 0.012, BRIDGE_Y - 0.002, BRIDGE_Y + 0.008, e)) * isPier
      const up = smoothstep(BRIDGE_Y, DECK, y)
      lay(pier * isSpan, 0.07 + 0.05 * up, 0.09 + 0.1 * up, 0.14 + 0.3 * up, 0.5)
      lay(dragon(xr, y, e) * isSpan, 0.16, 0.11, 0.04, 0.5)
      const hanger = (y > DECK && y < spine(s) - 0.006 && s > NECK * 0.5 && s < LONG - 0.05 ? 1 : 0) * smoothstep(0.0009 + e, 0.0009 - e, abs(fract(s / 0.0125) - 0.5) * 0.0125)
      lay(0.55 * hanger * isSpan, 0.3, 0.24, 0.1, 0.5)
      lay(box(xr, y, -0.2, end, DECK - 0.009, DECK, e) * isSpan, 0.04, 0.045, 0.075, 0.5)
      light(0, y - DECK + 0.007, 0.00009, 0.2, 0.42, 1, 0.38 * isSpan)
      lay(box(xr, y, -0.2, end, DECK - 0.0082, DECK - 0.0058, e * 0.7) * isSpan, 0.3, 0.55, 1, 0.95)
      const lampX = (fract(xr / 0.031) - 0.5) * 0.031
      lay(box(lampX, y, -0.0005, 0.0005, DECK, DECK + 0.013, e) * isSpan, 0.2, 0.2, 0.25, 0.5)
      light(lampX, y - DECK - 0.0145, 0.00004, 1, 0.8, 0.5, 0.45 * isSpan)
      lay(disc(lampX, y, 0, DECK + 0.0145, 0.002, e) * isSpan, 1, 0.92, 0.72, 1)
      lay(disc(HEAD_X - xr, y - HEAD_Y, 0.013, 0.0065, 0.0024, e) * isSpan, 1, 0.96, 0.75, 1)
    }
  }

  // My Khe Beach: pale sand, wet and darker where the sea has just been, and three round woven
  // basket boats pulled up on it.
  if (xl < 0.48 && v < 0.34) {
    wet = 0
    y = v
    const edge = shoreAt(xl)
    const sand = smoothstep(edge + e, edge - e, v)
    const damp = smoothstep(edge - 0.045, edge, v)
    const grain = 0.95 + 0.05 * (hash(floor(xa * 520), floor(v * 520)) - 0.5) * 2
    const dune = 0.9 + 0.1 * sin(xa * 23 + v * 31 + sin(xa * 9) * 2) * sin(v * 47 + xa * 6)
    lay(sand, mix(0.4 * grain * dune, 0.14, damp), mix(0.37 * grain * dune, 0.165, damp), mix(0.34 * grain * dune, 0.21, damp), 0.5)
    // A basket boat: where its middle is, half its width, and how far it is tipped.
    const boat = (cx: number, cy: number, half: number, tipX: number, tipY: number) => {
      const bx = xl - cx
      const by = v - cy
      const px = (bx * tipX + by * tipY) / half
      const py = (by * tipX - bx * tipY) / half
      const rim = px * px + (py / 0.36) * (py / 0.36)
      const bowl = px * px + ((py + 0.02) / 0.66) * ((py + 0.02) / 0.66)
      const ground = (bx / half) * (bx / half) + ((by + 0.5 * half) / (0.2 * half)) * ((by + 0.5 * half) / (0.2 * half))
      lay(0.5 * smoothstep(1.4, 0.6, ground) * sand, 0.03, 0.035, 0.05, 0.5)
      const weave = 0.8 + 0.2 * sin(px * 46 + py * 30) * sin(px * 46 - py * 30)
      lay(smoothstep(1.04, 0.96, bowl) * (py < 0.05 ? 1 : 0), 0.21 * weave + 0.06 * px, 0.165 * weave + 0.05 * px, 0.105 * weave + 0.04 * px, 0.5)
      lay(smoothstep(1.04, 0.96, rim), 0.05 + 0.05 * smoothstep(-0.1, 0.36, py), 0.15 + 0.13 * smoothstep(-0.1, 0.36, py), 0.17 + 0.14 * smoothstep(-0.1, 0.36, py), 0.5)
      lay(smoothstep(0.1, 0.05, abs(rim - 1)), 0.5, 0.45, 0.32, 0.5)
    }
    boat(0.062, 0.088, 0.04, 0.97, 0.243)
    boat(0.178, 0.052, 0.046, 0.966, -0.259)
    boat(0.262, 0.024, 0.036, 0.99, 0.141)
  }
  return vec4(r, g, b, kind)
})

// What the picture moves or colors. x: 1 where a palm is. y: how much of the moonlight that
// spot of the palm catches. z: the dragon's lights, its mirror image in the river included.
const props = buffer({ scale: 1, once: true, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  let cover = 0
  let tone = 0
  let lamps = 0
  if (xl < 0.42) {
    // One coconut palm: where its crown is, how far its foot is back from under it, how tall
    // it is, how long its fronds are, and a number of its own.
    const palm = (topX: number, topY: number, lean: number, tall: number, long: number, seed: number) => {
      const t = clamp((v - topY + tall) / tall, 0, 1)
      const mid = topX - lean * (1 - t * t)
      const thick = 0.0095 - 0.004 * t + 0.007 * exp(-t * 22)
      const trunk = smoothstep(thick + e, thick - e, abs(xl - mid)) * smoothstep(topY - tall - 0.012, topY - tall - 0.004, v) * (v < topY ? 1 : 0)
      const rings = 0.5 + 0.5 * sin((v - topY) * 430 + (xl - mid) * 120)
      tone = mix(tone, 0.22 + 0.2 * rings + 0.4 * smoothstep(-thick, thick, xl - mid), trunk)
      cover = max(cover, trunk)
      for (let k = 0; k < 9; k++) {
        const frond = FRONDS.at(k)
        const reach = long * frond.z
        const s = (xl - topX) / (reach * frond.x)
        const under = topY + reach * (s * frond.y - frond.w * s * s) - v
        const leaf = reach * 1.5 * clamp(s, 0, 1) * (1 - clamp(s, 0, 1)) + 0.003
        const comb = fract(s * 21 + under * 55 + seed) < 0.66 ? 1 : 0
        const rib = smoothstep(0.0024 + e, 0.0024 - e, abs(under))
        const blade = smoothstep(-e, e, under) * smoothstep(leaf + e, leaf - 3 * e, under) * comb
        const on = (s > 0 && s < 1 ? 1 : 0) * max(rib, blade)
        tone = mix(tone, max(0.8 * rib, 0.5 - 0.42 * clamp(under / leaf, 0, 1)), on)
        cover = max(cover, on)
      }
      const nuts = max(disc(xl, v, topX - 0.007, topY - 0.011, 0.0062, e), max(disc(xl, v, topX + 0.006, topY - 0.013, 0.006, e), disc(xl, v, topX, topY - 0.004, 0.009, e)))
      tone = mix(tone, 0.16, nuts)
      cover = max(cover, nuts)
    }
    palm(PALM1_X, PALM1_Y, 0.06, 0.64, 0.13, 0.17)
    palm(PALM3_X, PALM3_Y, 0.114, 0.39, 0.11, 0.79)
    palm(PALM2_X, PALM2_Y, 0.123, 0.505, 0.125, 0.42)
    // A string of small lamps hung from palm to palm: a wire that sags, and a lamp every so far.
    const string = (ax: number, ay: number, bx: number, by: number, sag: number, count: number) => {
      const q = clamp((xl - ax) / (bx - ax), 0, 1)
      const at = mix(ay, by, q) - sag * 4 * q * (1 - q)
      const isOn = xl > ax && xl < bx ? 1 : 0
      const wire = isOn * smoothstep(0.0011 + e, 0.0011 - e, abs(v - at))
      tone = mix(tone, 0.1, wire)
      cover = max(cover, wire)
      const dx = (fract(q * count) - 0.5) * (bx - ax) / count
      lamps = max(lamps, isOn * disc(dx, v, 0, at - 0.0055, 0.0034, e))
    }
    string(TIE1_X, TIE1_Y, TIE2_X, TIE2_Y, 0.014, 4)
    string(TIE2_X, TIE2_Y, TIE3_X, TIE3_Y, 0.024, 7)
  }
  if (xr < 0.84 && xl > 0.36 && v > 0.14 && v < 0.56) {
    const isWet = v < BRIDGE_Y ? 1 : 0
    const y = v < BRIDGE_Y ? BRIDGE_Y + (BRIDGE_Y - v) * 1.07 : v
    const s = xr - HEAD_X
    // Rows of small lamps along the body, brighter on the head, and none behind the deck.
    const dots = 0.5 + 0.5 * smoothstep(0.3, 0.7, fract(s * 160)) * smoothstep(1, 0.7, fract(s * 160))
    const deck = box(xr, y, -0.2, 2, DECK - 0.0095, DECK + 0.0005, e)
    lamps = (xr < min(HEAD_X + LONG + 0.12, 0.835 * wide - 0.4) - 0.006 ? 1 : 0) * dragon(xr, y, e) * mix(dots, 1, smoothstep(0.012, -0.004, s)) * (1 - deck) * mix(1, 0.72 * exp(-(BRIDGE_Y - v) * 6.5), isWet)
  }
  return vec4(cover, tone, lamps, 1)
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

// What the dragon and the palms remember. First texel: when the dragon last began to breathe
// fire (x), when the last press was (y), and 1 once the count has begun (w). Second texel: how
// hard the pointer is pushing each palm's crown aside (x, y, z), each settling back by itself.
const breath: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const wide = size.x / size.y
  const was = breath.at(vec2(0, 0))
  const push = breath.at(vec2(1, 0))
  const isNew = first || was.w < 0.5
  let pressed = 0
  let push1 = 0
  let push2 = 0
  let push3 = 0
  for (const finger of pointers) {
    pressed = finger.down > 0.5 && finger.age < 0.1 ? 1 : pressed
    // A pointer near a crown pushes it away, harder the faster it is moving.
    const here = clamp(finger.age / 0.2, 0, 1) * (finger.gone > 0 ? 0 : 1)
    const fx = (finger.at.x / size.x - 0.165) * wide
    const fy = finger.at.y / size.y
    const speed = clamp(abs(finger.at.x - (finger.age > 0 ? finger.was.x : finger.at.x)) / size.y / max(dt, 0.001), 0, 1.5)
    const shove = here * (0.35 + speed)
    push1 = push1 + shove * (fx < PALM1_X ? 1 : -1) * exp(-((fx - PALM1_X) * (fx - PALM1_X) + (fy - PALM1_Y + 0.03) * (fy - PALM1_Y + 0.03)) / 0.012)
    push2 = push2 + shove * (fx < PALM2_X ? 1 : -1) * exp(-((fx - PALM2_X) * (fx - PALM2_X) + (fy - PALM2_Y + 0.03) * (fy - PALM2_Y + 0.03)) / 0.012)
    push3 = push3 + shove * (fx < PALM3_X ? 1 : -1) * exp(-((fx - PALM3_X) * (fx - PALM3_X) + (fy - PALM3_Y + 0.03) * (fy - PALM3_Y + 0.03)) / 0.012)
  }
  // Without a press: once every STORY seconds, unless there was a press a little while ago.
  const beat = mod(time, STORY)
  const isCue = beat >= CUE && beat - dt < CUE && time - was.y > 20
  const isOver = time - was.x > FIRE + SPRAY
  const isBegun = !isNew && isOver && (pressed > 0.5 || isCue)
  const ease = exp(-dt * 2.2)
  const isFirst = p.cell.x < 0.5
  return vec4(
    isFirst ? (isBegun ? time : isNew ? -99 : was.x) : isNew ? 0 : clamp(push.x * ease + push1 * dt * 6, -1, 1),
    isFirst ? (isNew ? -99 : pressed > 0.5 ? time : was.y) : isNew ? 0 : clamp(push.y * ease + push2 * dt * 6, -1, 1),
    isFirst ? 0 : isNew ? 0 : clamp(push.z * ease + push3 * dt * 6, -1, 1),
    1,
  )
})

const night = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide

  // The dragon's breath: how much fire, and how much water after it.
  const since = time - breath.at(vec2(0, 0)).x
  const fire = smoothstep(0, 0.4, since) * smoothstep(FIRE, FIRE - 0.7, since)
  const spray = smoothstep(FIRE - 0.3, FIRE + 0.5, since) * smoothstep(FIRE + SPRAY, FIRE + SPRAY - 1, since)

  const here = shore.sample(vec2(u, v))
  const sea = clamp(-here.w, 0, 1)
  const own = clamp(here.w * 2 - 1, 0, 1)
  let r = here.x
  let g = here.y
  let b = here.z
  const shine = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  // Lamps and lit windows waver a little.
  const waver = 0.88 + 0.12 * sin(time * 1.9 + xa * 41 + sin(time * 0.7 + xa * 11) * 2)
  const lamplit = mix(1, waver, own)
  r = r * lamplit
  g = g * lamplit
  b = b * lamplit

  let trail = 0
  let bentU = u
  let bentV = v
  if (v < HORIZON + 0.004) {
    trail = wake.sample(vec2(u, v)).x
    // The water breaks what it mirrors into ripples that widen toward the viewer.
    const depth = max(HORIZON - v, 0)
    const ripple = (sin(v * 330 + time * 1.4 + xa * 5) * 0.001 + sin(v * 124 - time * 1 + xa * 11) * 0.0017) * (1 + depth * 15)
    const swell = 0.0012 * sin(v * 60 - time * 0.7 + xa * 3) * (1 + depth * 6)
    bentU = u + ripple / wide
    bentV = v + swell
    const bent = shore.sample(vec2(bentU, bentV))
    const isSea = sea * clamp(-bent.w, 0, 1)
    r = mix(r, bent.x, isSea)
    g = mix(g, bent.y, isSea)
    b = mix(b, bent.z, isSea)
    const roll = sin((v * 210) / (1 + depth * 4.5) + sin(xa * 9 + time * 0.3) * 1.3 - time * 0.7) * sin((v * 83) / (1 + depth * 2.5) + xa * 4.7 + time * 0.45 + sin(xa * 2.3 + 1) * 2)
    const ruffle = 1 + 0.1 * sea * roll
    r = r * ruffle
    g = g * ruffle
    b = b * ruffle
    // The moon's path on the sea: a band of glints that widens toward the beach.
    const path = exp(-((xl - MOON_X) * (xl - MOON_X)) / (0.0014 + depth * depth * 0.4))
    const dash = sin((v * 1150) / (1 + depth * 8) + sin(xa * 23 + time * 0.7) * 1.4 + time * 1.3) * sin((xa * 105) / (1 + depth * 2.5) + sin(v * 170 + time * 0.9) * 2.4)
    shine(sea * path * (0.62 * smoothstep(0.5, 0.97, dash) + 0.07), 0.84, 0.88, 0.9)
    // The pointer's wake: a few bright rings of ripple where it has been.
    const rings = smoothstep(0.1, 0.9, sin((v * 560) / (1 + depth * 5) + sin(xa * 50 + time) * 1.5 - time * 5)) * trail
    shine(0.55 * sea * rings + 0.14 * sea * trail, 0.6, 0.82, 0.92)
    // The fire's light on the river under the dragon's head.
    if (xr < 0.5) {
      const glare = fire * exp(-((xr - 0.06) * (xr - 0.06)) / 0.014) * exp(-max(BRIDGE_Y - v, 0) * 4.5) * (0.22 + 0.78 * smoothstep(0.1, 0.95, dash))
      shine(0.6 * sea * glare, 1, 0.5, 0.14)
    }
  }

  // The palms sway in the sea breeze, and a pointer pushes the nearest crown aside. The
  // dragon's lights are read where they stand, or where the river's ripples have moved them.
  const isLeft = xl < 0.4 ? 1 : 0
  const push = breath.at(vec2(1, 0))
  const pushed =
    push.x * exp(-((xl - PALM1_X) * (xl - PALM1_X)) / 0.011) * smoothstep(PALM1_Y - 0.6, PALM1_Y, v) +
    push.y * exp(-((xl - PALM2_X) * (xl - PALM2_X)) / 0.011) * smoothstep(PALM2_Y - 0.52, PALM2_Y, v) * smoothstep(PALM1_Y - 0.02, PALM2_Y + 0.06, v) +
    push.z * exp(-((xl - PALM3_X) * (xl - PALM3_X)) / 0.011) * smoothstep(PALM3_Y - 0.42, PALM3_Y, v) * smoothstep(PALM2_Y - 0.02, PALM3_Y + 0.07, v)
  const sway = (0.0042 * sin(time * 0.8 + xa * 2.6) + 0.0014 * sin(time * 2.3 + xa * 9)) * smoothstep(0.3, 0.85, v) + 0.022 * pushed
  const prop = props.sample(vec2(isLeft > 0.5 ? u + sway / wide : bentU, isLeft > 0.5 ? v : bentV))
  const palm = prop.x * isLeft
  r = mix(r, 0.018 + 0.2 * prop.y, palm)
  g = mix(g, 0.03 + 0.24 * prop.y, palm)
  b = mix(b, 0.04 + 0.2 * prop.y, palm)

  // The dragon's lights: gold, then green, then blue, each held a while, and gold with fire in it.
  const round = fract((time - 8) / 66) * 3
  const turn = floor(round)
  const change = smoothstep(0.75, 1, round - turn)
  const hot = max(fire, 0.6 * spray)
  const glowR = mix(turn < 0.5 ? mix(1, 0.3, change) : turn < 1.5 ? mix(0.3, 0.32, change) : mix(0.32, 1, change), 1, hot)
  const glowG = mix(turn < 0.5 ? mix(0.74, 0.95, change) : turn < 1.5 ? mix(0.95, 0.58, change) : mix(0.58, 0.74, change), 0.62, hot)
  const glowB = mix(turn < 0.5 ? mix(0.22, 0.5, change) : turn < 1.5 ? mix(0.5, 1, change) : mix(1, 0.22, change), 0.16, hot)
  const lamps = prop.z * (1 - isLeft) * (0.86 + 0.14 * sin(time * 2.6 + xr * 90))
  shine(lamps, glowR, glowG, glowB)
  // The lamps on the string between the palms, and the light they throw round them.
  if (xl < 0.4) {
    const bulbs = prop.z * isLeft * (0.82 + 0.18 * sin(time * 1.7 + xl * 160))
    shine(bulbs, 1, 0.8, 0.46)
    const sagA = clamp((xl - TIE1_X) / (TIE2_X - TIE1_X), 0, 1)
    const sagB = clamp((xl - TIE2_X) / (TIE3_X - TIE2_X), 0, 1)
    const lineY = xl < TIE2_X ? mix(TIE1_Y, TIE2_Y, sagA) - 0.056 * sagA * (1 - sagA) : mix(TIE2_Y, TIE3_Y, sagB) - 0.096 * sagB * (1 - sagB)
    const near = xl > TIE1_X && xl < TIE3_X ? 1 : 0
    shine(0.13 * near * exp(-((v - lineY + 0.006) * (v - lineY + 0.006)) / 0.0011), 1, 0.66, 0.3)
  }

  // Stars, coming and going slowly, where the sky is clear of everything else.
  if (v > 0.5) {
    const sx = floor(xa * 38)
    const sy = floor(v * 38)
    const px = (fract(xa * 38) - 0.2 - 0.6 * hash(sx, sy)) / 38
    const py = (fract(v * 38) - 0.2 - 0.6 * hash(sy, sx + 7)) / 38
    const isStar = hash(sx + 3, sy + 11) > 0.9 ? 1 : 0
    const twinkle = 0.65 + 0.35 * sin(time * (0.5 + hash(sx, sy + 5)) + sx * 1.7)
    const clear = (1 - smoothstep(0.03, 0.15, here.w)) * (1 - sea) * (1 - palm)
    shine(isStar * clear * smoothstep(0.5, 0.75, v) * twinkle * exp(-(px * px + py * py) / 0.0000022), 0.95, 0.96, 1)
  }

  // The surf on My Khe Beach: lines of foam that roll in along the shore, and a thin sheet of
  // water that runs up the sand and slides back.
  if (xl < 0.52 && v < 0.34) {
    const from = v - shoreAt(xl)
    const run = 0.014 * (0.5 + 0.5 * sin(time * 0.5 + sin(xl * 5) * 0.7))
    const sheet = smoothstep(-run - 0.0015, -run + 0.0015, from) * smoothstep(0.003, 0, from) * (1 - palm)
    r = mix(r, r * 0.5 + 0.035, 0.7 * sheet)
    g = mix(g, g * 0.55 + 0.06, 0.7 * sheet)
    b = mix(b, b * 0.6 + 0.085, 0.7 * sheet)
    const lace = 0.6 + 0.4 * sin(xl * 300 + time * 2) * sin(xl * 130 - time)
    let foam = smoothstep(0.0048, 0.0006, abs(from + run)) * (0.5 + 0.5 * lace)
    for (let k = 0; k < 3; k++) {
      const coming = fract(time * 0.07 + k / 3)
      const at = 0.125 * (1 - coming) * (1 - coming) + 0.004 * sin(xl * 40 + k * 2.1)
      const crest = smoothstep(0.0025 + 0.009 * coming, 0, abs(from - at)) * (0.3 + 0.7 * coming) * smoothstep(1, 0.92, coming)
      foam = max(foam, crest * (0.55 + 0.45 * sin(xl * 220 + k * 5 + time * 1.5) * sin(xl * 90 - time * 0.8 + from * 300)))
    }
    shine(0.78 * foam * (from > -run - 0.005 ? 1 : 0) * (1 - palm), 0.82, 0.9, 0.95)
  }

  // The dragon's fire: a plume from its open mouth that climbs as it goes, and after it a fan
  // of water that falls away toward the river.
  if (xr < 0.4 && v > 0.34 && v < 0.82) {
    const dx = HEAD_X - 0.03 - xr
    const dy = v - HEAD_Y + 0.004
    const along = dx * 0.788 + dy * 0.616
    const across = dy * 0.788 - dx * 0.616
    if (fire > 0.001) {
      const long = 0.125 * smoothstep(0, 0.6, since) * (0.94 + 0.06 * sin(time * 9))
      const t = along / long
      const tc = clamp(t, 0, 1)
      const width = 0.004 + 0.046 * sqrt(tc) * (1 - 0.62 * tc)
      const lick = sin(along * 95 - time * 15 + sin(across * 140 + time * 4) * 1.3)
      const curl = sin(along * 230 - time * 17 + across * 310)
      const off = (across - 1.2 * along * along) / width + (0.24 * lick + 0.12 * curl) * tc
      const shape = (t > 0 ? 1 : 0) * smoothstep(1, 0, abs(off)) * smoothstep(1.08, 0.55, t) * mix(1, 0.55 + 0.45 * lick, smoothstep(0.45, 1, t))
      const heat = fire * shape
      const flame = clamp(heat * 2.4, 0, 1)
      r = mix(r, 1, flame)
      g = mix(g, 0.18 + 0.8 * smoothstep(0.12, 0.85, heat), flame)
      b = mix(b, 0.02 + 0.6 * smoothstep(0.55, 1, heat), flame)
      shine(0.36 * fire * exp(-((dx - 0.045) * (dx - 0.045) + (dy - 0.04) * (dy - 0.04)) / 0.007) * (0.9 + 0.1 * sin(time * 11)), 1, 0.45, 0.1)
    }
    if (spray > 0.001 && dx > 0) {
      // Each drop leaves the mouth on a slope of its own and falls as it goes, so the fan arcs
      // out over the river and comes down.
      const slope = (dy + 6 * dx * dx) / dx
      const fan = smoothstep(-0.16, -0.04, slope) * smoothstep(0.82, 0.62, slope)
      const streaks = 0.55 + 0.45 * sin(slope * 38 + sin(dx * 60) * 1.5) * sin(dx * 220 - time * 17 + slope * 9)
      const mist = spray * fan * smoothstep(0.118, 0.06, dx) * smoothstep(0, 0.012, dx) * streaks
      shine(0.78 * mist, 0.72 + 0.2 * glowR, 0.86, 0.94)
    }
  }

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.74 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.28 * (ex * ex + ey * ey))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp((b + 0.02 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [shore, props, wake, breath, night] })

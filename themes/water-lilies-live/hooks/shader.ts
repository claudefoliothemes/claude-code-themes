// Water Lilies Live. A light theme: a pond in daylight, painted in the manner of the Impressionist
// water-lily pictures. Everything is short dabs of thick paint laid side by side: upright ones for
// the water, which mirrors willows and sky, flat ones for the round lily pads, and slanted ones for
// the trees on the far bank. A green footbridge arches over the water, willow fronds hang in at the
// left over reeds and violet irises, and pink and white blossoms sit on the pads. The light on the
// water drifts, the reflections waver, and the pads bob a hair. A pointer stirs the water, bending
// the reflections round it and raking light over the paint, and a press sends a ring across the pond.
// Behind the chat the picture fades toward pale, so dark text reads on it.
// The painting is laid once, each dab with its color and its thickness; the picture lights it.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x: number, y: number) => {
  const i = floor(x)
  const j = floor(y)
  const u = x - i
  const v = y - j
  const s = u * u * (3 - 2 * u)
  const t = v * v * (3 - 2 * v)
  return mix(mix(hash(i, j), hash(i + 1, j), s), mix(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// What the picture fades toward behind the chat: a cool green-white.
const PALE_R = 0.95
const PALE_G = 0.966
const PALE_B = 0.956
// Where the far bank meets the water.
const bank = (x: number) => 0.585 + 0.016 * sin(x * 3.1 + 1) + 0.008 * sin(x * 8.3)
// The footbridge: the middle of its arch, half its span, the height of its feet, and its rise.
const SPAN_AT = 0.2
const SPAN_HALF = 0.72
const SPAN_FOOT = 0.565
const SPAN_RISE = 0.15
const arch = (x: number) => SPAN_FOOT + SPAN_RISE * (1 - ((x - SPAN_AT) / SPAN_HALF) * ((x - SPAN_AT) / SPAN_HALF))
// The water mirrors the bridge about this height.
const MIRROR = 0.548

// xyz: color. w: how thick the paint stands.
const canvas = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y

  // One field of dabs laid in rows: which dab this spot is in (a number of its own), how much of
  // the spot it covers, where across the dab the spot is, and the dab's own middle, along and across.
  let pick = 0
  let body = 0
  let lift = 0
  let midAlong = 0
  let midAcross = 0
  const dabs = (X: number, Y: number, rows: number, per: number) => {
    const row = floor(Y * rows)
    const across = fract(Y * rows)
    const shift = hash(row, 11) * 9
    const along = X * per + shift
    const dab = floor(along)
    const run = fract(along)
    const long = 0.6 + 0.38 * hash(dab, row + 31)
    pick = hash(dab + 3, row + 7)
    body = smoothstep(0, 0.1, run) * smoothstep(long, long - 0.14, run) * smoothstep(0, 0.2, across) * smoothstep(1, 0.76, across)
    lift = across - 0.5
    midAlong = (dab + long * 0.5 - shift) / per
    midAcross = (row + 0.5) / rows
  }
  // A dab stands highest along its middle.
  const ridge = () => body * (0.55 + 0.45 * (1 - 4 * lift * lift))

  let r = 0.5
  let g = 0.62
  let b = 0.64
  let high = 0
  const lay = (a: number, cr: number, cg: number, cb: number, h: number) => {
    r = mix(r, cr, a)
    g = mix(g, cg, a)
    b = mix(b, cb, a)
    high = mix(high, h, a)
  }
  // Rows of dabs are never ruled straight: the whole field bends a little from place to place.
  const bendA = noise(x * 3.1 + 1, y * 3.7 + 2) - 0.5
  const bendB = noise(x * 2.3 + 9, y * 2.9 + 5) - 0.5

  // The color of the water at a spot: blues and lilacs where it mirrors the sky, greens where
  // trees and willows stand over it, and the bridge's dark mirror. `chance` is the dab's own
  // number, so neighbors differ.
  let cr = 0
  let cg = 0
  let cb = 0
  const water = (wx: number, wy: number, chance: number) => {
    const streak = noise(wx * 6 + 2, wy * 1.3 + 4)
    const leftShade = smoothstep(-0.26, -0.66, wx)
    const rightShade = smoothstep(0.3, 0.62, wx)
    const green = streak * 1.2 - 0.42 + leftShade * 0.8 + rightShade * 0.55 + 0.45 * smoothstep(0.4, 0.57, wy)
    const tone = fract(chance * 7.31)
    const isGreen = green + (chance - 0.5) * 0.7 > 0.5 ? 1 : 0
    cr = isGreen > 0.5 ? (tone < 0.3 ? 0.11 : tone < 0.65 ? 0.22 : tone < 0.88 ? 0.38 : 0.62) : tone < 0.3 ? 0.5 : tone < 0.62 ? 0.63 : tone < 0.9 ? 0.77 : 0.76
    cg = isGreen > 0.5 ? (tone < 0.3 ? 0.3 : tone < 0.65 ? 0.47 : tone < 0.88 ? 0.61 : 0.74) : tone < 0.3 ? 0.6 : tone < 0.62 ? 0.74 : tone < 0.9 ? 0.85 : 0.66
    cb = isGreen > 0.5 ? (tone < 0.3 ? 0.27 : tone < 0.65 ? 0.36 : tone < 0.88 ? 0.39 : 0.4) : tone < 0.3 ? 0.86 : tone < 0.62 ? 0.92 : tone < 0.9 ? 0.96 : 0.9
    const over = 2 * MIRROR - wy - arch(wx + 0.006 * sin(wy * 70))
    const inSpan = abs(wx - SPAN_AT) < SPAN_HALF ? 1 : 0
    const mirrored = inSpan * max(over > -0.014 && over < 0.032 ? 0.78 : 0, abs(over - 0.085) < 0.012 ? 0.55 : 0)
    cr = mix(cr, 0.13 + 0.08 * tone, mirrored)
    cg = mix(cg, 0.33 + 0.1 * tone, mirrored)
    cb = mix(cb, 0.36, mirrored)
  }
  // The color of the far bank at a spot: trees in sun and shade, darker toward the water, lilac
  // in the shadows, and a little sky showing through near the top.
  const trees = (fx: number, fy: number, chance: number) => {
    const mass = noise(fx * 3.2 + 7, fy * 4.1 + 2)
    const tone = mass * 0.6 + chance * 0.4 - 0.22 * smoothstep(0.72, 0.6, fy)
    const isGap = mass > 0.77 && fy > 0.84 ? 0.85 : 0
    const lilac = fract(chance * 5.7) > 0.9 && mass < 0.5 ? 0.85 : 0
    cr = mix(mix(tone < 0.27 ? 0.1 : tone < 0.45 ? 0.18 : tone < 0.68 ? 0.3 : 0.6, 0.52, lilac), 0.7, isGap)
    cg = mix(mix(tone < 0.27 ? 0.28 : tone < 0.45 ? 0.44 : tone < 0.68 ? 0.56 : 0.76, 0.46, lilac), 0.81, isGap)
    cb = mix(mix(tone < 0.27 ? 0.22 : tone < 0.45 ? 0.42 : tone < 0.68 ? 0.3 : 0.34, 0.74, lilac), 0.95, isGap)
  }

  if (y < bank(x)) {
    // The water: broad upright dabs first, then narrower ones laid over them.
    r = 0.42
    g = 0.58
    b = 0.62
    dabs(y + 0.05 * bendA, x + 0.035 * bendB + 0.01 * sin(y * 8), 40, 8.5)
    water(midAcross - 0.035 * bendB - 0.01 * sin(midAlong * 8), midAlong - 0.05 * bendA, pick)
    lay(min(body * 1.6, 1), cr, cg, cb, 0.2 + 0.4 * ridge())
    dabs(y + 0.37 + 0.05 * bendA, x + 0.013 + 0.035 * bendB - 0.008 * sin(y * 11), 72, 15)
    water(midAcross - 0.013 - 0.035 * bendB, midAlong - 0.37 - 0.05 * bendA, pick)
    lay(body * (pick > 0.42 ? 1 : 0), cr * 1.06 + 0.02, cg * 1.05 + 0.02, cb * 1.03 + 0.02, 0.45 + 0.45 * ridge())
  } else {
    // The far bank: broad slanted dabs, then smaller ones over them at another slant.
    r = 0.2
    g = 0.4
    b = 0.32
    dabs(x * 0.54 + y * 0.84 + 0.05 * bendA, y * 0.54 - x * 0.84 + 0.04 * bendB, 38, 9)
    trees((midAlong - 0.05 * bendA) * 0.54 - (midAcross - 0.04 * bendB) * 0.84, (midAlong - 0.05 * bendA) * 0.84 + (midAcross - 0.04 * bendB) * 0.54, pick)
    lay(min(body * 1.6, 1), cr, cg, cb, 0.22 + 0.4 * ridge())
    dabs(x * 0.26 + y * 0.966 + 0.3 + 0.05 * bendB, y * 0.26 - x * 0.966 + 0.04 * bendA, 68, 16)
    trees((midAlong - 0.3 - 0.05 * bendB) * 0.26 - (midAcross - 0.04 * bendA) * 0.966, (midAlong - 0.3 - 0.05 * bendB) * 0.966 + (midAcross - 0.04 * bendA) * 0.26, pick)
    lay(body * (pick > 0.45 ? 1 : 0), cr * 1.1 + 0.03, cg * 1.08 + 0.03, cb * 1.04 + 0.02, 0.48 + 0.45 * ridge())
  }
  // The edge of the bank: a dark, uneven line of paint along the water.
  lay(0.75 * smoothstep(0.012, 0.003, abs(y - bank(x) - 0.004 * bendA)), 0.14, 0.27, 0.3, 0.7)

  // The footbridge, in dabs that follow its arch: a deck with lilac shade under it, posts, a
  // middle rail, and a top rail that catches the light.
  const o = y - arch(x)
  if (x > SPAN_AT - SPAN_HALF - 0.02 && o > -0.02 && o < 0.108) {
    dabs(x + 0.2, o, 80, 9)
    const isUnder = o > -0.014 && o < 0 ? 1 : 0
    const isDeck = o > 0 && o < 0.027 ? 1 : 0
    const isMid = o > 0.047 && o < 0.057 ? 1 : 0
    const isTop = o > 0.082 && o < 0.1 ? 1 : 0
    const isBright = max(o > 0.092 ? 1 : 0, o > 0.019 && o < 0.027 ? 1 : 0)
    const plank = max(max(isUnder, isDeck), max(isMid, isTop))
    const shade = 0.82 + 0.3 * pick * body
    lay(plank, mix(mix(0.13, 0.4, isUnder), 0.66, isBright) * shade, mix(mix(0.42, 0.36, isUnder), 0.86, isBright) * shade, mix(mix(0.38, 0.62, isUnder), 0.74, isBright) * shade, 1.05 + 0.45 * ridge())
    // Posts: upright strokes between the deck and the top rail, lighter on the sunny side.
    const post = (fract(x / 0.072) - 0.5) * 0.072
    const isPost = o > 0.027 && o < 0.082 ? smoothstep(0.0075, 0.005, abs(post)) : 0
    lay(isPost, post < -0.001 ? 0.5 : 0.15, post < -0.001 ? 0.74 : 0.43, post < -0.001 ? 0.62 : 0.4, 1.3)
  }

  // The lily pads, small far off and large close by: round leaves seen flat, each a few level
  // dabs, with a notch, a lilac shadow on the water under it, and on some a blossom.
  for (const k of range(3)) {
    const cw = k === 0 ? 0.075 : k === 1 ? 0.115 : 0.17
    const ch = cw * 0.46
    const lo = k === 0 ? 0.33 : k === 1 ? 0.17 : -0.05
    const hi = k === 0 ? 0.55 : k === 1 ? 0.4 : 0.25
    if (y > lo - 0.03 && y < hi + 0.03) {
      const row = floor(y / ch)
      const stagger = fract(row * 0.5)
      const col = floor(x / cw + stagger)
      const x0 = (col + 0.5 - stagger) * cw
      const y0 = (row + 0.5) * ch
      const own = hash(col + 17 * k + 3, row + 5)
      const drift = noise(x0 * 2.3 + k * 5.1, y0 * 6 + 1.7)
      const sides = clamp(smoothstep(-0.3, -0.5, x0) + smoothstep(0.28, 0.45, x0), 0, 1)
      const chance = 0.16 + 0.5 * sides + 0.55 * smoothstep(0.22, 0.05, y0) + 0.5 * (drift - 0.5)
      if (own < chance && y0 > lo && y0 < hi) {
        const cx = x0 + (hash(col + 9, row + 2) - 0.5) * 0.3 * cw
        const cy = y0 + (hash(col + 4, row + 8) - 0.5) * 0.3 * ch
        const rx = cw * (0.3 + 0.1 * hash(col + 1, row + 12))
        const ry = rx * 0.4
        const dx = (x - cx) / rx
        const dy = (y - cy) / ry
        const e = sqrt(dx * dx + dy * dy)
        const turn = atan(dy, dx) - hash(col + 6, row + 3) * 6.283
        const notch = abs(sin(turn * 0.5)) < 0.13 && e > 0.22 ? 1 : 0
        const leaf = smoothstep(1, 0.9, e) * (1 - notch)
        const under = sqrt(dx * dx + (dy + 0.6) * (dy + 0.6))
        lay(0.5 * smoothstep(1.06, 0.88, under) * (1 - leaf), 0.3, 0.36, 0.55, high)
        dabs(x + 3.1 * k + own, y + 0.3 * ry * own, 1.75 / ry, 0.8 / rx)
        const sun = clamp(0.5 + 0.34 * dy - 0.2 * dx + 0.45 * (pick - 0.5), 0, 1)
        const rim = e > 0.74 && dy > 0.1 ? 0.75 : 0
        lay(leaf, e > 0.78 && dy < -0.15 ? 0.08 : 0.2, e > 0.78 && dy < -0.15 ? 0.26 : 0.46, e > 0.78 && dy < -0.15 ? 0.27 : 0.3, 1.2 + 0.15 * k)
        lay(leaf * min(body * 1.5, 1), mix(mix(0.17, 0.46, sun), 0.74, rim), mix(mix(0.42, 0.7, sun), 0.86, rim), mix(mix(0.3, 0.3, sun), 0.46, rim), 1.35 + 0.15 * k + 0.35 * ridge())

        // The blossom: a cup of petals, pink toward the left bank and white toward the right,
        // with lilac in its shade and a yellow heart.
        const wants = hash(col + 21, row + 33)
        if (wants > (k === 2 ? 0.3 : 0.5)) {
          const big = rx * (0.5 + 0.12 * wants)
          const fx = (x - cx - 0.12 * rx) / big
          const fy = (y - cy - 0.55 * ry) / (big * 0.8)
          const fe = sqrt(fx * fx + fy * fy)
          const round = atan(fy, fx)
          const petal = floor(round / 0.5236 + 0.5)
          const reach = 0.72 + 0.28 * abs(cos(round * 3))
          const cup = smoothstep(reach, reach - 0.16, fe) * (fy > -0.4 ? 1 : 0)
          const isPink = (x0 < -0.05 ? wants < 0.9 : wants > 0.93) ? 1 : 0
          const shade = clamp(0.25 + 0.5 * fy + 0.55 * hash(petal + 7, col + row * 3), 0, 1)
          const heart = fe < 0.27 ? 1 : 0
          lay(cup, mix(mix(mix(0.8, 1, shade), mix(0.92, 1, shade), isPink), 0.98, heart), mix(mix(mix(0.78, 1, shade), mix(0.36, 0.8, shade), isPink), 0.8, heart), mix(mix(mix(0.94, 0.95, shade), mix(0.58, 0.86, shade), isPink), 0.26, heart), 2 + 0.5 * (1 - fe) + 0.2 * shade)
        }
      }
    }
  }

  // Willow fronds hanging in from the top at the left: strands of narrow leaves, each strand a
  // little wavy, longer toward the bank.
  if (x < -0.3 && y > 0.3) {
    const strand = floor((x + 1) / 0.0165)
    const own = hash(strand, 41)
    const reach = 0.36 + 0.3 * own + 0.36 * smoothstep(-0.78, -0.33, (strand + 0.5) * 0.0165 - 1)
    if (y > reach && own > 0.1) {
      const along = y * 30 + own * 9
      const leafN = floor(along)
      const run = fract(along)
      const side = fract(leafN * 0.5) > 0.25 ? 1 : -1
      const mid = (strand + 0.5) * 0.0165 - 1 + 0.006 * sin(y * 13 + strand * 1.7) + 0.0035 * sin(y * 31 + strand) + side * 0.0028
      const girth = run < 0.82 ? 0.0058 * sin((run / 0.82) * 3.1416) * smoothstep(reach, reach + 0.05, y) : 0
      const leafPick = hash(leafN, strand + 3)
      const deep = own < 0.42 ? 0.78 : 1
      lay(0.8 * smoothstep(0.0016, 0.0006, abs(x - mid + side * 0.0028)), 0.3, 0.4, 0.16, 2.2)
      lay(smoothstep(girth, girth * 0.45, abs(x - mid)) * (girth > 0.0006 ? 1 : 0), mix(0.38, 0.76, leafPick) * deep, mix(0.54, 0.84, leafPick) * deep, mix(0.2, 0.42, leafPick) * deep, 2.3 + 0.35 * leafPick)
    }
  }

  // Reeds at the left bank: upright blades that lean together, and violet irises on a few.
  if (x < -0.45 && y < 0.5) {
    const lean = 0.7 * sin(x * 9 + 1)
    const bx = x - lean * y * y
    const blade = floor((bx + 1) / 0.019)
    const own = hash(blade, 77)
    const tall = (0.1 + 0.24 * own) * (0.7 + 0.5 * smoothstep(-0.5, -0.9, x))
    const mid = (blade + 0.5) * 0.019 - 1
    const girth = 0.0072 * (1 - y / tall) + 0.0012
    const isBlade = y < tall && own > 0.42 ? smoothstep(girth, girth * 0.55, abs(bx - mid)) : 0
    const tone = own * 0.55 + 0.45 * hash(blade, 5) + (bx < mid ? 0.15 : 0)
    lay(isBlade, mix(0.13, 0.56, tone), mix(0.36, 0.72, tone), mix(0.3, 0.3, tone), 2.6)
    // One iris to every third blade or so, at the blade's tip.
    const clump = floor((bx + 1) / 0.057)
    const flag = hash(clump, 91)
    if (flag > 0.55) {
      const stemOwn = hash(clump * 3 + 1, 77)
      const tip = (0.1 + 0.24 * stemOwn) * (0.7 + 0.5 * smoothstep(-0.5, -0.9, x))
      const ix = (bx - (clump * 3 + 1.5) * 0.019 + 1) / 0.02
      const iy = (y - tip - 0.012) / 0.025
      const ie = sqrt(ix * ix + iy * iy)
      const iround = atan(iy, ix)
      const ireach = 0.62 + 0.38 * abs(cos(iround * 1.5 + 0.5))
      const bloom = smoothstep(ireach, ireach - 0.2, ie)
      const ishade = clamp(0.4 + 0.45 * iy + 0.3 * (flag - 0.55), 0, 1)
      const beard = ie < 0.24 ? 1 : 0
      lay(bloom, mix(mix(0.42, 0.74, ishade), 0.97, beard), mix(mix(0.28, 0.6, ishade), 0.82, beard), mix(mix(0.74, 0.95, ishade), 0.3, beard), 3 + 0.4 * (1 - ie))
    }
  }
  return vec4(r, g, b, high)
})

// What a pointer does to the pond: x and y the way it turns the water round itself, z how near it
// is, w the ring of a press.
const stir = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let sx = 0
  let sy = 0
  let power = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.022)
    sx = sx - (dy / (far + 0.04)) * near
    sy = sy + (dx / (far + 0.04)) * near
    power = power + near
    const off = far - finger.age * 0.45
    ring = max(ring, finger.down * exp(-finger.age * 0.8) * exp(-(off * off) / 0.004))
  }
  return vec4(sx, sy, power, ring)
})

const pond = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const flow = stir.sample(vec2(u, v))
  const first = canvas.sample(vec2(u, v))

  // The water's mirror wavers from side to side; what floats on it only bobs. A pointer turns the
  // water round itself, and the ring of a press rocks everything it passes.
  const isWater = first.w < 0.95 && v < 0.6 ? 1 : 0
  const waver = 0.0017 * sin(v * 95 + time * 1.2 + x * 7) + 0.0009 * sin(v * 41 - time * 0.8)
  const bob = 0.0012 * sin(time * 0.9 + x * 9 + v * 5)
  // The ring is a real wave: where it rises and falls it bends what lies under it.
  const ringX = stir.sample(vec2(u + 0.01, v)).w - stir.sample(vec2(u - 0.01, v)).w
  const ringY = stir.sample(vec2(u, v + 0.016)).w - stir.sample(vec2(u, v - 0.016)).w
  const ox = clamp(waver * isWater + (flow.x * 0.02 + ringX * 0.03) * (0.35 + 0.65 * isWater), -0.02, 0.02)
  const oy = clamp(bob * (1 - isWater) + (flow.y * 0.02 + ringY * 0.03) * (0.35 + 0.65 * isWater), -0.02, 0.02)
  const au = u + ox / wide
  const av = v + oy
  const here = canvas.sample(vec2(au, av))
  const slopeX = canvas.sample(vec2(au + 1.2 / size.x, av)).w - canvas.sample(vec2(au - 1.2 / size.x, av)).w
  const slopeY = canvas.sample(vec2(au, av + 1.2 / size.y)).w - canvas.sample(vec2(au, av - 1.2 / size.y)).w

  // Daylight from the upper left on thick paint, a slow band of brighter light crossing the pond,
  // and the pointer's own light raking across the ridges.
  const key = clamp(0.97 + 0.5 * (slopeX * 0.5 - slopeY * 0.85), 0.72, 1.3)
  const band = 0.5 + 0.5 * sin(x * 4.2 - v * 2.6 + time * 0.22)
  const light = mix(0.95 + 0.08 * band, 0.9 + 0.2 * band, isWater)
  const rake = clamp(flow.z * 0.22 - 1.6 * (slopeX * flow.y - slopeY * flow.x), 0, 1.2)
  const wet = max(key - 1.14, 0) * 0.5
  const swell = clamp(1 + 1.5 * (ringX * 0.5 - ringY * 0.85), 0.6, 1.5)
  const lit = key * light * swell + rake * 0.22
  // The ring of a press shows as a bright crest on the water.
  const crest = flow.w * (0.06 + 0.12 * isWater)
  let r = here.x * lit + wet + crest
  let g = here.y * lit + wet + crest
  let b = here.z * lit + wet + crest
  // Glints where the bright band lies on open water.
  const glint = smoothstep(0.86, 0.97, noise(x * 46 + time * 0.35, v * 120 - time * 0.2)) * isWater * band * 0.22
  r = r + glint
  g = g + glint
  b = b + glint

  // Behind the chat, and a little under the list of sessions, the picture fades toward pale.
  const calm = 1 - 0.76 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.62 * smoothstep(0.22, 0.15, u)) * (1 - 0.1 * (ex * ex + ey * ey))
  return vec4(clamp(mix(PALE_R, r, frame), 0, 1), clamp(mix(PALE_G, g, frame), 0, 1), clamp(mix(PALE_B, b, frame), 0, 1), 1)
})

export default shader({ fps: 30, passes: [canvas, stir, pond] })

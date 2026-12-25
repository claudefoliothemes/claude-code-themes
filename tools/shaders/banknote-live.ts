// Banknote Live. The engraving of a banknote, blown up until the lines fill the window: lace made
// of hundreds of fine looping lines, printed in raised gold and pale green ink on deep green
// cotton paper. A large rosette and a smaller one stand at one side of the chat, another rosette
// and an eight-point star at the other, and a very large faint one lies behind it. Ribbons of
// woven waves run along the top and the foot between ruled lines, with a row of tiny dots, and a
// strip of foil runs down near the right edge, between the corners. Nothing here comes from a real note: there is no
// portrait, no number, and no name. The rosettes turn slowly, as if a lathe were still drawing
// them, and a band of sheen crosses the gold now and then. A pointer is a light tilted over the
// paper, which brightens the gold near it and turns the foil, and a press spins every rosette a
// whole turn and sends a ring of sheen out from where it fell.
// Every line is worked out where it lies, so it stays sharp at any size. A family of evenly
// spaced waves is one sum: which wave passes nearest here is read off the wave's own phase.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

const PI = 3.14159
const TAU = 6.28318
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
// Half the width of a hairline.
const HAIR = 0.00085
const BOLD = 0.00098

// x and y: which way a pointer's light lies, times its strength. z: its strength. w: the ring of a press.
const lamp = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let lx = 0
  let ly = 0
  let power = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.05)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
    const off = far - finger.age * 0.6
    ring = max(ring, finger.down * exp(-finger.age * 0.9) * exp(-(off * off) / 0.004))
  }
  return vec4(lx, ly, power, ring)
})

// x: how far a press has turned the rosettes. y: where a pointer is, for the foil.
const knob = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, p => {
  let spin = 0
  let tilt = 0
  for (const finger of pointers) {
    const live = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    spin = spin + finger.down * TAU * (1 - exp(-finger.age * 2))
    tilt = tilt + live * (finger.at.x / size.x + finger.at.y / size.y)
  }
  return vec4(spin, tilt, p.uv.x, 1)
})

const note = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const fine = p.px / size.y
  const work = lamp.sample(vec2(u, v))

  // A press turns every rosette once round; a pointer's place turns the foil.
  const set = knob.at(vec2(0, 0))
  const spin = set.x
  const tilt = set.y
  // Where the light is: up and to the left, pulled toward a pointer.
  const lx = -0.5 + work.x * 1.4
  const ly = 0.78 + work.y * 1.4

  // What is printed here: how much gold, how much green, how the ink's side faces the light, and
  // the shadow the raised ink throws on the paper.
  let gold = 0
  let green = 0
  let lit = 0
  let cast = 0
  // A hairline of raised ink. `d` is how far this spot is from its middle, and `toward` how much
  // its far side faces the light.
  const rule = (d: number, toward: number, width: number, ink: number, strength: number) => {
    const t = d / width
    const cover = clamp((width - abs(d)) / fine + 0.5, 0, 1) * strength
    gold = max(gold, cover * (1 - ink))
    green = max(green, cover * ink)
    lit = lit + cover * clamp(t, -1, 1) * toward
    cast = max(cast, clamp(1.9 - 0.55 * abs(t), 0, 1) * (strength - cover) * clamp(-t * toward, 0, 1))
  }
  // A family of `many` evenly spaced waves in a band. `s` is how far across the band this spot is,
  // from -1 to 1, `swing` half the band's width, `phase` the wave's phase here, `run` how fast the
  // phase goes by along the band, and `lean` the slope of the band's middle. `lr` and `lt` are the
  // light across the band and along it. Each wave passes through here twice, once rising and once
  // falling, and the nearest of each is drawn.
  const lace = (s: number, swing: number, phase: number, run: number, lean: number, many: number, lr: number, lt: number, width: number, ink: number, strength: number) => {
    if (abs(s) < 1.08) {
      const c = sqrt(max(1 - s * s, 0))
      const rise = atan(s, c)
      const gap = TAU / many
      const f1 = fract((rise - phase) / gap + 0.5) - 0.5
      const slope1 = lean + swing * run * c
      const n1 = 1 / sqrt(1 + slope1 * slope1)
      rule(swing * (s - sin(rise - f1 * gap)) * n1, (lr - slope1 * lt) * n1, width, ink, strength)
      const f2 = fract((PI - rise - phase) / gap + 0.5) - 0.5
      const slope2 = lean - swing * run * c
      const n2 = 1 / sqrt(1 + slope2 * slope2)
      rule(swing * (s - sin(PI - rise - f2 * gap)) * n2, (lr - slope2 * lt) * n2, width, ink, strength)
    }
  }

  // Where this spot lies round the rosette in hand: how far out, the angle, and the light there.
  let r = 1
  let a = 0
  let lr = 0
  let lt = 0
  const around = (cx: number, cy: number, turned: number) => {
    const dx = x - cx
    const dy = v - cy
    r = sqrt(dx * dx + dy * dy) + 0.00001
    a = atan(dy, dx) - turned
    lr = (lx * dx + ly * dy) / r
    lt = (ly * dx - lx * dy) / r
  }
  // One ring of lace round it: its middle, how deep its petals are and how many, the waves' swing,
  // how many waves go round, and how many of them there are.
  const ring = (mid: number, lobe: number, lobes: number, swing: number, waves: number, many: number, drift: number, width: number, ink: number, strength: number) => {
    const middle = mid + lobe * cos(lobes * a)
    lace((r - middle) / swing, swing, waves * a + drift, waves / r, (-lobe * lobes * sin(lobes * a)) / r, many, lr, lt, width, ink, strength)
  }
  const breath = 1 + 0.07 * sin(time * 0.45)
  const breath2 = 1 + 0.07 * sin(time * 0.37 + 2)

  // Behind the chat: one very large rosette, printed faint.
  around(0, 0.52, time * 0.012 + spin)
  if (r < 0.39) {
    ring(0.2, 0.03, 10, 0.072 * breath, 20, 14, time * 0.06, HAIR, 0, 0.5)
    ring(0.33, 0, 1, 0.03, 36, 6, -time * 0.08, HAIR, 1, 0.4)
    rule(r - 0.372, lr, HAIR, 0, 0.5)
    rule(r - 0.377, lr, HAIR, 0, 0.5)
    ring(0.07, 0.01, 5, 0.04 * breath2, 10, 9, -time * 0.07, HAIR, 1, 0.4)
  }

  // The four at the sides are worked as one: which it is depends on where this spot is. Left and
  // above, the large rosette with six petals; left and below, a smaller one; right and above, one
  // with eight petals; right and below, an eight-point star in a ring of fine rays.
  const isLeft = x < 0
  const isUp = v > 0.475
  const pick = (la: number, lb: number, ra: number, rb: number) => (isLeft ? (isUp ? la : lb) : isUp ? ra : rb)
  const way = pick(1, -1, -1, 1)
  around(isLeft ? -0.532 : 0.505, pick(0.63, 0.315, 0.635, 0.325), way * (time * pick(0.025, 0.03, 0.022, 0.03) + spin))
  const rim = pick(0.1315, 0.088, 0.1135, 0.0985)
  if (r < rim + 0.016) {
    // Two ruled circles, and a braid just inside them.
    rule(r - rim, lr, 0.0011, 0, 1)
    rule(r - rim - 0.0048, lr, 0.0011, 0, 1)
    ring(pick(0.1225, 0.0785, 0.105, 0.0912), 0, 1, pick(0.0055, 0.0055, 0.005, 0.0042), pick(60, 40, 48, 44), 2, -way * time * 0.25, BOLD, pick(0, 1, 0, 1), 1)
    // The petals, and a second ring of lace inside them that turns the other way.
    ring(pick(0.084, 0.05, 0.07, 0.03), pick(0.012, 0.008, 0.014, 0.003), pick(6, 5, 8, 8), pick(0.027, 0.02, 0.022, 0.015) * breath, pick(12, 10, 16, 8), pick(8, 6, 7, 6), way * time * 0.1, BOLD, 0, 1)
    ring(pick(0.044, 0.02, 0.04, 0.03), pick(0.004, 0, 0, 0), 6, pick(0.02, 0.012, 0.024, 0.01) * breath2, pick(6, 5, 7, 4), pick(7, 5, 9, 4), -way * time * 0.13, BOLD, 1, pick(1, 1, 1, 0))
    ring(pick(0.013, 0.004, 0.011, 0.004), 0, 1, pick(0.007, 0.002, 0.006, 0.002), pick(8, 6, 7, 6), 2, way * time * 0.2, BOLD, 0, pick(1, 0, 1, 0))
    if (x > 0 && v < 0.475) {
      const sx = r * cos(a)
      const sy = r * sin(a)
      const star = min(max(abs(sx), abs(sy)), max(abs(sx + sy), abs(sy - sx)) * 0.7071) - 0.06
      rule(star, lr, 0.0011, 0, 1)
      rule(star + 0.0065, lr, BOLD, 0, 1)
      rule(star + 0.012, lr, BOLD, 1, 1)
      if (star > 0.004 && r < 0.0855) rule((abs(fract((a / TAU) * 96) - 0.5) * TAU * r) / 96, lt, HAIR * 0.8, 1, 0.75)
    }
  }

  // Small four-point stars, each between two dots, above, between, and below the rosettes.
  const starUp = isLeft ? (v > 0.63 ? 0.816 : v > 0.25 ? 0.451 : 0.173) : v > 0.635 ? 0.803 : v > 0.25 ? 0.4725 : 0.172
  const mx = abs(x - (isLeft ? -0.532 : 0.505))
  const my = abs(v - starUp)
  if (mx < 0.06 && my < 0.03) {
    const point = sqrt(mx) + sqrt(my)
    const spark = clamp((0.017 - point * point) / (fine * 5) + 0.5, 0, 1)
    const bead = clamp((0.0032 - sqrt((mx - 0.04) * (mx - 0.04) + my * my)) / fine + 0.5, 0, 1)
    gold = max(gold, max(spark, bead))
    lit = lit + spark * (0.5 - point * 4) + bead * 0.2
  }

  // The frame: two ruled lines all the way round, with a small rosette in each corner. The four
  // corners are one corner, folded.
  const left = x + MIDDLE * wide
  const ex = min(left, wide - left)
  const ey = min(v, 1 - v)
  const side = v < 0.5 ? 1 : -1
  rule(min(ex, ey) - 0.014, 0.5, 0.001, 0, 1)
  rule(min(ex, ey) - 0.0185, 0.5, HAIR, 0, 1)
  const kx = ex - 0.06
  const ky = ey - 0.075
  const kr = sqrt(kx * kx + ky * ky) + 0.00001
  if (kr < 0.042) {
    r = kr
    a = atan(ky, kx) + time * 0.04
    lr = (lx * kx + ly * ky * side) / kr
    lt = (ly * kx * side - lx * ky) / kr
    rule(kr - 0.0375, lr, 0.001, 0, 1)
    ring(0.022, 0, 1, 0.011, 8, 4, time * 0.1, HAIR, 0, 1)
    ring(0.006, 0, 1, 0.003, 6, 1, 0, HAIR, 1, 1)
  }
  // The ribbons along the foot and the top: two weaves of waves between ruled lines, and a row of
  // dots too small to read.
  if (ex > 0.108 && ey < 0.14) {
    lace((ey - 0.075) / 0.026, 0.026, x * (TAU / 0.12) + time * 0.12, TAU / 0.12, 0, 6, ly * side, lx, HAIR, 0, 1)
    lace((ey - 0.075) / 0.016, 0.016, x * (TAU / 0.075) - time * 0.17, TAU / 0.075, 0, 4, ly * side, lx, HAIR, 1, 1)
    rule(ey - 0.0385, ly * side, HAIR, 0, 1)
    rule(ey - 0.0425, ly * side, 0.001, 0, 1)
    rule(ey - 0.1075, ly * side, 0.001, 0, 1)
    rule(ey - 0.1115, ly * side, HAIR, 0, 1)
    if (ey > 0.0385 && ey < 0.1115) rule(ex - 0.108, 0.5, 0.001, 0, 1)
    const dot = (fract(x / 0.0068) - 0.5) * 0.0068
    const dy = ey - 0.1235
    gold = max(gold, 0.85 * clamp((0.0012 - sqrt(dot * dot + dy * dy)) / fine + 0.5, 0, 1))
  }

  // The paper: deep green cotton with a laid texture, pale fibers, and a little tooth.
  const fiber = smoothstep(0.74, 0.92, noise(x * 85 + v * 300, v * 85 - x * 300))
  const laid = 0.5 + 0.5 * sin(v * 1150) * (0.6 + 0.4 * sin(x * 74))
  const tooth = hash(floor(p.point.x * 1.3) + 3, floor(p.point.y * 1.3) + 7)
  const cloud = 0.5 + 0.25 * sin(x * 3.1 + v * 2.3) + 0.25 * sin(v * 4.7 - x * 1.9)
  const paper = (0.78 + 0.16 * laid + 0.22 * tooth + 0.3 * cloud) * (1 + 1.6 * work.z + 0.5 * work.w) * (1 - 0.6 * cast)
  // A tint of fine wavy lines is printed over the whole sheet, under everything else.
  const field = clamp((0.0007 - abs(fract((v + 0.0035 * sin(x * 46)) / 0.0062) - 0.5) * 0.0062) / fine + 0.5, 0, 1) * (1 - max(gold, green))
  let cr = 0.021 * paper + 0.024 * fiber + 0.012 * field
  let cg = 0.055 * paper + 0.06 * fiber + 0.05 * field
  let cb = 0.04 * paper + 0.04 * fiber + 0.034 * field

  // The ink. Gold takes the light on the side that faces it; a band of sheen crosses now and then,
  // and a pointer's light shows a rainbow at its edge.
  const glint = clamp(lit, -1, 1)
  const across = x * 0.8 + v * 0.6
  const band = across - (fract(time / 11) * 3.4 - 1.4)
  const sheen = exp(-(band * band) / 0.012)
  const tone = 0.74 + 0.6 * glint + 0.9 * sheen + 0.9 * work.z + 1.6 * work.w
  const bright = max(glint - 0.45, 0) + 0.5 * sheen + 0.6 * work.w
  const edge = smoothstep(0.06, 0.22, work.z) * smoothstep(0.62, 0.3, work.z)
  const hue = work.z * 2.6 + 0.2
  cr = mix(cr, 0.44 * (0.62 + 0.45 * glint + 0.3 * sheen + 0.5 * work.z), green)
  cg = mix(cg, 0.8 * (0.62 + 0.45 * glint + 0.3 * sheen + 0.5 * work.z), green)
  cb = mix(cb, 0.58 * (0.62 + 0.45 * glint + 0.3 * sheen + 0.5 * work.z), green)
  cr = mix(cr, 1.0 * tone + 0.5 * bright + 0.45 * edge * (0.5 + 0.5 * cos(TAU * hue)), gold)
  cg = mix(cg, 0.73 * tone + 0.46 * bright + 0.45 * edge * (0.5 + 0.5 * cos(TAU * (hue + 0.33))), gold)
  cb = mix(cb, 0.27 * tone + 0.34 * bright + 0.45 * edge * (0.5 + 0.5 * cos(TAU * (hue + 0.67))), gold)

  // The foil strip, laid over the print near the right edge: green, gold, and violet by turns
  // along its length, with small diamonds in it and a ruling too fine to see as lines.
  const fx = (wide - left - 0.034) / 0.012
  if (abs(fx) < 1 && ey > 0.125) {
    const cell = fract(v * 15)
    const mark = abs(fx) * 0.85 + abs(cell - 0.5) * 2.3 < 0.6 ? 1 : 0
    const turn = fract(v * 1.7 + fx * 0.06 + time * 0.05 + tilt * 0.9 + work.x * 0.5 + work.y * 0.5 + mark * 0.36) * 3
    const wg = clamp(max(1 - turn, turn - 2), 0, 1)
    const wa = clamp(1 - abs(turn - 1), 0, 1)
    const wv = clamp(1 - abs(turn - 2), 0, 1)
    const ruling = 0.78 + 0.22 * sin(v * 2300 + fx * 9)
    const gleam = exp(-(fx - lx * 0.6) * (fx - lx * 0.6) * 2.2)
    const shine = (0.42 + 0.5 * gleam + 0.7 * sheen + 0.8 * work.z + 1.2 * work.w) * ruling * (abs(fx) > 0.88 || ey < 0.1265 ? 1.5 : 1) * (1 + 0.25 * mark)
    cr = (0.2 * wg + 1.0 * wa + 0.62 * wv) * shine
    cg = (0.85 * wg + 0.78 * wa + 0.4 * wv) * shine
    cb = (0.5 * wg + 0.28 * wa + 0.98 * wv) * shine
  }

  const calm = 1 - 0.62 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ax = u - 0.5
  const ay = v - 0.5
  const frame = calm * (1 - 0.75 * (ax * ax + ay * ay))
  cr = 1 - exp(-cr * 1.3)
  cg = 1 - exp(-cg * 1.3)
  cb = 1 - exp(-cb * 1.3)
  return vec4(clamp(cr * frame, 0, 1), clamp(cg * frame, 0, 1), clamp(cb * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [lamp, knob, note] })

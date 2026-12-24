// Stained Glass Live. The inside of an old stone nave at night, seen toward its west wall: a great
// rose window high in the middle, and a tall pointed window on each side of it. The moon stands
// behind the glass, so every pane glows its own color and long shafts of ruby, blue, and gold slant
// down through the haze and lie on the polished floor. Clouds cross the moon and the light swells
// and sinks with them, dust turns in the shafts, and candles burn along the foot of the wall. A
// pointer warms the stone like a held candle, and a press lets the moon out: light spreads through
// the windows from there and fades slowly.
// The glass is drawn once; a small buffer gathers the shafts from it; the picture puts the wall,
// the glass, the light, the floor, and the candles together.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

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

// The glassmaker's colors.
const JEWELS = table([[0.86, 0.06, 0.1], [0.07, 0.2, 0.92], [0.98, 0.62, 0.1], [0.05, 0.52, 0.62], [0.46, 0.1, 0.78], [0.1, 0.56, 0.24], [0.1, 0.34, 0.98], [0.95, 0.3, 0.12]])
const MIDDLE = 0.58
const SIDE = 0.33
const FLOOR = 0.17
const ROSE_UP = 0.67
const ROSE = 0.235
const TAU = 6.28318

// The glass, as light seen through it with a full moon behind: color, and 1 where there is glass.
const panes = buffer({ scale: 1, once: true, filter: 'mipmap' }, p => {
  const wide = size.x / size.y
  const y = p.uv.y
  const cx = (p.uv.x - MIDDLE) * wide
  // How near the closest strip of lead is, in the window's own units, and which pane this is.
  let lead = 1
  let pane = 0
  let tone = 0
  let inside = 0
  let unit = 1

  // The two tall windows.
  const side = cx < 0 ? -1 : 1
  const half = 0.098
  const qx = (cx - side * SIDE * wide) / half
  const qy = (y - 0.29) / half
  const spring = 4.35
  const round = 1.75
  const above = max(qy - spring, 0)
  // How far in from the stone.
  const edge = min(qy > spring ? round - sqrt((abs(qx) + round - 1) * (abs(qx) + round - 1) + above * above) : 1 - abs(qx), qy)
  if (edge > 0) {
    inside = 1
    unit = half
    if (edge < 0.17) {
      // A border of small blocks, turning the corner along the sill.
      const run = qy < 0.17 ? 40.3 + qx : qy
      const n = floor(run / 0.31)
      const f = fract(run / 0.31)
      lead = min(min(f, 1 - f) * 0.31, min(edge, 0.17 - edge))
      tone = mod(n, 2) < 0.5 ? 0 : 6
      pane = n * 3 + (qx > 0 ? 1 : 0)
    } else {
      const period = 1.7
      const n = floor(qy / period)
      const oy = qy - (n + 0.5) * period
      const far = sqrt(qx * qx + oy * oy)
      const turn = atan(oy, qx) / TAU + 0.5
      lead = edge - 0.17
      if (far < 0.7) {
        // Medallions, one over another, each a flower in a ring.
        lead = min(lead, 0.7 - far)
        if (far > 0.55) {
          const a = turn * 16
          lead = min(lead, min(far - 0.55, min(fract(a), 1 - fract(a)) * far * 0.39))
          tone = mod(floor(a), 2) < 0.5 ? 2 : 0
          pane = floor(a) + n * 20 + 40
        } else if (far < 0.15) {
          lead = min(lead, 0.15 - far)
          tone = 2
          pane = n + 90
        } else {
          const a = turn * 8
          const f = abs(fract(a) - 0.5)
          const petal = 0.33 + 0.2 * (1 - 4 * f * f) - far
          lead = min(lead, min(min(abs(petal), far - 0.15), (petal > 0 ? 0.5 - f : 1) * far * 0.78))
          tone = petal > 0 ? (mod(floor(a) + n, 2) < 0.5 ? 0 : 4) : 1
          pane = petal > 0 ? floor(a) + n * 9 + 110 : n * 5 + 210
        }
      } else {
        // Diamonds between them.
        const a = (qx + qy * 0.8) * 2.4
        const b = (qx - qy * 0.8) * 2.4
        lead = min(lead, min(far - 0.7, min(min(fract(a), 1 - fract(a)), min(fract(b), 1 - fract(b))) * 0.32))
        pane = floor(a) * 7 + floor(b) * 13
        const pick = hash(floor(a) + 50, floor(b) + 50)
        tone = pick < 0.42 ? 6 : pick < 0.68 ? 1 : pick < 0.86 ? 3 : 5
      }
    }
  }

  // The rose: petals round a flower, circles round the petals, all held in stone.
  const rx = cx / ROSE
  const ry = (y - ROSE_UP) / ROSE
  const far = sqrt(rx * rx + ry * ry)
  if (far < 1) {
    unit = ROSE
    inside = 1
    const turn = atan(ry, rx) / TAU + 0.5
    if (far < 0.17) {
      const a = turn * 6
      lead = min(0.17 - far, abs(far - 0.07))
      lead = far > 0.07 ? min(lead, min(fract(a), 1 - fract(a)) * far * 1.05) : lead
      tone = far < 0.07 ? 2 : mod(floor(a), 2) < 0.5 ? 0 : 1
      pane = floor(a) + 300
    } else if (far < 0.62) {
      // Twelve long petals with pointed ends, a line of stone between each and the next.
      const a = turn * 12
      const f = abs(fract(a) - 0.5)
      const width = f * far * 0.5236
      const past = clamp((far - 0.36) / 0.255, 0, 1)
      const reach = min(far * 0.2618 - 0.013, 0.118 * (1 - past * past)) - width
      inside = reach > 0 && far > 0.2 ? 1 : 0
      const band = far < 0.31 ? 0 : far < 0.455 ? 1 : 2
      lead = min(reach, min(abs(far - 0.31), min(abs(far - 0.455), far - 0.2)))
      const isEven = mod(floor(a), 2) < 0.5
      tone = band < 0.5 ? 3 : band < 1.5 ? (isEven ? 0 : 6) : isEven ? 2 : 4
      pane = floor(a) * 5 + band + 320
    } else {
      // Twelve circles, with small ones in the gaps.
      const a = turn * 12 + 0.5
      const at = ((floor(a) - 0.5 + 0.5) / 12 - 0.5) * TAU
      const ox = rx - 0.79 * cos(at)
      const oy = ry - 0.79 * sin(at)
      const o = sqrt(ox * ox + oy * oy)
      const b = turn * 12
      const bt = ((floor(b) + 0.5) / 12 - 0.5) * TAU
      const sx = rx - 0.915 * cos(bt)
      const sy = ry - 0.915 * sin(bt)
      const small = sqrt(sx * sx + sy * sy)
      const spin = (atan(oy, ox) / TAU + 0.5) * 6
      inside = o < 0.168 ? 1 : small < 0.062 ? 1 : 0
      lead = o < 0.168 ? min(0.168 - o, o < 0.06 ? 0.06 - o : min(o - 0.06, min(fract(spin), 1 - fract(spin)) * o)) : 0.062 - small
      tone = o < 0.06 ? 2 : o < 0.168 ? (mod(floor(spin) + floor(a), 2) < 0.5 ? 1 : 4) : 0
      pane = floor(a) * 9 + floor(spin) + 420
    }
  }
  if (inside < 0.5) return vec4(0, 0, 0, 0)

  // No two pieces were cut from the same sheet: each is lighter or darker, streaked, and thicker
  // toward one end.
  const c = JEWELS.at(tone)
  const own = 0.55 + 0.75 * hash(pane * 1.7 + 3, tone * 5 + 2)
  const streak = 0.72 + 0.5 * noise(cx * 70 + pane * 3.1, y * 26 + pane)
  const inner = smoothstep(0, 0.09 / (unit * 10), lead)
  const near = lead * unit * size.y
  const open = smoothstep(0.7, 2, near)
  const k = own * streak * open * (0.7 + 0.3 * inner)
  const pale = 0.1 * k * k
  return vec4(min(c.x * k + pale, 1), min(c.y * k + pale, 1), min(c.z * k + pale, 1), 1)
})

// How strongly the moon stands behind each part of the wall.
const moonAt = (u: number, v: number) => 0.62 + 0.38 * sin(u * 3.1 - time * 0.16 + 0.8 * sin(v * 2.2 + time * 0.07))

// The shafts. From each spot, look back along the light to the windows and add up what comes through.
const shafts = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  // Down and to the right, spreading a little; the angle leans with the hour.
  const lean = 0.34 + 0.07 * sin(time * 0.05)
  const dx = -lean / wide + (p.uv.x - 0.5) * -0.1
  const dy = 0.62
  let r = 0
  let g = 0
  let b = 0
  for (const i of range(22)) {
    const s = (i + hash(p.cell.x + 3, p.cell.y + 7)) / 22
    const u = p.uv.x + dx * s
    const v = p.uv.y + dy * s
    const c = panes.sample(vec2(u, v), 3.4)
    const k = (v < 0.985 ? 1 : 0) * exp(-s * 1.15) * moonAt(u, v)
    r = r + c.x * k
    g = g + c.y * k
    b = b + c.z * k
  }
  const wideX = p.uv.x * wide
  const smoke = 0.45 + 0.85 * noise(wideX * 3.2 - time * 0.06, p.uv.y * 3.6 + time * 0.035) * (0.6 + 0.8 * noise(wideX * 8 + time * 0.05, p.uv.y * 9 - time * 0.04))
  return vec4((r / 5) * smoke, (g / 5) * smoke, (b / 5) * smoke, 1)
})

// Candles at the foot of the wall, five to a side: how far across from the middle, and how high.
const candleX = (n: number, side: number) => side * (0.478 + 0.041 * n + 0.012 * (hash(n + 3, side + 5) - 0.5))
const candleUp = (n: number, side: number) => FLOOR + 0.026 + 0.085 * hash(n * 3 + 1, side + 9)
const flicker = (n: number, side: number) => 0.86 + 0.14 * sin(time * (5.1 + 0.6 * n) + n * 2.4 + side) * sin(time * 2.3 + n)

// x: the glow of the candles and of a pointer. y: the light a press lets in, spreading out.
const glows = buffer({ scale: 0.25, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  const kx = x - MIDDLE * wide
  let glow = 0
  for (const side of [-1, 1]) {
    for (const n of range(5)) {
      const ox = kx - candleX(n, side)
      const oy = y - candleUp(n, side) - 0.012
      glow = glow + (flicker(n, side) * 0.00055) / (ox * ox + oy * oy + 0.0016)
    }
  }
  let surge = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.5, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy)
    glow = glow + here * 0.5 * exp(-(far * far) / 0.02)
    surge = max(surge, finger.down * smoothstep(0, 0.35, finger.age) * exp(-finger.age * 0.8) * smoothstep(0.1, -0.35, far - finger.age * 0.85))
  }
  return vec4(glow, surge, 0, 1)
})

const nave = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = u * wide
  const isFloor = v < FLOOR
  // The floor mirrors the wall, drawn out and broken by its slabs.
  const down = max(FLOOR - v, 0)
  const slabZ = 1 / (down + 0.045)
  const slabX = (u - MIDDLE) * slabZ * 0.72
  const slabY = slabZ * 0.5
  const joint = max(smoothstep(0.03, 0.0, abs(fract(slabX) - 0.5) - 0.47 + 0.47 - 0.02), smoothstep(0.035, 0, abs(fract(slabY) - 0.5) - 0.0))
  const worn = hash(floor(slabX + 0.5) + 31, floor(slabY + 0.5) + 17)
  const mv = isFloor ? FLOOR + down * 3.4 : v
  const mu = isFloor ? u + (noise(x * 24, v * 60) - 0.5) * 0.012 : u

  // Coursed stone, darker up high, with clustered piers between the windows.
  const course = floor(mv / 0.052)
  const bx = x / 0.13 + 0.5 * mod(course, 2)
  const stone = 0.82 + 0.3 * hash(floor(bx), course + 5) + 0.22 * (noise(x * 30, mv * 30) - 0.5)
  const mortar = min(smoothstep(0, 0.02, min(fract(bx), 1 - fract(bx))), smoothstep(0, 0.045, min(fract(mv / 0.052), 1 - fract(mv / 0.052))))
  const cx = (mu - MIDDLE) * wide
  const pier = abs(abs(cx) - 0.345)
  const isPier = pier < 0.036
  const flute = isPier ? 0.55 + 0.75 * abs(sin((cx - 0.345) * 130)) : 1
  const wall = (isPier ? flute : stone * (0.55 + 0.45 * mortar)) * (1 - 0.5 * smoothstep(0.036, 0.075, pier) * smoothstep(0.11, 0.075, pier))

  const glass = panes.sample(vec2(mu, mv), isFloor ? 3.6 : 0)
  const bloom = panes.sample(vec2(mu, mv), 5)
  const lightNow = shafts.sample(vec2(u, v))
  // The haze keeps the colors apart instead of blending them to gray.
  const gray = 0.3 * lightNow.x + 0.45 * lightNow.y + 0.25 * lightNow.z
  const beam = vec4(max(gray + (lightNow.x - gray) * 1.6, 0), max(gray + (lightNow.y - gray) * 1.6, 0), max(gray + (lightNow.z - gray) * 1.6, 0), 1)
  const moon = moonAt(mu, mv)

  const lit = glows.sample(vec2(u, v))
  const glow = lit.x
  const power = moon * (1 + 0.8 * lit.y)

  // The candle nearest across, its wax, and its flame.
  const kx = (u - MIDDLE) * wide
  const at = kx < 0 ? -1 : 1
  const n = clamp(floor((abs(kx) - 0.478) / 0.041 + 0.5), 0, 4)
  const ox = kx - candleX(n, at)
  const top = candleUp(n, at)
  const live = flicker(n, at)
  const oy = v - top - 0.004
  const bend = ox - 0.0014 * sin(time * 2.1 + n * 1.7) * max(oy, 0) * 60
  const rise = oy > 0.007 ? 1 - (oy - 0.007) / (0.024 * live) : 1 - (0.007 - oy) / 0.008
  const flame = rise > 0 ? smoothstep(0.0062 * sqrt(rise), 0.0032 * rise, abs(bend)) : 0
  const isWax = abs(ox) < 0.0082 && v < top && v > FLOOR - 0.028
  const wax = isWax ? (0.2 + 0.8 * exp(-(top - v) / 0.028)) * (0.7 + 0.3 * smoothstep(0.0082, 0, abs(ox))) : 0

  // Put together: stone lit by the windows' spill, by the shafts lying on it, and by the candles.
  const dusk = 0.55 + 0.45 * smoothstep(1, 0.2, mv)
  const body = wall * dusk
  let r = body * (0.075 + 1.1 * bloom.x * power + 0.5 * beam.x + 0.5 * glow)
  let g = body * (0.082 + 1.1 * bloom.y * power + 0.5 * beam.y + 0.25 * glow)
  let b = body * (0.135 + 1.1 * bloom.z * power + 0.5 * beam.z + 0.09 * glow)
  const isGlass = isFloor ? 0 : glass.w
  r = mix(r, glass.x * (0.25 + power) * 1.7, isGlass)
  g = mix(g, glass.y * (0.25 + power) * 1.7, isGlass)
  b = mix(b, glass.z * (0.25 + power) * 1.7, isGlass)
  if (isFloor) {
    const polish = (0.42 + 0.4 * worn) * (1 - 0.6 * joint) * exp(-down * 2.4)
    r = 0.02 + r * 0.35 * (1 - 0.5 * joint) + (glass.x * 2.4 * power + 0.8 * beam.x) * polish + 0.09 * glow * polish
    g = 0.022 + g * 0.35 * (1 - 0.5 * joint) + (glass.y * 2.4 * power + 0.8 * beam.y) * polish + 0.045 * glow * polish
    b = 0.038 + b * 0.35 * (1 - 0.5 * joint) + (glass.z * 2.4 * power + 0.8 * beam.z) * polish + 0.016 * glow * polish
  }

  // Shafts in the air, with dust turning in them, then the candles in front of it all.
  const gx = floor(x * 46)
  const gy = floor((v - time * 0.006) * 46)
  const pick = hash(gx + 9, gy + 21)
  const mx = fract(x * 46) - 0.5 - 0.3 * sin(time * 0.5 + pick * 40)
  const my = fract((v - time * 0.006) * 46) - 0.5 - 0.3 * cos(time * 0.4 + pick * 70)
  const mote = pick > 0.86 ? smoothstep(0.006, 0, mx * mx + my * my) * (0.5 + 0.5 * sin(time * 0.9 + pick * 300)) : 0
  const air = 0.9 + 2.4 * mote
  r = r + beam.x * air
  g = g + beam.y * air
  b = b + beam.z * air
  r = mix(r, 0.62 * wax, wax > 0 ? 0.9 : 0) + glow * 0.09
  g = mix(g, 0.47 * wax, wax > 0 ? 0.9 : 0) + glow * 0.042
  b = mix(b, 0.32 * wax, wax > 0 ? 0.9 : 0) + glow * 0.012
  r = mix(r, 3.4, flame)
  g = mix(g, 1.9, flame)
  b = mix(b, 0.62, flame)

  const calm = 1 - 0.5 * smoothstep(0.27, 0.41, u) * smoothstep(0.88, 0.76, u)
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.014
  r = 1 - exp(-r * 1.3)
  g = 1 - exp(-g * 1.3)
  b = 1 - exp(-b * 1.3)
  return vec4(clamp(r * calm + grain, 0, 1), clamp(g * calm + grain, 0, 1), clamp(b * calm + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [panes, shafts, glows, nave] })

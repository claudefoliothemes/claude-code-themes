// Watch Movement Live. The back of a fine mechanical watch, big enough to fill the window. Brass
// wheels stand one over another down one side of the chat, each driving the next a little faster,
// up to the quick steel escape wheel at the top. On the other side the balance swings back and forth
// with its blue spring breathing inside it. Slim polished bridges reach over the wheels and hold
// each axle in a ruby, plates are striped and circled the way watchmakers finish them, and screws
// are blued. Everything moves in small ticks. A pointer is a jeweler's lamp, and a press winds the
// spring: every wheel runs on a full turn.
// The plates and bridges are drawn once, with their height; the picture turns the wheels.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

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
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = abs(x) - w + r
  const qy = abs(y) - h + r
  const ox = max(qx, 0)
  const oy = max(qy, 0)
  return min(max(qx, qy), 0) + sqrt(ox * ox + oy * oy) - r
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// Wheels: across, up, radius, teeth. The lower layer, then the upper; none in a layer overlap.
const LOW = table([[-0.555, 0.235, 0.165, 88], [-0.532, 0.575, 0.128, 72], [-0.527, 0.85, 0.068, 18], [0.575, 0.215, 0.14, 76], [0.0, 0.1, 0.17, 90]])
const LOW2 = table([[0.07, 5, 0, 0.03], [0.26, 5, 0, 0.026], [1.15, 4, 1, 0.018], [-0.12, 6, 0, 0.028], [0.09, 6, 0, 0.034]])
const HIGH = table([[-0.455, 0.41, 0.142, 80], [-0.478, 0.723, 0.112, 64], [0.455, 0.35, 0.112, 60], [-0.215, 0.17, 0.1, 56]])
const HIGH2 = table([[-0.14, 5, 0, 0.027], [-0.5, 4, 1, 0.022], [0.24, 5, 1, 0.024], [-0.2, 5, 1, 0.024]])
const BALANCE_AT = 0.53
const BALANCE_UP = 0.7
const BALANCE = 0.135
const SCREWS = table([[-0.29, 0.9], [0.29, 0.9], [-0.29, 0.34], [0.29, 0.34], [-0.05, 0.62], [-0.345, 0.575], [-0.345, 0.85], [0.37, 0.215], [0.345, 0.83], [0.66, 0.44], [-0.67, 0.42], [0.36, 0.5], [-0.68, 0.72]])
// Bridges: from across and up, to the axle they hold, across and up.
const ARMS = table([[-0.33, 0.235, -0.555, 0.235], [-0.33, 0.575, -0.532, 0.575], [-0.33, 0.85, -0.527, 0.85], [0.35, 0.215, 0.575, 0.215], [-0.67, 0.42, -0.455, 0.41], [-0.68, 0.72, -0.478, 0.723], [0.66, 0.44, 0.455, 0.35], [0.33, 0.83, 0.53, 0.7]])

// How far from a bar between two points, thicker at its foot.
const bar = (x: number, y: number, ax: number, ay: number, bx: number, by: number, w0: number, w1: number) => {
  const dx = bx - ax
  const dy = by - ay
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
  const ox = x - ax - dx * t
  const oy = y - ay - dy * t
  return sqrt(ox * ox + oy * oy) - mix(w0, w1, t)
}

// xyz: color. w: height. Anything at 1 or more stands over the wheels.
const plates = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  const e = 0.9 * (p.px / size.y)
  let r = 0
  let g = 0
  let b = 0
  let h = 0
  const put = (d: number, cr: number, cg: number, cb: number, high: number) => {
    const on = smoothstep(e, -e, d)
    r = mix(r, cr, on)
    g = mix(g, cg, on)
    b = mix(b, cb, on)
    h = mix(h, high, on)
  }

  // The main plate, finished in overlapping circles, each spun a little darker at one side.
  const cx = x / 0.026
  const cy = y / 0.026
  let spun = 0
  let lift = 0
  for (const i of [-1, 0]) {
    for (const j of [-1, 0]) {
      const ox = cx - floor(cx) + i + 0.0
      const oy = cy - floor(cy) + j + 0.0
      const d = sqrt(ox * ox + oy * oy)
      const order = hash(floor(cx) - i, floor(cy) - j)
      if (d < 0.86 && order >= lift) {
        lift = order
        spun = 0.5 + 0.5 * cos(atan(oy, ox) * 2 - 1.2) * smoothstep(0, 0.3, d)
      }
    }
  }
  const plate = 0.085 + 0.075 * spun
  r = plate
  g = plate * 0.98
  b = plate * 1.04
  h = 0.1
  // Wells cut for the wheels, with a bright lip.
  for (const i of range(5)) {
    const w = LOW.at(i)
    const d = sqrt((x - w.x) * (x - w.x) + (y - w.y) * (y - w.y)) - w.z - 0.012
    put(d - 0.004, 0.3, 0.29, 0.29, 0.16)
    put(d, 0.05, 0.049, 0.054, 0)
  }
  const bx = x - BALANCE_AT
  const by = y - BALANCE_UP
  const bd = sqrt(bx * bx + by * by) - BALANCE - 0.02
  put(bd - 0.004, 0.3, 0.29, 0.29, 0.16)
  put(bd, 0.045, 0.044, 0.05, 0)

  // The great bridge behind the chat, striped, its edge beveled and bright.
  const great = min(box(x, y - 0.63, 0.335, 0.31, 0.05), box(x - 0.0, y - 0.95, 0.42, 0.06, 0.03))
  const stripe = fract((x * 0.9 + y * 0.42) / 0.052)
  const sheen = 0.5 + 0.5 * sin(stripe * 3.14)
  put(great - 0.005, 0.55, 0.53, 0.52, 0.5)
  put(great, 0.2 + 0.13 * sheen, 0.193 + 0.125 * sheen, 0.193 + 0.13 * sheen, 0.55 + 0.05 * sheen)
  // Gold rings let into it round three big jewels.
  for (const k of range(3)) {
    const jx = x - (k === 0 ? -0.17 : k === 1 ? 0.16 : 0.03)
    const jy = y - (k === 0 ? 0.77 : k === 1 ? 0.7 : 0.46)
    const d = sqrt(jx * jx + jy * jy)
    put(d - 0.03, 0.75, 0.53, 0.24, 0.62)
    put(d - 0.021, 0.62, 0.05, 0.13, 0.55 + 0.1 * smoothstep(0.021, 0.006, d))
    put(d - 0.006, 0.12, 0.01, 0.03, 0.45)
  }

  // Slim bridges over the wheels, polished along both edges, each with a jewel at its end.
  for (const i of range(8)) {
    const a = ARMS.at(i)
    const d = bar(x, y, a.x, a.y, a.z, a.w, 0.026, 0.0135)
    const hub = sqrt((x - a.z) * (x - a.z) + (y - a.w) * (y - a.w))
    const all = min(d, hub - 0.026)
    put(all, 0.62, 0.6, 0.6, 1.1)
    put(all + 0.0038, 0.28 + 0.1 * noise(x * 6 + i, y * 300), 0.272 + 0.1 * noise(x * 6 + i, y * 300), 0.28 + 0.1 * noise(x * 6 + i, y * 300), 1.18)
    put(hub - 0.0165, 0.78, 0.55, 0.25, 1.24)
    put(hub - 0.0115, 0.66, 0.05, 0.14, 1.16 + 0.1 * smoothstep(0.0115, 0.003, hub))
    put(hub - 0.0036, 0.55, 0.54, 0.55, 1.3)
  }

  // Blued screws with one slot.
  for (const i of range(13)) {
    const c = SCREWS.at(i)
    const ox = x - c.x
    const oy = y - c.y
    const d = sqrt(ox * ox + oy * oy)
    const high = h > 0.95 ? 1.25 : 0.7
    put(d - 0.0185, 0.4, 0.39, 0.39, high)
    put(d - 0.0165, 0.05, 0.13, 0.55, high + 0.12 * sqrt(max(1 - (d / 0.0165) * (d / 0.0165), 0)))
    const a = i * 1.3
    if (d < 0.0165 && abs(ox * cos(a) + oy * sin(a)) < 0.0022) put(-0.01, 0.01, 0.02, 0.09, high - 0.1)
  }
  return vec4(r, g, b, h)
})

// x and y: which way a pointer's lamp lies, times its strength. z: its strength. w: how far a press
// has wound everything on, the same all over.
const lamp = buffer({ scale: 0.12, float: 32, filter: 'linear' }, p => {
  let lx = 0
  let ly = 0
  let power = 0
  let wound = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.05)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
    wound = wound + finger.down * TAU * (1 - exp(-finger.age * 2.4))
  }
  return vec4(lx, ly, power, wound)
})

// One wheel, seen from its middle. x: 1 where there is metal. y: how near an edge that catches the
// light. z: how bright the turned face is here, which stays put as the wheel goes round.
const wheel = (x: number, y: number, radius: number, teeth: number, spokes: number, turned: number, core: number, soft: number) => {
  const d = sqrt(x * x + y * y)
  const spot = atan(y, x)
  const a = spot - turned
  const deep = min((TAU * radius) / teeth, radius * 0.17)
  const tooth = abs(fract((a * teeth) / TAU) - 0.5) * 2
  const outer = radius - deep * 0.72 * smoothstep(0.38, 0.72, tooth) - d
  // Windows between the arms.
  const arm = abs(fract((a * spokes) / TAU) - 0.5) * (TAU / spokes) * d
  const window = min(min(d - radius * 0.27, radius * 0.8 - d), (3.14 / spokes) * d - arm > 0 ? arm - radius * (0.052 - 0.018 * (d / radius)) : -1)
  const metal = min(outer, -window)
  // A pinion on the same axle.
  const leaf = abs(fract((a * 10) / TAU) - 0.5) * 2
  const pinion = core - core * 0.3 * smoothstep(0.4, 0.75, leaf) - d
  const on = smoothstep(-soft, soft, max(metal, pinion))
  const lip = smoothstep(0.0042, 0.0008, metal) * (pinion > 0 ? 0 : 1)
  const spin = abs(cos(spot - 0.9))
  const face = 0.2 + 0.75 * spin * spin * spin * spin + 0.1 * sin(d * 900)
  return vec4(on, lip, face, smoothstep(-soft, soft, pinion))
}

const glass = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const soft = 0.8 * (p.px / size.y)
  const here = plates.sample(vec2(u, v))
  const slopeX = plates.sample(vec2(u + 1.2 / size.x, v)).w - plates.sample(vec2(u - 1.2 / size.x, v)).w
  const slopeY = plates.sample(vec2(u, v + 1.2 / size.y)).w - plates.sample(vec2(u, v - 1.2 / size.y)).w
  const tall = plates.sample(vec2(u - 0.006, v + 0.012)).w
  const work = lamp.sample(vec2(u, v))
  // The movement goes in ticks, five a second, each a quick step and a rest.
  const beat = time * 5
  const tick = (floor(beat) + smoothstep(0, 0.4, fract(beat))) / 5

  const key = clamp(0.62 + 1.7 * (slopeX * 0.55 - slopeY * 0.8), 0, 2.5)
  const rake = clamp(work.z * 0.8 - 2.6 * (slopeX * work.x + slopeY * work.y), 0, 3)
  const light = key * 2.15 + rake * 1.7
  let shade = 1 - 0.5 * smoothstep(0.1, 0.5, tall - here.w)
  const isOver = here.w > 0.97
  let r = 0
  let g = 0
  let b = 0
  if (!isOver) {
    // Which wheel of each layer is nearest, and whether either throws its shadow here.
    let li = 0
    let ld = 9
    for (const i of range(5)) {
      const w = LOW.at(i)
      const d = sqrt((x - w.x) * (x - w.x) + (v - w.y) * (v - w.y)) - w.z
      const s = sqrt((x - w.x - 0.007) * (x - w.x - 0.007) + (v - w.y + 0.012) * (v - w.y + 0.012)) - w.z
      shade = min(shade, 0.45 + 0.55 * smoothstep(-0.004, 0.006, s))
      if (d < ld) {
        ld = d
        li = i
      }
    }
    let hi = 0
    let hd = 9
    let cast = 1
    for (const i of range(4)) {
      const w = HIGH.at(i)
      const d = sqrt((x - w.x) * (x - w.x) + (v - w.y) * (v - w.y)) - w.z
      const s = sqrt((x - w.x - 0.01) * (x - w.x - 0.01) + (v - w.y + 0.017) * (v - w.y + 0.017)) - w.z
      cast = min(cast, 0.62 + 0.38 * smoothstep(-0.006, 0.008, s))
      if (d < hd) {
        hd = d
        hi = i
      }
    }
    r = here.x * light * shade * cast
    g = here.y * light * shade * cast
    b = here.z * light * shade * cast
    // Brass for most, steel for the quick ones.
    const lit = 1.12 + 0.9 * work.z
    if (ld < 0) {
      const w = LOW.at(li)
      const t = LOW2.at(li)
      const m = wheel(x - w.x, v - w.y, w.z, w.w, t.y, tick * t.x + work.w, t.w, soft)
      const glow = (m.z * 0.85 + m.y * 0.75) * lit * cast
      const steel = max(t.z, m.w)
      r = mix(r, glow * mix(0.95, 0.62, steel) + 0.03, m.x)
      g = mix(g, glow * mix(0.62, 0.62, steel) + 0.02, m.x)
      b = mix(b, glow * mix(0.24, 0.68, steel) + 0.01, m.x)
    }
    if (hd < 0) {
      const w = HIGH.at(hi)
      const t = HIGH2.at(hi)
      const m = wheel(x - w.x, v - w.y, w.z, w.w, t.y, tick * t.x - work.w, t.w, soft)
      const glow = (m.z + m.y * 0.85) * lit
      const steel = max(t.z, m.w)
      r = mix(r, glow * mix(1.05, 0.66, steel) + 0.03, m.x)
      g = mix(g, glow * mix(0.7, 0.66, steel) + 0.02, m.x)
      b = mix(b, glow * mix(0.28, 0.72, steel) + 0.01, m.x)
    }

    // The balance: a gold rim with screws in it, on two arms, and the blue spring that winds and
    // unwinds as it swings.
    const bx = x - BALANCE_AT
    const by = v - BALANCE_UP
    const bd = sqrt(bx * bx + by * by)
    if (bd < BALANCE + 0.02) {
      const swing = sin(time * 4.4)
      const spot = atan(by, bx)
      const a = spot - swing * 1.5
      const dark = sqrt((bx - 0.008) * (bx - 0.008) + (by + 0.014) * (by + 0.014))
      const ringShade = 1 - 0.45 * smoothstep(0.014, 0.004, abs(dark - BALANCE + 0.006))
      r = r * ringShade
      g = g * ringShade
      b = b * ringShade
      const pitch = 0.0082 * (1 + 0.09 * swing)
      const coil = abs(fract(bd / pitch - spot / TAU - 0.18 * swing) - 0.5) * pitch
      const spring = bd > 0.022 && bd < 0.078 * (1 + 0.05 * swing) ? smoothstep(0.0014 + soft, 0.0006, coil) : 0
      const shine = 0.45 + 0.75 * abs(cos(spot * 1 - 0.9))
      r = mix(r, 0.1 * shine, spring)
      g = mix(g, 0.28 * shine, spring)
      b = mix(b, 1.0 * shine, spring)
      const nut = abs(fract((a * 14) / TAU) - 0.5) * 2
      const rim = min(BALANCE - bd + 0.007 * smoothstep(0.42, 0.3, nut), bd - BALANCE + 0.013)
      const armD = min(abs(bx * sin(swing * 1.5) - by * cos(swing * 1.5)), 9)
      const arms = bd < BALANCE - 0.006 ? 0.0052 - armD + 0.006 * smoothstep(0.04, 0, bd) : -1
      const hub = 0.02 - bd
      const metal = max(max(rim, arms), hub)
      const on = smoothstep(-soft, soft, metal)
      const face = (0.3 + 0.8 * abs(cos(spot - 0.9)) * abs(cos(spot - 0.9)) * abs(cos(spot - 0.9)) + 0.5 * smoothstep(0.004, 0.0008, metal)) * (1.15 + 0.9 * work.z)
      r = mix(r, face * 1.1, on)
      g = mix(g, face * 0.76, on)
      b = mix(b, face * 0.34, on)
    }
  } else {
    r = here.x * light
    g = here.y * light
    b = here.z * light
  }
  // Rubies glow a little from within, and polished edges glint.
  const ruby = here.x > 0.5 && here.y < 0.12 ? 1 : 0
  const glint = max(key - 1.45, 0)
  r = r + ruby * 0.12 + glint * 0.35
  g = g + glint * 0.34
  b = b + ruby * 0.03 + glint * 0.36

  // The crystal: a slow sheen.
  const lean = u + 0.55 * v
  const sheen = 0.024 * exp(-(lean - 0.6) * (lean - 0.6) / 0.007) + 0.016 * exp(-(lean - 0.82) * (lean - 0.82) / 0.0012)
  r = r + sheen
  g = g + sheen
  b = b + sheen * 1.1
  const calm = 1 - 0.62 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.75 * (ex * ex + ey * ey))
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.012
  r = 1 - exp(-r * 1.3)
  g = 1 - exp(-g * 1.3)
  b = 1 - exp(-b * 1.3)
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [plates, lamp, glass] })

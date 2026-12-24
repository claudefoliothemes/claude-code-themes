// Felt Farm Live. A farm at dusk cut out of wool felt and sewn together by hand. The hills are laid
// one over another with blanket stitch along their edges, the fields are a patchwork, and the moon
// is a big button on four turns of thread. A red barn with a lit window stands beside the chat, a
// windmill turns on the far side, woolly clouds slide by on their threads, and sheep graze on the
// near hill and look up now and then. A pointer is a sewing lamp that rakes over the nap of the
// felt, and a press is a gust: the sails spin up, the clouds swing, and the sheep all jump.
// Everything sewn down is drawn once, with its height; the picture lights it and adds what moves.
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
const MOON_AT = -0.545
const MOON_UP = 0.815
const MILL_AT = 0.45
const MILL_UP = 0.555
const BARN_AT = 0.555
const nearHill = (x: number) => 0.155 + 0.165 * smoothstep(-0.2, -0.62, x) + 0.012 * sin(x * 9)
const rightHill = (x: number) => 0.13 + 0.16 * smoothstep(0.2, 0.6, x) + 0.01 * sin(x * 11 + 2)
// Trees: across, up (the foot), size, and kind (0 round, 1 pine).
const TREES = table([[-0.36, 0.33, 0.055, 0], [-0.3, 0.315, 0.042, 1], [-0.635, 0.44, 0.07, 1], [-0.58, 0.435, 0.055, 1], [-0.68, 0.43, 0.05, 0], [0.4, 0.262, 0.05, 1], [0.665, 0.285, 0.06, 0], [0.33, 0.35, 0.034, 0], [0.12, 0.37, 0.03, 1], [0.16, 0.372, 0.036, 1], [-0.12, 0.36, 0.03, 0]])
const PATCH = table([[0.5, 0.36, 0.1], [0.24, 0.31, 0.13], [0.34, 0.17, 0.24], [0.12, 0.3, 0.29], [0.45, 0.22, 0.12], [0.3, 0.35, 0.17]])

// xyz: color. w: height.
const sewn = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  const e = 0.9 * (p.px / size.y)
  let r = 0
  let g = 0
  let b = 0
  let h = 0
  // The nap of the wool: short hairs lying every way.
  const hair = noise(x * 210 + y * 60, y * 90 - x * 40) * 0.4 + noise(x * 80 - y * 50, y * 260 + x * 30) * 0.35 + noise(x * 420, y * 420) * 0.25
  const nap = 0.72 + 0.56 * hair
  const flat = (d: number, cr: number, cg: number, cb: number, high: number) => {
    const on = smoothstep(e, -e, d)
    r = mix(r, cr, on)
    g = mix(g, cg, on)
    b = mix(b, cb, on)
    h = mix(h, high, on)
  }
  // A piece of felt: thick, soft at its edge, hairy all over.
  const felt = (d: number, cr: number, cg: number, cb: number, high: number) => {
    const fuzzy = d + 0.0016 * (hair - 0.5)
    flat(fuzzy, cr * nap, cg * nap, cb * nap, high + 0.2 * smoothstep(0, 0.011, -fuzzy) + 0.07 * hair)
  }
  // Thread: a line `d` from here, cut into stitches by `along`.
  const thread = (d: number, along: number, cr: number, cg: number, cb: number) => {
    const f = abs(fract(along) - 0.5)
    if (f < 0.32) flat(max(d, (f - 0.3) * 0.012), cr, cg, cb, h + 0.12)
  }

  // The sky in three shades of blue, one sewn over another.
  felt(-0.1, 0.045, 0.06, 0.15, 0)
  const s1 = y - 0.83 - 0.035 * sin(x * 4.2 + 1)
  felt(s1, 0.07, 0.085, 0.215, 0.06)
  const s2 = y - 0.655 - 0.03 * sin(x * 5.1 + 2.6)
  felt(s2, 0.13, 0.12, 0.29, 0.12)
  const s3 = y - 0.53 - 0.02 * sin(x * 6.3 + 0.4)
  felt(s3, 0.26, 0.17, 0.33, 0.18)
  thread(abs(s1 + 0.009) - 0.0011, x / 0.017, 0.3, 0.34, 0.6)
  thread(abs(s2 + 0.009) - 0.0011, x / 0.017, 0.36, 0.36, 0.64)
  // Stars, each a cross stitch in yellow thread.
  const gx = floor(x / 0.072)
  const gy = floor(y / 0.072)
  const own = hash(gx + 50, gy + 7)
  if (own > 0.62 && y > 0.6) {
    const ox = (fract(x / 0.072) - 0.25 - 0.5 * fract(own * 91)) * 0.072
    const oy = (fract(y / 0.072) - 0.25 - 0.5 * fract(own * 57)) * 0.072
    const reach = 0.004 + 0.0045 * fract(own * 733)
    const cross = min(max(abs(ox) - 0.0009, abs(oy) - reach), max(abs(oy) - 0.0009, abs(ox) - reach))
    const slant = max(min(abs(ox + oy), abs(ox - oy)) * 0.707 - 0.0008, sqrt(ox * ox + oy * oy) - reach * 0.75)
    flat(min(cross, reach > 0.0065 ? slant : 1), 0.95, 0.78, 0.36, h + 0.14)
  }

  // The moon: a cream button with a turned rim, four holes, and thread across them.
  const mx = x - MOON_AT
  const my = y - MOON_UP
  const md = sqrt(mx * mx + my * my)
  flat(md - 0.088, 0.8, 0.72, 0.54, 0.62 + 0.1 * smoothstep(0.088, 0.078, md) - 0.16 * smoothstep(0.071, 0.064, md))
  if (md < 0.088) {
    const shine = 0.94 + 0.1 * noise(mx * 24 + 4, my * 60)
    r = r * shine
    g = g * shine
    b = b * shine
  }
  const hx = abs(mx) - 0.0195
  const hy = abs(my) - 0.0195
  flat(sqrt(hx * hx + hy * hy) - 0.0098, 0.12, 0.09, 0.09, 0.2)
  const strand = min(abs(mx - my), abs(mx + my)) * 0.707
  if (max(abs(mx), abs(my)) < 0.0205) flat(strand - 0.0058, 0.72 + 0.2 * sin((mx + my * 3) * 1500), 0.4 + 0.12 * sin((mx + my * 3) * 1500), 0.24, 0.92)

  // The far hills, and a patchwork of fields on the middle one, seams sewn in cream.
  const f1 = y - 0.475 - 0.035 * sin(x * 3.4 + 0.8) - 0.014 * sin(x * 8.7)
  felt(f1, 0.13, 0.19, 0.27, 0.3)
  if (f1 < 0 && f1 > -0.0135) thread(max(abs(fract(x / 0.015) - 0.5) * 0.015 - 0.001, -1), 0.5, 0.33, 0.45, 0.52)
  const f2 = y - 0.39 - 0.03 * sin(x * 4.6 + 2.4) - 0.012 * sin(x * 10.3 + 1)
  felt(f2, 0.15, 0.27, 0.22, 0.42)
  if (f2 < 0) {
    const qx = (x + (y - 0.3) * 0.7) / 0.135
    const qy = (y + 0.03 * sin(x * 5)) / 0.062
    const c = PATCH.at(mod(floor(qx) * 2 + floor(qy) * 3 + 60, 6))
    r = c.x * nap * 0.82
    g = c.y * nap * 0.82
    b = c.z * nap * 0.82
    const seam = min(min(fract(qx), 1 - fract(qx)) * 0.12, min(fract(qy), 1 - fract(qy)) * 0.062)
    h = h - 0.13 * smoothstep(0.006, 0, seam)
    // Rows of plowing on some of them.
    const isRow = mod(floor(qx) + floor(qy) + 40, 3) < 0.5
    if (isRow && seam > 0.008) h = h + 0.05 * sin((qy + qx * 0.3) * 48)
    const isAcross = min(fract(qx), 1 - fract(qx)) * 0.12 < min(fract(qy), 1 - fract(qy)) * 0.062
    thread(abs(seam - 0.0052) - 0.0009, (isAcross ? y : x) / 0.0115, 0.85, 0.78, 0.6)
    if (f2 > -0.0135) thread(max(abs(fract(x / 0.015) - 0.5) * 0.015 - 0.001, -1), 0.5, 0.8, 0.74, 0.56)
  }

  // Trees on trunks of brown felt, each made of two or three layers.
  for (const i of range(11)) {
    const t = TREES.at(i)
    const tx = x - t.x
    const ty = y - t.y
    felt(max(abs(tx) - t.z * 0.11, abs(ty - t.z * 0.3) - t.z * 0.5), 0.25, 0.14, 0.09, 0.5)
    if (t.w < 0.5) {
      const d = sqrt(tx * tx + (ty - t.z * 1.35) * (ty - t.z * 1.35)) - t.z * 0.72
      felt(d, 0.1, 0.24, 0.19, 0.56)
      const dx = tx + t.z * 0.12
      const dy = ty - t.z * 1.5
      const d2 = sqrt(dx * dx + dy * dy) - t.z * 0.42
      felt(d2, 0.17, 0.35, 0.24, 0.7)
      thread(abs(d + 0.0055) - 0.0009, (atan(ty - t.z * 1.35, tx) * t.z) / 0.011, 0.5, 0.65, 0.45)
    } else {
      for (const k of range(3)) {
        const up = ty - t.z * (0.5 + 0.52 * k)
        const d = max(abs(tx) * 0.86 + up * 0.52 - t.z * (0.46 - 0.075 * k), -up)
        felt(d, 0.06 + 0.02 * k, 0.21 + 0.035 * k, 0.2 + 0.02 * k, 0.56 + 0.08 * k)
        if (d < -0.002 && up < 0.0062) thread(abs(up - 0.0042) - 0.0008, tx / 0.0085, 0.45, 0.62, 0.52)
      }
    }
  }

  // The windmill's tower and cap. Its sails are added later.
  const wx = x - MILL_AT
  const wy = y - 0.36
  felt(max(abs(wx) - 0.036 + wy * 0.085, abs(wy - 0.09) - 0.1), 0.62, 0.52, 0.42, 0.62)
  if (abs(wy - 0.09) < 0.1) thread(abs(abs(wx) - 0.031 + wy * 0.085) - 0.0009, y / 0.0105, 0.36, 0.22, 0.16)
  felt(max(abs(wx) * 0.85 + (y - 0.55) * 0.9 - 0.03, 0.55 - y), 0.5, 0.17, 0.14, 0.74)
  felt(box(wx, y - 0.39, 0.0095, 0.019, 0.004), 0.3, 0.14, 0.1, 0.72)
  felt(box(wx, y - 0.475, 0.0075, 0.0085, 0.002), 0.98, 0.74, 0.3, 0.72)

  // Where the stream runs, which is also where the near hills meet.
  const mid = 0.02 + 0.085 * sin(y * 17 + 0.6) * (0.35 + y)
  // The near hills, darkest, with grass worked along the top in long stitches.
  const f3 = y - rightHill(x)
  if (x > mid) {
    felt(f3, 0.085, 0.2, 0.15, 0.8)
    if (f3 < 0 && f3 > -0.014) thread(max(abs(fract(x / 0.0145) - 0.5) * 0.0145 - 0.0011, -1), 0.5, 0.5, 0.68, 0.45)
  }
  const f4 = y - nearHill(x)
  if (x <= mid) {
    felt(f4, 0.1, 0.235, 0.16, 0.82)
    if (f4 < 0 && f4 > -0.014) thread(max(abs(fract(x / 0.0145) - 0.5) * 0.0145 - 0.0011, -1), 0.5, 0.55, 0.72, 0.45)
  }

  // A stream of blue ribbon winding down between the near hills.
  const bank = abs(x - mid) - 0.02 - 0.075 * (0.36 - y)
  if (y < 0.345) {
    flat(bank, 0.16, 0.36, 0.56, 0.86 + 0.03 * sin(y * 300 + x * 60))
    if (bank < -0.008) thread(abs(fract((y + 0.006 * sin(x * 60)) / 0.034) - 0.5) * 0.034 - 0.0009, x / 0.021 + floor(y / 0.034) * 0.5, 0.6, 0.78, 0.9)
    thread(abs(bank + 0.004) - 0.0009, y / 0.011, 0.55, 0.72, 0.85)
  }

  // The barn, with white tape round its doors, a lit window, and a silo beside it.
  const bx = x - BARN_AT
  const by = y - 0.262
  felt(max(abs(bx + 0.094) - 0.022, abs(by - 0.07) - 0.085), 0.5, 0.49, 0.5, 0.9)
  felt(max(sqrt((bx + 0.094) * (bx + 0.094) + (by - 0.153) * (by - 0.153)) - 0.0225, 0.153 - by), 0.3, 0.32, 0.38, 0.94)
  if (abs(bx + 0.094) < 0.0205 && by < 0.15 && by > -0.01) thread(abs(fract(by / 0.026) - 0.5) * 0.026 - 0.0009, bx / 0.0095, 0.26, 0.27, 0.32)
  const gable = 0.105 + 0.062 - abs(bx) * (abs(bx) > 0.045 ? 1.25 : 0.55) + (abs(bx) > 0.045 ? 0.0315 : 0)
  felt(max(abs(bx) - 0.078, max(-by - 0.012, by - gable)), 0.5, 0.085, 0.075, 0.98)
  if (abs(bx) < 0.092) felt(abs(by - gable - 0.002) - 0.0095, 0.2, 0.16, 0.2, 1.2)
  if (abs(bx) < 0.088) thread(abs(by - gable - 0.002) - 0.0009, bx / 0.0105, 0.62, 0.56, 0.6)
  const doorD = box(bx, by - 0.035, 0.035, 0.043, 0.002)
  felt(doorD, 0.42, 0.065, 0.06, 1.14)
  const inDoor = max(abs(bx) - 0.035, abs(by - 0.035) - 0.043)
  if (inDoor < 0) {
    const hx2 = abs(bx) - 0.0175
    const trim = min(min(0.0175 - abs(hx2), 0.043 - abs(by - 0.035)), abs(abs(by - 0.035) * 0.0175 - abs(hx2) * 0.043) / 0.0464)
    flat(trim - 0.0029, 0.82 * nap, 0.79 * nap, 0.74 * nap, 1.36)
  }
  felt(box(bx, by - 0.112, 0.0155, 0.0135, 0.002), 1.0, 0.72, 0.28, 1.14)
  flat(min(max(abs(bx) - 0.0012, abs(by - 0.112) - 0.0135), max(abs(by - 0.112) - 0.0012, abs(bx) - 0.0155)), 0.75, 0.72, 0.68, 1.38)
  flat(abs(box(bx, by - 0.112, 0.0165, 0.0145, 0.002)) - 0.0015, 0.8, 0.77, 0.72, 1.38)

  // A fence of white felt along the left hill.
  if (x < -0.33 && x > -0.7) {
    const line = nearHill(x) - 0.012
    const post = abs(fract((x + 0.7) / 0.046) - 0.5) * 0.046
    const pointed = y - line - 0.036 + max(post - 0.0015, 0) * 1.2
    felt(max(post - 0.0052, max(pointed, line - 0.014 - y)), 0.72, 0.7, 0.66, 1.0)
    felt(min(abs(y - line - 0.02) - 0.0034, abs(y - line - 0.004) - 0.0034), 0.7, 0.68, 0.64, 1.1)
    if (post < 0.0016) flat(min(abs(y - line - 0.02), abs(y - line - 0.004)) - 0.0016, 0.35, 0.3, 0.34, 1.36)
  }

  // Flowers in the foreground: five petals round a button.
  const cell = floor(x / 0.062)
  const pick = hash(cell + 77, 5)
  const fx = x - (cell + 0.3 + 0.4 * fract(pick * 37)) * 0.062
  const fy = y - 0.026 - 0.05 * fract(pick * 19) - 0.035 * smoothstep(0.25, 0.6, abs(x))
  if (pick > 0.32 && abs(x) > 0.16) {
    flat(max(abs(fx - 0.002 * sin(y * 200)) - 0.0013, max(fy, -fy - 0.06)), 0.3, 0.5, 0.3, 1.0)
    const fd = sqrt(fx * fx + fy * fy)
    const petals = fd - 0.0125 - 0.0045 * cos(atan(fy, fx) * 5)
    const kind = fract(pick * 71)
    felt(petals, kind < 0.33 ? 0.78 : kind < 0.66 ? 0.86 : 0.62, kind < 0.33 ? 0.34 : kind < 0.66 ? 0.76 : 0.42, kind < 0.33 ? 0.42 : kind < 0.66 ? 0.72 : 0.72, 1.05)
    flat(fd - 0.0053, 0.95, 0.72, 0.25, 1.4)
  }
  return vec4(r, g, b, h)
})

// x and y: which way a pointer's lamp lies, times its strength. z: its strength. w: the gust.
const lamp = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let lx = 0
  let ly = 0
  let power = 0
  let gust = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.05)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
    gust = max(gust, finger.down * (finger.age < 1.1 ? finger.age / 1.1 : 0))
  }
  return vec4(lx, ly, power, gust)
})
// How far a press has thrown the sails round: whole turns, so nothing jumps after.
const thrown = buffer({ size: [1, 1], float: 32 }, () => {
  let turned = 0
  for (const finger of pointers) turned = turned + finger.down * TAU * (1 - exp(-finger.age * 2.6))
  return vec4(turned, 0, 0, 1)
})

// A cloud of loose wool, five puffs in a row; below 0 inside.
const puffs = (x: number, y: number, s: number) => {
  let d = 9
  for (const k of range(5)) {
    const ox = x - (k - 2) * 0.034 * s
    const oy = y - (k === 2 ? 0.012 : k === 1 ? 0.007 : k === 3 ? 0.004 : -0.004) * s
    d = min(d, sqrt(ox * ox + oy * oy) - (k === 2 ? 0.034 : k === 0 || k === 4 ? 0.019 : 0.028) * s)
  }
  return d
}

const glass = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const soft = 0.8 * (p.px / size.y)
  const here = sewn.sample(vec2(u, v))
  let slopeX = sewn.sample(vec2(u + 1.2 / size.x, v)).w - sewn.sample(vec2(u - 1.2 / size.x, v)).w
  let slopeY = sewn.sample(vec2(u, v + 1.2 / size.y)).w - sewn.sample(vec2(u, v - 1.2 / size.y)).w
  const tall1 = sewn.sample(vec2(u - 0.0042, v + 0.008)).w
  const tall2 = sewn.sample(vec2(u - 0.0085, v + 0.016)).w
  let shade = 1 - 0.4 * smoothstep(0.08, 0.3, tall1 - here.w) - 0.25 * smoothstep(0.14, 0.45, tall2 - here.w)
  const work = lamp.sample(vec2(u, v))
  let r = here.x
  let g = here.y
  let b = here.z

  // Clouds on threads, sliding slowly across, with their shadows on the sky behind them.
  let cd = 9
  let cs = 9
  let line = 9
  for (const k of range(3)) {
    const s = 1.15 - 0.2 * k
    const across = mix(-1.15, 0.85, fract(time * (0.0045 + 0.0012 * k) + 0.18 + k * 0.39))
    const up = 0.86 - 0.075 * k + 0.004 * sin(time * 0.6 + k * 2)
    const ox = x - across - 0.02 * sin(work.w * TAU) * s
    const d = puffs(ox, v - up, s)
    cs = min(cs, puffs(ox - 0.007, v - up + 0.013, s))
    line = min(line, v > up ? min(abs(ox - 0.03 * s), abs(ox + 0.03 * s)) : 9)
    cd = min(cd, d)
  }
  const isSky = here.w < 0.62 && v > 0.56
  if (isSky) {
    shade = shade * (0.62 + 0.38 * smoothstep(-0.004, 0.008, cs))
    const on = smoothstep(0.0011 + soft, 0.0006, line)
    r = mix(r, 0.55, on * 0.55)
    g = mix(g, 0.55, on * 0.55)
    b = mix(b, 0.6, on * 0.55)
  }
  if (cd < 0.004 && v > 0.56) {
    const curl = noise(x * 170, v * 170) * 0.6 + noise(x * 60 + 9, v * 60) * 0.4
    const on = smoothstep(0.002, -0.002, cd + 0.005 * (curl - 0.5))
    const wool = 0.5 + 0.34 * curl
    r = mix(r, wool * 0.92, on)
    g = mix(g, wool * 0.93, on)
    b = mix(b, wool, on)
    const near = 1 - smoothstep(0, 0.02, -cd)
    slopeX = mix(slopeX, 0.35 * near * (hash(floor(x * 300), floor(v * 300)) - 0.4), on)
    slopeY = mix(slopeY, -0.1 * near, on)
    shade = mix(shade, 1, on)
  }

  // The sails: four frames of cream felt on a pin.
  const sx = x - MILL_AT
  const sy = v - MILL_UP
  const sd = sqrt(sx * sx + sy * sy)
  if (sd < 0.118) {
    const turn = time * 0.55 + thrown.at(vec2(0, 0)).x
    const c = cos(turn)
    const s = sin(turn)
    const ax = sx * c + sy * s
    const ay = sy * c - sx * s
    const lx = abs(ax) > abs(ay) ? abs(ax) : abs(ay)
    const ly = abs(ax) > abs(ay) ? ay * (ax > 0 ? 1 : -1) : ax * (ay > 0 ? -1 : 1)
    const arm = max(abs(ly) - 0.0028, lx - 0.112)
    const sail = max(abs(ly - 0.0125) - 0.0105, max(0.026 - lx, lx - 0.11))
    const nap = 0.78 + 0.44 * noise(ax * 260, ay * 260)
    const onSail = smoothstep(soft, -soft, sail)
    const isStitch = abs(sail + 0.0032) < 0.0009 && fract(lx / 0.009) < 0.6
    r = mix(r, isStitch ? 0.55 : 0.78 * nap, onSail)
    g = mix(g, isStitch ? 0.2 : 0.7 * nap, onSail)
    b = mix(b, isStitch ? 0.16 : 0.56 * nap, onSail)
    const onArm = smoothstep(soft, -soft, min(arm, sd - 0.0095))
    r = mix(r, 0.3, onArm)
    g = mix(g, 0.17, onArm)
    b = mix(b, 0.12, onArm)
    const any = max(onSail, onArm)
    shade = mix(shade, 1, any)
    slopeX = mix(slopeX, 0, any)
    slopeY = mix(slopeY, 0, any)
    const pin = smoothstep(0.005 + soft, 0.005 - soft, sd)
    r = mix(r, 0.9, pin)
    g = mix(g, 0.7, pin)
    b = mix(b, 0.3, pin)
  }

  // Sheep: four on the left, two on the right. Each grazes, lifts its head, and hops at a gust.
  const isLeft = x < 0
  const n = isLeft ? clamp(floor((x + 0.655) / 0.092), 0, 3) : clamp(floor((x - 0.33) / 0.1), 0, 1)
  const own = hash(n + 3, isLeft ? 5 : 9)
  const foot = isLeft ? nearHill(-0.609 + 0.092 * n) - 0.062 - 0.045 * own : rightHill(0.38 + 0.1 * n) - 0.07 - 0.02 * own
  const hopped = max(0, sin(clamp(work.w * 1.25 - 0.18 * own, 0, 1) * 3.14)) * 0.055
  const face = own > 0.5 ? 1 : -1
  const qx = (x - (isLeft ? -0.609 + 0.092 * n : 0.38 + 0.1 * n) - 0.012 * (own - 0.5)) * face
  const qy = v - foot - hopped
  if (abs(qx) < 0.062 && abs(qy - 0.02) < 0.06) {
    const graze = smoothstep(0.2, 0.6, sin(time * 0.5 + own * 20))
    const legs = max(min(abs(abs(qx + 0.002) - 0.015), abs(abs(qx + 0.002) - 0.009)) - 0.0024, max(-qy, qy - 0.016))
    const curl = noise(qx * 210 + own * 9, qy * 210)
    const body = sqrt(qx * qx * 0.62 + (qy - 0.027) * (qy - 0.027) * 1.25) - 0.021 - 0.0026 * cos(atan(qy - 0.027, qx * 0.8) * 11)
    const hx = qx - 0.026
    const hy = qy - mix(0.034, 0.013, graze)
    const head = sqrt(hx * hx * 1.15 + hy * hy * 0.8) - 0.0088
    const ear = max(abs(hx + 0.006) - 0.0052, abs(hy - 0.004) - 0.0022)
    // The shadow each leaves on the grass, farther off when it is up.
    const gy = v - foot + 0.004
    const under = exp(-(qx * qx) / 0.0007 - (gy * gy) / 0.00002) * (1 - hopped * 9)
    shade = shade * (1 - 0.5 * under)
    const onLegs = smoothstep(soft, -soft, legs)
    r = mix(r, 0.07, onLegs)
    g = mix(g, 0.06, onLegs)
    b = mix(b, 0.07, onLegs)
    const onBody = smoothstep(0.0014, -0.0014, body)
    const wool = (0.58 + 0.4 * curl) * (0.72 + 0.28 * smoothstep(0.008, 0.045, qy))
    r = mix(r, wool, onBody)
    g = mix(g, wool * 0.95, onBody)
    b = mix(b, wool * 0.86, onBody)
    const onHead = smoothstep(soft, -soft, min(head, ear))
    r = mix(r, 0.1, onHead)
    g = mix(g, 0.085, onHead)
    b = mix(b, 0.095, onHead)
    const eye = smoothstep(0.0017 + soft, 0.0017 - soft, sqrt((hx - 0.001) * (hx - 0.001) + (hy - 0.0025) * (hy - 0.0025)))
    r = mix(r, 0.95, eye)
    g = mix(g, 0.95, eye)
    b = mix(b, 0.92, eye)
    const any = max(max(onBody, onLegs), onHead)
    shade = mix(shade, 1, any)
    slopeX = slopeX * (1 - any)
    slopeY = slopeY * (1 - any)
  }

  // A soft lamp from the upper left, and a pointer's.
  const key = clamp(0.66 + 1.5 * (slopeX * 0.55 - slopeY * 0.8), 0.05, 2.2) * shade
  const rake = clamp(work.z * 0.75 - 2.4 * (slopeX * work.x + slopeY * work.y), 0, 2.6)
  const lit = key * 1.8 + rake * 1.05
  // The windows of the barn and the mill are lit from inside.
  const isLamp = here.x > 0.6 && here.z < here.x * 0.42 && here.y > here.x * 0.6 && here.w > 0.72 && v > 0.33 && v < 0.5 && x > 0.4
  const flick = 0.94 + 0.06 * sin(time * 2.7) * sin(time * 1.1)
  const wbx = x - BARN_AT
  const wby = v - 0.374
  const glow = 0.5 * exp(-(wbx * wbx + wby * wby) / 0.0032) * flick
  r = r * (lit + (isLamp ? 1.1 * flick : 0)) + glow * 0.3
  g = g * (lit + (isLamp ? 0.95 * flick : 0)) + glow * 0.17
  b = b * (lit * 1.05 + (isLamp ? 0.6 * flick : 0)) + glow * 0.05

  const calm = 1 - 0.55 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.6 * (ex * ex + ey * ey))
  r = 1 - exp(-r * 1.35)
  g = 1 - exp(-g * 1.35)
  b = 1 - exp(-b * 1.35)
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [sewn, lamp, thrown, glass] })

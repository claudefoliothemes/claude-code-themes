// Old Library Live. A reading room late on a wet night. Tall oak cases stand on both sides of the
// chat, packed with leather and cloth, gold bands on their spines, with a ladder on its rail and a
// cat asleep on one shelf. Between them a tall arched window holds back the rain, and under it is a
// desk with an open book, a stack of others, and a brass lamp with a green shade. Candles burn here
// and there on the shelves, their light moving over the spines, and dust hangs in it. A pointer
// carries a candle of its own along the shelves, and a press sends a breath of wind through the
// room: every flame leans and flares, and the dust flies up.
// The room is drawn once, with its height; the picture lights it.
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
const oval = (x: number, y: number, w: number, h: number) => (sqrt((x * x) / (w * w) + (y * y) / (h * h)) - 1) * min(w, h)

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
const SHELF = 0.148
const FLOOR = 0.085
// Leather and cloth.
const CLOTH = table([[0.36, 0.09, 0.07], [0.09, 0.2, 0.15], [0.1, 0.13, 0.27], [0.4, 0.24, 0.1], [0.24, 0.13, 0.08], [0.46, 0.36, 0.2], [0.19, 0.08, 0.16], [0.13, 0.17, 0.18]])
// Candles: across, up (their shelf), and height.
const CANDLES = table([[-0.62, 0.529, 0.05], [-0.415, 0.825, 0.04], [0.42, 0.529, 0.046], [0.632, 0.233, 0.052], [0.255, 0.258, 0.05], [0.29, 0.258, 0.03]])
const LAMP_AT = -0.2
const LAMP_UP = 0.355

// The window's glass: a tall arch of small panes. Below 0 inside.
const arch = (x: number, y: number, w: number) => (y > 0.76 ? sqrt(x * x + (y - 0.76) * (y - 0.76)) - w : max(abs(x) - w, 0.4 - y))

// xyz: color. w: height; -1 where there is open window.
const room = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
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
  const oak = 0.75 + 0.35 * noise(x * 9, y * 60) + 0.2 * noise(x * 40, y * 260)

  // Paneled wall round the window, then the window itself.
  const panel = box(fract((x + 0.09) / 0.18) * 0.18 - 0.09, y - 0.27, 0.075, 0.095, 0.004)
  r = 0.15 * oak
  g = 0.085 * oak
  b = 0.05 * oak
  h = 0.2 + 0.1 * smoothstep(0.004, -0.004, panel) - 0.1 * smoothstep(0.012, 0.004, panel) * smoothstep(-0.012, -0.004, panel)
  put(arch(x, y, 0.225), 0.2 * oak, 0.115 * oak, 0.065 * oak, 0.4)
  put(arch(x, y, 0.2), 0.11 * oak, 0.062 * oak, 0.036 * oak, 0.3)
  const pane = arch(x, y, 0.19)
  if (pane < 0) {
    const barX = abs(fract(x / 0.0475 + 0.5) - 0.5) * 0.0475
    const barY = abs(fract((y - 0.4) / 0.06) - 0.5) * 0.06
    const isBar = min(0.02375 - barX, 0.03 - barY) < 0.0022
    const cloud = noise(x * 5, y * 7) * 0.6 + noise(x * 13, y * 15) * 0.4
    const tree = 0.47 + 0.11 * noise(x * 14 + 3, 1) + 0.05 * noise(x * 60, 2) + 0.03 * noise(x * 170, 4)
    const inTree = smoothstep(0.004, -0.004, y - tree)
    r = isBar ? 0.1 : mix(0.05 + 0.055 * cloud, 0.022, inTree)
    g = isBar ? 0.06 : mix(0.085 + 0.09 * cloud, 0.036, inTree)
    b = isBar ? 0.036 : mix(0.155 + 0.15 * cloud, 0.06, inTree)
    h = isBar ? 0.3 : -1
  }
  put(box(x, y - 0.392, 0.25, 0.011, 0.003), 0.26 * oak, 0.15 * oak, 0.085 * oak, 0.55)

  // Two cases. Every shelf is a row of spines, no two alike.
  const side = x < 0 ? -1 : 1
  const cx = abs(x) - 0.335
  if (cx > 0) {
    const row = floor((y - FLOOR) / SHELF)
    const up = (y - FLOOR) - row * SHELF
    r = 0.035
    g = 0.02
    b = 0.013
    h = -0.1
    if (row >= 0) {
      const at = (cx * 100) / 1.45
      const n0 = floor(at)
      // Each boundary between books is pushed a little one way or the other.
      const seam0 = n0 + 0.55 * (hash(n0, row * 7 + side) - 0.5)
      const seam1 = n0 + 1 + 0.55 * (hash(n0 + 1, row * 7 + side) - 0.5)
      const n = at < seam0 ? n0 - 1 : at > seam1 ? n0 + 1 : n0
      const a = n + 0.55 * (hash(n, row * 7 + side) - 0.5)
      const z = n + 1 + 0.55 * (hash(n + 1, row * 7 + side) - 0.5)
      const own = hash(n + 31, row * 13 + side * 3)
      const own2 = hash(n + 7, row * 5 + side * 11)
      const tall = 0.082 + 0.036 * own
      const f = (at - a) / (z - a)
      const mid = (a + z) * 0.5
      const across = (at - mid) * 0.0145
      const half = (z - a) * 0.5 * 0.0145 - 0.0006
      // Room left on some shelves for a candle, the cat, and a small globe.
      const isGap = (side < 0 && row === 3 && cx > 0.255 && cx < 0.318) || (side < 0 && row === 5 && cx > 0.045 && cx < 0.115) || (side > 0 && row === 3 && cx > 0.05 && cx < 0.12) || (side > 0 && row === 1 && cx > 0.262 && cx < 0.33) || (side > 0 && row === 4 && cx > 0.1 && cx < 0.235) || (side < 0 && row === 1 && cx > 0.1 && cx < 0.2) || own2 > 0.94
      if (!isGap && up > 0.011) {
        const c = CLOTH.at(floor(own2 * 8.5))
        const worn = 0.75 + 0.4 * noise(x * 160, y * 34 + n) + 0.25 * own
        const d = max(abs(across) - half, up - 0.011 - tall)
        const round = sqrt(max(1 - (2 * f - 1) * (2 * f - 1) * 0.92, 0))
        put(d, c.x * worn, c.y * worn, c.z * worn, 0.18 + 0.3 * round + 0.1 * own)
        // Raised bands, gilded lines, and a label.
        const k = (up - 0.011) / tall
        const kind = floor(own * 4.99)
        const line = min(min(abs(k - 0.13), abs(k - 0.87)), kind > 2 ? min(abs(k - 0.3), abs(k - 0.7)) : 1)
        if (d < -0.0005 && line * tall < 0.0011) put(-0.01, 0.78, 0.55, 0.22, 0.24 + 0.3 * round)
        if (d < -0.001 && kind === 1 && abs(k - 0.64) < 0.09) put(-0.01, 0.55, 0.42, 0.24, 0.2 + 0.3 * round)
        if (d < -0.0022 && kind === 1 && abs(k - 0.64) < 0.05 && fract(k * 46) < 0.4) put(-0.01, 0.16, 0.1, 0.05, 0.2 + 0.3 * round)
        if (d < -0.002 && kind === 4 && abs(k - 0.5) * tall < 0.006 - abs(across)) put(-0.01, 0.8, 0.57, 0.24, 0.25 + 0.3 * round)
      }
      // The boards, molded along the front, and the uprights with grooves cut in them.
      put(abs(up - 0.0035) - 0.0065, 0.34 * oak, 0.19 * oak, 0.1 * oak, 0.62 - 0.12 * smoothstep(0.003, 0.0065, abs(up - 0.0035)))
    }
    const post = cx < 0.02 ? cx - 0.009 : 9
    if (post < 9) put(abs(post) - 0.013, 0.33 * oak, 0.185 * oak, 0.1 * oak, 0.78 - 0.16 * smoothstep(0.35, 0.15, abs(fract(cx / 0.0065) - 0.5)))
  }
  // The foot of the cases, and the floor: long boards.
  if (y < FLOOR - 0.0) {
    const isCase = cx > -0.012
    const plank = fract((x + 0.02 * floor(y / 0.03)) / 0.3 + 0.37 * floor(y / 0.028))
    r = (isCase ? 0.27 : 0.16) * oak
    g = (isCase ? 0.15 : 0.088) * oak
    b = (isCase ? 0.08 : 0.05) * oak
    h = isCase ? 0.7 : 0.1 - 0.1 * smoothstep(0.0025, 0.0008, min(fract(y / 0.028) * 0.028, plank * 0.3))
    if (isCase) h = h - 0.12 * smoothstep(0.004, 0.001, abs(box(fract(cx / 0.11) * 0.11 - 0.055, y - 0.042, 0.043, 0.024, 0.003)))
  }

  // A ladder on its rail, leaning on the left case.
  if (x < -0.33) put(abs(y - 0.94) - 0.0045, 0.62, 0.44, 0.2, 1.1)
  const lx = x + 0.51 + 0.07 * (y - 0.5)
  if (y < 0.965 && y > 0.02) {
    const rung = abs(fract(y / 0.062) - 0.5) * 0.062
    if (abs(lx) < 0.043) put(rung - 0.0042, 0.46 * oak, 0.27 * oak, 0.14 * oak, 1.1 + 0.1 * sqrt(max(1 - (rung / 0.0042) * (rung / 0.0042), 0)))
    put(abs(abs(lx) - 0.043) - 0.0062, 0.44 * oak, 0.255 * oak, 0.13 * oak, 1.25 + 0.12 * sqrt(max(1 - ((abs(lx) - 0.043) / 0.0062) * ((abs(lx) - 0.043) / 0.0062), 0)))
  }

  // A cat asleep on the right case: a loaf of gray with its tail let down over the edge.
  const kx = x - 0.505
  const ky = y - (FLOOR + SHELF * 4 + 0.01)
  const fur = 0.8 + 0.4 * noise(x * 300, y * 220)
  const ribs = 0.85 + 0.25 * smoothstep(0.2, 0.5, abs(fract((kx + ky * 0.4) / 0.017) - 0.5))
  put(oval(kx + 0.006, ky - 0.03, 0.052, 0.031), 0.3 * fur * ribs, 0.27 * fur * ribs, 0.25 * fur * ribs, 0.75 + 0.35 * sqrt(max(1 - (kx * kx) / 0.0028 - ((ky - 0.03) * (ky - 0.03)) / 0.001, 0)))
  const hd = oval(kx + 0.05, ky - 0.026, 0.0235, 0.0195)
  const ear = max(abs(abs(kx + 0.05) - 0.0135) - (0.0095 - (ky - 0.04) * 0.7), max(0.036 - ky, ky - 0.054))
  put(min(hd, ear), 0.33 * fur, 0.295 * fur, 0.27 * fur, 1.12)
  put(max(abs(abs(kx + 0.05) - 0.009) - 0.0042, abs(ky - 0.026 + 0.12 * (abs(abs(kx + 0.05) - 0.009))) - 0.0009), 0.05, 0.04, 0.04, 1.08)
  put(oval(kx + 0.05, ky - 0.0195, 0.0026, 0.0017), 0.5, 0.25, 0.24, 1.14)
  const tail = max(abs(kx - 0.044 - 0.006 * sin(ky * 60)) - 0.0062, abs(ky + 0.012) - 0.036)
  const ringed = fur * (fract(ky * 62) < 0.5 ? 1.05 : 0.8)
  put(tail, 0.29 * ringed, 0.26 * ringed, 0.24 * ringed, 1.1)

  // A small globe on the left case.
  const gx = x + 0.485
  const gy = y - (FLOOR + SHELF + 0.066)
  const gd = sqrt(gx * gx + gy * gy)
  put(max(abs(gx) - 0.018, abs(gy + 0.052) - 0.004), 0.42 * oak, 0.25 * oak, 0.12 * oak, 0.8)
  put(max(abs(gx) - 0.004, abs(gy + 0.043) - 0.008), 0.6, 0.42, 0.2, 0.8)
  const lands = smoothstep(0.48, 0.54, noise(gx * 70 + 5, gy * 70 + 2) * 0.7 + noise(gx * 160, gy * 160) * 0.3)
  put(gd - 0.036, mix(0.13, 0.46, lands), mix(0.25, 0.36, lands), mix(0.28, 0.17, lands), 0.7 + 0.4 * sqrt(max(1 - (gd / 0.036) * (gd / 0.036), 0)))
  if (gx * 0.4 + gy > -0.03) put(abs(gd - 0.0405) - 0.0014, 0.7, 0.5, 0.22, 1.2)

  // The desk under the window, and what is on it.
  put(box(x, y - 0.24, 0.33, 0.014, 0.004), 0.37 * oak, 0.2 * oak, 0.105 * oak, 1.0)
  put(box(x, y - 0.187, 0.305, 0.04, 0.004), 0.26 * oak, 0.145 * oak, 0.078 * oak, 0.85)
  for (const k of [-1, 0, 1]) {
    const d = box(x - 0.2 * k, y - 0.187, 0.088, 0.028, 0.003)
    if (d < 0.004) h = h - 0.14 * smoothstep(0.004, 0.001, abs(d))
    const nob = sqrt((x - 0.2 * k) * (x - 0.2 * k) + (y - 0.187) * (y - 0.187))
    put(nob - 0.0068, 0.68, 0.48, 0.2, 1.05)
  }
  for (const k of [-1, 1]) put(box(x - 0.27 * k, y - 0.075, 0.017, 0.075, 0.003), 0.25 * oak, 0.14 * oak, 0.075 * oak, 0.8)
  // An open book.
  const ox = x - 0.03
  const lift = 0.018 * sqrt(max(1 - (abs(ox) - 0.034) * (abs(ox) - 0.034) / 0.0019, 0))
  put(max(abs(ox) - 0.077, abs(y - 0.257) - 0.0035), 0.32, 0.1, 0.07, 1.05)
  put(max(abs(ox) - 0.073, max(0.258 - y, y - 0.262 - lift)), 0.72, 0.63, 0.46, 1.15 + 0.15 * smoothstep(0, 0.02, abs(ox)))
  if (abs(ox) < 0.066 && abs(ox) > 0.008 && y > 0.2645 && y < 0.26 + lift && fract(y / 0.0038) < 0.36) put(-0.01, 0.4, 0.33, 0.24, 1.2)
  // Three more in a stack.
  for (const k of range(3)) {
    const c = CLOTH.at(k * 2 + 1)
    const d = box(x - (0.165 + 0.004 * (k - 1)), y - (0.2645 + 0.0205 * k), 0.05 - 0.004 * k, 0.0098, 0.002)
    put(d, c.x * 1.2, c.y * 1.2, c.z * 1.2, 1.1)
    if (d < -0.002 && x > 0.127) put(abs(abs(x - 0.165) - 0.032) - 0.0016, 0.75, 0.53, 0.22, 1.14)
  }
  // The lamp: a brass foot and stem, and a green glass shade.
  const qx = x - LAMP_AT
  put(max(abs(qx) - 0.028, abs(y - 0.257) - 0.0045), 0.7, 0.5, 0.22, 1.1)
  put(max(abs(qx) - 0.0034, abs(y - 0.3) - 0.045), 0.72, 0.52, 0.23, 1.15)
  const shadeY = y - LAMP_UP
  put(max(abs(qx) - 0.062 + 0.35 * max(shadeY, 0) * 1.4, max(-shadeY, shadeY - 0.03)), 0.03, 0.34, 0.17, 1.15 + 0.25 * sqrt(max(1 - (shadeY - 0.01) * (shadeY - 0.01) / 0.0009, 0)))
  put(max(abs(qx) - 0.063, abs(shadeY) - 0.002), 0.72, 0.52, 0.23, 1.4)
  put(max(abs(qx) - 0.008, abs(shadeY - 0.034) - 0.005), 0.72, 0.52, 0.23, 1.3)

  // Candles, in brass dishes.
  for (const i of range(6)) {
    const c = CANDLES.at(i)
    const ax = x - c.x
    const foot = c.y + 0.012
    put(max(abs(ax) - 0.0145, abs(y - foot - 0.002) - 0.0024), 0.66, 0.47, 0.2, 1.05)
    const drip = 0.0018 * noise(x * 420, i)
    const d = max(abs(ax) - 0.0072 - drip * smoothstep(c.z, 0, y - foot), max(foot + 0.003 - y, y - foot - c.z))
    put(d, 0.72, 0.62, 0.45, 1.1 + 0.2 * sqrt(max(1 - (ax / 0.0074) * (ax / 0.0074), 0)))
  }
  return vec4(r, g, b, h)
})

// The room's light, coarsely: which way it comes from in x and y, times its strength, and its
// strength in z, from every candle, the lamp, and a pointer. w: how hard a press's wind is blowing.
const light = buffer({ scale: 0.2, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  let wind = 0
  for (const finger of pointers) wind = max(wind, finger.down * smoothstep(0, 0.12, finger.age) * exp(-finger.age * 1.5))
  let lx = 0
  let ly = 0
  let power = 0
  for (const i of range(6)) {
    const c = CANDLES.at(i)
    const live = 0.84 + 0.1 * sin(time * (6.1 + i) + i * 2.4) + 0.06 * sin(time * 13.7 + i * 5) + 0.45 * wind * sin(time * 21 + i * 3)
    const dx = c.x - x
    const dy = c.y + c.z + 0.032 - y
    const d2 = dx * dx + dy * dy
    const near = (live * 0.0085) / (d2 + 0.0062)
    const far = sqrt(d2 + 0.0016)
    lx = lx + (dx / far) * near
    ly = ly + (dy / far) * near
    power = power + near
  }
  // The lamp throws most of its light down on the desk.
  const qx = LAMP_AT - x
  const qy = LAMP_UP - y
  const q2 = qx * qx + qy * qy
  const down = (0.0125 / (q2 + 0.006)) * (qy > -0.002 ? smoothstep(-0.2, 0.7, qy / sqrt(q2 + 0.0001)) : 0.12)
  lx = lx + (qx / sqrt(q2 + 0.002)) * down
  ly = ly + (qy / sqrt(q2 + 0.002)) * down
  power = power + down
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - y
    const d2 = dx * dx + dy * dy
    const near = (here * 0.013) / (d2 + 0.009)
    lx = lx + (dx / sqrt(d2 + 0.002)) * near
    ly = ly + (dy / sqrt(d2 + 0.002)) * near
    power = power + near
  }
  return vec4(lx, ly, power, wind)
})

const glass = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const here = room.sample(vec2(u, v))
  const slopeX = room.sample(vec2(u + 1.2 / size.x, v)).w - room.sample(vec2(u - 1.2 / size.x, v)).w
  const slopeY = room.sample(vec2(u, v + 1.2 / size.y)).w - room.sample(vec2(u, v - 1.2 / size.y)).w
  const lit = light.sample(vec2(u, v))
  const wind = lit.w
  // What stands between here and the light throws a shadow.
  const ax = clamp(lit.x / (lit.z + 0.05), -1, 1)
  const ay = clamp(lit.y / (lit.z + 0.05), -1, 1)
  const tall = room.sample(vec2(u + (ax * 0.012) / wide, v + ay * 0.012)).w
  const shade = 1 - 0.5 * smoothstep(0.12, 0.55, tall - here.w)
  const warm = clamp(lit.z - 1.5 * (slopeX * lit.x + slopeY * lit.y), 0, 5) * shade
  // A little cool light from the window, and a little from nowhere so the dark keeps its shapes.
  const cool = 0.5 * exp(-(x * x + (v - 0.3) * (v - 0.3)) / 0.09) * clamp(0.7 + 1.2 * slopeY, 0, 2)
  const dim = clamp(0.6 + 1.1 * (slopeX * 0.5 - slopeY * 0.8), 0, 2)
  let r = here.x * (warm * 1.9 + cool * 0.35 + dim * 0.42)
  let g = here.y * (warm * 1.42 + cool * 0.5 + dim * 0.42)
  let b = here.z * (warm * 0.86 + cool * 0.95 + dim * 0.56)

  // Out of the window: night, bare trees, and rain running down the glass.
  if (here.w < -0.5) {
    r = here.x
    g = here.y
    b = here.z
    // Drops: each column has one that hangs, then runs, leaving a trail.
    const col = floor(x / 0.0068)
    const own = hash(col + 40, 3)
    const fall = fract(v * 1.6 + time * (0.1 + 0.22 * own) + own * 9)
    const cx = fract(x / 0.0068) - 0.5 - 0.25 * sin(v * 60 + own * 30)
    const trail = own > 0.35 ? smoothstep(0.32, 0.05, abs(cx)) * smoothstep(0.42, 0.02, fall) : 0
    const bead = own > 0.35 ? smoothstep(0.42, 0.1, abs(cx)) * smoothstep(0.02, 0.005, abs(fall - 0.012)) : 0
    r = r + trail * 0.035 + bead * 0.16
    g = g + trail * 0.05 + bead * 0.19
    b = b + trail * 0.08 + bead * 0.24
    // The room's candles, faint in the glass.
    r = r + 0.05 * lit.z
    g = g + 0.03 * lit.z
    b = b + 0.012 * lit.z
  }

  // The lamp's shade, lit from inside.
  const qx = x - LAMP_AT
  const qy = v - LAMP_UP
  if (abs(qx) < 0.062 && qy > 0 && qy < 0.03 && here.y > here.x * 2) {
    const inner = exp(-(qx * qx) / 0.0011) * (1.1 - qy * 20)
    r = r + 0.1 * inner
    g = g + 0.72 * inner
    b = b + 0.3 * inner
  }
  const pool = exp(-(qx * qx) / 0.0009 - (qy * qy) / 0.00003)
  r = r + pool * 1.1
  g = g + pool * 0.85
  b = b + pool * 0.45

  // The nearest candle's flame and the glow round it.
  const fi = x < -0.33 ? (v > 0.7 ? 1 : 0) : x < 0.335 ? (x > 0.2725 ? 5 : 4) : x > 0.53 ? 3 : 2
  const near = CANDLES.at(fi)
  const fx = x - near.x
  const fy = v - (near.y + near.z + 0.016)
  const live = 0.9 + 0.1 * sin(time * (6.1 + fi) + fi * 2.4)
  const lean = (0.0016 * sin(time * 2.3 + fi * 1.9) + 0.016 * wind * (0.7 + 0.3 * sin(time * 19 + fi))) * clamp(fy / 0.02, 0, 2)
  const rise = fy > 0.006 ? 1 - (fy - 0.006) / (0.023 * live) : 1 - (0.006 - fy) / 0.008
  const flame = rise > 0 ? smoothstep(0.0058 * sqrt(rise), 0.0026 * rise, abs(fx - lean)) : 0
  const halo = 0.55 * exp(-(fx * fx + fy * fy) / 0.0006) + 0.12 * exp(-(fx * fx + fy * fy) / 0.006)
  r = mix(r + halo * 0.9, 3.2, flame)
  g = mix(g + halo * 0.5, 2.0, flame)
  b = mix(b + halo * 0.16, 0.8, flame)

  // Dust, bright where the light is.
  const rush = v - time * 0.007
  const mx = floor(x * 40)
  const my = floor(rush * 40)
  const pick = hash(mx + 9, my + 21)
  const px = fract(x * 40) - 0.5 - 0.3 * sin(time * 0.5 + pick * 40)
  const py = fract(rush * 40) - 0.5 - 0.3 * cos(time * 0.4 + pick * 70)
  const mote = pick > 0.84 - 0.4 * wind && here.w > -0.5 ? smoothstep(0.007, 0, px * px + py * py) * (0.4 + 0.6 * sin(time * 0.8 + pick * 300) * sin(time * 0.8 + pick * 300)) * min(lit.z, 1.4) : 0
  r = r + mote * 0.7
  g = g + mote * 0.5
  b = b + mote * 0.28

  const calm = 1 - 0.55 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.7 * (ex * ex + ey * ey))
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.014
  r = 1 - exp(-r * 1.35)
  g = 1 - exp(-g * 1.35)
  b = 1 - exp(-b * 1.35)
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [room, light, glass] })

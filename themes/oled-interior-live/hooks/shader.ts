// OLED Interior Live. An OLED screen has no lamp behind it: every pixel makes its own light, and one
// that is off is clear. So this window is the panel itself, mostly off, with the inside of the
// monitor showing through. Behind the glass everything is black graphite sheet and copper: heat
// pipes that rise from a polished block through a stack of fins on one side of the chat, a black
// main board with gold traces under a copper shield on the other, a thin blower turning below it,
// and a long driver board with wide silver cables that fold down to the panel's edge. In front, a
// slow band of color drifts by, drawn by the pixels themselves, big enough here to see each red and
// blue diamond and each small green one between. A pointer lights the pixels round it, and a press
// sends a ring of them out across the glass.
// The inside is drawn once, with its height; the picture lights it by the pixels' own glow.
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
const BLOCK_AT = -0.52
const BLOCK_UP = 0.4
const BLOWER_AT = 0.522
const BLOWER_UP = 0.218
const BLOWER = 0.08
const CHIPS = table([[0.425, 0.785, 0.022, 0.03], [0.48, 0.785, 0.022, 0.03], [0.6, 0.79, 0.017, 0.017], [0.425, 0.45, 0.02, 0.02], [0.5, 0.435, 0.024, 0.013], [-0.1, 0.222, 0.026, 0.017], [0.04, 0.222, 0.036, 0.019], [0.17, 0.222, 0.015, 0.012], [-0.2, 0.222, 0.014, 0.014]])
const SCREWS = table([[0.392, 0.847], [0.632, 0.847], [0.392, 0.383], [0.632, 0.383], [-0.285, 0.222], [0.285, 0.222], [-0.63, 0.253], [-0.41, 0.253], [-0.63, 0.107], [-0.41, 0.107], [-0.17, 0.72], [0.17, 0.72], [-0.17, 0.42], [0.17, 0.42]])

// Where heat pipe k is across, at height y: together at the block, spread through the fins.
const pipeAt = (k: number, y: number) => BLOCK_AT + (k - 1.5) * (0.026 + 0.03 * smoothstep(0.47, 0.6, y))

// xyz: color. w: height.
const inside = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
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

  // Graphite sheet: soft black, faintly creased, pressed with a honeycomb, its edges taped down
  // with copper foil.
  const crease = noise(x * 7 + y * 3, y * 9) * 0.6 + noise(x * 21, y * 17) * 0.4
  r = 0.062 + 0.03 * crease
  g = 0.064 + 0.03 * crease
  b = 0.074 + 0.032 * crease
  h = 0.04 + 0.05 * crease
  const hx = x / 0.034
  const hy = y / 0.0294
  const row = floor(hy + 0.5)
  const cellX = fract(hx + 0.5 * mod(row, 2)) - 0.5
  const cellY = hy - row
  const comb = max(abs(cellX), abs(cellX) * 0.5 + abs(cellY) * 0.866 * 0.866)
  h = h + 0.07 * smoothstep(0.5, 0.4, comb)
  const foil = 0.85 + 0.3 * noise(x * 40, y * 40)
  put(abs(y - 0.925) - 0.012, 0.5 * foil, 0.27 * foil, 0.14 * foil, 0.16 + 0.05 * noise(x * 60, y * 90))
  put(abs(y - 0.305) - 0.008, 0.5 * foil, 0.27 * foil, 0.14 * foil, 0.16 + 0.05 * noise(x * 60, y * 90))
  // The plate for the stand, a shallow ring.
  h = h + 0.12 * smoothstep(0.012, 0.003, abs(box(x, y - 0.57, 0.215, 0.2, 0.05)))

  // The stack of fins, thin plates edge on, and four copper pipes up through it.
  const fx = x - BLOCK_AT
  const fy = y - 0.722
  const fin = smoothstep(0.24, 0.42, abs(fract(fy / 0.0098) - 0.5))
  put(box(fx, fy, 0.121, 0.142, 0.004), 0.12 + 0.24 * fin, 0.122 + 0.245 * fin, 0.135 + 0.27 * fin, 0.35 + 0.42 * fin)
  put(box(fx, fy - 0.148, 0.125, 0.007, 0.003), 0.3, 0.305, 0.33, 0.95)
  if (y > 0.385 && y < 0.905) {
    for (const k of range(4)) {
      const off = (x - pipeAt(k, y)) / 0.0092
      const round = sqrt(max(1 - off * off, 0))
      const inFins = y > 0.58 && y < 0.865
      // Where a pipe goes through a fin there is a small collar.
      const collar = inFins ? 0.75 + 0.25 * fin : 1
      put((abs(off) - 1) * 0.0092, 0.78 * collar, 0.4 * collar, 0.21 * collar, 0.5 + 0.5 * round)
      const cap = (y - 0.897) / 0.0092
      if (cap > 0) put((sqrt(off * off + cap * cap) - 1) * 0.0092, 0.78, 0.4, 0.21, 0.5 + 0.5 * sqrt(max(1 - off * off - cap * cap, 0)))
    }
  }
  // The block: copper, turned on a lathe so it shines in arcs, held by four sprung screws.
  const bx = x - BLOCK_AT
  const by = y - BLOCK_UP
  put(box(bx, by, 0.105, 0.075, 0.008), 0.2, 0.205, 0.225, 0.5)
  const turned = sqrt(bx * bx + (by + 0.3) * (by + 0.3))
  const polish = 0.86 + 0.28 * noise(turned * 520, 3)
  put(box(bx, by, 0.074, 0.058, 0.006), 0.74 * polish, 0.38 * polish, 0.2 * polish, 0.78 + 0.05 * noise(turned * 520, 3))
  put(abs(box(bx, by, 0.052, 0.036, 0.004)) - 0.0012, 0.36, 0.17, 0.08, 0.7)
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const d = sqrt((bx - 0.09 * sx) * (bx - 0.09 * sx) + (by - 0.06 * sy) * (by - 0.06 * sy))
      put(d - 0.0115, 0.36 + 0.2 * sin(d * 2400), 0.365 + 0.2 * sin(d * 2400), 0.4 + 0.2 * sin(d * 2400), 0.85)
      put(d - 0.0062, 0.5, 0.505, 0.54, 1)
    }
  }

  // Boards: black laminate with gold traces. The main board, the power board, and the driver board.
  const main = box(x - 0.512, y - 0.615, 0.132, 0.245, 0.005)
  const power = box(x + 0.52, y - 0.18, 0.122, 0.086, 0.005)
  const drive = box(x, y - 0.222, 0.3, 0.036, 0.004)
  const edgeBar = box(x, y - 0.045, 0.75, 0.014, 0.003)
  put(main, 0.042, 0.044, 0.055, 0.2)
  put(power, 0.042, 0.044, 0.055, 0.2)
  put(drive, 0.042, 0.044, 0.055, 0.2)
  put(edgeBar, 0.045, 0.047, 0.058, 0.18)
  const board = min(min(main, power), drive)
  if (board < -0.005) {
    const strip = floor(y / 0.082)
    const jog = 0.031 * strip - clamp(mod(y, 0.082) - 0.055, 0, 0.012)
    const line = (x + jog) / 0.0056
    const lane = floor(line)
    const t = smoothstep(0.32, 0.15, abs(fract(line) - 0.5))
    if (hash(floor(lane / 6), strip + 13) > 0.4 && hash(lane, 17) > 0.2) {
      r = mix(r, 0.34, t)
      g = mix(g, 0.235, t)
      b = mix(b, 0.09, t)
    }
    const vx = fract(x / 0.012) - 0.5
    const vy = fract(y / 0.012) - 0.5
    if (hash(floor(x / 0.012) + 5, floor(y / 0.012) + 29) > 0.84) put((sqrt(vx * vx + vy * vy) - 0.18) * 0.012, 0.78, 0.55, 0.2, 0.21)
    const pick = hash(floor(x / 0.0165) + 60, floor(y / 0.0125) + 17)
    if (pick > 0.66 && board < -0.012) {
      const qx = (fract(x / 0.0165) - 0.5) * 0.0165
      const qy = (fract(y / 0.0125) - 0.5) * 0.0125
      const isUp = fract(pick * 77) > 0.6
      const lx = isUp ? qy : qx
      const isEnd = abs(lx) > 0.0028
      put(box(lx, isUp ? qx : qy, 0.0044, 0.0024, 0.0004), isEnd ? 0.56 : 0.07, isEnd ? 0.55 : 0.065, isEnd ? 0.54 : 0.065, 0.29)
    }
  }
  // A gold border runs round each board.
  put(abs(main + 0.0045) - 0.0008, 0.55, 0.38, 0.14, 0.21)
  put(abs(power + 0.0045) - 0.0008, 0.55, 0.38, 0.14, 0.21)
  put(abs(drive + 0.0045) - 0.0008, 0.55, 0.38, 0.14, 0.21)

  // Chips.
  for (const i of range(9)) {
    const c = CHIPS.at(i)
    const qx = x - c.x
    const qy = y - c.y
    const pin = abs(qx) > c.z ? fract(y / 0.0046) : fract(x / 0.0046)
    if (box(qx, qy, c.z + 0.0052, c.w + 0.0052, 0.001) < 0 && pin < 0.5 && !(abs(qx) > c.z - 0.002 && abs(qy) > c.w - 0.002)) put(-0.01, 0.72, 0.52, 0.24, 0.24)
    put(box(qx, qy, c.z, c.w, 0.0015), 0.028, 0.029, 0.034, 0.4)
    const dx = qx + c.z - 0.005
    const dy = qy - c.w + 0.005
    put(sqrt(dx * dx + dy * dy) - 0.0016, 0.1, 0.1, 0.11, 0.37)
  }
  // The copper shield over the processor, embossed with a square and dimples.
  const sx = x - 0.525
  const sy = y - 0.615
  put(box(sx, sy, 0.079, 0.079, 0.006), 0.66, 0.35, 0.19, 0.52)
  const lip = box(sx, sy, 0.06, 0.06, 0.012)
  h = h + (box(sx, sy, 0.079, 0.079, 0.006) < 0 ? 0.24 * smoothstep(0.004, -0.004, lip) : 0)
  const dimX = fract(sx / 0.024) - 0.5
  const dimY = fract(sy / 0.024) - 0.5
  if (lip < -0.008) h = h - 0.12 * smoothstep(0.3, 0.12, sqrt(dimX * dimX + dimY * dimY))
  // Ports down the far edge.
  for (const k of range(4)) {
    put(box(x - 0.632, y - (0.5 + 0.078 * k), 0.02, 0.026, 0.002), 0.5, 0.505, 0.54, 0.66)
    put(box(x - 0.632, y - (0.5 + 0.078 * k), 0.012, 0.018, 0.002), 0.3, 0.305, 0.33, 0.58)
  }

  // On the power board: round chokes wound in copper, and black capacitors with gold tops.
  for (const k of range(3)) {
    const qx = x + 0.6 - 0.048 * k
    const qy = y - 0.215
    const d = sqrt(qx * qx + qy * qy)
    const wind = 0.5 + 0.5 * cos(atan(qy, qx) * 26 + d * 200)
    put(box(qx, qy, 0.021, 0.021, 0.003), 0.03, 0.031, 0.037, 0.45)
    put(abs(d - 0.0115) - 0.0062, 0.42 + 0.36 * wind, 0.2 + 0.19 * wind, 0.09 + 0.09 * wind, 0.55 + 0.2 * wind)
  }
  for (const k of range(5)) {
    const qx = x + 0.61 - 0.036 * k
    const qy = y - 0.142
    const d = sqrt(qx * qx + qy * qy)
    put(d - 0.0152, 0.02, 0.021, 0.026, 0.7)
    put(d - 0.0122, 0.72, 0.52, 0.22, 0.8)
    if (min(abs(qx + qy), abs(qx - qy)) < 0.0011 && d < 0.009) put(-0.01, 0.32, 0.22, 0.09, 0.72)
  }

  // Wide silver cables, blue at their ends, from the driver board down to the bar at the panel's
  // edge, each with one fold.
  for (const k of range(4)) {
    const qx = x - (-0.21 + 0.14 * k)
    const fold = y < 0.125 ? 0.012 : 0
    const d = box(qx - fold, y - 0.118, 0.044, 0.074, 0.002)
    const wire = smoothstep(0.2, 0.36, abs(fract((qx - fold) / 0.0044) - 0.5))
    const isTip = y > 0.176 || y < 0.062
    const slope = 1 - 0.45 * smoothstep(0.012, 0, abs(y - 0.125))
    put(d, isTip ? 0.06 : (0.42 + 0.24 * wire) * slope, isTip ? 0.16 : (0.43 + 0.24 * wire) * slope, isTip ? 0.55 : (0.47 + 0.25 * wire) * slope, 0.3 + 0.12 * smoothstep(0.02, 0, abs(y - 0.125)) + 0.02 * wire)
    put(box(qx, y - 0.189, 0.05, 0.007, 0.002), 0.05, 0.05, 0.056, 0.55)
  }
  // Another goes over to the main board in two bends.
  const run = y > 0.3 ? abs(x - 0.33) : y > 0.262 ? max(abs(x - 0.33), 0) : abs(y - 0.24)
  const cable = x > 0.245 && x < 0.3525 && y > 0.217 && y < 0.47 && (y < 0.262 ? x < 0.3525 : true) ? run - 0.0225 : 0.01
  const wires = smoothstep(0.2, 0.36, abs(fract((y > 0.262 ? x : y) / 0.0042) - 0.5))
  put(cable, 0.42 + 0.22 * wires, 0.43 + 0.22 * wires, 0.47 + 0.23 * wires, 0.42)
  put(box(x - 0.352, y - 0.462, 0.034, 0.024, 0.002), 0.42 + 0.1 * wires, 0.43 + 0.1 * wires, 0.47 + 0.1 * wires, 0.44)
  put(box(x - 0.386, y - 0.462, 0.008, 0.028, 0.002), 0.05, 0.05, 0.056, 0.6)

  // Films from the bar to the glass, a driver on each.
  const film = (x + 0.72) / 0.09
  const n = floor(film)
  const qx = (film - n - 0.5) * 0.09
  if (n >= 0 && n < 16 && y < 0.034) {
    put(box(qx, y - 0.01, 0.031, 0.024, 0.002), 0.4, 0.23, 0.09, 0.14)
    put(box(qx, y - 0.015, 0.019, 0.0036, 0.0008), 0.03, 0.03, 0.036, 0.28)
  }

  // The blower: a thin black housing with a round mouth.
  const wx = x - BLOWER_AT
  const wy = y - BLOWER_UP
  const d = sqrt(wx * wx + wy * wy)
  put(min(d - BLOWER - 0.016, box(wx - 0.05, wy + 0.035, 0.066, 0.061, 0.006)), 0.07, 0.072, 0.084, 0.55)
  put(d - BLOWER, 0.5, 0.27, 0.15, 0.68)
  put(d - BLOWER + 0.005, 0.012, 0.012, 0.016, 0.1)

  for (const i of range(14)) {
    const c = SCREWS.at(i)
    const ox = x - c.x
    const oy = y - c.y
    const far = sqrt(ox * ox + oy * oy)
    put(far - 0.0088, 0.62, 0.45, 0.2, 0.3 + 0.12 * sqrt(max(1 - (far / 0.0088) * (far / 0.0088), 0)))
    const a = i * 0.9
    if (far < 0.0058 && min(abs(ox * cos(a) + oy * sin(a)), abs(oy * cos(a) - ox * sin(a))) < 0.0012) put(-0.01, 0.1, 0.07, 0.03, 0.22)
  }
  return vec4(r, g, b, h)
})

// What the panel is showing, coarsely: a slow band of color, and the light of a pointer and a press.
const shown = buffer({ scale: 0.09, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  let r = 0
  let g = 0
  let b = 0
  for (const k of [0, 1, 2]) {
    const t = time * (0.045 + 0.01 * k) + k * 2.3
    const mid = 0.5 + 0.3 * sin(x * (1.5 + 0.3 * k) + t * 1.7 + k * 1.4) + 0.16 * sin(x * 3.1 - t * 2.3 + k)
    const off = (y - mid) / (0.1 + 0.045 * sin(x * 2 + t + k))
    const band = exp(-off * off) * (0.55 + 0.45 * sin(x * 4.2 - t * 3 + k * 2))
    r = r + band * (k === 0 ? 0.2 : k === 1 ? 1.25 : 1.7)
    g = g + band * (k === 0 ? 0.95 : k === 1 ? 0.2 : 0.42)
    b = b + band * (k === 0 ? 1.8 : k === 1 ? 1.7 : 0.9)
  }
  // Mostly to the sides of the chat, and along the foot.
  const side = 1 - 0.82 * smoothstep(0.25, 0.4, p.uv.x) * smoothstep(0.91, 0.78, p.uv.x)
  r = r * side
  g = g * side
  b = b * side
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.011) * 0.9
    const off = far - finger.age * 0.5
    const ring = finger.down * exp(-finger.age * 0.8) * exp(-(off * off) / 0.0016) * 1.6
    r = r + near + ring * (0.6 + 0.4 * sin(far * 9))
    g = g + near * 0.95 + ring * (0.6 + 0.4 * sin(far * 9 + 2.1))
    b = b + near + ring * (0.8 + 0.2 * sin(far * 9 + 4.2))
  }
  return vec4(max(r, 0), max(g, 0), max(b, 0), 1)
})

const panel = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const here = inside.sample(vec2(u, v))
  const slopeX = inside.sample(vec2(u + 1.2 / size.x, v)).w - inside.sample(vec2(u - 1.2 / size.x, v)).w
  const slopeY = inside.sample(vec2(u, v + 1.2 / size.y)).w - inside.sample(vec2(u, v - 1.2 / size.y)).w
  const tall = inside.sample(vec2(u - 0.0055, v + 0.011)).w
  const shade = 1 - 0.55 * smoothstep(0.08, 0.42, tall - here.w)

  // Lit softly from the upper left, and by the color of the pixels in front of it.
  const key = clamp(0.6 + 1.9 * (slopeX * 0.55 - slopeY * 0.8), 0, 2.6) * shade
  const glint = max(key - 1.3, 0)
  const glow = shown.sample(vec2(u, v), 0)
  const wash = shown.sample(vec2(u - slopeX * 0.05, v - slopeY * 0.08))
  let r = here.x * (key * 1.75 + 0.95 * wash.x + 0.25 * glow.x) + glint * here.x * 0.9
  let g = here.y * (key * 1.75 + 0.95 * wash.y + 0.25 * glow.y) + glint * here.y * 0.9
  let b = here.z * (key * 1.85 + 0.95 * wash.z + 0.25 * glow.z) + glint * here.z * 0.9

  // The blower's wheel: many thin vanes round a copper hub.
  const wx = x - BLOWER_AT
  const wy = v - BLOWER_UP
  const s = sqrt(wx * wx + wy * wy) / (BLOWER - 0.005)
  if (s < 1) {
    const angle = atan(wy, wx)
    const f = fract(((angle + 0.7 * s - time * 1.7) * 23) / TAU)
    const vane = smoothstep(0.02, 0.2, f) * smoothstep(0.62, 0.4, f) * smoothstep(0.5, 0.56, s) * smoothstep(0.97, 0.93, s)
    const light = 0.16 + 0.3 * max(0, cos(angle - 2.2))
    const hub = smoothstep(0.46, 0.44, s)
    const shine = 0.35 + 0.65 * max(0, cos((angle - 2.2) * 2)) * smoothstep(0, 0.4, s)
    r = mix(r + vane * light * (1 + wash.x), 0.55 * shine, hub)
    g = mix(g + vane * light * (1.02 + wash.y), 0.29 * shine, hub)
    b = mix(b + vane * light * (1.12 + wash.z), 0.16 * shine, hub)
  }

  // The pixels. Red and blue diamonds take turns on a square grid, with a small green one in every
  // gap. Each shows the picture at its own middle, and one with nothing to show is clear glass.
  const pitch = 12.5
  const cx = p.point.x / pitch
  const cy = p.point.y / pitch
  const ix = floor(cx)
  const iy = floor(cy)
  const fx = abs(cx - ix - 0.5)
  const fy = abs(cy - iy - 0.5)
  const soft = 0.9 * (p.px / pitch)
  const isRed = mod(ix + iy, 2) < 0.5
  const own = shown.sample(vec2(((ix + 0.5) * pitch) / size.x, ((iy + 0.5) * pitch) / size.y))
  const big = isRed ? own.x : own.z
  const dBig = fx + fy - (isRed ? 0.27 : 0.32)
  const jx = floor(cx + 0.5)
  const jy = floor(cy + 0.5)
  const gx = cx - jx
  const gy = cy - jy
  const leaf = mod(jx + jy, 2) < 0.5 ? 1 : -1
  const dGreen = sqrt((gx + leaf * gy) * (gx + leaf * gy) * 0.5 * 0.62 + (gx - leaf * gy) * (gx - leaf * gy) * 0.5 * 1.7) - 0.125
  const green = shown.sample(vec2((jx * pitch) / size.x, (jy * pitch) / size.y)).y
  const lit = clamp(big - 0.05, 0, 1.6)
  const litGreen = clamp(green - 0.05, 0, 1.6)
  const onBig = smoothstep(soft, -soft, dBig) * lit
  const onGreen = smoothstep(soft, -soft, dGreen) * litGreen
  const haloBig = 0.16 * exp(-max(dBig, 0) / 0.12) * lit
  const haloGreen = 0.12 * exp(-max(dGreen, 0) / 0.1) * litGreen
  // An unlit pixel still leaves the ghost of its outline on the glass.
  const ghost = 0.022 * (smoothstep(soft * 1.6, 0, abs(dBig)) + 0.7 * smoothstep(soft * 1.6, 0, abs(dGreen)))
  r = r + ghost + (isRed ? onBig * 1.5 + haloBig : onBig * 0.12) + onGreen * 0.1
  g = g + ghost + (isRed ? onBig * 0.13 : onBig * 0.26 + haloBig * 0.3) + onGreen * 1.05 + haloGreen
  b = b + ghost * 1.2 + (isRed ? onBig * 0.12 : onBig * 1.9 + haloBig) + onGreen * 0.35

  // Glass.
  const lean = u + 0.55 * v
  const sheen = 0.02 * exp(-(lean - 0.6) * (lean - 0.6) / 0.007) + 0.014 * exp(-(lean - 0.82) * (lean - 0.82) / 0.0012)
  r = r + sheen
  g = g + sheen * 1.05
  b = b + sheen * 1.2
  const calm = 1 - 0.62 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.7 * (ex * ex + ey * ey))
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.01
  r = 1 - exp(-r * 1.4)
  g = 1 - exp(-g * 1.4)
  b = 1 - exp(-b * 1.4)
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [inside, shown, panel] })

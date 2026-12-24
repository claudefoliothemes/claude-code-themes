// See-Through Screen Live. The picture has gone and the panel is clear glass, so what shows is the
// inside of the monitor behind it. A pressed steel plate holds it all: an amber power board with its
// fat capacitors, transformer, and finned heat sinks on one side of the chat, the green main board
// with its chips and ports on the other, a strip of driver board below with gold ribbons down to the
// panel, a loom of colored wires, two small speakers, and a row of lights along the bottom edge.
// Little lamps blink on the boards, data runs down the ribbons, and a faint line crosses the glass
// each time the screen would have been redrawn. A pointer is a work light that rakes across the
// parts, and a press sends a ring over the glass that shows its pixels as it goes.
// Everything inside is drawn once, with its height; the picture lights it.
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
// How far outside a rounded box a spot is, below 0 inside.
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = abs(x) - w + r
  const qy = abs(y) - h + r
  const ox = max(qx, 0)
  const oy = max(qy, 0)
  return min(max(qx, qy), 0) + sqrt(ox * ox + oy * oy) - r
}

// Where things stand, from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// Capacitors: across, up, radius, and height.
const CANS = table([[-0.6, 0.73, 0.031, 1], [-0.532, 0.735, 0.026, 0.9], [-0.6, 0.655, 0.022, 0.8], [-0.425, 0.4, 0.017, 0.6], [-0.425, 0.44, 0.017, 0.6], [-0.466, 0.4, 0.014, 0.5], [-0.466, 0.436, 0.011, 0.45], [0.428, 0.8, 0.013, 0.4], [0.458, 0.8, 0.013, 0.4], [0.6, 0.47, 0.012, 0.4]])
// Chips: across, up, half width, half height.
const CHIPS = table([[0.555, 0.59, 0.03, 0.03], [0.44, 0.7, 0.024, 0.014], [0.44, 0.655, 0.024, 0.014], [0.58, 0.76, 0.02, 0.028], [0.45, 0.52, 0.015, 0.015], [-0.03, 0.217, 0.03, 0.017], [0.1, 0.217, 0.016, 0.014], [-0.15, 0.217, 0.014, 0.014], [-0.54, 0.36, 0.02, 0.011]])
// Plugs: across, up, half width, half height, all of them white with a row of pins.
const PLUGS = table([[-0.408, 0.545, 0.009, 0.045], [-0.6, 0.325, 0.026, 0.01], [0.399, 0.6, 0.009, 0.034], [0.41, 0.435, 0.026, 0.009], [0.21, 0.217, 0.008, 0.026], [-0.21, 0.217, 0.007, 0.02]])
const SCREWS = table([[-0.633, 0.787], [-0.4, 0.787], [-0.633, 0.293], [-0.4, 0.293], [0.392, 0.847], [0.632, 0.847], [0.392, 0.393], [0.632, 0.393], [-0.24, 0.217], [0.24, 0.217], [-0.17, 0.72], [0.17, 0.72], [-0.17, 0.4], [0.17, 0.4], [-0.7, 0.55], [0.69, 0.27]])
// Little lamps: across, up, color (0 green, 1 blue, 2 amber), and how often each blinks.
const LAMPS = table([[0.505, 0.822, 0, 0.9], [0.523, 0.822, 2, 2.3], [0.62, 0.7, 1, 0.5], [-0.41, 0.63, 0, 0.35], [0.165, 0.237, 1, 1.4]])

// xyz: the color of what is there. w: how high it stands off the plate.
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

  // The plate: brushed steel, pressed into ribs, with a raised frame for the stand and slots to let
  // the heat out.
  const brush = 0.03 * (noise(x * 5, y * 420) - 0.5) + 0.03 * (noise(x * 3, y * 3) - 0.5)
  const steel = 0.235 + brush
  r = steel * 0.95
  g = steel
  b = steel * 1.1
  h = 0.05 + 0.13 * smoothstep(0.016, 0.004, abs(box(x, y - 0.56, 0.235, 0.235, 0.03)))
  h = h + 0.11 * smoothstep(0.014, 0.004, abs(box(x, y - 0.52, 0.775, 0.42, 0.05)))
  const rib = abs(abs(x) - 0.3 - 0.0 * y)
  h = h + 0.1 * smoothstep(0.011, 0.003, rib) * smoothstep(0.86, 0.84, y) * smoothstep(0.29, 0.31, y)
  h = h + 0.1 * smoothstep(0.01, 0.003, abs(abs(x) - abs(y - 0.56))) * smoothstep(0.235, 0.215, abs(x)) * smoothstep(0.1, 0.12, abs(x))
  const slotX = fract(x / 0.017) - 0.5
  const slotRow = floor((y - 0.895) / 0.03)
  const slotY = (fract((y - 0.895) / 0.03) - 0.5) * 0.03
  if (slotRow >= 0 && slotRow < 2 && abs(x) < 0.72) put(box(slotX * 0.017, slotY, 0.0042, 0.0115, 0.0042), 0.012, 0.013, 0.016, -0.35)

  // The power board: amber laminate, copper lands, and the big parts.
  const px = x + 0.517
  const py = y - 0.54
  const amber = 0.92 + 0.16 * noise(x * 60, y * 60)
  put(box(px, py, 0.128, 0.262, 0.006), 0.33 * amber, 0.185 * amber, 0.062 * amber, 0.2)
  if (box(px, py, 0.122, 0.256, 0.006) < 0) {
    // Broad copper lands, seen dark through the varnish.
    const land1 = noise(floor(x * 34) * 1.7, floor(y * 34 + 0.6 * floor(x * 34)) * 1.3)
    const seam = min(min(fract(x * 34), 1 - fract(x * 34)), min(fract(y * 34 + 0.6 * floor(x * 34)), 1 - fract(y * 34 + 0.6 * floor(x * 34))))
    const isLand = land1 > 0.5 && seam > 0.06
    r = r * (isLand ? 1.22 : 0.92)
    g = g * (isLand ? 1.18 : 0.92)
    b = b * (isLand ? 1.05 : 0.95)
  }
  // The main board: dark green, its traces in bundles that turn at forty-five degrees.
  const mx = x - 0.512
  const my = y - 0.62
  put(box(mx, my, 0.132, 0.24, 0.005), 0.016, 0.105, 0.078, 0.2)
  // The driver board, a long strip of the same.
  put(box(x, y - 0.217, 0.255, 0.034, 0.004), 0.016, 0.1, 0.088, 0.16)
  if (min(box(mx, my, 0.126, 0.234, 0.005), box(x, y - 0.217, 0.25, 0.029, 0.004)) < 0) {
    const jog = 0.03 * floor((y + 0.013) / 0.075) - clamp(mod(y + 0.013, 0.075) - 0.05, 0, 0.012)
    const line = (x + jog) / 0.0052
    const lane = floor(line)
    const isTrace = hash(floor(lane / 6), floor((y + 0.013) / 0.075) + 3) > 0.36 && hash(lane, 7) > 0.2
    const t = smoothstep(0.3, 0.16, abs(fract(line) - 0.5))
    if (isTrace) {
      r = mix(r, 0.045, t)
      g = mix(g, 0.235, t)
      b = mix(b, 0.165, t)
    }
    const vx = fract(x / 0.013) - 0.5
    const vy = fract(y / 0.013) - 0.5
    if (hash(floor(x / 0.013) + 5, floor(y / 0.013) + 9) > 0.86) put((sqrt(vx * vx + vy * vy) - 0.16) * 0.013, 0.42, 0.34, 0.16, 0.2)
  }

  // Small parts all over both boards: a dark or tan body with bright ends.
  const isBoard = min(box(px, py, 0.118, 0.252, 0), min(box(mx, my, 0.122, 0.23, 0), box(x, y - 0.217, 0.24, 0.026, 0))) < 0
  if (isBoard) {
    const gx = floor(x / 0.0165)
    const gy = floor(y / 0.0125)
    const pick = hash(gx + 40, gy + 11)
    const qx = (fract(x / 0.0165) - 0.5) * 0.0165
    const qy = (fract(y / 0.0125) - 0.5) * 0.0125
    if (pick > 0.56) {
      const isUp = fract(pick * 77) > 0.6
      const lx = isUp ? qy : qx
      const ly = isUp ? qx : qy
      const d = box(lx, ly, 0.0044, 0.0024, 0.0004)
      const isEnd = abs(lx) > 0.0028
      const tan = fract(pick * 31) > 0.5
      put(d, isEnd ? 0.52 : tan ? 0.4 : 0.035, isEnd ? 0.53 : tan ? 0.29 : 0.035, isEnd ? 0.55 : tan ? 0.17 : 0.042, 0.29)
    }
  }

  // Two finned heat sinks.
  for (const k of [0, 1]) {
    const sx = x + (k === 0 ? 0.435 : 0.575)
    const sy = y - (k === 0 ? 0.7 : 0.505)
    const d = box(sx, sy, k === 0 ? 0.02 : 0.045, k === 0 ? 0.062 : 0.02, 0.002)
    const fin = abs(fract((k === 0 ? sy : sx) / 0.0092) - 0.5) * 2
    const f = smoothstep(0.35, 0.6, fin)
    put(d, 0.2 + 0.24 * f, 0.21 + 0.25 * f, 0.23 + 0.27 * f, 0.45 + 0.45 * f)
  }
  // The transformer: yellow tape round a black core.
  put(box(x + 0.505, y - 0.612, 0.05, 0.036, 0.004), 0.05, 0.05, 0.055, 0.62)
  put(box(x + 0.505, y - 0.612, 0.034, 0.041, 0.006), 0.72, 0.47, 0.06, 0.78)
  put(abs(y - 0.612) < 0.041 && abs(abs(x + 0.505) - 0.012) < 0.0011 ? -0.01 : 0.01, 0.5, 0.31, 0.04, 0.76)
  // A coil: copper wound on a ring.
  const cx = x + 0.6
  const cy = y - 0.415
  const cr = sqrt(cx * cx + cy * cy)
  const wind = 0.5 + 0.5 * cos(atan(cy, cx) * 30 + cr * 160)
  put(abs(cr - 0.024) - 0.013, 0.36 + 0.32 * wind, 0.16 + 0.17 * wind, 0.05 + 0.05 * wind, 0.35 + 0.35 * sqrt(max(1 - ((cr - 0.024) / 0.013) * ((cr - 0.024) / 0.013), 0)) + 0.1 * wind)

  // Chips, on their legs.
  for (const i of range(9)) {
    const c = CHIPS.at(i)
    const qx = x - c.x
    const qy = y - c.y
    const legs = box(qx, qy, c.z + 0.0055, c.w + 0.0055, 0.001)
    const pin = abs(qx) > c.z ? fract(y / 0.0046) : fract(x / 0.0046)
    const isCorner = abs(qx) > c.z - 0.002 && abs(qy) > c.w - 0.002
    if (legs < 0 && !isCorner && pin < 0.5) put(-0.01, 0.5, 0.51, 0.54, 0.24)
    const body = box(qx, qy, c.z, c.w, 0.0015)
    put(body, 0.03, 0.031, 0.036, 0.4)
    const dx = qx + c.z - 0.005
    const dy = qy - c.w + 0.005
    put(sqrt(dx * dx + dy * dy) - 0.0016, 0.1, 0.1, 0.11, 0.37)
    if (body < -0.004) put(abs(fract((y - c.y) / 0.0072) - 0.5) < 0.17 && abs(qx) < c.z * 0.55 * (0.5 + hash(floor((y - c.y) / 0.0072), i)) ? -0.01 : 0.01, 0.09, 0.09, 0.1, 0.4)
  }
  // The main chip wears a heat sink of square pins.
  const kx = x - 0.555
  const ky = y - 0.59
  const pinX = abs(fract(kx / 0.0112) - 0.5)
  const pinY = abs(fract(ky / 0.0112) - 0.5)
  const isPin = max(pinX, pinY) < 0.3 ? 1 : 0
  put(box(kx, ky, 0.0448, 0.0448, 0.002), 0.13 + 0.3 * isPin, 0.135 + 0.31 * isPin, 0.15 + 0.33 * isPin, 0.5 + 0.42 * isPin)

  // Ports along the foot of the main board: folded metal shells.
  for (const k of range(4)) {
    const qx = x - (0.42 + 0.062 * k)
    const w = k === 3 ? 0.019 : 0.025
    const d = box(qx, y - 0.398, w, 0.019, 0.002)
    put(d, 0.42, 0.43, 0.46, 0.62)
    put(box(qx, y - 0.386, w * 0.32, 0.0035, 0.001), 0.1, 0.1, 0.11, 0.55)
  }

  // Capacitors: a sleeve, and a bright top scored so it can give way.
  for (const i of range(10)) {
    const c = CANS.at(i)
    const qx = x - c.x
    const qy = y - c.y
    const d = sqrt(qx * qx + qy * qy)
    put(d - c.z, 0.03, 0.035, 0.06, c.w * 0.9)
    const isStripe = atan(qy, qx) > 2.2 && atan(qy, qx) < 2.9
    if (isStripe && d < c.z) put(-0.01, 0.45, 0.46, 0.5, c.w * 0.9)
    put(d - c.z * 0.8, 0.5, 0.51, 0.54, c.w)
    const isScore = min(abs(qx + qy), abs(qx - qy)) < 0.0011 && d < c.z * 0.6
    if (isScore) put(-0.01, 0.2, 0.2, 0.22, c.w - 0.09)
  }

  // Gold ribbons from the driver board down to the panel's edge.
  const strip = (x + 0.232) / 0.0663
  const n = floor(strip)
  const sx = (strip - n - 0.5) * 0.0663
  if (n >= 0 && n < 7) {
    const d = box(sx, y - 0.105, 0.0235 - 0.05 * max(0.1 - y, 0), 0.083, 0.003)
    const wire = smoothstep(0.2, 0.36, abs(fract(sx / 0.0031) - 0.5))
    put(d, 0.42 + 0.2 * wire, 0.25 + 0.14 * wire, 0.07 + 0.06 * wire, 0.12 + 0.02 * wire)
    put(box(sx, y - 0.1, 0.013, 0.0035, 0.0005), 0.03, 0.03, 0.035, 0.24)
  }

  // Plugs.
  for (const i of range(6)) {
    const c = PLUGS.at(i)
    const qx = x - c.x
    const qy = y - c.y
    put(box(qx, qy, c.z, c.w, 0.0015), 0.62, 0.61, 0.56, 0.5)
    const along = c.w > c.z ? qy : qx
    const across = c.w > c.z ? qx : qy
    if (abs(along) < max(c.z, c.w) - 0.003 && abs(across) < 0.0035) put(abs(fract(along / 0.0085) - 0.5) < 0.24 ? -0.01 : 0.01, 0.2, 0.18, 0.13, 0.4)
  }

  // A flat cable from the driver board up to the main board, folded once.
  const fx = x - 0.21
  const fy = y - 0.217
  const t1 = clamp((fx * 0.2 + fy * 0.223) / (0.2 * 0.2 + 0.223 * 0.223), 0, 1)
  const wx = fx - 0.2 * t1
  const wy = fy - 0.223 * t1
  const off = (wx * 0.223 - wy * 0.2) / 0.2995
  const flat = max(abs(off) - 0.021, abs(t1 - 0.5) - 0.499)
  const core = smoothstep(0.22, 0.34, abs(fract(off / 0.0034) - 0.5))
  put(t1 > 0 && t1 < 1 ? flat : 0.01, 0.46 + 0.13 * core, 0.47 + 0.13 * core, 0.5 + 0.13 * core, 0.42 + 0.12 * sin(t1 * 3.14))

  // The loom: six wires that hang from the power board across to the main board.
  if (x > -0.4 && x < 0.392) {
    const s = (x + 0.4) / 0.792
    for (const k of range(6)) {
      const lineY = mix(0.565 - 0.0085 * k, 0.622 - 0.0085 * k, s) - 0.1 * sin(s * 3.14) + 0.008 * sin(s * 11 + k * 1.9) + 0.004 * sin(s * 29 + k * 4)
      const d = abs(y - lineY) - 0.0032
      const round = sqrt(max(1 - ((y - lineY) / 0.0032) * ((y - lineY) / 0.0032), 0))
      const c = k === 0 ? vec4(0.62, 0.06, 0.05, 1) : k === 1 ? vec4(0.62, 0.45, 0.05, 1) : k === 2 ? vec4(0.05, 0.05, 0.055, 1) : k === 3 ? vec4(0.05, 0.05, 0.055, 1) : k === 4 ? vec4(0.5, 0.5, 0.48, 1) : vec4(0.05, 0.2, 0.6, 1)
      put(d, c.x, c.y, c.z, 0.35 + 0.2 * round)
    }
    // Two ties and a strip of tape hold them.
    for (const k of [0, 1]) put(box(x + 0.21 - 0.42 * k, y - (0.478 + 0.012 * k), 0.0045, 0.034, 0.002), 0.03, 0.03, 0.035, 0.62)
  }

  // A speaker at each foot: a black box, a paper cone, and a rubber edge.
  for (const k of [0, 1]) {
    const qx = x - (k === 0 ? -0.512 : 0.512)
    const qy = y - 0.165
    put(box(qx, qy, 0.13, 0.062, 0.012), 0.04, 0.041, 0.047, 0.55)
    put(box(qx, qy, 0.122, 0.054, 0.009), 0.055, 0.056, 0.063, 0.5)
    for (const j of [-1, 1]) {
      const ox = qx - 0.058 * j
      const d = sqrt(ox * ox + qy * qy)
      put(d - 0.046, 0.12, 0.122, 0.135, 0.6)
      put(d - 0.041, 0.022, 0.022, 0.026, 0.5 + 0.12 * cos(clamp((d - 0.031) / 0.01, 0, 1) * TAU))
      put(d - 0.031, 0.075, 0.076, 0.084, 0.52 - 0.32 * (1 - d / 0.031))
      put(d - 0.012, 0.11, 0.112, 0.125, 0.36 + 0.14 * sqrt(max(1 - (d / 0.012) * (d / 0.012), 0)))
    }
  }

  // Screws hold it all down.
  for (const i of range(16)) {
    const c = SCREWS.at(i)
    const qx = x - c.x
    const qy = y - c.y
    const d = sqrt(qx * qx + qy * qy)
    put(d - 0.0092, 0.46, 0.47, 0.5, 0.3 + 0.12 * sqrt(max(1 - (d / 0.0092) * (d / 0.0092), 0)))
    const a = i * 0.7
    const ax = abs(qx * cos(a) + qy * sin(a))
    const ay = abs(qy * cos(a) - qx * sin(a))
    if (d < 0.0062 && min(ax, ay) < 0.0012) put(-0.01, 0.08, 0.08, 0.09, 0.22)
  }
  return vec4(r, g, b, h)
})

// x and y: which way a pointer's work light lies from here, times how strong it is. z: how strong.
// w: the ring a press sends over the glass.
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
    const near = here * exp(-(far * far) / 0.045)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
    const off = far - finger.age * 0.55
    ring = max(ring, finger.down * exp(-finger.age * 0.9) * exp(-(off * off) / 0.0022))
  }
  return vec4(lx, ly, power, ring)
})

const glass = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const here = inside.sample(vec2(u, v))
  const stepX = 1.2 / size.x
  const stepY = 1.2 / size.y
  // The slope of what is there, for the light to catch.
  const slopeX = inside.sample(vec2(u + stepX, v)).w - inside.sample(vec2(u - stepX, v)).w
  const slopeY = inside.sample(vec2(u, v + stepY)).w - inside.sample(vec2(u, v - stepY)).w
  // Taller parts up and to the left throw their shadow here.
  const tall1 = inside.sample(vec2(u - 0.0045, v + 0.0085)).w
  const tall2 = inside.sample(vec2(u - 0.009, v + 0.017)).w
  const shade = 1 - 0.5 * smoothstep(0.06, 0.32, tall1 - here.w) - 0.3 * smoothstep(0.25, 0.7, tall2 - here.w)
  const work = lamp.sample(vec2(u, v))

  // A soft light from the upper left, the work light, and the glow of the lights along the foot.
  const key = clamp(0.62 + 1.7 * (slopeX * 0.55 - slopeY * 0.8), 0, 2.4)
  const rake = clamp(work.z * 0.9 - 2.6 * (slopeX * work.x + slopeY * work.y), 0, 3)
  const foot = exp(-v / 0.12) * (0.75 + 0.25 * sin(time * 0.6 + x * 3))
  const under = clamp(0.5 + 1.6 * slopeY, 0, 2) * foot
  const lift = 0.86 + 0.14 * sin(time * 0.21)
  let r = here.x * (key * shade * 2 * lift + rake * 1.35 + under * 0.95) + max(key - 1.35, 0) * 0.07
  let g = here.y * (key * shade * 2.03 * lift + rake * 1.25 + under * 1.15) + max(key - 1.35, 0) * 0.075
  let b = here.z * (key * shade * 2.16 * lift + rake * 1.05 + under * 1.5) + max(key - 1.35, 0) * 0.085

  // The row of lights along the bottom edge.
  const cell = x / 0.03
  const n = floor(cell)
  const dx = (cell - n - 0.5) * 0.03
  const run = 0.7 + 0.3 * sin(n * 0.35 - time * 1.1)
  const bulb = exp(-(dx * dx + (v - 0.009) * (v - 0.009)) / 0.000022) * run
  const spill = exp(-(dx * dx * 0.35 + v * v) / 0.0009) * run
  r = r + bulb * 0.9 + spill * 0.13
  g = g + bulb * 0.97 + spill * 0.21
  b = b + bulb * 1.1 + spill * 0.34

  // Data running down the gold ribbons.
  const strip = (x + 0.232) / 0.0663
  const k = floor(strip)
  if (k >= 0 && k < 7 && v < 0.186 && v > 0.02) {
    const at = fract(time * (0.32 + 0.05 * mod(k, 3)) + k * 0.37) * 1.5
    const down = (0.186 - v) / 0.166
    const pulse = exp(-(down - at) * (down - at) / 0.006) * smoothstep(0.4, 0.3, abs(strip - k - 0.5))
    r = r + pulse * 0.2
    g = g + pulse * 0.42
    b = b + pulse * 0.5
  }

  // Lamps on the boards.
  for (const i of range(5)) {
    const c = LAMPS.at(i)
    const qx = x - c.x
    const qy = v - c.y
    const d2 = qx * qx + qy * qy
    const on = i === 3 ? 1 : 0.25 + 0.75 * smoothstep(-0.2, 0.3, sin(time * c.w * 2 + i * 2.1))
    const glow = on * (exp(-d2 / 0.000012) + 0.2 * exp(-d2 / 0.0005))
    r = r + glow * (c.z < 0.5 ? 0.15 : c.z < 1.5 ? 0.15 : 1)
    g = g + glow * (c.z < 0.5 ? 1 : c.z < 1.5 ? 0.45 : 0.55)
    b = b + glow * (c.z < 0.5 ? 0.35 : c.z < 1.5 ? 1.1 : 0.08)
  }

  // The glass in front: a slow diagonal sheen, the line of a redraw going down it, and the ring of a
  // press, in which each pixel shows its red, green, and blue.
  const sheen = 0.024 * exp(-(u + 0.55 * v - 0.62) * (u + 0.55 * v - 0.62) / 0.006) + 0.016 * exp(-(u + 0.55 * v - 0.82) * (u + 0.55 * v - 0.82) / 0.0012)
  const line = 1 - fract(time * 0.055)
  const redraw = 0.05 * exp(-abs(v - line) / 0.0016) + 0.022 * exp(-max(v - line, 0) / 0.05) * (v > line ? 1 : 0)
  const dot3 = mod(floor(p.point.x / 2), 3)
  const isRow = fract(p.point.y / 6) < 0.8 ? 1 : 0
  const pixels = work.w * isRow
  r = r + sheen + redraw * 0.8 + pixels * (dot3 < 0.5 ? 0.85 : 0.05)
  g = g + sheen * 1.05 + redraw + pixels * (dot3 > 0.5 && dot3 < 1.5 ? 0.75 : 0.06)
  b = b + sheen * 1.2 + redraw * 1.2 + pixels * (dot3 > 1.5 ? 1 : 0.1)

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

export default shader({ fps: 30, passes: [inside, lamp, glass] })

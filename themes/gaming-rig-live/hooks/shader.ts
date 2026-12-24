// Gaming Rig Live. The window is the glass side of a gaming PC. Three big lit fans turn at one side
// of the chat; at the other stand four sticks of memory that glow along their edges, a glass tank of
// coolant with bubbles going up it, and a pump with its wheel spinning. A lit pipe runs along the
// foot of the case and up past the graphics card, whose own three fans turn behind the message box.
// Color goes round it all in one slow wave, from violet through blue to cyan and pink. A pointer is
// a light held up to the glass, and a press spins every fan up and sends a pulse of color through.
// The board and the case are drawn once, with their height; the picture lights them and adds
// everything that moves.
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

// Everything is placed from the middle of the chat (0.58 of the width), in window heights.
const MIDDLE = 0.58
const FAN_AT = -0.53
const FAN = 0.113
const CARD_UP = 0.375
const CARD_FAN = 0.066
const PUMP_AT = 0.535
const PUMP_UP = 0.285
const TANK_AT = 0.608
const CHIPS = table([[-0.13, 0.565, 0.02, 0.02], [0.26, 0.6, 0.026, 0.026], [0.3, 0.86, 0.016, 0.012], [-0.05, 0.9, 0.014, 0.014], [0.32, 0.74, 0.012, 0.02], [0.12, 0.225, 0.016, 0.012]])

// How far a spot is from the middle of the lit pipe: a rounded loop, of which only the foot and the
// left side show, and a short drop from the tank to the pump.
const pipe = (x: number, y: number) => {
  const loop = x < 0.42 || y < 0.19 ? abs(box(x - 0.0775, y - 0.63, 0.4225, 0.52, 0.06)) : 1
  const drop = y > 0.36 && y < 0.47 ? abs(x - TANK_AT) : 1
  return min(loop, drop)
}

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

  // The back of the case: black sheet with rows of holes.
  const grit = 0.02 * (noise(x * 90, y * 90) - 0.5)
  r = 0.085 + grit
  g = 0.087 + grit
  b = 0.1 + grit
  h = 0.05
  const holeX = fract(x / 0.019 + 0.5 * mod(floor(y / 0.0165), 2)) - 0.5
  const holeY = fract(y / 0.0165) - 0.5
  if (x < -0.375 || x > 0.66) put((sqrt(holeX * holeX * 1.33 + holeY * holeY) - 0.3) * 0.0165, 0.012, 0.012, 0.016, -0.25)

  // The board: near black, with traces in bundles, small parts, slots, and chips.
  const board = box(x - 0.15, y - 0.585, 0.515, 0.405, 0.008)
  put(board, 0.06, 0.066, 0.082, 0.14)
  if (board < -0.006) {
    const row = floor(y / 0.09)
    const jog = 0.034 * row - clamp(mod(y, 0.09) - 0.06, 0, 0.014)
    const line = (x + jog) / 0.0056
    const lane = floor(line)
    const t = smoothstep(0.3, 0.14, abs(fract(line) - 0.5))
    if (hash(floor(lane / 7), row + 3) > 0.42 && hash(lane, 7) > 0.16) {
      r = mix(r, 0.115, t)
      g = mix(g, 0.128, t)
      b = mix(b, 0.165, t)
    }
    const pick = hash(floor(x / 0.0165) + 40, floor(y / 0.0125) + 11)
    if (pick > 0.7) {
      const qx = (fract(x / 0.0165) - 0.5) * 0.0165
      const qy = (fract(y / 0.0125) - 0.5) * 0.0125
      const isUp = fract(pick * 77) > 0.6
      const lx = isUp ? qy : qx
      const isEnd = abs(lx) > 0.0028
      put(box(lx, isUp ? qx : qy, 0.0044, 0.0024, 0.0004), isEnd ? 0.5 : 0.05, isEnd ? 0.5 : 0.05, isEnd ? 0.54 : 0.06, 0.24)
    }
    for (const i of range(6)) {
      const c = CHIPS.at(i)
      const qx = x - c.x
      const qy = y - c.y
      const pin = abs(qx) > c.z ? fract(y / 0.0046) : fract(x / 0.0046)
      if (box(qx, qy, c.z + 0.005, c.w + 0.005, 0.001) < 0 && pin < 0.5 && !(abs(qx) > c.z - 0.002 && abs(qy) > c.w - 0.002)) put(-0.01, 0.46, 0.47, 0.5, 0.2)
      put(box(qx, qy, c.z, c.w, 0.0015), 0.04, 0.041, 0.048, 0.36)
    }
    // Long slots, and a finned heat sink over the power stages with a slash across it.
    for (const k of [0, 1]) {
      put(box(x - 0.05, y - (0.505 - 0.3 * k), 0.24, 0.0085, 0.002), 0.16, 0.165, 0.185, 0.42)
      put(box(x - 0.05, y - (0.505 - 0.3 * k), 0.234, 0.0022, 0.001), 0.02, 0.02, 0.025, 0.2)
    }
  }
  const sinkX = x + 0.262
  const sinkY = y - 0.77
  const fin = smoothstep(0.3, 0.6, abs(fract((sinkY + sinkX * 0.35) / 0.0145) - 0.5) * 2)
  put(box(sinkX, sinkY, 0.044, 0.135, 0.008), 0.13 + 0.13 * fin, 0.135 + 0.135 * fin, 0.155 + 0.15 * fin, 0.45 + 0.4 * fin)
  put(box(sinkX, sinkY, 0.013, 0.137, 0.002), 0.09, 0.092, 0.105, 0.9)

  // The cooler on the processor: a round block in a square mount.
  const cx = x - 0.02
  const cy = y - 0.71
  const cr = sqrt(cx * cx + cy * cy)
  put(box(cx, cy, 0.098, 0.098, 0.014), 0.12, 0.123, 0.14, 0.45)
  put(cr - 0.084, 0.05, 0.051, 0.06, 0.8)
  put(cr - 0.066, 0.025, 0.026, 0.032, 0.76)

  // Memory: the board's slots and the dark bodies of four sticks. Their edges light up later.
  for (const k of range(4)) {
    const qx = x - (0.42 + 0.036 * k)
    put(box(qx, y - 0.735, 0.0145, 0.198, 0.003), 0.05, 0.051, 0.06, 0.3)
    put(box(qx, y - 0.735, 0.0112, 0.183, 0.003), 0.15, 0.153, 0.175, 0.72)
    put(box(qx, y - 0.735, 0.0062, 0.178, 0.003), 0.3, 0.3, 0.33, 0.84)
    put(box(qx, y - 0.93, 0.0085, 0.008, 0.002), 0.35, 0.35, 0.38, 0.5)
  }

  // The graphics card: a long shroud with three round openings and hard creases.
  const card = box(x - 0.05, y - CARD_UP, 0.352, 0.083, 0.012)
  put(card, 0.13, 0.133, 0.152, 0.75)
  const crease = abs(fract((x + (y - CARD_UP) * 0.8 + 0.01) / 0.24) - 0.5) * 0.24
  if (card < -0.006) {
    h = h + 0.13 * smoothstep(0.03, 0.02, crease)
    r = r * (1 + 0.35 * smoothstep(0.03, 0.02, crease))
    g = g * (1 + 0.35 * smoothstep(0.03, 0.02, crease))
    b = b * (1 + 0.35 * smoothstep(0.03, 0.02, crease))
  }
  for (const k of range(3)) {
    const qx = x - (0.05 + 0.232 * (k - 1))
    const qy = y - CARD_UP
    const d = sqrt(qx * qx + qy * qy)
    put(d - CARD_FAN - 0.006, 0.2, 0.203, 0.23, 0.9)
    put(d - CARD_FAN, 0.03, 0.031, 0.038, 0.35)
  }
  // Two sleeved cables from the end of the card down into the floor.
  for (const k of range(8)) {
    const top = 0.33 + 0.0078 * k
    const lineX = top + 0.022 * sin(clamp((0.33 - y) / 0.19, 0, 1) * 3.14) - 0.0016 * k * clamp((0.33 - y) / 0.19, 0, 1)
    const d = abs(x - lineX) - 0.0034
    const braid = 0.75 + 0.25 * sin(y * 1500 + k * 2 + (x - lineX) * 900)
    if (y > 0.14 && y < 0.325) put(d, (k % 2 === 0 ? 0.42 : 0.07) * braid, (k % 2 === 0 ? 0.43 : 0.072) * braid, (k % 2 === 0 ? 0.48 : 0.085) * braid, 0.6 + 0.25 * sqrt(max(1 - ((x - lineX) / 0.0034) * ((x - lineX) / 0.0034), 0)))
  }

  // The frames of the big fans, screwed on at the corners, with a rubber pad in each.
  for (const k of range(3)) {
    const qx = x - FAN_AT
    const qy = y - (0.815 - 0.266 * k)
    const d = sqrt(qx * qx + qy * qy)
    put(box(qx, qy, 0.129, 0.129, 0.016), 0.1, 0.102, 0.118, 0.6)
    put(box(abs(qx) - 0.111, abs(qy) - 0.111, 0.013, 0.013, 0.005), 0.05, 0.05, 0.058, 0.68)
    const sx = abs(qx) - 0.112
    const sy = abs(qy) - 0.112
    put(sqrt(sx * sx + sy * sy) - 0.0062, 0.45, 0.46, 0.5, 0.74)
    put(d - FAN - 0.008, 0.16, 0.163, 0.185, 0.78)
    put(d - FAN, 0.02, 0.021, 0.027, 0.2)
  }

  // The pump: a square block with a round window, and the tank's metal caps.
  put(box(x - PUMP_AT, y - PUMP_UP, 0.1, 0.09, 0.012), 0.16, 0.164, 0.188, 0.7)
  const px = x - PUMP_AT
  const py = y - PUMP_UP
  const pr = sqrt(px * px + py * py)
  put(pr - 0.077, 0.3, 0.305, 0.34, 0.95)
  put(pr - 0.068, 0.025, 0.026, 0.034, 0.5)
  for (const k of [0, 1]) {
    put(box(x - TANK_AT, y - (0.472 + 0.445 * k), 0.041, 0.017, 0.004), 0.26, 0.265, 0.3, 0.9)
    put(abs(y - (0.472 + 0.445 * k)) < 0.012 && abs(x - TANK_AT) < 0.04 && fract(x / 0.0056) < 0.35 ? -0.01 : 0.01, 0.12, 0.122, 0.14, 0.8)
  }

  // The floor of the case, folded up over the power supply, with a vent in it.
  put(0.0 + y - 0.148, 0.105, 0.108, 0.125, 0.55)
  if (y < 0.142) {
    const vx = fract((x + y * 0.6) / 0.02) - 0.5
    if (abs(x + 0.03) < 0.26 && abs(y - 0.055) < 0.026) put((abs(vx) - 0.26) * 0.02, 0.012, 0.012, 0.016, 0.2)
  }
  // Metal joints where the pipe meets the block and turns.
  put(box(x - 0.5, y - 0.186, 0.021, 0.011, 0.003), 0.42, 0.43, 0.47, 0.98)
  put(box(x - TANK_AT, y - 0.384, 0.021, 0.01, 0.003), 0.42, 0.43, 0.47, 0.98)
  put(box(x - TANK_AT, y - 0.447, 0.021, 0.01, 0.003), 0.42, 0.43, 0.47, 0.98)
  return vec4(r, g, b, h)
})

// x and y: which way a pointer's light lies, times its strength. z: its strength. w: a press's pulse.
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
    const off = far - finger.age * 0.7
    ring = max(ring, finger.down * exp(-finger.age * 0.8) * exp(-(off * off) / 0.012))
  }
  return vec4(lx, ly, power, ring)
})

// How much further round a press has thrown the fans: two whole turns, so nothing jumps when the
// press is forgotten.
const throwOn = buffer({ size: [1, 1], float: 32 }, () => {
  let spun = 0
  for (const finger of pointers) spun = spun + finger.down * 2 * TAU * (1 - exp(-finger.age * 2.6))
  return vec4(spun, 0, 0, 1)
})

// The wave of color: violet, blue, cyan, and pink, and back.
const neon = (t: number) => vec4(0.55 + 0.5 * cos(TAU * (t + 0.02)), 0.34 + 0.34 * cos(TAU * (t + 0.52)), 0.88 + 0.16 * cos(TAU * (t + 0.35)), 1)

const glass = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const here = inside.sample(vec2(u, v))
  const slopeX = inside.sample(vec2(u + 1.2 / size.x, v)).w - inside.sample(vec2(u - 1.2 / size.x, v)).w
  const slopeY = inside.sample(vec2(u, v + 1.2 / size.y)).w - inside.sample(vec2(u, v - 1.2 / size.y)).w
  const tall = inside.sample(vec2(u - 0.006, v + 0.012)).w
  const shade = 1 - 0.55 * smoothstep(0.08, 0.45, tall - here.w)
  const work = lamp.sample(vec2(u, v))
  const spun = throwOn.at(vec2(0, 0)).x
  const wave = time * 0.045
  const soft = p.px / size.y

  // What lights the parts: a dim room, the fans' color from the left, the memory's and the tank's
  // from the right, the strip along the floor, and a pointer.
  const key = clamp(0.6 + 1.5 * (slopeX * 0.5 - slopeY * 0.8), 0, 2.2) * shade
  const left = neon(wave + v * 0.45)
  const right = neon(wave + 0.42 + v * 0.35)
  const pd = pipe(x, v)
  const cool = neon(wave * 0.6 + 0.55)
  const fromLeft = exp(-abs(x - FAN_AT) / 0.2) * clamp(0.75 - 2 * slopeX, 0, 2.4)
  const fromRight = exp(-abs(x - 0.5) / 0.17) * clamp(0.7 + 2 * slopeX, 0, 2.4)
  const fromPipe = exp(-pd / 0.045) * 1.1
  const fromFloor = exp(-max(v - 0.15, 0) / 0.07) * (v > 0.148 ? 1 : 0.25) * clamp(0.8 - 2 * slopeY, 0, 2.4)
  const rake = clamp(work.z * 0.8 - 2.4 * (slopeX * work.x + slopeY * work.y), 0, 3)
  const surge = 1 + 1.4 * work.w
  let r = here.x * (key * 0.95 + rake * 1.7 + surge * (left.x * fromLeft * 2.6 + right.x * fromRight * 2.3 + cool.x * fromPipe * 2 + right.x * fromFloor * 1.2))
  let g = here.y * (key * 0.98 + rake * 1.65 + surge * (left.y * fromLeft * 2.6 + right.y * fromRight * 2.3 + cool.y * fromPipe * 2 + right.y * fromFloor * 1.2))
  let b = here.z * (key * 1.1 + rake * 1.7 + surge * (left.z * fromLeft * 2.6 + right.z * fromRight * 2.3 + cool.z * fromPipe * 2 + right.z * fromFloor * 1.2))

  // The fan nearest this spot, one of the three big ones or one of the card's.
  const isBig = x < -0.3
  const k = isBig ? clamp(floor((0.948 - v) / 0.266), 0, 2) : clamp(floor((x + 0.298) / 0.232), 0, 2)
  const fanR = isBig ? FAN : CARD_FAN
  const qx = x - (isBig ? FAN_AT : 0.05 + 0.232 * (k - 1))
  const qy = v - (isBig ? 0.815 - 0.266 * k : CARD_UP)
  const s = sqrt(qx * qx + qy * qy) / fanR
  if (s < 1.35) {
    const angle = atan(qy, qx)
    const blades = isBig ? 9 : 11
    const turn = time * (isBig ? 1.9 - 0.15 * k : 1.5 + 0.1 * k) + spun
    const hue = neon(wave + (isBig ? angle / TAU + k * 0.16 : 0.3 + k * 0.1))
    // Swept blades, each brighter toward its leading edge and lit from the ring.
    const f = fract(((angle + (isBig ? 1.15 : 0.9) * s - turn) * blades) / TAU)
    const edge = (0.6 * soft * blades) / (TAU * fanR * max(s, 0.2))
    const blade = smoothstep(0.02, 0.04 + edge, f) * smoothstep(0.86, 0.84 - edge, f)
    const inBlades = smoothstep(0.33, 0.36, s) * smoothstep(0.93, 0.915, s)
    const body = blade * inBlades * (0.1 + 0.75 * f * f + 0.25 * s * s) * (isBig ? 1 : 0.85)
    const hub = smoothstep(0.34, 0.33, s)
    const hubRing = exp(-((s - 0.27) * (s - 0.27)) / 0.0006)
    const ring = isBig ? exp(-((s - 0.965) * (s - 0.965)) / 0.0007) : 0.75 * exp(-((s - 0.98) * (s - 0.98)) / 0.0006)
    const halo = isBig ? 0.28 * exp(-abs(s - 0.965) / 0.09) : 0.08 * exp(-abs(s - 0.98) / 0.07)
    const lit = body * 0.95 + hubRing * 0.55 + ring * 1.5 + halo
    r = mix(r, 0.035 + 0.02 * s, hub) + hue.x * lit * surge
    g = mix(g, 0.036 + 0.02 * s, hub) + hue.y * lit * surge
    b = mix(b, 0.045 + 0.02 * s, hub) + hue.z * lit * surge
  }

  // The memory: a bar of light down the edge of each stick, softer where the light is let through.
  const stick = clamp(floor((x - 0.402) / 0.036), 0, 3)
  const mx = x - (0.42 + 0.036 * stick)
  if (v > 0.5 && v < 0.96) {
    const hue = neon(wave * 1.6 - v * 0.75 + stick * 0.06)
    const end = smoothstep(0.553, 0.563, v) * smoothstep(0.917, 0.907, v)
    const bar = end * (smoothstep(0.0062, 0.0046, abs(mx)) * (1.1 + 0.25 * sin(v * 160)) + 0.3 * exp(-abs(mx) / 0.007))
    r = r + hue.x * bar * surge
    g = g + hue.y * bar * surge
    b = b + hue.z * bar * surge
  }

  // The tank: coolant behind glass, brighter at its edges, with bubbles going up it.
  const tx = (x - TANK_AT) / 0.034
  if (abs(tx) < 1 && v > 0.489 && v < 0.9) {
    const round = sqrt(max(1 - tx * tx, 0))
    const top = 0.845 + 0.0018 * sin(x * 260 + time * 1.6)
    const isFull = v < top
    const cell = vec2(floor((x - TANK_AT + 0.034) / 0.0085), floor((v - time * 0.045) / 0.021))
    const pick = hash(cell.x + 3, cell.y + 7)
    const bx = fract((x - TANK_AT + 0.034) / 0.0085) - 0.5 - 0.22 * sin(time * 2 + pick * 40)
    const by = (fract((v - time * 0.045) / 0.021) - 0.5) * 2.47
    const ball = pick > 0.7 && isFull ? smoothstep(0.012, 0.004, abs(sqrt(bx * bx + by * by) - 0.12 - 0.16 * fract(pick * 31))) * round : 0
    const fill = isFull ? 0.3 + 0.38 * (1 - round) + 0.3 * smoothstep(0.02, 0, top - v) + 0.12 * noise(x * 40, v * 14 - time * 0.4) : 0.05
    const shine = 0.55 * exp(-((tx + 0.55) * (tx + 0.55)) / 0.006) + 0.2 * exp(-((tx - 0.7) * (tx - 0.7)) / 0.004)
    r = cool.x * fill * 1.25 * surge + shine * 0.5 + ball * 0.5
    g = cool.y * fill * 1.25 * surge + shine * 0.55 + ball * 0.6
    b = cool.z * fill * 1.25 * surge + shine * 0.62 + ball * 0.65
  }

  // The pump's window: a lit rim, and a wheel of curved vanes turning in the coolant.
  const wx = x - PUMP_AT
  const wy = v - PUMP_UP
  const ps = sqrt(wx * wx + wy * wy) / 0.068
  if (ps < 1.1) {
    const angle = atan(wy, wx)
    const f = fract(((angle - 1.5 * ps - time * 2.6 - spun) * 6) / TAU)
    const vane = smoothstep(0.03, 0.09, f) * smoothstep(0.52, 0.42, f) * smoothstep(0.2, 0.26, ps) * smoothstep(0.8, 0.76, ps)
    const rim = exp(-((ps - 0.93) * (ps - 0.93)) / 0.0011)
    const hue = neon(wave + 0.5 + angle / TAU)
    const wash = smoothstep(0.93, 0.85, ps) * (0.14 + 0.1 * ps)
    r = r + cool.x * (wash + 0.62 * vane) * surge + hue.x * rim * 1.15 * surge
    g = g + cool.y * (wash + 0.62 * vane) * surge + hue.y * rim * 1.15 * surge
    b = b + cool.z * (wash + 0.62 * vane) * surge + hue.z * rim * 1.15 * surge
  }

  // The cooler's ring, the strip along the floor, and the line down the card.
  const ox = x - 0.02
  const oy = v - 0.71
  const os = sqrt(ox * ox + oy * oy)
  const loop = exp(-((os - 0.075) * (os - 0.075)) / 0.000016) + 0.16 * exp(-abs(os - 0.075) / 0.012)
  const strip = exp(-((v - 0.15) * (v - 0.15)) / 0.0000045) * 1.2 + 0.12 * exp(-abs(v - 0.15) / 0.01)
  const cardLine = abs(x - 0.05) < 0.33 ? exp(-((v - 0.2965) * (v - 0.2965)) / 0.000004) : 0
  const across = neon(wave - x * 0.35)
  const more = (loop * 0.8 + strip + cardLine) * surge
  r = r + across.x * more
  g = g + across.y * more
  b = b + across.z * more

  // The pipe, clear with lit coolant in it, in front of all that.
  const metal = here.w > 0.96 ? 1 : 0
  if (pd < 0.016 && metal < 0.5) {
    const round = sqrt(max(1 - (pd / 0.0135) * (pd / 0.0135), 0))
    const flow = noise((x + v) * 46 + time * 0.9, (x - v) * 46 + 3)
    const on = smoothstep(0.0135, 0.0135 - 1.4 * soft, pd)
    const core = 0.42 + 0.42 * round + 0.3 * smoothstep(0.55, 0.85, flow)
    const shine = 0.5 * exp(-((pd - 0.0055) * (pd - 0.0055)) / 0.0000022)
    r = mix(r, cool.x * core * surge + shine * 0.45, on)
    g = mix(g, cool.y * core * surge + shine * 0.5, on)
    b = mix(b, cool.z * core * surge + shine * 0.6, on)
  }

  // The glass: a slow sheen across it, and a thumbscrew at each corner.
  const lean = u + 0.55 * v
  const sheen = 0.028 * exp(-(lean - 0.6) * (lean - 0.6) / 0.007) + 0.018 * exp(-(lean - 0.82) * (lean - 0.82) / 0.0012)
  r = r + sheen
  g = g + sheen * 1.05
  b = b + sheen * 1.2
  const nx = (min(u, 1 - u) * wide - 0.032) / 0.0155
  const ny = (min(v, 1 - v) - 0.032) / 0.0155
  const ns = sqrt(nx * nx + ny * ny)
  if (ns < 1.1) {
    const on = smoothstep(1, 0.9, ns)
    const knurl = ns > 0.72 ? 0.5 + 0.5 * sin(atan(ny, nx) * 26) : 0.65 + 0.3 * (nx * -0.5 + ny * 0.7)
    const slot = ns < 0.55 && abs(nx + ny) < 0.16 ? 0.2 : 1
    r = mix(r, 0.3 * knurl * slot + 0.05, on)
    g = mix(g, 0.305 * knurl * slot + 0.05, on)
    b = mix(b, 0.34 * knurl * slot + 0.06, on)
  }

  const calm = 1 - 0.62 * smoothstep(0.27, 0.41, u) * smoothstep(0.9, 0.77, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.6 * (ex * ex + ey * ey))
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.012
  r = 1 - exp(-r * 1.35)
  g = 1 - exp(-g * 1.35)
  b = 1 - exp(-b * 1.35)
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [inside, lamp, throwOn, glass] })

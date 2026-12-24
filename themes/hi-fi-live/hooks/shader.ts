// Hi-Fi Live. An evening with the good stereo on. At one side of the chat a tape deck turns its two
// big reels, with a row of level lights dancing under it; at the other two amber meters swing to the
// music over three glowing tubes and a heavy volume knob. Between them, behind the cloth, a woofer
// moves with the bass, and along the foot runs a tuner with its scale lit and its needle on the
// station. Nothing is really playing, but it keeps good time. A pointer is a lamp that rakes over
// the brushed metal, and a press turns it up: the needles jump, the tubes flare, and the cone kicks.
// The cabinet and the panels are drawn once, with their height; the picture lights them and plays.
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
// A number to its fourth power: the tight gleam on turned metal.
const pow4 = (n: number) => n * n * n * n
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = abs(x) - w + r
  const qy = abs(y) - h + r
  const ox = max(qx, 0)
  const oy = max(qy, 0)
  return min(max(qx, qy), 0) + sqrt(ox * ox + oy * oy) - r
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
const DECK = -0.53
const AMP = 0.53
const REEL = 0.112
const CONE_UP = 0.6
const TAPE = table([[-0.612, 0.445, 0.011], [-0.575, 0.418, 0.0085], [-0.53, 0.428, 0.0], [-0.485, 0.418, 0.0085], [-0.448, 0.445, 0.011]])

// xyz: color. w: height.
const set = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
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
  // Walnut, standing on end, in boards.
  const plank = floor((x + 0.02) / 0.13)
  const wave = noise(y * 2.2 + plank * 7, x * 14 + plank * 3)
  const ring = 0.5 + 0.5 * sin((x * 60 + wave * 8 + plank) * 2.2)
  const pore = noise(y * 24, x * 640)
  const wood = 0.75 + 0.34 * ring + 0.24 * (pore - 0.5) + 0.2 * (hash(plank + 9, 2) - 0.5)
  const joint = min(fract((x + 0.02) / 0.13), 1 - fract((x + 0.02) / 0.13)) * 0.13
  r = 0.21 * wood * (0.4 + 0.6 * smoothstep(0, 0.0018, joint))
  g = 0.112 * wood * (0.4 + 0.6 * smoothstep(0, 0.0018, joint))
  b = 0.06 * wood * (0.4 + 0.6 * smoothstep(0, 0.0018, joint))
  h = 0.1 + 0.05 * smoothstep(0, 0.003, joint)

  // The speaker's cloth behind the chat, in a rounded frame, with the shapes of two drivers in it.
  const cloth = box(x, y - 0.62, 0.325, 0.345, 0.03)
  put(cloth - 0.012, 0.16 * wood, 0.085 * wood, 0.045 * wood, 0.42)
  const weave = 0.75 + 0.25 * sin(x * 1500) * sin(y * 1500)
  put(cloth, 0.075 * weave, 0.066 * weave, 0.058 * weave, 0.14 + 0.03 * weave)

  // Brushed aluminum for the panels, darker for the deck.
  const brush = 0.8 + 0.28 * noise(x * 4, y * 520) + 0.1 * noise(x * 14, y * 900)
  const deck = box(x - DECK, y - 0.655, 0.133, 0.315, 0.01)
  put(deck, 0.125 * brush, 0.125 * brush, 0.135 * brush, 0.4)
  put(abs(deck + 0.004) - 0.0012, 0.34, 0.33, 0.33, 0.44)
  const low = box(x - DECK, y - 0.185, 0.133, 0.115, 0.01)
  put(low, 0.125 * brush, 0.125 * brush, 0.135 * brush, 0.4)
  put(box(x - DECK, y - 0.205, 0.117, 0.075, 0.005), 0.012, 0.012, 0.015, 0.2)
  const amp = box(x - AMP, y - 0.525, 0.133, 0.445, 0.01)
  put(amp, 0.42 * brush, 0.4 * brush, 0.375 * brush, 0.4)
  put(abs(amp + 0.004) - 0.0012, 0.72, 0.69, 0.64, 0.46)
  const tuner = box(x, y - 0.13, 0.345, 0.095, 0.01)
  put(tuner, 0.42 * brush, 0.4 * brush, 0.375 * brush, 0.4)
  put(abs(tuner + 0.004) - 0.0012, 0.72, 0.69, 0.64, 0.46)

  // The deck: two spindles, a head block, guides for the tape, and piano keys.
  for (const k of [0, 1]) {
    const qx = x - DECK
    const qy = y - (0.838 - 0.247 * k)
    put(sqrt(qx * qx + qy * qy) - REEL - 0.006, 0.05, 0.05, 0.057, 0.28)
  }
  put(box(x - DECK, y - 0.43, 0.036, 0.026, 0.005), 0.42 * brush, 0.41 * brush, 0.41 * brush, 0.8)
  put(box(x - DECK, y - 0.421, 0.026, 0.0052, 0.002), 0.06, 0.06, 0.07, 0.72)
  for (const i of [0, 1, 3, 4]) {
    const t = TAPE.at(i)
    const d = sqrt((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y))
    put(d - t.z, 0.55, 0.54, 0.53, 0.86)
    put(d - t.z * 0.45, 0.2, 0.2, 0.21, 0.95)
  }
  for (const k of range(5)) {
    const qx = x - DECK - 0.0455 * (k - 2)
    const d = box(qx, y - 0.368, 0.0205, 0.0155, 0.003)
    put(d, k === 0 ? 0.42 : 0.5, k === 0 ? 0.06 : 0.49, k === 0 ? 0.05 : 0.47, 0.72 + 0.16 * smoothstep(0.35, 0.384, y))
    if (k === 1) put(max(abs(y - 0.367) * 1.2 + (qx - 0.001) * 0.7 - 0.0052, -qx - 0.006), 0.05, 0.05, 0.06, 0.8)
    if (k === 2) put(max(abs(abs(qx) - 0.0042) - 0.0018, abs(y - 0.367) - 0.0062), 0.05, 0.05, 0.06, 0.8)
    if (k === 3) put(max(abs(qx), abs(y - 0.367)) - 0.0056, 0.05, 0.05, 0.06, 0.8)
  }
  // Knobs under the level lights.
  for (const k of range(4)) {
    const qx = x - DECK - 0.062 * (k - 1.5)
    const qy = y - 0.1
    const d = sqrt(qx * qx + qy * qy)
    put(d - 0.0165, 0.2, 0.2, 0.21, 0.6)
    put(d - 0.0135, 0.44 + 0.2 * cos(atan(qy, qx) * 2 - 1.4), 0.43 + 0.2 * cos(atan(qy, qx) * 2 - 1.4), 0.42 + 0.2 * cos(atan(qy, qx) * 2 - 1.4), 0.9)
    put(max(abs(qx - 0.004 * (k - 1)) - 0.0012, max(0.003 - qy, qy - 0.0125)), 0.9, 0.35, 0.12, 0.92)
  }

  // The amplifier: two meters behind glass, and a bay for the tubes.
  for (const k of [0, 1]) {
    const qx = x - AMP
    const qy = y - (0.868 - 0.182 * k)
    put(box(qx, qy, 0.117, 0.08, 0.008), 0.09, 0.085, 0.08, 0.62)
    put(box(qx, qy, 0.109, 0.072, 0.005), 0.02, 0.016, 0.01, 0.3)
  }
  put(box(x - AMP, y - 0.482, 0.117, 0.092, 0.008), 0.1, 0.095, 0.09, 0.6)
  put(box(x - AMP, y - 0.482, 0.11, 0.085, 0.006), 0.028, 0.02, 0.015, 0.1)
  for (const k of range(3)) {
    const qx = x - AMP - 0.072 * (k - 1)
    put(max(abs(qx) - 0.0235, abs(y - 0.408) - 0.011), 0.09, 0.075, 0.065, 0.5)
  }
  // The volume knob, turned on a lathe and knurled at its edge, with dots round it.
  const kx = x - AMP
  const ky = y - 0.245
  const kd = sqrt(kx * kx + ky * ky)
  const ka = atan(ky, kx)
  if (kd > 0.082 && kd < 0.098 && !(ky < 0 && abs(kx) < 0.05)) {
    const near = abs(fract((ka * 32) / TAU) - 0.5)
    put((near - 0.13) * kd * 0.196 + abs(kd - 0.09) * 0.4, 0.1, 0.09, 0.08, 0.38)
  }
  put(kd - 0.074 - 0.0012 * cos(ka * 90), 0.3, 0.29, 0.28, 0.75)
  const turned = 0.5 + 0.38 * cos(ka * 2 - 1.3) * cos(ka * 2 - 1.3) + 0.06 * sin(kd * 2600)
  put(kd - 0.063, 0.8 * turned, 0.77 * turned, 0.72 * turned, 1)
  put(abs(kd - 0.066) - 0.0012, 0.16, 0.15, 0.15, 0.9)
  // Two small switches under it.
  for (const k of [-1, 1]) {
    put(sqrt((x - AMP - 0.06 * k) * (x - AMP - 0.06 * k) + (y - 0.118) * (y - 0.118)) - 0.0125, 0.55, 0.53, 0.5, 0.6)
    put(box(x - AMP - 0.06 * k, y - 0.124, 0.0042, 0.0125, 0.003), 0.78, 0.76, 0.72, 0.9)
  }

  // The tuner: a long window, a flywheel knob at one end, and buttons at the other.
  put(box(x + 0.035, y - 0.145, 0.225, 0.052, 0.006), 0.1, 0.095, 0.09, 0.6)
  put(box(x + 0.035, y - 0.145, 0.218, 0.045, 0.004), 0.018, 0.014, 0.01, 0.3)
  const tx = x - 0.265
  const ty = y - 0.135
  const td = sqrt(tx * tx + ty * ty)
  const ta = atan(ty, tx)
  put(td - 0.054 - 0.001 * cos(ta * 70), 0.3, 0.29, 0.28, 0.75)
  put(td - 0.045, 0.8 * (0.5 + 0.38 * cos(ta * 2 - 1.3) * cos(ta * 2 - 1.3)), 0.77 * (0.5 + 0.38 * cos(ta * 2 - 1.3) * cos(ta * 2 - 1.3)), 0.72 * (0.5 + 0.38 * cos(ta * 2 - 1.3) * cos(ta * 2 - 1.3)), 1)
  put(sqrt((tx - 0.02) * (tx - 0.02) + (ty - 0.02) * (ty - 0.02)) - 0.0085, 0.35, 0.34, 0.33, 0.82)
  for (const k of range(6)) put(box(x + 0.21 - 0.07 * k, y - 0.064, 0.024, 0.0105, 0.002), 0.6, 0.58, 0.54, 0.72)

  // Screws at the corners of each panel.
  const cx = abs(abs(x) - 0.53) - 0.12
  for (const at of [0.955, 0.355, 0.285, 0.085]) {
    const isRight = x > 0
    if ((isRight && (at === 0.955 || at === 0.085)) || !isRight) {
      const d = sqrt(cx * cx + (y - at) * (y - at))
      put(d - 0.0062, 0.5, 0.49, 0.47, 0.55)
      if (abs(cx + (y - at) * 0.6) < 0.001 && d < 0.0055) put(-0.01, 0.1, 0.1, 0.1, 0.45)
    }
  }
  return vec4(r, g, b, h)
})

// What the music is doing, the same everywhere. x: bass. y: middle. z: treble. w: how far a press
// has turned it up.
const music = buffer({ size: [1, 1], float: 32 }, () => {
  let up = 0
  for (const finger of pointers) up = max(up, finger.down * smoothstep(0, 0.1, finger.age) * exp(-finger.age * 1.1))
  const beat = time * 1.55
  const kick = exp(-fract(beat) * 4.2)
  const snare = mod(floor(beat), 2) > 0.5 ? exp(-fract(beat) * 5.5) : 0
  const phrase = 0.72 + 0.28 * sin(time * 0.31) * sin(time * 0.17 + 1)
  const bass = (0.24 + 0.62 * kick + 0.12 * sin(time * 2.9)) * phrase
  const middle = (0.36 + 0.3 * snare + 0.22 * noise(time * 3.4, 3) + 0.1 * sin(time * 1.3)) * phrase
  const treble = (0.2 + 0.34 * exp(-fract(beat * 2 + 0.5) * 5) + 0.24 * noise(time * 6.5, 9)) * phrase
  return vec4(bass, middle, treble, up)
})

// x and y: which way a pointer's lamp lies, times its strength. z: its strength.
const lamp = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let lx = 0
  let ly = 0
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.05)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
  }
  return vec4(lx, ly, power, 1)
})

const front = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const soft = 0.8 * (p.px / size.y)
  const here = set.sample(vec2(u, v))
  const slopeX = set.sample(vec2(u + 1.2 / size.x, v)).w - set.sample(vec2(u - 1.2 / size.x, v)).w
  const slopeY = set.sample(vec2(u, v + 1.2 / size.y)).w - set.sample(vec2(u, v - 1.2 / size.y)).w
  const tall = set.sample(vec2(u - 0.0055, v + 0.0105)).w
  const shade = 1 - 0.5 * smoothstep(0.08, 0.42, tall - here.w)
  const work = lamp.sample(vec2(u, v))
  const sound = music.at(vec2(0, 0))
  const up = sound.w
  const bass = sound.x * (1 + 0.6 * up) + 0.25 * up
  const middle = sound.y * (1 + 0.6 * up) + 0.25 * up
  const treble = sound.z * (1 + 0.6 * up) + 0.25 * up

  const key = clamp(0.62 + 1.7 * (slopeX * 0.5 - slopeY * 0.8), 0.04, 2.4) * shade
  const rake = clamp(work.z * 0.8 - 2.5 * (slopeX * work.x + slopeY * work.y), 0, 3)
  // Amber light from the meters and the tubes spills on what is round them.
  const ax = x - AMP
  const amber = 0.55 * exp(-(ax * ax * 1.6 + (v - 0.77) * (v - 0.77)) / 0.05) + (0.35 + 0.3 * bass) * exp(-(ax * ax * 1.4 + (v - 0.47) * (v - 0.47)) / 0.03)
  const dial = 0.4 * exp(-(max(abs(x + 0.035) - 0.2, 0) * max(abs(x + 0.035) - 0.2, 0) + (v - 0.145) * (v - 0.145)) / 0.012)
  let r = here.x * (key * 1.5 + rake * 1.4 + amber * 1.5 + dial * 1.2)
  let g = here.y * (key * 1.5 + rake * 1.35 + amber * 0.78 + dial * 0.95)
  let b = here.z * (key * 1.55 + rake * 1.3 + amber * 0.25 + dial * 0.4)

  // The woofer behind its cloth: a cone in a rubber ring that moves with the bass, and a tweeter.
  const wy = v - CONE_UP + 0.05
  const wd = sqrt(x * x + wy * wy)
  if (wd < 0.24 && v < 0.94) {
    const push = (bass - 0.35) * 0.02
    const c = wd * (1 - push * 2)
    const light = 0.6 + 0.4 * cos(atan(wy, x) - 2.1)
    const roll = smoothstep(0.022, 0.0, abs(c - 0.192))
    const cone = smoothstep(0.176, 0.17, c)
    const cap = smoothstep(0.058, 0.054, c)
    const shape = cone * (0.055 + 0.05 * light * (c / 0.17) + push * 2.2) + roll * 0.09 * light + cap * (0.05 * (1 - light) + push * 2)
    r = r + shape * 0.75
    g = g + shape * 0.68
    b = b + shape * 0.62
  }
  const td = sqrt(x * x + (v - 0.87) * (v - 0.87))
  const dome = smoothstep(0.034, 0.03, td) * (0.05 + 0.05 * treble) + 0.05 * smoothstep(0.006, 0, abs(td - 0.05))
  r = r + dome * 0.8
  g = g + dome * 0.74
  b = b + dome * 0.68

  // The reels: three windows in each, brown tape wound inside, more on one than the other.
  const k = v > 0.715 ? 0 : 1
  const rx = x - DECK
  const ry = v - (0.838 - 0.247 * k)
  const rd = sqrt(rx * rx + ry * ry)
  if (rd < REEL + 0.004) {
    const spot = atan(ry, rx)
    const turn = spot + time * (k === 0 ? 1.15 : 1.75)
    const full = k === 0 ? 0.095 : 0.068
    const wound = rd < full ? 0.09 + 0.035 * sin(rd * 3800) + 0.075 * pow4(cos(spot - 0.8)) : 0.015
    r = mix(r, wound * 1.25, 1)
    g = mix(g, wound * 0.82, 1)
    b = mix(b, wound * 0.58, 1)
    // The plate: a rim, a hub, and three broad arms.
    const arm = abs(fract((turn * 3) / TAU) - 0.5) * (TAU / 3) * rd
    const open = min(min(rd - 0.036, 0.1 - rd), arm - 0.019 - 0.1 * (0.1 - rd) * 0.2)
    const metal = max(-open, 0) > 0 || rd > 0.1 ? 1 : 0
    const cover = max(smoothstep(soft, -soft, open), smoothstep(0.1 - soft, 0.1 + soft, rd)) * smoothstep(REEL + soft, REEL - soft, rd)
    const face = 0.34 + 0.55 * pow4(cos(spot - 0.8)) + 0.05 * sin(rd * 1700) + 0.35 * smoothstep(0.0028, 0.0004, abs(open)) + 0.8 * work.z
    r = mix(r, face * 0.8, cover * metal)
    g = mix(g, face * 0.79, cover * metal)
    b = mix(b, face * 0.8, cover * metal)
    const hub = smoothstep(0.0135 + soft, 0.0135 - soft, rd)
    const key3 = abs(fract((turn * 3) / TAU) - 0.5) < 0.1 && rd > 0.004 ? 0.12 : 0.6
    r = mix(r, key3 * 0.9, hub)
    g = mix(g, key3 * 0.88, hub)
    b = mix(b, key3 * 0.86, hub)
  }
  // The tape itself, from the top reel down past the head and up to the other.
  const t1 = abs(x - mix(-0.628, -0.623, (v - 0.44) / 0.4)) - 0.0016
  const t2 = abs(x - mix(-0.437, -0.462, (v - 0.44) / 0.15)) - 0.0016
  const t3 = abs(v - 0.4075) - 0.0016
  const tape = v > 0.44 && v < 0.84 ? (v < 0.59 ? min(t1, t2) : t1) : abs(x - DECK) < 0.085 ? t3 : 1
  const onTape = smoothstep(soft, -soft, tape) * (x < -0.4 ? 1 : 0)
  r = mix(r, 0.2, onTape)
  g = mix(g, 0.12, onTape)
  b = mix(b, 0.08, onTape)

  // The level lights: twelve columns, green to amber to red, with a peak that hangs.
  const ex = (x - DECK + 0.111) / 0.0185
  const ey = (v - 0.137) / 0.0112
  if (ex > 0 && ex < 12 && ey > 0 && ey < 12) {
    const n = floor(ex)
    const m = floor(ey)
    const level = (n < 4 ? mix(bass, middle, n / 4) : mix(middle, treble, (n - 4) / 8)) * (0.72 + 0.5 * noise(n * 3.1, time * 4.5)) * 13
    const inLight = max(abs(fract(ex) - 0.5) - 0.36, abs(fract(ey) - 0.5) - 0.3) < 0 ? 1 : 0
    const peak = floor(level * 1.12 + 1.3 + 1.5 * noise(n * 7, time * 0.9))
    const on = m < level || m === peak ? 1 : 0.06
    const hot = m > 9 ? 1 : 0
    const warm = m > 6 ? 1 : 0
    r = r + inLight * on * (hot > 0.5 ? 1.5 : warm > 0.5 ? 1.35 : 0.12)
    g = g + inLight * on * (hot > 0.5 ? 0.12 : warm > 0.5 ? 0.72 : 1.05)
    b = b + inLight * on * (hot > 0.5 ? 0.08 : warm > 0.5 ? 0.08 : 0.42)
  }

  // The meters: amber paper lit from below, a scale, a red end, and a needle with its shadow.
  const j = v > 0.777 ? 0 : 1
  const mx = x - AMP
  const my = v - (0.868 - 0.182 * j)
  const pane = box(mx, my, 0.107, 0.07, 0.004)
  if (pane < 0) {
    const lit = (0.78 + 0.18 * exp(-(mx * mx + (my + 0.07) * (my + 0.07)) / 0.008)) * (0.95 + 0.12 * bass)
    r = 1.15 * lit
    g = 0.66 * lit
    b = 0.17 * lit
    const px = mx
    const py = my + 0.082
    const pd = sqrt(px * px + py * py)
    const at = atan(px, py)
    const inArc = abs(at) < 0.86
    const isRed = at > 0.45
    const line = inArc ? smoothstep(0.0011 + soft, 0.0004, abs(pd - 0.112)) + (isRed ? smoothstep(0.0036, 0.0028, abs(pd - 0.1165)) : 0) : 0
    const mark = (at + 0.86) / 0.1433
    const isLong = mod(floor(mark + 0.5), 2) < 0.5
    const tick = inArc || abs(at) < 0.875 ? smoothstep(0.0012 + soft, 0.0005, abs(fract(mark + 0.5) - 0.5) * 0.1433 * pd) * (pd > 0.112 && pd < (isLong ? 0.126 : 0.1195) ? 1 : 0) : 0
    const ink = min(line + tick, 1)
    r = mix(r, isRed ? 0.62 : 0.07, ink)
    g = mix(g, isRed ? 0.03 : 0.035, ink)
    b = mix(b, 0.02, ink)
    const level = clamp(j === 0 ? 0.5 * bass + 0.55 * middle : 0.4 * bass + 0.5 * middle + 0.22 * treble, 0, 1.12)
    const lean = mix(-0.8, 0.8, level)
    const off = px * cos(lean) - py * sin(lean)
    const along = px * sin(lean) + py * cos(lean)
    const cast = smoothstep(0.0028, 0.0004, abs(off - 0.0035)) * (along > 0.02 && along < 0.12 ? 0.4 : 0)
    r = r * (1 - cast)
    g = g * (1 - cast)
    b = b * (1 - cast)
    const needle = smoothstep(0.0011 + soft, 0.0011 - soft, abs(off)) * (along > 0.01 && along < 0.122 ? 1 : 0)
    r = mix(r, 0.03, needle)
    g = mix(g, 0.02, needle)
    b = mix(b, 0.02, needle)
    const boss = smoothstep(0.032, 0.03, pd)
    r = mix(r, 0.05, boss)
    g = mix(g, 0.04, boss)
    b = mix(b, 0.035, boss)
    const inner = smoothstep(0, -0.012, pane)
    r = r * (0.55 + 0.45 * inner)
    g = g * (0.5 + 0.5 * inner)
    b = b * (0.5 + 0.5 * inner)
    const glare = 0.1 * exp(-(mx + my * 0.8 + 0.04) * (mx + my * 0.8 + 0.04) / 0.0003)
    r = r + glare
    g = g + glare
    b = b + glare
  }

  // The tubes: glass bottles with a mirrored top, plates inside, and a filament that glows.
  const n = clamp(floor((x - AMP + 0.108) / 0.072), 0, 2)
  const qx = x - AMP - 0.072 * (n - 1)
  const qy = v - 0.419
  if (abs(qx) < 0.026 && qy > 0 && qy < 0.142) {
    const body = qy > 0.116 ? sqrt(qx * qx + (qy - 0.116) * (qy - 0.116)) - 0.0225 : abs(qx) - 0.0225
    const heat = 0.75 + 0.35 * bass + 0.7 * up + 0.05 * sin(time * 3 + n)
    if (body < 0) {
      const round = sqrt(max(1 - (qx / 0.0225) * (qx / 0.0225), 0))
      const plate = max(abs(qx) - 0.0115, abs(qy - 0.058) - 0.034)
      const inPlate = smoothstep(soft, -soft, plate)
      const slit = smoothstep(0.0026, 0.0008, abs(qx)) * (abs(qy - 0.058) < 0.031 ? 1 : 0)
      const wire = smoothstep(0.0018, 0.0004, abs(abs(qx) - 0.0055 - 0.002 * sin(qy * 420))) * (qy > 0.09 && qy < 0.103 ? 1 : 0)
      const glow = exp(-(qx * qx) / 0.00009 - (qy - 0.058) * (qy - 0.058) / 0.0016)
      const silver = smoothstep(0.104, 0.12, qy)
      r = mix(0.05 + 0.5 * glow * heat, 0.1 + 0.3 * glow * heat, inPlate) + slit * 1.5 * heat + wire * 1.6 * heat
      g = mix(0.03 + 0.19 * glow * heat, 0.085 + 0.1 * glow * heat, inPlate) + slit * 0.62 * heat + wire * 0.75 * heat
      b = mix(0.022 + 0.05 * glow * heat, 0.08 + 0.02 * glow * heat, inPlate) + slit * 0.14 * heat + wire * 0.2 * heat
      const chrome = silver * (0.2 + 0.6 * pow4(cos((qx / 0.0225) * 1.6 + 0.5)))
      r = mix(r, chrome, silver * 0.85)
      g = mix(g, chrome * 0.97, silver * 0.85)
      b = mix(b, chrome * 0.98, silver * 0.85)
      const shine = 0.5 * exp(-(qx + 0.0125) * (qx + 0.0125) / 0.0000022) + 0.25 * (1 - round)
      r = r + shine * 0.5
      g = g + shine * 0.45
      b = b + shine * 0.42
    }
    const halo = 0.2 * heat * exp(-max(body, 0) / 0.01)
    r = r + (body > 0 ? halo : 0)
    g = g + (body > 0 ? halo * 0.4 : 0)
    b = b + (body > 0 ? halo * 0.1 : 0)
  }

  // The tuner's scale: warm light behind it, marks in two rows, and a red needle that drifts a hair.
  const sx = x + 0.035
  const sy = v - 0.145
  if (box(sx, sy, 0.216, 0.043, 0.003) < 0) {
    const lit = 0.34 + 0.2 * exp(-(sy + 0.02) * (sy + 0.02) / 0.0008)
    r = lit * 0.95
    g = lit * 0.62
    b = lit * 0.24
    const m = (sx + 0.2) / 0.01
    const isTen = mod(floor(m + 0.5), 5) < 0.5
    const tick = sx > -0.202 && sx < 0.202 ? smoothstep(0.0009 + soft, 0.0004, abs(fract(m + 0.5) - 0.5) * 0.01) * (max(abs(sy - 0.017) - (isTen ? 0.0085 : 0.0045), 0) === 0 || max(abs(sy + 0.02) - (isTen ? 0.0085 : 0.0045), 0) === 0 ? 1 : 0) : 0
    const rail = smoothstep(0.0009 + soft, 0.0004, abs(sy + 0.0015)) * (abs(sx) < 0.202 ? 1 : 0)
    const ink = max(tick, rail)
    r = r + ink * 0.75
    g = g + ink * 0.62
    b = b + ink * 0.38
    const at = 0.058 + 0.0016 * sin(time * 0.4) + 0.02 * up
    const needle = smoothstep(0.0013 + soft, 0.0013 - soft, abs(sx - at))
    const near = 0.35 * exp(-abs(sx - at) / 0.006)
    r = mix(r, 1.5, needle) + near
    g = mix(g, 0.2, needle) + near * 0.15
    b = mix(b, 0.1, needle) + near * 0.06
  }
  // A lamp that says it is in stereo, and the volume knob's mark.
  const lampD = (x - 0.196) * (x - 0.196) + (v - 0.18) * (v - 0.18)
  r = r + 1.3 * exp(-lampD / 0.000012) + 0.16 * exp(-lampD / 0.0004)
  g = g + 0.25 * exp(-lampD / 0.000012)
  const vx = x - AMP
  const vy = v - 0.245
  const lean = 0.9 - 1.5 * up
  const mark = abs(vx * cos(lean) - vy * sin(lean))
  const alongV = vx * sin(lean) + vy * cos(lean)
  const onMark = smoothstep(0.0017 + soft, 0.0017 - soft, mark) * (alongV > 0.036 && alongV < 0.059 ? 1 : 0)
  r = mix(r, 1.2, onMark)
  g = mix(g, 0.45, onMark)
  b = mix(b, 0.12, onMark)

  const calm = 1 - 0.6 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const cx = u - 0.5
  const cy = v - 0.5
  const frame = calm * (1 - 0.7 * (cx * cx + cy * cy))
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.012
  r = 1 - exp(-r * 1.25)
  g = 1 - exp(-g * 1.25)
  b = 1 - exp(-b * 1.25)
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [set, music, lamp, front] })

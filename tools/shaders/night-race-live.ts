// Night Race Live. A race circuit at night, seen from the air with the shutter left open: the cars
// themselves are gone and only their lights remain, long ribbons of white and red that run round
// the track, bunch up into the corners, and stretch out down the straights. The track loops round
// the chat, with striped kerbs and gravel at its corners, a starting grid and a checkered line,
// and floodlights that throw pools of light on the tarmac and the grass. A pointer is a spotlight
// from above. A press is the start: the lights go out and a pack of cars streams away from the grid.
// The track is measured once (how far each spot is from its middle line, and how far round the lap
// it is); the picture draws the tarmac, the lights, and the ribbons from that.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

const TAU = 6.28318
// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// Half the track's width.
const HALF = 0.032
// Where round the lap the starting line is.
const START = 0.585

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)

// Ribbons: where across the track each runs (-1 to 1), how many cars share it, how many laps a
// second they do, and where they start. The two outer ones on each side are red tail lights and
// the two in the middle are white headlights.
const RIBBONS = table([[-0.74, 2, 0.05, 0.1], [-0.46, 3, 0.044, 0.5], [-0.16, 2, 0.058, 0.8], [0.14, 3, 0.041, 0.3], [0.44, 1, 0.066, 0.65], [0.74, 3, 0.047, 0.05]])
// Floodlights round the outside.
const LAMPS = table([[0.559, 0.624, 0, 0], [0.143, 0.891, 0, 0], [-0.463, 0.862, 0, 0], [-0.803, 0.559, 0, 0], [-0.618, 0.211, 0, 0], [-0.049, 0.082, 0, 0], [0.474, 0.269, 0, 0]])

// x: how far from the middle line, left of travel positive. y and z: how far round the lap, as a
// cosine and a sine so the join does not show. w: how sharply the track turns there.
const course = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const x = (p.uv.x - MIDDLE) * (size.x / size.y)
  const y = p.uv.y
  // The nearest spot on the middle line, found by starting from the plain oval's angle and
  // stepping toward where the line runs square to the way here.
  let a = atan((y - 0.5) / 0.31, (x + 0.11) / 0.52)
  let px = 0
  let py = 0
  let x1 = 0
  let y1 = 0
  let x2 = 0
  let y2 = 0
  for (const step of range(5)) {
    px = -0.11 + 0.52 * (cos(a) + 0.16 * cos(2 * a + 1.0) + 0.09 * cos(3 * a + 0.3) + 0.05 * cos(5 * a))
    py = 0.5 + 0.31 * (sin(a) + 0.2 * sin(2 * a + 0.4) - 0.14 * sin(3 * a + 1.3) + 0.06 * sin(4 * a + 2))
    x1 = -0.52 * (sin(a) + 0.32 * sin(2 * a + 1.0) + 0.27 * sin(3 * a + 0.3) + 0.25 * sin(5 * a))
    y1 = 0.31 * (cos(a) + 0.4 * cos(2 * a + 0.4) - 0.42 * cos(3 * a + 1.3) + 0.24 * cos(4 * a + 2))
    x2 = -0.52 * (cos(a) + 0.64 * cos(2 * a + 1.0) + 0.81 * cos(3 * a + 0.3) + 1.25 * cos(5 * a))
    y2 = 0.31 * (-sin(a) - 0.8 * sin(2 * a + 0.4) + 1.26 * sin(3 * a + 1.3) - 0.96 * sin(4 * a + 2))
    const lean = (px - x) * x1 + (py - y) * y1
    const firm = x1 * x1 + y1 * y1 + (px - x) * x2 + (py - y) * y2
    // The last turn of the loop only measures: the angle stays where it settled.
    a = a - (step < 4 ? clamp(lean / max(firm, 0.03), -0.35, 0.35) : 0)
  }
  const qx = x - px
  const qy = y - py
  const speed = sqrt(x1 * x1 + y1 * y1)
  const bend = (x1 * y2 - y1 * x2) / (speed * speed * speed)
  return vec4(sqrt(qx * qx + qy * qy) * (x1 * qy - y1 * qx > 0 ? 1 : -1), cos(a), sin(a), clamp(bend * 0.09, -1, 1))
})

// What the pointers do, the same all over: where the newest one is (x and y, as parts of the
// window), how strong its spotlight is (z), and how long ago the newest press was (w).
const marshal = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0.5
  let atY = 0.5
  let power = 0
  let age = 9
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    atX = mix(atX, finger.at.x / size.x, here > power ? 1 : 0)
    atY = mix(atY, finger.at.y / size.y, here > power ? 1 : 0)
    power = max(power, here)
    age = finger.down > 0.5 && finger.age < age ? finger.age : age
  }
  return vec4(atX + 0 * p.uv.x, atY, power, age)
})

const night = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const c = course.sample(vec2(u, v))
  const off = c.x
  const far = abs(off)
  const lap = atan(c.z, c.y) / TAU + 0.5
  const hit = marshal.sample(vec2(0.5, 0.5))

  // Light on the ground: the floodlights' pools, and the spotlight under a pointer.
  let pool = 0
  let bulbs = 0
  for (const i of range(7)) {
    const l = LAMPS.at(i)
    const dx = x - l.x
    const dy = v - l.y
    const d = dx * dx + dy * dy
    pool = pool + exp(-d / 0.02)
    // A bulb with a small four-point flare.
    bulbs = bulbs + exp(-d / 0.00003) + 0.6 * exp(-abs(dx * dy) / 0.0000022 - d / 0.0007)
  }
  const sx = (u - hit.x) * wide
  const sy = v - hit.y
  const spot = hit.z * exp(-(sx * sx + sy * sy) / 0.008)
  const light = 1 + 4.2 * pool + 3 * spot

  // The ground: mown grass in two tones outside, tarmac on the track, a white line down each
  // edge, striped kerbs and gravel where it bends, and the grid before the starting line.
  const grit = hash(floor(p.point.x * 1.2), floor(p.point.y * 1.2))
  const mown = 0.92 + 0.08 * smoothstep(0.4, 0.6, fract((x * 0.7 + v) * 22))
  let r = 0.012 * mown * light
  let g = (0.034 + 0.008 * grit) * mown * light
  let b = 0.02 * mown * light
  const bends = smoothstep(0.32, 0.62, abs(c.w))
  // Gravel on the outside of a bend.
  const outside = off * c.w < 0 ? 1 : 0
  const gravel = bends * outside * smoothstep(HALF + 0.05, HALF + 0.035, far) * (far > HALF ? 1 : 0)
  r = mix(r, (0.085 + 0.03 * grit) * light, gravel)
  g = mix(g, (0.07 + 0.025 * grit) * light, gravel)
  b = mix(b, (0.048 + 0.02 * grit) * light, gravel)
  const stripe = fract(lap * 230) < 0.5 ? 1 : 0
  const kerb = bends * smoothstep(HALF + 0.009, HALF + 0.0075, far) * smoothstep(HALF - 0.001, HALF + 0.0005, far)
  r = mix(r, mix(0.55, 0.5, stripe) * light, kerb)
  g = mix(g, mix(0.05, 0.5, stripe) * light, kerb)
  b = mix(b, mix(0.045, 0.48, stripe) * light, kerb)
  const road = smoothstep(HALF + 0.0012, HALF - 0.0012, far)
  const tar = (0.034 + 0.014 * grit - 0.012 * exp(-(off * off) / 0.00012)) * light
  r = mix(r, tar, road)
  g = mix(g, tar * 1.03, road)
  b = mix(b, tar * 1.16, road)
  const line = smoothstep(0.0016, 0.0006, abs(far - HALF + 0.0035)) * 0.5 * light
  r = r + line
  g = g + line
  b = b + line
  // The starting line, checkered, and two rows of grid boxes behind it.
  const back = fract(START - lap + 1.5) - 0.5
  const checker = abs(back) < 0.0022 && far < HALF - 0.004 ? (fract(off * 150) < 0.5 ? 1 : 0) * (back > 0 ? 1 : 0) + (fract(off * 150) < 0.5 ? 0 : 1) * (back > 0 ? 0 : 1) : 0
  const row = fract(back * 95 + (off > 0 ? 0.5 : 0))
  const box = back > 0.004 && back < 0.085 && row < 0.16 && abs(abs(off) - HALF * 0.5) < 0.0075 ? 1 : 0
  const paint = max(checker, box * 0.7) * light * 0.75
  r = r + paint
  g = g + paint
  b = b + paint

  // The ribbons: unbroken lines of light all the way round, as a long exposure leaves them, each
  // brighter where a car is passing and for a while behind it. They cut toward the inside of
  // each bend, as a racing line does, and each color has a soft bloom round it.
  const line2 = clamp(c.w * 0.36, -0.36, 0.36)
  let tr = 0
  let tg = 0
  let tb = 0
  for (const k of range(6)) {
    const ribbon = RIBBONS.at(k)
    const across = off - (ribbon.x * (1 - 0.3 * abs(c.w)) + line2) * HALF * 0.78
    const behind = 1 - fract((lap - time * ribbon.z) * ribbon.y + ribbon.w)
    const glow = (0.5 + 1.1 * exp(-behind * 4.2) + 2.2 * exp(-behind * 90)) * exp(-(across * across) / 0.0000048)
    const white = k === 2 || k === 3 ? 1 : 0
    tr = tr + glow
    tg = tg + glow * mix(0.06, 0.9, white)
    tb = tb + glow * mix(0.03, 0.62, white)
  }
  const mid = off - line2 * HALF * 0.78
  const whiteBloom = 0.34 * exp(-(mid * mid) / 0.00009)
  const redBloom = 0.3 * exp(-((abs(mid) - HALF * 0.47) * (abs(mid) - HALF * 0.47)) / 0.00011)
  tr = tr + whiteBloom + redBloom
  tg = tg + whiteBloom * 0.8 + redBloom * 0.05
  tb = tb + whiteBloom * 0.5 + redBloom * 0.03

  // Beside the starting straight: a grandstand of small lights on the outside, and on the
  // inside a pit lane with a row of lit garages.
  const stand = back > -0.03 && back < 0.12 && off < -HALF - 0.022 && off > -HALF - 0.066 ? 1 : 0
  const seatX = floor(lap * 1500)
  const seatY = floor(off * 520)
  const seat = hash(seatX, seatY)
  const crowd = stand * (seat > 0.45 ? 1 : 0) * smoothstep(0.42, 0.2, abs(fract(lap * 1500) - 0.5)) * smoothstep(0.42, 0.2, abs(fract(off * 520) - 0.5)) * (0.35 + 0.65 * abs(sin(time * (0.6 + 2 * seat) + seat * 40)))
  const pits = back > -0.02 && back < 0.11 ? 1 : 0
  const laneIn = pits * smoothstep(0.0075, 0.006, abs(off - HALF - 0.021))
  const garage = pits * (off > HALF + 0.034 && off < HALF + 0.052 ? 1 : 0) * (fract(lap * 210) < 0.8 ? 1 : 0)
  r = mix(r, 0.04 * light, laneIn) + crowd * mix(0.9, 0.3, fract(seat * 7.3)) + garage * 0.5
  g = mix(g, 0.042 * light, laneIn) + crowd * mix(0.75, 0.55, fract(seat * 3.1)) + garage * 0.44
  b = mix(b, 0.05 * light, laneIn) + crowd * mix(0.5, 0.95, fract(seat * 5.7)) + garage * 0.3

  // A press: the pack leaves the grid and runs the lap once, fading as it goes.
  const gone = fract(lap - START - min(hit.w, 9) * 0.17 + 1.5) - 0.5
  const pack = (hit.w < 7 ? 1 : 0) * exp(-(gone * gone) / 0.0014) * exp(-hit.w * 0.32) * road * (0.6 + 0.4 * abs(sin(off * 420))) * 1.8
  // The five red lights over the line: lit while it waits, out the moment of the start.
  const lightX = fract(off / (HALF * 0.4) + 0.5) - 0.5
  const gantry = abs(back + 0.006) < 0.0016 && far < HALF ? smoothstep(0.34, 0.2, abs(lightX)) * (hit.w < 0.25 ? 0 : 1) : 0

  r = r + tr + pack * 1.6 + gantry * 0.9 + bulbs * 1.4
  g = g + tg + pack * 1.5 + gantry * 0.06 + bulbs * 1.3
  b = b + tb + pack * 1.3 + gantry * 0.04 + bulbs * 1.05

  const calm = 1 - 0.62 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.55 * (ex * ex + ey * ey))
  r = 1 - exp(-r * 1.5)
  g = 1 - exp(-g * 1.5)
  b = 1 - exp(-b * 1.5)
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [course, marshal, night] })

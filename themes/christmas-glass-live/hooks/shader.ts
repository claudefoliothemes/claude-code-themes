// Christmas Glass Live. A stained glass window at Christmas, every piece held in dark lead: a tree
// hung with round glass ornaments, presents at its foot and an eight-pointed star on top, the
// star's rays cutting the whole night sky into panes that run from gold through teal and cobalt
// to indigo, snowy hills, and a little church with its windows lit, all inside a border of red,
// green, and gold squares. Daylight drifts slowly across behind the glass, snow falls outside and
// shows through as soft specks, the star breathes, the ornaments twinkle, and the church windows
// flicker. The pointer is a lantern held behind the window, and a press sends a ring of light out
// through every pane.
// One buffer and a picture. "panes" is the glass itself, drawn once and kept: the color of each
// piece with its lead, and a number that says which piece it is. The picture is only light: it
// works out how brightly the glass is lit from behind and lets the kept colors through.
import {
  abs, atan, buffer, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const ease = (t: number) => t * t * (3 - 2 * t)
// Smooth noise, for the streaks that rolled glass has in it.
const streak = (x: number, y: number) => {
  const i = floor(x)
  const j = floor(y)
  const u = ease(x - i)
  return mix(mix(hash(i + 0.5, j + 0.5), hash(i + 1.5, j + 0.5), u), mix(hash(i + 0.5, j + 1.5), hash(i + 1.5, j + 1.5), u), ease(y - j))
}

// The tree stands a little right of the middle (as a share of the window's width), its star here.
const TREE = 0.262
const STAR_Y = 0.8
const CHURCH = -0.215
const LEAD = 0.0026
const FRAME = 0.034
// The tree's tiers, lowest first: where it ends, where it would come to a point, half its width.
const TIERS = table([
  [0.2, 0.5, 0.27],
  [0.325, 0.61, 0.222],
  [0.445, 0.7, 0.174],
  [0.555, 0.77, 0.126],
  [0.655, 0.83, 0.08],
])
// The ornaments: how far from the trunk, how high, how big, and which color.
const BALLS = table([
  [-0.17, 0.246, 0.021, 0],
  [-0.06, 0.262, 0.018, 1],
  [0.055, 0.238, 0.021, 2],
  [0.165, 0.254, 0.019, 3],
  [-0.115, 0.37, 0.018, 1],
  [0, 0.385, 0.021, 0],
  [0.115, 0.366, 0.018, 1],
  [-0.07, 0.488, 0.018, 2],
  [0.06, 0.496, 0.019, 0],
  [-0.02, 0.594, 0.016, 1],
  [0.042, 0.612, 0.014, 3],
])
const PAINT = table([
  [0.92, 0.12, 0.14],
  [1, 0.72, 0.16],
  [0.16, 0.46, 0.98],
  [0.72, 0.26, 0.86],
])
// The presents: where each one's middle is, half its width, its height, and its color.
const GIFTS = table([
  [-0.2, 0.052, 0.07, 0],
  [0.12, 0.062, 0.058, 2],
  [0.215, 0.04, 0.088, 1],
])

const pace = () => 1 - 0.8 * still

// The fourth lane is the piece: up to 0.6 plain glass, 0.7 a lit window, 0.8 an ornament, 1 the star.
const panes: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y - wide * 0.5
  const y = p.point.y / size.y
  const tx = x - TREE * wide

  // The sky: rings round the star, each cut into panes by the star's rays.
  const sy = y - STAR_Y
  const out = sqrt(tx * tx + sy * sy)
  const ringAt = out / 0.135
  const ring = floor(ringAt)
  const cuts = ring < 0.5 ? 12 : ring < 2.5 ? 24 : 36
  const turn = (atan(sy, tx) / 6.2832 + 0.5) * cuts + hash(ring + 0.5, 4.5) * 0.6
  const slice = floor(turn) - cuts * floor(floor(turn) / cuts)
  let id = hash(ring * 41 + slice + 0.5, 11.5)
  let edge = min((0.5 - abs(fract(turn) - 0.5)) / cuts * 6.2832 * out, (0.5 - abs(fract(ringAt) - 0.5)) * 0.135)
  const near = clamp(1 - out / 0.3, 0, 1)
  const mid = clamp(1 - abs(out - 0.36) / 0.3, 0, 1)
  let r = mix(0.07 + 0.1 * id, 0.12, mid)
  let g = mix(0.12 + 0.12 * id, 0.46 + 0.16 * id, mid)
  let b = mix(0.48 + 0.26 * id, 0.72 + 0.14 * id, mid)
  // Now and then a violet pane.
  const violet = id > 0.86 ? 0.6 : 0
  r = mix(mix(r, 0.42, violet), 1, near)
  g = mix(mix(g, 0.16, violet), 0.74 + 0.16 * id, near)
  b = mix(mix(b, 0.72, violet), 0.28, near)
  let piece = 0.1 + 0.4 * id

  // Two hills of snow, the far one bluer, cut across by long slanting leads.
  for (let k = 0; k < 2; k++) {
    const top = k < 0.5 ? 0.275 + 0.045 * sin(x * 2.3 + 2.2) : 0.165 + 0.035 * sin(x * 3.1 + 0.6)
    if (y < top) {
      const down = (top - y) / 0.085
      const lane = (x + y * (k < 0.5 ? 0.7 : -0.6)) / 0.19 + floor(down) * 0.43
      id = hash(floor(lane) + 60.5, floor(down) + k * 9 + 0.5)
      edge = min(top - y, min((0.5 - abs(fract(lane) - 0.5)) * 0.16, (0.5 - abs(fract(down) - 0.5)) * 0.085))
      edge = down < 1 ? min(top - y, min((0.5 - abs(fract(lane) - 0.5)) * 0.16, (1 - down) * 0.085)) : edge
      r = (k < 0.5 ? 0.4 : 0.66) + 0.16 * id
      g = (k < 0.5 ? 0.58 : 0.78) + 0.12 * id
      b = (k < 0.5 ? 0.84 : 0.92) + 0.08 * id
      piece = 0.1 + 0.4 * id
    } else {
      edge = min(edge, y - top)
    }
  }

  // The church: a nave with a snowy roof, a tower with a spire, and lit windows.
  const cx = x - CHURCH * wide
  const cy = y - 0.215
  const nave = max(abs(cx - 0.05) - 0.095, max(-cy, cy - 0.095))
  const eave = (0.185 - cy) * 1.28
  const roof = max(abs(cx - 0.05) - min(eave, 0.112), 0.095 - cy)
  const tower = max(abs(cx + 0.082) - 0.04, max(-cy, cy - 0.175))
  const spire = max(abs(cx + 0.082) - (0.315 - cy) * 0.37, 0.175 - cy)
  if (nave < 0) {
    id = hash(floor(cx / 0.048) + 0.5, floor(cy / 0.032) + 80.5)
    edge = min(-nave, min((0.5 - abs(fract(cx / 0.048) - 0.5)) * 0.048 + 0.0012, (0.5 - abs(fract(cy / 0.032) - 0.5)) * 0.032 + 0.0012))
    r = 0.5 + 0.2 * id
    g = 0.17 + 0.1 * id
    b = 0.15 + 0.08 * id
    piece = 0.2 + 0.2 * id
  } else {
    edge = min(edge, nave)
  }
  if (tower < 0) {
    id = hash(floor(cy / 0.04) + 0.5, 90.5)
    edge = min(-tower, (0.5 - abs(fract(cy / 0.04) - 0.5)) * 0.04 + 0.0012)
    r = 0.56 + 0.18 * id
    g = 0.24 + 0.1 * id
    b = 0.2 + 0.08 * id
    piece = 0.2 + 0.2 * id
  } else {
    edge = min(edge, tower)
  }
  if (roof < 0) {
    id = hash(floor((cx + cy) / 0.06) + 0.5, 95.5)
    edge = min(-roof, (0.5 - abs(fract((cx + cy) / 0.06) - 0.5)) * 0.05)
    r = 0.8 + 0.12 * id
    g = 0.88 + 0.08 * id
    b = 1
    piece = 0.2 + 0.2 * id
  } else {
    edge = min(edge, roof)
  }
  if (spire < 0) {
    edge = min(-spire * 0.94, abs(cx + 0.082))
    r = cx < -0.082 ? 0.16 : 0.1
    g = cx < -0.082 ? 0.5 : 0.38
    b = cx < -0.082 ? 0.62 : 0.54
    piece = 0.3
  } else {
    edge = min(edge, spire)
  }
  // Two round-topped windows in the nave, one in the tower, and the door.
  for (let k = 0; k < 4; k++) {
    const wx = cx - (k < 0.5 ? 0.008 : k < 1.5 ? 0.095 : k < 2.5 ? -0.082 : 0.0515)
    const wy = cy - (k < 1.5 ? 0.046 : k < 2.5 ? 0.112 : 0.03)
    const half = k < 2.5 ? 0.0125 : 0.015
    const arch = wy > 0 ? sqrt(wx * wx + wy * wy) - half : max(abs(wx) - half, -wy - (k < 2.5 ? 0.024 : 0.03))
    if (arch < 0) {
      edge = k < 2.5 ? min(-arch, abs(wx) + 0.0014) : -arch
      r = k < 2.5 ? 1 : 0.62
      g = k < 2.5 ? 0.76 : 0.1
      b = k < 2.5 ? 0.26 : 0.12
      piece = k < 2.5 ? 0.7 : 0.3
    } else {
      edge = min(edge, arch)
    }
  }

  // The tree: a trunk, then five tiers, each fanned into panes from its tip with snow on its hem.
  const trunk = max(abs(tx) - 0.026, max(0.125 - y, y - 0.23))
  if (trunk < 0) {
    edge = min(-trunk, abs(tx))
    r = 0.46
    g = 0.24
    b = 0.12
    piece = 0.3
  } else {
    edge = min(edge, trunk)
  }
  for (let k = 0; k < 5; k++) {
    const tier = TIERS.at(k)
    const fall = (tier.y - y) / (tier.y - tier.x)
    const half = max(tier.z * fall, 0.0001)
    const across = tx / half
    // The hem curls up toward its two ends.
    const hem = y - tier.x - 0.04 * across * across
    const inside = min((1 - abs(across)) * half * 0.74, hem)
    if (inside > 0 && fall > 0) {
      const fan = (across + 1) * 3.5
      id = hash(floor(fan) + 0.5, k * 7 + 130.5)
      const snow = hem < 0.02 ? 1 : 0
      edge = min(inside, min((0.5 - abs(fract(fan) - 0.5)) * half * 0.285, abs(hem - 0.02)))
      r = mix(0.03 + 0.14 * id, 0.84, snow)
      g = mix(0.36 + 0.3 * id, 0.93, snow)
      b = mix(0.16 + 0.14 * id, 1, snow)
      piece = 0.1 + 0.4 * id
    } else {
      edge = min(edge, fall > 0 ? max(-inside, 0) : 1)
    }
  }
  for (let k = 0; k < 11; k++) {
    const ball = BALLS.at(k)
    const bx = tx - ball.x
    const by = y - ball.y
    const far = sqrt(bx * bx + by * by) - ball.z
    if (far < 0) {
      const paint = PAINT.at(ball.w)
      // A paler spot up and to the left, where a round piece is thinnest.
      const hx = bx + ball.z * 0.35
      const hy = by - ball.z * 0.35
      const pale = clamp(1 - (hx * hx + hy * hy) / (ball.z * ball.z * 0.3), 0, 1) * 0.55
      edge = -far
      r = mix(paint.x, 1, pale)
      g = mix(paint.y, 1, pale)
      b = mix(paint.z, 1, pale)
      piece = 0.8
    } else {
      edge = min(edge, far)
    }
  }
  // The presents, each with a ribbon down and across it.
  for (let k = 0; k < 3; k++) {
    const gift = GIFTS.at(k)
    const gx = tx - gift.x
    const gy = y - 0.085
    const box = max(abs(gx) - gift.y, max(-gy, gy - gift.z))
    if (box < 0) {
      const paint = PAINT.at(gift.w)
      const band = min(abs(gx), abs(gy - gift.z * 0.62)) - 0.0075
      const gold = band < 0 ? 1 : 0
      const other = gift.w > 0.5 && gift.w < 1.5 ? 1 : 0
      edge = min(-box, abs(band))
      r = mix(paint.x * 0.85, mix(1, 0.85, other), gold)
      g = mix(paint.y * 0.85, mix(0.8, 0.1, other), gold)
      b = mix(paint.z * 0.85, mix(0.3, 0.14, other), gold)
      piece = 0.35
    } else {
      edge = min(edge, box)
    }
  }

  // The star: four long points and four short ones between them.
  const ax = abs(tx)
  const ay = abs(sy)
  const dx = (ax + ay) * 0.7071
  const dy = abs(ax - ay) * 0.7071
  const long = sqrt(ax) + sqrt(ay) - 0.318
  const short = sqrt(dx) + sqrt(dy) - 0.256
  const star = min(long, short)
  if (star < 0) {
    edge = min(-star * 0.12, min(min(ax, ay), dy * 0.8) + 0.001)
    r = 1
    g = 0.93
    b = ax > ay ? 0.62 : 0.74
    piece = 1
  } else {
    edge = min(edge, star * 0.12)
  }

  // The border: small squares, red and green with a gold one between.
  const wall = min(min(p.point.x, size.x - p.point.x), min(p.point.y, size.y - p.point.y)) / size.y
  if (wall < FRAME) {
    const flat = min(p.point.y, size.y - p.point.y) / size.y < FRAME ? 1 : 0
    const step = (flat > 0.5 ? abs(x) : y) / 0.066
    const n = floor(step) - 4 * floor(floor(step) / 4)
    id = hash(floor(step) + 0.5, flat + 150.5)
    edge = min(FRAME - wall, (0.5 - abs(fract(step) - 0.5)) * 0.066)
    const redder = n < 0.5 ? 1 : 0
    const greener = n > 1.5 && n < 2.5 ? 1 : 0
    r = redder > 0.5 ? 0.8 : greener > 0.5 ? 0.06 : 0.95
    g = redder > 0.5 ? 0.09 : greener > 0.5 ? 0.5 : 0.64
    b = redder > 0.5 ? 0.12 : greener > 0.5 ? 0.24 : 0.16
    piece = 0.1 + 0.4 * id
  } else {
    edge = min(edge, wall - FRAME)
  }

  // Streaks in the glass, each piece a little darker toward its lead, and then the lead.
  const grain = 0.72 + 0.4 * streak(x * 9 + piece * 50, y * 34) + 0.12 * streak(x * 60, y * 60 + piece * 90)
  const body = grain * (0.72 + 0.28 * clamp(edge / 0.016, 0, 1))
  const open = clamp((edge - LEAD) * size.y + 0.5, 0, 1)
  return vec4(r * body * open, g * body * open, b * body * open, piece)
})

const daylight = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y - wide * 0.5
  const y = p.point.y / size.y
  const now = time * pace()
  const glass = panes.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  const piece = glass.w

  // Cloud and sun going by outside, and each piece a little on its own.
  let light = 0.72 + 0.2 * sin(x * 1.9 - now * 0.16 + 1.3 * sin(y * 2.3 + now * 0.11)) + 0.05 * sin(now * 0.7 + piece * 90)

  // Snow outside, three layers of soft specks, the near ones bigger and quicker.
  let snow = 0
  for (let k = 0; k < 3; k++) {
    const grid = 0.13 - k * 0.03
    const u = x / grid + 0.25 * sin(now * 0.3 + y * 3 + k * 2)
    const lane = floor(u)
    const v = y / grid + now * (0.42 + 0.14 * hash(lane + 0.5, k + 0.5)) + hash(lane + 0.5, k + 7.5) * 9
    const seed = hash(lane + 0.5, floor(v) + k * 31 + 0.5)
    const fx = u - lane - 0.25 - 0.5 * seed
    const fy = fract(v) - 0.5
    snow += (seed > 0.3 ? 1 : 0) * clamp(1 - (fx * fx + fy * fy) * (34 + 10 * k), 0, 1)
  }
  light += snow * 0.34

  // The star breathes and lights the panes round it; ornaments twinkle; the church is lit inside.
  const sx = x - TREE * wide
  const sy = y - STAR_Y
  const star = (0.85 + 0.15 * sin(now * 0.9)) / (1 + (sx * sx + sy * sy) * 34)
  light += star * 0.6
  const ball = piece > 0.76 && piece < 0.84 ? 1 : 0
  const pane = piece > 0.66 && piece < 0.74 ? 1 : 0
  light += ball * (0.25 + 0.3 * sin(now * 1.3 + floor(x * 23) * 2.1 + floor(y * 19) * 1.7))
  light = mix(light, 1.12 + 0.12 * sin(now * 5.3 + x * 40) * sin(now * 3.1), pane)

  // The lantern behind the glass, and the ring a press sends out.
  for (const finger of pointers) {
    const dx = x - (finger.at.x / size.y - wide * 0.5)
    const dy = y - finger.at.y / size.y
    const far2 = dx * dx + dy * dy
    light += clamp(1 - finger.gone * 2.5, 0, 1) * 0.75 / (1 + far2 * 40)
    light += finger.down * clamp(1 - abs(sqrt(far2) - finger.age * 0.9) / 0.1, 0, 1) * clamp(1.5 - finger.age, 0, 1) * 0.7
  }

  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  light *= clamp(1.06 - 0.5 * (ex * ex + ey * ey), 0, 1)
  // A little of the star's gold spills over the lead itself.
  return vec4(glass.x * light + star * 0.05, glass.y * light + star * 0.036, glass.z * light + 0.012, 1)
})

export default shader({ fps: 30, passes: [panes, daylight] })

// Lunar New Year Live. A New Year scene cut from red and gold paper and stacked in layers: a glowing
// sky, two ranges of hills, a five-story pagoda with lit doors, a goat on a hilltop for the Year of the
// Goat, rows of round waves along the foot, a scalloped valance along the top, and a plum branch in
// bloom. Every sheet has a gold foil edge, lies a little above the one behind, and throws a soft
// shadow on it. Red lanterns hang on cords and swing, and their light warms the paper round them.
// Rings of sparks open in the sky, and gold confetti tumbles down in front. A pointer is a lamp held
// close to the paper, and a press sets the lanterns swinging and opens a ring of sparks where it lands.
// Every sheet is cut once, with its height; the picture lights it and hangs the lanterns in front.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

const TAU = 6.28318
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const oval = (x: number, y: number, w: number, h: number) => (sqrt((x * x) / (w * w) + (y * y) / (h * h)) - 1) * min(w, h)
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = abs(x) - w + r
  const qy = abs(y) - h + r
  const ox = max(qx, 0)
  const oy = max(qy, 0)
  return min(max(qx, qy), 0) + sqrt(ox * ox + oy * oy) - r
}
// How far a spot is from the line between two points.
const seg = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
  const ex = bx - ax
  const ey = by - ay
  const t = clamp(((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey), 0, 1)
  const qx = px - ax - ex * t
  const qy = py - ay - ey * t
  return sqrt(qx * qx + qy * qy)
}
// A flower of five petals, in its own size: under 0 inside.
const flower = (dx: number, dy: number, turn: number) => {
  const k = floor((atan(dy, dx) - turn) / (TAU / 5) + 0.5)
  const a = k * (TAU / 5) + turn
  const lx = dx * cos(a) + dy * sin(a)
  const ly = dy * cos(a) - dx * sin(a)
  return oval(lx - 0.55, ly, 0.5, 0.4)
}
// A ring of sparks that opens, slows, sinks a little, and goes out.
const burst = (dx: number, dy: number, age: number, n: number, reach: number) => {
  const grow = 1 - exp(-age * 2.4)
  const fy = dy + 0.03 * age * age
  const d = sqrt(dx * dx + fy * fy)
  const a = atan(fy, dx) / TAU + 0.5
  const fade = smoothstep(0, 0.08, age) * exp(-age * 1.3) * (age < 3.2 ? 1 : 0)
  const o1 = ((fract(a * n) - 0.5) / n) * TAU * d
  const r1 = d - reach * grow
  const o2 = ((fract(a * n * 0.5 + 0.25) - 0.5) / (n * 0.5)) * TAU * d
  const r2 = d - reach * 0.56 * grow
  return (smoothstep(0.0058, 0.0016, sqrt(r1 * r1 + o1 * o1)) + 0.85 * smoothstep(0.0048, 0.0014, sqrt(r2 * r2 + o2 * o2))) * fade
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// The goat: where its body's middle is, and how big one of its own units is.
const GOAT_AT = -0.552
const GOAT_UP = 0.372
const GOAT = 0.109
// The pagoda's foot.
const PAGODA_AT = 0.535
const PAGODA_UP = 0.235
// Lanterns: across, how long the cord is, half the body's width, and where in its swing it starts.
const LANTERNS = table([[-0.63, 0.17, 0.05, 0], [-0.455, 0.27, 0.042, 2.1], [-0.8, 0.235, 0.04, 4.2]])
const HANG = 0.962
// Blossoms on the branch: across, up, size, and turn.
const BLOSSOMS = table([[0.64, 0.892, 0.025, 0.2], [0.586, 0.862, 0.02, 0.9], [0.536, 0.85, 0.027, 0.5], [0.49, 0.868, 0.021, 1.1], [0.452, 0.882, 0.018, 0.1], [0.512, 0.798, 0.021, 0.7], [0.61, 0.925, 0.019, 0.4], [0.664, 0.852, 0.018, 1.3], [0.555, 0.812, 0.012, 0.3], [0.425, 0.868, 0.011, 0.8]])
// Sparks in the sky: across, up, seconds between, and when the first one goes.
const SPARKS = table([[-0.22, 0.76, 5.5, 0], [0.2, 0.66, 7, 2.2], [0.33, 0.87, 6.3, 4.1], [-0.385, 0.6, 8, 5.5]])
const GOLD_R = 0.93
const GOLD_G = 0.68
const GOLD_B = 0.26

// xyz: color. w: height.
const cut = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  // The back sheet: deep red, lit from behind low down.
  const warm = exp(-((y - 0.42) * (y - 0.42)) / 0.075)
  let r = mix(0.3, 0.84, warm)
  let g = mix(0.018, 0.19, warm)
  let b = mix(0.045, 0.07, warm)
  let high = 0
  const put = (d: number, cr: number, cg: number, cb: number, h: number) => {
    const a = clamp(0.5 - d * size.y, 0, 1)
    r = mix(r, cr, a)
    g = mix(g, cg, a)
    b = mix(b, cb, a)
    high = mix(high, h, a)
  }
  // A sheet with a gold foil edge.
  const sheet = (d: number, cr: number, cg: number, cb: number, h: number) => {
    put(d, GOLD_R, GOLD_G, GOLD_B, h)
    put(d + 0.0042, cr, cg, cb, h)
  }

  // Gold flecks pressed into the sky.
  const fx = floor(x * 34)
  const fy = floor(y * 34)
  const fleck = hash(fx + 3, fy + 7)
  if (fleck > 0.9) {
    const ox = (fract(x * 34) - 0.5 - (hash(fx, fy + 20) - 0.5) * 0.6) / 34
    const oy = (fract(y * 34) - 0.5 - (hash(fx + 20, fy) - 0.5) * 0.6) / 34
    put(abs(ox) + abs(oy) - 0.0016 - 0.0022 * hash(fx + 9, fy + 9), GOLD_R, GOLD_G, GOLD_B, 0.03)
  }

  // Clouds: three rounds on a flat foot, with a curl cut into the big one.
  for (const k of range(5)) {
    const cx = k === 0 ? -0.25 : k === 1 ? 0.21 : k === 2 ? -0.79 : k === 3 ? -0.4 : 0.02
    const cy = k === 0 ? 0.815 : k === 1 ? 0.735 : k === 2 ? 0.575 : k === 3 ? 0.535 : 0.9
    const big = k === 0 ? 0.05 : k === 1 ? 0.042 : k === 2 ? 0.046 : k === 3 ? 0.034 : 0.036
    const dx = (x - cx) / big
    const dy = (y - cy) / big
    const main = sqrt(dx * dx + (dy - 0.1) * (dy - 0.1)) - 1
    const lump = min(min(main, sqrt((dx + 1.18) * (dx + 1.18) + (dy + 0.2) * (dy + 0.2)) - 0.72), min(sqrt((dx - 1.22) * (dx - 1.22) + (dy + 0.14) * (dy + 0.14)) - 0.78, sqrt((dx - 0.5) * (dx - 0.5) + (dy - 0.6) * (dy - 0.6)) - 0.6))
    const d = max(lump, -(dy + 0.47)) * big
    sheet(d, 0.87, 0.3, 0.2, 0.14 + 0.02 * k)
    const curl = max(abs(sqrt(dx * dx + (dy - 0.1) * (dy - 0.1)) - 0.52) - 0.07, min(dx - 0.05, -(dy - 0.1)))
    put(max(curl, main + 0.2) * big, GOLD_R, GOLD_G, GOLD_B, 0.19 + 0.02 * k)
    const curl2 = max(abs(sqrt((dx + 1.18) * (dx + 1.18) + (dy + 0.2) * (dy + 0.2)) - 0.34) - 0.06, min(-(dx + 1.18), -(dy + 0.2)))
    put(curl2 * big, GOLD_R, GOLD_G, GOLD_B, 0.19 + 0.02 * k)
  }

  // Two ranges of far hills.
  sheet(y - (0.455 + 0.05 * sin(x * 3.1 + 1.2) + 0.022 * sin(x * 7.3 + 0.4)), 0.68, 0.09, 0.075, 0.4)
  sheet(y - (0.375 + 0.045 * sin(x * 4.3 + 2.6) + 0.02 * sin(x * 9.1 + 1.7)), 0.53, 0.055, 0.07, 0.75)

  // The pagoda: a foot, five stories each with a lit door and a roof whose eaves turn up, and a spire.
  const px = x - PAGODA_AT
  const py = y - PAGODA_UP
  if (abs(px) < 0.14 && py > -0.05 && py < 0.56) {
    sheet(box(px, py + 0.012, 0.108, 0.014, 0.003), 0.36, 0.03, 0.06, 1.0)
    for (const k of range(5)) {
      const w = 0.08 - 0.0115 * k
      const foot = k * 0.088
      sheet(box(px, py - foot - 0.026, w * 0.62, 0.028, 0.002), 0.44, 0.04, 0.07, 1.05)
      // The door, lit from inside, with a round head.
      put(min(box(px, py - foot - 0.018, w * 0.13, 0.017, 0.001), sqrt(px * px + (py - foot - 0.035) * (py - foot - 0.035)) - w * 0.13), 1, 0.8, 0.36, 1.02)
      // A window each side.
      put(box(abs(px) - w * 0.38, py - foot - 0.028, w * 0.07, 0.011, 0.001), 1, 0.74, 0.3, 1.02)
      const up = py - foot - 0.052
      const reach = w * 1.22
      const lift = 0.013 * (px / reach) * (px / reach)
      const half = mix(reach, (w - 0.0115) * 0.66, clamp(up / 0.036, 0, 1))
      const roof = max(max(abs(px) - half - lift * 0.9, lift - up), up - 0.036)
      sheet(roof, 0.66, 0.075, 0.08, 1.14)
      // Tiles: fine gold ribs down the roof.
      put(max(roof + 0.006, abs(fract(px * 160 + 0.5) - 0.5) / 160 - 0.0009), 0.8, 0.36, 0.16, 1.15)
    }
    sheet(box(px, py - 0.475, 0.0045, 0.04, 0.002), 0.5, 0.05, 0.07, 1.1)
    put(sqrt(px * px + (py - 0.522) * (py - 0.522)) - 0.0095, GOLD_R, GOLD_G, GOLD_B, 1.16)
    put(box(px, py - 0.492, 0.0115, 0.0028, 0.001), GOLD_R, GOLD_G, GOLD_B, 1.16)
    put(box(px, py - 0.474, 0.015, 0.0028, 0.001), GOLD_R, GOLD_G, GOLD_B, 1.16)
  }

  // The near hills: one for the goat, one for the pagoda.
  const hillL = y - (0.2 + 0.075 * exp(-((x + 0.55) * (x + 0.55)) / 0.05) + 0.012 * sin(x * 9))
  const hillR = y - (0.185 + 0.062 * exp(-((x - 0.56) * (x - 0.56)) / 0.06) + 0.012 * sin(x * 8 + 2))
  sheet(min(hillL, hillR), 0.4, 0.03, 0.06, 1.45)

  // The goat, cut from cream paper: far legs, tail, body, neck, head, a curled horn, an ear, a
  // beard, and a bell. A flower and two curls are cut out of its side.
  const gx = (x - GOAT_AT) / GOAT
  const gy = (y - GOAT_UP) / GOAT
  if (abs(gx - 0.2) < 1.4 && gy > -1.15 && gy < 1.4) {
    const far = (d: number, h: number) => put(d * GOAT, 0.84, 0.7, 0.5, h)
    const near = (d: number, h: number) => put(d * GOAT, 0.975, 0.89, 0.71, h)
    const gilt = (d: number, h: number) => put(d * GOAT, GOLD_R, GOLD_G, GOLD_B, h)
    far(box(gx + 0.36, gy + 0.62, 0.075, 0.4, 0.04), 1.75)
    far(box(gx - 0.44, gy + 0.62, 0.075, 0.4, 0.04), 1.75)
    put(box(gx + 0.36, gy + 0.97, 0.075, 0.06, 0.02) * GOAT, 0.62, 0.38, 0.14, 1.76)
    put(box(gx - 0.44, gy + 0.97, 0.075, 0.06, 0.02) * GOAT, 0.62, 0.38, 0.14, 1.76)
    // The far horn, a little behind the near one.
    const hornFar = max(abs(sqrt((gx - 0.7) * (gx - 0.7) + (gy - 0.97) * (gy - 0.97)) - 0.3) - 0.05, min(0.9 - gy, gx - 0.54))
    put(hornFar * GOAT, 0.74, 0.5, 0.18, 1.8)
    near(oval((gx + 0.74) * 0.9 + (gy - 0.36) * 0.44, (gy - 0.36) * 0.9 - (gx + 0.74) * 0.44, 0.19, 0.09), 1.84)
    near(oval(gx, gy, 0.8, 0.47), 1.9)
    near(oval(gx - 0.6, gy - 0.32, 0.31, 0.47), 1.94)
    near(box(gx + 0.56, gy + 0.62, 0.082, 0.42, 0.04), 1.98)
    near(box(gx - 0.27, gy + 0.62, 0.082, 0.42, 0.04), 1.98)
    put(box(gx + 0.56, gy + 0.99, 0.082, 0.062, 0.02) * GOAT, 0.72, 0.46, 0.17, 2.0)
    put(box(gx - 0.27, gy + 0.99, 0.082, 0.062, 0.02) * GOAT, 0.72, 0.46, 0.17, 2.0)
    near(oval(gx - 0.88, gy - 0.74, 0.34, 0.275), 2.02)
    near(oval(gx - 1.15, gy - 0.63, 0.21, 0.165), 2.04)
    near(oval((gx - 1.13) * 0.97 + (gy - 0.38) * 0.26, (gy - 0.38) * 0.97 - (gx - 1.13) * 0.26, 0.06, 0.17), 2.03)
    // The near horn: a ring, kept over the head and round the back.
    const horn = max(abs(sqrt((gx - 0.58) * (gx - 0.58) + (gy - 0.95) * (gy - 0.95)) - 0.31) - 0.062, min(0.9 - gy, gx - 0.42))
    gilt(horn, 2.1)
    put(max(horn + 0.03, abs(fract(atan(gy - 0.95, gx - 0.58) * 2.6) - 0.5) - 0.2) * GOAT, 0.72, 0.46, 0.16, 2.1)
    far(oval((gx - 0.6) * 0.9 - (gy - 0.76) * 0.44, (gy - 0.76) * 0.9 + (gx - 0.6) * 0.44, 0.17, 0.07), 2.12)
    // An open eye and a nose.
    put((sqrt((gx - 0.99) * (gx - 0.99) + (gy - 0.8) * (gy - 0.8)) - 0.052) * GOAT, 0.16, 0.03, 0.04, 2.05)
    put((sqrt((gx - 1.31) * (gx - 1.31) + (gy - 0.66) * (gy - 0.66)) - 0.03) * GOAT, 0.5, 0.1, 0.1, 2.05)
    // What is cut out of its side shows the red behind.
    const fdx = (gx + 0.08) / 0.3
    const fdy = (gy - 0.02) / 0.3
    put(flower(fdx, fdy, 0.3) * 0.3 * GOAT, 0.7, 0.07, 0.08, 1.62)
    gilt(sqrt(fdx * fdx + fdy * fdy) * 0.3 - 0.05, 1.92)
    const curlA = max(abs(sqrt((gx + 0.52) * (gx + 0.52) + (gy - 0.02) * (gy - 0.02)) - 0.11) - 0.03, min(gx + 0.5, -(gy - 0.0)))
    const curlB = max(abs(sqrt((gx - 0.36) * (gx - 0.36) + (gy - 0.06) * (gy - 0.06)) - 0.11) - 0.03, min(-(gx - 0.38), -(gy - 0.04)))
    put(min(curlA, curlB) * GOAT, 0.7, 0.07, 0.08, 1.62)
    // A red band and a gold bell.
    put(box((gx - 0.62) * 0.94 + (gy - 0.36) * 0.34, (gy - 0.36) * 0.94 - (gx - 0.62) * 0.34, 0.27, 0.035, 0.01) * GOAT, 0.78, 0.07, 0.07, 1.97)
    gilt(sqrt((gx - 0.76) * (gx - 0.76) + (gy - 0.2) * (gy - 0.2)) - 0.075, 2.06)
    put(box(gx - 0.76, gy - 0.17, 0.045, 0.008, 0.004) * GOAT, 0.5, 0.28, 0.08, 2.06)
  }

  // Three rows of round waves along the foot, each ringed in gold.
  for (const k of range(3)) {
    const round = 0.06 - 0.006 * k
    const cy = 0.082 - 0.047 * k
    const lane = (x + k * round) / (2 * round)
    const cx = (fract(lane) - 0.5) * 2 * round
    const dy = y - cy
    const far = sqrt(cx * cx + dy * dy)
    const tone = k === 1 ? 1.25 : 1
    sheet(min(far - round, dy), (k === 2 ? 0.38 : 0.5) * tone, (k === 2 ? 0.028 : 0.045) * tone, 0.065, 2.3 + 0.32 * k)
    put(max(min(abs(far - 0.63 * round) - 0.0034, abs(far - 0.3 * round) - 0.003), -dy), GOLD_R, GOLD_G, GOLD_B, 2.32 + 0.32 * k)
  }

  // The valance along the top, where the lanterns hang.
  const vx = (fract(x / 0.074) - 0.5) * 0.074
  const vy = y - 0.962
  sheet(min(sqrt(vx * vx + vy * vy) - 0.037, -vy), 0.34, 0.022, 0.055, 3.3)
  put(sqrt(vx * vx + (vy + 0.014) * (vy + 0.014)) - 0.0055, GOLD_R, GOLD_G, GOLD_B, 3.34)

  // The plum branch, and its blossoms.
  if (x > 0.36 && y > 0.74) {
    const limb = min(min(seg(x, y, 0.7, 0.905, 0.56, 0.848) - 0.0085, seg(x, y, 0.56, 0.848, 0.44, 0.878) - 0.0055), min(seg(x, y, 0.575, 0.853, 0.505, 0.79) - 0.0045, seg(x, y, 0.66, 0.89, 0.6, 0.94) - 0.0045))
    put(limb, 0.23, 0.06, 0.05, 3.6)
    for (const i of range(10)) {
      const f = BLOSSOMS.at(i)
      const dx = (x - f.x) / f.z
      const dy = (y - f.y) / f.z
      if (abs(dx) < 1.2 && abs(dy) < 1.2) {
        if (f.z < 0.014) {
          // A bud.
          put((sqrt(dx * dx + dy * dy) - 0.7) * f.z, 0.97, 0.62, 0.62, 3.8)
        } else {
          put(flower(dx, dy, f.w) * f.z, 0.99, 0.84 - 0.08 * hash(i, 4), 0.82 - 0.08 * hash(i, 4), 3.8)
          put((sqrt(dx * dx + dy * dy) - 0.3) * f.z, 0.93, 0.42, 0.42, 3.82)
          put((sqrt(dx * dx + dy * dy) - 0.17) * f.z, GOLD_R, GOLD_G, GOLD_B, 3.86)
        }
      }
    }
  }
  return vec4(r, g, b, high)
})

// x and y: which way a pointer's lamp lies, times its strength. z: its strength. w: the ring of a press.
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
    const off = far - finger.age * 0.6
    ring = max(ring, finger.down * exp(-finger.age * 0.9) * exp(-(off * off) / 0.006))
  }
  return vec4(lx, ly, power, ring)
})

// What a press does, the same all over: how far it knocks the lanterns (x), where the newest one
// landed, as parts of the window (y and z), and how long ago (w).
const struck = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let kick = 0
  let atX = 0
  let atY = 0
  let age = 9
  for (const finger of pointers) {
    kick = kick + finger.down * exp(-finger.age * 0.75) * sin(finger.age * 4.4) * 0.1
    const newer = finger.down > 0.5 && finger.age < age ? 1 : 0
    atX = mix(atX, finger.at.x / size.x, newer)
    atY = mix(atY, finger.at.y / size.y, newer)
    age = mix(age, finger.age, newer)
  }
  return vec4(kick + 0 * p.uv.x, atX, atY, age)
})

const paper = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const here = cut.sample(vec2(u, v))
  const slopeX = cut.sample(vec2(u + 1.2 / size.x, v)).w - cut.sample(vec2(u - 1.2 / size.x, v)).w
  const slopeY = cut.sample(vec2(u, v + 1.2 / size.y)).w - cut.sample(vec2(u, v - 1.2 / size.y)).w
  // Each sheet's shadow on the ones behind: a close dark one and a wider soft one.
  const tall = cut.sample(vec2(u - 0.0026, v + 0.0052)).w
  const taller = cut.sample(vec2(u - 0.0062, v + 0.0122)).w
  const shade = 1 - 0.3 * smoothstep(0.04, 0.3, tall - here.w) - 0.2 * smoothstep(0.04, 0.3, taller - here.w)
  const work = lamp.sample(vec2(u, v))

  // A press knocks the lanterns, and opens a ring of sparks where it lands.
  const hit = struck.sample(vec2(0.5, 0.5))
  const kick = hit.x
  const pressX = (u - hit.y) * wide
  const pressY = v - hit.z
  const pressAge = hit.w

  // The lanterns' light on the paper, taken from where each hangs at rest.
  let glow = 0
  for (const i of range(3)) {
    const q = LANTERNS.at(i)
    const qx = x - q.x
    const qy = v - HANG + q.y
    glow = glow + exp(-(qx * qx + qy * qy) / (q.z * q.z * 7))
  }
  // The lanterns hang well apart, so only the one nearest across is drawn here: a cord, a gold
  // cap, a red body lit from inside with gold ribs, another cap, and a tassel. It swings by a small
  // angle, so the angle's sine and cosine are its first terms.
  const which = x < -0.715 ? 2 : x < -0.5425 ? 0 : 1
  const l = LANTERNS.at(which)
  const a = 0.055 * sin(time * 0.85 + l.w) + 0.02 * sin(time * 1.9 + l.w * 2) + kick * (0.75 + 0.25 * (which - 1))
  const sine = a - (a * a * a) / 6
  const cosine = 1 - (a * a) / 2
  const dx = x - l.x
  const dy = v - HANG
  const down = dx * sine - dy * cosine
  const across = dx * cosine + dy * sine
  const along = down - l.y
  const wide2 = l.z
  const tall2 = l.z * 0.84
  const cast = smoothstep(0.014, -0.006, oval(across + 0.011, along + 0.02, wide2, tall2))
  let lr = 0
  let lg = 0
  let lb = 0
  let over = 0
  const lay = (d: number, cr: number, cg: number, cb: number) => {
    const cover = clamp(0.5 - d * size.y, 0, 1)
    lr = lr * (1 - cover) + cr * cover
    lg = lg * (1 - cover) + cg * cover
    lb = lb * (1 - cover) + cb * cover
    over = over * (1 - cover) + cover
  }
  lay(min(max(abs(across) - 0.0013, max(-down, along + tall2)), max(abs(across) - 0.0014, max(tall2 - along, along - tall2 - wide2 * 1.05))), 0.62, 0.42, 0.14)
  // The tassel: a red fringe under a gold knot.
  const strand = 0.78 + 0.22 * smoothstep(0.2, 0.5, abs(fract(across * 520) - 0.5))
  lay(box(across, along - tall2 - wide2 * 1.7, wide2 * 0.17, wide2 * 0.68, 0.003), 0.86 * strand, 0.09 * strand, 0.07 * strand)
  // The body: brightest in the middle, where the candle is.
  const inside = clamp(1 - (across * across) / (wide2 * wide2) - (along * along) / (tall2 * tall2), 0, 1)
  const flame = (0.82 + 0.18 * sin(time * 7 + l.w * 5)) * inside
  const q = abs(across) / (wide2 * sqrt(max(1 - (along * along) / (tall2 * tall2), 0.03)))
  const rib = 0.8 * smoothstep(0.07, 0.025, min(min(abs(q - 0.36), abs(q - 0.66)), min(abs(q - 0.87), q)))
  lay(oval(across, along, wide2, tall2), mix(mix(0.6, 1, flame), 0.95, rib), mix(mix(0.03, 0.5, flame * flame), 0.66, rib), mix(mix(0.04, 0.13, flame * flame), 0.24, rib))
  lay(min(min(box(across, along + tall2 + 0.003, wide2 * 0.44, 0.0075, 0.002), box(across, along - tall2 - 0.003, wide2 * 0.44, 0.0075, 0.002)), sqrt(across * across + (along - tall2 - wide2 * 1.02) * (along - tall2 - wide2 * 1.02)) - wide2 * 0.2), 0.97, 0.74, 0.3)

  const grit = fract(sin(floor(p.point.x * 1.3) * 12.9898 + floor(p.point.y * 1.3) * 78.233) * 43758.5453)
  const key = clamp(0.88 + 1.25 * (slopeX * 0.55 - slopeY * 0.8), 0.22, 1.9) * shade * (1 - 0.34 * cast)
  const rake = clamp(work.z * 0.6 - 2.2 * (slopeX * work.x + slopeY * work.y), 0, 2.5)
  const lit = (key * (1 + 0.6 * glow) + rake * 0.55) * (0.93 + 0.14 * grit)
  // Gold foil catches a slow band of light, the lamp, and the ring of a press, and it glitters.
  const foil = smoothstep(0.2, 0.34, here.y - here.z) * smoothstep(0.55, 0.8, here.x)
  const band = 0.5 + 0.5 * sin(x * 7 - v * 5 + time * 0.5)
  const glitter = fract(grit * 57.3 + floor(time * 3) * 0.37) > 0.9 ? 1 : 0
  const gleam = foil * (0.4 * band * band * band * band + 0.45 * rake + 0.7 * work.w + 0.3 * glitter * band)
  let r = (here.x * lit + gleam * 0.55 + work.w * 0.05) * (1 - over) + lr
  let g = (here.y * lit + gleam * 0.45 + work.w * 0.03) * (1 - over) + lg
  let b = (here.z * lit + gleam * 0.25 + work.w * 0.01) * (1 - over) + lb

  // Sparks: rings in the sky, behind the hills, and one where a press landed, in front of
  // everything. Only the nearest ring is worked out.
  let sparkX = 9
  let sparkY = 9
  let sparkAge = 9
  let sparkTurn = 0
  for (const i of range(4)) {
    const s = SPARKS.at(i)
    const nearer = (x - s.x) * (x - s.x) + (v - s.y) * (v - s.y) < sparkX * sparkX + sparkY * sparkY ? 1 : 0
    sparkX = mix(sparkX, x - s.x, nearer)
    sparkY = mix(sparkY, v - s.y, nearer)
    sparkAge = mix(sparkAge, mod(time + s.w, s.z), nearer)
    sparkTurn = mix(sparkTurn, floor((time + s.w) / s.z) + i * 7, nearer)
  }
  const pressed = pressAge < 3.2 && pressX * pressX + pressY * pressY < sparkX * sparkX + sparkY * sparkY ? 1 : 0
  const fire = burst(mix(sparkX, pressX, pressed), mix(sparkY, pressY, pressed), mix(sparkAge, pressAge, pressed), mix(14, 16, pressed), mix(0.085 + 0.03 * fract(sparkTurn * 0.371), 0.145, pressed))
  const pop = fire * mix(smoothstep(0.3, 0.1, here.w) * (1 - over) * 0.9, 1.7, pressed)
  const pink = fract(sparkTurn * 0.618) > 0.55 ? 1 - pressed : 0

  // Gold confetti tumbling down in front.
  let confetti = 0
  for (const k of range(2)) {
    const many = 8 + 5 * k
    const cx = x * many + 0.3 * sin(v * 6 + k * 3 + time * 0.3)
    const cy = (v + time * (0.03 + 0.018 * k)) * many
    const own = fract(sin(floor(cx) * 12.9898 + floor(cy) * 78.233 + k * 37.7) * 43758.5453)
    const fx = fract(cx) - 0.5 - (fract(own * 17.13) - 0.5) * 0.6
    const fy = fract(cy) - 0.5 - (fract(own * 91.7) - 0.5) * 0.6
    const flip = abs(sin(time * (1.4 + 2 * own) + own * 40))
    confetti = confetti + (own > 0.8 ? 1 : 0) * smoothstep(0.075, 0.045, abs(fx) / max(flip, 0.22) + abs(fy)) * (0.35 + 0.65 * flip)
  }
  r = r + confetti * 0.9 + pop
  g = g + confetti * 0.66 + pop * mix(0.78, 0.6, pink)
  b = b + confetti * 0.25 + pop * mix(0.4, 0.55, pink)


  const calm = 1 - 0.62 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.62 * (ex * ex + ey * ey))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [cut, lamp, struck, paper] })

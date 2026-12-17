// Pearl Inlay Live. The lid of a Korean lacquer box, the kind inlaid with mother-of-pearl that is
// called najeonchilgi: black lacquer rubbed to a deep shine, and set into it, in thousands of
// slivers of shell, an old pine, mountains laid strip by strip, curling clouds, running water, a
// thin border, and a full moon. Every sliver turns from silver to pink to green to blue as the
// light goes over it. Three cranes of the same shell have come loose from the lid and fly slowly
// across it. The pointer is a lamp, and the colors run round it as they would if you tilted the
// box in your hands; a press sends a ring of light out over the whole lid.
// Three buffers and a picture. "inlay" is the lid, worked out once and kept: where there is shell,
// and for each sliver two numbers of its own, for its color and for the way it lies. "wings" is a
// sheet of eight drawings of one crane, from wings up to wings down, also kept. "flock" is a
// texel a crane, worked out once a frame. The picture is the light.
import {
  abs, atan, buffer, clamp, cos, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const pace = () => 1 - 0.8 * still
// A wave from 0 to 1 and back for each whole step of t, round at its turns like a cosine.
const swell = (t: number) => {
  const k = abs(2 * fract(t) - 1)
  return k * k * (3 - 2 * k)
}

// The pine's trunk and limbs, in hundredths of the window's height: from, to. Across is counted
// back from the right edge.
const LIMBS = table([
  [9, -2, 13, 17],
  [13, 17, 8, 33],
  [8, 33, 15, 47],
  [15, 47, 10, 60],
  [12, 25, 27, 34],
  [27, 34, 38, 33],
  [14, 44, 28, 53],
  [10, 58, 3, 66],
  [9, 35, 0, 42],
])
// How thick each is at its two ends, in thousandths.
const GIRTH = table([
  [34, 27],
  [27, 22],
  [22, 16],
  [16, 9],
  [14, 9],
  [9, 5],
  [12, 6],
  [8, 5],
  [12, 8],
])
// Its pads of needles: across and up, as the limbs are, and how big.
const PADS = table([
  [0, 45, 9],
  [6, 47, 7],
  [39, 35, 8],
  [31, 38, 8],
  [23, 37, 7],
  [33, 31, 6],
  [29, 56, 8],
  [22, 54, 7],
  [35, 52, 6],
  [2, 69, 8],
  [9, 66, 8],
  [16, 63, 7],
  [13, 72, 7],
])
// The clouds: across (share of the window, in hundredths), up, how big, and which way they trail.
const CLOUDS = table([
  [12, 60, 10, 1],
  [38, 82, 11, -1],
  [52, 60, 9, 1],
  [64, 88, 10, 1],
  [30, 50, 7, -1],
])

// Lanes: how much shell, the sliver's color, the way it lies, and how plain and pale
// it is, which is 1 for the moon.
const inlay: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const px = 1 / size.y
  let on = 0
  let hue = 0
  let lie = 0
  let pale = 0

  // Broken shell: the plane cut into uneven pieces, for anything that is laid solid.
  const gx = x / 0.017
  const gy = y / 0.017
  let best = 9
  let next = 9
  let piece = 0
  for (let k = 0; k < 9; k++) {
    const i = floor(gx) + (k % 3) - 1
    const j = floor(gy) + floor(k / 3) - 1
    const dx = i + 0.15 + 0.7 * hash(i + 0.5, j + 0.5) - gx
    const dy = j + 0.15 + 0.7 * hash(i + 40.5, j + 70.5) - gy
    const far = sqrt(dx * dx + dy * dy)
    next = min(next, max(far, best))
    piece = far < best ? hash(i + 9.5, j + 3.5) : piece
    best = min(best, far)
  }
  const crack = clamp((next - best) * 0.017 * 0.5 / px - 0.35, 0, 1)

  // Gold dust in the lacquer, very sparse.
  const dust = hash(floor(x * 420) + 0.5, floor(y * 420) + 0.5)
  if (dust > 0.9978) {
    on = 0.34
    hue = 0.12
    lie = dust * 90
  }

  // Three ranges of mountains. Each is strips of shell that follow its crest, wide at the top and
  // thinner one below another until there is only lacquer.
  for (let k = 0; k < 3; k++) {
    const close = k < 0.5 ? 1.55 : k < 1.5 ? 2.1 : 2.9
    const tall = k < 0.5 ? 0.25 : k < 1.5 ? 0.19 : 0.12
    const foot = k < 0.5 ? 0.2 : k < 1.5 ? 0.15 : 0.1
    const a = x * close + k * 3.37 + 0.4
    const b = a * 2.3 + 1.7
    const p1 = 1 - abs(2 * fract(a) - 1)
    const p2 = 1 - abs(2 * fract(b) - 1)
    const top = foot + tall * (0.75 * p1 * sqrt(p1) * (0.45 + 0.55 * hash(floor(a) + 0.5, k + 5.5)) + 0.25 * p2 * (0.3 + 0.7 * hash(floor(b) + 0.5, k + 15.5)))
    if (y < top) {
      const down = top - y
      const row = floor(down / 0.0125)
      const at = fract(down / 0.0125)
      const full = clamp(0.8 - row * 0.085, 0, 1)
      const cut = (x + row * 0.0071 + k * 0.3) / (0.013 + 0.014 * hash(row + 0.5, k + 25.5))
      const gap = min(fract(cut), 1 - fract(cut)) * 0.018 / px
      on = clamp(min(at, full - at) * 0.0125 / px + 0.3, 0, 1) * clamp(gap - 0.25, 0, 1) * (full > 0.1 ? 1 : 0)
      hue = 0.16 * k + row * 0.05 + 0.16 * hash(floor(cut) + 0.5, row + k * 31 + 0.5)
      lie = hash(floor(cut) + 60.5, row + k * 17 + 0.5)
      pale = 0
    }
  }

  // Running water at the foot: long slivers that rise and fall together, with gaps between them
  // where only the lacquer shows.
  if (y < 0.14) {
    const flow = y + 0.0075 * sin(x * 17 + y * 40) + 0.003 * sin(x * 41 + 1.3)
    const row = floor(flow / 0.0148)
    const at = abs(fract(flow / 0.0148) - 0.5)
    const cut = x / (0.055 + 0.06 * hash(row + 0.5, 71.5)) + hash(row + 0.5, 75.5) * 5
    const n = floor(cut)
    const end = min(fract(cut), 1 - fract(cut))
    const here = hash(n + 0.5, row + 120.5)
    // Each sliver is thickest at its middle and comes to a point at both ends.
    const thick = (0.1 + 0.2 * here) * sqrt(clamp(end * 5, 0, 1))
    on = here > 0.2 && end > 0.03 ? clamp((thick - at) * 0.0148 / px + 0.4, 0, 1) : 0
    hue = 0.45 + 0.12 * here
    lie = hash(n + 20.5, row + 80.5)
  }

  // The clouds: the outline of three puffs and a long tail, with a curl inside each puff.
  for (let k = 0; k < 5; k++) {
    const c = CLOUDS.at(k)
    const s = c.z * 0.01
    const cx = (x - c.x * 0.01 * wide) / s * c.w
    const cy = (y - c.y * 0.01) / s
    if (abs(cx) < 1.9 && abs(cy) < 0.9) {
      const d1 = sqrt((cx + 0.42) * (cx + 0.42) + (cy - 0.02) * (cy - 0.02)) - 0.26
      const d2 = sqrt(cx * cx + (cy - 0.16) * (cy - 0.16)) - 0.36
      const d3 = sqrt((cx - 0.44) * (cx - 0.44) + (cy - 0.01) * (cy - 0.01)) - 0.24
      const t1 = clamp((cx + 0.6) / 2.2, 0, 1)
      const tx = cx + 0.6 - t1 * 2.2
      const ty = cy + 0.22 - 0.06 * sin(cx * 3)
      const d4 = sqrt(tx * tx + ty * ty) - 0.075 * (1 - t1 * 0.75)
      const d = min(min(d1, d2), min(d3, d4))
      const curl1 = abs(abs(d1 + 0.15) - 0.0) - 0.014
      const curl2 = abs(abs(d2 + 0.2) - 0.0) - 0.014
      const curl3 = abs(abs(d3 + 0.14) - 0.0) - 0.014
      const inner = min(curl2, min(d2 > 0 ? curl1 : 9, d2 > 0 ? curl3 : 9))
      const line = min(abs(d + 0.02) - 0.022, d < -0.05 ? inner : 9) * s
      if (d < 0.02) {
        const turn = floor((atan(cy, cx) / 6.2832 + 0.5) * 34)
        on = clamp(-line / px + 0.5, 0, 1)
        hue = 0.75 + 0.14 * hash(turn + 0.5, k + 0.5)
        lie = hash(turn + 30.5, k + 0.5)
      pale = 0
      }
    }
  }

  // The moon: full, laid solid in broken shell, with one hairline round it.
  const ux = x - 0.252 * wide
  const uy = y - 0.775
  const moon = sqrt(ux * ux + uy * uy)
  if (moon < 0.092) {
    const disc = clamp((0.0765 - moon) / px + 0.5, 0, 1)
    const halo = clamp((0.0011 - abs(moon - 0.087)) / px + 0.5, 0, 1)
    on = max(disc * crack, halo)
    hue = 0.1 + 0.16 * piece
    lie = 0.15 + 0.5 * piece
    pale = 1
  }

  // The pine. Its bark is broken shell laid solid, darker toward one side.
  const rx = wide - x
  let bark = 9
  let shade = 0
  for (let k = 0; k < 9; k++) {
    const l = LIMBS.at(k)
    const w = GIRTH.at(k)
    const ax = l.x * 0.01
    const ay = l.y * 0.01
    const ex = l.z * 0.01 - ax
    const ey = l.w * 0.01 - ay
    const t = clamp(((rx - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1)
    const dx = rx - ax - ex * t
    const dy = y - ay - ey * t
    const thick = mix(w.x, w.y, t) * 0.001 * (1 + 0.13 * sin(t * 13 + k * 2))
    const d = sqrt(dx * dx + dy * dy) - thick
    shade = d < bark ? dx / thick : shade
    bark = min(bark, d)
  }
  if (bark < 0.004) {
    on = clamp(-bark / px + 0.5, 0, 1) * crack * (0.62 - 0.22 * shade)
    hue = 0.9 + 0.14 * piece
    lie = piece
      pale = 0
  }
  // Its needles: each pad a half-round of fine rays that lies over what is behind it.
  for (let k = 0; k < 13; k++) {
    const n = PADS.at(k)
    const big = n.z * 0.01
    const dx = rx - n.x * 0.01
    const dy = y - n.y * 0.01 + big * 0.3
    const r = sqrt(dx * dx + dy * dy * 1.7)
    const lean = atan(dx, dy)
    const edge = big * (0.93 + 0.07 * cos(lean * 11))
    if (r < edge + 0.004 && dy > -big * 0.16) {
      const at = lean / 0.145
      const ray = floor(at + 0.5)
      const off = abs(at - ray) * 0.145 * r
      const reach = edge * (0.86 + 0.14 * hash(ray + 20.5, k + 0.5))
      const needle = r < reach && r > big * 0.1 ? clamp((0.0015 + 0.0011 * r / big - off) / px + 0.5, 0, 1) : 0
      const heart = clamp((big * 0.13 - r) / px + 0.5, 0, 1)
      on = max(needle, heart)
      hue = 0.36 + 0.06 * hash(ray + 0.5, k + 0.5) + 0.02 * k
      lie = hash(ray + 50.5, k + 9.5)
      pale = 0
    }
  }

  // The border: a wide line of cut slivers between two hairlines.
  const wall = min(min(x, wide - x), min(y, 1 - y))
  if (wall < 0.034) {
    const flat = min(y, 1 - y) < min(x, wide - x) ? 1 : 0
    const cut = (flat > 0.5 ? x : y) / 0.026
    const at = min(fract(cut), 1 - fract(cut))
    const lozenge = abs(wall - 0.019) / 0.0075 + abs(fract(cut) - 0.5) * 2 * 1.02
    const hair = max(clamp((0.0011 - abs(wall - 0.0085)) / px + 0.5, 0, 1), clamp((0.0011 - abs(wall - 0.0295)) / px + 0.5, 0, 1))
    on = max(clamp((1 - lozenge) * 0.0075 / px, 0, 1), hair) * (at * 0.026 / px > 0.4 ? 1 : 0)
    hue = 0.12 * hash(floor(cut) + 0.5, flat + 60.5) + cut * 0.012
    lie = hash(floor(cut) + 0.5, flat + 33.5)
      pale = 0
  }
  return vec4(on, fract(hue), fract(lie), pale)
})

// Eight drawings of a crane flying to the left, four across and two up, each two units wide and
// one tall. Lanes: shell, the feather it belongs to, how dark it is, and the crane's whole shape a
// little swollen, which is the lacquer left round it.
const wings: Buffer = buffer({ size: [1024, 256], once: true, filter: 'linear' }, (p): vec4 => {
  const col = floor(p.cell.x / 256)
  const row = floor(p.cell.y / 128)
  const x = (p.cell.x - col * 256 + 0.5) / 128 - 1
  const y = (p.cell.y - row * 128 + 0.5) / 128 - 0.5
  const lift = cos((row * 4 + col) / 7 * 3.1416)
  let on = 0
  let id = 0
  let dark = 0
  let near = 9
  const rise = -0.035 * lift
  const by = y - rise
  // The far wing, the body with its neck and legs, then the near wing over them.
  for (let w = 0; w < 2; w++) {
    if (w > 0.5) {
      const neck = clamp((-x - 0.12) / 0.44, 0, 1)
      const ny = by - 0.02 - 0.075 * neck * neck
      const nx = -x - 0.12 - neck * 0.44
      const throat = sqrt(nx * nx + ny * ny) - mix(0.037, 0.021, neck)
      const trunk = (sqrt(x * x / 0.05 + by * by / 0.0052) - 1) * 0.07
      const hx = x + 0.57
      const hy = by - 0.098
      const head = sqrt(hx * hx + hy * hy) - 0.034
      const bill = max(abs(hy + 0.008 + (hx + 0.02) * -0.12) - 0.0125 * clamp((hx + 0.17) / 0.14, 0, 1), max(hx, -hx - 0.17))
      const legs = max(min(abs(by + 0.012 + (x - 0.18) * 0.1), abs(by - 0.004 + (x - 0.18) * 0.06)) - 0.0065, max(0.16 - x, x - 0.62))
      const tail = max(abs(by + 0.008) - 0.034 * clamp((0.34 - x) / 0.14, 0, 1), max(0.14 - x, x - 0.34))
      const d = min(min(min(throat, trunk), min(head, bill)), min(legs, tail))
      near = min(near, d)
      if (d < 0.006) {
        on = clamp(-d * 128 + 0.5, 0, 1)
        id = d === throat || d === head ? 0.1 : d === trunk ? 0.2 + 0.1 * floor((x + 0.25) * 16 + by * 9) : 0.6
        dark = d === tail || d === legs || d === bill ? 0.72 : d === throat && neck < 0.74 && neck > 0.34 ? 0.5 : 0
      }
    }
    for (let k = 0; k < 10; k++) {
      // Feathers run from the leading edge back, the ones at the wing's tip longest.
      const f = k / 9
      const sx = mix(-0.13, 0.12, f) - (1 - w) * 0.035
      const sy = rise + 0.03
      const ang = mix(1.98, 0.62, f) + (1 - w) * 0.22
      const long = mix(0.5, 0.26, f * sqrt(f)) * (0.86 + 0.14 * w)
      const dx = cos(ang)
      const dy = sin(ang) * lift * 0.96
      const t = clamp(((x - sx) * dx + (y - sy) * dy) / (dx * dx + dy * dy), 0, long)
      const ex = x - sx - dx * t
      const ey = y - sy - dy * t
      const d = sqrt(ex * ex + ey * ey) - 0.0275 * (0.62 + 0.38 * t / long)
      near = min(near, d)
      if (d < 0.005) {
        on = clamp(-d * 128 + 0.5, 0, 1)
        id = 0.3 + 0.05 * k + 0.35 * w + 0.03 * floor(t / 0.07)
        dark = k < 5 && t > long * 0.6 ? 0.78 : (1 - w) * 0.3
      }
    }
  }
  const crown = (x + 0.585) * (x + 0.585) + (by - 0.121) * (by - 0.121) < 0.00042 ? 1 : 0
  return vec4(on, fract(id), crown > 0.5 ? 1 : dark * 0.9, clamp(-(near - 0.03) * 60, 0, 1))
})

// Where each crane is, how big, and which drawing of it shows.
const flock: Buffer = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const wide = size.x / size.y
  const now = time * pace()
  const big = n < 0.5 ? 0.25 : n < 1.5 ? 0.19 : 0.145
  const span = wide + 0.7
  const gone = fract(now * (0.0105 + 0.0022 * hash(n + 0.5, 3.5)) + (n < 0.5 ? 0.02 : n < 1.5 ? 0.22 : 0.34))
  const y = (n < 0.5 ? 0.44 : n < 1.5 ? 0.6 : 0.71) + 0.018 * sin(now * 0.31 + n * 2) + 0.05 * sin(gone * 6.28 + n)
  // Wings beat, then are held out for a while.
  const beat = fract(now * 0.135 + n * 0.31)
  const swing = beat < 0.62 ? abs(fract(beat / 0.62 * 3) * 2 - 1) : 1 - 0.36 * clamp((beat - 0.62) * 12, 0, 1) + 0.36 * clamp((beat - 0.92) * 12, 0, 1)
  return vec4(span - 0.35 - gone * span, y, big, floor((1 - swing) * 7 + 0.5))
})

const lid = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const now = time * pace()
  const set = inlay.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  let on = set.x
  let hue = set.y
  let lie = set.z
  let red = 0
  let dark = 0
  let plain = set.w
  let moonlit = set.w

  // The cranes, each with a little lacquer left round it. Whichever one's drawing this pixel falls
  // in is found first, so the sheet is read once and not once a crane.
  let su = 0.002
  let sv = 0.004
  let here = 0
  for (let n = 0; n < 3; n++) {
    const c = flock.at(vec2(2 - n, 0))
    const u = (x - c.x) / (c.z * 2) + 0.5
    const v = (y - c.y) / c.z + 0.5
    if (u > 0.01 && u < 0.99 && v > 0.01 && v < 0.99) {
      su = (c.w - 4 * floor(c.w / 4) + u) / 4
      sv = (floor(c.w / 4) + v) / 2
      here = 1
    }
  }
  const bird = wings.sample(vec2(su, sv), 0)
  const over = bird.w * here
  if (over > 0.5) {
    const crown = bird.z > 0.95 ? 1 : 0
    hue = bird.y * 0.3 + 0.9
    lie = bird.y
    red = crown
    dark = crown > 0.5 ? 0 : bird.z
    plain = 1
    moonlit = 0
  }
  on = mix(on, bird.x, over)

  // The light: it slides slowly over the lid by itself, and comes to a pointer.
  let tiltX = swell(now * 0.0175) + x * 0.55
  let tiltY = 0.8 * swell(now * 0.0132 + 0.2) + y * 0.8
  let lamp = 0
  for (const finger of pointers) {
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far2 = dx * dx + dy * dy
    const near = clamp(1 - finger.gone * 2, 0, 1) / (1 + far2 * 16)
    tiltX += dx * near * 2.6
    tiltY += dy * near * 2.6
    lamp = max(lamp, near)
    const ring = finger.down * clamp(1 - abs(sqrt(far2) - finger.age * 0.8) / 0.09, 0, 1) * clamp(1.6 - finger.age, 0, 1)
    lamp += ring
    tiltX += ring * 0.5
  }

  // Shell. Its color goes round with the tilt, never far from silver; each sliver lies a little
  // differently, so they flash one after another and not all together.
  const turn = hue * 0.42 + lie * 0.2 + tiltX * 0.5 - tiltY * 0.42
  const flash = swell(lie * 2.3 + tiltX * 1.3 + tiltY * 0.9)
  const rich = (0.13 + 0.1 * lie) * (1 - 0.45 * plain - 0.3 * moonlit)
  const body = (0.46 + 0.24 * flash + 0.4 * flash * flash * flash + 0.2 * plain + 0.22 * moonlit) * (1 + lamp * 0.45) * (1 - dark)
  const sr = (0.74 + rich * 1.15 * (2 * swell(turn) - 1)) * body
  const sg = (0.8 + rich * 0.75 * (2 * swell(turn + 0.42) - 1)) * body
  const sb = (0.83 + rich * (2 * swell(turn + 0.68) - 1)) * body

  // Lacquer: black with a breath of red in it, and one long soft reflection lying across.
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const gloss = clamp(1 - abs(x * 0.5 + y - 1.15 + 0.4 * swell(now * 0.0175)) / 0.5, 0, 1)
  const shine = gloss * gloss * 0.028 + lamp * 0.05
  let r = 0.018 + shine * 0.95
  let g = 0.012 + shine * 0.8
  let b = 0.015 + shine * 0.92
  // The cranes' crowns are red lacquer, not shell.
  const coral = 0.6 + 0.18 * lamp + gloss * 0.14
  r = mix(r, mix(sr, coral, red), on)
  g = mix(g, mix(sg, coral * 0.2, red), on)
  b = mix(b, mix(sb, coral * 0.14, red), on)
  const edge = clamp(1.06 - 0.7 * (ex * ex + ey * ey), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [inlay, wings, flock, lid] })

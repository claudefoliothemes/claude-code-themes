// Botanical Night Live. A plate from an old book of plants, engraved on black: tall ferns arch in
// from both sides, each leaflet cut with its own fine lines, with fiddleheads still curled at their
// feet, an engraved moon, and moths. A great green moon moth opens and shuts its wings beside
// the chat, and smaller ones cross the page. The ferns sway as if someone had breathed on them. A
// pointer is a lamp that the moths' eyes and the leaves near it answer, and a press shakes the
// ferns and lets a drift of spores go.
// The paper and the moon are drawn once. The ferns are worked out frond by frond in a buffer; the
// picture inks them, and adds the moths.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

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

// The fronds. First: where the foot is across the window, and up, how long it is, which way it
// leans at the foot (in radians from straight up). Then: how much it bends over along its length,
// how wide it is at its widest, its tint (0 green, 1 blue-gray, 2 gold), and how near it is.
const FRONDS_A = table([
  [0.2, -0.03, 0.95, -0.16], [0.235, -0.04, 0.8, 0.12], [0.17, -0.02, 0.66, -0.5], [0.275, -0.03, 0.5, 0.42],
  [0.955, -0.03, 0.92, 0.1], [0.92, -0.04, 0.74, -0.22], [0.99, -0.02, 0.6, 0.34], [0.875, -0.03, 0.44, -0.5],
])
const FRONDS_B = table([
  [-0.75, 0.115, 1, 0.85], [0.95, 0.125, 0, 0.9], [-0.7, 0.1, 2, 0.8], [0.9, 0.085, 0, 1],
  [0.6, 0.12, 1, 0.85], [-0.95, 0.12, 0, 0.9], [0.7, 0.1, 2, 0.75], [-0.85, 0.08, 0, 1],
])

// Fiddleheads: where the coil's middle is across and up, its size, and which way it winds.
const CURLS = table([[0.305, 0.15, 0.03, 1], [0.335, 0.095, 0.022, -1], [0.178, 0.2, 0.026, -1], [0.848, 0.12, 0.026, -1], [0.985, 0.235, 0.028, 1]])

// x: how light the ink is. y: the tint. z: 1 where a leaf covers the paper. w: how near.
const ferns = buffer({ scale: 0.78, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  let ink = 0
  let tint = 0
  let cover = 0
  let near = 0
  let stir = 0
  for (const finger of pointers) stir = stir + finger.down * exp(-finger.age * 1.5) * sin(finger.age * 7)
  for (const i of range(8)) {
    const a = FRONDS_A.at(i)
    const b = FRONDS_B.at(i)
    // The stem is part of a circle, so the nearest place on it has an exact answer: how far along,
    // and how far to the side.
    const sway = 0.035 * sin(time * 0.42 + i * 1.7) + 0.02 * sin(time * 0.83 + i * 0.6) + 0.07 * stir
    const lean = a.w + sway * 0.4
    const turn = b.x + sway
    const curl = turn / a.z
    const dx = x - a.x * wide
    const dy = y - a.y
    // The circle's middle is to the side of the foot.
    const side = 1 / curl
    const mx = side * cos(lean)
    const my = -side * sin(lean)
    const ex = dx - mx
    const ey = dy - my
    const r = sqrt(ex * ex + ey * ey)
    const isRight = curl > 0
    const angle = isRight ? atan(ey, -ex) - lean : atan(ey, ex) + lean
    const along = (isRight ? angle / curl : angle / -curl) / a.z
    const off = isRight ? abs(side) - r : r - abs(side)
    if (along > 0 && along < 1.02) {
      // The outline of the whole frond: bare stem, then widest a third of the way, then a long point.
      const t = clamp(along, 0, 1)
      const body = smoothstep(0.1, 0.34, t) * (1 - smoothstep(0.3, 1.04, t) * 0.97)
      const wideHere = b.y * body
      const out = abs(off)
      // Leaflets on both sides, slanting toward the tip, closer together as they shrink.
      const pairs = 25
      const slant = 0.34 * out / a.z
      const step = (t - slant) * pairs + (off > 0 ? 0.5 : 0)
      const n = floor(step)
      const f = step - n - 0.5
      const place = (n + 0.5 - (off > 0 ? 0.5 : 0)) / pairs
      const reach = b.y * smoothstep(0.1, 0.34, place) * (1 - smoothstep(0.3, 1.04, place) * 0.97) * (0.93 + 0.14 * hash(n, i * 3 + (off > 0 ? 1 : 0)))
      const s = out / max(reach, 0.0006)
      // Each leaflet is a blade with a toothed edge and a rib down its middle.
      const teeth = 0.06 * abs(fract(s * 9 + 0.5) - 0.5) * 2
      const blade = 0.45 * sqrt(max(1 - s * s, 0)) * (0.62 + 0.38 * smoothstep(0, 0.16, s)) - teeth * (1 - s)
      const gap = (blade - abs(f)) * (a.z / pairs)
      const soft = 0.8 * (p.px / size.y)
      const isLeaf = place > 0.09 && place < 1 && s < 1 ? smoothstep(-soft, soft, gap) : 0
      const stem = smoothstep(0.0011 + 0.0034 * (1 - t) + soft, 0.0011 + 0.0034 * (1 - t) - soft, out)
      const on = max(isLeaf, stem)
      if (on > 0.02) {
        // Engraved: a bright outline and rib, and fine slanting cuts that thin out toward the light.
        const rim = smoothstep(0.0021 + soft, 0.0006, gap)
        const rib = smoothstep(0.055, 0.02, abs(f)) * (1 - 0.5 * s)
        const cut = abs(fract(s * 13 + abs(f) * 5) - 0.5) * 2
        const shade = 0.5 + 0.5 * (f > 0 ? 1 : -0.55) * (off > 0 ? 1 : -1)
        const hatch = smoothstep(0.72 - 0.4 * shade, 0.95 - 0.3 * shade, cut)
        const light = 0.11 + 0.42 * hatch * (0.4 + 0.6 * shade) + 0.5 * rim + 0.3 * rib
        const leaf = max(light * isLeaf, stem * 0.75)
        ink = mix(ink, leaf * b.w * (0.72 + 0.28 * t), on)
        tint = mix(tint, b.z, on)
        cover = mix(cover, 1, on)
        near = mix(near, b.w, on)
      }
    }
  }
  // Fiddleheads: a stalk that ends in a tight coil.
  for (const i of range(5)) {
    const c = CURLS.at(i)
    const lean = 0.012 * sin(time * 0.5 + i * 2) + 0.03 * stir
    const cx = c.x * wide + lean * c.y * 3
    const qx = (x - cx) * c.w
    const qy = y - c.y
    const far = sqrt(qx * qx + qy * qy)
    const pitch = c.z * 0.36
    const coil = far / pitch - atan(qy, qx) / 6.28318
    const wound = far < c.z ? abs(fract(coil + 0.5) - 0.5) * pitch : 1
    const bend = (c.y - y) / max(c.y, 0.01)
    const stalk = qy < 0 ? abs(qx - c.z * (1 - 0.25 * bend * bend) - 0.03 * bend * bend) : 1
    const thick = pitch * (qy < 0 && stalk < wound ? 0.3 : 0.26 + 0.1 * far / c.z)
    const gap = thick - min(wound, stalk)
    const soft = 0.8 * (p.px / size.y)
    const on = smoothstep(-soft, soft, gap)
    const light = 0.2 + 0.55 * smoothstep(0.0022, 0.0006, gap) + 0.3 * smoothstep(0.6, 0.95, abs(fract((far + y) * 150) - 0.5) * 2)
    ink = mix(ink, light, on)
    tint = mix(tint, i === 1 || i === 3 ? 2 : 0, on)
    cover = max(cover, on)
  }
  return vec4(ink, tint, cover, near)
})

// A moth seen from above, its wings opened by `open`: returns how light each of two inks is, and
// whether the moth covers the paper. x and y are in wing lengths, y toward the head.
const moth = (x: number, y: number, open: number, soft: number) => {
  const ax = abs(x) / max(open, 0.08)
  // The front wing: from the shoulder out and up to a hooked tip.
  const fx = ax - 0.5
  const fy = y - 0.2 - 0.34 * ax + 0.1 * ax * ax
  const top = 0.235 * sqrt(max(1 - fx * fx / 0.27, 0)) * (0.75 + 0.5 * ax)
  const front = min(top - abs(fy + 0.05 * ax), 1.03 - ax)
  // The hind wing, with its long trailing tail.
  const hx = ax - 0.27
  const hy = y + 0.17
  const bowl = 0.3 - sqrt(hx * hx * 1.05 + hy * hy * 0.95)
  const path = 0.24 + 0.14 * sin((-y - 0.3) * 3.3)
  const tail = y < -0.22 && y > -1.02 ? 0.062 * (0.62 + 0.5 * smoothstep(-0.65, -1, y)) * smoothstep(-1.02, -0.93, y) - abs(ax - path) : -1
  const hind = max(bowl, tail)
  const length = 1 - (y - 0.03) * (y - 0.03) / 0.075
  const body = length > 0 ? 0.062 * sqrt(length) - abs(x) : -1
  const wing = max(front, hind)
  const cover = smoothstep(-soft, soft, max(wing, body))
  // Veins fan out from the shoulder; eyespots on every wing; a dark leading edge.
  const fan = atan(y - 0.12, ax + 0.06) * 7.5
  const vein = smoothstep(0.09, 0.02, 0.5 - abs(fract(fan) - 0.5))
  const edge = smoothstep(0.035 + soft, 0.008, front > hind ? front : hind)
  const e1 = sqrt((ax - 0.52) * (ax - 0.52) + (y - 0.36) * (y - 0.36))
  const e2 = sqrt((ax - 0.3) * (ax - 0.3) + (y + 0.16) * (y + 0.16))
  const eye = min(e1 / 0.06, e2 / 0.07)
  const spot = eye < 1 ? 1 : 0
  const ring = smoothstep(0.28, 0.1, abs(eye - 0.86))
  const lead = front > hind ? smoothstep(0.06, 0.02, top - (fy + 0.05 * ax)) : 0
  const fur = body > 0 ? 1 : 0
  const pale = fur > 0.5 ? 0.62 + 0.3 * abs(sin(y * 90)) : 0.36 + 0.16 * vein + 0.4 * edge + 0.22 * (1 - ax)
  return vec4(pale, max(ring, max(spot * smoothstep(0.5, 0.2, eye), lead * (1 - fur))), cover, spot)
}

// Black paper, foxed a little with age, a pale moon ringed with rays the way the old plates drew it,
// and a thin double rule round it all.
const paper = buffer({ once: true, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const v = p.uv.y
  const soft = 0.8 * (p.px / size.y)
  const age = noise(x * 3, v * 3) * 0.6 + noise(x * 9, v * 9) * 0.4
  const mx = x - 0.262 * wide
  const my = v - 0.735
  const far = sqrt(mx * mx + my * my)
  const disc = smoothstep(0.086 + soft, 0.086 - soft, far)
  // Dark seas, a few craters, and shading cut in curved lines that thicken toward the lower left.
  const seas = smoothstep(0.42, 0.66, 0.65 * noise(x * 17 + 3, v * 17 + 1) + 0.35 * noise(x * 41, v * 41))
  let pits = 0
  for (const i of range(7)) {
    const cx = mx - 0.058 * cos(i * 2.4 + 0.6) * (0.35 + 0.13 * (i % 5))
    const cy = my - 0.058 * sin(i * 2.4 + 0.6) * (0.35 + 0.13 * (i % 5))
    const size1 = 0.006 + 0.0022 * (i % 4)
    const d = sqrt(cx * cx + cy * cy)
    pits = max(pits, smoothstep(0.0016, 0.0004, abs(d - size1)))
  }
  const night = smoothstep(0.05, -0.075, mx * 0.8 + my * 0.75)
  const cuts = abs(fract((mx * 0.62 - my * 0.78 + 2.6 * (mx * 0.78 + my * 0.62) * (mx * 0.78 + my * 0.62)) * 215) - 0.5) * 2
  const lit = 0.74 - 0.34 * seas - 0.2 * pits - 0.62 * night * smoothstep(0.75 - 0.7 * night, 1 - 0.55 * night, cuts)
  const spoke = atan(my, mx) * 11.459
  const long = fract(floor(spoke + 0.5) / 2) < 0.25 ? 0.05 : 0.03
  const rays = far > 0.096 && far < 0.096 + long ? smoothstep(0.1, 0.03, abs(fract(spoke + 0.5) - 0.5)) * 0.4 : 0
  const inset = min(min(p.point.x, size.x - p.point.x), min(p.point.y, size.y - p.point.y))
  const rule = (smoothstep(1.3, 0.5, abs(inset - 14)) + 0.55 * smoothstep(0.9, 0.3, abs(inset - 19))) * 0.34
  const line = max(rays, rule)
  return vec4(0.03 + 0.016 * age + disc * lit * 0.95 + line * 0.85, 0.032 + 0.013 * age + disc * lit * 0.88 + line * 0.76, 0.034 + 0.008 * age + disc * lit * 0.7 + line * 0.52, 1)
})

// x: a pointer's lamp. y: how thick a press's spores are here.
const touch = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let lamp = 0
  let puff = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (p.uv.x * size.x - finger.at.x) / size.y
    const dy = p.uv.y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy)
    lamp = lamp + here * exp(-(far * far) / 0.022)
    puff = max(puff, finger.down * exp(-finger.age * 0.55) * smoothstep(0.1 + finger.age * 0.17, 0.02 + finger.age * 0.1, far))
  }
  return vec4(lamp, puff, 0, 1)
})

const plate = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = u * wide
  const soft = 0.8 * (p.px / size.y)
  const under = paper.sample(vec2(u, v))
  let r = under.x
  let g = under.y
  let b = under.z

  const felt = touch.sample(vec2(u, v))
  const lamp = felt.x

  // The ferns over it.
  const leaf = ferns.sample(vec2(u, v))
  const isGold = smoothstep(1.2, 1.8, leaf.y)
  const isBlue = smoothstep(0.4, 0.8, leaf.y) * (1 - isGold)
  const shine = leaf.x * (1 + 1.1 * lamp)
  r = mix(r, 0.022 + shine * mix(mix(0.6, 0.5, isBlue), 0.98, isGold), leaf.z)
  g = mix(g, 0.03 + shine * mix(mix(0.92, 0.74, isBlue), 0.74, isGold), leaf.z)
  b = mix(b, 0.026 + shine * mix(mix(0.56, 0.72, isBlue), 0.4, isGold), leaf.z)

  // The moon moth, at rest beside the chat, breathing its wings, and three small brown ones that
  // wander across. No two overlap for long, so each spot draws only the moth it is nearest.
  const breath = 0.86 + 0.14 * sin(time * 0.5) - 0.5 * exp(-mod(time, 11) * 2.4) * abs(sin(time * 9))
  const gx = (x - 0.905 * wide) / 0.132
  const gy = (v - 0.7 - 0.004 * sin(time * 0.5)) / 0.132
  let wx = gx * 0.9872 + gy * 0.1593
  let wy = gy * 0.9872 - gx * 0.1593
  let open = max(breath, 0.3)
  let scale = 0.132
  let isSmall = 0
  for (const k of [0, 1, 2]) {
    const t = time * (0.021 + 0.004 * k) + k * 0.37
    const nx = (x - mix(-0.1, 1.1, fract(t)) * wide) / 0.044
    const ny = (v - (0.33 + 0.2 * k + 0.09 * sin(t * 19 + k) + 0.025 * sin(time * 1.7 + k * 2))) / 0.044
    if (nx * nx + ny * ny < 1.5) {
      // Head first along its way, wings beating.
      const way = 1.35 - 0.4 * cos(t * 19 + k)
      wx = nx * cos(way) - ny * sin(way)
      wy = nx * sin(way) + ny * cos(way)
      wy = wy < -0.3 ? wy * 2.4 + 0.42 : wy
      open = 0.3 + 0.65 * abs(sin(time * (7 + k) + k))
      scale = 0.044
      isSmall = 1
    }
  }
  const m = moth(wx, wy, open, soft / scale)
  const mark = min(m.y, 1)
  r = mix(r, mix(m.x * mix(0.72, 1.0, isSmall), mix(0.74, 0.3, isSmall), mark) + m.w * lamp * 0.3, m.z)
  g = mix(g, mix(m.x * mix(1.02, 0.7, isSmall), mix(0.26, 0.16, isSmall), mark) + m.w * lamp * 0.2, m.z)
  b = mix(b, mix(m.x * mix(0.72, 0.42, isSmall), mix(0.4, 0.08, isSmall), mark), m.z)

  // Spores: a slow drift always, and a burst from a press.
  const sx = floor(x * 22)
  const sy = floor((v - time * 0.008) * 22)
  const pick = hash(sx + 4, sy + 13)
  const dotX = fract(x * 22) - 0.5 - 0.3 * sin(time * 0.4 + pick * 50)
  const dotY = fract((v - time * 0.008) * 22) - 0.5 - 0.3 * cos(time * 0.31 + pick * 80)
  const puffed = felt.y
  const glint = sin(time * 0.7 + pick * 200)
  const spore = pick > 0.86 ? smoothstep(0.0045, 0.0005, dotX * dotX + dotY * dotY) * (0.35 + 0.65 * glint * glint) : 0
  // A press's own spores are finer and closer together, and rise as they spread.
  const fx = x * 74
  const fy = (v - time * 0.03) * 74
  const seed = hash(floor(fx) + 17, floor(fy) + 5)
  const qx = fract(fx) - 0.2 - 0.6 * fract(seed * 91)
  const qy = fract(fy) - 0.2 - 0.6 * fract(seed * 57)
  const cloud = seed > 1 - 0.8 * puffed ? smoothstep(0.03, 0.004, qx * qx + qy * qy) * (0.45 + 0.55 * fract(seed * 733)) + 0.05 * puffed : 0
  r = r + spore * 0.75 + cloud * 0.95
  g = g + spore * 0.7 + cloud * 0.86
  b = b + spore * 0.42 + cloud * 0.46

  const calm = 1 - 0.55 * smoothstep(0.27, 0.41, u) * smoothstep(0.89, 0.76, u)
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.022
  return vec4(clamp(r * calm + grain, 0, 1), clamp(g * calm + grain, 0, 1), clamp(b * calm + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [paper, ferns, touch, plate] })

// Orrery Live. The solar system as an old brass orrery would lay it out, engraved in gold on deep
// blue and seen from straight above: the Sun in the middle with its rays, eight planets each on
// its own ring, going round at their own true pace relative to each other (sped up so Earth takes
// a minute), the Moon circling Earth, Saturn with its ring, a belt of rubble between Mars and
// Jupiter, and a comet swinging in on a long path with its tail always pointing away from the
// Sun. Each planet is lit on the side that faces the Sun. Around the rim runs a scale of ticks,
// and fine stars sit behind it all. Bring the pointer near a ring and that ring brightens, and a
// press sends a ripple out from the Sun across the whole system.
// A small buffer and a picture. "set" is a row of texels worked out once a frame: where each
// planet is, how big, and the Moon and the comet, so no pixel has to work out an orbit. The
// picture draws the rings from how far a pixel is from the Sun, and the planets from that row.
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

// Each planet: how far out its ring is (window heights), how big it is, how many seconds it
// takes to go round, and where on its ring it starts (in turns).
const PLANETS = table([
  [0.07, 0.0075, 14.5, 0.1],
  [0.105, 0.011, 36.9, 0.62],
  [0.145, 0.0115, 60, 0.33],
  [0.185, 0.009, 112.8, 0.85],
  [0.255, 0.024, 711, 0.2],
  [0.32, 0.019, 1767, 0.55],
  [0.378, 0.014, 5040, 0.74],
  [0.43, 0.0135, 9888, 0.05],
])
// Their colors: Mercury gray, Venus cream, Earth blue, Mars red, Jupiter tan, Saturn straw,
// Uranus pale green-blue, Neptune blue.
const COAT = table([
  [0.62, 0.6, 0.58, 0],
  [0.92, 0.82, 0.6, 0],
  [0.3, 0.55, 0.9, 0],
  [0.85, 0.4, 0.25, 0],
  [0.86, 0.68, 0.48, 0],
  [0.9, 0.8, 0.55, 0],
  [0.6, 0.88, 0.86, 0],
  [0.35, 0.5, 0.95, 0],
])
const COUNT = 8
// The system is laid a little flat, the way an orrery looks from a chair instead of from above.
const FLAT = 0.86

const pace = () => 1 - 0.8 * still

// Texels 0 to 7: a planet's place (window heights from the Sun), its size, and how far out its
// ring is. Texel 8: the Moon. Texel 9: the comet, with how far it is from the Sun in the third
// lane.
const set: Buffer = buffer({ size: [10, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const now = time * pace() + 300
  const planet = PLANETS.at(n)
  const turn = 6.2832 * (now / planet.z + planet.w)
  const earth = PLANETS.at(2)
  const eTurn = 6.2832 * (now / earth.z + earth.w)
  // The comet rides a long thin loop: close to the Sun for a moment, far out for most of it.
  const swing = 6.2832 * (now / 95)
  const reach = 0.105 / (1 - 0.72 * cos(swing))
  const kind = n < 7.5 ? 0 : n < 8.5 ? 1 : 2
  return vec4(
    kind < 0.5 ? planet.x * cos(turn) : kind < 1.5 ? earth.x * cos(eTurn) + 0.024 * cos(now * 1.4) : reach * cos(swing + 0.7),
    kind < 0.5 ? planet.x * sin(turn) * FLAT : kind < 1.5 ? (earth.x * sin(eTurn) + 0.024 * sin(now * 1.4)) * FLAT : reach * sin(swing + 0.7) * FLAT,
    kind < 0.5 ? planet.y : kind < 1.5 ? 0.0042 : reach,
    kind < 0.5 ? planet.x : earth.x,
  )
})

const orrery = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y - wide * 0.5
  const y = (p.point.y / size.y - 0.5) / FLAT
  const out = sqrt(x * x + y * y)
  const round = atan(y, x) / 6.2832
  const now = time * pace()

  // What a pointer does: the ring nearest it brightens, and a press sends a ripple from the Sun.
  let nearRing = 9
  let ripple = 0
  for (const finger of pointers) {
    const fx = finger.at.x / size.y - wide * 0.5
    const fy = (finger.at.y / size.y - 0.5) / FLAT
    const live = clamp(1 - finger.gone * 3, 0, 1)
    nearRing = mix(nearRing, sqrt(fx * fx + fy * fy), live)
    const reach = finger.age * 0.7
    ripple = max(ripple, finger.down * clamp(1 - abs(out - reach) / 0.018, 0, 1) * clamp(1.1 - finger.age, 0, 1))
  }

  // Deep blue, a shade lighter toward the Sun, with fine stars.
  let r = 0.018 + 0.03 * clamp(1 - out * 1.6, 0, 1)
  let g = 0.03 + 0.035 * clamp(1 - out * 1.6, 0, 1)
  let b = 0.075 + 0.05 * clamp(1 - out * 1.6, 0, 1)
  const sx = floor(p.point.x / 11)
  const sy = floor(p.point.y / 11)
  const seed = hash(sx + 0.5, sy + 0.5)
  const ox = p.point.x / 11 - sx - 0.5
  const oy = p.point.y / 11 - sy - 0.5
  const star = (seed > 0.9 ? 1 : 0) * clamp(1 - (ox * ox + oy * oy) * 60, 0, 1) * 0.5
  r += star * 0.8
  g += star * 0.85
  b += star

  // Everything engraved is this gold.
  let gold = 0
  // The rim: two fine circles with a scale of ticks between them, a long one every fifth.
  const rim = abs(out - 0.478)
  const tick = fract(round * 120)
  const long = fract(round * 24) < 0.2 ? 1 : 0
  gold = max(gold, clamp(1 - abs(rim - 0.012) / 0.0012, 0, 1) * 0.8)
  gold = max(gold, rim < 0.012 - 0.006 * (1 - long) && tick < 0.14 ? 0.7 : 0)
  // The rubble between Mars and Jupiter.
  const belt = floor(round * 260 + now * 0.4)
  const rock = hash(belt + 0.5, floor(out * 700) + 0.5)
  gold = max(gold, abs(out - 0.218) < 0.011 && rock > 0.9 ? 0.5 * rock : 0)
  // The Sun: a disc with rays, long and short in turn, turning slowly.
  const ray = abs(fract(round * 16 + now * 0.004) - 0.5) * 2
  const longRay = fract(round * 8 + now * 0.002) < 0.5 ? 1 : 0
  const rays = out < 0.034 + (0.014 + 0.012 * longRay) * (1 - ray * 1.8) ? 1 : 0
  const disc = out < 0.03 ? 1 : 0
  gold = max(gold, max(rays * 0.85, ripple))
  r = mix(r, 0.9, gold * 0.92)
  g = mix(g, 0.72, gold * 0.92)
  b = mix(b, 0.36, gold * 0.92)
  r = mix(r, 1.0, disc)
  g = mix(g, 0.86, disc)
  b = mix(b, 0.5, disc)

  // Each planet's ring, then the planet on it, lit on the side toward the Sun, and last the Moon.
  for (let i = 0; i < COUNT + 1; i++) {
    const at = set.at(vec2(i, 0))
    const near = clamp(1 - abs(nearRing - at.w) / 0.03, 0, 1)
    const line = clamp(1 - abs(out - at.w) / (0.0011 + 0.001 * near), 0, 1) * (0.42 + 0.58 * near) * 0.92
    r = mix(r, 0.9, line)
    g = mix(g, 0.72, line)
    b = mix(b, 0.36, line)
    const dx = x - at.x
    const dy = y * FLAT - at.y
    const big = at.z
    const off = sqrt(dx * dx + dy * dy)
    const on = clamp((big - off) * size.y * 0.5, 0, 1)
    const coat = COAT.at(min(i, 7))
    // Toward the Sun is from the planet back to the middle; a planet is as far out as its ring,
    // near enough.
    const sunward = -(dx * at.x + dy * at.y) / (at.w * big)
    const lit = clamp(0.62 + 0.55 * sunward, 0.18, 1)
    // Jupiter's bands, and Saturn's ring: a thin ellipse round it.
    const band = i > 3.5 && i < 4.5 ? 0.82 + 0.36 * abs(fract(dy / big * 1.6) - 0.5) : 1
    const hoop = i > 4.5 && i < 5.5 ? clamp(1 - abs(sqrt(dx * dx + dy * dy * 7) - big * 1.75) / (big * 0.22), 0, 1) * (1 - on) : 0
    const moon = i > 7.5 ? 1 : 0
    r = mix(mix(r, 0.86, hoop * 0.9), mix(coat.x, 0.8, moon) * lit * band, on)
    g = mix(mix(g, 0.74, hoop * 0.9), mix(coat.y, 0.8, moon) * lit * band, on)
    b = mix(mix(b, 0.5, hoop * 0.9), mix(coat.z, 0.82, moon) * lit * band, on)
  }

  // The comet: a bright head, and a tail that streams straight away from the Sun, longer the
  // nearer the Sun it is.
  const comet = set.at(vec2(9, 0))
  const cx = x - comet.x
  const cy = y * FLAT - comet.y
  const cFar = sqrt(comet.x * comet.x + comet.y * comet.y) + 0.0001
  const along = (cx * comet.x + cy * comet.y) / cFar
  const side = abs(cx * comet.y - cy * comet.x) / cFar
  const tailLong = clamp(0.14 - comet.z * 0.22, 0.03, 0.14)
  const tail = along > 0 && along < tailLong ? clamp(1 - side / (0.002 + along * 0.1), 0, 1) * (1 - along / tailLong) : 0
  const head = clamp(1 - (cx * cx + cy * cy) / 0.00003, 0, 1)
  r += tail * 0.5 + head
  g += tail * 0.62 + head
  b += tail * 0.8 + head

  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.06 - 0.6 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [set, orrery] })

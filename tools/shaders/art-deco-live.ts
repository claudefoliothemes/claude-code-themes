// Art Deco Live. A 1920s poster of a city in gold line on black: stepped towers with fluted
// fronts and spires, the tallest in the middle, a sunburst fanning out behind them under two
// great arcs, and a band of scalloped fans along the foot. A sheen crosses the gold every few
// seconds as if the whole print were foil, searchlights sweep the sky from behind the far towers,
// windows come on and go off, and small diamond stars twinkle. A beam from the middle spire
// follows the pointer, and a press sends a ring of gleam out across the gold.
// Two buffers and a picture. "print" is the poster itself, which never moves, so it is drawn once
// and kept: how strong the gold line is at each pixel, where a tower or a fan covers the sky, and
// which window a pixel belongs to. "set" is a row of texels worked out once a frame: which way
// each searchlight points. The picture lays the moving light over the print.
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

// Where the street is, in window heights from the bottom, and how wide a gold line is.
const BASE = 0.115
const LINE = 0.0013
// Each tower, far ones first: how far from the middle it stands, half its width, its height, and
// how strong its gold is (the far row is fainter). The city is the same on both sides.
const TOWERS = table([
  [1.42, 0.07, 0.3, 0.5],
  [1.16, 0.06, 0.4, 0.5],
  [0.86, 0.06, 0.36, 0.5],
  [0.64, 0.055, 0.5, 0.5],
  [0.34, 0.05, 0.56, 0.5],
  [1.3, 0.065, 0.2, 1],
  [1.02, 0.07, 0.27, 1],
  [0.75, 0.06, 0.3, 1],
  [0.49, 0.062, 0.42, 1],
  [0.21, 0.066, 0.6, 1],
  [0, 0.078, 0.68, 1],
])
const COUNT = 11
// The fans along the foot: how wide one is.
const FAN = 0.115

const pace = () => 1 - 0.8 * still
const stroke = (far: number, wide: number) => clamp(1.5 - far / wide, 0, 1)

const print: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y - wide * 0.5
  const y = p.point.y / size.y
  const ax = abs(x)
  const up = y - BASE
  let gold = 0
  let solid = 0
  let pane = 0
  let glow = 0

  // The sunburst behind the city: rays from the middle of the street, every other gap between
  // them filled a shade lighter, a half sun at the root, and two arcs over the top.
  const out = sqrt(x * x + up * up)
  const round = atan(up, x) / 3.1416
  if (up > 0) {
    const ray = fract(round * 40) - 0.5
    const off = abs(ray) * 0.0785 * out
    const fade = clamp(1.45 - out, 0, 1)
    gold = max(gold, out > 0.19 ? stroke(off, LINE * 0.8) * 0.7 * fade : 0)
    glow = (fract(round * 20) < 0.5 ? 0.5 : 0) * fade * (out > 0.19 ? 1 : 0)
    gold = max(gold, max(stroke(abs(out - 0.19), LINE), stroke(abs(out - 0.165), LINE * 0.7) * 0.7))
    glow = max(glow, out < 0.165 ? 1 : 0)
    gold = max(gold, max(stroke(abs(out - 0.82), LINE * 1.2), stroke(abs(out - 0.845), LINE * 0.8) * 0.7) * 0.85)
    // Between the arcs, a row of small beads.
    const bead = abs(fract(round * 90) - 0.5) * 0.0349 * out
    gold = max(gold, stroke(sqrt(bead * bead + (out - 0.8325) * (out - 0.8325)), 0.0032) * 0.7)
  }

  // The towers, far to near. Each steps in three times on the way up and ends in a spire.
  for (let i = 0; i < COUNT; i++) {
    const t = TOWERS.at(i)
    const sx = ax - t.x
    const dx = abs(sx)
    const high = t.z
    const lvl = up / high
    const w = lvl < 0.6 ? t.y : lvl < 0.78 ? t.y * 0.74 : lvl < 0.9 ? t.y * 0.5 : lvl < 0.98 ? t.y * 0.26 : lvl < 1.16 ? t.y * 0.045 : -1
    const below = lvl < 0.69 ? t.y : lvl < 0.84 ? t.y * 0.74 : lvl < 0.94 ? t.y * 0.5 : t.y * 0.26
    const inside = up > 0 && dx < w ? 1 : 0
    gold *= 1 - inside
    glow *= 1 - inside
    pane *= 1 - inside
    solid = max(solid, inside * (0.4 + 0.6 * t.w))
    // The outline, the ledge at each step, and the cap under the spire.
    let line = up > 0 && w > 0 ? stroke(abs(dx - w), LINE) : 0
    const ledge = min(min(abs(lvl - 0.6), abs(lvl - 0.78)), min(abs(lvl - 0.9), abs(lvl - 0.98))) * high
    line = max(line, dx < below + LINE ? stroke(ledge, LINE) : 0)
    // Flutes up the front, closer together on the big towers, and a band of chevrons under the
    // first ledge.
    const flutes = t.y > 0.064 ? 5 : 3
    const lane = sx / max(w, 0.0001) * flutes * 0.5
    const flute = abs(fract(lane + 0.5) - 0.5) * 2 * max(w, 0.0001) / flutes
    line = max(line, inside * (lvl < 0.9 ? 1 : 0) * stroke(flute, LINE * 0.6) * 0.6)
    const zig = abs(fract(sx / t.y * 3) - 0.5) * t.y / 3
    const band = up - (high * 0.6 - 0.02)
    line = max(line, inside * (band > 0 && band < 0.016 ? 1 : 0) * stroke(abs(band - zig * 0.9), LINE * 0.7) * 0.8)
    gold = max(gold, line * t.w)
    // Windows between the flutes, each given a number of its own.
    const col = floor(lane)
    const row = floor(up / 0.021)
    const inPane = abs(fract(lane) - 0.5) < 0.2 && abs(fract(up / 0.021) - 0.5) < 0.28 && lvl < 0.56 ? 1 : 0
    const lit = hash(col + i * 13.5 + (x < 0 ? 57 : 0) + 0.5, row + 0.5)
    pane = max(pane, inside * inPane * (lit > 0.66 ? 0.15 + 0.85 * fract(lit * 37) : 0) * (0.5 + 0.5 * t.w))
  }

  // The street: two lines, and under them the scalloped fans, the lower row over the upper.
  gold = max(gold, max(stroke(abs(up), LINE * 1.3), stroke(abs(up + 0.007), LINE * 0.7) * 0.7))
  for (let k = 0; k < 2; k++) {
    const mid = BASE - 0.012 - FAN * 0.5 - k * FAN * 0.5
    const lane = x / FAN + k * 0.5
    const fx = (fract(lane) - 0.5) * FAN
    const fy = y - mid
    const far = sqrt(fx * fx + fy * fy)
    const inside = far < FAN * 0.5 ? 1 : 0
    gold *= 1 - inside
    solid = max(solid, inside)
    const turn = atan(fy, fx) / 3.1416
    const spoke = abs(fract(turn * 9) - 0.5) * 0.349 * far
    const rings = abs(fract(far / (FAN * 0.125) + 0.5) - 0.5) * FAN * 0.125
    gold = max(gold, inside * max(stroke(rings, LINE * 0.8) * (far > FAN * 0.1 ? 1 : 0), stroke(spoke, LINE * 0.6) * 0.6 * (far > FAN * 0.125 ? 1 : 0)))
    gold = max(gold, stroke(abs(far - FAN * 0.5), LINE))
  }
  if (up < -0.012) solid = 1
  return vec4(gold, solid, pane, glow)
})

// Texels 0 to 3: a searchlight's root and the way it points.
const set: Buffer = buffer({ size: [4, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const now = time * pace()
  const side = n < 1.5 ? -1 : 1
  const inner = n - 2 * floor(n / 2)
  const lean = 1.5708 + side * (0.5 - 0.42 * sin(now * (0.19 + 0.05 * inner) + n * 1.9))
  return vec4(side * (0.64 + 0.5 * inner), BASE, cos(lean), sin(lean))
})

const poster = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y - wide * 0.5
  const y = p.point.y / size.y
  const now = time * pace()
  const art = print.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  const sky = 1 - clamp(art.y * 2.5, 0, 1)

  // Black with a little warmth low down, and diamond stars.
  let r = 0.028 + 0.03 * clamp(0.8 - y, 0, 1)
  let g = 0.024 + 0.02 * clamp(0.8 - y, 0, 1)
  let b = 0.026 + 0.006 * clamp(0.8 - y, 0, 1)
  const sx = floor(p.point.x / 38)
  const sy = floor(p.point.y / 38)
  const seed = hash(sx + 0.5, sy + 0.5)
  const ox = abs(p.point.x / 38 - sx - 0.5)
  const oy = abs(p.point.y / 38 - sy - 0.5)
  const wink = 0.55 + 0.45 * sin(now * (0.6 + seed * 2) + seed * 40)
  const star = (seed > 0.8 ? 1 : 0) * clamp(1 - (ox + oy) / (0.05 + 0.07 * fract(seed * 9)), 0, 1) * wink * sky
  r += star * 0.9
  g += star * 0.78
  b += star * 0.5

  // The searchlights, soft cones that widen as they go up, behind the towers.
  let beam = 0
  for (let i = 0; i < 4; i++) {
    const lamp = set.at(vec2(i, 0))
    const lx = x - lamp.x
    const ly = y - lamp.y
    const along = lx * lamp.z + ly * lamp.w
    const side = abs(lx * lamp.w - ly * lamp.z)
    beam += clamp(1 - side / (0.006 + max(along, 0) * 0.075), 0, 1) * clamp(along * 6, 0, 1) * clamp(1.25 - along, 0, 1)
  }
  // The pointer: a beam from the middle spire to wherever it is, and a ring of gleam on a press.
  let flash = 0
  for (const finger of pointers) {
    const tx = finger.at.x / size.y - wide * 0.5
    const ty = finger.at.y / size.y - (BASE + 0.79)
    const reach = sqrt(tx * tx + ty * ty) + 0.0001
    const lx = x
    const ly = y - (BASE + 0.79)
    const along = (lx * tx + ly * ty) / reach
    const side = abs(lx * ty - ly * tx) / reach
    const live = clamp(1 - finger.gone * 2.5, 0, 1)
    beam += clamp(1 - side / (0.004 + max(along, 0) * 0.07), 0, 1) * clamp(along * 8, 0, 1) * clamp((reach + 0.25 - along) * 4, 0, 1) * 1.5 * live
    const dx = x - finger.at.x / size.y + wide * 0.5
    const dy = y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy)
    flash = max(flash, finger.down * clamp(1 - abs(far - finger.age * 0.9) / 0.06, 0, 1) * clamp(1.5 - finger.age, 0, 1))
  }
  r += beam * sky * 0.11
  g += beam * sky * 0.097
  b += beam * sky * 0.065

  // The gaps of the sunburst and the half sun, a dim gold wash.
  r += art.w * sky * 0.05
  g += art.w * sky * 0.036
  b += art.w * sky * 0.012

  // The towers and fans stand solid black in front of all that.
  const body = clamp(art.y * 2.5, 0, 1)
  r = mix(r, 0.02 + 0.016 * (1 - art.y), body)
  g = mix(g, 0.018 + 0.014 * (1 - art.y), body)
  b = mix(b, 0.02 + 0.012 * (1 - art.y), body)

  // Windows, each on a slow timetable of its own.
  const turnOn = hash(floor(now / 7 + art.z * 23) + 0.5, floor(art.z * 200) + 0.5) > 0.3 ? 1 : 0.2
  const pane = art.z > 0.1 ? turnOn * (0.4 + 0.6 * art.z) : 0
  r += pane * 0.8
  g += pane * 0.6
  b += pane * 0.28

  // The gold: dull where the light is not on it, bright where the sheen crosses or a searchlight
  // or the ring of a press falls on it.
  const sweep = x * 0.8 + y * 0.6 - (fract(now / 9) * 3.6 - 1.4)
  const sheen = clamp(1 - abs(sweep) / 0.2, 0, 1)
  const shine = clamp(sheen * sheen + flash + beam * 0.35, 0, 1)
  const ink = art.x * (1 + 0.25 * flash)
  r = mix(r, mix(0.66, 1.0, shine), clamp(ink, 0, 1))
  g = mix(g, mix(0.48, 0.9, shine), clamp(ink, 0, 1))
  b = mix(b, mix(0.2, 0.62, shine), clamp(ink, 0, 1))

  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const edge = clamp(1.06 - 0.55 * (ex * ex + ey * ey), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [print, set, poster] })

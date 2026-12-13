// Bauhaus Live. A wall of square tiles in the manner of a 1920s design-school poster: quarter
// discs, half discs, whole discs, rings, halves cut on the diagonal, and grids of dots, each in
// two flat colors out of five (cream, brick red, mustard, blue, and black) on charcoal. Now and
// then a tile turns a quarter, and every half minute a wave of turning runs corner to corner across
// the whole wall, each tile a moment after the one before it. Move the pointer across the wall
// and the tiles under it spin, then settle square again, and a press sends a ring of turning out
// from where it landed.
// One small buffer and a picture. "spin" is one texel a tile and lasts between frames: how far
// the pointer has turned that tile, in quarter turns. A tile keeps turning while it is pushed and
// then runs on to the next whole quarter, so it always comes to rest square. The picture works
// out which tile a pixel is in, turns the pixel by that tile's angle, and draws the tile's shape.
import {
  abs, buffer, clamp, cos, dt, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Cream, brick red, mustard, blue, black.
const INK = table([
  [0.9, 0.84, 0.72, 0],
  [0.76, 0.22, 0.15, 0],
  [0.88, 0.64, 0.16, 0],
  [0.12, 0.3, 0.56, 0],
  [0.035, 0.035, 0.045, 0],
])
// Tiles up the window. The wall is never more than COLS by ROWS tiles.
const ROWS = 6
const COLS = 48

const pace = () => 1 - 0.8 * still

const spin: Buffer = buffer({ size: [COLS, ROWS + 2], float: 32, filter: 'nearest' }, (p): vec4 => {
  const tile = size.y / ROWS
  const old = spin.at(p.cell).x
  let push = 0
  for (const finger of pointers) {
    const dx = p.cell.x + 0.5 - finger.at.x / tile
    const dy = p.cell.y + 0.5 - finger.at.y / tile
    const far = sqrt(dx * dx + dy * dy)
    const mx = finger.at.x - finger.was.x
    const my = finger.at.y - finger.was.y
    const moving = mx * mx + my * my > 0.2 ? 1 : 0
    const live = finger.gone < 0.2 ? 1 : 0
    const under = far < 0.95 ? moving * live : 0
    const ring = abs(far - finger.age * 9) < 0.7 && finger.age < 2.4 ? finger.down : 0
    push = max(push, max(under, ring))
  }
  // Pushed, it keeps turning. Let go, it runs on to the next whole quarter and stops there.
  const rest = -floor(-(old - 0.002))
  const next = push > 0.5 ? old + dt * 2.6 : min(rest, old + dt * 2.6)
  // Eight quarters is two whole turns, which looks the same as none.
  return vec4(next >= 8 ? next - 8 : next, 0, 0, 1)
})

const wall = picture((p): vec4 => {
  const tile = size.y / ROWS
  const gx = p.point.x / tile
  const gy = p.point.y / tile
  const cx = floor(gx)
  const cy = floor(gy)
  const u = gx - cx - 0.5
  const v = gy - cy - 0.5
  const a1 = hash(cx + 0.5, cy + 0.5)
  const a2 = hash(cx + 17.5, cy + 9.5)
  const a3 = hash(cx + 3.5, cy + 41.5)
  const a4 = hash(cx + 29.5, cy + 5.5)
  const now = time * pace()

  // How far round this tile is, in quarter turns: where it starts, the turns it takes on its own,
  // the wave that crosses the wall, and what the pointer has done to it.
  const every = 9 + 15 * a2
  const own = now / every + a3 * 9
  const ownStep = clamp((fract(own) - 1) * every / 0.9 + 1, 0, 1)
  const wave = now / 30 - (cx + (ROWS - cy)) * 0.025
  const waveStep = clamp((fract(wave) - 0.9667) / 0.0333, 0, 1)
  const quarter = floor(a3 * 4)
    + floor(own) + ownStep * ownStep * (3 - 2 * ownStep)
    + floor(wave) + waveStep * waveStep * (3 - 2 * waveStep)
    + spin.at(vec2(min(cx, COLS - 1), min(cy, ROWS + 1))).x
  const angle = quarter * 1.5708
  const co = cos(angle)
  const si = sin(angle)
  const a = u * co + v * si
  const b = v * co - u * si

  // The shape, as how far inside it this pixel is, in tiles.
  const kind = floor(a1 * 10)
  const d0 = sqrt((a + 0.5) * (a + 0.5) + (b + 0.5) * (b + 0.5))
  const d1 = sqrt(a * a + (b + 0.5) * (b + 0.5))
  const d2 = sqrt((a - 0.5) * (a - 0.5) + (b - 0.5) * (b - 0.5))
  const dc = sqrt(a * a + b * b)
  const bandAt = fract(d0 * 3)
  const dotX = fract(a * 3 + 0.5) - 0.5
  const dotY = fract(b * 3 + 0.5) - 0.5
  const inside =
    kind < 1.5 ? 1 - d0
    : kind < 2.5 ? 0.5 - d1
    : kind < 3.5 ? 0.37 - dc
    : kind < 4.5 ? max(0.5 - d0, 0.5 - d2)
    : kind < 5.5 ? -(a + b) * 0.707
    : kind < 6.5 ? min(1 - d0, (0.25 - abs(bandAt - 0.25)) / 3)
    : kind < 7.5 ? -b
    : kind < 8.5 ? 0.1 - sqrt(dotX * dotX + dotY * dotY) / 3
    : 0.5 - dc
  // The tile is a square that turns inside its own place on the wall.
  const square = clamp((0.5 - max(abs(a), abs(b))) * tile + 0.5, 0, 1)
  const on = clamp(inside * tile + 0.5, 0, 1) * square
  const eye = kind > 2.5 && kind < 3.5 ? clamp((0.12 - dc) * tile + 0.5, 0, 1) : 0

  const fgAt = floor(a2 * 5)
  const step = 1 + floor(a4 * 4)
  const bgAt = fgAt + step - 5 * floor((fgAt + step) / 5)
  const fg = INK.at(fgAt)
  const bg = INK.at(bgAt)
  // One tile in six is left plain charcoal, so the wall has room to breathe.
  const plain = a3 > 0.84 ? 1 : 0
  let r = mix(mix(bg.x, fg.x, on), bg.x, eye)
  let g = mix(mix(bg.y, fg.y, on), bg.y, eye)
  let bl = mix(mix(bg.z, fg.z, on), bg.z, eye)
  r = mix(r, 0.085, plain)
  g = mix(g, 0.085, plain)
  bl = mix(bl, 0.1, plain)

  // The joints between tiles, and the grain of printed paper.
  const joint = clamp((max(abs(u), abs(v)) - 0.5) * tile + 2.2, 0, 1)
  r = mix(r, 0.05, joint)
  g = mix(g, 0.05, joint)
  bl = mix(bl, 0.06, joint)
  const grain = (hash(p.point.x + 0.5, p.point.y + 0.5) - 0.5) * 0.035
  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.05 - 0.5 * (ax * ax + ay * ay), 0, 1)
  return vec4((r + grain) * edge, (g + grain) * edge, (bl + grain) * edge, 1)
})

export default shader({ fps: 30, passes: [spin, wall] })

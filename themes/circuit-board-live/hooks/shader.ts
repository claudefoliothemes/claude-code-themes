// Circuit Board Live. A printed circuit board seen from above, dark teal with the copper showing
// as fine lighter lines: long straight traces that turn on the diagonal, gold rings where one
// ends or branches, a few black chips with silver legs, and small lamps soldered on here and
// there. Pulses of light run along the traces, each row and column at its own speed, with a
// bright head and a fading tail, and the lamps blink. Bring the pointer near and the traces
// around it power up, and a press sends a ring of current out across the board.
// One picture, no buffers. The board is a grid of squares. Whether a trace crosses from one
// square to the next is decided by a number that both squares share, so the lines always meet,
// and runs of squares share one number so traces go a long way before they stop.
import {
  abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, time, vec4,
} from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Squares up the window, how wide a trace is (in squares), and how many squares apart pulses run.
const ROWS = 22
const WIDE = 0.085
const GAP = 38

const pace = () => 1 - 0.8 * still

const board = picture((p): vec4 => {
  const cell = size.y / ROWS
  const gx = p.point.x / cell
  const gy = p.point.y / cell
  const i = floor(gx)
  const j = floor(gy)
  const u = gx - i - 0.5
  const v = gy - j - 0.5
  const now = time * pace()

  // Which of the four edges of this square a trace crosses. Runs are six squares along a row
  // and five up a column, each row and column starting its runs at a place of its own.
  const offJ = floor(hash(j + 0.5, 91.5) * 6)
  const offI = floor(hash(i + 0.5, 47.5) * 5)
  let left = hash(floor((i - 1 + offJ) / 6) + 0.5, j + 0.5) > 0.6 ? 1 : 0
  let right = hash(floor((i + offJ) / 6) + 0.5, j + 0.5) > 0.6 ? 1 : 0
  let down = hash(i + 0.5, floor((j - 1 + offI) / 5) + 100.5) > 0.62 ? 1 : 0
  let up = hash(i + 0.5, floor((j + offI) / 5) + 100.5) > 0.62 ? 1 : 0

  // The chips: one to a patch of board, four squares by three, with nothing routed under them.
  const bi = floor(i / 12)
  const bj = floor(j / 8)
  const chipHere = hash(bi + 0.5, bj + 0.5) > 0.42 ? 1 : 0
  const x0 = bi * 12 + 2 + floor(hash(bi + 5.5, bj + 1.5) * 5)
  const y0 = bj * 8 + 2 + floor(hash(bi + 9.5, bj + 7.5) * 3)
  const onPatch = chipHere > 0.5 && gx > x0 && gx < x0 + 4 && gy > y0 && gy < y0 + 3 ? 1 : 0
  // How far outside the chip's black body this pixel is, in squares (negative is inside it).
  const outside = max(max(x0 + 0.24 - gx, gx - (x0 + 3.76)), max(y0 + 0.24 - gy, gy - (y0 + 2.76)))
  left *= 1 - onPatch
  right *= 1 - onPatch
  down *= 1 - onPatch
  up *= 1 - onPatch
  const count = left + right + down + up

  // How far this pixel is from the copper. Two edges that meet at a corner are joined on the
  // diagonal, the way a board is routed; otherwise each edge runs in to the middle.
  const middle = sqrt(u * u + v * v)
  let far = 9
  far = min(far, left > 0.5 ? (u < 0 ? abs(v) : middle) : 9)
  far = min(far, right > 0.5 ? (u > 0 ? abs(v) : middle) : 9)
  far = min(far, down > 0.5 ? (v < 0 ? abs(u) : middle) : 9)
  far = min(far, up > 0.5 ? (v > 0 ? abs(u) : middle) : 9)
  const corner = count > 1.5 && count < 2.5 && left + right > 0.5 && left + right < 1.5 ? 1 : 0
  const a = u * (left > 0.5 ? -1 : 1)
  const b = v * (down > 0.5 ? -1 : 1)
  const along = clamp(b - a + 0.5, 0, 1)
  const cx = a - (0.5 - 0.5 * along)
  const cy = b - 0.5 * along
  far = mix(far, sqrt(cx * cx + cy * cy), corner)
  const trace = clamp((WIDE - far) * cell + 0.5, 0, 1)

  // A gold ring where a trace ends or branches (two that only cross are on different layers and
  // get none), and on some ends a small lamp instead.
  const stop = (count > 0.5 && count < 1.5) || (count > 2.5 && count < 3.5) ? 1 : 0
  const lampSeed = hash(i + 0.5, j + 77.5)
  const lamp = count > 0.5 && count < 1.5 && lampSeed > 0.74 ? 1 : 0
  const ring = stop * (1 - lamp) * clamp((0.21 - middle) * cell + 0.5, 0, 1)
  const hole = clamp((0.09 - middle) * cell + 0.5, 0, 1)
  const lampBody = lamp * clamp((0.17 - max(abs(u), abs(v))) * cell + 0.5, 0, 1)
  const lampOn = fract(now * (0.25 + lampSeed * 0.5) + lampSeed * 7) < 0.55 ? 1 : 0.12
  const lampGlow = lamp * lampOn * clamp(1 - middle / 0.75, 0, 1)

  // The pulses. Each row and column carries its own, going one way at its own speed; what is
  // drawn is how long ago the head passed this pixel.
  const rowWay = hash(j + 0.5, 13.5) > 0.5 ? 1 : -1
  const colWay = hash(i + 0.5, 19.5) > 0.5 ? 1 : -1
  const rowAgo = fract((now * (2.4 + 3.2 * hash(j + 0.5, 29.5)) - gx * rowWay) / GAP + hash(j + 0.5, 61.5))
  const colAgo = fract((now * (2.4 + 3.2 * hash(i + 0.5, 33.5)) - gy * colWay) / GAP + hash(i + 0.5, 67.5))
  const rowTail = clamp(1 - rowAgo * GAP / 5, 0, 1)
  const colTail = clamp(1 - colAgo * GAP / 5, 0, 1)
  const onRow = left + right > 0.5 ? clamp(1 - abs(v) / 0.5, 0, 1) : 0
  const onCol = down + up > 0.5 ? clamp(1 - abs(u) / 0.5, 0, 1) : 0
  const pulse = max(rowTail * rowTail * (onRow > 0.8 ? 1 : onRow * corner), colTail * colTail * (onCol > 0.8 ? 1 : onCol * corner))
  const halo = max(rowTail * rowTail * rowTail * onRow * onRow, colTail * colTail * colTail * onCol * onCol) * (1 - onPatch)

  // What a pointer does: the copper near it powers up, and a press sends a ring across the board.
  let power = 0
  for (const finger of pointers) {
    const dx = (p.point.x - finger.at.x) / size.y
    const dy = (p.point.y - finger.at.y) / size.y
    const reach = sqrt(dx * dx + dy * dy)
    const live = clamp(1 - finger.gone * 2.5, 0, 1)
    const near = clamp(1 - reach / 0.26, 0, 1)
    power = max(power, near * near * live * 0.8)
    power = max(power, finger.down * clamp(1 - abs(reach - finger.age * 0.9) / 0.05, 0, 1) * clamp(1.5 - finger.age, 0, 1))
  }

  // The board: dark teal, a shade lighter in the middle, with the fine tooth of solder mask.
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const tooth = (hash(p.point.x + 0.5, p.point.y + 0.5) - 0.5) * 0.008
  let r = 0.008 + tooth
  let g = 0.03 + 0.012 * clamp(1 - (ex * ex + ey * ey) * 3, 0, 1) + tooth
  let bl = 0.036 + 0.012 * clamp(1 - (ex * ex + ey * ey) * 3, 0, 1) + tooth
  // Copper under the mask, brighter where a pulse or the pointer is on it.
  const hot = clamp(pulse + power, 0, 1)
  r = mix(r, mix(0.035, 0.55, hot), trace)
  g = mix(g, mix(0.27, 1.0, hot), trace)
  bl = mix(bl, mix(0.29, 0.95, hot), trace)
  r += halo * 0.03
  g += halo * 0.16
  bl += halo * 0.15
  // Rings and lamps.
  r = mix(r, 0.82 + 0.18 * power, ring)
  g = mix(g, 0.62 + 0.2 * power, ring)
  bl = mix(bl, 0.22, ring)
  r = mix(r, 0.006, ring * hole)
  g = mix(g, 0.02, ring * hole)
  bl = mix(bl, 0.024, ring * hole)
  const red = lampSeed > 0.92 ? 1 : 0
  const amber = lampSeed > 0.84 && lampSeed < 0.92 ? 1 : 0
  const lr = red + amber
  const lg = 1 - red * 0.8 - amber * 0.35
  const lb = 0.25 - 0.15 * (red + amber)
  r += lampGlow * lampGlow * lr * 0.3
  g += lampGlow * lampGlow * lg * 0.3
  bl += lampGlow * lampGlow * lb * 0.3
  r = mix(r, lr * lampOn + 0.05, lampBody)
  g = mix(g, lg * lampOn + 0.05, lampBody)
  bl = mix(bl, lb * lampOn + 0.05, lampBody)

  // A chip: silver legs in line with the squares round it, a black body with a pale edge, and
  // a dot at one corner.
  const legX = abs(u) < 0.15 && gx > x0 && gx < x0 + 4 ? 1 : 0
  const legY = abs(v) < 0.15 && gy > y0 && gy < y0 + 3 ? 1 : 0
  const leg = onPatch * (outside > 0 ? 1 : 0) * max(legX * (gy < y0 + 0.24 || gy > y0 + 2.76 ? 1 : 0), legY * (gx < x0 + 0.24 || gx > x0 + 3.76 ? 1 : 0))
  r = mix(r, 0.5 + 0.4 * power, leg)
  g = mix(g, 0.55 + 0.4 * power, leg)
  bl = mix(bl, 0.56 + 0.4 * power, leg)
  const body = onPatch * clamp(-outside * cell + 0.5, 0, 1)
  const rim = onPatch * clamp(1 - abs(outside + 0.05) * cell / 1.2, 0, 1)
  const mx = gx - (x0 + 0.62)
  const my = gy - (y0 + 2.38)
  const mark = onPatch * clamp((0.11 - sqrt(mx * mx + my * my)) * cell + 0.5, 0, 1)
  r = mix(r, 0.016 + 0.1 * rim + 0.2 * mark, body)
  g = mix(g, 0.02 + 0.14 * rim + 0.24 * mark, body)
  bl = mix(bl, 0.024 + 0.15 * rim + 0.25 * mark, body)

  const edge = clamp(1.06 - 0.6 * (ex * ex + ey * ey), 0, 1)
  return vec4(r * edge, g * edge, bl * edge, 1)
})

export default shader({ fps: 30, passes: [board] })

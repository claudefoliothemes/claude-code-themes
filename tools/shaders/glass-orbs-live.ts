// Glass Orbs Live. Seven balls of clear glass drifting in the dark over slow pools of colored
// light: violet, teal, coral, and blue that move and trade places. Each ball is a lens. It turns
// the light behind it upside down and bends it, splitting its edges a little into colors, and it
// carries a bright window of a highlight, a thin bright rim, and a faint glow where it gathers
// light beneath itself. The pointer is an eighth ball that goes where you take it, and the others
// ease out of its way; a press swells it for a moment.
// A small buffer and a picture. "set" is a row of texels worked out once a frame: where each
// ball is and how big, then where each pool of light is, so no pixel has to work that out. A
// pixel first finds the ball over it, if any, then reads the pools where a ray through that
// ball would land: the nearer the ball's edge, the further it is thrown, once each for red,
// green, and blue with a slightly different throw.
import {
  buffer, clamp, exp, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Each ball: where its slow loop is centered (0 to 1 across and up), its size in window heights,
// and a number that sets its own pace.
const BALLS = table([
  [0.2, 0.3, 0.15, 0.3],
  [0.72, 0.68, 0.19, 1.7],
  [0.5, 0.42, 0.1, 3.1],
  [0.85, 0.25, 0.12, 4.4],
  [0.3, 0.75, 0.13, 5.2],
  [0.6, 0.14, 0.075, 2.3],
  [0.1, 0.6, 0.085, 0.9],
])
const COUNT = 7
// Each pool of light: where it keeps to (0 to 1), how far it roams, and how tight it is.
const POOLS = table([
  [0.28, 0.62, 0.14, 7],
  [0.74, 0.36, 0.12, 6],
  [0.55, 0.82, 0.2, 9],
  [0.12, 0.16, 0.08, 8],
])

const pace = () => 1 - 0.8 * still

// Texels 0 to 6: a ball's middle (in window heights) and its size. Texel 7: the pointer's ball,
// with size 0 when there is no pointer. Texels 8 to 11: a pool's middle (0 to 1) and tightness.
const set: Buffer = buffer({ size: [12, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const wide = size.x / size.y
  const now = time * pace()
  let handX = 0
  let handY = 0
  let hand = 0
  for (const finger of pointers) {
    const live = clamp(1 - finger.gone * 3, 0, 1)
    handX = mix(handX, finger.at.x / size.y, live)
    handY = mix(handY, finger.at.y / size.y, live)
    hand = max(hand, live * (0.085 + 0.05 * finger.down * clamp(1 - finger.age * 2, 0, 1)))
  }
  const ball = BALLS.at(n)
  const cx0 = ball.x * wide + 0.11 * sin(now * (0.05 + 0.011 * n) + ball.w * 3)
  const cy0 = ball.y + 0.09 * sin(now * (0.043 + 0.009 * n) + ball.w * 5)
  // A ball eases out of the pointer's way.
  const ox = cx0 - handX
  const oy = cy0 - handY
  const apart = sqrt(ox * ox + oy * oy) + 0.001
  const shove = (hand > 0 ? 1 : 0) * clamp(1 - apart / (ball.z + 0.22), 0, 1) * 0.14
  const pool = POOLS.at(n - 8)
  const px = pool.x + pool.z * sin(now * (0.07 + 0.012 * (n - 8)) + n * 1.9)
  const py = pool.y + 0.6 * pool.z * sin(now * (0.1 + 0.013 * (n - 8)) + n * 3.1)
  const kind = n < 6.5 ? 0 : n < 7.5 ? 1 : 2
  return vec4(
    kind < 0.5 ? cx0 + (ox / apart) * shove : kind < 1.5 ? handX : px,
    kind < 0.5 ? cy0 + (oy / apart) * shove : kind < 1.5 ? handY : py,
    kind < 0.5 ? ball.z : kind < 1.5 ? hand : pool.w,
    0,
  )
})

// How bright one pool is at a spot: 1 at its middle, falling away smoothly, with no exponential.
const pool = (x: number, y: number, at: vec4) => {
  const dx = x - at.x
  const dy = y - at.y
  const k = 1 / (1 + (dx * dx + dy * dy) * at.z * 1.7)
  return k * k * k
}

const glass = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const u = x / wide

  // The four pools of light: violet, teal, coral, blue.
  const p0 = set.at(vec2(8, 0))
  const p1 = set.at(vec2(9, 0))
  const p2 = set.at(vec2(10, 0))
  const p3 = set.at(vec2(11, 0))
  const a = pool(u, y, p0)
  const b0 = pool(u, y, p1)
  const c = pool(u, y, p2)
  const d = pool(u, y, p3)
  let r = 0.012 + 0.62 * (0.55 * a + 0.04 * b0 + 0.95 * c + 0.1 * d)
  let g = 0.012 + 0.62 * (0.2 * a + 0.72 * b0 + 0.42 * c + 0.3 * d)
  let b = 0.012 + 0.62 * (0.95 * a + 0.66 * b0 + 0.34 * c + 0.9 * d)

  // The ball over this pixel: the last one in the row that covers it, the pointer's on top.
  let bx = 0
  let by = 0
  let big = 0
  let glow = 0
  for (let i = 0; i < COUNT + 1; i++) {
    const ball = set.at(vec2(i, 0))
    const dx = x - ball.x
    const dy = y - ball.y
    const rr = ball.z * ball.z
    const over = dx * dx + dy * dy < rr ? 1 : 0
    bx = mix(bx, ball.x, over)
    by = mix(by, ball.y, over)
    big = mix(big, ball.z, over)
    // The light a ball gathers falls in a soft patch just under it.
    const gx = dx + ball.z * 0.25
    const gy = dy + ball.z * 0.95
    const fall = clamp(1 - (gx * gx * 1.2 + gy * gy * 5) / max(rr, 0.0001), 0, 1)
    glow = max(glow, (1 - over) * fall * fall * 0.5)
  }
  r += glow * r * 2.2
  g += glow * g * 2.2
  b += glow * b * 2.2

  if (big > 0) {
    // Inside a ball. How far this pixel is from its middle, 0 to 1, and how steeply the glass
    // faces away there.
    const dx = (x - bx) / big
    const dy = (y - by) / big
    const out = min(dx * dx + dy * dy, 1)
    const dome = sqrt(1 - out)
    // A ball of glass shows what is behind it upside down, thrown further the nearer its edge,
    // and a little further for blue than for red.
    const throwR = big * (1.5 + 1.1 * out)
    const throwG = big * (1.58 + 1.2 * out)
    const throwB = big * (1.66 + 1.3 * out)
    const rx = (x - dx * throwR) / wide
    const ry = y - dy * throwR
    const gx = (x - dx * throwG) / wide
    const gy = y - dy * throwG
    const qx = (x - dx * throwB) / wide
    const qy = y - dy * throwB
    const lr = 0.012 + 0.62 * (0.55 * pool(rx, ry, p0) + 0.04 * pool(rx, ry, p1) + 0.95 * pool(rx, ry, p2) + 0.1 * pool(rx, ry, p3))
    const lg = 0.012 + 0.62 * (0.2 * pool(gx, gy, p0) + 0.72 * pool(gx, gy, p1) + 0.42 * pool(gx, gy, p2) + 0.3 * pool(gx, gy, p3))
    const lb = 0.012 + 0.62 * (0.95 * pool(qx, qy, p0) + 0.66 * pool(qx, qy, p1) + 0.34 * pool(qx, qy, p2) + 0.9 * pool(qx, qy, p3))
    // The rim catches light, the body is a shade darker than the air, and a window of light
    // sits high on the left with a small echo of it low on the right.
    const rim = out * out * out * out
    const wx = dx + 0.36
    const wy = dy - 0.4
    const win = exp(-(wx * wx * 14 + wy * wy * 26)) * 0.85
    const ex = dx - 0.42
    const ey = dy + 0.5
    const echo = exp(-(ex * ex * 30 + ey * ey * 30)) * 0.16
    const body = 0.78 + 0.22 * dome
    // The edge is smoothed over the last hair of the ball.
    const soft = clamp((1 - out) * big * size.y * 0.5, 0, 1)
    r = mix(r, lr * body * 1.25 + rim * (0.16 + lr * 0.5) + win + echo, soft)
    g = mix(g, lg * body * 1.25 + rim * (0.17 + lg * 0.5) + win + echo, soft)
    b = mix(b, lb * body * 1.25 + rim * (0.2 + lb * 0.5) + win * 1.02 + echo, soft)
  }

  // Film: bright glass rolls off instead of clipping, the corners fall away, and a grain too
  // fine to see keeps the smooth dark from banding.
  r = 1 - exp(-1.5 * r)
  g = 1 - exp(-1.5 * g)
  b = 1 - exp(-1.5 * b)
  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.06 - 0.6 * (ax * ax + ay * ay), 0, 1)
  const speck = (fract(sin(p.point.x * 12.9898 + p.point.y * 78.233) * 43758.5453) - 0.5) * 0.008
  return vec4(r * edge + speck, g * edge + speck, b * edge + speck, 1)
})

export default shader({ fps: 30, passes: [set, glass] })

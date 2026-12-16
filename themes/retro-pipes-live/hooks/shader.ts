// Retro Pipes Live. The kind of thing a computer did when you left it alone in the 1990s: pipes
// in glossy enamel colors growing through the dark a length at a time, turning at brass ball
// joints, passing in front of and behind each other until the space is full, then breaking up
// into squares and starting over. Four grow at once, and each starts again somewhere else in a
// new color after a while. The pointer is a lamp among them, and a press sends a flash of light
// back through the whole tangle.
// Two buffers and a picture. "heads" is a few texels a pipe and lasts between frames: where the
// pipe has got to on a grid, which way it is going, and where it was before. "tank" lasts too. It
// is the picture of every pipe so far with how deep each pixel is, so each frame only has to draw
// the newest length of each pipe, and only where that is nearer than what is there already.
import {
  abs, buffer, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const PIPES = 4
// Seconds to grow one length, lengths before a pipe starts over, and seconds before it all does.
const STEP = 0.15
const RUN = 52
const ROUND = 56
const FADE = 2.6
// How thick a pipe is and how big its joints are, in grid lengths, and how far off the eye stands.
const THICK = 0.27
const JOINT = 0.43
const EYE = 11
// The space they grow in, each way from the middle, and how deep it goes.
const HALF_X = 11
const HALF_Y = 6
const DEEP = 12

const ENAMEL = table([
  [0.12, 0.6, 0.62],
  [0.93, 0.38, 0.3],
  [0.95, 0.75, 0.32],
  [0.56, 0.44, 0.86],
  [0.42, 0.74, 0.46],
  [0.86, 0.85, 0.8],
  [0.28, 0.48, 0.88],
  [0.9, 0.47, 0.66],
])

const pace = () => 1 - 0.7 * still
// The six ways a pipe can go: 0 and 1 across, 2 and 3 up and down, 4 and 5 in and out.
const wayX = (w: number) => (w < 0.5 ? 1 : w < 1.5 ? -1 : 0)
const wayY = (w: number) => (w > 1.5 && w < 2.5 ? 1 : w > 2.5 && w < 3.5 ? -1 : 0)
const wayZ = (w: number) => (w > 3.5 && w < 4.5 ? 1 : w > 4.5 ? -1 : 0)
const roomy = (x: number, y: number, z: number) => (abs(x) <= HALF_X && abs(y) <= HALF_Y && z >= 0 && z <= DEEP ? 1 : 0)

// A column a pipe. Row 0: where it is, and which way it goes next. Row 1: where it was before
// that, and the count of lengths so far. Row 2: the middle of its newest part on the screen, and
// how far round that the part can reach.
const heads: Buffer = buffer({ size: [PIPES, 3], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const at = heads.at(vec2(n, 0))
  const was = heads.at(vec2(n, 1))
  const clock = time * pace() + n * 0.6
  const count = floor(clock / STEP) + n * 13
  const fresh = floor(count / RUN) > floor(was.w / RUN) || was.w > count ? 1 : 0
  const go = count > was.w || fresh > 0.5 ? 1 : 0

  // A new start: somewhere in the space.
  const run = floor(count / RUN) + n * 37
  const sx = floor((hash(run + 0.5, 3.5) * 2 - 1) * HALF_X * 0.9 + 0.5)
  const sy = floor((hash(run + 0.5, 7.5) * 2 - 1) * HALF_Y * 0.9 + 0.5)
  const sz = floor(hash(run + 0.5, 11.5) * DEEP)
  const x = fresh > 0.5 ? sx : go > 0.5 ? at.x + wayX(at.w) : at.x
  const y = fresh > 0.5 ? sy : go > 0.5 ? at.y + wayY(at.w) : at.y
  const z = fresh > 0.5 ? sz : go > 0.5 ? at.z + wayZ(at.w) : at.z

  // Which way next: mostly straight on, sometimes a turn, never back and never out of the space.
  const back = at.w - 2 * floor(at.w / 2) < 0.5 ? at.w + 1 : at.w - 1
  const pick = floor(hash(count + 0.5, n * 17 + 0.5) * 6)
  let way = -1
  for (let k = 0; k < 7; k++) {
    const turn = (pick + k) % 6
    const c = k < 0.5 && hash(count + 0.5, n * 17 + 5.5) < 0.66 && fresh < 0.5 ? at.w : turn
    const fits = roomy(x + wayX(c), y + wayY(c), z + wayZ(c)) * (abs(c - back) > 0.5 || fresh > 0.5 ? 1 : 0)
    way = way < -0.5 && fits > 0.5 ? c : way
  }
  const next = go > 0.5 ? max(way, 0) : at.w
  const px = fresh > 0.5 ? x : go > 0.5 ? at.x : was.x
  const py = fresh > 0.5 ? y : go > 0.5 ? at.y : was.y
  const pz = fresh > 0.5 ? z : go > 0.5 ? at.z : was.z

  // Its newest part runs from where it was, through where it is, to where it will be.
  const ex = x + wayX(next)
  const ey = y + wayY(next)
  const ez = z + wayZ(next)
  const near = EYE + min(z, min(pz, ez)) - JOINT
  const mx = x / (EYE + z)
  const my = y / (EYE + z)
  const r1 = max(abs(px / (EYE + pz) - mx), abs(py / (EYE + pz) - my))
  const r2 = max(abs(ex / (EYE + ez) - mx), abs(ey / (EYE + ez) - my))
  if (p.cell.y < 0.5) return vec4(x, y, z, next)
  if (p.cell.y < 1.5) return vec4(px, py, pz, max(count, 0))
  return vec4(mx, my, max(r1, r2) + JOINT * 1.3 / near, run)
})

// Color, and how deep. The depth is kept below zero in every other round, so that a pixel left
// over from the round before is known for what it is and cleared.
const tank: Buffer = buffer({ scale: 1, float: 16, filter: 'linear' }, (p): vec4 => {
  const old = tank.at(p.cell)
  const clock = time * pace()
  const odd = floor(clock / ROUND) % 2
  const sign = odd > 0.5 ? -1 : 1
  const kept = old.w * sign > 0.01 ? 1 : 0
  let r = old.x * kept
  let g = old.y * kept
  let b = old.z * kept
  let deep = kept > 0.5 ? abs(old.w) : 60
  const held = fract(clock / ROUND) * ROUND > ROUND - FADE ? 0 : 1

  // The ray through this pixel, from an eye at (0, 0, -EYE) looking in.
  const dx = (p.point.x - size.x * 0.5) / size.y
  const dy = (p.point.y - size.y * 0.5) / size.y
  const long = sqrt(dx * dx + dy * dy + 1)
  for (let n = 0; n < PIPES; n++) {
    const box = heads.at(vec2(n, 2))
    if (held > 0.5 && abs(dx - box.x) < box.z && abs(dy - box.y) < box.z) {
      const at = heads.at(vec2(n, 0))
      const was = heads.at(vec2(n, 1))
      const coat = ENAMEL.at(floor(hash(box.w + 0.5, 23.5) * 8))
      const grown = clamp(fract((clock + n * 0.6) / STEP) + 0.12, 0, 1)
      const turned = abs(was.x + wayX(at.w) - at.x) + abs(was.y + wayY(at.w) - at.y) + abs(was.z + wayZ(at.w) - at.z) > 0.5 ? 1 : 0

      // Two lengths of pipe: the last whole one, and the one growing now.
      for (let k = 0; k < 2; k++) {
        const fx = k < 0.5 ? was.x : at.x
        const fy = k < 0.5 ? was.y : at.y
        const fz = k < 0.5 ? was.z : at.z
        const tx = k < 0.5 ? at.x : at.x + wayX(at.w) * grown
        const ty = k < 0.5 ? at.y : at.y + wayY(at.w) * grown
        const tz = k < 0.5 ? at.z : at.z + wayZ(at.w) * grown
        const ax = abs(tx - fx)
        const ay = abs(ty - fy)
        const az = abs(tz - fz)
        // "s" runs along the pipe, "u" and "v" across it, whichever way it lies.
        const lies = ax > 0.01 ? 0 : ay > 0.01 ? 1 : 2
        if (ax + ay + az > 0.01) {
          const ou = lies < 0.5 ? -fy : -fx
          const ov = lies < 1.5 ? -EYE - fz : -fy
          const os = lies < 0.5 ? -fx : lies < 1.5 ? -fy : -EYE - fz
          const du = lies < 0.5 ? dy : dx
          const dv = lies < 1.5 ? 1 : dy
          const ds = lies < 0.5 ? dx : lies < 1.5 ? dy : 1
          const a = du * du + dv * dv
          const h = ou * du + ov * dv
          const c = ou * ou + ov * ov - THICK * THICK
          const root = h * h - a * c
          if (root > 0) {
            const t = (-h - sqrt(root)) / a
            const s = (os + t * ds) * (lies < 0.5 ? tx - fx : lies < 1.5 ? ty - fy : tz - fz)
            const whole = (ax + ay + az) * (ax + ay + az)
            if (s > 0 && s < whole && t > 0.5 && t < deep) {
              const nu = (ou + t * du) / THICK
              const nv = (ov + t * dv) / THICK
              const nx = lies < 0.5 ? 0 : nu
              const ny = lies < 0.5 ? nu : lies < 1.5 ? 0 : nv
              const nz = lies < 1.5 ? nv : 0
              const lit = max(-0.46 * nx + 0.66 * ny - 0.59 * nz, 0)
              const gleam = max(-0.26 * nx + 0.37 * ny - 0.89 * nz, 0)
              const g2 = gleam * gleam * gleam * gleam
              const g8 = g2 * g2 * g2 * g2
              const haze = clamp(1.34 - t / 27, 0.22, 1)
              const body = 0.24 + 0.8 * lit
              r = (coat.x * body + g8 * 0.75) * haze
              g = (coat.y * body + g8 * 0.75) * haze
              b = (coat.z * body + g8 * 0.75) * haze
              deep = t
            }
          }
        }
      }
      // A ball where it turned or began, and a round end on the part still growing.
      for (let k = 0; k < 2; k++) {
        const big = k < 0.5 ? (turned > 0.5 ? JOINT : 0) : THICK
        const bx = at.x + (k > 0.5 ? wayX(at.w) * grown : 0)
        const by = at.y + (k > 0.5 ? wayY(at.w) * grown : 0)
        const bz = at.z + (k > 0.5 ? wayZ(at.w) * grown : 0) + EYE
        const h = (bx * dx + by * dy + bz) / long
        const root = h * h - (bx * bx + by * by + bz * bz) + big * big
        if (big > 0 && root > 0) {
          const t = (h - sqrt(root)) / long
          if (t > 0.5 && t < deep) {
            const nx = (t * dx - bx) / big
            const ny = (t * dy - by) / big
            const nz = (t - bz) / big
            const lit = max(-0.46 * nx + 0.66 * ny - 0.59 * nz, 0)
            const gleam = max(-0.26 * nx + 0.37 * ny - 0.89 * nz, 0)
            const g2 = gleam * gleam * gleam * gleam
            const g8 = g2 * g2 * g2 * g2
            const haze = clamp(1.34 - t / 27, 0.22, 1)
            const brass = k < 0.5 ? 1 : 0
            const body = 0.22 + 0.8 * lit
            r = (mix(coat.x, 0.86, brass) * body + g8 * 0.8) * haze
            g = (mix(coat.y, 0.64, brass) * body + g8 * 0.75) * haze
            b = (mix(coat.z, 0.27, brass) * body + g8 * 0.6) * haze
            deep = t
          }
        }
      }
    }
  }
  return vec4(r, g, b, deep < 59 ? deep * sign : 0)
})

const screen = picture((p): vec4 => {
  const clock = time * pace()
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  // Read at four places round the pixel, which takes the stairs off the pipes' edges.
  const hx = 0.4 / size.x
  const hy = 0.4 / size.y
  const mid = tank.sample(vec2(u, v))
  const c1 = tank.sample(vec2(u - hx, v - hy))
  const c2 = tank.sample(vec2(u + hx, v - hy))
  const c3 = tank.sample(vec2(u - hx, v + hy))
  const c4 = tank.sample(vec2(u + hx, v + hy))
  const deep = abs(mid.w)
  const any = deep > 0.01 ? 1 : 0

  // At the end of a round it goes square by square.
  const going = fract(clock / ROUND) * ROUND - (ROUND - FADE)
  const tile = hash(floor(p.point.x / 22) + 0.5, floor(p.point.y / 22) + 0.5)
  const stays = going > 0 && tile < going / FADE * 1.15 ? 0 : 1

  let lamp = 0
  for (const finger of pointers) {
    const dx = (p.point.x - finger.at.x) / size.y
    const dy = (p.point.y - finger.at.y) / size.y
    const far2 = dx * dx + dy * dy
    lamp += clamp(1 - finger.gone * 2.5, 0, 1) * 0.95 / (1 + far2 * 26)
    // The flash of a press goes back into the space: the nearest pipes light first.
    const front = finger.age * 24 + 6
    lamp += finger.down * any * clamp(1 - abs(deep - front) / 3, 0, 1) * 1.1
  }
  const light = 0.92 + 0.06 * sin(clock * 0.3 + u * 3) + lamp

  const ex = u - 0.5
  const ey = v - 0.5
  const glow = clamp(1 - (ex * ex + ey * ey) * 2.4, 0, 1)
  const br = 0.012 + 0.014 * glow + lamp * 0.012
  const bg = 0.014 + 0.016 * glow + lamp * 0.012
  const bb = 0.03 + 0.034 * glow + lamp * 0.02
  const r = (c1.x + c2.x + c3.x + c4.x) * 0.25 * light * stays
  const g = (c1.y + c2.y + c3.y + c4.y) * 0.25 * light * stays
  const b = (c1.z + c2.z + c3.z + c4.z) * 0.25 * light * stays
  const clear = 1 - any * stays
  const edge = clamp(1.06 - 0.6 * (ex * ex + ey * ey), 0, 1)
  return vec4((r + br * clear) * edge, (g + bg * clear) * edge, (b + bb * clear) * edge, 1)
})

export default shader({ fps: 30, passes: [heads, tank, screen] })

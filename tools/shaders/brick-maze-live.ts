// Brick Maze Live. A walk with no end through a brick maze at night, seen through your own eyes
// and drawn in the big square pixels of a 1990s computer: teal brick with rose-colored bands, a
// checkered floor, lanterns on some of the walls, a framed picture here and there, and no roof,
// so the stars and a moon hang overhead and turn as you turn. It goes at a stroll, keeping to
// the left-hand wall as one is supposed to in a maze. The pointer is a torch, and a press makes
// every lantern flare.
// Two buffers and a picture. "walker" lasts between frames: which square of the maze you stand
// in, which way you face, and where you were a step ago. "view" is what you see, worked out at a
// third of the window's sharpness with a ray for each pixel, stepped from one line of the maze's
// grid to the next until it meets a wall. The picture blows that up with hard edges.
// The maze is never stored. At every crossing of the grid one wall runs either east or north, and
// a number made from the crossing's place says which, so it goes on for ever and never closes.
import {
  abs, buffer, clamp, cos, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Seconds a step takes, how wide the eye sees, and how far (in squares) before all is dark.
const PACE = 2.5
const LENS = 0.72
const REACH = 13
const pace = () => 1 - 0.75 * still
const ease = (t: number) => t * t * (3 - 2 * t)

// 1 where the wall at a crossing runs east, 0 where it runs north. The walk sets out from a spot
// picked for a long view with lanterns along it.
const eastward = (i: number, j: number) => (hash(i + 67.5, j + 25.5) < 0.5 ? 1 : 0)
// The four ways to face: 0 east, 1 north, 2 west, 3 south. `open` is 1 if you can go that way.
const goX = (w: number) => (w < 0.5 ? 1 : w > 1.5 && w < 2.5 ? -1 : 0)
const goY = (w: number) => (w > 0.5 && w < 1.5 ? 1 : w > 2.5 ? -1 : 0)
const open = (x: number, y: number, w: number) =>
  w < 0.5 ? eastward(x + 1, y) : w < 1.5 ? 1 - eastward(x, y + 1) : w < 2.5 ? eastward(x, y) : 1 - eastward(x, y)

// Texel 0: the square you are walking to, the way you face (counted up and down without wrapping,
// so a turn is always the short way round), and the step count. Texel 1: the same a step ago.
const walker: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const here = walker.at(vec2(0, 0))
  const last = walker.at(vec2(1, 0))
  const count = floor(time * pace() / PACE) + 1
  const go = abs(count - here.w) > 0.5 ? 1 : 0
  const face = here.z - 4 * floor(here.z / 4)
  // Left if it is open, else straight on, else right, else back the way you came.
  const left = open(here.x, here.y, (face + 1) % 4)
  const ahead = open(here.x, here.y, face)
  const right = open(here.x, here.y, (face + 3) % 4)
  const turn = left > 0.5 ? 1 : ahead > 0.5 ? 0 : right > 0.5 ? -1 : 2
  const next = here.z + turn
  const way = next - 4 * floor(next / 4)
  if (p.cell.x < 0.5) return go > 0.5 ? vec4(here.x + goX(way), here.y + goY(way), next, count) : here
  return go > 0.5 ? here : last
})

// What you see. On a wall, `u` runs along it and `v` up it.
const view: Buffer = buffer({ scale: 0.34, filter: 'nearest' }, (p): vec4 => {
  const sx = (p.point.x - size.x * 0.5) / size.y
  const sy = (p.point.y - size.y * 0.47) / size.y
  const now = time * pace()
  const here = walker.at(vec2(0, 0))
  const last = walker.at(vec2(1, 0))
  // The first part of a step is the turn, the rest is the walk.
  const t = fract(now / PACE)
  const turning = abs(here.z - last.z) > 0.5 ? 1 : 0
  const part = 0.42 * turning
  const spin = ease(clamp(t / 0.42, 0, 1))
  const walk = turning > 0.5 ? ease(clamp((t - part) / (1 - part), 0, 1)) : t
  const ang = (last.z + (here.z - last.z) * (turning > 0.5 ? spin : 1)) * 1.5708
  const ca = cos(ang)
  const sa = sin(ang)
  const ex = last.x + (here.x - last.x) * walk + 0.5
  const ey = last.y + (here.y - last.y) * walk + 0.5
  const bob = 0.5 + 0.012 * sin(now * 5) * (1 - turning * (1 - clamp((t - part) * 4, 0, 1)))

  // The ray, stepped to each grid line it crosses in turn.
  const rx = ca * LENS + sa * sx
  const ry = sa * LENS - ca * sx
  const dx = abs(rx) < 0.0001 ? 0.0001 : rx
  const dy = abs(ry) < 0.0001 ? 0.0001 : ry
  const stepX = dx > 0 ? 1 : -1
  const stepY = dy > 0 ? 1 : -1
  let cx = floor(ex)
  let cy = floor(ey)
  let tx = ((dx > 0 ? cx + 1 : cx) - ex) / dx
  let ty = ((dy > 0 ? cy + 1 : cy) - ey) / dy
  let far = 60
  let side = 0
  for (let k = 0; k < 20; k++) {
    if (far > 59) {
      if (tx < ty) {
        const line = dx > 0 ? cx + 1 : cx
        if (eastward(line, cy) < 0.5) {
          far = tx
          side = 0
        }
        cx += stepX
        tx += stepX / dx
      } else {
        const line = dy > 0 ? cy + 1 : cy
        if (eastward(cx, line) > 0.5) {
          far = ty
          side = 1
        }
        cy += stepY
        ty += stepY / dy
      }
    }
  }
  // `far` is in lengths of the ray, and the ray goes LENS forward for each one.
  const high = bob + sy * far

  // Above the walls: the sky, its stars fixed to the way you look.
  const bend = (ang + sx / LENS * -0.9) * 3.2
  const starX = floor(bend * 14)
  const starY = floor(sy * 46)
  const starry = hash(starX + 0.5, starY + 90.5)
  const twinkle = 0.6 + 0.4 * sin(now * (0.8 + starry * 3) + starry * 50)
  const star = starry > 0.972 ? twinkle : 0
  let r = 0.03 + 0.05 * clamp(0.5 - sy, 0, 1) + star * 0.8
  let g = 0.025 + 0.02 * clamp(0.5 - sy, 0, 1) + star * 0.75
  let b = 0.085 + 0.1 * clamp(0.5 - sy, 0, 1) + star * 0.7
  const moonTurn = ang + sx / LENS * -0.9 - 1.9
  const mx = (moonTurn - 6.2832 * floor(moonTurn / 6.2832 + 0.5)) * 0.8
  const my = sy - 0.335
  const moon = mx * mx + my * my
  const bite = (mx + 0.022) * (mx + 0.022) + (my - 0.012) * (my - 0.012)
  if (moon < 0.0023 && bite > 0.0016) {
    r = 0.93
    g = 0.89
    b = 0.72
  }
  r += 0.05 / (1 + moon * 160)
  g += 0.045 / (1 + moon * 160)
  b += 0.04 / (1 + moon * 160)

  let dist = 60
  let glow = 0
  if (high < 1 && high > 0 && far < 59) {
    // A wall. Its texture has 32 pixels to a side, as they did.
    const hitX = ex + dx * far
    const hitY = ey + dy * far
    const along = side > 0.5 ? hitX : hitY
    const u = (floor(fract(along) * 32) + 0.5) / 32
    const v = (floor(high * 32) + 0.5) / 32
    const id = hash(floor(along) + (side > 0.5 ? 0.5 : 40.5), floor((side > 0.5 ? hitY : hitX) + 0.5) + 0.5)
    const row = floor(v * 8)
    const bx = u * 4 + fract(row * 0.5)
    const inBrick = fract(bx) > 0.12 && fract(v * 8) > 0.2 ? 1 : 0
    const shade = 0.8 + 0.4 * hash(floor(bx) + id * 90, row + 0.5)
    const band = row > 2.5 && row < 3.5 ? 1 : 0
    const cap = v > 0.955 ? 1 : 0
    r = inBrick > 0.5 ? mix(0.1, 0.72, band) * shade : 0.09
    g = inBrick > 0.5 ? mix(0.44, 0.27, band) * shade : 0.12
    b = inBrick > 0.5 ? mix(0.47, 0.42, band) * shade : 0.17
    r = mix(r, 0.62, cap)
    g = mix(g, 0.6, cap)
    b = mix(b, 0.62, cap)
    const ax = abs(u - 0.5)
    if (id > 0.72) {
      // A lantern on a bracket, and its light on the brick round it.
      const ly = v - 0.62
      const pulse = 0.88 + 0.12 * sin(now * 9 + id * 70) * sin(now * 4.3)
      glow = pulse * 1.5 / (1 + (ax * ax + ly * ly) * 24)
      const frame = ax < 0.09 && abs(ly) < 0.12 ? 1 : 0
      const pane = ax < 0.06 && abs(ly) < 0.085 ? 1 : 0
      const roof = ly > 0.1 && ly < 0.17 && ax < 0.12 - (ly - 0.1) * 1.3 ? 1 : 0
      if (frame + roof > 0.5) {
        r = pane > 0.5 ? 1.5 : 0.07
        g = pane > 0.5 ? 1.05 : 0.06
        b = pane > 0.5 ? 0.42 : 0.08
        glow = pane > 0.5 ? 1.1 : 0.4
      }
    } else if (id < 0.16) {
      // A picture in a gold frame: a circle, a triangle, and a bar, in one of a few arrangements.
      const py = v - 0.56
      if (ax < 0.27 && abs(py) < 0.22) {
        const gold = ax > 0.235 || abs(py) > 0.185 ? 1 : 0
        const kind = floor(id * 18.7)
        const qx = u - 0.5 + (kind < 1 ? 0.07 : -0.06)
        const qy = py - 0.04
        const disc = qx * qx + qy * qy < 0.011 ? 1 : 0
        const peak = py < 0.02 && py > -0.15 && abs(u - 0.5 - (kind > 1 ? 0.08 : -0.07)) < (0.02 - py) * 0.7 ? 1 : 0
        r = mix(mix(mix(0.88, 0.95, disc), 0.16, peak), 0.78, gold)
        g = mix(mix(mix(0.82, 0.42, disc), 0.46, peak), 0.58, gold)
        b = mix(mix(mix(0.7, 0.3, disc), 0.55, peak), 0.2, gold)
      }
    }
    // Walls that face one way are a little darker than walls that face the other.
    const face = side > 0.5 ? 1 : 0.76
    r *= face
    g *= face
    b *= face
    dist = far * LENS
  } else if (sy < 0) {
    // The floor, in checks of four to a square.
    const run = bob / max(-sy, 0.001)
    const fx = ex + dx * run
    const fy = ey + dy * run
    const check = (floor(fx * 2) + floor(fy * 2)) % 2
    const worn = 0.85 + 0.3 * hash(floor(fx * 16) + 0.5, floor(fy * 16) + 0.5)
    const pale = abs(check) > 0.5 ? 1 : 0
    r = mix(0.13, 0.5, pale) * worn
    g = mix(0.08, 0.44, pale) * worn
    b = mix(0.2, 0.5, pale) * worn
    dist = run * LENS
  }

  // Moonlight, the lanterns, the torch, and the dark further off.
  let torch = 0
  let flare = 0
  for (const finger of pointers) {
    const qx = (p.point.x - finger.at.x) / size.y
    const qy = (p.point.y - finger.at.y) / size.y
    torch = max(torch, clamp(1 - finger.gone * 2.5, 0, 1) / (1 + (qx * qx + qy * qy) * 30))
    flare = max(flare, finger.down * clamp(1.3 - finger.age, 0, 1))
  }
  if (dist < 59) {
    const fade = clamp(1 - dist / REACH, 0, 1)
    const light = 0.4 + 0.5 / (1 + dist * 0.4) + torch * 0.75 / (1 + dist * 0.14) + glow * (0.8 + flare)
    r = mix(0.04, r * (light + glow * 0.35), fade * fade)
    g = mix(0.032, g * light, fade * fade)
    b = mix(0.1, b * (light - glow * 0.2), fade * fade)
  }
  return vec4(r, g, b, 1)
})

const screen = picture((p): vec4 => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const seen = view.sample(vec2(u, v))
  const ex = u - 0.5
  const ey = v - 0.5
  const edge = clamp(1.06 - 0.9 * (ex * ex + ey * ey), 0, 1)
  return vec4(seen.x * edge, seen.y * edge, seen.z * edge, 1)
})

export default shader({ fps: 30, passes: [walker, view, screen] })

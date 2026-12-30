// Aqua Splash Live. A light theme: a sunlit swimming pool seen from straight above, in the clear
// blue-green that was picked as the color of the year for 2027. Small square tiles lie on the
// pool floor, and the slow swell on the water bends them and lays a bright net of light across
// them that drifts and wavers. A dark lane line runs down the left side to its crossbar, pale
// stone coping edges the pool along the foot and up the right side and lays its shade on the
// water, a red and white swim ring drifts and turns beside the chat with its shadow on the floor
// under it, and three white blossoms float at the left. A pointer leaves a soft wake that is gone
// in a second. A press is a splash: one ring runs out, the tiles and the light bend as it
// passes, and a few drops fly. Now and then a drop falls by itself. Behind the chat the picture
// fades toward pale, so dark text reads on it.
// Nothing is painted ahead of time: the tiles, the swell, and the light are worked out for each
// pixel, so the picture is as sharp as the window. "wake" remembers where a pointer went, and
// "rings" works out the splashes on a coarser grid; the picture reads both at its own spot.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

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

// Placed from the middle of the chat (0.58 of the width) across, in window heights, y up.
const MIDDLE = 0.58
// What the picture fades toward behind the chat: near-white with a breath of aqua.
const PALE_R = 0.955
const PALE_G = 0.982
const PALE_B = 0.98
// One floor tile, in window heights.
const TILE = 0.0245
// The stone coping: how far it reaches in from the foot and from the right edge, and how far its
// shade lies on the water. The sun stands low at the lower right, so shade falls up and left.
const FOOT = 0.066
const SIDE = 0.06
const SHADE = 0.05
// The swim ring: its outer and inner edge, and how far its shadow lies from it on the floor.
const RING_OUT = 0.078
const RING_IN = 0.041
const RING_DROP = 0.05
// The net of light: the size of one mesh, in window heights, and how far the swell pulls it about.
const MESH = 0.088
const PULL = 5
// The lane line: where it runs (of the width) and where its crossbar lies (of the height).
const LANE_AT = 0.25
const LANE_END = 0.215
// A drop falls by itself this often, in seconds, at one of three places in turn.
const DRIP = 8

// The wake a pointer leaves. x: how much of it lies here. y, z: which way it slopes, across and
// up, as it stood a frame ago. It fades within a second.
const wake: Buffer = buffer({ scale: 0.1, float: 16, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const was = wake.sample(p.uv)
  let w = first ? 0 : was.x * exp(-dt * 3.4)
  const qx = p.uv.x * wide
  const qy = p.uv.y
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.15, 0, 1) * (finger.gone > 0 ? 0 : 1)
    // The stretch the pointer moved along since the last frame, so a fast one leaves no gaps.
    // A pointer that has only just come has no last frame.
    const ax = (finger.age > 0 ? finger.was.x : finger.at.x) / size.y
    const ay = (finger.age > 0 ? finger.was.y : finger.at.y) / size.y
    const ex = finger.at.x / size.y - ax
    const ey = finger.at.y / size.y - ay
    const run = ex * ex + ey * ey
    const along = clamp(((qx - ax) * ex + (qy - ay) * ey) / (run + 0.000001), 0, 1)
    const dx = qx - ax - ex * along
    const dy = qy - ay - ey * along
    const speed = sqrt(run) / max(dt, 0.004)
    const strength = here * (0.28 + 0.72 * clamp(speed / 0.5, 0, 1))
    w = max(w, strength * exp(-(dx * dx + dy * dy) / 0.0011))
  }
  const stepX = 14 / size.x
  const stepY = 14 / size.y
  const slopeX = first ? 0 : wake.sample(vec2(p.uv.x + stepX, p.uv.y)).x - wake.sample(vec2(p.uv.x - stepX, p.uv.y)).x
  const slopeY = first ? 0 : wake.sample(vec2(p.uv.x, p.uv.y + stepY)).x - wake.sample(vec2(p.uv.x, p.uv.y - stepY)).x
  return vec4(w, slopeX, slopeY, 1)
})

// The splashes. x, y: how far each bends what lies under its ring. z: its bright crest and the
// foam where it landed. w: its drops in the air. One ring a press, gone within a second.
const rings = buffer({ scale: 0.3, float: 16, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  let bendX = 0
  let bendY = 0
  let white = 0
  let foam = 0
  let drops = 0
  const splash = (sx: number, sy: number, age: number, on: number) => {
    const ox = x - sx
    const oy = y - sy
    const far = sqrt(ox * ox + oy * oy)
    const live = on * exp(-age * 2.2) * (1 - smoothstep(0.7, 0.95, age))
    const off = (far - 0.02 - 0.4 * age) / 0.02
    const hump = exp(-off * off)
    const push = live * off * hump * 0.07
    bendX = bendX + (push * ox) / (far + 0.002)
    bendY = bendY + (push * oy) / (far + 0.002)
    // A bright crest with a darker trough behind it, and foam where the drop landed.
    const trough = exp(-(off + 1.5) * (off + 1.5))
    white = white + live * (1.15 * hump - 0.55 * trough)
    foam = max(foam, on * exp(-age * 8) * smoothstep(0.028 + 0.06 * age, 0.006, far))
    // The drops: thrown out to all sides, largest at the top of their flight, toward the eye.
    const flight = clamp(age / 0.55, 0, 1)
    const up = 4 * flight * (1 - flight)
    const seen = on * smoothstep(0, 0.1, flight) * (age < 0.55 ? 1 : 0)
    const big = 0.0045 + 0.006 * up
    for (const [cx, cy, reach] of [[0.92, 0.39, 0.085], [0.12, 0.99, 0.115], [-0.74, 0.67, 0.07], [-0.95, -0.31, 0.1], [-0.21, -0.98, 0.075], [0.69, -0.72, 0.12]] as const) {
      const px = ox - cx * reach * flight
      const py = oy - cy * reach * flight
      drops = max(drops, seen * smoothstep(big * big, big * big * 0.2, px * px + py * py))
    }
  }
  for (const finger of pointers) {
    splash((finger.at.x / size.x - MIDDLE) * wide, finger.at.y / size.y, finger.age, finger.down)
  }
  // The drop that falls by itself: left strip, right strip, left strip lower down, in turn.
  const beat = floor(time / DRIP)
  const turnOf = beat - 3 * floor(beat / 3)
  const dripU = turnOf < 0.5 ? 0.235 : turnOf < 1.5 ? 0.9 : 0.285
  const dripV = turnOf < 0.5 ? 0.74 : turnOf < 1.5 ? 0.8 : 0.36
  const dripAge = time - beat * DRIP
  splash((dripU - MIDDLE) * wide, dripV, dripAge, dripAge < 1 ? 1 : 0)
  return vec4(bendX, bendY, white + foam, drops)
})

const pool = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const y = v
  const right = (1 - MIDDLE) * wide

  // Where a splash or a wake lies, the water under it is pushed aside.
  const ring = rings.sample(vec2(u, v))
  const trail = wake.sample(vec2(u, v))
  const wx = x + ring.x - 0.02 * trail.y
  const wy = y + ring.y - 0.02 * trail.z

  // The swell: four slow trains of waves. Each tilts the water a little, which shifts the floor
  // seen through it.
  let gx = 0
  let gy = 0
  let longX = 0
  let longY = 0
  for (const [nx, ny, k, om, b, ph] of [
    [0.94, 0.342, 15.7, 0.55, 0.0045, 0],
    [-0.259, 0.966, 21, 0.66, 0.0045, 1.7],
    [0.819, -0.574, 28, 0.85, 0.004, 3.1],
    [-0.6, -0.8, 39, 1.1, 0.0028, 4.4],
  ] as const) {
    const sn = sin((nx * wx + ny * wy) * k - om * time + ph)
    gx = gx - b * nx * sn
    gy = gy - b * ny * sn
    // Only the two long trains pull the net of light about: the short ones would tangle it.
    if (k < 25) {
      longX = longX - b * nx * sn
      longY = longY - b * ny * sn
    }
  }

  // The net of light the swell throws on the floor: bright lines where the light of one mesh
  // meets the next, drifting slowly and pulled about by the swell. Each mesh has a point of its
  // own; a spot is on a line when its two nearest points are equally far.
  const sx = (wx + PULL * longX + time * 0.0055) / MESH
  const sy = (wy + PULL * longY - time * 0.004) / (MESH * 0.78)
  const mx = sx + 0.3 * sin(sy * 2.1 + time * 0.13)
  const my = sy + 0.3 * sin(sx * 1.8 - time * 0.11)
  const cornerX = floor(mx + 0.5)
  const cornerY = floor(my + 0.5)
  let near = 9
  let next = 9
  for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) {
    const cellX = cornerX + i
    const cellY = cornerY + j
    const own = hash(cellX + 7, cellY + 13)
    const ox = mx - cellX - 0.5 - 0.56 * (own - 0.5)
    const oy = my - cellY - 0.5 - 0.56 * (fract(own * 57.31) - 0.5)
    const d = ox * ox + oy * oy
    next = min(next, max(near, d))
    near = min(near, d)
  }
  const gap = sqrt(next) - sqrt(near)
  // Some stretches of the net are bright and thick, others thin out to nothing.
  const strong = clamp(0.55 + 0.5 * sin(mx * 2.1 + 1.6 * sin(my * 1.4 + time * 0.21)) + 0.25 * sin(my * 3.3 - mx * 1.1), 0.06, 1)
  const net = smoothstep(0.045 + 0.07 * strong, 0.01, gap) * strong
  const glow = smoothstep(0.5, 0, gap)

  // The floor as it is seen through the water.
  const fx = wx + gx
  const fy = wy + gy
  const tx = fx / TILE
  const ty = fy / TILE
  const col = floor(tx)
  const row = floor(ty)
  const inX = tx - col
  const inY = ty - row
  const edge = min(min(inX, 1 - inX), min(inY, 1 - inY))
  const grout = 1 - smoothstep(0.035, 0.085, edge)
  const tone = hash(col + 11, row + 5)
  // The lane line and its crossbar, two tiles wide, in deep blue-green tiles.
  const laneX = (LANE_AT - MIDDLE) * wide
  const tileX = (col + 0.5) * TILE
  const tileY = (row + 0.5) * TILE
  const isLane = (abs(tileX - laneX) < TILE && tileY > LANE_END ? 1 : 0) + (abs(tileY - LANE_END) < TILE && abs(tileX - laneX) < TILE * 4 ? 1 : 0) > 0.5 ? 1 : 0
  let r = mix(0.36 + 0.05 * tone, 0.05 + 0.03 * tone, isLane)
  let g = mix(0.745 + 0.035 * tone, 0.36 + 0.04 * tone, isLane)
  let b = mix(0.775 + 0.03 * tone, 0.5 + 0.04 * tone, isLane)
  r = mix(r, 0.63, grout * (1 - 0.5 * isLane))
  g = mix(g, 0.875, grout * (1 - 0.5 * isLane))
  b = mix(b, 0.88, grout * (1 - 0.5 * isLane))
  // Deeper water toward the upper left takes more of the color.
  const deep = clamp(0.3 + 0.55 * (fy - 0.3) - 0.2 * fx, 0, 1)
  r = mix(r, 0.2, 0.4 * deep)
  g = mix(g, 0.63, 0.4 * deep)
  b = mix(b, 0.72, 0.4 * deep)

  // Shade on the floor: the coping's, the swim ring's, and the blossoms'.
  const ringX = right - 0.175 + 0.014 * sin(time * 0.13)
  const ringY = 0.44 + 0.05 * sin(time * 0.09 + 1.3)
  const coping = max(1 - smoothstep(FOOT + SHADE - 0.012, FOOT + SHADE + 0.012, fy), smoothstep(right - SIDE - SHADE - 0.012, right - SIDE - SHADE + 0.012, fx))
  const sdx = fx - ringX + RING_DROP
  const sdy = fy - ringY - RING_DROP
  const ringMid = (RING_OUT + RING_IN) * 0.5
  const ringHalf = (RING_OUT - RING_IN) * 0.5
  const under = 1 - smoothstep(ringHalf - 0.008, ringHalf + 0.014, abs(sqrt(sdx * sdx + sdy * sdy) - ringMid))
  let petalShade = 0
  let petal = 0
  let petalR = 0
  let petalG = 0
  let petalB = 0
  if (u > 0.14 && u < 0.35 && v > 0.26 && v < 0.69) {
    for (const [bu, bv, big, drift] of [[0.212, 0.62, 0.03, 0], [0.292, 0.47, 0.025, 2.1], [0.197, 0.33, 0.027, 4.2]] as const) {
      const cx = (bu - MIDDLE) * wide + 0.012 * sin(time * 0.11 + drift)
      const cy = bv + 0.014 * sin(time * 0.083 + drift * 1.7)
      const qx = fx - cx + 0.02
      const qy = fy - cy - 0.02
      petalShade = max(petalShade, 1 - smoothstep(big * 0.55, big * 1.15, sqrt(qx * qx + qy * qy)))
      // Five white petals round a yellow heart, turning slowly.
      const ox = x - cx
      const oy = y - cy
      const far = sqrt(ox * ox + oy * oy)
      const round = atan(oy, ox) + time * 0.05 + drift
      const lobe = 0.5 + 0.5 * cos(round * 5)
      const reach = big * (0.5 + 0.5 * sqrt(lobe))
      const isIn = smoothstep(reach, reach - 0.0035, far)
      const heart = smoothstep(big * 0.5, big * 0.08, far)
      const fall = 0.9 + 0.1 * lobe - 0.1 * smoothstep(big * 0.3, big, far) * (1 - lobe)
      petal = max(petal, isIn)
      petalR = isIn > 0.01 ? mix(0.99, 1, heart) * fall : petalR
      petalG = isIn > 0.01 ? mix(0.985, 0.84, heart) * fall : petalG
      petalB = isIn > 0.01 ? mix(0.96, 0.3, heart) * fall : petalB
    }
  }
  const shade = max(coping, max(0.8 * under, 0.55 * petalShade))
  // Sun on the floor: the net of light, a soft glow round it, and broad slow patches. Shade has none.
  const patch = 0.5 + 0.5 * sin(fx * 3.1 + fy * 2.3 + time * 0.16)
  const lit = (0.89 + 0.06 * patch + 0.09 * glow * glow) * (1 - 0.26 * shade)
  r = r * lit + net * 0.44 * (1 - shade)
  g = g * lit + net * 0.3 * (1 - shade)
  b = b * lit + net * 0.28 * (1 - shade)
  // In shade the water keeps more of its own color.
  r = mix(r, 0.16, 0.14 * shade)
  g = mix(g, 0.52, 0.14 * shade)
  b = mix(b, 0.62, 0.14 * shade)
  // The sky on the water: a faint sheen that follows the tilt of the swell.
  const sheen = clamp((gx - gy) * 26, -1, 1)
  r = r + 0.022 * sheen
  g = g + 0.02 * sheen
  b = b + 0.02 * sheen

  // The wake and the splash on top of the water: a pale edge, a crest with its trough, foam.
  const wash = 0.3 * smoothstep(0.12, 0.45, trail.x) * (1 - smoothstep(0.55, 0.95, trail.x)) + 0.5 * clamp(abs(trail.y) + abs(trail.z) - 0.1, 0, 0.4)
  const white = clamp(max(wash, ring.z), 0, 1)
  const dark = clamp(-ring.z, 0, 1)
  r = mix(r, 0.97, white) * (1 - 0.5 * dark)
  g = mix(g, 1, white) * (1 - 0.3 * dark)
  b = mix(b, 0.99, white) * (1 - 0.26 * dark)

  // The stone coping along the foot and up the right side: pale slabs with fine speckle, joints
  // between them, and a darker lip on the water's side, which faces away from the sun.
  const inFoot = y < FOOT ? 1 : 0
  const inSide = x > right - SIDE ? 1 : 0
  if (inFoot + inSide > 0.5) {
    const lipFoot = FOOT - y
    const lipSide = x - right + SIDE
    const lip = inFoot > 0.5 && inSide > 0.5 ? max(lipFoot, lipSide) : inFoot > 0.5 ? lipFoot : lipSide
    const along = inFoot > 0.5 && (inSide < 0.5 || lipFoot < lipSide) ? x + 0.07 : y + 0.03
    const slab = fract(along / 0.21)
    const joint = 1 - smoothstep(0.004, 0.011, min(slab, 1 - slab))
    const speck = noise(x * 160, y * 160) * 0.5 + noise(x * 47 + 3, y * 47 + 9) * 0.5
    const stone = 0.95 + 0.07 * speck - 0.1 * joint - 0.16 * (1 - smoothstep(0, 0.007, lip)) + 0.03 * smoothstep(0.007, 0.02, lip) * (1 - smoothstep(0.02, 0.034, lip))
    r = 0.945 * stone
    g = 0.925 * stone
    b = 0.88 * stone
  }

  // The swim ring, floating on top: red and white bands round an air-filled tube that catches
  // the sun on its lower right.
  if (u > 0.72) {
    const ox = x - ringX
    const oy = y - ringY
    const far = sqrt(ox * ox + oy * oy)
    const across = (far - ringMid) / ringHalf
    const isRing = smoothstep(1, 0.94, abs(across))
    if (isRing > 0) {
      const round = atan(oy, ox) + time * 0.1
      const band = fract((round / 6.2832) * 5)
      const red = smoothstep(0.02, 0.05, band) * (1 - smoothstep(0.5, 0.53, band))
      const rise = sqrt(max(1 - across * across, 0))
      const ux = ox / (far + 0.0001)
      const uy = oy / (far + 0.0001)
      const sun = clamp(across * (ux * 0.5 - uy * 0.5) + rise * 0.71, 0, 1)
      const gloss = smoothstep(0.93, 0.99, across * (ux * 0.27 - uy * 0.27) + rise * 0.92)
      const body = (0.6 + 0.45 * sun) * (0.82 + 0.18 * rise)
      r = mix(r, mix(0.985, 0.9, red) * body + 0.5 * gloss, isRing)
      g = mix(g, mix(0.975, 0.17, red) * body + 0.5 * gloss, isRing)
      b = mix(b, mix(0.955, 0.2, red) * body + 0.5 * gloss, isRing)
    }
  }
  // The blossoms, and the drops in the air, on top of everything.
  r = mix(r, petalR, petal)
  g = mix(g, petalG, petal)
  b = mix(b, petalB, petal)
  r = mix(r, 0.98, ring.w * 0.92)
  g = mix(g, 1, ring.w * 0.92)
  b = mix(b, 1, ring.w * 0.92)

  // Behind the chat, and a little under the list of sessions, the picture fades toward pale.
  const calm = 1 - 0.78 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.62 * smoothstep(0.22, 0.15, u)) * (1 - 0.06 * (ex * ex + ey * ey))
  return vec4(clamp(mix(PALE_R, r, frame), 0, 1), clamp(mix(PALE_G, g, frame), 0, 1), clamp(mix(PALE_B, b, frame), 0, 1), 1)
})

export default shader({ fps: 30, passes: [wake, rings, pool] })

// Star Trails Live. A mountain pass at night as a camera sees it when the shutter stays open. Every
// star has drawn an arc round the still point in the north, hundreds of them, cool and warm. Below,
// ridges stand black against the last light, and a road winds down between them toward the camera,
// written in the lights of cars: white and gold coming down, red going up. On the near slope a tent
// glows like a lantern. The exposure never ends:
// the arcs creep round, and now and then a car draws its line afresh. A pointer is a flashlight on
// the hills, and a press opens the shutter wider: the trails run longer and brighter, then settle.
// The hills and the road's shape hold still and are drawn once; the picture adds the light.
import { abs, atan, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

const TAU = 6.28318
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
const crag = (x: number, k: number) => 0.52 * (1 - abs(2 * noise(x, k) - 1)) + 0.26 * (1 - abs(2 * noise(x * 2.3 + 5, k + 3) - 1)) + 0.14 * noise(x * 5.3, k + 6) + 0.08 * noise(x * 13, k + 9)

// The pole star: up and to the left of the chat.
const POLE_AT = 0.245
const POLE_UP = 0.74
const HORIZON = 0.4

// The road, by how far down the picture it is (0 at the pass, 1 at the foot): where its middle is
// across, and half its width. It swings wider the nearer it comes, and ends at the right.
const roadAt = (d: number) => 0.735 + (0.035 + 0.2 * d) * sin(3.1 + 8.4 * d * (1.25 - 0.45 * d)) + 0.1 * d * d
const roadWide = (d: number) => 0.0012 + 0.05 * d * d

// x: how light the ground is. y: which ground (0 sky, then nearer and nearer). z: how far across
// the road, from 0 (its left edge) to 1, or below 0 off it. w: how far down the road.
const land = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  let tone = 0
  let layer = 0
  for (const k of [0, 1, 2]) {
    const line = HORIZON + 0.13 - 0.1 * k + (0.2 - 0.03 * k) * (crag(x * (1.35 + 0.5 * k) + k * 17.3 + 3.4, k * 5 + 2) - 0.4) * (0.5 + 1.15 * abs(p.uv.x - 0.6 + 0.07 * k))
    const under = line - y
    if (under > 0) {
      // Folds in the rock, lit a little from the west, and mist gathered at the foot of each ridge.
      const fold = noise(x * (10 + 5 * k) + under * 14, under * 8 + k * 5)
      layer = k + 1
      tone = 0.052 - 0.014 * k + 0.022 * smoothstep(0.35, 0.8, fold) * exp(-under / 0.1) + (0.085 - 0.022 * k) * smoothstep(0.03, 0.2, under)
    }
  }
  // The near slopes on both sides of the road, with firs along their tops.
  const near = 0.17 + 0.17 * smoothstep(0.62, 0.05, p.uv.x) + 0.1 * smoothstep(0.88, 1.02, p.uv.x) + 0.02 * noise(x * 5, 3)
  let firs = near
  for (const k of [0, 1]) {
    const pitch = 0.03 + 0.017 * k
    const n = floor(x / pitch)
    for (const s of [-1, 0, 1]) {
      const id = n + s
      const at = (id + 0.5 + 0.6 * (hash(id * 3.7, k * 9 + 2) - 0.5)) * pitch
      const share = at / wide
      const tall = (0.03 + 0.03 * k) * (0.45 + 0.9 * hash(id * 7.1, k * 5 + 4)) * max(smoothstep(0.5, 0.2, share), smoothstep(0.86, 0.95, share))
      const foot = 0.17 + 0.17 * smoothstep(0.62, 0.05, share) + 0.1 * smoothstep(0.88, 1.02, share)
      const off = abs(x - at)
      const up = 1 - off / max(tall * 0.24, 0.0004)
      const jag = 0.12 * fract(up * 4.2)
      firs = up > 0 && tall > 0.008 ? max(firs, foot + tall * (up - jag)) : firs
    }
  }
  const d = clamp((HORIZON - 0.035 - y) / (HORIZON - 0.035), 0, 1)
  const across = (p.uv.x - (roadAt(d) - roadWide(d))) / (2 * roadWide(d))
  const isRoad = y < HORIZON - 0.035 && across > -0.35 && across < 1.35
  if (y < firs) {
    layer = 4
    tone = 0.022 + 0.018 * noise(x * 40, y * 40)
  }
  if (isRoad) {
    layer = 5
    tone = 0.04
  }
  return vec4(tone, layer, y < HORIZON - 0.03 ? clamp(across, -0.35, 1.35) : -0.35, d)
})

// x: how far the shutter is open past its usual, from a press. y: a pointer's flashlight.
const touch = buffer({ scale: 0.1, float: 16, filter: 'linear' }, p => {
  let open = 0
  let torch = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (p.uv.x * size.x - finger.at.x) / size.y
    const dy = p.uv.y - finger.at.y / size.y
    torch = torch + here * exp(-(dx * dx + dy * dy) / 0.012)
    open = max(open, finger.down * smoothstep(0, 0.5, finger.age) * exp(-finger.age * 0.45))
  }
  return vec4(open, torch, 0, 1)
})

// The tent on the near slope: where it stands, across (in heights) and up, and its size.
const TENT_AT = 0.232
const TENT_UP = 0.262
const TENT = 0.058

// The light the cars throw on the ground beside the road, soft and small.
const spill = buffer({ scale: 0.2, once: true, filter: 'linear' }, p => {
  let warm = 0
  let red = 0
  for (const i of range(28)) {
    const d = (i + 0.5) / 28
    const y = (HORIZON - 0.035) * (1 - d)
    const dx = (p.uv.x - roadAt(d)) * (size.x / size.y)
    const dy = p.uv.y - y
    const r = 0.012 + 0.075 * d
    const g = exp(-(dx * dx + dy * dy * 2.2) / (r * r))
    warm = warm + g * (0.3 + 0.4 * d)
    red = red + g * 0.25
  }
  return vec4(min(warm * 0.5, 1), min(red * 0.5, 1), 0, 1)
})

const photo = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = u * wide
  const ground = land.sample(vec2(u, v))
  const felt = touch.sample(vec2(u, v))
  const open = felt.x
  const torch = felt.y

  // The sky: the last light low in the west, deep blue above, and the faint band of the galaxy.
  const dusk = smoothstep(HORIZON + 0.42, HORIZON - 0.02, v)
  const west = exp(-abs(u - 0.86) / 0.3)
  let r = 0.016 + 0.07 * dusk + 0.72 * dusk * dusk * dusk * (0.3 + 0.7 * west)
  let g = 0.026 + 0.095 * dusk + 0.27 * dusk * dusk * dusk * (0.25 + 0.75 * west)
  let b = 0.08 + 0.23 * dusk + 0.07 * dusk * dusk * west

  // The arcs. The sky is cut into thin rings round the pole; each ring holds a few stars, and each
  // star has drawn the same angle since the shutter opened.
  const sx = x - POLE_AT * wide
  const sy = v - POLE_UP
  const far = sqrt(sx * sx + sy * sy)
  const turn = atan(sy, sx) / TAU + 0.5
  const isSky = ground.y < 0.5
  if (isSky) {
    for (const k of [0, 1]) {
      const pitch = k === 0 ? 0.0052 : 0.0083
      const ring = floor(far / pitch)
      const inRing = far / pitch - ring - 0.5
      const seed = hash(ring + 1.5, k * 7 + 3)
      const count = floor(1 + seed * (1.6 + min(ring * 0.022, 3.4)))
      const spun = fract(turn + seed * 17.3 + time * 0.00042) * count
      const star = floor(spun)
      const along = spun - star
      const own = hash(ring * 3.1 + star * 5.7, k * 11 + 1)
      const own2 = hash(ring * 1.7 + star * 9.1, k * 5 + 8)
      // How much of its share of the ring the arc fills: the same angle for all of them.
      const long = min((0.095 + 0.06 * own2 + 0.07 * open) * count, 0.94)
      const thin = 0.16 + 0.26 * own * own
      const line = smoothstep(thin + 0.55 * (p.px / size.y / pitch), thin * 0.35, abs(inRing + 0.3 * (own2 - 0.5)))
      const on = smoothstep(0, 0.012, along) * smoothstep(long, long - 0.02 - 0.5 * long * own2, along)
      const bright = (0.1 + 0.95 * own * own * own) * line * on * (own > 0.1 ? 1 : 0)
      const warm = own2 * own2
      const light = bright * (1.02 + 0.7 * open) * (0.5 + 0.5 * smoothstep(HORIZON, HORIZON + 0.2, v))
      r = r + light * mix(0.62, 1.05, warm)
      g = g + light * mix(0.79, 0.8, warm)
      b = b + light * mix(1.12, 0.56, warm)
    }
    // The pole star itself hardly moves.
    const pole = exp(-(far * far) / 0.000006) + 0.16 * exp(-far / 0.012)
    r = r + pole * 0.9
    g = g + pole * 0.95
    b = b + pole
  } else {
    // The hills, bluer and lighter the farther off, and what light falls on them.
    const lit = spill.sample(vec2(u, v))
    const away = 1 - ground.y / 4
    const haze = ground.y < 3.5 ? 1 : 0
    r = ground.x * (0.75 + 0.5 * away * west) + 0.012 * haze + 0.055 * lit.x
    g = ground.x * (0.95 + 0.1 * away) + 0.014 * haze + 0.03 * lit.x
    b = ground.x * 1.75 + 0.03 * haze + 0.012 * lit.x
    r = r + 0.035 * lit.y + torch * 0.16 * (0.4 + 6 * ground.x)
    g = g + torch * 0.14 * (0.4 + 6 * ground.x)
    b = b + torch * 0.1 * (0.4 + 6 * ground.x)
  }

  // The tent, lit from inside, its seams and doorway darker, and its glow on the grass.
  const tx = (x - TENT_AT * wide) / TENT
  const ty = (v - TENT_UP) / TENT
  const lamp = 0.93 + 0.07 * sin(time * 1.9) * sin(time * 0.77 + 1)
  const edge = 1 - abs(tx + 0.12 * ty) * (0.92 + 0.1 * ty) - ty * 0.98
  const isTent = ty > 0 && edge > 0
  const inside = exp(-(tx * tx + (ty - 0.22) * (ty - 0.22)) / 0.34) * lamp
  const seam = smoothstep(0.012, 0.035, abs(tx + 0.12 * ty)) * smoothstep(0.0, 0.05, edge)
  const door = tx > 0 && tx < 0.34 - 0.36 * ty ? 1.25 : 1
  const glow = exp(-(tx * tx * 0.5 + (ty - 0.25) * (ty - 0.25) * (ty > 0.25 ? 1.1 : 3)) / 1.5) * lamp * (isSky ? 0.25 : 1)
  r = isTent ? (0.32 + 1.5 * inside) * (0.35 + 0.65 * seam) * door : r + glow * 0.16
  g = isTent ? (0.12 + 0.68 * inside) * (0.35 + 0.65 * seam) * door : g + glow * 0.07
  b = isTent ? (0.035 + 0.17 * inside) * (0.35 + 0.65 * seam) * door : b + glow * 0.018

  // The road: strands of light, each car a pair of lines, drawn at its own height and lane.
  if (ground.y > 0.5 && ground.z > -0.3 && ground.z < 1.3) {
    const d = ground.w
    const across = ground.z
    const thick = 0.55 * (p.px / size.x) / roadWide(d)
    for (const k of range(9)) {
      const isDown = k < 5
      const own = hash(k * 3.3 + 1, 5)
      const lane = isDown ? 0.56 + 0.052 * k + 0.05 * own : 0.12 + 0.062 * (k - 5) + 0.05 * own
      const sway = 0.012 * sin(d * 22 + k * 2.1)
      const near = abs(across - lane - sway)
      const w = 0.007 + 0.009 * own + 0.5 * thick
      const strand = smoothstep(w + thick, w * 0.3, near) + 0.11 * exp(-near / (0.05 + thick))
      // Some cars passed long ago; the newest is still drawing its line.
      const beat = time * (0.05 + 0.02 * own) + own * 7
      const head = fract(beat) * 1.5
      const along = isDown ? d : 1 - d
      const fresh = along < head ? exp(-(head - along) * 1.7) : 0
      const power = strand * (0.34 + 0.95 * fresh + 0.3 * open) * (0.55 + 0.45 * d)
      r = r + power * (isDown ? 1.05 : 1.05)
      g = g + power * (isDown ? 0.74 : 0.09)
      b = b + power * (isDown ? 0.4 : 0.07)
    }
  }

  const calm = 1 - 0.46 * smoothstep(0.27, 0.42, u) * smoothstep(0.88, 0.74, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.6 * (ex * ex + ey * ey))
  const grain = (hash(p.point.x * 1.7 + mod(floor(time * 8), 7), p.point.y * 1.3) - 0.5) * 0.02
  r = 1 - exp(-r * 1.35)
  g = 1 - exp(-g * 1.35)
  b = 1 - exp(-b * 1.35)
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [land, touch, spill, photo] })

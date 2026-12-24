// Dither Sea Live. A moonlit sea in four inks and no more: every shade between them is a pattern of
// dots, laid out by an ordered dither the way early computers did it. A great moon hangs beside the
// chat with cloud drifting over it, towers of cloud stand on the horizon, a lighthouse on its rock
// sweeps its beam through the haze, and long swells roll in under the moon's path. A pointer carries
// a lantern that lights the dots around it, and a press sends out a ring that turns the picture to
// its negative as it passes.
// A small buffer, one texel to a dot, and a picture that enlarges it.
import { abs, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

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
const puff = (x: number, y: number) => 0.52 * noise(x, y) + 0.27 * noise(x * 2.1 + 17.3, y * 2.1 + 9.1) + 0.14 * noise(x * 4.3 + 5.7, y * 4.3 + 31.9) + 0.07 * noise(x * 8.7 + 2.3, y * 8.7 + 13.7)

// The dither: which of 64 steps each dot of an 8 by 8 square takes.
const ORDER = table([0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21])

const WIDE = 560
const ROWS = 270
const HORIZON = 112
const MOON_AT = 0.9
const MOON_UP = 196
const MOON = 31
const LIGHT_AT = 0.247

const dots = buffer({ size: [WIDE, ROWS], filter: 'nearest' }, p => {
  const cols = (size.x / size.y) * ROWS
  const gx = p.cell.x
  const gy = p.cell.y
  const t = floor(time * 12) / 12
  const mx = floor(cols * MOON_AT)
  const lx = floor(cols * LIGHT_AT)
  // How light it is here, from 0 (the darkest ink) to 1 (the lightest), and how much of the moon's
  // own ink there is.
  let v = 0
  let gold = 0

  if (gy >= HORIZON) {
    // The sky: darkest overhead, with a glow round the moon, and stars where it is clear.
    const far = sqrt((gx - mx) * (gx - mx) + (gy - MOON_UP) * (gy - MOON_UP))
    v = 0.1 + 0.16 * smoothstep(ROWS, HORIZON, gy) + 0.34 * exp(-max(far - MOON, 0) / 34)
    const s = hash(gx * 1.7, gy * 2.3)
    const isStar = s > 0.9972 && far > 52 && gy > 150
    v = isStar ? 0.62 + 0.38 * sin(t * 1.6 + s * 9000) : v
    // The moon, with its seas.
    const seas = puff(gx * 0.055 + 4.2, gy * 0.055 + 1.3)
    const isMoon = far < MOON
    v = isMoon ? 1 : v
    gold = isMoon ? 0.98 - 0.62 * smoothstep(0.5, 0.68, seas) - 0.3 * smoothstep(MOON * 0.7, MOON, far) : 0
    // Two thin sheets of cloud, one passing in front of the moon.
    const sheet = puff(gx * 0.011 + t * 0.016, gy * 0.062 + 3.1)
    const veil = smoothstep(0.55, 0.72, sheet) * smoothstep(140, 170, gy) * smoothstep(262, 226, gy)
    const veilLight = 0.16 + 0.46 * exp(-far / 60)
    v = mix(v, veilLight, veil * 0.9)
    gold = gold * (1 - veil)

    // Cloud towers on the horizon, lit from the moon's side: each spot is as bright as the cloud
    // thins out toward the light.
    for (const k of [0, 1]) {
      const drift = t * (k === 0 ? 0.22 : 0.5)
      const qx = gx + drift + k * 340
      const wide = k === 0 ? 0.0105 : 0.0165
      const tall = k === 0 ? 86 : 48
      const lift = HORIZON - 12 + tall * (0.25 + 1.05 * noise(qx * wide, k * 7 + 2.5) * (0.55 + 0.9 * noise(qx * wide * 2.7, k * 3 + 8.5)))
      const body = (lift - gy) * 0.034 + 2.1 * (puff(qx * 0.031, gy * 0.043 + k * 9) - 0.46)
      const ahead = (lift - gy - 4) * 0.034 + 2.1 * (puff((qx + 5) * 0.031, (gy + 4) * 0.043 + k * 9) - 0.46)
      const isCloud = body > 0
      const lit = clamp(0.3 + 1.5 * (body - ahead), 0, 1)
      const rim = exp(-body * 5.5)
      const near = 0.45 + 0.75 * exp(-abs(gx - mx) / 190)
      const shade = (0.12 + 0.5 * lit * near + 0.34 * rim * near) * (0.72 + 0.28 * smoothstep(HORIZON, HORIZON + 40, gy))
      v = isCloud ? shade : v
      gold = isCloud ? 0 : gold
    }
  } else {
    // The far sea, drawn in perspective: rows crowd together toward the horizon.
    const down = HORIZON - gy
    const deep = 1 / (down + 1.5)
    const wx = (gx - mx) * deep * 11
    const wz = deep * 900
    const chop = noise(wx * 1.4 + 40 + sin(t * 0.4), wz * 1.3 + t * 1.5)
    const chop2 = noise(wx * 4.1 + 9, wz * 3.1 - t * 2.1)
    v = 0.1 + 0.16 * chop * chop + 0.2 * exp(-down / 5)
    // The moon's path on it.
    const path = exp(-((gx - mx) * (gx - mx)) / (200 + 34 * down)) * smoothstep(0.42, 0.72, 0.55 * chop + 0.5 * chop2)
    gold = path * 0.95
    v = max(v, path)
    // The lighthouse's rock, lit from the moon's side; the swells break in front of it.
    const ax = gx - lx
    const rock = 76 + 24 * exp(-(ax * ax) / 560) + 7 * noise(gx * 0.11, 3) + 4 * noise(gx * 0.31, 8) - 0.009 * ax * ax
    const isRock = gy < rock
    const facet = noise(gx * 0.15 + gy * 0.09, gy * 0.15 - gx * 0.03)
    v = isRock ? 0.02 + 0.42 * smoothstep(0.5, 0.78, facet) * smoothstep(-22, 26, ax) + 0.6 * exp(-(rock - gy) / 1.5) * smoothstep(-26, 22, ax) : v
    gold = isRock ? 0 : gold
    // Swells rolling in, each nearer one longer, taller, and darker at its foot.
    for (const k of [0, 1, 2, 3]) {
      const long = 0.052 - 0.0095 * k
      const high = 6 + 5.6 * k
      const base = 82 - 24 * k
      const run = gx * long + t * (0.32 + 0.05 * k) + k * 2.4
      const a = 0.5 + 0.5 * sin(run + 0.55 * sin(run + 0.6))
      const b = 0.5 + 0.5 * sin(run * 0.43 + k * 1.9 + t * 0.08)
      const crest = base + high * (1.5 * a * a * b + 0.4 * b) + 1.6 * noise(gx * 0.13 + k * 20, t * 0.6)
      const under = crest - gy
      const isWave = under > 0
      // Light runs along the crest, breaks into streaks that follow the wave down, and catches
      // the moon's path.
      const streak = noise(gx * 0.035 + k * 11 + t * 0.12, under * 0.42 - 0.9 * a)
      const lip = exp(-under / (1.6 + 0.7 * k)) * (0.25 + 0.75 * a * b)
      const lane = exp(-abs(gx - mx) / (46 + 16 * k))
      const wave = 0.07 + 0.03 * (3 - k) + 0.9 * lip + 0.62 * smoothstep(0.52, 0.8, streak) * (0.35 + 0.65 * a) * exp(-under / (12 + 6 * k)) + 0.14 * a * b
      v = isWave ? wave * (0.75 + 0.6 * lane) : v
      gold = isWave ? lane * (0.95 * lip + 0.6 * smoothstep(0.6, 0.84, streak) * exp(-under / 16)) : gold
    }
  }

  // A small boat on the moon's path.
  const bx = gx - (mx - 34) - floor(2 * sin(t * 0.13) * 6)
  const by = gy - 92 - floor(1.3 * sin(t * 0.9) + 0.5)
  const isSail = by > 3 && by < 21 && ((bx < 0 && bx > -(21 - by) * 0.52) || (bx > 1 && bx < (17 - by) * 0.42))
  const isHull = by >= 0 && by < 3 && bx > -9 + (3 - by) && bx < 9 - (3 - by)
  v = isSail ? 0.86 - 0.3 * smoothstep(0, -9, bx) : isHull ? 0 : v
  gold = isSail || isHull ? 0 : gold

  // The lighthouse, and its lamp.
  const ax = gx - lx
  const foot = 107
  const up = gy - foot
  const half = 7.5 - 0.055 * up
  const isTower = up > -6 && up < 62 && abs(ax) < half
  const band = mod(floor((up + 8) / 14), 2)
  v = isTower ? (band < 0.5 ? 0.3 : 0.86) * (0.34 + 0.66 * smoothstep(-half, half * 0.8, ax)) : v
  const isRail = up >= 62 && up < 65 && abs(ax) < 8
  const isRoom = up >= 65 && up < 74 && abs(ax) < 4.5
  const isCap = up >= 74 && up < 82 && abs(ax) < (82 - up) * 0.75
  v = isRail || isCap ? 0.22 : v
  gold = isTower || isRail || isCap ? 0 : gold
  const turn = t * 0.62
  const facing = cos(turn)
  const toward = max(sin(turn), 0)
  v = isRoom ? 1 : v
  gold = isRoom ? 1 : gold
  // The beam: two cones, back to back, that shorten and swing past as the lamp turns.
  const ly = gy - (foot + 69.5)
  const reach = ax / (facing + (facing < 0 ? -0.02 : 0.02))
  const alongIt = abs(ax)
  const spread = 1.6 + 0.085 * alongIt
  const cone = exp(-(ly * ly) / (spread * spread)) * exp(-alongIt / (30 + 190 * abs(facing))) * (reach > 0 ? 1 : 0.35) * smoothstep(0.06, 0.4, abs(facing))
  const haze = 0.65 + 0.7 * noise(gx * 0.045 - t * 0.35, gy * 0.07)
  const isOpen = !isTower && !isRail && !isRoom && !isCap
  const beam = isOpen ? cone * haze * 0.8 : 0
  const flare = isOpen ? exp(-(ax * ax + ly * ly) / (50 + 420 * toward * toward)) * (0.35 + 0.6 * toward) : 0
  v = min(v + beam + flare, 1)
  gold = max(gold, max(beam * 0.8, flare))

  // The chat's own patch of the picture is kept dim.
  const u = gx / cols
  const calm = 1 - 0.42 * smoothstep(0.26, 0.42, u) * smoothstep(0.88, 0.74, u)
  v = v * calm
  gold = gold * calm

  // A lantern at the pointer, and the ring a press sends out.
  let turned = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = gx - (finger.at.x / size.y) * ROWS
    const dy = gy - (finger.at.y / size.y) * ROWS
    const far = sqrt(dx * dx + dy * dy)
    v = v + here * 0.42 * exp(-(far * far) / 560)
    const ring = finger.down * exp(-finger.age * 0.9) * smoothstep(13, 5, abs(far - finger.age * 95))
    turned = max(turned, ring)
  }
  v = mix(v, 0.86 - 0.8 * v, turned)

  // Each dot takes one of the four inks, or the moon's.
  const order = (ORDER.at(mod(gy, 8) * 8 + mod(gx, 8)) + 0.5) / 64
  const shade = clamp(floor(clamp(v, 0, 1) * 3 + order), 0, 3)
  const isGold = gold > order
  const r = isGold ? 1 : shade < 0.5 ? 0.035 : shade < 1.5 ? 0.115 : shade < 2.5 ? 0.42 : 0.95
  const g = isGold ? 0.74 : shade < 0.5 ? 0.045 : shade < 1.5 ? 0.17 : shade < 2.5 ? 0.57 : 0.93
  const b = isGold ? 0.47 : shade < 0.5 ? 0.115 : shade < 1.5 ? 0.47 : shade < 2.5 ? 0.96 : 0.88
  return vec4(r, g, b, 1)
})

const sea = picture(p => {
  const c = dots.at(vec2(floor((p.point.x / size.y) * ROWS), floor((p.point.y / size.y) * ROWS)))
  const u = p.point.x / size.x
  const calm = 1 - 0.34 * smoothstep(0.28, 0.4, u) * smoothstep(0.87, 0.77, u)
  return vec4(0.035 + (c.x - 0.035) * calm, 0.045 + (c.y - 0.045) * calm, 0.115 + (c.z - 0.115) * calm, 1)
})

export default shader({ fps: 30, passes: [dots, sea] })

// Ocean Dusk Live. The open sea a few minutes after sunset, seen from a deck three meters up:
// the sun a low ember on the horizon, a band of orange under mauve and deep blue, long clouds lit
// pink from below, the first stars, and a swell that carries the whole sky on its back, with a
// broken path of gold running from the sun to the foot of the window. A small sailboat sits far
// out. Every pointer over the water sets off slow ripples around it, and a press sends one ring
// out across the swell.
// One pass, built like a small 3D scene. Each pixel is a ray from the eye. Above the horizon it
// reads the sky. Below, it finds where it meets the sea, works out which way the water faces
// there from eleven waves that drag each other along, and mirrors the sky in it: more mirror the
// flatter the ray skims the water, the way real water does. Distance fades everything toward the
// color of the horizon, warmer on the sun's side, and a film curve rolls the sun off to white.
import {
  abs, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, pow, shader, sin, size, smoothstep, sqrt, still, table, time, vec4,
} from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = fract(x)
  const fy = fract(y)
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ux), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux), uy)
}
// Cloud stuff: four sizes of noise, each half as strong and twice as fine as the last.
const cloud = (x: number, y: number) =>
  0.5 * noise(x, y) + 0.25 * noise(x * 2.03 + 11.7, y * 2.03 + 4.1) + 0.125 * noise(x * 4.01 + 3.3, y * 4.01 + 17.9) + 0.0625 * noise(x * 8.05 + 29.1, y * 8.05 + 7.7)
const haze = (x: number, y: number) => 0.6 * noise(x, y) + 0.4 * noise(x * 2.1 + 5.2, y * 2.1 + 1.3)

const HORIZON = 0.43 // how far up the window the horizon sits
const LENS = 1.15
const EYE = 3 // the eye's height over the water
// The way to the sun, a unit vector: a little right of center, just clear of the horizon.
const SUN_X = 0.1085
const SUN_Y = 0.0271
const SUN_Z = 0.9937

// The sky along a ray with no sun disc, clouds or stars: what the water mirrors, and what
// distance fades to. `toward` is how nearly the ray points at the sun, 0 to 1.
const skyR = (up: number, toward: number) => {
  const high = mix(0.012, 0.05, exp(-up * 2.4))
  const band = exp(-up * 7.5) * 0.85
  const glow = exp(-up * 17) * (0.45 + 0.55 * toward * toward * toward)
  return mix(mix(high, 0.42, band), 1.25, glow) + 0.9 * pow(toward, 48)
}
const skyG = (up: number, toward: number) => {
  const high = mix(0.022, 0.15, exp(-up * 2.4))
  const band = exp(-up * 7.5) * 0.85
  const glow = exp(-up * 17) * (0.45 + 0.55 * toward * toward * toward)
  return mix(mix(high, 0.2, band), 0.5, glow) + 0.42 * pow(toward, 48)
}
const skyB = (up: number, toward: number) => {
  const high = mix(0.06, 0.3, exp(-up * 2.4))
  const band = exp(-up * 7.5) * 0.85
  const glow = exp(-up * 17) * (0.45 + 0.55 * toward * toward * toward)
  return mix(mix(high, 0.3, band), 0.16, glow) + 0.13 * pow(toward, 48)
}

// Which way each wave runs: mostly toward the eye, fanned out to both sides.
const HEADING = table([
  [0.0, -1.0, 0, 0],
  [0.479, -0.878, 0, 0],
  [-0.389, -0.921, 0, 0],
  [0.783, -0.622, 0, 0],
  [-0.717, -0.697, 0, 0],
  [0.247, -0.969, 0, 0],
  [-0.199, -0.98, 0, 0],
  [0.932, -0.362, 0, 0],
  [-0.891, -0.454, 0, 0],
  [0.565, -0.825, 0, 0],
  [-0.523, -0.853, 0, 0],
])
const WAVES = 11

const sea = picture((p): vec4 => {
  const sx = (p.point.x - size.x * 0.5) / size.y
  const sy = p.point.y / size.y - HORIZON
  const long = 1 / sqrt(sx * sx + sy * sy + LENS * LENS)
  const dx = sx * long
  const dy = sy * long
  const dz = LENS * long
  const toSun = clamp(dx * SUN_X + dy * SUN_Y + dz * SUN_Z, 0, 1)
  const now = time * (1 - 0.8 * still)
  let r = 0
  let g = 0
  let b = 0

  if (dy >= 0) {
    // The sky.
    r = skyR(dy, toSun)
    g = skyG(dy, toSun)
    b = skyB(dy, toSun)
    // The sun: a hard disc inside a soft one.
    const off = 1 - toSun
    const disc = smoothstep(0.00052, 0.00034, off)
    const corona = exp(-off * 900)
    r += 5 * disc + 0.9 * corona
    g += 3.4 * disc + 0.5 * corona
    b += 1.6 * disc + 0.2 * corona
    // Stars come out where the sky is dark enough.
    const cx = floor(p.point.x / 7)
    const cy = floor(p.point.y / 7)
    const seed = hash(cx, cy)
    const ox = p.point.x / 7 - cx - 0.2 - 0.6 * hash(cx + 9, cy)
    const oy = p.point.y / 7 - cy - 0.2 - 0.6 * hash(cx, cy + 5)
    const twinkle = 0.75 + 0.25 * sin(now * (0.6 + seed * 1.4) + seed * 40)
    const star = (seed > 0.962 ? 1 : 0) * clamp(1 - (ox * ox + oy * oy) * (14 + 60 * hash(cx + 3, cy + 8)), 0, 1) * smoothstep(0.2, 0.55, dy) * twinkle
    // Long clouds on a flat ceiling far overhead. The ceiling is read where the ray meets it,
    // so the clouds bunch and flatten toward the horizon as real ones do.
    const reach = 1 / (dy + 0.085)
    const ux = dx * reach * 0.55 + now * 0.006
    const uz = dz * reach * 0.34
    const bend = haze(ux * 0.9 + 3.1, uz * 1.6 + now * 0.004)
    const body = cloud(ux * 1.5 + 1.2 * bend, uz * 2.6 + 0.8 * bend)
    const thick = smoothstep(0.5, 0.78, body) * smoothstep(0.012, 0.07, dy) * exp(-dy * 1.1)
    // The same cloud a step toward the sun: thinner there means this side catches the light.
    const sunward = haze((ux + 0.05 * (SUN_X - dx) * reach) * 1.5 + 1.2 * bend, (uz - 0.07) * 2.6 + 0.8 * bend)
    const lit = clamp((body * 1.07 - sunward) * 4 + 0.5, 0, 1)
    const warm = exp(-dy * 5.5) * (0.35 + 0.65 * toSun * toSun)
    const cr = mix(0.07, 1.25, lit * warm) + 0.06 * lit
    const cg = mix(0.065, 0.46, lit * warm) + 0.05 * lit
    const cb = mix(0.11, 0.3, lit * warm) + 0.08 * lit
    r = mix(r + star, cr, thick * 0.9)
    g = mix(g + star, cg, thick * 0.9)
    b = mix(b + star * 1.1, cb, thick * 0.9)
  } else {
    // The sea. Where this ray meets the water:
    const far = EYE / max(-dy, 0.0006)
    const wx0 = dx * far
    const wz0 = dz * far
    // How many points one meter of water covers here, front to back. A wave finer than a few
    // pixels is left out, which keeps the far water from sparkling into noise.
    const grain = dy * dy * LENS * size.y / EYE
    let wx = wx0
    let wz = wz0
    let slopeX = 0
    let slopeZ = 0
    let lift = 0
    let pitch = 0.42
    let share = 1
    for (let i = 0; i < WAVES; i++) {
      const way = HEADING.at(i)
      const along = (way.x * wx + way.y * wz) * pitch + now * 0.95 * sqrt(pitch) + i * 1.9
      // A crest sharper than its trough, and the crest's slope.
      const crest = exp(sin(along) - 1)
      const tilt = crest * cos(along)
      const keep = share * clamp(grain * 1.1 / pitch - 0.35, 0, 1)
      slopeX += way.x * pitch * tilt * keep
      slopeZ += way.y * pitch * tilt * keep
      lift += crest * keep
      // Each wave shoves the water sideways under the next, which is what breaks up the rows.
      wx -= way.x * tilt * share * 0.36
      wz -= way.y * tilt * share * 0.36
      pitch *= 1.32
      share *= 0.8
    }

    // Pointers: slow rings while one rests over the water, one bold ring for a press.
    for (const finger of pointers) {
      const fy = finger.at.y / size.y - HORIZON
      const fx = (finger.at.x - size.x * 0.5) / size.y
      const ffar = EYE / max(-fy, 0.02)
      const px = (fx * ffar) / LENS * (fy < 0 ? 1 : 0)
      const pz = ffar * (fy < 0 ? 1 : 0) + (fy < 0 ? 0 : 9000)
      const ox = wx0 - px
      const oz = wz0 - pz
      const out = sqrt(ox * ox + oz * oz) + 0.02
      const live = clamp(1 - finger.gone * 2, 0, 1)
      const rings = cos(out * 5.2 - now * 4.2) * exp(-out * 0.7) * 0.8 * live
      const ring = finger.down * exp(-(out - finger.age * 5.5) * (out - finger.age * 5.5) * 1.6) * clamp(1.15 - finger.age, 0, 1) * 1.5
      slopeX += ((rings + ring) * ox) / out
      slopeZ += ((rings + ring) * oz) / out
    }

    // The water's face here, and the ray mirrored in it.
    const nx0 = -0.3 * slopeX
    const nz0 = -0.3 * slopeZ
    const nl = 1 / sqrt(nx0 * nx0 + 1 + nz0 * nz0)
    const nx = nx0 * nl
    const ny = nl
    const nz = nz0 * nl
    const facing = clamp(-(dx * nx + dy * ny + dz * nz), 0, 1)
    const turn = 2 * (dx * nx + dy * ny + dz * nz)
    const mx = dx - turn * nx
    const my = abs(dy - turn * ny) + 0.004
    const mz = dz - turn * nz
    const mirrorSun = clamp(mx * SUN_X + my * SUN_Y + mz * SUN_Z, 0, 1)
    // Water mirrors little looked at from above and nearly everything skimmed along.
    const skim = 1 - facing
    const mirror = 0.02 + 0.98 * skim * skim * skim * skim * skim
    // The body of the water: dark blue-green, a shade brighter in the crests.
    const deepR = 0.006 + 0.012 * lift * 0.2
    const deepG = 0.03 + 0.05 * lift * 0.2
    const deepB = 0.055 + 0.06 * lift * 0.2
    r = mix(deepR, skyR(my, mirrorSun), mirror)
    g = mix(deepG, skyG(my, mirrorSun), mirror)
    b = mix(deepB, skyB(my, mirrorSun), mirror)
    // The sun on the water: a tight glint inside a wide warm one.
    const glint = 7 * pow(mirrorSun, 520) + 0.55 * pow(mirrorSun, 60)
    r += glint
    g += glint * 0.56
    b += glint * 0.2
    // Distance fades the sea into the horizon's own color.
    const fade = 1 - exp(-far * 0.0045)
    r = mix(r, skyR(0, toSun), fade)
    g = mix(g, skyG(0, toSun), fade)
    b = mix(b, skyB(0, toSun), fade)
  }

  // The sailboat, far out and left of the sun: a hull, a mast, two sails, and their dark
  // reflection, all one flat shape against the glow.
  const bx = (sx + 0.34) / 0.034
  const by = (sy + 0.024) / 0.034 - 0.04 * sin(now * 0.7)
  const up = abs(by)
  const hull = up < 0.22 && abs(bx) < 1.0 - 0.9 * (by < 0 ? up * 2.2 : 0) ? 1 : 0
  const main = by > 0.26 && by < 2.5 && bx > 0.04 && bx < 0.04 + (2.5 - by) * 0.42 ? 1 : 0
  const jib = by > 0.26 && by < 2.1 && bx < -0.04 && bx > -0.04 - (2.1 - by) * 0.36 ? 1 : 0
  const mast = by > 0 && by < 2.6 && abs(bx) < 0.035 ? 1 : 0
  const wobble = 0.25 * sin(by * 9 + now * 1.3)
  const shadow = by < 0 && by > -1.7 && abs(bx + wobble * up * 0.3) < 0.8 * (1 - up / 1.7) ? 0.8 : 0
  const boat = max(max(max(hull, main), max(jib, mast)), by < 0 ? shadow * (1 - hull) : 0)
  r = mix(r, 0.022, boat)
  g = mix(g, 0.02, boat)
  b = mix(b, 0.035, boat)

  // Film: a curve that keeps the darks dark and rolls the sun off to white, then a vignette and
  // a grain too fine to see, which stops the smooth sky from banding.
  r = clamp((r * (2.51 * r + 0.03)) / (r * (2.43 * r + 0.59) + 0.14), 0, 1)
  g = clamp((g * (2.51 * g + 0.03)) / (g * (2.43 * g + 0.59) + 0.14), 0, 1)
  b = clamp((b * (2.51 * b + 0.03)) / (b * (2.43 * b + 0.59) + 0.14), 0, 1)
  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.06 - 0.6 * (ax * ax + ay * ay), 0, 1)
  const speck = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.008
  return vec4(r * edge + speck, g * edge + speck, b * edge + speck, 1)
})

export default shader({ fps: 30, passes: [sea] })

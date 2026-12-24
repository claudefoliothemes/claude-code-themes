// Halftone Night Live. A mountain night pulled as a screen print, three inks on black paper: pink,
// blue, and yellow, each laid down as a screen of dots at its own angle. Where two inks cross they
// make a fourth and a fifth color, and the plates never sit quite in register, so every shape has a
// thin edge of one ink showing. The sun's yellow rises and falls through its pink, mist slides
// between the ridges, and the plates breathe a hair apart and back. A pointer is a printer's loupe:
// the dots swell under it. A press knocks the plates out of register, and they swing back in.
// The still parts of the three plates are drawn once; a small buffer holds the mist; the picture
// screens them into dots.
import { abs, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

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
// A ridge line: broad shoulders with sharper and sharper crags on them.
const crag = (x: number, k: number) => 0.55 * (1 - abs(2 * noise(x, k) - 1)) + 0.27 * (1 - abs(2 * noise(x * 2.3 + 5, k + 3) - 1)) + 0.12 * noise(x * 5.1, k + 6) + 0.06 * noise(x * 11.3, k + 9)

const SUN_AT = 0.9
const SUN_UP = 0.69
const SUN = 0.135
const LAKE = 0.2

// x: pink, y: blue, z: yellow, each from 0 (bare paper) to 1 (solid ink). w: how much mist lies here.
const plates = buffer({ scale: 1, once: true, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  // The lake is the picture above it turned over.
  const isLake = y < LAKE
  const h = isLake ? LAKE + (LAKE - y) * 1.35 : y
  const sx = x - SUN_AT * wide
  const sy = h - SUN_UP
  const far = sqrt(sx * sx + sy * sy)

  // The sky: blue thinning out downward, pink gathering on the horizon and round the sun.
  let pink = 0.62 * smoothstep(0.86, 0.5, h) + 0.3 * exp(-max(far - SUN, 0) / 0.11)
  let blue = 0.1 + 0.3 * smoothstep(0.3, 1, h)
  let yellow = 0.16 * smoothstep(0.5, 0.3, h)
  let mist = 0
  // The sun, bare of blue, with yellow filling it from below.
  const isSun = far < SUN
  pink = isSun ? 0.94 : pink
  blue = isSun ? 0 : blue
  yellow = isSun ? 0.12 + 0.8 * smoothstep(SUN * 0.9, -SUN, sy) : yellow
  // Bars of cloud across the foot of it.
  const bar = sin(h * 118) + 1.4 * (noise(x * 2.4, floor((h * 118 + 1.57) / 6.283) * 3.1) - 0.5)
  const isBar = sy < 0.02 && sy > -0.2 && abs(sx) < 0.3 && bar > 0.62
  pink = isBar ? 0.16 : pink
  blue = isBar ? 0.52 : blue
  yellow = isBar ? 0 : yellow

  // Four ridges, each nearer one lower, bluer, and darker, and each fading into mist at its foot.
  for (const k of [0, 1, 2, 3]) {
    const line = 0.6 - 0.085 * k + (0.24 - 0.035 * k) * (crag(x * (1.7 + 0.45 * k) + k * 13.7 + 2.1, k * 5 + 1) - 0.42) * (0.55 + 0.75 * abs(p.uv.x - 0.57) * 2)
    const under = line - h
    const isRidge = under > 0
    // The face toward the sun catches pink, in long slabs down the slope.
    const slab = noise(x * (9 + 3 * k) + under * (16 - 3 * k) + k * 7, under * 7 + k * 4)
    const lit = smoothstep(0.52, 0.66, slab) * exp(-under / 0.1)
    const fade = smoothstep(0.02, 0.2, under)
    pink = isRidge ? 0.44 * lit * (1 - 0.18 * k) + 0.3 * fade * (1 - 0.22 * k) : pink
    blue = isRidge ? 0.62 - 0.13 * k - 0.3 * lit + 0.2 * fade : blue
    yellow = isRidge ? 0.26 * lit * (1 - k * 0.3) : yellow
    mist = isRidge ? smoothstep(0.03, 0.16, under) * (1 - 0.15 * k) : mist
  }

  // The near bank and its pines: bare paper, with one ink along the edge that faces the sun.
  const bank = LAKE + 0.012 + 0.035 * smoothstep(0.55, 0.0, p.uv.x) + 0.05 * smoothstep(0.78, 1, p.uv.x) + 0.012 * noise(x * 7, 2)
  let shade = h < bank ? 1 : 0
  let rim = 0
  for (const k of [0, 1, 2]) {
    const pitch = 0.047 + 0.017 * k
    const n = floor(x / pitch)
    for (const s of [-1, 0, 1]) {
      const id = n + s
      const pick = hash(id * 3.7, k * 9 + 2)
      const at = (id + 0.5 + 0.55 * (pick - 0.5)) * pitch
      const place = at / wide
      // Thick at both sides, and hardly any behind the chat.
      const grove = max(smoothstep(0.38, 0.2, place), smoothstep(0.82, 0.93, place))
      const tall = (0.055 + 0.05 * k) * (0.55 + 0.8 * hash(id * 7.1, k * 5 + 4)) * grove + 0.03 * (1 - grove) * (k === 0 ? 1 : 0)
      const foot = LAKE + 0.01 + 0.03 * smoothstep(0.55, 0, place) + 0.05 * smoothstep(0.78, 1, place)
      const up = (h - foot) / max(tall, 0.001)
      const tier = fract(up * (5 + k))
      const reach = tall * 0.21 * (1 - up) * (0.55 + 0.75 * (1 - tier)) + 0.0011
      const off = x - at
      const isTree = up > -0.1 && up < 1 && abs(off) < reach && tall > 0.012
      shade = isTree ? 1 : shade
      rim = isTree ? smoothstep(0.45, 0.95, off / reach) * grove : rim
    }
  }
  pink = mix(pink, 0.75 * rim, shade)
  blue = mix(blue, 0.09 + 0.1 * rim, shade)
  yellow = mix(yellow, 0.35 * rim, shade)
  mist = mist * (1 - shade)

  // The lake holds all this a little darker, cut by ripples, with a bright line at the shore.
  const deep = clamp((LAKE - y) / LAKE, 0, 1)
  const cut = isLake ? 0.8 - 0.4 * deep : 1
  const isShore = y < LAKE && y > LAKE - 0.004
  return vec4(isShore ? 0.5 : pink * cut, isShore ? 0.5 : blue * cut + (isLake ? 0.1 : 0), isShore ? 0.1 : yellow * cut, isLake ? 0 : mist)
})

// The mist, and the glitter on the water.
const drift = buffer({ scale: 0.2, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  const roll = 0.6 * noise(x * 1.9 + time * 0.045, y * 8 + time * 0.012) + 0.4 * noise(x * 4.3 - time * 0.03, y * 15 + 7)
  const deep = max(LAKE - y, 0)
  const ripple = noise(x * 7 / (0.25 + deep * 4), y * 190 / (0.5 + deep * 8) + time * 0.7)
  return vec4(smoothstep(0.4, 0.75, roll), ripple, 0, 1)
})

const TAU = 6.2832
// One ink's dots: round where there is little of it, meeting at the corners halfway, and round
// holes where it is nearly solid.
const screen = (x: number, y: number, c: number, s: number, pitch: number, amount: number, soft: number) => {
  const u = ((x * c + y * s) / pitch) * TAU
  const v = ((y * c - x * s) / pitch) * TAU
  const spot = 0.5 + 0.25 * (cos(u) + cos(v))
  return smoothstep(-soft, soft, spot - (1 + soft - amount * (1 + 2 * soft)))
}

const print = picture(p => {
  const x = p.point.x
  const y = p.point.y
  // The plates wander a point or so apart, and a press knocks them further.
  let knock = 0
  let swell = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    swell = swell + here * exp(-(dx * dx + dy * dy) / 11000)
    knock = knock + finger.down * exp(-finger.age * 1.7) * cos(finger.age * 7.5) * smoothstep(0, 0.12, finger.age)
  }
  const wander = 0.7 * sin(time * 0.23)
  const slip = 11 * knock
  const at1 = vec2((x - 2.1 - wander - slip) / size.x, (y + 1.2 + slip * 0.5) / size.y)
  const at2 = vec2((x + 1.7 + slip * 0.8) / size.x, (y - 1.4 + wander + slip * 0.35) / size.y)
  const at3 = vec2((x + 0.6 - slip * 0.3) / size.x, (y + 2 - slip) / size.y)
  const u = x / size.x
  const v = y / size.y

  // Water bends what it shows, and mist lightens what it covers.
  const air = drift.sample(vec2(u, v))
  const isLake = v < LAKE
  const sway = isLake ? ((air.y - 0.5) * 9 * (0.3 + (LAKE - v) * 6)) / size.x : 0
  const a = plates.sample(vec2(at1.x + sway, at1.y))
  const b = plates.sample(vec2(at2.x + sway, at2.y))
  const c = plates.sample(vec2(at3.x + sway, at3.y))
  const fog = air.x * b.w
  const wide = size.x / size.y
  const sx = (u - SUN_AT) * wide
  const sy = v - SUN_UP
  const isSun = sx * sx + sy * sy < SUN * SUN
  const breath = isSun ? 0.2 * sin(time * 0.35 + sy * 14) : 0
  const calm = 1 - 0.5 * smoothstep(0.24, 0.44, u) * smoothstep(0.89, 0.73, u)
  const path = isLake ? exp(-abs(sx) / (0.07 + (LAKE - v) * 0.5)) * smoothstep(0.56, 0.72, air.y) : 0

  let pink = a.x + 0.34 * fog + path * 0.8
  let blue = b.y + 0.22 * fog - path * 0.4
  let yellow = c.z + breath + path * 0.7
  // Stars: a few dots of yellow, each its own whole dot.
  const gx = floor(x / 15)
  const gy = floor(y / 15)
  const s = hash(gx * 1.3, gy * 2.9)
  const ox = x - (gx + 0.3 + 0.4 * fract(s * 91)) * 15
  const oy = y - (gy + 0.3 + 0.4 * fract(s * 57)) * 15
  const isSky = v > 0.72 && s > 0.963 && !isSun
  const star = isSky ? smoothstep(2.3, 1.2, sqrt(ox * ox + oy * oy) / (0.55 + 0.55 * fract(s * 733))) * (0.6 + 0.4 * sin(time * 1.1 + s * 700)) : 0

  pink = clamp(pink * calm + 0.3 * swell, 0, 1)
  blue = clamp(blue * calm + 0.24 * swell, 0, 1)
  yellow = clamp(yellow * calm + 0.16 * swell, 0, 1)

  // The three screens, at 15, 75, and 0 degrees.
  const pitch = 8
  const soft = 2.1 * (p.px / pitch)
  const inkP = screen(x, y, 0.9659, 0.2588, pitch, pink, soft)
  const inkB = screen(x, y, 0.2588, 0.9659, pitch, blue, soft)
  const inkY = max(screen(x, y, 1, 0, pitch, yellow, soft), star * calm)

  // Ink takes to paper unevenly: a mottle in the solids and a few bare flecks.
  const tooth = noise(x * 0.55, y * 0.55)
  const flecks = hash(floor(x / 2) + 3, floor(y / 2) + 11)
  const take = (0.86 + 0.14 * smoothstep(0.2, 0.6, tooth)) * (flecks > 0.987 ? 0.45 : 1)
  const iP = inkP * take
  const iB = inkB * take
  const iY = inkY * take

  // Black paper, then the inks, each lightening what is under it.
  const fiber = (tooth - 0.5) * 0.014
  const r = 1 - (1 - (0.047 + fiber)) * (1 - 0.98 * iP) * (1 - 0.1 * iB) * (1 - 0.96 * iY)
  const g = 1 - (1 - (0.043 + fiber)) * (1 - 0.23 * iP) * (1 - 0.4 * iB) * (1 - 0.7 * iY)
  const bl = 1 - (1 - (0.075 + fiber)) * (1 - 0.38 * iP) * (1 - 0.88 * iB) * (1 - 0.1 * iY)
  const dim = 1 - 0.24 * smoothstep(0.26, 0.4, u) * smoothstep(0.88, 0.76, u)
  return vec4(r * dim, g * dim, bl * dim, 1)
})

export default shader({ fps: 30, passes: [plates, drift, print] })

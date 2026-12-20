// Jellyfish Live. Deep water at night, and jellyfish rising through it at three distances, each
// lit from inside: a clear bell with ribs and a bright heart, pulsing as it swims, trailing long
// tentacles that ripple behind it. Faint shafts of light come down from the surface, and the water
// is full of sea sparkle, the plankton that glows when it is disturbed: a few specks wink on their
// own, they all light up around a pointer, and a press sends a ring of light out through them and
// makes every jellyfish flare.
// A small buffer and a picture. "touch" works out what the pointers do on a coarse grid, which is
// read smoothly. Each distance is cut into lanes with one jellyfish to a lane, so a pixel asks
// about three of them and no more, and the far ones, too small to show it, are drawn more simply.
import { abs, buffer, clamp, cos, exp, floor, fract, max, min, picture, pointers, shader, sin, size, sqrt, time, vec2, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The three distances, far to near. lane: how wide a lane is, and big: how wide a bell is, both in
// thousandths of the window's height. pace: how fast they rise. light: how much of it gets here.
type Shoal = { lane: number; big: number; pace: number; light: number; seed: number; isFar: boolean }
const SHOALS: Shoal[] = [
  { lane: 230, big: 34, pace: 9, light: 0.34, seed: 17, isFar: true },
  { lane: 370, big: 66, pace: 13, light: 0.7, seed: 41, isFar: false },
  { lane: 610, big: 118, pace: 17, light: 1, seed: 73, isFar: false },
]

// What the pointers do here: how much they wake the sparkle (x), the ring a press sends out (y),
// and how hard everything flares just after one (z).
const touch = buffer({ scale: 0.1, float: 16, filter: 'linear' }, p => {
  const unit = size.y / 1000
  const x = (p.uv.x * size.x) / unit
  const y = (p.uv.y * size.y) / unit
  let near = 0
  let ring = 0
  let flash = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    const d2 = dx * dx + dy * dy
    near = max(near, here * exp(-d2 / 26000))
    const d = sqrt(d2) - finger.age * 520
    ring = max(ring, finger.down * exp(-finger.age * 1.2) * exp(-(d * d) / 3600))
    flash = max(flash, finger.down * max(1 - finger.age / 1.4, 0))
  }
  return vec4(near, ring, flash, 1)
})

const sea = picture(p => {
  const unit = size.y / 1000
  const x = p.point.x / unit
  const y = p.point.y / unit
  const deep = 1 - p.point.y / size.y
  const felt = touch.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  const near = felt.x
  const ring = felt.y
  const flash = felt.z

  // The water: blue near the surface, almost black below, with slow shafts of light from above.
  const shaft = max(sin(x * 0.006 + y * 0.0026 + time * 0.07), 0)
  const beam = shaft * shaft * (1 - deep) * (1 - deep) * 0.05
  let r = 0.006 + 0.018 * (1 - deep) + beam * 0.3
  let g = 0.02 + 0.075 * (1 - deep) + beam * 0.8
  let b = 0.06 + 0.16 * (1 - deep) + beam

  for (const shoal of SHOALS) {
    const lane = floor(x / shoal.lane)
    const pick = hash(lane + 3, shoal.seed)
    const other = fract(pick * 57.3)
    const big = shoal.big * (0.8 + 0.4 * other)
    // Its place: the middle of its lane, swaying a little, rising and coming round again.
    const beatAt = time * (0.85 + 0.5 * other) + pick * 30
    const squeeze = 0.5 + 0.5 * sin(beatAt)
    const tall = 1000 + big * 9
    const cx = (lane + 0.5) * shoal.lane + shoal.lane * 0.12 * sin(time * 0.17 + pick * 40)
    const cy = fract(pick * 7.1 + (time * shoal.pace) / tall) * tall - big * 5 + big * 0.26 * (squeeze - 0.5)
    const u = x - cx
    const v = y - cy
    const wide = big * (1 - 0.15 * squeeze)
    const high = big * 0.74 * (1 + 0.13 * squeeze)

    // The bell: a dome, cut off a little below its widest. Clear in the middle, bright at the rim,
    // ribbed, with a heart that glows in another color.
    const nu = u / wide
    const nv = v > 0 ? v / high : v / (high * 0.3)
    const shell = nu * nu + nv * nv
    const inside = clamp((1 - shell) * 9, 0, 1)
    let body = inside * (0.2 + 0.62 * shell * shell)
    if (!shoal.isFar) {
      const span = sqrt(max(1 - nv * nv, 0.04))
      const rib = cos((nu / span) * 11)
      body = inside * (0.14 + 0.62 * shell * shell + 0.16 * rib * rib * (1 - shell) + (v > 0 ? 0.12 * nv : 0))
    }
    const hu = u / (wide * 0.46)
    const hv = (v - high * 0.34) / (high * 0.3)
    const core = 1 + (hu * hu + hv * hv) * 0.9
    const heart = inside / (core * core)
    const edge = 1 + max(shell - 1, 0) * 1.5
    const aura = ((1 - inside) * 0.2) / (edge * edge)

    // Under it: four tentacles that ripple as it pulses, thinning out toward their ends, and a
    // frilled arm down the middle. The tentacles move in two pairs.
    const below = -v / big
    const long = 2.4 + 1.6 * other
    const swing = (big * 0.16 * below) / (1 + below * 0.4)
    const one = swing * sin(below * 3.2 - beatAt)
    const two = shoal.isFar ? -one : swing * sin(below * 2.7 - beatAt + 2.1)
    const taper = 1 - 0.3 * min(below / long, 1)
    const thin = big * 0.022 + 0.9
    const spread = wide * 0.82 * taper
    const strands = max(1 - abs(u + spread - one) / thin, 0) + max(1 - abs(u + spread * 0.34 - two) / thin, 0) + max(1 - abs(u - spread * 0.34 - one) / thin, 0) + max(1 - abs(u - spread - two) / thin, 0)
    const frill = shoal.isFar ? 0 : max(1 - abs(u - two * 0.6) / (big * 0.1 * max(1 - below / 1.5, 0) + 0.5), 0)
    const trail = below > 0.02 && below < long ? (1 - below / long) * (strands * 0.55 + frill * frill * 0.4 * (below < 1.5 ? 1 : 0)) : 0

    // Its color: aqua, violet, rose, or sea green, and the heart warmer than the bell.
    const hue = floor(other * 4)
    const cr = hue < 1 ? 0.2 : hue < 2 ? 0.62 : hue < 3 ? 1 : 0.3
    const cg = hue < 1 ? 0.88 : hue < 2 ? 0.42 : hue < 3 ? 0.42 : 1
    const cb = hue < 1 ? 1 : hue < 2 ? 1 : hue < 3 ? 0.76 : 0.72
    const on = pick > 0.22 ? shoal.light * (1 + 0.5 * near + 1.2 * flash + ring) : 0
    const glow = on * (body + aura + trail)
    r = r + cr * glow + on * heart * (0.5 + 0.5 * cb)
    g = g + cg * glow + on * heart * (0.35 + 0.4 * cr)
    b = b + cb * glow + on * heart * (0.3 + 0.5 * cg)
  }

  // Sea sparkle: one speck to a patch of water, drifting down. A few wink by themselves; near a
  // pointer, or as a ring passes, they all light.
  const sx = x + time * 5
  const sy = y + time * 9
  const patchX = floor(sx / 26)
  const patchY = floor(sy / 26)
  const speck = hash(patchX * 17 + 11, patchY * 29 + 7)
  const ox = sx - (patchX + 0.12 + 0.76 * fract(speck * 13.7)) * 26
  const oy = sy - (patchY + 0.12 + 0.76 * fract(speck * 47.3)) * 26
  const wink = max(sin(time * (0.4 + speck) + speck * 60), 0)
  const awake = (speck > 0.55 ? 0.05 : 0) + 0.5 * wink * wink * wink * wink * wink * wink + (1.5 * near + 1.8 * ring) * (fract(speck * 91.7) > 0.3 ? 0.55 + 0.45 * sin(time * 7 + speck * 30) : 0.05)
  const mote = 1 + (ox * ox + oy * oy) / (1.6 + 2.6 * speck)
  const dot = awake / (mote * mote)
  r = r + dot * 0.3
  g = g + dot * 0.85
  b = b + dot

  // A wash of light where the pointer is and where a ring passes; bright light rolls off instead
  // of clipping, and the corners fall away.
  g = g + 0.03 * near + 0.05 * ring
  b = b + 0.05 * near + 0.07 * ring
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const frame = 1 - 0.6 * (ex * ex + ey * ey)
  return vec4((1 - exp(-r * 1.5)) * frame, (1 - exp(-g * 1.5)) * frame, (1 - exp(-b * 1.5)) * frame, 1)
})

export default shader({ fps: 30, passes: [touch, sea] })

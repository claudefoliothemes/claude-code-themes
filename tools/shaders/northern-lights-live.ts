// Northern Lights Live. Three curtains of aurora hang over snowy peaks, a pine forest and a
// frozen lake: green through their height, pink along the lower edge, violet where the rays thin
// out at the top. They sway in slow S-curves and their rays drift along them, and the lake holds
// the whole sky upside down. Every pointer pushes the curtains aside and makes them flare, and a
// press sends a surge of light out through them.
// One pass, plain numbers. The lake is the same sky read upside down, so a pixel of ice costs
// the same as a pixel of sky.
import { abs, clamp, exp, floor, fract, max, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
// Smooth noise along a line.
const along = (x: number, seed: number) => {
  const i = floor(x)
  const f = fract(x)
  return mix(hash(i, seed), hash(i + 1, seed), f * f * (3 - 2 * f))
}
// A zigzag from 0 to 1 and back, for ridges with sharp peaks.
const peaks = (a: number) => abs(fract(a) - 0.5) * 2

const lights = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y
  const horizon = h * 0.24
  const below = horizon - y
  const lake = below > 0 ? 1 : 0

  // What the pointers do here: push the curtains sideways, make them flare, and a press's surge.
  let near = 0
  let wave = 0
  let push = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d2 = dx * dx + dy * dy
    const pull = here * exp(-d2 / 50000)
    near = max(near, pull)
    push = push + dx * pull * 0.35
    wave = max(wave, finger.down * exp(-finger.age * 1.1) * clamp(1 - abs(sqrt(d2) - finger.age * 520) / 90, 0, 1))
  }

  // Where to look: straight at the sky above the shore, upside down in the ice below it.
  const sx = x + push + lake * 2 * sin(y * 0.4 + time * 0.6)
  const v = lake > 0.5 ? below * 1.5 : -below
  const up = v / (h - horizon)

  // Night sky, a little lighter and greener low down, with stars in two sizes.
  const low = exp(-up * 3)
  let red = 0.01 + 0.02 * low
  let green = 0.025 + 0.07 * low
  let blue = 0.07 + 0.1 * low
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const sc = floor(sx / 40)
  const sr = floor(v / 40)
  const sp = hash(sc + 1, sr + 5)
  const sdx = sx - (sc + 0.15 + 0.7 * fract(sp * 13.7)) * 40
  const sdy = v - (sr + 0.15 + 0.7 * fract(sp * 47.3)) * 40
  const star = (sp > 0.5 ? 1 : 0) * clamp(0.6 + 1.2 * fract(sp * 91.1) - sqrt(sdx * sdx + sdy * sdy) * 0.9, 0, 1) * (0.55 + 0.35 * sin(time * (0.4 + sp) + 60 * sp))
  red = red + star * 0.9
  green = green + star * 0.95
  blue = blue + star

  // One curtain: a lower edge that sways in an S-curve, light that fades upward along rays of
  // uneven height, and patches that brighten and dim along its length.
  const curtain = (base0: number, sway: number, k1: number, s1: number, k2: number, s2: number, tall: number, seed: number, gain: number) => {
    const base = h * (base0 + sway * sin(sx * k1 + time * s1) + sway * 0.5 * sin(sx * k2 - time * s2 + seed))
    const above = v - base
    const rays = 0.4 + 0.6 * along(sx / 11 + time * 0.25 + 2 * sin(sx * 0.004 + time * 0.1), seed)
    const patch = 0.5 + 0.5 * sin(sx * 0.006 + time * 0.17 + seed * 2)
    const height = h * tall * (0.5 + 0.7 * rays)
    const body = above > 0 ? exp(-above / height) : exp(above / (h * 0.02))
    const glow = body * rays * (0.35 + 0.65 * patch) * gain * (1 + 1.2 * near + 1.6 * wave)
    const hem = above > 0 ? exp(-above / (h * 0.028)) : 1
    const top = clamp(above / (height * 1.7), 0, 1)
    red = red + glow * (0.1 + 0.6 * hem + 0.3 * top)
    green = green + glow * (1 - 0.45 * hem - 0.55 * top)
    blue = blue + glow * (0.38 + 0.3 * hem + 0.5 * top)
  }
  curtain(0.42, 0.06, 0.0035, 0.11, 0.009, 0.07, 0.24, 3, 0.8)
  curtain(0.3, 0.05, 0.0028, -0.08, 0.011, 0.05, 0.2, 7, 0.55)
  curtain(0.56, 0.07, 0.0042, 0.06, 0.007, 0.09, 0.2, 13, 0.4)

  // Mountains: a far range and a nearer one, snow on their upper slopes, the side that faces
  // the lights a little brighter and greener.
  const far = h * (0.07 + 0.1 * peaks(sx * 0.0016 + 0.2) + 0.03 * peaks(sx * 0.0071 + 0.1))
  paint(0.05, 0.085, 0.13, clamp(far - v + 0.5, 0, 1))
  const ridge = h * (0.035 + 0.1 * peaks(sx * 0.0023 + 0.65) + 0.04 * peaks(sx * 0.0061 + 0.6) + 0.012 * peaks(sx * 0.023))
  const facing = fract(sx * 0.0061 + 0.6) < 0.5 ? 1 : 0.5
  const snow = smoothstep(0.45, 0.8, v / ridge) * facing
  paint(mix(0.02, 0.2, snow), mix(0.035, 0.36, snow), mix(0.06, 0.36, snow), clamp(ridge - v + 0.5, 0, 1))

  // The forest along the shore: a row of pines, each a point, of uneven height.
  const tree = floor(sx / 19)
  const pine = h * (0.016 + (0.03 + 0.06 * hash(tree, 91)) * (1 - peaks(sx / 19 + 0.5)))
  paint(0.006, 0.018, 0.024, clamp(pine - v + 0.5, 0, 1))

  // The frozen lake: the reflection is dimmer and a little streaked.
  if (lake > 0.5) {
    const keep = 0.55 * (0.86 + 0.14 * sin(y * 0.55 + 3 * sin(x * 0.01)))
    red = red * keep + 0.008 + wave * 0.03
    green = green * keep + 0.016 + wave * 0.05
    blue = blue * keep + 0.03 + wave * 0.05
  }
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [lights] })

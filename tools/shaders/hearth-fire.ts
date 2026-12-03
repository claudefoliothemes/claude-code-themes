// Hearth Fire. A wide fire burning along the foot of the window: tongues of flame rise and lick
// over dark logs with glowing edges, sparks climb and die, and the brick behind warms and dims
// with the flames. Every pointer stokes the fire under itself, more while pressed.
// Two passes. "sparks" is a tiny table of where every spark is, worked out once a frame. The
// flames are two layers of smooth noise sliding upward, slowly enough that nothing flashes.
import {
  abs, buffer, clamp, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
// Smooth noise: the hash at whole places, blended between them.
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = fract(x)
  const fy = fract(y)
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ux), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux), uy)
}

// One texel a spark: where it is, in points, and how bright. Each rises from the fire in a lane
// of its own, swaying, fades as it climbs, and starts again.
const SPARKS = 12
const sparks: Buffer = buffer({ size: [SPARKS, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const seed = hash(n + 3, 17)
  const life = fract(time * (0.07 + 0.06 * seed) + seed * 7)
  const sx = size.x * fract(seed * 5.3 + 0.13 * floor(time * (0.07 + 0.06 * seed) + seed * 7)) + 30 * sin(life * 9 + seed * 20)
  const sy = size.y * (0.16 + 0.62 * life)
  return vec4(sx, sy, (1 - life) * (1 - life), 1)
})

const fire = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y

  // How much the pointers stoke the fire here.
  let stoke = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    stoke = max(stoke, here * (0.5 + 0.5 * finger.down) * exp(-(dx * dx) / 30000))
  }

  // The flames: taller in some places than others, and taller where stoked. Two layers of noise
  // slide upward; the slower, larger one shapes the tongues and the smaller one frays their edges.
  const tallHere = 0.3 + 0.1 * sin(x * 0.006 + 1) + 0.06 * sin(x * 0.017 + 4) + 0.16 * stoke
  const rise = y / (h * tallHere)
  const big = noise(x / 110, y / 150 - time * 0.55)
  const fine = noise(x / 42 + 7, y / 60 - time * 0.9)
  const heat = clamp(1.15 - rise + (big - 0.5) * 1.1 + (fine - 0.5) * 0.35, 0, 1.6)
  const flame = smoothstep(0.18, 0.5, heat)

  // The wall behind: dark brick in courses, warmed by the fire and dimmer higher up.
  const course = floor(y / 44)
  const along = x + (fract(course * 0.5) > 0.25 ? 60 : 0)
  const mortar = fract(y / 44) < 0.09 || fract(along / 120) < 0.035 ? 1 : 0
  const brick = 0.75 + 0.25 * hash(floor(along / 120), course)
  const pulse = 0.82 + 0.18 * noise(time * 0.7, 3)
  const warm = exp(-y / (h * 0.5)) * pulse * (1 + 0.5 * stoke)
  let red = (0.05 + 0.3 * warm) * brick * (1 - 0.45 * mortar)
  let green = (0.02 + 0.1 * warm) * brick * (1 - 0.45 * mortar)
  let blue = (0.03 + 0.03 * warm) * brick * (1 - 0.45 * mortar)

  // Logs across the foot of the fire: long bars with round ends, each lying at a slight tilt,
  // charred dark, with a glowing top edge and cracks of ember that brighten and dim.
  const lane = 430
  const slot = floor(x / lane + 0.3)
  const lx = (fract(x / lane + 0.3) - 0.5) * lane
  const tilt = (hash(slot, 5) - 0.5) * 0.14
  const girth = 24 + 8 * hash(slot, 9)
  const ly = y - h * 0.035 - girth * 0.5 - lx * tilt
  const past = max(abs(lx) - 165, 0)
  const edge = sqrt(past * past + ly * ly) - girth
  const log = clamp(-edge, 0, 1)
  const topGlow = smoothstep(0.25, 1, ly / girth)
  const crack = smoothstep(0.66, 0.74, noise(x / 44 + slot * 9, ly / 4)) * (0.45 + 0.55 * noise(x / 60, time * 0.6 + slot))
  const ember = clamp(topGlow * 0.55 + crack * 0.9, 0, 1)
  red = mix(red, 0.1 + 0.85 * ember, log)
  green = mix(green, 0.05 + 0.3 * ember, log)
  blue = mix(blue, 0.035 + 0.03 * ember, log)

  // Flame colour by heat: deep red at the edge, orange, yellow, near white at the heart. The
  // flames burn in front of the logs, thin enough there that the logs show through.
  const fr = clamp(heat * 2.2, 0, 1)
  const fg = clamp(heat * 1.5 - 0.35, 0, 1)
  const fb = clamp(heat * 1.4 - 0.95, 0, 1)
  const cover = flame * (1 - 0.6 * log)
  red = mix(red, fr, cover)
  green = mix(green, fg, cover)
  blue = mix(blue, fb * 0.8, cover)
  // A soft glow above the flame tips.
  const glow = 0.3 * exp(-max(rise - 1, 0) * 2.2) * pulse
  red = red + glow
  green = green + glow * 0.42
  blue = blue + glow * 0.08

  // Sparks, from the table.
  let spark = 0
  for (const n of range(SPARKS)) {
    const at = sparks.at(vec2(n, 0))
    const dx = x - at.x
    const dy = y - at.y
    spark = max(spark, at.z * clamp(1.3 - sqrt(dx * dx + dy * dy) / 3.2, 0, 1))
  }
  red = red + spark
  green = green + spark * 0.7
  blue = blue + spark * 0.25
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [sparks, fire] })

// Neon Grid. A wireframe floor rolls toward you under a striped sun and a ridge of dark
// mountains, in pink, violet and cyan. Every pointer dents the grid like a weight on a sheet, more
// while pressed, and the lines spring back when it leaves.
// One pass, plain numbers, cheap on any GPU.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const grid = picture(p => {
  const w = size.x
  const h = size.y
  const horizon = h * 0.44

  // A pointer dents the picture: the grid is read from a little further out around it.
  let x = p.point.x
  let y = p.point.y
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = p.point.x - finger.at.x
    const dy = p.point.y - finger.at.y
    const d2 = dx * dx + dy * dy
    const dent = here * (26 + 26 * finger.down) * exp(-d2 / 16000) / sqrt(d2 + 900)
    x = x + dx * dent
    y = y + dy * dent
  }

  let red = 0
  let green = 0
  let blue = 0
  if (y >= horizon) {
    // The sky: violet overhead, hot pink at the horizon, with a few stars high up.
    const up = clamp((y - horizon) / (h - horizon), 0, 1)
    red = mix(0.78, 0.07, smoothstep(0, 0.75, up))
    green = mix(0.16, 0.02, smoothstep(0, 0.6, up))
    blue = mix(0.5, 0.2, smoothstep(0, 1, up))
    const sx = floor(x / 52)
    const sy = floor(y / 52)
    const sdx = x - (sx + 0.2 + 0.6 * hash(sx, sy)) * 52
    const sdy = y - (sy + 0.2 + 0.6 * hash(sy + 3, sx)) * 52
    const star = hash(sx + 9, sy + 4) > 0.8 && up > 0.45 ? clamp(1.3 - sqrt(sdx * sdx + sdy * sdy), 0, 1) : 0
    red = red + star * 0.8
    green = green + star * 0.7
    blue = blue + star * 0.9

    // The sun: yellow at the top, pink at the foot, cut by bands that widen toward the horizon and
    // slide slowly down.
    const sunR = min(w, h) * 0.27
    const dx = x - w * 0.5
    const dy = y - (horizon + sunR * 0.42)
    const sunAt = sqrt(dx * dx + dy * dy)
    const inSun = clamp(sunR - sunAt, 0, 1)
    const level = clamp((dy + sunR) / (2 * sunR), 0, 1)
    const band = fract((1 - level) * 7 + time * 0.06)
    const cut = level < 0.55 && band < 0.22 + 0.5 * (0.55 - level) ? 1 : 0
    const sun = inSun * (1 - cut)
    red = mix(red, 1, sun)
    green = mix(green, mix(0.22, 0.86, level), sun)
    blue = mix(blue, mix(0.56, 0.3, level), sun)
    const halo = 0.3 * exp(-max(sunAt - sunR, 0) / (sunR * 0.5))
    red = red + halo
    green = green + halo * 0.3
    blue = blue + halo * 0.6

    // Mountains: two jagged ridges in front of the sun, the near one darker, both rim-lit in cyan.
    const ridge = (scale: number, tall: number, seed: number, dark: number) => {
      const t = x / scale + seed
      const peak = abs(fract(t) - 0.5) * 2
      const top = horizon + tall * (0.35 + 0.65 * hash(floor(t), seed)) * (1 - peak) * (0.5 + 0.5 * hash(floor(t * 2), seed + 1)) + 4
      const under = clamp(top - y + 0.5, 0, 1)
      const rim = clamp(1 - abs(top - y) / 2.2, 0, 1)
      red = mix(red, 0.09 * dark, under) + rim * 0.1
      green = mix(green, 0.03 * dark, under) + rim * 0.75 * dark
      blue = mix(blue, 0.2 * dark, under) + rim * 0.9 * dark
    }
    ridge(190, h * 0.16, 3.1, 0.7)
    ridge(120, h * 0.1, 8.4, 1)
  } else {
    // The floor, in perspective: lines across roll toward you, lines away meet at the horizon.
    const t = max((horizon - y) / horizon, 0.0008)
    const away = 1 / t
    const side = (x - w * 0.5) / t
    const cell = w * 0.085
    // How far this pixel is from the nearest line, in points on screen.
    const acrossGap = abs(fract(side / cell + 0.5) - 0.5) * cell * t
    const alongGap = abs(fract(away * 1.6 - time * 0.55 + 0.5) - 0.5) / 1.6 * t * t * horizon
    const gap = min(acrossGap, alongGap)
    const line = clamp(1.6 - gap, 0, 1)
    const bloom = exp(-gap / 7) * 0.5
    // Lines are cyan up close and turn pink toward the horizon, where they also thin out.
    const far = smoothstep(0.02, 0.5, t)
    const lit = (line + bloom) * smoothstep(0.004, 0.06, t)
    red = 0.07 + 0.2 * (1 - far) + lit * mix(1, 0.25, far)
    green = 0.02 + lit * mix(0.25, 0.9, far)
    blue = 0.14 + 0.12 * (1 - far) + lit * mix(0.8, 1, far)
    // The sun's reflection: a pink sheen down the middle of the floor.
    const sheen = 0.22 * exp(-abs(x - w * 0.5) / (w * 0.14)) * (1 - far)
    red = red + sheen
    blue = blue + sheen * 0.5
  }
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [grid] })

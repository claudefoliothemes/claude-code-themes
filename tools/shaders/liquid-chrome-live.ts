// Liquid Chrome Live. A pool of black liquid metal in a dark studio, folding over itself very
// slowly. It has no color of its own: everything seen in it is a reflection, of a tall softbox up
// to the left, a thin cold tube below, a warm panel off to the right, and otherwise the dark. Where
// it turns steeply away it picks up the thin colors of oil on water. The metal lies calmer behind
// the chat and folds more toward the edges. A pointer pushes a dent into it and the metal wells up
// around the finger, and a press drops a weight in and sends ripples out across the whole pool.
// A buffer and a picture. "metal" works out how high the surface stands and which way it slopes; the
// picture is one reflection, looked up by the slope.
import { abs, buffer, clamp, cos, exp, fract, max, min, mix, picture, pointers, pow, shader, sin, size, smoothstep, sqrt, tanh, time, vec2, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// How high the metal stands: a long swell bent round itself four times, each time more finely.
const swell = (x: number, y: number) => {
  let a = x * 1.9 + y * 1.15 + 1.7
  let b = y * 2.5 - x * 1.05 + 0.4
  for (const i of [1, 2, 3, 4]) {
    a = a + (0.72 / i) * sin(i * 1.45 * b + time * 0.05 * (i + 1) + i * 2.1)
    b = b + (0.66 / i) * sin(i * 1.3 * a - time * 0.043 * (i + 1) + i * 4.4)
  }
  return 0.55 * sin(a * 1.9) + 0.45 * sin(b * 1.7 + a * 0.6)
}

// x and y: the slope across and up. z: the height.
const metal = buffer({ scale: 0.7, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  const e = 0.004
  const h = swell(x, y)
  const calm = 0.4 + 0.6 * smoothstep(0.1, 0.42, abs(p.uv.x - 0.56) + 0.25 * abs(y - 0.5))
  let sx = ((swell(x + e, y) - h) / e) * 0.16 * calm
  let sy = ((swell(x, y + e) - h) / e) * 0.16 * calm
  // However hard it folds, it never stands on edge.
  const steep = sqrt(sx * sx + sy * sy) + 0.0001
  const ease = (1.25 * tanh(steep * 0.8)) / steep
  sx = sx * ease
  sy = sy * ease

  for (const finger of pointers) {
    const here = clamp(finger.age / 0.5, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy) + 0.0001
    // A dent with a lip raised round it.
    const r = far / 0.075
    const dent = here * 1.5 * r * (1.7 - r * r) * exp(-r * r * 0.9)
    // Rings from a press, running out and dying down.
    const front = far - finger.age * 0.42
    const wave = finger.down * exp(-finger.age * 1.1) * exp(-front * front * 55) * sin(front * 75) * 1.15 * smoothstep(0, 0.05, far)
    sx = sx + ((dent + wave) * dx) / far
    sy = sy + ((dent + wave) * dy) / far
  }
  return vec4(sx, sy, h, 1)
})

const studio = picture(p => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const wide = size.x / size.y
  const m = metal.sample(vec2(u, v))
  // How fast the slope turns from here to the next pixels: a fold too tight to show is blurred
  // rather than broken up into dashes.
  const mr = metal.sample(vec2(u + 1.5 / size.x, v))
  const mu = metal.sample(vec2(u, v + 1.5 / size.y))
  const tight = abs(mr.x - m.x) + abs(mr.y - m.y) + abs(mu.x - m.x) + abs(mu.y - m.y)

  // The surface's normal, and the way a look straight down bounces off it, bent a little by where
  // on the pool this is, as it would be from a camera close by.
  const nz = 1 / sqrt(1 + m.x * m.x + m.y * m.y)
  const nx = -m.x * nz
  const ny = -m.y * nz
  const rx = 2 * nx * nz + (u - 0.5) * 0.34 * wide * 0.6
  const ry = 2 * ny * nz + (v - 0.5) * 0.3
  const rz = 2 * nz * nz - 1

  // The studio. Panels of light hang all round it, each with one hard edge from which it falls off
  // into the dark, so every fold carries a bright line with a soft side.
  const key = ry * 1.05 - rx * 0.62 + 0.34
  const step1 = fract(key)
  const soft = min(0.03 + 0.06 * (1 - nz) + 1.6 * tight, 0.9)
  const thin = 1 / (1 + 5 * max(tight - 0.12, 0))
  const white = thin * smoothstep(0, soft, step1) * (0.8 * pow(1 - step1, 2.3) + 0.45 * pow(1 - step1, 14)) * (0.4 + 0.75 * smoothstep(-0.9, 0.7, ry - rx * 0.4))
  const low = 0.18 - ry * 0.72 - rx * 0.95
  const step2 = fract(low)
  const cold = thin * smoothstep(0, soft, step2) * pow(1 - step2, 5) * 0.8
  // One warm panel off to the right, and the room itself: nearly black, lighter toward its walls.
  const side = rx * 0.95 + ry * 0.25
  const warm = smoothstep(0.5, 0.72, side) * smoothstep(1.02, 0.9, side) * 0.6
  const room = 0.01 + 0.06 * (1 - rz)

  // The white panels hang in front of the others.
  const behind = 1 - min(white * 1.3, 1)
  // The lights are turned down behind the chat, and up at the sides.
  const aside = 0.5 + 0.7 * smoothstep(0.16, 0.4, abs(u - 0.56))
  let r = room * 0.95 + white * 1.04 + behind * (cold * 0.26 + warm * 1.0)
  let g = room * 1.0 + white * 1.08 + behind * (cold * 0.44 + warm * 0.52)
  let b = room * 1.35 + white * 1.15 + behind * (cold * 1.1 + warm * 0.52)

  // Oil on water: a film whose color turns with the angle, strongest where the metal is steep.
  const steep = 1 - nz
  const film = steep * 2.2 + m.z * 0.22 + (u + v) * 0.25 + time * 0.012
  const tint = smoothstep(0.02, 0.4, steep) * (1 - 0.45 * min(white, 1))
  const fr = 0.5 + 0.5 * cos(6.283 * film)
  const fg = 0.5 + 0.5 * cos(6.283 * (film + 0.36))
  const fb = 0.5 + 0.5 * cos(6.283 * (film + 0.68))
  const light = max(r, max(g, b))
  r = mix(r, light * (0.35 + 0.85 * fr), tint * 0.75) + tint * fr * 0.05
  g = mix(g, light * (0.35 + 0.85 * fg), tint * 0.75) + tint * fg * 0.035
  b = mix(b, light * (0.35 + 0.85 * fb), tint * 0.75) + tint * fb * 0.08

  // Polished: the grays sink and the lights come up.
  r = r * (0.5 + 0.85 * r)
  g = g * (0.5 + 0.85 * g)
  b = b * (0.52 + 0.85 * b)

  // The hollows are darker, a grain too fine to see keeps the darks from banding, and the corners
  // fall away.
  const hollow = (0.72 + 0.28 * smoothstep(-0.8, 0.5, m.z)) * aside
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.012
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = (1 - 0.7 * (ex * ex + ey * ey)) * hollow
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [metal, studio] })

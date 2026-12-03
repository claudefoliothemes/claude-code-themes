// Lantern River. Paper lanterns drift down a dark river on a summer night, as they do at the end
// of Obon: small and far near the horizon, large and close at the foot of the window, each with a
// candle that wavers and a long broken reflection. A moon hangs over the hills and a torii stands
// in the shallows. Every pointer ripples the water and brightens the lanterns near it, and a press
// sends one wide ring out across the river.
// Two passes. "lanterns" is a tiny table of where every lantern is, worked out once a frame. The
// picture works out the sky only above the horizon and the water only below it, so no pixel pays
// for both.
import {
  abs, buffer, clamp, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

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

// One texel a lantern: where its waterline is, in points, how big it is, and how bright its
// candle is just now. Far ones are small, high and slow; near ones large, low and quicker.
const LANTERNS = 10
const lanterns: Buffer = buffer({ size: [LANTERNS, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const depth = fract(n * 0.618 + 0.3 * hash(n + 2, 31))
  const big = 13 + 36 * depth * depth
  const lx = fract(hash(n + 5, 7) + time * (0.004 + 0.012 * depth)) * (size.x + 240) - 120
  const ly = size.y * (0.46 - 0.4 * depth) + 1.5 * depth * sin(time * 0.9 + n * 2.1)
  const candle = 0.84 + 0.16 * sin(time * (1.6 + hash(n, 3)) + n * 1.7)
  return vec4(lx, ly, big, candle)
})
// The paper of each lantern: most are warm cream, some orange, pink, or pale green.
const PAPER = table([
  [1, 0.78, 0.42, 0],
  [1, 0.56, 0.2, 0],
  [1, 0.78, 0.42, 0],
  [1, 0.62, 0.66, 0],
  [1, 0.78, 0.42, 0],
  [0.72, 0.95, 0.6, 0],
  [1, 0.56, 0.2, 0],
  [1, 0.78, 0.42, 0],
  [1, 0.62, 0.66, 0],
  [1, 0.78, 0.42, 0],
])

// 1 inside the torii, 0 outside: two leaning pillars, a tie beam, a short strut, and a top beam
// whose ends lift. u and v are measured in the gate's own height from the middle of its foot.
const torii = (u: number, v: number) => {
  const side = abs(u)
  const pillar = abs(side - (0.34 - 0.05 * v)) < 0.034 && v < 0.9 ? 1 : 0
  const tie = v > 0.62 && v < 0.69 && side < 0.47 ? 1 : 0
  const strut = side < 0.024 && v > 0.69 && v < 0.88 ? 1 : 0
  const lift = 0.3 * u * u
  const top = v > 0.86 + lift && v < 0.97 + lift && side < 0.62 ? 1 : 0
  return max(max(pillar, tie), max(strut, top))
}

const river = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y
  const horizon = h * 0.5
  const mx = w * 0.22
  const mr = min(w, h) * 0.055
  const gateTall = h * 0.3
  const gateFoot = horizon - h * 0.012
  const gu = (x - w * 0.76) / gateTall
  let red = 0
  let green = 0
  let blue = 0
  let wobble = 0
  let near = 0

  if (y >= horizon) {
    // The sky: violet at the horizon, near black overhead, with a few stars.
    const up = (y - horizon) / (h - horizon)
    red = mix(0.13, 0.015, up)
    green = mix(0.1, 0.025, up)
    blue = mix(0.23, 0.08, up)
    const sc = floor(x / 46)
    const sr = floor(y / 46)
    const pick = hash(sc + 1, sr + 5)
    const sdx = x - (sc + 0.2 + 0.6 * fract(pick * 13.7)) * 46
    const sdy = y - (sr + 0.2 + 0.6 * fract(pick * 47.3)) * 46
    const star = (pick > 0.7 ? 1 : 0) * up * clamp(1.2 - sqrt(sdx * sdx + sdy * sdy) / 1.1, 0, 1) * (0.55 + 0.3 * sin(time * (0.4 + pick) + 60 * pick))
    // The moon and its glow.
    const md = sqrt((x - mx) * (x - mx) + (y - h * 0.84) * (y - h * 0.84))
    const moon = clamp(mr - md + 0.5, 0, 1)
    const moonGlow = 0.2 * exp(-max(md - mr, 0) / (mr * 1.5))
    red = mix(red + star * 0.9 + moonGlow * 0.95, 0.98, moon)
    green = mix(green + star * 0.9 + moonGlow * 0.92, 0.95, moon)
    blue = mix(blue + star + moonGlow * 0.8, 0.84, moon)
    // Hills on the far bank, and the torii in front of them.
    const ridge = horizon + h * (0.05 + 0.028 * sin(x * 0.0047 + 1) + 0.012 * sin(x * 0.013 + 4))
    const hill = clamp(ridge - y + 0.5, 0, 1)
    const gate = torii(gu, (y - gateFoot) / gateTall)
    red = mix(mix(red, 0.018, hill), 0.34, gate)
    green = mix(mix(green, 0.026, hill), 0.07, gate)
    blue = mix(mix(blue, 0.055, hill), 0.06, gate)
  }

  if (y < horizon) {
    // 0 at the horizon, 1 at the foot of the window.
    const close = 1 - y / horizon
    // What the pointers do to the water here: small waves around each, a ring from a press, and
    // more light for the lanterns nearby. Rings lie flat on the water, so they are wider than tall.
    let ring = 0
    for (const finger of pointers) {
      const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
      const dx = x - finger.at.x
      const dy = (y - finger.at.y) * 2.2
      const d = sqrt(dx * dx + dy * dy)
      const fade = exp(-d / 170)
      wobble = wobble + here * (0.6 + 0.4 * finger.down) * sin(d / 9 - time * 5) * fade
      ring = max(ring, finger.down * exp(-finger.age * 1.2) * clamp(1 - abs(d - finger.age * 300) / 26, 0, 1))
      near = max(near, here * fade)
    }
    // The water: lighter far off, nearly black close by, with thin glints that lengthen as they
    // come closer, a broken streak under the moon, and the light of a press's ring.
    const glint = smoothstep(0.68, 0.84, noise(x / (40 + 170 * close) + time * 0.1, (y - time * 2) / (2 + 9 * close)))
    const streakWide = mr * (0.45 + 1.3 * close)
    const streak = clamp(1 - abs(x - mx + wobble * 8 + 6 * sin(y * 0.21 + time * 1.1)) / streakWide, 0, 1) * (0.3 + 0.7 * glint) * 0.3 * (1 - 0.6 * close)
    const shine = glint * 0.035 + streak + wobble * 0.035 + ring * 0.22
    // The torii's feet, and its reflection swaying below them.
    const under = y < gateFoot ? 1 : 0
    const gate = torii(gu + under * (wobble * 6 + 3 * sin(y * 0.3 + time * 1.3)) / gateTall, abs(y - gateFoot) / gateTall) * (1 - 0.6 * under)
    red = mix(mix(0.075, 0.012, close) + shine * 0.95, 0.34, gate)
    green = mix(mix(0.075, 0.02, close) + shine * 0.92, 0.07, gate)
    blue = mix(mix(0.17, 0.05, close) + shine, 0.06, gate)
  }

  if (y < horizon + 60) {
    // The lanterns, from the table: a paper box lit from inside, a soft halo, and a long
    // reflection. The ripples that sway and break the reflections are the same for every
    // lantern, so they are worked out once.
    const swayHere = wobble * 0.4 + 0.12 * sin(y * 0.5 + time * 1.6)
    const broken = 0.6 + 0.4 * sin(y * 0.8 - time * 1.8)
    for (const n of range(LANTERNS)) {
      const at = lanterns.at(vec2(n, 0))
      const s = at.z
      const dx = x - at.x
      const dy = y - at.y
      if (abs(dx) < s * 3 && dy > -s * 6 && dy < s * 3.4) {
        const tint = PAPER.at(n)
        const qx = dx / s
        const qy = dy / s
        const lit = at.w * (1 + 0.4 * near)
        const body = clamp((0.5 - abs(qx)) * s + 0.5, 0, 1) * clamp(dy + 0.5, 0, 1) * clamp(s * 1.15 - dy + 0.5, 0, 1)
        const d2 = qx * qx + (qy - 0.4) * (qy - 0.4)
        const flame = clamp(1 - d2 * 2.2, 0, 1)
        const frame = abs(qy - 0.575) > 0.485 || abs(qx) > 0.44 ? 0.4 : 1
        const paper = (0.5 + 0.55 * flame * flame) * frame * lit
        // The halo and the reflection both fade to nothing inside the box tested above.
        const halo = clamp(1 - d2 / 9, 0, 1)
        const depth = clamp(1 + qy / 6, 0, 1)
        const below = dy < 0 ? clamp(1 - abs(qx + swayHere) * (0.8 + 1.2 * depth), 0, 1) * depth * depth * broken : 0
        const glow = (halo * halo * halo * 0.34 * (1 - body) + below * 0.55) * lit
        red = mix(red, tint.x * paper, body) + tint.x * glow
        green = mix(green, tint.y * paper, body) + tint.y * glow
        blue = mix(blue, tint.z * paper, body) + tint.z * glow
      }
    }
  }
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [lanterns, river] })

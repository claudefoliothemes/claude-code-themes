// Zen Garden. Sand combed in straight rows that wrap into rings around each stone, under a moon.
// Every pointer combs a ring of its own into the sand, wider while pressed, and the sand settles
// back when it leaves. Petals drift across and a cloud's shadow passes now and then.
// Two passes. "drift" is a tiny table of where every petal is, worked out once a frame, so the
// picture does little trigonometry per pixel. Written with plain numbers, so it is cheap on any GPU.
import {
  buffer, clamp, cos, exp, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const TAU = 6.2831853
// Points between one rake line and the next.
const GROOVE = 13
// The stones: where each sits (shares of the window, y from the bottom) and how big it is, in points.
const STONES = 6
const STONE_X = [0.11, 0.185, 0.87, 0.8, 0.935, 0.32]
const STONE_Y = [0.3, 0.215, 0.66, 0.745, 0.2, 0.87]
const STONE_R = [44, 22, 56, 26, 30, 20]
// The petals: a seed each, which sets its lane, its speed and its sway.
const PETALS = 5
const PETAL = [0.13, 0.37, 0.52, 0.68, 0.91]

// A grain of noise for a place, 0 to 1, with no trigonometry.
const grain = (x: number, y: number) => fract(fract(x * 0.1031 + y * 0.11369) * (x + y + 33.33))

// One texel a petal: where it is, in points. Each drifts down and to the left in a lane of its
// own, swaying, and comes round again.
const drift: Buffer = buffer({ size: [PETALS, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const who = p.cell.x
  let px = 0
  let py = 0
  for (const n of range(PETALS)) {
    if (who > n - 0.5 && who < n + 0.5) {
      const seed = PETAL[n]!
      const along = fract(seed + time * (0.012 + 0.006 * seed))
      px = size.x * (1.1 - 1.25 * along) + 26 * sin(time * 0.5 + seed * 20)
      py = size.y * fract(seed * 3.7 + 0.2 - along * 0.35) + 14 * sin(time * 0.37 + seed * 9)
    }
  }
  return vec4(px, py, 0, 1)
})

const garden = picture(p => {
  const x = p.point.x
  const y = p.point.y
  // In a small window everything is drawn a little smaller, so the margins do not crowd.
  const zoom = clamp(min(size.x / 1300, size.y / 800), 0.6, 1.2)

  // Straight rows, with a slow wobble so they look drawn by hand.
  const rowPhase = y + 5 * sin(x * 0.004 + 1.3)

  // Around a stone, or a pointer, the rows give way to rings. The nearest one wins.
  let ringAmount = 0
  let ringPhase = 0
  let stone = 0
  let stoneLight = 0
  let shadow = 0
  let moss = 0
  for (const n of range(STONES)) {
    const r = STONE_R[n]! * zoom
    const dx = x - size.x * STONE_X[n]!
    const dy = y - size.y * STONE_Y[n]!
    // Stones are a little wider than tall.
    const d = sqrt(dx * dx + dy * dy * 1.5)
    const reach = r + GROOVE * 4.5
    const pull = 1 - smoothstep(reach - GROOVE, reach, d)
    if (pull > ringAmount) {
      ringAmount = pull
      ringPhase = d - r
    }
    const cover = clamp(r - d + 0.5, 0, 1)
    if (cover > stone) {
      stone = cover
      // Lit from the upper left: a soft roll from light to dark.
      stoneLight = clamp(0.55 + 0.45 * ((dy - dx) / (r * 1.4)), 0, 1)
    }
    // The stone's shadow falls down and to the right. Squared distances: no root needed.
    const sx = dx - r * 0.3
    const sy = dy + r * 0.32
    shadow = max(shadow, clamp(1.6 - (sx * sx + sy * sy * 1.5) / (r * r), 0, 1) * 0.38)
    // Moss in a band at the stone's foot.
    moss = max(moss, clamp(1 - (d - r > 0 ? d - r : r - d) / 4, 0, 1) * clamp(-dy / r, 0, 1))
  }
  for (const finger of pointers) {
    // A pointer eases in over a moment and its ring fades over the second after it leaves.
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d = sqrt(dx * dx + dy * dy)
    const reach = (64 + 46 * finger.down) * zoom
    const pull = here * (1 - smoothstep(reach * 0.7, reach, d))
    if (pull > ringAmount) {
      ringAmount = pull
      ringPhase = d
    }
  }

  // Each rake line is a ridge of sand: light on top, dark in the furrow. Rows and rings cross-fade
  // where they meet.
  const rows = 0.5 + 0.5 * cos((TAU * rowPhase) / GROOVE)
  const rings = 0.5 + 0.5 * cos((TAU * ringPhase) / GROOVE)
  const ridge = mix(rows, rings, ringAmount)
  const tooth = grain(x, y) - 0.5

  // Moonlit sand: cool gray, bluer in the furrows.
  let red = mix(0.25, 0.55, ridge) + 0.04 * tooth
  let green = mix(0.29, 0.59, ridge) + 0.04 * tooth
  let blue = mix(0.39, 0.66, ridge) + 0.04 * tooth
  red = red * (1 - shadow)
  green = green * (1 - shadow)
  blue = blue * (1 - shadow * 0.9)
  red = mix(red, 0.2, moss * 0.8)
  green = mix(green, 0.36, moss * 0.8)
  blue = mix(blue, 0.26, moss * 0.8)
  // The stones: dark granite with a speckle.
  red = mix(red, mix(0.09, 0.4, stoneLight) + 0.06 * tooth, stone)
  green = mix(green, mix(0.1, 0.43, stoneLight) + 0.06 * tooth, stone)
  blue = mix(blue, mix(0.14, 0.5, stoneLight) + 0.06 * tooth, stone)

  // Petals, from the table.
  let petal = 0
  for (const n of range(PETALS)) {
    const at = drift.at(vec2(n, 0))
    const dx = x - at.x
    const dy = (y - at.y) * 1.6
    petal = max(petal, clamp(1 - (dx * dx + dy * dy) / (72 * zoom * zoom), 0, 1))
  }
  red = mix(red, 0.96, petal * 0.9)
  green = mix(green, 0.74, petal * 0.9)
  blue = mix(blue, 0.8, petal * 0.9)

  // Moonlight pools at the upper right, and a cloud's shadow crosses slowly.
  const mx = (x - size.x * 0.78) / size.x
  const my = (y - size.y * 0.82) / size.x
  const moon = 0.8 + 0.34 * exp(-(mx * mx + my * my) / 0.16)
  const cloud = 1 - 0.2 * smoothstep(0.55, 0.95, 0.5 + 0.5 * sin(x * 0.0017 + y * 0.0012 + time * 0.03))
  const light = moon * cloud
  // A stone lantern out of sight at the left throws a little warm light across the near sand.
  const lx = x / size.x
  const ly = (y - size.y * 0.5) / size.x
  const lantern = 0.3 * exp(-(lx * lx + ly * ly) / 0.05)
  return vec4(clamp(red * light + lantern * 0.9, 0, 1), clamp(green * light + lantern * 0.55, 0, 1), clamp(blue * light + lantern * 0.2, 0, 1), 1)
})

export default shader({ fps: 30, passes: [drift, garden] })

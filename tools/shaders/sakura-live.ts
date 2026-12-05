// Sakura Live. Cherry blossom at night: boughs heavy with pink bloom reach in from the left and
// along the top, two paper lanterns hang from one and sway, a full moon stands over a pagoda and
// low hills, and petals come down in three depths, turning as they fall. Every pointer blows the
// petals away from itself and makes the lanterns flare, and a press sends a gust out through them.
// One pass, plain numbers. Whether a blossom is there is judged at the middle of its cell, so no
// blossom is cut where the boughs end.
import { abs, clamp, exp, floor, fract, max, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const sakura = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y

  // What the pointers do here: push the petals away, warm the lanterns, and a press's gust.
  let pushX = 0
  let pushY = 0
  let near = 0
  let gust = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d2 = dx * dx + dy * dy
    const pull = here * exp(-d2 / 36000)
    pushX = pushX + dx * pull * 0.6
    pushY = pushY + dy * pull * 0.6
    near = max(near, pull)
    gust = max(gust, finger.down * clamp(1 - finger.age, 0, 1) * clamp(1 - abs(sqrt(d2) - finger.age * 500) / 80, 0, 1))
  }

  // The night: plum low down, indigo overhead, a few stars.
  const up = y / h
  let red = mix(0.2, 0.03, up)
  let green = mix(0.1, 0.03, up)
  let blue = mix(0.25, 0.11, up)
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const sc = floor(x / 48)
  const sr = floor(y / 48)
  const sp = hash(sc + 1, sr + 5)
  const sdx = x - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 48
  const sdy = y - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 48
  const star = (sp > 0.6 ? 1 : 0) * clamp(1.2 - sqrt(sdx * sdx + sdy * sdy), 0, 1) * (0.4 + 0.5 * fract(sp * 91.1)) * up
  red = red + star
  green = green + star
  blue = blue + star

  // The moon: full and pale, with two faint seas and a wide glow.
  const mdx = x - w * 0.89
  const mdy = y - h * 0.7
  const mr = h * 0.105
  const md = sqrt(mdx * mdx + mdy * mdy)
  const moon = clamp(mr - md + 0.5, 0, 1)
  const sea = clamp(1 - ((mdx + mr * 0.3) * (mdx + mr * 0.3) + (mdy - mr * 0.25) * (mdy - mr * 0.25)) / (mr * mr * 0.12), 0, 1) + clamp(1 - ((mdx - mr * 0.35) * (mdx - mr * 0.35) + (mdy + mr * 0.3) * (mdy + mr * 0.3)) / (mr * mr * 0.07), 0, 1)
  const moonGlow = 0.24 * exp(-md / (mr * 1.6))
  paint(0.99 - 0.1 * sea, 0.95 - 0.1 * sea, 0.85 - 0.06 * sea, moon)
  red = red + moonGlow * (1 - moon)
  green = green + moonGlow * 0.92 * (1 - moon)
  blue = blue + moonGlow * 0.9 * (1 - moon)

  // Low hills, and a pagoda in front of the moon: five roofs, each narrower than the one below,
  // with eaves that turn up at the tips, and a spire.
  const ridge = h * (0.12 + 0.035 * sin(x * 0.0037 + 1) + 0.015 * sin(x * 0.011 + 3))
  paint(0.07, 0.045, 0.11, clamp(ridge - y + 0.5, 0, 1))
  const gx = abs(x - w * 0.89)
  const tierTall = h * 0.085
  const gy = y - h * 0.1
  if (gx < h * 0.2 && gy > -h * 0.03 && gy < h * 0.56) {
    const tier = clamp(floor(gy / tierTall), 0, 4)
    const within = gy - tier * tierTall
    const reach = h * (0.15 - 0.022 * tier)
    const tip = gx / reach
    const eave = within > tierTall * 0.62 + tierTall * 0.3 * tip * tip * tip && within < tierTall * 0.82 + tierTall * 0.36 * tip * tip * tip && tip < 1 ? 1 : 0
    const wall = within < tierTall * 0.7 && gx < reach * 0.52 ? 1 : 0
    const roofCap = gy > tierTall * 5 - tierTall * 0.2 && gy < tierTall * 5 + tierTall * 0.28 * (1 - gx / (h * 0.045)) ? 1 : 0
    const spire = gy > tierTall * 5 && gy < tierTall * 6.3 && gx < 2.2 ? 1 : 0
    const tower = gy > 0 && gy < tierTall * 5 ? max(eave, wall) : 0
    paint(0.05, 0.03, 0.075, max(max(tower, roofCap), spire))
    const pane = wall > 0.5 && gy > 0 && gy < tierTall * 5 && within > tierTall * 0.22 && within < tierTall * 0.48 && fract(gx / (h * 0.022)) > 0.35 ? 1 : 0
    paint(1, 0.72, 0.35, pane * 0.85)
  }

  // The boughs: one that sweeps in low from the left, one along the top, one from the top right.
  const lowAt = h * (0.74 + 0.05 * sin(x * 0.0032 + 0.4)) - x * 0.06
  const topAt = h * (0.95 - 0.035 * sin(x * 0.004 + 2))
  const rightAt = h * (0.99 - 0.1 * (w - x) / (w * 0.3))
  const lowLong = clamp(1 - x / (w * 0.6), 0, 1)
  const topLong = clamp(1 - x / (w * 0.8), 0, 1)
  const rightLong = clamp(1 - (w - x) / (w * 0.3), 0, 1)
  const wood = max(
    lowLong > 0 ? clamp(2 + 12 * lowLong - abs(y - lowAt), 0, 1) : 0,
    max(topLong > 0 ? clamp(1.5 + 9 * topLong - abs(y - topAt), 0, 1) : 0, rightLong > 0 ? clamp(1.5 + 7 * rightLong - abs(y - rightAt), 0, 1) : 0),
  )
  paint(0.1, 0.055, 0.07, wood)

  // Two paper lanterns hanging from the low bough, swaying, their light pooling round them.
  const lantern = (lx: number, drop: number, seed: number) => {
    const hang = h * (0.74 + 0.05 * sin(lx * 0.0032 + 0.4)) - lx * 0.06
    const swing = 7 * sin(time * 0.9 + seed)
    const dx = x - lx - swing * clamp((hang - y) / drop, 0, 1)
    const dy = y - (hang - drop)
    paint(0.06, 0.04, 0.06, abs(dx) < 1 && y < hang && dy > 0 ? 1 : 0)
    const shell = 1 - (dx * dx) / (h * h * 0.0011) - (dy * dy) / (h * h * 0.0018)
    const rib = fract(dy / 7) < 0.25 ? 0.82 : 1
    const flame = 0.8 + 0.2 * sin(time * 3 + seed * 5) + 0.4 * near
    paint(1 * rib * flame, 0.5 * rib * flame, 0.22 * rib * flame, clamp(shell * 20 + 0.5, 0, 1))
    const glow = 0.3 * flame * exp(-(dx * dx + dy * dy) / (h * h * 0.012)) * (shell > 0 ? 0 : 1)
    red = red + glow
    green = green + glow * 0.55
    blue = blue + glow * 0.3
  }
  lantern(w * 0.2, h * 0.1, 1)
  lantern(w * 0.285, h * 0.15, 3.4)

  // Blossom: soft rounds of pink crowding wherever a bough is near. How near is asked at the
  // middle of each round's cell.
  const bloom = (cell: number, seed: number, r: number, g: number, b: number, least: number) => {
    const col = floor(x / cell)
    const row = floor(y / cell)
    const pick = hash(col + seed, row + 3)
    const cx = (col + 0.5 + 0.4 * (fract(pick * 13.7) - 0.5)) * cell
    const cy = (row + 0.5 + 0.4 * (fract(pick * 47.3) - 0.5)) * cell
    const lowD = cy - (h * (0.74 + 0.05 * sin(cx * 0.0032 + 0.4)) - cx * 0.06)
    const topD = cy - h * (0.95 - 0.035 * sin(cx * 0.004 + 2))
    const rightD = cy - h * (0.99 - 0.1 * (w - cx) / (w * 0.3))
    const spread = h * 0.055
    const by = max(
      cx < w * 0.63 ? clamp(1 - (lowD * lowD) / (spread * spread * 3), 0, 1) : 0,
      max(cx < w * 0.84 ? clamp(1 - (topD * topD) / (spread * spread * 3), 0, 1) : 0, w - cx < w * 0.32 ? clamp(1 - (rightD * rightD) / (spread * spread * 3), 0, 1) : 0),
    )
    const dx = x - cx
    const dy = y - cy
    const round = cell * (0.3 + 0.2 * fract(pick * 91.1))
    const petal = pick < by * 0.92 ? clamp((1 - (dx * dx + dy * dy) / (round * round)) * 2.5, 0, 1) : 0
    const light = least + (1 - least) * clamp(1 - (dx * dx + dy * dy) / (round * round * 0.5), 0, 1)
    paint(r * light, g * light, b * light, petal)
  }
  bloom(34, 11, 0.78, 0.4, 0.58, 0.7)
  bloom(25, 47, 1, 0.74, 0.85, 0.82)

  // Falling petals in three depths: each a small oval that turns over as it comes down, drifting
  // on the wind, and pushed away by a pointer.
  let fall = 0
  const sway = 16 * sin(time * 0.5 + y * 0.011) + gust * 30
  const over = time * 1.3
  const petals = (cell: number, speed: number, wind: number, seed: number, big: number, bright: number) => {
    const fx = x + pushX + time * wind + sway
    const fy = y + pushY + time * speed
    const col = floor(fx / cell)
    const row = floor(fy / cell)
    const pick = hash(col + seed, row)
    const dx = fx - (col + 0.2 + 0.6 * fract(pick * 13.7)) * cell
    const dy = fy - (row + 0.2 + 0.6 * fract(pick * 47.3)) * cell
    const turn = pick * 40 + time * (0.7 + pick)
    const ca = sin(turn + 1.5708)
    const sa = sin(turn)
    const rx = dx * ca + dy * sa
    const ry = dy * ca - dx * sa
    const flip = 0.3 + 0.7 * abs(2 * fract(over * 0.16 + pick * 9) - 1)
    const shape = 1 - (rx * rx) / (big * big) - (ry * ry) / (big * big * 0.3 * flip * flip)
    fall = max(fall, pick > 0.62 ? bright * clamp(shape * 3, 0, 1) : 0)
  }
  petals(58, 34, 20, 5, 4, 0.5)
  petals(84, 52, 32, 23, 6, 0.75)
  petals(130, 78, 48, 41, 9, 1)
  return vec4(clamp(mix(red, 1, fall), 0, 1), clamp(mix(green, 0.76, fall), 0, 1), clamp(mix(blue, 0.86, fall), 0, 1), 1)
})

export default shader({ fps: 30, passes: [sakura] })

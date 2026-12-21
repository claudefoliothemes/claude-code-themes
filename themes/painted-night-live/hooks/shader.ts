// Painted Night Live. A night sky in thick oil paint, in the manner of the post-impressionists:
// short strokes of blue laid side by side, turning in great slow swirls, around stars that sit in
// rings of yellow and a crescent moon in a wide halo. Under it, blue hills, a sleeping village with
// a steeple and a few lit windows, a field, and a tall dark cypress at the left. The strokes move
// along the swirls, the halos turn, and the windows flicker. A pointer stirs the paint, twisting
// the strokes around itself wherever it goes, and a press makes every star flare.
// One pass, plain numbers. The swirls are a twist of the plane: the strokes are laid in straight
// rows and the rows are turned around a few centers, more the nearer the center.
import { PI, abs, atan, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The swirls: where each is (across as a share of the width, up as a share of the height), how far
// it reaches, and how far round it turns the paint at its center.
type Eddy = { at: number; up: number; reach: number; turn: number }
const EDDIES: Eddy[] = [
  { at: 0.46, up: 0.66, reach: 0.24, turn: 2.5 },
  { at: 0.66, up: 0.55, reach: 0.17, turn: -2.1 },
  { at: 0.3, up: 0.82, reach: 0.14, turn: 1.9 },
]
// Where the village stands and where the moon and the cypress are.
const STREET = 0.2
const MOON_AT = 0.86
const MOON_UP = 0.8
const TREE_AT = 0.215

const night = picture(p => {
  const tall = size.y
  const x = p.point.x / tall
  const y = p.point.y / tall
  const wide = size.x / tall

  // One row of strokes: which dab this is (pick, a number of its own), how much of the pixel it
  // covers (body), and where across its width the pixel is (lift), for the light on thick paint.
  let pick = 0
  let body = 0
  let lift = 0
  const paint = (X: number, Y: number, rows: number, per: number, slide: number) => {
    const row = floor(Y * rows)
    const across = fract(Y * rows)
    const along = X * per + hash(row, 11) * 9 + slide * (0.6 + 0.8 * hash(row, 5))
    const dab = floor(along)
    const run = fract(along)
    const long = 0.5 + 0.48 * hash(dab, row + 31)
    pick = hash(dab + 3, row + 7)
    body = smoothstep(0, 0.1, run) * smoothstep(long, long - 0.12, run) * smoothstep(0, 0.22, across) * smoothstep(1, 0.72, across)
    lift = across - 0.5
  }

  // The sky's paint, turned around each swirl and around every pointer.
  let sx = x
  let sy = y + 0.04 * sin(x * 3.3 + 0.8) + 0.014 * sin(x * 9.1 + y * 6)
  let core = 0
  for (const eddy of EDDIES) {
    const dx = sx - eddy.at * wide
    const dy = sy - eddy.up
    const pull = exp(-(dx * dx + dy * dy) / (eddy.reach * eddy.reach))
    const a = eddy.turn * pull
    sx = eddy.at * wide + dx * cos(a) - dy * sin(a)
    sy = eddy.up + dx * sin(a) + dy * cos(a)
    core = max(core, pull)
  }
  let flare = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.5, 0, 1) * (1 - clamp(finger.gone / 1.5, 0, 1))
    const dx = sx - finger.at.x / tall
    const dy = sy - finger.at.y / tall
    const pull = here * exp(-(dx * dx + dy * dy) / 0.012)
    const a = 2.6 * pull
    sx = finger.at.x / tall + dx * cos(a) - dy * sin(a)
    sy = finger.at.y / tall + dx * sin(a) + dy * cos(a)
    core = max(core, pull * 0.7)
    flare = max(flare, finger.down * max(1 - finger.age / 1.6, 0))
  }
  paint(sx, sy, 50, 8.5, time * 0.22)

  // The moon and the stars, as far as their light reaches: one star to a patch of sky.
  const mx = x - MOON_AT * wide
  const my = y - MOON_UP
  const moonFar = sqrt(mx * mx + my * my)
  const patchX = floor(x / 0.36)
  const patchY = floor((y - 0.34) / 0.3)
  const seed = hash(patchX + 5, patchY + 9)
  const tx = x - (patchX + 0.3 + 0.4 * fract(seed * 17.7)) * 0.36
  const ty = y - 0.34 - (patchY + 0.3 + 0.4 * fract(seed * 53.3)) * 0.3
  const starFar = sqrt(tx * tx + ty * ty)
  const starReach = seed > 0.22 && patchY >= 0 ? (0.045 + 0.04 * fract(seed * 7.1)) * (1 + 0.5 * flare) : 0
  const starLight = starReach > 0 ? max(1 - starFar / starReach, 0) * (0.8 + 0.2 * sin(time * 1.3 + seed * 40)) : 0
  const moonLight = max(1 - moonFar / 0.2, 0)

  // The sky: each dab one of five blues, the paler ones where a swirl's heart or a light is.
  const bright = clamp(pick * 0.72 + core * 0.42 + moonLight * 0.5 + starLight * 0.4, 0, 1)
  const thick = 0.92 + 0.3 * lift
  let r = (bright < 0.3 ? 0.05 : bright < 0.52 ? 0.09 : bright < 0.72 ? 0.2 : bright < 0.9 ? 0.52 : 0.88) * thick
  let g = (bright < 0.3 ? 0.1 : bright < 0.52 ? 0.22 : bright < 0.72 ? 0.42 : bright < 0.9 ? 0.7 : 0.88) * thick
  let b = (bright < 0.3 ? 0.3 : bright < 0.52 ? 0.54 : bright < 0.72 ? 0.76 : bright < 0.9 ? 0.9 : 0.7) * thick
  r = mix(0.025, r, body)
  g = mix(0.05, g, body)
  b = mix(0.17, b, body)

  // A light's halo: rings of short dabs, yellow at the heart, green further out, turning slowly,
  // one ring one way and the next the other. The moon's is wide and the stars' are small.
  const isMoon = moonLight > starLight
  const far = isMoon ? moonFar / 0.2 : starReach > 0 ? starFar / starReach : 2
  if (far < 1) {
    const rings = isMoon ? 7 : 4
    const ring = floor(far * rings)
    const inRing = fract(far * rings)
    const turn = atan(isMoon ? my : ty, isMoon ? mx : tx) / (2 * PI) + 0.5 + time * 0.012 * (fract(ring / 2) > 0.25 ? 1 : -1)
    const dabs = 5 + ring * 5
    const dab = floor(turn * dabs + hash(ring, 3) * 5)
    const inDab = fract(turn * dabs + hash(ring, 3) * 5)
    const cover = smoothstep(0, 0.2, inRing) * smoothstep(1, 0.75, inRing) * smoothstep(0, 0.14, inDab) * smoothstep(0.92, 0.78, inDab) * (1 - far * far)
    const warm = hash(dab + 1, ring + 13) * 0.3 + far
    r = mix(r, (warm < 0.45 ? 1 : warm < 0.8 ? 0.95 : 0.55) * (0.94 + 0.2 * (inRing - 0.5)), cover)
    g = mix(g, (warm < 0.45 ? 0.93 : warm < 0.8 ? 0.78 : 0.74) * (0.94 + 0.2 * (inRing - 0.5)), cover)
    b = mix(b, warm < 0.45 ? 0.6 : warm < 0.8 ? 0.28 : 0.42, cover)
    // The heart of it: a star is a pale dot, and the moon an orange crescent.
    const heart = isMoon ? (moonFar < 0.036 && (mx + 0.016) * (mx + 0.016) + (my - 0.006) * (my - 0.006) > 0.00078 ? 1 : 0) : starFar < starReach * 0.17 ? 1 : 0
    r = mix(r, 1, heart)
    g = mix(g, isMoon ? 0.72 : 0.96, heart)
    b = mix(b, isMoon ? 0.22 : 0.7, heart)
  }

  // The hills, in strokes that follow their slope.
  const ridge = 0.31 + 0.06 * sin(x * 2.1 + 1) + 0.03 * sin(x * 5.3 + 0.4)
  if (y < ridge) {
    paint(x, y - 0.8 * (ridge - 0.31), 46, 11, 0)
    const shade = 0.9 + 0.3 * lift
    const edge = y > ridge - 0.006 ? 0.35 : 1
    r = mix(0.03, mix(0.09, 0.2, pick) * shade, body) * edge
    g = mix(0.04, mix(0.1, 0.22, pick) * shade, body) * edge
    b = mix(0.13, mix(0.3, 0.5, pick) * shade, body) * edge
  }

  // The village: a row of houses, each with its own height and a pitched roof, some with a lit
  // window or two, and one steeple.
  const lot = floor(x / 0.105)
  const inLot = fract(x / 0.105)
  const house = hash(lot + 2, 21)
  const isSteeple = lot === floor((0.6 * wide) / 0.105)
  const wall = isSteeple ? 0.1 : 0.04 + 0.045 * house
  const roof = isSteeple ? 0.15 : 0.04
  const half = isSteeple ? 0.15 : 0.4
  const up = y - STREET
  const off = abs(inLot - 0.5)
  if ((house > 0.18 || isSteeple) && up > 0 && up < wall + roof && off < half) {
    const isWall = up < wall
    const isRoof = !isWall && off < half * (1 - (up - wall) / roof)
    const isPane = isWall && up > 0.016 && up < 0.036 && abs(off - 0.2) < 0.05 && hash(lot + (inLot < 0.5 ? 0 : 50), 7) > 0.5 && !isSteeple
    const glow = 0.85 + 0.15 * sin(time * (2 + 3 * house) + lot * 5)
    if (isWall) {
      r = 0.05 + 0.05 * (inLot < 0.5 ? 1 : 0)
      g = 0.07 + 0.06 * (inLot < 0.5 ? 1 : 0)
      b = 0.17 + 0.12 * (inLot < 0.5 ? 1 : 0)
    }
    if (isRoof) {
      r = 0.07 + 0.05 * house
      g = 0.09 + 0.05 * house
      b = 0.24 + 0.1 * house
    }
    if (isPane) {
      r = glow
      g = 0.76 * glow
      b = 0.26 * glow
    }
  }

  // The field in front, in wavy strokes of dark blue and green, with a dab of window light here
  // and there.
  if (y < STREET + 0.008 * sin(x * 9)) {
    paint(x + 0.03 * sin(y * 26), y + 0.022 * sin(x * 6.4), 40, 9, time * 0.06)
    const lit = pick > 0.93 ? 1 : 0
    const shade = 0.9 + 0.3 * lift
    r = mix(0.02, mix(mix(0.04, 0.12, pick), 0.8, lit) * shade, body)
    g = mix(0.045, mix(mix(0.1, 0.26, pick), 0.64, lit) * shade, body)
    b = mix(0.1, mix(0.26, 0.34, pick), body)
  }

  // The cypress: a dark flame of a tree, its edge licking in and out, in upright strokes.
  const tree = x - TREE_AT * wide
  const grown = clamp((y - 0.04) / 0.8, 0, 1)
  const girth = 0.075 * (1 - grown) * (1 + 0.9 * grown) * (1 + 0.2 * sin(y * 40 + 2 * sin(y * 11))) + 0.003
  if (y > 0.04 && grown < 1 && abs(tree - 0.012 * sin(y * 17)) < girth) {
    paint(y + 0.03 * sin(tree * 50), tree * 0.9 + 0.01 * sin(y * 23), 54, 9, 0)
    const shade = 0.85 + 0.4 * lift
    r = mix(0.01, mix(0.02, 0.09, pick) * shade, body)
    g = mix(0.022, mix(0.05, 0.16, pick) * shade, body)
    b = mix(0.03, mix(0.05, 0.12, pick) * shade, body)
  }

  const lightUp = 0.05 * flare
  return vec4(r + lightUp, g + lightUp, b + lightUp * 0.6, 1)
})

export default shader({ fps: 30, passes: [night] })

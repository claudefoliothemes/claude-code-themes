// Pixel Lighthouse Live. A lighthouse on a rocky headland on a calm night, in warm, chunky pixel
// art. Right of the chat the tower stands in its red bands with a railed gallery and a lamp room,
// and its beam swings slowly between the sky and the sea. At its foot is the keeper's cottage
// with lit windows, a smoking chimney, a flower bed, a porch lamp with moths round it, and a
// ginger cat on the garden wall, and stone steps zigzag down the cliff to a jetty with a lantern
// and a dinghy. Left of the chat a little fishing boat rides the swell under a lantern, a seal
// sleeps on a rocky islet with two gulls for company, a buoy blinks, and far lights lie along the
// horizon under the moon. Clouds drift, a shooting star falls now and then, and along the foot of
// the window the swell washes over the rocks in foam.
// A pointer turns the beam its way and makes the water under it sparkle. A press sounds the
// foghorn: the lamp flares, a ring of light runs out over the water, the gulls go up and come
// back, the seal lifts its head, and the cat opens its eyes. Now and then the horn sounds by
// itself. Behind the chat and under the sidebar the beam is all but put out, and nothing bigger
// than a few squares changes more than three times a second.
// "land" draws everything that holds still, once, a square to a texel; "state" keeps the last
// horn, where the beam points, and the pointer; "live" colors every square for this frame, with
// all that moves, at the same small size; the picture only enlarges it and dims it behind the chat.
import { abs, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// The window is this many squares tall, and the scene is drawn for windows up to this many wide.
const ROWS = 180
const WIDE = 640
// The horizon's row, and the row of the lighthouse's lamp. The lamp's column is this far in from
// the window's right side.
const SEA = 70
const LAMP_Y = 140
const LAMP_X = 15
// How long the horn's show lasts, in seconds, and how often it sounds with nobody pressing.
const HORN = 4.5
const STORY = 75

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
// A gull, by how far a square is from its middle: 1 white, 2 gray, 3 its bill. Sitting, or in
// the air with its wings up or down.
const bird = (u: number, v: number, isUp: boolean, pose: number) =>
  isUp
    ? (v === 0 && abs(u) <= 1) || (abs(u) === 2 && v === (pose < 0.5 ? 1 : -1)) ? 1 : 0
    : (v === 0 && u >= 0 && u <= 2) || (v === 1 && u === 2) ? 1 : v === 0 && u === -1 ? 2 : v === 1 && u === 3 ? 3 : 0

// The colors.
// 0 ink, 1 to 6 the sky from its top to the horizon, 7 and 8 stars, 9 and 10 the moon, 11 its
// halo, 12 to 14 clouds, 15 to 17 the sea from near to far, 18 and 19 glints, 20 and 21 foam,
// 22 to 25 rock from dark to moonlit, 26 to 28 grass, 29 to 31 the tower's white, 32 to 34 its
// red, 35 dark iron, 36 and 37 the lamp, 38 and 39 pale stone, 40 to 42 the roof, 43 and 44 lit
// windows, 45 a door, 46 brick, 47 smoke, 48 to 50 wood, 51 and 52 the boat's hull, 53 its cabin,
// 54 the cat, 55 its eyes, 56 and 57 the seal, 58 and 59 flowers and fireflies, 60 a gull, 61 the
// buoy's light, 62 far land, 63 grass in the windows' light, 64 the cat's shade, 65 thin smoke.
const PAL = table([
  [0.043, 0.039, 0.086, 0],
  [0.047, 0.059, 0.173, 0],
  [0.063, 0.082, 0.227, 0],
  [0.082, 0.11, 0.29, 0],
  [0.106, 0.149, 0.353, 0],
  [0.141, 0.196, 0.424, 0],
  [0.188, 0.251, 0.486, 0],
  [0.604, 0.651, 0.847, 0],
  [1, 0.957, 0.824, 0],
  [0.957, 0.929, 0.776, 0],
  [0.839, 0.804, 0.627, 0],
  [0.114, 0.157, 0.345, 0],
  [0.102, 0.133, 0.314, 0],
  [0.157, 0.2, 0.416, 0],
  [0.275, 0.329, 0.561, 0],
  [0.031, 0.071, 0.188, 0],
  [0.051, 0.106, 0.267, 0],
  [0.078, 0.145, 0.345, 0],
  [0.184, 0.298, 0.573, 0],
  [0.561, 0.698, 0.918, 0],
  [0.902, 0.941, 1, 0],
  [0.616, 0.725, 0.886, 0],
  [0.075, 0.071, 0.149, 0],
  [0.125, 0.122, 0.22, 0],
  [0.204, 0.204, 0.31, 0],
  [0.322, 0.337, 0.471, 0],
  [0.067, 0.165, 0.118, 0],
  [0.102, 0.259, 0.188, 0],
  [0.169, 0.384, 0.259, 0],
  [0.894, 0.878, 0.831, 0],
  [0.659, 0.651, 0.722, 0],
  [0.447, 0.447, 0.557, 0],
  [0.816, 0.29, 0.243, 0],
  [0.588, 0.188, 0.227, 0],
  [0.392, 0.133, 0.18, 0],
  [0.102, 0.102, 0.165, 0],
  [1, 0.886, 0.541, 0],
  [1, 0.984, 0.886, 0],
  [0.788, 0.741, 0.643, 0],
  [0.541, 0.502, 0.588, 0],
  [0.486, 0.235, 0.212, 0],
  [0.322, 0.161, 0.227, 0],
  [0.651, 0.337, 0.259, 0],
  [1, 0.769, 0.353, 0],
  [1, 0.914, 0.651, 0],
  [0.306, 0.196, 0.149, 0],
  [0.424, 0.282, 0.282, 0],
  [0.498, 0.525, 0.667, 0],
  [0.165, 0.125, 0.188, 0],
  [0.29, 0.212, 0.212, 0],
  [0.463, 0.337, 0.243, 0],
  [0.18, 0.447, 0.471, 0],
  [0.11, 0.282, 0.322, 0],
  [0.839, 0.808, 0.714, 0],
  [0.831, 0.514, 0.267, 0],
  [0.851, 0.89, 0.416, 0],
  [0.6, 0.62, 0.71, 0],
  [0.38, 0.4, 0.51, 0],
  [0.878, 0.533, 0.635, 0],
  [0.949, 0.839, 0.447, 0],
  [0.949, 0.949, 0.941, 0],
  [1, 0.337, 0.251, 0],
  [0.082, 0.11, 0.275, 0],
  [0.4, 0.439, 0.227, 0],
  [0.584, 0.333, 0.204, 0],
  [0.267, 0.298, 0.463, 0],
])

// Everything that holds still, a square to a texel. x: its color's number. y: what it is, for
// "live": 1 sky, 2 sea, 3 and 4 stars, 5 the moon, 6 a lit window or lamp, 7 the lighthouse's
// lamp, 8 a far light. z: for a square of sea beside a rock, how many squares away it is.
const land = buffer({ size: [WIDE, ROWS], once: true, filter: 'nearest' }, p => {
  const px = size.y / ROWS
  const cols = min(floor(size.x / px), WIDE)
  const gx = p.cell.x
  const gy = p.cell.y
  // Across from the sidebar's edge, and back from the window's right side.
  const side = floor(cols * 0.165)
  const xl = gx - side
  const xr = gx - cols
  const isOdd = mod(gx + gy, 2) < 1
  let s = 1
  let z = 1
  let w = 0
  // A thing, a recoloring of what is there, and a label for it.
  const put = (on: boolean, to: number) => {
    s = on ? to : s
    z = on ? 0 : z
  }
  const tint = (on: boolean, to: number) => {
    s = on ? to : s
  }
  const tag = (on: boolean, to: number) => {
    z = on ? to : z
  }
  const bump = (c: number, hw: number, h: number) => h * (1 - ((gx - c) / hw) * ((gx - c) / hw))

  // The sky in bands, lighter toward the horizon, with one checkered row under every seam.
  s = gy >= 150 ? 1 : gy >= 128 ? 2 : gy >= 108 ? 3 : gy >= 90 ? 4 : gy >= 78 ? 5 : 6
  tint(isOdd && gy === 149, 1)
  tint(isOdd && gy === 127, 2)
  tint(isOdd && gy === 107, 3)
  tint(isOdd && gy === 89, 4)
  tint(isOdd && gy === 77, 5)

  // Stars, more of them higher up.
  const st = hash(gx + 11, gy + 5)
  const isStar = gy > 84 && st > 0.9925 && (gy > 104 || st > 0.9965)
  tint(isStar, 7)
  tag(isStar, 3)
  tint(isStar && st > 0.9982, 8)
  tag(isStar && st > 0.9982, 4)

  // The moon, with its halo and three gray seas.
  const mx = xl - 26
  const my = gy - 144
  const m2 = mx * mx + my * my
  tint(m2 < 170 && isOdd, 11)
  tint(m2 < 118, 11)
  tag(m2 < 170, 1)
  tint(m2 < 58, 9)
  tint(m2 < 58 && ((mx + 3) * (mx + 3) + (my - 2) * (my - 2) < 5 || (mx - 3) * (mx - 3) + (my + 3) * (my + 3) < 4 || (mx - 1) * (mx - 1) + (my - 4) * (my - 4) < 2), 10)
  tag(m2 < 58, 5)

  // Far land along the horizon, with a few lights.
  const far1 = floor(3.4 * (1 - ((xl - 4) / 36) * ((xl - 4) / 36)) + 0.5)
  const far2 = floor(2.4 * (1 - ((gx - cols * 0.62) / 30) * ((gx - cols * 0.62) / 30)) + 0.5)
  const far = max(far1, far2)
  put(gy >= SEA && gy < SEA + far, 62)
  const isLight = gy === SEA && far > 0.5 && hash(gx, 5.5) > 0.84
  put(isLight, 43)
  tag(isLight, 8)

  // The sea, darker toward you.
  const isSea = gy < SEA
  tint(isSea, gy >= 60 ? 17 : gy >= 40 ? 16 : 15)
  tint(isSea && isOdd && (gy === 59 || gy === 39), gy === 59 ? 17 : 16)
  tag(isSea, 2)

  // Rocks at the foot of the window.
  const fg = floor(max(max(bump(side + 2, 10, 10), bump(cols * 0.52, 15, 6)), max(bump(cols - 2, 8, 9), bump(cols - 47, 8, 7))))
  const isFg = gy < fg
  put(isFg, 23)
  put(isFg && hash(floor(gx / 3), floor(gy / 3) + 40) > 0.62, 22)
  put(isFg && gy === fg - 2 && hash(gx, 8.8) > 0.5, 24)
  put(isFg && gy === fg - 1, 25)
  w = isSea && fg > 0.5 && gy >= fg && gy < fg + 4 ? gy - fg + 1 : w

  // The islet, flat on top where the seal lies, and a small rock beside it for a gull.
  const ib = 9.6 * (1 - ((xl - 38) / 10) * ((xl - 38) / 10))
  const itop = ib > 0 ? min(22 + floor(ib), 29) : 0
  const ifoot = 19 + floor(2.9 * hash(floor(gx / 4), 2.2))
  const isIslet = itop > 0.5 && gy < itop && gy >= ifoot
  put(isIslet, 23)
  put(isIslet && hash(floor(gx / 2), floor(gy / 3) + 7) > 0.6, 22)
  put(isIslet && xl < 33 && gy >= itop - 3, 24)
  put(isIslet && gy === itop - 1, 25)
  w = isSea && itop > 0.5 && gy < ifoot && gy >= ifoot - 4 ? ifoot - gy : w
  const sb = 3.6 * (1 - ((xl - 23) / 3) * ((xl - 23) / 3))
  const stop = sb > 0 ? 22 + floor(sb) : 0
  const isSmall = stop > 0.5 && gy < stop && gy >= 20
  put(isSmall, 23)
  put(isSmall && gy === stop - 1, 25)
  w = isSea && stop > 0.5 && gy < 20 && gy >= 17 ? 20 - gy : w
  // The seal, asleep along the top; "live" draws its head.
  put(gy === 29 && xl >= 33 && xl <= 43, 57)
  put(gy === 30 && xl >= 32 && xl <= 44, 56)
  put(gy === 31 && xl >= 33 && xl <= 42, 56)
  put(gy === 32 && xl >= 36 && xl <= 40, 56)
  put(gy === 32 && xl >= 37 && xl <= 39, 30)
  put((gy === 30 && xl === 45) || (gy === 31 && xl === 46) || (gy === 29 && xl === 46), 57)

  // The headland: a plateau with a steep slope to the sea on its left, and its foot in the water.
  const slope = xr < -50 ? 60 - (-50 - xr) * 4 : 60
  const htop = floor(slope)
  const hfoot = 19 + floor(2.9 * hash(floor(gx / 5), 7.7))
  const isHead = xr >= -60 && gy < htop && gy >= hfoot
  put(isHead, 23)
  put(isHead && hash(floor(gx / 3), floor(gy / 4)) > 0.66, 22)
  put(isHead && hash(floor(gx / 4) + 7, floor(gy / 5)) > 0.82, 24)
  put(isHead && mod(gy + floor(gx / 9), 9) < 1, 22)
  put(isHead && xr < -50 && gy >= htop - 2, 25)
  w = isSea && xr >= -60 && gy < hfoot && gy >= hfoot - 4 ? hfoot - gy : w
  // Grass on top.
  const isTurf = xr >= -50 && gy >= 57 && gy < 60
  put(isTurf, 27)
  put(isTurf && gy === 57, 26)
  put(isTurf && gy === 59 && mod(gx, 3) < 2, 28)
  put(xr >= -50 && gy === 60 && hash(gx, 1.1) > 0.78, 28)

  // Stone steps down the cliff in three flights, with a landing at each turn.
  const f1 = -44 + (59 - gy)
  const f2 = -31 - (45 - gy)
  const f3 = -42 + (32 - gy)
  const isStep = (gy >= 48 && gy <= 59 && xr >= f1 && xr <= f1 + 3) || (gy >= 46 && gy <= 47 && xr >= -34 && xr <= -27) || (gy >= 35 && gy <= 45 && xr >= f2 && xr <= f2 + 3) || (gy >= 33 && gy <= 34 && xr >= -45 && xr <= -38) || (gy >= 19 && gy <= 32 && xr >= f3 && xr <= f3 + 3)
  put(isStep, mod(gy, 2) < 1 ? 38 : 39)
  // The jetty at their foot, on posts in the water, with a lantern at its end.
  put(gy >= 11 && gy <= 16 && (xr === -29 || xr === -21 || xr === -13 || xr === -6), 48)
  put(gy === 18 && xr >= -30 && xr <= -5, 50)
  put(gy === 17 && xr >= -30 && xr <= -5, 49)
  put(xr === -5 && gy >= 19 && gy <= 22, 48)
  put((abs(xr + 5) === 1 && gy === 23) || (xr === -5 && gy === 24), 43)
  put(xr === -5 && gy === 23, 44)
  tag(xr === -5 && gy === 23, 6)

  // The keeper's cottage: pale walls, a tiled roof, a chimney, a door with a lamp beside it, two
  // lit windows, and a flower bed.
  const cu = xr + 49
  const isWall = cu >= 0 && cu <= 19 && gy >= 60 && gy <= 70
  put(isWall, 38)
  put(isWall && (gy === 70 || cu >= 17), 39)
  const inset = floor((gy - 71) * 0.6)
  const isRoof = gy >= 71 && gy <= 79 && cu >= inset - 1 && cu <= 20 - inset
  put(isRoof, mod(gy, 2) < 1 ? 41 : 40)
  put(isRoof && (gy === 79 || cu === inset - 1), 42)
  put(cu >= 13 && cu <= 15 && gy >= 76 && gy <= 84, 46)
  put(cu === 15 && gy >= 76 && gy <= 84, 41)
  put(cu >= 12 && cu <= 16 && gy === 85, 35)
  put(cu >= 9 && cu <= 11 && gy >= 60 && gy <= 66, 45)
  put(cu >= 9 && cu <= 11 && gy === 67, 41)
  put(cu === 11 && gy === 63, 43)
  const isPane = gy >= 63 && gy <= 67 && ((cu >= 1 && cu <= 5) || (cu >= 14 && cu <= 18))
  put(isPane, 43)
  put(isPane && gy >= 66 && (cu === 1 || cu === 2 || cu === 14 || cu === 15), 44)
  tag(isPane, 6)
  put(isPane && (gy === 65 || cu === 3 || cu === 16), 45)
  put(gy === 62 && ((cu >= 1 && cu <= 5) || (cu >= 14 && cu <= 18)), 39)
  put(cu === 13 && gy === 67, 44)
  tag(cu === 13 && gy === 67, 6)
  put(cu === 13 && gy === 68, 35)
  put(gy === 60 && cu >= 0 && cu <= 7, 28)
  put(gy === 61 && cu >= 0 && cu <= 7 && mod(cu, 2) < 1, mod(cu, 4) < 2 ? 58 : 59)
  put(gy === 59 && ((cu >= 1 && cu <= 5) || (cu >= 9 && cu <= 11) || (cu >= 14 && cu <= 18)), 63)

  // The garden wall, with the cat sitting on it, looking out to sea; "live" draws its tail.
  put(xr >= -28 && xr <= -24 && gy >= 60 && gy <= 62, 39)
  put(xr >= -28 && xr <= -24 && gy === 62, 38)
  put(gy === 60 && (xr === -27 || xr === -25), 31)
  const ku = xr + 28
  const kv = gy - 63
  const isCat = (kv >= 0 && kv <= 2 && ku >= 0 && ku <= 3) || (kv >= 3 && kv <= 5 && ku >= 0 && ku <= 2) || (kv === 6 && (ku === 0 || ku === 2))
  put(isCat, 54)
  put(isCat && (ku === 3 || kv === 0), 64)

  // A bush at the window's edge.
  const isBush = gy >= 60 && ((xr + 4) * (xr + 4)) / 11 + ((gy - 62) * (gy - 62)) / 8 < 1
  put(isBush, 27)
  put(isBush && hash(gx, gy) > 0.68, 28)
  put(isBush && hash(gx + 9, gy + 3) > 0.9, 58)

  // The lighthouse: a tapering tower in white and red, lit by the moon from the left, with a
  // door and two small windows.
  const tx = xr + LAMP_X
  const thw = floor(7.5 - (gy - 60) * 0.035)
  const isTower = gy >= 60 && gy < 132 && abs(tx) <= thw
  const isRed = mod(floor((gy - 60) / 12), 2) > 0.5
  put(isTower, isRed ? 33 : 30)
  put(isTower && tx <= -3, isRed ? 32 : 29)
  put(isTower && tx >= 3, isRed ? 34 : 31)
  put(gy >= 60 && gy <= 66 && abs(tx) <= 1, 45)
  put(gy === 67 && tx === 0, 45)
  const isSlit = (gy >= 88 && gy <= 90 && tx >= -1 && tx <= 0) || (gy >= 112 && gy <= 114 && tx >= 0 && tx <= 1)
  put(isSlit, 43)
  tag(isSlit, 6)
  // The gallery and its rail.
  put(gy >= 132 && gy <= 133 && abs(tx) <= 8, 35)
  put(gy >= 134 && gy <= 136 && abs(tx) <= 8 && mod(tx + 8, 2) < 1, 35)
  put(gy === 137 && abs(tx) <= 8, 35)
  // The lamp room: an iron frame round the glass, and the lamp.
  put(gy >= 134 && gy <= 145 && abs(tx) <= 4, 35)
  const isGlass = gy >= 135 && gy <= 144 && abs(tx) <= 3
  put(isGlass, 36)
  put(isGlass && abs(tx) <= 1 && gy >= 137 && gy <= 142, 37)
  tag(isGlass, 7)
  // Its cap and finial.
  put(gy === 146 && abs(tx) <= 6, 34)
  const isCap = gy >= 147 && gy <= 151 && abs(tx) <= 151 - gy
  put(isCap, 33)
  put(isCap && tx < 0, 32)
  put(isCap && tx > 0, 34)
  put(gy >= 152 && gy <= 155 && tx === 0, 35)
  return vec4(s / 127, z / 31, w / 7, 1)
})

// What the theme remembers, in three texels.
// 0: when the horn last began (x), when a person last pressed (z), and a mark that the buffer
//    has begun (w).
// 1: which way the beam points (x and y, one square long).
// 2: where the pointer is (x and y, as parts of the window), and how much of one is there (z).
const state: Buffer = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = state.at(vec2(0, 0))
  const aim = state.at(vec2(1, 0))
  const hand = state.at(vec2(2, 0))
  const isNew = first || was.w < 0.5
  const px = size.y / ROWS
  const cols = min(floor(size.x / px), WIDE)
  let pressed = 0
  let there = 0
  let overX = hand.x
  let overY = hand.y
  for (const finger of pointers) {
    const isPress = finger.down > 0.5 && finger.age < 0.1
    const isHere = finger.gone < 0.001
    pressed = isPress ? 1 : pressed
    overX = isHere ? finger.at.x / size.x : overX
    overY = isHere ? finger.at.y / size.y : overY
    there = isHere ? 1 : there
  }
  // A press sounds the horn, unless it is sounding. So does the clock, now and then, if nobody
  // has pressed for a while.
  const since = time - was.x
  const isBusy = !isNew && since < HORN
  const beat = mod(time, STORY)
  const isStory = beat >= 21 && beat < 22 && time - was.z > 20
  const isHorn = !isNew && !isBusy && (pressed > 0.5 || isStory)
  const began = isNew ? -99 : isHorn ? time : was.x
  const pressAt = isNew ? -99 : pressed > 0.5 ? time : was.z
  // The beam points at the pointer while one is there, and sweeps slowly by itself otherwise.
  const sweep = 3.4 + 0.27 * sin(time * 0.3 - 5.78)
  const lx = (cols - LAMP_X + 0.5) * px
  const ly = (LAMP_Y + 0.5) * px
  const tx = there > 0.5 ? overX * size.x - lx : cos(sweep)
  const ty = there > 0.5 ? overY * size.y - ly : sin(sweep)
  const tl = max(sqrt(tx * tx + ty * ty), 0.001)
  const ease = 1 - exp(-dt * (there > 0.5 ? 4 : 1.5))
  const ax = isNew ? cos(sweep) : aim.x + (tx / tl - aim.x) * ease
  const ay = isNew ? sin(sweep) : aim.y + (ty / tl - aim.y) * ease
  const al = sqrt(ax * ax + ay * ay)
  const dx = al < 0.1 ? tx / tl : ax / al
  const dy = al < 0.1 ? ty / tl : ay / al
  const presence = isNew ? 0 : hand.z + (there - hand.z) * (1 - exp(-dt * 5))
  const k = p.cell.x
  return vec4(k < 0.5 ? began : k < 1.5 ? dx : overX, k < 0.5 ? 0 : k < 1.5 ? dy : overY, k < 0.5 ? pressAt : k < 1.5 ? 0 : presence, 1)
})

// This frame, a square to a texel: the land, what moves over it, and the light on it.
const live = buffer({ size: [WIDE, ROWS], filter: 'nearest' }, p => {
  const px = size.y / ROWS
  const cols = min(floor(size.x / px), WIDE)
  const gx = p.cell.x
  const gy = p.cell.y
  const side = floor(cols * 0.165)
  const xl = gx - side
  const xr = gx - cols
  let r = 0
  let g = 0
  let b = 0
  if (gx <= cols) {
    const here = land.at(vec2(gx, gy))
    const horn = state.at(vec2(0, 0))
    const aim = state.at(vec2(1, 0))
    const hand = state.at(vec2(2, 0))
    let s = floor(here.x * 127 + 0.5)
    let kind = floor(here.y * 31 + 0.5)
    const wash = floor(here.z * 7 + 0.5)
    const since = time - horn.x
    const isHorn = since >= 0 && since < HORN
    // How hard the lamp flares: up in a moment, then slowly down.
    const flare = since < 0 || since >= HORN ? 0 : since < 0.35 ? since / 0.35 : 1 - (since - 0.35) / (HORN - 0.35)
    const isSky = kind === 1 || kind === 3 || kind === 4
    // A thing over whatever is there.
    const put = (on: boolean, to: number) => {
      s = on ? to : s
      kind = on ? 0 : kind
    }

    // Clouds, in two rows that drift at their own paces, lit along their tops by the moon.
    if (gy >= 104) {
      const ax = gx + floor(time / 2.8)
      const ac = floor(ax / 46)
      const aa = ax - ac * 46
      const ah = hash(ac, 3.1)
      const ay = gy - 152 - floor(ah * 12)
      const isA = isSky && ah > 0.3 && ((aa >= 5 && aa <= 22 && ay >= 0 && ay <= 2) || (aa >= 8 && aa <= 18 && ay >= 3 && ay <= 4) || (aa >= 11 && aa <= 15 && ay === 5))
      const isTopA = ay === 5 || (ay === 4 && (aa < 11 || aa > 15)) || (ay === 2 && (aa < 8 || aa > 18))
      const bx = gx + floor(time / 1.5) + 17
      const bc = floor(bx / 74)
      const ba = bx - bc * 74
      const bh = hash(bc, 7.7)
      const by = gy - 108 - floor(bh * 10)
      const isB = isSky && bh > 0.35 && ((ba >= 6 && ba <= 40 && by >= 0 && by <= 3) || (ba >= 10 && ba <= 34 && by >= 4 && by <= 6) || (ba >= 16 && ba <= 27 && by >= 7 && by <= 8))
      const isTopB = by === 8 || (by === 6 && (ba < 16 || ba > 27)) || (by === 3 && (ba < 10 || ba > 34))
      s = isA ? (isTopA ? 13 : 12) : s
      s = isB ? (isTopB ? 14 : 13) : s
      kind = isA || isB ? 1 : kind

      // A shooting star, now and then, down the sky left of the chat.
      const fall = mod(time, 19) - 6
      const hx = side + 50 - floor(fall * 60)
      const hy = 176 - floor(fall * 30)
      const along = gx - hx
      const isTrail = isSky && !isA && !isB && fall >= 0 && fall < 0.8 && along >= 0 && along < 10 && gy - hy === floor(along / 2)
      s = isTrail ? (along < 4 ? 8 : 7) : s
      kind = isTrail ? 1 : kind
    }

    if (gy < SEA) {
      const isWater = kind === 2
      // Glints: short dashes that slide along their rows, thicker toward the horizon.
      const way = mod(gy, 2) < 1 ? 1 : -1
      const wu = gx + way * floor(time * (0.5 + 0.5 * hash(gy, 1.7))) + floor(hash(gy, 9.1) * 40)
      const seg = floor(wu / 9)
      const within = wu - seg * 9
      const len = 2 + floor(hash(seg, gy) * 4)
      const few = gy >= 58 ? 0.45 : gy >= 40 ? 0.62 : 0.74
      const isDash = within < len && hash(seg + 3.3, gy * 1.3) > few
      // The moon's path: wider toward you, its dashes brighter and coming and going.
      const mdx = abs(xl - 26)
      const path = 2.5 + (SEA - gy) * 0.13
      const shimmer = hash(seg + floor(time * 1.2 + hash(gy, 4.4) * 3), gy + 0.5)
      const isGleam = mdx < path && within < len + 1 && shimmer > 0.4
      s = isWater && isDash ? 18 : s
      s = isWater && isGleam ? (mdx < path * 0.45 ? 9 : 19) : s
      // Foam where the swell washes up the rocks and back.
      const swell = 1.6 + 1.5 * sin(time * 0.8 + gx * 0.21)
      const isFoam = isWater && wash > 0.5 && wash <= swell
      s = isFoam ? (wash <= swell - 1 ? 20 : 21) : s
      // The horn's ring of light, running out over the water from the lighthouse's foot.
      const rdx = gx - (cols - 52)
      const rdy = (gy - 24) * 2.6
      const reach = 24 + since * 44
      const isRing = isWater && isHorn && since > 0.25 && abs(sqrt(rdx * rdx + rdy * rdy) - reach) < 2.6 - 1.4 * (since / HORN) && (since < 2.2 || mod(gx + gy, 2) < 1)
      s = isRing ? 19 : s
      // The water under a pointer sparkles.
      const pdx = gx - (hand.x * size.x) / px
      const pdy = gy - (hand.y * size.y) / px
      const close = hand.z * max(1 - (pdx * pdx + pdy * pdy * 2.2) / 280, 0)
      const isSpark = isWater && close > 0.02 && hash(gx * 1.7, gy + floor(time * 2) * 3.1) > 1 - 0.38 * close
      s = isSpark ? 20 : s
    }

    // The fishing boat, riding up and down a square, with its lantern on the water.
    if (xl >= 6 && xl <= 30 && gy >= 28 && gy < 60) {
      const bu = xl - 17
      const bv = gy - 42 - (sin(time * 0.9) > 0 ? 1 : 0)
      const isWater = kind === 2
      s = isWater && bv === -1 && abs(bu) <= 5 && mod(bu + floor(time * 1.5), 3) < 1 ? 19 : s
      s = isWater && bv <= -2 && bv >= -9 && abs(bu + 4) <= (bv < -5 ? 1 : 0) && mod(bv + floor(time * 1.8), 2) < 1 ? 43 : s
      put(bv === 3 && abs(bu) <= 7, 50)
      put(bv === 2 && abs(bu) <= 6, 51)
      put(bv === 1 && abs(bu) <= 5, bu > 2 ? 52 : 51)
      put(bv === 0 && abs(bu) <= 4, 52)
      put(bu >= -1 && bu <= 3 && bv >= 4 && bv <= 7, 53)
      put(bu >= 3 && bu <= 3 && bv >= 4 && bv <= 7, 39)
      put(bu >= 0 && bu <= 1 && bv >= 5 && bv <= 6, 43)
      put(bu >= -2 && bu <= 4 && bv === 8, 35)
      put(bu === -4 && bv >= 4 && bv <= 13, 49)
      put((abs(bu + 4) === 1 && bv === 14) || (bu === -4 && bv === 15), 43)
      put(bu === -4 && bv === 14, 44)
      kind = bu === -4 && bv === 14 ? 6 : kind
      // The fisher, sitting in the stern.
      put(bu === 6 && bv >= 4 && bv <= 5, 35)
      put(bu === 6 && bv === 6, 38)
    }

    // A dinghy tied up at the jetty, rocking on the swell.
    if (xr >= -28 && xr <= -15 && gy >= 6 && gy < 13) {
      const du = xr + 21
      const dv = gy - 8 - (sin(time * 0.8 + 1) > 0 ? 1 : 0)
      put(dv === 0 && abs(du) <= 3, 48)
      put(dv === 1 && abs(du) <= 4, 49)
      put(dv === 2 && abs(du) <= 5, 50)
      put(dv === 2 && abs(du) === 1, 48)
      s = kind === 2 && dv === -1 && abs(du) <= 4 && mod(du + floor(time * 1.4), 3) < 1 ? 19 : s
    }

    // The buoy and its slow red light.
    if (xl >= 2 && xl <= 12 && gy >= 52 && gy < 64) {
      const qu = xl - 7
      const qv = gy - 56 - (sin(time * 0.7 + 2) > 0 ? 1 : 0)
      const isLit = mod(time, 3) < 0.7
      put(qu >= 0 && qu <= 1 && qv >= 0 && qv <= 2, qv === 1 ? 29 : 32)
      put(qu === 0 && qv === 3, 35)
      put(isLit && abs(qu) + abs(qv - 4) === 1, 33)
      put(qu === 0 && qv === 4, isLit ? 61 : 34)
      kind = qu === 0 && qv === 4 && isLit ? 6 : kind
    }

    // The gulls: two by the seal and one on the cottage's roof. At the horn they go up, wheel
    // about, and settle where they were.
    const trip = clamp((since - 0.3) / 7.5, 0, 1)
    const lift = sin(3.14159 * trip)
    const isUp = trip > 0 && trip < 1
    const pose = mod(floor(time * 2.5), 2)
    const wheel = 9.42478 * trip
    if (xl >= 0 && xl <= 80 && gy >= 20 && gy < 72) {
      const c0 = bird(xl - 45 - floor(lift * 15 * sin(wheel + 0.4) + 0.5), gy - 26 - floor(lift * (24 + 6 * cos(wheel + 0.4)) + 0.5), isUp, pose)
      const c1 = bird(xl - 23 - floor(lift * 13 * sin(wheel + 2.5) + 0.5), gy - 25 - floor(lift * (18 + 7 * cos(wheel + 2.5)) + 0.5), isUp, pose)
      const c = max(c0, c1)
      put(c > 0.5, c < 1.5 ? 60 : c < 2.5 ? 30 : 59)
    }
    if (xr >= -72 && xr <= -20 && gy >= 74 && gy < 118) {
      const c2 = bird(xr + 44 - floor(lift * 14 * sin(wheel + 4.4) + 0.5), gy - 80 - floor(lift * (20 + 6 * cos(wheel + 4.4)) + 0.5), isUp, pose)
      put(c2 > 0.5, c2 < 1.5 ? 60 : c2 < 2.5 ? 30 : 59)
    }

    // The seal's head: down asleep, and up for a while after the horn.
    if (xl >= 28 && xl <= 34 && gy >= 28 && gy < 37) {
      const isAwake = since > 0.4 && since < HORN + 1.6
      put(!isAwake && xl >= 30 && xl <= 32 && gy >= 29 && gy <= 30, 56)
      put(!isAwake && xl === 29 && gy === 29, 57)
      put(isAwake && xl >= 32 && xl <= 33 && gy >= 31 && gy <= 33, 56)
      put(isAwake && xl >= 30 && xl <= 33 && gy >= 34 && gy <= 35, 56)
      put(isAwake && xl === 29 && gy === 34, 57)
      put(isAwake && xl === 31 && gy === 35, 35)
    }

    // The cat's tail, which curls one way and then the other, and its eyes, open after the horn.
    if (xr >= -29 && xr <= -22 && gy >= 58 && gy < 70) {
      const isAlert = since > 0.2 && since < HORN + 2
      const curl = mod(floor(time / 1.4), 2)
      put(xr === -24 && gy >= 60 && gy <= 63, 64)
      put(!isAlert && gy === 60 && xr === (curl < 0.5 ? -23 : -25), 64)
      put(isAlert && xr === -24 && gy === 59, 64)
      put(isAlert && gy === 67 && (xr === -28 || xr === -26), 55)
    }

    // Smoke from the chimney: four puffs going up and off to the left, thinning as they go.
    if (xr >= -48 && xr <= -30 && gy >= 86 && gy < 108) {
      for (let k = 0; k < 4; k++) {
        const age = fract(time / 7 + k * 0.25)
        const sx = -35 + floor(1.3 * sin(age * 7 + k * 2) - age * age * 9)
        const sy = 86 + floor(age * 18)
        const isPuff = (xr - sx) * (xr - sx) + (gy - sy) * (gy - sy) <= (age < 0.25 ? 1 : age < 0.6 ? 2.5 : 5) && (age < 0.8 || hash(gx, gy) > 0.5)
        s = isPuff && kind > 0.5 ? (age < 0.45 ? 47 : 65) : s
        kind = isPuff && kind > 0.5 ? 1 : kind
      }
    }

    // Moths round the porch lamp.
    if (xr >= -41 && xr <= -31 && gy >= 62 && gy < 73) {
      for (let k = 0; k < 4; k++) {
        const isMoth = xr === -36 + floor(3.6 * sin(time * (0.8 + 0.17 * k) + k * 1.7) + 0.5) && gy === 67 + floor(2.6 * sin(time * (1.1 + 0.13 * k) + k * 2.9) + 0.5)
        s = isMoth && kind !== 6 ? 44 : s
      }
    }
    // Fireflies over the bush.
    if (xr >= -9 && gy >= 60 && gy < 76) {
      for (let k = 0; k < 3; k++) {
        const isFly = xr === -5 + floor(3.2 * sin(time * (0.31 + 0.07 * k) + k * 2.1) + 0.5) && gy === 67 + floor(5 * sin(time * (0.23 + 0.05 * k) + k * 1.3) + 0.5) && sin(time * 0.9 + k * 2) > 0.1
        s = isFly ? 55 : s
        kind = isFly ? 6 : kind
      }
    }

    const ink = PAL.at(s)
    r = ink.x
    g = ink.y
    b = ink.z

    // Stars twinkle, far lights and windows waver, and the lamp whitens as it flares.
    const twinkle = kind === 3 || kind === 4 ? floor((0.62 + 0.38 * sin(time * (0.7 + 0.9 * hash(gx, gy)) + gx * 7.1 + gy * 3.7)) * 4 + 0.5) / 4 : kind === 8 ? 0.72 + 0.28 * sin(time * 0.6 + gx * 2.3) : kind === 6 ? 0.93 + 0.07 * sin(time * 1.3 + gx * 0.9) : 1
    r = r * twinkle
    g = g * twinkle
    b = b * twinkle
    const isLamp = kind === 7
    r = isLamp ? r + (1 - r) * 0.7 * flare : r
    g = isLamp ? g + (1 - g) * 0.7 * flare : g
    b = isLamp ? b + (1 - b) * 0.7 * flare : b

    // The beam: a cone of light from the lamp, in a few plain steps with a checker between them.
    // It is put out behind the chat and under the sidebar.
    const vx = gx - (cols - LAMP_X)
    const vy = gy - LAMP_Y
    const along = vx * aim.x + vy * aim.y
    const off = abs(vx * aim.y - vy * aim.x)
    const inBeam = along > 3 ? 1 - smoothstep(0.15, 1, off / (2.4 + along * (0.07 + 0.025 * flare))) : 0
    const u = ((gx + 0.5) * px) / size.x
    const hush = (1 - 0.8 * smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)) * (1 - smoothstep(0.18, 0.1, u))
    const checker = mod(gx + gy, 2) < 1 ? 0.3 : 0.7
    const raw = (inBeam * (0.6 + 0.3 * flare) * hush) / (1 + along / 100)
    const glitter = kind === 2 && raw > 0.04 && hash(gx * 1.3, gy + floor(time * 1.5) * 2.7) > 0.9 ? 0.55 : 0
    const lit = isLamp ? 0 : floor(raw * 6 + checker) / 6
    // Warm in the air and on the land, and cool where it lies on the water.
    const beam = lit * (kind === 0 ? 0.5 : kind === 2 ? 0 : 0.6) + glitter
    const pool = kind === 2 ? lit : 0
    // The lamp's own glow round the lamp room, wider when it flares.
    const halo = clamp(1 - sqrt(vx * vx + vy * vy) / (5.5 + 9 * flare), 0, 1)
    const glow = isLamp ? 0 : floor(halo * (0.55 + 0.4 * flare) * 4 + checker) / 4
    r = r + beam + pool * 0.42 + glow * 0.8
    g = g + beam * 0.86 + pool * 0.6 + glow * 0.68
    b = b + beam * 0.5 + pool * 0.95 + glow * 0.4
  }
  return vec4(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1), 1)
})

const night = picture(p => {
  const px = size.y / ROWS
  const cx = min(floor(p.point.x / px), WIDE - 1)
  const cy = min(floor(p.point.y / px), ROWS - 1)
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const c = live.at(vec2(cx, cy))
  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.865, 0.8, u)
  const calm = (1 - 0.74 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const fx = u - 0.5
  const fy = v - 0.5
  const frame = calm * (1 - 0.3 * (fx * fx + fy * fy))
  return vec4(clamp(c.x * frame, 0, 1), clamp(c.y * frame, 0, 1), clamp((c.z + 0.02 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [land, state, live, night] })

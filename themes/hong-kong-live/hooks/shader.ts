// Hong Kong Live. An old street on a wet night, in pixel art: tenement fronts with lit windows,
// balconies, laundry, and air conditioners, shops along the pavement with a steaming noodle stall,
// neon signs hung out over the road for tea, gold, snacks, and an ice room, and behind the roofs the
// towers of the harbor. A double-decker tram rolls past, people cross the pavement under umbrellas,
// and the road holds all of it upside down in the rain. A pointer turns the neon near it up, and a
// press sends a ring across the wet road and a surge through every sign. The signs are plain words
// drawn by hand here, square by square, and no real shop's.
// Three passes. "street" is what holds still, drawn once; "scene" adds what moves, both one texel to
// a square of the grid; the picture enlarges them and adds the reflections and the glow.
import { abs, buffer, clamp, exp, floor, fract, int, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const ROWS = 170
const WIDE = 520
// Where the road ends and the pavement begins, and where the shops do.
const ROAD = 34
const WALK = 40

// The letters, eleven squares by eleven, a row to a number, from the top down: tea, ice, room, gold,
// rice, small, and eat. "Ice room" is what an old Hong Kong cafe calls itself.
const GLYPHS = table([
  [260], [2047], [260], [32], [216], [806], [1057], [508], [32], [292], [610],
  [1040], [530], [26], [732], [344], [92], [660], [1170], [1297], [16], [48],
  [32], [2047], [1025], [508], [64], [136], [508], [36], [508], [32], [2047],
  [32], [80], [136], [260], [1787], [32], [508], [32], [292], [168], [2047],
  [32], [546], [292], [168], [2047], [112], [168], [292], [546], [1057], [32],
  [32], [32], [32], [292], [292], [546], [546], [1057], [32], [160], [96],
  [32], [216], [806], [1273], [136], [248], [136], [249], [146], [172], [451],
], 'int')

// The signs: how far across the window, the foot of its lowest letter, how many letters, and which
// (the upper one, then the lower), then the color of the tubes.
const SIGNS = table([
  [0.196, 92, 2, 1], [0.268, 74, 1, 0], [0.334, 101, 2, 5], [0.42, 78, 1, 4],
  [0.56, 98, 1, 3], [0.7, 82, 2, 1], [0.806, 96, 2, 5], [0.862, 70, 1, 0],
  [0.927, 99, 1, 3],
])
const TUBES = table([
  [0.2, 0.95, 1], [0.25, 1, 0.5], [1, 0.62, 0.15], [1, 0.3, 0.55],
  [1, 0.82, 0.25], [1, 0.3, 0.6], [0.3, 0.85, 1], [1, 0.36, 0.3],
  [1, 0.8, 0.2],
])

const street: Buffer = buffer({ size: [WIDE, ROWS], once: true, filter: 'nearest' }, (p): vec4 => {
  const cols = (size.x / size.y) * ROWS
  const gx = p.cell.x
  const gy = p.cell.y
  let r = 0
  let g = 0
  let b = 0
  // How brightly a square shines in the dark, for the glow the picture adds round it.
  let shine = 0
  const put = (on: boolean, cr: number, cg: number, cb: number) => {
    r = on ? cr : r
    g = on ? cg : g
    b = on ? cb : b
    shine = on ? 0 : shine
  }

  // The night over the harbor, lit from below, and the towers with their windows.
  const band = floor(gy / 9)
  r = 0.075 + 0.0035 * (18 - band)
  g = 0.045 + 0.0055 * (18 - band)
  b = 0.15 + 0.009 * (18 - band)
  const far = floor((gx + 4) / 15)
  const farIn = gx + 4 - far * 15
  const farTop = 112 + floor(40 * hash(far + 3, 8))
  put(farIn < 13 && gy < farTop, 0.07, 0.085, 0.2)
  put(farIn < 13 && gy < farTop && fract(farIn / 3) > 0.3 && fract(gy / 3) > 0.3 && hash(gx, gy) > 0.66, 0.36, 0.42, 0.62)
  put(farIn === 6 && gy >= farTop && gy < farTop + 5, 0.12, 0.13, 0.28)
  // Two tall towers over the rest: a slim one that steps in toward its top on the left, and one
  // crossed with lines of light on the right.
  const ta = gx - floor(cols * 0.232)
  const waist = gy < 128 ? 8 : gy < 142 ? 6 : gy < 152 ? 4 : gy < 158 ? 2 : 0
  put(abs(ta) < waist, 0.1, 0.11, 0.26)
  put(abs(ta) < waist && fract(gy / 4) < 0.25, 0.42, 0.4, 0.7)
  put(abs(ta) < waist && (gy === 127 || gy === 141 || gy === 151 || gy === 157), 0.95, 0.75, 0.5)
  put(ta === 0 && gy >= 158 && gy < 167, 0.6, 0.55, 0.75)
  const tb = gx - floor(cols * 0.885)
  const slope = max(gy - 138, 0) * 0.5
  const isTall = abs(tb) < 9 - slope && gy < 154
  put(isTall, 0.09, 0.12, 0.27)
  put(isTall && (abs(tb + (gy % 18) - 9) < 1 || abs(tb - (gy % 18) + 9) < 1), 0.5, 0.75, 0.95)
  put(abs(tb) < 1 && gy >= 154 && gy < 164, 0.5, 0.6, 0.8)

  // The tenements: fronts of different heights and paint, four floors of windows each, balconies,
  // air conditioners that drip, and washing on poles.
  const house = floor((gx + 9) / 44)
  const at = gx + 9 - house * 44
  const paint = hash(house + 2, 5)
  const roof = 106 + floor(17 * hash(house + 7, 3))
  const isWall = gy >= WALK && gy < roof
  const shade = 0.8 + 0.2 * hash(floor(gx / 2), floor(gy / 2))
  const tone = floor(paint * 4)
  put(isWall, shade * (tone < 1 ? 0.2 : tone < 2 ? 0.16 : tone < 3 ? 0.24 : 0.15), shade * (tone < 1 ? 0.15 : tone < 2 ? 0.2 : tone < 3 ? 0.17 : 0.15), shade * (tone < 1 ? 0.2 : tone < 2 ? 0.24 : tone < 3 ? 0.17 : 0.27))
  put(isWall && (at < 1 || at === 43), 0.05, 0.05, 0.09)
  put(gy >= roof - 2 && gy < roof && at < 44, 0.3, 0.27, 0.34)
  const story = floor((gy - 66) / 15)
  const inStory = gy - 66 - story * 15
  const pane = floor(at / 11)
  const inPane = at - pane * 11
  const isUp = gy >= 66 && gy < roof - 5 && story >= 0
  const lamp = hash(house * 4 + pane + 9, story + 21)
  const isPane = isUp && inPane >= 2 && inPane < 9 && inStory >= 3 && inStory < 11
  put(isPane, 0.045, 0.05, 0.1)
  const isLit = isPane && lamp > 0.42
  const warm = fract(lamp * 13)
  put(isLit, warm < 0.7 ? 0.98 : 0.55, warm < 0.7 ? 0.7 : 0.85, warm < 0.7 ? 0.36 : 0.95)
  shine = isLit ? 0.22 : shine
  put(isLit && lamp > 0.8 && inPane < 5, 0.62, 0.36, 0.26)
  put(isPane && (inPane === 5 || inStory === 7), 0.1, 0.09, 0.13)
  // A ledge under each floor, some of them balconies with a rail.
  put(isUp && inStory < 1, 0.27, 0.25, 0.32)
  const hasRail = hash(house + 5, story + 2) > 0.5
  put(isUp && hasRail && inStory < 4 && fract(at / 3) < 0.34, 0.3, 0.36, 0.42)
  // Air conditioners under some windows, and washing hung out from others.
  const box = hash(house * 4 + pane, story + 40)
  put(isUp && box > 0.68 && inPane >= 3 && inPane < 8 && inStory >= 0 && inStory < 4, 0.52, 0.54, 0.6)
  put(isUp && box > 0.68 && inPane >= 4 && inPane < 7 && inStory === 1, 0.2, 0.2, 0.26)
  const isLine = isUp && box < 0.24
  const cloth = hash(gx - fract(at / 3) * 3 + 2, story + 60)
  put(isLine && inStory === 3, 0.6, 0.6, 0.66)
  put(isLine && inStory < 3 && inStory >= 0 && fract(at / 3) > 0.1 && inPane > 0, cloth < 0.33 ? 0.78 : cloth < 0.66 ? 0.32 : 0.85, cloth < 0.33 ? 0.3 : cloth < 0.66 ? 0.5 : 0.82, cloth < 0.33 ? 0.34 : cloth < 0.66 ? 0.74 : 0.72)
  // Water tanks and aerials on the roofs.
  put(gy >= roof && gy < roof + 6 && at > 9 && at < 18, 0.13, 0.13, 0.2)
  put(gy >= roof && gy < roof + 13 && at === 31, 0.2, 0.2, 0.3)
  put(gy >= roof + 8 && gy < roof + 13 && at > 27 && at < 36 && fract(gy / 2) < 0.3, 0.2, 0.2, 0.3)

  // The shops: open fronts full of light, each its own, with a striped awning.
  const isShop = gy >= WALK && gy < 64
  const goods = hash(house + 1, 77)
  const kind = floor(goods * 4)
  const lr = kind < 1 ? 1 : kind < 2 ? 0.75 : kind < 3 ? 1 : 0.98
  const lg = kind < 1 ? 0.78 : kind < 2 ? 0.95 : kind < 3 ? 0.6 : 0.88
  const lb = kind < 1 ? 0.42 : kind < 2 ? 0.92 : kind < 3 ? 0.42 : 0.66
  const inside = isShop && at > 2 && at < 41 && gy < 57
  put(isShop, 0.08, 0.07, 0.11)
  put(inside, lr * 0.85, lg * 0.85, lb * 0.85)
  shine = inside ? 0.5 : shine
  const shelf = floor((gy - WALK) / 5)
  const jar = hash(floor(at / 2) + house * 30, shelf + 3)
  put(inside && fract((gy - WALK) / 5) > 0.25 && jar > 0.45, lr * (0.3 + 0.6 * fract(jar * 7)), lg * (0.2 + 0.6 * fract(jar * 11)), lb * (0.2 + 0.7 * fract(jar * 17)))
  put(inside && fract((gy - WALK) / 5) < 0.15, 0.3, 0.2, 0.15)
  put(inside && (at === 15 || at === 28), 0.12, 0.1, 0.13)
  put(inside && at > 15 && at < 28 && gy < 55 && kind !== 2, 0.2, 0.13, 0.12)
  put(inside && at > 17 && at < 26 && gy >= WALK + 3 && gy < 53 && kind !== 2, lr, lg, lb)
  const stripe = fract(at / 6) < 0.5
  const isAwning = gy >= 57 && gy < 63 && at > 0 && at < 43
  put(isAwning, stripe ? 0.85 : kind < 2 ? 0.7 : 0.16, stripe ? 0.82 : kind < 2 ? 0.16 : 0.46, stripe ? 0.76 : kind < 2 ? 0.2 : 0.42)
  put(isAwning && gy === 57 && stripe, 0.4, 0.38, 0.4)

  // The pavement and its edge, the road with its tram rails, and the wire overhead.
  put(gy < WALK, 0.2, 0.2, 0.27)
  put(gy < WALK && fract((gx + gy * 2) / 9) < 0.12, 0.14, 0.14, 0.2)
  put(gy === ROAD + 1 || gy === ROAD, 0.34, 0.34, 0.42)
  put(gy < ROAD, 0.045, 0.05, 0.095)
  put(gy === 27 || gy === 18, 0.26, 0.28, 0.38)
  return vec4(r, g, b, shine)
})

// What a pointer does to the neon near it, and how hard a press surges it all.
const touch = (gx: number, gy: number) => {
  let near = 0
  let surge = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const fx = gx - (finger.at.x / size.y) * ROWS
    const fy = gy - (finger.at.y / size.y) * ROWS
    near = max(near, here * (1 - (fx * fx + fy * fy) / 2200))
    surge = max(surge, finger.down * (1 - finger.age / 1.3))
  }
  return vec2(max(near, 0), max(surge, 0))
}

const scene: Buffer = buffer({ size: [WIDE, ROWS], filter: 'nearest' }, (p): vec4 => {
  const cols = (size.x / size.y) * ROWS
  const gx = p.cell.x
  const gy = p.cell.y
  const still = street.at(vec2(gx, gy))
  let r = still.x
  let g = still.y
  let b = still.z
  let shine = still.w
  const put = (on: boolean, cr: number, cg: number, cb: number, light: number) => {
    r = on ? cr : r
    g = on ? cg : g
    b = on ? cb : b
    shine = on ? light : shine
  }
  const hand = touch(gx, gy)

  // Steam off the noodle stalls.
  for (const k of range(3)) {
    const puff = fract(time * 0.17 + k / 3)
    const sx = gx - floor(cols * 0.225) - floor(3 * sin(puff * 7 + k * 2) + puff * 5)
    const sy = gy - 55 - floor(puff * 30)
    const big = 5 + 26 * puff
    const isPuff = sx * sx + sy * sy < big && fract((gx + gy) / 2) > 0.25 * (1 + puff)
    put(isPuff, mix(r, 0.86, 0.45), mix(g, 0.84, 0.45), mix(b, 0.9, 0.45), shine * 0.6)
  }

  // The neon: a dark board on a bracket, a tube round its edge, and the letters in it. One here and
  // there stutters.
  for (const k of range(9)) {
    const sign = SIGNS.at(k)
    const tube = TUBES.at(k)
    const left = floor(cols * sign.x) - 8
    const u = gx - left
    const v = gy - sign.y
    const tall = sign.z * 14 + 4
    if (u >= -9 && u < 17 && v >= -1 && v < tall + 3) {
      const isBoard = u >= 0 && u < 17 && v >= 0 && v < tall
      const isEdge = isBoard && (u === 0 || u === 16 || v === 0 || v === tall - 1)
      const letter = floor((v - 2) / 14)
      const lu = u - 3
      const lv = 10 - (v - 3 - letter * 14)
      const which = sign.z < 1.5 ? sign.w : letter > 0.5 ? sign.w : sign.w < 2 ? 2 : 6
      let isInk = false
      if (isBoard && lu >= 0 && lu < 11 && lv >= 0 && lv < 11 && letter >= 0 && letter < sign.z) {
        isInk = ((GLYPHS.at(which * 11 + lv) >> int(10 - lu)) & 1) === 1
      }
      const beat = hash(floor(time * 4), k + 3)
      const isTired = k === 3 || k === 7
      const power = (isTired && fract(time / 7 + k * 0.3) < 0.22 && beat < 0.5 ? 0.25 : 1) * (0.92 + 0.08 * sin(time * 3 + k * 2)) * (1 + 0.25 * hand.x + 0.4 * hand.y * (0.6 + 0.4 * sin(time * 13)))
      put(u >= -9 && u < 0 && (v === tall - 4 || v === 3), 0.2, 0.2, 0.28, 0)
      put(isBoard, 0.05, 0.03, 0.08, 0)
      put(isEdge, min(tube.x * power, 1), min(tube.y * power, 1), min(tube.z * power, 1), 0.9 * power)
      put(isInk, min((0.35 + 0.65 * tube.x) * power, 1), min((0.35 + 0.65 * tube.y) * power, 1), min((0.35 + 0.65 * tube.z) * power, 1), power)
    }
  }

  // People on the pavement under umbrellas, some one way and some the other.
  for (const k of range(7)) {
    const way = fract(k * 0.5) < 0.25 ? 1 : -1
    const span = cols + 40
    const walked = k * span * 0.151 + way * time * (3.4 + 0.9 * fract(k * 0.37)) + span * 40
    const wx = floor(walked - floor(walked / span) * span) - 20
    const u = gx - wx
    const v = gy - (WALK - 4 - fract(k * 0.7) * 2 + (fract(time * 1.7 + k * 0.3) < 0.5 ? 0 : 1))
    if (abs(u) < 10 && v >= -2 && v < 25) {
      const coat = fract(k * 0.618)
      const step2 = fract(time * 1.7 + k * 0.3) < 0.5 ? 1 : 0
      put(v < 5 && (u === -1 - step2 || u === 1 + step2), 0.06, 0.06, 0.1, 0)
      put(v >= 4 && v < 13 && abs(u) < 3, 0.12 + 0.25 * coat, 0.13 + 0.1 * coat, 0.24 + 0.1 * fract(coat * 3), 0)
      put(v >= 13 && v < 17 && abs(u) < 2, 0.9, 0.68, 0.52, 0)
      put(v >= 15 && v < 18 && abs(u) < 2, 0.08, 0.06, 0.08, 0)
      put(u === 3 * way && v >= 9 && v < 20, 0.6, 0.6, 0.66, 0)
      const top = 24 - (u * u) / 11
      const hue = floor(coat * 5)
      put(v >= 18 && v < top, hue < 1 ? 0.92 : hue < 2 ? 0.98 : hue < 3 ? 0.25 : hue < 4 ? 0.9 : 0.55, hue < 1 ? 0.24 : hue < 2 ? 0.78 : hue < 3 ? 0.72 : hue < 4 ? 0.9 : 0.36, hue < 1 ? 0.3 : hue < 2 ? 0.24 : hue < 3 ? 0.8 : hue < 4 ? 0.95 : 0.85, 0)
      put(v === 18 && v < top && fract((u + 20) / 4) < 0.3, 0.1, 0.08, 0.14, 0)
    }
  }

  // The tram: two lit decks in green and cream, a pole up to the wire, and a lamp on its nose.
  const run = cols + 150
  const gone = time * 17 + 174
  const tram = floor(cols + 50 - (gone - floor(gone / run) * run))
  const u = gx - tram
  const v = gy - 25
  if (u >= -4 && u < 60 && v >= 0 && v < 58) {
    const isBody = u >= 0 && u < 54 && v >= 4 && v < 46 && !((u < 2 || u > 51) && v > 43)
    put(isBody, 0.1, 0.42, 0.3, 0)
    put(isBody && (v < 7 || v === 24 || v === 25 || v > 43), 0.88, 0.84, 0.7, 0)
    const pane2 = u - 3 - floor((u - 3) / 8) * 8
    const isGlass = u >= 3 && u < 51 && pane2 < 7 && ((v >= 14 && v < 22) || (v >= 30 && v < 40))
    put(isGlass, 1, 0.86, 0.55, 0.55)
    const rider = hash(floor((u - 3) / 8) + 3, v > 26 ? 5 : 9)
    const ru = pane2 - 3
    const rv = v > 26 ? v - 30 : v - 14
    put(isGlass && rider > 0.4 && ((abs(ru) < 2 && rv < 6 && rv > 2) || (abs(ru) < 3 && rv <= 2)), 0.28, 0.17, 0.18, 0.1)
    put(u >= 5 && u < 12 && v >= 5 && v < 22 && !(v >= 14 && pane2 < 7), 0.07, 0.3, 0.22, 0)
    put(u < 1 && v >= 8 && v < 12 && u >= -1, 1, 0.95, 0.7, 1)
    const wheel = (c: number) => (u - c) * (u - c) + (v - 3) * (v - 3) < 12
    put(wheel(14) || wheel(40), 0.05, 0.05, 0.08, 0)
    put(v >= 46 && v < 57 && abs(u - 27 - (v - 46) * 0.6) < 0.8, 0.42, 0.42, 0.5, 0)
  }
  put(gy === 82 && u > -300, r + 0.09, g + 0.09, b + 0.12, shine)
  return vec4(r, g, b, shine)
})

// A streak's light along its length: bright at the head, gone by a quarter of the way up.
const smooth = (t: number) => clamp(1 - t * 3.4, 0, 1)

const night = picture(p => {
  const px = size.y / ROWS
  const cols = size.x / px
  const fx = p.point.x / px
  const fy = p.point.y / px
  const gx = floor(fx)
  const gy = floor(fy)

  // A ring that runs out over the wet road from a press.
  let ring = 0
  for (const finger of pointers) {
    const rx = (p.point.x - finger.at.x) / px
    const ry = ((p.point.y - min(finger.at.y, ROAD * px * 0.6)) / px) * 2.6
    const gap = sqrt(rx * rx + ry * ry) - 60 * finger.age
    ring = max(ring, finger.down * (1 - finger.age) * (1 - abs(gap) / 5))
  }

  // On the road, the street again, upside down, stretched and broken by the rain.
  const isRoad = gy < ROAD
  const row = floor(gy / 2)
  const slide = isRoad ? floor(1.6 * sin(row * 1.9 + time * 1.7) + 1.4 * sin(row * 0.7 - time * 1.1) + 3 * ring) : 0
  const from = isRoad ? ROAD + 4 + (ROAD - gy) * 2.1 : gy
  const c = scene.at(vec2(clamp(gx + slide, 0, WIDE - 1), min(from, ROWS - 1)))
  const own = street.at(vec2(min(gx, WIDE - 1), gy))
  const depth = isRoad ? 0.62 - 0.012 * (ROAD - gy) : 1
  let r = isRoad ? own.x * 0.8 + c.x * depth * (0.55 + 1.25 * c.w) + ring * 0.2 : c.x
  let g = isRoad ? own.y * 0.8 + c.y * depth * (0.55 + 1.25 * c.w) + ring * 0.25 : c.y
  let b = isRoad ? own.z * 0.8 + c.z * depth * (0.55 + 1.25 * c.w) + ring * 0.3 : c.z

  // The neon's glow in the wet air.
  const beat = touch(-9999, 0)
  for (const k of range(9)) {
    const sign = SIGNS.at(k)
    const tube = TUBES.at(k)
    const tall = sign.z * 14 + 4
    const wx = max(abs(fx - floor(cols * sign.x)) - 8, 0)
    const y0 = isRoad ? from : fy
    const wy = max(abs(y0 - sign.y - tall / 2) - tall / 2, 0)
    const halo = (0.3 / (1 + (wx * wx + wy * wy) / 90)) * (1 + 0.6 * beat.y) * (isRoad ? 0.75 : 1)
    r = r + halo * tube.x * 0.7
    g = g + halo * tube.y * 0.6
    b = b + halo * tube.z * 0.75
  }

  // The rain: thin streaks, near and far, falling a little aslant.
  const rain = (scale: number, fall: number, seed: number, thick: number) => {
    const x = (fx + fy * 0.16) / scale
    const col = floor(x)
    const pace = fy / (scale * 9) + time * fall * (0.8 + 0.4 * hash(col, seed))
    const drop = hash(col + 5, floor(pace) + seed)
    return drop > 0.72 && abs(fract(x) - 0.5) < thick ? smooth(fract(pace)) : 0
  }
  const wet = rain(3.1, 1.9, 3, 0.1) * 0.16 + rain(6.3, 2.6, 9, 0.08) * 0.24
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const frame = 1 - 0.55 * (ex * ex + ey * ey)
  // Quieter behind the chat, so its words stay easy to read.
  const calm = 1 - 0.46 * smoothstep(0.3, 0.38, p.point.x / size.x) * (1 - smoothstep(0.78, 0.86, p.point.x / size.x))
  return vec4(min(r + wet * 0.8, 1) * frame * calm, min(g + wet * 0.9, 1) * frame * calm, min(b + wet, 1) * frame * calm, 1)
})

export default shader({ fps: 30, passes: [street, scene, night] })

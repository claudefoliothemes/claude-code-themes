// Christmas Eve Live. A living room on Christmas Eve in pixel art: a brick fireplace with a fire
// going and three stockings on the mantel, a wreath over it, a cat asleep on the rug, a window with
// snow coming down past a moon and two pines, and a tree with lights, ornaments, tinsel, a star,
// and presents under it. A string of colored bulbs hangs along the ceiling. The fire lights the
// room and flickers; every bulb twinkles on its own; a pointer warms what is near it and wakes the
// lights there, and a press makes the fire flare and every light come on at once.
// One buffer and a picture. "room" is everything that holds still, drawn once on a grid 160 rows
// tall and kept. The picture reads it where it stands, which costs almost nothing, and adds what
// moves: the flames, the light they throw, the bulbs, the candles, the star, and the snow.
import { abs, buffer, clamp, floor, fract, max, min, picture, pointers, shader, sin, size, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The room is this many squares tall, and the floor comes up to this row.
const ROWS = 160
const FLOOR = 30
// Where things stand, as shares of the window's width: beside the chat, not behind it.
const FIRE_AT = 0.255
const WINDOW_AT = 0.585
const TREE_AT = 0.868

const room: Buffer = buffer({ scale: 1, once: true, filter: 'nearest' }, (p): vec4 => {
  const px = size.y / ROWS
  const gx = floor((p.uv.x * size.x) / px)
  const gy = floor((p.uv.y * size.y) / px)
  const cols = size.x / px
  const fx = floor(cols * FIRE_AT)
  const wx = floor(cols * WINDOW_AT)
  const tx = floor(cols * TREE_AT)

  let r = 0
  let g = 0
  let b = 0
  const put = (on: boolean, cr: number, cg: number, cb: number) => {
    r = on ? cr : r
    g = on ? cg : g
    b = on ? cb : b
  }
  const box = (x0: number, y0: number, x1: number, y1: number) => gx >= x0 && gx < x1 && gy >= y0 && gy < y1

  // Wallpaper in stripes, wood panels under a rail, and a baseboard.
  const stripe = fract(gx / 8) < 0.5 ? 1 : 0.88
  r = 0.37 * stripe
  g = 0.15 * stripe
  b = 0.2 * stripe
  put(gy < 58, 0.31, 0.175, 0.13)
  put(gy < 56 && fract(gx / 14) < 0.07, 0.22, 0.12, 0.09)
  put(gy >= 56 && gy < 58, 0.44, 0.26, 0.18)
  put(gy >= FLOOR && gy < FLOOR + 3, 0.2, 0.11, 0.08)

  // Floorboards.
  const plank = floor(gy / 6)
  put(gy < FLOOR, 0.41, 0.235, 0.135)
  put(gy < FLOOR && hash(floor(gx / 3), gy) > 0.88, 0.45, 0.265, 0.155)
  put(gy < FLOOR && (fract(gy / 6) < 0.1 || fract((gx + plank * 23) / 46) < 0.03), 0.28, 0.15, 0.09)

  // A red rug with a cream border in front of the fire.
  const rugX = abs(gx - fx)
  const onRug = rugX < 37 && gy >= 5 && gy < 23 && !(rugX > 34 && (gy < 7 || gy >= 21))
  put(onRug, 0.6, 0.13, 0.15)
  put(onRug && fract((rugX + abs(gy - 14) * 2) / 12) < 0.18, 0.74, 0.3, 0.2)
  put(onRug && (rugX > 33 || gy < 7 || gy >= 21), 0.86, 0.76, 0.58)

  // Firewood stacked by the hearth, seen end on.
  const logX = fract((gx + (fract(floor(gy / 8) / 2) < 0.25 ? 0 : 4)) / 8) * 8 - 3.5
  const logY = fract((gy + 2) / 8) * 8 - 3.5
  const round = logX * logX + logY * logY
  const stack = box(4, FLOOR, 28, 46)
  put(stack, 0.16, 0.09, 0.06)
  put(stack && round < 13, 0.5, 0.33, 0.2)
  put(stack && round < 6, 0.64, 0.46, 0.29)
  put(stack && round < 1, 0.5, 0.33, 0.2)

  // The fireplace: a stone hearth, brick all the way up, an arched firebox, and a wooden mantel.
  const dxF = gx - fx
  const adx = abs(dxF)
  put(box(fx - 34, FLOOR, fx + 34, 34), 0.5, 0.47, 0.46)
  put(box(fx - 34, 33, fx + 34, 34), 0.62, 0.59, 0.57)
  const course = floor(gy / 4)
  const along = gx + (fract(course / 2) < 0.25 ? 0 : 4)
  const mortar = fract(gy / 4) < 0.2 || fract(along / 8) < 0.1
  const tone = 0.84 + 0.3 * hash(floor(along / 8), course)
  const brick = box(fx - 28, 34, fx + 28, 86) || box(fx - 23, 91, fx + 23, ROWS)
  const high = gy >= 91 ? 0.82 : 1
  put(brick, 0.56 * tone * high, 0.23 * tone * high, 0.17 * tone * high)
  put(brick && mortar, 0.3 * high, 0.17 * high, 0.14 * high)
  const inBox = adx < 17 && gy >= 34 && gy < 62 && !(gy >= 58 && adx > 13) && !(gy >= 60 && adx > 9)
  put(inBox, 0.075, 0.035, 0.035)
  put(inBox && mortar, 0.11, 0.05, 0.045)
  // Two logs on the fire, their ends pale.
  put(box(fx - 12, 35, fx + 12, 39), 0.34, 0.17, 0.08)
  put(box(fx - 8, 39, fx + 9, 42), 0.3, 0.14, 0.07)
  put(box(fx - 12, 35, fx - 10, 39) || box(fx + 10, 35, fx + 12, 39), 0.6, 0.38, 0.2)
  put(box(fx - 30, 80, fx - 26, 86) || box(fx + 26, 80, fx + 30, 86), 0.4, 0.23, 0.13)
  put(box(fx - 34, 86, fx + 34, 91), 0.46, 0.265, 0.155)
  put(box(fx - 34, 90, fx + 34, 91), 0.62, 0.38, 0.23)
  put(box(fx - 34, 86, fx + 34, 87), 0.3, 0.17, 0.1)

  // Three stockings hang from it, each with a white cuff, heel, and toe.
  const stocking = (sx: number, cr: number, cg: number, cb: number) => {
    const sock = box(sx - 3, 70, sx + 4, 82) || (box(sx - 3, 66, sx + 8, 71) && !(gx >= sx + 7 && gy < 67) && !(gx < sx - 2 && gy < 67))
    put(sock, cr, cg, cb)
    put(box(sx + 5, 67, sx + 8, 70) || box(sx - 3, 70, sx - 1, 73), 0.95, 0.93, 0.9)
    put(box(sx - 4, 82, sx + 5, 86), 0.95, 0.93, 0.9)
  }
  stocking(fx - 19, 0.8, 0.15, 0.17)
  stocking(fx, 0.14, 0.46, 0.25)
  stocking(fx + 19, 0.8, 0.15, 0.17)

  // Greenery along the mantel, a candle at each end, and a wreath with a red bow on the bricks.
  put(box(fx - 32, 91, fx + 32, 93 + (hash(gx, 7) > 0.5 ? 1 : 0)), 0.1, 0.34, 0.18)
  put(box(fx - 32, 91, fx + 32, 92) && hash(gx, 3) > 0.6, 0.06, 0.24, 0.13)
  put(box(fx - 29, 91, fx - 26, 100) || box(fx + 26, 91, fx + 29, 100), 0.93, 0.87, 0.73)
  const ring = dxF * dxF + (gy - 121) * (gy - 121)
  const wreath = ring > 28 && ring < 122
  put(wreath, 0.11, 0.37, 0.2)
  put(wreath && hash(gx + 9, gy) > 0.62, 0.07, 0.26, 0.14)
  put(wreath && hash(gx, gy + 31) > 0.94, 0.85, 0.16, 0.16)
  put(adx < 6 && gy >= 108 && gy < 113 && abs(gy - 110) < adx * 0.5 + 0.7, 0.86, 0.15, 0.17)
  put(adx >= 1 && adx < 3 && gy >= 104 && gy < 108, 0.86, 0.15, 0.17)

  // A cat asleep on the rug, curled toward the fire.
  const cx = fx + 21
  const body = ((gx - cx) * (gx - cx)) / 81 + ((gy - 12) * (gy - 12)) / 22 < 1
  const head = ((gx - cx + 8) * (gx - cx + 8)) / 19 + ((gy - 13.5) * (gy - 13.5)) / 15 < 1
  put(body || head, 0.95, 0.92, 0.86)
  put(box(cx + 6, 8, cx + 14, 10), 0.6, 0.58, 0.6)
  put(body && !head && gx > cx + 1 && gy > 11, 0.6, 0.58, 0.6)
  put(box(cx - 12, 16, cx - 10, 19) || box(cx - 7, 16, cx - 5, 19), 0.6, 0.58, 0.6)
  put(box(cx - 11, 13, cx - 9, 14) || box(cx - 7, 13, cx - 5, 14), 0.25, 0.13, 0.08)

  // The window: a wooden frame and sill, green curtains on a brass rod, and the night outside.
  const dxW = gx - wx
  put(box(wx - 39, 148, wx + 39, 150), 0.66, 0.5, 0.24)
  put(box(wx - 28, 80, wx + 28, 144), 0.52, 0.31, 0.19)
  const inGlass = box(wx - 26, 82, wx + 26, 142) && abs(dxW) >= 1 && !(gy >= 111 && gy < 113)
  const up = (gy - 82) / 60
  put(inGlass, 0.05 + 0.03 * up, 0.07 + 0.05 * up, 0.19 + 0.13 * up)
  put(inGlass && gy > 108 && hash(gx + 5, gy + 2) > 0.992, 0.8, 0.85, 1)
  put(inGlass && (dxW - 14) * (dxW - 14) + (gy - 131) * (gy - 131) < 22, 0.97, 0.95, 0.8)
  put(inGlass && gy < 93 + 3 * sin(gx * 0.16) + 2 * sin(gx * 0.07 + 2), 0.6, 0.69, 0.88)
  put(inGlass && gy >= 90 && (abs(dxW + 14) * 1.7 < 110 - gy || abs(dxW - 9) * 1.6 < 104 - gy), 0.05, 0.13, 0.15)
  put(inGlass && gy < 84 + (hash(gx, 1) > 0.5 ? 1 : 0), 0.88, 0.92, 1)
  put(box(wx - 31, 78, wx + 31, 81), 0.6, 0.37, 0.23)
  const fold = fract(gx / 4) < 0.5 ? 1 : 0.8
  put(box(wx - 39, 76, wx - 28, 148) || box(wx + 28, 76, wx + 39, 148), 0.13 * fold, 0.36 * fold, 0.26 * fold)
  put(box(wx - 39, 104, wx - 28, 107) || box(wx + 28, 104, wx + 39, 107), 0.72, 0.56, 0.26)

  // The tree: a trunk in a red skirt, four tiers of branches, tinsel, and ornaments.
  const dxT = gx - tx
  const adt = abs(dxT)
  put(box(tx - 3, FLOOR, tx + 3, 40), 0.33, 0.19, 0.1)
  put(box(tx - 13, FLOOR, tx + 13, 33), 0.72, 0.14, 0.16)
  put(box(tx - 13, 32, tx + 13, 33), 0.95, 0.93, 0.9)
  const tier = (base: number, top: number, wide: number, tip: number) => gy >= base && gy < top && adt <= wide - ((wide - tip) * (gy - base)) / (top - base)
  const inTree = tier(38, 64, 31, 11) || tier(60, 86, 25, 8) || tier(82, 106, 19, 5) || tier(102, 124, 13, 0)
  const under = (gy >= 38 && gy < 40) || (gy >= 60 && gy < 62) || (gy >= 82 && gy < 84) || (gy >= 102 && gy < 104)
  const needle = hash(gx + 2, gy + 9)
  put(inTree, 0.09, 0.34, 0.19)
  put(inTree && needle > 0.7, 0.13, 0.45, 0.24)
  put(inTree && (under || needle < 0.16), 0.05, 0.22, 0.13)
  put(inTree && fract((dxT + gy * 0.9) / 24) < 0.085, 0.8, 0.63, 0.22)
  const bauble = hash(floor(gx / 9) + 3, floor(gy / 9) + 11)
  const ox = fract(gx / 9) * 9 - 4
  const oy = fract(gy / 9) * 9 - 4
  const isBall = inTree && bauble > 0.5 && ox * ox + oy * oy < 3.5
  const shade = fract(bauble * 7.7)
  put(isBall, shade < 0.34 ? 0.86 : shade < 0.67 ? 0.96 : 0.25, shade < 0.34 ? 0.16 : shade < 0.67 ? 0.76 : 0.52, shade < 0.34 ? 0.18 : shade < 0.67 ? 0.26 : 0.92)
  put(isBall && ox < -0.5 && oy > 0.5, 1, 0.95, 0.9)

  // Presents under it, each tied with a ribbon.
  const present = (x0: number, y1: number, x1: number, cr: number, cg: number, cb: number, rr: number, rg: number, rb: number) => {
    const mid = floor((x0 + x1) / 2)
    put(box(x0, FLOOR, x1, y1), cr, cg, cb)
    put(box(x0, y1 - 1, x1, y1), cr * 1.2, cg * 1.2, cb * 1.2)
    put(box(mid - 1, FLOOR, mid + 1, y1) || box(x0, y1 - 5, x1, y1 - 4), rr, rg, rb)
    put(box(mid - 3, y1, mid + 3, y1 + 2) && abs(gx - mid + 0.5) > 0.6, rr, rg, rb)
  }
  present(tx - 36, 43, tx - 21, 0.74, 0.14, 0.17, 0.96, 0.8, 0.3)
  present(tx - 20, 38, tx - 9, 0.2, 0.42, 0.78, 0.95, 0.94, 0.92)
  present(tx + 9, 45, tx + 26, 0.14, 0.48, 0.27, 0.86, 0.17, 0.18)
  present(tx + 25, 37, tx + 36, 0.9, 0.7, 0.26, 0.78, 0.14, 0.16)

  return vec4(r, g, b, 1)
})

const eve = picture(p => {
  const px = size.y / ROWS
  const gx = floor(p.point.x / px)
  const gy = floor(p.point.y / px)
  const cols = size.x / px
  const fx = floor(cols * FIRE_AT)
  const wx = floor(cols * WINDOW_AT)
  const tx = floor(cols * TREE_AT)

  const still = room.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  let r = still.x
  let g = still.y
  let b = still.z

  // What the pointers do: warm and wake what is near, and on a press, flare everything.
  let near = 0
  let flash = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const dx = (p.point.x - finger.at.x) / px
    const dy = (p.point.y - finger.at.y) / px
    const reach = max(1 - (dx * dx + dy * dy) / 1800, 0)
    near = max(near, here * reach * reach)
    flash = max(flash, finger.down * max(1 - finger.age / 0.9, 0))
  }

  // The fire. Each column of flame has a height of its own that changes ten times a second,
  // tallest in the middle; it is pale at the heart, orange around it, and red at the tips.
  const dxF = gx - fx
  const adx = abs(dxF)
  const inBox = adx < 17 && gy >= 34 && gy < 62 && !(gy >= 58 && adx > 13) && !(gy >= 60 && adx > 9)
  const beat = floor(time * 10)
  const lean = 1 - (dxF / 15) * (dxF / 15)
  const tall = 4 + (11 + 8 * max(near, flash)) * lean * (0.55 + 0.45 * hash(gx + 3, beat)) + 4 * hash(gx + 41, floor(time * 6))
  const rise = gy - 38
  const part = rise / tall
  const isFlame = inBox && rise >= 0 && part < 1 && lean > 0
  const heart = part < 0.34 && adx < 7
  r = isFlame ? 1 : r
  g = isFlame ? (heart ? 0.93 : part < 0.64 ? 0.6 : 0.24) : g
  b = isFlame ? (heart ? 0.56 : part < 0.64 ? 0.12 : 0.06) : b
  const isSpark = inBox && !isFlame && rise > 5 && hash(gx + 7, floor(gy - time * 15)) > 0.984
  r = isSpark ? 1 : r
  g = isSpark ? 0.7 : g
  b = isSpark ? 0.25 : b

  // The light in the room: the fire, which flickers, the tree's glow, and a little cold from the
  // window. The firebox and the night outside make their own.
  const dxW = gx - wx
  const inGlass = abs(dxW) < 26 && gy >= 82 && gy < 142
  const flicker = 0.8 + 0.12 * sin(time * 11.3) + 0.08 * sin(time * 23.7 + 1) + 0.5 * flash
  const fdy = gy - 46
  const fire = flicker / (1 + (dxF * dxF * 0.6 + fdy * fdy) / 1500)
  const dxT = gx - tx
  const tdy = gy - 80
  const tree = (0.8 + 0.2 * sin(time * 0.9)) / (1 + (dxT * dxT + tdy * tdy) / 1400)
  const isOwn = inBox || inGlass
  r = isOwn ? r : min(r * (0.36 + 1.25 * fire + 0.45 * tree + 0.55 * near), 1)
  g = isOwn ? g : min(g * (0.33 + 0.72 * fire + 0.5 * tree + 0.4 * near), 1)
  b = isOwn ? b : min(b * (0.5 + 0.3 * fire + 0.42 * tree + 0.2 * near), 1)

  // A bulb: its color by number, and how brightly it burns just now.
  let lampR = 0
  let lampG = 0
  let lampB = 0
  const bulb = (far: number, hue: number, pick: number, size1: number) => {
    const burn = clamp(0.55 + 0.45 * sin(time * (1.1 + 2.6 * pick) + pick * 40) + 0.6 * near + flash, 0.15, 1.4)
    const cr = hue < 1 ? 1 : hue < 2 ? 1 : hue < 3 ? 0.3 : 0.35
    const cg = hue < 1 ? 0.25 : hue < 2 ? 0.8 : hue < 3 ? 0.6 : 0.95
    const cb = hue < 1 ? 0.25 : hue < 2 ? 0.3 : hue < 3 ? 1 : 0.45
    const core = far < size1 ? 1 : 0
    const halo = far < size1 ? 0 : max(1 - (far - size1) / 3.4, 0)
    const lit = burn * (core + halo * halo * 0.8)
    r = core > 0.5 ? cr * (0.45 + 0.55 * burn) : r
    g = core > 0.5 ? cg * (0.45 + 0.55 * burn) : g
    b = core > 0.5 ? cb * (0.45 + 0.55 * burn) : b
    lampR = lampR + (1 - core) * cr * lit
    lampG = lampG + (1 - core) * cg * lit
    lampB = lampB + (1 - core) * cb * lit
  }

  // Lights on the tree: one to a patch of branches, each at a spot of its own.
  const adt = abs(dxT)
  const tier = (base: number, top: number, wide: number, tip: number) => gy >= base && gy < top && adt <= wide - ((wide - tip) * (gy - base)) / (top - base)
  const inTree = tier(38, 64, 31, 11) || tier(60, 86, 25, 8) || tier(82, 106, 19, 5) || tier(102, 124, 13, 0)
  if (inTree) {
    const patchX = floor(gx / 7)
    const patchY = floor(gy / 7)
    const pick = hash(patchX + 17, patchY + 5)
    const bx = patchX * 7 + 1 + floor(fract(pick * 13.7) * 5)
    const by = patchY * 7 + 1 + floor(fract(pick * 47.3) * 5)
    bulb(abs(gx - bx) + abs(gy - by) + (pick > 0.2 ? 0 : 9), floor(fract(pick * 91.1) * 4), pick, 0.5)
  }

  // The star, which pulses, and its glow.
  const starY = gy - 128
  const spokes = abs(dxT) + abs(starY)
  const isStar = (spokes < 6 && (abs(dxT) < 1.5 || abs(starY) < 1.5)) || spokes < 3
  const pulse = 0.82 + 0.18 * sin(time * 2.1) + 0.4 * flash
  r = isStar ? min(1.02 * pulse, 1) : r
  g = isStar ? min(0.88 * pulse, 1) : g
  b = isStar ? 0.34 * pulse : b
  const starGlow = isStar ? 0 : max(1 - spokes / 13, 0)
  lampR = lampR + starGlow * starGlow * pulse * 0.8
  lampG = lampG + starGlow * starGlow * pulse * 0.62
  lampB = lampB + starGlow * starGlow * pulse * 0.2

  // A string of bulbs along the ceiling, sagging between its hooks.
  if (gy > 138) {
    const span = fract(gx / 44)
    const wire = 157 - floor(9 * (1 - (2 * span - 1) * (2 * span - 1)) + 0.5)
    const isWire = gy >= wire && gy < wire + 1 && !inGlass
    r = isWire ? 0.07 : r
    g = isWire ? 0.06 : g
    b = isWire ? 0.06 : b
    const nth = floor(gx / 8)
    const offX = abs(fract(gx / 8) * 8 - 3.5)
    const offY = abs(gy - wire + 2)
    bulb(max(offX - 0.5, 0) + max(offY - 0.5, 0), floor(fract(nth / 4) * 4 + 0.5), hash(nth, 3), 0.5)
  }

  // Small bulbs in the greenery on the mantel, and a flame on each candle.
  if (gy >= 88 && gy < 108 && adx < 36) {
    const nth = floor((gx + 300) / 6)
    const offX = abs(fract((gx + 300) / 6) * 6 - 2.5)
    bulb(adx < 32 ? offX + abs(gy - 93) : 9, floor(fract(nth / 4) * 4 + 0.5), hash(nth, 9), 0.5)
    const side = dxF < 0 ? 0 : 1
    const wick = abs(adx - 27.5)
    const burnt = 2.5 + (hash(side + 5, beat) > 0.45 ? 1 : 0)
    const isCandle = wick < 1 && gy >= 100 && gy < 100 + burnt
    r = isCandle ? 1 : r
    g = isCandle ? (gy < 101 ? 0.92 : 0.7) : g
    b = isCandle ? (gy < 101 ? 0.6 : 0.2) : b
    const away = wick * wick + (gy - 101) * (gy - 101)
    const candle = isCandle ? 0 : max(1 - away / 40, 0)
    lampR = lampR + candle * candle * 0.55
    lampG = lampG + candle * candle * 0.36
    lampB = lampB + candle * candle * 0.1
  }

  // Snow outside, in two depths.
  if (inGlass && abs(dxW) >= 1 && !(gy >= 111 && gy < 113)) {
    const flake = hash(gx + 13, floor(gy + time * 6)) > 0.983 || hash(gx * 3 + 51, floor(gy + time * 10)) > 0.988
    r = flake ? 0.92 : r
    g = flake ? 0.95 : g
    b = flake ? 1 : b
  }

  // The lamps' light lands on whatever is near them, and the corners fall away a little.
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const frame = 1 - 0.5 * (ex * ex + ey * ey)
  return vec4(min(r + lampR * 0.5, 1) * frame, min(g + lampG * 0.5, 1) * frame, min(b + lampB * 0.5, 1) * frame, 1)
})

export default shader({ fps: 30, passes: [room, eve] })

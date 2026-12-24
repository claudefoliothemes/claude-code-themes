// Pocket Quest Live. A handheld game from the days of four shades of green, filling the window and
// playing itself: a small explorer in a hood runs through a night world, jumps every crate, stump,
// rock, and slime in the way, and picks up the coins over them, which the counter adds up. Behind it
// drift clouds, a castle with lit windows, mountains, and a pine wood, each at its own pace, under a
// big moon. A pointer is a lantern that lifts everything near it by a shade, and a press sends up a
// ring of coins and makes the explorer hop. Every sprite, letter, and shade is our own.
// One small buffer and a picture. "game" works out a shade, 0 to 3, for each square of the grid and
// no more, which costs next to nothing; the picture makes the squares big and gives them their
// greens, so nothing on the screen can be any other color.
import { abs, buffer, clamp, floor, fract, int, max, min, picture, pointers, range, shader, sin, size, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The screen is this many squares tall, the ground this deep, and the explorer stands beside the
// chat, at this share of the width.
const ROWS = 128
const GROUND = 33
const HERO_AT = 0.845
const PACE = 30
// One thing to jump in every stretch of the way, in its middle.
const STRETCH = 104

// The sprites, sixteen rows each from the top down. A row is three numbers of sixteen bits: which
// squares are drawn at all, and the low and high bit of their shade.
// HERO_A 0, HERO_B 1, SLIME 2, STUMP 3, CRATE 4, ROCK 5
const SPRITES = table([
  [4032, 0, 0], [8160, 4032, 4032], [16368, 8160, 8160], [16368, 6144, 8160],
  [16368, 4384, 7456], [16368, 4384, 7456], [16368, 4096, 8160], [8160, 0, 1920],
  [28640, 26496, 0], [65472, 65408, 1920], [28640, 26560, 1984], [8160, 1920, 1920],
  [8160, 4032, 0], [7920, 3168, 0], [15480, 6192, 0], [14392, 0, 0],
  [4032, 0, 0], [8160, 4032, 4032], [16368, 8160, 8160], [16368, 6144, 8160],
  [16368, 4384, 7456], [16368, 4384, 7456], [16368, 4096, 8160], [8160, 0, 1920],
  [36832, 34688, 0], [57280, 57216, 1920], [32736, 30656, 1984], [8160, 1920, 1920],
  [8160, 4032, 0], [4032, 1920, 0], [4080, 1632, 0], [3696, 0, 0],
  [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0],
  [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0],
  [2016, 0, 0], [8184, 2016, 2016], [16380, 8184, 8184], [16380, 6552, 6552],
  [32766, 14748, 14748], [32766, 16380, 16380], [32766, 0, 16380], [16380, 0, 0],
  [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0],
  [0, 0, 0], [0, 0, 0], [16380, 0, 0], [32766, 16380, 16380],
  [32766, 8196, 12300], [32766, 16380, 16380], [16380, 544, 7640], [16380, 544, 7640],
  [16380, 1584, 6600], [16380, 608, 7576], [32766, 1088, 15292], [32766, 0, 0],
  [0, 0, 0], [0, 0, 0], [65535, 0, 0], [65535, 32766, 32766],
  [65535, 16386, 32766], [65535, 16386, 24582], [65535, 16386, 28662], [65535, 16386, 26598],
  [65535, 16386, 27606], [65535, 16386, 27702], [65535, 16386, 27606], [65535, 16386, 26598],
  [65535, 16386, 28662], [65535, 16386, 24582], [65535, 16386, 32766], [65535, 0, 0],
  [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0],
  [0, 0, 0], [0, 0, 0], [0, 0, 0], [480, 0, 0],
  [2040, 448, 480], [4092, 1984, 2040], [8190, 3972, 4088], [16382, 7692, 8176],
  [32766, 15388, 16352], [32766, 14396, 16320], [65535, 28734, 32704], [65535, 0, 0],
], 'int')

// The counter's digits, three by five, a row to three bits.
const DIGITS = table([[31599], [11415], [29671], [29647], [23497], [31183], [31215], [29257], [31727], [31695]], 'int')

// The game itself, one texel to a square and wide enough for any window: just the shade.
const WIDE = 400
const game: Buffer = buffer({ size: [WIDE, ROWS], filter: 'nearest' }, (p): vec4 => {
  const px = size.y / ROWS
  const gx = p.cell.x
  const gy = p.cell.y
  const cols = size.x / px
  const cam = floor(time * PACE)
  const odd = fract((gx + gy) / 2) > 0.25
  let s = 0
  const put = (on: boolean, to: number) => {
    s = on ? to : s
  }

  // The sky: stars, a moon with its seas, and two banks of cloud.
  const star = hash(gx + 7, gy + 3)
  put(star > 0.9945 && gy > 66, fract(star * 97 + time * 0.23) < 0.75 ? 2 : 1)
  const mx = gx - floor(cols * 0.262)
  const my = gy - 87
  const moon = mx * mx + my * my
  put(moon < 330 && moon >= 170 && odd && moon < 260, 1)
  put(moon < 170, 3)
  put(moon < 170 && (mx - 4) * (mx - 4) + (my + 3) * (my + 3) > 150 && mx < 3, 3)
  put(moon < 170 && ((mx + 4) * (mx + 4) + (my - 4) * (my - 4) < 9 || (mx - 5) * (mx - 5) + (my - 1) * (my - 1) < 6 || (mx + 1) * (mx + 1) + (my + 6) * (my + 6) < 7 || (mx > 6 && odd)), 2)
  const cloud = (drift: number, base: number, seed: number) => {
    const cx = gx + floor(time * drift) + seed * 50
    const cell = floor(cx / 74)
    const has = hash(cell + 3, seed) > 0.4
    const at = cx - cell * 74 - 37
    const lift = 5 * sin(cx * 0.31 + seed) * sin(cx * 0.13) + 9 - at * at * 0.0095
    return has && gy >= base && gy < base + lift
  }
  const isHigh = cloud(3, 97, 1)
  const isLow = cloud(5, 70, 2)
  put(isHigh, 1)
  put(isLow, odd ? 1 : 0)
  put(isLow && !cloud(5, 68, 2), 1)

  // The castle on its hill, far off, with windows that go on and off.
  const kx = gx + floor(cam * 0.06)
  const kc = kx - floor(kx / 250) * 250 - 125
  const hill = 53 - 0.0065 * kc * kc + 2 * sin(kx * 0.2)
  put(gy < hill, 1)
  const up = gy - 49
  const wall = abs(kc) < 24 && up > 0 && up < 12
  const keep = abs(kc) < 9 && up > 0 && up < 27
  const tower = (abs(abs(kc) - 23) < 5 && up > 0 && up < 20) || (abs(kc) < 4 && up > 0 && up < 36)
  const crest = fract(kx / 4) < 0.5
  const isCastle = wall || keep || tower || (crest && ((abs(kc) < 24 && up > 0 && up < 14) || (abs(kc) < 9 && up > 0 && up < 29) || (abs(abs(kc) - 23) < 5 && up > 0 && up < 22)))
  const spire = abs(kc) < 5 - (up - 36) * 0.5 && up >= 36 && up < 45
  put(isCastle || spire, 1)
  put(isCastle && !crest && fract(up / 5) < 0.3 && up < 11, 0)
  put((abs(abs(kc) - 23) < 1 && up > 12 && up < 16) || (abs(kc) < 1 && up > 28 && up < 32) || (abs(abs(kc) - 4) < 1 && up > 17 && up < 21), fract(time * 0.13 + floor(kc / 9) * 0.3) < 0.8 ? 3 : 1)
  put(up >= 45 && up < 49 && kc >= 0 && kc < 5 + sin(time * 5 + kc) && kc * 0.7 < 49 - up + 1, 2)

  // Mountains with moonlit sides, then a wood of pines.
  const rx = gx + floor(cam * 0.16)
  const peak = 60 - 44 * abs(fract(rx / 88) - 0.5) - 7 * abs(fract(rx / 23 + 0.3) - 0.5)
  const isFace = fract(rx / 88) < 0.5 + 0.03 * sin(gy * 0.9)
  put(gy < peak + 2, 0)
  put(gy < peak, isFace ? 1 : odd ? 1 : 0)
  put(gy < peak && gy > peak - 2.5 && isFace, 2)
  const tx = gx + floor(cam * 0.42)
  const tree = floor(tx / 13)
  const tall = 40 + 11 * hash(tree, 5)
  const tier = fract((gy - 28) / 5)
  const half = (tall - gy) * 0.26 + (1 - tier) * 2
  const across = tx - tree * 13 - 6
  const isPine = gy < tall && abs(across) < half
  put(isPine || gy < 36, 0)
  put(isPine && across < 0 && tier > 0.6 && gy > 35 && abs(across) > half - 2.2, 2)

  // The ground: a bright edge, blades of grass, and stones in the dark earth.
  const wx = gx + cam
  put(gy < GROUND, 1)
  put(gy < GROUND - 5, 0)
  put(gy < GROUND - 5 && hash(floor(wx / 3), floor(gy / 2)) > 0.86, 1)
  put(gy >= GROUND - 6 && gy < GROUND - 2 && hash(wx, 9) > (GROUND - gy) * 0.2, 2)
  put(gy >= GROUND - 2 && gy < GROUND, 3)
  put(gy >= GROUND && gy < GROUND + 1 + floor(3 * hash(wx, 31)) && hash(wx, 57) > 0.62, 2)

  // What is in the way on this stretch, and the coins over it. The explorer jumps in an arc timed to
  // clear it, so where the coins are gone is worked out from where it is.
  const draw = (kind: number, left: number, foot: number) => {
    const u = gx - left
    const v = foot + 15 - gy
    if (u >= 0 && u < 16 && v >= 0 && v < 16) {
      const row = SPRITES.at(kind * 16 + v)
      const at = int(15 - u)
      const on = (row.x >> at) & 1
      const low = (row.y >> at) & 1
      const high = (row.z >> at) & 1
      put(on === 1, (low === 1 ? 1 : 0) + (high === 1 ? 2 : 0))
    }
  }
  const hero = floor(cols * HERO_AT)
  const heroWay = hero + cam
  const heroAt = heroWay - floor(heroWay / STRETCH) * STRETCH - STRETCH / 2
  const stretch = floor(wx / STRETCH)
  const mid = stretch * STRETCH + STRETCH / 2
  const pick = hash(stretch + 13, 71)
  const isSlime = pick < 0.34
  const kind = isSlime ? 2 : pick < 0.56 ? 3 : pick < 0.78 ? 4 : 5
  const bob = isSlime ? floor(2.4 * abs(sin(time * 3 + stretch))) : 0
  draw(kind, mid - cam - 8, GROUND + bob)
  for (const k of range(5)) {
    const coin = mid + (k - 2) * 10
    const high = GROUND + 34 - (k - 2) * (k - 2) * 3.2
    const cx = wx - coin
    const cy = gy - high
    const thin = 0.35 + 0.65 * abs(sin(time * 2.4 + k * 0.4))
    const round = (cx * cx) / (thin * thin) + cy * cy
    const isLeft = coin > heroWay + 3
    put(isLeft && round < 14, 0)
    put(isLeft && round < 9.5, 3)
    put(isLeft && round < 9.5 && thin > 0.6 && abs(cx) < 1 && abs(cy) < 2, 1)
  }

  // A signpost or a ledge of stone now and then, between the jumps.
  const from = wx - stretch * STRETCH
  const isLedge = fract(pick * 7.3) > 0.55
  const lx = from - 6
  put(isLedge && lx >= 0 && lx < 24 && gy >= 70 && gy < 78, 2)
  put(isLedge && lx >= 0 && lx < 24 && gy >= 70 && gy < 78 && (fract((gy - 70) / 4) < 0.25 || fract((lx + (gy >= 74 ? 4 : 0)) / 8) < 0.125), 0)
  put(isLedge && lx >= 0 && lx < 24 && gy === 77, 3)

  // What the pointers do: a lantern's light, and on a press a ring of coins and a hop.
  let glow = 0
  let hop = 0
  let isCoin = false
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const fx = gx - floor(finger.at.x / px)
    const fy = gy - floor(finger.at.y / px)
    glow = max(glow, here * (1 - (fx * fx + fy * fy) / 520))
    const t = finger.down * finger.age
    hop = max(hop, finger.down > 0.5 && finger.age < 0.6 ? 14 * (1 - (finger.age / 0.3 - 1) * (finger.age / 0.3 - 1)) : 0)
    // Eight coins on a ring that opens and drops: fold the square into one eighth of it.
    const rise = 30 * t - 46 * t * t
    const ey = fy - rise
    const a = max(abs(fx), abs(ey))
    const c = min(abs(fx), abs(ey))
    const ringAt = 6 + 34 * t
    const e1 = (a - ringAt) * (a - ringAt) + c * c
    const e2 = (a - ringAt * 0.707) * (a - ringAt * 0.707) + (c - ringAt * 0.707) * (c - ringAt * 0.707)
    isCoin = isCoin || (finger.down > 0.5 && finger.age < 0.9 && min(e1, e2) < 5.5)
  }

  // The explorer, in the air over whatever is in the way, running the rest of the time.
  const jump = abs(heroAt) < 22 ? 27 * (1 - (heroAt * heroAt) / 484) : 0
  const feet = GROUND + floor(max(jump, hop))
  const isAir = feet > GROUND
  draw(isAir ? 0 : fract(time * 5) < 0.5 ? 0 : 1, hero - 8, feet)
  // Dust at its heels as it runs.
  const dust = gx - hero + 9
  put(!isAir && dust > -9 && dust < 0 && gy >= GROUND && gy < GROUND + 5 && hash(gx + floor(time * 10), gy) > 0.78 - dust * 0.03, 2)
  put(isCoin, 3)

  // The counters: three hearts on the left, and the coins picked up on the right.
  const top = ROWS - 21
  const hx = gx - floor(cols * 0.185)
  const heart = floor(hx / 12)
  const ux = abs(hx - heart * 12 - 4)
  const uy = gy - top
  put(heart >= 0 && heart < 3 && uy >= 0 && uy < 8 && ux < (uy < 5 ? uy + 1 : uy === 7 ? 3 : 5) && !(uy === 7 && ux < 1), 3)
  put(heart >= 0 && heart < 3 && uy === 5 && ux === 2 && hx - heart * 12 < 4, 1)
  const got = floor(heroWay / STRETCH) * 5 + floor(clamp((heroAt + 27) / 10, 0, 5))
  const nx = gx - floor(cols * 0.882)
  const ny = top + 9 - gy
  const place = floor(nx / 8)
  const col = floor((nx - place * 8) / 2)
  if (place >= 0 && place < 3 && ny >= 0 && ny < 10 && col < 3) {
    const unit = place < 1 ? 100 : place < 2 ? 10 : 1
    const digit = floor(fract(got / unit / 10) * 10 + 0.001)
    const bits = DIGITS.at(digit)
    put(((bits >> int(14 - floor(ny / 2) * 3 - col)) & 1) === 1, 3)
  }
  const ox = nx + 9
  const oy = gy - top - 5
  put(ox * ox + oy * oy < 21, 3)
  put(ox * ox + oy * oy < 21 && abs(ox) < 1 && abs(oy) < 3, 1)

  // The lantern lifts a shade, through a checker at its rim.
  s = glow > 0.35 || (glow > 0 && odd) ? min(s + 1, 3) : s

  return vec4(s / 3, 0, 0, 1)
})

// The screen: four greens, and the fine dark lines between a small screen's squares.
const screen = picture(p => {
  const px = size.y / ROWS
  const s = game.at(vec2(min(floor(p.point.x / px), WIDE - 1), min(floor(p.point.y / px), ROWS - 1))).x * 3
  const lineX = fract(p.point.x / px)
  const lineY = fract(p.point.y / px)
  const mesh = px > 3.2 && (lineX < 0.15 || lineY < 0.15) ? 0.87 : 1
  const cx = p.point.x / size.x - 0.5
  const cy = p.point.y / size.y - 0.5
  const lit = mesh * (1 - 0.35 * (cx * cx + cy * cy))
  const r = s < 0.5 ? 0.035 : s < 1.5 ? 0.13 : s < 2.5 ? 0.4 : 0.8
  const g = s < 0.5 ? 0.095 : s < 1.5 ? 0.29 : s < 2.5 ? 0.6 : 0.9
  const b = s < 0.5 ? 0.06 : s < 1.5 ? 0.18 : s < 2.5 ? 0.24 : 0.44
  return vec4(r * lit, g * lit, b * lit, 1)
})

export default shader({ fps: 30, passes: [game, screen] })

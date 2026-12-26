// Snowy Morning Live. A light theme: the morning after a snowfall. White fields roll away in
// layers under a pale sky, each with soft blue shade on the side turned from the sun, a low sun
// stands over far mountains, pines heavy with snow stand beside the chat, and a small cabin with
// a lit window sends up a thread of smoke. Snow still drifts down, near flakes and far ones, the
// fields glint, and the shade of slow clouds crosses them. A pointer stirs the falling snow round
// itself and lays warm light on the ground. A press is a gust: powder puffs out from the spot,
// the flakes are blown sideways, and snow slides off the pines.
// Behind the chat the picture fades toward pale, so dark text reads on it.
// The land is drawn once; the picture adds everything that moves.
import { abs, buffer, clamp, exp, floor, fract, max, min, mix, mod, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x: number, y: number) => {
  const i = floor(x)
  const j = floor(y)
  const u = x - i
  const v = y - j
  const s = u * u * (3 - 2 * u)
  const t = v * v * (3 - 2 * v)
  return mix(mix(hash(i, j), hash(i + 1, j), s), mix(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// What the picture fades toward behind the chat: a cool white.
const PALE_R = 0.958
const PALE_G = 0.97
const PALE_B = 0.988

// The far mountains, and the four snowfields from far to near: how high each stands at a spot.
const tri = (z: number) => 1 - 2 * abs(fract(z) - 0.5)
const peaks = (x: number) => 0.55 + 0.15 * tri(x * 1.15 + 0.914) + 0.05 * tri(x * 3.7 + 0.6) + 0.018 * tri(x * 9.1 + 0.1)
const fieldA = (x: number) => 0.5 + 0.03 * sin(x * 2.1 + 0.5) + 0.012 * sin(x * 5.3)
const fieldB = (x: number) => 0.4 + 0.045 * sin(x * 1.7 + 2) + 0.015 * sin(x * 4.1 + 1)
const fieldC = (x: number) => 0.27 + 0.05 * sin(x * 1.3 + 4.2) + 0.02 * sin(x * 3.3)
const fieldD = (x: number) => 0.12 + 0.035 * sin(x * 1.9 + 1) + 0.012 * sin(x * 4.7 + 2)

// The sun, the cabin (its middle, its foot, half its width, the height of its wall and of its
// roof), and its chimney's top, where the smoke starts.
const SUN_X = 0.53
const SUN_Y = 0.845
const HUT_X = 0.535
const HUT_Y = 0.205
const HUT_HALF = 0.062
const HUT_WALL = 0.064
const HUT_ROOF = 0.052
const FLUE_X = 0.5
const FLUE_Y = 0.335
const PANE_X = 0.558
const PANE_Y = 0.238

// The big pines: where each stands (x, and the foot of its branches), half its width, and its
// height. The first five stand behind the cabin and the rest in front, far to near.
const BEHIND = table([[-0.76, 0.235, 0.075, 0.42], [-0.5, 0.225, 0.06, 0.34], [0.652, 0.225, 0.065, 0.36], [0.425, 0.22, 0.045, 0.24], [-0.435, 0.215, 0.045, 0.22]])
const BEFORE = table([[-0.605, 0.2, 0.085, 0.5], [-0.885, 0.18, 0.095, 0.56], [0.71, 0.17, 0.05, 0.21], [0.655, 0.07, 0.04, 0.15], [-0.69, 0.06, 0.045, 0.17]])

// xyz: color. w: what is there: 0 sky and mountains, 0.3 wood and needles, 0.6 snow lying on a
// pine or a roof, 1 snow on the ground.
const land = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  const px = 1.5 / size.y

  // The sky: blue above, warm and pale toward the land, brighter round the sun, with a few
  // thin clouds.
  const sx = x - SUN_X
  const sy = y - SUN_Y
  const sun2 = sx * sx + sy * sy
  const up = smoothstep(0.45, 1, y)
  const glow = exp(-sun2 / 0.05)
  const cloud = smoothstep(0.52, 0.8, noise(x * 2.3 + 3, y * 10 + 1)) * smoothstep(0.62, 0.78, y) * 0.55
  let r = mix(0.985, 0.72, up) + 0.07 * glow
  let g = mix(0.93, 0.85, up) + 0.05 * glow
  let b = mix(0.89, 0.985, up) - 0.03 * glow
  r = mix(r, 0.99, cloud)
  g = mix(g, 0.985, cloud)
  b = mix(b, 0.99, cloud)
  let what = 0
  const lay = (a: number, cr: number, cg: number, cb: number, w: number) => {
    r = mix(r, cr, a)
    g = mix(g, cg, a)
    b = mix(b, cb, a)
    what = mix(what, w, a)
  }
  // The sun: a pale disk.
  lay(smoothstep(0.041, 0.041 - px * 1.6, sqrt(sun2)), 1, 0.985, 0.9, 0)

  // The mountains: the side turned to the sun is white, the other side blue, and both pale
  // with distance.
  const top = peaks(x)
  // A ridge runs down and to the left from each peak, in a zigzag; left of it lies in shade.
  const ridge = (fract(x * 1.15 + 0.914) - 0.5) / 1.15 + 0.34 * (0.76 - y) - 0.014 * tri(y * 21 + 1)
  const sunlit = smoothstep(-px * 1.5, px * 1.5, ridge)
  lay(smoothstep(top + px, top - px, y), mix(0.79, 0.965, sunlit), mix(0.86, 0.972, sunlit), mix(0.955, 0.99, sunlit), 0)

  // A snowfield: white along its crest and bluer below, with shade where it rises toward
  // the sun's side. `haze` pales the far ones.
  const field = (crest: number, lean: number, haze: number) => {
    const deep = smoothstep(0, 0.13, crest - y)
    const shade = clamp(lean * 2.6, 0, 0.7) * smoothstep(0.14, 0, crest - y)
    const lump = noise(x * 5 + crest * 40, y * 14) - 0.5
    const cr = mix(0.985, 0.875, deep) - 0.19 * shade + 0.016 * lump
    const cg = mix(0.99, 0.92, deep) - 0.12 * shade + 0.012 * lump
    const cb = mix(1, 0.985, deep) - 0.03 * shade
    lay(smoothstep(crest + px, crest - px, y), mix(cr, 0.93, haze), mix(cg, 0.95, haze), mix(cb, 0.985, haze), 1)
  }
  // A small far pine: three tiers, snow above and needles below.
  const sprig = (cx: number, foot: number, w: number, h: number, haze: number) => {
    const dx = x - cx
    const a = (y - foot + 0.5 * abs(dx)) / h
    const t = floor(a * 3)
    const f = a * 3 - t
    const reach = w * (1.05 - (t + 0.7 * f) / 3)
    const body = a > 0 && a < 1 ? smoothstep(0, px, reach - abs(dx)) : 0
    const shelf = max(smoothstep(0.4, 0.5, f), smoothstep(0.34 * reach, 0.26 * reach, reach - abs(dx)))
    const lit = dx > 0 ? 1 : 0
    lay(body, mix(mix(mix(0.2, 0.27, lit), mix(0.82, 0.99, lit), shelf), 0.86, haze), mix(mix(mix(0.4, 0.5, lit), mix(0.89, 0.99, lit), shelf), 0.91, haze), mix(mix(mix(0.44, 0.5, lit), mix(0.97, 0.98, lit), shelf), 0.97, haze), mix(0.3, 0.6, shelf))
  }

  // The farthest field, with a line of small pines along it.
  const a0 = fieldA(x)
  field(a0, (fieldA(x + 0.01) - a0) * 100, 0.55)
  const farCol = floor(x / 0.042)
  const farOwn = hash(farCol, 13)
  const farX = (farCol + 0.5) * 0.042 + (hash(farCol, 29) - 0.5) * 0.012
  if (farOwn > 0.3) {
    sprig(farX, fieldA(farX) - 0.012, 0.014, 0.035 + 0.05 * farOwn, 0.6)
  }
  // The next field, and bigger pines standing on it.
  const b0 = fieldB(x)
  field(b0, (fieldB(x + 0.01) - b0) * 100, 0.3)
  const midCol = floor(x / 0.078 + 0.37)
  const midOwn = hash(midCol, 47)
  const midX = (midCol + 0.5 - 0.37) * 0.078 + (hash(midCol, 61) - 0.5) * 0.024
  if (midOwn > 0.36) {
    sprig(midX, fieldB(midX) - 0.03, 0.026, 0.07 + 0.075 * midOwn, 0.34)
  }
  const c0 = fieldC(x)
  field(c0, (fieldC(x + 0.01) - c0) * 100, 0.08)
  const d0 = fieldD(x)
  field(d0, (fieldD(x + 0.01) - d0) * 100, 0)

  // The shade each big pine throws: long and blue, away from the sun, on the ground only.
  let cast = 0
  for (const i of range(5)) {
    const one = BEHIND.at(i)
    const two = BEFORE.at(i)
    const s1 = -((x - one.x) * 0.95 + (y - one.y + 0.03) * 0.31) / (one.w * 0.8)
    const q1 = ((x - one.x) * 0.31 - (y - one.y + 0.03) * 0.95) / (one.z * 0.55)
    const s2 = -((x - two.x) * 0.95 + (y - two.y + 0.03) * 0.31) / (two.w * 0.8)
    const q2 = ((x - two.x) * 0.31 - (y - two.y + 0.03) * 0.95) / (two.z * 0.55)
    cast = max(cast, s1 > 0 && s1 < 1 ? smoothstep(1 - s1, (1 - s1) * 0.6, abs(q1)) * (1 - 0.5 * s1) : 0)
    cast = max(cast, s2 > 0 && s2 < 1 ? smoothstep(1 - s2, (1 - s2) * 0.6, abs(q2)) * (1 - 0.5 * s2) : 0)
  }
  // And the cabin's.
  const hs = (HUT_X - HUT_HALF - x) / 0.13
  const hy = (y - HUT_Y + 0.012 + 0.03 * hs) / 0.07
  cast = max(cast, hs > 0 && hs < 1 && hy > 0 && hy < 1 - hs ? 0.8 * smoothstep(0, 0.12, min(hy, 1 - hs - hy)) : 0)
  lay(cast * 0.6 * (what > 0.9 ? 1 : 0), 0.68, 0.79, 0.95, 1)

  // A big pine: five tiers that droop at their tips, each a shelf of snow over dark needles,
  // white on the sunny side and blue on the other, on a short trunk.
  const pine = (cx: number, foot: number, w: number, h: number) => {
    const dx = x - cx
    const dy = y - foot
    if (abs(dx) < w * 1.1 && dy > -0.16 * h && dy < h * 1.02) {
      lay(dy < 0.06 * h ? smoothstep(w * 0.09, w * 0.09 - px, abs(dx)) : 0, dx > 0 ? 0.42 : 0.3, dx > 0 ? 0.31 : 0.23, dx > 0 ? 0.27 : 0.22, 0.3)
      const a = (dy + 0.34 * abs(dx)) / h
      const t = floor(a * 5)
      const f = a * 5 - t
      const reach = w * (1.05 - (t + 0.72 * f) / 5) * (0.95 + 0.05 * sin(t * 2.3 + cx * 40)) * min(1, (1 - a) * 12)
      const edge = reach - abs(dx)
      const body = a > 0 && a < 1 ? smoothstep(0, px, edge) : 0
      const hang = 0.05 * sin((dx / w) * 15 + t * 2.4)
      const shelf = max(smoothstep(0.4 + hang, 0.48 + hang, f), smoothstep(0.32 * reach, 0.26 * reach, edge))
      const lit = clamp(0.5 + dx / (w * 0.5), 0, 1)
      const tuft = 0.92 + 0.16 * hash(floor(dx * 520), t + 3)
      lay(body, mix(mix(0.13, 0.23, lit) * tuft, mix(0.76, 1, lit), shelf), mix(mix(0.32, 0.45, lit) * tuft, mix(0.85, 0.995, lit), shelf), mix(mix(0.37, 0.44, lit) * tuft, mix(0.96, 0.97, lit), shelf), mix(0.3, 0.6, shelf))
    }
  }
  for (const i of range(5)) {
    const one = BEHIND.at(i)
    pine(one.x, one.y, one.z, one.w)
  }

  // The cabin: log walls, a door, a lit window, a roof under thick snow, and a chimney.
  const cx = x - HUT_X
  const cy = y - HUT_Y
  if (abs(cx) < HUT_HALF + 0.03 && cy > -0.004 && cy < HUT_WALL + HUT_ROOF + 0.05) {
    const log = fract(cy / 0.0107) < 0.2 ? 0.8 : 1
    const wall = smoothstep(HUT_HALF, HUT_HALF - px, abs(cx)) * (cy > 0 && cy < HUT_WALL + HUT_ROOF * (1 - abs(cx) / HUT_HALF) ? 1 : 0)
    lay(wall, (cx > 0.02 ? 0.62 : 0.5) * log, (cx > 0.02 ? 0.42 : 0.33) * log, (cx > 0.02 ? 0.3 : 0.26) * log, 0.3)
    // The door, and the window with its cross.
    lay(abs(cx + 0.014) < 0.011 && cy < 0.044 ? 1 : 0, 0.3, 0.2, 0.17, 0.3)
    const wx = x - PANE_X
    const wy = y - PANE_Y
    const pane = abs(wx) < 0.0145 && abs(wy) < 0.0135 ? 1 : 0
    const bar = abs(wx) < 0.0013 || abs(wy) < 0.0013 || abs(wx) > 0.0125 || abs(wy) > 0.0115 ? 1 : 0
    lay(pane, mix(1, 0.34, bar), mix(0.82, 0.22, bar), mix(0.4, 0.17, bar), 0.3)
    // The chimney, then the roof's snow: a thick slab that overhangs the eaves, blue beneath.
    lay(abs(x - FLUE_X) < 0.008 && y > HUT_Y + HUT_WALL + 0.01 && y < FLUE_Y ? 1 : 0, x > FLUE_X ? 0.62 : 0.48, x > FLUE_X ? 0.4 : 0.31, x > FLUE_X ? 0.34 : 0.28, 0.3)
    lay(abs(x - FLUE_X) < 0.011 && abs(y - FLUE_Y) < 0.005 ? 1 : 0, 0.97, 0.98, 1, 0.6)
    const slope = cy - HUT_WALL - HUT_ROOF * (1 - abs(cx) / HUT_HALF)
    const eaves = abs(cx) < HUT_HALF + 0.016 ? 1 : 0
    const slab = eaves * smoothstep(-0.008 - px, -0.008, slope) * smoothstep(0.018 + px, 0.018, slope)
    lay(slab, slope < 0.001 ? 0.76 : cx > 0 ? 1 : 0.9, slope < 0.001 ? 0.85 : cx > 0 ? 0.995 : 0.94, slope < 0.001 ? 0.96 : cx > 0 ? 0.975 : 0.99, 0.6)
    // Snow banked against the foot of the walls.
    lay(smoothstep(0.012, 0.004, cy + 0.03 * abs(cx)) * (abs(cx) < HUT_HALF + 0.02 ? 1 : 0), 0.97, 0.98, 1, 1)
  }

  for (const i of range(5)) {
    const two = BEFORE.at(i)
    pine(two.x, two.y, two.z, two.w)
  }
  return vec4(r, g, b, what)
})

// What a pointer does to the falling snow: x and y the way it turns the air round itself, z how
// near it is, w the ring of powder a press throws out.
const stir = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let sx = 0
  let sy = 0
  let power = 0
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.02)
    sx = sx - (dy / (far + 0.04)) * near
    sy = sy + (dx / (far + 0.04)) * near
    power = power + near
    const off = far - 0.26 * (1 - exp(-finger.age * 2.2))
    ring = max(ring, finger.down * exp(-finger.age * 1.1) * exp(-(off * off) / 0.004))
  }
  return vec4(sx, sy, power, ring)
})

// How long ago the newest press was, the same all over.
const gust = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let age = 9
  for (const finger of pointers) {
    age = finger.down > 0.5 && finger.age < age ? finger.age : age
  }
  return vec4(age + 0 * p.uv.x, 0, 0, 1)
})

const morning = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const clock = mod(time, 1200)
  const flow = stir.sample(vec2(u, v))
  const here = land.sample(vec2(u, v))
  const blown = gust.sample(vec2(0.5, 0.5)).x
  const isGround = smoothstep(0.8, 0.95, here.w)
  let r = here.x
  let g = here.y
  let b = here.z

  // The shade of slow clouds on the fields, and glints where the snow catches the sun.
  const shadeOf = smoothstep(0.5, 0.75, noise(x * 1.7 - clock * 0.012, v * 3.3 + 2)) * isGround
  r = r - 0.06 * shadeOf
  g = g - 0.035 * shadeOf
  b = b - 0.008 * shadeOf
  const grain = hash(floor(p.point.x * 0.9), floor(p.point.y * 0.9))
  const glint = smoothstep(0.986, 1, grain) * (0.5 + 0.5 * sin(clock * (1.4 + 3 * fract(grain * 77.7)) + grain * 300)) * isGround * (0.5 + 1.2 * flow.z)
  r = r + 0.1 * glint
  g = g + 0.1 * glint
  b = b + 0.06 * glint
  // The pointer's warmth on the ground.
  const warm = clamp(flow.z, 0, 1) * (0.4 + 0.6 * isGround)
  r = r + 0.04 * warm
  g = g - 0.012 * warm
  b = b - 0.14 * warm

  // The window's light, wavering a little, and its glow on the snow below.
  const wx = x - PANE_X
  const wy = v - PANE_Y
  const flicker = 0.85 + 0.1 * sin(clock * 2.3) + 0.05 * sin(clock * 7.1)
  const lamp = exp(-(wx * wx + (wy + 0.02) * (wy + 0.02)) / 0.0011) * flicker
  r = r + 0.05 * lamp
  g = g + 0.01 * lamp
  b = b - 0.09 * lamp

  // The chimney's smoke: a thread that widens, leans away from the sun's side, and thins out.
  const rise = (v - FLUE_Y) / 0.34
  const lean = FLUE_X - 0.1 * rise * rise + 0.014 * rise * sin(rise * 9 - clock * 1.1) + 0.008 * rise * sin(rise * 21 - clock * 1.9)
  const girth = 0.005 + 0.035 * rise
  const off = (x - lean) / girth
  const smoke = rise > 0 && rise < 1 ? exp(-off * off) * (1 - rise) * (1 - rise) * smoothstep(0, 0.06, rise) * (0.55 + 0.45 * noise(x * 40, v * 30 - clock * 1.5)) : 0
  r = mix(r, 0.7, smoke * 0.6)
  g = mix(g, 0.73, smoke * 0.6)
  b = mix(b, 0.8, smoke * 0.6)

  // A gust: the snow lying on the pines and the roof slides off as powder, falling faster as it goes.
  const drop = 0.012 + 0.11 * blown * blown
  const loose = land.sample(vec2(u + 0.012 * blown / wide, v + drop)).w
  const isLoose = smoothstep(0.42, 0.55, loose) * smoothstep(0.8, 0.68, loose)
  const powder = blown < 2.6 ? isLoose * smoothstep(0, 0.12, blown) * exp(-blown * 1.5) * (0.45 + 0.55 * noise(x * 90, v * 60 + clock * 3)) : 0
  // The puff a press throws out, as a ring of fine powder.
  const puff = flow.w * (0.75 + 0.5 * noise(x * 55 + 3, v * 55))

  // Falling snow, far to near. A pointer turns it round itself, and a gust carries it sideways
  // for a moment. Over white ground a flake shows as a soft blue speck, over anything darker as white.
  const push = 0.3 * blown * exp(-blown * 1.4)
  let flakes = 0
  for (const k of range(3)) {
    const cell = k === 0 ? 0.032 : k === 1 ? 0.052 : 0.088
    const fall = k === 0 ? 0.034 : k === 1 ? 0.06 : 0.1
    const big = k === 0 ? 0.0021 : k === 1 ? 0.0034 : 0.0056
    const fx = (x + 0.012 * sin(clock * 0.5 + v * 7 + k * 2.1) + flow.x * 0.035 + push * (0.6 + 0.4 * k) + clock * 0.006 * (k + 1)) / cell
    const fy = (v + clock * fall + flow.y * 0.035) / cell
    const i = floor(fx)
    const j = floor(fy)
    const own = hash(i + 19 * k, j + 7)
    const dx = (fx - i - 0.22 - 0.56 * fract(own * 37.7)) * cell
    const dy = (fy - j - 0.22 - 0.56 * fract(own * 91.3)) * cell
    const far = sqrt(dx * dx + dy * dy)
    flakes = max(flakes, (own > 0.3 ? 1 : 0) * smoothstep(big, big * (k === 2 ? 0.2 : 0.45), far) * (k === 0 ? 0.75 : k === 1 ? 0.9 : 0.7))
  }
  const veil = clamp(flakes + powder * 0.85 + puff, 0, 1)
  const bright = smoothstep(0.8, 0.92, (r + g + b) / 3)
  r = mix(r, mix(1, 0.69, bright), veil)
  g = mix(g, mix(1, 0.79, bright), veil)
  b = mix(b, mix(1, 0.94, bright), veil)

  // Behind the chat, and a little under the list of sessions, the picture fades toward pale.
  const calm = 1 - 0.78 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.62 * smoothstep(0.22, 0.15, u)) * (1 - 0.08 * (ex * ex + ey * ey))
  return vec4(clamp(mix(PALE_R, r, frame), 0, 1), clamp(mix(PALE_G, g, frame), 0, 1), clamp(mix(PALE_B, b, frame), 0, 1), 1)
})

export default shader({ fps: 30, passes: [land, stir, gust, morning] })

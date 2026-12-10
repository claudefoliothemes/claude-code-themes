// Frosted Window Live. A village on a snowy night seen through a cold window: houses with lit
// windows under snow, a Christmas tree in the square, street lamps and a string of colored bulbs,
// snow coming down. Frost has grown in from the edges of the glass in feathers, and where it lies
// the village behind is blurred, so every lamp and bulb swells into a soft disc of light. The
// frost is alive: it creeps in and draws back as the night gets colder and warmer. Hold the
// pointer on the glass and its warmth melts a clear patch you can look through; take it away and
// the frost grows back from the edges of the patch. A press is a breath on the glass: a round of
// fog that clears a wide hole in the frost and fades.
// Two buffers and a picture. "village" is the whole view outside, worked out once and kept, with
// lights brighter than white so they stay bright when blurred; its fourth lane is where frost is
// allowed to grow. "frost" is the ice on the glass, carried from frame to frame: each spot
// freezes when enough of its neighbors have, which is what makes it advance as a front. The
// picture reads the village sharp where the glass is clear and from coarser and coarser levels
// of its own mipmaps where the frost is thicker, and lays the feathers over it.
import {
  abs, buffer, clamp, cos, dt, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, still, table, time, vec2, vec4,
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

// Each house: where it stands across the window (0 to 1), half its width, how tall its wall is,
// and how tall its roof, the last three in window heights.
const HOUSES = table([
  [0.09, 0.105, 0.15, 0.1],
  [0.285, 0.09, 0.19, 0.085],
  [0.47, 0.11, 0.14, 0.11],
  [0.76, 0.095, 0.18, 0.09],
  [0.945, 0.1, 0.15, 0.105],
])
// The street lamps, across the window.
const LAMPS = table([[0.19, 0, 0, 0], [0.385, 0, 0, 0], [0.86, 0, 0, 0]])
// The bulbs on the tree and the string: red, gold, green, blue.
const BULBS = table([
  [1.0, 0.16, 0.12, 0],
  [1.0, 0.72, 0.2, 0],
  [0.2, 0.9, 0.35, 0],
  [0.25, 0.5, 1.0, 0],
])
const GROUND = 0.26

// The view outside, made once. Lights are stored several times brighter than white.
const village: Buffer = buffer({ scale: 1.25, float: 16, once: true, filter: 'mipmap' }, (p): vec4 => {
  const across = p.point.x / size.x
  const y = p.point.y / size.y
  const wide = size.x / size.y
  const x = across * wide

  // Sky, a few stars, and far wooded hills.
  let r = mix(0.075, 0.015, clamp((y - 0.4) * 1.7, 0, 1))
  let g = mix(0.1, 0.03, clamp((y - 0.4) * 1.7, 0, 1))
  let b = mix(0.2, 0.085, clamp((y - 0.4) * 1.7, 0, 1))
  const sx = floor(p.point.x / 9)
  const sy = floor(p.point.y / 9)
  const sox = p.point.x / 9 - sx - 0.5
  const soy = p.point.y / 9 - sy - 0.5
  const star = (hash(sx, sy) > 0.975 ? 1 : 0) * clamp(1 - (sox * sox + soy * soy) * 30, 0, 1) * smoothstep(0.55, 0.8, y)
  r += star * 0.8
  g += star * 0.85
  b += star
  const ridge = 0.5 + 0.06 * noise(across * 4.3 + 1.7, 2.2) + 0.018 * abs(fract(x * 22 + noise(x * 9, 1.1)) - 0.5)
  const hill = y < ridge ? 1 : 0
  r = mix(r, 0.035, hill)
  g = mix(g, 0.05, hill)
  b = mix(b, 0.1, hill)

  // Snow on the ground, bluer and darker toward the glass.
  const snow = y < GROUND + 0.012 * noise(x * 6, 4.4) ? 1 : 0
  const lay = clamp(y / GROUND, 0, 1)
  r = mix(r, 0.1 + 0.1 * lay, snow)
  g = mix(g, 0.13 + 0.13 * lay, snow)
  b = mix(b, 0.24 + 0.16 * lay, snow)

  // The houses: a dark wall, a roof under snow, two lit windows and a door.
  for (let i = 0; i < 5; i++) {
    const h = HOUSES.at(i)
    const dx = (across - h.x) * wide
    const up = y - GROUND + 0.01
    const wall = abs(dx) < h.y && up > 0 && up < h.z ? 1 : 0
    const rise = (up - h.z) / h.w
    const eave = (h.y + 0.02) * (1 - rise)
    const roof = rise > 0 && rise < 1 && abs(dx) < eave ? 1 : 0
    const capped = roof * (eave - abs(dx) < 0.018 + 0.006 * noise(x * 60, i) || rise > 0.7 ? 1 : 0)
    const shade = 0.75 + 0.5 * hash(i * 3.3 + 1, 7.7)
    r = mix(r, 0.06 * shade, max(wall, roof))
    g = mix(g, 0.045 * shade, max(wall, roof))
    b = mix(b, 0.06 * shade, max(wall, roof))
    r = mix(r, 0.34, capped)
    g = mix(g, 0.4, capped)
    b = mix(b, 0.56, capped)
    // Windows, with a cross of dark wood, and the light they throw on the snow.
    const wx = abs(abs(dx) - h.y * 0.48)
    const wy = abs(up - h.z * 0.56)
    const pane = wall * (wx < 0.02 && wy < 0.028 ? 1 : 0) * (wx > 0.002 && wy > 0.002 ? 1 : 0.15)
    const glow = 2.6 + 1.6 * hash(i * 5.1, 2.3)
    r = mix(r, glow, pane)
    g = mix(g, glow * 0.62, pane)
    b = mix(b, glow * 0.24, pane)
    const door = wall * (abs(dx) < 0.014 && up < 0.062 ? 1 : 0)
    r = mix(r, 0.1, door)
    g = mix(g, 0.035, door)
    b = mix(b, 0.03, door)
    const pool = snow * exp(-(wx * wx * 90 + (up + 0.03) * (up + 0.03) * 500)) * 0.5
    r += pool
    g += pool * 0.6
    b += pool * 0.25
  }

  // The tree in the square, in tiers, with snow on the boughs, bulbs, and a star.
  const tx = (across - 0.615) * wide
  const ty = (y - GROUND + 0.02) / 0.4
  const tier = fract(ty * 4)
  const bough = 0.13 * (1 - ty) * (0.62 + 0.38 * (1 - tier))
  const tree = ty > 0 && ty < 1 && abs(tx) < bough ? 1 : 0
  r = mix(r, 0.012, tree)
  g = mix(g, 0.07, tree)
  b = mix(b, 0.045, tree)
  const laden = tree * (tier < 0.13 && bough - abs(tx) < 0.022 + 0.014 * noise(x * 50, 3.3) ? 1 : 0) * 0.7
  r = mix(r, 0.4, laden)
  g = mix(g, 0.46, laden)
  b = mix(b, 0.62, laden)
  const lx = floor(x / 0.021)
  const ly = floor(y / 0.021)
  const pick = hash(lx + 4.1, ly + 9.3)
  const bx = x / 0.021 - lx - 0.3 - 0.4 * hash(lx, ly + 3)
  const by = y / 0.021 - ly - 0.3 - 0.4 * hash(lx + 7, ly)
  const bulb = tree * (pick > 0.42 ? 1 : 0) * clamp(1 - (bx * bx + by * by) * 22, 0, 1)
  const hue = BULBS.at(floor(pick * 37) % 4)
  r += bulb * hue.x * 6
  g += bulb * hue.y * 6
  b += bulb * hue.z * 6
  const topX = tx
  const topY = y - (GROUND - 0.02 + 0.4)
  const tip = exp(-(topX * topX + topY * topY) * 9000) * 7 + exp(-(topX * topX + topY * topY) * 500) * 0.6
  r += tip
  g += tip * 0.85
  b += tip * 0.45

  // Street lamps, each with a post, a hot lantern, a wide halo and a pool of light on the snow,
  // and between them a string of colored bulbs that sags in the middle.
  for (let i = 0; i < 3; i++) {
    const lamp = LAMPS.at(i)
    const dx = (across - lamp.x) * wide
    const post = abs(dx) < 0.0035 && y > GROUND - 0.03 && y < 0.5 ? 1 : 0
    r = mix(r, 0.02, post)
    g = mix(g, 0.02, post)
    b = mix(b, 0.03, post)
    const dy = y - 0.51
    const d2 = dx * dx + dy * dy
    const lantern = exp(-d2 * 7000) * 9 + exp(-d2 * 260) * 0.75 + exp(-d2 * 30) * 0.12
    const pool = snow * exp(-(dx * dx * 14 + (y - GROUND) * (y - GROUND) * 60)) * 0.42
    r += lantern + pool
    g += lantern * 0.68 + pool * 0.66
    b += lantern * 0.3 + pool * 0.34
  }
  for (let i = 0; i < 2; i++) {
    const from = LAMPS.at(i).x
    const to = LAMPS.at(i + 1).x
    const along = (across - from) / (to - from)
    const on = along > 0 && along < 1 ? 1 : 0
    const count = floor(8 + (to - from) * 34)
    const hang = 0.5 - 0.07 * 4 * along * (1 - along)
    const which = floor(along * count)
    const sdx = ((along * count - which - 0.5) / count) * (to - from) * wide
    const sdy = y - hang + 0.009
    const lit = on * (exp(-(sdx * sdx + sdy * sdy) * 26000) * 6 + exp(-(sdx * sdx + sdy * sdy) * 2500) * 0.35)
    const wire = on * (abs(y - hang) < 0.0012 ? 0.6 : 0)
    const hue = BULBS.at((which + i) % 4)
    r = mix(r, 0.01, wire) + lit * hue.x
    g = mix(g, 0.01, wire) + lit * hue.y
    b = mix(b, 0.015, wire) + lit * hue.z
  }

  // Where frost may grow: thick at the edges and corners of the glass, thin toward the middle,
  // with a ragged border.
  const v = p.point.y / size.y
  const inX = min(across, 1 - across)
  const inY = min(v, 1 - v) * 0.8
  const inward = min(inX, inY) - 0.05 * max(0, 0.16 - max(inX, inY))
  const ragged = 0.16 * (noise(across * 7 + 3.3, v * 5 + 1.1) - 0.5) + 0.07 * (noise(across * 21, v * 17 + 8.8) - 0.5)
  const allowed = smoothstep(0.27, 0.05, inward + ragged)
  return vec4(r, g, b, allowed)
})

// Under Reduce Motion the frost and the snow keep still, or nearly.
const pace = () => 1 - 0.85 * still

// The ice on the glass, 0 for clear to 1 for thick, with fog from a breath in the second lane.
// A spot freezes once enough of the glass around it has, so frost comes back into a melted patch
// from its rim inward, and it thaws wherever the night has turned too warm for it.
const frost: Buffer = buffer({ scale: 0.5, float: 16, filter: 'linear' }, (p): vec4 => {
  const u = p.uv.x
  const v = p.uv.y
  const ex = 1 / frost.size.x
  const ey = 1 / frost.size.y
  const old = frost.sample(vec2(u, v))
  const around = frost.sample(vec2(u - ex, v)).x + frost.sample(vec2(u + ex, v)).x + frost.sample(vec2(u, v - ey)).x + frost.sample(vec2(u, v + ey)).x
  const allowed = village.sample(vec2(u, v)).w
  // The cold comes and goes over a minute or so, a little differently across the glass.
  const cold = 0.13 * sin(time * 0.09 * pace() + 5 * noise(u * 3.1, v * 2.3))
  const goal = smoothstep(0.38, 0.62, allowed + cold)
  const f = old.x
  const spread = 2.1 * (around - 4 * f)
  const freeze = 22 * f * (f - 0.14) * (goal - f)
  const thaw = 1.1 * (goal - f)
  let ice = f + dt * (spread + (goal > f ? freeze : thaw))
  let fog = old.y * exp(-0.55 * dt)
  for (const finger of pointers) {
    const dx = p.point.x - finger.at.x
    const dy = p.point.y - finger.at.y
    const d2 = dx * dx + dy * dy
    const live = clamp(1 - finger.gone * 3, 0, 1)
    ice -= dt * 7 * exp(-d2 / 4200) * live
    const breath = finger.down * clamp(1 - finger.age * 4, 0, 1) * exp(-d2 / 26000)
    ice -= dt * 30 * breath
    fog = max(fog, breath)
  }
  // On the first frame there is no ice yet: it starts as thick as the night allows.
  const begun = old.w > 0.5 ? 1 : 0
  return vec4(mix(goal, clamp(ice, 0, 1), begun), min(fog, 1), 0, 1)
})

// One frost feather in each cell of a grid: a spine at its own angle with barbs swept forward on
// both sides, widest in the middle and tapering to both ends. 1 on the ice, 0 off it.
const feather = (x: number, y: number, cell: number, n: number) => {
  const cx = floor(x / cell)
  const cy = floor(y / cell)
  const turn = hash(cx + n * 7.7, cy + n * 3.3) * 6.2832
  const ox = fract(x / cell) - 0.5 - 0.16 * (hash(cx + 1.3, cy + n) - 0.5)
  const oy = fract(y / cell) - 0.5 - 0.16 * (hash(cx + n, cy + 2.1) - 0.5)
  const ca = cos(turn)
  const sa = sin(turn)
  const along = (ox * ca + oy * sa) * 2.7
  const side = abs(oy * ca - ox * sa) * 2.7
  const leaf = 0.44 * (1 - along * along)
  const inside = along * along < 1 && side < leaf ? 1 : 0
  const spine = (along * along < 1 ? 1 : 0) * clamp(1 - side / 0.03, 0, 1)
  const barbs = clamp((cos(36 * (along - side * 1.15)) - 0.3) * 2.4, 0, 1) * (1 - side / max(leaf, 0.001))
  return max(spine, inside * barbs)
}

// One layer of snow coming down outside: a flake in most cells of a grid that slides down.
const flakes = (x: number, y: number, cell: number, fall: number, n: number) => {
  const now = time * pace()
  const gx = x / cell + 0.35 * sin(now * 0.4 + n)
  const gy = y / cell + now * fall
  const cx = floor(gx)
  const cy = floor(gy)
  const ox = gx - cx - 0.25 - 0.5 * hash(cx + n, cy + 1.7)
  const oy = gy - cy - 0.25 - 0.5 * hash(cx + 3.1, cy + n)
  return (hash(cx + n * 5, cy) > 0.45 ? 1 : 0) * clamp(1 - (ox * ox + oy * oy) * (cell * cell) / 3.2, 0, 1)
}

const pane = picture((p): vec4 => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const ice = frost.sample(vec2(u, v))
  // The feathers, in three sizes laid over each other.
  const big = feather(p.point.x, p.point.y, 170, 1)
  const mid = feather(p.point.x * 0.94 + p.point.y * 0.34, p.point.y * 0.94 - p.point.x * 0.34, 104, 2)
  const fine = feather(p.point.x * 0.77 - p.point.y * 0.64, p.point.y * 0.77 + p.point.x * 0.64, 58, 3)
  const fern = max(max(big, mid), 0.8 * fine)
  const grit = noise(p.point.x * 0.42, p.point.y * 0.42)
  // Thin frost is only its feathers; thick frost fills in between them.
  const drawn = smoothstep(0.03, 0.3, ice.x - (1 - fern) * 0.62)
  const body = smoothstep(0.5, 0.95, ice.x) * (0.62 + 0.38 * grit)
  const cover = max(drawn * 0.9, body)
  // The village through the glass: sharp where it is clear, blurred under frost and fog.
  const blur = min(6.5, cover * 5.6 + ice.y * 4.2)
  const bend = cover * 0.004 * (fern - 0.5)
  const out = village.sample(vec2(u + bend, v + bend), blur)
  const snowing = (flakes(p.point.x, p.point.y, 46, 0.55, 1) + 0.6 * flakes(p.point.x, p.point.y, 27, 0.36, 2)) * (1 - cover) * (1 - 0.7 * ice.y)
  let r = out.x + snowing * 0.5
  let g = out.y + snowing * 0.55
  let b = out.z + snowing * 0.65
  // The frost itself: the light behind it, spread, plus its own pale blue, brightest along the
  // feathers.
  const veil = cover * (0.46 + 0.42 * fern)
  const shine = 0.09 + 0.4 * fern + 0.12 * grit * body
  r = mix(r, out.x * 0.8 + shine * 0.62, veil)
  g = mix(g, out.y * 0.82 + shine * 0.74, veil)
  b = mix(b, out.z * 0.86 + shine, veil)
  // A breath fogs the glass pale gray for a moment.
  r = mix(r, r * 0.75 + 0.1, ice.y * 0.7)
  g = mix(g, g * 0.75 + 0.115, ice.y * 0.7)
  b = mix(b, b * 0.75 + 0.14, ice.y * 0.7)
  // Film: lamps roll off toward white instead of clipping, and the corners fall away.
  r = 1 - exp(-1.35 * r)
  g = 1 - exp(-1.35 * g)
  b = 1 - exp(-1.35 * b)
  const ax = u - 0.5
  const ay = v - 0.5
  const edge = clamp(1.06 - 0.55 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [village, frost, pane] })

// Linocut Cabin Live. A cabin in the snow on a clear night, printed from a carved block: black
// ink everywhere the knife left the lino alone, cream paper wherever it cut. The sky is cut in
// rings around a full moon, the stars are small four-pointed nicks, the far hill and the snow
// are black, ruled with contour lines, the pines carry strips of snow on their boughs, the cabin is
// planked, and its one window is printed in a second ink, orange, which also falls on the snow
// outside. The chimney's smoke is a ribbon of curling lines that climbs and drifts, the rings in
// the sky spread very slowly, and snow comes down. The pointer is a lantern: it prints a patch
// of orange rays wherever it goes, and a press sends one orange ring out over the print.
// One pass, built the way a print is: every spot is either ink or paper, decided shape by shape
// from the back of the scene to the front, and the orange goes on last. A little unevenness is
// added to every edge first, so no line is quite as straight as a ruler would make it.
import {
  abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, time, vec4,
} from 'claude-code/shader'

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

// A row of pines at a spot (window heights): 0 off the tree, 1 on its black body, 2 on a strip
// of snow carved into a bough. `slot` is how far apart they stand, `tall` scales them, `n` tells
// one row from another, `foot` is the ground under them, and none grow where `clear` is 1.
const pine = (x: number, y: number, slot: number, tall: number, n: number, foot: number, clear: number) => {
  const at = floor(x / slot)
  const tx = (at + 0.5 + 0.3 * (hash(at + n * 9.1, 1.1) - 0.5)) * slot
  const high = tall * (0.6 + 0.5 * hash(at + n * 4.3, 2.2))
  const grows = (hash(at + n, 7.3) > 0.22 ? 1 : 0) * (1 - clear)
  const u = (y - foot + 0.012) / high
  const dx = abs(x - tx)
  const tier = fract(u * 5)
  const half = 0.27 * high * (1 - u) * (0.5 + 0.5 * (1 - tier)) + 0.004
  const inside = u > 0 && u < 1 && dx < half ? 1 : 0
  const snowy = tier > 0.58 && dx < half * 0.82 && dx > half * 0.12 ? 1 : 0
  return grows * inside * (1 + snowy)
}

const print = picture((p): vec4 => {
  const wide = size.x / size.y
  const now = time * (1 - 0.8 * still)
  // The knife wanders: every edge is pushed about by a hair.
  const wander = noise(p.point.x * 0.03, p.point.y * 0.03) - 0.5
  const x = p.point.x / size.y + wander * 0.005
  const y = p.point.y / size.y + wander * 0.005

  // 1 where the paper shows, 0 where there is ink.
  let paper = 0

  // The sky: rings cut around the moon, broken here and there, thinner the further out, and
  // spreading very slowly.
  const mx = x - wide * 0.74
  const my = y - 0.8
  const moonFar = sqrt(mx * mx + my * my)
  const turn = moonFar * 24 - now * 0.04
  const gaps = noise(x * 6 + floor(turn) * 3.1, y * 6 + floor(turn) * 1.7)
  const ring = fract(turn) < 0.2 - 0.08 * clamp(moonFar, 0, 1) && gaps > 0.4 && moonFar > 0.115 ? 1 : 0
  paper = ring
  // Stars: four-pointed nicks, away from the moon.
  const sx = floor(x / 0.07)
  const sy = floor(y / 0.07)
  const seed = hash(sx + 0.5, sy + 0.5)
  const ox = abs(x / 0.07 - sx - 0.3 - 0.4 * hash(sx + 9, sy))
  const oy = abs(y / 0.07 - sy - 0.3 - 0.4 * hash(sx, sy + 5))
  const nick = seed > 0.66 && moonFar > 0.2 && (ox + oy < 0.1 || (ox < 0.025 && oy < 0.2) || (oy < 0.025 && ox < 0.2)) ? 1 : 0
  paper = max(paper, nick)
  // The moon: paper, shaded down one side with a few cut lines.
  const moon = moonFar < 0.085 ? 1 : 0
  const shadeX = mx + 0.03
  const shadeY = my + 0.025
  const inShade = sqrt(shadeX * shadeX + shadeY * shadeY) > 0.078 && fract((x - y) * 70) < 0.45 ? 1 : 0
  paper = mix(paper, 1 - inShade, moon)

  // The far hill: black, ruled with contour lines near its top.
  const hill = 0.44 + 0.06 * sin(x * 1.3 + 2) + 0.025 * sin(x * 3.7)
  const under = hill - y
  if (under > 0) {
    paper = under < 0.1 && fract(under * 42) < 0.16 ? 1 : under < 0.006 ? 1 : 0
  }

  // The cabin's place, the far pines, then the snow on the ground.
  const cabinX = wide * 0.3
  const ground = 0.3 + 0.045 * sin(x * 2.1 + 1) + 0.018 * sin(x * 5.3)
  const far = pine(x, y, 0.085, 0.2, 1, hill - 0.05, 0)
  paper = far > 1.5 ? 1 : far > 0.5 ? 0 : paper
  const below = ground - y
  if (below > 0) {
    // Snow at night is left black and ruled with cut lines that follow the ground, a bright one
    // along its top and thinner ones further down.
    paper = below < 0.007 || fract(below * 24 + 0.6 * sin(x * 7)) < 0.2 - 0.12 * clamp(below * 3.2, 0, 1) ? 1 : 0
  }

  // The cabin: a planked wall, a roof under snow, a chimney, a door.
  const cx = x - cabinX
  const cy = y - (0.3 + 0.045 * sin(cabinX * 2.1 + 1) + 0.018 * sin(cabinX * 5.3)) + 0.012
  const wall = abs(cx) < 0.105 && cy > 0 && cy < 0.105 ? 1 : 0
  paper = mix(paper, fract(cy * 46) < 0.18 ? 1 : 0, wall)
  const rise = (cy - 0.105) / 0.075
  const eave = 0.125 * (1 - rise * 0.86)
  const roof = rise > 0 && rise < 1 && abs(cx) < eave ? 1 : 0
  paper = mix(paper, eave - abs(cx) < 0.007 || rise < 0.08 ? 0 : 1, roof)
  const stack = abs(cx - 0.055) < 0.014 && cy > 0.13 && cy < 0.205 ? 1 : 0
  paper = mix(paper, cy > 0.193 ? 1 : 0, stack)
  const door = abs(cx + 0.045) < 0.02 && cy > 0 && cy < 0.07 ? 1 : 0
  paper = mix(paper, 0, door)

  // The near pines, either side of the cabin.
  const near = pine(x + 0.04, y, 0.21, 0.42, 2, ground, abs(x - cabinX) < 0.24 ? 1 : 0)
  paper = near > 1.5 ? 1 : near > 0.5 ? 0 : paper

  // Smoke: a ribbon of curling cut lines that leans as it climbs, and thins out.
  const up = cy - 0.205
  const lean = cabinX + 0.055 + up * 0.22 + 0.05 * sin(up * 9 - now * 0.7) * clamp(up * 4, 0, 1)
  const spread = 0.012 + up * 0.11
  const across = (x - lean) / spread
  const thinning = clamp(1 - up / 0.34, 0, 1)
  const curl = fract(across * 1.6 + 0.9 * sin(up * 15 - now * 1.1)) < 0.34 * thinning ? 1 : 0
  paper = max(paper, up > 0 && abs(across) < 1 ? curl : 0)

  // Snow coming down: small cuts that slide.
  const gx = x / 0.05 + 0.3 * sin(now * 0.3)
  const gy = y / 0.05 + now * 0.55
  const fx = floor(gx)
  const fy = floor(gy)
  const fox = gx - fx - 0.25 - 0.5 * hash(fx + 1.7, fy + 0.3)
  const foy = gy - fy - 0.25 - 0.5 * hash(fx + 3.1, fy + 2.9)
  const flake = hash(fx + 5.5, fy + 0.5) > 0.55 && fox * fox + foy * foy < 0.006 ? 1 : 0
  paper = max(paper, flake * (1 - wall) * (1 - moon))

  // The second ink, orange: the window with its cross of wood, the light it throws in rays on
  // the snow, and the lantern a pointer carries.
  const wx = abs(cx - 0.035)
  const wy = abs(cy - 0.052)
  const pane = wx < 0.024 && wy < 0.026 && wx > 0.003 && wy > 0.003 ? 1 : 0
  const frame = wx < 0.03 && wy < 0.032 ? 1 : 0
  const fall = cy < -0.004 && cy > -0.13 && abs(cx - 0.035 - cy * 0.5) < 0.03 - cy * 0.42 && fract((cx + cy * 0.5) * 60) < 0.4 ? 1 : 0
  let orange = max(pane, fall)
  let lamp = 0
  for (const finger of pointers) {
    const dx = p.point.x / size.y - finger.at.x / size.y
    const dy = p.point.y / size.y - finger.at.y / size.y
    const far0 = sqrt(dx * dx + dy * dy)
    const live = clamp(1 - finger.gone * 3, 0, 1)
    // Rays around the lantern, longer and shorter in turn.
    const side = abs(dx) > abs(dy) ? dy / max(abs(dx), 0.0001) : dx / max(abs(dy), 0.0001)
    const ray = fract(side * 4 + 0.5) < 0.3 ? 1 : 0
    const rays = far0 > 0.02 && far0 < 0.07 + 0.03 * fract(side * 2) && ray > 0 ? 1 : 0
    const core = far0 < 0.014 ? 1 : 0
    const reach = finger.age * 0.75
    const ring = finger.down * (abs(far0 - reach) < 0.006 ? 1 : 0) * (finger.age < 1 ? 1 : 0)
    lamp = max(lamp, max(max(rays, core) * live, ring))
  }
  orange = max(orange, lamp)

  // Ink and paper are never quite even: the paper has a grain, and the black has a few bare
  // specks where the roller ran thin.
  const grain = 0.95 + 0.07 * noise(p.point.x * 0.5, p.point.y * 0.5)
  const bare = hash(floor(p.point.x / 2.5), floor(p.point.y / 2.5)) > 0.988 ? 0.5 : 0
  const show = mix(max(paper, bare * (1 - frame)), 1, 0)
  let r = mix(0.045, 0.93 * grain, show)
  let g = mix(0.045, 0.89 * grain, show)
  let b = mix(0.06, 0.78 * grain, show)
  r = mix(r, 0.96 * grain, orange)
  g = mix(g, 0.52 * grain, orange)
  b = mix(b, 0.14 * grain, orange)
  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.05 - 0.45 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [print] })

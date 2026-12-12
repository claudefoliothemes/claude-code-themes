// Manga Night Live. A page from a manga, one wide panel in black ink and screentone: rooftops
// at night under a huge full moon, a utility pole with its wires sagging across the sky, a water
// tank and aerials, far blocks of flats with a few windows lit, clouds laid in dotted tone, stars
// that are little four-pointed glints, and a cat on the nearest roof ridge whose tail swings. Up
// the right-hand side run the three characters of the sound effect for silence, the one a manga
// uses for a quiet night. Clouds drift, the stars glint, a far window goes on or off now and
// then, and every so often a shooting star crosses. The pointer draws a manga artist's focus
// lines: a burst of white streaks aimed at wherever it is, and a press makes the burst bigger for
// a moment.
// One pass. Every spot is ink or paper, as on a printed page; grays are made the way the page
// makes them, from rows of dots whose size sets how light the gray looks.
import {
  abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, time, vec4,
} from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Screentone: 1 where a dot of paper shows. `level` is how light the gray should look, 0 black
// to 1 white. The dots sit on a grid turned 45 degrees, `fine` points apart.
const tone = (px: number, py: number, level: number, fine: number) => {
  const u = fract((px + py) / fine) - 0.5
  const v = fract((px - py) / fine) - 0.5
  return u * u + v * v < level * 0.32 ? 1 : 0
}
// How far a spot is from a stroke between two points, less the stroke's half width: below zero
// is on the stroke.
const stroke = (x: number, y: number, ax: number, ay: number, bx: number, by: number, half: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const along = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
  const ox = px - dx * along
  const oy = py - dy * along
  return sqrt(ox * ox + oy * oy) - half
}

const page = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const across = p.point.x / size.x
  const now = time * (1 - 0.8 * still)

  // 1 where paper shows, 0 where there is ink.
  let paper = 0

  // The sky: black at the top, breaking into finer and finer dots of paper toward the roofs.
  paper = tone(p.point.x, p.point.y, clamp(0.62 - y, 0, 1) * 0.9, 7)
  // Stars: four-pointed glints that swell and shrink.
  const sx = floor(x / 0.075)
  const sy = floor(y / 0.075)
  const seed = hash(sx + 0.5, sy + 0.5)
  const ox = abs(x / 0.075 - sx - 0.3 - 0.4 * hash(sx + 9, sy))
  const oy = abs(y / 0.075 - sy - 0.3 - 0.4 * hash(sx, sy + 5))
  const glint = 0.6 + 0.4 * sin(now * (0.7 + seed) + seed * 40)
  const star = seed > 0.62 && y > 0.46 && (ox + oy < 0.07 * glint || (ox < 0.02 && oy < 0.22 * glint) || (oy < 0.02 && ox < 0.22 * glint)) ? 1 : 0
  paper = max(paper, star)

  // The moon: paper, with seas of tone, and a ring of clear black round it.
  const mx = x - wide * 0.7
  const my = y - 0.72
  const moonFar = sqrt(mx * mx + my * my)
  const seas = sin(mx * 34 + 1) * sin(my * 29 + 2) + 0.5 * sin(mx * 61 - my * 47)
  if (moonFar < 0.19) paper = 0
  if (moonFar < 0.16) paper = seas > 0.5 ? tone(p.point.x, p.point.y, 0.55, 5) : 1

  // A shooting star, now and then: one long white streak that crosses and is gone.
  const lap = fract(now / 13)
  const sx0 = wide * (0.15 + 0.5 * hash(floor(now / 13) + 0.5, 3.3)) + lap * 9
  const shoot = lap < 0.09 ? stroke(x, y, sx0, 0.93 - lap * 2.2, sx0 - 0.16, 0.93 - lap * 2.2 + 0.07, 0.0022) : 1
  paper = max(paper, shoot < 0 ? 1 : 0)

  // Clouds: long flat shapes in light tone with a clean paper edge on top, drifting.
  for (let i = 0; i < 2; i++) {
    const cx = fract(0.1 + i * 0.55 + now * 0.004) * (wide + 0.8) - 0.4
    const cy = 0.6 + i * 0.2
    const dx = (x - cx) / (0.32 - 0.1 * i)
    const dy = (y - cy) / 0.045
    const puff = 1 - dx * dx - dy * dy * (dy > 0 ? 1 : 4) + 0.12 * sin(dx * 9 + i)
    if (puff > 0) paper = puff < 0.14 && dy > 0 ? 1 : tone(p.point.x, p.point.y, 0.42, 6)
  }

  // The far blocks of flats, one to a strip of the window: flat mid tone with a hard black
  // outline, and a few lit windows that go on and off now and then.
  const strip = floor(across * 7)
  const fx = (across * 7 - strip - 0.5) * (wide / 7)
  const half = (0.3 + 0.16 * hash(strip + 0.5, 2.5)) * (wide / 7)
  const top = 0.4 + 0.16 * hash(strip + 0.5, 6.5)
  if (abs(fx) < half && y < top) {
    const edge = abs(fx) > half - 0.004 || y > top - 0.004 ? 1 : 0
    const wx = floor(fx / 0.02)
    const wy = floor(y / 0.028)
    const inPane = fract(fx / 0.02) > 0.3 && fract(y / 0.028) > 0.35 ? 1 : 0
    const lit = hash(wx + strip * 7.7, wy + floor(now / 9 + hash(wx, wy) * 4) * 0.37) > 0.8 ? 1 : 0
    paper = edge > 0 ? 0 : inPane * lit > 0 ? 1 : tone(p.point.x, p.point.y, 0.2, 6)
  }

  // The near roofs: black, with rows of tiles picked out in thin paper lines along the top
  // slope, a bright edge on the ridge, a water tank and an aerial.
  const ridge = 0.2 + 0.05 * (1 - abs(fract(x * 0.9 + 0.2) - 0.5) * 2) + 0.03 * (1 - abs(fract(x * 2.3 + 0.6) - 0.5) * 2)
  if (y < ridge) {
    const depth = ridge - y
    const tiles = depth < 0.07 && fract(depth * 90) < 0.16 && fract(x * 28 + floor(depth * 90) * 0.5) > 0.12 ? 1 : 0
    paper = depth < 0.005 ? 1 : tiles
  }
  const tx = x - wide * 0.2
  const tank = abs(tx) < 0.045 && y > 0.25 && y < 0.34 ? 1 : 0
  const legs = (abs(abs(tx) - 0.035) < 0.004 && y > 0.2 && y <= 0.25) ? 1 : 0
  if (tank + legs > 0) paper = tank > 0 && (abs(tx) > 0.041 || y > 0.336 || abs(y - 0.3) < 0.003) ? 1 : 0
  const ax0 = abs(x - wide * 0.52)
  if ((ax0 < 0.002 && y > 0.2 && y < 0.4) || (abs(y - 0.37) < 0.002 && ax0 < 0.02) || (abs(y - 0.34) < 0.002 && ax0 < 0.015)) paper = y > ridge ? 1 : 0

  // The utility pole and its wires: black, with a hair of paper down one side so they read
  // against the dark.
  const poleX = wide * 0.36
  const pole = abs(x - poleX) < 0.009 && y < 0.78 ? 1 : 0
  const arms = (abs(y - 0.7) < 0.006 || abs(y - 0.64) < 0.005) && abs(x - poleX) < 0.07 ? 1 : 0
  if (pole + arms > 0) paper = x - poleX > 0.004 && pole > 0 && y > ridge ? 1 : 0
  for (let i = 0; i < 3; i++) {
    const hang = 0.7 - i * 0.03 - (0.09 + 0.02 * i) * 4 * fract((x - poleX) / (wide * 0.75)) * (1 - fract((x - poleX) / (wide * 0.75)))
    const wire = abs(y - hang)
    if (wire < 0.0035) paper = wire < 0.0012 ? 1 : 0
  }

  // The cat on the ridge: all black, two bright eyes, and a tail that swings.
  const catX = wide * 0.62
  const catY = 0.2 + 0.05 * (1 - abs(fract(catX * 0.9 + 0.2) - 0.5) * 2) + 0.03 * (1 - abs(fract(catX * 2.3 + 0.6) - 0.5) * 2)
  const bx = (x - catX) / 0.03
  const by = (y - catY - 0.035) / 0.04
  const body = bx * bx + by * by < 1 ? 1 : 0
  const hx = (x - catX + 0.012) / 0.02
  const hy = (y - catY - 0.085) / 0.02
  const head = hx * hx + hy * hy < 1 ? 1 : 0
  const ears = abs(abs(x - catX + 0.012) - 0.012) < 0.007 * (1 - (y - catY - 0.097) / 0.022) && y > catY + 0.097 && y < catY + 0.119 ? 1 : 0
  const swing = 0.035 * sin(now * 1.1)
  const tail = stroke(x, y, catX + 0.026, catY + 0.012, catX + 0.07 + swing * 0.4, catY + 0.03, 0.006) < 0 || stroke(x, y, catX + 0.07 + swing * 0.4, catY + 0.03, catX + 0.085 + swing, catY + 0.075, 0.005) < 0 ? 1 : 0
  if (body + head + ears + tail > 0) paper = 0
  const blink = fract(now / 5.3) < 0.03 ? 0 : 1
  const eyes = abs(abs(x - catX + 0.012) - 0.007) < 0.0032 && abs(y - catY - 0.087) < 0.0032 * blink ? 1 : 0
  paper = max(paper, eyes)

  // The sound of nothing happening, written down the right-hand side in three characters.
  const fxX = wide * 0.9
  const k1 = min(stroke(x, y, fxX - 0.03, 0.64, fxX - 0.012, 0.628, 0.007), min(stroke(x, y, fxX - 0.034, 0.605, fxX - 0.016, 0.593, 0.007), stroke(x, y, fxX - 0.03, 0.555, fxX + 0.03, 0.62, 0.007)))
  const k2 = stroke(x, y, fxX, 0.52, fxX, 0.44, 0.0075)
  const k3 = min(stroke(x, y, fxX - 0.03, 0.4, fxX - 0.01, 0.386, 0.007), stroke(x, y, fxX - 0.03, 0.325, fxX + 0.03, 0.39, 0.007))
  const sound = min(k1, min(k2, k3))
  if (sound < 0.006) paper = sound < 0 ? 1 : 0

  // Focus lines: white streaks aimed at the pointer, thicker and closer in for a press.
  for (const finger of pointers) {
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy)
    const live = clamp(1 - finger.gone * 3, 0, 1)
    const side = abs(dx) > abs(dy) ? dy / max(abs(dx), 0.0001) : dx / max(abs(dy), 0.0001)
    const which = floor(side * 14) + (abs(dx) > abs(dy) ? (dx > 0 ? 40 : 80) : dy > 0 ? 120 : 160)
    const press = finger.down * clamp(1 - finger.age * 2, 0, 1)
    const from = 0.09 + 0.1 * hash(which + 0.5, 1.5) - 0.05 * press
    const thick = (0.12 + 0.3 * press) * clamp((far - from) * 7, 0, 1)
    const line = far > from && far < 0.3 + 0.2 * press && abs(fract(side * 14) - 0.5) < thick && hash(which + 0.5, 7.5) > 0.45 ? 1 : 0
    paper = max(paper, line * live)
  }

  // The panel: a white gutter round the picture, as on a page.
  const inX = min(across, 1 - across) * size.x
  const inY = min(y, 1 - y) * size.y
  const gutter = min(inX, inY)
  if (gutter < 14) paper = gutter > 9 ? 1 : 0

  // Printed ink is a touch warm, and printed paper is not quite white.
  const r = mix(0.04, 0.92, paper)
  const g = mix(0.04, 0.91, paper)
  const b = mix(0.055, 0.88, paper)
  const ax = across - 0.5
  const ay = y - 0.5
  const edge = clamp(1.04 - 0.4 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [page] })

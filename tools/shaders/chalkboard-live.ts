// Chalkboard Live. A classroom blackboard in a wooden frame, still cloudy from the eraser, with
// a lesson chalked over it: a sun with planets going round on dashed orbits, a rocket climbing on
// a flickering flame with a trail of dashes behind it, a graph whose wave rolls along, a
// triangle, a circle and a cube, and stars that twinkle. Sticks of chalk and an eraser lie in the
// tray. The lines are redrawn a few times a second, each time a hair differently. Every pointer
// carries a chalk circle round with it, and a press sends a ring of chalk out across the board.
// One pass, plain numbers. Every mark is a distance to a line, a ring or an outline in one of
// four chalks; the nearest of each colour is drawn with a broken, dusty stroke.
import { abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const board = picture(p => {
  // The board is measured in hundredths of its height, so the drawing keeps its proportions.
  const unit = size.y / 100
  const wide = size.x / unit
  const rawX = p.point.x / unit
  const rawY = p.point.y / unit

  // The boil: five times a second every line is traced again, a little off.
  const pass = floor(time * 5)
  const x = rawX + 0.11 * (sin(p.point.y * 0.045 + pass * 2.4) + sin(p.point.x * 0.071 + pass * 1.3))
  const y = rawY + 0.11 * (sin(p.point.x * 0.052 + pass * 3.1) + sin(p.point.y * 0.063 + pass * 0.7))

  // The nearest mark in each chalk so far, and how thickly a place is scribbled in.
  let white = 99
  let gold = 99
  let rose = 99
  let sky = 99
  let goldFill = 0
  let roseFill = 0
  let skyFill = 0
  // How far a point is from a straight stroke between two others.
  const line = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
    const qx = px - ax
    const qy = py - ay
    const lx = bx - ax
    const ly = by - ay
    const t = clamp((qx * lx + qy * ly) / (lx * lx + ly * ly), 0, 1)
    return sqrt((qx - lx * t) * (qx - lx * t) + (qy - ly * t) * (qy - ly * t))
  }
  const stroke = (ax: number, ay: number, bx: number, by: number) => line(x, y, ax, ay, bx, by)
  // How far outside a round it is (below 0 inside).
  const round = (cx: number, cy: number, r: number) => sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r

  // The sun and its planets, at the left: a scribbled sun with rays, three dashed orbits, and a
  // planet on each, one of them ringed.
  const sunX = wide * 0.245
  const sunY = 58
  const sx = x - sunX
  const sy = y - sunY
  if (abs(sx) < 16 && abs(sy) < 12) {
    const core = sqrt(sx * sx + sy * sy)
    gold = min(gold, abs(core - 2.8))
    goldFill = max(goldFill, core < 2.6 ? 0.8 : 0)
    const a = max(abs(sx), abs(sy))
    const b = min(abs(sx), abs(sy))
    const along = clamp((a + b) * 0.7071, 3.9, 5.2)
    gold = min(gold, min(sqrt(max(max(3.9 - a, a - 5.2), 0) * max(max(3.9 - a, a - 5.2), 0) + b * b), sqrt((a - along * 0.7071) * (a - along * 0.7071) + (b - along * 0.7071) * (b - along * 0.7071))))
    const flat = sqrt(sx * sx + (sy / 0.56) * (sy / 0.56))
    const dash = fract((sx - sy) * 0.42) < 0.62 ? 1 : 99
    white = min(white, min(min(abs(flat - 7), abs(flat - 10.5)), abs(flat - 14)) * 0.7 * dash)
    // Each planet goes round at its own pace.
    const planet = (reach: number, pace: number, start: number, big: number) => {
      const turn = time * pace + start
      return round(sunX + reach * sin(turn + 1.5708), sunY + reach * 0.56 * sin(turn), big)
    }
    const first = planet(7, 0.5, 1, 1.1)
    const second = planet(10.5, 0.31, 3.4, 1.5)
    const third = planet(14, 0.19, 5.2, 0.85)
    sky = min(sky, abs(first))
    skyFill = max(skyFill, first < 0 ? 0.8 : 0)
    rose = min(rose, abs(second))
    roseFill = max(roseFill, second < 0 ? 0.75 : 0)
    white = min(white, abs(third))
    const ringTurn = time * 0.31 + 3.4
    const hx = x - sunX - 10.5 * sin(ringTurn + 1.5708)
    const hy = y - sunY - 10.5 * 0.56 * sin(ringTurn)
    rose = min(rose, abs(sqrt(hx * hx + (hy + hx * 0.3) * (hy + hx * 0.3) * 9) - 2.5) * 0.6)
  }

  // The rocket, at the right: a body with a pointed nose, a round window, two fins, a flame that
  // flickers, and a trail of dashes down to the tray.
  const shipX = wide * 0.905
  const shipY = 57 + 1.4 * sin(time * 0.8)
  const rx = x - shipX
  const ry = y - shipY
  if (abs(rx) < 9 && y > 8 && ry < 12) {
    const hull = (sqrt((rx / 3.1) * (rx / 3.1) + (ry / (ry > 0 ? 9 : 7)) * (ry / (ry > 0 ? 9 : 7))) - 1) * 3.1
    white = min(white, abs(max(hull, -5.4 - ry)))
    sky = min(sky, abs(round(shipX, shipY + 2.2, 1.35)))
    skyFill = max(skyFill, round(shipX, shipY + 2.2, 1.35) < 0 ? 0.45 : 0)
    const ax = abs(rx)
    rose = min(rose, min(min(line(ax, ry, 2.7, -2.4, 5.6, -7.4), line(ax, ry, 5.6, -7.4, 2.5, -5.4)), 99))
    roseFill = max(roseFill, ax > 2.6 && ry < -2.4 && ry > -7.4 && ax < 2.6 + (-2.4 - ry) * 0.6 && ry > -5.4 - (ax - 2.5) * 0.65 ? 0.6 : 0)
    const tongue = 4.4 + 1.6 * abs(sin(time * 8))
    gold = min(gold, min(line(ax, ry, 1.6, -5.6, 0, -5.6 - tongue), line(ax, ry, 0.75, -5.6, 0, -5.6 - tongue * 0.55)))
    const trail = ry < -13 ? abs(rx - 2.2 * sin((y - 8) * 0.12)) : 99
    white = min(white, fract((y + time * 6) / 3.2) < 0.5 ? trail : 99)
  }

  // The graph, in the middle: two axes with arrowheads, and a wave rolling along them.
  const axisX = wide * 0.43
  if (x > axisX - 3 && x < axisX + 34 && y > 17 && y < 47) {
    white = min(white, min(stroke(axisX, 20, axisX, 45), stroke(axisX, 31, axisX + 31, 31)))
    white = min(white, min(min(stroke(axisX, 45, axisX - 1, 43.2), stroke(axisX, 45, axisX + 1, 43.2)), min(stroke(axisX + 31, 31, axisX + 29.2, 32), stroke(axisX + 31, 31, axisX + 29.2, 30))))
    const run = x - axisX
    rose = min(rose, run > 0.5 && run < 28.5 ? abs(y - 31 - 7 * sin(run * 0.42 - time * 1.2)) * 0.6 : 99)
  }

  // Shapes, upper right of the middle: a triangle, a circle with a radius, and a cube.
  const shapeX = wide * 0.66
  if (x > shapeX - 3 && x < shapeX + 30 && y > 60 && y < 88) {
    sky = min(sky, min(min(stroke(shapeX, 64, shapeX + 9, 64), stroke(shapeX + 9, 64, shapeX + 3.5, 74)), stroke(shapeX + 3.5, 74, shapeX, 64)))
    gold = min(gold, abs(round(shapeX + 17, 79, 5)))
    gold = min(gold, fract((x + y) * 0.5) < 0.55 ? stroke(shapeX + 17, 79, shapeX + 20.5, 82.5) : 99)
    const front = max(abs(x - shapeX - 21) - 3.4, abs(y - 67) - 3.4)
    const back = max(abs(x - shapeX - 23.2) - 3.4, abs(y - 69) - 3.4)
    white = min(white, min(abs(front), abs(back)))
    white = min(white, min(min(stroke(shapeX + 17.6, 70.4, shapeX + 19.8, 72.4), stroke(shapeX + 24.4, 70.4, shapeX + 26.6, 72.4)), min(stroke(shapeX + 17.6, 63.6, shapeX + 19.8, 65.6), stroke(shapeX + 24.4, 63.6, shapeX + 26.6, 65.6))))
  }

  // Stars here and there: two crossed strokes each, growing and shrinking.
  const cell = 27
  const sc = floor(x / cell)
  const sr = floor(y / cell)
  const sp = hash(sc + 5, sr + 2)
  if (sp > 0.55 && y > 12) {
    const dx = abs(x - (sc + 0.25 + 0.5 * fract(sp * 13.7)) * cell)
    const dy = abs(y - (sr + 0.25 + 0.5 * fract(sp * 47.3)) * cell)
    const arm = 1 + 0.7 * sin(time * (0.8 + sp) + sp * 40)
    const cross = min(sqrt(max(dx - arm, 0) * max(dx - arm, 0) + dy * dy), sqrt(dx * dx + max(dy - arm, 0) * max(dy - arm, 0)))
    gold = min(gold, fract(sp * 91.1) > 0.5 ? cross : 99)
    white = min(white, fract(sp * 91.1) > 0.5 ? 99 : cross)
  }

  // The pointer's chalk circle, and the ring a press sends out.
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    const d = sqrt(dx * dx + dy * dy)
    white = min(white, here > 0.5 ? abs(d - 4.5) : 99)
    white = min(white, finger.down > 0.5 && finger.age < 1.4 ? abs(d - finger.age * 55) + finger.age * 0.25 : 99)
  }

  // The board itself: slate green, cloudy where it has been wiped, flecked with dust.
  const tooth = hash(floor(p.point.x / 1.5), floor(p.point.y / 1.5))
  const wipe = 0.5 + 0.5 * sin(rawX * 0.05 + 2.2 * sin(rawY * 0.04 + 1) + 1.5 * sin(rawX * 0.017))
  const streak = clamp(sin(rawY * 0.33 + 3 * sin(rawX * 0.021)) - 0.55, 0, 1)
  const slate = 1 + 0.5 * wipe * wipe + 0.5 * streak + 0.25 * (tooth - 0.5)
  let red = 0.062 * slate
  let green = 0.115 * slate
  let blue = 0.095 * slate
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  // Chalk: a broken stroke with a little dust beside it, and scribbled fills.
  const bite = 0.4 + 0.6 * tooth
  const hatch = clamp(1 - abs(fract((x - y * 0.6) / 0.9) - 0.5) * 3.6, 0, 1)
  const chalk = (d: number, r: number, g: number, b: number, fill: number) => {
    const mark = max(clamp(1.3 - d / 0.3, 0, 1) * bite, fill * hatch * bite * 0.8)
    paint(r, g, b, clamp(mark + 0.1 * clamp(1 - d / 1.5, 0, 1), 0, 1))
  }
  chalk(white, 0.93, 0.94, 0.9, 0)
  chalk(gold, 0.98, 0.86, 0.45, goldFill)
  chalk(rose, 0.98, 0.6, 0.7, roseFill)
  chalk(sky, 0.55, 0.8, 0.98, skyFill)

  // The frame and the tray: wood all round, a ledge at the foot with three sticks of chalk and
  // an eraser on it.
  const grainLine = 0.86 + 0.14 * sin(rawY * 1.9 + 3 * sin(rawX * 0.07))
  const inFrame = rawX < 2.2 || rawX > wide - 2.2 || rawY > 97.8 || rawY < 6.5 ? 1 : 0
  paint(0.36 * grainLine, 0.23 * grainLine, 0.13 * grainLine, inFrame)
  paint(0.5, 0.33, 0.19, rawY > 5.8 && rawY < 6.5 ? 1 : 0)
  if (rawY < 6) {
    const stick = (at: number, long: number, r: number, g: number, b: number) => {
      const dx = abs(rawX - wide * at) - long
      const dy = abs(rawY - 3.4) - 0.5
      const sd = sqrt(max(dx, 0) * max(dx, 0) + max(dy, 0) * max(dy, 0)) - 0.35
      paint(r, g, b, clamp(0.5 - sd * unit, 0, 1))
    }
    stick(0.2, 3.2, 0.95, 0.95, 0.92)
    stick(0.262, 2.2, 0.98, 0.86, 0.45)
    stick(0.86, 2.6, 0.98, 0.6, 0.7)
    const ex = abs(rawX - wide * 0.94) - 4.2
    paint(0.3, 0.3, 0.33, ex < 0 && rawY > 2.6 && rawY < 4.3 ? 1 : 0)
    paint(0.55, 0.37, 0.2, ex < 0 && rawY >= 4.3 && rawY < 5.4 ? 1 : 0)
  }
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [board] })

// Notebook Doodles Live. A sheet of ruled notebook paper, pale blue lines and a red margin, with
// the doodles of a long class on it in blue ballpoint and a red pen: a stick figure that walks
// and waves, a star, a heart that beats, a cube, a ringed planet with a paper plane flying round
// it, a game of noughts and crosses that plays itself out, a face that blinks, and a little boat
// sailing along a wavy line at the foot of the page. The lines are redrawn a few times a second,
// each time a hair differently, the way hand-drawn animation boils. The paper plane leaves its
// planet to circle the pointer, and a press sends a red ring out across the page.
// One pass, plain numbers. Every mark is a distance to a line, a ring or an outline in one of two
// pens; the nearest of each is inked, and shaded places are hatched.
import { abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const page = picture(p => {
  // The page is measured in hundredths of its height, so the drawing keeps its proportions.
  const unit = size.y / 100
  const wide = size.x / unit
  const rawX = p.point.x / unit
  const rawY = p.point.y / unit

  // The boil: six times a second every line is traced again, a little off.
  const pass = floor(time * 6)
  const x = rawX + 0.13 * (sin(p.point.y * 0.045 + pass * 2.4) + sin(p.point.x * 0.071 + pass * 1.3))
  const y = rawY + 0.13 * (sin(p.point.x * 0.052 + pass * 3.1) + sin(p.point.y * 0.063 + pass * 0.7))

  // The nearest mark in the blue pen, a lighter blue one, and the red pen, and how heavily a
  // place is hatched in each.
  let blue = 99
  let soft = 99
  let redPen = 99
  let tone = 0
  let redTone = 0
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

  // Where the pointer is, for the paper plane to circle, and the ring a press sends out.
  let seen = 0
  let ptrX = wide * 0.91
  let ptrY = 60
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1.5, 0, 1))
    seen = max(seen, here)
    ptrX = mix(ptrX, finger.at.x / unit, here)
    ptrY = mix(ptrY, finger.at.y / unit, here)
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    redPen = min(redPen, finger.down > 0.5 && finger.age < 1.4 ? abs(sqrt(dx * dx + dy * dy) - finger.age * 55) + finger.age * 0.25 : 99)
  }

  // The stick figure, in the left margin: it walks to and fro on a rule, legs swinging, and
  // waves one arm.
  const floorY = 18
  const figX = wide * 0.25 + 5 * sin(time * 0.35)
  if (abs(x - figX) < 9 && y > 16.5 && y < 41) {
    const step = time * 3.2
    const swing = 2.8 * sin(step)
    const lift = sin(step + 1.5708)
    blue = min(blue, abs(round(figX, 35.7, 2.3)))
    blue = min(blue, stroke(figX, 33.4, figX, 26))
    blue = min(blue, min(stroke(figX, 26, figX + swing, floorY + 0.9 * max(lift, 0)), stroke(figX, 26, figX - swing, floorY + 0.9 * max(-lift, 0))))
    const hand = sin(time * 5)
    blue = min(blue, stroke(figX, 31.5, figX - 3.2, 28.1 + 0.5 * sin(step)))
    blue = min(blue, min(stroke(figX, 31.5, figX + 3.3, 31.2), stroke(figX + 3.3, 31.2, figX + 5 + 1.1 * hand, 35)))
    blue = min(blue, min(round(figX - 0.8, 36.3, 0.22), round(figX + 0.8, 36.3, 0.22)))
    blue = min(blue, y < 35.4 ? abs(round(figX, 35.8, 1.25)) : 99)
  }

  // A star, drawn in one go the way everyone draws them, rocking a little.
  const starX = wide * 0.212
  const sdx = x - starX
  const sdy = y - 51
  if (abs(sdx) < 7 && abs(sdy) < 7) {
    const turn = 0.22 * sin(time * 0.7)
    const cornerX = (k: number) => 5.2 * sin(turn + k * 1.2566 + 3.1416)
    const cornerY = (k: number) => 5.2 * sin(turn + k * 1.2566 + 1.5708)
    const x0 = cornerX(0)
    const y0 = cornerY(0)
    const x1 = cornerX(1)
    const y1 = cornerY(1)
    const x2 = cornerX(2)
    const y2 = cornerY(2)
    const x3 = cornerX(3)
    const y3 = cornerY(3)
    const x4 = cornerX(4)
    const y4 = cornerY(4)
    blue = min(blue, min(min(line(sdx, sdy, x0, y0, x2, y2), line(sdx, sdy, x2, y2, x4, y4)), min(min(line(sdx, sdy, x4, y4, x1, y1), line(sdx, sdy, x1, y1, x3, y3)), line(sdx, sdy, x3, y3, x0, y0))))
  }

  // A heart in red pen, hatched in, that beats.
  const beat = 1 + 0.13 * clamp(sin(time * 2.6) * 2 - 1, 0, 1)
  const hx = abs(x - wide * 0.29) / beat
  const hy = (y - 68) / beat
  if (hx < 6 && abs(hy + 1.5) < 6) {
    const lobe = sqrt((hx - 1.9) * (hx - 1.9) + hy * hy) - 2.1
    const side = line(hx, hy, 3.8, -0.9, 0, -5.6)
    redPen = min(redPen, (hy > -0.9 ? abs(lobe) : side) * beat)
    const upper = lobe < -0.2 ? 0.75 : 0
    const lower = hx < 3.8 * (hy + 5.6) / 4.7 - 0.25 && hy > -5.4 ? 0.75 : 0
    redTone = max(redTone, hy > -0.9 ? upper : lower)
  }

  // A cube, the kind drawn from two squares.
  const cubeX = wide * 0.222
  if (abs(x - cubeX - 1.2) < 7 && abs(y - 82.2) < 7) {
    const front = max(abs(x - cubeX) - 3.4, abs(y - 81) - 3.4)
    const back = max(abs(x - cubeX - 2.4) - 3.4, abs(y - 83.4) - 3.4)
    blue = min(blue, min(abs(front), abs(back)))
    blue = min(blue, min(min(stroke(cubeX - 3.4, 84.4, cubeX - 1, 86.8), stroke(cubeX + 3.4, 84.4, cubeX + 5.8, 86.8)), min(stroke(cubeX - 3.4, 77.6, cubeX - 1, 80), stroke(cubeX + 3.4, 77.6, cubeX + 5.8, 80))))
    tone = max(tone, front < -0.3 ? 0.3 : 0)
  }

  // The ringed planet, in the right margin, shaded on one side.
  const homeX = wide * 0.91
  const gx = x - homeX
  const gy = y - 60
  if (abs(gx) < 9 && abs(gy) < 7) {
    const globe = sqrt(gx * gx + gy * gy) - 4.2
    const slope = gy + gx * 0.3
    blue = min(blue, abs(globe))
    blue = min(blue, globe > 0 || slope < 0 ? abs(sqrt(gx * gx + slope * slope * 9) - 7.2) * 0.5 : 99)
    tone = max(tone, globe < -0.3 ? clamp(gx * 0.16 - gy * 0.12 + 0.1, 0, 0.7) : 0)
  }

  // The paper plane: it flies round the planet, or round the pointer when there is one, with a
  // few dots of its path behind it.
  const midX = mix(homeX, ptrX, seen)
  const midY = mix(60, ptrY, seen)
  const reachX = mix(10.5, 6.5, seen)
  const reachY = mix(17, 6.5, seen)
  const going = time * 0.8
  const planeX = midX + reachX * sin(going)
  const planeY = midY + reachY * sin(going + 1.5708)
  const dot = (back: number) => round(midX + reachX * sin(going - back), midY + reachY * sin(going - back + 1.5708), 0.28)
  soft = min(soft, min(min(dot(0.5), dot(0.68)), min(min(dot(0.86), dot(1.04)), dot(1.22))))
  if (abs(x - planeX) < 6.5 && abs(y - planeY) < 6.5) {
    const headX = reachX * sin(going + 1.5708)
    const headY = -reachY * sin(going)
    const fast = sqrt(headX * headX + headY * headY)
    const ux = headX / fast
    const uy = headY / fast
    const along = (x - planeX) * ux + (y - planeY) * uy
    const across = abs((y - planeY) * ux - (x - planeX) * uy)
    blue = min(blue, min(min(line(along, across, 4.6, 0, -3.4, 3), line(along, across, -3.4, 3, -2.2, 0.7)), line(along, across, 4.6, 0, -3.6, 0)))
    soft = min(soft, line(along, across, -2.2, 0.7, 4.6, 0))
  }

  // Noughts and crosses, lower right: the game plays itself out a move at a time, crosses in
  // blue and noughts in red, the winning line is struck through, and it starts again.
  const lx = x - wide * 0.9 + 6
  const ly = y - 22
  if (lx > -1 && lx < 13 && ly > -1 && ly < 13) {
    const bars = min(min(abs(lx - 4), abs(lx - 8)), min(abs(ly - 4), abs(ly - 8)))
    blue = min(blue, max(bars, max(abs(lx - 6), abs(ly - 6)) - 6.2))
    const col = clamp(floor(lx / 4), 0, 2)
    const row = clamp(floor(ly / 4), 0, 2)
    const square = col + 3 * row
    const turnOf = square < 0.5 ? 3 : square < 1.5 ? 6 : square < 2.5 ? 5 : square < 3.5 ? 2 : square < 4.5 ? 1 : square < 5.5 ? 99 : square < 6.5 ? 7 : square < 7.5 ? 99 : 4
    const move = floor(fract(time / 20) * 10)
    const cx = abs(lx - col * 4 - 2)
    const cy = abs(ly - row * 4 - 2)
    const shown = move >= turnOf ? 1 : 99
    const cross = fract(turnOf * 0.5) > 0.25 ? 1 : 0
    blue = min(blue, cross > 0.5 ? line(cx, cy, 0, 0, 1.2, 1.2) * shown : 99)
    redPen = min(redPen, cross > 0.5 ? 99 : abs(sqrt(cx * cx + cy * cy) - 1.25) * shown)
    blue = min(blue, move >= 8 ? line(lx, ly, 11.6, 0.4, 0.4, 11.6) - 0.12 : 99)
  }

  // A face, upper right, that blinks.
  const faceX = wide * 0.945
  const fx = abs(x - faceX)
  const fy = y - 87
  if (fx < 6 && abs(fy) < 6) {
    const blink = fract(time / 4.3) < 0.035 ? 1 : 0
    blue = min(blue, abs(sqrt(fx * fx + fy * fy) - 4.2))
    blue = min(blue, blink > 0.5 ? line(fx, fy, 0.9, 1.2, 2, 1.2) : sqrt((fx - 1.45) * (fx - 1.45) + (fy - 1.2) * (fy - 1.2)) - 0.42)
    blue = min(blue, fy < -0.5 ? abs(sqrt(fx * fx + fy * fy) - 2.5) : 99)
  }

  // The wavy line at the foot of the page, and the boat that sails along it.
  if (y < 17) {
    const swell = (at: number) => 6.2 + 0.7 * sin(at * 0.55 - time * 1.2)
    blue = min(blue, abs(y - swell(x)) * 0.85)
    const boatX = fract(time * 0.011 + 0.62) * (wide * 0.9 + 24) + wide * 0.14 - 12
    const bx = x - boatX
    const by = y - swell(boatX) - 0.6
    if (abs(bx) < 6) {
      const ax = abs(bx)
      blue = min(blue, min(min(line(ax, by, 0, 1.5, 4.3, 1.5), line(ax, by, 4.3, 1.5, 2.7, -0.7)), line(ax, by, 0, -0.7, 2.7, -0.7)))
      blue = min(blue, min(min(line(bx, by, 0, 1.5, 0, 8), line(bx, by, 0, 8, 3.7, 2.4)), line(bx, by, 3.7, 2.4, 0, 2.4)))
      tone = max(tone, bx > 0.2 && by > 2.5 && by < 8 - bx * 1.51 ? 0.4 : 0)
    }
  }

  // Little crosses and sparkles here and there, growing and shrinking.
  const cell = 27
  const sc = floor(x / cell)
  const sr = floor(y / cell)
  const sp = hash(sc + 3, sr + 7)
  if (sp > 0.5 && y > 19 && (abs(x - wide * 0.25) > 13 || y > 45)) {
    const dx = abs(x - (sc + 0.25 + 0.5 * fract(sp * 13.7)) * cell)
    const dy = abs(y - (sr + 0.25 + 0.5 * fract(sp * 47.3)) * cell)
    const arm = 0.9 + 0.6 * sin(time * (0.8 + sp) + sp * 40)
    const plus = min(sqrt(max(dx - arm, 0) * max(dx - arm, 0) + dy * dy), sqrt(dx * dx + max(dy - arm, 0) * max(dy - arm, 0)))
    blue = min(blue, fract(sp * 91.1) > 0.4 ? plus : 99)
    redPen = min(redPen, fract(sp * 91.1) > 0.4 ? 99 : plus)
  }

  // The paper: nearly white, a touch darker toward the edges, ruled in pale blue with a red
  // margin line down the left.
  const tooth = hash(floor(p.point.x / 1.6), floor(p.point.y / 1.6))
  const edgeX = p.point.x / size.x - 0.5
  const edgeY = p.point.y / size.y - 0.5
  const sheet = (1 - 0.16 * (edgeX * edgeX + edgeY * edgeY)) * (0.985 + 0.015 * tooth)
  let red = 0.972 * sheet
  let green = 0.97 * sheet
  let blu = 0.952 * sheet
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blu = mix(blu, b, cover)
  }
  const rule = abs(fract(rawY / 4.5 + 0.5) - 0.5) * 4.5
  paint(0.56, 0.72, 0.9, rawY < 90.4 ? 0.7 * clamp(1.1 - rule / 0.13, 0, 1) : 0)
  paint(0.9, 0.36, 0.42, 0.9 * clamp(1.15 - abs(rawX - wide * 0.185) / 0.17, 0, 1))

  // The pens: a firm even line that skips a little, a lighter one, and hatching.
  const skip = 0.84 + 0.16 * sin(x * 1.3 + y * 0.9)
  const hatch = clamp(1 - abs(fract((x + y) / 1.05) - 0.5) * 4.4, 0, 1)
  const blueInk = max(max(clamp(1.25 - blue / 0.26, 0, 1) * skip, 0.55 * clamp(1.2 - soft / 0.2, 0, 1)), hatch * tone * 0.75)
  paint(0.1, 0.19, 0.6, blueInk * (0.9 + 0.08 * tooth))
  const redInk = max(clamp(1.25 - redPen / 0.26, 0, 1) * skip, hatch * redTone * 0.8)
  paint(0.82, 0.13, 0.2, redInk * (0.88 + 0.08 * tooth))
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blu, 0, 1), 1)
})

export default shader({ fps: 30, passes: [page] })

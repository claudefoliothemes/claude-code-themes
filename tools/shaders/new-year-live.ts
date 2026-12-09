// New Year Live. New Year's Eve over a city: shells climb on a trail of sparks and burst into
// rings of colour that hang, droop, and fade, each one a different colour and place from the
// last, lighting the smoke they leave. A clock tower at the right keeps this computer's real
// time, so its hands reach twelve when yours do, and a sign at the left spells HAPPY NEW YEAR in
// three colours of light that chase along its letters. Below is the skyline with its windows
// lit. Every pointer carries a sparkler, and a press sends up a burst right where it is.
// One pass, plain numbers, measured in hundredths of the height. A burst is worked out from the
// pixel folded into one sixteenth of the circle round its middle, so a ring of sixteen stars
// costs the same as one.
import { abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, table, time, values, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Where the tower clock's hands point, set by the theme from this computer's time once a minute:
// each hand as the two parts of its direction.
const hands = values({ hourX: [-1, 1], hourY: [-1, 1], minuteX: [-1, 1], minuteY: [-1, 1] })

// The sign's letters, four strokes each in a box one wide and two tall (a letter with fewer
// strokes repeats its first): H, A, P, Y, N, E, W, R.
const STROKES = table([
  [-0.35, -1, -0.35, 1], [0.35, -1, 0.35, 1], [-0.35, 0, 0.35, 0], [-0.35, -1, -0.35, 1],
  [-0.4, -1, 0, 1], [0, 1, 0.4, -1], [-0.22, -0.2, 0.22, -0.2], [-0.4, -1, 0, 1],
  [-0.35, -1, -0.35, 1], [-0.35, 1, 0.35, 0.55], [0.35, 0.55, -0.35, 0.05], [-0.35, -1, -0.35, 1],
  [-0.4, 1, 0, 0.1], [0.4, 1, 0, 0.1], [0, 0.1, 0, -1], [-0.4, 1, 0, 0.1],
  [-0.35, -1, -0.35, 1], [-0.35, 1, 0.35, -1], [0.35, -1, 0.35, 1], [-0.35, -1, -0.35, 1],
  [-0.3, -1, -0.3, 1], [-0.3, 1, 0.35, 1], [-0.3, 0, 0.2, 0], [-0.3, -1, 0.35, -1],
  [-0.45, 1, -0.22, -1], [-0.22, -1, 0, 0.3], [0, 0.3, 0.22, -1], [0.22, -1, 0.45, 1],
  [-0.35, -1, -0.35, 1], [-0.35, 1, 0.35, 0.55], [0.35, 0.55, -0.35, 0.05], [-0.35, 0.05, 0.35, -1],
])
// Which letter stands in each place of the sign's three rows of five (9 is a gap): HAPPY, NEW,
// YEAR. Each row also says how far along it is moved to sit in the middle.
const SIGN = table([
  [0, 0, 0, 0], [1, 0, 0, 0], [2, 0, 0, 0], [2, 0, 0, 0], [3, 0, 0, 0],
  [4, 1, 0, 0], [5, 1, 0, 0], [6, 1, 0, 0], [9, 1, 0, 0], [9, 1, 0, 0],
  [3, 0.5, 0, 0], [5, 0.5, 0, 0], [1, 0.5, 0, 0], [7, 0.5, 0, 0], [9, 0.5, 0, 0],
])

const night = picture(p => {
  const unit = size.y / 100
  const wide = size.x / unit
  const x = p.point.x / unit
  const y = p.point.y / unit

  // The sky: deep blue, a little violet low down, and stars.
  const up = clamp((y - 20) / 80, 0, 1)
  let red = mix(0.07, 0.012, up)
  let green = mix(0.05, 0.016, up)
  let blue = mix(0.14, 0.06, up)
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const sc = floor(x / 6)
  const sr = floor(y / 6)
  const sp = hash(sc + 2, sr + 7)
  const sdx = x - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 6
  const sdy = y - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 6
  const star = (sp > 0.6 ? 1 : 0) * clamp(up * 2 - 0.4, 0, 1) * clamp(1.1 - sqrt(sdx * sdx + sdy * sdy) * 9, 0, 1) * (0.5 + 0.4 * sin(time * (0.5 + sp) + sp * 60))
  red = red + star * 0.8
  green = green + star * 0.85
  blue = blue + star

  // Light from the fireworks, gathered in its three colours and added at the end.
  let fireR = 0
  let fireG = 0
  let fireB = 0
  // A soft spot of light: 1 at its middle, fading to nothing where the squared distance reaches
  // `wide`. Cheaper than a true bell curve, and it looks the same at this size.
  const soft = (squared: number, wide2: number) => {
    const k = clamp(1 - squared / wide2, 0, 1)
    return k * k
  }
  // One burst, so many seconds old, round a middle that sinks as it ages: an outer ring of
  // sixteen stars on streaks, a smaller ring between them, and a flash at the start.
  const burst = (cx: number, cy: number, age: number, big: number, r: number, g: number, b: number) => {
    const dx = x - cx
    const dy = y - cy + 1.6 * age * age
    if (age > 0 && age < 2.6 && abs(dx) < big + 3 && abs(dy) < big + 3) {
      const rad = sqrt(dx * dx + dy * dy)
      const slow = clamp(1 - age / 1.6, 0, 1)
      const reach = big * (1 - slow * slow * slow)
      // Fold the pixel into one sixteenth of the circle, so one star stands for all sixteen:
      // first into a wedge of 45 degrees, then across its middle line.
      const hi = max(abs(dx), abs(dy))
      const lo = min(abs(dx), abs(dy))
      const over = lo * 0.9239 - hi * 0.3827
      const fa = over > 0 ? 0.7071 * (hi + lo) : hi
      const fb = over > 0 ? 0.7071 * (hi - lo) : lo
      const across = min(fb, abs(over))
      const between = abs(fb * 0.9808 - fa * 0.1951)
      const fade = clamp(1 - age / 2.5, 0, 1)
      const out = rad / reach
      const head = soft((rad - reach) * (rad - reach) + across * across, 1.9)
      const streak = out < 1 ? soft(across * across, 0.5) * out * out * out * 0.6 : 0
      const inner = soft((rad - reach * 0.55) * (rad - reach * 0.55) + between * between, 1.2) * 0.8
      const light = (head + streak + inner) * fade * (0.35 + 0.65 * fade) * 1.5
      fireR = fireR + light * r
      fireG = fireG + light * g
      fireB = fireB + light * b
    }
  }
  // One mortar: every few seconds it sends a shell up on a trail of sparks, to a place and in a
  // colour of that round's own, and the shell bursts at the top.
  const shell = (every: number, lead: number, seed: number) => {
    const turn = time / every + lead
    const round = floor(turn)
    const t = fract(turn) * every
    const pick = hash(round + 3, seed)
    const cx = wide * (0.18 + 0.8 * pick)
    const cy = 56 + 30 * hash(round + 11, seed + 4)
    const hue = fract(pick * 5.3 + round * 0.381 + seed * 0.37) * 6.2832
    if (t < 0.9) {
      const at = 22 + (cy - 22) * sqrt(t / 0.9)
      const off = x - cx - 0.4 * sin(y * 0.4)
      const below = clamp((at - y) / 9, 0, 1)
      const spark = soft(off * off * 3 + (y - at) * (y - at) * (1 - 0.97 * below), 1.4) * (1 - 0.6 * below)
      fireR = fireR + spark
      fireG = fireG + spark * 0.8
      fireB = fireB + spark * 0.5
    }
    burst(cx, cy, t - 0.9, 13 + 7 * fract(pick * 7.7), 0.62 + 0.38 * sin(hue), 0.62 + 0.38 * sin(hue + 2.1), 0.62 + 0.38 * sin(hue + 4.2))
  }
  shell(3.1, 0, 1)
  shell(3.7, 0.37, 2)
  shell(4.3, 0.71, 3)

  // What the pointers do here: a sparkler that spits where each one is, and a burst where one
  // was last pressed.
  let pressX = 0
  let pressY = 0
  let pressAge = -1
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const fx = finger.at.x / unit
    const fy = finger.at.y / unit
    const d2 = (x - fx) * (x - fx) + (y - fy) * (y - fy)
    const sparkler = here * soft(d2, 3 + 5 * fract(time * 13 + d2))
    fireR = fireR + sparkler
    fireG = fireG + sparkler * 0.85
    fireB = fireB + sparkler * 0.5
    const pressed = finger.down > 0.5 && finger.age < 2.6 ? 1 : 0
    pressX = mix(pressX, fx, pressed)
    pressY = mix(pressY, fy, pressed)
    pressAge = mix(pressAge, finger.age, pressed)
  }
  burst(pressX, pressY, pressAge, 17, 1, 0.82, 0.4)

  // The sign at the left: HAPPY NEW YEAR in three rows of light, gold, rose, and blue, with a
  // brighter pulse that chases along each row.
  const signX = x - wide * 0.247 + 13.5
  const signY = 84.5 - y
  if (signX > -1 && signX < 28 && signY > -1 && signY < 30.5) {
    const line = clamp(floor(signY / 10), 0, 2)
    const first = SIGN.at(line * 5)
    const along = signX / 5.4 - first.y
    const place = floor(along)
    if (place > -0.5 && place < 4.5) {
      const letter = SIGN.at(line * 5 + place).x
      if (letter < 8) {
        const u = (fract(along) - 0.5) * 5.4 / 3.4
        const v = (5 - (signY - line * 10)) / 3.4
        let cut = 9
        for (let i = 0; i < 4; i++) {
          const s = STROKES.at(letter * 4 + i)
          const qx = u - s.x
          const qy = v - s.y
          const lx = s.z - s.x
          const ly = s.w - s.y
          const t = clamp((qx * lx + qy * ly) / (lx * lx + ly * ly), 0, 1)
          cut = min(cut, sqrt((qx - lx * t) * (qx - lx * t) + (qy - ly * t) * (qy - ly * t)))
        }
        const chase = 0.7 + 0.3 * sin(time * 3 - place * 0.9 - line * 1.7)
        const tube = clamp(1.25 - cut / 0.1, 0, 1)
        const haze = soft(cut * cut, 0.4) * 0.45
        const lit = (tube + haze) * chase
        const sr0 = line < 0.5 ? 1 : line < 1.5 ? 1 : 0.35
        const sg0 = line < 0.5 ? 0.8 : line < 1.5 ? 0.4 : 0.85
        const sb0 = line < 0.5 ? 0.35 : line < 1.5 ? 0.7 : 1
        fireR = fireR + lit * mix(sr0, 1, tube * 0.6)
        fireG = fireG + lit * mix(sg0, 1, tube * 0.6)
        fireB = fireB + lit * mix(sb0, 1, tube * 0.6)
      }
    }
  }

  // The skyline: a row of dark towers with a scatter of lit windows.
  const row = (slot: number, low: number, range: number, seed: number, dim: number) => {
    const c = floor(x / slot)
    const pick = hash(c, seed)
    const wideness = 0.6 + 0.36 * fract(pick * 13.7)
    const bu = (fract(x / slot) - (1 - wideness) * fract(pick * 47.3)) / wideness
    const tall = low + range * pick * pick
    if (bu > 0 && bu < 1 && y < tall) {
      const across = bu * wideness * slot
      const wx = floor(across / 1.1)
      const wy = floor(y / 1.6)
      const pane = fract(across / 1.1) > 0.25 && fract(across / 1.1) < 0.78 && fract(y / 1.6) > 0.25 && fract(y / 1.6) < 0.72 ? 1 : 0
      const lit = hash(wx + c * 17, wy + seed + floor(time * 0.03 + pick * 9)) > 0.66 ? pane : 0
      red = 0.02 * dim + lit * 0.95 * dim
      green = 0.02 * dim + lit * 0.74 * dim
      blue = 0.045 * dim + lit * 0.4 * dim
    }
  }
  if (y < 30) {
    row(9, 6, 20, 13, 0.85)
  }

  // The clock tower at the right: stone, a lit face with hands at the real time, a pointed roof
  // with a spire, and windows down its front.
  const tx = x - wide * 0.905
  if (abs(tx) < 9 && y < 74) {
    const roof = y > 50 ? clamp((6.2 * (1 - (y - 50) / 13) - abs(tx)) * 3, 0, 1) : 0
    const body = y <= 50 && abs(tx) < 5.2 ? 1 : 0
    const ledge = y > 49 && y < 50.6 && abs(tx) < 6.2 ? 1 : 0
    const spire = y > 62 && y < 71 && abs(tx) < 0.22 ? 1 : 0
    const stone = 0.75 + 0.25 * hash(floor(x * 1.2), floor(y * 0.9))
    const edge = tx < -4.4 || (y > 50 && roof < 0.99) ? 1.9 : 1
    paint(0.085 * stone * edge, 0.09 * stone * edge, 0.15 * stone * edge, max(max(body, roof), max(ledge, spire)))
    const slit = body > 0.5 && y < 34 && y > 6 && abs(abs(tx) - 2.2) < 0.6 && fract(y / 6) > 0.3 && fract(y / 6) < 0.75 ? 1 : 0
    paint(1, 0.78, 0.42, slit * 0.85)
    const fy = y - 42.5
    const far = sqrt(tx * tx + fy * fy)
    if (far < 4.6) {
      paint(0.98, 0.93, 0.8, clamp((4.2 - far) * 3, 0, 1))
      paint(0.2, 0.16, 0.12, clamp(1 - abs(far - 4.2) / 0.3, 0, 1))
      const hand = (hx: number, hy: number, reach: number, thick: number) => {
        const long = sqrt(hx * hx + hy * hy) + 0.001
        const ex = (reach * hx) / long
        const ey = (reach * hy) / long
        const t = clamp((tx * ex + fy * ey) / (reach * reach), 0, 1)
        return clamp((thick - sqrt((tx - ex * t) * (tx - ex * t) + (fy - ey * t) * (fy - ey * t))) * 4, 0, 1)
      }
      paint(0.1, 0.08, 0.08, max(hand(hands.hourX, hands.hourY, 2.3, 0.3), hand(hands.minuteX, hands.minuteY, 3.5, 0.2)))
    }
    const faceGlow = soft(tx * tx + fy * fy, 70) * 0.16 * (far > 4.4 ? 1 : 0)
    fireR = fireR + faceGlow
    fireG = fireG + faceGlow * 0.9
    fireB = fireB + faceGlow * 0.7
  }

  return vec4(clamp(red + fireR, 0, 1), clamp(green + fireG, 0, 1), clamp(blue + fireB, 0, 1), 1)
})

export default shader({ fps: 30, passes: [night] })

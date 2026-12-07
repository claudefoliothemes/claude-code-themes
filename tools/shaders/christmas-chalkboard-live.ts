// Christmas Chalkboard Live. A black chalkboard in a wooden frame with Christmas chalked over it
// in white, red, green, and gold: a string of colored bulbs looped along the top that glow and
// fade each at its own pace, a brick fireplace with a fire that flickers, two stockings, a
// garland with berries, and two candles on the mantel, a Christmas tree in scalloped tiers with
// ornaments, swags, twinkling lights, a star, and presents under it, and chalk snowflakes coming
// down. The lines are redrawn a few times a second, each time a hair differently, the way
// hand-drawn animation boils. Every pointer carries a chalk circle and brightens the bulbs near
// it, and a press sends a ring of chalk out across the board.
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

  // The nearest mark in each chalk so far, how thickly a place is scribbled in, and the light
  // that bulbs and flames throw on the board.
  let white = 99
  let red = 99
  let green = 99
  let gold = 99
  let redFill = 0
  let greenFill = 0
  let goldFill = 0
  let glowR = 0
  let glowG = 0
  let glowB = 0
  // How far a point is from a straight stroke between two others.
  const line = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
    const qx = px - ax
    const qy = py - ay
    const lx = bx - ax
    const ly = by - ay
    const t = clamp((qx * lx + qy * ly) / (lx * lx + ly * ly), 0, 1)
    return sqrt((qx - lx * t) * (qx - lx * t) + (qy - ly * t) * (qy - ly * t))
  }
  // A star of eight arms about a point folded into one corner: four long, four short.
  const sparkle = (dx: number, dy: number, arm: number) => {
    const a = max(dx, dy)
    const b = min(dx, dy)
    const along = clamp((a + b) * 0.7071, 0, arm * 0.62)
    return min(sqrt(max(a - arm, 0) * max(a - arm, 0) + b * b), sqrt((a - along * 0.7071) * (a - along * 0.7071) + (b - along * 0.7071) * (b - along * 0.7071)))
  }

  // The pointer's chalk circle, the ring a press sends out, and how near a pointer is.
  let near = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    const d = sqrt(dx * dx + dy * dy)
    near = max(near, here * clamp(1 - d / 30, 0, 1))
    white = min(white, here > 0.5 ? abs(d - 4.5) : 99)
    white = min(white, finger.down > 0.5 && finger.age < 1.4 ? abs(d - finger.age * 55) + finger.age * 0.25 : 99)
  }

  // The string of bulbs along the top: a wire looped from peg to peg, and a bulb every so often
  // in red, green, or gold, each glowing and fading at its own pace.
  if (y > 82 && y < 95) {
    const span = fract(x / 22)
    white = min(white, abs(y - 92.5 + 16 * span * (1 - span)) * 0.9)
    const bulb = floor(x / 5.5)
    const bulbX = (bulb + 0.5) * 5.5
    const at = fract(bulbX / 22)
    const bx = x - bulbX
    const by = y - 90.2 + 16 * at * (1 - at)
    const shell = (sqrt(bx * bx / 0.64 + by * by / 1.44) - 1) * 0.8
    const pick = hash(bulb, 7)
    const shine = clamp(0.5 + 0.5 * sin(time * (1 + pick * 1.6) + pick * 40) + near, 0.15, 1.4)
    const hue = bulb - 3 * floor(bulb / 3)
    white = min(white, bx * bx < 0.2 && by > 1.2 && by < 2.2 ? 0 : 99)
    const halo = shine * (shell < 0 ? 0.75 : 0.3 * clamp(1 - shell / 3, 0, 1) * clamp(1 - shell / 3, 0, 1))
    if (hue < 0.5) {
      red = min(red, abs(shell))
      glowR = glowR + halo
      glowG = glowG + halo * 0.2
      glowB = glowB + halo * 0.18
    }
    if (hue > 0.5 && hue < 1.5) {
      green = min(green, abs(shell))
      glowR = glowR + halo * 0.25
      glowG = glowG + halo * 0.85
      glowB = glowB + halo * 0.3
    }
    if (hue > 1.5) {
      gold = min(gold, abs(shell))
      glowR = glowR + halo
      glowG = glowG + halo * 0.8
      glowB = glowB + halo * 0.25
    }
  }

  // The fireplace, in the left margin: a brick surround with an arched opening, a fire and two
  // logs in it, a mantel shelf with a garland, berries, and two candles, and two stockings.
  const hearthX = wide * 0.245
  const dx = x - hearthX
  const ax = abs(dx)
  if (ax < 17 && y > 9 && y < 54) {
    const surround = max(ax - 13, abs(y - 26) - 15)
    const opening = y < 24 ? ax - 7.5 : (sqrt(ax * ax / 56.25 + (y - 24) * (y - 24) / 30.25) - 1) * 5.5
    white = min(white, min(abs(surround), y > 11 ? abs(opening) : 99))
    white = min(white, abs(max(ax - 15, abs(y - 42.3) - 1.3)))
    // Bricks, in red.
    const course = floor((y - 11) / 3)
    const joints = min(abs(fract((y - 11) / 3 + 0.5) - 0.5) * 3, abs(fract(dx / 6 + course * 0.5 + 0.5) - 0.5) * 6)
    const behindSock = y > 30.5 && abs(ax - 7.4) < 4.2 ? 1 : 0
    red = min(red, surround < -0.6 && opening > 0.9 && behindSock < 0.5 ? joints * 1.5 : 99)
    if (opening < 0) {
      // The fire: an outer flame in gold and an inner one in red, both licking, over two logs.
      const lick = 0.75 + 0.25 * sin(dx * 2.2 + time * 5)
      const outer = 13.2 + 9.5 * clamp(1 - dx * dx / 30, 0, 1) * lick + 1.1 * sin(time * 7 + dx * 3)
      const inner = 13.2 + 5.2 * clamp(1 - dx * dx / 10, 0, 1) * (0.7 + 0.3 * sin(dx * 3 - time * 6))
      gold = min(gold, ax < 5.6 && y > 13 ? abs(y - outer) * 0.6 : 99)
      goldFill = max(goldFill, ax < 5.5 && y > 13.3 && y < outer - 0.3 ? 0.7 : 0)
      red = min(red, ax < 3.2 && y > 13 ? abs(y - inner) * 0.6 : 99)
      redFill = max(redFill, ax < 3.1 && y > 13.3 && y < inner - 0.3 ? 0.8 : 0)
      white = min(white, min(abs(line(x, y, hearthX - 5.6, 12.3, hearthX + 4.6, 13) - 0.95), abs(line(x, y, hearthX - 4.2, 13.1, hearthX + 5.8, 12.2) - 0.95)))
      const warm = clamp(1 - (dx * dx + (y - 16) * (y - 16)) / 150, 0, 1) * (0.2 + 0.06 * sin(time * 9))
      glowR = glowR + warm
      glowG = glowG + warm * 0.55
      glowB = glowB + warm * 0.15
    }
    if (y > 30 && y < 42) {
      // The stockings, hung either side: a leg, a foot, and a white cuff.
      const sx = ax - 6.5
      const leg = max(abs(sx) - 1.6, abs(y - 37.2) - 3.6)
      const foot = (sqrt((sx - 1.3) * (sx - 1.3) / 9 + (y - 33) * (y - 33) / 3.6) - 1) * 1.9
      const sock = min(leg, foot)
      white = min(white, y < 39.2 ? abs(sock) : 99)
      redFill = max(redFill, sock < -0.2 && y < 39.2 ? 0.95 : 0)
      white = min(white, abs(max(abs(sx) - 1.95, abs(y - 40.1) - 0.9)))
    }
    if (y > 43) {
      // The garland along the mantel, with a berry at every dip, and a candle at each end.
      green = min(green, ax < 15 ? abs(y - 44.4 - 1.3 * abs(sin(dx * 0.6))) * 0.8 : 99)
      const dip = abs(fract(dx / 5.236 + 0.5) - 0.5) * 5.236
      red = min(red, ax < 14 ? sqrt(dip * dip + (y - 44.2) * (y - 44.2)) - 0.42 : 99)
      const cx = ax - 11.2
      white = min(white, abs(max(abs(cx) - 0.6, abs(y - 47.4) - 2.4)))
      const flick = 0.25 * sin(time * 8 + dx)
      const wick = (sqrt(cx * cx / 0.3 + (y - 51 - flick) * (y - 51 - flick) / 1.1) - 1) * 0.55
      gold = min(gold, wick)
      const lit = clamp(1 - (cx * cx + (y - 51) * (y - 51)) / 14, 0, 1)
      glowR = glowR + 0.3 * lit * lit
      glowG = glowG + 0.22 * lit * lit
      glowB = glowB + 0.06 * lit * lit
    }
  }

  // The tree, in the right margin: four scalloped tiers in green, a trunk in a pot, swags and
  // twinkling lights, ornaments in red and gold, a star on top, and presents under it.
  const treeX = wide * 0.905
  const tx = x - treeX
  const atx = abs(tx)
  if (atx < 15.5 && y > 9 && y < 78) {
    const tier = (foot: number, tip: number, reach: number) => max(atx - (reach * (tip - y)) / (tip - foot), foot + 0.9 * abs(sin(tx * 1.25)) - y) * 0.62
    const fir = min(min(tier(20, 39, 13), tier(31, 50, 10.5)), min(tier(42, 60, 8), tier(52, 68.5, 5.6)))
    green = min(green, abs(fir))
    greenFill = max(greenFill, fir < -0.3 ? 0.32 : 0)
    white = min(white, y > 15 && y < 20 ? abs(atx - 1.3) : 99)
    white = min(white, abs(max(atx - 2.4 - (y - 11) * 0.2, abs(y - 13) - 2)))
    if (fir < -0.35) {
      // Swags of beads, lights that twinkle, and the ornaments.
      const swag = min(min(abs(y - 26.5 - 0.28 * tx), abs(y - 37 + 0.28 * tx)), min(abs(y - 47.5 - 0.28 * tx), abs(y - 56.5 + 0.28 * tx)))
      white = min(white, fract(tx / 1.5) < 0.5 ? swag * 1.1 : 99)
      const lc = floor(x / 3.4)
      const lr = floor(y / 3.4)
      const lp = hash(lc + 11, lr + 3)
      const twinkle = 0.5 + 0.5 * sin(time * (1.5 + lp * 2) + lp * 50)
      const ldx = abs(x - (lc + 0.3 + 0.4 * fract(lp * 13.7)) * 3.4)
      const ldy = abs(y - (lr + 0.3 + 0.4 * fract(lp * 47.3)) * 3.4)
      white = min(white, lp > 0.6 ? sparkle(ldx, ldy, 0.25 + 0.55 * twinkle) : 99)
      const ball = (ox: number, oy: number) => sqrt((tx - ox) * (tx - ox) + (y - oy) * (y - oy)) - 1.15
      const reds = min(min(ball(-6.5, 24), ball(7.5, 23.6)), min(ball(4.2, 35), ball(-1.6, 45.5)))
      const golds = min(min(ball(1.2, 26.4), ball(-4.6, 34.2)), min(ball(2.8, 53.6), ball(-0.8, 62)))
      red = min(red, abs(reds))
      redFill = max(redFill, reds < 0 ? 0.9 : 0)
      gold = min(gold, abs(golds))
      goldFill = max(goldFill, golds < 0 ? 0.9 : 0)
    }
    // The star on top.
    const pulse = 0.5 + 0.5 * sin(time * 2.4)
    gold = min(gold, sparkle(atx, abs(y - 71.5), 3 + 0.6 * pulse))
    const beam = clamp(1 - (tx * tx + (y - 71.5) * (y - 71.5)) / 40, 0, 1) * (0.25 + 0.2 * pulse)
    glowR = glowR + beam
    glowG = glowG + beam * 0.8
    glowB = glowB + beam * 0.25
    if (y < 21) {
      // Two presents: a red one tied in gold at the left, a green one tied in red at the right.
      const lx = tx + 9.6
      const first = max(abs(lx) - 3.4, abs(y - 14.4) - 3.4)
      red = min(red, abs(first))
      redFill = max(redFill, first < -0.2 && abs(lx) > 0.5 ? 0.45 : 0)
      gold = min(gold, min(abs(lx) < 0.2 && abs(y - 14.4) < 3.4 ? 0 : 99, abs(sqrt((abs(lx) - 1.1) * (abs(lx) - 1.1) + (y - 18.8) * (y - 18.8)) - 0.95)))
      const rx = tx - 8.2
      const second = max(abs(rx) - 3.7, abs(y - 13.4) - 2.4)
      green = min(green, abs(second))
      greenFill = max(greenFill, second < -0.2 && abs(rx) > 0.5 && abs(y - 13.4) > 0.5 ? 0.45 : 0)
      red = min(red, min(second < 0 ? min(abs(rx), abs(y - 13.4)) : 99, abs(sqrt((abs(rx) - 1.1) * (abs(rx) - 1.1) + (y - 16.8) * (y - 16.8)) - 0.95)))
    }
  }
  if ((atx >= 15.5 || y >= 78) && (ax > 17 || y > 54)) {
    // Snowflakes coming down everywhere else, each an eight-armed chalk star.
    const fx = x + 1.3 * sin(time * 0.6 + y * 0.05)
    const fy = y + time * 2.2
    const fc = floor(fx / 15)
    const fr = floor(fy / 15)
    const fp = hash(fc + 9, fr + 5)
    const fdx = abs(fx - (fc + 0.25 + 0.5 * fract(fp * 13.7)) * 15)
    const fdy = abs(fy - (fr + 0.25 + 0.5 * fract(fp * 47.3)) * 15)
    white = min(white, fp > 0.42 && y > 13 && y < 84 ? sparkle(fdx, fdy, 0.7 + 1.1 * fract(fp * 7.3)) * 1.15 : 99)
  }

  // The floor: one line right along the foot of the wall.
  white = min(white, abs(y - 10.8) * 1.1)

  // The board itself: black slate, cloudy where it has been wiped, flecked with dust.
  const tooth = hash(floor(p.point.x / 1.5), floor(p.point.y / 1.5))
  const wipe = 0.5 + 0.5 * sin(rawX * 0.05 + 2.2 * sin(rawY * 0.04 + 1) + 1.5 * sin(rawX * 0.017))
  const streak = clamp(sin(rawY * 0.33 + 3 * sin(rawX * 0.021)) - 0.55, 0, 1)
  const slate = 1 + 0.55 * wipe * wipe + 0.5 * streak + 0.3 * (tooth - 0.5)
  let r = 0.062 * slate
  let g = 0.066 * slate
  let b = 0.072 * slate
  const paint = (pr: number, pg: number, pb: number, cover: number) => {
    r = mix(r, pr, cover)
    g = mix(g, pg, cover)
    b = mix(b, pb, cover)
  }
  // Chalk: a broken stroke with a little dust beside it, and scribbled fills.
  const bite = 0.4 + 0.6 * tooth
  const hatch = clamp(1 - abs(fract((x - y * 0.6) / 0.9) - 0.5) * 3.6, 0, 1)
  const chalk = (d: number, cr: number, cg: number, cb: number, fill: number) => {
    const mark = max(clamp(1.3 - d / 0.3, 0, 1) * bite, fill * (0.3 + 0.7 * hatch) * bite * 0.8)
    paint(cr, cg, cb, clamp(mark + 0.1 * clamp(1 - d / 1.5, 0, 1), 0, 1))
  }
  chalk(green, 0.5, 0.86, 0.52, greenFill)
  chalk(red, 0.96, 0.34, 0.32, redFill)
  chalk(gold, 0.98, 0.85, 0.42, goldFill)
  chalk(white, 0.93, 0.94, 0.9, 0)
  r = r + glowR * 0.5
  g = g + glowG * 0.5
  b = b + glowB * 0.5

  // The frame and the tray: wood all round, a ledge at the foot with three sticks of chalk and
  // an eraser on it.
  const grainLine = 0.86 + 0.14 * sin(rawY * 1.9 + 3 * sin(rawX * 0.07))
  const inFrame = rawX < 2.2 || rawX > wide - 2.2 || rawY > 97.8 || rawY < 6.5 ? 1 : 0
  paint(0.36 * grainLine, 0.23 * grainLine, 0.13 * grainLine, inFrame)
  paint(0.5, 0.33, 0.19, rawY > 5.8 && rawY < 6.5 ? 1 : 0)
  if (rawY < 6) {
    const stick = (at: number, long: number, sr: number, sg: number, sb: number) => {
      const sdx = abs(rawX - wide * at) - long
      const sdy = abs(rawY - 3.4) - 0.5
      const sd = sqrt(max(sdx, 0) * max(sdx, 0) + max(sdy, 0) * max(sdy, 0)) - 0.35
      paint(sr, sg, sb, clamp(0.5 - sd * unit, 0, 1))
    }
    stick(0.2, 3.2, 0.95, 0.95, 0.92)
    stick(0.262, 2.2, 0.96, 0.34, 0.32)
    stick(0.86, 2.6, 0.5, 0.86, 0.52)
    const ex = abs(rawX - wide * 0.94) - 4.2
    paint(0.3, 0.3, 0.33, ex < 0 && rawY > 2.6 && rawY < 4.3 ? 1 : 0)
    paint(0.55, 0.37, 0.2, ex < 0 && rawY >= 4.3 && rawY < 5.4 ? 1 : 0)
  }
  return vec4(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1), 1)
})

export default shader({ fps: 30, passes: [board] })

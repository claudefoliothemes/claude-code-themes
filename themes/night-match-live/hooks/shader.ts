// Night Match Live. A soccer match under floodlights, seen from the stand: a striped pitch in true
// perspective with a goal on each side of the chat, a packed bowl of fans behind it, four banks of
// lamps on the roof, and their beams in the haze. Two teams pass the ball around, and every so often
// someone shoots and scores; then the crowd jumps up in light and confetti falls. Camera flashes go
// off in the stands and a wave runs round them. A pointer lights the phones of the fans near it, and
// a press sets off confetti there. No club, league, or sponsor: the colors and boards are our own.
// Two buffers and a picture. "bowl" is everything that holds still, drawn once a size, with the beams
// in its alpha, and "squad" is where the players and the ball are, nine numbers a frame. The picture
// reads both and adds what moves.
import { abs, buffer, clamp, exp, floor, fract, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The camera, in meters: how high it sits over the grass, and how far the middle of the pitch is.
// Heights on screen are shares of the window's height, measured up from the bottom.
const HORIZON = 0.633
const RISE = 31.2
const LENS = 0.952
const FAR_OFF = 100

// The stand behind the pitch: its foot and its roof, higher toward the sides where it comes nearer.
const footAt = (off: number) => 0.436 - max(off - 0.42, 0) * 0.62
const roofAt = (off: number) => 0.7 + max(off - 0.3, 0) * 0.3

const bowl: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const mid = wide / 2
  const x = p.uv.x * wide
  const y = p.uv.y
  const dx = x - mid
  const off = abs(dx)
  const soft = 1.3 / size.y

  let r = 0
  let g = 0
  let b = 0
  const over = (a: number, cr: number, cg: number, cb: number) => {
    r = mix(r, cr, a)
    g = mix(g, cg, a)
    b = mix(b, cb, a)
  }

  // A clear night, paler where the lamps light the haze over the roof.
  const up = clamp((y - 0.6) / 0.4, 0, 1)
  r = mix(0.075, 0.012, up)
  g = mix(0.12, 0.024, up)
  b = mix(0.25, 0.07, up)
  const sc = floor(x / 0.022)
  const sr = floor(y / 0.022)
  const sp = hash(sc + 9, sr + 3)
  const sx = x / 0.022 - sc - 0.2 - 0.6 * fract(sp * 13.7)
  const sy = y / 0.022 - sr - 0.2 - 0.6 * fract(sp * 47.3)
  const star = sp > 0.8 ? clamp(1 - (sx * sx + sy * sy) * 160, 0, 1) * up : 0
  r = r + star * 0.7
  g = g + star * 0.75
  b = b + star * 0.85

  // The stand: rows of fans in two colors and plain coats, stairs between the blocks, a lit rail
  // halfway up, and a roof with a strip of light under it.
  const foot = footAt(off)
  const roof = roofAt(off)
  const v = (y - foot) / (roof - foot)
  if (v > 0 && v < 1.02) {
    r = 0.03
    g = 0.04
    b = 0.075
    const cellW = 0.0098
    const cellH = 0.0112
    const row = floor(y / cellH)
    const col = floor(x / cellW + 0.5 * fract(row * 0.5) * 2)
    const who = hash(col + 40, row + 11)
    const fx = x / cellW + 0.5 * fract(row * 0.5) * 2 - col - 0.5
    const fy = y / cellH - row - 0.5
    const block = fract(dx / 0.145 + 0.5)
    const isStair = abs(block - 0.5) > 0.462
    const isRail = v > 0.47 && v < 0.55
    const head = clamp((0.2 - (fx * fx + (fy - 0.2) * (fy - 0.2) * 1.3)) * 8, 0, 1)
    const coat = clamp((0.42 - fx * fx * 2.2) * 6, 0, 1) * (fy < 0.06 ? 1 : 0)
    const lit = (0.42 + 0.4 * fract(who * 31.7)) * (1.1 - 0.75 * v)
    const side = dx < 0 ? 1 : 0
    const isFan = who < 0.62
    const isPale = who > 0.86
    if (!isStair && !isRail && v < 0.93) {
      over(coat, lit * (isFan ? (side > 0.5 ? 0.86 : 0.2) : isPale ? 0.8 : 0.26), lit * (isFan ? (side > 0.5 ? 0.2 : 0.46) : isPale ? 0.82 : 0.3), lit * (isFan ? (side > 0.5 ? 0.22 : 0.95) : isPale ? 0.86 : 0.42))
      over(head, lit * 0.95, lit * (0.6 + 0.16 * fract(who * 7.1)), lit * (0.42 + 0.2 * fract(who * 3.3)))
    }
    // The rail carries a ribbon of light, in plain bars of color.
    const bar = floor(dx / 0.07 + 40)
    const isBar = v > 0.485 && v < 0.535
    const tint = fract(bar * 0.381)
    over(isRail ? 1 : 0, isBar ? 0.1 + 0.5 * tint : 0.05, isBar ? 0.5 + 0.25 * tint : 0.06, isBar ? 0.85 : 0.1)
    over(smoothstep(0.93, 0.945, v), 0.035, 0.045, 0.08)
    over(v > 0.93 && v < 0.946 ? 1 : 0, 0.85, 0.93, 1)
  }

  // The pitch, worked out as a flat field in front of the camera: mown stripes, chalk lines, and
  // brighter in the middle where the beams meet.
  const drop = HORIZON - y
  const away = RISE / max(drop, 0.02)
  const fieldX = (dx * away) / LENS
  const fieldZ = away - FAR_OFF
  const ax = abs(fieldX)
  const az = abs(fieldZ)
  if (y < foot && drop > 0) {
    const pool = clamp(1.12 - (fieldX * fieldX) / 7600 - (fieldZ * fieldZ) / 6400, 0.35, 1.1)
    const isMown = fract((fieldX + 52.5) / 15) < 0.5
    const blade = 0.94 + 0.12 * hash(floor(fieldX * 5), floor(fieldZ * 5))
    const isIn = ax < 57 && az < 39
    r = (isIn ? (isMown ? 0.13 : 0.1) : 0.075) * pool * blade
    g = (isIn ? (isMown ? 0.52 : 0.43) : 0.2) * pool * blade
    b = (isIn ? (isMown ? 0.24 : 0.2) : 0.16) * pool * blade
    const edge = away * soft * 1.4
    const line = (d: number) => 1 - smoothstep(0.17, 0.17 + edge, abs(d))
    const isPitch = ax < 52.7 && az < 34.2
    const ringAt = sqrt(fieldX * fieldX + fieldZ * fieldZ)
    const arcAt = sqrt((ax - 41.5) * (ax - 41.5) + fieldZ * fieldZ)
    let chalk = max(line(ax - 52.5), line(az - 34))
    chalk = max(chalk, max(line(fieldX), line(ringAt - 9.15)))
    chalk = max(chalk, max(ax > 36 ? line(az - 20.2) : 0, az < 20.3 ? line(ax - 36) : 0))
    chalk = max(chalk, max(ax > 47 ? line(az - 9.2) : 0, az < 9.3 ? line(ax - 47) : 0))
    chalk = max(chalk, max(ax < 36 ? line(arcAt - 9.15) : 0, 1 - smoothstep(0.35, 0.35 + edge, min(ringAt, arcAt))))
    over(isPitch ? chalk * 0.9 : 0, 0.9 * pool, 0.97 * pool, 0.92 * pool)
  }

  // Boards along the far side, in glowing blocks.
  const slab = floor((dx + 2) / 0.12)
  const slabHue = fract(slab * 0.618)
  if (y > 0.408 && y < 0.434 && off < 0.425) {
    const into = fract((dx + 2) / 0.12)
    const glow = 0.55 + 0.35 * sin(into * 3.14)
    over(1, glow * (slabHue < 0.34 ? 0.12 : slabHue < 0.67 ? 0.95 : 0.92), glow * (slabHue < 0.34 ? 0.75 : slabHue < 0.67 ? 0.3 : 0.88), glow * (slabHue < 0.34 ? 0.9 : slabHue < 0.67 ? 0.42 : 0.95))
  }

  // A goal at each end, larger than life so that it reads: a net of white cord behind white posts.
  const side = dx < 0 ? -1 : 1
  const postAt = (z: number, out: number) => (LENS * (52.5 + out)) / (FAR_OFF + z)
  const grassAt = (z: number) => HORIZON - RISE / (FAR_OFF + z)
  const nearX = postAt(-12, 0)
  const farX = postAt(12, 0)
  const nearY = grassAt(-12)
  const farY = grassAt(12)
  const tallN = (LENS * 9) / (FAR_OFF - 12)
  const tallF = (LENS * 9) / (FAR_OFF + 12)
  // How far along the mouth of the goal a point is, from the near post to the far one.
  const along = clamp((nearX - off) / (nearX - farX), 0, 1)
  const mouthY = mix(nearY, farY, along)
  const mouthTall = mix(tallN, tallF, along)
  const h = (y - mouthY) / mouthTall
  const isSide = side !== 0
  const post = 0.0036
  const depth = 0.052
  // The side net, from the near post back and out, and the roof of the net behind the mouth.
  const back = (off - nearX) / depth
  const netTop = 1 - 0.55 * clamp(back, 0, 1)
  const inSide = isSide && back > 0 && back < 1 && y > nearY - back * 0.004 && (y - nearY) / tallN < netTop
  const inMouth = off < nearX && off > farX && h > 0 && h < 1
  const cordA = abs(fract((off + y * 0.55) / 0.0105) - 0.5)
  const cordB = abs(fract((off - y * 0.9) / 0.0105) - 0.5)
  const cord = max(smoothstep(0.4, 0.48, cordA), smoothstep(0.4, 0.48, cordB))
  over(inSide || inMouth ? 0.16 + cord * 0.42 : 0, 0.86, 0.9, 0.95)
  const isPost = (abs(off - nearX) < post && y > nearY && y < nearY + tallN) || (abs(off - farX) < post * 0.8 && y > farY && y < farY + tallF) || (off < nearX + post && off > farX - post && abs(h - 1) * mouthTall < post)
  over(isPost ? 1 : 0, 1, 1, 1)

  // Four banks of lamps on the roof, and what they throw into the haze.
  let beam = 0
  for (const k of range(2)) {
    const lampX = k < 0.5 ? 0.27 : 0.655
    const lampY = roofAt(lampX) + 0.052
    const lx = off - lampX
    const ly = y - lampY
    const poleTop = lampY - 0.018
    over(abs(abs(lx) - 0.028) < 0.0022 && y < poleTop && y > roofAt(off) ? 1 : 0, 0.1, 0.12, 0.18)
    const inPanel = abs(lx) < 0.054 && abs(ly) < 0.021
    over(inPanel ? 1 : 0, 0.09, 0.1, 0.15)
    const lu = fract((lx + 0.054) / 0.018) - 0.5
    const lv = fract((ly + 0.021) / 0.014) - 0.5
    const bulb = inPanel ? clamp((0.2 - (lu * lu + lv * lv * 0.7)) * 9, 0, 1) : 0
    over(bulb, 1, 1, 0.97)
    const halo = 0.016 / (0.012 + (lx * lx * 0.55 + ly * ly) * 11)
    beam = beam + halo * 0.26
    // The beam leans in toward the middle of the pitch.
    const aimX = lampX * 0.45 - lampX
    const aimY = 0.24 - lampY
    const reach = sqrt(aimX * aimX + aimY * aimY)
    const t = (lx * aimX + ly * aimY) / (reach * reach)
    const across = abs(lx * aimY - ly * aimX) / reach
    beam = beam + (t > 0 ? smoothstep(0.04 + t * 0.13, 0, across) * exp(-t * 1.25) * 0.72 : 0)
  }

  // The backs of the fans in front of us, along the bottom.
  const seat = floor(x / 0.078)
  const own = hash(seat + 5, 77)
  const hx = (fract(x / 0.078) - 0.5) * 0.078 + (own - 0.5) * 0.014
  const hy = y - 0.05 - own * 0.024
  const isHead = hx * hx + hy * hy < 0.00046 || (y < 0.034 + own * 0.024 - hx * hx * 14 && abs(hx) < 0.038)
  const isArm = fract(own * 9.7) > 0.72 && abs(abs(hx) - 0.03 - (y - 0.03) * 0.16) < 0.0058 && y < 0.12 + own * 0.02
  over(isHead || isArm ? 1 : 0, 0.022, 0.03, 0.06)
  const rimLit = isHead && hy > 0 && hx * hx + hy * hy > 0.00034 ? 1 : 0
  over(rimLit * 0.6, 0.3, 0.42, 0.6)

  return vec4(r, g, b, clamp(beam, 0, 1))
})

// Where each player keeps to, across and up the pitch, and a rhythm of its own. The first four wear
// red, the rest blue.
const SQUAD = table([
  [-34, -9, 0.4], [-14, 13, 2.1], [14, -13, 3.7], [37, 8, 5.2],
  [-39, 12, 1.3], [-20, -17, 2.9], [21, 16, 4.4], [32, -14, 0.9],
])
const PASS = 2.1
const PASSES = 9
const ROUND = 25

// Where everyone is this frame, worked out once: places 0 to 7 are the players, 8 is the ball. Each is
// its spot on the grass, as shares of the window's height from the middle, how tall it stands there,
// and its stride (for the ball, how high it is off the grass).
const squad: Buffer = buffer({ size: [9, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const k = p.cell.x
  const round = floor(time / ROUND)
  const clock = time - round * ROUND
  const end = fract(round * 0.5) < 0.25 ? 1 : -1
  const shotAt = PASS * PASSES
  const placeOf = (who: number) => {
    const s = SQUAD.at(who)
    // Everyone drifts toward the goal under attack as the shot comes.
    const push = end * 9 * smoothstep(shotAt * 0.5, shotAt, clock) * (abs(s.x) < 30 ? 1 : 0.3)
    return vec2(s.x + push + 5 * sin(time * 0.36 + s.z), s.y + 4 * sin(time * 0.27 + s.z * 2))
  }
  if (k < 8) {
    const at = placeOf(k)
    const d = FAR_OFF + at.y
    return vec4((LENS * at.x) / d, HORIZON - RISE / d, (LENS * 6.4) / d, sin(time * 6.5 + k * 2.3))
  }
  // The ball: from foot to foot, then into the net.
  const leg = min(floor(clock / PASS), PASSES)
  const t = clock - leg * PASS
  const from = placeOf(floor(fract((leg + round * 2) * 0.375 + 0.05) * 8))
  const to = placeOf(floor(fract((leg + 1 + round * 2) * 0.375 + 0.05) * 8))
  const isShot = leg > PASSES - 0.5
  const f = isShot ? clamp(t / 0.7, 0, 1) : smoothstep(0, 1.25, t)
  const bx = mix(from.x + 1.6, isShot ? end * 56 : to.x + 1.6, f)
  const bd = FAR_OFF + mix(from.y - 1, isShot ? 3 : to.y - 1, f)
  const lift = isShot ? 4.5 * f : 5.5 * f * (1 - f) * (fract(leg * 0.5) < 0.3 ? 1.7 : 0.35)
  return vec4((LENS * bx) / bd, HORIZON - RISE / bd, 0.05, (LENS * (1 + lift)) / bd)
})

const match = picture(p => {
  const wide = size.x / size.y
  const mid = wide / 2
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const dx = x - mid
  const off = abs(dx)
  const still = bowl.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  let r = still.x
  let g = still.y
  let b = still.z
  const over = (a: number, cr: number, cg: number, cb: number) => {
    r = mix(r, cr, a)
    g = mix(g, cg, a)
    b = mix(b, cb, a)
  }

  // Where the match is: passes, then a shot, then the cheer.
  const round = floor(time / ROUND)
  const clock = time - round * ROUND
  const end = fract(round * 0.5) < 0.25 ? 1 : -1
  const shotAt = PASS * PASSES
  const cheer = clock > shotAt + 0.7 ? clamp((clock - shotAt - 0.7) * 5, 0, 1) * clamp((ROUND - clock) / 1.5, 0, 1) : 0

  const lawn = clamp(1.25 - 0.4 * abs(dx), 0, 1)
  if (y < 0.47 && y > 0.1) {
    // Which player stands here, the nearest one first; then that one is drawn, once.
    let u = 9
    let v = 9
    let gait = 0
    let who = 0
    let depth = 1
    for (const k of range(8)) {
      const at = squad.at(vec2(k, 0))
      const pu = (dx - at.x) / at.z
      const pv = (y - at.y) / at.z
      const isHere = abs(pu) < 0.4 && pv > -0.12 && pv < 1.03 && at.y < depth
      u = isHere ? pu : u
      v = isHere ? pv : v
      gait = isHere ? at.w : gait
      who = isHere ? k : who
      depth = isHere ? at.y : depth
    }
    if (u < 1) {
      const isRed = who < 4
      const isUp = cheer > 0.1 && (isRed ? end > 0 : end < 0)
      const sh = u * u * 7 + v * v * 90
      const legGap = 0.15 * gait * (1 - v / 0.46)
      const isLeg = v > 0 && v < 0.46 && min(abs(u - 0.05 - legGap), abs(u + 0.05 + legGap)) < 0.055
      const isSock = v < 0.22
      const isShorts = v > 0.38 && v < 0.55 && abs(u) < 0.125
      const armX = 0.17 + 0.05 * gait * (u > 0 ? 1 : -1)
      const isArm = isUp ? abs(abs(u) - 0.15 - (v - 0.76) * 0.35) < 0.045 && v > 0.7 && v < 1.02 : abs(abs(u) - armX) < 0.045 && v > 0.52 && v < 0.78
      const isShirt = isArm || (v > 0.5 && v < 0.8 && abs(u) < 0.13 + (v - 0.5) * 0.1)
      const hv = v - 0.905
      const isHead = u * u + hv * hv * 0.8 < 0.0072
      const skin = fract(who * 0.37)
      over(sh < 1 ? 0.45 * (1 - sh) : 0, 0.01, 0.06, 0.03)
      const isAny = isLeg || isShorts || isShirt || isHead
      // Red or blue for the shirt and socks, white or navy for the shorts, then skin and hair.
      const isKit = isShirt || (isLeg && isSock && !isShorts)
      const isHair = isHead && hv > 0.02
      const cr = isHair ? 0.14 + 0.3 * fract(skin * 5) : isHead ? 0.92 - 0.45 * skin : isKit ? (isRed ? 0.92 : 0.18) : isShorts ? (isRed ? 0.95 : 0.08) : 0.66
      const cg = isHair ? 0.09 + 0.12 * fract(skin * 5) : isHead ? 0.68 - 0.36 * skin : isKit ? (isRed ? 0.17 : 0.44) : isShorts ? (isRed ? 0.95 : 0.12) : 0.45
      const cb = isHair ? 0.06 : isHead ? 0.5 - 0.28 * skin : isKit ? (isRed ? 0.22 : 1) : isShorts ? (isRed ? 0.95 : 0.3) : 0.34
      over(isAny ? 1 : 0, cr, cg, cb)
    }

    const at = squad.at(vec2(8, 0))
    const ux = dx - at.x
    const uy = y - at.y - at.w
    const shade = ux * ux + (y - at.y) * (y - at.y) * 9
    over(shade < 0.00012 ? 0.5 : 0, 0.01, 0.05, 0.03)
    const ball = ux * ux + uy * uy
    over(clamp((0.00009 - ball) * 40000, 0, 1), 1, 1, 1)
    over(ball < 0.00002 ? 0.55 : 0, 0.1, 0.12, 0.2)
  }

  // The stands: flashes from cameras, a wave of light running round, everyone up for a goal, and
  // the phones of the fans near a pointer.
  const foot = footAt(off)
  const v = (y - foot) / (roofAt(off) - foot)
  let near = 0
  let party = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const fx = x - finger.at.x / size.y
    const fy = y - finger.at.y / size.y
    const gap = fx * fx + fy * fy
    near = max(near, here - gap * 33)
    party = max(party, finger.down * (1 - finger.age * 0.45 - gap * 14))
  }
  const isCrowd = v > 0 && v < 0.93
  if (isCrowd) {
    const wave = dx - (fract(time / 15) * 3.4 - 1.7)
    const lift = 0.9 * exp(-wave * wave * 90) + cheer * (0.5 + 0.35 * sin(time * 9 + x * 40)) + near * 0.5
    r = r * (1 + lift)
    g = g * (1 + lift)
    b = b * (1 + lift)
    const cx = floor(x / 0.021)
    const cy = floor(y / 0.021)
    const seat = hash(cx + 3, cy + 17)
    const tick = time * 2.6 + seat * 40
    const pop = hash(cx + floor(tick) * 1.7, cy + 5)
    const jx = x / 0.021 - cx - 0.5
    const jy = y / 0.021 - cy - 0.5
    const spot = clamp(1 - (jx * jx + jy * jy) * 9, 0, 1)
    const flash = pop > 0.988 - 0.05 * cheer ? spot * (1 - fract(tick)) * 1.6 : 0
    const phone = near * spot * spot * (seat > 0.35 ? 1 : 0) * (0.7 + 0.3 * sin(time * 2 + seat * 30))
    r = r + flash + phone * 0.9
    g = g + flash + phone * 0.95
    b = b + flash + phone
  }

  // The beams hang in slow haze.
  const haze = 0.8 + 0.2 * sin(x * 7 + time * 0.25 + 2 * sin(y * 6 - time * 0.17))
  const light = still.w * haze * (1 + 0.25 * cheer)
  r = r + light * 0.62 * lawn
  g = g + light * 0.76 * lawn
  b = b + light * 0.95 * lawn

  // Confetti over the end that scored, and wherever someone presses.
  const rain = max(cheer * smoothstep(0.1, 0.5, dx * end), party)
  if (rain > 0.02) {
    const fall = y + time * 0.16
    const cw = 0.026
    const qx = floor(x / cw)
    const qy = floor(fall / cw)
    const bit = hash(qx + 21, qy + 2)
    const spin = sin(time * 6 + bit * 50)
    const ex = x / cw - qx - 0.25 - 0.5 * fract(bit * 17) - 0.12 * sin(time * 2 + bit * 20)
    const ey = fall / cw - qy - 0.25 - 0.5 * fract(bit * 71)
    const isBit = bit < rain * 0.75 && abs(ex) < 0.13 * abs(spin) + 0.03 && abs(ey) < 0.17
    const hue = floor(fract(bit * 91) * 4)
    over(isBit ? 0.95 : 0, hue < 1 ? 1 : hue < 2 ? 0.25 : hue < 3 ? 1 : 0.95, hue < 1 ? 0.82 : hue < 2 ? 0.62 : hue < 3 ? 0.3 : 0.97, hue < 1 ? 0.2 : hue < 2 ? 1 : hue < 3 ? 0.36 : 1)
  }

  const cx2 = p.point.x / size.x - 0.5
  const cy2 = y - 0.45
  const frame = 1 - 0.6 * (cx2 * cx2 * 0.7 + cy2 * cy2)
  // Quieter behind the chat, so its words stay easy to read.
  const calm = 1 - (0.3 + 0.24 * smoothstep(0.36, 0.46, y)) * smoothstep(0.3, 0.38, p.point.x / size.x) * (1 - smoothstep(0.78, 0.86, p.point.x / size.x))
  return vec4(min(r, 1) * frame * calm, min(g, 1) * frame * calm, min(b, 1) * frame * calm, 1)
})

export default shader({ fps: 30, passes: [bowl, squad, match] })

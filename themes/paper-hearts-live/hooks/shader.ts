// Paper Hearts Live. A light theme: folded and cut paper hearts on a soft near-white page, like
// a handmade card. Garlands of paper hearts hang on thin threads from the top of the window on
// both sides of the chat, in rose, blush, coral, and a little deep red. Each heart is folded
// down the middle, so one half catches the light and the other lies in its own shade, and each
// turns slowly on its thread and throws a soft shadow on the page. Loose hearts drift down like
// petals and settle into a low pile along the foot of the window, where an open envelope with
// hearts spilling out of it, a sealed letter with a wax-style heart, and three cut-paper flowers
// lie. A paper plane glides across now and then. Moving the pointer past a garland sets it
// swinging, as a breath of air would, and nudges the loose hearts aside. A press pops a small
// burst of paper hearts where it landed, which flutter down and join the pile; now and then one
// pops by itself. Behind the chat the picture fades toward pale, so dark text reads on it.
// Every heart is worked out for each pixel, so the paper's edges are as sharp as the window.
// "card" draws what holds still, once. "memo" remembers how far each garland has swung and
// where the last two bursts were. "cues" works out, once a frame, where every moving heart is.
// "owners" notes, for each small square of the window, the three topmost moving hearts that
// reach into it, so a pixel asks after three hearts and not all sixty.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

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

// Placed from the middle of the chat (0.58 of the width) across, in window heights, y up.
const MIDDLE = 0.58
// What the picture fades toward behind the chat: near-white with a breath of blush.
const PALE_R = 0.993
const PALE_G = 0.975
const PALE_B = 0.973
// The light comes from the upper left, so shade falls down and to the right. A moving heart's
// shadow is its own outline drawn out this much toward the lower right, and it fades out this
// far from its edge, in window heights.
const LONG = 0.3
const SOFT = 0.016
// The garlands: three threads in each strip, tied just above the window, with room for six
// hearts on each, one every GAP along.
const TIED = 1.03
const GAP = 0.118
const SLOTS = 6
// The pile: one heart to a square of this size, in four rows.
const PILE = 0.054
// A burst pops by itself this often, in seconds, this far into each round, if nothing has been
// pressed for a while.
const STORY = 45
const CUE = 21
// The moving hearts, in the order they are drawn: thirty-six places on the garlands, twelve
// that drift down by themselves, then two bursts of eight.
const DRIFT = 12
const POP = 8
const HEARTS = 6 * SLOTS + DRIFT + 2 * POP
// The paper plane: how often it sets out, and how long it takes to cross, in seconds.
const PLANE_EVERY = 38
const PLANE_FLIGHT = 11

// A heart about 1.1 tall and 1.2 wide round the middle of its own square: how far a spot is
// from its edge, below zero inside.
const heartD = (hx: number, hy: number) => {
  const ax = abs(hx)
  const y = hy + 0.55
  const lobe = sqrt((ax - 0.25) * (ax - 0.25) + (y - 0.75) * (y - 0.75)) - 0.35355
  const m = 0.5 * max(ax + y, 0)
  const body = sqrt(min(ax * ax + (y - 1) * (y - 1), (ax - m) * (ax - m) + (y - m) * (y - m))) * (ax > y ? 1 : -1)
  return y + ax > 1 ? lobe : body
}

// The papers: rose, blush, coral, deep red, pale pink, dusty rose, a deeper blush, light coral.
const inkR = (c: number) => (c < 0.5 ? 0.925 : c < 1.5 ? 0.985 : c < 2.5 ? 0.975 : c < 3.5 ? 0.79 : c < 4.5 ? 0.99 : c < 5.5 ? 0.88 : c < 6.5 ? 0.975 : 0.985)
const inkG = (c: number) => (c < 0.5 ? 0.455 : c < 1.5 ? 0.79 : c < 2.5 ? 0.56 : c < 3.5 ? 0.165 : c < 4.5 ? 0.88 : c < 5.5 ? 0.56 : c < 6.5 ? 0.72 : 0.69)
const inkB = (c: number) => (c < 0.5 ? 0.545 : c < 1.5 ? 0.805 : c < 2.5 ? 0.48 : c < 3.5 ? 0.225 : c < 4.5 ? 0.88 : c < 5.5 ? 0.62 : c < 6.5 ? 0.745 : 0.61)

// The threads, 0 to 2 left of the chat and 3 to 5 right of it: how far apart they hang, where
// the middle one of each three is tied (from the middle of the chat; the right three keep clear
// of the window's edge), where each is tied, how many hearts it has, and how far down the first
// one is.
const spread = (wide: number) => clamp(0.055 * wide, 0.078, 0.1)
const tiedLeft = (wide: number) => (0.2475 - MIDDLE) * wide
const tiedRight = (wide: number) => min(0.915 * wide, wide - spread(wide) - 0.06) - MIDDLE * wide
const threadX = (k: number, wide: number) => (k < 2.5 ? tiedLeft(wide) + (k - 1) * spread(wide) : tiedRight(wide) + (k - 4) * spread(wide))
const threadHearts = (k: number) => (k < 0.5 ? 6 : k < 1.5 ? 5 : k < 2.5 ? 4 : k < 3.5 ? 5 : k < 4.5 ? 4 : 6)
const threadFirst = (k: number) => (k < 0.5 ? 0.125 : k < 1.5 ? 0.16 : k < 2.5 ? 0.11 : k < 3.5 ? 0.15 : k < 4.5 ? 0.12 : 0.17)

// What is remembered. The first six texels: how far each garland has swung out of plumb (x)
// and how fast it is swinging (y). The last two: the two newest bursts; when (x), where across
// in window heights from the middle of the chat (y), how high (z), and a number of its own (w).
const memo: Buffer = buffer({ size: [8, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const wide = size.x / size.y
  const k = p.cell.x
  const was = memo.at(vec2(k, 0))
  const b0 = memo.at(vec2(6, 0))
  const b1 = memo.at(vec2(7, 0))
  const isNew = first || b0.w < 0.5
  // A garland is a pendulum that comes to rest by itself. A pointer moving past it pushes it
  // the way the pointer goes; a burst beside it blows it away from the burst.
  const tiedX = threadX(k, wide)
  const foot = TIED - threadFirst(k) - (threadHearts(k) - 0.5) * GAP
  let push = 0
  let pressed = 0
  let atX = 0.5
  let atY = 0.5
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.15, 0, 1) * (finger.gone > 0 ? 0 : 1)
    const off = (finger.at.x / size.x - MIDDLE) * wide - tiedX
    const speed = finger.age > 0 ? (finger.at.x - finger.was.x) / size.y / max(dt, 0.004) : 0
    push = push + here * (finger.at.y / size.y > foot - 0.04 ? 1 : 0) * exp(-(off * off) / 0.004) * clamp(speed, -2.5, 2.5)
    const isPress = finger.down > 0.5 && finger.age < 0.1
    pressed = max(pressed, isPress ? 1 : 0)
    atX = isPress ? finger.at.x / size.x : atX
    atY = isPress ? finger.at.y / size.y : atY
  }
  // A burst: one where a press landed, or one by itself, in one strip and then the other.
  const isPress = pressed > 0.5 && time - b0.x > 0.3
  const beat = mod(time, STORY)
  const isStory = beat >= CUE && beat - dt < CUE && time - b0.x > 20
  const turnOf = mod(floor(time / STORY), 2)
  const isPop = isPress || isStory
  const popX = ((isPress ? atX : turnOf < 0.5 ? 0.287 : 0.9) - MIDDLE) * wide
  const popY = isPress ? atY : turnOf < 0.5 ? 0.41 : 0.44
  const own = 1 + floor(hash(time * 3.1, popY * 91.7) * 97)
  const away = popX - tiedX
  push = push + (isPop && popY > foot - 0.04 ? exp(-(away * away) / 0.02) * (away > 0 ? -4 : 4) : 0)
  const h = min(dt, 0.05)
  const speedNow = was.y + (-9 * was.x - 1.3 * was.y + 2.2 * push) * h
  const swung = clamp(was.x + speedNow * h, -0.3, 0.3)
  const isThread = k < 5.5
  const isFirst = k < 6.5
  return vec4(
    isThread ? (isNew ? 0 : swung) : isNew ? -999 : isPop ? (isFirst ? time : b0.x) : was.x,
    isThread ? (isNew ? 0 : speedNow) : isPop ? (isFirst ? popX : b0.y) : was.y,
    isThread ? 0 : isPop ? (isFirst ? popY : b0.z) : was.z,
    isThread ? 1 : isNew ? 1 : isPop ? (isFirst ? own : b0.w) : was.w,
  )
})

// Everything that holds still, drawn once: the page, the pile along its foot, the envelope, the
// sealed letter, and the flowers. x, y, z: its color. w: the tooth of the paper at this spot.
const card = buffer({ once: true, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const x = (u - MIDDLE) * wide
  const y = v
  // About a pixel: how soft a cut edge is.
  const e = (0.9 * p.px) / size.y

  // The page: warm white card with a breath of blush, clouded a little, with the tooth of paper.
  const tooth = noise(x * 380, y * 380)
  const cloud = noise(x * 5 + 3.1, y * 5 + 7.7)
  let r = 0.986 + 0.008 * (cloud - 0.5) + 0.012 * (tooth - 0.5)
  let g = 0.956 + 0.016 * (cloud - 0.5) + 0.012 * (tooth - 0.5)
  let b = 0.953 + 0.016 * (cloud - 0.5) + 0.012 * (tooth - 0.5)

  // Shade on the page is a warm rose gray; paint lays one paper over what is there.
  const shade = (a: number) => {
    r = r * (1 - 0.2 * a)
    g = g * (1 - 0.36 * a)
    b = b * (1 - 0.32 * a)
  }
  const paint = (cover: number, cr: number, cg: number, cb: number) => {
    r = mix(r, cr, cover)
    g = mix(g, cg, cover)
    b = mix(b, cb, cover)
  }
  // A folded paper heart: the half toward the light is paler, the other lies in its own shade,
  // with a crease between them and a pale cut edge.
  const heartInk = (cover: number, qx: number, qy: number, d: number, c: number, fold: number) => {
    const side = smoothstep(-0.05, 0.05, qx * fold)
    const tone = (mix(1.045, 0.875, side) - 0.05 * smoothstep(0.035, 0, abs(qx)) + 0.03 * qy + 0.05 * smoothstep(-0.1, 0, d)) * (0.975 + 0.05 * tooth)
    paint(cover, inkR(c) * tone, inkG(c) * tone, inkB(c) * tone)
  }
  // A heart lying on the pile: its own square along the foot of the window, turned any way up.
  const lying = (row: number, rowY: number, shift: number, thin: number) => {
    const c0 = floor(x / PILE + shift)
    for (let j = -1; j < 1.5; j++) {
      const c = c0 + j
      const own = hash(c * 1.37 + row * 19.1 + 2.3, row * 7.7 + c * 0.11 + 5.9)
      const own2 = fract(own * 57.31)
      const own3 = fract(own * 113.77)
      const own4 = fract(own * 331.3)
      const hx = (c + 0.5 + 0.7 * (own - 0.5) - shift) * PILE
      const hy = rowY + 0.03 * (own2 - 0.5)
      // The pile is thick in the strips and thin behind the chat.
      const cu = MIDDLE + hx / wide
      const isThere = own3 > thin + (cu < 0.37 || cu > 0.79 ? 0 : 0.5) ? 1 : 0
      const ang = (own4 - 0.5) * 3.2
      const ca = cos(ang)
      const sa = sin(ang)
      const big = 0.033 + 0.018 * own2
      const ox = x - hx
      const oy = y - hy
      const qx = (ox * ca + oy * sa) / big
      const qy = (-ox * sa + oy * ca) / big
      const d = heartD(qx, qy)
      const sx = ox - 0.006
      const sy = oy + 0.008
      shade(isThere * (0.5 * exp(-(sx * sx + sy * sy) / (0.42 * big * big)) + 0.25 * smoothstep(0.22, 0, d)))
      heartInk(isThere * smoothstep(e / big, -e / big, d), qx, qy, d, floor(fract(own * 719.3) * 7.999), own3 > 0.5 ? 1 : -1)
    }
  }
  // A cut-paper flower: six round petals, a smaller ring of six laid on top half a petal round,
  // and a button in the middle.
  const flower = (fu: number, fy: number, big: number, turn: number, c1: number, c2: number) => {
    const ox = x - (fu - MIDDLE) * wide
    const oy = y - fy
    const far = sqrt(ox * ox + oy * oy)
    const round = atan(oy, ox) + turn
    const lobe = 0.5 + 0.5 * cos(round * 6)
    const reach = big * (0.6 + 0.4 * sqrt(lobe))
    const sx = ox - 0.007
    const sy = oy + 0.009
    shade(0.5 * exp(-(sx * sx + sy * sy) / (0.5 * big * big)) + 0.22 * smoothstep(0.012, 0, far - reach))
    const tone = (0.93 + 0.1 * lobe - 0.08 * smoothstep(0.35 * big, big, far) * (1 - lobe)) * (0.975 + 0.05 * tooth)
    paint(smoothstep(e, -e, far - reach), inkR(c1) * tone, inkG(c1) * tone, inkB(c1) * tone)
    const lobe2 = 0.5 - 0.5 * cos(round * 6)
    const reach2 = 0.62 * big * (0.6 + 0.4 * sqrt(lobe2))
    shade(0.3 * smoothstep(0.011, 0, far - reach2) * smoothstep(-0.001, 0.002, far - reach2))
    const tone2 = (0.94 + 0.1 * lobe2) * (0.975 + 0.05 * tooth)
    paint(smoothstep(e, -e, far - reach2), inkR(c2) * tone2, inkG(c2) * tone2, inkB(c2) * tone2)
    shade(0.3 * smoothstep(0.006, 0, far - 0.2 * big) * smoothstep(-0.001, 0.002, far - 0.2 * big))
    paint(smoothstep(e, -e, far - 0.2 * big), 0.995 - 0.05 * (far / (0.2 * big)), 0.93, 0.8)
  }

  if (v < 0.3) {
    // The back of the pile.
    lying(2, 0.108, 0.71, 0.5)
    lying(1, 0.07, 0.37, 0.2)

    // The open envelope, left of the chat: its flap stands up behind, the dark inside shows in
    // its mouth, and three hearts are on their way out of it.
    if (u > 0.09 && u < 0.39) {
      const ox = x - (0.239 - MIDDLE) * wide
      const oy = y - 0.112
      const ex = ox * 0.98723 - oy * 0.15932
      const ey = ox * 0.15932 + oy * 0.98723
      const halfW = 0.092
      const halfH = 0.06
      const box = max(abs(ex - 0.008) - halfW, abs(ey + 0.011) - halfH)
      shade(0.55 * smoothstep(0.03, -0.01, box))
      // The flap: a triangle above the top edge, its paler inner side toward us.
      const up = (halfH + 0.078 - ey) / 0.078
      const flap = ey > halfH - 0.002 ? abs(ex) - halfW * up : 1
      shade(0.3 * smoothstep(0.02, 0, flap) * (ey > halfH - 0.002 ? 1 : 0))
      const flapTone = (0.95 + 0.05 * (1 - up)) * (0.975 + 0.05 * tooth)
      paint(smoothstep(e, -e, flap * 0.65), 0.992 * flapTone, 0.905 * flapTone, 0.9 * flapTone)
      // The body. Above the V of the pocket's edge the inside shows, darker toward the fold.
      const body = smoothstep(e, -e, max(abs(ex) - halfW, abs(ey) - halfH))
      const edge = halfH - (1 - abs(ex) / halfW) * halfH * 0.95
      const deep = 0.86 + 0.14 * smoothstep(0, 0.05, ey - edge)
      paint(body, 0.9 * deep, 0.69 * deep, 0.705 * deep)
      // The hearts in its mouth, hidden below the pocket's edge.
      for (const [px, py, turn, big, c] of [[-0.036, 0.046, -0.38, 0.036, 3], [0.046, 0.04, 0.55, 0.031, 7], [0.008, 0.062, 0.12, 0.041, 0]] as const) {
        const hx = ex - px
        const hy = ey - py
        const qx = (hx * cos(turn) + hy * sin(turn)) / big
        const qy = (-hx * sin(turn) + hy * cos(turn)) / big
        const d = heartD(qx, qy)
        shade(0.3 * smoothstep(0.25, 0, d))
        heartInk(smoothstep(e / big, -e / big, d), qx, qy, d, c, c > 2.5 ? 1 : -1)
      }
      // The pocket's front, paler toward its foot, with a cut edge and two seams.
      const isFront = smoothstep(e, -e, ey - edge)
      const lift = smoothstep(0.014, 0, edge - ey)
      const seam = abs(ey + halfH - (halfW - abs(ex)) * ((halfH * 1.05) / halfW)) * 0.82
      const frontTone = (1.01 - 0.05 * ((ey + halfH) / (2 * halfH)) + 0.035 * lift - 0.07 * smoothstep(0.004, 0.0012, seam)) * (0.975 + 0.05 * tooth)
      paint(body * isFront, 0.975 * frontTone, 0.805 * frontTone, 0.815 * frontTone)
      // The inside is darker just above the pocket's edge, where the front shades it.
      shade(body * (1 - isFront) * 0.35 * smoothstep(0.016, 0, ey - edge))
    }

    // The sealed letter, right of the chat: cream paper, its flap folded down to a point, and a
    // heart of red wax on the point.
    if (u > 0.77) {
      const ox = x - (1 - MIDDLE) * wide + max(0.0775 * wide, 0.108)
      const oy = y - 0.1
      const ex = ox * 0.99156 + oy * 0.12963
      const ey = -ox * 0.12963 + oy * 0.99156
      const halfW = 0.086
      const halfH = 0.057
      const box = max(abs(ex - 0.008) - halfW, abs(ey + 0.011) - halfH)
      shade(0.55 * smoothstep(0.03, -0.01, box))
      const body = smoothstep(e, -e, max(abs(ex) - halfW, abs(ey) - halfH))
      const edge = halfH - (1 - abs(ex) / halfW) * halfH * 1.1
      const isFlap = ey > edge ? 1 : 0
      const seam = abs(ey + halfH - (halfW - abs(ex)) * ((halfH * 0.9) / halfW)) * 0.84
      // Under the flap's edge lies its shade; the flap itself is a touch paler.
      const tone = (0.985 + 0.02 * isFlap - 0.1 * (1 - isFlap) * smoothstep(0.013, 0, edge - ey) - 0.07 * smoothstep(0.003, 0.001, abs(ey - edge)) - 0.05 * (1 - isFlap) * smoothstep(0.004, 0.0012, seam) - 0.03 * ((halfH - ey) / (2 * halfH))) * (0.975 + 0.05 * tooth)
      paint(body, 0.998 * tone, 0.977 * tone, 0.953 * tone)
      // The seal: a small heart of wax, darker at its rim, with the light caught on its upper left.
      const big = 0.03
      const qx = ex / big
      const qy = (ey + 0.1 * halfH + 0.003) / big
      const d = heartD(qx, qy)
      shade(0.55 * smoothstep(0.3, 0, d))
      const gloss = exp(-((qx + 0.2) * (qx + 0.2) + (qy - 0.2) * (qy - 0.2)) / 0.035)
      const wax = 0.78 + 0.22 * smoothstep(0, -0.22, d) + 0.1 * smoothstep(-0.3, -0.12, d) * smoothstep(0, -0.12, d)
      paint(smoothstep(e / big, -e / big, d), 0.76 * wax + 0.42 * gloss, 0.11 * wax + 0.42 * gloss, 0.17 * wax + 0.4 * gloss)
    }

    // The front of the pile, and the flowers on top of it.
    lying(0, 0.036, 0, 0)
    lying(3, 0.006, 0.53, 0.12)
    if (u > 0.22 && u < 0.4) flower(0.31, 0.062, 0.036, 0.3, 1, 2)
    if (u > 0.77 && u < 0.93) flower(0.849, 0.056, 0.031, 1.1, 7, 0)
    if (u > 0.1 && u < 0.25) flower(0.1725, 0.152, 0.027, 0.7, 4, 5)
  }

  return vec4(r, g, b, tooth)
})

// What the picture needs each frame, worked out once so that no spot has to. Two texels for
// each moving heart. The first: where its middle is (x, y), and which way up it is, over its
// size (z, w). The second: how much wider it is drawn than it looks, since it turns edge-on,
// below zero when the fold faces the other way (x); its size (y); how much of it is there (z);
// and its paper, as three numbers from 0 to 127 packed into one (w). Texels 128 and 129: how
// far out of plumb the three threads left of the chat hang, and the three right of it. Texel
// 130: the paper plane; where it is (x, y), how far its nose is up (z), and how much of it is
// there (w).
const cues = buffer({ size: [132, 1], float: 32, filter: 'nearest' }, p => {
  const wide = size.x / size.y
  const k = p.cell.x
  const i = floor(k / 2)
  const isSecond = k - 2 * i > 0.5
  // A thread sways slowly, and swings as far as a pointer or a burst has pushed it.
  const leanOf = (thread: number) => 0.034 * sin(time * 0.55 + thread * 1.9) + 0.012 * sin(time * 1.27 + thread * 4.3) + memo.at(vec2(thread, 0)).x
  // A heart on a garland.
  const t = clamp(floor(i / SLOTS), 0, 5)
  const n = i - t * SLOTS
  const lean = leanOf(t)
  const id = t * 7 + n
  const gOwn = hash(id * 1.31 + 3.7, t * 1.3 + 9.1)
  const down = threadFirst(t) + n * GAP
  // It tilts a little on its thread, and turns slowly about it, so it narrows and widens.
  const gTurn = lean + 0.24 * (fract(gOwn * 57.31) - 0.5) + 0.07 * sin(time * 0.9 + id * 1.7)
  const gFlip = cos(time * (0.25 + 0.2 * fract(gOwn * 113.77)) + id * 2.4)
  // One that drifts down by itself, rocking from side to side and tumbling as it comes.
  const j = clamp(i - 6 * SLOTS, 0, DRIFT - 1)
  const own = hash(j * 3.7 + 1.3, j * 1.9 + 4.1)
  const own2 = fract(own * 57.31)
  const own3 = fract(own * 113.77)
  const every = 15 + 10 * own
  const gone = fract(time / every + own2)
  const fell = gone * every
  const rest = 0.1 + 0.06 * own3
  const lane = j < 5.5 ? 0.176 + 0.0285 * j : 0.842 + 0.0288 * (j - 6)
  let dx = (lane - MIDDLE) * wide + 0.03 * sin(fell * 0.8 + j * 1.7) + 0.012 * sin(fell * 1.9 + j)
  let dy = 1.09 - gone * (1.09 - rest)
  // A pointer nudges it aside.
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.15, 0, 1) * (finger.gone > 0 ? 0 : 1)
    const ox = dx - (finger.at.x / size.x - MIDDLE) * wide
    const oy = dy - finger.at.y / size.y
    const far = ox * ox + oy * oy
    const shove = (0.055 * here * exp(-far / 0.009)) / sqrt(far + 0.0004)
    dx = dx + shove * ox
    dy = dy + shove * oy
  }
  const dTurn = 0.55 * sin(fell * 0.8 + j * 1.7 + 1.3) + (own - 0.5) * 1.2
  const dFlip = cos(fell * 1.1 + j * 2.3)
  const dThere = smoothstep(0, 0.03, gone) * (1 - smoothstep(0.955, 1, gone))
  // One from a burst: thrown out from where the press landed, then fluttering down to the pile.
  const nth = clamp(i - 6 * SLOTS - DRIFT, 0, 2 * POP - 1)
  const which = floor(nth / POP)
  const m = memo.at(vec2(6 + which, 0))
  const hh = nth - which * POP
  const age = time - m.x
  const mine = hash(m.w * 1.7 + hh * 5.3, hh * 2.9 + m.w * 0.37)
  const mine2 = fract(mine * 57.31)
  const mine3 = fract(mine * 113.77)
  const way = (6.2832 * (hh + 0.7 * mine)) / POP + m.w
  const thrown = ((0.36 + 0.26 * mine2) * (1 - exp(-3.2 * age))) / 3.2
  const sunk = (0.1 + 0.05 * mine3) * (age - (1 - exp(-1.6 * age)) / 1.6)
  const bx = m.y + cos(way) * thrown + 0.022 * sin(age * 2.6 + hh * 2.1) * smoothstep(0.3, 1.2, age)
  const by = m.z + sin(way) * thrown * 0.8 + 0.035 * (1 - exp(-4 * age)) - sunk
  const lands = 0.085 + 0.06 * mine
  const bTurn = way * 0.5 + 1.4 * sin(age * 1.9 + hh) * exp(-0.15 * age)
  const bFlip = cos(age * 2.2 + hh * 1.3)
  const bThere = m.x > -900 && age < 16 ? smoothstep(0, 0.08, age) * smoothstep(lands, lands + 0.04, by) : 0
  const bBig = (0.037 + 0.019 * mine2) * (1 + 0.35 * exp(-7 * age))
  // The paper plane, gliding from left to right on a slow wave.
  const flown = mod(time + PLANE_EVERY - 12.55, PLANE_EVERY) / PLANE_FLIGHT
  const planeThere = flown < 1 ? smoothstep(0, 0.03, flown) * (1 - smoothstep(0.97, 1, flown)) : 0

  const isGarland = i < 6 * SLOTS - 0.5
  const isDrift = i < 6 * SLOTS + DRIFT - 0.5
  const turn = isGarland ? gTurn : isDrift ? dTurn : bTurn
  const flip = isGarland ? gFlip : isDrift ? dFlip : bFlip
  const big = isGarland ? 0.066 + 0.022 * gOwn : isDrift ? 0.03 + 0.016 * own3 : bBig
  const there = isGarland ? (n < threadHearts(t) - 0.5 ? 1 : 0) : isDrift ? dThere : bThere
  // A burst is cut from the deeper papers, so it shows against the page.
  const deep = floor(fract(mine * 719.3) * 4.999)
  const paper = isGarland ? floor(hash(id * 2.77 + 1.1, id * 0.61 + 7.3) * 7.999) : isDrift ? floor(own2 * 7.999) : deep < 0.5 ? 0 : deep < 1.5 ? 2 : deep < 2.5 ? 3 : deep < 3.5 ? 7 : 5
  const packed = floor(inkR(paper) * 127 + 0.5) + 128 * floor(inkG(paper) * 127 + 0.5) + 16384 * floor(inkB(paper) * 127 + 0.5)
  const isRight = k > 128.5
  const isLeans = k > 127.5 && k < 129.5
  const isPlane = k > 129.5
  return vec4(
    isLeans ? leanOf(isRight ? 3 : 0) : isPlane ? (-0.03 - MIDDLE) * wide + flown * (1.09 * wide) : isSecond ? (flip < 0 ? -1 : 1) / (0.42 + 0.58 * flip * flip) : isGarland ? threadX(t, wide) + down * sin(lean) : isDrift ? dx : bx,
    isLeans ? leanOf(isRight ? 4 : 1) : isPlane ? 0.75 + 0.045 * sin(flown * 5.2) - 0.03 * flown : isSecond ? big : isGarland ? TIED - down * cos(lean) : isDrift ? dy : by,
    isLeans ? leanOf(isRight ? 5 : 2) : isPlane ? 0.13 * cos(flown * 5.2) - 0.02 : isSecond ? there : cos(turn) / big,
    isLeans ? 0 : isPlane ? planeThere : isSecond ? packed : sin(turn) / big,
  )
})

// Which moving hearts reach into each small square of the window, shadows included: four of
// them, in the order they are drawn, or -1 for none. Where more than four do, the ones that
// reach in least give way. The picture reads the square it is in.
const owners = buffer({ scale: 0.125, float: 16, filter: 'nearest' }, p => {
  const wide = size.x / size.y
  const x = (p.uv.x - MIDDLE) * wide
  const y = p.uv.y
  // From the middle of a square to its corner.
  const slack = (0.75 * p.px) / size.y
  let a = -1
  let b = -1
  let c = -1
  let e = -1
  let inA = 9
  let inB = 9
  let inC = 9
  let inE = 9
  for (let i = 0; i < HEARTS; i++) {
    const at = cues.at(vec2(2 * i, 0))
    const is = cues.at(vec2(2 * i + 1, 0))
    const ox = x - at.x
    const oy = y - at.y
    const d = heartD((ox * at.z + oy * at.w) * is.x, oy * at.z - ox * at.w) * is.y
    // How far in it reaches, its shadow counted: below zero on the paper itself.
    const lit = min(d, d - LONG * (0.6 * ox - 0.8 * oy))
    const isHere = is.z > 0.003 && lit < SOFT + slack * (abs(is.x) + LONG)
    // It takes the last place, and whichever reaches in least of the four goes.
    const take = isHere && lit < max(max(inA, inB), max(inC, inE))
    const dropA = inA >= max(inB, max(inC, inE))
    const dropB = dropA || inB >= max(inC, inE)
    const dropC = dropB || inC >= inE
    a = take && dropA ? b : a
    inA = take && dropA ? inB : inA
    b = take && dropB ? c : b
    inB = take && dropB ? inC : inB
    c = take && dropC ? e : c
    inC = take && dropC ? inE : inC
    e = take ? i : e
    inE = take ? lit : inE
  }
  return vec4(a, b, c, e)
})

// The paper plane and its shadow, drawn once on a small sheet of their own, 3.6 plane lengths
// wide and 3.3 tall. The plane: a pale wing above the fold and the darker side of the body below
// it. x, y, z: its color, already thinned by w, how much of it covers the spot.
const dart = buffer({ size: [288, 264], once: true, filter: 'linear' }, p => {
  const lx = p.uv.x * 3.6 - 1.2
  const ly = p.uv.y * 3.3 - 2.6
  // The wing: nose (1, 0), tip (-1, 0.55), fold (-0.45, 0). Each edge, as how far inside it.
  const wing = smoothstep(-0.012, 0.012, min(min((-2 * ly - 0.55 * (lx - 1)) / 2.0742, (0.55 * (ly - 0.55) + 0.55 * (lx + 1)) / 0.7778), ly))
  // The body: nose (1, 0), fold (-0.45, 0), keel (-0.68, -0.38).
  const keel = smoothstep(-0.012, 0.012, min(min(-ly, (0.38 * (lx + 0.45) - 0.23 * ly) / 0.4442), (1.68 * ly - 0.38 * (lx - 1)) / 1.7224))
  // Its shadow lies on the page down and to the right, soft.
  const sx = lx - 0.6
  const sy = ly + 1
  const dim = max(0.3 * exp(-(sx * sx + sy * sy) / 0.64) - 0.006, 0)
  const body = keel * (1 - wing)
  const under = dim * (1 - keel) * (1 - wing)
  return vec4(
    under * 0.72 + body * (0.925 - 0.05 * lx) + wing * (0.998 - 0.03 * ly),
    under * 0.52 + body * (0.85 - 0.05 * lx) + wing * (0.978 - 0.04 * ly),
    under * 0.56 + body * (0.855 - 0.05 * lx) + wing * (0.965 - 0.04 * ly),
    under + body + wing,
  )
})

const page = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  const y = v
  // How sharp a cut edge is: it goes from paper to none within about two pixels.
  const sharp = size.y / (1.8 * p.px)
  const still = card.sample(vec2(u, v))
  let r = still.x
  let g = still.y
  let b = still.z
  const grain = (0.975 + 0.05 * still.w) / 127
  // How deep in shade the spot lies, under everything drawn so far.
  let dusk = 0

  // The threads, each from where it is tied down to its last heart: three on each side.
  const thread = (lean: number, tiedX: number, reach: number) => {
    const ox = x - tiedX
    const oy = y - TIED
    const up = 1 - 0.5 * lean * lean
    const out = lean * (0.6667 + 0.3333 * up)
    return clamp(0.5 + (0.0011 - abs(ox * up + oy * out)) * sharp, 0, 1) * (ox * out - oy * up < reach ? 1 : 0)
  }
  const apart = spread(wide)
  let line = 0
  if (u < 0.55) {
    const leans = cues.at(vec2(128, 0))
    const tied = tiedLeft(wide)
    line = max(thread(leans.x, tied - apart, 0.715), max(thread(leans.y, tied, 0.632), thread(leans.z, tied + apart, 0.464)))
  }
  if (u >= 0.55) {
    const leans = cues.at(vec2(129, 0))
    const tied = tiedRight(wide)
    line = max(thread(leans.x, tied - apart, 0.622), max(thread(leans.y, tied, 0.474), thread(leans.z, tied + apart, 0.76)))
  }
  r = mix(r, 0.79, 0.7 * line)
  g = mix(g, 0.66, 0.7 * line)
  b = mix(b, 0.67, 0.7 * line)

  // A moving heart, by its number: its shadow on whatever is under it, then the folded paper.
  // The shadow is the heart's own outline, drawn out down and to the right. On the paper, the
  // half toward the light is paler and the other lies in its own shade, with a crease between
  // them and a pale cut edge.
  const heart = (i: number) => {
    const at = cues.at(vec2(2 * max(i, 0), 0))
    const is = cues.at(vec2(2 * max(i, 0) + 1, 0))
    const there = i > -0.5 ? is.z : 0
    const ox = x - at.x
    const oy = y - at.y
    const qx = (ox * at.z + oy * at.w) * is.x
    const d = heartD(qx, oy * at.z - ox * at.w)
    const edge = d * is.y
    const dim = clamp((SOFT - edge + LONG * (0.6 * ox - 0.8 * oy)) * 45, 0, 1)
    dusk = max(dusk, there * dim * dim)
    const tone = (1.045 - 0.17 * clamp(qx * 9 + 0.5, 0, 1) - 0.05 * max(1 - abs(qx) * 26, 0) + 0.05 * clamp(1 + d * 10, 0, 1)) * grain
    const blue = floor(is.w / 16384)
    const rest = is.w - blue * 16384
    const green = floor(rest / 128)
    const cover = there * clamp(0.5 - edge * sharp, 0, 1)
    r = mix(r, (rest - green * 128) * tone, cover)
    g = mix(g, green * tone, cover)
    b = mix(b, blue * tone, cover)
    dusk = dusk - dusk * cover
  }
  const own = owners.sample(vec2(u, v))
  heart(own.x)
  heart(own.y)
  heart(own.z)
  heart(own.w)
  // Shade on the page is a warm rose gray.
  r = r * (1 - 0.1 * dusk)
  g = g * (1 - 0.18 * dusk)
  b = b * (1 - 0.16 * dusk)

  // The paper plane, from its own small sheet, turned the way it flies.
  if (v > 0.5 && v < 0.88) {
    const at = cues.at(vec2(130, 0))
    const ox = (x - at.x) * 20
    const oy = (y - at.y) * 20
    const level = 1 - 0.5 * at.z * at.z
    const inked = dart.sample(vec2((ox * level + oy * at.z + 1.2) / 3.6, (oy * level - ox * at.z + 2.6) / 3.3))
    r = r * (1 - inked.w * at.w) + inked.x * at.w
    g = g * (1 - inked.w * at.w) + inked.y * at.w
    b = b * (1 - inked.w * at.w) + inked.z * at.w
  }

  // Behind the chat, and a little under the list of sessions, the picture fades toward pale.
  const calm = 1 - 0.8 * smoothstep(0.27, 0.41, u) * smoothstep(0.9, 0.77, u)
  const frame = calm * (1 - 0.6 * smoothstep(0.22, 0.15, u))
  return vec4(clamp(mix(PALE_R, r, frame), 0, 1), clamp(mix(PALE_G, g, frame), 0, 1), clamp(mix(PALE_B, b, frame), 0, 1), 1)
})

export default shader({ fps: 30, passes: [card, memo, cues, owners, dart, page] })

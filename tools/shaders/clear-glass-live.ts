// Clear Glass Live. Thick, flat pieces of clear glass, shaped like parts of an interface and
// not like balls: capsules, rounded squares, circles, and one ring. They float slowly beside the
// chat and along the foot of the window, over a dark wallpaper of silk sheets in blue, violet,
// magenta, and coral, with two blooms of warm and cool light that trade places over a few
// minutes. Where two pieces drift close they flow together like drops of liquid, and later they
// pull apart again.
// The glass is clear. Through the middle of a piece the wallpaper shows straight, a shade
// brighter. Only a band along the rim bends it: there the wallpaper just outside the piece is
// pulled in and squeezed, a little further for blue than for red, so the very edge splits into
// colors. The rim carries a thin bright line toward the light (upper left), a fainter one
// opposite, a soft shade just inside, and a soft shadow on the wallpaper beneath.
// The pointer carries a clear lens in the margins, which joins any piece it nears. A press
// makes the nearest piece wobble like jelly and sends one ring of bending out over the
// wallpaper; now and then a piece does so by itself.
// Nothing is remembered from frame to frame: a press is read from its own pointer for as long
// as that lasts. "set" is a row of texels worked out once a frame: where each piece is, which
// way it is turned, its shape, then the lens, the ring, the ripple, and the two blooms. "field"
// is how far each spot is from the edge of the glass, all the pieces flowed into one shape, and
// which way is out. It is smooth, so it is worked out on a coarser grid than the window and
// the picture reads between its texels, which keeps every edge as sharp as the window. The
// wallpaper is worked out for each pixel where the glass shows it, so it can be read from
// anywhere at no cost.
import {
  abs, buffer, clamp, cos, exp, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'

// The strips beside the chat, by their middles, 0 to 1 across the window. In a narrow window
// the right one keeps its pieces clear of the window's edge.
const ZONE_L = 0.2475
const ZONE_R = 0.905
// The solid pieces. Where each one keeps to: its strip (0 left of the chat, 1 right of it, 2
// along the foot), how far across from the strip's middle in window heights (for the foot: 0 to
// 1 across the window), how high, and how far it is turned.
const PIECES = 10
const PLACE = table([
  [0, -0.045, 0.655, 0.1],
  [0, 0.035, 0.44, 0],
  [0, 0.01, 0.235, 0.2],
  [1, -0.005, 0.735, -0.15],
  [1, 0, 0.54, -0.4],
  [1, -0.03, 0.315, 0],
  [1, 0.055, 0.4, 0],
  [2, 0.31, 0.078, 0.02],
  [2, 0.425, 0.085, 0],
  [2, 0.8, 0.075, -0.05],
])
// Its shape: half its length and half its height before the corners are rounded, and how round
// the corners are. A circle has no length or height, only a corner.
const SHAPE = table([
  [0, 0.088, 0.054, 0],
  [0, 0, 0.045, 0],
  [0.04, 0.04, 0.044, 0],
  [0.045, 0.045, 0.048, 0],
  [0.054, 0, 0.04, 0],
  [0, 0, 0.058, 0],
  [0, 0, 0.029, 0],
  [0.1, 0, 0.036, 0],
  [0, 0, 0.033, 0],
  [0.05, 0.004, 0.03, 0],
])
// How it floats: how far it wanders across and up, and how fast each way.
const MOVE = table([
  [0.012, 0.022, 0.11, 0.083],
  [0.02, 0.05, 0.13, 0.16],
  [0.014, 0.018, 0.09, 0.12],
  [0.012, 0.02, 0.1, 0.07],
  [0.016, 0.04, 0.12, 0.14],
  [0.015, 0.02, 0.08, 0.11],
  [0.03, 0.035, 0.17, 0.15],
  [0.02, 0.006, 0.07, 0.1],
  [0.05, 0.008, 0.1, 0.13],
  [0.015, 0.006, 0.09, 0.12],
])
// Where in its wander it starts, across and up, then how far it rocks and how fast.
const PHASE = table([
  [0.3, 1.1, 0.07, 0.09],
  [2, -3.3, 0, 0],
  [4, 0.5, 0.3, 0.05],
  [1, 2.2, 0.35, 0.045],
  [3.1, 2.25, 0.25, 0.1],
  [0.7, 3, 0, 0],
  [0.8, 1.26, 0, 0],
  [0, 1, 0.03, 0.08],
  [5.2, 2, 0, 0],
  [1.5, 0.3, 0.04, 0.07],
])
// The ring, above the tall capsule left of the chat: how big round, and half how thick.
const RING = 0.041
const RING_HALF = 0.0135
// How readily two pieces flow together: they join when the gap between them is half of this.
const FLOW = 0.06
// The band along the rim that bends the wallpaper, and how far out the rim itself reads from,
// both in window heights.
const BAND = 0.032
const THROW = 0.075
// A piece wobbles by itself this often, in seconds, from this far into the first round.
const STORY = 48
const CUE = 21.3
// The row of texels: two for each solid piece and two for the lens, then the ring, the ripple,
// and the two blooms.
const LENS = 2 * PIECES
const RING_AT = LENS + 2
const RIPPLE = LENS + 3
const BLOOMS = LENS + 4

// Under Reduce Motion everything drifts at a fifth of its pace.
const pace = () => 1 - 0.8 * still

const placeX = (i: number, wide: number, now: number) => {
  const a = PLACE.at(i)
  const m = MOVE.at(i)
  const home = a.x < 0.5 ? ZONE_L * wide + a.y : a.x < 1.5 ? min(ZONE_R * wide, wide - 0.125) + a.y : a.y * wide
  return home + m.x * sin(now * m.z + PHASE.at(i).x)
}
const placeY = (i: number, now: number) => {
  const m = MOVE.at(i)
  return PLACE.at(i).z + m.y * sin(now * m.w + PHASE.at(i).y)
}
const ringX = (wide: number, now: number) => ZONE_L * wide + 0.046 + 0.014 * sin(now * 0.1 + 0.4)
const ringY = (now: number) => 0.892 + 0.013 * sin(now * 0.09 + 2.1)

// Even texels 0 to 18: a solid piece's middle in window heights (x, y) and which way it is
// turned (z, w). Odd texels 1 to 19: half its length and height (x, y), its corner (z), and how
// far it is drawn out along its length and squeezed across it, 1 at rest (w). Texels 20 and 21:
// the pointer's lens, the same way, far off the window when there is no pointer. Texel 22: the
// ring's middle, how big round it is, and half how thick. Texel 23: the ripple's middle, how far
// out its ring has got, and how strong it still is. Texels 24 and 25: the two blooms' middles.
const set = buffer({ size: [26, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const k = p.cell.x
  const wide = size.x / size.y
  const now = time * pace()
  const half = floor(k / 2)
  const i = min(half, PIECES - 1)
  const isOdd = k - 2 * half > 0.5
  // The lens goes where the pointer is, and is there only in the margins. A press is read from
  // its own pointer, which outlasts the press by a second: where it landed, how long ago, and
  // how much of that second is left.
  let handX = -9
  let handY = -9
  let hand = 0
  let hitX = 0
  let hitY = 0
  let since = 9
  let left = 0
  for (const finger of pointers) {
    const isDown = finger.down > 0.5
    const here = (isDown ? 1 : clamp(finger.age / 0.12, 0, 1)) * clamp(1 - finger.gone * 3, 0, 1)
    const across = finger.at.x / size.x
    const margin = 1 - smoothstep(0.33, 0.36, across) * smoothstep(0.83, 0.8, across)
    const big = here * margin * (0.05 + 0.018 * finger.down * clamp(1 - finger.age * 2.5, 0, 1))
    const isThere = big > 0.002
    handX = isThere ? finger.at.x / size.y : handX
    handY = isThere ? finger.at.y / size.y : handY
    hand = isThere ? big : hand
    hitX = isDown ? finger.at.x / size.y : hitX
    hitY = isDown ? finger.at.y / size.y : hitY
    since = isDown ? finger.age : since
    left = isDown ? clamp(1 - finger.gone, 0, 1) : left
  }
  // By itself: the tall capsule left of the chat, then the square right of it, turn about.
  const beat = mod(time - CUE, STORY)
  const own = mod(floor((time - CUE) / STORY), 2) < 0.5 ? 0 : 3
  const isPress = left > 0.001
  const isStory = still < 0.5 && beat < 6 && time > CUE
  const atX = isPress ? hitX : placeX(own, wide, now)
  const atY = isPress ? hitY : placeY(own, now)
  const age = isPress ? since : beat
  const lasting = isPress ? left : isStory ? 1 : 0
  // The piece whose edge is nearest to where it landed; the ring is the eleventh.
  let best = 0
  let least = 9
  for (let n = 0; n < PIECES; n++) {
    const form = SHAPE.at(n)
    const ox = atX - placeX(n, wide, now)
    const oy = atY - placeY(n, now)
    const d = sqrt(ox * ox + oy * oy) - form.z - 0.5 * (form.x + form.y)
    best = d < least ? n : best
    least = min(least, d)
  }
  const rx = atX - ringX(wide, now)
  const ry = atY - ringY(now)
  best = sqrt(rx * rx + ry * ry) - RING - RING_HALF < least ? PIECES : best
  // The nearest piece wobbles like jelly: drawn out and squeezed in turn, rocking, a little
  // bigger.
  const ease = lasting * exp(-2.6 * age)
  const jig = (best > i - 0.5 && best < i + 0.5 ? 1 : 0) * ease
  const ringJig = (best > PIECES - 0.5 ? 1 : 0) * ease
  const shape = SHAPE.at(i)
  const phase = PHASE.at(i)
  const turn = PLACE.at(i).w + phase.z * sin(now * phase.w + i * 1.7) + 0.16 * jig * sin(age * 10 + 1)
  const swell = 1 + 0.09 * jig * sin(age * 15 + 1.2)
  // The blooms ride round a slow ring, always opposite each other.
  const round = -0.6 + now * 0.021
  const isLens = half > PIECES - 0.5 && half < PIECES + 0.5
  const isPiece = half < PIECES - 0.5
  const isRing = k > RING_AT - 0.5 && k < RING_AT + 0.5
  const isRipple = k > RIPPLE - 0.5 && k < RIPPLE + 0.5
  const side = k > BLOOMS + 0.5 ? -1 : 1
  return vec4(
    isPiece ? (isOdd ? shape.x * swell : placeX(i, wide, now)) : isLens ? (isOdd ? 0 : handX) : isRing ? ringX(wide, now) : isRipple ? atX : wide * (0.57 + side * 0.36 * cos(round)),
    isPiece ? (isOdd ? shape.y * swell : placeY(i, now)) : isLens ? (isOdd ? 0 : handY) : isRing ? ringY(now) : isRipple ? atY : 0.48 + side * 0.28 * sin(round),
    isPiece ? (isOdd ? shape.z * swell : cos(turn)) : isLens ? (isOdd ? hand : 1) : isRing ? RING * (1 + 0.16 * ringJig * sin(age * 15)) : isRipple ? 0.05 + 0.95 * age : 0,
    isPiece ? (isOdd ? 1 + 0.2 * jig * sin(age * 15) : sin(turn)) : isLens ? (isOdd ? 1 : 0) : isRing ? RING_HALF * (1 - 0.2 * ringJig * sin(age * 15)) : isRipple ? lasting * exp(-1.1 * age) : 0,
  )
})

// How far each spot is from the edge of the glass, below zero inside it (x), and which way is
// out there (y, z). Nothing floats behind the middle of the chat.
const field = buffer({ scale: 0.4, float: 16, filter: 'linear' }, (p): vec4 => {
  const wide = size.x / size.y
  const u = p.uv.x
  const x = u * wide
  const y = p.uv.y
  let edge = 0.3
  let outX = 0
  let outY = 1
  if (u < 0.36 + 0.075 / wide || u > 0.8 - 0.075 / wide || y < 0.19) {
    for (let i = 0; i < PIECES + 1; i++) {
      const at = set.at(vec2(2 * i, 0))
      const is = set.at(vec2(2 * i + 1, 0))
      const ox = x - at.x
      const oy = y - at.y
      const lx = (ox * at.z + oy * at.w) / is.w
      const ly = (oy * at.z - ox * at.w) * is.w
      const ex = abs(lx) - is.x
      const ey = abs(ly) - is.y
      const mx = max(ex, 0)
      const my = max(ey, 0)
      const len = sqrt(mx * mx + my * my)
      const d = len + min(max(ex, ey), 0) - is.z
      const isOut = len > 0.00001
      const gx0 = (isOut ? mx / max(len, 0.00001) : ex > ey ? 1 : 0) * (lx < 0 ? -1 : 1)
      const gy0 = (isOut ? my / max(len, 0.00001) : ex > ey ? 0 : 1) * (ly < 0 ? -1 : 1)
      // Two pieces flow into one over FLOW; which way is out turns from one to the other over
      // twice that, so no crease shows where they meet.
      const join = clamp(0.5 + (0.5 * (edge - d)) / FLOW, 0, 1)
      const lean = clamp(0.5 + (0.25 * (edge - d)) / FLOW, 0, 1)
      edge = mix(edge, d, join) - FLOW * join * (1 - join)
      outX = mix(outX, (gx0 * at.z) / is.w - gy0 * at.w * is.w, lean)
      outY = mix(outY, (gx0 * at.w) / is.w + gy0 * at.z * is.w, lean)
    }
    const ring = set.at(vec2(RING_AT, 0))
    const ox = x - ring.x
    const oy = y - ring.y
    const len = sqrt(ox * ox + oy * oy) + 0.00001
    // Which way is out turns over along the middle of the ring's band, so there it fades to
    // nothing and back, with no jump.
    const way = clamp((len - ring.z) / (0.6 * ring.w), -1, 1)
    const d = abs(len - ring.z) - ring.w
    const join = clamp(0.5 + (0.5 * (edge - d)) / FLOW, 0, 1)
    const lean = clamp(0.5 + (0.25 * (edge - d)) / FLOW, 0, 1)
    edge = mix(edge, d, join) - FLOW * join * (1 - join)
    outX = mix(outX, (way * ox) / len, lean)
    outY = mix(outY, (way * oy) / len, lean)
  }
  return vec4(edge, outX, outY, 0)
})

const glass = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const u = x / wide
  const now = time * pace()

  // A press sends one ring out over the wallpaper: as it passes a spot, what shows there is
  // read from a little nearer the middle, then from a little further out, never so sharply
  // that the wallpaper folds, and the ring catches a little light as it goes.
  const ripple = set.at(vec2(RIPPLE, 0))
  const qx = x - ripple.x
  const qy = y - ripple.y
  const far = sqrt(qx * qx + qy * qy) + 0.0001
  const z = (far - ripple.z) / 0.09
  const crest = ripple.w * exp(-z * z)
  const glint = 1 + 0.4 * crest

  const here = field.sample(vec2(u, y))
  const edge = here.x
  // Where two pieces meet, or along the middle of the ring, the ways out cancel: there the
  // glass is flat, and neither bends nor catches the light.
  const long = sqrt(here.y * here.y + here.z * here.z)
  const nx = here.y / max(long, 1)
  const ny = here.z / max(long, 1)
  // How much this way faces the light, which comes from the upper left.
  const lit = 0.707 * (ny - nx)
  const toward = max(lit, 0)
  const away = max(-lit, 0)

  // Through the middle of a piece the wallpaper shows straight. In the band along the rim it
  // is read from further out the nearer the rim, and a little further for blue than for red.
  const cover = clamp(0.5 - (edge * size.y) / p.px, 0, 1)
  const depth = max(-edge, 0)
  const near = clamp(1 - depth / BAND, 0, 1)
  const bend = near * near * cover
  const sx = x - (qx / far) * z * crest * 0.055 + nx * THROW * bend
  const sy = y - (qy / far) * z * crest * 0.055 + ny * THROW * bend
  const split = 0.3 * THROW * bend * ny

  // The wallpaper there: deep blue, four sheets of silk laid over it from the top down, and
  // the two blooms.
  const across = sx / wide - 0.5
  let r = 0.012 + 0.02 * (1 - sy)
  let g = 0.017 + 0.008 * sy
  let b = 0.07 + 0.05 * (1 - sy)
  // A sheet: everything below its crest, brightest along the crest and sinking into the dark
  // below it, in slow folds. Its edge lies a little apart for red, green, and blue where the
  // glass bends it.
  const silk = (top: number, cr: number, cg: number, cb: number, deep: number) => {
    const h = top - sy
    const glow = exp(-max(h, 0) * deep)
    const sheen = exp(-(h - 0.018) * (h - 0.018) * 1400)
    const fold = 0.5 + 0.5 * sin(sx * 4.6 + h * 9 + cr * 9 + now * 0.03)
    const tone = (0.1 + 0.9 * glow) * (0.68 + 0.32 * fold) + 0.4 * sheen
    r = mix(r, cr * tone, 0.94 * smoothstep(-0.013, 0.013, h + split))
    g = mix(g, cg * tone, 0.94 * smoothstep(-0.013, 0.013, h))
    b = mix(b, cb * tone, 0.94 * smoothstep(-0.013, 0.013, h - split))
  }
  silk(0.965 - 0.07 * across + 0.035 * sin(sx * 2.9 - now * 0.04 + 5) + 0.014 * sin(sx * 6.7 + now * 0.05 + 0.8), 0.05, 0.13, 0.44, 2.2)
  silk(0.76 + 0.16 * across + 0.1 * sin(sx * 2.1 + now * 0.045 + 0.4) + 0.035 * sin(sx * 4.9 - now * 0.06 + 2), 0.21, 0.09, 0.58, 2.6)
  silk(0.5 - 0.22 * across + 0.11 * sin(sx * 1.7 - now * 0.038 + 1.7) + 0.04 * sin(sx * 4.1 + now * 0.052 + 0.3), 0.58, 0.09, 0.43, 3)
  silk(0.22 + 0.24 * across + 0.08 * sin(sx * 2.5 + now * 0.05 + 3.2) + 0.03 * sin(sx * 5.7 - now * 0.07 + 1.1), 0.84, 0.3, 0.19, 3.6)
  const warm = set.at(vec2(BLOOMS, 0))
  const cool = set.at(vec2(BLOOMS + 1, 0))
  const ax = sx - warm.x
  const ay = sy - warm.y
  const ka = 1 / (1 + (ax * ax + ay * ay) * 7)
  const fa = ka * ka * ka
  const bx = sx - cool.x
  const by = sy - cool.y
  const kb = 1 / (1 + (bx * bx + by * by) * 7)
  const fb = kb * kb * kb
  r = (r + 0.5 * fa + 0.16 * fb) * glint
  g = (g + 0.17 * fa + 0.06 * fb) * glint
  b = (b + 0.06 * fa + 0.5 * fb) * glint

  // Outside the glass, the shadow it casts on the wallpaper: soft, and deepest down and to
  // the right of a piece. Inside, glass: a shade brighter than the air, with a soft shade just
  // inside the rim; the rim itself a thin bright line toward the light and a fainter one away
  // from it; the light the piece gathers lying along the inside of its far edge; and a breath
  // of color at the very edge, cool toward the light and warm away from it.
  const shadow = 0.56 * exp(-max(edge, 0) / 0.02) * (0.3 + 0.7 * max(0.6 * nx - 0.8 * ny, 0))
  const line = smoothstep(0.0062, 0.0012, depth)
  const body = 1.15 - 0.8 * near * (1 - near) * (0.35 + 0.65 * toward) + 0.55 * near * away * away
  const shine = line * (0.07 + 0.9 * toward * toward + 0.3 * away * away * away) + 0.07 * near * near * toward
  const fringe = 0.09 * near * near * near
  r = mix(r * (1 - shadow), r * body + 0.022 + shine + fringe * away, cover)
  g = mix(g * (1 - shadow), g * body + 0.024 + shine + 0.25 * fringe * (toward + away), cover)
  b = mix(b * (1 - 0.85 * shadow), b * body + 0.032 + shine * 1.03 + fringe * toward, cover)

  // Film: bright glass rolls off instead of clipping. Calm behind the chat and under the list
  // of sessions, a little dark in the corners, and a grain too fine to see keeps the smooth
  // dark from banding.
  r = 1 - exp(-1.5 * r)
  g = 1 - exp(-1.5 * g)
  b = 1 - exp(-1.5 * b)
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.865, 0.8, u)
  const calm = (1 - 0.72 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const fx = u - 0.5
  const fy = y - 0.5
  const frame = calm * (1 - 0.3 * (fx * fx + fy * fy))
  const speck = (fract(sin(p.point.x * 12.9898 + p.point.y * 78.233) * 43758.5453) - 0.5) * 0.008
  return vec4(clamp(r * frame + speck, 0, 1), clamp(g * frame + speck, 0, 1), clamp(b * frame + speck, 0, 1), 1)
})

export default shader({ fps: 30, passes: [set, field, glass] })

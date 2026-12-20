// Pixel Camp Live. A campsite at night in pixel art: a fire in a ring of stones with a log to sit
// on, a tent lit from inside, a lantern on a post, tall pines with an owl in one, a lake under a
// full moon, mountains, and a sky full of stars. The fire lights the camp and flickers, sparks
// climb into the dark, the stars twinkle, the moon's light shivers on the water, the owl blinks,
// and fireflies wander through the grass. A pointer draws the fireflies' light and stirs the fire,
// and a press makes it flare and throws up a shower of sparks.
// One buffer and a picture. "camp" is everything that holds still, drawn once on a grid 160 rows
// tall and kept. The picture reads it where it stands, which costs almost nothing, and adds what
// moves.
import { abs, buffer, clamp, floor, fract, max, min, picture, pointers, shader, sin, size, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// The camp is this many squares tall. The grass comes up to GROUND, and the lake lies behind it
// as far as SHORE.
const ROWS = 160
const GROUND = 40
const SHORE = 56
// Where things stand, as shares of the window's width: beside the chat, not behind it.
const FIRE_AT = 0.265
const TENT_AT = 0.865
const MOON_AT = 0.6

const camp: Buffer = buffer({ scale: 1, once: true, filter: 'nearest' }, (p): vec4 => {
  const px = size.y / ROWS
  const gx = floor((p.uv.x * size.x) / px)
  const gy = floor((p.uv.y * size.y) / px)
  const cols = size.x / px
  const fx = floor(cols * FIRE_AT)
  const tx = floor(cols * TENT_AT)
  const mx = floor(cols * MOON_AT)

  let r = 0
  let g = 0
  let b = 0
  const put = (on: boolean, cr: number, cg: number, cb: number) => {
    r = on ? cr : r
    g = on ? cg : g
    b = on ? cb : b
  }
  const box = (x0: number, y0: number, x1: number, y1: number) => gx >= x0 && gx < x1 && gy >= y0 && gy < y1

  // The sky, darker toward the top, in bands as pixel skies are; stars; and the moon.
  const band = floor((gy - SHORE) / 13)
  r = 0.05 + 0.012 * (8 - band)
  g = 0.07 + 0.02 * (8 - band)
  b = 0.17 + 0.028 * (8 - band)
  const star = hash(gx + 11, gy + 5)
  put(star > 0.9935 && gy > 70, 0.75, 0.8, 0.95)
  put(star > 0.9985 && gy > 70, 1, 1, 0.95)
  const moon = (gx - mx) * (gx - mx) + (gy - 128) * (gy - 128)
  put(moon < 92, 0.97, 0.95, 0.82)
  put(moon < 92 && ((gx - mx + 3) * (gx - mx + 3) + (gy - 131) * (gy - 131) < 5 || (gx - mx - 4) * (gx - mx - 4) + (gy - 125) * (gy - 125) < 3 || (gx - mx - 1) * (gx - mx - 1) + (gy - 133) * (gy - 133) < 2), 0.84, 0.82, 0.72)

  // Two ranges of mountains, the near one with snow on its peaks, and a line of pines on the far shore.
  const far = 104 - 52 * abs(fract(gx / 150 + 0.15) - 0.5) - 14 * abs(fract(gx / 41 + 0.4) - 0.5)
  put(gy < far, 0.13, 0.17, 0.31)
  const ridge = 98 - 64 * abs(fract(gx / 104 + 0.62) - 0.5) - 10 * abs(fract(gx / 23) - 0.5)
  put(gy < ridge, 0.09, 0.12, 0.23)
  put(gy < ridge && gy > ridge - 4 - (hash(gx, 2) > 0.5 ? 2 : 0) && ridge > 88, 0.4, 0.46, 0.62)
  const plot = floor(gx / 11)
  const tip = SHORE + 9 + floor(13 * hash(plot, 21))
  put(gy >= SHORE && gy < tip && abs(fract(gx / 11) * 11 - 5) * 2.2 < tip - gy + (fract((gy - SHORE) / 4) < 0.5 ? 1.5 : 0), 0.04, 0.085, 0.1)

  // The lake, with ripples, and the grass in front of it with tufts and a bare patch round the fire.
  put(gy < SHORE, 0.07, 0.11, 0.23)
  put(gy < SHORE && gy >= GROUND && fract((gy + 1) / 4) < 0.26 && hash(floor(gx / 7), gy) > 0.45, 0.11, 0.16, 0.3)
  put(gy < GROUND, 0.07, 0.15, 0.1)
  put(gy < GROUND && hash(gx, floor(gy / 2)) > 0.8, 0.1, 0.2, 0.12)
  put(gy >= GROUND - 2 && gy < GROUND + (hash(gx, 3) > 0.62 ? 2 : 0) && gy < GROUND + 2, 0.09, 0.19, 0.12)
  const dxF = gx - fx
  const patch = (dxF * dxF) / 1700 + ((gy - 30) * (gy - 30)) / 130
  put(gy < GROUND && patch < 1, 0.24, 0.17, 0.11)
  put(gy < GROUND && patch < 1 && hash(gx + 3, gy + 8) > 0.84, 0.3, 0.21, 0.14)

  // A tall pine: a trunk and tiers of dark branches, drawn from the foot up.
  const pine = (cx: number, foot: number, tall: number, wide: number) => {
    const up = gy - foot
    const tier = floor(up / 14)
    const within = up - tier * 14
    const reach = (wide - (wide - 3) * (up / tall)) * (1 - within / 22)
    const isTree = up >= 8 && up < tall && abs(gx - cx) <= reach
    put(box(cx - 2, foot, cx + 2, foot + 12), 0.2, 0.12, 0.08)
    put(isTree, 0.05, 0.14, 0.11)
    put(isTree && hash(gx + cx, gy) > 0.72, 0.08, 0.2, 0.15)
    put(isTree && within < 2, 0.03, 0.09, 0.08)
  }
  pine(20, 34, 118, 21)
  pine(floor(cols) - 12, 36, 104, 19)
  pine(tx - 44, 39, 62, 12)

  // An owl on a branch of the pine at the left: a round body, ear tufts, and a pale front.
  const ox = 37
  put(box(24, 96, 46, 98), 0.2, 0.12, 0.08)
  const owl = ((gx - ox) * (gx - ox)) / 26 + ((gy - 104) * (gy - 104)) / 44 < 1
  put(owl || box(ox - 5, 109, ox - 3, 112) || box(ox + 3, 109, ox + 5, 112), 0.42, 0.3, 0.2)
  put(owl && gy < 104 && abs(gx - ox) < 3, 0.66, 0.54, 0.38)
  put(box(ox - 1, 104, ox + 1, 106), 0.9, 0.62, 0.2)

  // The tent: two orange faces, a dark seam, and a doorway lit from inside.
  const dxT = gx - tx
  const slope = 82 - abs(dxT) * 1.4
  const isTent = gy >= GROUND - 2 && gy < slope
  put(isTent, 0.6, 0.27, 0.12)
  put(isTent && dxT < 0, 0.76, 0.38, 0.15)
  put(isTent && fract((gy + abs(dxT) * 1.4) / 9) < 0.12, 0.5, 0.22, 0.1)
  const isDoor = gy >= GROUND - 2 && gy < 68 - abs(dxT + 3) * 2.6
  put(isDoor, 1, 0.84, 0.46)
  put(isDoor && abs(dxT + 3) < 1, 0.82, 0.5, 0.2)
  put(box(tx - 1, 80, tx + 1, 86), 0.3, 0.2, 0.14)
  // Its ropes, pegged out to each side.
  put(gy >= GROUND - 2 && gy < 60 && abs(abs(dxT) - 31 - (60 - gy) * 0.52) < 0.6, 0.6, 0.55, 0.45)

  // A lantern on a post, a pack, and a kettle by the tent.
  const post = tx - 40
  put(box(post, GROUND - 3, post + 2, 64), 0.3, 0.2, 0.14)
  put(box(post - 5, 62, post + 2, 64), 0.3, 0.2, 0.14)
  put(box(post - 6, 52, post - 1, 62), 0.2, 0.2, 0.22)
  put(box(post - 5, 54, post - 2, 60), 1, 0.86, 0.5)
  const pack = tx + 36
  put(box(pack - 6, GROUND - 4, pack + 6, GROUND + 9) && !(gy > GROUND + 6 && abs(gx - pack + 0.5) > 4), 0.2, 0.4, 0.52)
  put(box(pack - 4, GROUND - 2, pack + 4, GROUND + 3), 0.28, 0.52, 0.64)
  put(box(pack - 6, GROUND + 4, pack + 6, GROUND + 5), 0.92, 0.82, 0.55)

  // The fire's place: a ring of stones, crossed logs, a log to sit on with a mug, and a stick with
  // a marshmallow propped toward the flames.
  const stone = (cx: number, cy: number, wide: number) => {
    const on = ((gx - cx) * (gx - cx)) / (wide * wide) + ((gy - cy) * (gy - cy)) / 5 < 1
    put(on, 0.46, 0.45, 0.47)
    put(on && gy > cy, 0.6, 0.59, 0.6)
  }
  put(box(fx - 11, 30, fx + 11, 33) || box(fx - 8, 33, fx + 9, 35), 0.3, 0.17, 0.09)
  put(box(fx - 11, 30, fx - 9, 33) || box(fx + 9, 30, fx + 11, 33), 0.62, 0.42, 0.24)
  stone(fx - 15, 29, 4)
  stone(fx - 8, 27, 4)
  stone(fx, 26, 4)
  stone(fx + 8, 27, 4)
  stone(fx + 15, 29, 4)
  const seat = fx + 38
  put(box(seat - 15, 27, seat + 15, 35), 0.36, 0.22, 0.13)
  put(box(seat - 15, 33, seat + 15, 35), 0.46, 0.29, 0.17)
  put(box(seat - 15, 27, seat - 12, 35), 0.66, 0.47, 0.28)
  put(box(seat - 14, 29, seat - 13, 33), 0.46, 0.29, 0.17)
  put(box(seat + 4, 35, seat + 10, 41) || box(seat + 10, 37, seat + 12, 40), 0.78, 0.2, 0.2)
  put(box(seat + 4, 40, seat + 10, 41), 0.95, 0.92, 0.86)
  const stick = gy >= 33 && gy < 50 && abs(gx - (seat - 16 - (gy - 33) * 0.9)) < 0.6
  put(stick, 0.5, 0.36, 0.22)
  put(box(seat - 33, 49, seat - 29, 53), 0.98, 0.96, 0.9)

  return vec4(r, g, b, 1)
})

const night = picture(p => {
  const px = size.y / ROWS
  const gx = floor(p.point.x / px)
  const gy = floor(p.point.y / px)
  const cols = size.x / px
  const fx = floor(cols * FIRE_AT)
  const tx = floor(cols * TENT_AT)
  const mx = floor(cols * MOON_AT)

  const still = camp.sample(vec2(p.point.x / size.x, p.point.y / size.y))
  let r = still.x
  let g = still.y
  let b = still.z

  // What the pointers do: stir the fire and draw the fireflies' light, and on a press, flare.
  let near = 0
  let flash = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const dx = (p.point.x - finger.at.x) / px
    const dy = (p.point.y - finger.at.y) / px
    const reach = max(1 - (dx * dx + dy * dy) / 2400, 0)
    near = max(near, here * reach * reach)
    flash = max(flash, finger.down * max(1 - finger.age / 1.1, 0))
  }

  // Stars twinkle, each at a pace of its own, and the moon's light shivers on the lake.
  const mdx = gx - mx
  const mdy = gy - 128
  const isSky = gy >= 70 && still.x > 0.74 && still.z > 0.9 && mdx * mdx + mdy * mdy > 100
  const twinkle = 0.62 + 0.38 * sin(time * (0.8 + 2.4 * hash(gx, gy)) + gx * 0.7)
  r = isSky ? r * twinkle : r
  g = isSky ? g * twinkle : g
  b = isSky ? b * twinkle : b
  const onLake = gy >= GROUND + 2 && gy < SHORE && still.z > 0.2 && still.x < 0.14
  const glint = onLake && fract(gy / 2) < 0.4 && abs(gx - mx + 2 * sin(gy * 1.7 + time * 1.3)) < 2 + (SHORE - gy) * 0.4 && hash(floor(gx / 3) + floor(time * 3), gy) > 0.4
  r = glint ? 0.42 : r
  g = glint ? 0.48 : g
  b = glint ? 0.62 : b

  // The fire. Each column of flame has a height of its own that changes ten times a second,
  // tallest in the middle; it is pale at the heart, orange around it, and red at the tips.
  const dxF = gx - fx
  const adx = abs(dxF)
  const beat = floor(time * 10)
  const lean = 1 - (dxF / 12) * (dxF / 12)
  const tall = 4 + (17 + 12 * max(near, flash)) * lean * (0.5 + 0.5 * hash(gx + 3, beat)) + 5 * hash(gx + 41, floor(time * 6))
  const rise = gy - 33
  const part = rise / tall
  const isFlame = rise >= 0 && part < 1 && lean > 0
  const heart = part < 0.34 && adx < 5
  r = isFlame ? 1 : r
  g = isFlame ? (heart ? 0.94 : part < 0.62 ? 0.62 : 0.26) : g
  b = isFlame ? (heart ? 0.58 : part < 0.62 ? 0.13 : 0.07) : b
  // Sparks climb, drifting a little, and thin out as they go; a press sends up many more.
  const drift = gx + floor(2.5 * sin(gy * 0.11 + time * 0.8))
  const climb = gy - 40
  const isSpark = !isFlame && climb > 0 && climb < 82 && abs(drift - fx) < 7 + climb * 0.14 && hash(drift + 7, floor(gy - time * 22)) > 0.992 - 0.03 * flash - climb * 0.00006
  r = isSpark ? 1 : r
  g = isSpark ? 0.74 - climb * 0.004 : g
  b = isSpark ? 0.3 - climb * 0.003 : b

  // The fire's light on everything near it, which flickers; the tent and the lantern glow on
  // their own, and the lantern's flame wavers.
  const flicker = 0.8 + 0.12 * sin(time * 11.3) + 0.08 * sin(time * 23.7 + 1) + 0.6 * flash
  const fdy = gy - 40
  const fire = flicker / (1 + (dxF * dxF * 0.55 + fdy * fdy) / 1100)
  const dxT = gx - tx
  const isDoor = gy >= GROUND - 2 && gy < 68 - abs(dxT + 3) * 2.6
  const tdy = gy - 52
  const tent = (0.9 + 0.1 * sin(time * 1.7)) / (1 + (dxT * dxT + tdy * tdy) / 520)
  const post = tx - 40
  const ldx = gx - post + 3
  const ldy = gy - 57
  const lamp = (0.85 + 0.15 * hash(beat, 4)) / (1 + (ldx * ldx + ldy * ldy) / 150)
  const isOwn = isFlame || isSpark || isDoor
  const warm = fire * 1.45 + tent * 0.3 + lamp * 0.8 + near * 0.5
  r = isOwn ? r : min(r * (1 + 1.5 * warm) + 0.02 * warm, 1)
  g = isOwn ? g : min(g * (1 + 0.85 * warm) + 0.008 * warm, 1)
  b = isOwn ? b : min(b * (1 + 0.22 * warm), 1)

  // The owl blinks, slowly, and looks toward a pointer that comes close.
  const ox = 37
  const lid = fract(time / 5.3) > 0.96 ? 1 : 0
  const isEye = abs(abs(gx - ox + 0.5) - 2.5) < 1.2 && gy >= 106 && gy < 109
  const isPupil = abs(abs(gx - ox + 0.5) - 2.5) < 0.6 && gy >= 107 && gy < 108
  r = isEye ? (lid > 0.5 ? 0.42 : isPupil ? 0.08 : 0.98) : r
  g = isEye ? (lid > 0.5 ? 0.3 : isPupil ? 0.06 : 0.86) : g
  b = isEye ? (lid > 0.5 ? 0.2 : isPupil ? 0.05 : 0.36) : b

  // Fireflies in the grass and over the water: one to a patch, wandering, blinking on and off.
  let glow = 0
  if (gy < 104 && gy > 8) {
    const patchX = floor(gx / 26)
    const patchY = floor(gy / 24)
    const pick = hash(patchX + 5, patchY + 31)
    const cx = patchX * 26 + 13 + floor(8 * sin(time * (0.3 + 0.3 * pick) + pick * 40) + 0.5)
    const cy = patchY * 24 + 12 + floor(6 * sin(time * (0.24 + 0.2 * pick) + pick * 71) + 0.5)
    const far = abs(gx - cx) + abs(gy - cy)
    const lit = pick > 0.3 ? clamp(sin(time * (1 + pick) + pick * 20) * 1.6 + 1.3 * near + flash, 0, 1) : 0
    const isFly = far < 0.5 && lit > 0.25
    r = isFly ? 0.86 : r
    g = isFly ? 1 : g
    b = isFly ? 0.45 : b
    const halo = isFly ? 0 : max(1 - far / 4.5, 0)
    glow = halo * halo * lit
  }

  // A shooting star now and then, high up.
  const run = fract(time / 13)
  const sx = cols * 0.3 + run * 11 * cols * 0.5
  const sy = 150 - run * 11 * 26
  const along = (gx - sx) * 0.9 + (sy - gy) * 0.44
  const off = abs((gx - sx) * 0.44 - (sy - gy) * 0.9)
  const isTrail = run < 0.09 && gy > 100 && off < 0.9 && along < 0 && along > -16
  r = isTrail ? min(r + 0.9 + along * 0.05, 1) : r
  g = isTrail ? min(g + 0.9 + along * 0.05, 1) : g
  b = isTrail ? min(b + 0.85 + along * 0.045, 1) : b

  // The moon's halo, and the corners fall away a little.
  const halo = 0.16 / (1 + (mdx * mdx + mdy * mdy) / 260)
  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const frame = 1 - 0.5 * (ex * ex + ey * ey)
  return vec4(min(r + halo * 0.8 + glow * 0.5, 1) * frame, min(g + halo * 0.85 + glow * 0.62, 1) * frame, min(b + halo + glow * 0.2, 1) * frame, 1)
})

export default shader({ fps: 30, passes: [camp, night] })

// Seoul Live. Seoul at night from across the Han River: Lotte World Tower with its split lantern
// top, the gold 63 Building, and N Seoul Tower on Namsan slowly changing colour, over three depths
// of apartment blocks and offices with windows that come on and go off. A bridge crosses in front
// with traffic and rainbow jets falling from its side, and the whole city lies mirrored in the
// water. Every pointer wakes the windows near it and ripples the river; a press sends a wave of
// light out through the city.
// One pass, plain numbers. The river is the same city read upside down through a ripple, so a
// pixel of water costs the same as a pixel of sky.
import { abs, clamp, exp, floor, fract, max, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const seoul = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y
  const horizon = h * 0.33
  const below = horizon - y
  const water = below > 0 ? 1 : 0

  // What the pointers add here: light for windows nearby, a press's wave, and ripples.
  let near = 0
  let wave = 0
  let wobble = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d = sqrt(dx * dx + dy * dy)
    near = max(near, here * exp(-(d * d) / 40000))
    wave = max(wave, finger.down * exp(-finger.age * 1.1) * clamp(1 - abs(d - finger.age * 520) / 70, 0, 1))
    wobble = wobble + here * (0.6 + 0.4 * finger.down) * sin(d / 9 - time * 5) * exp(-d / 160)
  }

  // Where to look in the city: straight at it above the bank, and upside down through the
  // ripples below it. v is the height above the bank.
  const sx = x + water * (wobble * 6 + 2.5 * sin(y * 0.31 + time * 1.4) + 5 * (below / horizon) * sin(y * 0.11 - time * 0.8))
  const v = water > 0.5 ? below * 1.7 : -below
  const up = v / (h - horizon)

  // The sky: near black overhead, violet haze low down where the city lights it.
  const haze = exp(-up * 3.2)
  let red = 0.016 + 0.24 * haze
  let green = 0.03 + 0.14 * haze
  let blue = 0.095 + 0.31 * haze
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  // A few stars high up, and a crescent moon.
  const sc = floor(sx / 52)
  const sr = floor(v / 52)
  const sp = hash(sc + 1, sr + 5)
  const sdx = sx - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 52
  const sdy = v - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 52
  const star = (sp > 0.72 ? 1 : 0) * clamp(up * 2 - 0.7, 0, 1) * clamp(1.2 - sqrt(sdx * sdx + sdy * sdy), 0, 1) * (0.6 + 0.3 * sin(time * (0.4 + sp) + 60 * sp))
  const mdx = sx - w * 0.62
  const mdy = v - h * 0.6
  const mr = h * 0.026
  const md = sqrt(mdx * mdx + mdy * mdy)
  const bite = sqrt((mdx - mr * 0.5) * (mdx - mr * 0.5) + (mdy - mr * 0.25) * (mdy - mr * 0.25))
  const moon = clamp(mr - md + 0.5, 0, 1) * clamp(bite - mr * 0.92 + 0.5, 0, 1)
  const moonGlow = 0.1 * exp(-md / (mr * 3))
  paint(0.98, 0.95, 0.84, moon)
  red = red + star * 0.9 + moonGlow
  green = green + star * 0.9 + moonGlow
  blue = blue + star + moonGlow * 1.2

  // Far mountains, then Namsan, wooded and dark, in front of them.
  const ridge = h * (0.15 + 0.045 * sin(sx * 0.0041 + 1) + 0.02 * sin(sx * 0.0113 + 3) + 0.008 * sin(sx * 0.031))
  paint(0.075, 0.07, 0.17, clamp(ridge - v + 0.5, 0, 1))
  const nx = (sx - w * 0.25) / (w * 0.13)
  const namsan = h * 0.27 * exp(-nx * nx)
  paint(0.025, 0.05, 0.07, clamp(namsan - v + 0.5, 0, 1))

  // N Seoul Tower on the top of Namsan: a slim concrete shaft, a pod of stacked decks, and a
  // banded mast. Its lighting drifts between blue, green and violet.
  const nT = h * 0.27
  const tu = (sx - w * 0.25) / nT
  const tv = (v - h * 0.262) / nT
  if (abs(tu) < 0.5 && tv > -0.05 && tv < 1.1) {
    const turn = time * 0.06
    const cr = 0.3 + 0.3 * sin(turn * 6.283)
    const cg = 0.62 + 0.3 * sin(turn * 6.283 + 2.1)
    const cb = 0.9 + 0.1 * sin(turn * 6.283 + 4.2)
    const half = tv < 0.5 ? 0.024 - 0.006 * tv
      : tv < 0.53 ? 0.05 : tv < 0.6 ? 0.078 : tv < 0.63 ? 0.06 : tv < 0.66 ? 0.04
      : 0.013 * (1 - 0.75 * (tv - 0.66) / 0.34)
    const cover = (tv > 0 && tv < 1 ? 1 : 0) * clamp((half - abs(tu)) * nT + 0.5, 0, 1)
    const round = 1 - 0.45 * abs(tu) / half
    const band = fract(tv * 22) < 0.5 ? 1 : 0
    const windows = tv > 0.55 && tv < 0.585 ? 1 : 0
    const isPod = tv > 0.5 && tv < 0.66 ? 1 : 0
    const isMast = tv > 0.66 ? 1 : 0
    // The shaft takes the colour of its lights; the pod is dark with one bright ring of windows.
    const sr0 = mix(mix((0.2 + 0.6 * cr) * round, 0.1 + 0.3 * cr, isPod), mix(0.62, 0.7, band) * 0.8, isMast)
    const sg0 = mix(mix((0.2 + 0.6 * cg) * round, 0.12 + 0.3 * cg, isPod), mix(0.1, 0.7, band) * 0.8, isMast)
    const sb0 = mix(mix((0.2 + 0.6 * cb) * round, 0.18 + 0.3 * cb, isPod), mix(0.1, 0.74, band) * 0.8, isMast)
    paint(mix(sr0, 1, windows), mix(sg0, 0.9, windows), mix(sb0, 0.7, windows), cover)
    const halo = 0.22 * exp(-(tu * tu + (tv - 0.55) * (tv - 0.55) * 0.25) / 0.012) * (1 - cover)
    const beacon = clamp(1 - (tu * tu + (tv - 1.01) * (tv - 1.01)) * 6000, 0, 1) * (0.5 + 0.5 * sin(time * 2.4))
    red = red + halo * cr + beacon
    green = green + halo * cg + beacon * 0.15
    blue = blue + halo * cb + beacon * 0.1
  }

  // One depth of city: a row of buildings in slots this many points wide. Each has a width,
  // height and kind of its own: apartment blocks with a grid of separate panes, offices with
  // whole floors lit, and glass towers with thin ribs. Some carry a narrower crown, and a red
  // lamp that pulses on the roof.
  const row = (slot: number, low: number, range: number, seed: number, far: number, win: number) => {
    const c = floor(sx / slot)
    const pick = hash(c, seed)
    const a = fract(pick * 13.7)
    const b = fract(pick * 47.3)
    const wide = 0.56 + 0.4 * a
    const bu = (fract(sx / slot) - (1 - wide) * b) / wide
    const tall = h * (low + range * pick * pick)
    const crown = b > 0.55 ? tall * 0.13 : 0
    if ((bu > 0 && bu < 1 && v < tall) || (bu > 0.3 && bu < 0.7 && v < tall + crown)) {
      const across = bu * wide * slot
      const wx = floor(across / win)
      const wy = floor(v / (win * 1.45))
      const fx = fract(across / win)
      const fy = fract(v / (win * 1.45))
      const lit = hash(wx + c * 17, wy + seed)
      // Now and then a window changes its mind, each at a time of its own.
      const now = fract(lit + 0.37 * floor(time * 0.04 + lit * 9))
      const need = 0.6 - 0.35 * near - 0.6 * wave
      const pane = fx > 0.2 && fx < 0.8 && fy > 0.22 && fy < 0.75 ? 1 : 0
      const wholeFloor = fract(wy * 0.618 + pick * 7) > 0.45 && fy > 0.3 && fy < 0.72 ? 1 : 0
      const glow = a < 0.45 ? (now > need ? pane : 0)
        : a < 0.75 ? (now > need - 0.35 ? wholeFloor * (0.45 + 0.55 * now) : 0)
        : (fx < 0.16 ? 0.14 : 0) + (now > need + 0.2 ? pane * 0.9 : 0)
      const warm = fract(pick * 91.1) > 0.4 ? 1 : 0
      const lightSide = bu < 0.08 ? 1.5 : 1
      const bright = glow * (0.72 - 0.25 * far)
      red = mix(0.028, 0.085, far) * lightSide + bright * mix(0.62, 1, warm)
      green = mix(0.034, 0.09, far) * lightSide + bright * mix(0.84, 0.8, warm)
      blue = mix(0.075, 0.19, far) * lightSide + bright * mix(1, 0.48, warm)
    }
    const lx = (bu - 0.5) * wide * slot
    const ly = v - tall - crown - 3
    const lamp = (pick > 0.5 ? 1 : 0) * clamp(1 - (lx * lx + ly * ly) / 12, 0, 1) * (0.5 + 0.5 * sin(time * 2.2 + pick * 40)) * (1 - 0.5 * far)
    red = red + lamp
    green = green + lamp * 0.12
    blue = blue + lamp * 0.1
  }
  row(44, 0.07, 0.2, 11, 1, 4.5)
  row(84, 0.07, 0.27, 29, 0.45, 6.5)

  // The 63 Building: a gold mirror slab whose foot flares out. Two faces meet at a fold left of
  // the middle; the left one catches the light and carries a bright streak.
  const gT = h * 0.42
  const gu = (sx - w * 0.47) / gT
  const gv = v / gT
  if (abs(gu) < 0.2 && gv < 1.05) {
    const flare = clamp(1 - gv / 0.6, 0, 1)
    const half = 0.088 + 0.11 * flare * flare
    const body = gv < 1 ? clamp((half - abs(gu)) * gT + 0.5, 0, 1) : abs(gu) < 0.045 && gv < 1.035 ? 1 : 0
    const shine = gu < -0.015 ? 1 : 0.5
    const mullion = fract((gu * gT) / 5) < 0.25 ? 0.84 : 1
    const floorLine = fract(gv * 63) < 0.22 ? 0.82 : 1
    const streak = exp(-((gu + 0.06) * (gu + 0.06)) / 0.00025) * (0.5 + 0.5 * gv)
    const lit = hash(floor((gu * gT) / 5) + 40, floor(gv * 63) + 9)
    const pane = lit > 0.95 - 0.3 * near - 0.6 * wave ? 0.5 : 0
    const face = mullion * floorLine * (0.55 + 0.45 * gv)
    paint((0.4 * shine + 0.5 * streak) * face + pane, (0.28 * shine + 0.4 * streak) * face + pane * 0.85, (0.075 * shine + 0.16 * streak) * face + pane * 0.5, body)
  }

  // Lotte World Tower: a slender taper with a gentle curve, a seam of light down its middle,
  // belts at its plant floors, and a top that splits into two tips around an open lantern.
  // Light drifts slowly up its glass.
  const lT = h * 0.61
  const lu = (sx - w * 0.8) / lT
  const lv = v / lT
  if (abs(lu) < 0.12 && lv < 1.1) {
    const half = 0.074 * (1 - 0.74 * lv) * (1 + 0.5 * lv * (1 - lv))
    const slit = lv > 0.9 ? 0.003 + 0.2 * (lv - 0.9) : -1
    const body = (lv < (lu < 0 ? 1 : 0.985) && abs(lu) > slit ? 1 : 0) * clamp((half - abs(lu)) * lT + 0.5, 0, 1)
    const side = lu / half
    const sheen = 0.78 - 0.3 * side
    const floorLine = fract(lv * 123) < 0.3 ? 0.8 : 1
    const belt = fract(lv * 5 + 0.1) < 0.03 ? 1 : 0
    const seam = abs(lu) < 0.003 ? 1 : 0
    const rim = abs(side) > 0.88 ? 1 : 0
    const flow = 0.5 + 0.5 * sin(lv * 26 - time * 1.1)
    const top = smoothstep(0.84, 0.98, lv)
    const lit = hash(floor((lu * lT) / 5) + 80, floor(lv * 123))
    const pane = lit > 0.88 - 0.3 * near - 0.6 * wave ? 0.45 : 0
    const glass = sheen * floorLine * (1 - 0.5 * belt)
    const light = seam * 0.8 + rim * 0.5 + flow * 0.07 + top * 0.6 + belt * 0.25
    paint(0.07 * glass + light * 0.7 + pane, 0.11 * glass + light * 0.85 + pane * 0.85, 0.19 * glass + light + pane * 0.6, body)
    const lantern = 0.3 * exp(-(lu * lu + (lv - 0.96) * (lv - 0.96)) / 0.0035) * (1 - body)
    red = red + lantern * 0.7
    green = green + lantern * 0.85
    blue = blue + lantern
  }

  row(128, 0.035, 0.12, 53, 0, 9)

  // The bridge in front: piers, a deck with lamps and traffic, and rainbow jets falling from
  // its side into the river.
  const deck = h * 0.055
  if (v < deck + 18) {
    const span = smoothstep(0.1, 0.2, sx / w) * (1 - smoothstep(0.8, 0.9, sx / w))
    // The spray hides what stands behind the bridge.
    paint(0.03, 0.04, 0.09, v < deck ? 0.75 : 0)
    const pier = v < deck && abs(fract(sx / (w * 0.12) + 0.5) - 0.5) < 0.045 ? 1 : 0
    paint(0.07, 0.08, 0.14, pier)
    const k = floor(sx / 6)
    const jet = v < deck ? span * (0.3 + 0.7 * fract(k * 0.618)) * (0.55 + 0.45 * sin(v * 0.9 + time * 9 + k * 2.4)) * (0.4 + 0.6 * v / deck) : 0
    const hue = (sx * 0.004 + time * 0.12) * 6.283
    red = red + jet * (0.5 + 0.5 * sin(hue)) * 0.75
    green = green + jet * (0.5 + 0.5 * sin(hue + 2.094)) * 0.75
    blue = blue + jet * (0.5 + 0.5 * sin(hue + 4.189)) * 0.75
    const slab = v > deck - h * 0.009 && v < deck + h * 0.004 ? 1 : 0
    paint(0.13, 0.14, 0.21, slab)
    // Headlights one way, tail lights the other.
    const road = v > deck + h * 0.004 && v < deck + h * 0.004 + 2.5 ? 1 : 0
    const white = road * (fract(sx / 90 - time * 0.4) < 0.05 ? 1 : 0)
    const tail = road * (fract(sx / 130 + time * 0.3) < 0.04 ? 1 : 0)
    const px = (fract(sx / 74) - 0.5) * 74
    const py = v - deck - 10
    const post = clamp(1 - (px * px + py * py) / 18, 0, 1)
    red = red + white + tail + post
    green = green + white * 0.95 + tail * 0.15 + post * 0.82
    blue = blue + white * 0.85 + tail * 0.1 + post * 0.5
  }

  // The river: the reflection dims, breaks into bands, and fades toward the viewer.
  if (water > 0.5) {
    const band = 0.7 + 0.3 * sin(y * 0.8 + time * 1.9 + 2 * sin(x * 0.012 + time * 0.3))
    const keep = 0.62 * band * (1 - 0.35 * below / horizon)
    const lift = wobble * 0.03 + wave * 0.08
    red = red * keep + 0.012 + lift
    green = green * keep + 0.02 + lift
    blue = blue * keep + 0.055 + lift * 1.2
  }
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [seoul] })

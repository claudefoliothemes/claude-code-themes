// Tokyo Live. Tokyo at dusk from across the bay: Tokyo Tower glowing orange through its lattice,
// the Skytree in pale blue with a light circling its decks, and Mt. Fuji a dark cone against the
// last of the sunset, over three depths of towers whose windows come on and go off and whose
// roofs pulse with red lamps. Rainbow Bridge crosses in front, its cable lights drifting between
// white, green and coral, with traffic on its deck, and the whole city lies mirrored in the bay.
// Every pointer wakes the windows near it and ripples the water; a press sends a wave of light
// out through the city.
// One pass, plain numbers. The bay is the same city read upside down through a ripple, so a
// pixel of water costs the same as a pixel of sky.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const tokyo = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y
  const horizon = h * 0.31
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
    const fade = exp(-d / 160)
    near = max(near, here * fade)
    wave = max(wave, finger.down * exp(-finger.age * 1.1) * clamp(1 - abs(d - finger.age * 520) / 70, 0, 1))
    wobble = wobble + here * (0.6 + 0.4 * finger.down) * sin(d / 9 - time * 5) * fade
  }

  // Where to look in the city: straight at it above the shore, and upside down through the
  // ripples below it. v is the height above the shore.
  const sx = x + water * (wobble * 6 + 2.5 * sin(y * 0.31 + time * 1.4) + 5 * (below / horizon) * sin(y * 0.11 - time * 0.8))
  const v = water > 0.5 ? below * 1.7 : -below
  const up = v / (h - horizon)

  // The sky at dusk: the last orange low down, magenta above it, indigo overhead.
  const ember = exp(-up * 3.6)
  const dusk = exp(-up * 1.5)
  let red = 0.02 + 0.62 * ember + 0.16 * dusk
  let green = 0.022 + 0.24 * ember + 0.035 * dusk
  let blue = 0.085 + 0.1 * ember + 0.24 * dusk
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  // The first stars, high up.
  const sc = floor(sx / 52)
  const sr = floor(v / 52)
  const sp = hash(sc + 1, sr + 5)
  const sdx = sx - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 52
  const sdy = v - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 52
  const star = (sp > 0.74 ? 1 : 0) * clamp(up * 2 - 0.9, 0, 1) * clamp(1.2 - sqrt(sdx * sdx + sdy * sdy), 0, 1) * (0.6 + 0.3 * sin(time * (0.4 + sp) + 60 * sp))
  red = red + star * 0.9
  green = green + star * 0.9
  blue = blue + star

  // Mt. Fuji far off at the left: long hollow slopes to a small flat top, snow on the upper third.
  const fu = abs(sx - w * 0.085) / (w * 0.26)
  const slope = clamp(1 - fu, 0, 1)
  const fuji = h * 0.33 * min(slope * slope * (0.55 + 0.75 * slope), 0.97)
  const snowLine = h * 0.33 * (0.7 + 0.035 * sin(sx * 0.11) + 0.02 * sin(sx * 0.29))
  const onFuji = clamp(fuji - v + 0.5, 0, 1)
  const snow = v > snowLine ? 1 : 0
  paint(mix(0.1, 0.4, snow), mix(0.05, 0.27, snow), mix(0.14, 0.36, snow), onFuji)
  // Low hills along the rest of the far shore.
  const ridge = h * (0.035 + 0.012 * sin(sx * 0.006 + 2) + 0.006 * sin(sx * 0.019))
  paint(0.1, 0.06, 0.15, clamp(ridge - v + 0.5, 0, 1))

  // One depth of city: a row of buildings in slots this many points wide. Each has a width,
  // height and kind of its own: blocks with a grid of separate panes, offices with whole floors
  // lit, and glass towers with thin ribs. Some carry a narrower crown, and most a red lamp that
  // pulses on the roof, as every tall roof in Tokyo does.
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
      const need = 0.58 - 0.35 * near - 0.6 * wave
      const pane = fx > 0.2 && fx < 0.8 && fy > 0.22 && fy < 0.75 ? 1 : 0
      const wholeFloor = fract(wy * 0.618 + pick * 7) > 0.45 && fy > 0.3 && fy < 0.72 ? 1 : 0
      const glow = a < 0.35 ? (now > need ? pane : 0)
        : a < 0.7 ? (now > need - 0.35 ? wholeFloor * (0.45 + 0.55 * now) : 0)
        : (fx < 0.16 ? 0.14 : 0) + (now > need + 0.2 ? pane * 0.9 : 0)
      const warm = fract(pick * 91.1) > 0.5 ? 1 : 0
      const lightSide = bu < 0.08 ? 1.5 : 1
      const bright = glow * (0.72 - 0.25 * far)
      red = mix(0.04, 0.13, far) * lightSide + bright * mix(0.66, 1, warm)
      green = mix(0.035, 0.075, far) * lightSide + bright * mix(0.86, 0.8, warm)
      blue = mix(0.08, 0.19, far) * lightSide + bright * mix(1, 0.5, warm)
    }
    const lx = (bu - 0.5) * wide * slot
    const ly = v - tall - crown - 3
    const lamp = (pick > 0.3 ? 1 : 0) * clamp(1 - (lx * lx + ly * ly) / 12, 0, 1) * (0.5 + 0.5 * sin(time * 2.2 + pick * 40)) * (1 - 0.4 * far)
    red = red + lamp
    green = green + lamp * 0.12
    blue = blue + lamp * 0.1
  }
  row(44, 0.06, 0.18, 13, 1, 4.5)
  row(84, 0.07, 0.25, 31, 0.45, 6.5)

  // Tokyo Tower: four legs sweeping in from a wide foot over an arch, a main deck under the
  // middle, a small top deck, and an antenna. The lattice glows orange, paler in bands, and the
  // decks are lit white.
  const tT = h * 0.5
  const tu = (sx - w * 0.34) / tT
  const tv = v / tT
  if (abs(tu) < 0.2 && tv < 1.05) {
    const q = 1 - tv
    const half = tv > 0.8 ? 0.007 * (1 - 0.7 * (tv - 0.8) / 0.2)
      : tv > 0.735 && tv < 0.762 ? 0.022
      : tv > 0.43 && tv < 0.468 ? 0.052
      : 0.009 + 0.111 * q * q * (0.4 + 0.6 * q)
    const arch = tv < 0.13 ? 0.072 * (1 - (tv / 0.13) * (tv / 0.13)) : -1
    const body = (tv < 1 && abs(tu) > arch ? 1 : 0) * clamp((half - abs(tu)) * tT + 0.5, 0, 1)
    const un = tu / half
    const rows = tv * 30
    const cross = min(abs(fract(un * 1.5 + rows) - 0.5), abs(fract(un * 1.5 - rows) - 0.5)) < 0.1 ? 1 : 0
    const strut = max(max(cross, fract(rows) < 0.14 ? 1 : 0), max(abs(un) > 0.8 ? 1 : 0, abs(un) < 0.09 ? 1 : 0))
    const isDeck = (tv > 0.43 && tv < 0.468) || (tv > 0.735 && tv < 0.762) ? 1 : 0
    const pale = fract(tv * 3.5 + 0.2) < 0.5 ? 1 : 0
    const lattice = 0.4 + 0.6 * strut
    paint(mix(lattice, 1, isDeck), mix(lattice * mix(0.42, 0.66, pale), 0.93, isDeck), mix(lattice * mix(0.1, 0.36, pale), 0.75, isDeck), body)
    const halo = 0.26 * exp(-(tu * tu * 3 + (tv - 0.45) * (tv - 0.45) * 0.5) / 0.03) * (1 - body)
    const beacon = clamp(1 - (tu * tu + (tv - 1.005) * (tv - 1.005)) * 9000, 0, 1) * (0.5 + 0.5 * sin(time * 2.4))
    red = red + halo + beacon
    green = green + halo * 0.42 + beacon * 0.15
    blue = blue + halo * 0.1 + beacon * 0.1
  }

  // The Skytree: a slim mast on a wider foot, two decks that flare upward, and a long antenna.
  // It is lit pale blue, with a white light circling each deck.
  const kT = h * 0.64
  const ku = (sx - w * 0.83) / kT
  const kv = v / kT
  if (abs(ku) < 0.12 && kv < 1.05) {
    const foot = clamp(1 - kv / 0.55, 0, 1)
    const half = kv < 0.55 ? 0.016 + 0.02 * foot * foot
      : kv < 0.588 ? 0.024 + 0.4 * (kv - 0.55)
      : kv < 0.6 ? 0.034
      : kv < 0.7 ? 0.012
      : kv < 0.722 ? 0.016 + 0.3 * (kv - 0.7)
      : kv < 0.78 ? 0.008
      : 0.005 * (1 - 0.6 * (kv - 0.78) / 0.22)
    const body = (kv < 1 ? 1 : 0) * clamp((half - abs(ku)) * kT + 0.5, 0, 1)
    const un = ku / half
    const round = 1 - 0.5 * abs(un)
    const weave = min(abs(fract(un * 1 + kv * 70) - 0.5), abs(fract(un * 1 - kv * 70) - 0.5)) < 0.12 ? 1 : 0.72
    const isDeck = (kv > 0.55 && kv < 0.6) || (kv > 0.7 && kv < 0.722) ? 1 : 0
    const turning = exp(-(un - sin(time * 0.9)) * (un - sin(time * 0.9)) * 5)
    const mast = round * weave
    paint(mix(0.34 * mast, 0.5 + 0.5 * turning, isDeck), mix(0.56 * mast, 0.6 + 0.4 * turning, isDeck), mix(0.92 * mast, 0.8 + 0.2 * turning, isDeck), body)
    const halo = 0.2 * exp(-(ku * ku * 4 + (kv - 0.6) * (kv - 0.6) * 0.4) / 0.02) * (1 - body)
    const beacon = clamp(1 - (ku * ku + (kv - 1.003) * (kv - 1.003)) * 12000, 0, 1) * (0.5 + 0.5 * sin(time * 2.4 + 2))
    red = red + halo * 0.35 + beacon
    green = green + halo * 0.6 + beacon * 0.15
    blue = blue + halo + beacon * 0.1
  }

  row(128, 0.035, 0.11, 59, 0, 9)

  // Rainbow Bridge in front: a double deck on piers, two white towers, a main cable that sags
  // between them and falls away to each shore, hangers under it, and lamps along it whose colour
  // drifts between white, green and coral.
  const deck = h * 0.085
  const towerTop = deck + h * 0.2
  if (v < towerTop + 8) {
    const left = w * 0.2
    const right = w * 0.62
    const mid = (left + right) * 0.5
    const halfSpan = (right - left) * 0.5
    const s = (sx - mid) / halfSpan
    const out = (abs(s) - 1) / 0.42
    // The cable's height here: a sag between the towers, a fall to the deck outside them.
    const cable = abs(s) < 1 ? deck + h * 0.018 + (towerTop - deck - h * 0.018) * s * s
      : out < 1 ? deck + (towerTop - deck) * (1 - out) * (1 - out) : -99
    const hanger = v > deck && v < cable && fract(sx / 13) < 0.09 ? 0.3 : 0
    const onCable = clamp(1.6 - abs(v - cable) / 1.3, 0, 1)
    const lampX = (fract(sx / 21) - 0.5) * 21
    const lamp = clamp(1 - (lampX * lampX + (v - cable - 1) * (v - cable - 1)) / 9, 0, 1)
    const turn = time * 0.05 * 6.283
    const lr = 0.8 + 0.2 * sin(turn)
    const lg = 0.8 + 0.2 * sin(turn + 2.1)
    const lb = 0.72 + 0.2 * sin(turn + 4.2)
    paint(0.5, 0.52, 0.6, max(hanger, onCable * 0.7))
    red = red + lamp * lr
    green = green + lamp * lg
    blue = blue + lamp * lb
    // The towers: two legs each, tied by cross beams, lit white.
    const tx = min(abs(sx - left), abs(sx - right))
    const leg = abs(tx - h * 0.011) < h * 0.0035 ? 1 : 0
    const beamAt = (v - deck) / (towerTop - deck)
    const beam = tx < h * 0.011 && (abs(beamAt - 0.45) < 0.03 || abs(beamAt - 0.93) < 0.035) ? 1 : 0
    const tower = v < towerTop ? max(leg, beam) : 0
    paint(0.82, 0.86, 0.95, tower)
    const pier = v < deck && (tx < h * 0.018 || abs(fract(sx / (w * 0.16) + 0.3) - 0.5) < 0.03) ? 1 : 0
    paint(0.2, 0.19, 0.27, pier)
    // The deck: a dark girder with a line of light under it, and traffic on top.
    const slab = v > deck - h * 0.014 && v < deck ? 1 : 0
    paint(0.17, 0.16, 0.24, slab)
    const strip = v > deck - h * 0.014 && v < deck - h * 0.014 + 1.6 ? 0.8 : 0
    const road = v > deck && v < deck + 2.5 ? 1 : 0
    const white = road * (fract(sx / 90 - time * 0.4) < 0.05 ? 1 : 0)
    const tail = road * (fract(sx / 130 + time * 0.3) < 0.04 ? 1 : 0)
    red = red + white + tail + strip
    green = green + white * 0.95 + tail * 0.15 + strip * 0.9
    blue = blue + white * 0.85 + tail * 0.1 + strip * 0.8
  }

  // The bay: the reflection dims, breaks into bands, and fades toward the viewer.
  if (water > 0.5) {
    const band = 0.7 + 0.3 * sin(y * 0.8 + time * 1.9 + 2 * sin(x * 0.012 + time * 0.3))
    const keep = 0.62 * band * (1 - 0.35 * below / horizon)
    const lift = wobble * 0.03 + wave * 0.08
    red = red * keep + 0.014 + lift
    green = green * keep + 0.016 + lift
    blue = blue * keep + 0.05 + lift * 1.2
  }
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [tokyo] })

// NYC Live. New York at dusk from across the water: One World Trade with its faceted glass and
// spire, the Empire State Building with its top floodlit in colours that drift, the Chrysler
// Building's crown of lit arches, and the Statue of Liberty on her island, over three depths of
// towers whose windows come on and go off. The Brooklyn Bridge crosses in front, two stone towers
// with pointed arches under a web of cables, with traffic on its deck, and the whole city lies
// mirrored in the harbor. Every pointer wakes the windows near it and ripples the water; a press
// sends a wave of light out through the city.
// One pass, plain numbers. The harbor is the same city read upside down through a ripple, so a
// pixel of water costs the same as a pixel of sky.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const nyc = picture(p => {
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

  // The sky at dusk: orange low down, rose above it, deep blue overhead.
  const ember = exp(-up * 3.8)
  const dusk = exp(-up * 1.6)
  let red = 0.03 + 0.58 * ember + 0.12 * dusk
  let green = 0.035 + 0.27 * ember + 0.05 * dusk
  let blue = 0.11 + 0.13 * ember + 0.22 * dusk
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  // The first stars, high up, and a crescent moon.
  const sc = floor(sx / 52)
  const sr = floor(v / 52)
  const sp = hash(sc + 1, sr + 5)
  const sdx = sx - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 52
  const sdy = v - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 52
  const star = (sp > 0.74 ? 1 : 0) * clamp(up * 2 - 0.9, 0, 1) * clamp(1.2 - sqrt(sdx * sdx + sdy * sdy), 0, 1) * (0.6 + 0.3 * sin(time * (0.4 + sp) + 60 * sp))
  const mdx = sx - w * 0.4
  const mdy = v - h * 0.6
  const mr = h * 0.026
  const md = sqrt(mdx * mdx + mdy * mdy)
  const bite = sqrt((mdx - mr * 0.5) * (mdx - mr * 0.5) + (mdy - mr * 0.25) * (mdy - mr * 0.25))
  paint(0.98, 0.94, 0.84, clamp(mr - md + 0.5, 0, 1) * clamp(bite - mr * 0.92 + 0.5, 0, 1))
  red = red + star * 0.9
  green = green + star * 0.9
  blue = blue + star

  // The Statue of Liberty on her island, far off at the left: a stone pedestal on a low fort,
  // the robed figure in copper green, a crowned head, and the arm that holds up the torch.
  const sT = h * 0.3
  const su = (sx - w * 0.07) / sT
  const sv = v / sT
  if (abs(su) < 0.6 && sv < 1.15) {
    const fort = sv < 0.07 && abs(su) < 0.5 ? 1 : 0
    const step = sv < 0.16 && abs(su) < 0.17 ? 1 : 0
    const pedestal = sv < 0.5 && abs(su) < 0.11 - 0.05 * (sv - 0.07) / 0.43 ? 1 : 0
    paint(0.36 * (0.6 + 0.8 * sv), 0.3 * (0.6 + 0.8 * sv), 0.28 * (0.6 + 0.8 * sv), max(fort * 0.9, max(step, pedestal)))
    const robe = sv > 0.5 && sv < 0.86 && abs(su) < 0.062 - 0.03 * (sv - 0.5) / 0.36 ? 1 : 0
    const hx = su
    const hy = sv - 0.885
    const head = hx * hx + hy * hy < 0.00085 ? 1 : 0
    const crown = sv > 0.905 && sv < 0.935 && abs(su) < 0.034 && fract(su * 45 + 0.5) < 0.55 ? 1 : 0
    const arm = sv > 0.82 && sv < 1 && abs(su + 0.04 + 0.035 * (sv - 0.82) / 0.18) < 0.013 ? 1 : 0
    const tablet = sv > 0.66 && sv < 0.76 && su > 0.03 && su < 0.075 ? 1 : 0
    const fold = 0.8 + 0.2 * sin(su * 260)
    paint(0.24 * fold, 0.5 * fold, 0.42 * fold, max(max(robe, head), max(max(crown, arm), tablet)))
    const fx = su + 0.075
    const fy = sv - 1.02
    const flame = exp(-(fx * fx + fy * fy) / 0.0012) * (0.85 + 0.15 * sin(time * 5))
    red = red + flame
    green = green + flame * 0.72
    blue = blue + flame * 0.25
  }

  // One depth of city: a row of buildings in slots this many points wide. Each has a width,
  // height and kind of its own: blocks with a grid of separate panes, offices with whole floors
  // lit, and glass towers with thin ribs. Some carry a narrower crown, and some a red lamp that
  // pulses on the roof.
  const row = (slot: number, low: number, range: number, seed: number, far: number, win: number) => {
    const c = floor(sx / slot)
    const pick = hash(c, seed)
    const a = fract(pick * 13.7)
    const b = fract(pick * 47.3)
    const wide = 0.56 + 0.4 * a
    const bu = (fract(sx / slot) - (1 - wide) * b) / wide
    const tall = h * (low + range * pick * pick)
    const crown = b > 0.55 ? tall * 0.13 : 0
    // No buildings at the far left: that is open water around the statue.
    const land = sx > w * 0.17
    if (land && ((bu > 0 && bu < 1 && v < tall) || (bu > 0.3 && bu < 0.7 && v < tall + crown))) {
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
      red = mix(0.04, 0.14, far) * lightSide + bright * mix(0.66, 1, warm)
      green = mix(0.035, 0.075, far) * lightSide + bright * mix(0.86, 0.8, warm)
      blue = mix(0.08, 0.19, far) * lightSide + bright * mix(1, 0.5, warm)
    }
    const lx = (bu - 0.5) * wide * slot
    const ly = v - tall - crown - 3
    const lamp = (pick > 0.6 ? 1 : 0) * clamp(1 - (lx * lx + ly * ly) / 12, 0, 1) * (0.5 + 0.5 * sin(time * 2.2 + pick * 40)) * (1 - 0.4 * far) * (land ? 1 : 0)
    red = red + lamp
    green = green + lamp * 0.12
    blue = blue + lamp * 0.1
  }
  row(44, 0.06, 0.18, 13, 1, 4.5)
  row(84, 0.07, 0.25, 31, 0.45, 6.5)

  // One World Trade: glass faces that lean in as tall triangles, the one in the middle catching
  // the dusk, a flat roof, and a spire with a beacon at its tip.
  const oT = h * 0.63
  const ou = (sx - w * 0.22) / oT
  const ov = v / oT
  if (abs(ou) < 0.08 && ov < 1.05) {
    const q = clamp((ov - 0.1) / 0.67, 0, 1)
    const half = ov < 0.77 ? 0.05 * (1 - 0.14 * q) : ov < 0.785 ? 0.018 : 0.0042 * (1 - 0.55 * (ov - 0.785) / 0.215)
    const body = (ov < 1 ? 1 : 0) * clamp((half - abs(ou)) * oT + 0.5, 0, 1)
    const middle = abs(ou) < 0.05 * (1 - q) ? 1 : 0
    const floorLine = fract(ov * 135) < 0.3 ? 0.84 : 1
    const lit = hash(floor((ou * oT) / 5) + 60, floor(ov * 135))
    const pane = ov < 0.77 && lit > 0.9 - 0.3 * near - 0.6 * wave ? 0.4 : 0
    const sheen = (0.55 + 0.45 * middle) * (0.6 + 0.6 * ov) * floorLine
    const isSpire = ov > 0.77 ? 1 : 0
    paint(mix(0.2 * sheen + 0.12 * middle * ov + pane, 0.7, isSpire), mix(0.3 * sheen + 0.05 * middle * ov + pane * 0.9, 0.74, isSpire), mix(0.5 * sheen + pane * 0.7, 0.82, isSpire), body)
    const beacon = clamp(1 - (ou * ou + (ov - 1.003) * (ov - 1.003)) * 12000, 0, 1) * (0.5 + 0.5 * sin(time * 2.4))
    red = red + beacon
    green = green + beacon
    blue = blue + beacon
  }

  // The Empire State Building: a broad base, a tall shaft with ribs of windows, shoulders that
  // step in, a mast, and an antenna. The top is floodlit, and its colour drifts through the
  // evening between white, red and blue.
  const eT = h * 0.57
  const eu = (sx - w * 0.6) / eT
  const ev = v / eT
  if (abs(eu) < 0.13 && ev < 1.05) {
    const half = ev < 0.1 ? 0.095 : ev < 0.5 ? 0.066 : ev < 0.56 ? 0.058 : ev < 0.66 ? 0.05 : ev < 0.72 ? 0.04 : ev < 0.76 ? 0.03
      : ev < 0.78 ? 0.034 : ev < 0.86 ? 0.016 - 0.06 * (ev - 0.78) : 0.004
    const body = (ev < 1 ? 1 : 0) * clamp((half - abs(eu)) * eT + 0.5, 0, 1)
    const rib = fract((eu * eT) / 5.5) < 0.45 ? 1 : 0.7
    const lit = hash(floor((eu * eT) / 5.5) + 20, floor(ev * 102))
    const pane = ev < 0.66 && lit > 0.72 - 0.3 * near - 0.6 * wave && fract(ev * 102) > 0.3 ? 0.55 * (1 - 0.5 * (rib - 0.7) / 0.3) : 0
    const turn = time * 0.04 * 6.283
    const cr = 0.75 + 0.25 * sin(turn)
    const cg = 0.6 + 0.35 * sin(turn + 2.6)
    const cb = 0.7 + 0.3 * sin(turn + 4.4)
    const flood = smoothstep(0.6, 0.78, ev)
    const stone = 0.2 * rib * (0.7 + 0.5 * ev)
    paint(mix(stone * 1.05 + pane, cr, flood * 0.85), mix(stone + pane * 0.82, cg, flood * 0.85), mix(stone * 1.15 + pane * 0.5, cb, flood * 0.85), body)
    const halo = 0.2 * exp(-(eu * eu * 3 + (ev - 0.8) * (ev - 0.8)) / 0.012) * (1 - body)
    const beacon = clamp(1 - (eu * eu + (ev - 1.003) * (ev - 1.003)) * 12000, 0, 1) * (0.5 + 0.5 * sin(time * 2.4 + 1))
    red = red + halo * cr + beacon
    green = green + halo * cg + beacon * 0.15
    blue = blue + halo * cb + beacon * 0.1
  }

  // The Chrysler Building: a slim brick shaft and a steel crown of arches stacked one inside
  // the next, each set with lit triangles, drawn up into a needle.
  const cT = h * 0.46
  const cu = (sx - w * 0.8) / cT
  const cv = v / cT
  if (abs(cu) < 0.11 && cv < 1.05) {
    const t = clamp((cv - 0.66) / 0.22, 0, 1)
    const needle = 0.0045 * (1 - 0.7 * clamp((cv - 0.84) / 0.16, 0, 1))
    const half = cv < 0.12 ? 0.08 : cv < 0.6 ? 0.05 : cv < 0.66 ? 0.043 : max(0.043 * (1 - t) * (1 + 0.9 * t), needle)
    const body = (cv < 1 ? 1 : 0) * clamp((half - abs(cu)) * cT + 0.5, 0, 1)
    const inCrown = cv > 0.66 ? 1 : 0
    const rib = fract((cu * cT) / 5.5) < 0.45 ? 1 : 0.7
    const lit = hash(floor((cu * cT) / 5.5) + 90, floor(cv * 77))
    const pane = lit > 0.74 - 0.3 * near - 0.6 * wave && fract(cv * 77) > 0.3 ? 0.5 : 0
    const brick = 0.17 * rib * (0.7 + 0.5 * cv)
    // Arches: bands that rise toward the middle, alternately steel and light.
    const arch = fract(t * 5 - abs(cu) / half * 0.55) < 0.45 ? 1 : 0
    const steel = 0.5 + 0.45 * arch
    paint(mix(brick * 1.1 + pane, steel, inCrown), mix(brick + pane * 0.82, steel * 0.98, inCrown), mix(brick * 1.2 + pane * 0.5, steel * 0.9 + 0.08, inCrown), body)
    const halo = 0.16 * exp(-(cu * cu * 3 + (cv - 0.76) * (cv - 0.76)) / 0.008) * (1 - body)
    red = red + halo
    green = green + halo
    blue = blue + halo * 0.9
  }

  row(128, 0.035, 0.11, 59, 0, 9)

  // The Brooklyn Bridge in front: two stone towers, each pierced by a pair of pointed arches,
  // main cables that sag between them and fall away to the shore, and under the cables a web of
  // upright suspenders crossed by stays fanning down from each tower top.
  const deck = h * 0.085
  const towerTop = deck + h * 0.23
  if (v < towerTop + 6) {
    const left = w * 0.5
    const right = w * 0.93
    const mid = (left + right) * 0.5
    const halfSpan = (right - left) * 0.5
    const s = (sx - mid) / halfSpan
    const out = (abs(s) - 1) / 0.75
    const cable = abs(s) < 1 ? deck + h * 0.012 + (towerTop - deck - h * 0.02) * s * s
      : out < 1 ? deck + (towerTop - deck - h * 0.008) * (1 - out) * (1 - out) : -99
    const tx = min(abs(sx - left), abs(sx - right))
    const drop = towerTop - v
    const under = v > deck && v < cable ? 1 : 0
    const suspender = fract(sx / 9) < 0.1 ? 0.3 : 0
    const stay = tx < w * 0.13 && fract(tx / (drop * 0.42 + 4)) < 0.09 ? 0.4 : 0
    const onCable = clamp(1.6 - abs(v - cable) / 1.4, 0, 1)
    paint(0.5, 0.47, 0.5, max(under * max(suspender, stay), onCable * 0.8))
    // A tower: stone that is lighter low down where the lamps reach it, a cornice near the top,
    // and two arches with pointed heads above the roadway.
    const half = h * 0.048
    const side = abs(tx) / half
    const away = abs(side - 0.46) / 0.3
    const archHead = deck + h * 0.15 * (1 - 0.3 * away - 0.3 * away * away)
    const hole = away < 1 && v > deck && v < archHead ? 1 : 0
    const tower = side < 1 && v < towerTop ? 1 - hole : 0
    const height = clamp(v / towerTop, 0, 1)
    const cornice = abs(height - 0.92) < 0.012 ? 0.75 : 1
    const stone = (1.05 - 0.45 * height) * cornice * (side > 0.9 ? 0.8 : 1)
    paint(0.62 * stone, 0.48 * stone, 0.36 * stone, tower)
    // The deck: a dark girder with a line of light under it, and traffic on top.
    const span = sx > w * 0.18 ? 1 : 0
    const slab = v > deck - h * 0.012 && v < deck ? span * (1 - hole) : 0
    paint(0.16, 0.14, 0.2, slab)
    const strip = v > deck - h * 0.012 && v < deck - h * 0.012 + 1.6 ? 0.7 * span : 0
    const road = v > deck && v < deck + 2.5 ? span : 0
    const white = road * (fract(sx / 90 - time * 0.4) < 0.05 ? 1 : 0)
    const tail = road * (fract(sx / 130 + time * 0.3) < 0.04 ? 1 : 0)
    const pier = v < deck - h * 0.012 && (side < 1.1 || (span > 0.5 && abs(fract(sx / (w * 0.18) + 0.2) - 0.5) < 0.02)) ? 1 : 0
    paint(0.3, 0.24, 0.2, pier)
    red = red + white + tail + strip
    green = green + white * 0.95 + tail * 0.15 + strip * 0.85
    blue = blue + white * 0.85 + tail * 0.1 + strip * 0.6
  }

  // The harbor: the reflection dims, breaks into bands, and fades toward the viewer.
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

export default shader({ fps: 30, passes: [nyc] })

// Future Shanghai Live. Pudong from across the Huangpu, some decades on: the Oriental Pearl Tower
// with its spheres lit in colours that drift, Jin Mao Tower in gold tiers, Shanghai Tower with a
// band of light winding up its twist, and the Shanghai World Financial Center with the opening at
// its top, over three depths of towers with neon edges, lit windows, and walls of moving light.
// Flying traffic runs in lanes across the sky, two searchlights sweep from the tower tops, a
// climber rides a far-off space elevator, a maglev train crosses on the shore, and a barge goes
// by on the river, where the whole city lies mirrored. Every pointer wakes the windows near it
// and ripples the water; a press sends a wave of light out through the city.
// One pass, plain numbers. The river is the same city read upside down through a ripple, so a
// pixel of water costs the same as a pixel of sky.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const pudong = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y
  const horizon = h * 0.3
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

  // The night sky: violet and rose haze low over the city, deep blue overhead, and stars.
  const haze = exp(-up * 3.2)
  const high = exp(-up * 1.3)
  let red = 0.02 + 0.36 * haze + 0.05 * high
  let green = 0.02 + 0.08 * haze + 0.04 * high
  let blue = 0.07 + 0.34 * haze + 0.16 * high
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const sc = floor(sx / 52)
  const sr = floor(v / 52)
  const sp = hash(sc + 1, sr + 5)
  const sdx = sx - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 52
  const sdy = v - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 52
  const star = (sp > 0.7 ? 1 : 0) * clamp(up * 2 - 0.8, 0, 1) * clamp(1.2 - sqrt(sdx * sdx + sdy * sdy), 0, 1) * (0.6 + 0.3 * sin(time * (0.4 + sp) + 60 * sp))
  red = red + star * 0.9
  green = green + star * 0.9
  blue = blue + star

  // A space elevator far behind the city: a thread up out of sight, with a climber on it.
  const thread = abs(sx - w * 0.58)
  const climbAt = h * (0.2 + 0.75 * fract(time * 0.02))
  const climber = exp(-(thread * thread + (v - climbAt) * (v - climbAt)) / 14)
  const cord = thread < 0.7 && v > h * 0.12 ? 0.16 : 0
  red = red + cord * 0.7 + climber
  green = green + cord * 0.9 + climber * 0.9
  blue = blue + cord + climber * 0.7

  // One depth of city: a row of towers in slots this many points wide. Each has a width, height
  // and kind of its own: blocks with separate panes, offices with whole floors lit, glass with
  // thin ribs, and walls of moving light. Each has a neon edge, and some a lamp on the roof.
  const row = (slot: number, low: number, range: number, seed: number, far: number, win: number) => {
    const c = floor(sx / slot)
    const pick = hash(c, seed)
    const a = fract(pick * 13.7)
    const b = fract(pick * 47.3)
    const wide = 0.56 + 0.4 * a
    const bu = (fract(sx / slot) - (1 - wide) * b) / wide
    const tall = h * (low + range * pick * pick)
    const crown = b > 0.55 ? tall * 0.13 : 0
    const tone = fract(pick * 91.1)
    if ((bu > 0 && bu < 1 && v < tall) || (bu > 0.3 && bu < 0.7 && v < tall + crown)) {
      const across = bu * wide * slot
      const wx = floor(across / win)
      const wy = floor(v / (win * 1.45))
      const fx = fract(across / win)
      const fy = fract(v / (win * 1.45))
      const lit = hash(wx + c * 17, wy + seed)
      const now = fract(lit + 0.37 * floor(time * 0.04 + lit * 9))
      const need = 0.56 - 0.35 * near - 0.6 * wave
      const pane = fx > 0.2 && fx < 0.8 && fy > 0.22 && fy < 0.75 ? 1 : 0
      const wholeFloor = fract(wy * 0.618 + pick * 7) > 0.45 && fy > 0.3 && fy < 0.72 ? 1 : 0
      const screen = 0.35 + 0.65 * abs(sin(v * 0.05 + across * 0.02 - time * (0.8 + a * 4) + pick * 30))
      const glow = a < 0.16 ? screen * (bu > 0.12 && bu < 0.88 ? 1 : 0.2)
        : a < 0.45 ? (now > need ? pane : 0)
        : a < 0.75 ? (now > need - 0.35 ? wholeFloor * (0.45 + 0.55 * now) : 0)
        : (fx < 0.16 ? 0.14 : 0) + (now > need + 0.2 ? pane * 0.9 : 0)
      // Neon down one edge, in the tower's own colour: cyan, rose, or violet.
      const edge = bu < 0.07 ? 0.9 - 0.4 * far : 0
      const bright = glow * (0.74 - 0.25 * far)
      const cr = tone < 0.4 ? 0.2 : tone < 0.75 ? 1 : 0.7
      const cg = tone < 0.4 ? 0.9 : tone < 0.75 ? 0.3 : 0.45
      const cb = tone < 0.4 ? 1 : tone < 0.75 ? 0.75 : 1
      red = mix(0.03, 0.12, far) + (bright + edge) * cr
      green = mix(0.03, 0.06, far) + (bright + edge) * cg
      blue = mix(0.08, 0.2, far) + (bright + edge) * cb
    }
    const lx = (bu - 0.5) * wide * slot
    const ly = v - tall - crown - 3
    const lamp = (pick > 0.6 ? 1 : 0) * clamp(1 - (lx * lx + ly * ly) / 12, 0, 1) * (0.5 + 0.5 * sin(time * 2.2 + pick * 40)) * (1 - 0.4 * far)
    red = red + lamp
    green = green + lamp * 0.12
    blue = blue + lamp * 0.3
  }
  row(44, 0.07, 0.2, 13, 1, 4.5)
  row(84, 0.08, 0.27, 31, 0.45, 6.5)

  // The colour the Pearl's spheres are lit in, drifting through the night.
  const turn = time * 0.25
  const hr = 0.7 + 0.3 * sin(turn)
  const hg = 0.3 + 0.25 * sin(turn + 2.4)
  const hb = 0.8 + 0.2 * sin(turn + 4.2)

  // The Oriental Pearl Tower, at the left: three legs, a great sphere, a long ringed shaft, a
  // second sphere, a third at the top, and a spire.
  const pT = h * 0.6
  const pu = (sx - w * 0.245) / pT
  const pv = v / pT
  if (abs(pu) < 0.16 && pv < 1.03) {
    const au = abs(pu)
    const leg = pv < 0.25 ? clamp((0.013 - abs(au - mix(0.125, 0.03, pv / 0.25))) * pT + 0.5, 0, 1) : 0
    const shaft = pv < 0.72 ? clamp((0.022 - au) * pT + 0.5, 0, 1) : 0
    const rib = fract(pu * 60 + 0.5) < 0.3 ? 0.55 : 1
    const ringed = fract(pv * 26) < 0.22 ? 1.9 : 1
    paint(0.3 * rib * ringed, 0.24 * rib * ringed, 0.42 * rib * ringed, max(leg, shaft))
    const spire = pv > 0.7 && pv < 1 ? clamp((0.007 * (1.05 - (pv - 0.7) / 0.3) - au) * pT + 0.5, 0, 1) : 0
    paint(0.78, 0.7, 0.9, spire)
    // The spheres: a lattice of light over each, and a glow around it.
    const ball = (at: number, r: number) => {
      const dy = pv - at
      const d2 = (pu * pu + dy * dy) / (r * r)
      const lattice = 0.55 + 0.45 * abs(sin((pu + dy) * 70 / (r * 12)) * sin((pu - dy) * 70 / (r * 12)))
      const body = clamp((1 - d2) * 6, 0, 1)
      paint(hr * lattice * (1.15 - 0.4 * d2), hg * lattice * (1.15 - 0.4 * d2), hb * lattice * (1.15 - 0.4 * d2), body)
      return (1 - body) * exp(-d2 * 0.9) * 0.3
    }
    const halo = ball(0.28, 0.088) + ball(0.665, 0.056) + ball(0.775, 0.026)
    const beacon = clamp(1 - (pu * pu + (pv - 1.003) * (pv - 1.003)) * 12000, 0, 1) * (0.5 + 0.5 * sin(time * 2.4))
    red = red + halo * hr + beacon
    green = green + halo * hg + beacon * 0.2
    blue = blue + halo * hb + beacon * 0.3
  }

  // Jin Mao Tower: tiers that step in toward the top like a pagoda, lit in gold, and a spire.
  const jT = h * 0.5
  const ju = (sx - w * 0.845) / jT
  const jv = v / jT
  if (abs(ju) < 0.09 && jv < 1.03) {
    const tier = clamp(floor((jv - 0.25) / 0.078), 0, 8)
    const eave = jv > 0.25 && fract((jv - 0.25) / 0.078) < 0.13 ? 0.008 : 0
    const half = jv < 0.25 ? 0.068 : jv < 0.88 ? 0.066 - 0.0058 * tier + eave : jv < 0.91 ? 0.016 : 0.0045 * (1.1 - (jv - 0.91) / 0.09)
    const body = (jv < 1 ? 1 : 0) * clamp((half - abs(ju)) * jT + 0.5, 0, 1)
    const rib = fract((ju * jT) / 4.5) < 0.45 ? 1 : 0.62
    const lit = hash(floor((ju * jT) / 4.5) + 40, floor(jv * 90))
    const pane = jv < 0.88 && lit > 0.66 - 0.3 * near - 0.6 * wave && fract(jv * 90) > 0.3 ? 0.5 : 0
    const gold = (0.26 + 0.3 * jv) * rib * (eave > 0 ? 1.9 : 1)
    paint(gold * 1.25 + pane, gold * 0.92 + pane * 0.8, gold * 0.36 + pane * 0.4, body)
  }

  // Shanghai Tower, the tallest: a twisting glass taper with a notch at the top and a band of
  // light that winds up it.
  const tT = h * 0.67
  const tu = (sx - w * 0.905) / tT
  const tv = v / tT
  if (abs(tu) < 0.085 && tv < 1.03) {
    const half = mix(0.062, 0.03, tv) + 0.004 * sin(tv * 9 + 1)
    const top = 1 - (tu + 0.03) * 0.7
    const body = (tv < top ? 1 : 0) * clamp((half - abs(tu)) * tT + 0.5, 0, 1)
    const twist = fract(tv * 16 + tu * 36) < 0.5 ? 1 : 0.78
    const band = clamp(1 - abs(fract(tv * 2.2 - tu * 5 - time * 0.12) - 0.5) * 14, 0, 1)
    const lit = hash(floor((tu * tT) / 5) + 70, floor(tv * 150))
    const pane = lit > 0.9 - 0.3 * near - 0.6 * wave ? 0.35 : 0
    const glass = (0.18 + 0.2 * tv) * twist
    paint(glass * 0.7 + pane + band * 0.25, glass * 1.1 + pane + band * 0.95, glass * 1.7 + pane + band, body)
    const crown = exp(-(tu * tu * 4 + (tv - 0.985) * (tv - 0.985)) / 0.0016) * (0.8 + 0.2 * sin(time * 3))
    red = red + crown * 0.5
    green = green + crown
    blue = blue + crown
  }

  // The Shanghai World Financial Center: a tall blade of blue glass with an opening through
  // its top.
  const fT = h * 0.6
  const fu = (sx - w * 0.965) / fT
  const fv = v / fT
  if (abs(fu) < 0.08 && fv < 1.03) {
    const half = mix(0.058, 0.04, fv)
    const hole = fv > 0.86 && fv < 0.955 && abs(fu) < 0.016 + 0.018 * (fv - 0.86) / 0.095 ? 1 : 0
    const body = (fv < 1 ? 1 : 0) * clamp((half - abs(fu)) * fT + 0.5, 0, 1) * (1 - hole)
    const floorLine = fract(fv * 120) < 0.3 ? 0.82 : 1
    const lit = hash(floor((fu * fT) / 5) + 110, floor(fv * 120))
    const pane = lit > 0.88 - 0.3 * near - 0.6 * wave ? 0.4 : 0
    const glass = (0.16 + 0.26 * fv) * floorLine * (fu < -half * 0.75 ? 2.4 : 1)
    paint(glass * 0.6 + pane, glass * 0.95 + pane * 0.95, glass * 1.6 + pane, body)
  }

  row(128, 0.035, 0.12, 59, 0, 9)

  // The maglev on the shore: a track on piers, and a train of light going by.
  const track = h * 0.03
  if (v < track + 4) {
    paint(0.12, 0.1, 0.18, v > track - 3 && v < track ? 1 : 0)
    paint(0.1, 0.09, 0.15, v < track - 3 && abs(fract(sx / (w * 0.06)) - 0.5) < 0.04 ? 1 : 0)
    const car = fract(sx / (w * 1.4) - time * 0.09)
    const train = v > track && v < track + 3.2 && car < 0.14 ? (fract(sx / 7) < 0.7 ? 1 : 0.3) : 0
    red = red + train * 0.75
    green = green + train
    blue = blue + train
  }

  // Flying traffic: three lanes across the sky, each a string of lights with a soft trail.
  const lane = (high: number, gap: number, pace: number, r: number, g: number, b: number) => {
    const off = v - h * high - h * 0.012 * sin(sx * 0.004 + high * 20)
    const at = fract(sx / gap - time * pace)
    const head = at < 0.05 ? 1 : at < 0.3 && pace > 0 ? 0 : at > 0.7 && pace < 0 ? 0 : 0
    const tail = pace > 0 ? clamp(1 - (1 - at) * 5, 0, 1) : clamp(1 - (at - 0.05) * 5, 0, 1)
    const light = (head + 0.35 * tail) * exp(-off * off / 2.6)
    red = red + light * r
    green = green + light * g
    blue = blue + light * b
  }
  if (v > h * 0.3) {
    lane(0.36, 210, 0.22, 0.3, 0.95, 1)
    lane(0.47, 290, -0.16, 1, 0.75, 0.3)
    lane(0.57, 370, 0.11, 1, 0.35, 0.85)
    // Two searchlights, sweeping from the tops of the towers.
    const beam = (ox: number, oy: number, lean: number) => {
      const dx = sx - ox
      const dy = v - oy
      const co = sin(lean + 1.5708)
      const si = sin(lean)
      const along = dx * co + dy * si
      const across = dx * si - dy * co
      return along > 0 ? clamp(1 - abs(across) / (3 + along * 0.05), 0, 1) * clamp(1 - along / (h * 0.42), 0, 1) : 0
    }
    const first = beam(w * 0.905, tT * 0.99, 1.75 + 0.55 * sin(time * 0.17)) * 0.22
    const second = beam(w * 0.245, pT, 1.35 + 0.5 * sin(time * 0.13 + 2)) * 0.2
    red = red + first * 0.3 + second * hr
    green = green + first + second * hg
    blue = blue + first + second * hb
  }

  // The river: the reflection dims, breaks into bands, and fades toward the viewer. A barge
  // goes by on it with a row of lamps.
  if (water > 0.5) {
    const band = 0.7 + 0.3 * sin(y * 0.8 + time * 1.9 + 2 * sin(x * 0.012 + time * 0.3))
    const keep = 0.66 * band * (1 - 0.35 * below / horizon)
    const lift = wobble * 0.03 + wave * 0.08
    red = red * keep + 0.014 + lift
    green = green * keep + 0.014 + lift
    blue = blue * keep + 0.05 + lift * 1.2
    const bargeX = x - (fract(time * 0.008 + 0.4) * (w + 300) - 150)
    const bargeY = y - horizon * 0.52
    if (abs(bargeX) < 70 && abs(bargeY) < 14) {
      paint(0.04, 0.04, 0.08, abs(bargeX) < 58 - bargeY * 1.2 && bargeY > -4 && bargeY < 4 ? 1 : 0)
      paint(0.07, 0.06, 0.12, bargeX > 20 && bargeX < 44 && bargeY >= 4 && bargeY < 10 ? 1 : 0)
      const lamp = bargeY > 4 && bargeY < 6.5 && abs(bargeX) < 54 && fract(bargeX / 9) < 0.3 ? 1 : 0
      red = red + lamp
      green = green + lamp * 0.75
      blue = blue + lamp * 0.35
    }
  }
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [pudong] })

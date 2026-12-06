// Kyoto Live. A lane in old Kyoto at sunset: wooden townhouses running away down both sides
// under tiled roofs, paper lanterns lit along them, a stone-paved street between, a five-storey
// pagoda standing over the far roofs against the low sun, a weeping cherry in bloom at the top
// left, and someone in a white kimono walking away under a red paper umbrella. Sakura petals come
// down in three depths, turning as they fall. Every pointer blows the petals away from itself and
// makes the lanterns flare, and a press sends a gust through them.
// One pass, plain numbers. The houses and the paving are drawn in perspective: every pixel is
// turned back into a place along a wall or on the ground, and the wall or the stones are drawn
// from that.
import { abs, clamp, exp, floor, fract, max, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const kyoto = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y
  // Where the lane runs away to, at the height of the eye.
  const vx = w * 0.33
  const vy = h * 0.43

  // What the pointers do here: push the petals away, warm the lanterns, and a press's gust.
  let pushX = 0
  let pushY = 0
  let near = 0
  let gust = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d2 = dx * dx + dy * dy
    const pull = here * exp(-d2 / 36000)
    pushX = pushX + dx * pull * 0.6
    pushY = pushY + dy * pull * 0.6
    near = max(near, pull)
    gust = max(gust, finger.down * clamp(1 - finger.age, 0, 1) * clamp(1 - abs(sqrt(d2) - finger.age * 500) / 80, 0, 1))
  }

  // The sky: gold round the low sun at the left, blue overhead, with clouds lit pink from below.
  const sunX = x - w * 0.25
  const sunY = y - h * 0.5
  const sunAway = sunX * sunX * 0.6 + sunY * sunY
  const warmth = exp(-sunAway / (h * h * 0.11))
  const up = clamp((y - vy) / (h - vy), 0, 1)
  let red = mix(mix(0.5, 0.13, up), 1, warmth)
  let green = mix(mix(0.6, 0.32, up), 0.8, warmth)
  let blue = mix(mix(0.88, 0.7, up), 0.5, warmth)
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const drift = time * 0.012
  const cloud = smoothstep(0.42, 0.8, (0.5 + 0.5 * sin(x * 0.006 + drift + 3 * sin(y * 0.011 + drift))) * (0.55 + 0.45 * sin(y * 0.021 + x * 0.0027 + 1)))
  paint(1, 0.82 + 0.1 * up, 0.86 + 0.1 * up, cloud * 0.6 * clamp(up * 3, 0, 1))

  // The pagoda over the far roofs: five roofs with eaves that turn up at the tips, each narrower
  // than the one below, the side toward the sun lit, and a ringed spire.
  const gx = x - w * 0.305
  const tierTall = h * 0.093
  const gy = y - h * 0.44
  if (abs(gx) < w * 0.1 && gy > -h * 0.02 && gy < h * 0.57) {
    const tier = clamp(floor(gy / tierTall), 0, 4)
    const within = gy - tier * tierTall
    const reach = w * (0.074 - 0.0095 * tier)
    const tip = abs(gx) / reach
    const curl = tierTall * 0.3 * tip * tip * tip
    const eave = within > tierTall * 0.6 + curl && within < tierTall * 0.82 + curl * 1.2 && tip < 1 ? 1 : 0
    const wall = within < tierTall * 0.7 && abs(gx) < reach * 0.5 ? 1 : 0
    const cap = gy > tierTall * 4.8 && gy < tierTall * 5 + tierTall * 0.3 * (1 - abs(gx) / (w * 0.028)) ? 1 : 0
    const rings = gy > tierTall * 5.25 && gy < tierTall * 6 && fract(gy / (tierTall * 0.11)) < 0.5 && abs(gx) < 4.5 ? 1 : 0
    const spire = gy > tierTall * 5 && gy < tierTall * 6.35 && abs(gx) < 1.8 ? 1 : 0
    const tower = gy > 0 && gy < tierTall * 5 ? 1 : 0
    const sunny = gx < 0 ? 1 : 0.45
    const rail = wall > 0.5 && within > tierTall * 0.52 ? 0.7 : 1
    paint(0.5 * sunny * rail, 0.2 * sunny * rail, 0.11 * sunny * rail, tower * wall)
    const rim = eave > 0.5 && within > tierTall * 0.76 + curl * 1.2 ? 1 : 0
    paint(mix(0.14, 0.75, rim * (gx < 0 ? 1 : 0.2)), mix(0.12, 0.42, rim * (gx < 0 ? 1 : 0.2)), mix(0.15, 0.22, rim * (gx < 0 ? 1 : 0.2)), max(tower * eave, cap))
    paint(0.2, 0.14, 0.12, max(spire, rings))
  }
  // Roofs of the houses at the far end of the lane, in front of the pagoda's foot.
  const farRoof = vy + h * (0.012 + 0.05 * abs(fract(x / (w * 0.055)) - 0.5))
  if (abs(x - vx - w * 0.04) < w * 0.2 && y < farRoof) {
    const lit = hash(floor(x / 7), floor(y / 8)) > 0.86 && y < vy + h * 0.02 ? 1 : 0
    paint(mix(0.2, 1, lit), mix(0.15, 0.75, lit), mix(0.17, 0.4, lit), 1)
  }

  // The lanterns' light, gathered as the walls are drawn and added at the end.
  let lampR = 0
  const flame = 0.85 + 0.15 * sin(time * 2.3) + 0.5 * near + 0.5 * gust

  // The houses at the left, in shade: a stone footing, dark boards, bays of lattice with light
  // behind them and bays of plaster, an eave, and a roof of tiles. A lantern hangs in every bay.
  const leftNear = (vx - x) / (w * 0.22)
  if (leftNear > 0.02) {
    const tall = (vy + (y - vy) / leftNear) / h
    if (tall > 0 && tall < 0.95) {
      const along = 1 / leftNear
      const bay = along * 1.2
      const u = fract(bay)
      const haze = clamp(1 - leftNear * 1.2, 0, 1)
      let r = 0.25
      let g = 0.14
      let b = 0.1
      if (tall < 0.4) {
        const seam = fract(along * 8) < 0.06 ? 0.7 : 1
        r = (tall < 0.05 ? 0.4 : 0.27) * seam
        g = (tall < 0.05 ? 0.38 : 0.15) * seam
        b = (tall < 0.05 ? 0.4 : 0.1) * seam
      }
      if (tall >= 0.44 && tall < 0.68) {
        const slat = fract(u * 46) < 0.55 ? 1 : 0
        const lattice = u > 0.08 && u < 0.6 ? 1 : 0
        const post = u < 0.05 || abs(u - 0.64) < 0.025 ? 1 : 0
        r = post > 0.5 ? 0.2 : lattice > 0.5 ? mix(0.7, 0.2, slat) : 0.62
        g = post > 0.5 ? 0.11 : lattice > 0.5 ? mix(0.44, 0.11, slat) : 0.47
        b = post > 0.5 ? 0.08 : lattice > 0.5 ? mix(0.18, 0.08, slat) : 0.31
      }
      if (tall >= 0.72) {
        const tile = fract(tall * 42) < 0.3 || fract(along * 16 + floor(tall * 42) * 0.5) < 0.12 ? 0.72 : 1
        const edge = tall < 0.745 ? 1.5 : 1
        const sunlit = tall > 0.925 ? 2.6 : 1
        r = 0.2 * tile * edge * sunlit
        g = 0.22 * tile * edge * sunlit * (tall > 0.925 ? 0.75 : 1)
        b = 0.28 * tile * edge * (tall > 0.925 ? 0.6 : 1)
      }
      paint(mix(r, 0.85, haze * 0.45), mix(g, 0.55, haze * 0.45), mix(b, 0.4, haze * 0.45), 1)
      // The lantern of this bay: a paper oval, and the light it throws.
      const reachZ = (0.02 * h * along) / (0.22 * w)
      const lz = (u - 0.84) / 1.2 / reachZ
      const ly = (tall - 0.6) / 0.034
      const lampAt = lz * lz + ly * ly
      paint(1 * flame, 0.78 * flame, 0.42 * flame, lampAt < 1 ? 1 : 0)
      paint(0.2, 0.1, 0.08, lz * lz < 1 && abs(abs(ly) - 1.05) < 0.14 ? 1 : 0)
      lampR = lampR + 0.3 * flame * exp(-lampAt / 6)
    }
  }

  // The houses at the right, facing the sun: a stone footing, a fence of red-brown boards under
  // its own small roof, an upper storey of plaster in a timber frame with paper windows, a rust
  // fascia, and the main roof. Lanterns hang under the fence roof.
  const rightNear = (x - vx) / (w * 0.62)
  if (rightNear > 0.02) {
    const tall = (vy + (y - vy) / rightNear) / h
    if (tall > 0 && tall < 1.78) {
      const along = 1 / rightNear
      const bay = along * 1.5
      const u = fract(bay)
      const haze = clamp(1 - rightNear * 1.25, 0, 1)
      let r = 0.86
      let g = 0.72
      let b = 0.5
      if (tall < 0.14) {
        const joint = fract(along * 6 + floor(tall / 0.07) * 0.5) < 0.05 || fract(tall / 0.07) < 0.08 ? 0.72 : 1
        r = 0.5 * joint
        g = 0.47 * joint
        b = 0.46 * joint
      }
      if (tall >= 0.14 && tall < 0.6) {
        const seam = fract(along * 20) < 0.08 ? 0.68 : 1
        const post = u < 0.05 ? 0.6 : 1
        const rail = abs(tall - 0.52) < 0.012 ? 0.7 : 1
        r = 0.58 * seam * post * rail
        g = 0.28 * seam * post * rail
        b = 0.14 * seam * post * rail
      }
      if (tall >= 0.6 && tall < 0.76) {
        const tile = fract(tall * 46) < 0.3 || fract(along * 22 + floor(tall * 46) * 0.5) < 0.12 ? 0.75 : 1
        r = 0.3 * tile * (tall < 0.625 ? 1.4 : 1)
        g = 0.36 * tile * (tall < 0.625 ? 1.4 : 1)
        b = 0.46 * tile * (tall < 0.625 ? 1.4 : 1)
      }
      if (tall >= 0.92 && tall < 1.45) {
        // Every other house has an upper storey of dark boards; the rest are plaster.
        const boarded = fract(floor(bay) * 0.5) > 0.25 ? 1 : 0
        const post = u < 0.04 || abs(u - 0.5) < 0.02 ? 1 : 0
        const beam = abs(tall - 0.94) < 0.02 || abs(tall - 1.42) < 0.02 || abs(tall - 1.18) < 0.008 ? 1 : 0
        const paper = tall > 1.02 && tall < 1.34 && ((u > 0.1 && u < 0.44) || (u > 0.58 && u < 0.92 && boarded > 0.5)) ? 1 : 0
        const grid = fract(u * 18) < 0.12 || fract(tall * 14) < 0.12 ? 0.78 : 1
        const seam = fract(along * 22) < 0.08 ? 0.75 : 1
        r = max(post, beam) > 0.5 ? 0.4 : paper > 0.5 ? 0.97 * grid : mix(0.88, 0.5 * seam, boarded)
        g = max(post, beam) > 0.5 ? 0.19 : paper > 0.5 ? 0.9 * grid : mix(0.74, 0.25 * seam, boarded)
        b = max(post, beam) > 0.5 ? 0.1 : paper > 0.5 ? 0.76 * grid : mix(0.52, 0.13 * seam, boarded)
      }
      if (tall >= 1.45) {
        const tile = fract(tall * 40) < 0.3 || fract(along * 20 + floor(tall * 40) * 0.5) < 0.12 ? 0.75 : 1
        r = tall < 1.5 ? 0.72 : 0.3 * tile
        g = tall < 1.5 ? 0.32 : 0.36 * tile
        b = tall < 1.5 ? 0.14 : 0.46 * tile
      }
      // The sun is low and to the left, so this side glows more the further down the lane it is.
      const glow = 0.78 + 0.3 * haze
      paint(mix(r * glow, 1, haze * 0.3), mix(g * glow, 0.72, haze * 0.3), mix(b * glow, 0.5, haze * 0.3), 1)
      const reachZ = (0.02 * h * along) / (0.62 * w)
      const lz = (u - 0.78) / 1.5 / reachZ
      const ly = (tall - 0.84) / 0.034
      const lampAt = lz * lz + ly * ly
      paint(1 * flame, 0.78 * flame, 0.42 * flame, lampAt < 1 ? 1 : 0)
      paint(0.2, 0.1, 0.08, lz * lz < 1 && abs(abs(ly) - 1.05) < 0.14 ? 1 : 0)
      lampR = lampR + 0.3 * flame * exp(-lampAt / 6)
    }
  }

  // The street: paving stones in rows that shrink into the distance, a kerb down each side, and
  // the sunset lying on the far stones.
  if (y < vy) {
    const nearness = (vy - y) / vy
    const across = (x - vx) / (w * nearness)
    if (across > -0.22 && across < 0.62) {
      const away = 1 / nearness
      const rowAt = away * 5.5
      const stoneAt = across * 9 + floor(rowAt) * 0.5
      const joint = fract(rowAt) < 0.07 || fract(stoneAt) < 0.05 ? 0.62 : 1
      const stone = (0.84 + 0.16 * hash(floor(stoneAt), floor(rowAt))) * joint
      const kerb = across < -0.185 || across > 0.565 ? 1.18 : 1
      const far = clamp(1 - nearness * 1.5, 0, 1)
      paint(mix(0.42 * stone * kerb, 1, far * 0.55), mix(0.42 * stone * kerb, 0.7, far * 0.55), mix(0.5 * stone * kerb, 0.52, far * 0.55), 1)
    }
  }

  // The walker, seen from behind: a red paper umbrella with ribs and a ring of white flecks, a
  // white kimono dotted with red flowers, a red sash tied in a bow, and a shadow on the stones.
  const fx = w * 0.5 + 2 * sin(time * 1.2)
  const fy = y - 1.5 * abs(sin(time * 2.4))
  if (abs(x - fx) < w * 0.07 && y > h * 0.05 && y < h * 0.53) {
    const dx = x - fx
    const sx = dx / (w * 0.05)
    const sy = (y - h * 0.088) / (h * 0.016)
    paint(0.12, 0.1, 0.16, 0.45 * clamp(1 - sx * sx - sy * sy, 0, 1))
    const body = fy > h * 0.1 && fy < h * 0.35 && abs(dx) < w * (fy > h * 0.21 && fy < h * 0.335 ? 0.034 - 0.02 * abs(fy - h * 0.29) / (h * 0.08) : 0.021) ? 1 : 0
    const fcx = fract(x / (w * 0.0075)) - 0.5
    const fcy = fract(fy / (w * 0.0075)) - 0.5
    const flower = hash(floor(x / (w * 0.0075)), floor(fy / (w * 0.0075))) > 0.68 && fcx * fcx + fcy * fcy < 0.11 ? 1 : 0
    const foldShade = 0.86 + 0.14 * sin(dx * 0.35)
    paint(mix(0.96 * foldShade, 0.86, flower), mix(0.94 * foldShade, 0.2, flower), mix(0.92 * foldShade, 0.32, flower), body)
    const sash = fy > h * 0.262 && fy < h * 0.305 && abs(dx) < w * 0.022 ? 1 : 0
    const bow = fy > h * 0.25 && fy < h * 0.318 && abs(dx) < w * 0.015 ? 1 : 0
    paint(0.86, 0.1, 0.18, max(sash, bow))
    paint(0.1, 0.07, 0.08, fy > h * 0.086 && fy < h * 0.1 && abs(abs(dx) - w * 0.008) < w * 0.005 ? 1 : 0)
    const hx = dx / (w * 0.011)
    const hy = (fy - h * 0.362) / (h * 0.022)
    paint(0.08, 0.05, 0.06, hx * hx + hy * hy < 1 ? 1 : 0)
    // The umbrella.
    const ux = dx / (w * 0.06)
    const uy = (fy - h * 0.425) / (h * 0.09)
    const out = ux * ux + uy * uy
    if (out < 1) {
      const around = (uy > 0 ? ux / (abs(ux) + abs(uy) + 0.001) : 2 - ux / (abs(ux) + abs(uy) + 0.001)) + time * 0.02
      const rib = abs(fract(around * 6) - 0.5) < 0.035 ? 0.72 : 1
      const ringAt = sqrt(out)
      const fleck = abs(ringAt - 0.72) < 0.09 && fract(around * 14) < 0.45 && fract(ringAt * 22) < 0.6 ? 1 : 0
      const lit = (0.84 + 0.22 * (uy * 0.5 - ux * 0.5)) * rib * (ringAt > 0.95 ? 0.7 : 1) * (ringAt < 0.07 ? 0.4 : 1)
      paint(mix(0.93 * lit, 1, fleck), mix(0.13 * lit, 0.9, fleck), mix(0.3 * lit, 0.92, fleck), 1)
    }
  }

  // The weeping cherry at the top left: soft rounds of blossom hanging in strands. How thick
  // the blossom is, is asked at the middle of each round's cell.
  const bloom = (cell: number, seed: number, r: number, g: number, b: number, least: number) => {
    const col = floor(x / cell)
    const row = floor(y / cell)
    const pick = hash(col + seed, row + 3)
    const cx = (col + 0.5 + 0.4 * (fract(pick * 13.7) - 0.5)) * cell
    const cy = (row + 0.5 + 0.4 * (fract(pick * 47.3) - 0.5)) * cell
    const strand = 0.7 + 0.3 * sin(cx * 0.085 + seed)
    const hang = h * (0.5 + 0.2 * (0.5 + 0.5 * sin(cx * 0.031 + 1.3)) + 0.25 * cx / (w * 0.45))
    const thick = clamp(1.45 - cx / (w * 0.36), 0, 1) * clamp((cy - hang) / (h * 0.08), 0, 1) * strand * 1.25
    const dx = x - cx
    const dy = y - cy
    const round = cell * (0.32 + 0.2 * fract(pick * 91.1))
    const petal = pick < thick ? clamp((1 - (dx * dx + dy * dy) / (round * round)) * 2.5, 0, 1) : 0
    const light = least + (1 - least) * clamp(1 - (dx * dx + dy * dy) / (round * round * 0.5), 0, 1)
    paint(r * light, g * light, b * light, petal)
  }
  if (x < w * 0.5 && y > h * 0.46) {
    // A bough to hang them from.
    paint(0.2, 0.12, 0.12, clamp(4 - abs(y - h * (0.93 - 0.1 * x / (w * 0.4)) - h * 0.02 * sin(x * 0.012)), 0, 1) * (x < w * 0.4 ? 1 : 0))
    bloom(38, 29, 0.55, 0.3, 0.56, 0.75)
    bloom(28, 11, 0.78, 0.48, 0.76, 0.75)
    bloom(20, 47, 1, 0.8, 0.93, 0.86)
  }

  // The low sun's glare over everything near it, and the lanterns' light.
  const glare = 0.36 * exp(-sunAway / (h * h * 0.02)) + 0.12 * warmth
  red = red + glare + lampR
  green = green + glare * 0.72 + lampR * 0.62
  blue = blue + glare * 0.35 + lampR * 0.25

  // Falling petals in three depths: each a small oval that turns over as it comes down, drifting
  // on the wind, and pushed away by a pointer.
  let fall = 0
  const sway = 16 * sin(time * 0.5 + y * 0.011) + gust * 30
  const petals = (cell: number, speed: number, wind: number, seed: number, big: number, bright: number) => {
    const px = x + pushX + time * wind + sway
    const py = y + pushY + time * speed
    const col = floor(px / cell)
    const row = floor(py / cell)
    const pick = hash(col + seed, row)
    const dx = px - (col + 0.2 + 0.6 * fract(pick * 13.7)) * cell
    const dy = py - (row + 0.2 + 0.6 * fract(pick * 47.3)) * cell
    const turn = pick * 40 + time * (0.7 + pick)
    const ca = sin(turn + 1.5708)
    const sa = sin(turn)
    const rx = dx * ca + dy * sa
    const ry = dy * ca - dx * sa
    const flip = 0.3 + 0.7 * abs(2 * fract(time * 0.2 + pick * 9) - 1)
    const shape = 1 - (rx * rx) / (big * big) - (ry * ry) / (big * big * 0.3 * flip * flip)
    fall = max(fall, pick > 0.6 ? bright * clamp(shape * 3, 0, 1) : 0)
  }
  petals(58, 34, 20, 5, 4, 0.6)
  petals(84, 52, 32, 23, 6, 0.8)
  petals(130, 78, 48, 41, 9, 1)
  return vec4(clamp(mix(red, 1, fall), 0, 1), clamp(mix(green, 0.78, fall), 0, 1), clamp(mix(blue, 0.88, fall), 0, 1), 1)
})

export default shader({ fps: 30, passes: [kyoto] })

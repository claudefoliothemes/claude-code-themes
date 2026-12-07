// Ninja Village Live. A hidden village at dusk under a great sandstone cliff with five giant
// faces carved into it: an elder with a long beard, one with a topknot, one with straight cut
// hair, one with a spiked crown of hair, and one in a hood. Trees line the cliff top against a
// sunset sky with drifting cloud, the first stars, and a few birds. Below, three rows of houses
// under roofs of red, teal, ochre, and slate tile, windows coming on one by one, a tiered tower
// with green roofs at the right, a string of paper lanterns across the roofs, chimney smoke, a
// tiled roof and trees in the foreground, and leaves blowing through on the wind. Every pointer
// blows the leaves away from itself and makes the lanterns and windows flare, and a press sends
// a gust through them.
// One pass, plain numbers, measured in hundredths of the height so the picture keeps its shape.
import { abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const village = picture(p => {
  const unit = size.y / 100
  const wide = size.x / unit
  const x = p.point.x / unit
  const y = p.point.y / unit

  // What the pointers do here: push the leaves away, warm the lights, and a press's gust.
  let pushX = 0
  let pushY = 0
  let near = 0
  let gust = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    const d2 = dx * dx + dy * dy
    const pull = here * exp(-d2 / 400)
    pushX = pushX + dx * pull * 0.6
    pushY = pushY + dy * pull * 0.6
    near = max(near, pull)
    gust = max(gust, finger.down * clamp(1 - finger.age, 0, 1) * clamp(1 - abs(sqrt(d2) - finger.age * 55) / 9, 0, 1))
  }

  let red = 0
  let green = 0
  let blue = 0
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  // Lamplight, gathered as things are drawn and added at the end.
  let lamp = 0
  const flame = 0.85 + 0.15 * sin(time * 2.3) + 0.6 * near + 0.5 * gust

  const cliffTop = 75 + 2.6 * sin(x * 0.021 + 0.6) + 1.4 * sin(x * 0.057 + 2) + 0.6 * sin(x * 0.17)
  if (y > cliffTop) {
    // The sky: orange at the cliff, violet above it, deep blue overhead, the last of the sun
    // behind the cliff at the left, cloud lit from below, and the first stars.
    const up = clamp((y - 70) / 30, 0, 1)
    const low = smoothstep(0, 0.5, up)
    const high = smoothstep(0.4, 1, up)
    const sunX = x - wide * 0.3
    const warmth = exp(-(sunX * sunX * 0.2 + (y - 72) * (y - 72)) / 420)
    red = mix(mix(1, 0.62, low), 0.1, high) + 0.2 * warmth
    green = mix(mix(0.6, 0.36, low), 0.13, high) + 0.22 * warmth
    blue = mix(mix(0.34, 0.56, low), 0.36, high)
    const drift = time * 0.012
    const cloud = smoothstep(0.45, 0.85, (0.5 + 0.5 * sin(x * 0.055 + drift + 3 * sin(y * 0.1 + drift))) * (0.55 + 0.45 * sin(y * 0.19 + x * 0.025 + 1)))
    paint(mix(1, 0.66, up), mix(0.6, 0.46, up), mix(0.48, 0.7, up), cloud * 0.65)
    const star = hash(floor(x / 2.4), floor(y / 2.4))
    const sx = fract(x / 2.4) - 0.5
    const sy = fract(y / 2.4) - 0.5
    paint(1, 0.95, 0.85, star > 0.9 ? high * (1 - cloud) * clamp(1.3 - (sx * sx + sy * sy) * 90, 0, 1) * (0.55 + 0.45 * sin(time * (1 + star * 3) + star * 90)) : 0)
    // A few birds crossing, each two strokes that beat.
    const flockX = fract(time * 0.008 + 0.2) * (wide + 40) - 20
    const flockY = 87 + 3 * sin(time * 0.2)
    if (abs(x - flockX + 3) < 6 && abs(y - flockY) < 4) {
      const bird = (ox: number, oy: number, beat: number) => {
        const bx = abs(x - flockX - ox)
        const by = y - flockY - oy - (0.35 + 0.35 * sin(time * 6 + beat)) * bx
        return bx < 1.3 ? abs(by) : 9
      }
      const wings = min(min(bird(0, 0, 0), bird(-3, 1.2, 2)), min(bird(-2.4, -1.6, 4), bird(-5.6, 0.4, 1)))
      paint(0.14, 0.08, 0.16, clamp(1.4 - wings / 0.14, 0, 1))
    }
    // Trees along the top of the cliff, their crowns catching the light.
    const crowns = cliffTop + 1.2 + 1.7 * abs(sin(x * 0.8 + 2 * sin(x * 0.19)))
    if (y < crowns) {
      const top = clamp((y - crowns + 0.7) / 0.7, 0, 1)
      paint(mix(0.08, 0.5, top), mix(0.15, 0.36, top), mix(0.12, 0.16, top), 1)
    }
  } else {
    // The cliff: sandstone in bands, cracked and ledged, gold where the last light reaches it
    // and dusky toward its foot.
    const depth = clamp((cliffTop - y) / 40, 0, 1)
    const strata = 0.5 + 0.5 * sin(y * 1.3 + 2.2 * sin(x * 0.07) + 1.2 * sin(x * 0.023))
    const crack = fract(x * 0.31 + 0.7 * sin(y * 0.21 + x * 0.05)) < 0.07 ? 0.84 : 1
    const ledge = fract((y + 3 * sin(x * 0.04)) / 11) < 0.07 ? 0.8 : 1
    const grit = 0.94 + 0.12 * hash(floor(x * 2.2), floor(y * 2.2))
    let carve = (1.08 - 0.42 * depth) * (0.88 + 0.12 * strata) * crack * ledge * grit * (cliffTop - y < 0.7 ? 1.25 : 1)

    // The faces. One is worked out for each pixel: the one whose place along the cliff it is in.
    const pitch = wide * 0.105
    const slot = floor((x - wide * 0.215) / pitch + 0.5)
    if (slot > -0.5 && slot < 4.5 && y > 41 && y < 75) {
      const u = (x - wide * 0.215 - slot * pitch) / 7.8
      const v = (y - 58.5 - 3 * sin(slot * 3.1416 + 1.5708)) / 7.8
      const jaw = 0.84 - 0.27 * clamp(-v, 0, 1)
      const head = sqrt((u / jaw) * (u / jaw) + (v > 0 ? v * v : v * v * 0.86))
      let inside = head < 1 ? 1 : 0
      let hair = 0
      if (slot < 0.5) {
        const beard = v < -0.42 && v > -1.65 && abs(u) < 0.5 * (v + 1.75) / 1.3 ? 1 : 0
        inside = max(inside, beard)
        hair = beard
      }
      if (slot > 0.5 && slot < 1.5) {
        const knot = u * u + (v - 1.2) * (v - 1.2) < 0.085 ? 1 : 0
        inside = max(inside, knot)
        hair = max(knot, v > 0.62 - 0.35 * u * u ? 1 : 0)
      }
      if (slot > 1.5 && slot < 2.5) {
        const bob = sqrt((u / 1.04) * (u / 1.04) + (v - 0.12) * (v - 0.12)) < 1 && v > -0.85 ? 1 : 0
        hair = bob > 0.5 && (v > 0.44 || abs(u) > 0.56) ? 1 : 0
        inside = max(inside, bob)
      }
      if (slot > 2.5 && slot < 3.5) {
        const spike = abs(fract(u * 2.3 + v * 0.6) - 0.5) * 2
        const crown = v > 0.1 && head < 1 + 0.32 * spike ? 1 : 0
        hair = max(crown > 0.5 && head > 1 ? 1 : 0, v > 0.46 + 0.16 * abs(fract(u * 3.1) - 0.5) * 2 ? 1 : 0)
        inside = max(inside, crown)
      }
      if (slot > 3.5) {
        const hood = sqrt((u / 1.06) * (u / 1.06) + ((v - 0.12) / 1.2) * ((v - 0.12) / 1.2)) < 1 ? 1 : 0
        const open = sqrt((u / 0.62) * (u / 0.62) + ((v + 0.06) / 0.84) * ((v + 0.06) / 0.84)) < 1 ? 1 : 0
        inside = max(inside, hood)
        hair = hood > 0.5 && open < 0.5 ? 1 : 0
      }
      if (inside > 0.5) {
        // Lit from the left, where the sun went down.
        const side = 1.12 - 0.3 * u
        if (hair > 0.5) {
          carve = carve * 0.72 * side * (0.88 + 0.12 * sin(u * 16 + v * 4))
        } else {
          const au = abs(u)
          const brow = v > 0.31 && v < 0.39 && au > 0.16 && au < 0.56 ? 1.22 : 1
          // Each eye is a level, open oval: a heavy upper lid, a light lower one, and a round iris.
          const ex = (au - 0.36) / 0.21
          const ey = (v - 0.07) / 0.15
          const eye = ex * ex + ey * ey
          const iris = (au - 0.36) * (au - 0.36) + (v - 0.07) * (v - 0.07) < 0.0085 ? 1 : 0
          const socket = eye < 1 ? (iris > 0.5 ? 0.45 : ey > 0.45 ? 0.4 : ey < -0.7 ? 0.78 : 1.12) : 1
          const nose = u > 0 && u < 0.07 && v > -0.3 && v < -0.1 ? 0.7 : 1
          const lines = au < 0.2 && v > -0.56 && v < -0.5 ? 0.55 : 1
          carve = carve * 1.14 * side * brow * socket * nose * lines * (head > 0.88 ? 0.78 : 1) * (v < -0.7 ? 0.9 : 1)
        }
      } else {
        // The shadow each head throws on the rock beside it.
        const su = u - 0.16
        const sv = v + 0.14
        carve = carve * (su * su / 0.72 + sv * sv / 1.12 < 1 ? 0.66 : 1)
      }
    }
    // A stairway cut into the rock at the right, back and forth up the cliff.
    const flight = abs(x - wide * 0.845 - abs(fract((y - 38) / 10) * 2 - 1) * 9)
    carve = carve * (y > 38 && y < cliffTop - 2 && flight < 1.1 ? (flight < 0.5 ? 1.3 : 0.76) : 1)
    paint(mix(0.92, 0.5, depth) * carve, mix(0.62, 0.34, depth) * carve, mix(0.34, 0.36, depth) * carve, 1)
  }

  // Trees at the foot of the cliff, behind the houses.
  const grove = 39 + 2.2 * abs(sin(x * 0.6 + 2 * sin(x * 0.17)))
  if (y < grove) {
    const top = clamp((y - grove + 1) / 1, 0, 1)
    paint(mix(0.1, 0.3, top), mix(0.17, 0.3, top), mix(0.15, 0.16, top), 1)
  }

  // A row of houses: every house has plaster walls with a timber band and windows that come on
  // and go off, under a tiled roof in one of four colours.
  const row = (base: number, cellW: number, tall: number, seed: number, dim: number) => {
    const at = x / cellW + seed
    const col = floor(at)
    const pick = hash(col, seed * 7 + 3)
    const hx = (fract(at) - 0.5) * cellW
    const ax = abs(hx)
    const half = cellW * (0.3 + 0.14 * fract(pick * 7.1))
    const wallTop = base + tall * (0.55 + 0.45 * fract(pick * 3.3))
    const rise = y - wallTop
    const roofTall = tall * 0.42
    const kind = fract(pick * 5.7)
    if (rise > 0) {
      const roof = rise < roofTall && ax < (half + 1) * (1 - 0.72 * rise / roofTall) ? 1 : 0
      const tile = (fract(rise * 2.2) < 0.25 ? 0.8 : 1) * (hx < 0 ? 1.12 : 0.74) * (rise > roofTall * 0.88 ? 1.35 : 1) * dim
      paint((kind < 0.3 ? 0.68 : kind < 0.55 ? 0.15 : kind < 0.8 ? 0.76 : 0.27) * tile, (kind < 0.3 ? 0.28 : kind < 0.55 ? 0.43 : kind < 0.8 ? 0.53 : 0.33) * tile, (kind < 0.3 ? 0.16 : kind < 0.55 ? 0.41 : kind < 0.8 ? 0.2 : 0.52) * tile, roof)
    } else {
      const wall = ax < half ? 1 : 0
      const shade = (hx < 0 ? 0.62 : 0.44) * (rise > -0.55 ? 0.6 : 1) * dim
      const bay = floor(hx / 2.6 + 0.5)
      const floorAt = -rise / 3.4
      const wx = abs(fract(hx / 2.6 + 0.5) - 0.5)
      const wy = fract(floorAt)
      const glass = wx < 0.22 && wy > 0.3 && wy < 0.74 && ax < half - 0.6 ? 1 : 0
      const lit = hash(col * 3 + bay + 17, floor(floorAt) + seed + floor(time * 0.04 + pick * 9)) > 0.64 ? 1 : 0
      paint(0.86 * shade, 0.74 * shade, 0.58 * shade, wall)
      paint(mix(0.1, 1, lit) * (lit > 0.5 ? flame : 1), mix(0.1, 0.8, lit) * (lit > 0.5 ? flame : 1), mix(0.18, 0.42, lit), wall * glass)
      lamp = lamp + wall * glass * lit * 0.05 * flame
    }
  }
  if (y > 33 && y < 50) row(36, 9, 7, 0.37, 0.72)
  if (y > 21 && y < 44) row(25, 12.5, 10, 5.61, 0.88)
  if (y < 31) row(11, 17, 10, 9.13, 1)

  // The tower at the right: three roofs of green tile with eaves that turn up at the tips, each
  // narrower than the one below, red walls with lit windows, a cap, and a ringed spire.
  const gx = x - wide * 0.915
  const gy = y - 16
  if (abs(gx) < 11.5 && gy > 0 && gy < 44) {
    const tierTall = 9.5
    const tier = clamp(floor(gy / tierTall), 0, 2)
    const within = gy - tier * tierTall
    const reach = 9.6 - 1.9 * tier
    const tip = abs(gx) / reach
    const curl = tierTall * 0.3 * tip * tip * tip
    const body = gy < tierTall * 3 ? 1 : 0
    const eave = within > tierTall * 0.6 + curl && within < tierTall * 0.84 + curl * 1.2 && tip < 1 ? 1 : 0
    const wall = within < tierTall * 0.7 && abs(gx) < reach * 0.52 ? 1 : 0
    const sunny = gx < 0 ? 1 : 0.55
    const pane = abs(fract(gx / 2.2 + 0.5) - 0.5) < 0.24 && within > tierTall * 0.2 && within < tierTall * 0.5 ? 1 : 0
    paint(mix(0.6 * sunny, flame, pane), mix(0.2 * sunny, 0.8 * flame, pane), mix(0.15 * sunny, 0.42, pane), body * wall)
    lamp = lamp + body * wall * pane * 0.05 * flame
    const rim = within > tierTall * 0.78 + curl * 1.2 ? (gx < 0 ? 1 : 0.25) : 0
    const cap = gy > tierTall * 2.84 && gy < tierTall * 3 + 4 * (1 - abs(gx) / 3.6) ? 1 : 0
    paint(mix(0.12, 0.8, rim), mix(0.34, 0.6, rim), mix(0.28, 0.3, rim), max(body * eave, cap))
    const spire = gy > tierTall * 3 && gy < tierTall * 3 + 10 && abs(gx) < 0.24 ? 1 : 0
    const rings = gy > tierTall * 3 + 4.5 && gy < tierTall * 3 + 8.5 && fract(gy / 1.1) < 0.5 && abs(gx) < 0.6 ? 1 : 0
    paint(0.2, 0.14, 0.12, max(spire, rings))
  }

  // Smoke from two chimneys, curling as it climbs.
  const smoke = (cx: number, from: number) => {
    const rise = y - from
    const off = x - cx - (0.5 + 0.13 * rise) * sin(rise * 0.45 - time * 0.8)
    paint(0.78, 0.68, 0.72, rise > 0 && rise < 22 ? 0.32 * clamp(1 - abs(off) / (0.7 + 0.1 * rise), 0, 1) * clamp(1 - rise / 22, 0, 1) : 0)
  }
  if (y > 36 && y < 62) {
    smoke(wide * 0.275, 37)
    smoke(wide * 0.69, 39)
  }

  // A string of paper lanterns across the roofs.
  const sag = (x / wide - 0.5) * (x / wide - 0.5)
  const wire = 30 + 22 * sag
  if (abs(y - wire + 1.2) < 4) {
    paint(0.1, 0.08, 0.1, abs(y - wire) < 0.13 ? 0.9 : 0)
    const hung = floor(x / 8)
    const lx = (fract(x / 8) - 0.5) * 8 - 0.35 * sin(time * 1.5 + hung)
    const ly = y - wire + 1.9
    const shell = lx * lx / 0.85 + ly * ly / 1.7
    const paper = hash(hung, 4)
    paint(flame, (paper > 0.5 ? 0.36 : 0.62) * flame, (paper > 0.5 ? 0.2 : 0.25) * flame, shell < 1 ? 1 : 0)
    paint(0.16, 0.08, 0.08, lx * lx < 0.5 && abs(abs(ly) - 1.36) < 0.12 ? 1 : 0)
    lamp = lamp + 0.22 * flame * exp(-shell / 3.5)
  }

  // The foreground: a tree behind a roof of red tile at the lower left, and trees at the lower
  // right, their leaves stirring.
  const canopy = (cx: number, cy: number, r: number) => {
    const dx = x - cx - 0.4 * sin(time * 0.7 + cy)
    const dy = y - cy
    const edge = r * (1 + 0.09 * sin(dx * 1.1 + time * 0.5) + 0.09 * sin(dy * 1.3 + 2))
    const d = sqrt(dx * dx + dy * dy * 1.3)
    const light = clamp(0.45 + (dy / r) * 0.6 - (dx / r) * 0.35, 0, 1) * (0.7 + 0.5 * hash(floor(x * 1.2), floor(y * 1.2)))
    paint(mix(0.04, 0.3, light), mix(0.1, 0.36, light), mix(0.09, 0.14, light), clamp((edge - d) * 2, 0, 1))
  }
  if (x > wide * 0.72 && y < 32) {
    canopy(wide * 0.99, 11, 16)
    canopy(wide * 0.84, 2, 9)
  }
  if (x < wide * 0.42 && y < 28) {
    canopy(wide * 0.2, 16, 9)
    const eaveAt = 13.5 - (x - wide * 0.16) * 0.14
    if (y < eaveAt) {
      const down = eaveAt - y
      const course = floor(down / 1.7)
      const tile = (fract(down / 1.7) < 0.2 || abs(fract(x / 2 + course * 0.5) - 0.5) < 0.08 ? 0.66 : 1) * (down < 0.9 ? 1.5 : 1)
      paint(0.62 * tile, 0.24 * tile, 0.15 * tile, 1)
    }
  }

  // The last of the sun low at the left, and the lamplight.
  const glow = 0.16 * exp(-((x - wide * 0.3) * (x - wide * 0.3) * 0.2 + (y - 74) * (y - 74)) / 300)
  red = red + glow + lamp
  green = green + glow * 0.66 + lamp * 0.62
  blue = blue + glow * 0.3 + lamp * 0.25

  // Leaves on the wind in two depths: each a small oval that turns over as it goes, and is
  // pushed away by a pointer.
  let leaf = 0
  let gold = 0
  const sway = 1.6 * sin(time * 0.5 + y * 0.1) + gust * 3.2
  const leaves = (cell: number, speed: number, wind: number, seed: number, big: number, bright: number, tint: number) => {
    const px = x + pushX - time * wind + sway
    const py = y + pushY + time * speed
    const col = floor(px / cell)
    const rowAt = floor(py / cell)
    const pick = hash(col + seed, rowAt)
    const dx = px - (col + 0.2 + 0.6 * fract(pick * 13.7)) * cell
    const dy = py - (rowAt + 0.2 + 0.6 * fract(pick * 47.3)) * cell
    const turn = pick * 40 + time * (0.7 + pick)
    const ca = sin(turn + 1.5708)
    const sa = sin(turn)
    const rx = dx * ca + dy * sa
    const ry = dy * ca - dx * sa
    const flip = 0.3 + 0.7 * abs(2 * fract(time * 0.2 + pick * 9) - 1)
    const shape = pick > 0.8 ? bright * clamp((1 - (rx * rx) / (big * big) - (ry * ry) / (big * big * 0.3 * flip * flip)) * 3, 0, 1) : 0
    gold = shape > leaf ? tint : gold
    leaf = max(leaf, shape)
  }
  leaves(8, 2.4, 5, 5, 0.55, 0.75, 0)
  leaves(13, 3.8, 8, 23, 0.9, 1, 1)
  return vec4(clamp(mix(red, mix(0.42, 0.98, gold), leaf), 0, 1), clamp(mix(green, mix(0.7, 0.7, gold), leaf), 0, 1), clamp(mix(blue, mix(0.26, 0.2, gold), leaf), 0, 1), 1)
})

export default shader({ fps: 30, passes: [village] })

// Kintsugi Live. A dark glazed bowl that was dropped once and mended with gold, seen up close. The
// cracks run out from the place it struck, as they do in real china, long ones outward and short
// ones across, and every one is filled with a raised bead of gold. A few of the pieces came from
// other bowls: indigo with waves, celadon with linked rings, gray raku with a fine crackle. Mending
// with another bowl's pieces is an old practice too, called yobitsugi. Each piece sits at its own
// slight angle, so a reflection crossing the bowl breaks at every seam. A lamp drifts overhead, gold
// dust glints, and now and then a warm light runs out along the seams from the center. A pointer is
// a second lamp, and a press melts the gold around it and sends the glow out through the cracks.
// Two buffers and a picture. "seams" is the cracks and "glaze" the pieces, both worked out once and
// kept; the picture lights them.
import { PI, abs, atan, buffer, clamp, cos, exp, floor, fract, log, max, min, mix, picture, pointers, pow, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// Soft noise: a number for every whole point, eased between them.
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = x - ix
  const fy = y - iy
  const ex = fx * fx * (3 - 2 * fx)
  const ey = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ex), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ex), ey)
}

// Where the bowl struck: across as a share of the width, up as a share of the height. Beside the
// chat, and clear of a panel at the right.
const HIT_AT = 0.85
const HIT_UP = 0.4

// The cracks. x: how far this place is from the nearest one, in half-widths of its bead, so the
// gold is where x is under 1. y and z: which way the bead slopes here. w: which piece this is.
// The pieces are the cells of a Voronoi drawn on rings and spokes around the strike, so they start
// small and grow outward, and their edges run outward and across.
const seams = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const x = (p.uv.x * size.x) / size.y
  const y = p.uv.y
  // A crack wanders on its way: a slow bend, a wobble, and a fine roughness.
  const wx = x + 0.075 * (noise(x * 2.7, y * 2.7) - 0.5) + 0.02 * (noise(x * 10, y * 10 + 7) - 0.5) + 0.0045 * (noise(x * 48, y * 48 + 3) - 0.5)
  const wy = y + 0.075 * (noise(x * 2.7 + 19, y * 2.7 + 5) - 0.5) + 0.02 * (noise(x * 10 + 31, y * 10) - 0.5) + 0.0045 * (noise(x * 48 + 11, y * 48) - 0.5)
  const dx = wx - (HIT_AT * size.x) / size.y
  const dy = wy - HIT_UP
  const far = max(sqrt(dx * dx + dy * dy), 0.004)
  const turn = atan(dy, dx)

  let ratio = 1000
  let slopeX = 0
  let slopeY = 0
  let piece = 0
  // One set of cracks: `around` pieces to a ring. Keeps whichever crack is nearer in its own widths.
  const crack = (around: number, seed: number, wide: number, isFirst: boolean) => {
    const k = around / (2 * PI)
    const u = log(far) * k * 0.8 + seed
    const v = (turn / (2 * PI) + 0.5) * around
    const cu = floor(u)
    const cv = floor(v)
    let best = 100
    let bu = 0
    let bv = 0
    let id = 0
    for (const j of [-1, 0, 1]) {
      for (const i of [-1, 0, 1]) {
        const row = cu + i
        const col = cv + j - around * floor((cv + j) / around)
        const h = hash(row * 7 + seed, col * 13 + 5)
        const ox = i + 0.12 + 0.76 * h - (u - cu)
        const oy = j + 0.12 + 0.76 * fract(h * 57.31) - (v - cv)
        const d = ox * ox + oy * oy
        if (d < best) {
          best = d
          bu = ox
          bv = oy
          id = fract(h * 91.7)
        }
      }
    }
    let edge = 100
    let nu = 0
    let nv = 0
    for (const j of [-2, -1, 0, 1, 2]) {
      for (const i of [-2, -1, 0, 1, 2]) {
        const row = cu + i
        const col = cv + j - around * floor((cv + j) / around)
        const h = hash(row * 7 + seed, col * 13 + 5)
        const ox = i + 0.12 + 0.76 * h - (u - cu) - bu
        const oy = j + 0.12 + 0.76 * fract(h * 57.31) - (v - cv) - bv
        const l = sqrt(ox * ox + oy * oy)
        if (l > 0.0001) {
          const d = ((bu + ox * 0.5) * ox + (bv + oy * 0.5) * oy) / l
          if (d < edge) {
            edge = d
            nu = ox / l
            nv = oy / l
          }
        }
      }
    }
    const r = (edge * far) / (k * 0.9) / wide
    if (isFirst) piece = id
    if (r < ratio) {
      ratio = r
      // Away from the crack, turned from rings and spokes to across and up.
      slopeX = -(nu * cos(turn) - nv * sin(turn))
      slopeY = -(nu * sin(turn) + nv * cos(turn))
    }
  }
  // The gold is thicker near the strike, and swells and thins along its way.
  const swell = 0.55 + 0.9 * noise(x * 13 + 2, y * 13)
  crack(10, 108, (0.0033 + 0.0032 * exp(-far * 5)) * swell, true)
  // Some of the pieces are broken again, by finer cracks.
  const own = piece
  if (fract(own * 7.7) > 0.42) crack(23, 90, 0.0013 * swell, false)
  // The strike itself, where a chip was lost: filled with gold.
  const chip = (far - 0.017) / 0.004
  if (chip < ratio) {
    ratio = max(chip, 0)
    slopeX = cos(turn)
    slopeY = sin(turn)
  }
  return vec4(min(ratio, 200), slopeX, slopeY, own)
})

// The pieces: their own color, kept as its square root so the darks stay smooth, and in the last
// lane the gold dust sprinkled by the seams, 0 for none and otherwise a number of the speck's own.
const glaze = buffer({ once: true, filter: 'linear' }, p => {
  const x = (p.uv.x * size.x) / size.y
  const y = p.uv.y
  const seam = seams.sample(p.uv)
  const kind = fract(seam.w * 23.3)
  const cloud = noise(x * 3.3, y * 3.3 + 40) * 0.6 + noise(x * 9.1 + 5, y * 9.1) * 0.4
  const grain = noise(x * 170, y * 170)

  // Most of it is black glaze, pooling blue where it ran thick.
  let r = 0.019 + 0.014 * cloud
  let g = 0.024 + 0.024 * cloud
  let b = 0.036 + 0.05 * cloud
  if (kind > 0.6 && kind < 0.76) {
    // Indigo, with rows of waves: rings of rings, each row in front of the one above.
    const s = 0.052
    let line = 0
    let isDone = false
    for (const k of [0, 1, 2, 3]) {
      const row = floor(y / (s * 0.5)) - 1 + k
      const shift = fract(row / 2) > 0.25 ? 0.5 : 0
      const cx = (floor(x / s - shift + 0.5) + shift) * s
      const ex = x - cx
      const ey = y - row * s * 0.5
      const d = sqrt(ex * ex + ey * ey) / (s * 0.5)
      if (!isDone && d < 1 && ey > -s * 0.5) {
        isDone = true
        line = smoothstep(0.1, 0.03, abs(fract(d * 3 + 0.02) - 0.5) - 0.32)
      }
    }
    r = 0.022 + 0.012 * cloud + line * 0.05
    g = 0.04 + 0.02 * cloud + line * 0.085
    b = 0.12 + 0.05 * cloud + line * 0.13
  }
  if (kind >= 0.76 && kind < 0.89) {
    // Celadon, with linked rings.
    const s = 0.044
    let ring = 1
    for (const j of [0, 1]) {
      for (const i of [0, 1]) {
        const ex = x / s - floor(x / s) - i
        const ey = y / s - floor(y / s) - j
        ring = min(ring, abs(sqrt(ex * ex + ey * ey) - 0.707))
      }
    }
    const line = smoothstep(0.06, 0.02, ring)
    r = 0.03 + 0.016 * cloud + line * 0.05
    g = 0.085 + 0.04 * cloud + line * 0.085
    b = 0.078 + 0.036 * cloud + line * 0.075
  }
  if (kind >= 0.89) {
    // Gray raku, with the fine net of cracks its glaze takes on as it cools.
    const cx = x * 30 + 2 * noise(x * 14, y * 14)
    const cy = y * 30 + 2 * noise(x * 14 + 8, y * 14 + 3)
    let one = 9
    let two = 9
    for (const j of [-1, 0, 1]) {
      for (const i of [-1, 0, 1]) {
        const h = hash(floor(cx) + i, floor(cy) + j)
        const ex = i + h - fract(cx)
        const ey = j + fract(h * 33.7) - fract(cy)
        const d = sqrt(ex * ex + ey * ey)
        two = d < one ? one : min(two, d)
        one = min(one, d)
      }
    }
    const net = smoothstep(0.07, 0.01, two - one)
    const ash = 0.105 + 0.05 * cloud - 0.075 * net
    r = ash * 1.06
    g = ash
    b = ash * 0.97
  }
  const mottle = 0.86 + 0.28 * grain

  // Gold dust, thick beside the seams and gone a little way off.
  const cell = 0.0052
  const hx = floor(x / cell)
  const hy = floor(y / cell)
  const h = hash(hx + 3, hy + 71)
  const ex = x / cell - hx - 0.25 - 0.5 * fract(h * 19.1)
  const ey = y / cell - hy - 0.25 - 0.5 * fract(h * 87.3)
  const close = exp(-seam.x * 0.075) * smoothstep(0.35, 0.7, noise(x * 6 + 60, y * 6))
  const isDust = h < close * 0.27 && ex * ex + ey * ey < 0.03 + 0.06 * fract(h * 141)
  return vec4(sqrt(r * mottle), sqrt(g * mottle), sqrt(b * mottle), isDust ? 0.1 + 0.9 * fract(h * 311.7) : 0)
})

const bowl = picture(p => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const uv = vec2(p.point.x / size.x, y)
  const seam = seams.sample(uv)
  const paint = glaze.sample(uv)

  // What the pointers do: one is a lamp held over the bowl, and a press melts the gold and sends
  // the glow outward.
  let lampX = 0
  let lampY = 0
  let lamp = 0
  let heat = 0
  let shake = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const fx = finger.at.x / size.y
    const fy = finger.at.y / size.y
    lampX = here > lamp ? fx : lampX
    lampY = here > lamp ? fy : lampY
    lamp = max(lamp, here)
    const dx = x - fx
    const dy = y - fy
    const far = sqrt(dx * dx + dy * dy)
    const front = far - finger.age * 0.85
    heat = max(heat, finger.down * exp(-finger.age * 0.9) * (exp(-front * front * 90) + 0.7 * exp(-far * far * 26)))
    shake = max(shake, finger.down * exp(-finger.age * 5) * exp(-far * far * 3))
  }

  // Now and then a warm light runs out along the seams from where the bowl struck.
  const hx = x - HIT_AT * wide
  const hy = y - HIT_UP
  const out = sqrt(hx * hx + hy * hy)
  const run = fract(time / 13) * 2.6 - 0.15
  heat = max(heat, 0.55 * exp(-(out - run) * (out - run) * 60) * smoothstep(2, 0.6, run))

  // Each piece leans its own way, and jumps a little at a press.
  const leanX = fract(seam.w * 17.3) - 0.5
  const leanY = fract(seam.w * 43.9) - 0.5
  const jolt = 1 + shake * 2.5

  // The drifting lamp: a soft pool of light on the glaze, and a tall window reflected in it.
  const sunX = wide * (0.5 + 0.36 * sin(time * 0.09))
  const sunY = 0.74 + 0.16 * sin(time * 0.137 + 1)
  const gx = x - sunX + leanX * 0.42 * jolt
  const gy = y - sunY + leanY * 0.42 * jolt
  const pool = exp(-(gx * gx + gy * gy) * 3.4)
  const along = gx * 0.86 + gy * 0.5
  const across = gy * 0.86 - gx * 0.5
  const pane = smoothstep(0.115, 0.095, abs(along)) * smoothstep(0.31, 0.27, abs(across)) * smoothstep(0.004, 0.01, abs(along)) * smoothstep(0.004, 0.01, abs(across - 0.05))
  const px2 = x - lampX + leanX * 0.12 * jolt
  const py2 = y - lampY + leanY * 0.12 * jolt
  const near2 = px2 * px2 + py2 * py2
  const spot = lamp * exp(-near2 * 26)
  const point = lamp * exp(-near2 * 900)

  // The glaze: its color where light falls, and the light it throws back, cooler than the gold.
  const lit = 0.72 + 1.5 * pool + 3 * spot
  const shine = 0.05 * pool + 0.075 * pane * (0.7 + 0.6 * pool) + 0.09 * spot + 0.55 * point
  // The gold stands proud of the glaze and keeps a little light from it.
  const shade = 1 - 0.55 * exp(-max(seam.x - 1, 0) * 0.55)
  let r = paint.x * paint.x * lit * shade + shine * 0.86
  let g = paint.y * paint.y * lit * shade + shine * 0.95
  let b = paint.z * paint.z * lit * shade + shine * 1.08

  // Hot gold lights the glaze beside it.
  const halo = heat * exp(-max(seam.x - 1, 0) * 0.16)
  r = r + halo * 0.5
  g = g + halo * 0.2
  b = b + halo * 0.035

  // Dust: every speck catches the light at its own moment.
  const speck = paint.w
  const wink = pow(0.5 + 0.5 * sin(time * (0.5 + speck) + speck * 90 + (x + y) * 5), 6)
  const dust = speck > 0.05 ? 0.2 + 0.75 * wink + 0.6 * spot + 0.5 * pool : 0
  r = r + dust * 0.72
  g = g + dust * 0.5
  b = b + dust * 0.2

  // The bead of gold: round across, a little hammered along, lit by both lamps.
  const s = clamp(seam.x, 0, 1)
  const dent = noise(x * 95, y * 95) - 0.5
  const dent2 = noise(x * 95 + 40, y * 95 + 9) - 0.5
  const nx = seam.y * s * 0.86 + dent * 0.6
  const ny = seam.z * s * 0.86 + dent2 * 0.6
  const nz = sqrt(max(1 - nx * nx - ny * ny, 0.05))
  const ax = sunX - x
  const ay = sunY - y
  const al = 1 / sqrt(ax * ax + ay * ay + 0.16)
  const one = max((nx * ax + ny * ay + nz * 0.4) * al, 0)
  const bx = lampX - x
  const by = lampY - y
  const bl = 1 / sqrt(bx * bx + by * by + 0.02)
  const two = lamp * max((nx * bx + ny * by + nz * 0.14) * bl, 0) * exp(-(bx * bx + by * by) * 7)
  // What it reflects: a bright room above and a dark table below.
  const sky = 0.5 + 0.5 * ny
  const tone = 0.12 + 0.34 * sky * sky + 0.42 * one + 0.75 * two
  const spark = pow(one, 14) * 0.75 + pow(two, 10) * 0.9
  let gr = mix(0.2, 1, min(tone * 1.25, 1)) + spark
  let gg = mix(0.1, 0.74, min(tone * 1.15, 1)) + spark * 0.9
  let gb = mix(0.03, 0.3, min(tone, 1)) + spark * 0.6
  // Molten where it is hot.
  const melt = min(heat * 1.15, 1)
  gr = mix(gr, 1.05, melt)
  gg = mix(gg, 0.62 + 0.3 * melt * (1 - s), melt)
  gb = mix(gb, 0.2 + 0.35 * melt * (1 - s), melt)
  const gold = smoothstep(1.2, 0.8, seam.x)
  r = mix(r, gr, gold)
  g = mix(g, gg, gold)
  b = mix(b, gb, gold)

  // The corners fall away.
  const ex = uv.x - 0.5
  const ey = y - 0.5
  const frame = 1 - 0.75 * (ex * ex + ey * ey)
  return vec4(min(r, 1) * frame, min(g, 1) * frame, min(b, 1) * frame, 1)
})

export default shader({ fps: 30, passes: [seams, glaze, bowl] })

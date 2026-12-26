// Toy Bricks Live. A picture built the way a brick mosaic is: thousands of small square plates of
// bright toy plastic pressed onto a baseplate, each with one round blank stud on top. Together they
// make a seaside at dusk. A low sun sits over the water beside the chat with a sailboat in front of
// it, a striped lighthouse stands on a rocky point at the other side with its lamp lit, the sea
// runs along the foot in stepped bands of blue, and stars come out in the dark sky above. The
// lighthouse, the rocks, the boat, and the sun are built a plate or two higher than the sky, so
// they throw real shadows on the plates below.
// The room light slides slowly from one side to the other, so the glint on every stud moves. The
// lighthouse beam sweeps round and brightens the studs it crosses, clear studs (stars, windows,
// the lamp) glow and twinkle, and the bands of the sea change shade in turn, so the water rolls.
// A pointer is a lamp held close to the plastic, and a press sends a ring out across the plate:
// each stud it reaches pops up a little and settles.
// The plate is built once: each spot finds its stud, the stud takes the color of the design at its
// own middle, and the buffer keeps that color with the height of the plastic. The picture lights it.
import { abs, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const qx = abs(x) - w + r
  const qy = abs(y) - h + r
  const ox = max(qx, 0)
  const oy = max(qy, 0)
  return min(max(qx, qy), 0) + sqrt(ox * ox + oy * oy) - r
}

// Placed from the middle of the chat (0.58 of the width) across, in window heights.
const MIDDLE = 0.58
// A stud: fifty-two rows of them fill the window's height.
const T = 1 / 52
// Where things stand, counted in studs from the middle of the chat and up from the foot.
const SEA = 15
const SUN_X = -31
const SUN_Y = 21.5
const MAST = -23.5
const TOWER = 28.5
const LAMP_UP = 40.5

// The colors of the sea's bands, by how far a stud is through its roll (0 to 1).
const seaRed = (s: number) => (s < 0.3 ? 0.02 : s < 0.62 ? 0.03 : s < 0.95 ? 0.07 : 0.8)
const seaGreen = (s: number) => (s < 0.3 ? 0.07 : s < 0.62 ? 0.17 : s < 0.95 ? 0.42 : 0.82)
const seaBlue = (s: number) => (s < 0.3 ? 0.24 : s < 0.62 ? 0.52 : s < 0.95 ? 0.7 : 0.8)

// The design, stud by stud. Asked for part 0 it answers the stud's color (xyz) and how many plates
// high it stands (w). Asked for part 1 it answers how much the stud glows by itself (x), its place
// in the sea's roll, or 0 off the sea (y), and a chance of its own (z).
const stud = (i: number, j: number, part: number) => {
  const X = i + 0.5
  const Y = j + 0.5
  const dither = i + j - 2 * floor((i + j) / 2)
  // The sky: dark blue, then level bands that warm toward the horizon, each edge stepped. The
  // bands stand taller at the sides, tallest round the sun, and low behind the chat.
  const sunX = X - SUN_X
  const near = exp(-(sunX * sunX) / 300)
  const side = 0.6 + 0.4 * smoothstep(8, 30, abs(X + 2))
  const up = Y - SEA
  let r = 0.02
  let g = 0.07
  let b = 0.24
  let high = 0
  let glow = 0
  let sea = 0
  const put = (d: number, cr: number, cg: number, cb: number, plates: number, lit: number) => {
    if (d < 0) {
      r = cr
      g = cg
      b = cb
      high = plates
      glow = lit
      sea = 0
    }
  }
  put(up - (15 + 9 * near) * side - dither, 0.03, 0.17, 0.52, 0, 0)
  // Stars: clear studs here and there in the dark part of the sky.
  const own = hash(i * 1.31 + 57, j * 1.73 + 91)
  put(up > (7.5 + 8 * near) * side + 3 && own > 0.972 && (abs(X - TOWER) > 6 || Y > 47) ? -1 : 1, own > 0.988 ? 0.8 : 0.82, own > 0.988 ? 0.6 : 0.82, own > 0.988 ? 0.04 : 0.8, 0, 0.8)
  put(up - (5 + 7 * near) * side - dither, 0.07, 0.42, 0.7, 0, 0)
  put(up - (2.2 + 4.5 * near) * side - dither, 0.78, 0.3, 0.45, 0, 0)
  put(up - (0.7 + 3 * near) * side - dither, 0.75, 0.27, 0.03, 0, 0)

  // The sun, a plate higher than the sky: an orange disc with a yellow heart.
  const sunFar = sqrt(sunX * sunX + (Y - SUN_Y) * (Y - SUN_Y))
  put(sunFar - 5.7, 0.75, 0.27, 0.03, 1, 0.2)
  put(sunFar - 3.9, 0.8, 0.6, 0.04, 1, 0.35)

  // Three small clouds, white on a pink foot.
  for (const k of [0, 1, 2]) {
    const cx = k === 0 ? -41.5 : k === 1 ? -27.5 : 33.5
    const cy = k === 0 ? 38.5 : k === 1 ? 45.5 : 47.5
    put(max(abs(Y - cy) - 0.5, abs(X - cx) - 4.6), 0.78, 0.3, 0.45, 1, 0)
    put(max(abs(Y - cy - 1) - 0.5, abs(X - cx) - 3.6), 0.82, 0.82, 0.8, 1, 0)
    put(max(abs(Y - cy - 2) - 0.5, abs(X - cx - 1) - 2.1), 0.82, 0.82, 0.8, 1, 0)
  }

  // The sea: its color is chosen in the picture, band by band, so here it is plain.
  if (Y < SEA) {
    r = 1
    g = 1
    b = 1
    high = 0
    glow = 0
    sea = 0.1 + 0.9 * fract((Y + 1.5 * sin(X * 0.33) + 0.8 * sin(X * 0.11 + 2)) / 5.5)
  }
  // The sun's path on the water, every other stud.
  put(dither > 0.5 && Y < SEA && Y > 2 ? abs(sunX) - (0.9 + (SEA - Y) * 0.17) : 1, j - 2 * floor(j / 2) > 0.5 ? 0.8 : 0.75, j - 2 * floor(j / 2) > 0.5 ? 0.6 : 0.27, j - 2 * floor(j / 2) > 0.5 ? 0.04 : 0.03, 0, 0.4)

  // The sailboat: a tan hull with a white rail, a black mast, a red jib, and a white mainsail.
  const boat = X - MAST
  put(max(abs(boat) - (4.5 - (14.5 - Y)), max(12 - Y, Y - 15)), Y > 14 ? 0.82 : 0.62, Y > 14 ? 0.82 : 0.5, Y > 14 ? 0.8 : 0.3, 1, 0)
  put(max(abs(boat) - 0.6, max(15 - Y, Y - 28)), 0.035, 0.035, 0.04, 1, 0)
  put(max(max(0.6 - boat, boat - 0.6 - (27 - Y) * 0.45), max(16 - Y, Y - 27)), 0.82, 0.82, 0.8, 2, 0)
  put(max(max(boat + 0.6, -boat - 0.6 - (25 - Y) * 0.42), max(16 - Y, Y - 25)), 0.62, 0.04, 0.035, 2, 0)
  put(max(max(0.6 - boat, boat - 2.6), abs(Y - 27.5) - 0.5), 0.62, 0.04, 0.035, 1, 0)

  // The rocky point: dark stone with paler stones in it and grass along the top.
  const rise = SEA + 4.2 * (1 - ((X - 29) / 9.5) * ((X - 29) / 9.5))
  const rock = max(Y - rise, 20.5 + max(12 - Y, 0) * 0.8 - X)
  const pale = hash(i * 3 + 1, j * 5 + 2) > 0.7
  put(rock, pale ? 0.48 : 0.16, pale ? 0.5 : 0.17, pale ? 0.52 : 0.19, 1, 0)
  put(max(rock, max(rise - 1 - Y, abs(X - 28.5) - 4.6)), 0.04, 0.2, 0.07, 1, 0)

  // The lighthouse: a tower in red and white bands that narrows as it goes up, a door, two lit
  // windows, a black gallery, the lamp room, and a red roof.
  const off = abs(X - TOWER)
  const band = floor((Y - 19) / 3.2)
  const isRed = band - 2 * floor(band / 2) > 0.5
  put(max(off - (3 - (Y - 19) * 0.075), max(19 - Y, Y - 38)), isRed ? 0.62 : 0.82, isRed ? 0.04 : 0.82, isRed ? 0.035 : 0.8, 2, 0)
  put(max(off - 0.6, max(19 - Y, Y - 21)), 0.035, 0.035, 0.04, 2, 0)
  put(max(off - 0.6, min(abs(Y - 27.5), abs(Y - 33.5)) - 0.5), 0.8, 0.6, 0.04, 2, 1)
  put(max(off - 3.1, abs(Y - 38.5) - 0.5), 0.035, 0.035, 0.04, 2, 0)
  put(max(off - 2.1, max(39 - Y, Y - 42)), 0.16, 0.17, 0.19, 2, 0)
  put(max(off - 1.6, max(39 - Y, Y - 42)), 0.8, 0.6, 0.04, 2, 1.5)
  put(max(off - (2.6 - (Y - 42.5)), max(42 - Y, Y - 45)), 0.62, 0.04, 0.035, 2, 0)
  put(max(off - 0.6, abs(Y - 45.5) - 0.5), 0.035, 0.035, 0.04, 2, 0)

  return part < 0.5 ? vec4(r, g, b, high) : vec4(glow, sea, hash(i + 311, j + 127), 0)
}

// xyz: color. w: height.
const built = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x0 = ((p.uv.x - MIDDLE) * wide) / T
  const y0 = p.uv.y / T
  const i = floor(x0)
  const j = floor(y0)
  const piece = stud(i, j, 0)
  // The plate: a square with a seam round it. The stud: a low round post in its middle, with a
  // faint dark ring where it meets the plate.
  const lx = x0 - i - 0.5
  const ly = y0 - j - 0.5
  const plate = box(lx, ly, 0.475, 0.475, 0.05)
  const post = sqrt(lx * lx + ly * ly) - 0.31
  const onPlate = smoothstep(0.02, -0.03, plate)
  const onPost = smoothstep(0.05, -0.05, post)
  const tone = (0.97 + 0.06 * hash(i + 77, j + 413)) * (1 - 0.34 * smoothstep(0.12, 0, post) * (1 - onPost)) * (1 + 0.1 * onPost)
  return vec4(
    mix(piece.x * 0.1, piece.x * tone, onPlate),
    mix(piece.y * 0.1, piece.y * tone, onPlate),
    mix(piece.z * 0.1, piece.z * tone, onPlate),
    piece.w * 0.5 + 0.3 * smoothstep(0.03, -0.05, plate) + 0.46 * onPost,
  )
})

// What each stud is besides its color. x: its own glow. y: its place in the sea's roll. z: a chance.
const kind = buffer({ scale: 0.5, once: true, float: 16, filter: 'nearest' }, p => {
  const wide = size.x / size.y
  return stud(floor(((p.uv.x - MIDDLE) * wide) / T), floor(p.uv.y / T), 1)
})

// x and y: which way a pointer's lamp lies, times its strength. z: its strength.
const lamp = buffer({ scale: 0.12, float: 16, filter: 'linear' }, p => {
  let lx = 0
  let ly = 0
  let power = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.35, 0, 1) * (1 - clamp(finger.gone / 0.8, 0, 1))
    const dx = (finger.at.x - p.uv.x * size.x) / size.y
    const dy = finger.at.y / size.y - p.uv.y
    const far = sqrt(dx * dx + dy * dy)
    const near = here * exp(-(far * far) / 0.05)
    lx = lx + (dx / (far + 0.05)) * near
    ly = ly + (dy / (far + 0.05)) * near
    power = power + near
  }
  return vec4(lx, ly, power, 1)
})

// The newest press, the same all over: where it landed, as parts of the window (x and y), and how
// long ago (z).
const struck = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0
  let atY = 0
  let age = 99
  for (const finger of pointers) {
    const newer = finger.down > 0.5 && finger.age < age ? 1 : 0
    atX = mix(atX, finger.at.x / size.x, newer)
    atY = mix(atY, finger.at.y / size.y, newer)
    age = mix(age, finger.age, newer)
  }
  return vec4(atX + 0 * p.uv.x, atY, age, 1)
})

const plate = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const x = (u - MIDDLE) * wide
  // This spot's stud, and the stud's own middle.
  const i = floor(x / T)
  const j = floor(v / T)
  const cx = (i + 0.5) * T
  const cy = (j + 0.5) * T
  // A press: a ring runs out from it, and a stud pops up as the ring goes under it.
  const hit = struck.sample(vec2(0.5, 0.5))
  const px = cx - (hit.x - MIDDLE) * wide
  const py = cy - hit.y
  const ring = sqrt(px * px + py * py) - hit.z * 0.7
  const pop = hit.z < 5 ? exp(-(ring * ring) / 0.0016) * exp(-hit.z * 0.9) : 0
  const sv = v - clamp(pop, 0, 1) * 0.0045
  const here = built.sample(vec2(u, sv))
  const slopeX = built.sample(vec2(u + 1.2 / size.x, sv)).w - built.sample(vec2(u - 1.2 / size.x, sv)).w
  const slopeY = built.sample(vec2(u, sv + 1.2 / size.y)).w - built.sample(vec2(u, sv - 1.2 / size.y)).w
  const tall = built.sample(vec2(u - 0.0024, sv + 0.0044)).w
  const shade = 1 - 0.46 * smoothstep(0.1, 0.6, tall - here.w)
  const what = kind.sample(vec2(u + clamp((cx - x) / wide, -0.012, 0.012), v + clamp(cy - v, -0.02, 0.02)))
  const work = lamp.sample(vec2(u, v))

  // The room light goes slowly from one side to the other and back.
  const way = 0.62 * sin(time * 0.09)
  const key = clamp(0.74 + 1.5 * (slopeX * (0.35 - way) - slopeY * 0.8), 0.05, 2.6) * shade
  const rake = clamp(work.z * 0.75 - 2.5 * (slopeX * work.x + slopeY * work.y), 0, 3)
  // The lighthouse beam: two arms that sweep round, bright near the lamp.
  const bx = cx - TOWER * T
  const by = cy - LAMP_UP * T
  const reach = sqrt(bx * bx + by * by) + 0.0001
  const along = abs(bx * cos(time * 0.42) + by * sin(time * 0.42)) / reach
  const beam = smoothstep(0.95, 0.998, along) * exp(-reach * 1.15) * smoothstep(0.03, 0.08, reach)

  // The sea's bands change shade in turn.
  const isSea = what.y > 0.05 ? 1 : 0
  const roll = fract(what.y - time * 0.07)
  const cr = here.x * mix(1, seaRed(roll), isSea)
  const cg = here.y * mix(1, seaGreen(roll), isSea)
  const cb = here.z * mix(1, seaBlue(roll), isSea)

  // Glossy plastic: a glint on each stud's top, on the side the light comes from, and one more
  // toward a pointer's lamp.
  const sx = x / T - i - 0.5
  const sy = fract(sv / T) - 0.5
  const top = smoothstep(0.3, 0.2, sqrt(sx * sx + sy * sy))
  const gx = sx + (0.35 - way) * 0.2
  const gy = sy - 0.13
  const hx = sx - clamp(work.x, -1, 1) * 0.13
  const hy = sy - clamp(work.y, -1, 1) * 0.13
  const glint = top * (exp(-(gx * gx + gy * gy) / 0.007) * (0.45 + 0.9 * beam) + exp(-(hx * hx + hy * hy) / 0.007) * min(work.z, 1.4) * 0.8)
  const gloss = max(key - 1.25, 0)
  // Clear studs glow by themselves and twinkle.
  const twinkle = what.x * (0.6 + 0.4 * sin(time * (1.3 + 2.2 * what.z) + what.z * 50))
  const lit = key * 1.7 + rake * 1.5 + beam * 2.4 + pop * 1.1 + twinkle * 2.2
  let r = cr * lit + (gloss * 0.2 + glint * 0.5) * (0.5 + cr) + beam * 0.09 + twinkle * 0.06
  let g = cg * lit + (gloss * 0.2 + glint * 0.5) * (0.5 + cg) + beam * 0.08 + twinkle * 0.05
  let b = cb * lit + (gloss * 0.2 + glint * 0.5) * (0.5 + cb) + beam * 0.04 + twinkle * 0.02

  const calm = 1 - 0.72 * smoothstep(0.26, 0.41, u) * smoothstep(0.9, 0.76, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.62 * (ex * ex + ey * ey))
  r = 1 - exp(-r * 1.3)
  g = 1 - exp(-g * 1.3)
  b = 1 - exp(-b * 1.3)
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp(b * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [built, kind, lamp, struck, plate] })

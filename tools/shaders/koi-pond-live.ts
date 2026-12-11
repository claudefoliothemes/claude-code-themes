// Koi Pond Live. A garden pond seen from straight above at dusk: dark green water with a net of
// light moving on the bottom, lily pads around the edges, three of them in flower, and six koi
// that really swim. Each has its own coat: white with red, all gold, white with red and black,
// black on white, orange. Their bodies bend as they go and their tails fan, and they keep clear
// of each other and of the banks. Bring the pointer to the water and the koi come over, as they
// do to a hand with food, and circle it; it sends slow rings out across the water. A press
// startles them and they dart away from the spot.
// Four buffers and a picture. "bed" is the bottom of the pond and "leaves" the lily pads with
// their flowers; neither moves, so each is worked out once and kept. "koi" is two texels a fish:
// where it is and how fast it is going, and which way it faces, carried from frame to frame, so
// each fish steers from where it was: it wanders, turns back from the banks, makes room for the
// others, and heads for a pointer. "school" draws each fish from that: it turns the pixel into the fish's own along-and-across, bends that with a
// wave that grows toward the tail, and fills the body's outline with the coat.
import {
  abs, buffer, clamp, cos, dt, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x: number, y: number) => {
  const ix = floor(x)
  const iy = floor(y)
  const fx = fract(x)
  const fy = fract(y)
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ux), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux), uy)
}

const KOI = 6
// Where each koi starts (across and up the window, 0 to 1), a number that sets its own rhythm,
// and its size.
const HOME = table([
  [0.24, 0.34, 0.4, 1.0],
  [0.7, 0.6, 2.1, 1.18],
  [0.5, 0.3, 4.0, 0.84],
  [0.34, 0.68, 5.2, 1.06],
  [0.78, 0.34, 1.3, 0.9],
  [0.56, 0.72, 3.3, 1.24],
])
// Each coat: the ground color, then the color of its patches. The fourth number of the ground
// is 1 for a coat that also carries black spots.
const GROUND = table([
  [0.96, 0.95, 0.9, 0],
  [0.98, 0.72, 0.2, 0],
  [0.96, 0.95, 0.9, 1],
  [0.95, 0.94, 0.9, 0],
  [0.94, 0.93, 0.9, 0],
  [0.98, 0.5, 0.14, 0],
])
const PATCH = table([
  [0.93, 0.26, 0.1, 0],
  [1.0, 0.84, 0.38, 0],
  [0.92, 0.22, 0.1, 0],
  [0.95, 0.4, 0.08, 0],
  [0.07, 0.07, 0.09, 0],
  [0.97, 0.93, 0.86, 0],
])
// The lily pads: where each lies (0 to 1), how big it is in window heights, and 1 if it is in
// flower. They keep to the banks, so the middle of the pond stays open.
const PADS = table([
  [0.07, 0.86, 0.1, 1],
  [0.17, 0.95, 0.07, 0],
  [0.045, 0.66, 0.062, 0],
  [0.93, 0.9, 0.092, 0],
  [0.84, 0.97, 0.062, 1],
  [0.95, 0.16, 0.1, 0],
  [0.86, 0.06, 0.072, 0],
  [0.08, 0.1, 0.082, 1],
  [0.2, 0.04, 0.06, 0],
])
const PAD_COUNT = 9

const pace = () => 1 - 0.8 * still

// Two texels a koi. The lower: where it is, in points, and its speed along x and y. The upper:
// which way it faces, how fast it is going, and its size, so the picture need not work them out
// at every pixel.
const koi: Buffer = buffer({ size: [KOI, 2], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const was = koi.at(vec2(n, 0))
  const home = HOME.at(n)
  const t = time * pace()
  const going = sqrt(was.z * was.z + was.w * was.w) + 0.001
  const hx = was.z / going
  const hy = was.w / going
  // It wanders: a slow turn one way and then the other.
  const turn = 0.5 * sin(t * 0.31 + home.z * 3) + 0.35 * sin(t * 0.83 + home.z * 7)
  let ax = -hy * turn * 42
  let ay = hx * turn * 42
  // It turns back from the banks.
  const mx = size.x * 0.11
  const my = size.y * 0.13
  ax += 0.7 * (max(0, mx - was.x) - max(0, was.x - size.x + mx))
  ay += 0.7 * (max(0, my - was.y) - max(0, was.y - size.y + my))
  // It makes room for the others.
  for (let m = 0; m < KOI; m++) {
    const other = koi.at(vec2(m, 0))
    const ox = was.x - other.x
    const oy = was.y - other.y
    const apart = sqrt(ox * ox + oy * oy) + 0.01
    const push = clamp(1 - apart / 125, 0, 1) * 55
    ax += (ox / apart) * push
    ay += (oy / apart) * push
  }
  // It comes to a pointer, slows and circles when it is close, and darts from a press.
  let fright = 0
  for (const finger of pointers) {
    const dx = finger.at.x - was.x
    const dy = finger.at.y - was.y
    const far = sqrt(dx * dx + dy * dy) + 1
    const live = clamp(1 - finger.gone * 2, 0, 1)
    const pull = 50 * live * clamp(far / 70 - 0.7, -0.7, 1) * exp(-far / 460)
    const burst = finger.down * clamp(1 - finger.age * 2.5, 0, 1) * exp(-far / 280)
    ax += ((pull - 1100 * burst) * dx - 0.5 * pull * dy) / far
    ay += ((pull - 1100 * burst) * dy + 0.5 * pull * dx) / far
    fright = max(fright, burst)
  }
  const vx0 = was.z + ax * dt * pace()
  const vy0 = was.w + ay * dt * pace()
  const fast = sqrt(vx0 * vx0 + vy0 * vy0) + 0.001
  // Left alone it settles to its own cruising speed.
  const cruise = (30 + 16 * home.w) * pace() + 1
  const settle = min(mix(fast, cruise, 1 - exp(-1.4 * dt)) + 160 * fright * dt * 30, 260)
  const vx = (vx0 / fast) * settle
  const vy = (vy0 / fast) * settle
  // On the first frame a fish is nowhere yet: it starts at home, already swimming.
  const lost = was.x + was.y < 1 ? 1 : 0
  const nvx = mix(vx, 30 * cos(home.z * 2.3), lost)
  const nvy = mix(vy, 30 * sin(home.z * 2.3), lost)
  const speed = sqrt(nvx * nvx + nvy * nvy) + 0.001
  const upper = p.cell.y > 0.5 ? 1 : 0
  return vec4(
    mix(mix(was.x + vx * dt, home.x * size.x, lost), nvx / speed, upper),
    mix(mix(was.y + vy * dt, home.y * size.y, lost), nvy / speed, upper),
    mix(nvx, speed, upper),
    mix(nvy, home.w * 1.4, upper),
  )
})

// The bottom of the pond, made once: dark green, lighter in the middle, with stones dim on it.
// Its fourth lane is how much light a lily pad's shadow leaves there.
const bed: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const x = p.point.x
  const y = p.point.y
  const cx = x / size.x - 0.5
  const cy = y / size.y - 0.5
  const open = 1 - 1.5 * (cx * cx + cy * cy)
  const stones = noise(x * 0.012, y * 0.012) * 0.6 + noise(x * 0.04 + 7, y * 0.04) * 0.4
  let light = 1
  for (let i = 0; i < PAD_COUNT; i++) {
    const pad = PADS.at(i)
    const dx = x - pad.x * size.x - 7
    const dy = y - pad.y * size.y + 9
    const big = pad.z * size.y
    light = min(light, dx * dx + dy * dy < big * big ? 0.6 : 1)
  }
  return vec4((0.012 + 0.024 * open) * (0.7 + 0.6 * stones) * 4, (0.07 + 0.075 * open) * (0.7 + 0.6 * stones) * 4, (0.075 + 0.07 * open) * (0.7 + 0.6 * stones) * 4, light)
})

// The lily pads, made once: a round leaf with a notch, lighter at the rim, and a flower on three
// of them, two squares of petals turned against each other around a gold heart. The fourth lane
// is 1 on a pad.
const leaves: Buffer = buffer({ scale: 1.25, once: true, filter: 'linear' }, (p): vec4 => {
  const x = p.point.x
  const y = p.point.y
  let r = 0
  let g = 0
  let b = 0
  let on = 0
  for (let i = 0; i < PAD_COUNT; i++) {
    const pad = PADS.at(i)
    const big = pad.z * size.y
    const dx = x - pad.x * size.x
    const dy = y - pad.y * size.y
    const far = sqrt(dx * dx + dy * dy)
    // The notch points a different way on each pad.
    const nx = cos(i * 2.4 + 0.6)
    const ny = sin(i * 2.4 + 0.6)
    const notch = (dx * nx + dy * ny) / max(far, 0.01) > 0.955 && far > big * 0.12 ? 1 : 0
    const leaf = far < big && notch < 0.5 ? 1 : 0
    const rim = clamp((far / big - 0.82) * 5, 0, 1)
    const vein = 0.86 + 0.14 * noise(dx * 0.2 + i * 9, dy * 0.2) - 0.1 * clamp(1 - abs(dx * ny - dy * nx) / 2.2, 0, 1)
    const fx = dx + big * 0.22
    const fy = dy - big * 0.18
    const square = max(abs(fx), abs(fy))
    const diamond = (abs(fx) + abs(fy)) * 0.7071
    const bloom = pad.w * (min(square, diamond) < big * 0.34 ? 1 : 0)
    const inner = pad.w * (max(square, diamond) < big * 0.2 ? 1 : 0)
    const heart = pad.w * (fx * fx + fy * fy < big * big * 0.006 ? 1 : 0)
    r = mix(r, mix(mix(mix((0.06 + 0.06 * rim) * vein, 0.93, bloom), 0.99, inner), 0.98, heart), leaf)
    g = mix(g, mix(mix(mix((0.3 + 0.12 * rim) * vein, 0.5, bloom), 0.78, inner), 0.8, heart), leaf)
    b = mix(b, mix(mix(mix((0.14 + 0.04 * rim) * vein, 0.66, bloom), 0.86, inner), 0.25, heart), leaf)
    on = max(on, leaf)
  }
  return vec4(r, g, b, on)
})

// The fish themselves, drawn every frame on a layer of their own that is coarser than the
// picture: they are under water, so a soft edge suits them, and six fish at every pixel of the
// window would cost too much. Color in the first three lanes, already thinned by the fourth,
// which is how much of a fish covers the spot.
const school: Buffer = buffer({ scale: 0.55, filter: 'linear' }, (p): vec4 => {
  const x = p.point.x
  const y = p.point.y
  const t = time * pace()
  let r = 0
  let g = 0
  let b = 0
  let cover = 0
  for (let n = 0; n < KOI; n++) {
    const at = koi.at(vec2(n, 0))
    const face = koi.at(vec2(n, 1))
    const big = face.w
    const going = face.z
    const hx = face.x
    const hy = face.y
    const rx = x - at.x
    const ry = y - at.y
    const along = rx * hx + ry * hy
    const across = ry * hx - rx * hy
    // Nose to the root of the tail runs 0 to 1. The body swings from side to side in a wave that
    // runs back along it and grows toward the tail, faster the faster the fish goes.
    const k = (42 * big - along) / (84 * big)
    const swing = sin(k * 5 - t * (3.4 + going * 0.05) + n * 2.6) * (1.5 + 10 * k * k) * big
    const side = across - swing
    const taper = clamp((k - 0.26) / 0.74, 0, 1)
    const girth = 13 * big * min(sqrt(clamp(k * 4.4, 0, 1)), 1 - 0.8 * taper)
    const inBody = k > 0 && k < 1 && abs(side) < girth ? 1 : 0
    // The tail fans out behind, and two fins stand out from the shoulders.
    const fan = (k - 1) / 0.3
    const spread = big * (2.4 + 15 * fan) * (1 - 0.25 * fan)
    const inTail = fan > 0 && fan < 1 && abs(side) < spread && abs(side) > 6 * big * fan * fan ? 1 : 0
    const fk = (k - 0.36) / 0.1
    const fs = (abs(side) - girth - 4.5 * big) / (7 * big)
    const inFin = fk * fk + fs * fs < 1 ? 1 : 0
    // The coat: patches of the second color, and black spots on the coats that carry them.
    const ground = GROUND.at(n)
    const patch = PATCH.at(n)
    const marks = sin(k * 8.3 + n * 7.1 + 3.4 * abs(fract((side / big) * 0.045 + n * 0.37) - 0.5))
    const patched = marks > 0.1 ? 1 : 0
    const spotted = ground.w * (marks < -0.72 ? 1 : 0)
    const round = 1 - 0.5 * (side / max(girth, 0.01)) * (side / max(girth, 0.01))
    const cr = mix(mix(ground.x, patch.x, patched), 0.06, spotted) * round
    const cg = mix(mix(ground.y, patch.y, patched), 0.06, spotted) * round
    const cb = mix(mix(ground.z, patch.z, patched), 0.08, spotted) * round
    // Fins and tail are thin: the water shows through them.
    const veil = max(inTail, inFin) * 0.55 * (1 - inBody)
    r = mix(mix(r, ground.x * 0.85, veil), cr * 0.86, inBody)
    g = mix(mix(g, ground.y * 0.88, veil), cg * 0.9, inBody)
    b = mix(mix(b, ground.z * 0.9, veil), cb * 0.92, inBody)
    cover = max(cover * (1 - inBody), max(veil, inBody))
  }

  return vec4(r * cover, g * cover, b * cover, cover)
})

const pond = picture((p): vec4 => {
  const x = p.point.x
  const y = p.point.y
  const t = time * pace()
  const u = x / size.x
  const v = y / size.y

  // The water: dark green, a little lighter in the middle, with stones dim on the bottom and a
  // net of light sliding over them.
  const cx = u - 0.5
  const cy = v - 0.5
  const floor0 = bed.sample(vec2(u, v))
  const net = sin(x * 0.021 + 1.4 * sin(y * 0.017 + t * 0.3) + t * 0.21) * sin(y * 0.023 + 1.3 * sin(x * 0.015 - t * 0.26) - t * 0.17)
  const lace = 1 - abs(net)
  const caustic = lace * lace * lace * lace * lace * lace * 0.11
  let r = (floor0.x * 0.25 + caustic * 0.5) * floor0.w
  let g = (floor0.y * 0.25 + caustic) * floor0.w
  let b = (floor0.z * 0.25 + caustic * 0.9) * floor0.w

  // The koi, from their own layer: first each one's shadow on the bottom, down and to the
  // right of it, then the fish.
  const shade = school.sample(vec2(u + 8 / size.x, v + 11 / size.y)).w
  const fish = school.sample(vec2(u, v))
  r = r * (1 - 0.45 * shade) * (1 - fish.w) + fish.x
  g = g * (1 - 0.45 * shade) * (1 - fish.w) + fish.y
  b = b * (1 - 0.45 * shade) * (1 - fish.w) + fish.z

  // Rings on the water: slow ones around a resting pointer, one bold one for a press.
  for (const finger of pointers) {
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const far = sqrt(dx * dx + dy * dy)
    const live = clamp(1 - finger.gone * 2, 0, 1)
    const rings = sin(far * 0.11 - t * 4.2) * clamp(1 - far / 240, 0, 1) * clamp(1 - far / 240, 0, 1) * 0.05 * live
    const reach = finger.age * 300
    const ring = finger.down * clamp(1 - (far - reach) * (far - reach) / 220, 0, 1) * clamp(1.1 - finger.age, 0, 1) * 0.16
    r += rings + ring
    g += rings + ring
    b += rings + ring
  }

  // The lily pads float over everything.
  const leaf = leaves.sample(vec2(u, v))
  r = mix(r, leaf.x, leaf.w)
  g = mix(g, leaf.y, leaf.w)
  b = mix(b, leaf.z, leaf.w)

  const edge = clamp(1.08 - 0.7 * (cx * cx + cy * cy), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [bed, leaves, koi, school, pond] })

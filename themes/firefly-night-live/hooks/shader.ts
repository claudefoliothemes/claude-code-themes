// Firefly Night Live. A cedar forest on a summer night, deep blue-green, with mist between the
// trunks and ferns along the ground, and fireflies everywhere low over it: far ones that only
// wink, and forty near ones that fly. This is the forest the way a long exposure shows it. Each
// firefly's light stays where it was for a few seconds, so one that flashes while it hovers
// leaves a bright dot, one that flashes on the wing leaves a row of dashes, and the ones that
// glow as they fly draw long curling lines. Their light catches the mist and the ferns near them.
// Move the pointer and the fireflies nearby drift over and circle it; press and they scatter
// from the spot, all flashing at once.
// Three buffers and a picture. "forest" is the whole scene without a single firefly, worked out
// once and kept, so it costs nothing after the first frame. "flies" is one texel a firefly: where
// it is and how fast it is going, carried from frame to frame. "trail" is the film: every frame
// it dims a little and each firefly's light is laid into it where the firefly is. The
// picture reads the film sharp for the lights, and blurred, from the film's own mipmaps, for the
// glow they throw on the mist.
import {
  abs, buffer, clamp, cos, dt, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, still, table, time, vec2, vec4,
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

// One layer of the forest at a spot, x and y in window heights: how much of it is trunk, and how
// much is the undergrowth along its floor. `cell` is the spacing of its trunks, `girth` half a
// trunk's width, `floorAt` where its ground lies, `n` tells the layers apart.
const trunkOf = (x: number, y: number, cell: number, girth: number, floorAt: number, n: number) => {
  const col = floor(x / cell)
  const there = hash(col + n * 17.3, n * 5.1 + 2.7) > 0.22 ? 1 : 0
  const lean = (hash(col * 1.7 + n, 4.4) - 0.5) * 0.06
  const cx = (col + 0.3 + 0.4 * hash(col + n * 3.1, 9.2)) * cell + lean * (y - 0.3)
  const wide = girth * (0.7 + 0.6 * hash(col, n + 6.6)) * (1.12 - 0.22 * y)
  const off = (x - cx) / wide
  return there * (abs(off) < 1 ? 1 : 0) * (y > floorAt - 0.02 ? 1 : 0) * (0.72 + 0.28 * off)
}
const brushOf = (x: number, y: number, floorAt: number, fine: number, n: number) => {
  const top = floorAt + 0.05 * noise(x * fine + n * 11.1, n * 3.3) + 0.028 * noise(x * fine * 3.7 + n * 5.5, 1.9) + 0.012 * noise(x * fine * 11 + n, 7.7)
  return y < top ? 1 : 0
}

// The forest with no fireflies, made once. The fourth lane is how well a spot shows light thrown
// on it: mist and ferns well, the near black trunks hardly at all.
const forest: Buffer = buffer({ scale: 1.25, once: true, filter: 'linear' }, (p): vec4 => {
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const across = p.point.x / size.x
  // Night air: dark above, a band of mist at the height of the far trunks, and moonlight coming
  // down through a gap in the canopy up and to the left.
  const band = exp(-(y - 0.44) * (y - 0.44) * 9)
  const mx = across - 0.3
  const my = y - 0.95
  const moon = exp(-(mx * mx * 3 + my * my) * 3.2)
  const shaft = moon * (0.6 + 0.4 * noise(across * 26 + y * 9, 3.1))
  let r = 0.008 + 0.036 * band + 0.06 * shaft
  let g = 0.03 + 0.1 * band + 0.12 * shaft
  let b = 0.045 + 0.115 * band + 0.15 * shaft
  let shows = 0.55 + 0.45 * band

  // Four layers of trunks, far to near. The far ones are the color of the mist; each nearer
  // layer is darker, wider, and stands lower in the window.
  const t0 = trunkOf(x, y, 0.05, 0.0052, 0.36, 0)
  const u0 = brushOf(x, y, 0.345, 34, 0)
  r = mix(r, 0.02 + 0.012 * t0, max(t0 > 0 ? 0.62 : 0, u0 * 0.7))
  g = mix(g, 0.062 + 0.03 * t0, max(t0 > 0 ? 0.62 : 0, u0 * 0.7))
  b = mix(b, 0.07 + 0.03 * t0, max(t0 > 0 ? 0.62 : 0, u0 * 0.7))
  const t1 = trunkOf(x, y, 0.083, 0.0098, 0.3, 1)
  const u1 = brushOf(x, y, 0.275, 26, 1)
  r = mix(r, 0.012 + 0.012 * t1, max(t1 > 0 ? 0.82 : 0, u1 * 0.86))
  g = mix(g, 0.04 + 0.03 * t1, max(t1 > 0 ? 0.82 : 0, u1 * 0.86))
  b = mix(b, 0.046 + 0.028 * t1, max(t1 > 0 ? 0.82 : 0, u1 * 0.86))
  shows = mix(shows, 0.6, max(t1 > 0 ? 0.5 : 0, u1 * 0.2))
  const t2 = trunkOf(x, y, 0.15, 0.019, 0.21, 2)
  const u2 = brushOf(x, y, 0.18, 17, 2)
  const bark2 = 0.75 + 0.5 * noise(x * 260, y * 9 + 4.4)
  r = mix(r, (0.006 + 0.01 * t2) * bark2, max(t2 > 0 ? 0.95 : 0, u2 * 0.95))
  g = mix(g, (0.02 + 0.024 * t2) * bark2, max(t2 > 0 ? 0.95 : 0, u2 * 0.95))
  b = mix(b, (0.024 + 0.022 * t2) * bark2, max(t2 > 0 ? 0.95 : 0, u2 * 0.95))
  shows = mix(shows, 0.42, max(t2 > 0 ? 0.9 : 0, u2 * 0.5))
  const t3 = trunkOf(x, y, 0.31, 0.042, 0.08, 3)
  const u3 = brushOf(x, y, 0.07, 9, 3)
  const bark3 = 0.7 + 0.6 * noise(x * 150, y * 6 + 8.8)
  r = mix(r, (0.003 + 0.006 * t3) * bark3, max(t3 > 0 ? 1 : 0, u3))
  g = mix(g, (0.008 + 0.013 * t3) * bark3, max(t3 > 0 ? 1 : 0, u3))
  b = mix(b, (0.011 + 0.012 * t3) * bark3, max(t3 > 0 ? 1 : 0, u3))
  shows = mix(shows, 0.2, max(t3 > 0 ? 1 : 0, u3 * 0.7))
  // The canopy closes in overhead.
  const roof = smoothstep(0.78, 1.02, y + 0.07 * noise(x * 7, 2.2) + 0.03 * noise(x * 23, 5.5)) * (1 - 0.75 * moon)
  r = mix(r, 0.003, roof)
  g = mix(g, 0.009, roof)
  b = mix(b, 0.012, roof)
  return vec4(r, g, b, shows * (1 - 0.6 * roof))
})

// Where each firefly keeps to (across and up the window, 0 to 1) and how its wandering is timed.
const HOME = table([
  [0.182, 0.173, 1.635, 4.995],
  [0.201, 0.251, 4.761, 1.893],
  [0.506, 0.341, 0.55, 1.522],
  [0.635, 0.17, 0.447, 4.71],
  [0.724, 0.347, 1.311, 0.823],
  [0.938, 0.153, 1.956, 4.584],
  [0.11, 0.344, 4.764, 2.297],
  [0.384, 0.257, 3.411, 4.398],
  [0.418, 0.112, 3.369, 4.633],
  [0.602, 0.29, 4.123, 4.035],
  [0.816, 0.303, 2.966, 2.685],
  [0.062, 0.32, 1.534, 4.256],
  [0.175, 0.118, 0.366, 3.872],
  [0.384, 0.192, 4.049, 2.059],
  [0.488, 0.177, 1.302, 0.569],
  [0.684, 0.336, 1.404, 2.771],
  [0.823, 0.338, 1.47, 6.201],
  [0.157, 0.098, 1.469, 0.251],
  [0.21, 0.199, 5.769, 0.405],
  [0.377, 0.257, 5.146, 3.867],
  [0.588, 0.189, 5.329, 0.921],
  [0.739, 0.182, 6.266, 3.933],
  [0.966, 0.308, 3.141, 3.908],
  [0.142, 0.347, 4.4, 1.403],
  [0.342, 0.278, 4.749, 0.913],
  [0.408, 0.263, 1.229, 2.919],
  [0.629, 0.3, 5.108, 5.844],
  [0.714, 0.382, 2.962, 3.339],
  [0.086, 0.167, 4.325, 1.706],
  [0.208, 0.196, 2.585, 4.514],
  [0.354, 0.223, 4.841, 1.207],
  [0.468, 0.217, 5.26, 1.309],
  [0.709, 0.399, 0.771, 2.204],
  [0.846, 0.298, 4.697, 5.647],
  [0.068, 0.271, 3.079, 3.789],
  [0.178, 0.294, 2.084, 5.001],
  [0.404, 0.101, 1.341, 5.389],
  [0.628, 0.33, 3.679, 4.664],
  [0.717, 0.23, 3.174, 0.733],
  [0.861, 0.392, 3.824, 3.091],
])
// How each one flashes: seconds between flashes, where in that it starts, 1 if it glows as it
// flies instead of winking, and how near it is (which is how big it looks).
const KIND = table([
  [3.545, 0.87, 0, 0.854],
  [3.342, 0.669, 0, 0.55],
  [5.736, 0.508, 0, 0.596],
  [2.909, 0.139, 0, 0.89],
  [4.593, 0.314, 0, 1.124],
  [5.91, 0.383, 0, 0.572],
  [3.835, 0.41, 0, 0.572],
  [4.516, 0.864, 1, 1.332],
  [5.938, 0.019, 0, 0.648],
  [5.391, 0.412, 0, 0.61],
  [3.608, 0.906, 0, 0.636],
  [3.999, 0.397, 0, 0.669],
  [3.241, 0.809, 0, 1.066],
  [5.313, 0.986, 0, 1.239],
  [3.247, 0.378, 0, 0.657],
  [5.268, 0.136, 1, 1.115],
  [5.812, 0.384, 1, 0.794],
  [2.986, 0.212, 0, 0.782],
  [4.794, 0.207, 0, 0.685],
  [3.104, 0.359, 0, 1.153],
  [4.917, 0.887, 0, 1.132],
  [4.439, 0.035, 0, 0.567],
  [5.962, 0.236, 0, 0.656],
  [4.514, 0.336, 0, 0.985],
  [5.317, 0.781, 0, 0.62],
  [3.588, 0.002, 0, 0.96],
  [4.787, 0.561, 0, 0.616],
  [3.509, 0.253, 0, 0.589],
  [4.826, 0.036, 0, 0.558],
  [4.828, 0.841, 0, 0.82],
  [2.694, 0.624, 1, 0.841],
  [2.909, 0.951, 1, 1.118],
  [4.695, 0.635, 0, 0.634],
  [2.65, 0.858, 1, 1.464],
  [2.4, 0.618, 0, 0.568],
  [3.972, 0.47, 0, 0.707],
  [4.025, 0.382, 0, 1.073],
  [4.68, 0.14, 0, 0.688],
  [4.238, 0.211, 0, 0.798],
  [3.448, 0.413, 0, 0.553],
])
const FLIES = 40

// Under Reduce Motion they still fly, slowly.
const pace = () => 1 - 0.8 * still

// Two texels a firefly. The lower one is where it is, in points, and how fast it is going: each
// wanders around its own patch of the wood, is drawn to a pointer and around it, and is thrown
// back by a press. The upper one is how bright it is just now and how big it looks, so the film
// below reads both instead of working them out at every spot.
const flies: Buffer = buffer({ size: [FLIES, 2], float: 32, filter: 'nearest' }, (p): vec4 => {
  const n = p.cell.x
  const was = flies.at(vec2(n, 0))
  const home = HOME.at(n)
  const hx = home.x * size.x
  const hy = home.y * size.y
  const t = time * pace()
  let fx = 30 * sin(t * 0.33 + home.z) + 22 * sin(t * 0.81 + home.w * 2) + (hx - was.x) * 0.1
  let fy = 20 * cos(t * 0.29 + home.w) + 16 * sin(t * 0.67 + home.z * 2) + (hy - was.y) * 0.16
  for (const finger of pointers) {
    const dx = finger.at.x - was.x
    const dy = finger.at.y - was.y
    const far = sqrt(dx * dx + dy * dy) + 1
    const live = clamp(1 - finger.gone * 2, 0, 1)
    const pull = 120 * exp(-far / 240) * live * clamp(far / 40, 0, 1)
    const burst = finger.down * clamp(1 - finger.age * 3, 0, 1) * exp(-far / 220) * 1500
    fx += ((pull - burst) * dx - 0.7 * pull * dy) / far
    fy += ((pull - burst) * dy + 0.7 * pull * dx) / far
  }
  const drag = exp(-0.85 * dt)
  const vx0 = (was.z + fx * dt * pace()) * drag
  const vy0 = (was.w + fy * dt * pace()) * drag
  const fast = sqrt(vx0 * vx0 + vy0 * vy0)
  const hold = min(1, 150 / max(fast, 1))
  const vx = vx0 * hold
  const vy = vy0 * hold
  // On the first frame a firefly is nowhere yet: it starts at home.
  const lost = was.x + was.y < 1 ? 1 : 0
  // A short wink every few seconds, or a long glow for the ones that fly lit. A press sets every
  // one of them off together.
  const kind = KIND.at(n)
  const beat = max(0, sin(6.2832 * (t / kind.x + kind.y)))
  const wink = beat * beat * beat * beat * beat * beat
  let lit = 0
  for (const finger of pointers) lit = max(lit, finger.down * clamp(1 - finger.age * 1.6, 0, 1))
  const bright = max(mix(wink, min(1, beat * 1.6), kind.z), lit) * (0.5 + 0.5 * kind.w)
  const upper = p.cell.y > 0.5 ? 1 : 0
  return vec4(
    mix(mix(was.x + vx * dt, hx, lost), bright, upper),
    mix(mix(was.y + vy * dt, hy, lost), 3.6 * kind.w + 2, upper),
    vx * (1 - lost) * (1 - upper),
    vy * (1 - lost) * (1 - upper),
  )
})

// The film. The first lane is the lights themselves, which fade in a blink; the second is what
// they leave behind, which takes seconds.
const trail: Buffer = buffer({ scale: 0.45, float: 16, filter: 'mipmap' }, (p): vec4 => {
  const old = trail.sample(vec2(p.uv.x, p.uv.y))
  let all = 0
  for (let n = 0; n < FLIES; n++) {
    const at = flies.at(vec2(n, 0))
    const glow = flies.at(vec2(n, 1))
    const ox = p.point.x - at.x
    const oy = p.point.y - at.y
    const near = clamp(1 - (ox * ox + oy * oy) / (glow.y * glow.y), 0, 1)
    all += near * near * glow.x
  }
  const head = max(old.x * exp(-7 * dt), all)
  const tail = old.y * exp(-0.17 * dt) + all * dt * 4.2
  return vec4(min(head, 3), min(tail, 2.2), 0, 1)
})

const wood = picture((p): vec4 => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const bg = forest.sample(vec2(u, v))
  const sharp = trail.sample(vec2(u, v))
  const soft = trail.sample(vec2(u, v), 2.5)
  const wide = trail.sample(vec2(u, v), 5.5)
  const now = time * pace()

  // Mist drifting between the trunks, a little of it always moving.
  const drift = noise(p.point.x * 0.004 + now * 0.02, p.point.y * 0.009 - now * 0.008) * noise(p.point.x * 0.011 - now * 0.013, p.point.y * 0.02 + 5.5)
  const mist = bg.w * drift * exp(-(v - 0.36) * (v - 0.36) * 14) * 0.09
  let r = bg.x + mist * 0.45
  let g = bg.y + mist * 0.95
  let b = bg.z + mist

  // The far fireflies: too far to see fly, they only wink, each in its own cell of a grid.
  const cx = floor(p.point.x / 22)
  const cy = floor(p.point.y / 22)
  const seed = hash(cx + 3.3, cy + 7.1)
  const ox = p.point.x / 22 - cx - 0.2 - 0.6 * hash(cx + 9, cy) - 0.05 * sin(now * 0.4 + seed * 30)
  const oy = p.point.y / 22 - cy - 0.2 - 0.6 * hash(cx, cy + 5) - 0.05 * cos(now * 0.33 + seed * 50)
  const beat = max(0, sin(now * (0.7 + 1.1 * seed) + seed * 90))
  const depth = smoothstep(0.06, 0.2, v) * smoothstep(0.6, 0.34, v)
  const far = (seed > 0.62 ? 1 : 0) * clamp(1 - (ox * ox + oy * oy) * (60 + 260 * hash(cx + 1.7, cy + 2.9)), 0, 1) * beat * beat * beat * depth * (0.3 + 0.7 * bg.w)

  // The film over the forest: the lights white-gold at their hearts, their trails the yellow
  // green of the real thing, and a wide soft wash of it on whatever stands near.
  const head = sharp.x * 2.2 + soft.x * 1.6
  const tail = sharp.y * 1.0 + soft.y * 0.6
  const wash = (wide.x * 3 + wide.y * 1.5) * (0.25 + 0.75 * bg.w)
  r += head * 0.95 + tail * 0.62 + wash * 0.2 + far * 0.7
  g += head * 1.0 + tail * 0.95 + wash * 0.42 + far * 1.0
  b += head * 0.5 + tail * 0.14 + wash * 0.12 + far * 0.25
  // Film: bright lights roll off instead of clipping, and the corners fall away.
  r = 1 - exp(-1.5 * r)
  g = 1 - exp(-1.5 * g)
  b = 1 - exp(-1.5 * b)
  const ax = u - 0.5
  const ay = v - 0.5
  const edge = clamp(1.08 - 0.8 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [forest, flies, trail, wood] })

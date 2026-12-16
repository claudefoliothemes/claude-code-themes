// Sashiko Live. A quilt of indigo patches worked all over in white running stitch, the way old
// Japanese work clothes were mended: overlapping waves, hemp leaves, linked circles, nested
// squares, crosses, a diamond lattice, and plain rows, each patch in a pattern of its own and a
// few in red or gold thread. Every so often one patch is unpicked and sewn again, the stitches
// going in one after another from corner to corner with the newest catching the light, and slow
// folds of light pass over the cloth. The pointer is a lamp held over the quilt, and a press
// sends a ripple out through the fabric.
// Two buffers and a picture. "thread" and "cloth" are worked out once and kept: where every
// stitch lies, which patch it is in and when in that patch's sewing it goes in, and the color of
// the cloth under it. The picture moves the light, and hides the stitches not yet sewn.
import {
  abs, atan, buffer, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec2, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// A patch's width and height in window heights, how long a stitch and its gap are together, how
// much of that is stitch, and how thick the thread is.
const ACROSS = 0.33
const UP = 0.3
const PITCH = 0.0158
const SEWN = 0.64
const THREAD = 0.0021
// Seconds from one sewing of a patch to the next, and the parts of that spent unpicking and sewing.
const ROUND = 64
const UNPICK = 0.05
const SEW = 0.2

const pace = () => 1 - 0.8 * still
// How far round a ring a point is, as sewn length, stretched a touch so whole stitches go round.
const roundOf = (dy: number, dx: number, r: number) => (atan(dy, dx) / 6.2832 + 0.5) * floor(r * 6.2832 / PITCH + 0.5) * PITCH
// Columns of patches, each column set at a height of its own.
const columnAt = (x: number) => floor(x / ACROSS)
const riseOf = (column: number) => hash(column + 0.5, 3.5) * UP
// The dye: how much lighter than the darkest cloth each patch is.
const DYES = table([[0], [0.25], [0.1], [0.62], [0.18], [0.38], [0.05], [0.85]])

const thread: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const column = columnAt(x)
  const rise = y + riseOf(column)
  const row = floor(rise / UP)
  const seed = hash(column + 0.5, row + 20.5)
  // Where in its patch this is, from its lower left corner.
  const px = x - column * ACROSS
  const py = rise - row * UP
  const kind = floor(hash(column + 40.5, row + 0.5) * 8)

  // The pattern, as how far this is from the nearest sewn line, and how far along that line.
  let far = 9
  let along = 0
  if (kind < 1.5) {
    // Waves: rows of circles, each row lying over the one above, three rings to a circle.
    const s = 0.112
    const qx = px / s
    const qy = py / s
    const first = floor((qy - 0.5) / 0.25) + 1
    let open = 1
    for (let k = 0; k < 4; k++) {
      const j = first + k
      const half = fract(j * 0.5) > 0.25 ? 0.5 : 0
      const cx = qx - half - floor(qx - half + 0.5)
      const cy = qy - j * 0.25
      const r = sqrt(cx * cx + cy * cy)
      if (open > 0.5 && r < 0.5) {
        const ring = r > 0.395 ? 0.47 : r > 0.245 ? 0.32 : 0.17
        far = abs(r - ring) * s
        along = roundOf(cy, cx, ring * s)
        open = 0
      }
    }
  } else if (kind < 2.5) {
    // Hemp leaves: a net of triangles, with a line from each corner in to each triangle's middle.
    const s = 0.11
    const b = py / s / 0.866
    const a = px / s - b * 0.5
    const fa = fract(a)
    const fb = fract(b)
    const upper = fa + fb > 1 ? 1 : 0
    const u = upper > 0.5 ? 1 - fa : fa
    const v = upper > 0.5 ? 1 - fb : fb
    const w = 1 - u - v
    const least = min(u, min(v, w))
    const most = max(u, max(v, w))
    const middle = 1 - least - most
    const side = least * 0.866 * s
    const spoke = (middle - least) * 0.5 * s
    far = min(side, spoke)
    along = side < spoke ? most * s : most * 0.866 * s
  } else if (kind < 3.5) {
    // Linked circles: every one passes through the middles of its neighbors.
    const s = 0.082
    const u = fract(px / s)
    const v = fract(py / s)
    for (let k = 0; k < 4; k++) {
      const cx = u - (k > 1.5 ? 1 : 0)
      const cy = v - fract(k * 0.5) * 2
      const off = abs(sqrt(cx * cx + cy * cy) - 0.7071) * s
      along = off < far ? roundOf(cy, cx, 0.7071 * s) : along
      far = min(far, off)
    }
  } else if (kind < 4.5) {
    // Nested squares.
    const s = 0.1
    const u = abs(fract(px / s) - 0.5)
    const v = abs(fract(py / s) - 0.5)
    const m = max(u, v)
    const ring = m > 0.36 ? 0.44 : m > 0.2 ? 0.28 : 0.12
    far = abs(m - ring) * s
    along = (min(u, v) + 0.1) * s
  } else if (kind < 5.5) {
    // Crosses, every other one set between its neighbors.
    const s = 0.04
    const line = floor(py / s)
    const u = (fract(px / s + line * 0.5) - 0.5) * s
    const v = (fract(py / s) - 0.5) * s
    const arm = 0.0082
    const ax = max(abs(u) - arm, 0)
    const ay = max(abs(v) - arm, 0)
    far = min(sqrt(ax * ax + v * v), sqrt(ay * ay + u * u))
    along = PITCH * SEWN * 0.5
  } else if (kind < 6.5) {
    // A lattice of diamonds in double lines.
    const s = 0.084
    const a = (px * 0.6 + py) / s
    const b = (px * 0.6 - py) / s
    const da = abs(abs(fract(a) - 0.5) - 0.07)
    const db = abs(abs(fract(b) - 0.5) - 0.07)
    far = min(da, db) * s * 0.857
    along = da < db ? (px - py * 0.6) * 0.857 : (px + py * 0.6) * 0.857
  } else {
    // Plain rows, the way a worn place is quilted flat.
    const s = 0.0195
    const line = floor(py / s)
    far = abs(fract(py / s) - 0.5) * s
    along = px + line * PITCH * 0.5
  }

  // The seam: a hem all round with its own line of stitches just inside it.
  const inX = min(px, ACROSS - px)
  const inY = min(py, UP - py)
  const hem = min(inX, inY)
  const seam = abs(hem - 0.0105)
  if (hem < 0.019) {
    far = seam
    along = inX < inY ? py : px
  }

  // The stitch: a short round-ended length of thread, a little uneven by hand.
  const at = along / PITCH + 40
  const which = floor(at)
  const wobble = hash(which + floor(px * 90), floor(py * 90) + 0.5) - 0.5
  const s1 = max(abs(fract(at) - SEWN * 0.5) - SEWN * 0.5 + 0.13, 0) * PITCH
  const s2 = max(abs(fract(at) - 1 - SEWN * 0.5) - SEWN * 0.5 + 0.13, 0) * PITCH
  const end = min(s1, s2)
  const off = sqrt(far * far + end * end)
  const thick = THREAD * (1 + 0.16 * wobble)
  const on = clamp((thick - off) * size.y + 0.5, 0, 1)
  const round = clamp(1 - off / thick, 0, 1)
  // When it goes in: across the patch from its lower left corner to its upper right.
  const turn = clamp((px / ACROSS + py / UP) * 0.5, 0, 1)
  return vec4(on, on * (0.62 + 0.38 * round), turn, seed)
})

const cloth: Buffer = buffer({ scale: 1, once: true, filter: 'linear' }, (p): vec4 => {
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const column = columnAt(x)
  const rise = y + riseOf(column)
  const row = floor(rise / UP)
  const px = x - column * ACROSS
  const py = rise - row * UP
  const dye = DYES.at(floor(hash(column + 70.5, row + 9.5) * 8))
  // Plain weave: threads over and under, some thicker than others.
  const wx = floor(p.point.x / 2.2)
  const wy = floor(p.point.y / 2.2)
  const over = fract((wx + wy) * 0.5) > 0.25 ? 1 : 0
  const slub = hash(wx + 0.5, floor(wy / 9) + 0.5) * over + hash(floor(wx / 9) + 30.5, wy + 0.5) * (1 - over)
  const worn = hash(floor(x * 15) + 0.5, floor(y * 15) + 0.5)
  const weave = 0.78 + 0.16 * over + 0.3 * (slub - 0.5) + 0.06 * worn
  // The patch above lies over the one below it, so it throws a thin shadow.
  const hem = min(min(px, ACROSS - px), min(py, UP - py))
  const fold = clamp(hem / 0.006, 0, 1)
  const shade = weave * (0.35 + 0.65 * fold) * (0.9 + 0.1 * clamp(hem / 0.05, 0, 1))
  return vec4((0.028 + 0.1 * dye) * shade, (0.06 + 0.17 * dye) * shade, (0.15 + 0.26 * dye) * shade, 1)
})

const quilt = picture((p): vec4 => {
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const now = time * pace()

  // The lamp, and the ripple of a press: its near side turned to the light, its far side away.
  let lamp = 0
  let crest = 0
  for (const finger of pointers) {
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far2 = dx * dx + dy * dy
    const far = sqrt(far2)
    lamp = max(lamp, clamp(1 - finger.gone * 2.5, 0, 1) / (1 + far2 * 22))
    const behind = (far - finger.age * 0.75) / 0.09
    const wave = finger.down * clamp(1 - abs(behind), 0, 1) * clamp(1.5 - finger.age, 0, 1)
    crest += wave * (behind > 0 ? 1 : -0.6)
  }
  const uv = vec2(p.point.x / size.x, p.point.y / size.y)
  const st = thread.sample(uv)
  const dark = thread.sample(vec2(uv.x - 1.6 / size.x, uv.y + 1.8 / size.y)).x
  const base = cloth.sample(uv)

  // Folds of light crossing the quilt.
  const fold = sin(x * 2.6 + y * 1.7 - now * 0.22 + 1.1 * sin(y * 2.1 + now * 0.13))
  const light = 0.92 + 0.16 * fold + lamp * 0.85 + crest * 0.6

  // Where this patch is in its sewing. The thread is drawn out from the first stitch on, then
  // goes back in the same way.
  const seed = st.w
  const t = fract(now / ROUND + seed * 7.3)
  const out = t < UNPICK ? (st.z > t / UNPICK ? 1 : 0) : 1
  const needle = (t - UNPICK) / SEW
  const sewn = t < UNPICK ? out : st.z < needle ? 1 : 0
  const fresh = t > UNPICK && needle < 1.08 ? clamp(1 - abs(needle - st.z) / 0.05, 0, 1) * sewn : 0

  const on = st.x * sewn
  const red = seed > 0.86 ? 1 : 0
  const gold = seed > 0.74 && seed < 0.86 ? 1 : 0
  const tr = mix(mix(0.7, 0.8, gold), 0.78, red)
  const tg = mix(mix(0.72, 0.57, gold), 0.22, red)
  const tb = mix(mix(0.72, 0.22, gold), 0.17, red)
  const shade = 1 - 0.55 * dark * sewn * (1 - on)
  const sheen = st.y / max(st.x, 0.01)
  const body = light * (0.62 + 0.38 * sheen) * 0.92 + fresh * 0.7
  let r = mix(base.x * light * shade, tr * body, on)
  let g = mix(base.y * light * shade, tg * body, on)
  let b = mix(base.z * light * shade, tb * body, on)
  r += lamp * base.x * 0.35

  const ex = p.point.x / size.x - 0.5
  const ey = p.point.y / size.y - 0.5
  const edge = clamp(1.06 - 0.65 * (ex * ex + ey * ey), 0, 1)
  return vec4(r * edge, g * edge, b * edge, 1)
})

export default shader({ fps: 30, passes: [thread, cloth, quilt] })

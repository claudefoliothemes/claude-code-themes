// Ink Mountains Live. A Chinese ink landscape on warm rice paper, painted live: three ranges of
// peaks in washes of grey that fade down into mist, tall stone pillars at either side, a pine
// leaning from the top of one and a small pavilion with red posts on another, a waterfall down
// the far cliff, a pale red sun, cranes crossing, a boat on the water with a figure poling it,
// and a red seal in the corner. Mist drifts through the valleys, and the brushwork of the pine,
// the pavilion, the birds, and the boat is redrawn a few times a second, each time a hair
// differently. Every pointer parts the mist round itself and sets rings going on the water, and
// a press drops ink that blooms and fades.
// One pass, plain numbers, measured in hundredths of the height so the picture keeps its shape.
import { abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const scroll = picture(p => {
  const unit = size.y / 100
  const wide = size.x / unit
  const x = p.point.x / unit
  const y = p.point.y / unit
  // The brushwork boils: five times a second its lines are drawn again, a little off.
  const pass = floor(time * 5)
  const bx = x + 0.1 * (sin(p.point.y * 0.045 + pass * 2.4) + sin(p.point.x * 0.071 + pass * 1.3))
  const by = y + 0.1 * (sin(p.point.x * 0.052 + pass * 3.1) + sin(p.point.y * 0.063 + pass * 0.7))

  // What the pointers do here: part the mist, ring the water, and drop ink on a press.
  let near = 0
  let rings = 0
  let blot = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    const d = sqrt(dx * dx + dy * dy)
    near = max(near, here * clamp(1 - d / 26, 0, 1))
    rings = max(rings, here * clamp(1 - d / 22, 0, 1) * (0.5 + 0.5 * sin(sqrt(dx * dx + dy * dy * 9) * 1.6 - time * 4)))
    const spread = finger.age * 14
    blot = max(blot, finger.down > 0.5 && finger.age < 2.2 ? clamp(1.2 - abs(d - spread) / (1 + spread * 0.25), 0, 1) * clamp(1 - finger.age / 2.2, 0, 1) : 0)
  }

  // Ink is laid on in washes: each one darkens what is under it.
  let ink = 0
  const wash = (amount: number) => {
    ink = 1 - (1 - ink) * (1 - clamp(amount, 0, 1))
  }
  let red = 0
  const tooth = hash(floor(p.point.x / 1.5), floor(p.point.y / 1.5))
  const dry = 0.78 + 0.22 * tooth

  // The sun, a pale red round behind the far peaks.
  const sunX = x - wide * 0.7
  const sunY = y - 80
  red = max(red, 0.55 * clamp((6 - sqrt(sunX * sunX + sunY * sunY)) * 1.5, 0, 1))

  // Three ranges, each darkest along its ridge and fading down into the mist.
  const range = (ridge: number, dark: number, deep: number) => {
    const under = ridge - y
    const fade = clamp(1 - under / deep, 0, 1)
    wash(under > 0 ? dark * fade * fade * dry * (0.88 + 0.12 * sin(x * 0.6 + 3 * sin(y * 0.21) + 2 * sin(x * 0.13))) + dark * 0.12 : 0)
    red = under > 0 ? red * 0.25 : red
  }
  range(60 + 10 * abs(sin(x * 0.035 + 1)) + 5 * sin(x * 0.09) + 3 * sin(x * 0.021) + 1.2 * abs(sin(x * 0.31)), 0.24, 24)
  range(47 + 13 * abs(sin(x * 0.05 + 2.3)) + 4 * sin(x * 0.13 + 1) + 1.4 * abs(sin(x * 0.37 + 1)), 0.4, 20)
  range(27 + 9 * abs(sin(x * 0.04 + 0.5)) + 3 * sin(x * 0.17), 0.52, 15)

  // Mist in the valleys, drifting; a pointer parts it.
  const veil = clamp(0.62 * sin(y * 0.16 + 1.3 + 0.5 * sin(x * 0.02 + time * 0.05)) + 0.5 * sin(x * 0.03 - time * 0.03 + y * 0.05) + 0.1, 0, 1)
  const band = clamp((y - 12) / 8, 0, 1) * clamp((60 - y) / 16, 0, 1)
  const mist = veil * band * (1 - near)
  ink = ink * (1 - 0.92 * mist)

  // The stone pillars: tall, rough-sided, dark at their edges and tops, standing in mist.
  const pillar = (cx: number, tall: number, girth: number, seed: number) => {
    const off = x - cx - 1.2 * sin(y * 0.11 + seed)
    const half = girth * (1 + 0.4 * (1 - y / tall)) + 0.9 * sin(y * 0.23 + seed) + 0.5 * sin(y * 0.61 + seed * 2) + 0.18 * sin(y * 2.9 + seed)
    const cap = tall - off * off * 0.09
    const inside = min(half - abs(off), (cap - y) * 0.7)
    const edge = clamp(1 - inside / (girth * 0.55), 0, 1)
    const crack = 0.9 + 0.1 * sin(off * 1.1 + 2.4 * sin(y * 0.17 + seed) + 1.2 * sin(y * 0.53))
    const foot = clamp((y - 14) / 16, 0, 1)
    wash(inside > 0 ? ((0.66 + 0.3 * edge * edge) * crack * dry + 0.14) * foot * (1 - 0.4 * mist) : 0)
    red = inside > 0 ? 0 : red
  }
  const leftX = wide * 0.235
  const rightX = wide * 0.9
  if (x < wide * 0.4) {
    pillar(wide * 0.305, 58, 5, 2.1)
    pillar(leftX, 77, 7, 0.4)
  }
  if (x > wide * 0.74) {
    pillar(wide * 0.82, 50, 5, 4.4)
    pillar(rightX, 84, 8.5, 1.3)
    // The waterfall down the far cliff: bare paper in a narrow run, streaked as it falls.
    const fallX = x - rightX + 2.5 - 0.8 * sin(y * 0.09)
    const run = clamp(1 - abs(fallX) / 1.1, 0, 1) * (y > 26 && y < 68 ? 1 : 0)
    ink = ink * (1 - run * (0.7 + 0.3 * sin(y * 1.8 + time * 7 + fallX * 3)))
  }

  // The water: a few level strokes, the rings a pointer makes, and the mist lying on it.
  if (y < 15) {
    const stroke = clamp(sin(y * 2.4 + 2 * sin(x * 0.05) + 0.3 * sin(time * 0.6 + x * 0.2)) - 0.9, 0, 1) * 6
    ink = ink * clamp(y / 15, 0, 1) * 0.6
    wash(0.16 * stroke * dry + 0.28 * rings * clamp(1 - y / 15, 0, 1))
  }

  // Brushwork: every stroke is a distance to a line, and the nearest is inked.
  let brush = 99
  let needles = 0
  const line = (px: number, py: number, ax: number, ay: number, cx: number, cy: number) => {
    const qx = px - ax
    const qy = py - ay
    const lx = cx - ax
    const ly = cy - ay
    const t = clamp((qx * lx + qy * ly) / (lx * lx + ly * ly), 0, 1)
    return sqrt((qx - lx * t) * (qx - lx * t) + (qy - ly * t) * (qy - ly * t))
  }

  // The pine on the left pillar: a crooked trunk, two boughs, and flat fans of needles.
  const tx = bx - leftX - 2
  const ty = by - 76
  if (tx > -6 && tx < 20 && ty > -3 && ty < 18) {
    brush = min(brush, min(line(tx, ty, 0, 0, 3, 5) - 0.55, min(line(tx, ty, 3, 5, 7.5, 7) - 0.45, line(tx, ty, 7.5, 7, 11, 11) - 0.3)))
    brush = min(brush, min(line(tx, ty, 3, 5, 0.5, 8.6) - 0.2, line(tx, ty, 7.5, 7, 13, 7.6) - 0.2))
    const fan = (cx: number, cy: number, rx: number, ry: number) => {
      const dx = (tx - cx) / rx
      const dy = (ty - cy) / ry
      return clamp((1 - dx * dx - dy * dy) * 2.5, 0, 1) * (0.55 + 0.45 * abs(sin((tx - cx) * 5 + (ty - cy) * 2)))
    }
    needles = max(max(fan(10.5, 12.6, 5.4, 1.5), fan(1, 9.6, 4.2, 1.3)), max(fan(14, 8.4, 3.8, 1.2), max(fan(5.5, 14.8, 3.6, 1.1), fan(6.5, 9.4, 3, 1))))
  }

  // The pavilion on the lower pillar: a roof with upturned eaves, a finial, and two red posts.
  const pvx = bx - wide * 0.305
  const pvy = by - 58
  if (abs(pvx) < 6 && pvy > -1 && pvy < 9) {
    brush = min(brush, abs(pvx) < 4.6 ? abs(pvy - 4 - 0.11 * pvx * pvx) - 0.35 : 99)
    brush = min(brush, min(line(abs(pvx), pvy, 0, 6.6, 3, 4.6) - 0.15, line(pvx, pvy, 0, 6.6, 0, 7.6) - 0.2))
    brush = min(brush, abs(pvx) < 3.4 ? abs(pvy - 0.4) - 0.2 : 99)
    red = max(red, abs(abs(pvx) - 2.2) < 0.32 && pvy > 0.5 && pvy < 4.2 ? 0.95 : 0)
  }

  // Three cranes crossing, each a body and two wings that beat.
  const flockX = fract(time * 0.006 + 0.15) * (wide + 50) - 25
  const flockY = 84 + 2 * sin(time * 0.2)
  if (abs(bx - flockX + 4) < 10 && abs(by - flockY) < 6) {
    const crane = (ox: number, oy: number, beat: number) => {
      const cx = bx - flockX - ox
      const cy = by - flockY - oy
      const wing = 0.25 + 0.55 * sin(time * 4 + beat)
      return min(line(cx, cy, -1.6, 0, 1.9, 0.25) - 0.12, line(abs(cx + 0.1), cy, 0, 0.1, 1.9, 0.1 + wing * 1.9) - 0.05)
    }
    brush = min(brush, min(crane(0, 0, 0), min(crane(-5, 1.8, 1.7), crane(-8.5, -1.4, 3.2))))
  }

  // The boat: a low hull with a mat awning, a figure in a wide hat, and the pole.
  const boatX = fract(time * 0.004 + 0.52) * (wide + 40) - 20
  const sx = bx - boatX
  const sy = by - 8.6 - 0.15 * sin(time * 1.1)
  if (abs(sx) < 8 && sy > -2 && sy < 7) {
    brush = min(brush, abs(sx) < 5.6 ? abs(sy + 0.6 - 0.045 * sx * sx) - 0.3 : 99)
    brush = min(brush, abs(sx + 1) < 1.9 ? abs(sy - 1.7 + 0.3 * (sx + 1) * (sx + 1)) - 0.2 : 99)
    brush = min(brush, min(line(sx, sy, 2.6, 0, 2.7, 2.6) - 0.22, line(abs(sx - 2.7), sy, 0, 3.6, 1.2, 2.9) - 0.12))
    brush = min(brush, line(sx, sy, 3.4, 4.6, 5.6, -1.6) - 0.06)
  }

  const stroke = clamp(1.15 - brush / 0.28, 0, 1) * (0.7 + 0.3 * tooth)
  wash(max(stroke * 0.92, needles * 0.85 * dry))
  wash(blot * 0.6)

  // The paper: warm, a little darker toward the edges, with long fibres in it.
  const edgeX = p.point.x / size.x - 0.5
  const edgeY = p.point.y / size.y - 0.5
  const fibre = 0.5 + 0.5 * sin(x * 0.4 + 6 * sin(y * 0.07) + 3 * sin(x * 0.031))
  const sheet = (1 - 0.3 * (edgeX * edgeX + edgeY * edgeY)) * (0.975 + 0.025 * tooth) * (0.985 + 0.015 * fibre)
  let r = mix(0.955 * sheet, 0.09, ink * 0.93)
  let g = mix(0.93 * sheet, 0.1, ink * 0.93)
  let b = mix(0.85 * sheet, 0.13, ink * 0.93)

  // The seal in the corner: a red square with a pattern cut out of it.
  const zx = x - wide * 0.955
  const zy = y - 9.5
  if (abs(zx) < 2.6 && abs(zy) < 2.6) {
    const cut = (abs(zx) < 1.7 && abs(abs(zy) - 0.9) < 0.26) || (abs(abs(zx) - 0.9) < 0.26 && abs(zy) < 0.65) || abs(zx) > 2.35 || abs(zy) > 2.35 ? 0 : 1
    red = max(red, abs(zx) < 2.6 && abs(zy) < 2.6 ? 0.9 * cut * (0.8 + 0.2 * tooth) + (1 - cut) * 0.15 : 0)
  }
  r = mix(r, 0.8, red)
  g = mix(g, 0.2, red)
  b = mix(b, 0.14, red)
  return vec4(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1), 1)
})

export default shader({ fps: 30, passes: [scroll] })

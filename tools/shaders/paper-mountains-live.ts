// Paper Mountains Live. A mountain valley at sundown, cut from colored paper and stacked: a round
// sun in rings of paler and paler paper, clouds, and eight ranges one in front of another, peach
// and coral at the back, rose and violet in the middle, slate blue at the front where the pines
// are. Every sheet throws a soft shadow on the one behind, which is what makes them read as
// paper lying a little apart, and every sheet has the tooth of paper in it. The sheets drift a
// hair from side to side, the near ones more. Move the pointer and the whole stack shifts with
// it, near sheets further than far ones, the way layers do when you move your head; press and
// the sheets bob, one after another from the front.
// One pass. For each sheet, back to front, a pixel is asked two things: does the sheet's shadow
// fall here (is this spot just above the sheet's edge), and is the spot on the sheet itself. A
// sheet's edge is a few waves added up, rounded for hills and folded sharp for peaks.
import {
  abs, clamp, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, still, table, time, vec4,
} from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const SHEETS = 8
// Each sheet, back to front: how high its edge lies (window heights), how tall its waves are,
// how many there are across a window height, and how peaked (0 rolling hills, 1 sharp peaks).
const SHAPE = table([
  [0.62, 0.1, 1.3, 1],
  [0.54, 0.09, 1.9, 1],
  [0.47, 0.075, 1.5, 0.6],
  [0.4, 0.07, 2.3, 0.8],
  [0.33, 0.055, 1.7, 0.2],
  [0.26, 0.05, 2.6, 0.4],
  [0.18, 0.04, 2.1, 0],
  [0.1, 0.035, 3.1, 0],
])
// Their papers, back to front.
const PAPER = table([
  [0.99, 0.72, 0.5, 0],
  [0.97, 0.56, 0.46, 0],
  [0.9, 0.42, 0.5, 0],
  [0.72, 0.36, 0.58, 0],
  [0.53, 0.33, 0.62, 0],
  [0.38, 0.33, 0.62, 0],
  [0.28, 0.32, 0.56, 0],
  [0.2, 0.25, 0.46, 0],
])

// The height of sheet n's edge at a spot across the window, both in window heights. `near` is
// how near the sheet is, 0 to 1.
const edgeOf = (x: number, n: number, sway: number) => {
  const s = SHAPE.at(n)
  const at = (x + sway) * s.z + n * 2.37
  // Rolling hills are two rounded waves; peaks are two folded ones. Neither needs a sine: a
  // rounded wave here is a parabola a half turn, flipped every other one.
  const h1 = fract(at * 0.33) * 2 - 1
  const h2 = fract(at * 0.75 + 0.3) * 2 - 1
  const roll = 0.6 * h1 * (2 - 2 * abs(h1)) * 2 + 0.4 * h2 * (2 - 2 * abs(h2)) * 2
  const peak = 1 - 2 * abs(fract(at * 0.5) - 0.5) + 0.35 * (1 - 2 * abs(fract(at * 1.3 + 0.2) - 0.5))
  return s.x + s.y * mix(roll, peak * 1.5 - 0.6, s.w)
}

const valley = picture((p): vec4 => {
  const wide = size.x / size.y
  const x = p.point.x / size.y
  const y = p.point.y / size.y
  const now = time * (1 - 0.8 * still)

  // How far the stack is pushed sideways by a pointer, and how hard a press has knocked it.
  let lean = 0
  let knock = 0
  let since = 9
  for (const finger of pointers) {
    const live = clamp(1 - finger.gone * 2, 0, 1)
    lean = mix(lean, (finger.at.x / size.x - 0.5) * 0.1, live)
    knock = max(knock, finger.down * clamp(1.6 - finger.age, 0, 1))
    since = min(since, finger.age)
  }

  // The paper everything is cut from has tooth: a fine grain.
  const tooth = 0.955 + 0.09 * fract(sin(floor(p.point.x * 1.4) * 12.9898 + floor(p.point.y * 1.4) * 78.233) * 43758.5453)

  // The sky sheet, and the sun: four discs of paper, each smaller and paler, each with a shadow.
  let r = 0.99
  let g = 0.86
  let b = 0.62
  const sunX = x - wide * 0.62 + lean * 0.3
  const sunY = y - 0.66
  const sunFar = sqrt(sunX * sunX + sunY * sunY)
  const castFar = sqrt((sunX - 0.008) * (sunX - 0.008) + (sunY + 0.012) * (sunY + 0.012))
  for (let i = 0; i < 4; i++) {
    const size0 = 0.3 - i * 0.062
    const cast = clamp((size0 + 0.02 - castFar) * 30, 0, 1) * 0.16
    const disc = sunFar < size0 ? 1 : 0
    r = mix(r * (1 - cast), 1, disc)
    g = mix(g * (1 - cast), 0.84 + i * 0.045, disc)
    b = mix(b * (1 - cast), 0.56 + i * 0.1, disc)
  }

  // Two paper clouds, drifting: three rounds on a flat foot.
  for (let i = 0; i < 2; i++) {
    const cx = fract(0.2 + i * 0.47 + now * (0.004 + 0.002 * i)) * (wide + 0.6) - 0.3 + lean * 0.5
    const cy = 0.83 - i * 0.09
    const big = 0.05 + 0.02 * i
    const dx = x - cx
    const dy = y - cy
    const lump = (ox: number, oy: number, rr: number) => ((dx - ox) * (dx - ox) + (dy - oy) * (dy - oy) < rr * rr ? 1 : 0)
    const cloud = max(max(lump(0, big * 0.3, big), lump(-big * 1.2, 0, big * 0.7)), lump(big * 1.25, big * 0.05, big * 0.78)) * (dy > -big * 0.45 ? 1 : 0)
    const sdx = dx - 0.01
    const sdy = dy + 0.014
    const under = (sdx * sdx + (sdy - big * 0.3) * (sdy - big * 0.3) < big * big ? 1 : 0) * (sdy > -big * 0.45 ? 1 : 0) * 0.16
    r = mix(r * (1 - under), 1, cloud)
    g = mix(g * (1 - under), 0.93, cloud)
    b = mix(b * (1 - under), 0.84, cloud)
  }

  // Pines along the sixth and seventh sheets: a saw of narrow teeth, worked out once for both.
  const tx = x * 26
  const saw = (1 - 2 * abs(fract(tx) - 0.5)) * (0.022 + 0.03 * hash(floor(tx), 3.3)) * (hash(floor(tx) + 9, 6.1) > 0.35 ? 1 : 0)
  // After a press the sheets bob and settle.
  const bobbing = knock * 0.012 * sin(since * 9) * exp(-since * 2)

  // The ranges, back to front.
  for (let n = 0; n < SHEETS; n++) {
    const near = (n + 1) / SHEETS
    // Each sheet drifts a little by itself, shifts with the pointer, and bobs after a press,
    // the near ones more.
    const sway = 0.006 * near * sin(now * 0.23 + n * 1.9) - lean * near * near
    const line = edgeOf(x, n, sway) + bobbing * near + (n > 4.5 && n < 6.5 ? saw : 0)
    // The shadow this sheet throws on what is behind it: a soft band just above its edge.
    const fall = clamp(1 - (y - line) / (0.022 + 0.014 * near), 0, 1) * (y > line ? 1 : 0) * 0.3
    const on = y < line ? 1 : 0
    const ink = PAPER.at(n)
    // A sheet is a touch lighter along its cut edge, where the paper's thickness catches light.
    const lip = clamp(1 - (line - y) / 0.006, 0, 1) * 0.1 * on
    r = mix(r * (1 - fall), ink.x + lip, on)
    g = mix(g * (1 - fall), ink.y + lip, on)
    b = mix(b * (1 - fall), ink.z + lip, on)
  }

  const ax = p.point.x / size.x - 0.5
  const ay = p.point.y / size.y - 0.5
  const edge = clamp(1.05 - 0.55 * (ax * ax + ay * ay), 0, 1)
  return vec4(r * tooth * edge, g * tooth * edge, b * tooth * edge, 1)
})

export default shader({ fps: 30, passes: [valley] })

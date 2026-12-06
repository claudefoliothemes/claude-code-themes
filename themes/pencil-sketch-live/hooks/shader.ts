// Pencil Sketch Live. A page of cream paper with a small world drawn on it in pencil: a ground
// line with tufts of grass, a tree, a little house with smoke curling from its chimney, hills, a
// sun with rays, clouds, two birds, a snail making its slow way along the line, and a red balloon
// on a string tied to a stone. Nothing is quite still: the lines are redrawn a few times a
// second, each time a hair differently, the way hand-drawn animation boils. The balloon drifts
// after the pointer as far as its string allows, and a press shakes the whole drawing.
// One pass, plain numbers. Every shape is a distance to a line, a ring or an outline; the nearest
// one is inked with a grainy pencil stroke, and shaded places are hatched.
import { abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const sketch = picture(p => {
  // The page is measured in hundredths of its height, so the drawing keeps its proportions.
  const unit = size.y / 100
  const wide = size.x / unit

  // Where the pointer is, for the balloon to drift after, and whether it has just pressed.
  let seen = 0
  let ptrX = wide * 0.9
  let ptrY = 60
  let shake = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1.5, 0, 1))
    seen = max(seen, here)
    ptrX = mix(ptrX, finger.at.x / unit, here)
    ptrY = mix(ptrY, finger.at.y / unit, here)
    shake = max(shake, finger.down * clamp(1 - finger.age / 0.8, 0, 1))
  }

  // The boil: six times a second the whole drawing is traced again, a little off.
  const pass = floor(time * 6)
  const wobble = 0.3 + 0.9 * shake
  const x = p.point.x / unit + wobble * 0.5 * (sin(p.point.y * 0.045 + pass * 2.4) + sin(p.point.x * 0.071 + pass * 1.3))
  const y = p.point.y / unit + wobble * 0.5 * (sin(p.point.x * 0.052 + pass * 3.1) + sin(p.point.y * 0.063 + pass * 0.7))

  // The nearest firm line and the nearest faint one so far, and how heavily a place is shaded.
  let firm = 99
  let faint = 99
  let tone = 0
  let red = 0
  // How far it is to a straight stroke between two points.
  const stroke = (ax: number, ay: number, bx: number, by: number) => {
    const px = x - ax
    const py = y - ay
    const lx = bx - ax
    const ly = by - ay
    const t = clamp((px * lx + py * ly) / (lx * lx + ly * ly), 0, 1)
    return sqrt((px - lx * t) * (px - lx * t) + (py - ly * t) * (py - ly * t))
  }
  // How far outside a round it is (below 0 inside).
  const round = (cx: number, cy: number, r: number) => sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r

  // The ground, a ruled guide high on the page with a tick on it, and hills behind.
  const ground = 16
  firm = min(firm, abs(y - ground))
  faint = min(faint, min(abs(y - 91), stroke(wide * 0.31, 89.5, wide * 0.31, 92.5)))
  faint = min(faint, y > ground + 1 ? abs(y - 25 - 4 * sin(x * 0.045 + 1) - 1.6 * sin(x * 0.11)) : 99)

  // Tufts of grass along the ground, here and there.
  const tuftAt = floor(x / 12)
  const gx = (fract(x / 12) - 0.5) * 12 + 3 * (hash(tuftAt, 3) - 0.5)
  if (hash(tuftAt, 9) > 0.4 && y < 20) {
    const blades = min(min(sqrt((gx + 0.4 * (y - ground)) * (gx + 0.4 * (y - ground)) + max(y - 18.4, 0) * max(y - 18.4, 0)), sqrt((gx - 0.1 * (y - ground)) * (gx - 0.1 * (y - ground)) + max(y - 19, 0) * max(y - 19, 0))), sqrt((gx - 0.5 * (y - ground)) * (gx - 0.5 * (y - ground)) + max(y - 18.1, 0) * max(y - 18.1, 0)))
    firm = min(firm, y > ground ? blades : 99)
  }

  // The sun at the upper left: a ring, and eight rays that turn very slowly.
  const sunX = x - wide * 0.245
  const sunY = y - 80
  if (abs(sunX) < 14 && abs(sunY) < 14) {
    firm = min(firm, abs(sqrt(sunX * sunX + sunY * sunY) - 5.5))
    const turn = time * 0.08
    const ca = sin(turn + 1.5708)
    const sa = sin(turn)
    const rx = abs(sunX * ca + sunY * sa)
    const ry = abs(sunY * ca - sunX * sa)
    const a = max(rx, ry)
    const b = min(rx, ry)
    const straight = sqrt(max(max(7.6 - a, a - 10.6), 0) * max(max(7.6 - a, a - 10.6), 0) + b * b)
    const along = clamp((a + b) * 0.7071, 7.6, 10.6)
    const slant = sqrt((a - along * 0.7071) * (a - along * 0.7071) + (b - along * 0.7071) * (b - along * 0.7071))
    firm = min(firm, min(straight, slant))
  }

  // Two clouds, each three rounds with a flat foot, drifting.
  const cloud = (start: number, high: number, big: number) => {
    const cx = fract(time * 0.004 + start) * (wide + 50) - 25
    const puff = min(min(round(cx, high + big * 0.5, big), round(cx - big * 1.1, high + big * 0.2, big * 0.72)), round(cx + big * 1.15, high + big * 0.25, big * 0.8))
    firm = min(firm, abs(max(puff, high - y)))
  }
  cloud(0.42, 76, 4.6)
  cloud(0.83, 66, 3.6)

  // Two birds, each two strokes that flap.
  const bird = (bx: number, by: number, beat: number) => {
    const wing = 1.1 + 0.9 * sin(time * 5 + beat)
    firm = min(firm, min(stroke(bx, by, bx - 2.6, by + wing), stroke(bx, by, bx + 2.6, by + wing)))
  }
  bird(wide * 0.56 + 9 * sin(time * 0.11), 80 + 2 * sin(time * 0.4), 0)
  bird(wide * 0.63 + 9 * sin(time * 0.11 + 0.6), 74 + 2 * sin(time * 0.37 + 2), 1.7)

  // The tree at the left: a trunk, and foliage that is one outline round four rounds, hatched
  // on the side away from the sun.
  const treeX = wide * 0.205
  if (abs(x - treeX) < 16 && y < 56) {
    firm = min(firm, min(stroke(treeX - 1.3, ground, treeX - 0.9, 30), stroke(treeX + 1.3, ground, treeX + 0.9, 30)))
    const leaves = min(min(round(treeX, 38, 7), round(treeX - 5.5, 34, 5)), min(round(treeX + 5.5, 34.5, 5.4), round(treeX + 0.5, 44.5, 5.2)))
    firm = min(firm, abs(leaves))
    tone = max(tone, leaves < -0.4 ? clamp((x - treeX) * 0.07 - (y - 38) * 0.05 + 0.25, 0, 0.75) : 0)
    tone = max(tone, abs(x - treeX) < 1 && y < 30 && y > ground ? 0.5 : 0)
    tone = max(tone, clamp(1 - ((x - treeX - 3) * (x - treeX - 3)) / 60 - (y - 15) * (y - 15) / 1.2, 0, 1) * 0.5)
  }

  // The house: walls, a roof, a door, a window with a cross, a chimney, and smoke that curls up.
  const houseX = wide * 0.6
  if (abs(x - houseX) < 16 && y < 66) {
    const wallX = abs(x - houseX) - 9
    const wallY = abs(y - 25) - 9
    firm = min(firm, abs(max(wallX, wallY)))
    firm = min(firm, min(min(stroke(houseX - 11.5, 33.5, houseX, 45), stroke(houseX, 45, houseX + 11.5, 33.5)), stroke(houseX - 11.5, 33.5, houseX + 11.5, 33.5)))
    firm = min(firm, abs(max(abs(x - houseX + 3) - 2.1, abs(y - 20.6) - 4.6)))
    firm = min(firm, round(houseX - 1.7, 20.4, 0.25))
    firm = min(firm, abs(max(abs(x - houseX - 4.4) - 2.3, abs(y - 26.5) - 2.3)))
    faint = min(faint, min(stroke(houseX + 4.4, 24.2, houseX + 4.4, 28.8), stroke(houseX + 2.1, 26.5, houseX + 6.7, 26.5)))
    firm = min(firm, min(min(stroke(houseX + 5, 40.2, houseX + 5, 45.5), stroke(houseX + 8, 37.2, houseX + 8, 45.5)), stroke(houseX + 5, 45.5, houseX + 8, 45.5)))
    const rise = y - 47
    faint = min(faint, rise > 0 && rise < 17 ? abs(x - houseX - 6.5 - (0.6 + 0.14 * rise) * sin(rise * 0.6 - time * 1.4)) : 99)
    // The roof and the wall under the eave are shaded.
    const onRoof = y > 33.5 && y < 45 && abs(x - houseX) < 11.5 * (45 - y) / 11.5 ? 1 : 0
    tone = max(tone, onRoof * 0.55)
    tone = max(tone, max(wallX, wallY) < -0.3 && x > houseX + 2 ? 0.22 : 0)
    tone = max(tone, clamp(1 - ((x - houseX - 4) * (x - houseX - 4)) / 150 - (y - 15) * (y - 15) / 1.2, 0, 1) * 0.5)
  }

  // The snail, making its way along the ground: a shell wound in three rings, a body, and two
  // feelers that nod.
  const snailX = fract(time * 0.006 + 0.3) * (wide + 30) - 15
  if (abs(x - snailX) < 9 && y < 26) {
    const body = stroke(snailX - 3.6, 17.1, snailX + 5.2, 17.5) - 1
    firm = min(firm, y > ground ? abs(body) : 99)
    firm = min(firm, min(abs(round(snailX - 0.4, 20, 3.5)), min(abs(round(snailX, 20.2, 2)), abs(round(snailX + 0.2, 20.4, 0.8)))))
    const nod = 0.5 * sin(time * 1.6)
    firm = min(firm, min(stroke(snailX + 5.4, 18.3, snailX + 6.8 + nod, 21.2), stroke(snailX + 4.5, 18.4, snailX + 5.2 + nod, 21.5)))
    firm = min(firm, min(abs(round(snailX + 6.8 + nod, 21.5, 0.35)), abs(round(snailX + 5.2 + nod, 21.8, 0.35))))
    tone = max(tone, round(snailX - 0.4, 20, 3.5) < -0.3 ? clamp((x - snailX) * 0.1 - (y - 20) * 0.1 + 0.2, 0, 0.5) : 0)
  }

  // The balloon at the right: a stone on the ground, a string, and the balloon at its end, which
  // drifts toward the pointer as far as the string lets it.
  const tieX = wide * 0.9
  const restX = tieX + 3 * sin(time * 0.6)
  const restY = 60 + 2 * sin(time * 0.9)
  const wantX = mix(restX, ptrX, 0.8 * seen) - tieX
  const wantY = max(mix(restY, ptrY, 0.8 * seen) - ground, 14)
  const reach = sqrt(wantX * wantX + wantY * wantY)
  const short = reach > 62 ? 62 / reach : 1
  const bx = tieX + wantX * short
  const by = ground + wantY * short
  firm = min(firm, y > ground ? abs(round(tieX, ground, 2.4)) : 99)
  const knotY = by - 9.6
  const midX = (tieX + bx) * 0.5 + 2.4 * sin(time * 0.7)
  const midY = (ground + 2 + knotY) * 0.5 - 1.5
  firm = min(firm, min(stroke(tieX, ground + 2.2, midX, midY), stroke(midX, midY, bx, knotY - 1)))
  const ox = (x - bx) / 7.4
  const oy = (y - by) / (y > by ? 8.6 : 9.4)
  const skin = (sqrt(ox * ox + oy * oy) - 1) * 7.4
  firm = min(firm, abs(skin))
  firm = min(firm, min(min(stroke(bx, knotY + 0.3, bx - 1, knotY - 1.1), stroke(bx, knotY + 0.3, bx + 1, knotY - 1.1)), stroke(bx - 1, knotY - 1.1, bx + 1, knotY - 1.1)))
  // A highlight, and two light lines round its form.
  faint = min(faint, x < bx - 2 && y > by + 2 ? abs(round(bx - 0.6, by + 0.6, 5)) : 99)
  faint = min(faint, skin < -0.3 ? min(abs(sqrt(ox * ox * 3.2 + oy * oy) - 1) * 4, abs(sqrt(ox * ox + (oy + 0.25) * (oy + 0.25) * 6) - 0.98) * 3.4) : 99)
  if (skin < 0) {
    red = 0.55 + 0.35 * clamp((x - bx) * 0.08 - (y - by) * 0.07, -0.5, 1)
    tone = max(tone, clamp((x - bx) * 0.09 - (y - by) * 0.07, 0, 0.6))
  }
  tone = max(tone, clamp(1 - ((x - tieX - 2) * (x - tieX - 2)) / 30 - (y - 15.2) * (y - 15.2) / 0.8, 0, 1) * 0.5)

  // The pencil: a firm stroke, a fainter one, and hatching where a place is shaded, all broken up
  // by the tooth of the paper.
  const tooth = hash(floor(p.point.x / 1.6), floor(p.point.y / 1.6))
  const grain = 0.5 + 0.5 * tooth
  const press = 0.82 + 0.18 * sin(x * 0.9 + y * 0.7)
  const hatch = clamp(1 - abs(fract((x + y) / 1.15) - 0.5) * 4.4, 0, 1)
  const lead = max(max(clamp(1.25 - firm / 0.25, 0, 1) * press, 0.45 * clamp(1.2 - faint / 0.2, 0, 1)), hatch * tone * 0.66) * grain
  // The paper: cream, a little darker toward the edges, flecked.
  const edgeX = p.point.x / size.x - 0.5
  const edgeY = p.point.y / size.y - 0.5
  const sheet = (1 - 0.22 * (edgeX * edgeX + edgeY * edgeY)) * (0.975 + 0.025 * tooth)
  // The balloon is the one thing coloured in, with a red pencil.
  const wash = red * (0.5 + 0.4 * hatch) * (0.65 + 0.35 * tooth)
  return vec4(
    clamp(mix(0.95 * sheet, 0.2, lead * 0.88) - wash * 0.08, 0, 1),
    clamp(mix(0.93 * sheet, 0.2, lead * 0.88) - wash * 0.55, 0, 1),
    clamp(mix(0.875 * sheet, 0.22, lead * 0.88) - wash * 0.5, 0, 1),
    1,
  )
})

export default shader({ fps: 30, passes: [sketch] })

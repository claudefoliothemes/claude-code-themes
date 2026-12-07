// Blueprint Live. A sheet of blueprint paper, unevenly blue, ruled in a fine grid inside a drawn
// border, with a machine drafted on it by hand in white pencil: two gears in mesh that turn, the
// large one driving a connecting rod and a piston up and down a cylinder drawn in section, a wind
// turbine on a lattice tower whose blades go round, an airship crossing the top of the sheet, a
// dashed circle with a radius sweeping it, and a title block in the corner. The lines are
// redrawn a few times a second, each time a hair differently, the way hand-drawn animation
// boils. Every pointer carries a draftsman's crosshair across the sheet, and a press sends a
// ring out from it.
// One pass, plain numbers. Every mark is a distance to a line, a ring or an outline in white, a
// fainter white for construction lines, or amber; the nearest of each is drawn.
import { abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const sheet = picture(p => {
  // The sheet is measured in hundredths of its height, so the drawing keeps its proportions.
  const unit = size.y / 100
  const wide = size.x / unit
  const rawX = p.point.x / unit
  const rawY = p.point.y / unit

  // The boil: five times a second every line is traced again, a little off.
  const pass = floor(time * 5)
  const x = rawX + 0.1 * (sin(p.point.y * 0.045 + pass * 2.4) + sin(p.point.x * 0.071 + pass * 1.3))
  const y = rawY + 0.1 * (sin(p.point.x * 0.052 + pass * 3.1) + sin(p.point.y * 0.063 + pass * 0.7))

  // The nearest firm line, construction line and amber line so far, and where a cut face is
  // hatched.
  let white = 99
  let faint = 99
  let amber = 99
  let tone = 0
  // How far a point is from a straight stroke between two others.
  const line = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
    const qx = px - ax
    const qy = py - ay
    const lx = bx - ax
    const ly = by - ay
    const t = clamp((qx * lx + qy * ly) / (lx * lx + ly * ly), 0, 1)
    return sqrt((qx - lx * t) * (qx - lx * t) + (qy - ly * t) * (qy - ly * t))
  }
  const stroke = (ax: number, ay: number, bx: number, by: number) => line(x, y, ax, ay, bx, by)
  // A broken line: drawn for the first part of every stretch along it.
  const dashed = (along: number, every: number) => (fract(along / every) < 0.62 ? 1 : 99)

  // The gears, in the left margin. The large one has sixteen teeth and the small one above it
  // eight, so the small one turns twice as fast the other way and the teeth stay in mesh.
  const gearX = wide * 0.247
  const turn = time * 0.35
  const gdx = x - gearX
  const gdy = y - 62
  if (abs(gdx) < 13 && abs(gdy) < 13) {
    const co = sin(turn + 1.5708)
    const si = sin(turn)
    const rx = gdx * co + gdy * si
    const ry = gdy * co - gdx * si
    const a = max(abs(rx), abs(ry))
    const b = min(abs(rx), abs(ry))
    const far = sqrt(gdx * gdx + gdy * gdy)
    const tooth0 = max(abs(a - 10.8) - 1.1, b - 0.95)
    const tooth1 = max(abs(a * 0.9239 + b * 0.3827 - 10.8) - 1.1, abs(b * 0.9239 - a * 0.3827) - 0.95)
    const tooth2 = max(abs((a + b) * 0.7071 - 10.8) - 1.1, (a - b) * 0.7071 - 0.95)
    white = min(white, abs(min(min(far - 10, tooth0), min(tooth1, tooth2))))
    white = min(white, min(abs(far - 7.2), abs(far - 1.7)))
    white = min(white, a > 1.7 && a < 7.2 ? abs(b - 0.75) : 99)
    amber = min(amber, abs(sqrt(rx * rx + (ry - 5) * (ry - 5)) - 0.9))
  }
  const sdy = y - 77
  if (abs(gdx) < 8 && abs(sdy) < 8) {
    const spin = 0.3927 - turn * 2
    const co = sin(spin + 1.5708)
    const si = sin(spin)
    const rx = gdx * co + sdy * si
    const ry = sdy * co - gdx * si
    const a = max(abs(rx), abs(ry))
    const b = min(abs(rx), abs(ry))
    const far = sqrt(gdx * gdx + sdy * sdy)
    const tooth0 = max(abs(a - 5.8) - 1.1, b - 0.95)
    const tooth2 = max(abs((a + b) * 0.7071 - 5.8) - 1.1, (a - b) * 0.7071 - 0.95)
    white = min(white, abs(min(far - 5, min(tooth0, tooth2))))
    white = min(white, min(abs(far - 1.3), a < 3.4 ? b + 0.2 : 99))
  }

  // The connecting rod and the piston: a pin on the large gear drives the rod, and the piston
  // rides up and down a cylinder drawn cut in half, its walls hatched.
  if (abs(gdx) < 7 && y > 14 && y < 68.5) {
    const pinX = gearX - 5 * sin(turn)
    const pinY = 62 + 5 * sin(turn + 1.5708)
    const headY = pinY - sqrt(576 - (pinX - gearX) * (pinX - gearX))
    amber = min(amber, stroke(pinX, pinY, gearX, headY) - 0.1)
    white = min(white, abs(sqrt(gdx * gdx + (y - headY) * (y - headY)) - 0.75))
    const crown = max(abs(gdx) - 3.1, abs(y - headY + 1.8) - 3.2)
    white = min(white, abs(crown))
    faint = min(faint, abs(gdx) < 3.1 ? min(abs(y - headY + 3.5), abs(y - headY + 4.3)) : 99)
    const bore = max(abs(gdx) - 3.7, 22 - y)
    const shell = max(abs(gdx) - 5.2, 20.4 - y)
    white = min(white, y < 47.5 ? min(abs(bore), abs(shell)) : 99)
    white = min(white, abs(gdx) > 3.7 && abs(gdx) < 5.2 ? abs(y - 47.5) : 99)
    tone = max(tone, shell < -0.15 && bore > 0.15 && y < 47.3 ? 0.6 : 0)
    // A dimension under it: two witness lines and an arrowed line between them.
    const ax = abs(gdx)
    faint = min(faint, y < 19.4 && y > 14.6 ? abs(ax - 5.2) : 99)
    amber = min(amber, min(line(ax, y, 0, 16.2, 5.2, 16.2), min(line(ax, y, 5.2, 16.2, 4, 16.9), line(ax, y, 5.2, 16.2, 4, 15.5))))
  }
  // The centre line through both gears and the cylinder: long dash, short dash.
  faint = min(faint, y > 49 && y < 88 && fract(y / 5) < 0.55 ? abs(gdx) : 99)

  // The wind turbine, in the right margin: a lattice tower on a hatched ground line, a hub, and
  // three blades going round inside a dashed circle, with the height marked off beside it.
  const millX = wide * 0.905
  const mdx = x - millX
  const mdy = y - 66
  if (abs(mdx) < 16.5 && y > 13.5 && y < 82.5) {
    const ax = abs(mdx)
    const leg = 2.5 - (y - 17) * 0.0337
    white = min(white, line(ax, y, 2.5, 17, 0.9, 64.5))
    if (y < 64) {
      const bay = (y - 17) / 9.5
      faint = min(faint, ax < leg && y > 17 ? min(abs(fract(bay + 0.5) - 0.5) * 9.5, abs(ax - leg * abs(fract(bay) * 2 - 1)) * 0.9) : 99)
      white = min(white, ax < 9 ? abs(y - 17) : 99)
      faint = min(faint, ax < 8.6 && y < 16.7 && y > 14.6 ? abs(fract((x + y) / 1.9) - 0.5) * 1.3 : 99)
    }
    const far = sqrt(mdx * mdx + mdy * mdy)
    white = min(white, min(abs(far - 1.5), abs(far - 0.5)))
    faint = min(faint, abs(far - 14.9) * dashed(mdx - mdy, 2.4))
    const blade = (lead: number) => {
      const ang = time * 0.9 + lead
      const ux = sin(ang + 1.5708)
      const uy = sin(ang)
      const along = mdx * ux + mdy * uy
      const across = abs(mdy * ux - mdx * uy)
      return min(line(along, across, 1.3, 0.9, 5, 1.35), min(line(along, across, 5, 1.35, 14.4, 0.25), line(along, across, 14.4, 0.25, 14.4, 0)))
    }
    white = min(white, min(blade(0), min(blade(2.0944), blade(4.1888))))
    // The height, marked off to the right of the tower.
    faint = min(faint, mdx > 3 && mdx < 12.6 ? min(abs(y - 17), mdx > 6 ? abs(mdy) : 99) : 99)
    const hy = abs(y - 41.5)
    amber = min(amber, min(line(mdx, hy, 11.3, 0, 11.3, 24.5), min(line(mdx, hy, 11.3, 24.5, 10.6, 23.2), line(mdx, hy, 11.3, 24.5, 12, 23.2))))
  }

  // The airship, crossing the top of the sheet: an envelope with two ribs, tail fins, a gondola
  // hung on struts, a propeller, and a centre line.
  const shipX = fract(time * 0.006 + 0.33) * (wide + 60) - 30
  const adx = x - shipX
  const ady = y - 86.5 - 0.7 * sin(time * 0.5)
  if (abs(adx) < 17.5 && abs(ady + 1.5) < 8) {
    const hullAt = (reach: number) => (sqrt((adx / reach) * (adx / reach) + (ady / 4) * (ady / 4)) - 1) * min(reach, 4)
    white = min(white, abs(hullAt(13)))
    faint = min(faint, min(abs(hullAt(8.5)), abs(hullAt(3.6))))
    const ay = abs(ady)
    white = min(white, min(line(adx, ay, -10.4, 2.5, -15.2, 4.9), line(adx, ay, -15.2, 4.9, -14.3, 0.5)))
    white = min(white, abs(max(abs(adx + 1) - 3.2, abs(ady + 6) - 0.95)))
    white = min(white, min(line(adx, ady, -3, -5, -3.6, -3.4), line(adx, ady, 1, -5, 1.6, -3.7)))
    const prop = 1.7 * abs(sin(time * 9))
    white = min(white, line(adx, ady, -4.9, -6 - prop, -4.9, -6 + prop))
    faint = min(faint, abs(ady) * dashed(adx + 40, 3.2))
  }

  // A construction circle in the middle of the sheet, with centre lines and a radius that
  // sweeps round it.
  const cdx = x - wide * 0.58
  const cdy = y - 45
  if (abs(cdx) < 25 && abs(cdy) < 25) {
    const far = sqrt(cdx * cdx + cdy * cdy)
    faint = min(faint, abs(far - 20) * dashed(cdx - cdy, 2.6))
    faint = min(faint, min(abs(cdx), abs(cdy)) * dashed(max(abs(cdx), abs(cdy)) + 1.2, 4.4))
    const sweep = time * 0.22
    const ex = 20 * sin(sweep + 1.5708)
    const ey = 20 * sin(sweep)
    amber = min(amber, min(line(cdx, cdy, 0, 0, ex, ey), abs(far - 0.8)))
  }

  // The border, and the title block in the lower right corner with its lines of lettering.
  const frameX = abs(x - wide * 0.5) - wide * 0.5
  const frameY = abs(y - 50) - 50
  white = min(white, abs(max(frameX + 2.8, frameY + 2.8)))
  faint = min(faint, abs(max(frameX + 1.7, frameY + 1.7)))
  const tx = x - wide + 34.8
  if (tx > -1 && y < 13.5 && y > 2 && tx < 32) {
    white = min(white, min(max(abs(tx), y - 12.4), max(abs(y - 12.4), -tx)))
    white = min(white, min(max(abs(y - 8.2), -tx), max(abs(tx - 19), y - 8.2)))
    const hand = 0.42 * sin(x * 5.2 + 2 * sin(x * 1.3))
    const title = tx > 2 && tx < 22 ? abs(y - 10.3 - hand) : 99
    const small = (tx > 2 && tx < 15) || (tx > 21 && tx < 29) ? abs(y - 5.4 - hand * 0.8) : 99
    faint = min(faint, min(title, small) * 0.7)
  }

  // The pointer's crosshair: a circle, and two broken lines right across the sheet. A press
  // sends a ring out from it.
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1.2, 0, 1))
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    const d = sqrt(dx * dx + dy * dy)
    const hair = min(abs(dx), abs(dy)) * 1.5 * dashed(max(abs(dx), abs(dy)) + 1, 2.8)
    amber = min(amber, here > 0.5 ? min(abs(d - 3.8), hair) : 99)
    white = min(white, finger.down > 0.5 && finger.age < 1.4 ? abs(d - finger.age * 55) + finger.age * 0.25 : 99)
  }

  // The paper: blueprint blue, lighter and darker in clouds where it took the light unevenly,
  // with a fine grid and a heavier line every fifth square.
  const tooth = hash(floor(p.point.x / 1.5), floor(p.point.y / 1.5))
  const cloud = 0.5 + 0.5 * sin(rawX * 0.045 + 2.2 * sin(rawY * 0.038 + 1) + 1.5 * sin(rawX * 0.016))
  const edgeX = p.point.x / size.x - 0.5
  const edgeY = p.point.y / size.y - 0.5
  const fade = (1 + 0.3 * cloud + 0.1 * (tooth - 0.5)) * (1 - 0.5 * (edgeX * edgeX + edgeY * edgeY))
  let red = 0.035 * fade
  let green = 0.125 * fade
  let blue = 0.335 * fade
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  const fine = min(abs(fract(rawX / 2.5 + 0.5) - 0.5), abs(fract(rawY / 2.5 + 0.5) - 0.5)) * 2.5
  const heavy = min(abs(fract(rawX / 12.5 + 0.5) - 0.5), abs(fract(rawY / 12.5 + 0.5) - 0.5)) * 12.5
  paint(0.5, 0.72, 1, max(0.09 * clamp(1.1 - fine / 0.09, 0, 1), 0.2 * clamp(1.1 - heavy / 0.11, 0, 1)))

  // White pencil: a firm line with a little bloom, a fainter construction line, and hatching.
  const bite = 0.6 + 0.4 * tooth
  const hatch = clamp(1 - abs(fract((x + y) / 1.25) - 0.5) * 4.6, 0, 1)
  const firm = clamp(1.3 - white / 0.27, 0, 1) * bite + 0.09 * clamp(1 - white / 1.5, 0, 1)
  paint(0.9, 0.95, 1, clamp(max(max(firm, 0.5 * clamp(1.2 - faint / 0.2, 0, 1) * bite), hatch * tone * 0.5 * bite), 0, 1))
  paint(1, 0.78, 0.36, clamp(clamp(1.3 - amber / 0.25, 0, 1) * bite + 0.08 * clamp(1 - amber / 1.4, 0, 1), 0, 1))
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [sheet] })

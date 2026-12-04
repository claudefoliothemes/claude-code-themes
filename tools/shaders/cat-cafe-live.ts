// Cat Cafe Live. A cat cafe after closing: an arched window with a crescent moon over the
// rooftops and a string of coloured bulbs, a sill with a plant and a steaming mug, a shelf of
// cups, pendant lamps, and three cats. One sits on the sill, one on a shelf and one sleeps as a
// loaf on the rug, breathing. The two that are awake watch the pointer wherever it goes, blink
// now and then, and swish their tails; a press gets a slow, happy blink from both.
// One pass, plain numbers. Every shape is a rounded blob, a bar or a triangle worked out from
// where the pixel is; each cat is only worked out inside a box around it.
import { abs, clamp, exp, floor, fract, max, mix, picture, pointers, shader, sin, size, sqrt, time, vec4 } from 'claude-code/shader'

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
// Above 0 inside an oval, 0 on its edge, below 0 outside.
const oval = (qx: number, qy: number, cx: number, cy: number, rx: number, ry: number) =>
  1 - ((qx - cx) * (qx - cx)) / (rx * rx) - ((qy - cy) * (qy - cy)) / (ry * ry)

const cafe = picture(p => {
  const x = p.point.x
  const y = p.point.y
  const w = size.x
  const h = size.y

  // Where the pointer is, for the cats to watch, and whether it has just pressed.
  let seen = 0
  let ptrX = w * 0.5
  let ptrY = h * 0.6
  let happy = 0
  let near = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.3, 0, 1) * (1 - clamp(finger.gone / 1.5, 0, 1))
    seen = max(seen, here)
    ptrX = mix(ptrX, finger.at.x, here)
    ptrY = mix(ptrY, finger.at.y, here)
    happy = max(happy, finger.down * exp(-finger.age * 0.8))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    near = max(near, here * exp(-(dx * dx + dy * dy) / 60000))
  }

  // The wall: dusky plum boards, darker panelling below a rail, and a plank floor with a rug.
  const board = fract(x / (w * 0.045)) < 0.035 ? 0.86 : 1
  let red = 0.17 * board
  let green = 0.14 * board
  let blue = 0.225 * board
  const paint = (r: number, g: number, b: number, cover: number) => {
    red = mix(red, r, cover)
    green = mix(green, g, cover)
    blue = mix(blue, b, cover)
  }
  if (y < h * 0.34) {
    const groove = fract(x / (w * 0.09)) < 0.018 ? 0.8 : 1
    const rail = y > h * 0.322 ? 1.7 : 1
    paint(0.13 * groove * rail, 0.105 * groove * rail, 0.175 * groove * rail, 1)
  }
  if (y < h * 0.1) {
    const plankRow = floor(y / (h * 0.026))
    const seam = fract(y / (h * 0.026)) < 0.09 || fract(x / (w * 0.12) + plankRow * 0.37) < 0.006 ? 0.72 : 1
    const tone = (0.86 + 0.14 * fract(plankRow * 0.618)) * seam
    paint(0.27 * tone, 0.19 * tone, 0.18 * tone, 1)
    const rug = oval(x, y, w * 0.25, h * 0.052, w * 0.13, h * 0.04)
    paint(rug < 0.2 ? 0.5 : 0.36, rug < 0.2 ? 0.4 : 0.26, rug < 0.2 ? 0.62 : 0.5, clamp(rug * 30 + 0.5, 0, 1))
  }

  // The window: an arch in a wooden frame, with a night sky, a crescent moon, rooftops with a
  // few lit windows, and bars across it.
  const wx = x - w * 0.26
  const half = w * 0.13
  const foot = h * 0.44
  const spring = h * 0.7
  if (abs(wx) < half + 14 && y > foot - 2 && y < h * 0.9 + 14) {
    const inFrame = abs(wx) < half + 9 && (y < spring || oval(wx, y, 0, spring, half + 9, h * 0.18 + 9) > 0) ? 1 : 0
    paint(0.3, 0.23, 0.27, inFrame)
    const inGlass = abs(wx) < half && (y < spring || oval(wx, y, 0, spring, half, h * 0.18) > 0) ? 1 : 0
    if (inGlass > 0.5) {
      const rise = (y - foot) / (h * 0.44)
      red = 0.11 - 0.06 * rise
      green = 0.1 - 0.04 * rise
      blue = 0.26 - 0.1 * rise
      const sc = floor(x / 27)
      const sr = floor(y / 27)
      const sp = hash(sc + 2, sr + 9)
      const sdx = x - (sc + 0.2 + 0.6 * fract(sp * 13.7)) * 27
      const sdy = y - (sr + 0.2 + 0.6 * fract(sp * 47.3)) * 27
      const star = (sp > 0.6 ? 1 : 0) * clamp(1.3 - sqrt(sdx * sdx + sdy * sdy), 0, 1) * (0.6 + 0.4 * sin(time * (0.5 + sp) + 60 * sp))
      const mdx = wx - w * 0.055
      const mdy = y - h * 0.77
      const mr = h * 0.034
      const bite = sqrt((mdx - mr * 0.5) * (mdx - mr * 0.5) + (mdy - mr * 0.2) * (mdy - mr * 0.2))
      const moon = clamp(mr - sqrt(mdx * mdx + mdy * mdy) + 0.5, 0, 1) * clamp(bite - mr * 0.9 + 0.5, 0, 1)
      red = mix(red + star, 0.98, moon)
      green = mix(green + star, 0.9, moon)
      blue = mix(blue + star, 0.7, moon)
      // Rooftops along the bottom of the view.
      const roof = floor(x / 30)
      const roofPick = hash(roof, 7)
      const roofTop = foot + h * (0.035 + 0.085 * roofPick)
      if (y < roofTop) {
        const lit = hash(floor(x / 7.5), floor(y / 9) + roof)
        const pane = lit > 0.88 && fract(x / 7.5) > 0.3 && fract(y / 9) > 0.35 ? 1 : 0
        red = 0.05 + pane * 0.95
        green = 0.05 + pane * 0.72
        blue = 0.1 + pane * 0.36
      }
      const bar = abs(wx) < 3.5 || abs(y - h * 0.63) < 3.5 ? 1 : 0
      paint(0.3, 0.23, 0.27, bar)
    }
  }

  // A string of bulbs sagging across the top of the window, each glowing and fading in turn.
  const along = (x - w * 0.09) / (w * 0.34)
  if (along > 0 && along < 1 && y > h * 0.86) {
    const droop = h * 0.955 - h * 0.035 * (1 - (2 * along - 1) * (2 * along - 1))
    paint(0.08, 0.07, 0.1, clamp(1.2 - abs(y - droop), 0, 1))
    const n = floor(along * 14)
    const bx = (fract(along * 14) - 0.5) * (w * 0.34) / 14
    const by = y - droop + 6
    const bulb = clamp(1 - (bx * bx + by * by) / 30, 0, 1) + 0.25 * exp(-(bx * bx + by * by) / 160)
    const glow = bulb * (0.55 + 0.45 * sin(time * 1.4 + n * 2.1))
    const which = fract(n * 0.3334)
    red = red + glow * (which < 0.3 ? 1 : which < 0.6 ? 0.95 : 0.5)
    green = green + glow * (which < 0.3 ? 0.75 : which < 0.6 ? 0.5 : 0.9)
    blue = blue + glow * (which < 0.3 ? 0.4 : which < 0.6 ? 0.7 : 0.8)
  }

  // The sill, with a plant in a pot at one end and a mug at the other.
  const sillTop = h * 0.44
  paint(0.36, 0.27, 0.3, x > w * 0.1 && x < w * 0.42 && y > sillTop - h * 0.022 && y < sillTop ? 1 : 0)
  const potX = x - w * 0.145
  if (abs(potX) < h * 0.07 && y > sillTop && y < sillTop + h * 0.16) {
    const up = (y - sillTop) / (h * 0.055)
    const leaves = max(oval(potX, y, 0, sillTop + h * 0.1, h * 0.042, h * 0.045), max(oval(potX, y, -h * 0.032, sillTop + h * 0.078, h * 0.03, h * 0.03), oval(potX, y, h * 0.03, sillTop + h * 0.085, h * 0.03, h * 0.032)))
    const leafShade = 0.88 + 0.12 * sin(potX * 0.22 + y * 0.17)
    paint(0.3 * leafShade, 0.55 * leafShade, 0.45 * leafShade, clamp(leaves * 12 + 0.5, 0, 1))
    paint(0.62, 0.38, 0.36, up < 1 && abs(potX) < h * (0.024 + 0.008 * up) ? 1 : 0)
  }
  const mugX = x - w * 0.365
  if (abs(mugX) < h * 0.06 && y > sillTop && y < sillTop + h * 0.2) {
    const up = (y - sillTop) / (h * 0.05)
    const handle = oval(mugX, y, h * 0.026, sillTop + h * 0.026, h * 0.016, h * 0.016)
    paint(0.6, 0.55, 0.82, handle > 0 && handle < 0.6 ? 1 : 0)
    paint(up > 0.4 && up < 0.6 ? 0.9 : 0.6, up > 0.4 && up < 0.6 ? 0.85 : 0.55, up > 0.4 && up < 0.6 ? 0.98 : 0.82, up < 1 && abs(mugX) < h * 0.024 ? 1 : 0)
    // Steam: a wisp that wavers as it rises and thins out.
    const lift = (y - sillTop - h * 0.05) / (h * 0.14)
    const wisp = mugX - h * 0.014 * sin(lift * 7 - time * 1.6) * lift
    const steam = lift > 0 && lift < 1 ? exp(-(wisp * wisp) / (30 + 260 * lift)) * (1 - lift) * (0.5 + 0.5 * sin(lift * 11 - time * 2.2)) * 0.22 : 0
    red = red + steam
    green = green + steam
    blue = blue + steam
  }

  // Two shelves: one of cups in the middle of the wall, one at the right for a cat.
  const shelfY = h * 0.6
  paint(0.36, 0.27, 0.3, y > shelfY - h * 0.018 && y < shelfY && ((x > w * 0.47 && x < w * 0.77) || x > w * 0.8) ? 1 : 0)
  if (x > w * 0.49 && x < w * 0.75 && y > shelfY && y < shelfY + h * 0.05) {
    const cup = floor(x / (w * 0.043))
    const inCup = abs(fract(x / (w * 0.043)) - 0.5) < 0.3 && y < shelfY + h * (0.028 + 0.018 * fract(cup * 0.618)) ? 1 : 0
    const tint = fract(cup * 0.381)
    paint(tint < 0.33 ? 0.85 : tint < 0.66 ? 0.55 : 0.6, tint < 0.33 ? 0.6 : tint < 0.66 ? 0.8 : 0.6, tint < 0.33 ? 0.62 : tint < 0.66 ? 0.7 : 0.9, inCup)
  }

  // A cat sitting up, facing out: tail, pear of a body, round head, ears, paws and a pale
  // chest, then a face whose eyes follow the pointer. kind 2 is a calico.
  const sit = (cx: number, base: number, s: number, cr: number, cg: number, cb: number, seed: number, kind: number) => {
    const qx = (x - cx) / s
    const qy = (y - base) / s
    if (abs(qx) < 1.5 && qy > -0.05 && qy < 2.45) {
      const k = s * 0.3
      const t = (qx - 0.4) / 0.95
      const tailY = 0.15 + 0.62 * t * t * (1 + 0.22 * sin(time * 1.7 + seed))
      const tail = t > 0 && t < 1 ? clamp((0.105 * (1 - 0.3 * t) - abs(qy - tailY)) * s + 0.5, 0, 1) : 0
      const body = max(oval(qx, qy, 0, 0.55, 0.62, 0.6), oval(qx, qy, 0, 1, 0.44, 0.52))
      const head = oval(qx, qy, 0, 1.62, 0.53, 0.45)
      const earAt = abs(abs(qx) - 0.33)
      const ear = qy > 1.86 && qy < 2.32 && earAt < (0.2 * (2.32 - qy)) / 0.46 ? 1 : 0
      const fur = max(max(clamp(max(body, head) * k + 0.5, 0, 1), ear), tail)
      const shade = 0.8 + 0.2 * clamp(qy / 2.2, 0, 1)
      paint(cr * shade, cg * shade, cb * shade, fur)
      if (kind > 1.5) {
        paint(0.92, 0.56, 0.26, fur * (qx > 0.03 && qy > 1.66 ? 1 : 0))
        paint(0.24, 0.2, 0.23, fur * clamp(oval(qx, qy, -0.32, 0.72, 0.3, 0.3) * k + 0.5, 0, 1))
      }
      const pale = max(oval(qx, qy, 0, 0.95, 0.24, 0.36), max(oval(qx, qy, -0.22, 0.1, 0.18, 0.12), oval(qx, qy, 0.22, 0.1, 0.18, 0.12)))
      paint(mix(cr, 1, 0.5), mix(cg, 1, 0.5), mix(cb, 1, 0.5), clamp(pale * k + 0.5, 0, 1))
      paint(0.92, 0.62, 0.68, qy > 1.92 && qy < 2.2 && earAt < (0.1 * (2.2 - qy)) / 0.28 ? 0.85 : 0)
      // The eyes: where the pointer is from here, or a slow look around when there is none.
      const tx = ptrX - cx
      const ty = ptrY - (base + 1.66 * s)
      const far = sqrt(tx * tx + ty * ty) + 1
      const lookX = mix(sin(time * 0.4 + seed), tx / far, seen)
      const lookY = mix(0.4 * sin(time * 0.27 + seed), ty / far, seen)
      const blink = fract(time / (3.7 + seed) + seed * 0.37) > 0.965 || happy > 0.25 ? 1 : 0
      const ex = qx > 0 ? qx - 0.2 : qx + 0.2
      const ey = qy - 1.66
      const eye = clamp((1 - (ex * ex) / 0.0121 - (ey * ey) / 0.0144) * k + 0.5, 0, 1)
      const pxq = ex - lookX * 0.045
      const pyq = ey - lookY * 0.035
      const pupil = clamp((1 - (pxq * pxq) / 0.0028 - (pyq * pyq) / 0.0085) * k + 0.5, 0, 1)
      const spark = clamp((1 - ((pxq + 0.025) * (pxq + 0.025) + (pyq - 0.035) * (pyq - 0.035)) / 0.0006) * k + 0.5, 0, 1)
      // Shut, an eye is a curved line, turned up at the ends.
      const lid = abs(ex) < 0.11 && abs(ey + 0.03 - 4 * ex * ex) < 0.02 ? 1 : 0
      paint(0.98, 0.86, 0.32, eye * (1 - blink))
      paint(0.06, 0.05, 0.09, max(eye * pupil * (1 - blink), lid * blink))
      paint(1, 1, 1, eye * spark * (1 - blink))
      paint(0.95, 0.6, 0.66, clamp(oval(qx, qy, 0, 1.5, 0.055, 0.04) * k + 0.5, 0, 1))
      const out = abs(qx)
      const whisker = out > 0.26 && out < 0.82 && (abs(qy - 1.52 - 0.14 * (out - 0.26)) < 0.012 || abs(qy - 1.47 + 0.07 * (out - 0.26)) < 0.012) ? 0.55 : 0
      paint(0.95, 0.93, 0.98, whisker)
    }
  }
  sit(w * 0.25, sillTop, h * 0.076, 0.3, 0.3, 0.42, 1.3, 1)
  sit(w * 0.905, shelfY, h * 0.066, 0.9, 0.84, 0.76, 4.1, 2)

  // A cat asleep on the rug as a loaf: a long back that rises and falls, a tucked head, shut
  // eyes, stripes, and a tail curled round in front.
  const loafS = h * 0.092
  const lx = (x - w * 0.25) / loafS
  const ly = (y - h * 0.035) / loafS
  if (abs(lx) < 1.5 && ly > -0.1 && ly < 1.4) {
    const k = loafS * 0.3
    const breath = 1 + 0.04 * sin(time * 1.3)
    const back = oval(lx, ly, 0.12, 0.46, 1.02, 0.48 * breath)
    const head = oval(lx, ly, -0.72, 0.6, 0.45, 0.4)
    const earAt = abs(abs(lx + 0.72) - 0.27)
    const ear = ly > 0.82 && ly < 1.2 && earAt < (0.17 * (1.2 - ly)) / 0.38 ? 1 : 0
    const fur = max(clamp(max(back, head) * k + 0.5, 0, 1), ear)
    const stripe = back > 0.1 && head < 0 && sin(lx * 10 + ly * 2) > 0.55 && ly > 0.45 ? 0.72 : 1
    const shade = (0.82 + 0.18 * clamp(ly, 0, 1)) * stripe
    paint(0.92 * shade, 0.58 * shade, 0.27 * shade, fur)
    const curl = oval(lx, ly, 0.5, 0.16, 0.62, 0.15)
    paint(0.8, 0.47, 0.2, clamp(curl * k + 0.5, 0, 1))
    const ex = lx + 0.72 > 0 ? lx + 0.72 - 0.17 : lx + 0.72 + 0.17
    const lid = abs(ex) < 0.1 && abs(ly - 0.6 + 0.03 - 4 * ex * ex) < 0.022 ? 1 : 0
    paint(0.2, 0.12, 0.1, lid)
    paint(0.95, 0.6, 0.66, clamp(oval(lx, ly, -0.72, 0.47, 0.05, 0.036) * k + 0.5, 0, 1))
  }

  // Pendant lamps: a cord, a shade, and a pool of warm light that swells a little near a pointer.
  const lamp = (lampX: number, low: number) => {
    const dx = x - lampX
    const up = (y - low) / (h * 0.05)
    paint(0.07, 0.06, 0.09, abs(dx) < 1.2 && y > low + h * 0.05 ? 1 : 0)
    paint(0.7 - 0.2 * up, 0.55 - 0.15 * up, 0.86 - 0.16 * up, up > 0 && up < 1 && abs(dx) < h * (0.052 - 0.032 * up) ? 1 : 0)
    const dy = y - low + h * 0.012
    const under = clamp((low + h * 0.05 - y) / (h * 0.1), 0.25, 1)
    const pool = exp(-(dx * dx + dy * dy * 0.6) / (h * h * 0.05)) * under * (0.3 + 0.12 * near)
    const bulb = clamp(1 - (dx * dx + dy * dy) / (h * h * 0.0004), 0, 1)
    red = red + pool + bulb
    green = green + pool * 0.74 + bulb * 0.9
    blue = blue + pool * 0.42 + bulb * 0.6
  }
  lamp(w * 0.6, h * 0.8)
  lamp(w * 0.905, h * 0.9)
  return vec4(clamp(red, 0, 1), clamp(green, 0, 1), clamp(blue, 0, 1), 1)
})

export default shader({ fps: 30, passes: [cafe] })

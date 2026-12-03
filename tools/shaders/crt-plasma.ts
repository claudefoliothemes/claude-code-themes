// CRT Plasma. The plasma from an early nineties demo, on a picture tube: chunky pixels, a short
// palette from indigo through magenta to amber, dithered where one colour meets the next, with
// scanlines and a slow bright bar rolling down the glass. Every pointer is one more wave source,
// and a press sends a bright ring out through the pattern.
// One pass, plain numbers. The pattern is four sine waves added up, worked out once per chunky pixel.
import { abs, clamp, exp, floor, fract, max, min, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec4 } from 'claude-code/shader'

// The palette, dark to bright. The pattern runs up it and back down, so it never jumps.
const COLOURS = 8
const PALETTE = table([
  [0.04, 0.02, 0.14, 0],
  [0.1, 0.03, 0.27, 0],
  [0.23, 0.04, 0.4, 0],
  [0.42, 0.05, 0.46, 0],
  [0.64, 0.08, 0.43, 0],
  [0.84, 0.18, 0.34, 0],
  [0.96, 0.4, 0.2, 0],
  [1, 0.68, 0.22, 0],
])

const PIXEL = 6

const plasma = picture(p => {
  // Everything is worked out for the chunky pixel this point is in.
  const qx = floor(p.point.x / PIXEL)
  const qy = floor(p.point.y / PIXEL)
  const x = qx * PIXEL
  const y = qy * PIXEL
  const t = time * 0.32

  // Four waves: across, up, on the diagonal, and round a centre that wanders.
  const cx = x - size.x * (0.5 + 0.3 * sin(t * 0.43))
  const cy = y - size.y * (0.5 + 0.3 * sin(t * 0.31 + 2))
  let wave = sin(x / 97 + t) + sin(y / 71 - t * 0.8) + sin((x + y) / 131 + t * 0.6) + sin(sqrt(cx * cx + cy * cy) / 83 - t * 1.3)

  // Each pointer adds a wave of its own, and a press a ring.
  let ring = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 0.9, 0, 1))
    const dx = x - finger.at.x
    const dy = y - finger.at.y
    const d = sqrt(dx * dx + dy * dy)
    wave = wave + here * (1.3 + 0.9 * finger.down) * sin(d / 34 - time * 2.6) * exp(-d / 280)
    ring = max(ring, finger.down * exp(-finger.age * 1.4) * clamp(1 - abs(d - finger.age * 500) / 30, 0, 1))
  }

  // Up the palette and back, with a two by two dither where one colour meets the next.
  const tone = fract(wave * 0.11 + time * 0.015)
  const rise = 1 - abs(2 * tone - 1)
  const evenX = fract(qx * 0.5) < 0.25
  const evenY = fract(qy * 0.5) < 0.25
  const dither = evenX ? (evenY ? 0.125 : 0.625) : evenY ? 0.875 : 0.375
  const step = clamp(floor(rise * (COLOURS - 1) + dither + ring * 2.5), 0, COLOURS - 1)
  const ink = PALETTE.at(step)

  // The tube: each row of pixels has a dark gap under it, the corners fall off, and a faint
  // bright bar rolls slowly down the glass.
  const gap = fract(p.point.y / PIXEL) < 0.3 ? 0.62 : 1
  const ux = p.point.x / size.x - 0.5
  const uy = p.point.y / size.y - 0.5
  const corner = 1 - 0.9 * (ux * ux + uy * uy)
  const bar = 1 + 0.12 * smoothstep(0.86, 1, 1 - abs(2 * fract(p.point.y / size.y + time * 0.04) - 1))
  const level = 0.9 * gap * corner * bar
  return vec4(min(ink.x * level, 1), min(ink.y * level, 1), min(ink.z * level, 1), 1)
})

export default shader({ fps: 30, passes: [plasma] })

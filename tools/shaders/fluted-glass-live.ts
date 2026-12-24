// Fluted Glass Live. A tall wall of ribbed glass with colored light moving slowly behind it. Each
// rib is a lens: it shows a narrow slice of what is behind, flipped and squeezed, so the ribbons of
// blue, violet, and coral break into upright strokes that step from rib to rib. Every rib carries a
// thin line of light down one side and a dark seam where it meets the next, and the colors part a
// little at its edges, as they do in real glass. A pointer carries a lamp behind the wall, and a
// press sends out a slow ring of light.
// A small buffer for the light behind, and a picture that is the glass.
import { abs, buffer, clamp, cos, exp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, smoothstep, sqrt, time, vec2, vec4 } from 'claude-code/shader'

const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

// What is behind the glass: three ribbons of light in a dark room.
const lights = buffer({ scale: 0.3, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const y = p.uv.y
  let r = 0.012
  let g = 0.014
  let b = 0.034
  for (const k of [0, 1, 2]) {
    const t = time * (0.05 + 0.012 * k) + k * 2.7
    // A ribbon: sharp along one edge, fading a long way on the other side, and folding over.
    const mid = 0.5 + (k - 1) * 0.3 + 0.2 * sin(x * (1.7 + 0.35 * k) + t * 2.1 + k) + 0.11 * sin(x * (3.4 - 0.5 * k) - t * 2.9 + 1.3 * k)
    const side = k === 1 ? -1 : 1
    const off = (y - mid) * side
    const thick = 0.2 + 0.1 * sin(x * 1.3 - t * 1.7 + k * 1.1)
    const lit = smoothstep(-0.018, 0.02, off) * exp(-max(off, 0) / thick)
    const edge = exp(-(off * off) / 0.0011)
    // Its color turns along its length and through its depth.
    const hue = 0.5 + 0.5 * sin(x * 1.15 + k * 1.9 + t * 1.3)
    const deep = clamp(off / thick, 0, 1)
    const warm = smoothstep(0.5, 1, hue)
    const cool = smoothstep(0.5, 0, hue)
    const cr = mix(mix(mix(0.62, 1.15, warm), 0.03, cool), 0.16, deep)
    const cg = mix(mix(mix(0.1, 0.42, warm), 0.34, cool), 0.05, deep)
    const cb = mix(mix(mix(0.95, 0.16, warm), 1.25, cool), 0.75, deep)
    const power = 0.86 + 0.14 * sin(t * 3 + x)
    r = r + (lit * cr + edge * (0.06 + 0.7 * cr)) * power
    g = g + (lit * cg + edge * (0.06 + 0.7 * cg)) * power
    b = b + (lit * cb + edge * (0.06 + 0.7 * cb)) * power
  }
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.5, 0, 1) * (1 - clamp(finger.gone / 1, 0, 1))
    const dx = x - finger.at.x / size.y
    const dy = y - finger.at.y / size.y
    const far = sqrt(dx * dx + dy * dy)
    const lamp = here * exp(-(far * far) / 0.012) * 0.8
    const off = far - finger.age * 0.4
    const ring = finger.down * exp(-finger.age * 1.1) * exp(-(off * off) / 0.0016) * 0.9
    r = r + lamp + ring * 0.75
    g = g + lamp * 0.8 + ring * 0.85
    b = b + lamp * 0.6 + ring
  }
  return vec4(r, g, b, 1)
})

const glass = picture(p => {
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  // The ribs are a whole number across the window, about 30 points each.
  const count = floor(size.x / 30 + 0.5)
  const at = u * count
  const rib = floor(at)
  const f = at - rib - 0.5
  // A lens: the slice behind is flipped and squeezed, more so toward the rib's edges, and no two
  // ribs were poured quite alike.
  const poured = 0.85 + 0.3 * hash(rib, 3)
  const bend = f * (2.6 + 5.2 * f * f) * poured
  const middle = (rib + 0.5) / count
  const lift = (0.012 * sin(v * 9 + rib * 1.7) + 0.02 * f) * poured
  const y = v + lift
  const red = lights.sample(vec2(middle - (bend * 1.0) / count, y))
  const green = lights.sample(vec2(middle - (bend * 1.13) / count, y))
  const blue = lights.sample(vec2(middle - (bend * 1.26) / count, y))
  let r = red.x
  let g = green.y
  let b = blue.z

  // The rib's own shape: bright in the middle, falling to a dark seam, with a line of light down
  // its left shoulder and a fainter one down its right.
  const round = sqrt(max(1 - 3.4 * f * f, 0.02))
  const seam = smoothstep(0.5, 0.44, abs(f))
  const glow = lights.sample(vec2(middle, y), 0)
  const shine = exp(-((f + 0.33) * (f + 0.33)) / 0.0012)
  const shine2 = exp(-((f - 0.37) * (f - 0.37)) / 0.0009)
  const body = (0.3 + 0.78 * round) * (0.25 + 0.75 * seam)
  r = r * body + shine * (0.02 + 0.55 * glow.x) + shine2 * (0.01 + 0.2 * glow.x)
  g = g * body + shine * (0.024 + 0.55 * glow.y) + shine2 * (0.012 + 0.2 * glow.y)
  b = b * body + shine * (0.045 + 0.55 * glow.z) + shine2 * (0.02 + 0.2 * glow.z)

  // Rolled off so bright light keeps its color, dimmed behind the chat, and a fine grain.
  r = 1 - exp(-r * 1.25)
  g = 1 - exp(-g * 1.25)
  b = 1 - exp(-b * 1.25)
  const calm = 1 - 0.55 * smoothstep(0.24, 0.42, u) * smoothstep(0.89, 0.75, u)
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.55 * (ex * ex + ey * ey))
  const grain = (hash(p.point.x * 1.7, p.point.y * 1.3) - 0.5) * 0.028
  return vec4(clamp(r * frame + grain, 0, 1), clamp(g * frame + grain, 0, 1), clamp(b * frame + grain, 0, 1), 1)
})

export default shader({ fps: 30, passes: [lights, glass] })

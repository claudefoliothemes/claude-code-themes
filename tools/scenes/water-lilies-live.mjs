// Water Lilies Live's picture for wherever its shader (tools/shaders/water-lilies-live.ts) does not
// play: one frame of it traced into flat shapes, with glints that come and go on the water and a
// soft light that rises and falls on some of the blossoms, in steps. Behind the chat a pale veil
// lies over it, as in the live picture. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { SHAPES } from './_water-lilies-shapes.mjs'

// From the shader's own measures (across from the chat's middle, and up, in window heights) to points.
const X = (x) => 928 + x * 1000
const Y = (y) => 1000 - y * 1000
const PALE = '#f2f6f3'

// The shader's own numbers for where a pad lies and whether it carries a blossom, so the lights
// here sit on the blossoms it painted.
const fract = (v) => v - Math.floor(v)
const mix = (a, b, t) => a + (b - a) * t
const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const a = fract(x * 0.1031), b = fract(y * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); return fract((a + b + 2 * d) * (a + d)) }
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), s), mix(hash(i, j + 1), hash(i + 1, j + 1), s), t) }
const blossoms = () => {
  const found = []
  for (let k = 0; k < 3; k++) {
    const cw = [0.075, 0.115, 0.17][k], ch = cw * 0.46, lo = [0.33, 0.17, -0.05][k], hi = [0.55, 0.4, 0.25][k]
    for (let row = Math.floor(lo / ch) - 1; row <= Math.floor(hi / ch) + 1; row++) {
      const stagger = fract(row * 0.5)
      for (let col = Math.floor(-0.95 / cw); col <= Math.floor(0.7 / cw) + 1; col++) {
        const x0 = (col + 0.5 - stagger) * cw, y0 = (row + 0.5) * ch
        const own = hash(col + 17 * k + 3, row + 5)
        const sides = Math.min(1, smoothstep(-0.3, -0.5, x0) + smoothstep(0.28, 0.45, x0))
        const chance = 0.16 + 0.5 * sides + 0.55 * smoothstep(0.22, 0.05, y0) + 0.5 * (noise(x0 * 2.3 + k * 5.1, y0 * 6 + 1.7) - 0.5)
        const wants = hash(col + 21, row + 33)
        if (!(own < chance && y0 > lo && y0 < hi) || wants <= (k === 2 ? 0.3 : 0.5)) continue
        const rx = cw * (0.3 + 0.1 * hash(col + 1, row + 12))
        const cx = x0 + (hash(col + 9, row + 2) - 0.5) * 0.3 * cw, cy = y0 + (hash(col + 4, row + 8) - 0.5) * 0.3 * ch
        found.push({ x: cx + 0.12 * rx, y: cy + 0.55 * rx * 0.4, big: rx * (0.5 + 0.12 * wants) })
      }
    }
  }
  return found
}

export default function scene() {
  const rnd = rng(0x1117)
  const [[ground], ...rest] = SHAPES
  // Glints: short upright dabs of light on the water at the sides and along the foot.
  let glints = ''
  for (let i = 0; i < 44; i++) {
    const where = rnd()
    const x = where < 0.4 ? 20 + rnd() * 430 : where < 0.8 ? 1240 + rnd() * 350 : 430 + rnd() * 820
    const y = where < 0.8 ? 440 + rnd() * 540 : 820 + rnd() * 170
    const secs = onTick(1.6 + rnd() * 2.8)
    glints += `<path d="M${f(x)} ${f(y)}v${f(10 + rnd() * 16)}" style="animation:wl-g ${secs}s steps(4,end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  // The blossoms beside the chat and along the foot, each under a soft light of its own.
  const lit = blossoms().filter((b) => b.x < -0.36 || b.x > 0.36 || b.y < 0.16).sort((a, b) => b.big - a.big).slice(0, 12)
  const glows = lit.map((b, i) => `<circle cx="${f(X(b.x))}" cy="${f(Y(b.y))}" r="${f(b.big * 2100)}" fill="url(#wlB)" style="animation:wl-b ${onTick(2.4 + (i % 5) * 0.7)}s steps(6,end) -${onTick(i * 0.4)}s infinite"/>`).join('')
  return svgDoc({
    defs: `<radialGradient id="wlB"><stop offset="0" stop-color="#fffdf4" stop-opacity=".55"/><stop offset=".5" stop-color="#fff6ee" stop-opacity=".2"/><stop offset="1" stop-color="#fff6ee" stop-opacity="0"/></radialGradient><linearGradient id="wlVeil"><stop offset=".15" stop-color="${PALE}" stop-opacity=".62"/><stop offset=".2" stop-color="${PALE}" stop-opacity="0"/><stop offset=".26" stop-color="${PALE}" stop-opacity="0"/><stop offset=".41" stop-color="${PALE}" stop-opacity=".76"/><stop offset=".76" stop-color="${PALE}" stop-opacity=".76"/><stop offset=".9" stop-color="${PALE}" stop-opacity="0"/></linearGradient>`,
    css: '@keyframes wl-g{0%,100%{opacity:.85}50%{opacity:0}}@keyframes wl-b{0%,100%{opacity:1}50%{opacity:.15}}',
    body: `<rect width="${W}" height="${H}" fill="#${ground}"/><g transform="scale(3.0769)" stroke-width=".7" stroke-linejoin="round">${rest.map(([c, d]) => `<path d="${d}" fill="#${c}" stroke="#${c}"/>`).join('')}</g>${glows}<g fill="none" stroke="#fbfdff" stroke-width="5" stroke-linecap="round">${glints}</g><rect width="${W}" height="${H}" fill="url(#wlVeil)"/>`,
  })
}

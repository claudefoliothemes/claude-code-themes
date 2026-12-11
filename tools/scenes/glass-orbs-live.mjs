// Balls of clear glass drifting in the dark over pools of colored light: violet, teal, coral, and
// blue. This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/glass-orbs-live.ts makes each ball a real lens that bends the light behind it.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

// The pools of light: where, how wide, and what color.
const POOLS = [[0.28, 0.38, 560, '#8c33f2'], [0.74, 0.64, 600, '#0ab8a8'], [0.55, 0.18, 480, '#f26b57'], [0.12, 0.84, 520, '#1a4de6']]
// Each ball: where (0 to 1 across and down), its size, the color it picks up, and its pace.
const BALLS = [[0.2, 0.7, 150, '#8c33f2', 34], [0.72, 0.32, 190, '#f26b57', 46], [0.5, 0.58, 100, '#0ab8a8', 28], [0.85, 0.75, 120, '#0ab8a8', 40], [0.3, 0.25, 130, '#8c33f2', 52], [0.6, 0.86, 75, '#0ab8a8', 30], [0.1, 0.4, 85, '#1a4de6', 38]]

export default function scene() {
  let defs = '', css = '', pools = '', balls = ''
  POOLS.forEach(([x, y, r, fill], i) => {
    defs += `<radialGradient id="g-pool${i}"><stop offset="0" stop-color="${fill}" stop-opacity=".55"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></radialGradient>`
    css += `@keyframes g-roam${i}{0%{transform:translate(0,0)}100%{transform:translate(${i % 2 ? -90 : 110}px,${i % 2 ? 70 : -60}px)}}`
    pools += `<circle cx="${f(x * W)}" cy="${f(y * H)}" r="${r}" fill="url(#g-pool${i})" style="animation:g-roam${i} ${50 + i * 9}s steps(${(50 + i * 9) * 10},end) infinite alternate"/>`
  })
  BALLS.forEach(([x, y, r, tint, pace], i) => {
    // Glass: dark and clear in the middle, the color behind it gathered toward the lower rim.
    defs += `<radialGradient id="g-ball${i}" cx=".5" cy=".62" r=".62"><stop offset="0" stop-color="${tint}" stop-opacity=".1"/><stop offset=".72" stop-color="${tint}" stop-opacity=".34"/><stop offset=".96" stop-color="#eaf2ff" stop-opacity=".5"/><stop offset="1" stop-color="#eaf2ff" stop-opacity=".08"/></radialGradient>`
    css += `@keyframes g-float${i}{0%{transform:translate(0,0)}100%{transform:translate(${i % 2 ? 46 : -52}px,${i % 3 ? -40 : 44}px)}}`
    const cx = f(x * W), cy = f(y * H)
    balls += `<g style="animation:g-float${i} ${pace}s steps(${pace * 10},end) infinite alternate">` +
      `<ellipse cx="${f(x * W - r * 0.25)}" cy="${f(y * H + r * 0.98)}" rx="${f(r * 0.8)}" ry="${f(r * 0.2)}" fill="${tint}" fill-opacity=".2"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#05060c" fill-opacity=".45"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#g-ball${i})"/>` +
      `<ellipse cx="${f(x * W - r * 0.36)}" cy="${f(y * H - r * 0.4)}" rx="${f(r * 0.26)}" ry="${f(r * 0.17)}" fill="#fff" fill-opacity=".7" transform="rotate(-24 ${f(x * W - r * 0.36)} ${f(y * H - r * 0.4)})"/>` +
      `<circle cx="${f(x * W + r * 0.42)}" cy="${f(y * H + r * 0.5)}" r="${f(r * 0.09)}" fill="#fff" fill-opacity=".22"/></g>`
  })
  return svgDoc({ defs, css, body: `<rect width="${W}" height="${H}" fill="#04050a"/>${pools}${balls}` })
}

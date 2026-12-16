// A brick maze at night, seen from inside and drawn in the big square pixels of a 1990s computer:
// teal brick with rose bands, a checkered floor, lanterns, and no roof, so the stars show. This
// picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/brick-maze-live.ts walks you through the same maze without end.
// Our own artwork: the view is worked out here, ray by ray, and packed as runs of one color.
// Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

const fract = (n) => n - Math.floor(n)
const hash = (x, y) => {
  const a = fract(x * 0.1031), b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const eastward = (i, j) => hash(i + 0.5, j + 0.5) < 0.5
const mix = (a, b, t) => a + (b - a) * t
const PX = 10, COLS = W / PX, ROWS = H / PX, LENS = 0.72, REACH = 13

// Walks the ray from (ex, ey) to the first wall, as the shader does.
const cast = (ex, ey, dx, dy) => {
  let cx = Math.floor(ex), cy = Math.floor(ey), tx = ((dx > 0 ? cx + 1 : cx) - ex) / dx, ty = ((dy > 0 ? cy + 1 : cy) - ey) / dy
  for (let k = 0; k < 24; k++) {
    if (tx < ty) { const line = dx > 0 ? cx + 1 : cx; if (!eastward(line, cy)) return [tx, 0]; cx += Math.sign(dx); tx += Math.sign(dx) / dx }
    else { const line = dy > 0 ? cy + 1 : cy; if (eastward(cx, line)) return [ty, 1]; cy += Math.sign(dy); ty += Math.sign(dy) / dy }
  }
  return [60, 0]
}
const idOf = (side, x, y) => hash(Math.floor(side ? x : y) + (side ? 0.5 : 40.5), Math.floor((side ? y : x) + 0.5) + 0.5)

export default function scene() {
  // Stand where the view is best: a long way ahead, and lanterns in sight.
  let best = { score: -1 }
  for (let x = 0; x < 26; x++) for (let y = 0; y < 26; y++) for (let w = 0; w < 4; w++) {
    const ang = (w * Math.PI) / 2, ca = Math.cos(ang) + 1e-4, sa = Math.sin(ang) + 1e-4
    const ahead = cast(x + 0.5, y + 0.5, ca * LENS, sa * LENS)[0] * LENS
    let lamps = 0
    for (let s = -0.7; s <= 0.7; s += 0.05) { const dx = ca * LENS + sa * s, dy = sa * LENS - ca * s, [t, side] = cast(x + 0.5, y + 0.5, dx, dy); if (idOf(side, x + 0.5 + dx * t, y + 0.5 + dy * t) > 0.72 && t * LENS > 0.8) lamps += s > 0 ? 1.6 : 1 }
    const score = Math.min(ahead, 5) * 1.2 + Math.min(lamps, 9)
    if (ahead > 2.3 && score > best.score) best = { score, x: x + 0.5, y: y + 0.5, ca, sa }
  }
  const runs = new Map(), panes = []
  for (let j = 0; j < ROWS; j++) {
    let from = 0, held = ''
    for (let i = 0; i <= COLS; i++) {
      let color = ''
      if (i < COLS) {
        const sx = ((i + 0.5) * PX - W / 2) / H, sy = (H * 0.53 - (j + 0.5) * PX) / H
        const dx = best.ca * LENS + best.sa * sx, dy = best.sa * LENS - best.ca * sx, [t, side] = cast(best.x, best.y, dx, dy), high = 0.5 + sy * t
        let c = [0.03 + 0.05 * Math.max(0.5 - sy, 0), 0.025 + 0.02 * Math.max(0.5 - sy, 0), 0.085 + 0.1 * Math.max(0.5 - sy, 0)], dist = 60, glow = 0
        if (high > 0 && high < 1) {
          const hx = best.x + dx * t, hy = best.y + dy * t, u = fract(side ? hx : hy), v = high, id = idOf(side, hx, hy), row = Math.floor(v * 8), bx = u * 4 + fract(row * 0.5)
          const brick = fract(bx) > 0.12 && fract(v * 8) > 0.2, shade = 0.8 + 0.4 * Math.round(hash(Math.floor(bx) + id * 90, row + 0.5) * 3) / 3, band = row === 3, ax = Math.abs(u - 0.5)
          c = v > 0.955 ? [0.62, 0.6, 0.62] : !brick ? [0.09, 0.12, 0.17] : (band ? [0.72, 0.27, 0.42] : [0.1, 0.44, 0.47]).map((n) => n * shade)
          if (id > 0.72) {
            const ly = v - 0.62
            glow = 1.4 / (1 + (ax * ax + ly * ly) * 24)
            if ((ax < 0.09 && Math.abs(ly) < 0.12) || (ly > 0.1 && ly < 0.17 && ax < 0.12 - (ly - 0.1) * 1.3)) { const pane = ax < 0.06 && Math.abs(ly) < 0.085; c = pane ? [1.5, 1.05, 0.42] : [0.07, 0.06, 0.08]; glow = pane ? 1.1 : 0.4; if (pane) panes.push([(i + 0.5) * PX, (j + 0.5) * PX, t * LENS]) }
          }
          c = c.map((n) => n * (side ? 1 : 0.76)); dist = t * LENS
        } else if (sy < 0) {
          const run = 0.5 / -sy, fx = best.x + dx * run, fy = best.y + dy * run
          c = (Math.floor(fx * 2) + Math.floor(fy * 2)) % 2 ? [0.5, 0.44, 0.5] : [0.13, 0.08, 0.2]; dist = run * LENS
        }
        if (dist < 59) { const fade = Math.max(0, 1 - dist / REACH) ** 2, light = 0.4 + 0.5 / (1 + dist * 0.4) + glow * 0.8; c = [mix(0.04, c[0] * (light + glow * 0.35), fade), mix(0.032, c[1] * light, fade), mix(0.1, c[2] * (light - glow * 0.2), fade)] }
        // Sixteen steps a color, as a machine of the time might have had.
        color = '#' + c.map((n) => Math.round(Math.max(0, Math.min(1, n)) * 15).toString(16)).join('')
      }
      if (color !== held) { if (held) runs.set(held, (runs.get(held) ?? '') + `M${from} ${j}h${i - from}`); from = i; held = color }
    }
  }
  const paint = [...runs].map(([color, d]) => `<path d="${d}" stroke="${color}"/>`).join('')
  // Stars over the walls, and a flicker at each lantern.
  let stars = ''
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(hash(i + 0.5, 7.5) * COLS), y = Math.floor(hash(i + 0.5, 19.5) * 46), sx = ((x + 0.5) * PX - W / 2) / H, sy = (H * 0.53 - (y + 0.5) * PX) / H
    const [t] = cast(best.x, best.y, best.ca * LENS + best.sa * sx, best.sa * LENS - best.ca * sx)
    if (0.5 + sy * t > 1.02) stars += `<rect x="${x}" y="${y}" width="1" height="1" fill="#f2ecd8" fill-opacity="${f(0.3 + 0.6 * hash(i + 0.5, 3.5))}"${i % 3 ? '' : ` style="animation:bm-star ${onTick(2.4 + (i % 7) * 0.5)}s steps(1,end) infinite"`}/>`
  }
  const lamps = []
  for (const [x, y, t] of panes) { const near = lamps.find((l) => Math.abs(l.x / l.n - x) < 90); if (near) { near.x += x; near.y += y; near.n++ } else lamps.push({ x, y, t, n: 1 }) }
  const glows = lamps.map((l, i) => `<circle cx="${f(l.x / l.n)}" cy="${f(l.y / l.n)}" r="${f(Math.min(420 / l.t, 420))}" fill="url(#bm-glow)" style="animation:bm-lamp ${onTick(1.7 + i * 0.4)}s steps(1,end) infinite"/>`).join('')
  return svgDoc({
    defs: '<radialGradient id="bm-glow"><stop offset="0" stop-color="#ffcf70" stop-opacity=".5"/><stop offset=".4" stop-color="#ffa840" stop-opacity=".14"/><stop offset="1" stop-color="#ffa840" stop-opacity="0"/></radialGradient>',
    css: '@keyframes bm-star{0%,100%{opacity:1}50%{opacity:.35}}@keyframes bm-lamp{0%,100%{opacity:1}30%{opacity:.78}55%{opacity:.94}80%{opacity:.7}}',
    body: `<rect width="${W}" height="${H}" fill="#08071a"/><g transform="scale(${PX})"><g transform="translate(0 .5)" fill="none" stroke-width="1.04">${paint}</g>${stars}</g>${glows}`,
  })
}

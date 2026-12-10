// Colored ink turning in dark water: ribbons of magenta, violet, cyan, and green folding around
// each other, each with a bright edge. This picture is the theme on its own wherever shaders do
// not play; where they do, tools/shaders/liquid-light-live.ts moves the ink as a real fluid that
// every pointer can stir.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

// Each ribbon: a closed curl drawn as a fat soft stroke under a thin bright one. The points are
// the curl's spine; color, width, and how long its slow turn takes.
const RIBBONS = [
  { at: [[140, 520], [420, 300], [760, 420], [700, 700], [380, 760]], color: '#2fd9c8', edge: '#b8fff4', wide: 150, turn: 86, pivot: [460, 540] },
  { at: [[560, 180], [900, 110], [1180, 300], [1010, 520], [700, 420]], color: '#a24dff', edge: '#e6ccff', wide: 130, turn: 104, pivot: [880, 300] },
  { at: [[820, 560], [1160, 420], [1470, 600], [1300, 860], [940, 820]], color: '#4be36a', edge: '#d6ffd0', wide: 160, turn: 94, pivot: [1160, 650] },
  { at: [[520, 620], [760, 520], [960, 660], [840, 900], [600, 860]], color: '#e63ad0', edge: '#ffc4f4', wide: 110, turn: 72, pivot: [740, 720] },
  { at: [[1180, 120], [1440, 90], [1560, 300], [1400, 430], [1220, 330]], color: '#3b7bff', edge: '#cfe0ff', wide: 100, turn: 118, pivot: [1380, 260] },
]

// A smooth closed curve through the points.
const curl = (at) => {
  const n = at.length
  let d = `M${f((at[0][0] + at[n - 1][0]) / 2)} ${f((at[0][1] + at[n - 1][1]) / 2)}`
  for (let i = 0; i < n; i++) { const a = at[i], b = at[(i + 1) % n]; d += `Q${a[0]} ${a[1]} ${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}` }
  return d + 'z'
}

export default function scene() {
  let css = '', body = ''
  RIBBONS.forEach((r, i) => {
    const d = curl(r.at)
    css += `@keyframes l-turn${i}{0%{transform:rotate(-7deg)}100%{transform:rotate(7deg)}}`
    // The soft body is the same stroke four times, each wider and fainter than the last.
    let soft = ''
    for (let k = 0; k < 4; k++) soft += `<path d="${d}" stroke="${r.color}" stroke-width="${f(r.wide * (0.35 + 0.3 * k))}" stroke-opacity="${f(0.2 - 0.04 * k)}"/>`
    body += `<g fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform-origin:${r.pivot[0]}px ${r.pivot[1]}px;animation:l-turn${i} ${r.turn}s steps(${r.turn * 5},end) -${i * 13}s infinite alternate">` +
      soft + `<path d="${d}" stroke="${r.edge}" stroke-width="3" stroke-opacity=".7"/></g>`
  })
  return svgDoc({
    defs: `<radialGradient id="l-pool" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#0b0a1c"/><stop offset="1" stop-color="#030208"/></radialGradient>`,
    css,
    body: `<rect width="${W}" height="${H}" fill="url(#l-pool)"/>${body}`,
  })
}

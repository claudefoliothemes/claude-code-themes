// A mountain valley at sundown, cut from colored paper and stacked: a sun in rings of paler
// paper, two clouds, and eight ranges one in front of another, each with a soft shadow on the one
// behind. This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/paper-mountains-live.ts draws the same stack live and shifts it with the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

// Each sheet, back to front: how high its edge lies, how tall its waves are, how many there are,
// how peaked it is, and its paper. The same numbers as the shader's.
const SHEETS = [
  [0.62, 0.1, 1.3, 1, '#fcb880'], [0.54, 0.09, 1.9, 1, '#f78f75'], [0.47, 0.075, 1.5, 0.6, '#e66b80'], [0.4, 0.07, 2.3, 0.8, '#b85c94'],
  [0.33, 0.055, 1.7, 0.2, '#87549e'], [0.26, 0.05, 2.6, 0.4, '#61549e'], [0.18, 0.04, 2.1, 0, '#47528f'], [0.1, 0.035, 3.1, 0, '#334075'],
]
const fract = (v) => v - Math.floor(v)
const edgeOf = (x, n) => {
  const [base, tall, many, peaked] = SHEETS[n]
  const at = x * many + n * 2.37
  const h1 = fract(at * 0.33) * 2 - 1, h2 = fract(at * 0.75 + 0.3) * 2 - 1
  const roll = 0.6 * 4 * h1 * (1 - Math.abs(h1)) + 0.4 * 4 * h2 * (1 - Math.abs(h2))
  const peak = 1 - 2 * Math.abs(fract(at * 0.5) - 0.5) + 0.35 * (1 - 2 * Math.abs(fract(at * 1.3 + 0.2) - 0.5))
  return base + tall * (roll + (peak * 1.5 - 0.6 - roll) * peaked)
}

export default function scene() {
  const rnd = rng(0x9a9e2)
  let css = '', body = ''
  // The sun: four discs, each smaller and paler, each with a shadow.
  const SUN_X = W * 0.62, SUN_Y = H * 0.34
  ;['#ffd78f', '#ffe2a8', '#ffedc2', '#fff7db'].forEach((fill, i) => {
    const r = (0.3 - i * 0.062) * H
    body += `<circle cx="${f(SUN_X + 8)}" cy="${f(SUN_Y + 12)}" r="${f(r)}" fill="#7a4a1e" fill-opacity=".13"/><circle cx="${SUN_X}" cy="${SUN_Y}" r="${f(r)}" fill="${fill}"/>`
  })
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-95 28a45 45 0 0 1 28-70a62 62 0 0 1 112-8a50 50 0 0 1 48 78z" fill="#7a4a1e" fill-opacity=".13" transform="translate(9 13)"/><path d="M-95 28a45 45 0 0 1 28-70a62 62 0 0 1 112-8a50 50 0 0 1 48 78z" fill="#fff3e0"/></g>`
  body += `<g style="animation:p-drift 90s steps(900,end) infinite alternate">${cloud(300, 170, 1)}${cloud(1340, 250, 1.3)}</g>`
  SHEETS.forEach(([, , , , fill], n) => {
    let d = `M-60 ${H + 10}`
    for (let x = -60; x <= W + 60; x += 8) {
      let y = edgeOf(x / H, n)
      // Pines along the sixth and seventh sheets.
      if (n === 5 || n === 6) { const tx = (x / H) * 26, k = Math.floor(tx); const seedA = fract(Math.sin(k * 12.9898 + 3.3) * 43758.5453), seedB = fract(Math.sin(k * 78.233 + 6.1) * 43758.5453); y += (1 - 2 * Math.abs(fract(tx) - 0.5)) * (0.022 + 0.03 * seedA) * (seedB > 0.35 ? 1 : 0) }
      d += `L${x} ${f(H - y * H)}`
    }
    d += `L${W + 60} ${H + 10}z`
    const near = (n + 1) / SHEETS.length
    css += `@keyframes p-sway${n}{0%{transform:translateX(${f(-6 * near)}px)}100%{transform:translateX(${f(6 * near)}px)}}`
    body += `<g style="animation:p-sway${n} ${14 + n * 3}s steps(${(14 + n * 3) * 10},end) infinite alternate"><path d="${d}" fill="#3a1f3a" fill-opacity=".2" transform="translate(0 ${f(-10 - 5 * near)})"/><path d="${d}" fill="${fill}"/></g>`
  })
  // The paper's tooth: a scatter of faint specks over everything.
  let specks = ''
  for (let i = 0; i < 260; i++) specks += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(0.8 + rnd())}"/>`
  return svgDoc({
    css: css + `@keyframes p-drift{0%{transform:translateX(0)}100%{transform:translateX(90px)}}`,
    body: `<rect width="${W}" height="${H}" fill="#fddb9e"/>${body}<g fill="#fff" fill-opacity=".1">${specks}</g>`,
  })
}

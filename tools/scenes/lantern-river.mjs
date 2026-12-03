// Paper lanterns drifting down a dark river at night, under a moon, past a torii standing in the
// shallows. This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/lantern-river.ts draws the same river live and lets the pointer ripple the water.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x70a0)
  const horizon = H * 0.5
  let stars = ''
  for (let i = 0; i < 90; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * horizon * 0.9)}" r="${f(1 + 1.4 * rnd())}"/>`
  let hills = `M0 ${horizon}`
  for (let x = 0; x <= W; x += 20) hills += `L${x} ${f(horizon - 34 - 44 * (0.5 + 0.5 * Math.sin(x * 0.0041 + 1)) - 14 * Math.sin(x * 0.013))}`
  // The moon's broken streak on the water: short bars that widen and fade toward the viewer.
  const mx = W * 0.22
  let streak = ''
  for (let i = 0; i < 22; i++) { const y = horizon + 10 + i * 21, w = 26 + i * 6 + 30 * rnd(); streak += `<rect x="${f(mx - w / 2 + 16 * (rnd() - 0.5))}" y="${f(y)}" width="${f(w)}" height="4" fill-opacity="${f(0.34 - i * 0.012)}"/>` }
  // The torii: two leaning pillars, a tie beam, a short strut, and a top beam whose ends lift.
  const T = 300, gx = W * 0.76, foot = horizon + 12
  let beam = ''
  for (let i = 0; i <= 12; i++) { const u = -0.62 + (1.24 * i) / 12; beam += `${i ? 'L' : 'M'}${f(gx + u * T)} ${f(foot - (0.86 + 0.3 * u * u) * T)}` }
  for (let i = 12; i >= 0; i--) { const u = -0.62 + (1.24 * i) / 12; beam += `L${f(gx + u * T)} ${f(foot - (0.97 + 0.3 * u * u) * T)}` }
  const pillar = (side) => `<path d="M${f(gx + side * (0.34 * T - 10))} ${foot}L${f(gx + side * (0.295 * T - 10))} ${f(foot - 0.9 * T)}L${f(gx + side * (0.295 * T + 10))} ${f(foot - 0.9 * T)}L${f(gx + side * (0.34 * T + 10))} ${foot}Z"/>`
  const gate = pillar(-1) + pillar(1) + `<rect x="${f(gx - 0.47 * T)}" y="${f(foot - 0.69 * T)}" width="${f(0.94 * T)}" height="${f(0.07 * T)}"/><rect x="${f(gx - 7)}" y="${f(foot - 0.88 * T)}" width="14" height="${f(0.19 * T)}"/><path d="${beam}Z"/>`
  // Lanterns: far ones small and high, near ones large and low. Each has a halo, a paper box with
  // a darker frame, and a reflection in broken bars. Two groups drift at two speeds, each drawn
  // twice a loop apart.
  const paper = ['#ffd58a', '#ffd58a', '#ff9a3c', '#ffb0c0', '#c8f0a8']
  const loop = W + 240
  const lantern = (x, y, s, c) => {
    let below = ''
    for (let k = 0; k < 5; k++) below += `<rect x="${f(x - s * (0.4 + k * 0.05))}" y="${f(y + s * (0.15 + k * 0.5))}" width="${f(s * (0.8 + k * 0.1))}" height="${f(s * 0.22)}" fill="${c}" fill-opacity="${f(0.5 - k * 0.09)}"/>`
    return `<circle cx="${f(x)}" cy="${f(y - s * 0.55)}" r="${f(s * 2.4)}" fill="url(#l-halo)"/>` + below +
      `<rect x="${f(x - s / 2)}" y="${f(y - s * 1.15)}" width="${f(s)}" height="${f(s * 1.15)}" fill="${c}"/>` +
      `<rect x="${f(x - s / 2)}" y="${f(y - s * 1.15)}" width="${f(s)}" height="${f(s * 0.1)}" fill="#5a3418"/><rect x="${f(x - s / 2)}" y="${f(y - s * 0.1)}" width="${f(s)}" height="${f(s * 0.1)}" fill="#5a3418"/>` +
      `<circle cx="${f(x)}" cy="${f(y - s * 0.45)}" r="${f(s * 0.26)}" fill="#fff6d8" fill-opacity=".8"/>`
  }
  let far = '', near = ''
  for (let i = 0; i < 14; i++) {
    const depth = rnd(), s = (12 + 34 * depth * depth) * 1.3
    const x = rnd() * loop - 120, y = H * (1 - (0.46 - 0.4 * depth)), c = paper[Math.floor(rnd() * paper.length)]
    const both = lantern(x, y, s, c) + lantern(x - loop, y, s, c)
    if (depth < 0.55) far += both; else near += both
  }

  return svgDoc({
    defs:
      `<linearGradient id="l-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040616"/><stop offset="1" stop-color="#211a3b"/></linearGradient>` +
      `<linearGradient id="l-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#13132b"/><stop offset="1" stop-color="#03050d"/></linearGradient>` +
      `<radialGradient id="l-moon"><stop offset="0" stop-color="#faf2d6" stop-opacity=".3"/><stop offset="1" stop-color="#faf2d6" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="l-halo"><stop offset="0" stop-color="#ffb860" stop-opacity=".34"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient>`,
    css: `@keyframes l-drift{0%{transform:translate(0,0)}100%{transform:translate(${loop}px,0)}}`,
    body:
      `<rect width="${W}" height="${horizon}" fill="url(#l-sky)"/><g fill="#e8ecff" fill-opacity=".7">${stars}</g>` +
      `<circle cx="${mx}" cy="${H * 0.16}" r="230" fill="url(#l-moon)"/><circle cx="${mx}" cy="${H * 0.16}" r="55" fill="#faf2d6"/>` +
      `<path d="${hills}L${W} ${horizon}Z" fill="#05070e"/><rect y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#l-water)"/>` +
      `<g fill="#f2ead0">${streak}</g>` +
      `<g fill="#571210" fill-opacity=".42" transform="translate(0 ${2 * foot}) scale(1 -1)">${gate}</g><g fill="#571210">${gate}</g>` +
      `<g style="animation:l-drift 240s steps(1200,end) infinite">${far}</g><g style="animation:l-drift 130s steps(650,end) infinite">${near}</g>`,
  })
}

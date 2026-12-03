// A tall Christmas tree at night, strung with coloured lights, a star at the top, and snow falling.
// This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/tree-lights.ts draws the same tree live and lets the pointer warm its lights.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x7ee5)
  const mid = W / 2, foot = H * 0.9, tall = H * 0.8
  // Five tiers, widest at the ground, each a triangle; the higher ones a little lighter.
  const tier = (n) => ({ low: foot - tall * 0.17 * n, high: foot - tall * (0.17 * n + 0.34), reach: tall * (0.34 - 0.052 * n) })
  let tree = ''
  for (let n = 0; n < 5; n++) {
    const t = tier(n)
    tree += `<path d="M${f(mid - t.reach)} ${f(t.low)}L${mid} ${f(t.high)}L${f(mid + t.reach)} ${f(t.low)}Z" fill="${['#0b2a1e', '#0d3022', '#0f3626', '#113c2a', '#13422e'][n]}"/>` +
      `<path d="M${f(mid - t.reach * 0.45)} ${f(t.low)}L${mid} ${f(t.high)}L${f(mid + t.reach * 0.45)} ${f(t.low)}Z" fill="#1a5238" fill-opacity=".45"/>`
  }
  // Bulbs in four colours, in four groups that glow and fade at their own pace.
  const colours = ['#ff4a3d', '#ffc842', '#45f09a', '#4f9dff']
  const groups = ['', '', '', '']
  for (let i = 0; i < 64; i++) {
    const t = tier(Math.floor(rnd() * 5))
    const up = 0.08 + 0.8 * rnd()
    const x = f(mid + (rnd() * 2 - 1) * t.reach * (1 - up) * 0.88)
    const y = f(t.low + (t.high - t.low) * up)
    const c = colours[i % 4]
    groups[Math.floor(rnd() * 4)] += `<circle cx="${x}" cy="${y}" r="15" fill="${c}" fill-opacity=".22"/><circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`
  }
  const bulbs = groups.map((g, i) => `<g style="animation:t-glow ${[2.4, 3.2, 4, 4.8][i]}s steps(${[24, 32, 40, 48][i]},end) infinite alternate">${g}</g>`).join('')
  // The star: four points and a glow.
  const sy = foot - tall * 1.03
  const star = `<circle cx="${mid}" cy="${f(sy)}" r="70" fill="url(#t-star)"/><path d="M${mid} ${f(sy - 34)}L${mid + 7} ${f(sy - 7)}L${mid + 34} ${f(sy)}L${mid + 7} ${f(sy + 7)}L${mid} ${f(sy + 34)}L${mid - 7} ${f(sy + 7)}L${mid - 34} ${f(sy)}L${mid - 7} ${f(sy - 7)}Z" fill="#fff0b8"/>`
  // Snow in two depths, each drawn twice a window-height apart so its fall loops.
  const flakes = (n, r, alpha) => { let s = ''; for (let i = 0; i < n; i++) { const x = f(rnd() * W), y = f(rnd() * H), rr = f(r * (0.6 + 0.8 * rnd())); s += `<circle cx="${x}" cy="${y}" r="${rr}"/><circle cx="${x}" cy="${f(y - H)}" r="${rr}"/>` } return `<g fill="#f2f7ff" fill-opacity="${alpha}">${s}</g>` }
  let ground = `M0 ${H}`
  for (let x = 0; x <= W; x += 40) ground += `L${x} ${f(H * 0.91 - 10 * Math.sin(x * 0.004))}`

  return svgDoc({
    defs:
      `<linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050917"/><stop offset="1" stop-color="#121a33"/></linearGradient>` +
      `<radialGradient id="t-star"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>`,
    css: `@keyframes t-glow{0%{opacity:.35}100%{opacity:1}}@keyframes t-fall1{0%{transform:translate(0,0)}100%{transform:translate(70px,${H}px)}}@keyframes t-fall2{0%{transform:translate(0,0)}100%{transform:translate(130px,${H}px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#t-sky)"/>` +
      `<g style="animation:t-fall1 26s steps(130,end) infinite">${flakes(70, 3, 0.5)}</g>` +
      `<path d="${ground}L${W} ${H}Z" fill="#8090b8"/><rect x="${mid - 24}" y="${f(foot - 4)}" width="48" height="44" fill="#33200f"/>` +
      tree + bulbs + star +
      `<g style="animation:t-fall2 15s steps(75,end) infinite">${flakes(40, 5, 0.9)}</g>`,
  })
}

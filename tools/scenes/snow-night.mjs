// Snow falling at night over pine hills and a cabin with one lit window, under a moon. This
// picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/snow-night.ts draws the same night live and lets the pointer blow the snow about.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x5a0e)
  // A ridge of hill as a path, and the pines standing along it.
  const crest = (base, swell, seed) => (x) => H * (1 - (base + swell * Math.sin(x * 0.0031 + seed) + swell * 0.4 * Math.sin(x * 0.0083 + seed * 2.3)))
  const hill = (at, fill) => { let d = `M0 ${H}`; for (let x = 0; x <= W; x += 20) d += `L${x} ${f(at(x))}`; return `<path d="${d}L${W} ${H}Z" fill="${fill}"/>` }
  const pines = (at, tall, dark, snow) => {
    let s = ''
    for (let x = 30; x < W; x += 40 + tall * 0.4) {
      if (rnd() < 0.35) continue
      const h = tall * (0.55 + 0.6 * rnd()), y = at(x) + 6
      for (let k = 0; k < 3; k++) { const top = y - h * (0.45 + k * 0.28), w = h * 0.3 * (1 - k * 0.24); s += `<path d="M${f(x - w)} ${f(top + h * 0.42)}L${x} ${f(top)}L${f(x + w)} ${f(top + h * 0.42)}Z" fill="${dark}"/><path d="M${f(x - w * 0.5)} ${f(top + h * 0.2)}L${x} ${f(top)}L${f(x + w * 0.5)} ${f(top + h * 0.2)}Z" fill="${snow}"/>` }
    }
    return s
  }
  const far = crest(0.3, 0.035, 1.7), near = crest(0.17, 0.045, 4.2)
  // The cabin on the near hill.
  const cx = W * 0.74, cy = H * (1 - 0.215)
  const cabin = `<rect x="${cx - 46}" y="${cy - 46}" width="92" height="46" fill="#1f1719"/><path d="M${cx - 60} ${cy - 46}L${cx} ${cy - 84}L${cx + 60} ${cy - 46}Z" fill="#cdd9f2"/>` +
    `<circle cx="${cx - 12}" cy="${cy - 22}" r="120" fill="url(#s-glow)"/><rect x="${cx - 23}" y="${cy - 33}" width="22" height="22" fill="#ffcc6a"/>`
  // Snow in three depths. Each layer is drawn twice, one window-height apart, so its fall loops.
  const flakes = (n, r, alpha) => { let s = ''; for (let i = 0; i < n; i++) { const x = f(rnd() * W), y = f(rnd() * H), rr = f(r * (0.6 + 0.8 * rnd())); s += `<circle cx="${x}" cy="${y}" r="${rr}"/><circle cx="${x}" cy="${f(y - H)}" r="${rr}"/>` } return `<g fill="#f2f7ff" fill-opacity="${alpha}">${s}</g>` }

  return svgDoc({
    defs:
      `<linearGradient id="s-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060b1f"/><stop offset="1" stop-color="#212c4d"/></linearGradient>` +
      `<radialGradient id="s-halo"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".34"/><stop offset="1" stop-color="#dfe8ff" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="s-glow"><stop offset="0" stop-color="#ffb860" stop-opacity=".5"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="s-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#727fa8"/><stop offset="1" stop-color="#3a476e"/></linearGradient>` +
      `<linearGradient id="s-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a2b0d6"/><stop offset="1" stop-color="#55648f"/></linearGradient>`,
    css: `@keyframes s-fall1{0%{transform:translate(0,0)}100%{transform:translate(60px,${H}px)}}@keyframes s-fall2{0%{transform:translate(0,0)}100%{transform:translate(110px,${H}px)}}@keyframes s-fall3{0%{transform:translate(0,0)}100%{transform:translate(170px,${H}px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#s-sky)"/><circle cx="${W * 0.16}" cy="${H * 0.18}" r="260" fill="url(#s-halo)"/><circle cx="${W * 0.16}" cy="${H * 0.18}" r="46" fill="#eef2ff"/>` +
      `<g style="animation:s-fall1 30s steps(150,end) infinite">${flakes(70, 3, 0.45)}</g>` +
      hill(far, 'url(#s-far)') + pines(far, 60, '#0f1a26', '#8492b6') +
      `<g style="animation:s-fall2 18s steps(90,end) infinite">${flakes(46, 4.5, 0.7)}</g>` +
      hill(near, 'url(#s-near)') + pines(near, 96, '#0c1820', '#b4c2e4') + cabin +
      `<g style="animation:s-fall3 11s steps(55,end) infinite">${flakes(30, 7, 0.95)}</g>`,
  })
}

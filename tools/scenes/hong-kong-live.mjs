// Hong Kong Live's picture for wherever its shader (tools/shaders/hong-kong-live.ts) does not play:
// one frame of the street, with the neon's glow, two signs that breathe, and rain that falls in
// steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { STREET } from './_hong-kong-grid.mjs'

// Each sign's place, height, and color, as in the shader.
const SIGNS = [[0.196, 108, '#33f2ff'], [0.268, 83, '#40ff80'], [0.334, 117, '#ff9e26'], [0.42, 87, '#ff4d8c'], [0.56, 107, '#ffd140'], [0.7, 98, '#ff4d99'], [0.806, 112, '#4dd9ff'], [0.862, 79, '#ff5c4d'], [0.927, 108, '#ffcc33']]

export default function scene() {
  const rnd = rng(0x4b07)
  const cell = H / 170
  const [[ground], ...runs] = STREET
  const street = runs.map(([color, d]) => `<path d="${d}" stroke="#${color}"/>`).join('')
  const glow = SIGNS.map(([x, y, color], i) => `<circle cx="${f(x * W)}" cy="${f(H - y * cell)}" r="170" fill="url(#hk${i})"${i % 3 === 0 ? ` style="animation:hk-hum ${onTick(3 + i * 0.4)}s steps(8,end) infinite"` : ''}/>`).join('')
  let rain = ''
  for (let i = 0; i < 54; i++) {
    const secs = onTick(0.8 + rnd() * 0.7)
    rain += `<path d="M${f(rnd() * 1760 - 60)} -80l-7 40" style="animation:hk-rain ${secs}s steps(${Math.round(secs * 10)},end) -${onTick(rnd() * secs)}s infinite"/>`
  }
  return svgDoc({
    defs: SIGNS.map(([, , color], i) => `<radialGradient id="hk${i}"><stop offset="0" stop-color="${color}" stop-opacity=".26"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join(''),
    css: '@keyframes hk-hum{0%,100%{opacity:1}50%{opacity:.55}}@keyframes hk-rain{to{transform:translate(-190px,1120px)}}',
    body: `<rect width="${W}" height="${H}" fill="#${ground}"/><g transform="translate(0 ${f(cell / 2)}) scale(${f(cell * 10000) / 10000})" fill="none" stroke-width="1.04">${street}</g>${glow}<g stroke="#b9d4f2" stroke-opacity=".26" stroke-width="2" fill="none">${rain}</g>`,
  })
}

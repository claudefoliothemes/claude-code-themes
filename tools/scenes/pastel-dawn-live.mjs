// Pastel Dawn Live's picture for wherever its shader (tools/shaders/pastel-dawn-live.ts) does not
// play: the same washes, sun, rings, and moon from the same measures, as soft gradients on a warm
// white. Two of the washes drift, the bands of brighter light slide across, and the sun's glow
// breathes, all in steps on the shared 0.1 s tick. Over the chat and the list of sessions a white
// veil keeps dark text easy to read.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

// As in the shader: placed from the middle of the chat across, in window heights, y up.
const X = (x) => 928 + x * 1000
const Y = (y) => 1000 - y * 1000
const PALE = '#fdfbf9'

// A wash: where it lies, how far it reaches each way (the shader's two spreads), its color, and
// how strong it is. The stops follow the shader's falloff, so the edge is as soft.
const WASHES = [
  ['pdPeach', -0.57, 0.2, 0.19, 0.15, '#ffcfab', 0.92],
  ['pdPink', -0.63, 0.8, 0.13, 0.12, '#ffbad4', 0.9],
  ['pdLilac', 0.63, 0.8, 0.16, 0.13, '#ccc1ff', 0.9],
  ['pdSky', 0.61, 0.22, 0.17, 0.13, '#b3ddff', 0.9],
  ['pdRose', 0, -0.05, 0.5, 0.035, '#ffc4cc', 0.75],
]
const REACH = 2.2
const fall = (id, color, most) =>
  `<radialGradient id="${id}">` +
  [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((o) => `<stop offset="${o}" stop-color="${color}" stop-opacity="${f(o === 1 ? 0 : most * Math.exp(-((REACH * o) ** 2)))}"/>`).join('') +
  `</radialGradient>`

export default function scene() {
  const drift = { pdPink: ['pd-a', 90, 0], pdSky: ['pd-b', 110, 30] }
  const washes = WASHES.map(([id, x, y, sx, sy]) => {
    const move = drift[id] ? ` style="animation:${drift[id][0]} ${onTick(drift[id][1])}s steps(${drift[id][1] * 10},end) -${onTick(drift[id][2])}s infinite alternate"` : ''
    return `<ellipse cx="${f(X(x))}" cy="${f(Y(y))}" rx="${f(Math.sqrt(sx) * REACH * 1000)}" ry="${f(Math.sqrt(sy) * REACH * 1000)}" fill="url(#${id})"${move}/>`
  }).join('')
  // Bands of brighter light, lying the way the shader's do and a band apart.
  const bands = [-897, 0, 897, 1794].map((at) => `<rect x="-1400" y="${at - 150}" width="4400" height="300" fill="url(#pdBand)"/>`).join('')
  const sunX = f(X(-0.535))
  const sunY = f(Y(0.2))
  const rings = [[168, 0.8], [250, 0.62], [350, 0.45]].map(([r, see]) => `<circle cx="${sunX}" cy="${sunY}" r="${r}" stroke-opacity="${see}"/>`).join('')
  const moonX = f(X(0.56))
  const moonY = f(Y(0.8))
  return svgDoc({
    defs:
      WASHES.map(([id, , , , , color, most]) => fall(id, color, most)).join('') +
      `<linearGradient id="pdBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<radialGradient id="pdGlow"><stop offset=".42" stop-color="#fff6e6" stop-opacity=".5"/><stop offset=".7" stop-color="#fff6e6" stop-opacity=".18"/><stop offset="1" stop-color="#fff6e6" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="pdCalm"><stop offset="0" stop-color="${PALE}" stop-opacity=".55"/><stop offset=".11" stop-color="${PALE}" stop-opacity=".55"/><stop offset=".25" stop-color="${PALE}" stop-opacity=".04"/><stop offset=".43" stop-color="${PALE}" stop-opacity=".76"/><stop offset=".75" stop-color="${PALE}" stop-opacity=".76"/><stop offset=".93" stop-color="${PALE}" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="pdFoot" x1="0" y1="0" x2="0" y2="1"><stop offset=".78" stop-color="#ffc4cc" stop-opacity="0"/><stop offset="1" stop-color="#ffc4cc" stop-opacity=".16"/></linearGradient>`,
    css:
      '@keyframes pd-a{to{transform:translate(46px,38px)}}@keyframes pd-b{to{transform:translate(-52px,-34px)}}' +
      '@keyframes pd-slide{to{transform:translate(0,897px)}}@keyframes pd-glow{0%,100%{opacity:1}50%{opacity:.7}}',
    body:
      `<rect width="${W}" height="${H}" fill="${PALE}"/>${washes}` +
      `<g transform="rotate(22.8 800 500)"><g style="animation:pd-slide ${onTick(140)}s steps(1400,end) infinite">${bands}</g></g>` +
      `<circle cx="${sunX}" cy="${sunY}" r="234" fill="url(#pdGlow)" style="animation:pd-glow ${onTick(12)}s steps(120,end) infinite"/>` +
      `<circle cx="${sunX}" cy="${sunY}" r="98" fill="#fff7e8" fill-opacity=".92"/>` +
      `<g fill="none" stroke="#fff" stroke-width="1.6">${rings}<circle cx="${moonX}" cy="${moonY}" r="58" stroke-opacity=".6"/></g>` +
      `<circle cx="${moonX}" cy="${moonY}" r="30" fill="#fff" fill-opacity=".85"/>` +
      `<rect width="${W}" height="${H}" fill="url(#pdCalm)"/><rect width="${W}" height="${H}" fill="url(#pdFoot)"/>`,
  })
}

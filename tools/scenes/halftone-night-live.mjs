// Halftone Night Live's picture for wherever its shader (tools/shaders/halftone-night-live.ts) does
// not play: the same ridges, sun, pines, and lake in flat vector, with the same slopes worked out
// the same way. Each plate is filled with a pattern of dots at its own angle over black paper, and
// the blue and pink plates sit a little out of register. The light on the water flickers in steps.
// Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const fract = (v) => v - Math.floor(v)
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const a = fract(x * 0.1031), b = fract(y * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); return fract((a + b + 2 * d) * (a + d)) }
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), m = (a, b, k) => a + (b - a) * k
  return m(m(hash(i, j), hash(i + 1, j), s), m(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}
const crag = (x, k) => 0.55 * (1 - Math.abs(2 * noise(x, k) - 1)) + 0.27 * (1 - Math.abs(2 * noise(x * 2.3 + 5, k + 3) - 1)) + 0.12 * noise(x * 5.1, k + 6) + 0.06 * noise(x * 11.3, k + 9)
const ridge = (u, k) => 0.6 - 0.085 * k + (0.24 - 0.035 * k) * (crag(u * 1.6 * (1.7 + 0.45 * k) + k * 13.7 + 2.1, k * 5 + 1) - 0.42) * (0.55 + 1.5 * Math.abs(u - 0.57))
const SHORE = 800
const PAPER = '#0c0b13'
// A screen of dots: `size` is how far across each dot is, of the 10 points between them.
const screen = (id, angle, ink, size) => `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><circle cx="5" cy="5" r="${size}" fill="${ink}"/></pattern>`

export default function scene() {
  const rnd = rng(0x4a1f)
  const line = (k) => Array.from({ length: 81 }, (_, i) => `${i * 20} ${f(H - ridge(i / 80, k) * H)}`).join('L')
  const land = [0, 1, 2, 3].map((k) => `<path d="M${line(k)}L1600 ${SHORE}L0 ${SHORE}Z" fill="${PAPER}"/><path d="M${line(k)}L1600 ${SHORE}L0 ${SHORE}Z" fill="url(#hb${k})" transform="translate(-2 1)"/><path d="M${line(k)}L1600 ${SHORE}L0 ${SHORE}Z" fill="url(#hp${k})" mask="url(#hm${k})"/>`).join('')
  let pines = ''
  for (let i = 0; i < 34; i++) {
    const isLeft = i < 20, x = isLeft ? rnd() * 520 : 1360 + rnd() * 250, tall = (isLeft ? 1 - x / 760 : 0.35 + (x - 1360) / 380) * (90 + rnd() * 130), foot = SHORE - 8
    let left = '', right = '', back = ''
    for (let t = 0; t < 6; t++) { const y = foot - tall + (tall * (t + 1)) / 6, r = tall * 0.036 * (t + 1.2); left = `L${f(x - r * 0.5)} ${f(y)}L${f(x - r)} ${f(y)}` + left; right += `L${f(x + r)} ${f(y)}L${f(x + r * 0.5)} ${f(y)}`; back = `L${f(x + r * 0.45)} ${f(y)}` + back }
    pines += `<path d="M${f(x)} ${f(foot - tall)}${right}${left}Z"/><path d="M${f(x)} ${f(foot - tall)}${right}${back}Z" fill="url(#hrim)"/>`
  }
  let glints = ''
  for (let i = 0; i < 26; i++) { const y = SHORE + 6 + i * 7.4, r = (28 + i * 4) * (0.4 + rnd() * 0.9), x = 1440 + (rnd() - 0.5) * (30 + i * 6); glints += `<path d="M${f(x - r)} ${f(y)}h${f(r * 2)}" style="animation:hn-glint ${onTick(1.2 + rnd() * 1.6)}s steps(3,end) -${onTick(rnd() * 2)}s infinite"/>` }
  let stars = ''
  for (let i = 0; i < 60; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * 250)}" r="${f(1 + rnd() * 1.4)}"/>`
  const fade = (id, a, b, y0, y1) => `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y0}" y2="${y1}"><stop offset="0" stop-color="#fff" stop-opacity="${a}"/><stop offset="1" stop-color="#fff" stop-opacity="${b}"/></linearGradient><mask id="${id}"><rect width="${W}" height="${H}" fill="url(#${id}g)"/></mask>`
  return svgDoc({
    defs: screen('hsky', 75, '#2563c9', 2.6) + screen('hdusk', 15, '#f0466c', 3.3) + screen('hyel', 0, '#ffcf5c', 4.3) + screen('hrim', 15, '#f5587a', 3.6) +
      [4.9, 4.2, 3.5, 2.7].map((r, k) => screen(`hb${k}`, 75, '#2f6fe0', r) + screen(`hp${k}`, 15, '#e3486f', 3.1 - k * 0.4) + fade(`hm${k}`, 0.75, 0.1, 380 + k * 80, 600 + k * 70)).join('') +
      fade('hup', 1, 0.25, 0, 420) + fade('hlow', 0, 1, 130, 420) + fade('hsun', 0.05, 1, 190, 420) +
      `<linearGradient id="hcalm"><stop offset=".24" stop-color="${PAPER}" stop-opacity="0"/><stop offset=".44" stop-color="${PAPER}" stop-opacity=".62"/><stop offset=".73" stop-color="${PAPER}" stop-opacity=".62"/><stop offset=".89" stop-color="${PAPER}" stop-opacity="0"/></linearGradient><clipPath id="hlake"><path d="M0 ${SHORE}h${W}V${H}H0z"/></clipPath><g id="hview"><g mask="url(#hup)"><rect width="${W}" height="620" fill="url(#hsky)"/></g><g mask="url(#hlow)"><rect width="${W}" height="620" fill="url(#hdusk)"/></g><circle cx="1440" cy="310" r="135" fill="#f0466c"/><g mask="url(#hsun)"><circle cx="1441" cy="312" r="134" fill="url(#hyel)"/></g><path d="M1150 293h450v9h-430z" fill="#1d4a96"/>${land}<path d="M0 772Q300 790 700 794L1200 794Q1420 786 1600 756V${SHORE}H0z" fill="${PAPER}"/><g fill="${PAPER}">${pines}</g></g>`,
    css: '@keyframes hn-glint{0%,100%{opacity:1}50%{opacity:.35}}',
    body: `<rect width="${W}" height="${H}" fill="${PAPER}"/><use href="#hview"/><g fill="#ffd873">${stars}</g><g clip-path="url(#hlake)"><rect y="${SHORE}" width="${W}" height="200" fill="${PAPER}"/><use href="#hview" transform="translate(0 1392) scale(1 -.74)" opacity=".5"/></g><path d="M0 ${SHORE}h${W}" stroke="#8a4fa0" stroke-width="3"/><g stroke="#ffb35c" stroke-width="5" stroke-linecap="round">${glints}</g><rect width="${W}" height="${H}" fill="url(#hcalm)"/>`,
  })
}

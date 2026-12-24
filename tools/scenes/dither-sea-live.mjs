// Dither Sea Live's picture for wherever its shader (tools/shaders/dither-sea-live.ts) does not
// play: one frame of the same sea. The shades were worked out by the shader; here each is filled
// with a pattern of dots in two of the four inks, so it is dithered all the same. The lamp and a few
// stars blink in steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'
import { GOLD, SHADES } from './_dither-sea-grid.mjs'

const INKS = ['#090b1d', '#1d2b78', '#6b91f5', '#f2ede0']
const MOON = '#ffbd78'
// The order dots are filled in, in a 4 by 4 square.
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const dots = (count) => ORDER.map((o, i) => (o < count ? `M${(i % 4) / 2} ${Math.floor(i / 4) / 2}h.5v.5h-.5z` : '')).join('')
const tile = (id, ground, ink, count) => `<pattern id="${id}" width="2" height="2" patternUnits="userSpaceOnUse">${ground ? `<path d="M0 0h2v2h-2z" fill="${ground}"/>` : ''}<path d="${dots(count)}" fill="${ink}"/></pattern>`

export default function scene() {
  const rnd = rng(0x5ea1)
  const cell = H / 150
  let defs = ''
  for (let s = 0; s < 12; s++) defs += tile(`ds${s}`, INKS[Math.floor(s / 4)], INKS[Math.floor(s / 4) + 1], (s % 4) * 4)
  for (let g = 1; g < 5; g++) defs += tile(`dg${g}`, '', MOON, g * 4)
  defs += `<radialGradient id="dsl"><stop offset="0" stop-color="${MOON}" stop-opacity=".5"/><stop offset="1" stop-color="${MOON}" stop-opacity="0"/></radialGradient>`
  let stars = ''
  for (let i = 0; i < 34; i++) stars += `<path d="M${Math.floor(rnd() * 480) * f(cell / 2)} ${Math.floor(rnd() * 54) * f(cell / 2)}h3.3v3.3h-3.3z"${i % 3 ? '' : ` style="animation:ds-blink ${onTick(2 + rnd() * 3)}s steps(4,end) infinite"`}/>`
  return svgDoc({
    defs,
    css: '@keyframes ds-blink{0%,100%{opacity:1}50%{opacity:.2}}',
    body: `<g transform="scale(${f(cell * 10000) / 10000})"><path d="M0 0h240v150h-240z" fill="url(#ds1)"/>${SHADES.map(([s, d]) => `<path d="${d}" fill="url(#ds${s})"/>`).join('')}${GOLD.map(([g, d]) => `<path d="${d}" fill="url(#dg${g})"/>`).join('')}</g><g fill="${INKS[3]}">${stars}</g><circle cx="${f(W * 0.2485)}" cy="${f(H * 0.345)}" r="120" fill="url(#dsl)" style="animation:ds-blink 4.8s steps(12,end) infinite"/>`,
  })
}

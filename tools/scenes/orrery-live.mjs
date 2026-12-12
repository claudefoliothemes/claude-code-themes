// The solar system as an old brass orrery lays it out, engraved in gold on deep blue: the Sun
// with its rays, eight planets each on its own ring, a belt of rubble, and a scale of ticks
// round the rim. This picture is the theme on its own wherever shaders do not play; where they
// do, tools/shaders/orrery-live.ts turns the same system live, with a comet and a Moon.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

// Each planet: how far out, how big, seconds to go round, where it starts (turns), its color.
const PLANETS = [[70, 7.5, 14.5, 0.1, '#9e9994'], [105, 11, 36.9, 0.62, '#ebd199'], [145, 11.5, 60, 0.33, '#4d8ce6'], [185, 9, 112.8, 0.85, '#d96640'], [255, 24, 711, 0.2, '#dbad7a'], [320, 19, 1767, 0.55, '#e6cc8c'], [378, 14, 5040, 0.74, '#99e0db'], [430, 13.5, 9888, 0.05, '#5980f2']]
const GOLD = '#e6b85c'

export default function scene() {
  const rnd = rng(0x0221e)
  let stars = ''
  for (let i = 0; i < 160; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(0.6 + rnd())}" fill-opacity="${f(0.2 + rnd() * 0.5)}"/>`
  let rings = '', planets = '', css = '@keyframes o-spin{from{transform:rotate(0deg)}to{transform:rotate(-360deg)}}'
  PLANETS.forEach(([r, big, secs, at, fill], i) => {
    rings += `<circle r="${r}" stroke-opacity=".45"/>`
    const extra = i === 5 ? `<ellipse cx="${r}" cy="0" rx="${f(big * 1.75)}" ry="${f(big * 0.6)}" fill="none" stroke="#dcbd80" stroke-width="3"/>` : i === 2 ? `<circle cx="${r + 24}" cy="0" r="4.2" fill="#cccccf"/>` : ''
    planets += `<g style="animation:o-spin ${secs}s steps(${Math.round(secs * 10)},end) -${f(secs * at)}s infinite">${extra}<circle cx="${r}" cy="0" r="${big}" fill="${fill}"/><path d="M${r} ${-big}a${big} ${big} 0 0 1 0 ${big * 2}a${f(big * 0.45)} ${big} 0 0 0 0 ${-big * 2}z" fill="#000" fill-opacity=".45"/></g>`
  })
  // The Sun's rays, long and short in turn, and the rubble between Mars and Jupiter.
  let rays = ''
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, long = i % 2 ? 46 : 58, w = 0.13; rays += `M${f(30 * Math.cos(a - w))} ${f(30 * Math.sin(a - w))}L${f(long * Math.cos(a))} ${f(long * Math.sin(a))}L${f(30 * Math.cos(a + w))} ${f(30 * Math.sin(a + w))}z` }
  let belt = ''
  for (let i = 0; i < 130; i++) { const a = rnd() * Math.PI * 2, r = 208 + rnd() * 20; belt += `<circle cx="${f(r * Math.cos(a))}" cy="${f(r * Math.sin(a))}" r="${f(1 + rnd() * 1.4)}"/>` }
  return svgDoc({
    defs: `<radialGradient id="o-deep" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#0c1430"/><stop offset="1" stop-color="#040714"/></radialGradient>`,
    css,
    body:
      `<rect width="${W}" height="${H}" fill="url(#o-deep)"/><g fill="#dfe6ff">${stars}</g>` +
      `<g transform="translate(${W / 2} ${H / 2}) scale(1 .86)">` +
      `<g fill="none" stroke="${GOLD}" stroke-width="1.6">${rings}<circle r="466" stroke-opacity=".8"/><circle r="490" stroke-opacity=".8"/><circle r="478" stroke-width="22" stroke-opacity=".7" stroke-dasharray="3.5 21.5"/></g>` +
      `<g fill="${GOLD}" fill-opacity=".5">${belt}</g>` +
      `<path d="${rays}" fill="${GOLD}"/><circle r="30" fill="#ffdb80"/>${planets}</g>`,
  })
}

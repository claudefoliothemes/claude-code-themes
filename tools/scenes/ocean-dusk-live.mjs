// The open sea a few minutes after sunset: the sun low on the horizon, a band of orange under
// mauve and deep blue, long clouds lit pink from below, the first stars, a far sailboat, and a
// broken path of gold on the water. This picture is the theme on its own wherever shaders do not
// play; where they do, tools/shaders/ocean-dusk-live.ts draws the same sea live, with a swell
// that mirrors the sky.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const HORIZON = 570
const SUN_X = 926
const SUN_Y = 539

export default function scene() {
  const rnd = rng(0x0cea)
  let stars = ''
  for (let i = 0; i < 80; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * 300)}" r="${f(0.7 + rnd() * 1.2)}" fill-opacity="${f(0.35 + rnd() * 0.6)}"/>`
  // Long clouds: flat ellipses, dark on top with a warm underside.
  const CLOUDS = [[260, 200, 330, 26], [1280, 300, 300, 30], [520, 430, 240, 14], [1120, 440, 280, 13], [180, 330, 200, 16], [860, 120, 260, 18]]
  let clouds = ''
  for (const [x, y, rx, ry] of CLOUDS) {
    const warm = Math.min(1, Math.max(0.15, (y - 100) / 380))
    clouds += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#1a1630" fill-opacity=".75"/>` +
      `<ellipse cx="${x + 12}" cy="${f(y + ry * 0.45)}" rx="${f(rx * 0.86)}" ry="${f(ry * 0.5)}" fill="#f08a5c" fill-opacity="${f(0.5 * warm)}"/>`
  }
  // The sun's path: short bright dashes that widen and thin toward the foot of the picture, in
  // three groups that brighten in turn.
  const path = ['', '', '']
  for (let i = 0; i < 64; i++) {
    const down = Math.pow(rnd(), 1.4)
    const y = HORIZON + 8 + down * (H - HORIZON - 30)
    const spread = 30 + down * 330
    const x = SUN_X - 20 * down + (rnd() - 0.5) * spread
    const wide = 14 + down * 90 * (0.4 + rnd())
    path[i % 3] += `<rect x="${f(x - wide / 2)}" y="${f(y)}" width="${f(wide)}" height="${f(1.5 + down * 5)}" fill-opacity="${f(0.85 - 0.5 * down)}"/>`
  }
  // Wave lines across the whole sea, closer together toward the horizon.
  let swell = ''
  for (let i = 0; i < 26; i++) {
    const down = Math.pow(i / 25, 1.8)
    const y = HORIZON + 6 + down * (H - HORIZON - 16)
    let d = `M-20 ${f(y)}`
    for (let x = 0; x <= W + 60; x += 60) d += `q30 ${f(-(2 + down * 12) * (0.5 + rnd()))} 60 0`
    swell += `<path d="${d}" stroke-width="${f(0.8 + down * 2.4)}" stroke-opacity="${f(0.1 + down * 0.16)}"/>`
  }
  const boat = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})" fill="#07060c">` +
    `<path d="M-1 0.2L1 0.2L0.75 -0.22L-0.75 -0.22z" transform="scale(1 -1)"/><rect x="-0.035" y="-2.6" width=".07" height="2.6"/>` +
    `<path d="M0.04 -0.26L0.04 -2.5L1.0 -0.26z"/><path d="M-0.04 -0.26L-0.04 -2.1L-0.7 -0.26z"/>` +
    `<path d="M-0.8 0.25L0.8 0.25L0.1 1.7L-0.1 1.7z" fill-opacity=".7"/></g>`
  return svgDoc({
    defs:
      `<linearGradient id="o-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a1c"/><stop offset=".42" stop-color="#15234a"/><stop offset=".72" stop-color="#5a3a5e"/><stop offset=".9" stop-color="#c9643c"/><stop offset="1" stop-color="#f29a45"/></linearGradient>` +
      `<linearGradient id="o-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7743f"/><stop offset=".05" stop-color="#5b3a3f"/><stop offset=".35" stop-color="#1c1a2a"/><stop offset="1" stop-color="#06090f"/></linearGradient>` +
      `<radialGradient id="o-glow"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".85"/><stop offset=".35" stop-color="#ff9d4d" stop-opacity=".3"/><stop offset="1" stop-color="#ff9d4d" stop-opacity="0"/></radialGradient>`,
    css: `@keyframes o-glint{0%{opacity:.35}100%{opacity:1}}@keyframes o-bob{0%{transform:translateY(0)}100%{transform:translateY(3px)}}@keyframes o-drift{0%{transform:translateX(0)}100%{transform:translateX(60px)}}`,
    body:
      `<rect width="${W}" height="${HORIZON}" fill="url(#o-sky)"/><g fill="#eef2ff">${stars}</g>` +
      `<circle cx="${SUN_X}" cy="${SUN_Y}" r="420" fill="url(#o-glow)"/>` +
      `<g style="animation:o-drift 60s steps(600,end) infinite alternate">${clouds}</g>` +
      `<circle cx="${SUN_X}" cy="${SUN_Y}" r="21" fill="#fff3d6"/>` +
      `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#o-sea)"/>` +
      `<g fill="none" stroke="#f3b27a">${swell}</g>` +
      `<g fill="#ffd08a"><g style="animation:o-glint 2.4s steps(24,end) infinite alternate">${path[0]}</g><g style="animation:o-glint 3.1s steps(31,end) -1s infinite alternate">${path[1]}</g><g style="animation:o-glint 2.7s steps(27,end) -2s infinite alternate">${path[2]}</g></g>` +
      `<g style="animation:o-bob 3s steps(30,end) infinite alternate">${boat(460, 594, 34)}</g>`,
  })
}

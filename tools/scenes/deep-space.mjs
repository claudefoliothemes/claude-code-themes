// A nebula in violet, rose, and teal behind three depths of stars, with a ringed planet low at the
// right. This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/deep-space.ts draws the same sky live and lets the pointer bend the stars.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x5bace)
  // The nebula: soft clouds along a band from lower left to upper right.
  let clouds = ''
  for (let i = 0; i < 11; i++) {
    const x = W * (0.02 + 0.96 * (i / 10)) + 80 * (rnd() - 0.5)
    const y = H * (1 - (0.25 + 0.55 * (x / W))) + 240 * (rnd() - 0.5)
    clouds += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(230 + 220 * rnd())}" fill="url(#d-${['violet', 'rose', 'teal'][i % 3]})"/>`
  }
  // Stars in three depths; two of the groups twinkle.
  const stars = (n, r, alpha) => { let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(r * (0.6 + 0.8 * rnd()))}"/>`; return `<g fill="#eef0ff" fill-opacity="${alpha}">${s}</g>` }
  // The planet: banded, lit from the upper left, with a ring whose far half passes behind it.
  const px = W * 0.83, py = H * 0.8, pr = 130
  const ring = (sweep) => `<g transform="translate(${px} ${py}) rotate(-20)" fill="none" stroke-linecap="butt"><path d="M-250 0A250 50 0 0 ${sweep} 250 0" stroke="#d9bfa0" stroke-width="16" stroke-opacity=".8"/><path d="M-216 0A216 43 0 0 ${sweep} 216 0" stroke="#a88f86" stroke-width="12" stroke-opacity=".7"/><path d="M-188 0A188 37 0 0 ${sweep} 188 0" stroke="#e6cfae" stroke-width="9" stroke-opacity=".7"/></g>`

  return svgDoc({
    defs:
      `<radialGradient id="d-violet"><stop offset="0" stop-color="#7a4fc8" stop-opacity=".42"/><stop offset="1" stop-color="#7a4fc8" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="d-rose"><stop offset="0" stop-color="#a8468f" stop-opacity=".34"/><stop offset="1" stop-color="#a8468f" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="d-teal"><stop offset="0" stop-color="#2c7a9a" stop-opacity=".34"/><stop offset="1" stop-color="#2c7a9a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="d-bands" x1=".4" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#eda57c"/><stop offset=".2" stop-color="#8a5470"/><stop offset=".36" stop-color="#eaa37a"/><stop offset=".52" stop-color="#93597a"/><stop offset=".7" stop-color="#e09a78"/><stop offset=".86" stop-color="#8a5470"/><stop offset="1" stop-color="#d48f70"/></linearGradient>` +
      `<radialGradient id="d-shade" cx=".3" cy=".3" r=".9"><stop offset=".35" stop-color="#05040c" stop-opacity="0"/><stop offset="1" stop-color="#05040c" stop-opacity=".9"/></radialGradient>`,
    css: `@keyframes d-twinkle{0%{opacity:.5}100%{opacity:1}}`,
    body:
      `<rect width="${W}" height="${H}" fill="#04050d"/>` + clouds +
      stars(260, 1.5, 0.6) +
      `<g style="animation:d-twinkle 3.2s steps(32,end) infinite alternate">${stars(90, 2.4, 0.85)}</g>` +
      `<g style="animation:d-twinkle 4.6s steps(46,end) infinite alternate">${stars(26, 4, 1)}</g>` +
      ring(1) + `<circle cx="${px}" cy="${py}" r="${pr}" fill="url(#d-bands)"/><circle cx="${px}" cy="${py}" r="${pr}" fill="url(#d-shade)"/>` + ring(0),
  })
}

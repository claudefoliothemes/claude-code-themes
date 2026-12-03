// A demo plasma on a picture tube: soft blooms of magenta and amber drifting over deep indigo,
// under scanlines. This picture is the theme on its own wherever shaders do not play; where they
// do, tools/shaders/crt-plasma.ts draws the real plasma live, in chunky dithered pixels.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0xc27)
  // Blooms: a magenta cloud with an amber heart, each drifting on a slow path of its own.
  let blooms = ''
  for (let i = 0; i < 7; i++) {
    const x = f(W * (0.08 + 0.84 * rnd())), y = f(H * (0.1 + 0.8 * rnd())), r = f(240 + 200 * rnd())
    const seconds = 24 + 4 * i
    blooms += `<g style="animation:c-drift${i % 3} ${seconds}s steps(${seconds * 5},end) infinite alternate"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#c-magenta)"/>` +
      (i % 2 ? '' : `<circle cx="${x}" cy="${y}" r="${f(r * 0.42)}" fill="url(#c-amber)"/>`) + `</g>`
  }
  // Scanlines: a dark gap under every row of chunky pixels.
  let lines = ''
  for (let y = 5; y < H; y += 8) lines += `M0 ${y}H${W}`

  return svgDoc({
    defs:
      `<radialGradient id="c-magenta"><stop offset="0" stop-color="#d62d57" stop-opacity=".75"/><stop offset=".5" stop-color="#6b0c76" stop-opacity=".4"/><stop offset="1" stop-color="#6b0c76" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="c-amber"><stop offset="0" stop-color="#ffad38" stop-opacity=".8"/><stop offset="1" stop-color="#f5663a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="c-tube" r=".75"><stop offset=".55" stop-color="#03010a" stop-opacity="0"/><stop offset="1" stop-color="#03010a" stop-opacity=".6"/></radialGradient>`,
    css: `@keyframes c-drift0{0%{transform:translate(0,0)}100%{transform:translate(180px,-110px)}}@keyframes c-drift1{0%{transform:translate(0,0)}100%{transform:translate(-160px,90px)}}@keyframes c-drift2{0%{transform:translate(0,0)}100%{transform:translate(110px,150px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="#0c0526"/>` + blooms +
      `<path d="${lines}" stroke="#04010c" stroke-width="3" stroke-opacity=".45" fill="none"/><rect width="${W}" height="${H}" fill="url(#c-tube)"/>`,
  })
}

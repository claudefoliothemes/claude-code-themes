// Felt Farm Live's picture for wherever its shader (tools/shaders/felt-farm-live.ts) does not play: one frame of
// it traced into flat shapes, with stars that twinkle and a lit barn window, in steps. Every change lands on the
// shared 0.1 s tick.
import { f, onTick, rng } from './_lib.mjs'
import { traced } from './_traced.mjs'
import { SHAPES } from './_felt-farm-shapes.mjs'

export default function scene() {
  const rnd = rng(0xfe17)
  let stars = ''
  for (let i = 0; i < 22; i++) { const x = f(rnd() * 1600), y = f(20 + rnd() * 330); stars += `<path d="M${x} ${y}m-7 0h14m-7 -7v14" style="animation:ff-s ${onTick(2 + rnd() * 3)}s steps(5,end) -${onTick(rnd() * 3)}s infinite"/>` }
  return traced({
    shapes: SHAPES, calm: 0.5, dark: '#07080f',
    defs: '<radialGradient id="ffG"><stop offset="0" stop-color="#ffc45c" stop-opacity=".4"/><stop offset="1" stop-color="#ffc45c" stop-opacity="0"/></radialGradient>',
    css: '@keyframes ff-s{0%,100%{opacity:1}50%{opacity:.15}}@keyframes ff-w{0%,100%{opacity:1}50%{opacity:.7}}',
    over: `<g transform="translate(383 185)"><circle cx="8" cy="14" r="88" fill="#04050c" opacity=".45"/><circle r="88" fill="#cdbb8e"/><circle r="69" fill="#c0ad80" stroke="#a39168" stroke-width="4"/>${[[-19.5, -19.5], [19.5, -19.5], [-19.5, 19.5], [19.5, 19.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#1d1516"/>`).join('')}<path d="M-20 -20L20 20M20 -20L-20 20" stroke="#c8703a" stroke-width="11" stroke-linecap="round"/><path d="M-20 -20L20 20M20 -20L-20 20" stroke="#8f4a22" stroke-width="11" stroke-dasharray="2 4"/></g><g stroke="#ffd98a" stroke-width="2.4" stroke-linecap="round">${stars}</g><circle cx="1483" cy="626" r="95" fill="url(#ffG)" style="animation:ff-w 3.2s steps(8,end) infinite"/>`,
  })
}

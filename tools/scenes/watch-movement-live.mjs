// Watch Movement Live's picture for wherever its shader (tools/shaders/watch-movement-live.ts) does not play: one frame of
// it traced into flat shapes, with a gleam that comes and goes on the balance and the wheels, in steps. Every change lands on the
// shared 0.1 s tick.
import { f, onTick } from './_lib.mjs'
import { traced } from './_traced.mjs'
import { SHAPES } from './_watch-movement-shapes.mjs'

// Where a gleam sits: across, up, and how wide, in points.
const GLEAMS = [[1458, 300, 150], [390, 765, 165], [475, 590, 140], [396, 425, 125], [450, 277, 110], [1383, 650, 110]]

export default function scene() {
  // The balance's spring, wound as one line.
  const coil = Array.from({ length: 170 }, (_, i) => { const a = i * 0.27, r = 22 + (i / 170) * 56; return `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}` }).join('L')
  return traced({
    shapes: SHAPES, calm: 0.6, dark: '#08080a',
    defs: '<radialGradient id="wmG"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".26"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>',
    css: '@keyframes wm-g{0%,100%{opacity:1}50%{opacity:.1}}@keyframes wm-s{from{transform:rotate(-24deg) scale(.96)}to{transform:rotate(24deg) scale(1.04)}}',
    over: `<g transform="translate(1458 300)"><circle r="82" fill="#101013"/><path d="M${coil}" fill="none" stroke="#3f74ff" stroke-width="2.6" style="animation:wm-s 1.4s steps(7,end) infinite alternate"/><path d="M-14 -120L14 120" stroke="#c79a45" stroke-width="10"/><path d="M-180 -128L0 0" stroke="#8c8b8e" stroke-width="30" stroke-linecap="round"/><circle r="26" fill="#a5a3a4"/><circle r="16" fill="#cf9c4a"/><circle r="11" fill="#c2203f"/><circle r="3.6" fill="#e8e6e8"/></g>` + GLEAMS.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#wmG)" style="animation:wm-g ${onTick(1.4 + i * 0.6)}s steps(${7 + i * 3},end) infinite"/>`).join(''),
  })
}

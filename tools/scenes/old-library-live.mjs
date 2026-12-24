// Old Library Live's picture for wherever its shader (tools/shaders/old-library-live.ts) does not play: one frame of
// it traced into flat shapes, with candlelight that flickers and rain that falls outside the window, in steps. Every change lands on the
// shared 0.1 s tick.
import { f, onTick, rng } from './_lib.mjs'
import { traced } from './_traced.mjs'
import { SHAPES } from './_old-library-shapes.mjs'

const CANDLES = [[308, 398], [513, 112], [1348, 402], [1560, 690], [1183, 665], [1218, 686]]

export default function scene() {
  const rnd = rng(0x11b)
  let rain = ''
  for (let i = 0; i < 26; i++) { const secs = onTick(1.6 + rnd() * 2.2); rain += `<path d="M${f(745 + rnd() * 366)} ${f(70 + rnd() * 90)}v26" style="animation:ol-rain ${secs}s steps(${Math.round(secs * 10)},end) -${onTick(rnd() * secs)}s infinite"/>` }
  return traced({
    shapes: SHAPES, calm: 0.5, dark: '#070403',
    defs: '<radialGradient id="olG"><stop offset="0" stop-color="#ffb65c" stop-opacity=".42"/><stop offset=".3" stop-color="#ff9a3c" stop-opacity=".16"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient><clipPath id="olW"><path d="M738 600V240a190 190 0 0 1 380 0V600z"/></clipPath>',
    css: '@keyframes ol-f{0%,100%{opacity:1}30%{opacity:.72}60%{opacity:.92}80%{opacity:.6}}@keyframes ol-rain{to{transform:translateY(430px)}}',
    over: `<g clip-path="url(#olW)" stroke="#9db4dc" stroke-width="2" stroke-opacity=".4">${rain}</g>${CANDLES.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="190" fill="url(#olG)" style="animation:ol-f ${onTick(0.9 + (i % 4) * 0.3)}s steps(4,end) infinite"/>`).join('')}`,
  })
}

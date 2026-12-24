// Hi-Fi Live's picture for wherever its shader (tools/shaders/hi-fi-live.ts) does not play: one frame of
// it traced into flat shapes, with level lights that dance and tubes that glow with the beat, in steps. Every change lands on the
// shared 0.1 s tick.
import { f, onTick, rng } from './_lib.mjs'
import { traced } from './_traced.mjs'
import { SHAPES } from './_hi-fi-shapes.mjs'

export default function scene() {
  const rnd = rng(0x41f1)
  // More lights over the traced ones: each cell comes on for part of its own short round.
  let lights = ''
  for (let c = 0; c < 12; c++) for (let k = 5; k < 9; k++) { const secs = onTick(0.6 + rnd() * 0.9); lights += `<path d="M${f(289.6 + c * 18.5)} ${f(853 - k * 11.2)}h13.2v6.6h-13.2z" fill="${k > 6 ? '#ffb325' : '#2fd07a'}" style="animation:hf-l ${secs}s steps(1,end) -${onTick(rnd() * secs)}s infinite"/>` }
  // The meters' scales, and needles that swing with the beat.
  const meter = (y, i) => { const at = (r, a) => `${f(r * Math.sin(a))} ${f(-r * Math.cos(a))}`; const ticks = Array.from({ length: 13 }, (_, k) => { const a = -0.86 + k * 0.1433; return `M${at(112, a)}L${at(k % 2 ? 119 : 126, a)}` }).join(''); return `<g transform="translate(1458 ${y})"><rect x="-107" y="-152" width="214" height="140" fill="#b87a1c"/><path d="M${at(112, -0.86)}A112 112 0 0 1 ${at(112, 0.86)}${ticks}" fill="none" stroke="#1c0f06" stroke-width="2.4"/><path d="M${at(117, 0.45)}A117 117 0 0 1 ${at(117, 0.86)}" fill="none" stroke="#a3140c" stroke-width="8"/><path d="M0 -12V-122" stroke="#0c0705" stroke-width="2.8" style="animation:hf-n${i} ${i ? 1.5 : 1.2}s steps(8,end) infinite alternate"/><path d="M-31 -12a31 31 0 0 1 62 0z" fill="#120b07"/></g>` }
  return traced({
    shapes: SHAPES, calm: 0.55, dark: '#070504',
    defs: '<radialGradient id="hfG"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>',
    css: '@keyframes hf-n0{from{transform:rotate(-31deg)}to{transform:rotate(12deg)}}@keyframes hf-n1{from{transform:rotate(-26deg)}to{transform:rotate(6deg)}}@keyframes hf-l{0%{opacity:0}45%{opacity:.95}80%{opacity:0}}@keyframes hf-t{0%{opacity:1}70%,100%{opacity:.35}}',
    over: `${lights}${meter(214, 0)}${meter(396, 1)}${[0, 1, 2].map((k) => `<ellipse cx="${1386 + k * 72}" cy="522" rx="62" ry="92" fill="url(#hfG)" style="animation:hf-t 1.2s steps(6,end) infinite"/>`).join('')}`,
  })
}

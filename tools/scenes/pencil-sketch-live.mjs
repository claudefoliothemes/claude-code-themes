// A page of cream paper with a small world drawn on it in pencil: a ground line, a tree, a
// house, a sun, a cloud, and a red balloon on a string that bobs. This picture is the theme on
// its own wherever shaders do not play; where they do, tools/shaders/pencil-sketch-live.ts draws
// the same page live, with lines that boil and a balloon that follows the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x9e7c)
  const ground = H * 0.84
  // A hand-ruled line: a straight run with a slight waver.
  const ruled = (y, from, to) => { let d = `M${from} ${f(y)}`; for (let x = from + 40; x <= to; x += 40) d += `L${x} ${f(y + (rnd() - 0.5) * 2.4)}`; return d }
  let grass = ''
  for (let x = 60; x < W; x += 130 + rnd() * 90) grass += `M${f(x)} ${ground}l-6 -22M${f(x)} ${ground}l1 -27M${f(x)} ${ground}l8 -20`
  let rays = ''
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; rays += `M${f(392 + 76 * Math.cos(a))} ${f(200 + 76 * Math.sin(a))}L${f(392 + 106 * Math.cos(a))} ${f(200 + 106 * Math.sin(a))}` }
  let hatch = ''
  for (let i = 0; i < 9; i++) hatch += `M${f(1392 + i * 9)} ${f(350 + i * 6)}l-30 34`
  const pencil = 'fill="none" stroke="#3a393d" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"'

  return svgDoc({
    defs: `<radialGradient id="k-sheet" r=".8"><stop offset="0" stop-color="#f3eee0"/><stop offset="1" stop-color="#e6dfcc"/></radialGradient>`,
    css: `@keyframes k-bob{0%{transform:translate(0,0)}100%{transform:translate(10px,-18px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#k-sheet)"/>` +
      `<path d="${ruled(H * 0.09, 0, W)}" ${pencil} stroke-opacity=".4"/>` +
      `<g ${pencil}><path d="${ruled(ground, 0, W)}"/><path d="${grass}"/>` +
      `<circle cx="392" cy="200" r="55"/><path d="${rays}"/>` +
      `<path d="M720 250q0 -44 50 -44q14 -36 60 -22q46 -6 50 34q34 4 30 32z"/>` +
      `<path d="M315 ${ground}l4 -140M341 ${ground}l-4 -140M328 ${ground - 150}m-70 -40a52 52 0 0 1 20 -80a54 54 0 0 1 100 0a52 52 0 0 1 22 80a50 50 0 0 1 -72 44a50 50 0 0 1 -70 -44z"/>` +
      `<path d="M870 ${ground}v-180h180v180M848 ${ground - 176}l112 -116l112 116zM908 ${ground}v-92h42v92M984 ${ground - 130}h46v46h-46zM1010 ${ground - 246}v-52h30v82"/></g>` +
      `<g style="animation:k-bob 4s steps(40,end) infinite alternate"><path d="M1440 ${ground}q-20 -230 -40 -370" ${pencil}/>` +
      `<ellipse cx="1400" cy="372" rx="74" ry="90" fill="#e58a8a" fill-opacity=".55" stroke="#3a393d" stroke-width="2.6"/><path d="${hatch}" stroke="#b34a4a" stroke-width="2" stroke-opacity=".5" fill="none"/></g>` +
      `<path d="M1418 ${ground}a24 24 0 0 1 48 0" ${pencil}/>`,
  })
}

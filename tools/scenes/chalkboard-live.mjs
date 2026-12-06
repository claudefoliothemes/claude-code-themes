// A classroom blackboard in a wooden frame with a lesson chalked on it: a sun and dashed orbits,
// a rocket, a graph with a wave, a triangle, a circle and a cube, and stars that twinkle. This
// picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/chalkboard-live.ts draws the same board live, with planets that go round and a
// chalk circle that follows the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0xc4a1)
  const chalk = (colour) => `fill="none" stroke="${colour}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".9"`
  let wave = `M700 690`
  for (let x = 0; x <= 280; x += 10) wave += `L${700 + x} ${f(690 - 70 * Math.sin(x * 0.042))}`
  let stars = ''
  for (let i = 0; i < 9; i++) { const x = f(80 + rnd() * (W - 160)), y = f(90 + rnd() * 700); stars += `M${x - 10} ${y}h20M${x} ${y - 10}v20` }
  let rays = ''
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; rays += `M${f(392 + 40 * Math.cos(a))} ${f(420 + 40 * Math.sin(a))}L${f(392 + 54 * Math.cos(a))} ${f(420 + 54 * Math.sin(a))}` }

  return svgDoc({
    defs: `<radialGradient id="b-slate" r=".8"><stop offset="0" stop-color="#16271f"/><stop offset="1" stop-color="#0d1a15"/></radialGradient>`,
    css: `@keyframes b-twinkle{0%{opacity:.4}100%{opacity:1}}@keyframes b-climb{0%{transform:translate(0,0)}100%{transform:translate(0,-16px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#b-slate)"/>` +
      `<ellipse cx="900" cy="300" rx="700" ry="90" fill="#fff" fill-opacity=".03"/><ellipse cx="500" cy="700" rx="600" ry="70" fill="#fff" fill-opacity=".025"/>` +
      `<g ${chalk('#f8dc72')}><circle cx="392" cy="420" r="28"/><path d="${rays}"/><circle cx="1090" cy="210" r="50"/></g>` +
      `<g ${chalk('#eeeeea')} stroke-dasharray="14 9"><ellipse cx="392" cy="420" rx="70" ry="39"/><ellipse cx="392" cy="420" rx="105" ry="59"/><ellipse cx="392" cy="420" rx="140" ry="78"/></g>` +
      `<g ${chalk('#eeeeea')}><path d="M690 800v-250M690 690h310M690 550l-10 18M690 550l10 18M1000 690l-18 -10M1000 690l-18 10"/>` +
      `<path d="M1180 290h68v68h-68zM1202 268h68v68h-68zM1180 290l22 -22M1248 290l22 -22M1180 358l22 -22M1248 358l22 -22"/></g>` +
      `<path d="${wave}" ${chalk('#f89ab2')}/><path d="M1056 360h90l-55 -100z" ${chalk('#8cccf8')}/>` +
      `<g style="animation:b-twinkle 2.4s steps(24,end) infinite alternate"><path d="${stars}" ${chalk('#f8dc72')}/></g>` +
      `<g style="animation:b-climb 3s steps(30,end) infinite alternate"><path d="M1448 340q-34 90 -30 150h60q4 -60 -30 -150z" ${chalk('#eeeeea')}/><circle cx="1448" cy="420" r="13" ${chalk('#8cccf8')}/>` +
      `<path d="M1420 470l-28 50l30 -20M1476 470l28 50l-30 -20" ${chalk('#f89ab2')}/><path d="M1432 492l16 50l16 -50" ${chalk('#f8dc72')}/></g>` +
      `<path d="M1448 560v280" ${chalk('#eeeeea')} stroke-dasharray="12 16"/>` +
      `<rect width="${W}" height="22" fill="#5a3a20"/><rect width="22" height="${H}" fill="#5a3a20"/><rect x="${W - 22}" width="22" height="${H}" fill="#5a3a20"/><rect y="${H - 64}" width="${W}" height="64" fill="#5a3a20"/>` +
      `<rect y="${H - 64}" width="${W}" height="7" fill="#7f5430"/><rect x="290" y="${H - 44}" width="64" height="11" rx="5" fill="#f2f2ec"/><rect x="396" y="${H - 44}" width="44" height="11" rx="5" fill="#f8dc72"/>` +
      `<rect x="1350" y="${H - 44}" width="52" height="11" rx="5" fill="#f89ab2"/><rect x="1462" y="${H - 54}" width="84" height="11" fill="#8c5e33"/><rect x="1462" y="${H - 43}" width="84" height="17" fill="#4d4d54"/>`,
  })
}

// A black chalkboard in a wooden frame with Christmas chalked on it: a string of coloured bulbs
// along the top, a brick fireplace with a fire, stockings, a garland, and candles, a Christmas
// tree with ornaments, a star, and presents, and snowflakes. This picture is the theme on its own
// wherever shaders do not play; where they do, tools/shaders/christmas-chalkboard-live.ts draws
// the same board live, with lines that boil and bulbs that brighten near the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0xc0a1)
  // One helper writes every attribute once: a tag that repeats an attribute is not valid SVG, and
  // the app then refuses the whole picture.
  const chalk = (colour, width = 3.4, fill = 'none', opacity = 0.9) => `fill="${fill}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${opacity}"`
  const WHITE = '#eeeeea', RED = '#f55751', GREEN = '#80db85', GOLD = '#fad96b'
  let wire = `M22 80`
  const bulbs = [[], [], []]
  for (let x = 22; x < W - 22; x += 200) wire += `q100 80 200 0`
  for (let i = 0, x = 50; x < W - 30; x += 50, i++) { const t = ((x - 22) % 200) / 200; bulbs[i % 3].push(`<ellipse cx="${x}" cy="${f(80 + 160 * t * (1 - t) + 20)}" rx="8" ry="12"/>`) }
  let bricks = ''
  for (let r = 0; r < 10; r++) { const y = 590 + r * 30; bricks += `M262 ${y}h260`; for (let x = 262 + (r % 2 ? 30 : 0); x < 522; x += 60) bricks += `M${x} ${y}v30` }
  let garland = `M242 558`
  for (let i = 0; i < 6; i++) garland += `q25 -26 50 0`
  let berries = ''
  for (let i = 0; i <= 6; i++) berries += `<circle cx="${242 + i * 50}" cy="558" r="5"/>`
  const tier = (foot, tip, reach) => { let d = `M1448 ${tip}L${1448 - reach} ${foot}`; const n = Math.round(reach / 25); for (let i = 0; i < n * 2; i++) d += `q${f(reach / n / 2)} 14 ${f(reach / n)} 0`; return d + `z` }
  let flakes = ''
  for (let i = 0; i < 16; i++) { const x = f(600 + rnd() * 720), y = f(170 + rnd() * 640), s = 8 + rnd() * 10; flakes += `M${x - s} ${y}h${s * 2}M${x} ${y - s}v${s * 2}M${f(x - s * 0.6)} ${f(y - s * 0.6)}l${f(s * 1.2)} ${f(s * 1.2)}M${f(x + s * 0.6)} ${f(y - s * 0.6)}l${f(-s * 1.2)} ${f(s * 1.2)}` }
  const balls = [[1383, 760, RED], [1523, 764, RED], [1490, 650, RED], [1432, 545, RED], [1460, 736, GOLD], [1402, 658, GOLD], [1476, 464, GOLD], [1440, 380, GOLD]]

  return svgDoc({
    defs: `<radialGradient id="x-slate" r=".8"><stop offset="0" stop-color="#1c1d20"/><stop offset="1" stop-color="#0e0f11"/></radialGradient>`,
    css: `@keyframes x-a{0%{opacity:.35}100%{opacity:1}}@keyframes x-fire{0%{transform:scaleY(1)}100%{transform:scaleY(1.12)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#x-slate)"/><ellipse cx="900" cy="330" rx="700" ry="90" fill="#fff" fill-opacity=".03"/>` +
      `<path d="${wire}" ${chalk(WHITE, 2.6)}/>` +
      `<g ${chalk(RED, 3.4, RED)} fill-opacity=".5" style="animation:x-a 1.4s steps(14,end) infinite alternate">${bulbs[0].join('')}</g>` +
      `<g ${chalk(GREEN, 3.4, GREEN)} fill-opacity=".5" style="animation:x-a 1.9s steps(19,end) infinite alternate">${bulbs[1].join('')}</g>` +
      `<g ${chalk(GOLD, 3.4, GOLD)} fill-opacity=".5" style="animation:x-a 2.3s steps(23,end) infinite alternate">${bulbs[2].join('')}</g>` +
      `<path d="${bricks}" ${chalk(RED, 2.4, 'none', 0.7)}/>` +
      `<g ${chalk(WHITE)}><path d="M262 890V590H522V890M242 590h300v-26h-300zM317 890V760a75 55 0 0 1 150 0V890" fill="#131416"/><path d="M336 868h112M342 880h104"/>` +
      `<path d="M280 564v-48h12v48M492 564v-48h12v48"/><path d="M22 892H${W - 22}"/></g>` +
      `<g style="transform-origin:392px 878px;animation:x-fire .5s steps(5,end) infinite alternate"><path d="M340 870q10 -60 30 -70q4 30 22 -40q14 60 26 34q22 30 26 76z" ${chalk(GOLD, 3.4, GOLD)} fill-opacity=".25"/><path d="M366 870q12 -44 26 -52q12 30 24 52z" ${chalk(RED, 3.4, RED)} fill-opacity=".3"/></g>` +
      `<g ${chalk(WHITE, 3.4, RED)} fill-opacity=".45"><path d="M311 590h32v62q0 22 -30 22q-26 0 -26 -18q0 -16 24 -18zM441 590h32v48q24 2 24 18q0 18 -26 18q-30 0 -30 -22z"/></g>` +
      `<path d="${garland}" ${chalk(GREEN, 4.5)}/><g fill="${RED}">${berries}</g><path d="M286 506q-7 -12 0 -22q7 10 0 22zM498 506q-7 -12 0 -22q7 10 0 22z" fill="${GOLD}"/>` +
      `<g ${chalk(GREEN, 3.4, GREEN)} fill-opacity=".1"><path d="${tier(800, 610, 130)}"/><path d="${tier(690, 500, 105)}"/><path d="${tier(580, 400, 80)}"/><path d="${tier(480, 315, 56)}"/></g>` +
      `<path d="M1435 800v50M1461 800v50M1418 850h60l-8 40h-44z" ${chalk(WHITE)}/><path d="M1378 716l150 42M1396 628l112 -30M1412 520l82 22" ${chalk(WHITE, 2.6)} stroke-dasharray="6 9"/>` +
      balls.map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11.5" fill="${c}" fill-opacity=".8" stroke="${c}" stroke-width="3"/>`).join('') +
      `<g style="transform-origin:1448px 285px;animation:x-a 1.2s steps(12,end) infinite alternate"><path d="M1418 285h60M1448 255v60M1429 266l38 38M1467 266l-38 38" ${chalk(GOLD, 4)}/></g>` +
      `<path d="M1318 890v-68h68v68M1352 822v68" ${chalk(RED)}/><circle cx="1341" cy="812" r="9.5" ${chalk(GOLD)}/><circle cx="1363" cy="812" r="9.5" ${chalk(GOLD)}/>` +
      `<path d="M1493 890v-48h74v48" ${chalk(GREEN)}/><path d="M1530 842v48M1493 866h74" ${chalk(RED)}/><circle cx="1519" cy="832" r="9.5" ${chalk(RED)}/><circle cx="1541" cy="832" r="9.5" ${chalk(RED)}/>` +
      `<g style="animation:x-a 2.6s steps(26,end) infinite alternate"><path d="${flakes}" ${chalk(WHITE, 2.4)}/></g>` +
      `<rect width="${W}" height="22" fill="#5a3a20"/><rect width="22" height="${H}" fill="#5a3a20"/><rect x="${W - 22}" width="22" height="${H}" fill="#5a3a20"/><rect y="${H - 64}" width="${W}" height="64" fill="#5a3a20"/>` +
      `<rect y="${H - 64}" width="${W}" height="7" fill="#7f5430"/><rect x="290" y="${H - 44}" width="64" height="11" rx="5" fill="#f2f2ec"/><rect x="396" y="${H - 44}" width="44" height="11" rx="5" fill="${RED}"/>` +
      `<rect x="1350" y="${H - 44}" width="52" height="11" rx="5" fill="${GREEN}"/><rect x="1462" y="${H - 54}" width="84" height="11" fill="#8c5e33"/><rect x="1462" y="${H - 43}" width="84" height="17" fill="#4d4d54"/>`,
  })
}

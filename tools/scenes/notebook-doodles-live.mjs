// A sheet of ruled notebook paper with doodles on it in blue ballpoint and a red pen: a stick
// figure, a star, a heart, a cube, a ringed planet with a paper plane, a finished game of noughts
// and crosses, a smiling face, and a boat on a wavy line. This picture is the theme on its own
// wherever shaders do not play; where they do, tools/shaders/notebook-doodles-live.ts draws the
// same page live, with lines that boil and a paper plane that circles the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x70b2)
  const pen = (colour) => `fill="none" stroke="${colour}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`
  const BLUE = '#1c3299'
  const RED = '#d02233'
  let rules = ''
  for (let k = 1; k <= 20; k++) rules += `M0 ${H - 45 * k}H${W}`
  let star = ''
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 2 * ((2 * Math.PI) / 5); star += `${i ? 'L' : 'M'}${f(339 + 52 * Math.cos(a))} ${f(490 + 52 * Math.sin(a))}` }
  let wave = `M0 938`
  for (let x = 0; x <= W; x += 20) wave += `L${x} ${f(938 - 7 * Math.sin(x * 0.055))}`
  let hatch = ''
  for (let i = 0; i < 8; i++) hatch += `M${434 + i * 9} ${f(300 + (i < 4 ? -i * 2 : (i - 4) * 4))}l-14 ${f(30 - Math.abs(i - 3.5) * 3)}`
  let sparks = ''
  for (let i = 0; i < 8; i++) { const x = f(120 + rnd() * (W - 240)), y = f(80 + rnd() * 640); sparks += `M${x - 9} ${y}h18M${x} ${y - 9}v18` }
  const cross = (x, y) => `M${x - 12} ${y - 12}l24 24M${x + 12} ${y - 12}l-24 24`

  return svgDoc({
    defs: `<radialGradient id="n-sheet" r=".8"><stop offset="0" stop-color="#f8f8f3"/><stop offset="1" stop-color="#eeede6"/></radialGradient>`,
    css: `@keyframes n-beat{0%{transform:scale(1)}100%{transform:scale(1.12)}}@keyframes n-fly{0%{transform:translate(0,0)}100%{transform:translate(-26px,34px)}}@keyframes n-bob{0%{transform:translate(0,0)}100%{transform:translate(40px,-6px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#n-sheet)"/>` +
      `<path d="${rules}" stroke="#8fb8e6" stroke-width="1.5" stroke-opacity=".75" fill="none"/><path d="M296 0V${H}" stroke="#e65c6b" stroke-width="2" stroke-opacity=".9"/>` +
      `<g ${pen(BLUE)}><circle cx="400" cy="643" r="23"/><path d="M400 666v74M400 740l-28 80M400 740l28 80M400 685l-32 34M400 685l33 3l22 -38M392 637v2M408 637v2M389 650q11 12 22 0"/>` +
      `<path d="${star}"/>` +
      `<path d="M321 156h68v68h-68zM345 132h68v68h-68zM321 156l24 -24M389 156l24 -24M321 224l24 -24M389 224l24 -24"/>` +
      `<circle cx="1456" cy="400" r="42"/><path d="M1414 388a74 22 -17 1 0 84 -26" /><path d="M1470 372l-22 50M1484 384l-18 42M1494 400l-12 28" stroke-opacity=".6"/>` +
      `<path d="M1420 660v120M1460 660v120M1380 700h120M1380 740h120"/><path d="${cross(1440, 720)}${cross(1400, 760)}${cross(1480, 760)}${cross(1400, 680)}M1496 776l-112 -112"/>` +
      `<circle cx="1512" cy="130" r="42"/><path d="M1497 116v4M1527 116v4M1490 142q22 22 44 0"/>` +
      `<path d="${wave}"/><path d="${sparks}" stroke-opacity=".8"/></g>` +
      `<g ${pen(RED)}><circle cx="1400" cy="720" r="12.5"/><circle cx="1480" cy="680" r="12.5"/><circle cx="1440" cy="760" r="12.5"/></g>` +
      `<g style="transform-origin:464px 330px;animation:n-beat .6s steps(6,end) infinite alternate"><path d="M464 376l-38 -47a21 21 0 1 1 38 -16a21 21 0 1 1 38 16z" ${pen(RED)}/><path d="${hatch}" stroke="${RED}" stroke-width="2" stroke-opacity=".55" fill="none"/></g>` +
      `<g style="animation:n-fly 5s steps(50,end) infinite alternate"><path d="M1560 232l-84 4l22 20zM1560 232l-62 24l-2 22l14 -14" ${pen(BLUE)}/><path d="M1466 262l-8 8M1446 284l-8 10M1430 310l-5 11" ${pen(BLUE)} stroke-opacity=".5"/></g>` +
      `<g style="animation:n-bob 6s steps(60,end) infinite alternate"><path d="M700 918h86l-16 22h-54zM743 918v-65l37 56h-37" ${pen(BLUE)}/></g>`,
  })
}

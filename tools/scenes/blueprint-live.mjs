// A sheet of blueprint paper with a machine drafted on it in white: two gears in mesh, a
// connecting rod and a piston in a cylinder drawn in section, a wind turbine on a lattice tower,
// an airship, a construction circle, and a title block. This picture is the theme on its own
// wherever shaders do not play; where they do, tools/shaders/blueprint-live.ts draws the same
// sheet live, with lines that boil and a crosshair that follows the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, svgDoc } from './_lib.mjs'

export default function scene() {
  const PAPER = '#0b2560'
  const ink = `fill="none" stroke="#e6f1ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".92"`
  const thin = `fill="none" stroke="#e6f1ff" stroke-width="1.8" stroke-linecap="round" stroke-opacity=".5"`
  const amber = `fill="none" stroke="#ffc75c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`
  // A gear about its own centre: teeth first, then the rim over their roots.
  const gear = (reach, teeth) => {
    let out = ''
    for (let i = 0; i < teeth; i++) out += `<rect x="-9.5" y="${-reach - 19}" width="19" height="24" transform="rotate(${f((i * 360) / teeth)})" fill="${PAPER}"/>`
    return out + `<circle r="${reach}" fill="${PAPER}"/>`
  }
  let rungs = ''
  for (let i = 0; i < 5; i++) { const y = 830 - i * 95, half = 25 - i * 3.2, next = 25 - (i + 1) * 3.2; rungs += `M${f(1448 - half)} ${y}H${f(1448 + half)}M${f(1448 - half)} ${y}L${f(1448 + next)} ${y - 95}M${f(1448 + half)} ${y}L${f(1448 - next)} ${y - 95}` }
  let ground = ''
  for (let x = 1366; x < 1534; x += 19) ground += `M${x} 852l14 -20`
  let wall = ''
  for (let y = 540; y < 790; y += 18) wall += `M343 ${y + 14}l15 -14M432 ${y + 14}l15 -14`
  let lettering = ''
  for (const [x, y, n] of [[1276, 897, 9], [1276, 946, 6], [1464, 946, 4]]) { lettering += `M${x} ${y}`; for (let i = 1; i <= n * 3; i++) lettering += `l7 ${i % 2 ? -7 : 7}` }
  const blade = `<path d="M13 -9L50 -13.5L144 -2.5V2.5L50 13.5L13 9"/>`

  return svgDoc({
    defs:
      `<radialGradient id="u-sheet" r=".8"><stop offset="0" stop-color="#0f2f73"/><stop offset="1" stop-color="#081c4a"/></radialGradient>` +
      `<pattern id="u-fine" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#80b8ff" stroke-width="1" stroke-opacity=".12"/></pattern>` +
      `<pattern id="u-heavy" width="125" height="125" patternUnits="userSpaceOnUse"><path d="M125 0H0V125" fill="none" stroke="#80b8ff" stroke-width="1.4" stroke-opacity=".22"/></pattern>`,
    css: `@keyframes u-turn{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}@keyframes u-back{0%{transform:rotate(0deg)}100%{transform:rotate(-360deg)}}@keyframes u-drift{0%{transform:translate(0,0)}100%{transform:translate(260px,-8px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#u-sheet)"/><rect width="${W}" height="${H}" fill="url(#u-fine)"/><rect width="${W}" height="${H}" fill="url(#u-heavy)"/>` +
      `<rect x="28" y="28" width="${W - 56}" height="${H - 56}" ${ink}/><rect x="17" y="17" width="${W - 34}" height="${H - 34}" ${thin}/>` +
      `<path d="M395 120V510" ${thin} stroke-dasharray="30 12 6 12"/>` +
      `<g transform="translate(395 380)" ${ink}><g style="animation:u-turn 18s steps(180,end) infinite">${gear(100, 16)}<circle r="72"/><circle r="17"/><path d="M-7.5 -72V-17M7.5 -72V-17M-7.5 72V17M7.5 72V17M-72 -7.5H-17M-72 7.5H-17M72 -7.5H17M72 7.5H17"/><circle cy="-50" r="9" stroke="#ffc75c"/></g></g>` +
      `<g transform="translate(395 230)" ${ink}><g transform="rotate(22.5)"><g style="animation:u-back 9s steps(90,end) infinite">${gear(50, 8)}<circle r="13"/><path d="M-34 0H34M0 -34V34" stroke-width="1.8"/></g></g></g>` +
      `<g ${ink}><path d="M343 525V796H447V525M358 525V780H432V525M343 525h15M432 525h15"/><rect x="364" y="588" width="62" height="64"/><circle cx="395" cy="606" r="7.5"/></g>` +
      `<path d="${wall}M364 632h62M364 641h62" ${thin}/><path d="M395 330L395 606" ${amber}/>` +
      `<path d="M343 808v44M447 808v44" ${thin}/><path d="M343 838H447M343 838l12 -7M343 838l12 7M447 838l-12 -7M447 838l-12 7" ${amber}/>` +
      `<g ${ink}><path d="M1423 830L1439 355M1473 830L1457 355M1358 830H1538"/></g><path d="${rungs}${ground}" ${thin}/>` +
      `<circle cx="1448" cy="340" r="149" ${thin} stroke-dasharray="15 9"/>` +
      `<g transform="translate(1448 340)" ${ink}><g style="animation:u-turn 7s steps(70,end) infinite">${blade}<g transform="rotate(120)">${blade}</g><g transform="rotate(240)">${blade}</g></g><circle r="15" fill="${PAPER}"/><circle r="5"/></g>` +
      `<path d="M1478 830H1574M1508 340H1574" ${thin}/><path d="M1561 830V340M1561 830l-7 -13M1561 830l7 -13M1561 340l-7 13M1561 340l7 13" ${amber}/>` +
      `<g style="animation:u-drift 20s steps(200,end) infinite alternate"><g ${ink}><ellipse cx="640" cy="135" rx="130" ry="40"/><path d="M536 110l-48 -24l9 44M536 160l-48 24l9 -44M598 195h64v-19h-64zM610 176l-6 -16M650 176l6 -13M581 169v34"/></g>` +
      `<ellipse cx="640" cy="135" rx="85" ry="40" ${thin}/><ellipse cx="640" cy="135" rx="36" ry="40" ${thin}/><path d="M470 135H810" ${thin} stroke-dasharray="20 12"/></g>` +
      `<circle cx="928" cy="550" r="200" ${thin} stroke-dasharray="16 10"/><path d="M688 550H1168M928 310V790" ${thin} stroke-dasharray="27 17"/><path d="M928 550L1101 450" ${amber}/><circle cx="928" cy="550" r="8" ${amber}/>` +
      `<path d="M1252 972V876H1572M1252 918H1572M1442 918V972" ${ink}/><path d="${lettering}" ${thin}/>`,
  })
}

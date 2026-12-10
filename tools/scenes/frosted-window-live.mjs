// A village on a snowy night seen through a cold window: houses with lit windows under snow, a
// Christmas tree, street lamps and a string of colored bulbs, snow coming down, and frost grown
// in feathers from the edges of the glass. This picture is the theme on its own wherever shaders
// do not play; where they do, tools/shaders/frosted-window-live.ts grows the frost live, blurs
// the village behind it, and melts it under the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const GROUND = 740
// Each house: center, half width, wall height, roof height.
const HOUSES = [[144, 105, 150, 100], [456, 90, 190, 85], [752, 110, 140, 110], [1216, 95, 180, 90], [1512, 100, 150, 105]]
const LAMPS = [304, 616, 1376]
const BULBS = ['#ff3b30', '#ffc233', '#3ddc6a', '#4a8cff']

export default function scene() {
  const rnd = rng(0xf205)
  let stars = ''
  for (let i = 0; i < 50; i++) stars += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * 380)}" r="${f(0.7 + rnd())}" fill-opacity="${f(0.3 + rnd() * 0.5)}"/>`
  let hills = `M0 ${GROUND}V500`
  for (let x = 0; x <= W; x += 40) hills += `L${x} ${f(500 - 50 * Math.abs(Math.sin(x * 0.004 + 1)) - 16 * Math.sin(x * 0.021))}`
  hills += `V${GROUND}z`
  let houses = ''
  for (const [cx, hw, wall, roof] of HOUSES) {
    const top = GROUND - wall
    houses += `<rect x="${cx - hw}" y="${top}" width="${hw * 2}" height="${wall}" fill="#120e16"/>` +
      `<path d="M${cx - hw - 20} ${top}L${cx} ${top - roof}L${cx + hw + 20} ${top}z" fill="#161220"/>` +
      `<path d="M${cx - hw - 20} ${top}L${cx} ${top - roof}L${cx + hw + 20} ${top}" fill="none" stroke="#7f8fc0" stroke-width="16" stroke-linejoin="round"/>` +
      `<rect x="${f(cx - hw * 0.48 - 20)}" y="${f(GROUND - wall * 0.56 - 28)}" width="40" height="56" fill="#ffd27a"/><rect x="${f(cx + hw * 0.48 - 20)}" y="${f(GROUND - wall * 0.56 - 28)}" width="40" height="56" fill="#ffd27a"/>` +
      `<path d="M${f(cx - hw * 0.48)} ${f(GROUND - wall * 0.56 - 28)}v56M${f(cx + hw * 0.48)} ${f(GROUND - wall * 0.56 - 28)}v56M${f(cx - hw * 0.48 - 20)} ${f(GROUND - wall * 0.56)}h40M${f(cx + hw * 0.48 - 20)} ${f(GROUND - wall * 0.56)}h40" stroke="#2a1c14" stroke-width="4"/>` +
      `<rect x="${cx - 14}" y="${GROUND - 62}" width="28" height="62" fill="#2b1410"/>`
  }
  // The tree: four tiers, with bulbs in three groups that brighten in turn.
  const TX = 984
  let tree = ''
  for (let k = 0; k < 4; k++) { const base = GROUND + 10 - k * 92, half = 128 - k * 28; tree += `<path d="M${TX - half} ${base}L${TX} ${base - 150}L${TX + half} ${base}z" fill="#0b2a1c"/>` }
  const bulbs = ['', '', '']
  for (let i = 0; i < 54; i++) {
    const up = rnd(), half = 118 * (1 - up) + 6
    bulbs[i % 3] += `<circle cx="${f(TX + (rnd() * 2 - 1) * half)}" cy="${f(GROUND - 6 - up * 370)}" r="5" fill="${BULBS[i % 4]}"/>`
  }
  let lamps = '', string = ''
  for (const x of LAMPS) lamps += `<rect x="${x - 3}" y="490" width="6" height="${GROUND - 470}" fill="#0a0a10"/><circle cx="${x}" cy="490" r="150" fill="url(#f-lamp)"/><circle cx="${x}" cy="490" r="11" fill="#fff1c8"/><ellipse cx="${x}" cy="${GROUND + 26}" rx="190" ry="34" fill="#ffc777" fill-opacity=".16"/>`
  for (let i = 0; i < 2; i++) {
    const a = LAMPS[i], b = LAMPS[i + 1], n = Math.round((b - a) / 44)
    string += `<path d="M${a} 500Q${(a + b) / 2} 640 ${b} 500" fill="none" stroke="#06060a" stroke-width="2"/>`
    for (let k = 1; k < n; k++) { const t = k / n; string += `<circle cx="${f(a + (b - a) * t)}" cy="${f(500 + 280 * t * (1 - t) + 8)}" r="6" fill="${BULBS[(k + i) % 4]}"/>` }
  }
  // Snow coming down, in two sheets that fall at different speeds.
  const sheet = (count, size) => { let s = ''; for (let i = 0; i < count; i++) s += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(size * (0.6 + rnd() * 0.8))}"/>`; return s }
  const near = sheet(60, 3), far = sheet(90, 1.8)
  // Frost feathers along the edges of the glass: a spine with barbs swept forward on both sides.
  const feather = (x, y, long, turn) => {
    let d = `M0 ${-long}V${long}`
    for (let s = -0.85; s <= 0.85; s += 0.1) { const reach = long * 0.42 * (1 - s * s); d += `M0 ${f(s * long)}l${f(reach)} ${f(-reach * 0.9)}M0 ${f(s * long)}l${f(-reach)} ${f(-reach * 0.9)}` }
    return `<path d="${d}" transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})"/>`
  }
  let frost = ''
  for (let i = 0; i < 70; i++) {
    // Along one of the four edges, reaching a little way in.
    const side = i % 4, along = rnd(), deep = rnd() * rnd()
    const x = side === 0 ? deep * 300 : side === 1 ? W - deep * 300 : along * W
    const y = side === 2 ? deep * 230 : side === 3 ? H - deep * 250 : along * H
    frost += feather(x, y, 34 + rnd() * 60, rnd() * 360)
  }
  return svgDoc({
    defs:
      `<linearGradient id="f-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060a1c"/><stop offset="1" stop-color="#18203f"/></linearGradient>` +
      `<linearGradient id="f-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5a8c"/><stop offset="1" stop-color="#222b4d"/></linearGradient>` +
      `<radialGradient id="f-lamp"><stop offset="0" stop-color="#ffd58a" stop-opacity=".75"/><stop offset=".3" stop-color="#ffb65c" stop-opacity=".22"/><stop offset="1" stop-color="#ffb65c" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="f-clear" cx=".5" cy=".5" r=".62"><stop offset=".5" stop-color="#c9d8f5" stop-opacity="0"/><stop offset=".8" stop-color="#c9d8f5" stop-opacity=".16"/><stop offset="1" stop-color="#c9d8f5" stop-opacity=".34"/></radialGradient>`,
    css: `@keyframes f-wink{0%{opacity:.45}100%{opacity:1}}@keyframes f-fall{0%{transform:translateY(-${H}px)}100%{transform:translateY(0)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#f-sky)"/><g fill="#eef2ff">${stars}</g><path d="${hills}" fill="#0c1124"/>` +
      `<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="url(#f-snow)"/>${houses}` +
      `<rect x="${TX - 10}" y="${GROUND - 10}" width="20" height="30" fill="#1b0f0a"/>${tree}` +
      `<g style="animation:f-wink 1.8s steps(18,end) infinite alternate">${bulbs[0]}</g><g style="animation:f-wink 2.3s steps(23,end) -1s infinite alternate">${bulbs[1]}</g><g style="animation:f-wink 2.9s steps(29,end) -2s infinite alternate">${bulbs[2]}</g>` +
      `<circle cx="${TX}" cy="${GROUND - 400}" r="60" fill="url(#f-lamp)"/><circle cx="${TX}" cy="${GROUND - 400}" r="9" fill="#fff6d8"/>` +
      `${lamps}${string}` +
      `<g fill="#e8eeff" fill-opacity=".7"><g style="animation:f-fall 14s steps(140,end) infinite"><g>${near}</g><g transform="translate(0 ${H})">${near}</g></g><g fill-opacity=".45" style="animation:f-fall 26s steps(260,end) infinite"><g>${far}</g><g transform="translate(0 ${H})">${far}</g></g></g>` +
      `<rect width="${W}" height="${H}" fill="url(#f-clear)"/><g fill="none" stroke="#dbe6ff" stroke-width="1.6" stroke-opacity=".5" stroke-linecap="round">${frost}</g>`,
  })
}

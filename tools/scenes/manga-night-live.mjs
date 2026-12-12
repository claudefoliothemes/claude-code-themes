// A page from a manga, one wide panel in black ink and screentone: rooftops at night under a
// huge full moon, a utility pole with its wires, far blocks of flats with a few windows lit, a
// cat on the nearest ridge, and the three characters of the sound effect for silence down the
// right. This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/manga-night-live.ts draws the same panel live.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const INK = '#0a0a0e', PAPER = '#ebe8e0'
const ridge = (x) => { const u = x / H, a = (v) => 1 - Math.abs((v - Math.floor(v)) - 0.5) * 2; return H - (0.2 + 0.05 * a(u * 0.9 + 0.2) + 0.03 * a(u * 2.3 + 0.6)) * H }

export default function scene() {
  const rnd = rng(0x3a16a)
  let stars = ''
  for (let i = 0; i < 46; i++) { const x = rnd() * W, y = rnd() * 520, s = 5 + rnd() * 9; stars += `M${f(x)} ${f(y - s)}V${f(y + s)}M${f(x - s)} ${f(y)}H${f(x + s)}` }
  // The far blocks of flats: tone, a black outline, and a few lit windows in two groups.
  let flats = ''
  const lit = ['', '']
  for (let i = 0; i < 7; i++) {
    const w = (0.6 + 0.32 * rnd()) * (W / 7), x = (i + 0.5) * (W / 7) - w / 2, top = H - (0.4 + 0.16 * rnd()) * H
    flats += `<rect x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(H - top)}" fill="${INK}"/><rect x="${f(x + 4)}" y="${f(top + 4)}" width="${f(w - 8)}" height="${f(H - top)}" fill="url(#m-mid)"/>`
    for (let k = 0; k < 14; k++) lit[k % 2] += `<rect x="${f(x + 12 + Math.floor(rnd() * ((w - 30) / 20)) * 20)}" y="${f(top + 16 + Math.floor(rnd() * 12) * 28)}" width="13" height="17"/>`
  }
  let roofs = `M0 ${H}`
  for (let x = 0; x <= W; x += 10) roofs += `L${x} ${f(ridge(x))}`
  roofs += `L${W} ${H}z`
  let tiles = ''
  for (let k = 1; k < 6; k++) { let d = ''; for (let x = 0; x <= W; x += 10) d += `${x ? 'L' : 'M'}${x} ${f(ridge(x) + k * 11)}`; tiles += `<path d="${d}" stroke-dasharray="30 5"/>` }
  const PX = 576, CX = 992, CY = ridge(992)
  const wire = (drop, y) => `<path d="M${PX} ${y}Q${PX + 600} ${y + drop * 2} ${PX + 1200} ${y}M${PX} ${y}Q${PX - 600} ${y + drop * 2} ${PX - 1200} ${y}" fill="none" stroke="${INK}" stroke-width="7"/><path d="M${PX} ${y}Q${PX + 600} ${y + drop * 2} ${PX + 1200} ${y}M${PX} ${y}Q${PX - 600} ${y + drop * 2} ${PX - 1200} ${y}" fill="none" stroke="${PAPER}" stroke-width="2.4"/>`
  const dots = (id, size, r) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${size}" height="${size}" fill="${INK}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="${PAPER}"/></pattern>`
  return svgDoc({
    defs: dots('m-far', 10, 1.6) + dots('m-low', 10, 3) + dots('m-mid', 9, 2.4) + dots('m-sea', 7, 2.6),
    css: `@keyframes m-on{0%,49%{opacity:1}50%,100%{opacity:0}}@keyframes m-drift{0%{transform:translateX(0)}100%{transform:translateX(120px)}}@keyframes m-tail{0%{transform:rotate(-9deg)}100%{transform:rotate(12deg)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="${INK}"/><rect y="380" width="${W}" height="150" fill="url(#m-far)"/><rect y="530" width="${W}" height="280" fill="url(#m-low)"/>` +
      `<path d="${stars}" stroke="${PAPER}" stroke-width="3" fill="none"/>` +
      `<circle cx="1120" cy="280" r="190" fill="${INK}"/><circle cx="1120" cy="280" r="160" fill="${PAPER}"/><g fill="url(#m-sea)"><ellipse cx="1075" cy="240" rx="46" ry="30"/><ellipse cx="1160" cy="330" rx="54" ry="34"/><circle cx="1180" cy="210" r="20"/><circle cx="1050" cy="340" r="16"/></g>` +
      `<g style="animation:m-drift 80s steps(800,end) infinite alternate"><ellipse cx="300" cy="400" rx="320" ry="44" fill="url(#m-mid)"/><path d="M-20 400a320 44 0 0 1 640 0" fill="none" stroke="${PAPER}" stroke-width="5"/><ellipse cx="1330" cy="200" rx="230" ry="40" fill="url(#m-mid)"/><path d="M1100 200a230 40 0 0 1 460 0" fill="none" stroke="${PAPER}" stroke-width="5"/></g>` +
      flats + `<g fill="${PAPER}"><g style="animation:m-on 18s steps(180,end) infinite">${lit[0]}</g><g style="animation:m-on 26s steps(260,end) -9s infinite">${lit[1]}</g></g>` +
      `<rect x="${PX - 9}" y="220" width="18" height="${H}" fill="${INK}"/><rect x="${PX + 4}" y="220" width="5" height="${f(ridge(PX) - 220)}" fill="${PAPER}"/><rect x="${PX - 70}" y="294" width="140" height="12" fill="${INK}"/><rect x="${PX - 70}" y="354" width="140" height="10" fill="${INK}"/>` +
      wire(90, 300) + wire(110, 330) + wire(130, 360) +
      `<path d="${roofs}" fill="${INK}"/><path d="${roofs.replace(`M0 ${H}L`, 'M').replace(`L${W} ${H}z`, '')}" fill="none" stroke="${PAPER}" stroke-width="5"/><g fill="none" stroke="${PAPER}" stroke-width="1.6" stroke-opacity=".9">${tiles}</g>` +
      `<g fill="${INK}"><ellipse cx="${CX}" cy="${f(CY - 35)}" rx="30" ry="40"/><circle cx="${CX - 12}" cy="${f(CY - 85)}" r="20"/><path d="M${CX - 31} ${f(CY - 97)}l7 -22l10 20zM${CX - 7} ${f(CY - 99)}l10 -20l7 22z"/><path d="M${CX + 24} ${f(CY - 12)}q50 4 60 -64" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" style="transform-origin:${CX + 24}px ${f(CY - 12)}px;animation:m-tail 2.8s steps(28,end) infinite alternate"/></g>` +
      `<g fill="${PAPER}"><circle cx="${CX - 19}" cy="${f(CY - 87)}" r="3.4"/><circle cx="${CX - 5}" cy="${f(CY - 87)}" r="3.4"/></g>` +
      `<g fill="none" stroke-linecap="round"><path d="M1410 360l18 12M1406 395l18 12M1410 445l60 -65M1440 480v80M1410 600l20 14M1410 675l60 -65" stroke="${INK}" stroke-width="26"/><path d="M1410 360l18 12M1406 395l18 12M1410 445l60 -65M1440 480v80M1410 600l20 14M1410 675l60 -65" stroke="${PAPER}" stroke-width="14"/></g>` +
      `<rect x="11.5" y="11.5" width="${W - 23}" height="${H - 23}" fill="none" stroke="${PAPER}" stroke-width="5"/><rect x="4.5" y="4.5" width="${W - 9}" height="${H - 9}" fill="none" stroke="${INK}" stroke-width="9"/>`,
  })
}

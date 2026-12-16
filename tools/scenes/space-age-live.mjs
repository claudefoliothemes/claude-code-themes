// A travel poster from the 1950s idea of the future: a banded planet with a tilted ring, a
// red-finned rocket on a dashed orbit, atomic starbursts, a cratered moon, and a moon colony of
// domes and needle towers. This picture is the theme on its own wherever shaders do not play;
// where they do, tools/shaders/space-age-live.ts draws the same poster live, with the planet's
// bands drifting. Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const PX = 0.755 * W, PY = 500, R = 200, TILT = -18
const CREAM = '#ecd6a6', ORANGE = '#d4572a', MUSTARD = '#e0993a'
const BURSTS = [[0.08, 0.86, 44, 0], [0.215, 0.66, 30, 1], [0.31, 0.9, 26, 1], [0.45, 0.74, 36, 0], [0.585, 0.92, 30, 1], [0.93, 0.87, 46, 0], [0.955, 0.56, 26, 1], [0.06, 0.5, 26, 1], [0.4, 0.46, 24, 1]]
const TOWERS = [[0.215, 360, 50], [0.31, 270, 34], [0.9, 250, 36]]
const DOMES = [[0.125, 120, 75], [0.265, 112, 50], [0.4, 100, 60], [0.83, 100, 55]]

export default function scene() {
  const rnd = rng(0x5bace)
  let rings = '', stars = ''
  for (let k = 6; k > 0; k--) rings += `<circle cx="${PX}" cy="${PY}" r="${k * 210}" fill="rgb(${8 + (7 - k) * 1.8},${24 + (7 - k) * 5.2},${30 + (7 - k) * 5.5})"/>`
  for (let i = 0; i < 260; i++) stars += `M${f(rnd() * W)} ${f(rnd() * 850)}h0`
  const rays = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, b = a + Math.PI / 22; return `M${PX} ${PY}L${f(PX + 1700 * Math.cos(a))} ${f(PY + 1700 * Math.sin(a))}L${f(PX + 1700 * Math.cos(b))} ${f(PY + 1700 * Math.sin(b))}z` }).join('')

  const bursts = BURSTS.map(([x, y, big, kind], n) => {
    const cx = x * W, cy = (1 - y) * H
    let d = '', beads = ''
    if (kind) d = `M${f(cx)} ${f(cy - big)}Q${f(cx)} ${f(cy)} ${f(cx + big)} ${f(cy)}Q${f(cx)} ${f(cy)} ${f(cx)} ${f(cy + big)}Q${f(cx)} ${f(cy)} ${f(cx - big)} ${f(cy)}Q${f(cx)} ${f(cy)} ${f(cx)} ${f(cy - big)}z`
    else for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = big * (i % 2 ? 0.62 : 0.92), ex = f(cx + r * Math.cos(a)), ey = f(cy + r * Math.sin(a)); d += `M${f(cx)} ${f(cy)}L${ex} ${ey}`; beads += `<circle cx="${ex}" cy="${ey}" r="3.300"/>` }
    const body = kind ? `<path d="${d}"/>` : `<path d="${d}" stroke="#f7cc75" stroke-width="1.800"/>${beads}<circle cx="${f(cx)}" cy="${f(cy)}" r="5.500"/>`
    return `<g fill="#f7cc75" style="animation:sa-wink ${onTick(3 + (n % 4) * 0.7)}s steps(1,end) -${n * 0.6}s infinite">${body}</g>`
  }).join('')

  // The planet's bands: wavy stripes clipped to its disc, which slide along and start again.
  const colors = ['#d35726', '#e8cf94', '#e09a33', '#2a7678', '#b03822']
  let bands = ''
  for (let i = 0; i < 12; i++) {
    const y = -260 + i * 43.5, wave = (dy) => { let d = ''; for (let x = -700; x < 500; x += 150) d += `Q${x + 37.5} ${f(y + dy - 18)} ${x + 75} ${f(y + dy)}T${x + 150} ${f(y + dy)}`; return d }
    bands += `<path d="M-700 ${f(y)}${wave(0)}V300H-700z" fill="${colors[i % 5]}"/>`
  }
  const hoop = (over) => [[282, 36, MUSTARD], [333, 46, CREAM], [373, 14, ORANGE]].map(([r, w, c]) => {
    const a = r - w / 2, b = r + w / 2, s = over ? 1 : 0
    return `<path d="M${-b} 0A${b} ${f(b * 0.24)} 0 0 ${s} ${b} 0L${a} 0A${a} ${f(a * 0.24)} 0 0 ${1 - s} ${-a} 0z" fill="${c}"/>`
  }).join('')

  // The rocket goes round in steps: two copies on one path, one under the planet and one over it,
  // each showing only on its own side.
  const rocket = `<path d="M-200 0L-46 -5V5z" fill="${CREAM}" fill-opacity=".45"/><path d="M-76 0L-46 -7V7z" fill="${MUSTARD}"/><path d="M-58 -17L-16 -15V15L-58 17L-46 0z" fill="#b93c22"/><path d="M-46 -10C-20 -17 20 -16 50 0C20 16 -20 17 -46 10z" fill="${CREAM}"/><path d="M29 -9.500C38 -6.500 45 -3 50 0C45 3 38 6.500 29 9.500z" fill="${ORANGE}"/><path d="M-20 -14h5v28h-5z" fill="${ORANGE}"/><circle cx="10" cy="0" r="5.500" fill="#1e686c"/>`
  const lap = 46, steps = 92
  let frames = '', turned = 90
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2, x = 470 * Math.cos(a), y = 188 * Math.sin(a), way = (Math.atan2(188 * Math.cos(a), -470 * Math.sin(a)) * 180) / Math.PI
    // Kept climbing past half a turn, so it never swings back through a whole one.
    while (way + 360 * Math.round((turned - way) / 360) !== turned) turned = way + 360 * Math.round((turned - way) / 360)
    frames += `${f((i / steps) * 100)}%{transform:translate(${f(x)}px,${f(y)}px) rotate(${f(turned)}deg)}`
  }
  const flying = (over) => `<g style="animation:sa-${over ? 'over' : 'under'} ${lap}s steps(1,end) -15s infinite"><g style="animation:sa-lap ${lap}s steps(5,end) -15s infinite">${rocket}</g></g>`

  const ridge = (base, a, b, c, d) => { let path = `M0 ${H}`; for (let x = 0; x <= W; x += 40) path += `L${x} ${f(H - base - a * Math.sin((x / H) * b + c) - d * Math.sin((x / H) * 10))}`; return path + `L${W} ${H}z` }
  const towers = TOWERS.map(([x, high, w]) => {
    const cx = x * W, top = H - high, low = H - high * 0.68
    let lit = ''
    for (let k = -2; k <= 2; k++) lit += `<rect x="${f(cx + k * w * 0.2 - 2.5)}" y="${f(top - 17.5)}" width="5" height="8" fill="#f3bd48"/>`
    return `<g fill="none" stroke="#c7b794" stroke-width="4.400"><path d="M${f(cx - w * 0.52)} ${H - 40}Q${f(cx - w * 0.12)} ${f(H - high * 0.5)} ${f(cx - w * 0.1)} ${f(top)}M${f(cx + w * 0.52)} ${H - 40}Q${f(cx + w * 0.12)} ${f(H - high * 0.5)} ${f(cx + w * 0.1)} ${f(top)}"/><path d="M${f(cx)} ${f(top)}v-105" stroke-width="3"/></g>` +
      `<ellipse cx="${f(cx)}" cy="${f(low)}" rx="${f(w * 0.6)}" ry="5.800" fill="${MUSTARD}"/><rect x="${f(cx - w * 0.5)}" y="${f(top - 20)}" width="${w}" height="13" fill="#1f4d52"/>${lit}<ellipse cx="${f(cx)}" cy="${f(top)}" rx="${w}" ry="8.100" fill="${ORANGE}"/><circle cx="${f(cx)}" cy="${f(top - 107)}" r="4.200" fill="#f3bd48"/>`
  }).join('')
  const domes = DOMES.map(([x, up, r]) => {
    const cx = x * W, cy = H - up
    let win = ''
    for (let k = -2; k <= 2; k++) win += `<rect x="${f(cx + k * r * 0.38 - r * 0.11)}" y="${f(cy - r * 0.3)}" width="${f(r * 0.22)}" height="${f(r * 0.18)}" fill="#f1b748"/>`
    return `<path d="M${f(cx - r)} ${cy}A${r} ${r} 0 0 1 ${f(cx + r)} ${cy}z" fill="#1c5c61"/>${win}<path d="M${f(cx - r)} ${cy}A${r} ${r} 0 0 1 ${f(cx + r)} ${cy}zM${f(cx - r * 0.6)} ${cy}A${f(r * 0.6)} ${r} 0 0 1 ${f(cx + r * 0.6)} ${cy}M${f(cx - r * 0.2)} ${cy}A${f(r * 0.2)} ${r} 0 0 1 ${f(cx + r * 0.2)} ${cy}M${f(cx - r * 0.9)} ${f(cy - r * 0.42)}H${f(cx + r * 0.9)}" fill="none" stroke="#ccc19e" stroke-width="2.200"/>`
  }).join('')
  let lamps = ''
  for (let i = 0; i < 22; i++) { const x = i * 75 + 37.5; lamps += `<circle cx="${x}" cy="${f(H - 74 - 20 * Math.sin((x / H) * 2.3 + 3.4))}" r="3.200" style="animation:sa-lamp 2s steps(1,end) -${f(2 - (i % 8) * 0.2)}s infinite"/>` }

  const mx = 0.135 * W, my = 310
  return svgDoc({
    defs:
      `<clipPath id="sa-disc"><circle r="${R}"/></clipPath><clipPath id="sa-moon"><circle cx="${mx}" cy="${my}" r="72"/></clipPath>` +
      `<pattern id="sa-dots" width="9.200" height="9.200" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.600" cy="4.600" r="3.300" fill="#15292d"/></pattern>` +
      `<linearGradient id="sa-fade" x1=".2" y1=".2" x2=".9" y2=".85"><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#fff"/></linearGradient><mask id="sa-dark" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#sa-fade)"/></mask>`,
    css: `@keyframes sa-wink{0%,100%{opacity:1}50%{opacity:.62}}@keyframes sa-lamp{0%,100%{opacity:1}20%{opacity:.28}}@keyframes sa-slide{from{transform:translateX(0)}to{transform:translateX(150px)}}@keyframes sa-over{0%{opacity:1}50%,100%{opacity:0}}@keyframes sa-under{0%{opacity:0}50%,100%{opacity:1}}@keyframes sa-lap{${frames}}`,
    body:
      `<rect width="${W}" height="${H}" fill="#071519"/>${rings}<path d="${rays}" fill="#9fe0da" fill-opacity=".03"/><path d="${stars}" stroke="${CREAM}" stroke-opacity=".7" stroke-width="2.600" stroke-linecap="round"/>` +
      `<g clip-path="url(#sa-moon)"><circle cx="${mx}" cy="${my}" r="72" fill="#e4cfa0"/><g fill="#bda173"><circle cx="${mx - 24}" cy="${my - 22}" r="17"/><circle cx="${mx + 14}" cy="${my + 12}" r="23"/><circle cx="${mx - 30}" cy="${my + 30}" r="11"/></g></g><circle cx="${mx}" cy="${my}" r="72" fill="url(#sa-dots)" mask="url(#sa-dark)"/>${bursts}` +
      `<g transform="translate(${PX} ${PY}) rotate(${TILT})"><ellipse rx="470" ry="188" fill="none" stroke="${CREAM}" stroke-opacity=".4" stroke-width="1.800" stroke-dasharray="13 13"/>${hoop(true)}${flying(false)}<g clip-path="url(#sa-disc)"><g style="animation:sa-slide 75s steps(375,end) infinite">${bands}</g></g><circle r="${R}" fill="url(#sa-dots)" mask="url(#sa-dark)"/>${hoop(false)}${flying(true)}</g>` +
      `<path d="${ridge(135, 28, 3.1, 0.8, 6)}" fill="#123439"/>${towers}${domes}<path d="${ridge(70, 20, 2.3, 3.4, 5)}" fill="#0a1f24"/><g fill="#f8b645">${lamps}</g>`,
  })
}

// Stained Glass Live's picture for wherever its shader (tools/shaders/stained-glass-live.ts) does
// not play: the same nave in vector. Two tall windows of medallions and diamonds, a rose window of
// petals and circles, shafts of colored light across the wall, their glow on the floor, and candles
// whose flames waver in steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const RUBY = ['#c4202c', '#e0303a', '#a31827'], BLUE = ['#2446c8', '#3a68e6', '#1c349c', '#5a86f0'], GOLD = ['#e0a32c', '#f2c04a'], VIOLET = ['#7a30b8', '#9a4ad2'], GREEN = ['#1f8a4a', '#1a8a94']
const spot = (cx, cy, r, a) => `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`
// A piece of a ring, between two circles and two angles.
const wedge = (cx, cy, r0, r1, a0, a1) => `M${spot(cx, cy, r1, a0)}A${f(r1)} ${f(r1)} 0 0 1 ${spot(cx, cy, r1, a1)}L${spot(cx, cy, r0, a1)}A${f(r0)} ${f(r0)} 0 0 0 ${spot(cx, cy, r0, a0)}Z`
const TAU = Math.PI * 2

export default function scene() {
  const rnd = rng(0x6a55)
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  const half = 98, foot = 710, spring = foot - 4.35 * half, round = 1.75 * half
  // The outline of a tall window, drawn in from the stone by `inset`.
  const arch = (cx, inset) => { const w = half - inset, r = round - inset, top = Math.sqrt(r * r - (round - half) ** 2); return `M${f(cx - w)} ${foot - inset}V${f(spring)}A${f(r)} ${f(r)} 0 0 1 ${cx} ${f(spring - top)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + w)} ${f(spring)}V${foot - inset}Z` }
  const flower = (cx, cy, r) => {
    let out = `<circle cx="${cx}" cy="${f(cy)}" r="${f(r)}" fill="#2140b4"/>`
    for (let i = 0; i < 16; i++) out += `<path d="${wedge(cx, cy, r * 0.79, r, (i / 16) * TAU, ((i + 1) / 16) * TAU)}" fill="${pick(i % 2 ? RUBY : GOLD)}"/>`
    for (let i = 0; i < 8; i++) out += `<ellipse cx="${f(cx + r * 0.5)}" cy="${f(cy)}" rx="${f(r * 0.27)}" ry="${f(r * 0.17)}" transform="rotate(${i * 45 + 22.5} ${cx} ${f(cy)})" fill="${pick(i % 2 ? RUBY : VIOLET)}"/>`
    return out + `<circle cx="${cx}" cy="${f(cy)}" r="${f(r * 0.21)}" fill="${GOLD[1]}"/>`
  }
  const lancet = (cx, n) => {
    let panes = ''
    for (let j = 0; j < 17; j++) for (let i = -2; i <= 2; i++) { const x = cx + (i + (j % 2) / 2) * 41, y = foot - 12 - j * 34; panes += `<path d="M${f(x)} ${y - 34}l20.5 34l-20.5 34l-20.5 -34z" fill="${pick(rnd() < 0.72 ? BLUE : GREEN)}"/>` }
    let blocks = ''
    for (let j = 0; j < 22; j++) for (const s of [-1, 1]) blocks += `<path d="M${cx + s * 90 - 12} ${foot - (j + 1) * 30.4}h24v30.4h-24z" fill="${pick(j % 2 ? BLUE : RUBY)}"/>`
    return `<clipPath id="sgo${n}"><path d="${arch(cx, 0)}"/></clipPath><clipPath id="sgi${n}"><path d="${arch(cx, 17)}"/></clipPath><g stroke="#07060c" stroke-width="3.2"><g clip-path="url(#sgo${n})">${blocks}</g><g clip-path="url(#sgi${n})">${panes}${[0, 1, 2].map((k) => flower(cx, foot - (k + 0.5) * 1.7 * half, 0.7 * half)).join('')}</g><path d="${arch(cx, 17)}M${cx - 98} ${foot - 8}h196" fill="none"/><path d="${arch(cx, 0)}" fill="none" stroke-width="7"/></g>`
  }
  const rx = W * 0.58, ry = H * 0.33, R = 235
  let rose = ''
  for (let i = 0; i < 12; i++) {
    const deg = i * 30 + 15, even = i % 2
    rose += `<g transform="rotate(${deg} ${rx} ${ry})"><path d="M${f(rx + R * 0.2)} ${f(ry - R * 0.035)}L${f(rx + R * 0.31)} ${f(ry - R * 0.068)}V${f(ry + R * 0.068)}L${f(rx + R * 0.2)} ${f(ry + R * 0.035)}Z" fill="${pick(GREEN)}"/><path d="M${f(rx + R * 0.31)} ${f(ry - R * 0.068)}L${f(rx + R * 0.455)} ${f(ry - R * 0.1)}V${f(ry + R * 0.1)}L${f(rx + R * 0.31)} ${f(ry + R * 0.068)}Z" fill="${pick(even ? RUBY : BLUE)}"/><path d="M${f(rx + R * 0.455)} ${f(ry - R * 0.1)}Q${f(rx + R * 0.56)} ${f(ry - R * 0.07)} ${f(rx + R * 0.615)} ${ry}Q${f(rx + R * 0.56)} ${f(ry + R * 0.07)} ${f(rx + R * 0.455)} ${f(ry + R * 0.1)}Z" fill="${pick(even ? GOLD : VIOLET)}"/><circle cx="${f(rx + R * 0.915)}" cy="${ry}" r="${f(R * 0.062)}" fill="${pick(RUBY)}"/></g>`
    const a = (i / 12) * TAU, ox = rx + R * 0.79 * Math.cos(a), oy = ry + R * 0.79 * Math.sin(a)
    for (let k = 0; k < 6; k++) rose += `<path d="${wedge(ox, oy, R * 0.06, R * 0.168, (k / 6) * TAU, ((k + 1) / 6) * TAU)}" fill="${pick(k % 2 ? VIOLET : BLUE)}"/>`
    rose += `<circle cx="${f(ox)}" cy="${f(oy)}" r="${f(R * 0.06)}" fill="${pick(GOLD)}"/>`
  }
  for (let k = 0; k < 6; k++) rose += `<path d="${wedge(rx, ry, R * 0.07, R * 0.17, (k / 6) * TAU, ((k + 1) / 6) * TAU)}" fill="${pick(k % 2 ? RUBY : BLUE)}"/>`
  rose = `<g stroke="#07060c" stroke-width="3">${rose}<circle cx="${rx}" cy="${ry}" r="${f(R * 0.07)}" fill="${GOLD[1]}"/></g>`
  let stone = ''
  for (let j = 0; j < 16; j++) for (let i = 0; i < 14; i++) if (rnd() < 0.6) stone += `<path d="M${i * 130 - (j % 2) * 65} ${j * 52}h127v49h-127z" opacity="${f(0.3 + rnd() * 0.7)}"/>`
  // Shafts: strips of one color after another, slanting down and to the right from each window.
  let shafts = ''
  const tint = ['#c0303c', '#3a5ce0', '#8a40c8', '#2a4cc0', '#d08a30', '#7034b0', '#3f78e8']
  for (const [x, wide, y0, k] of [[302, 196, 190, 5], [700, 470, 330, 9], [1358, 196, 190, 5]]) for (let i = 0; i < k; i++) { const w = wide / k; shafts += `<path d="M${f(x + i * w)} ${y0}l${f(w * 0.94)} 0l440 ${1000 - y0}l-${f(w * 1.3)} 0z" fill="${tint[(i * 3 + k) % 7]}" fill-opacity="${f(0.16 + rnd() * 0.14)}"/>` }
  let candles = '', pools = ''
  for (const s of [-1, 1]) for (let n = 0; n < 5; n++) {
    const x = f(rx + s * (478 + 41 * n + 12 * (rnd() - 0.5))), top = f(804 - 85 * rnd())
    candles += `<path d="M${x - 8} ${top}h16V858h-16z" fill="url(#sgw)"/><g style="transform-origin:${x}px ${top}px;animation:sg-flame ${onTick(0.6 + rnd() * 0.7)}s steps(3,end) infinite"><path d="M${x} ${f(top - 34)}q8 18 5 26q-5 7 -10 0q-3 -8 5 -26z" fill="#ffdf8a"/></g>`
  }
  for (const s of [-1, 1]) pools += `<ellipse cx="${rx + s * 560}" cy="780" rx="210" ry="150" fill="url(#sgc)" style="animation:sg-glow ${s < 0 ? 3.4 : 4.1}s steps(6,end) infinite"/>`
  const windows = `${lancet(400, 0)}${lancet(1456, 1)}`
  return svgDoc({
    defs: `<linearGradient id="sgw" x2="0" y2="1"><stop offset="0" stop-color="#a88a5c"/><stop offset="1" stop-color="#2c251c"/></linearGradient><radialGradient id="sgc"><stop offset="0" stop-color="#d98a3c" stop-opacity=".34"/><stop offset="1" stop-color="#d98a3c" stop-opacity="0"/></radialGradient><radialGradient id="sgb"><stop offset="0" stop-color="#5a5ad8" stop-opacity=".34"/><stop offset="1" stop-color="#5a5ad8" stop-opacity="0"/></radialGradient><linearGradient id="sgs" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient><mask id="sgm"><rect y="180" width="${W}" height="820" fill="url(#sgs)"/></mask><linearGradient id="sgp"><stop offset="0" stop-color="#05050a"/><stop offset=".3" stop-color="#1c1b28"/><stop offset=".5" stop-color="#08080e"/><stop offset=".7" stop-color="#1c1b28"/><stop offset="1" stop-color="#05050a"/></linearGradient><linearGradient id="sgk"><stop offset=".27" stop-color="#050509" stop-opacity="0"/><stop offset=".41" stop-color="#050509" stop-opacity=".5"/><stop offset=".76" stop-color="#050509" stop-opacity=".5"/><stop offset=".88" stop-color="#050509" stop-opacity="0"/></linearGradient><clipPath id="sgf"><path d="M0 830h${W}V${H}H0z"/></clipPath><g id="sgg">${windows}${rose}</g>`,
    css: '@keyframes sg-flame{0%,100%{transform:none}33%{transform:skewX(4deg) scaleY(.94)}66%{transform:skewX(-4deg) scaleY(1.04)}}@keyframes sg-glow{0%,100%{opacity:1}50%{opacity:.75}}',
    body: `<rect width="${W}" height="${H}" fill="#0b0b13"/><g fill="#171824">${stone}</g><path d="M548 0h70V830h-70zM1238 0h70V830h-70z" fill="url(#sgp)"/><ellipse cx="400" cy="420" rx="260" ry="380" fill="url(#sgb)"/><ellipse cx="1456" cy="420" rx="260" ry="380" fill="url(#sgb)"/>${pools}<use href="#sgg"/><path d="M0 830h${W}V${H}H0z" fill="#09090f"/><g clip-path="url(#sgf)" opacity=".34"><use href="#sgg" transform="translate(0 1050) scale(1 -.29)"/></g><path d="M0 860h${W}M0 905h${W}M0 965h${W}M928 830L500 1000M928 830L1356 1000M600 830L-100 1000M1256 830L1956 1000" stroke="#030306" stroke-width="3" opacity=".7"/><g mask="url(#sgm)">${shafts}</g>${candles}<rect width="${W}" height="${H}" fill="url(#sgk)"/>`,
  })
}

// The lid of a Korean lacquer box inlaid with mother-of-pearl: an old pine, mountains laid strip by
// strip, curling clouds, running water, a thin border, a full moon, and three cranes, in silver shell
// on black. This picture is the theme on its own wherever shaders do not play; where they do,
// tools/shaders/pearl-inlay-live.ts turns the shell's colors as the light goes over it. Our own
// artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const BLACK = '#050304'
const LIMBS = [[9, -2, 13, 17, 34, 27], [13, 17, 8, 33, 27, 22], [8, 33, 15, 47, 22, 16], [15, 47, 10, 60, 16, 9], [12, 25, 27, 34, 14, 9], [27, 34, 38, 33, 9, 5], [14, 44, 28, 53, 12, 6], [10, 58, 3, 66, 8, 5], [9, 35, 0, 42, 12, 8]]
const PADS = [[0, 45, 9], [6, 47, 7], [39, 35, 8], [31, 38, 8], [23, 37, 7], [33, 31, 6], [29, 56, 8], [22, 54, 7], [35, 52, 6], [2, 69, 8], [9, 66, 8], [16, 63, 7], [13, 72, 7]]
const CLOUDS = [[12, 60, 10, 1], [38, 82, 11, -1], [52, 60, 9, 1], [64, 88, 10, 1], [30, 50, 7, -1]]
const fract = (n) => n - Math.floor(n)
const hash = (x, y) => { const a = fract(x * 0.1031), b = fract(y * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); return fract((a + b + 2 * d) * (a + d)) }

// One crane flying left, two hundred units from bill to toes, wings at one height or another.
const crane = (lift) => {
  let wings = ''
  for (const near of [0, 1]) for (let k = 0; k < 10; k++) {
    const t = k / 9, x = (-0.13 + 0.25 * t - (1 - near) * 0.035) * 100, ang = 1.98 - 1.36 * t + (1 - near) * 0.22, long = (0.5 - 0.24 * t ** 1.5) * (0.86 + 0.14 * near) * 100
    const ex = x + Math.cos(ang) * long, ey = -3 - Math.sin(ang) * lift * 0.96 * long, mx = x + Math.cos(ang) * long * 0.6, my = -3 - Math.sin(ang) * lift * 0.96 * long * 0.6
    wings += `<path d="M${f(x)} -3L${f(ex)} ${f(ey)}" stroke="${BLACK}" stroke-width="7.5"/><path d="M${f(x)} -3L${f(ex)} ${f(ey)}" stroke="url(#pi-${(k + near) % 3})" stroke-width="5"${near ? '' : ' stroke-opacity=".7"'}/>${k < 5 ? `<path d="M${f(mx)} ${f(my)}L${f(ex)} ${f(ey)}" stroke="#2b3436" stroke-width="5"/>` : ''}`
  }
  const body = `<path d="M18 1L62 4M18 -1L60 1" stroke="#3a4445" stroke-width="1.4"/><path d="M14 -3L34 -4L34 4L14 4z" fill="#2b3436"/><ellipse rx="22" ry="7" fill="#d9e6e4"/><path d="M-12 -2C-30 -3 -44 -6 -56 -10" fill="none" stroke="#dfe9e8" stroke-width="4.6"/><path d="M-27 -3.5C-36 -4.600 -42 -6 -46 -7.500" fill="none" stroke="#4a5657" stroke-width="4.600"/><path d="M-57 -8L-76 -8.500L-57 -11.500z" fill="#3a4445"/><circle cx="-57" cy="-10" r="3.400" fill="#e6efee"/><circle cx="-58" cy="-12" r="2" fill="#b5281d"/>`
  return `<g fill="none" stroke-linecap="round">${wings}</g>${body}`
}

export default function scene() {
  const rnd = rng(0x9ea51)
  // The mountains: each range blacks out what is behind it, then is laid in strips from its crest.
  let hills = ''
  for (let k = 0; k < 3; k++) {
    const [close, tall, foot] = [[1.55, 0.25, 0.2], [2.1, 0.19, 0.15], [2.9, 0.12, 0.1]][k]
    const top = (x) => { const a = (x / H) * close + k * 3.37 + 0.4, b = a * 2.3 + 1.7, p = 1 - Math.abs(2 * fract(a) - 1), q = 1 - Math.abs(2 * fract(b) - 1); return H - H * (foot + tall * (0.75 * p ** 1.5 * (0.45 + 0.55 * hash(Math.floor(a) + 0.5, k + 5.5)) + 0.25 * q * (0.3 + 0.7 * hash(Math.floor(b) + 0.5, k + 15.5)))) }
    const crest = []
    for (let x = 0; x <= W; x += 20) crest.push([x, top(x)])
    const line = (down) => 'M' + crest.map(([x, y]) => `${x} ${Math.round((y + down) * 10) / 10}`).join('L')
    hills += `<path d="${line(0)}V${H}H0z" fill="${BLACK}"/>`
    for (let row = 0; row < 9; row++) { const full = 0.8 - row * 0.085; hills += `<path d="${line(row * 12.5 + full * 6.2)}" fill="none" stroke="url(#pi-${(k + row) % 3})" stroke-width="${f(full * 11)}" stroke-dasharray="${f(13 + rnd() * 12)} 1.6 ${f(9 + rnd() * 9)} 1.6 ${f(16 + rnd() * 10)} 1.6" stroke-opacity="${f(0.95 - row * 0.05)}"/>` }
  }
  // Running water: long slivers that rise and fall together, pointed at both ends.
  let waves = `<path d="M0 862H${W}V${H}H0z" fill="${BLACK}"/>`
  for (let row = 0; row < 9; row++) {
    const base = 872 + row * 14.8, at = (x) => Math.round((base + 7.5 * Math.sin((x / H) * 17 + row * 0.6) + 3 * Math.sin((x / H) * 41 + 1.3)) * 10) / 10
    let d = ''
    for (let x = -rnd() * 80; x < W; ) {
      const long = 60 + rnd() * 70, thick = 2 + rnd() * 4
      if (rnd() > 0.2) { const p = [0, 0.25, 0.5, 0.75, 1].map((t) => x + 3 + t * (long - 6)); d += `M${Math.round(p[0])} ${at(p[0])}L${Math.round(p[1])} ${at(p[1]) - thick * 0.8}L${Math.round(p[2])} ${at(p[2]) - thick}L${Math.round(p[3])} ${at(p[3]) - thick * 0.8}L${Math.round(p[4])} ${at(p[4])}L${Math.round(p[3])} ${at(p[3]) + thick * 0.6}L${Math.round(p[1])} ${at(p[1]) + thick * 0.6}z`.replace(/(\.\d)\d+/g, '$1') }
      x += long
    }
    waves += `<path d="${d}" fill="url(#pi-${row % 3})"/>`
  }
  const clouds = CLOUDS.map(([x, y, big, way], k) => {
    const s = big * 10, at = `translate(${f((x / 100) * W)} ${f(H - y * 10)}) scale(${way * s / 100} ${s / 100})`
    return `<g transform="${at}" fill="none" stroke="url(#pi-${k % 3})" stroke-width="4.400"><path d="M-60 22C-20 30 60 12 160 26C80 22 0 34 -60 28C-74 14 -70 -10 -56 -18C-48 -26 -38 -26 -32 -22C-30 -46 -12 -54 2 -52C22 -50 36 -36 35 -20C50 -26 68 -14 68 2C68 12 62 20 54 20" stroke-linejoin="round"/><circle cx="0" cy="-16" r="18" stroke-width="3"/><circle cx="-45" cy="0" r="10" stroke-width="3"/><circle cx="46" cy="0" r="10" stroke-width="3"/></g>`
  }).join('')
  const sx = 0.252 * W
  // The moon: shell laid solid, so it is cut up into small uneven pieces.
  let moon = `<circle cx="${f(sx)}" cy="225" r="76.500" fill="${BLACK}"/>`
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const corner = (a, b) => [a * 16.5 + (hash(a + 0.5, b + 0.5) - 0.5) * 10, b * 16.5 + (hash(a + 30.5, b + 12.5) - 0.5) * 10]
    const quad = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)], mx = quad.reduce((n, p) => n + p[0], 0) / 4, my = quad.reduce((n, p) => n + p[1], 0) / 4
    if (Math.hypot(mx, my) < 92) moon += `<path d="M${quad.map(([x, y]) => `${Math.round(sx + mx + (x - mx) * 0.92)} ${Math.round(225 + my + (y - my) * 0.92)}`).join('L')}z" fill="url(#pi-${Math.floor(hash(i + 60.5, j + 5.5) * 3)})" fill-opacity="${f(0.78 + 0.22 * hash(i + 7.5, j + 44.5))}" clip-path="url(#pi-moon)"/>`
  }
  moon += `<circle cx="${f(sx)}" cy="225" r="87" fill="none" stroke="url(#pi-0)" stroke-width="2.200"/>`
  // The pine: its bark in broken shell, then the pads of needles over it.
  let bark = ''
  for (const pass of [0, 1]) for (const [x0, y0, x1, y1, g0, g1] of LIMBS) {
    const a = [W - x0 * 10, H - y0 * 10], b = [W - x1 * 10, H - y1 * 10], long = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / long, ny = (b[0] - a[0]) / long
    if (!pass) { bark += `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}" stroke="${BLACK}" stroke-width="${g0 * 2 + 6}" stroke-linecap="round"/>`; continue }
    for (let s = 0; s < long; s += 15) for (let side = -1; side <= 1; side++) {
      const t = s / long, thick = g0 + (g1 - g0) * t, off = side * thick * 0.66, jog = side ? 7 : 0, r = Math.min(thick * 0.34, 8)
      if (thick < 10 && side) continue
      const cx = a[0] + (b[0] - a[0]) * ((s + jog) / long) + nx * off, cy = a[1] + (b[1] - a[1]) * ((s + jog) / long) + ny * off
      const pts = Array.from({ length: 6 }, (_, i) => { const w = (i * Math.PI) / 3 + rnd() * 0.5, q = (thick < 10 ? thick * 0.8 : r * 1.15) * (0.8 + rnd() * 0.35); return `${Math.round(cx + Math.cos(w) * q)} ${Math.round(cy + Math.sin(w) * q)}` }).join('L')
      bark += `<path d="M${pts}z" fill="url(#pi-${Math.floor(rnd() * 3)})" fill-opacity="${f(0.45 + rnd() * 0.4)}"/>`
    }
  }
  const pads = PADS.map(([x, y, big], k) => {
    const cx = W - x * 10, cy = H - y * 10 + big * 3, R = big * 10
    let rays = ''
    for (let i = -11; i <= 11; i++) { const a = i * 0.145, r = (R * (0.86 + 0.12 * rnd())) / Math.sqrt(Math.sin(a) ** 2 + 1.7 * Math.cos(a) ** 2); rays += `M${Math.round(cx)} ${Math.round(cy)}L${Math.round(cx + Math.sin(a) * r)} ${Math.round(cy - Math.cos(a) * r)}` }
    return `<path d="M${f(cx - R)} ${f(cy + 8)}A${R} ${f(R * 0.78)} 0 0 1 ${f(cx + R)} ${f(cy + 8)}z" fill="${BLACK}"/><path d="${rays}" stroke="url(#pi-${k % 2 ? 3 : 4})" stroke-width="3.800" stroke-linecap="round"/>`
  }).join('')
  // The border, and dust in the lacquer.
  let edge = ''
  for (let x = 13; x < W; x += 26) for (const y of [19, H - 19]) edge += `M${x - 12} ${y}L${x} ${y - 7.5}L${x + 12} ${y}L${x} ${y + 7.5}z`
  for (let y = 45; y < H - 30; y += 26) for (const x of [19, W - 19]) edge += `M${x} ${y - 12}L${x + 7.5} ${y}L${x} ${y + 12}L${x - 7.5} ${y}z`
  let dust = ''
  for (let i = 0; i < 130; i++) dust += `M${f(40 + rnd() * (W - 80))} ${f(40 + rnd() * 560)}h0`
  const birds = [[1150, 520, 2.5, 0.75, 46], [640, 450, 1.9, -0.5, 61], [400, 270, 1.45, 0.3, 74]].map(([x, y, s, lift, secs], n) =>
    `<g style="animation:pi-fly ${secs}s steps(${secs * 5},end) -${n * 9}s infinite alternate"><g transform="translate(${x} ${y}) scale(${s})">${crane(lift)}</g></g>`).join('')
  const tones = [['#cfe3e0', '#8fc7c3', '#c9b4d8', '#dfe8e6'], ['#b9d6e2', '#d8c0d4', '#a5d2c4', '#cfdfe8'], ['#dcd3e2', '#a9d0d6', '#d9e6da', '#b6b8dc'], ['#7fc9b4', '#b8e2cf', '#77b9b9', '#a5d8c0'], ['#95cdb0', '#6fb7a8', '#c2e4d2', '#83c4bd']]
  return svgDoc({
    defs: tones.map((t, i) => `<linearGradient id="pi-${i}" gradientUnits="userSpaceOnUse" x1="${i * 60}" y1="0" x2="${420 + i * 90}" y2="${200 + i * 60}" spreadMethod="reflect">${t.map((c, k) => `<stop offset="${f(k / 3)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('') +
      `<clipPath id="pi-moon"><circle cx="${f(sx)}" cy="225" r="76"/></clipPath>` +
      '<linearGradient id="pi-gloss" x1="0" y1="0" x2="1" y2=".7"><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/></linearGradient>',
    css: `@keyframes pi-fly{from{transform:translate(60px,14px)}to{transform:translate(-150px,-18px)}}@keyframes pi-sheen{from{transform:translateX(-700px)}to{transform:translateX(700px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="${BLACK}"/><path d="${dust}" stroke="#d8c690" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>${moon}${clouds}${hills}${waves}${bark}${pads}${birds}` +
      `<path d="M0 0H${W}V34H0zM0 ${H - 34}H${W}V${H}H0zM0 0H34V${H}H0zM${W - 34} 0H${W}V${H}H${W - 34}z" fill="${BLACK}"/><path d="${edge}" fill="url(#pi-1)"/><g fill="none" stroke="url(#pi-2)" stroke-width="2.200"><rect x="8.500" y="8.500" width="${W - 17}" height="${H - 17}"/><rect x="29.500" y="29.500" width="${W - 59}" height="${H - 59}"/></g>` +
      `<rect x="-900" width="${W + 1800}" height="${H}" fill="url(#pi-gloss)" style="animation:pi-sheen ${onTick(48)}s steps(480,end) infinite alternate"/>`,
  })
}

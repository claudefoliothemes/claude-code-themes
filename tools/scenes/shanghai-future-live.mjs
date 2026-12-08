// Pudong from across the Huangpu, some decades on: the Oriental Pearl Tower with glowing
// spheres, Jin Mao Tower in gold, Shanghai Tower with a band of light up its twist, and the
// Shanghai World Financial Center, over towers with neon edges and lit windows, with flying
// traffic crossing the sky and the city mirrored in the river. This picture is the theme on its
// own wherever shaders do not play; where they do, tools/shaders/shanghai-future-live.ts draws
// the same city live, with windows that wake near the pointer.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

export default function scene() {
  const rnd = rng(0x5ba9)
  const SHORE = 700
  const NEON = ['#39e6ff', '#ff5ac8', '#b48cff']
  // A row of towers along the shore, each with a neon edge and a scatter of lit windows.
  const row = (step, low, range, dim) => {
    let out = ''
    for (let x = -10; x < W; x += step) {
      const wide = step * (0.56 + 0.4 * rnd()), tall = low + range * rnd() * rnd(), left = x + (step - wide) * rnd(), hue = NEON[Math.floor(rnd() * 3)]
      out += `<rect x="${f(left)}" y="${f(SHORE - tall)}" width="${f(wide)}" height="${f(tall)}" fill="#0b0a1c" fill-opacity="${dim}"/><rect x="${f(left)}" y="${f(SHORE - tall)}" width="4" height="${f(tall)}" fill="${hue}" fill-opacity="${dim}"/>`
      for (let wy = SHORE - tall + 10; wy < SHORE - 12; wy += 18) for (let wx = left + 12; wx < left + wide - 10; wx += 14) if (rnd() > 0.62) out += `<rect x="${f(wx)}" y="${f(wy)}" width="7" height="9" fill="${hue}" fill-opacity="${f(0.5 * dim + 0.3)}"/>`
    }
    return out
  }
  let tiers = ''
  for (let i = 0; i < 9; i++) { const half = 33 - i * 2.9, y = SHORE - 125 - i * 39; tiers += `<rect x="${f(1352 - half - 4)}" y="${f(y - 5)}" width="${f(half * 2 + 8)}" height="5" fill="#ffd27a"/><rect x="${f(1352 - half)}" y="${f(y - 39)}" width="${f(half * 2)}" height="34" fill="#a8791f"/>` }
  let lanes = ''
  for (const [y, hue, n] of [[450, '#39e6ff', 6], [340, '#ffc34d', 5], [240, '#ff5ac8', 4]]) for (let i = 0; i < n; i++) { const x = f(rnd() * W); lanes += `<path d="M${x} ${y}h46" stroke="${hue}" stroke-width="3" stroke-linecap="round"/>` }
  const city =
    row(70, 70, 200, 0.6) + row(134, 80, 270, 0.85) +
    `<path d="M392 ${SHORE}L372 ${SHORE - 150}h14L402 ${SHORE}zM392 ${SHORE}L412 ${SHORE - 150}h-14L382 ${SHORE}z" fill="#2a2148"/><rect x="379" y="${SHORE - 430}" width="26" height="290" fill="#2a2148"/><path d="M392 ${SHORE - 600}l5 180h-10z" fill="#c9b8f0"/>` +
    `<circle cx="392" cy="${SHORE - 168}" r="53" fill="#c85aff"/><circle cx="392" cy="${SHORE - 400}" r="34" fill="#c85aff"/><circle cx="392" cy="${SHORE - 465}" r="16" fill="#c85aff"/>` +
    `<rect x="1318" y="${SHORE - 125}" width="68" height="125" fill="#a8791f"/>${tiers}<path d="M1352 ${SHORE - 500}l4 60h-8z" fill="#ffd27a"/>` +
    `<path d="M1406 ${SHORE}L1428 ${SHORE - 650}l34 28L1490 ${SHORE}z" fill="#1d3f6e"/><path d="M1412 ${SHORE - 120}l66 -120M1420 ${SHORE - 330}l52 -110M1428 ${SHORE - 520}l34 -80" stroke="#5cf0ff" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M1509 ${SHORE}L1520 ${SHORE - 600}h48L1579 ${SHORE}zM1533 ${SHORE - 572}h22l6 54h-34z" fill="#27518c" fill-rule="evenodd"/>` +
    row(205, 35, 110, 1)

  return svgDoc({
    defs:
      `<linearGradient id="s-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05061c"/><stop offset=".7" stop-color="#2a1248"/><stop offset="1" stop-color="#6a2472"/></linearGradient>` +
      `<linearGradient id="s-river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150d2e" stop-opacity=".35"/><stop offset="1" stop-color="#04040e" stop-opacity=".92"/></linearGradient>`,
    css: `@keyframes s-go{0%{transform:translate(-120px,0)}100%{transform:translate(120px,0)}}@keyframes s-glow{0%{opacity:.75}100%{opacity:1}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#s-sky)"/>` +
      `<g style="animation:s-glow 2.4s steps(24,end) infinite alternate">${city}</g>` +
      `<g transform="translate(0 ${SHORE * 2}) scale(1 -1)" opacity=".45">${city}</g>` +
      `<rect y="${SHORE}" width="${W}" height="${H - SHORE}" fill="url(#s-river)"/>` +
      `<g style="animation:s-go 9s steps(90,end) infinite alternate">${lanes}</g>`,
  })
}

// A cabin in the snow on a clear night, printed from a carved block: black ink, cream paper
// where the knife cut, and one window in orange. This picture is the theme on its own wherever
// shaders do not play; where they do, tools/shaders/linocut-cabin-live.ts prints the same block
// live, with smoke that climbs and snow that falls.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const PAPER = '#ede3c7', INK = '#0b0b0f', ORANGE = '#f5852a'
const MOON = [1184, 200]
const ground = (x) => 700 - 45 * Math.sin((x / 1000) * 2.1 + 1) - 18 * Math.sin((x / 1000) * 5.3)
const hill = (x) => 560 - 60 * Math.sin((x / 1000) * 1.3 + 2) - 25 * Math.sin((x / 1000) * 3.7)
const edge = (fn, lift = 0) => { let d = ''; for (let x = 0; x <= W; x += 20) d += `${x ? 'L' : 'M'}${x} ${f(fn(x) - lift)}`; return d }

export default function scene() {
  const rnd = rng(0x110c7)
  // The sky: rings cut around the moon, each broken into dashes.
  let rings = ''
  for (let i = 3; i < 34; i++) { const r = 85 + (i - 2) * 42; rings += `<circle cx="${MOON[0]}" cy="${MOON[1]}" r="${r}" stroke-width="${f(8 - i * 0.15)}" stroke-dasharray="${f(60 + rnd() * 240)} ${f(20 + rnd() * 90)}" stroke-dashoffset="${f(rnd() * 400)}"/>` }
  let stars = ''
  for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * 520, s = 5 + rnd() * 7; if (Math.hypot(x - MOON[0], y - MOON[1]) > 200) stars += `M${f(x)} ${f(y - s)}V${f(y + s)}M${f(x - s)} ${f(y)}H${f(x + s)}` }
  // Pines: a black body in tiers, with a strip of snow cut into each bough.
  const pine = (cx, foot, tall) => {
    let body = `M${cx} ${f(foot - tall)}`, snow = ''
    for (let k = 4; k >= 0; k--) {
      const top = foot - tall * (k + 1) / 5, low = foot - tall * k / 5, half = 0.27 * tall * (1 - k / 5)
      body += `L${f(cx + half * 0.5)} ${f(top + 2)}L${f(cx + half)} ${f(low)}L${f(cx - half)} ${f(low)}L${f(cx - half * 0.5)} ${f(top + 2)}`
      snow += `<path d="M${f(cx - half * 0.62)} ${f(low - tall * 0.06)}L${f(cx)} ${f(low - tall * 0.11)}L${f(cx + half * 0.62)} ${f(low - tall * 0.06)}L${f(cx + half * 0.5)} ${f(low - tall * 0.02)}L${f(cx - half * 0.5)} ${f(low - tall * 0.02)}z"/>`
    }
    return `<path d="${body}z" fill="${INK}"/><g fill="${PAPER}">${snow}</g>`
  }
  let far = '', near = ''
  for (let x = 40; x < W; x += 85) if (rnd() > 0.22) far += pine(x + rnd() * 30, hill(x) + 50, 130 + rnd() * 100)
  for (const [x, tall] of [[70, 420], [230, 300], [900, 360], [1060, 440], [1260, 330], [1450, 400], [1560, 300]]) near += pine(x, ground(x) + 12, tall)
  // The snow: black, ruled with cut lines that follow the ground.
  let rules = `<path d="${edge(ground)}" stroke-width="7"/>`
  for (let k = 1; k < 9; k++) rules += `<path d="${edge(ground, -k * 40)}" stroke-width="${f(6 - k * 0.55)}"/>`
  const CX = 480, CY = ground(480) + 12
  const cabin =
    `<rect x="${CX - 105}" y="${f(CY - 105)}" width="210" height="105" fill="${INK}"/>` +
    [18, 40, 62, 84].map((dy) => `<path d="M${CX - 105} ${f(CY - dy)}h210" stroke="${PAPER}" stroke-width="4"/>`).join('') +
    `<path d="M${CX - 125} ${f(CY - 105)}L${CX - 18} ${f(CY - 180)}L${CX + 18} ${f(CY - 180)}L${CX + 125} ${f(CY - 105)}z" fill="${PAPER}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` +
    `<rect x="${CX + 41}" y="${f(CY - 205)}" width="28" height="70" fill="${INK}"/><rect x="${CX + 41}" y="${f(CY - 205)}" width="28" height="12" fill="${PAPER}"/>` +
    `<rect x="${CX - 65}" y="${f(CY - 70)}" width="40" height="70" fill="${INK}"/>` +
    `<rect x="${CX + 5}" y="${f(CY - 84)}" width="60" height="64" fill="${INK}"/><g fill="${ORANGE}" style="animation:c-glow 3s steps(30,end) infinite alternate"><rect x="${CX + 14}" y="${f(CY - 75)}" width="18" height="20"/><rect x="${CX + 38}" y="${f(CY - 75)}" width="18" height="20"/><rect x="${CX + 14}" y="${f(CY - 49)}" width="18" height="20"/><rect x="${CX + 38}" y="${f(CY - 49)}" width="18" height="20"/></g>`
  // The window's light on the snow, in orange rays, and the smoke in curling cut lines.
  let rays = ''
  for (let k = 0; k < 9; k++) rays += `M${f(CX + 10 + k * 7)} ${f(CY + 8)}l${f(-28 - k * 4)} ${f(96 + k * 4)}`
  let smoke = ''
  for (let k = 0; k < 4; k++) smoke += `<path d="M${CX + 49 + k * 4} ${f(CY - 210)}c${-20 + k * 14} -50 ${40 + k * 10} -90 ${20 + k * 18} -150s${50 + k * 8} -90 ${70 + k * 20} -150"/>`
  let flakes = ''
  for (let i = 0; i < 110; i++) flakes += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(2 + rnd() * 2)}"/>`
  return svgDoc({
    css: `@keyframes c-glow{0%{opacity:.75}100%{opacity:1}}@keyframes c-fall{0%{transform:translateY(-${H}px)}100%{transform:translateY(0)}}@keyframes c-drift{0%{transform:translateX(0)}100%{transform:translateX(26px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="${INK}"/>` +
      `<g fill="none" stroke="${PAPER}">${rings}</g><path d="${stars}" stroke="${PAPER}" stroke-width="3" fill="none"/>` +
      `<circle cx="${MOON[0]}" cy="${MOON[1]}" r="85" fill="${PAPER}"/><path d="M${MOON[0] + 40} ${MOON[1] - 70}l30 30M${MOON[0] + 55} ${MOON[1] - 50}l25 25M${MOON[0] + 62} ${MOON[1] - 22}l18 18M${MOON[0] + 62} ${MOON[1] + 8}l12 12" stroke="${INK}" stroke-width="6"/>` +
      `<path d="${edge(hill)}V${H}H0z" fill="${INK}"/><g fill="none" stroke="${PAPER}"><path d="${edge(hill)}" stroke-width="6"/><path d="${edge(hill, -24)}" stroke-width="4"/><path d="${edge(hill, -48)}" stroke-width="3"/></g>${far}` +
      `<path d="${edge(ground)}V${H}H0z" fill="${INK}"/><g fill="none" stroke="${PAPER}">${rules}</g>` +
      `<path d="${rays}" stroke="${ORANGE}" stroke-width="5" fill="none"/>${cabin}` +
      `<g fill="none" stroke="${PAPER}" stroke-width="4" stroke-linecap="round" style="animation:c-drift 9s steps(90,end) infinite alternate">${smoke}</g>${near}` +
      `<g fill="${PAPER}" style="animation:c-fall 30s steps(300,end) infinite"><g>${flakes}</g><g transform="translate(0 ${H})">${flakes}</g></g>`,
  })
}

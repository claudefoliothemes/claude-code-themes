// US Route 66 Live, the still picture: the view down a two-lane road, and one day on the clock is
// the whole drive west. Chicago at dawn (from five), the Midwest (eight), the plains (eleven), New
// Mexico (two), Arizona (four), California at sunset (six), and Santa Monica at night (eight until
// dawn), where the road meets the pier. A green road sign names the place, under a US 66 shield.
// Like Good Vibes, everything time-of-day runs on one 24-hour cycle built to start at noon; the
// render hook swaps that start (CLOCK_MARK) for the local time. Each stretch and its sign show for
// their hours, the sky's colors and the sun's place step about once a minute, and only the stars
// and the wheel's lights use the tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const CLOCK_MARK = '-43200.01s' // noon, replaced at render time; must match build-themes.mjs

// What the sign says in each place, split to fit: twelve characters a row at most. Capitals,
// periods and commas only: the live picture has no other letter shapes.
export const PLACES = [
  ['CHICAGO,', 'ILLINOIS'],
  ['ST. LOUIS,', 'MISSOURI'],
  ['TULSA,', 'OKLAHOMA'],
  ['AMARILLO,', 'TEXAS'],
  ['SANTA FE,', 'NEW MEXICO'],
  ['FLAGSTAFF,', 'ARIZONA'],
  ['BARSTOW,', 'CALIFORNIA'],
  ['SANTA MONICA', 'END OF THE', 'ROAD'],
]
// The hours each place's sign shows from and until (the last runs past midnight).
export const HOURS = [[5, 8], [8, 11], [11, 13], [13, 14], [14, 16], [16, 18], [18, 20], [20, 29]]
// The words on the shield, and on the motel's sign in New Mexico.
export const SHIELD = ['66', 'US', 'MOTEL']
// The hours of each stretch of country: Chicago, the Midwest, the plains, New Mexico, Arizona,
// California, Santa Monica.
const LEGS = [[5, 8], [8, 11], [11, 14], [14, 16], [16, 18], [18, 20], [20, 29]]

// As in the live picture: where the road runs to, how far down the horizon is, and the road's
// left edge, middle line and right edge as how far they stand from that point for each step down.
const VP = 0.27 * W
const HORIZON = 600
const LEFT = -2.0
const MID = -0.45
const RIGHT = 1.1
const DEPTH = 120
const SHORE = 1.6
const SIGN_X = 0.785 * W
const SIGN_TOP = 475
const SQUARE = 2.6

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const plateau = (s) => smooth(0.5, 0.68, s)
const { sin, abs, PI } = Math
// A range of hills or rock along the horizon, from its height above it (in window heights) at
// each spot across from where the road ends.
const ridge = (height, from = -10, to = W + 10) => {
  let d = `M${from} ${HORIZON + 2}`
  for (let x = from; x <= to; x += 8) d += `L${x} ${f(HORIZON - 1000 * height((x - VP) / 1000))}`
  return d + `L${to} ${HORIZON + 2}Z`
}
// A strip of the road between two of its lines, from the horizon to the foot of the window.
const strip = (a, b, from = 0, to = H - HORIZON) => `M${f(VP + a * from)} ${f(HORIZON + from)}L${f(VP + b * from)} ${f(HORIZON + from)}L${f(VP + b * to)} ${f(HORIZON + to)}L${f(VP + a * to)} ${f(HORIZON + to)}Z`
// Things standing beside the road at a few distances, on one side or both: `draw` gets where the
// foot is and how many pixels one eye-height is there.
const beside = (off, apart, draw, sides = [1, -1]) => {
  let out = ''
  for (const side of sides) for (let j = 0; j < 6; j++) {
    const unit = DEPTH / (apart * (j + 0.55))
    if (unit > 150) continue
    out += draw(VP + (side > 0 ? RIGHT + off : LEFT - off) * unit, HORIZON + unit, unit, side)
  }
  return out
}

const pct = (h) => f(((h % 24) / 24) * 100)
// Shown from hour a until hour b (b may pass midnight), hidden otherwise.
const shownBetween = (name, a, b) => {
  if (b <= 24) return `@keyframes ${name}{0%{opacity:0}${pct(a)}%{opacity:1}${f((b / 24) * 100)}%{opacity:0}}`.replace('0%{opacity:0}0%{opacity:1}', '0%{opacity:1}')
  return `@keyframes ${name}{0%{opacity:1}${pct(b)}%{opacity:0}${pct(a)}%{opacity:1}}`
}

export default function scene({ dayLength = 86400, startHour = null } = {}) {
  const rnd = rng(0x6600)
  const start = startHour === null ? CLOCK_MARK : `-${f((startHour / 24) * dayLength)}s`
  const fade = dayLength === 86400 ? 60 : 4 // steps per keyframe interval: about once a minute
  const day = (name, steps) => `animation:${name} ${dayLength}s steps(${steps},end) ${start} infinite`

  const defs =
    `<linearGradient id="rsNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03050f"/><stop offset=".6" stop-color="#0a1229"/></linearGradient>` +
    `<linearGradient id="rsDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a5c"/><stop offset=".6" stop-color="#527fa8"/></linearGradient>` +
    `<linearGradient id="rsDusk" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="#3b2466" stop-opacity="0"/><stop offset=".42" stop-color="#8a3a5c" stop-opacity=".55"/><stop offset=".6" stop-color="#f08a3c" stop-opacity=".95"/></linearGradient>` +
    `<radialGradient id="rsSun"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".7"/><stop offset=".3" stop-color="#ffb45c" stop-opacity=".3"/><stop offset="1" stop-color="#ffb45c" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="rsSign" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c7a4c"/><stop offset="1" stop-color="#075c3a"/></linearGradient>` +
    `<linearGradient id="rsCalm" x1="0" y1="0" x2="1" y2="0"><stop offset=".1" stop-color="#05070d" stop-opacity=".45"/><stop offset=".2" stop-color="#05070d" stop-opacity="0"/><stop offset=".26" stop-color="#05070d" stop-opacity="0"/><stop offset=".41" stop-color="#05070d" stop-opacity=".6"/><stop offset=".72" stop-color="#05070d" stop-opacity=".6"/><stop offset=".86" stop-color="#05070d" stop-opacity="0"/></linearGradient>`

  // The sky: night underneath, the day sky over it while the sun is up, and a band of orange and
  // violet low down around sunrise and sunset.
  const sky =
    `<rect width="${W}" height="${H}" fill="url(#rsNight)"/>` +
    `<rect width="${W}" height="${HORIZON + 4}" fill="url(#rsDay)" style="${day('rs-up', fade)}"/>` +
    `<rect width="${W}" height="${HORIZON + 4}" fill="url(#rsDusk)" style="${day('rs-dusk', fade)}"/>`

  // Stars, out at night, twinkling in two groups; and a thin moon.
  const groups = ['', '']
  for (let i = 0; i < 120; i++) {
    const big = rnd()
    groups[i % 2] += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * (HORIZON - 150))}" r="${f(0.6 + big * big * 1.5)}" opacity="${f(0.35 + big * 0.6)}"/>`
  }
  const stars =
    `<g style="${day('rs-night', fade)}">` +
    groups.map((g, i) => `<g fill="#e6ecff" style="animation:rs-tw ${[2.4, 3.2][i]}s steps(1,end) -${i}s infinite">${g}</g>`).join('') +
    `<circle cx="${f(0.33 * W)}" cy="210" r="26" fill="#e9edf7"/><circle cx="${f(0.33 * W) + 11}" cy="203" r="24" fill="#070c1d"/></g>`

  // The sun: the drive is westward, so it only shows from noon, coming down ahead to set at the
  // end of the road at seven.
  const SUNS = [12, 13, 14, 15, 16, 17, 18, 19]
  const at = (h) => `translate(${f(VP - 20)}px,${f(HORIZON - 20 - sin((PI * (h - 6)) / 13) * 500)}px)`
  const sunFrames =
    `@keyframes rs-sun{0%{opacity:0;transform:${at(12)}}${f(pct(12) - 2)}%{opacity:0;transform:${at(12)}}` +
    SUNS.map((h) => `${pct(h)}%{opacity:1;transform:${at(h)}}`).join('') +
    `${f(pct(19) + 0.2)}%{opacity:0;transform:${at(19)}}100%{opacity:0;transform:${at(19)}}}`
  const sun = `<g style="${day('rs-sun', fade)}"><circle r="190" fill="url(#rsSun)"/><circle r="34" fill="#ffe6b0"/></g>`

  const ground = (color) => `<path d="M-10 ${HORIZON}H${W + 10}V${H}H-10Z" fill="${color}"/>`
  // A pole with two crossbars, and a street lamp on an arm toward the road.
  const pole = (x, y, u) => `<path d="M${f(x)} ${f(y)}v${f(-6.5 * u)}M${f(x - 0.85 * u)} ${f(y - 6 * u)}h${f(1.7 * u)}M${f(x - 0.6 * u)} ${f(y - 5.35 * u)}h${f(1.2 * u)}" stroke-width="${f(Math.max(0.12 * u, 1))}"/>`
  const lampPost = (x, y, u, side) => `<path d="M${f(x)} ${f(y)}v${f(-6.5 * u)}h${f(-side * 1.1 * u)}" stroke-width="${f(Math.max(0.1 * u, 1))}"/><circle cx="${f(x - side * 1.1 * u)}" cy="${f(y - 6.4 * u)}" r="${f(0.22 * u)}" fill="#ffe2a0" stroke="none"/>`
  // A spiky head on a short trunk (yucca), a palm, a pine in tiers, and a Joshua tree.
  const spikes = (x, y, r, n, flat = 1) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * PI * 2, q = i % 2 ? r * 0.5 : r; d += `${i ? 'L' : 'M'}${f(x + q * Math.cos(a))} ${f(y + (q * sin(a)) / flat)}` } return d + 'Z' }
  const yucca = (x, y, u) => `<path d="M${f(x - 0.05 * u)} ${f(y)}h${f(0.1 * u)}v${f(-0.9 * u)}h${f(-0.1 * u)}Z${spikes(x, y - 0.86 * u, 0.62 * u, 13)}"/>`
  const palm = (x, y, u) => `<path d="M${f(x - 0.08 * u)} ${f(y)}h${f(0.16 * u)}v${f(-7.2 * u)}h${f(-0.16 * u)}Z${spikes(x, y - 7.1 * u, 1.7 * u, 11, 1.45)}"/>`
  const pine = (x, y, u) => `<path d="M${f(x - 0.08 * u)} ${f(y)}h${f(0.16 * u)}v${f(-1.2 * u)}h${f(-0.16 * u)}ZM${f(x - 1.3 * u)} ${f(y - 1.1 * u)}L${f(x)} ${f(y - 5.5 * u)}L${f(x + 1.3 * u)} ${f(y - 1.1 * u)}Z"/>`
  const joshua = (x, y, u) => `<path d="M${f(x - 0.14 * u)} ${f(y)}h${f(0.28 * u)}v${f(-2.2 * u)}h${f(-0.28 * u)}Z${spikes(x, y - 2.2 * u, 0.5 * u, 9)}${spikes(x - 0.6 * u, y - 1.45 * u, 0.4 * u, 9)}${spikes(x + 0.57 * u, y - 1.72 * u, 0.42 * u, 9)}"/>`

  // Chicago at dawn: two rows of towers, a few tall ones with masts, lit windows, and street lamps.
  let city = '', windows = ''
  const env = (mx) => 0.3 + Math.exp(-((mx - 0.22) * (mx - 0.22)) / 0.1)
  for (let x = -20; x < W + 20; x += 44) { const tall = 1000 * (0.025 + 0.07 * rnd()) * env((x - VP) / 1000); city += `<rect x="${x + 3}" y="${f(HORIZON - tall)}" width="38" height="${f(tall + 2)}" fill="#2a2b3d"/>` }
  for (let x = -20; x < W + 20; x += 68) {
    const tall = 1000 * (0.03 + 0.11 * rnd()) * env((x - VP) / 1000)
    city += `<rect x="${x + 4}" y="${f(HORIZON - tall)}" width="60" height="${f(tall + 2)}"/>`
    for (let k = 0; k < tall / 26; k++) if (rnd() < 0.6) windows += `<rect x="${f(x + 10 + Math.floor(rnd() * 4) * 13)}" y="${f(HORIZON - tall + 8 + Math.floor(rnd() * (tall / 17)) * 17)}" width="8" height="10"/>`
  }
  const tower = (x, tiers, masts) => tiers.map(([half, top]) => `<rect x="${f(x - half)}" y="${HORIZON - top}" width="${2 * half}" height="${top + 2}"/>`).join('') + masts.map((dx) => `<rect x="${f(x + dx - 1.5)}" y="${HORIZON - tiers[tiers.length - 1][1] - 58}" width="3" height="60"/>`).join('')
  const chicago =
    ground('#231c22') + `<g fill="#12131d">${city}${tower(VP + 170, [[22, 200], [16, 250], [10, 285]], [-6, 6])}${tower(VP + 55, [[17, 150], [14, 235]], [-6, 6])}<path d="M${VP + 295} ${HORIZON}V${HORIZON - 233}L${VP + 325} ${HORIZON - 197}V${HORIZON}Z"/></g>` +
    `<g fill="#f2c56a" opacity=".85">${windows}</g>`
  const chicagoSide = `<g fill="none" stroke="#3c3d44">${beside(0.14, 4, lampPost)}</g>`

  // The Midwest: far hills, the arch, nearer hills, a red barn with a silo, and telephone poles.
  const wires = [[RIGHT + 0.5, 1], [LEFT - 0.5, -1]].map(([s]) => [-0.8, 0.8].map((o) => `<path d="M${VP} ${HORIZON}L${f(VP + (s + o) * 150)} ${f(HORIZON - 5 * 150)}"/>`).join('')).join('')
  const poles = `<g fill="none" stroke="#3a2618">${beside(0.5, 5, pole)}<g stroke-width="1" opacity=".6">${wires}</g></g>`
  const midwest =
    `<path d="${ridge((mx) => 0.028 + 0.02 * sin(mx * 3 + 1) + 0.012 * sin(mx * 7.3 + 2))}" fill="#3f6a5c"/>` +
    `<path d="M${VP + 42} ${HORIZON}Q${VP + 75} ${HORIZON - 132} ${VP + 108} ${HORIZON}" fill="none" stroke="#c6d2dc" stroke-width="7"/>` +
    `<path d="${ridge((mx) => 0.012 + 0.012 * sin(mx * 4.1 + 0.3) + 0.005 * sin(mx * 11 + 1) + 0.007 * abs(sin(mx * 43)) * smooth(0.1, 0.5, sin(mx * 5.2 + 1)))}" fill="#234a1c"/>` +
    `<path d="M${VP - 184} ${HORIZON}v-24l8 -10l8 -5h10l8 5l8 10v24Z" fill="#8a211b"/><rect x="${VP - 165}" y="${HORIZON - 13}" width="10" height="13" fill="#d8d6cd"/>` +
    `<path d="M${VP - 132.5} ${HORIZON}v-36a6.5 6.5 0 0 1 13 0v36Z" fill="#aeb0b8"/>` + ground('#2f5a22')

  // The plains: huge clouds, wheat to a flat horizon, a grain elevator, a water tower, a windmill.
  const cloud = (x, y, s) => `<path d="M${f(x - 0.95 * s)} ${f(y + 0.19 * s)}a${f(0.42 * s)} ${f(0.42 * s)} 0 0 1 ${f(0.25 * s)} ${f(-0.45 * s)}a${f(0.62 * s)} ${f(0.62 * s)} 0 0 1 ${f(1.2 * s)} ${f(-0.1 * s)}a${f(0.45 * s)} ${f(0.45 * s)} 0 0 1 ${f(0.45 * s)} ${f(0.55 * s)}Z"/>`
  let blades = ''
  for (let i = 0; i < 16; i++) blades += `<path d="M${f(0.94 * W)} ${HORIZON - 158}l${f(27 * Math.cos((i / 16) * PI * 2))} ${f(27 * sin((i / 16) * PI * 2))}"/>`
  const plains =
    `<g fill="#dfe3ea" opacity=".9">${cloud(0.19 * W, 300, 170)}${cloud(0.93 * W, 200, 140)}${cloud(0.6 * W, 340, 210)}</g>` + ground('#7a6424') +
    `<g fill="#c9c7bd"><rect x="${VP - 182}" y="${HORIZON - 58}" width="40" height="60"/><rect x="${VP - 180}" y="${HORIZON - 68}" width="36" height="12"/><rect x="${VP - 141}" y="${HORIZON - 90}" width="18" height="92"/></g>` +
    `<g fill="#d0d4d8"><ellipse cx="${VP + 70}" cy="${HORIZON - 62}" rx="17" ry="11"/><path d="M${VP + 56} ${HORIZON}l8 -54h3l-8 54ZM${VP + 84} ${HORIZON}l-8 -54h-3l8 54ZM${VP + 68.5} ${HORIZON}v-54h3v54Z"/></g>` +
    `<g fill="none" stroke="#868a90" stroke-width="2.6"><path d="M${f(0.94 * W - 13)} ${HORIZON}L${f(0.94 * W)} ${HORIZON - 155}L${f(0.94 * W + 13)} ${HORIZON}"/>${blades}</g><path d="M${f(0.94 * W)} ${HORIZON - 158}l46 -8v16Z" fill="#868a90"/>`

  // New Mexico: a far blue range, red mesas, an adobe house, a roadside motel, and yucca.
  const mesaTop = (mx) => (0.015 + 0.075 * plateau(sin(mx * 1.9 + 0.4)) + 0.04 * plateau(sin(mx * 4.7 + 2.6))) * (0.25 + 0.75 * smooth(0.06, 0.3, abs(mx)))
  const MX = f(0.948 * W)
  let doors = ''
  for (let i = -4; i < 4; i++) doors += `<rect x="${f(0.948 * W + i * 15.5)}" y="${HORIZON - 14}" width="4.4" height="14"/>`
  const newMexico =
    `<path d="${ridge((mx) => 0.03 + 0.022 * abs(sin(mx * 2.1 + 0.5)) + 0.008 * sin(mx * 6 + 1))}" fill="#4a4a70"/>` +
    `<path d="${ridge(mesaTop)}" fill="#7c3a24"/>` + ground('#703a22') +
    `<g fill="#a36e44"><rect x="${VP - 170}" y="${HORIZON - 22}" width="60" height="24"/><rect x="${VP - 162}" y="${HORIZON - 34}" width="28" height="14"/></g><rect x="${VP - 131.5}" y="${HORIZON - 12}" width="7" height="12" fill="#1a7a7c"/>` +
    `<rect x="${f(0.948 * W - 62)}" y="${HORIZON - 21}" width="124" height="21" fill="#c4c1b3"/><rect x="${f(0.948 * W - 62)}" y="${HORIZON - 21}" width="124" height="4" fill="#8c2a20"/><g fill="#1a7f84">${doors}</g>` +
    `<rect x="${f(0.948 * W - 2.2)}" y="${HORIZON - 170}" width="4.4" height="170" fill="#6a6c70"/><rect x="${f(0.948 * W - 60)}" y="${HORIZON - 208}" width="120" height="40" fill="#167a80"/>` +
    `<text x="${MX}" y="${HORIZON - 178}" font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-weight="700" font-size="30" letter-spacing="2" text-anchor="middle" fill="#f6f2e6">MOTEL</text>` +
    `<path d="M${f(0.948 * W - 30)} ${HORIZON - 243}l30 15l30 -15v11l-30 15l-30 -15Z" fill="#f0bd35"/>`
  const newMexicoSide = `<g fill="#5a7045">${beside(0.7, 3, yucca)}</g>`

  // Arizona: a far peak with snow on it, red buttes, a dark line of pines, and pines by the road.
  const peakTop = (mx) => 0.135 * Math.max(1 - abs(mx - 0.1) / 0.21, 0) + 0.01 * sin((mx - 0.1) * 41) + 0.005 * sin((mx - 0.1) * 97 + 1)
  const butteTop = (mx) => 0.012 + (0.12 * plateau(sin(mx * 2.9 + 1)) + 0.07 * plateau(sin(mx * 6.3 + 0.2))) * (0.3 + 0.7 * smooth(0.1, 0.3, abs(mx)))
  const arizona =
    `<path d="${ridge(peakTop, VP - 120, VP + 320)}" fill="#55607f"/><path d="M${VP + 60} ${HORIZON - 95}L${VP + 100} ${HORIZON - 137}L${VP + 140} ${HORIZON - 95}l-14 8l-12 -6l-14 9l-13 -7l-13 6Z" fill="#e6ebf2"/>` +
    `<path d="${ridge(butteTop)}" fill="#96421f"/>` +
    `<path d="${ridge((mx) => (0.01 + 0.014 * abs(sin(mx * 95)) * (0.5 + 0.5 * sin(mx * 13 + 2))) * (smooth(-0.05, -0.12, mx) + smooth(0.25, 0.4, mx)))}" fill="#0f2a16"/>` + ground('#7a3e24')
  const arizonaSide = `<g fill="#12331c">${beside(0.9, 2.5, pine)}</g>`

  // California at sunset: the bare ranges of the Mojave in silhouette, and Joshua trees.
  const california =
    `<path d="${ridge((mx) => (0.035 + 0.04 * abs(sin(mx * 2.6 + 0.9)) + 0.014 * abs(sin(mx * 7.7 + 2))) * (0.4 + 0.6 * smooth(0.02, 0.25, abs(mx))))}" fill="#3a2a3a"/>` +
    `<path d="${ridge((mx) => 0.01 + 0.022 * abs(sin(mx * 4.3 + 2.2)) * smooth(0.05, 0.3, abs(mx)) + 0.006 * sin(mx * 15))}" fill="#1d1414"/>` + ground('#2a1c18')
  const californiaSide = `<g fill="#0c0b0a">${beside(0.9, 3.5, joshua)}</g>`

  // Santa Monica at night: the sea, the coast's lights, the pier's sheds, a roller coaster, and
  // the Ferris wheel, its bulbs lit in three sets that take turns.
  const WX = VP - 95, WY = HORIZON - 120
  const sets = ['', '', '']
  let spokes = ''
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2
    spokes += `<path d="M${WX} ${WY}l${f(88 * Math.cos(a))} ${f(88 * sin(a))}"/>`
    for (let k = 1; k < 7; k++) sets[(i + k) % 3] += `<circle cx="${f(WX + (k + 0.5) * 12.6 * Math.cos(a))}" cy="${f(WY + (k + 0.5) * 12.6 * sin(a))}" r="2.6"/>`
  }
  let coast = '', track = `M${WX - 200} ${HORIZON - 20}`
  for (let i = 0; i < 70; i++) coast += `<rect x="${f(VP + 160 + rnd() * (W - VP - 160))}" y="${f(HORIZON - 4 - rnd() * 30)}" width="4" height="4"/>`
  for (let x = -200; x <= 100; x += 6) track += `L${WX + x} ${f(HORIZON - 1000 * (0.02 + 0.034 * abs(sin((x / 1000) * 21 + 0.4)) * smooth(-0.2, -0.12, x / 1000) * smooth(0.1, 0.03, x / 1000)))}`
  let panes = ''
  for (let x = 12; x < 128; x += 6) panes += `<rect x="${VP + x}" y="${HORIZON - 11}" width="3.6" height="6"/>`
  const santaMonica =
    `<path d="${ridge((mx) => (mx > 0.16 ? 0.012 + 0.03 * smooth(0.25, 1.1, mx) * (1 + 0.25 * sin(mx * 9)) : 0), VP + 160)}" fill="#07080f"/><g fill="#f2c877" opacity=".8">${coast}</g>` +
    `<path d="M${VP + 8} ${HORIZON}v-16h18v-10h15v10h15v-10h15v10h15v-10h15v10h15v-10h14v26Z" fill="#0d0d15"/><g fill="#f5c26a">${panes}</g>` +
    `<path d="${track}" fill="none" stroke="#1c1c26" stroke-width="3"/><path d="${track}" fill="none" stroke="#f2a24a" stroke-width="5" stroke-dasharray="2.5 4.5"/>` +
    `<g fill="none" stroke="#20202c" stroke-width="2"><circle cx="${WX}" cy="${WY}" r="88"/><circle cx="${WX}" cy="${WY}" r="70"/>${spokes}<path d="M${WX - 45} ${HORIZON}L${WX} ${WY}L${WX + 45} ${HORIZON}" stroke-width="4"/></g>` +
    `<circle cx="${WX}" cy="${WY}" r="88" fill="none" stroke="#f3ead8" stroke-width="5" stroke-dasharray="6 7.8"/>` +
    sets.map((dots, i) => `<g fill="${['#ff4f86', '#3fd6ff', '#ffc94f'][i]}" style="animation:rs-chase 1.8s steps(1,end) -${f(i * 0.6)}s infinite">${dots}</g>`).join('') + `<circle cx="${WX}" cy="${WY}" r="7" fill="#fff"/>` +
    ground('#0d0d10') + `<path d="M-10 ${HORIZON}H${W + 10}V${f(HORIZON + DEPTH / SHORE)}H-10Z" fill="#061523"/><path d="M-10 ${f(HORIZON + DEPTH / SHORE)}H${W + 10}" stroke="#c9d2d8" stroke-opacity=".35" stroke-width="3"/>`
  const pier = `<path d="${strip(LEFT, RIGHT, 0, DEPTH / SHORE)}" fill="#5a3c22"/><path d="${strip(LEFT - 0.1, LEFT, 0, DEPTH / SHORE)}${strip(RIGHT, RIGHT + 0.1, 0, DEPTH / SHORE)}" fill="#f0b860"/>`
  const santaMonicaSide = `<g fill="#0a120c">${beside(0.45, 4, palm, [1])}</g>`

  // The road, common to every stretch: tarmac, a white line down each edge, yellow dashes.
  let dashes = ''
  for (let k = 0; k < 14; k++) dashes += `<path d="${strip(MID - 0.03, MID + 0.03, DEPTH / (k + 0.75), DEPTH / (k + 0.3))}"/>`
  const roadway =
    `<path d="${strip(LEFT, RIGHT)}" fill="#15161a"/><g fill="#a9adb0"><path d="${strip(LEFT + 0.17, LEFT + 0.23)}"/><path d="${strip(RIGHT - 0.23, RIGHT - 0.17)}"/></g><g fill="#d0a634">${dashes}</g>`

  const legArt = [[chicago, chicagoSide], [midwest, poles], [plains, poles], [newMexico, newMexicoSide], [arizona, arizonaSide], [california, californiaSide], [santaMonica, pier + santaMonicaSide]]
  const backs = legArt.map(([back], i) => `<g style="${day(`rs-l${i}`, 1)}">${back}</g>`).join('')
  const sides = legArt.map(([, side], i) => `<g style="${day(`rs-l${i}`, 1)}">${side}</g>`).join('')

  // The sign: two posts, a green panel with a white line round it, and the route shield on top.
  const half = 62 * SQUARE
  const top = SIGN_TOP - 3 * SQUARE
  const tall = 62 * SQUARE
  const FONT = `font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle"`
  const SX = SIGN_X + half - 42, ST = top - 75
  const shield = `M${f(SX - 32)} ${f(ST)}q16 12 32 0q16 12 32 0v30q0 26 -32 40q-32 -14 -32 -40Z`
  const signBack =
    `<ellipse cx="${SIGN_X}" cy="802" rx="150" ry="7" fill="#000" opacity=".3"/>` +
    [-110, 110].map((dx) => `<rect x="${f(SIGN_X + dx - 5)}" y="${f(top + 20)}" width="10" height="${f(800 - top - 20)}" fill="#8d9296"/>`).join('') +
    `<rect x="${f(SIGN_X - half)}" y="${f(top)}" width="${f(2 * half)}" height="${f(tall)}" rx="12" fill="url(#rsSign)"/>` +
    `<rect x="${f(SIGN_X - half + 6)}" y="${f(top + 6)}" width="${f(2 * half - 12)}" height="${f(tall - 12)}" rx="8" fill="none" stroke="#f4f6f3" stroke-width="3"/>` +
    `<path d="${shield}" fill="#f4f4f0" stroke="#08080a" stroke-width="5" stroke-linejoin="round"/>` +
    `<text x="${f(SX)}" y="${f(ST + 21)}" ${FONT} font-size="13" fill="#08080a">US</text><text x="${f(SX)}" y="${f(ST + 52)}" ${FONT} font-size="33" fill="#08080a">66</text>`
  const rows = (lines) => {
    const shift = Math.floor((4 - lines.length) * 6.5)
    return lines.map((line, k) => `<text x="${SIGN_X}" y="${f(SIGN_TOP + (12.6 + 13 * k + shift) * SQUARE)}">${line}</text>`).join('')
  }
  const places = PLACES.map((lines, n) => `<g ${FONT} fill="#f4f6f3" font-size="34" letter-spacing="1" style="${day(`rs-p${n}`, 1)}">${rows(lines)}</g>`).join('')

  const css =
    `@keyframes rs-up{0%{opacity:0}21%{opacity:0}30%{opacity:1}72%{opacity:1}82%{opacity:0}100%{opacity:0}}` +
    `@keyframes rs-night{0%{opacity:1}21%{opacity:1}30%{opacity:0}72%{opacity:0}82%{opacity:1}100%{opacity:1}}` +
    `@keyframes rs-dusk{0%{opacity:0}19%{opacity:0}25.5%{opacity:1}32%{opacity:0}68%{opacity:0}77%{opacity:1}84%{opacity:0}100%{opacity:0}}` +
    sunFrames +
    LEGS.map(([a, b], i) => shownBetween(`rs-l${i}`, a, b)).join('') +
    HOURS.map(([a, b], n) => shownBetween(`rs-p${n}`, a, b)).join('') +
    `@keyframes rs-tw{0%{opacity:1}50%{opacity:.25}}@keyframes rs-chase{0%{opacity:1}34%{opacity:.25}}`

  return svgDoc({
    defs,
    css,
    body: sky + stars + sun + backs + roadway + sides + `<rect width="${W}" height="${H}" fill="url(#rsCalm)"/>` + signBack + places,
  })
}

// Open Road Live, the still picture: a two-lane highway running away across a desert plain to
// far mountains, seen from the road, with a green highway sign on two posts beside it. The sign
// carries a short line of encouragement that changes every hour, under a small plate with a
// greeting for the time of day. The sky follows the clock: dawn colors in the morning, a clear
// day, a long sunset, and stars at night, when the road is lit as if by headlights.
// Like Good Vibes, everything time-of-day runs on one 24-hour cycle built to start at noon; the
// render hook swaps that start (CLOCK_MARK) for the local time. The words switch once an hour and
// the sky's colors and the sun's place about once a minute; only the stars use the tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const CLOCK_MARK = '-43200.01s' // noon, replaced at render time; must match build-themes.mjs

// One line per hour, 0:00 to 23:00, split to fit the sign: twelve characters a row at most, four
// rows at most. Original lines, so nothing is misattributed. Only encouragement: no telling
// people to rest, sleep, eat, stretch or step away, which reads as nagging. Capitals, periods,
// commas and question marks only: the live picture has no other letter shapes.
export const QUOTES = [
  ['QUIET ROAD,', 'CLEAR HEAD.', 'KEEP GOING.'],
  ['THE ROAD IS', 'ALL YOURS', 'TONIGHT.'],
  ['HEADLIGHTS', 'SHOW ENOUGH', 'FOR THE NEXT', 'STEP.'],
  ['LONG HAUL,', 'STRONG', 'FINISH.'],
  ['DAWN IS JUST', 'OVER THE', 'NEXT HILL.'],
  ['FIRST ONE ON', 'THE ROAD', 'TODAY. NICE.'],
  ['FRESH TANK,', 'FRESH START.'],
  ['PICK A LANE', 'AND BUILD', 'SOMETHING.'],
  ['GOOD WORK', 'AHEAD.'],
  ['EVERY COMMIT', 'IS A MILE', 'MARKER.'],
  ['YOU ARE', 'MAKING', 'GOOD TIME.'],
  ['MERGE WITH', 'CONFIDENCE.'],
  ['HALFWAY', 'THERE AND', 'ROLLING.'],
  ['ROUGH PATCH?', 'YOU HAVE', 'THE TREAD', 'FOR IT.'],
  ['DETOURS', 'STILL GET', 'YOU THERE.'],
  ['NO LIMIT ON', 'GOOD IDEAS.'],
  ['THE NEXT', 'FIX IS JUST', 'UP THE ROAD.'],
  ['SUNSET LOOKS', 'GOOD ON A', 'DAY OF WORK.'],
  ['THAT WAS A', 'LOT OF ROAD.', 'WELL DRIVEN.'],
  ['WHAT YOU', 'BUILT TODAY', 'STILL RUNS.'],
  ['STEADY', 'WHEELS WIN', 'LONG TRIPS.'],
  ['NIGHT SKY,', 'OPEN ROAD,', 'BIG IDEAS.'],
  ['YOUR WORK', 'TRAVELS', 'FARTHER THAN', 'YOU THINK.'],
  ['ONE MORE', 'MILE OF', 'GOOD CODE.'],
]
// The greeting on the small plate, and the hours it shows from and until (the last runs past midnight).
export const GREETINGS = [['GOOD MORNING', 5, 12], ['GOOD AFTERNOON', 12, 17], ['GOOD EVENING', 17, 21], ['NIGHT DRIVE', 21, 29]]

// As in the live picture: where the road runs to (a share of the width), how far down the
// horizon is, and the road's left edge, middle line and right edge as how far they stand from
// that point for each step down from the horizon.
const VP = 0.27 * W
const HORIZON = 600
const LEFT = -2.0
const MID = -0.45
const RIGHT = 1.1
// How far down from the horizon a spot a given way along the road lies, in pixels.
const DEPTH = 120
// The sign: its middle, the top of its words, and the size of one square of a letter.
const SIGN_X = 0.785 * W
const SIGN_TOP = 475
const SQUARE = 2.6

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const plateau = (s) => smooth(0.5, 0.68, s)
// The two ranges, as heights above the horizon in window heights; `mx` is how far across from
// where the road ends, also in window heights. The far one dips where the road goes through.
const far = (mx) => (0.045 + 0.042 * Math.abs(Math.sin(mx * 2.3 + 0.7)) + 0.024 * Math.abs(Math.sin(mx * 5.3 + 2.1)) + 0.007 * Math.sin(mx * 13 + 1)) * (0.45 + 0.55 * smooth(0.02, 0.3, Math.abs(mx)))
const mesa = (mx) => (0.012 + 0.07 * plateau(Math.sin(mx * 1.9 + 0.4)) + 0.04 * plateau(Math.sin(mx * 4.7 + 2.6))) * (0.2 + 0.8 * smooth(0.08, 0.35, Math.abs(mx)))
const ridge = (height) => {
  let d = `M-10 ${HORIZON + 2}`
  for (let x = -10; x <= W + 10; x += 8) d += `L${x} ${f(HORIZON - 1000 * height((x - VP) / 1000))}`
  return d + `L${W + 10} ${HORIZON + 2}Z`
}
// A strip of the road between two of its lines, from the horizon to the foot of the window.
const strip = (a, b, from = 0, to = H - HORIZON) => `M${f(VP + a * from)} ${f(HORIZON + from)}L${f(VP + b * from)} ${f(HORIZON + from)}L${f(VP + b * to)} ${f(HORIZON + to)}L${f(VP + a * to)} ${f(HORIZON + to)}Z`

const pct = (h) => f(((h % 24) / 24) * 100)
// Shown from hour a until hour b (b may pass midnight), hidden otherwise.
const shownBetween = (name, a, b) => {
  if (b <= 24) return `@keyframes ${name}{0%{opacity:0}${pct(a)}%{opacity:1}${f((b / 24) * 100)}%{opacity:0}}`.replace('0%{opacity:0}0%{opacity:1}', '0%{opacity:1}')
  return `@keyframes ${name}{0%{opacity:1}${pct(b)}%{opacity:0}${pct(a)}%{opacity:1}}`
}

export default function scene({ dayLength = 86400, startHour = null } = {}) {
  const rnd = rng(0x0a2d)
  const start = startHour === null ? CLOCK_MARK : `-${f((startHour / 24) * dayLength)}s`
  const fade = dayLength === 86400 ? 60 : 4 // steps per keyframe interval: about once a minute
  const day = (name, steps) => `animation:${name} ${dayLength}s steps(${steps},end) ${start} infinite`

  const defs =
    `<linearGradient id="orNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03050f"/><stop offset=".6" stop-color="#0a1229"/></linearGradient>` +
    `<linearGradient id="orDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a5c"/><stop offset=".6" stop-color="#527fa8"/></linearGradient>` +
    `<linearGradient id="orDusk" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="#3b2466" stop-opacity="0"/><stop offset=".42" stop-color="#8a3a5c" stop-opacity=".55"/><stop offset=".6" stop-color="#f08a3c" stop-opacity=".95"/></linearGradient>` +
    `<radialGradient id="orSun"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".7"/><stop offset=".3" stop-color="#ffb45c" stop-opacity=".3"/><stop offset="1" stop-color="#ffb45c" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="orBeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff0c8" stop-opacity=".34"/><stop offset=".6" stop-color="#fff0c8" stop-opacity=".1"/><stop offset="1" stop-color="#fff0c8" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="orSign" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c7a4c"/><stop offset="1" stop-color="#075c3a"/></linearGradient>` +
    `<linearGradient id="orCalm" x1="0" y1="0" x2="1" y2="0"><stop offset=".1" stop-color="#05070d" stop-opacity=".45"/><stop offset=".2" stop-color="#05070d" stop-opacity="0"/><stop offset=".26" stop-color="#05070d" stop-opacity="0"/><stop offset=".41" stop-color="#05070d" stop-opacity=".6"/><stop offset=".72" stop-color="#05070d" stop-opacity=".6"/><stop offset=".86" stop-color="#05070d" stop-opacity="0"/></linearGradient>`

  // The sky: night underneath, the day sky over it while the sun is up, and a band of orange and
  // violet low down around sunrise and sunset.
  const sky =
    `<rect width="${W}" height="${H}" fill="url(#orNight)"/>` +
    `<rect width="${W}" height="${HORIZON + 4}" fill="url(#orDay)" style="${day('or-up', fade)}"/>` +
    `<rect width="${W}" height="${HORIZON + 4}" fill="url(#orDusk)" style="${day('or-dusk', fade)}"/>`

  // Stars, out at night, twinkling in two groups; and a pale moon.
  const groups = ['', '']
  for (let i = 0; i < 130; i++) {
    const big = rnd()
    groups[i % 2] += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * (HORIZON - 70))}" r="${f(0.6 + big * big * 1.5)}" opacity="${f(0.35 + big * 0.6)}"/>`
  }
  const stars =
    `<g style="${day('or-night', fade)}">` +
    groups.map((g, i) => `<g fill="#e6ecff" style="animation:or-tw ${[2.4, 3.2][i]}s steps(1,end) -${i}s infinite">${g}</g>`).join('') +
    `<circle cx="${f(0.2 * W)}" cy="150" r="26" fill="#e9edf7"/><circle cx="${f(0.2 * W) + 11}" cy="143" r="24" fill="#070c1d"/></g>`

  // The sun: across the sky from six until seven in the evening, as the live picture has it.
  const HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]
  const at = (h) => { const way = (h - 6) / 13; return `translate(${f((0.1 + 0.82 * way) * W)}px,${f(HORIZON - 20 - Math.sin(Math.PI * way) * 460)}px)` }
  const sunFrames =
    `@keyframes or-sun{0%{opacity:0;transform:${at(6)}}${f(pct(6) - 0.2)}%{opacity:0;transform:${at(6)}}` +
    HOURS.map((h) => `${pct(h)}%{opacity:1;transform:${at(h)}}`).join('') +
    `${f(pct(19) + 0.2)}%{opacity:0;transform:${at(19)}}100%{opacity:0;transform:${at(19)}}}`
  const sun = `<g style="${day('or-sun', fade)}"><circle r="190" fill="url(#orSun)"/><circle r="34" fill="#ffe6b0"/></g>`

  // The land in daylight, and the same shapes again in night colors over it after dark.
  const farPath = ridge(far)
  const mesaPath = ridge(mesa)
  const ground = `M-10 ${HORIZON}H${W + 10}V${H}H-10Z`
  const road = strip(LEFT, RIGHT)
  const land = (c) =>
    `<path d="${farPath}" fill="${c[0]}"/><path d="${mesaPath}" fill="${c[1]}"/><path d="${ground}" fill="${c[2]}"/><path d="${road}" fill="${c[3]}"/>`
  // Brush on the plain: small dark tufts, bigger toward the foot of the window.
  let brush = ''
  for (let i = 0; i < 90; i++) {
    const down = 12 + rnd() * rnd() * 380
    const s = rnd() < 0.5 ? LEFT - 0.2 - rnd() * 5 : RIGHT + 0.2 + rnd() * 4.5
    const x = VP + s * down
    if (x < -20 || x > W + 20) continue
    brush += `<ellipse cx="${f(x)}" cy="${f(HORIZON + down)}" rx="${f(2 + down * 0.035)}" ry="${f(1 + down * 0.012)}"/>`
  }
  // The road's paint: a white line down each edge and yellow dashes down the middle.
  let dashes = ''
  for (let k = 0; k < 14; k++) dashes += `<path d="${strip(MID - 0.03, MID + 0.03, DEPTH / (k + 0.75), DEPTH / (k + 0.3))}"/>`
  const paint =
    `<g fill="#d9dde0"><path d="${strip(LEFT + 0.17, LEFT + 0.23)}"/><path d="${strip(RIGHT - 0.23, RIGHT - 0.17)}"/></g><g fill="#e8b93a">${dashes}</g>`
  // Marker posts down both shoulders, each with a small reflector.
  let posts = ''
  for (const z of [0.8, 1.7, 3.2, 6, 11].slice(0, 3)) {
    const down = DEPTH / z
    for (const s of [RIGHT + 0.14, LEFT - 0.14]) {
      const x = VP + s * down
      posts += `<rect x="${f(x - 0.035 * down)}" y="${f(HORIZON + 0.14 * down)}" width="${f(0.07 * down)}" height="${f(0.86 * down)}" fill="#c9ccd0"/><rect x="${f(x - 0.035 * down)}" y="${f(HORIZON + 0.2 * down)}" width="${f(0.07 * down)}" height="${f(0.13 * down)}" fill="#f0a83a"/>`
    }
  }
  const nightLand =
    `<g style="${day('or-night', fade)}">${land(['#070b18', '#05070f', '#080a12', '#06070b'])}` +
    `<g opacity=".4">${paint}</g><path d="${strip(-0.75, 0.95)}" fill="url(#orBeam)"/></g>`

  // The sign: two posts, a green panel with a white line round it, and a small plate above.
  const half = 62 * SQUARE
  const top = SIGN_TOP - 3 * SQUARE
  const tall = 62 * SQUARE
  const plateW = 140 * 1.5
  const plateX = SIGN_X + half - plateW
  const FONT = `font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle" fill="#f4f6f3"`
  const signBack =
    `<ellipse cx="${SIGN_X}" cy="802" rx="150" ry="7" fill="#000" opacity=".3"/>` +
    [-110, 110].map((dx) => `<rect x="${f(SIGN_X + dx - 5)}" y="${f(top + 20)}" width="10" height="${f(800 - top - 20)}" fill="#8d9296"/>`).join('') +
    `<rect x="${f(plateX)}" y="${f(top - 30)}" width="${plateW}" height="28" rx="5" fill="url(#orSign)" stroke="#f4f6f3" stroke-width="2"/>` +
    `<rect x="${f(SIGN_X - half)}" y="${f(top)}" width="${f(2 * half)}" height="${f(tall)}" rx="12" fill="url(#orSign)"/>` +
    `<rect x="${f(SIGN_X - half + 6)}" y="${f(top + 6)}" width="${f(2 * half - 12)}" height="${f(tall - 12)}" rx="8" fill="none" stroke="#f4f6f3" stroke-width="3"/>`
  const greetings = GREETINGS.map(([text], i) =>
    `<text x="${f(plateX + plateW / 2)}" y="${f(top - 10)}" ${FONT} font-size="17" letter-spacing="1.5" style="${day(`or-g${i}`, 1)}">${text}</text>`).join('')
  // A line's rows sit in the middle of the panel, as the live picture sets them.
  const rows = (lines) => {
    const shift = Math.floor((4 - lines.length) * 6.5)
    return lines.map((line, k) => `<text x="${SIGN_X}" y="${f(SIGN_TOP + (12.6 + 13 * k + shift) * SQUARE)}">${line}</text>`).join('')
  }
  const quotes = QUOTES.map((lines, h) => `<g ${FONT} font-size="34" letter-spacing="1" style="${day(`or-q${h}`, 1)}">${rows(lines)}</g>`).join('')

  const css =
    `@keyframes or-up{0%{opacity:0}21%{opacity:0}30%{opacity:1}72%{opacity:1}82%{opacity:0}100%{opacity:0}}` +
    `@keyframes or-night{0%{opacity:1}21%{opacity:1}30%{opacity:0}72%{opacity:0}82%{opacity:1}100%{opacity:1}}` +
    `@keyframes or-dusk{0%{opacity:0}19%{opacity:0}25.5%{opacity:1}32%{opacity:0}68%{opacity:0}77%{opacity:1}84%{opacity:0}100%{opacity:0}}` +
    sunFrames +
    GREETINGS.map(([, a, b], i) => shownBetween(`or-g${i}`, a, b)).join('') +
    QUOTES.map((_, h) => shownBetween(`or-q${h}`, h, h + 1)).join('') +
    `@keyframes or-tw{0%{opacity:1}50%{opacity:.25}}`

  return svgDoc({
    defs,
    css,
    body:
      sky + stars + sun +
      land(['#4a3a4e', '#5c3326', '#6a4126', '#1c1d21']) + `<g fill="#3c2616">${brush}</g>` + paint + posts + nightLand +
      `<rect width="${W}" height="${H}" fill="url(#orCalm)"/>` + signBack + greetings + quotes,
  })
}

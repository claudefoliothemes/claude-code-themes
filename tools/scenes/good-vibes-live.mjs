// Good Vibes Live, the still picture: a seventies wall in deep plum. A ribbon of five stripes
// (pink, orange, mustard, cream, teal) comes down the left of the chat, rounds a corner, and runs
// along the foot of the window; a sun of rings sits in the top right corner; daisies stand beside
// them; and to the right of the chat a short line of encouragement in thick letters with a
// stacked shadow changes every hour, under a greeting for the time of day.
// Like Good Vibes, everything time-of-day runs on one 24-hour cycle built to start at noon; the
// render hook swaps that start (CLOCK_MARK) for the local time. The words switch once an hour and
// the wall's color once a minute; only the sparkles use the tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const CLOCK_MARK = '-43200.01s' // noon, replaced at render time; must match build-themes.mjs

// One line per hour, 0:00 to 23:00, split to fit: twelve characters a row at most, four rows at
// most. Original lines, so nothing is misattributed. Only encouragement: no telling people to
// rest, sleep, eat, stretch or step away, which reads as nagging. Capitals, periods and commas
// only: the live picture has no other letter shapes, and < > & would break the SVG.
export const QUOTES = [
  ['MIDNIGHT', 'IDEAS HIT', 'DIFFERENT.'],
  ['STILL HERE.', 'STILL GOOD', 'AT THIS.'],
  ['YOU AND THE', 'CURSOR MAKE', 'A GOOD TEAM.'],
  ['BRAVE HOUR', 'TO BUILD', 'SOMETHING.'],
  ['FIRST LIGHT', 'IS ON ITS', 'WAY. SO ARE', 'YOU.'],
  ['YOU BEAT', 'THE SUN UP.', 'NICE WORK.'],
  ['NEW DAY,', 'NEW CHANCE', 'TO MAKE IT', 'WORK.'],
  ['TODAY HAS', 'YOUR NAME', 'ON IT.'],
  ['START MESSY.', 'FIX IT AS', 'YOU GO.'],
  ['YOU KNOW', 'MORE THAN', 'YOU THINK.'],
  ['GOOD WORK', 'IS HAPPENING', 'RIGHT HERE.'],
  ['THE TRICKY', 'PART IS NO', 'MATCH FOR', 'YOU.'],
  ['HIGH NOON', 'AND YOU ARE', 'SHINING.'],
  ['KEEP THE', 'GOOD STUFF', 'COMING.'],
  ['ASK THE', 'QUESTION.', 'IT IS A', 'GOOD ONE.'],
  ['YOU MAKE', 'HARD THINGS', 'LOOK DOABLE.'],
  ['THE FIX IS', 'CLOSER THAN', 'IT LOOKS.'],
  ['GOLDEN HOUR.', 'GOLDEN WORK.'],
  ['SOMETHING', 'WORKS NOW', 'THAT DID NOT', 'BEFORE.'],
  ['YOUR IDEAS', 'ARE WORTH', 'THE EFFORT.'],
  ['CURIOSITY', 'LOOKS GOOD', 'ON YOU.'],
  ['NIGHT MODE', 'IS ON. SO', 'ARE YOU.'],
  ['STARS ARE', 'OUT. SO IS', 'YOUR BEST', 'THINKING.'],
  ['MAKE IT', 'WEIRD. MAKE', 'IT YOURS.'],
]
// The greeting, and the hours it shows from and until (the last runs past midnight).
export const GREETINGS = [['GOOD MORNING', 5, 12], ['GOOD AFTERNOON', 12, 17], ['GOOD EVENING', 17, 21], ['LATE NIGHT', 21, 29]]

const PINK = '#d64f78', ORANGE = '#e3662a', MUSTARD = '#eaad38', CREAM = '#f5e6c2', TEAL = '#2a998c'
const STRIPES = [PINK, ORANGE, MUSTARD, CREAM, TEAL]

// The ribbon's middle line, as the live picture has it: down at RIBBON_X, round a corner of
// radius BEND, along FLOOR, and up a little toward the right edge. Lengths are in pixels here
// and in window heights (a thousandth of them) where the sway is worked out.
const RIBBON_X = 0.2275 * W
const BEND = 160
const FLOOR = 925
const STRIPE = 28
const RISE_AT = 0.82 * W
const RISE = 1.9
const CORNER_X = RIBBON_X + BEND
const CORNER_Y = FLOOR - BEND
const sway = (s) => 0.011 * Math.sin(s * 7.5) + 0.005 * Math.sin(s * 17)

// Points along a line that keeps `off` pixels from the ribbon's middle, toward the corner's center.
const along = (off) => {
  const pts = []
  for (let y = -30; y < CORNER_Y; y += 12) pts.push([RIBBON_X + off - 1000 * sway(y / 1000), y])
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2)
    const reach = BEND - off + 1000 * sway(CORNER_Y / 1000 + (BEND / 1000) * a)
    pts.push([CORNER_X - reach * Math.cos(a), CORNER_Y + reach * Math.sin(a)])
  }
  for (let x = CORNER_X + 14; x <= W + 30; x += 14) {
    const m = Math.max(x - RISE_AT, 0) / 1000
    const slope = 2 * RISE * m
    const norm = Math.hypot(1, slope)
    const push = off - 1000 * sway(CORNER_Y / 1000 + (BEND / 1000) * (Math.PI / 2) + (x - CORNER_X) / 1000)
    pts.push([x - (slope / norm) * push, FLOOR - 1000 * RISE * m * m - push / norm])
  }
  return 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')
}

const pct = (h) => f(((h % 24) / 24) * 100)
// Shown from hour a until hour b (b may pass midnight), hidden otherwise.
const shownBetween = (name, a, b) => {
  if (b <= 24) return `@keyframes ${name}{0%{opacity:0}${pct(a)}%{opacity:1}${f((b / 24) * 100)}%{opacity:0}}`.replace('0%{opacity:0}0%{opacity:1}', '0%{opacity:1}')
  return `@keyframes ${name}{0%{opacity:1}${pct(b)}%{opacity:0}${pct(a)}%{opacity:1}}`
}

// A daisy: petals round a mustard middle.
const daisy = (x, y, r, petals, turn) => {
  let out = ''
  for (let i = 0; i < petals; i++) out += `<ellipse cx="${f(0.6 * r)}" rx="${f(0.4 * r)}" ry="${f((1.8 / petals) * r)}" transform="rotate(${f(turn + (360 / petals) * i)})"/>`
  return `<g transform="translate(${f(x)} ${f(y)})"><g fill="${CREAM}">${out}</g><circle r="${f(0.3 * r)}" fill="${ORANGE}"/><circle r="${f(0.23 * r)}" fill="${MUSTARD}"/></g>`
}

export default function scene({ dayLength = 86400, startHour = null } = {}) {
  const rnd = rng(0x70f1)
  const start = startHour === null ? CLOCK_MARK : `-${f((startHour / 24) * dayLength)}s`
  const fade = dayLength === 86400 ? 60 : 4 // color steps per keyframe interval: about once a minute
  const day = (name, steps) => `animation:${name} ${dayLength}s steps(${steps},end) ${start} infinite`

  const defs =
    `<radialGradient id="warm"><stop offset="0" stop-color="#7a2c3c" stop-opacity=".5"/><stop offset="1" stop-color="#7a2c3c" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="calm" x1="0" y1="0" x2="1" y2="0"><stop offset=".26" stop-color="#150b12" stop-opacity="0"/><stop offset=".41" stop-color="#150b12" stop-opacity=".6"/><stop offset=".76" stop-color="#150b12" stop-opacity=".6"/><stop offset=".9" stop-color="#150b12" stop-opacity="0"/></linearGradient>`

  // The wall: night plum underneath, and the warmer day wall over it while the sun is up.
  const wall =
    `<rect width="${W}" height="${H}" fill="#0e0916"/>` +
    `<rect width="${W}" height="${H}" fill="#1e0f14" style="${day('sunup', fade)}"/>` +
    `<circle cx="${f(RIBBON_X + 110)}" cy="800" r="520" fill="url(#warm)"/><circle cx="${W}" cy="0" r="560" fill="url(#warm)"/>`

  // The ribbon: a thin mustard line each side, then the five stripes.
  const ribbon =
    [-91, 91].map((off) => `<path d="${along(off)}" fill="none" stroke="${MUSTARD}" stroke-opacity=".55" stroke-width="4"/>`).join('') +
    `<path d="${along(0)}" fill="none" stroke="#08040a" stroke-opacity=".4" stroke-width="${5 * STRIPE + 26}"/>` +
    STRIPES.map((color, i) => `<path d="${along((i - 2) * STRIPE)}" fill="none" stroke="${color}" stroke-width="${STRIPE + 0.6}"/>`).join('')

  // The sun in the corner: a mustard middle and three rings.
  const sun =
    [[205, TEAL], [160, PINK], [115, ORANGE]].map(([r, color]) => `<circle cx="${W}" cy="0" r="${r}" fill="none" stroke="${color}" stroke-width="30"/>`).join('') +
    `<circle cx="${W}" cy="0" r="85" fill="${MUSTARD}"/>`

  const daisies =
    daisy(RIBBON_X + 165, 760, 58, 11, 8) + daisy(RIBBON_X + 115, 140, 36, 9, 20) + daisy(RIBBON_X + 125, 460, 26, 8, 0) +
    daisy(0.915 * W, 400, 45, 10, 12) + daisy(0.94 * W, 840, 52, 12, 4) + daisy(0.76 * W + 215, 600, 24, 8, 30)

  // Sparkles in the margins, twinkling in two groups.
  const sparkles = ['', '']
  const spots = [[0.305, 0.3], [0.318, 0.6], [0.3, 0.05], [0.86, 0.33], [0.97, 0.52], [0.855, 0.47], [0.975, 0.68], [0.955, 0.61]]
  spots.forEach(([u, v], i) => {
    sparkles[i % 2] += `<path transform="translate(${f(u * W)} ${f(v * H)}) scale(${f(6 + rnd() * 5)})" d="M0 -1.6Q.18 -.18 1.6 0Q.18 .18 0 1.6Q-.18 .18 -1.6 0Q-.18 -.18 0 -1.6Z"/>`
  })
  const twinkles = sparkles.map((g, i) => `<g fill="${CREAM}" style="animation:tw ${[2.4, 3.2][i]}s steps(1,end) -${i}s infinite">${g}</g>`).join('')

  // The words: the greeting, then the hour's line with a shadow stacked three deep behind it.
  const CX = 0.76 * W
  const FONT = `font-family="Arial Rounded MT Bold, Arial Black, Segoe UI, sans-serif" font-weight="900" text-anchor="middle"`
  const greetings = GREETINGS.map(([text], i) =>
    `<text x="${CX}" y="542" ${FONT} font-size="22" letter-spacing="2" fill="${MUSTARD}" style="${day(`g${i}`, 1)}">${text}</text>`).join('')
  const rows = (lines) => lines.map((line, k) => `<text x="${CX}" y="${602 + k * 43}">${line}</text>`).join('')
  const quotes = QUOTES.map((lines, h) =>
    `<g ${FONT} font-size="36" letter-spacing="1" style="${day(`q${h}`, 1)}">` +
    [[7.5, TEAL], [5, PINK], [2.5, ORANGE], [0, CREAM]].map(([off, color]) => `<g fill="${color}"${off ? ` transform="translate(${off} ${off})"` : ''}>${rows(lines)}</g>`).join('') +
    `</g>`).join('')

  const css =
    `@keyframes sunup{0%{opacity:0}19%{opacity:0}29%{opacity:1}73%{opacity:1}85%{opacity:0}100%{opacity:0}}` +
    GREETINGS.map(([, a, b], i) => shownBetween(`g${i}`, a, b)).join('') +
    QUOTES.map((_, h) => shownBetween(`q${h}`, h, h + 1)).join('') +
    `@keyframes tw{0%{opacity:1}50%{opacity:.2}}`

  return svgDoc({
    defs,
    css,
    body: wall + ribbon + sun + twinkles + daisies + `<rect width="${W}" height="${H}" fill="url(#calm)"/>` + greetings + quotes,
  })
}

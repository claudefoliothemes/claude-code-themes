// Draws the stats as a city: a street of glass towers, one a day, a row of seven for each week.
// The older weeks are far off on the left and today stands at the front on the right. Taller and
// brighter means more messages. Everything is worked out here from the numbers; nothing is stored.
import type { Stats } from '../types'
import { bigNumber, daysBack, spanOf, withCommas } from './tally.ts'

const W = 1600, H = 1000
type Point = readonly [number, number]
type Spot = readonly [number, number, number]

// The camera: a perspective view from the front right corner, a little above the roofs.
const EYE: Spot = [36, 14.6, 32]
const AIM: Spot = [14, 0, 3]
const minus = (a: Spot, b: Spot): Spot => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: Spot, b: Spot): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Spot, b: Spot): Spot => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Spot): Spot => {
  const length = Math.sqrt(dot(a, a))

  return [a[0] / length, a[1] / length, a[2] / length]
}
const AHEAD = unit(minus(AIM, EYE))
const RIGHT = unit(cross(AHEAD, [0, 1, 0]))
const UP = cross(RIGHT, AHEAD)
const lens = (x: number, y: number, z: number): Point => {
  const from = minus([x, y, z], EYE)
  const depth = dot(from, AHEAD)

  return [dot(from, RIGHT) / depth, -dot(from, UP) / depth]
}
// The street fills the picture from beside the session list to the right edge, and its near corner
// stops above the bottom.
const FAR = lens(-0.5, 0, 6.5)
const CLOSE = lens(26.5, 0, -0.5)
const NEAREST = lens(26.5, 0, 6.5)
const ZOOM = (1585 - 272) / (CLOSE[0] - FAR[0])
// A place on the street (weeks across, height, days toward the viewer) as a point in the picture.
const see = (x: number, y: number, z: number): Point => {
  const [across, down] = lens(x, y, z)

  return [272 + (across - FAR[0]) * ZOOM, 948 + (down - NEAREST[1]) * ZOOM]
}
const near = (x: number, z: number): number => {
  const [left] = see(x, 0, z)
  const [right] = see(x + 0.1, 0, z)

  return Math.abs(right - left) * 10
}
const n1 = (n: number): string => String(Math.round(n * 10) / 10)
const face = (points: readonly Point[]): string => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}z`

const TALLEST = 4.4
const HALF = 0.36
// The five shades of the /stats calendar, from an empty day to the busiest quarter of days.
const level = (n: number, steps: readonly number[]): number => (n === 0 ? 0 : 1 + steps.filter(step => n > step).length)
const height = (n: number, max: number): number => (n === 0 ? 0 : 0.22 + (TALLEST - 0.22) * Math.sqrt(n / max))

const safe = (text: string): string => text.replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign] ?? '')
const day = (ms: number, options: Intl.DateTimeFormatOptions): string => safe(new Date(ms).toLocaleDateString('en-US', options))

const FACE = `'Segoe UI Variable Display','Segoe UI','SF Pro Display','Helvetica Neue',Arial,sans-serif`
// Everything that keeps moving steps ten times a second, all on the same beat, so the app repaints
// the picture ten times a second and not sixty.
const STYLE = `
text{font-family:${FACE};fill:#dbe8ff}
.l{font-size:15px;fill:#bcd0f2}.v{font-size:15px;font-weight:600;fill:#fff;text-anchor:end}
.b{font-size:60px;font-weight:300;fill:#ffd9a0}.s{font-size:15px;fill:#c6d7f5}.m{fill:#9fbbe8}
.f1{fill:url(#f1)}.f2{fill:url(#f2)}.f3{fill:url(#f3)}.f4{fill:url(#f4)}.f5{fill:url(#f5)}
.r1{fill:url(#r1)}.r2{fill:url(#r2)}.r3{fill:url(#r3)}.r4{fill:url(#r4)}.r5{fill:url(#r5)}
.t1{fill:#2b6be0;stroke:#5d98ff}.t2{fill:#3d8dff;stroke:#82b8ff}.t3{fill:#7cc0ff;stroke:#b9deff}.t4{fill:#d3eaff;stroke:#f4faff}.t5{fill:#fff0cf;stroke:#fff}
.t1,.t2,.t3,.t4,.t5{stroke-width:.9;stroke-linejoin:round}
.w{fill:#fff;opacity:0;animation:wave 12s steps(5,end) infinite}
@keyframes wave{0%{opacity:0}4.1667%,8.3333%{opacity:.6}16.6667%,100%{opacity:0}}
.u{animation:rise .8s cubic-bezier(.2,.8,.3,1) backwards}
@keyframes rise{from{transform:translateY(46px);opacity:0}}
.d{animation:drift 12s steps(30,end) infinite}
@keyframes drift{0%{transform:translateY(0);opacity:0}25%{transform:translateY(-48px);opacity:.85}50%{transform:translateY(-95px);opacity:.7}75%{transform:translateY(-143px);opacity:.4}100%{transform:translateY(-190px);opacity:0}}
.p{animation:beat 4s steps(20,end) infinite}
@keyframes beat{0%,100%{opacity:.5}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.w,.u,.d,.p{animation:none}.d{opacity:.5}}`

const SHADES: readonly (readonly [string, string, string])[] = [
  ['1', '#1f55bb', '#0a1a3a'],
  ['2', '#2b72ea', '#0b2150'],
  ['3', '#4c9dff', '#0d2b69'],
  ['4', '#86c0ff', '#123a86'],
  ['5', '#ffbf5c', '#6b3a0c'],
]
// The side in shade: the same color, further from the light.
const shaded = (color: string): string => `#${[1, 3, 5].map(i => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.6).toString(16).padStart(2, '0')).join('')}`
const DEFS = `<defs>${SHADES.map(([id, top, foot]) => `<linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${foot}"/></linearGradient><linearGradient id="r${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shaded(top)}"/><stop offset="1" stop-color="${shaded(foot)}"/></linearGradient>`).join('')}
<radialGradient id="sky" cx=".84" cy=".78" r=".95"><stop offset="0" stop-color="#123061"/><stop offset=".34" stop-color="#0a1a38"/><stop offset=".72" stop-color="#060d1d"/><stop offset="1" stop-color="#040812"/></radialGradient>
<radialGradient id="warm"><stop offset="0" stop-color="#ffb653" stop-opacity=".5"/><stop offset="1" stop-color="#ffb653" stop-opacity="0"/></radialGradient>
<linearGradient id="calm"><stop offset=".27" stop-color="#050b19" stop-opacity="0"/><stop offset=".37" stop-color="#050b19" stop-opacity=".52"/><stop offset=".77" stop-color="#050b19" stop-opacity=".52"/><stop offset=".86" stop-color="#050b19" stop-opacity="0"/></linearGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf85" stop-opacity="0"/><stop offset="1" stop-color="#ffcf85" stop-opacity=".55"/></linearGradient>
</defs>`

// `isRising` lets the towers come up week by week the first time a session shows them. `line` is
// shown instead of the numbers while there are none.
export const drawCity = (stats: Stats, isRising: boolean, line?: string): string => {
  const { days, today, max } = stats
  const weekday = new Date(today).getDay()
  const weeks = Math.ceil((days.length + 6 - weekday) / 7)
  // The column and the row of a day, counted back from today.
  const place = (back: number): Point => {
    const slot = weeks * 7 - 1 - (6 - weekday) - back

    return [Math.floor(slot / 7), slot % 7]
  }
  const busy = days.filter(n => n > 0).sort((a, b) => a - b)
  const steps = [0.25, 0.5, 0.75].map(part => busy[Math.floor(part * busy.length)] ?? 0)

  // The street: every day has a plot, drawn first so that all the towers stand on it.
  let plots = ''
  const towers: string[] = Array.from({ length: weeks }, () => '')
  // The roofs a week's band of light can cross: the ones no nearer tower of that week hides.
  const roofs: string[] = Array.from({ length: weeks }, () => '')
  const months: string[] = []
  for (let back = days.length - 1; back >= 0; back--) {
    const [x, z] = place(back)
    const n = days[days.length - 1 - back] ?? 0
    const isToday = back === 0
    const [x0, x1, z0, z1] = [x - HALF, x + HALF, z - HALF, z + HALF]
    plots += face([see(x0, 0, z0), see(x1, 0, z0), see(x1, 0, z1), see(x0, 0, z1)])

    const date = daysBack(today, back)
    if (new Date(date).getDate() === 1 && x < weeks - 1) {
      const [mx, my] = see(x, 0, 7.3)
      months.push(`<text class="m" x="${n1(mx)}" y="${n1(my + 9)}" font-size="${n1(Math.min(17, Math.max(12.5, near(x, 7) * 0.32)))}" text-anchor="middle">${day(date, { month: 'short' })}</text>`)
    }
    if (n === 0 && !isToday) continue
    const top = isToday ? Math.max(0.3, height(n, max || 1)) : height(n, max)
    const roof = face([see(x0, top, z0), see(x1, top, z0), see(x1, top, z1), see(x0, top, z1)])
    const next = z < 6 && back > 0 ? height(days[days.length - back] ?? 0, max) : 0
    if (!isToday && next < top + 0.5) roofs[x] += roof
    const shade = isToday ? 5 : level(n, steps)
    towers[x] += `<path class="r${shade}" d="${face([see(x1, top, z1), see(x1, top, z0), see(x1, 0, z0), see(x1, 0, z1)])}"/>`
      + `<path class="f${shade}" d="${face([see(x0, top, z1), see(x1, top, z1), see(x1, 0, z1), see(x0, 0, z1)])}"/>`
      + `<path class="t${shade}" d="${roof}"/>`
  }

  // `calm` is a soft dark band behind the chat, so its words stay easy to read over the towers.
  // Today: a pool of warm light, a beam over the roof, and its name.
  const [tx, tz] = place(0)
  const roof = Math.max(0.3, height(days[days.length - 1] ?? 0, max || 1))
  const [gx, gy] = see(tx, 0, tz)
  const [bx, by] = see(tx, roof, tz)
  const size = near(tx, tz)
  const beam = `<path class="p" fill="url(#beam)" d="M${n1(bx - size * 0.3)} ${n1(by)}L${n1(bx - size * 0.2)} ${n1(by - 300)}L${n1(bx + size * 0.2)} ${n1(by - 300)}L${n1(bx + size * 0.3)} ${n1(by)}z"/>`

  const seconds = (value: number): string => String(Math.round(value * 100) / 100)
  const street = towers.map((towersOfWeek, week) => {
    const band = roofs[week] === '' ? '' : `<path class="w" style="animation-delay:${seconds(week * 0.2 - 12)}s" d="${roofs[week]}"/>`

    return isRising ? `<g class="u" style="animation-delay:${seconds(week * 0.05)}s">${towersOfWeek}${band}</g>` : towersOfWeek + band
  }).join('')

  const motes = Array.from({ length: 16 }, (_, i) => {
    const [x, y] = see(4 + ((i * 7.3) % 22), 0.6 + (i % 4) * 0.7, (i * 3.1) % 6.5)

    return `<circle class="d" cx="${n1(x)}" cy="${n1(y)}" r="${n1(1.3 + (i % 3) * 0.6)}" fill="${i % 5 === 0 ? '#ffd798' : '#a9d2ff'}" style="animation-delay:-${seconds(Math.round(((i * 1.83) % 12) * 10) / 10)}s"/>`
  }).join('')

  // The same lines as /stats, in the margin to the right of the chat. They stay clear of the top and
  // the foot of the picture, which a wide, short window cuts off.
  const rows: readonly (readonly [string, string])[] = [
    ['Favorite model', stats.favorite || 'None yet'],
    ['Sessions', withCommas(stats.sessions)],
    ['Active days', `${stats.active}/${days.length}`],
    ['Longest session', stats.longest > 0 ? spanOf(stats.longest) : 'None yet'],
    ['Most active day', stats.busiest === null ? 'None yet' : day(stats.busiest, { month: 'short', day: 'numeric' })],
    ['Total tokens', bigNumber(stats.tokens)],
  ]
  const LEFT = 1338, EDGE = 1572
  const table = rows.map(([label, value], i) => {
    const y = 188 + i * 34

    return `<text class="l" x="${LEFT}" y="${y}">${label}</text><text class="v" x="${EDGE}" y="${y}">${safe(value)}</text><path d="M${LEFT} ${y + 11}H${EDGE}" stroke="#7fa8e6" stroke-opacity=".22"/>`
  }).join('')
  const scale = ['#101d36', '#2a63bd', '#3f86ea', '#7ab6ff', '#d6eaff'].map((color, i) => `<rect x="${LEFT + 22 + i * 21}" y="404" width="16" height="16" rx="3" fill="${color}"/>`).join('')
  const legend = `<text class="l" x="${LEFT}" y="418">0</text>${scale}<text class="l" x="${LEFT + 134}" y="418">${withCommas(max)}</text><text class="l" x="${LEFT}" y="448">messages a day</text>`

  const count = days[days.length - 1] ?? 0
  const numbers = `<text class="b" x="284" y="786">${withCommas(count)}</text><text class="s" x="287" y="815">${count === 1 ? 'message' : 'messages'} today</text>`
    + (stats.streak > 1 ? `<text class="s" x="287" y="838">${withCommas(stats.streak)} days in a row</text>` : '')
    + table + legend
  const words = line === undefined ? numbers : `<text class="s" x="287" y="815">${safe(line)}</text>`

  const stars = `<path d="${Array.from({ length: 46 }, (_, i) => `M${(i * 373) % 1590 + 5} ${(i * i * 29 + i * 47) % 400 + 12}h.1`).join('')}" stroke="#bcd6ff" stroke-width="1.7" stroke-linecap="round" stroke-opacity=".42"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice"><style>${STYLE}</style>${DEFS}<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars}`
    + `<path d="${plots}" fill="#0f1c35" stroke="#2b4675" stroke-opacity=".55" stroke-width=".7"/>${months.join('')}`
    + `<ellipse class="p" cx="${n1(gx)}" cy="${n1(gy)}" rx="${n1(size * 2.6)}" ry="${n1(size * 1.1)}" fill="url(#warm)"/>${street}${beam}${motes}<rect width="${W}" height="${H}" fill="url(#calm)"/>${words}</svg>`
}

// What shows before there are numbers: the empty street and one line saying why.
export const drawEmpty = (today: number, days: number, line: string): string =>
  drawCity({ days: Array.from({ length: days }, () => 0), today, max: 0, favorite: '', sessions: 0, active: 0, longest: 0, busiest: null, tokens: 0, streak: 0 }, false, line)

// Draws the limits as power cells in an engine room: glass columns of glowing liquid, as full as
// what is left of each limit. They feed the core on the left. The small canisters on the wall are
// the limit resets the account has saved.
import type { Limit, Reading } from '../types'
import { resetTime } from './limits.js'

const W = 1600, H = 1000
// The inside of a cell, from the brim to the floor of the glass.
const BRIM = 250, FOOT = 640
const FLOOR = 770

type Look = { name: string; pale: string; main: string; deep: string }
const LOOKS: Record<Limit['id'], Look> = {
  five_hour: { name: '5-hour', pale: '#c6fbff', main: '#2ad4f5', deep: '#075a86' },
  seven_day: { name: 'Weekly', pale: '#e6dcff', main: '#9a78ff', deep: '#3a1f94' },
  fable: { name: 'Fable', pale: '#fff0c9', main: '#ffb13d', deep: '#8a4204' },
  spend_limit: { name: 'Spend', pale: '#d6ffe4', main: '#3fdc93', deep: '#0b5f48' },
}
// With this much left or less, a cell turns red and beats. Claude's usage page calls a limit critical
// at the same point.
const LOW = 10
const RED: Omit<Look, 'name'> = { pale: '#ffe0d6', main: '#ff5a45', deep: '#7c1210' }

const n1 = (n: number): string => String(Math.round(n * 10) / 10)
const ids = ['a', 'b', 'c', 'd']

const STYLE = `
text{font-family:'Segoe UI Variable Display','Segoe UI','SF Pro Display','Helvetica Neue',Arial,sans-serif;text-anchor:middle}
.n{font-size:15px;font-weight:600;fill:#e8f1ff}.g{font-size:27px;font-weight:600;fill:#fff}.s{font-size:13px;fill:#b9c9e2}
.v{animation:sway 6s steps(60,end) infinite}
@keyframes sway{to{transform:translateX(-60px)}}
.x{animation:sway 4s steps(40,end) infinite reverse}
.u{animation:rise 6s steps(60,end) infinite}
@keyframes rise{0%{transform:translateY(0);opacity:0}100%{transform:translateY(-400px);opacity:.9}}
.f{animation:flow 4s steps(40,end) infinite}
@keyframes flow{to{stroke-dashoffset:-240}}
.b{animation:beat 4s steps(20,end) infinite}
.q{animation:beat 1.6s steps(8,end) infinite}
@keyframes beat{0%,100%{opacity:.55}50%{opacity:1}}
.r{animation:turn 24s steps(240,end) infinite;transform-origin:404px 560px}
.t{animation:turn 16s steps(160,end) infinite reverse;transform-origin:404px 560px}
@keyframes turn{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.v,.x,.u,.f,.b,.q,.r,.t{animation:none}}`

const linear = (id: string, stops: readonly (readonly [number, string, number?])[], across = false): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops.map(([at, color, alpha]) => `<stop offset="${at}" stop-color="${color}"${alpha === undefined ? '' : ` stop-opacity="${alpha}"`}/>`).join('')}</linearGradient>`
const radial = (id: string, color: string, alpha: number): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${alpha}"/><stop offset=".45" stop-color="${color}" stop-opacity="${Math.round(alpha * 38) / 100}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

const waves = (width: number, high: number): string => {
  let path = `M-70 ${high}`
  for (let x = -70; x < width + 70; x += 30) path += `q7.5 ${-high * 1.6} 15 0t15 0`

  return `${path}V420H-70z`
}

// The room: a wall of dark panels, ribs, a window onto a planet behind the chat, and a polished
// floor.
const ROOM = (() => {
  const ribs = [262, 548, 1312, 1590].map(x => `<rect x="${x - 9}" y="0" width="18" height="${FLOOR}" fill="url(#rib)"/>`).join('')
  const stars = [0.5, 0.9].map((alpha, k) => `<path d="${Array.from({ length: 44 }, (_, i) => `M${586 + ((i * (211 + k * 90) + k * 57) % 690)} ${52 + ((i * i * 17 + i * (83 + k * 40)) % 590)}h.1`).join('')}" stroke="#d5e6ff" stroke-width="${1.2 + k * 0.7}" stroke-linecap="round" stroke-opacity="${alpha}"/>`).join('')
  const view = `<svg x="574" y="40" width="712" height="640" viewBox="574 40 712 640"><rect x="574" y="40" width="712" height="640" fill="url(#space)"/>${stars}<circle cx="1010" cy="1430" r="960" fill="none" stroke="#3f8dff" stroke-opacity=".1" stroke-width="70"/><circle cx="1010" cy="1430" r="940" fill="none" stroke="#5fa8ff" stroke-opacity=".22" stroke-width="26"/><circle cx="1010" cy="1430" r="930" fill="url(#planet)" stroke="#bfe0ff" stroke-opacity=".85" stroke-width="2.5"/></svg><rect x="574" y="40" width="712" height="640" rx="22" fill="none" stroke="#0a101c" stroke-width="16"/><rect x="566" y="32" width="728" height="656" rx="28" fill="none" stroke="#33456a" stroke-width="2.5"/>`
  let seams = ''
  for (const y of [118, 214, 700]) seams += `M0 ${y}H${W}`
  for (const x of [90, 180, 640, 820, 1000, 1180]) seams += `M${x} 0V${FLOOR}`
  let bolts = ''
  for (const x of [262, 548, 1312, 1590]) for (const y of [60, 166, 460, 735]) bolts += `M${x} ${y}h.1`
  let boards = ''
  for (let i = -9; i <= 9; i++) boards += `M${800 + i * 105} ${FLOOR}L${800 + i * 260} ${H}`
  for (const y of [796, 836, 900]) boards += `M0 ${y}H${W}`

  return `<rect width="${W}" height="${H}" fill="url(#wall)"/><path d="${seams}" stroke="#000" stroke-opacity=".5" stroke-width="3"/><path d="${seams}" transform="translate(1.5 1.5)" stroke="#8fb4e8" stroke-opacity=".09"/>${view}${ribs}<path d="${bolts}" stroke="#5d7294" stroke-width="5" stroke-linecap="round"/><rect y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="url(#floor)"/><path d="${boards}" stroke="#7fa3d8" stroke-opacity=".06" fill="none"/><path d="M0 ${FLOOR}H${W}" stroke="#7fa3d8" stroke-opacity=".28"/>`
})()

const cell = (limit: Limit, i: number, x: number, now: number): { defs: string; back: string; front: string } => {
  const left = Math.max(0, Math.min(100, 100 - limit.used))
  const isLow = left <= LOW
  const look = { ...LOOKS[limit.id], ...(isLow ? RED : {}) }
  const id = ids[i]!
  const half = 27
  const top = FOOT - ((FOOT - BRIM - 14) * left) / 100
  const defs = linear(`l${id}`, [[0, look.pale], [0.12, look.main], [1, look.deep]])
    + radial(`h${id}`, look.main, isLow ? 0.34 : 0.42)
    + `<clipPath id="k${id}"><rect x="${x - half}" y="${BRIM}" width="${half * 2}" height="${FOOT - BRIM}" rx="13"/></clipPath>`
  const glow = `<ellipse class="${isLow ? 'q' : 'b'}" cx="${x}" cy="${n1((top + FOOT) / 2)}" rx="112" ry="${n1((FOOT - top) / 2 + 120)}" fill="url(#h${id})"/>`
    // Its light on the floor, which starts at the foot of the wall.
    + `<svg y="${FLOOR}" width="${W}" height="${H - FLOOR}" viewBox="0 ${FLOOR} ${W} ${H - FLOOR}"><ellipse cx="${x}" cy="${FLOOR}" rx="44" ry="${n1(70 + left * 1.5)}" fill="url(#h${id})"/><ellipse cx="${x}" cy="${FLOOR + 10}" rx="86" ry="16" fill="url(#h${id})"/></svg>`

  const bubbles = left < 6 ? '' : Array.from({ length: 6 }, (_, k) =>
    `<circle class="u" cx="${n1(x - 17 + ((k * 13 + i * 7) % 35))}" cy="${FOOT + 4}" r="${n1(1.6 + (k % 3) * 0.9)}" fill="${look.pale}" style="animation-delay:-${n1((k * 1.7 + i) % 6)}s"/>`).join('')
  // The bubbles end at the surface: they are cut off by the liquid's own shape.
  const liquid = left <= 0 ? '' : `<g clip-path="url(#k${id})"><g transform="translate(${x - half} ${n1(top)})"><path class="x" d="${waves(54, 5)}" fill="${look.main}" opacity=".45"/><path class="v" d="${waves(54, 4)}" fill="url(#l${id})"/></g><svg x="${x - half}" y="${n1(top + 5)}" width="${half * 2}" height="${n1(Math.max(1, FOOT - top - 5))}" viewBox="${x - half} ${n1(top + 5)} ${half * 2} ${n1(Math.max(1, FOOT - top - 5))}">${bubbles}</svg></g>`
  let marks = ''
  for (let k = 1; k < 10; k++) marks += `M${x + half - (k === 5 ? 15 : 9)} ${n1(FOOT - ((FOOT - BRIM - 14) * k) / 10)}H${x + half - 3}`
  const glass = `<rect x="${x - half}" y="${BRIM}" width="${half * 2}" height="${FOOT - BRIM}" rx="13" fill="#0a1424" fill-opacity=".72"/>${liquid}`
    + `<path d="${marks}" stroke="#fff" stroke-opacity=".34" stroke-width="1.5"/><rect x="${x - half}" y="${BRIM}" width="${half * 2}" height="${FOOT - BRIM}" rx="13" fill="url(#shine)" stroke="#cfe3ff" stroke-opacity=".4" stroke-width="1.5"/>`
  const caps = [BRIM - 20, FOOT - 6].map(y => `<rect x="${x - half - 7}" y="${y}" width="${half * 2 + 14}" height="26" rx="6" fill="url(#steel)"/><path d="M${x - half - 3} ${y + 5}h${half * 2 + 6}" stroke="#dcebff" stroke-opacity=".5"/><path d="M${x - 12} ${y + 16}h24" stroke="${look.main}" stroke-width="3" stroke-linecap="round"/>`).join('')

  const words = `<text class="n" x="${x}" y="${BRIM - 36}">${look.name}</text><text class="g" x="${x}" y="${FOOT + 54}"${isLow ? ' style="fill:#ff9a86"' : ''}>${Math.round(left)}%</text><text class="s" x="${x}" y="${FOOT + 73}">left</text>`
    + (limit.resetsAt === null ? '' : `<text class="s" x="${x}" y="${FOOT + 97}">resets</text><text class="s" x="${x}" y="${FOOT + 113}" style="fill:#e8f1ff">${resetTime(limit.resetsAt, now)}</text>`)

  return { defs, back: glow, front: glass + caps + words }
}

// `line` is shown while no limit is known.
export const drawCells = (reading: Reading, now: number, line = ''): string => {
  const shown = reading.limits.slice(0, 3)
  const gap = shown.length > 2 ? 84 : 104
  const xs = shown.map((_, i) => 1455 + (i - (shown.length - 1) / 2) * gap)
  const cells = shown.map((limit, i) => cell(limit, i, xs[i]!, now))
  const colors = shown.map(limit => (100 - limit.used <= LOW ? RED.main : LOOKS[limit.id].main))

  // A pipe from each cell, along the foot of the wall, to the core.
  const pipes = shown.map((_, i) => {
    const y = 806 + i * 20
    const path = `M${xs[i]} ${FOOT + 124}V${y - 16}Q${xs[i]} ${y} ${xs[i]! - 16} ${y}H${440 - i * 36}Q${424 - i * 36} ${y} ${424 - i * 36} ${y - 16}V662`

    return `<path d="${path}" fill="none" stroke="#05080f" stroke-width="11"/><path d="${path}" fill="none" stroke="#2a3b57" stroke-width="8"/><path d="${path}" fill="none" stroke="${colors[i]}" stroke-opacity=".3" stroke-width="3"/><path class="f" d="${path}" fill="none" stroke="${colors[i]}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="26 94"/>`
  }).join('')

  const ring = (radius: number, dash: string, color: string, width: number, name: string): string =>
    `<circle class="${name}" cx="404" cy="560" r="${radius}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`
  const core = `<circle cx="404" cy="560" r="200" fill="url(#aura)" class="b"/><circle cx="404" cy="560" r="104" fill="#070d18" stroke="url(#steel)" stroke-width="12"/>${ring(86, '84 51.1', colors[0] ?? '#2ad4f5', 5, 'r')}${ring(70, '40 33.3', colors[1] ?? '#9a78ff', 4, 't')}${ring(55, '8 9.3', colors[2] ?? '#b9d4ff', 3, 'r')}<circle class="b" cx="404" cy="560" r="62" fill="url(#heart)"/><circle cx="404" cy="560" r="19" fill="#fff"/>`

  const resets = reading.resets
  const rack = resets === null ? '' : `<rect x="304" y="262" width="200" height="104" rx="10" fill="#0a1220" stroke="#2f4364" stroke-width="2"/>${Array.from({ length: 5 }, (_, i) => {
    const x = 334 + i * 35
    const isFull = i < resets

    return `<rect x="${x - 11}" y="282" width="22" height="64" rx="8" fill="${isFull ? 'url(#spare)' : '#0f1a2c'}" stroke="${isFull ? '#c9ffe2' : '#2a3b57'}" stroke-opacity="${isFull ? '.75' : '1'}" stroke-width="1.5"/>${isFull ? `<ellipse cx="${x}" cy="314" rx="30" ry="50" fill="url(#mint)" class="b"/>` : ''}`
  }).join('')}<text class="n" x="404" y="396">${resets === 0 ? 'No resets left' : `${resets} ${resets === 1 ? 'reset' : 'resets'} left`}</text>`

  const defs = `<defs>${linear('wall', [[0, '#070b13'], [0.55, '#0e1626'], [0.77, '#131d31'], [1, '#0a101c']])}${linear('floor', [[0, '#0d1524'], [1, '#04070d']])}${linear('rib', [[0, '#0a111e'], [0.5, '#22314b'], [1, '#0a111e']], true)}${linear('space', [[0, '#04070f'], [0.7, '#0a1730'], [1, '#13305e']])}${linear('planet', [[0, '#10294f'], [0.12, '#060d1b'], [1, '#03060c']])}${linear('steel', [[0, '#8ea3c4'], [0.45, '#3d4d69'], [1, '#1a2438']])}${linear('shine', [[0, '#fff', 0.26], [0.2, '#fff', 0.05], [0.72, '#fff', 0], [1, '#fff', 0.13]], true)}${linear('spare', [[0, '#d9ffe9'], [0.3, '#4be3a0'], [1, '#0d6b4c']])}${linear('calm', [[0.33, '#050912', 0], [0.4, '#050912', 0.42], [0.76, '#050912', 0.42], [0.82, '#050912', 0]], true)}${radial('aura', '#5fb4ff', 0.42)}${radial('heart', '#e6f5ff', 1)}${radial('mint', '#4be3a0', 0.4)}${cells.map(each => each.defs).join('')}</defs>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice"><style>${STYLE}</style>${defs}${ROOM}${cells.map(each => each.back).join('')}${pipes}${core}${rack}<rect width="${W}" height="${H}" fill="url(#calm)"/>${cells.map(each => each.front).join('')}${line === '' ? '' : `<text class="s" x="1455" y="470">${line}</text>`}</svg>`
}

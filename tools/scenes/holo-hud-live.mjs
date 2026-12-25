// Holo HUD Live's picture for wherever its shader (tools/shaders/holo-hud-live.ts) does not play:
// the same hologram instruments in plain vector. The dial's rings turn in steps, the radar arm
// goes round and its contacts light as it passes, the bars and the spectrum rise and fall, the
// globe turns as four pictures shown in turn, the cells flash one after another, and the gauge
// needle moves between two readings. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const X = (x) => f(928 + x * 1000), Y = (y) => f(1000 - y * 1000)
const CYAN = '#3fe0ff', AMBER = '#ffb347', DARK = '#02060c'
const TAU = Math.PI * 2

// A ring broken into equal parts, `share` of each lit, with a wide faint copy under it for glow.
const ring = (r, w, parts, share) => {
  const part = (TAU * r) / parts, dash = `${f(part * share)} ${f(part * (1 - share))}`
  return `<circle r="${r}" stroke-width="${f(w * 4.5)}" stroke-dasharray="${dash}" opacity=".16"/><circle r="${r}" stroke-width="${w}" stroke-dasharray="${dash}"/>`
}
// A whole ring, the same way.
const hoop = (r, w) => `<circle r="${r}" stroke-width="${f(w * 5)}" opacity=".14"/><circle r="${r}" stroke-width="${w}"/>`
// Something that goes through one keyframe set again and again, a step every `per` seconds.
const go = (inner, name, secs, per = 0.2, rest = '') => { const s = onTick(secs, per); return `<g style="animation:${name} ${s}s steps(${Math.round(s / per)},end) infinite${rest}">${inner}</g>` }
// Rows of small blocks standing in for letters: one path, dashed into blocks.
const words = (rnd, x, y, cols, rows) => {
  let d = ''
  for (let j = 0; j < rows; j++) {
    const long = cols * (0.35 + 0.65 * rnd())
    for (let i = 0; i < long; ) { const n = Math.min(1 + Math.floor(rnd() * 7), Math.ceil(long - i)); d += `M${f(x + i * 6.4)} ${f(y + j * 12.5)}h${f(n * 6.4 - 1.8)}`; i += n + 1 }
  }
  return `<path d="${d}" stroke-width="5" stroke-dasharray="4.6 1.8" opacity=".6"/>`
}
const wave = (at, t) => 0.024 * Math.sin(at * 95 + t * 2.6) * Math.sin(at * 11 - t * 0.6) + 0.007 * Math.sin(at * 260 - t * 6)

export default function scene() {
  const rnd = rng(0x40d1)

  // Behind the chat: the large ring, its ticks, and five arcs going round.
  const big = `<g transform="translate(928 480)" opacity=".34"><circle r="372"/><circle r="387.5" stroke-width="9" stroke-dasharray=".9 12.63"/>${go(ring(352, 3.6, 5, 0.62), 'hh-h', 28.6)}</g>`

  // The dial.
  const fan = [14, 30, 52].map((deg) => { const a = (deg / 360) * TAU; return `<path d="M21 0H91.5A91.5 91.5 0 0 1 ${f(91.5 * Math.cos(a))} ${f(91.5 * Math.sin(a))}L${f(21 * Math.cos(a))} ${f(21 * Math.sin(a))}A21 21 0 0 0 21 0z" fill="${CYAN}" stroke="none" opacity=".09"/>` }).join('')
  const contacts = [[24.6, -26.2, 0.13], [-53, -21, 0.44], [0, 78, 0.75]].map(([x, y, at]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${AMBER}" stroke="${AMBER}" stroke-width="7" stroke-opacity=".25" style="animation:hh-hit 12s steps(30,end) -${onTick((1 - at) * 12, 0.4)}s infinite"/>`).join('')
  const dial = `<g transform="translate(396 232)">${hoop(119, 1.2)}<circle r="110" stroke-width="8" stroke-dasharray=".9 8.7"/><circle r="107" stroke-width="14" stroke-dasharray="1.2 54.83"/><circle r="47.5" opacity=".8"/>` +
    `<path d="M123 0h11M-123 0h-11M0 123v11M0 -123v-11" opacity=".8"/><circle r="128" stroke-width="1.8" stroke-dasharray="28.15 172.91" transform="rotate(38.7)" opacity=".7"/>` +
    go(ring(93, 4.4, 3, 0.7), 'hh-a', 12.4) + go(ring(80, 1.3, 40, 0.5), 'hh-b', 1.4) +
    go(`<circle r="64.5" stroke-width="8.4" stroke-dasharray="27.7 6.07" opacity=".8"/><circle r="64.5" stroke-width="20" stroke-dasharray="27.7 6.07" opacity=".1"/>`, 'hh-c', 14) +
    go(`<circle r="64.5" stroke="${DARK}" stroke-width="9.4" stroke-dasharray="33.77 67.54 67.54 33.77 33.77 168.87" opacity=".72"/>`, 'hh-f', 9.6, 0.8) +
    go(`<circle r="64.5" stroke="${AMBER}" stroke-width="8.4" stroke-dasharray="27.7 377.57"/>`, 'hh-f', 16.8, 1.4) +
    go(ring(39, 2.8, 2, 0.28), 'hh-d', 5) + go(ring(19, 1.4, 3, 0.62), 'hh-a', 4.8) +
    go(`${fan}<path d="M21 0H91.5" stroke-width="1.4"/>`, 'hh-f', 12) + contacts +
    `<circle r="15" fill="${CYAN}" stroke="none" opacity=".3"/><circle r="6" fill="#e8fbff" stroke="none"/></g>`

  // The bar chart, the waveform as three pictures shown in turn, the readout, the lamps, and the slider.
  const frame = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke-width=".9" opacity=".6"/><path d="M${x} ${y + 14}v-14h14M${x + w - 14} ${y}h14v14M${x + w} ${y + h - 14}v14h-14M${x + 14} ${y + h}h-14v-14" stroke-width="2.4"/>`
  let bars = ''
  for (let i = 0; i < 16; i++) {
    const hot = i === 4 || i === 11, h = f(hot ? 96 + i : 14 + rnd() * 66), secs = onTick(1.6 + rnd() * 2.4, 0.4)
    bars += `<g transform="translate(${f(285.8 + i * 14.125)} 519)"><rect y="-${h}" width="8.5" height="${h}" fill="${hot ? AMBER : CYAN}" opacity=".7" style="animation:hh-bar ${secs}s steps(${Math.round(secs / 0.4)},end) -${onTick(rnd() * secs, 0.4)}s infinite"/></g>`
  }
  const waves = [0, 1, 2].map((k) => {
    const d = 'M' + Array.from({ length: 81 }, (_, i) => { const at = -0.652 + i * 0.003; return `${X(at)} ${Y(0.395 + wave(at, 21 + k * 0.4))}` }).join('L')
    return `<g style="animation:hh-three 1.2s steps(1,end) -${f(k * 0.4)}s infinite"><path d="${d}" stroke-width="5" opacity=".16"/><path d="${d}" stroke-width="1.5"/></g>`
  }).join('')
  const lamps = [0, 1, 2].map((k) => `<circle cx="${290 + k * 34}" cy="810" r="10.5"/>`).join('')
  const panels = `<path d="M396 372v28" opacity=".5"/>${frame(273, 403, 246, 124)}<path d="M277 489h238M277 459h238M277 429h238" stroke-width=".6" opacity=".14"/>${bars}${frame(273, 563, 246, 84)}<path d="M277 605h238" stroke-width=".6" opacity=".16"/>${waves}` +
    words(rnd, 273, 678, 38, 8) + `<rect x="${f(273 + 30 * 6.4)}" y="762.5" width="4.6" height="7" fill="${CYAN}" stroke="none" style="animation:hh-blink 1s steps(1,end) infinite"/>` +
    `${lamps}<circle cx="290" cy="810" r="5.5" fill="${CYAN}" stroke="none" opacity=".6"/><circle cx="324" cy="810" r="5.5" fill="${AMBER}" stroke="none" style="animation:hh-blink 1.2s steps(1,end) infinite"/>` +
    `<path d="M383 810h133" stroke-width=".9" opacity=".6"/><g transform="translate(393 810)">${go(`<rect x="-2.8" y="-8" width="5.6" height="16" fill="${CYAN}" stroke="none"/>`, 'hh-slide', 20, 0.4)}</g>`

  // The globe: parallels that stay put, meridians as four pictures shown in turn, two orbits
  // with a satellite each, and a place marked in amber.
  const R = 98, CT = 0.921, ST = 0.389
  const parallels = [-3, -2, -1, 0, 1, 2, 3].map((k) => { const lat = (k * Math.PI) / 8, rx = f(R * Math.cos(lat)), ry = f(R * Math.cos(lat) * ST), y = f(-R * Math.sin(lat) * CT); return `<path d="M-${rx} ${y}A${rx} ${ry} 0 0 1 ${rx} ${y}"/><path d="M-${rx} ${y}A${rx} ${ry} 0 0 0 ${rx} ${y}" opacity=".3"/>` }).join('')
  const meridians = [0, 1, 2, 3].map((q) => `<g style="animation:hh-four 3.2s steps(1,end) -${f(q * 0.8)}s infinite" opacity=".55">${Array.from({ length: 8 }, (_, m) => { const lon = ((m * 22.5 - q * 5.625) / 360) * TAU; return `<ellipse rx="${R}" ry="${f(Math.max(R * Math.abs(Math.sin(lon)) * CT, 0.4))}" transform="rotate(${f((Math.atan2(Math.sin(lon) * ST, Math.cos(lon)) / TAU) * 360 + 90)})"/>` }).join('')}</g>`).join('')
  const orbit = (lean, a, b, secs, back) => {
    const half = (sweep, o) => `<path d="M-${a} 0A${a} ${b} 0 0 ${sweep} ${a} 0" opacity="${o}"/>`
    const moon = `<g transform="scale(1 ${f(b / a)})"><g style="animation:hh-s ${secs}s steps(${Math.round(secs / 0.2)},end) infinite${back ? ' reverse' : ''}"><ellipse cx="${a}" rx="3.4" ry="${f((3.4 * a) / b)}" fill="#e8fbff" stroke="${CYAN}" stroke-width="3" stroke-opacity=".3"/></g></g>`
    return [`<g transform="rotate(${lean})">${half(1, '.8')}</g>`, `<g transform="rotate(${lean})">${half(0, '.8')}${moon}</g>`]
  }
  const one = orbit(-20.6, 129.4, 33.3, 14, false), two = orbit(29.8, 117.6, 21.6, 21, true)
  const globe = `<g transform="translate(1464 235)">${one[0]}${two[0]}<circle r="${R}" fill="${DARK}" stroke="none" opacity=".9"/><circle r="${R}" fill="${CYAN}" stroke="none" opacity=".07"/>${hoop(R, 1.4)}<g stroke-width=".9">${parallels}${meridians}</g>` +
    `<g transform="translate(34 -52)"><circle r="3.4" fill="${AMBER}" stroke="none"/><circle r="11" stroke="${AMBER}" style="animation:hh-blink 1.4s steps(1,end) infinite"/></g>${one[1]}${two[1]}</g><path d="M1464 375v41M1464 630v58" opacity=".5"/>`

  // Nineteen cells that flash one after another, with a broken ring going round them.
  let outlines = '', fills = ''
  for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) {
    const cx = (i + (j & 1 ? 0.5 : 0)) * 36, cy = j * 31.18
    if (cx * cx + cy * cy > 2.1 * 2.1 * 36 * 36) continue
    const hex = `M${f(cx)} ${f(cy - 18)}l15.6 9v18l-15.6 9l-15.6 -9v-18z`
    outlines += hex
    const secs = onTick(4.4 + rnd() * 1.2, 0.6)
    fills += `<path d="${hex}" fill="${rnd() > 0.84 ? AMBER : CYAN}" style="animation:hh-cell ${secs}s steps(${Math.round(secs / 0.6)},end) -${onTick(rnd() * secs, 0.6)}s infinite"/>`
  }
  const cells = `<g transform="translate(1464 522)"><g stroke="none">${fills}</g><path d="${outlines}" stroke-width="4.5" opacity=".14"/><path d="${outlines}" opacity=".8"/><circle r="7"/><circle r="2.6" fill="${CYAN}" stroke="none"/>${go(ring(103, 1.4, 6, 0.7), 'hh-g', 14, 0.4)}</g>`

  // The gauge: its track and ticks, the arc lit to one of two readings, and the needle.
  const at = (r, along) => { const a = ((0.625 - along * 0.75) * TAU); return `${f(r * Math.cos(a))} ${f(-r * Math.sin(a))}` }
  const arc = (r, from, to) => `M${at(r, from)}A${r} ${r} 0 ${to - from > 0.667 ? 1 : 0} 1 ${at(r, to)}`
  let ticks = ''
  for (let k = 0; k <= 30; k++) ticks += `M${at(k % 5 ? 68 : 63, k / 30)}L${at(77, k / 30)}`
  const gauge = `<g transform="translate(1464 778)"><path d="${arc(81, 0, 1)}" stroke-width="5" opacity=".14"/><path d="${arc(81, 0, 1)}" opacity=".85"/><path d="${ticks}" stroke-width=".9" opacity=".8"/>` +
    `<g stroke-width="9.6" stroke-dasharray="5.04 2.16"><path d="${arc(55, 0, 0.78)}" opacity=".13"/><path d="${arc(55, 0.78, 1)}" stroke="${AMBER}" opacity=".18"/><path d="${arc(55, 0, 0.5)}" opacity=".9"/><path d="${arc(55, 0.5, 0.667)}" opacity=".9" style="animation:hh-two 3.2s steps(1,end) infinite"/></g>` +
    `<path d="M13 0H46" stroke="#e8fbff" stroke-width="1.5" style="animation:hh-needle 3.2s steps(1,end) infinite"/><circle r="9"/><circle r="3" fill="${CYAN}" stroke="none"/>${words(rnd, -29, 44, 9, 2)}</g>`

  // Along the foot: the spectrum in six sets that rise and fall, and the timeline with three markers.
  const sets = ['', '', '', '', '', '']
  for (let n = 0; n < 180; n++) { const swell = 0.5 + 0.5 * Math.sin(n * 0.31 + 39.9) * Math.sin(n * 0.083 - 18.9); sets[n % 6] += `M${f(268.7 + n * 7.4)} 0v-${f(5 + 62 * swell * swell * (0.55 + 0.45 * rnd()))}` }
  let marks = ''
  for (let k = 0; k <= 70; k++) marks += `M${f(266 + k * 19)} 902v-${k % 5 ? 5 : 9}`
  const foot = `<path d="M266 981H1596" stroke-width=".9" opacity=".5"/><g transform="translate(0 978)" stroke-width="4.1" opacity=".7">${sets.map((d, k) => { const secs = onTick(1.2 + k * 0.4, 0.4); return `<path d="${d}" style="animation:hh-bar ${secs}s steps(${Math.round(secs / 0.4)},end) -${f(k * 0.4)}s infinite"/>` }).join('')}</g>` +
    `<path d="M266 902H1596" stroke-width="5" opacity=".12"/><path d="M266 902H1596${marks}" stroke-width=".9" opacity=".7"/>` +
    [[76, 0], [52, 20], [40, 30]].map(([secs, from], k) => `<g style="animation:hh-go ${secs}s steps(${secs * 5},end) -${from}s infinite" ${k === 2 ? `stroke="${AMBER}" fill="${AMBER}"` : `fill="${CYAN}"`}><path d="M266 892l-6 -11h12z" stroke="none"/><path d="M266 892V978" stroke-width=".8" opacity=".4"/></g>`).join('')

  const labels = words(rnd, 268, 52, 13, 2) + words(rnd, 1340, 52, 12, 2) + `<path d="M466 60.5h44M1538 60.5h44" stroke="${AMBER}" stroke-width="5.2" style="animation:hh-blink 2s steps(1,end) infinite"/>`
  const corners = [[275.2, 12], [1587.2, 12], [275.2, 988], [1587.2, 988]].map(([x, y]) => `M${f(x - 30)} ${y}h60M${x} ${y - 30}v60`).join('')

  return svgDoc({
    defs: `<pattern id="hhDot" width="45" height="45" patternUnits="userSpaceOnUse"><circle cx="22.5" cy="22.5" r="1.2" fill="${CYAN}" opacity=".12"/></pattern><pattern id="hhScan" width="8" height="3" patternUnits="userSpaceOnUse"><rect width="8" height="1" fill="#000" opacity=".22"/></pattern>` +
      `<radialGradient id="hhAura"><stop offset="0" stop-color="${CYAN}" stop-opacity=".1"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="hhCalm"><stop offset=".26" stop-color="${DARK}" stop-opacity="0"/><stop offset=".41" stop-color="${DARK}" stop-opacity=".6"/><stop offset=".76" stop-color="${DARK}" stop-opacity=".6"/><stop offset=".9" stop-color="${DARK}" stop-opacity="0"/></linearGradient><radialGradient id="hhEdge" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>`,
    css: '@keyframes hh-a{to{transform:rotate(-120deg)}}@keyframes hh-b{to{transform:rotate(9deg)}}@keyframes hh-c{to{transform:rotate(-30deg)}}@keyframes hh-d{to{transform:rotate(180deg)}}@keyframes hh-f{to{transform:rotate(-360deg)}}@keyframes hh-g{to{transform:rotate(60deg)}}@keyframes hh-h{to{transform:rotate(-72deg)}}@keyframes hh-s{to{transform:rotate(360deg)}}' +
      '@keyframes hh-hit{0%{opacity:1}40%,100%{opacity:.08}}@keyframes hh-bar{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.55)}}@keyframes hh-three{0%{opacity:1}33.3%,100%{opacity:0}}@keyframes hh-four{0%{opacity:.55}25%,100%{opacity:0}}@keyframes hh-blink{0%{opacity:1}50%,100%{opacity:0}}' +
      '@keyframes hh-two{0%{opacity:0}50%,100%{opacity:.9}}@keyframes hh-needle{0%{transform:rotate(-90deg)}50%,100%{transform:rotate(-45deg)}}@keyframes hh-cell{0%{opacity:.8}25%{opacity:.25}60%,100%{opacity:0}}@keyframes hh-slide{0%,100%{transform:translateX(0)}50%{transform:translateX(100px)}}@keyframes hh-go{to{transform:translateX(1330px)}}' +
      '@keyframes hh-flick{0%,94%{opacity:1}96%{opacity:.82}98%,100%{opacity:1}}',
    body: `<rect width="${W}" height="${H}" fill="${DARK}"/><rect width="${W}" height="${H}" fill="url(#hhDot)"/><circle cx="396" cy="232" r="260" fill="url(#hhAura)"/><circle cx="1464" cy="235" r="260" fill="url(#hhAura)"/>` +
      `<g fill="none" stroke="${CYAN}" stroke-width="1.2" style="animation:hh-flick 5s steps(50,end) infinite">${big}${dial}${panels}${globe}${cells}${gauge}${foot}${labels}<path d="${corners}" stroke-width="2" opacity=".8"/></g>` +
      `<rect width="${W}" height="${H}" fill="url(#hhScan)"/><rect width="${W}" height="${H}" fill="url(#hhEdge)"/><rect width="${W}" height="${H}" fill="url(#hhCalm)"/>`,
  })
}

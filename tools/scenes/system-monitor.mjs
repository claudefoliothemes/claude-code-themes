// A circuit board seen up close: copper traces run in bundles between a processor, a graphics
// chip, memory and a few small parts, pulses of light travel along them, a cooling fan turns, and
// status lights blink. This is the backdrop only. The theme's live readings (CPU, memory,
// graphics) are drawn by the app in a row above the message box, not in this picture.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const MONO = `font-family="Consolas, Menlo, Courier New, monospace"`
const BOARD = '#06141a', LOW = '#0c2a33', TRACE = '#15505c', PAD = '#c8a44e', PULSE = '#6cf5d0', CHIP = '#0b1318', EDGE = '#22323c', PIN = '#8d9aa6', SILK = '#4d7480'

const FRAME_CSS = `@keyframes f2{0%{opacity:1}50%{opacity:0}}`
const blink = (on, off, period, delay = 0) => `<g style="animation:f2 ${period}s steps(1,end) -${delay.toFixed(1)}s infinite">${on}</g><g style="animation:f2 ${period}s steps(1,end) -${(delay + period / 2).toFixed(1)}s infinite">${off}</g>`
const silk = (x, y, s, size = 15, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${SILK}" ${MONO} ${extra}>${s}</text>`

// A route is a list of corners joined by straight runs; each corner is cut at 45 degrees.
const route = (pts, cut = 14) => {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [px, py] = pts[i], [bx, by] = pts[i + 1]
    const inLen = Math.hypot(px - ax, py - ay), outLen = Math.hypot(bx - px, by - py), c = Math.min(cut, inLen / 2, outLen / 2)
    d += `L${f(px - ((px - ax) / inLen) * c)} ${f(py - ((py - ay) / inLen) * c)}L${f(px + ((bx - px) / outLen) * c)} ${f(py + ((by - py) / outLen) * c)}`
  }
  const last = pts[pts.length - 1]
  return d + `L${f(last[0])} ${f(last[1])}`
}
// A bundle: `n` copies of a route side by side, `gap` apart along (sx, sy). The two ends stay on
// the edges they start and finish at.
const bundle = (pts, n, gap, sx, sy) => Array.from({ length: n }, (_, k) => {
  const o = (k - (n - 1) / 2) * gap
  return pts.map(([x, y], i) => {
    const first = i === 0, last = i === pts.length - 1
    const run = first ? [pts[1][0] - x, pts[1][1] - y] : last ? [x - pts[i - 1][0], y - pts[i - 1][1]] : null
    // An end only shifts sideways to its own run, so it stays on the chip's edge.
    if (run) return run[0] === 0 ? [x + o * sx, y] : [x, y + o * sy]
    return [x + o * sx, y + o * sy]
  })
})
const chip = (x, y, w, h, pins, label) => {
  let s = ''
  for (let i = 0; i < pins; i++) { const px = x + 10 + (i * (w - 26)) / Math.max(1, pins - 1); s += `<rect x="${f(px)}" y="${y - 9}" width="6" height="9" fill="${PIN}" opacity=".7"/><rect x="${f(px)}" y="${y + h}" width="6" height="9" fill="${PIN}" opacity=".7"/>` }
  return s + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${CHIP}" stroke="${EDGE}" stroke-width="2"/><circle cx="${x + 12}" cy="${y + 12}" r="4" fill="${EDGE}"/>` + (label ? silk(x + w / 2, y + h / 2 + 5, label, 15, 'text-anchor="middle"') : '')
}

export default function scene() {
  const rnd = rng(0x5e5e)
  const defs =
    `<radialGradient id="bg" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#0a1f27"/><stop offset="1" stop-color="${BOARD}"/></radialGradient>` +
    `<radialGradient id="heat"><stop offset="0" stop-color="${PULSE}" stop-opacity=".22"/><stop offset="1" stop-color="${PULSE}" stop-opacity="0"/></radialGradient>` +
    `<pattern id="vias" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="1.6" fill="${LOW}"/></pattern>`

  // The lower copper layer: short dim runs ending in small holes, scattered across the board.
  let low = ''
  for (let i = 0; i < 46; i++) {
    const x = 40 + Math.floor(rnd() * 38) * 40, y = 40 + Math.floor(rnd() * 23) * 40, dx = (1 + Math.floor(rnd() * 4)) * 40 * (rnd() < 0.5 ? -1 : 1), dy = (1 + Math.floor(rnd() * 3)) * 40 * (rnd() < 0.5 ? -1 : 1)
    low += `<path d="${route(rnd() < 0.5 ? [[x, y], [x + dx, y], [x + dx, y + dy]] : [[x, y], [x, y + dy], [x + dx, y + dy]], 10)}" fill="none" stroke="${LOW}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="${BOARD}" stroke="${LOW}" stroke-width="2.5"/><circle cx="${x + dx}" cy="${y + dy}" r="5" fill="${BOARD}" stroke="${LOW}" stroke-width="2.5"/>`
  }

  // The top layer: bundles of traces between the parts. Each is a staircase, so its copies nest.
  const bundles = [
    bundle([[330, 190], [330, 430], [1090, 430], [1090, 720], [1210, 720]], 9, 13, 1, -1), // memory to processor
    bundle([[1400, 300], [1400, 470], [1330, 470], [1330, 600]], 7, 13, 1, 1), // graphics chip to processor
    bundle([[890, 164], [1080, 164], [1080, 240], [1300, 240]], 5, 13, 1, -1), // controller to graphics chip
    bundle([[40, 680], [330, 680]], 4, 13, 0, 1), // board edge to the power chip
    bundle([[460, 700], [820, 700], [820, 790], [1210, 790]], 6, 13, 1, -1), // small chip to processor
    bundle([[1500, 80], [1500, 180]], 5, 13, 1, 0), // edge connector to graphics chip
    bundle([[340, 760], [400, 760], [400, 730]], 2, 14, 1, 1), // fan power
  ]
  let top = '', pulses = ''
  bundles.forEach((b, bi) => b.forEach((pts, k) => {
    const d = route(pts)
    top += `<path d="${d}" fill="none" stroke="${TRACE}" stroke-width="4.5"/>`
    for (const [x, y] of [pts[0], pts[pts.length - 1]]) top += `<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="${PAD}"/>`
    // A pulse of light on some traces, each on its own beat.
    if ((k + bi) % 3 === 0) { const period = [6, 8, 7.2, 9.6][(k + bi) % 4]; pulses += `<path d="${d}" pathLength="100" fill="none" stroke="${PULSE}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="4 196" stroke-dashoffset="4" style="animation:run ${period}s steps(${Math.round(period / 0.2)},end) -${((k * 1.3 + bi * 2.1) % period).toFixed(1)}s infinite"/>` }
  }))

  // The parts: memory, a controller, the graphics chip, a small chip, and the processor.
  let parts = ''
  for (let i = 0; i < 4; i++) parts += `<rect x="${250 + i * 44}" y="70" width="26" height="118" fill="${CHIP}" stroke="${EDGE}" stroke-width="2"/><rect x="${255 + i * 44}" y="84" width="16" height="34" fill="#101c23"/><rect x="${255 + i * 44}" y="130" width="16" height="34" fill="#101c23"/>`
  parts += silk(250, 58, 'DIMM 1-4') + chip(750, 120, 140, 88, 8, 'CTRL') + chip(1300, 180, 220, 118, 12, 'GPU') + chip(330, 632, 130, 96, 7, 'PWR')
  // Small parts: capacitors and resistors in rows.
  for (const [x, y, n] of [[560, 150, 5], [1120, 330, 4], [600, 640, 6], [1000, 560, 4], [140, 420, 3]]) for (let i = 0; i < n; i++) parts += `<rect x="${x + i * 26}" y="${y}" width="14" height="26" fill="#a98a4c"/><rect x="${x + i * 26}" y="${y}" width="14" height="6" fill="${PIN}"/><rect x="${x + i * 26}" y="${y + 20}" width="14" height="6" fill="${PIN}"/>`
  // The processor, with its lid and a slow glow.
  const cpu = `<rect x="1196" y="586" width="268" height="268" fill="none" stroke="${EDGE}" stroke-width="2" stroke-dasharray="6 6"/>` + chip(1210, 600, 240, 240, 14, '') +
    `<rect x="1238" y="628" width="184" height="184" fill="#14222b" stroke="#2c4350" stroke-width="2"/><path d="M1238 668H1422M1238 708H1422M1238 748H1422M1238 788H1422" stroke="#1b2f3a" stroke-width="2"/>` +
    blink(`<circle cx="1330" cy="720" r="190" fill="url(#heat)"/>`, `<circle cx="1330" cy="720" r="190" fill="url(#heat)" opacity=".6"/>`, 3.2) + silk(1330, 726, 'CPU', 26, 'text-anchor="middle"')

  // The fan: a frame with screw holes, and seven blades that turn in steps.
  let blades = ''
  for (let i = 0; i < 7; i++) blades += `<path d="M0 -24C34 -40 62 -72 54 -104C30 -92 4 -64 0 -24Z" fill="#1a2c35" stroke="#2c4350" stroke-width="2" transform="rotate(${f((i * 360) / 7)})"/>`
  const fan = `<rect x="80" y="670" width="260" height="260" fill="${CHIP}" stroke="${EDGE}" stroke-width="2"/>` + [[96, 686], [324, 686], [96, 914], [324, 914]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${BOARD}" stroke="${EDGE}" stroke-width="2"/>`).join('') +
    `<g transform="translate(210 800)"><circle r="114" fill="${BOARD}" stroke="${EDGE}" stroke-width="2"/><g style="animation:spin 3.6s steps(18,end) infinite">${blades}</g><circle r="26" fill="#14222b" stroke="#2c4350" stroke-width="2"/><circle r="6" fill="${PIN}"/></g>` + silk(80, 660, 'FAN 1')

  // Status lights.
  const led = (x, y, color, period, delay) => `<rect x="${x - 2}" y="${y - 2}" width="18" height="12" fill="${CHIP}" stroke="${EDGE}" stroke-width="1.5"/>` + blink(`<rect x="${x}" y="${y}" width="14" height="8" fill="${color}"/>`, `<rect x="${x}" y="${y}" width="14" height="8" fill="${color}" opacity=".25"/>`, period, delay)
  const leds = led(960, 130, '#6cf5d0', 1.2, 0) + led(990, 130, '#ffc857', 2, 0.4) + led(1020, 130, '#6cf5d0', 0.8, 0.2) + led(520, 780, '#ff6b5e', 2.4, 1) + silk(960, 118, 'STATUS', 13)

  return svgDoc({
    defs,
    css: FRAME_CSS + `@keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}@keyframes run{0%{stroke-dashoffset:4}100%{stroke-dashoffset:-196}}`,
    body: `<rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" fill="url(#vias)"/>` + low + top + pulses + parts + cpu + fan + leds,
  })
}

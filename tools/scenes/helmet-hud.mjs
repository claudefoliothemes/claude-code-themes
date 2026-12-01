// The view from inside a flight helmet: a heads-up display in cyan light. A big dial of nested
// rings turns at different speeds around a glowing core, a compass tape slides along the top, an
// altitude ladder runs down the left, a radar sweeps, a target box hops between contacts and
// locks, system bars and a signal trace flicker, and a scan line washes down the visor.
// Our own artwork, vector, with made-up readouts. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const MONO = `font-family="Consolas, Menlo, Courier New, monospace"`
const C = '#5cd8ff', PALE = '#d8f7ff', DIM = '#1f7096', AMBER = '#ffb347', RED = '#ff5a4a'
const CX = 1130, CY = 500

const FRAME_CSS = `@keyframes f2{0%{opacity:1}50%{opacity:0}}@keyframes f3{0%{opacity:1}33.333%{opacity:0}}@keyframes f4{0%{opacity:1}25%{opacity:0}}`
// Show one of `items` at a time, each for period / n seconds.
const fr = (items, period) => items.map((s, k) => `<g style="animation:f${items.length} ${period}s steps(1,end) -${((((items.length - k) % items.length) * period) / items.length).toFixed(1)}s infinite">${s}</g>`).join('')
const text = (x, y, s, size, fill = C, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${MONO} ${extra}>${s}</text>`
const line = (d, stroke = C, w = 2, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" ${extra}/>`
const ring = (r, stroke, w, extra = '') => `<circle r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}" ${extra}/>`
// Radial tick marks around the origin.
const ticks = (r1, r2, n) => { let d = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); d += `M${f(c * r1)} ${f(s * r1)}L${f(c * r2)} ${f(s * r2)}` } return d }
// A dashed ring whose dashes add up to exactly one turn, so the pattern never slips.
const dashed = (r, stroke, w, dashes, extra = '') => { const turn = 2 * Math.PI * r, used = dashes.reduce((a, b) => a + b, 0); return ring(r, stroke, w, `stroke-dasharray="${[...dashes, f(turn - used)].join(' ')}" ${extra}`) }
// Four corner brackets around a box.
const brackets = (x, y, w, h, k, stroke = C, sw = 2.5) => line(`M${x} ${y + k}V${y}H${x + k}M${x + w - k} ${y}H${x + w}V${y + k}M${x + w} ${y + h - k}V${y + h}H${x + w - k}M${x + k} ${y + h}H${x}V${y + h - k}`, stroke, sw)
const hex4 = (rnd) => Math.floor(rnd() * 65536).toString(16).toUpperCase().padStart(4, '0')

export default function scene() {
  const rnd = rng(0x4d0d)
  const defs =
    `<radialGradient id="bg" cx="${CX / W}" cy="${CY / H}" r=".8"><stop offset="0" stop-color="#0d2439"/><stop offset=".5" stop-color="#06101c"/><stop offset="1" stop-color="#02050a"/></radialGradient>` +
    `<radialGradient id="core"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".3" stop-color="${C}" stop-opacity=".6"/><stop offset="1" stop-color="${C}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="scan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C}" stop-opacity="0"/><stop offset="1" stop-color="${C}" stop-opacity=".16"/></linearGradient>` +
    `<linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C}" stop-opacity="0"/><stop offset="1" stop-color="${C}" stop-opacity=".5"/></linearGradient>` +
    `<pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M36 40H44M40 36V44" stroke="${DIM}" stroke-width="1.5" opacity=".5"/></pattern>` +
    `<clipPath id="tape"><rect x="540" y="30" width="520" height="72"/></clipPath><clipPath id="ladder"><rect x="50" y="270" width="150" height="360"/></clipPath>`

  // The main dial: static scales, and four ring groups that turn at their own speeds.
  let carets = ''
  for (const a of [0, 120, 240]) carets += `<g transform="rotate(${a})"><path d="M0 -226L9 -208H-9Z" fill="${PALE}"/>${line('M-40 -214A217 217 0 0 1 -14 -216.5', C, 3)}</g>`
  const dial = `<g transform="translate(${CX} ${CY})">` +
    `<circle r="420" fill="url(#core)" opacity=".12"/>` +
    ring(338, DIM, 1.5) + line(ticks(320, 338, 120), C, 1.5, 'opacity=".55"') + line(ticks(306, 338, 24), PALE, 2.5) +
    `<g style="animation:spin 24s steps(120,end) infinite">${dashed(292, C, 9, [210, 50, 36, 50, 420, 90, 36, 90, 160], 'opacity=".78"')}${dashed(292, AMBER, 9, [0, 1500, 46], 'opacity=".9"')}</g>` +
    `<g style="animation:spin 36s steps(180,end) infinite reverse">${ring(264, C, 2, 'stroke-dasharray="3 11" opacity=".7"')}${dashed(238, C, 22, [150, 260, 60, 120, 300], 'opacity=".2"')}${dashed(238, PALE, 2, [150, 260, 60, 120, 300], 'opacity=".6"')}</g>` +
    `<g style="animation:spin 12s steps(60,end) infinite">${dashed(196, C, 5, [70, 30, 240, 30, 120], 'opacity=".85"')}${dashed(184, AMBER, 3, [0, 420, 60], 'opacity=".8"')}</g>` +
    `<g style="animation:spin 48s steps(240,end) infinite reverse">${carets}</g>` +
    ring(166, C, 1.5, 'opacity=".7"') + line(ticks(152, 166, 60), C, 1.5, 'opacity=".5"') + line(ticks(144, 166, 12), PALE, 2.5) +
    ring(96, C, 2) + ring(84, DIM, 2, 'stroke-dasharray="2 8"') + line('M-84 0H-34M34 0H84M0 -84V-34M0 34V84', C, 1.5, 'opacity=".8"') +
    fr([`<circle r="60" fill="url(#core)"/>`, `<circle r="60" fill="url(#core)" opacity=".7"/>`], 1.6) + `<circle r="11" fill="${PALE}"/>` + ring(22, PALE, 1.5) +
    text(0, -52, 'HDG', 15, DIM, 'text-anchor="middle"') + fr(['087', '088', '091', '089'].map((v) => text(0, 72, v, 26, PALE, 'text-anchor="middle"')), 4.8) +
    // Callouts hang off the dial on thin leader lines.
    line('M293 -169L330 -206H420', C, 1.5, 'opacity=".7"') + `<circle cx="293" cy="-169" r="4" fill="${PALE}"/>` + text(332, -216, 'OUTPUT', 15, DIM) + fr(['4.21 GW', '4.19 GW', '4.24 GW'].map((v) => text(332, -180, v, 21, PALE)), 1.8) +
    line('M-207 207L-270 270H-430', C, 1.5, 'opacity=".7"') + `<circle cx="-207" cy="207" r="4" fill="${PALE}"/>` + text(-430, 262, 'CORE TEMP', 15, DIM) + fr(['312 K', '314 K', '311 K'].map((v) => text(-430, 296, v, 22, PALE)), 2.4) +
    `</g>`

  // Compass tape along the top: marks slide left under a fixed caret.
  let marks = ''
  for (let i = 0; i < 22; i++) { const x = 540 + i * 80; marks += `<path d="M${x} 74V96M${x + 40} 84V96" stroke="${C}" stroke-width="2"/>` + text(x, 62, String((i % 12) * 30).padStart(3, '0'), 18, PALE, 'text-anchor="middle"') }
  const tape = `<g clip-path="url(#tape)"><g style="animation:tape 96s steps(480,end) infinite">${marks}</g></g>` + line('M540 100H1060M540 88V100M1060 88V100', C, 2) + `<path d="M800 104L812 122H788Z" fill="${PALE}"/>`

  // Altitude ladder down the left: rungs slide down past a fixed pointer.
  let rungs = ''
  for (let i = 0; i < 18; i++) { const y = 740 - i * 60; rungs += `<path d="M150 ${y}H190M168 ${y - 30}H190" stroke="${C}" stroke-width="2"/>` + text(140, y + 6, String(1200 + (i % 8) * 20), 17, PALE, 'text-anchor="end"') }
  const ladder = `<g clip-path="url(#ladder)"><g style="animation:ladder 48s steps(240,end) infinite">${rungs}</g></g>` + line("M192 270V630", C, 2) + `<path d="M196 505L216 493V517Z" fill="${PALE}"/>` +
    brackets(222, 484, 118, 42, 10) + text(232, 513, 'ALT', 15, DIM) + fr(['1262', '1264', '1267', '1265'].map((v) => text(330, 514, v, 22, PALE, 'text-anchor="end"')), 2.4)

  // Systems panel, top left: five bars that jitter.
  let bars = text(216, 126, 'SYSTEMS', 17, PALE, 'letter-spacing="2"') + line('M216 136H494', DIM, 1.5)
  ;['PWR', 'THRUST', 'O2', 'NAV', 'COMMS'].forEach((name, i) => {
    const y = 164 + i * 28, base = [0.92, 0.6, 0.98, 0.8, 0.7][i]
    bars += text(216, y, name, 16, C) + `<rect x="300" y="${y - 13}" width="160" height="12" fill="none" stroke="${DIM}" stroke-width="1.5"/>` +
      fr([0, 1, 2].map((k) => { const w = Math.round(160 * Math.min(1, base + (rnd() - 0.5) * 0.14)); return `<rect x="300" y="${y - 13}" width="${w}" height="12" fill="${i === 1 ? AMBER : C}" opacity=".75"/>` + text(468, y, `${Math.round(w / 1.6)}`, 15, PALE) }), [1.2, 1.8, 3.6, 2.4, 3][i])
  })
  const systems = brackets(200, 98, 310, 194, 14, DIM, 2) + bars

  // Radar, bottom left: a sweep turns over range rings while contacts blink.
  const radar = `<g transform="translate(300 770)">` + ring(120, C, 2) + ring(80, DIM, 1.5) + ring(40, DIM, 1.5) + line('M-120 0H120M0 -120V120', DIM, 1.5) + line(ticks(120, 130, 36), C, 1.5, 'opacity=".6"') +
    `<g style="animation:spin 6s steps(30,end) infinite"><path d="M0 0L120 0A120 120 0 0 0 85 -85Z" fill="url(#sweep)"/>${line('M0 0H120', PALE, 2.5)}</g>` +
    fr([`<circle cx="52" cy="-38" r="5" fill="${PALE}"/><circle cx="-64" cy="30" r="5" fill="${RED}"/>`, `<circle cx="52" cy="-38" r="5" fill="${C}" opacity=".5"/><circle cx="-20" cy="-84" r="5" fill="${PALE}"/>`, `<circle cx="-64" cy="30" r="5" fill="${RED}" opacity=".5"/><circle cx="-20" cy="-84" r="5" fill="${C}" opacity=".5"/>`], 3.6) +
    text(-120, 152, 'RANGE 40 KM', 15, DIM) + fr(['3 CONTACTS', '2 CONTACTS'].map((v) => text(120, 152, v, 15, PALE, 'text-anchor="end"')), 7.2) + `</g>`

  // Signal trace, bottom right.
  const wave = (seed) => { const r = rng(seed); let d = ''; for (let i = 0; i <= 36; i++) d += `${i ? 'L' : 'M'}${1076 + i * 8} ${f(910 + (r() - 0.5) * (i % 9 < 3 ? 60 : 20))}`; return line(d, C, 2) }
  const signal = brackets(1060, 856, 320, 96, 14, DIM, 2) + text(1076, 880, 'SIGNAL', 15, DIM) + line('M1076 910H1364', DIM, 1, 'stroke-dasharray="4 6"') + fr([11, 22, 33].map(wave), 0.6) + fr(['-42 dB', '-40 dB', '-44 dB'].map((v) => text(1364, 880, v, 15, PALE, 'text-anchor="end"')), 1.8)

  // Integrity cells, top right: a honeycomb with cells that light in turn.
  const cell = (cx, cy, r) => { let d = ''; for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i + Math.PI / 6; d += `${i ? 'L' : 'M'}${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}` } return d + 'Z' }
  const cells = []
  for (let row = 0; row < 2; row++) for (let col = 0; col < 6; col++) cells.push([500 + col * 42 + (row % 2) * 21, 872 + row * 36])
  const comb = cells.map(([x, y]) => `<path d="${cell(x, y, 22)}" fill="none" stroke="${DIM}" stroke-width="1.5"/>`).join('') +
    fr([0, 1, 2].map((k) => cells.filter((_, i) => (i * 7 + k * 5) % 6 < 2).map(([x, y], j) => `<path d="${cell(x, y, 17)}" fill="${j === 2 && k === 1 ? AMBER : C}" opacity=".5"/>`).join('')), 2.4) +
    text(478, 836, 'INTEGRITY', 15, DIM) + fr(['98%', '97%', '98%'].map((v) => text(732, 836, v, 17, PALE, 'text-anchor="end"')), 2.4)

  // The target box: hops between three contacts, closes in, then locks.
  const target = `<g style="animation:hop 9s steps(1,end) infinite">` +
    fr([brackets(580, 210, 120, 120, 26) + text(640, 362, 'SEARCH', 15, DIM, 'text-anchor="middle"'),
      brackets(596, 226, 88, 88, 22, PALE) + `<circle cx="640" cy="270" r="4" fill="${PALE}"/>` + text(640, 362, 'TRACKING', 15, C, 'text-anchor="middle"'),
      brackets(596, 226, 88, 88, 22, AMBER, 3.5) + `<circle cx="640" cy="270" r="4" fill="${AMBER}"/>` + line('M640 240V256M640 284V300M610 270H626M654 270H670', AMBER, 2) + text(640, 362, 'LOCK 2.4 KM', 15, AMBER, 'text-anchor="middle"')], 3) + `</g>`

  // A column of raw data down the right edge, and a status line at the bottom.
  const column = fr([0, 1, 2].map(() => { let s = ''; for (let i = 0; i < 9; i++) s += text(1556, 600 + i * 22, `${hex4(rnd)} ${hex4(rnd)}`, 14, i % 4 === 0 ? C : DIM, 'text-anchor="end"'); return s }), 1.2)
  const status = fr(['SYS NOMINAL', 'LINK STABLE', 'SCAN COMPLETE', 'ALL SYSTEMS GO'].map((v) => text(800, 962, v, 19, PALE, 'text-anchor="middle" letter-spacing="3"')), 8) + fr([`<rect x="906" y="946" width="11" height="18" fill="${C}"/>`, ''], 1) + line('M620 976H980', DIM, 1.5)

  // The helmet itself: dark padding in the corners with a lit edge, and visor arcs at the sides.
  const shell = `<path d="M0 0H300Q90 60 0 260Z" fill="#010306"/><path d="M1600 0H1300Q1510 60 1600 260Z" fill="#010306"/><path d="M0 1000V800Q100 940 300 1000Z" fill="#010306"/><path d="M1600 1000V800Q1500 940 1300 1000Z" fill="#010306"/>` +
    line('M300 0Q90 60 0 260M1300 0Q1510 60 1600 260M0 800Q100 940 300 1000M1600 800Q1500 940 1300 1000', C, 2, 'opacity=".45"') +
    line('M480 330Q440 470 480 610', DIM, 2) + line('M1572 300Q1596 440 1572 580', DIM, 2)

  return svgDoc({
    defs,
    css: FRAME_CSS +
      `@keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}@keyframes tape{0%{transform:translate(0,0)}100%{transform:translate(-960px,0)}}@keyframes ladder{0%{transform:translate(0,0)}100%{transform:translate(0,480px)}}` +
      `@keyframes hop{0%{transform:translate(0,0)}33.333%{transform:translate(250px,110px)}66.666%{transform:translate(-110px,190px)}}@keyframes wash{0%{transform:translate(0,-140px)}100%{transform:translate(0,1060px)}}`,
    body:
      `<rect width="${W}" height="${H}" fill="url(#bg)"/><rect width="${W}" height="${H}" fill="url(#grid)"/>` +
      dial + target + tape + ladder + systems + radar + signal + comb + column + status +
      `<g style="animation:wash 8s steps(40,end) infinite"><rect width="${W}" height="110" fill="url(#scan)"/><rect y="110" width="${W}" height="2.5" fill="${PALE}" opacity=".4"/></g>` +
      shell,
  })
}

// OLED Interior Live's picture for wherever its shader (tools/shaders/oled-interior-live.ts) does not
// play: the same copper, black boards, and silver cables in plain vector, behind a sheet of pixels.
// The pixels are one small tile of red and blue diamonds and green dots, shown through soft windows
// that brighten and dim in turn. The blower turns. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const X = (x) => f(928 + x * 1000), Y = (y) => f(1000 - y * 1000)
const box = (x, y, w, h, fill, rest = '') => `<rect x="${X(x - w)}" y="${Y(y + h)}" width="${f(w * 2000)}" height="${f(h * 2000)}" fill="${fill}"${rest}/>`
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const pipeAt = (k, y) => -0.52 + (k - 1.5) * (0.026 + 0.03 * smooth(0.47, 0.6, y))
const CHIPS = [[0.425, 0.785, 0.022, 0.03], [0.48, 0.785, 0.022, 0.03], [0.6, 0.79, 0.017, 0.017], [0.425, 0.45, 0.02, 0.02], [0.5, 0.435, 0.024, 0.013], [-0.1, 0.222, 0.026, 0.017], [0.04, 0.222, 0.036, 0.019], [0.17, 0.222, 0.015, 0.012], [-0.2, 0.222, 0.014, 0.014]]
const SCREWS = [[0.392, 0.847], [0.632, 0.847], [0.392, 0.383], [0.632, 0.383], [-0.285, 0.222], [0.285, 0.222], [-0.63, 0.253], [-0.41, 0.253], [-0.63, 0.107], [-0.41, 0.107], [-0.17, 0.72], [0.17, 0.72], [-0.17, 0.42], [0.17, 0.42]]

export default function scene() {
  const rnd = rng(0x01ed)
  const board = (x, y, w, h) => box(x + 0.004, y - 0.008, w, h, '#000', ' opacity=".5"') + box(x, y, w, h, '#12131a', ' rx="4"') + box(x, y, w - 0.0045, h - 0.0045, 'none', ' stroke="#8a6326" stroke-width="1.6"')
  let traces = '', vias = '', bits = ''
  const strew = (x0, x1, y0, y1, lines, parts) => {
    for (let i = 0; i < lines; i++) { const x = x0 + ((i + 0.5) / lines) * (x1 - x0), span = y1 - y0, a = y0 + rnd() * span * 0.5, b = Math.min(y1, a + span * (0.2 + rnd() * 0.5)), j = rnd() > 0.5 ? 9 : -9; traces += `M${X(x)} ${Y(a)}V${Y((a + b) / 2)}l${j} -9V${Y(b)}`; if (i % 2) vias += `M${X(x)} ${Y(a)}h.1` }
    for (let i = 0; i < parts; i++) bits += `M${X(x0 + rnd() * (x1 - x0))} ${Y(y0 + rnd() * (y1 - y0))}${rnd() > 0.5 ? 'h8' : 'v8'}`
  }
  strew(0.392, 0.63, 0.385, 0.845, 44, 80); strew(-0.63, -0.41, 0.108, 0.252, 34, 30); strew(-0.28, 0.28, 0.195, 0.25, 60, 40)
  const chips = CHIPS.map(([x, y, w, h]) => box(x, y, w + 0.004, h + 0.004, 'none', ' stroke="#b98a42" stroke-width="5" stroke-dasharray="2.3 2.3"') + box(x, y, w, h, '#0c0d11')).join('')
  let fins = ''
  for (let i = 0; i < 29; i++) fins += `M${X(-0.641)} ${f(Y(0.862) + 5 + i * 9.8)}h242`
  const pipes = [0, 1, 2, 3].map((k) => {
    const d = 'M' + Array.from({ length: 27 }, (_, i) => { const y = 0.395 + (i / 26) * 0.505; return `${X(pipeAt(k, y))} ${Y(y)}` }).join('L')
    return `<path d="${d}" stroke="#6e3619" stroke-width="18.4"/><path d="${d}" stroke="#c4703c" stroke-width="13"/><path d="${d}" stroke="#f2b07e" stroke-width="3.4" transform="translate(-3 0)"/>`
  }).join('')
  let comb = ''
  for (let j = 0; j < 36; j++) comb += `M0 ${f(14 + j * 29.4)}${Array.from({ length: 48 }, () => 'l17 -9l17 9').join('')}`
  const cables = [0, 1, 2, 3].map((k) => { const x = -0.21 + 0.14 * k; return box(x, 0.158, 0.044, 0.034, 'url(#oiWire)') + box(x + 0.01, 0.084, 0.044, 0.04, 'url(#oiWire)') + box(x, 0.184, 0.044, 0.006, '#1d3fb0') + box(x + 0.01, 0.05, 0.044, 0.007, '#1d3fb0') + box(x, 0.193, 0.05, 0.006, '#111217') }).join('')
  const films = Array.from({ length: 16 }, (_, n) => { const x = -0.72 + 0.09 * (n + 0.5); return box(x, 0.012, 0.031, 0.022, '#7a481c', ' rx="2"') + box(x, 0.015, 0.019, 0.0036, '#08080b') }).join('')
  const chokes = [0, 1, 2].map((k) => `<circle cx="${X(-0.6 + 0.048 * k)}" cy="${Y(0.215)}" r="11.5" fill="none" stroke="#c26c36" stroke-width="12"/><circle cx="${X(-0.6 + 0.048 * k)}" cy="${Y(0.215)}" r="11.5" fill="none" stroke="#6e3316" stroke-width="12" stroke-dasharray="1.2 2.2"/>`).join('')
  const caps = [0, 1, 2, 3, 4].map((k) => `<circle cx="${X(-0.61 + 0.036 * k)}" cy="${Y(0.142)}" r="15" fill="#08080b"/><circle cx="${X(-0.61 + 0.036 * k)}" cy="${Y(0.142)}" r="12" fill="#c2974a"/><path d="M${f(X(-0.61 + 0.036 * k) - 6)} ${f(Y(0.142) - 6)}l12 12m0 -12l-12 12" stroke="#5f4418" stroke-width="2"/>`).join('')
  let dimples = ''
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) dimples += `<circle cx="${f(X(0.525) - 36 + i * 24)}" cy="${f(Y(0.615) - 36 + j * 24)}" r="5"/>`
  let vanes = ''
  for (let i = 0; i < 23; i++) { const a = (i / 23) * Math.PI * 2, b = a + 0.32; vanes += `M${f(39 * Math.cos(a))} ${f(39 * Math.sin(a))}Q${f(58 * Math.cos(a + 0.08))} ${f(58 * Math.sin(a + 0.08))} ${f(73 * Math.cos(b))} ${f(73 * Math.sin(b))}` }
  const screws = SCREWS.map(([x, y], i) => `<g transform="translate(${X(x)} ${Y(y)}) rotate(${i * 50})"><circle r="8.8" fill="#b08a44"/><path d="M-5.6 0H5.6M0 -5.6V5.6" stroke="#2e220c" stroke-width="2.4"/></g>`).join('')
  // Three soft windows onto the lit pixels, each its own color.
  const lights = [[250, 150, 430, 170, '#ff3fa0', '#5a4bff', 0], [90, 420, 330, 190, '#3f6bff', '#28d8ff', 3], [1500, 640, 380, 170, '#7a4bff', '#ff4fc0', 6]].map(([cx, cy, rx, ry, , , at], i) => `<g mask="url(#oiM${i})" style="animation:oi-lit ${onTick(9 + i * 1.6)}s steps(${30 + i * 5},end) -${onTick(at)}s infinite"><rect width="${W}" height="${H}" fill="url(#oiPix${i})"/></g>`).join('')
  const tile = (id, r, g, b) => `<pattern id="${id}" width="25" height="25" patternUnits="userSpaceOnUse">${[[6.25, 6.25, r, 3.6], [18.75, 18.75, r, 3.6], [18.75, 6.25, b, 4.2], [6.25, 18.75, b, 4.2]].map(([x, y, c, s]) => `<path d="M${x} ${f(y - s)}l${s} ${s}l-${s} ${s}l-${s} -${s}z" fill="${c}"/>`).join('')}${[[0, 0], [25, 0], [0, 25], [25, 25], [12.5, 12.5], [12.5, 0], [12.5, 25], [0, 12.5], [25, 12.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${g}"/>`).join('')}</pattern>`
  const mask = (i, cx, cy, rx, ry) => `<radialGradient id="oiG${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx} ${cy}) rotate(-14) scale(${rx} ${ry})"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="oiM${i}"><rect width="${W}" height="${H}" fill="url(#oiG${i})"/></mask>`
  return svgDoc({
    defs: `${tile('oiPix0', '#ff3a4c', '#5a4a30', '#5560ff')}${tile('oiPix1', '#3a2030', '#1fc48a', '#3f7bff')}${tile('oiPix2', '#e0305c', '#2a5a50', '#6a62ff')}${mask(0, 260, 130, 430, 190)}${mask(1, 60, 400, 380, 210)}${mask(2, 1500, 660, 380, 190)}<linearGradient id="oiCu" x2="1" y2="1"><stop offset="0" stop-color="#e09058"/><stop offset=".5" stop-color="#b8683a"/><stop offset="1" stop-color="#8a4a26"/></linearGradient><pattern id="oiWire" width="4.4" height="8" patternUnits="userSpaceOnUse"><path d="M0 0h4.4v8h-4.4z" fill="#a4a7b2"/><path d="M0 0v8" stroke="#6b6e79" stroke-width="2"/></pattern><linearGradient id="oiCalm"><stop offset=".26" stop-color="#07070a" stop-opacity="0"/><stop offset=".41" stop-color="#07070a" stop-opacity=".62"/><stop offset=".76" stop-color="#07070a" stop-opacity=".62"/><stop offset=".9" stop-color="#07070a" stop-opacity="0"/></linearGradient>`,
    css: '@keyframes oi-spin{to{transform:rotate(-360deg)}}@keyframes oi-lit{0%,100%{opacity:1}50%{opacity:.35}}',
    body: `<rect width="${W}" height="${H}" fill="#15161b"/><path d="${comb}" stroke="#1c1e25" stroke-width="2" fill="none"/>${box(-0.128, 0.925, 0.8, 0.012, '#8e5129')}${box(-0.128, 0.305, 0.8, 0.008, '#8e5129')}${board(0.512, 0.615, 0.132, 0.245)}${board(-0.52, 0.18, 0.122, 0.086)}${board(0, 0.222, 0.3, 0.036)}${box(0, 0.045, 0.75, 0.014, '#14151b')}<path d="${traces}" stroke="#7a5a22" stroke-width="2" fill="none"/><path d="${vias}" stroke="#cf9c48" stroke-width="5" stroke-linecap="round"/><path d="${bits}" stroke="#82838c" stroke-width="4"/>${chips}${box(-0.516, 0.712, 0.121, 0.142, '#000', ' opacity=".45"')}${box(-0.52, 0.722, 0.121, 0.142, '#24262e')}<path d="${fins}" stroke="#6d717e" stroke-width="4.6"/>${box(-0.52, 0.87, 0.125, 0.007, '#83879a', ' rx="2"')}<g fill="none" stroke-linecap="round">${pipes}</g>${box(-0.515, 0.39, 0.105, 0.075, '#000', ' opacity=".45"')}${box(-0.52, 0.4, 0.105, 0.075, '#3a3d49', ' rx="8"')}${box(-0.52, 0.4, 0.074, 0.058, 'url(#oiCu)', ' rx="6"')}${box(-0.52, 0.4, 0.052, 0.036, 'none', ' rx="4" stroke="#6e3619" stroke-width="2.4"')}${[-1, 1].map((a) => [-1, 1].map((b) => `<circle cx="${X(-0.52 + 0.09 * a)}" cy="${Y(0.4 + 0.06 * b)}" r="11" fill="#8b8f9d"/><circle cx="${X(-0.52 + 0.09 * a)}" cy="${Y(0.4 + 0.06 * b)}" r="6" fill="#c3c7d3"/>`).join('')).join('')}${box(0.529, 0.605, 0.079, 0.079, '#000', ' opacity=".45"')}${box(0.525, 0.615, 0.079, 0.079, 'url(#oiCu)', ' rx="6"')}${box(0.525, 0.615, 0.06, 0.06, '#c97c48', ' rx="12"')}<g fill="#8f4f2a">${dimples}</g>${[0, 1, 2, 3].map((k) => box(0.632, 0.5 + 0.078 * k, 0.02, 0.026, '#8d909c') + box(0.632, 0.5 + 0.078 * k, 0.012, 0.018, '#50535f')).join('')}${chokes}${caps}${cables}<path d="M${X(0.245)} ${Y(0.24)}H${X(0.33)}V${Y(0.462)}H${X(0.386)}" stroke="#9a9da8" stroke-width="44" fill="none"/><path d="M${X(0.245)} ${Y(0.25)}H${X(0.32)}V${Y(0.472)}H${X(0.38)}M${X(0.245)} ${Y(0.23)}H${X(0.34)}V${Y(0.452)}H${X(0.38)}" stroke="#686b76" stroke-width="2" fill="none"/>${films}${box(0.572, 0.183, 0.066, 0.061, '#1b1c23', ' rx="6"')}<g transform="translate(${X(0.522)} ${Y(0.218)})"><circle r="96" fill="#1b1c23"/><circle r="78" fill="#07070a" stroke="#b8683a" stroke-width="5"/><g style="animation:oi-spin 1.6s steps(16,end) infinite"><path d="${vanes}" stroke="#6b6f7c" stroke-width="5" fill="none"/></g><circle r="34" fill="url(#oiCu)"/></g>${screws}${lights}<rect width="${W}" height="${H}" fill="url(#oiCalm)"/><path d="M980 0h70L500 1000h-70z" fill="#fff" opacity=".025"/>`,
  })
}

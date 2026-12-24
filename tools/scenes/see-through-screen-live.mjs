// See-Through Screen Live's picture for wherever its shader (tools/shaders/see-through-screen-live.ts)
// does not play: the same parts in the same places, in plain vector. The lamps on the boards blink
// and data runs down the gold ribbons, in steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// From the shader's places, in window heights from the middle of the chat, to points.
const X = (x) => f(928 + x * 1000), Y = (y) => f(1000 - y * 1000)
const box = (x, y, w, h, fill, rest = '') => `<rect x="${X(x - w)}" y="${Y(y + h)}" width="${f(w * 2000)}" height="${f(h * 2000)}" fill="${fill}"${rest}/>`
const CANS = [[-0.6, 0.73, 31], [-0.532, 0.735, 26], [-0.6, 0.655, 22], [-0.425, 0.4, 17], [-0.425, 0.44, 17], [-0.466, 0.4, 14], [-0.466, 0.436, 11], [0.428, 0.8, 13], [0.458, 0.8, 13], [0.6, 0.47, 12]]
const CHIPS = [[0.44, 0.7, 0.024, 0.014], [0.44, 0.655, 0.024, 0.014], [0.58, 0.76, 0.02, 0.028], [0.45, 0.52, 0.015, 0.015], [-0.03, 0.217, 0.03, 0.017], [0.1, 0.217, 0.016, 0.014], [-0.15, 0.217, 0.014, 0.014], [-0.54, 0.36, 0.02, 0.011]]
const PLUGS = [[-0.408, 0.545, 0.009, 0.045], [-0.6, 0.325, 0.026, 0.01], [0.399, 0.6, 0.009, 0.034], [0.41, 0.435, 0.026, 0.009], [0.21, 0.217, 0.008, 0.026], [-0.21, 0.217, 0.007, 0.02]]
const SCREWS = [[-0.633, 0.787], [-0.4, 0.787], [-0.633, 0.293], [-0.4, 0.293], [0.392, 0.847], [0.632, 0.847], [0.392, 0.393], [0.632, 0.393], [-0.24, 0.217], [0.24, 0.217], [-0.17, 0.72], [0.17, 0.72], [-0.17, 0.4], [0.17, 0.4], [-0.7, 0.55], [0.69, 0.27]]
const LAMPS = [[0.505, 0.822, '#3dff7a'], [0.523, 0.822, '#ffa02e'], [0.62, 0.7, '#4aa0ff'], [-0.41, 0.63, '#3dff7a']]

export default function scene() {
  const rnd = rng(0x5ee7)
  let bits = ''
  const strew = (x0, x1, y0, y1, n) => { for (let i = 0; i < n; i++) { const x = X(x0 + rnd() * (x1 - x0)), y = Y(y0 + rnd() * (y1 - y0)), up = rnd() > 0.6; bits += `<path d="M${x} ${y}${up ? 'v9' : 'h9'}" stroke="#a3a5ab"/><path d="M${up ? x : f(x + 2.3)} ${up ? f(y + 2.3) : y}${up ? 'v4.4' : 'h4.4'}" stroke="${rnd() > 0.5 ? '#8a6a3c' : '#15161a'}"/>` } }
  strew(-0.63, -0.41, 0.3, 0.78, 110); strew(0.4, 0.63, 0.41, 0.84, 120); strew(-0.23, 0.23, 0.196, 0.238, 46)
  let traces = ''
  for (let i = 0; i < 40; i++) { const x = 0.392 + (i / 40) * 0.236, a = 0.42 + rnd() * 0.18, b = a + 0.08 + rnd() * 0.2, j = rnd() > 0.5 ? 12 : -12; traces += `M${X(x)} ${Y(a)}V${Y((a + b) / 2)}l${j} -12V${Y(Math.min(b, 0.84))}` }
  for (let i = 0; i < 30; i++) { const x = -0.24 + (i / 30) * 0.48; traces += `M${X(x)} ${Y(0.19)}V${Y(0.206)}l8 -8V${Y(0.244)}` }
  const cans = CANS.map(([x, y, r]) => `<circle cx="${f(X(x) + r * 0.25)}" cy="${f(Y(y) + r * 0.45)}" r="${r}" fill="#000" opacity=".4"/><circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="#0c0e16"/><circle cx="${X(x)}" cy="${Y(y)}" r="${f(r * 0.8)}" fill="url(#ssTop)"/><path d="M${f(X(x) - r * 0.42)} ${f(Y(y) - r * 0.42)}l${f(r * 0.84)} ${f(r * 0.84)}m0 -${f(r * 0.84)}l-${f(r * 0.84)} ${f(r * 0.84)}" stroke="#3a3c44" stroke-width="2"/>`).join('')
  const chips = CHIPS.map(([x, y, w, h]) => box(x, y, w + 0.005, h + 0.005, 'none', ` stroke="#8b8d95" stroke-width="5" stroke-dasharray="2.3 2.3"`) + box(x, y, w, h, '#101116')).join('')
  const fins = (x, y, w, h, up) => box(x, y, w, h, '#2f323a') + Array.from({ length: Math.round((up ? h : w) * 2000 / 9.2) }, (_, i) => up ? `<path d="M${X(x - w)} ${f(Y(y + h) + i * 9.2 + 4)}h${f(w * 2000)}" stroke="#8d929e" stroke-width="4.4"/>` : `<path d="M${f(X(x - w) + i * 9.2 + 4)} ${Y(y + h)}v${f(h * 2000)}" stroke="#8d929e" stroke-width="4.4"/>`).join('')
  let pins = ''
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) pins += `<path d="M${f(X(0.5135) + i * 11.2)} ${f(Y(0.6315) + j * 11.2)}h6.6v6.6h-6.6z"/>`
  let coil = ''
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, b = a + 0.16; coil += `M${f(X(-0.6) + 12 * Math.cos(a))} ${f(Y(0.415) + 12 * Math.sin(a))}L${f(X(-0.6) + 36 * Math.cos(b))} ${f(Y(0.415) + 36 * Math.sin(b))}` }
  const wires = ['#a81c18', '#a87c12', '#121215', '#16161a', '#8d8d88', '#1a4aa8'].map((c, k) => {
    const d = Array.from({ length: 41 }, (_, i) => { const s = i / 40, a = 0.565 - 0.0085 * k, b = 0.622 - 0.0085 * k; return `${X(-0.4 + 0.792 * s)} ${Y(a + (b - a) * s - 0.1 * Math.sin(s * 3.14) + 0.008 * Math.sin(s * 11 + k * 1.9) + 0.004 * Math.sin(s * 29 + k * 4))}` }).join('L')
    return `<path d="M${d}" stroke="${c}" stroke-width="6.4"/>`
  }).join('')
  let ribbons = ''
  for (let n = 0; n < 7; n++) {
    const x = -0.232 + 0.0663 * (n + 0.5), secs = onTick(2.2 + (n % 3) * 0.5)
    ribbons += `<path d="M${X(x - 0.0235)} ${Y(0.188)}h47l-3 166h-41z" fill="#8f5c1c"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${f(X(x - 0.0185) + i * 6)} ${Y(0.188)}v166" stroke="#5f3a10" stroke-width="1.6"/>`).join('')}${box(x, 0.1, 0.013, 0.0035, '#08080a')}<rect x="${X(x - 0.02)}" y="812" width="40" height="22" fill="url(#ssData)" style="animation:ss-run ${secs}s steps(${Math.round(secs * 10)},end) -${onTick(n * 0.37)}s infinite"/>`
  }
  const speaker = (x) => box(x + 0.004, 0.157, 0.13, 0.062, '#000', ' rx="12" opacity=".45"') + box(x, 0.165, 0.13, 0.062, '#131419', ' rx="12"') + [-58, 58].map((d) => `<circle cx="${f(X(x) + d)}" cy="835" r="46" fill="#2b2d34"/><circle cx="${f(X(x) + d)}" cy="835" r="40" fill="#0b0b0e"/><circle cx="${f(X(x) + d)}" cy="835" r="31" fill="url(#ssCone)"/><circle cx="${f(X(x) + d)}" cy="835" r="12" fill="#2f3138"/>`).join('')
  const screws = SCREWS.map(([x, y], i) => `<g transform="translate(${X(x)} ${Y(y)}) rotate(${i * 40})"><circle r="9.2" fill="#8c8f98"/><path d="M-6 0H6M0 -6V6" stroke="#1c1d22" stroke-width="2.4"/></g>`).join('')
  let slots = ''
  for (let j = 0; j < 2; j++) for (let i = 0; i < 84; i++) slots += `M${f(212 + i * 17)} ${j ? 82 : 52}v14`
  const lamps = LAMPS.map(([x, y, c], i) => `<g${i === 3 ? '' : ` style="animation:ss-blink ${onTick(1.6 + i * 0.9)}s steps(4,end) infinite"`}><circle cx="${X(x)}" cy="${Y(y)}" r="22" fill="${c}" opacity=".2"/><circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="${c}"/></g>`).join('')
  let foot = ''
  for (let i = 0; i < 54; i++) foot += `<circle cx="${f(13 + i * 30)}" cy="991" r="5"/>`
  return svgDoc({
    defs: '<linearGradient id="ssPlate" x2=".3" y2="1"><stop offset="0" stop-color="#3a3f4a"/><stop offset="1" stop-color="#262a33"/></linearGradient><linearGradient id="ssTop" x2="1" y2="1"><stop offset="0" stop-color="#b9bcc6"/><stop offset="1" stop-color="#73767f"/></linearGradient><radialGradient id="ssCone"><stop offset="0" stop-color="#101114"/><stop offset="1" stop-color="#26282e"/></radialGradient><linearGradient id="ssData" x2="0" y2="1"><stop offset="0" stop-color="#9fe4ff" stop-opacity="0"/><stop offset=".6" stop-color="#9fe4ff" stop-opacity=".7"/><stop offset="1" stop-color="#9fe4ff" stop-opacity="0"/></linearGradient><linearGradient id="ssFoot" x2="0" y2="1"><stop offset="0" stop-color="#8fb4ff" stop-opacity="0"/><stop offset="1" stop-color="#8fb4ff" stop-opacity=".4"/></linearGradient><linearGradient id="ssCalm"><stop offset=".26" stop-color="#0a0b0f" stop-opacity="0"/><stop offset=".41" stop-color="#0a0b0f" stop-opacity=".62"/><stop offset=".76" stop-color="#0a0b0f" stop-opacity=".62"/><stop offset=".9" stop-color="#0a0b0f" stop-opacity="0"/></linearGradient>',
    css: '@keyframes ss-blink{0%,100%{opacity:1}50%{opacity:.2}}@keyframes ss-run{0%{transform:none;opacity:1}70%{transform:translateY(144px);opacity:1}71%,100%{transform:translateY(144px);opacity:0}}',
    body: `<rect width="${W}" height="${H}" fill="url(#ssPlate)"/><g fill="none" stroke-width="10" stroke-linecap="round"><rect x="153" y="62" width="1550" height="836" rx="50" stroke="#4a505c"/><rect x="693" y="205" width="470" height="470" rx="30" stroke="#464c58"/><path d="${slots}" stroke="#05060a"/></g>${box(-0.512, 0.532, 0.128, 0.262, '#000', ' opacity=".4"')}${box(-0.517, 0.54, 0.128, 0.262, '#7c4818', ' rx="6"')}${box(0.518, 0.612, 0.132, 0.24, '#000', ' opacity=".4"')}${box(0.512, 0.62, 0.132, 0.24, '#0b3c30', ' rx="5"')}${box(0, 0.217, 0.255, 0.034, '#0b3a34', ' rx="4"')}<path d="${traces}" stroke="#1d6b50" stroke-width="2.2" fill="none"/><g fill="none" stroke-width="4.8">${bits}</g>${fins(-0.435, 0.7, 0.02, 0.062, true)}${fins(-0.575, 0.505, 0.045, 0.02, false)}${box(-0.505, 0.612, 0.05, 0.036, '#121216')}${box(-0.505, 0.612, 0.034, 0.041, '#c48a18', ' rx="5"')}<path d="M${X(-0.517)} ${Y(0.653)}v82M${X(-0.493)} ${Y(0.653)}v82" stroke="#7f560c" stroke-width="2"/><circle cx="${X(-0.6)}" cy="${Y(0.415)}" r="36" fill="#6d3410"/><path d="${coil}" stroke="#d0772e" stroke-width="3.4"/><circle cx="${X(-0.6)}" cy="${Y(0.415)}" r="11" fill="#23120a"/>${chips}${box(0.555, 0.59, 0.0448, 0.0448, '#2c2f37')}<g fill="#a2a6b1">${pins}</g>${[0, 1, 2, 3].map((k) => box(0.42 + 0.062 * k, 0.398, k === 3 ? 0.019 : 0.025, 0.019, '#8b8e98', ' rx="2"') + box(0.42 + 0.062 * k, 0.386, 0.008, 0.0035, '#22242a')).join('')}${cans}${ribbons}${PLUGS.map(([x, y, w, h]) => box(x, y, w, h, '#c9c6b8', ' rx="1.5"') + box(x, y, w * (w < h ? 0.4 : 0.86), h * (w < h ? 0.86 : 0.4), '#4a4536')).join('')}<path d="M${X(0.21)} ${Y(0.217)}L${X(0.41)} ${Y(0.44)}" stroke="#9498a2" stroke-width="42"/><path d="M${X(0.2)} ${Y(0.226)}L${X(0.4)} ${Y(0.449)}M${X(0.22)} ${Y(0.208)}L${X(0.42)} ${Y(0.431)}" stroke="#6d717b" stroke-width="2"/><g fill="none">${wires}</g>${box(-0.21, 0.478, 0.0045, 0.034, '#0e0e12')}${box(0.21, 0.49, 0.0045, 0.034, '#0e0e12')}${speaker(-0.512)}${speaker(0.512)}${screws}${lamps}<rect y="900" width="${W}" height="100" fill="url(#ssFoot)"/><g fill="#dbe7ff">${foot}</g><rect width="${W}" height="${H}" fill="url(#ssCalm)"/><path d="M980 0h70L500 1000h-70z" fill="#fff" opacity=".025"/>`,
  })
}

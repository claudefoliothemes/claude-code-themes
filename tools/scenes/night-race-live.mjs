// Night Race Live's picture for wherever its shader (tools/shaders/night-race-live.ts) does not
// play: the same circuit drawn as plain lines from the same measures. The ribbons of light are
// strokes that follow the track, a brighter dash runs along each one as a car does, the
// grandstand's lights blink, and the floodlights twinkle, in steps. Every change lands on the
// shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

const X = (x) => 928 + x * 1000
const Y = (y) => 1000 - y * 1000
const HALF = 0.032
const TAU = Math.PI * 2
const { cos, sin, hypot, abs, max, min } = Math
// The middle line of the track and its first and second rates of change, as in the shader.
const at = (a) => [-0.11 + 0.52 * (cos(a) + 0.16 * cos(2 * a + 1) + 0.09 * cos(3 * a + 0.3) + 0.05 * cos(5 * a)), 0.5 + 0.31 * (sin(a) + 0.2 * sin(2 * a + 0.4) - 0.14 * sin(3 * a + 1.3) + 0.06 * sin(4 * a + 2))]
const d1 = (a) => [-0.52 * (sin(a) + 0.32 * sin(2 * a + 1) + 0.27 * sin(3 * a + 0.3) + 0.25 * sin(5 * a)), 0.31 * (cos(a) + 0.4 * cos(2 * a + 0.4) - 0.42 * cos(3 * a + 1.3) + 0.24 * cos(4 * a + 2))]
const d2 = (a) => [-0.52 * (cos(a) + 0.64 * cos(2 * a + 1) + 0.81 * cos(3 * a + 0.3) + 1.25 * cos(5 * a)), 0.31 * (-sin(a) - 0.8 * sin(2 * a + 0.4) + 1.26 * sin(3 * a + 1.3) - 0.96 * sin(4 * a + 2))]
const bendAt = (a) => { const [x1, y1] = d1(a), [x2, y2] = d2(a), v = hypot(x1, y1); return max(-1, min(1, ((x1 * y2 - y1 * x2) / (v * v * v)) * 0.09)) }
// A spot beside the middle line: `side` is how far to the left of the way the cars go.
const beside = (a, side) => { const [x, y] = at(a), [x1, y1] = d1(a), v = hypot(x1, y1); return [X(x - (y1 / v) * side), Y(y + (x1 / v) * side)] }
const STEPS = 200
// A line that follows the track between two angles. `side` may depend on the angle.
const line = (from, to, side, close = false) => {
  let d = ''
  const n = Math.max(2, Math.round(((to - from) / TAU) * STEPS))
  for (let i = 0; i <= n - (close ? 1 : 0); i++) { const a = from + ((to - from) * i) / n, [x, y] = beside(a, typeof side === 'function' ? side(a) : side); d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}` }
  return d + (close ? 'z' : '')
}
// Stretches of the lap where the track bends hard enough for kerbs.
const bends = []
{ let open = null; for (let i = 0; i <= STEPS; i++) { const a = (i / STEPS) * TAU, on = abs(bendAt(a)) > 0.42; if (on && open === null) open = a; if (!on && open !== null) { bends.push([open, a]); open = null } } }
const LAMPS = [[0.559, 0.624], [0.143, 0.891], [-0.463, 0.862], [-0.803, 0.559], [-0.618, 0.211], [-0.049, 0.082], [0.474, 0.269]]
// Ribbons: where across the track, color, and how long a car takes to go round.
const RIBBONS = [[-0.74, '#ff2a16', 20], [-0.46, '#ff3a1c', 22.8], [-0.16, '#ffe9bd', 17.2], [0.14, '#fff1cf', 24.4], [0.44, '#ff3a1c', 15.2], [0.74, '#ff2a16', 21.2]]
// The starting line, as an angle, and the straight beside it.
const START = (0.585 - 0.5) * TAU

export default function scene() {
  const racing = (k) => (a) => (k * (1 - 0.3 * abs(bendAt(a))) + max(-0.36, min(0.36, bendAt(a) * 0.36))) * HALF * 0.78
  const lap = line(0, TAU, 0, true)
  const gravel = bends.map(([a, b]) => `<path d="${line(a, b, (t) => -Math.sign(bendAt(t)) * (HALF + 0.024))}"/>`).join('')
  const kerbs = bends.map(([a, b]) => `<path d="${line(a, b, HALF + 0.004)}"/><path d="${line(a, b, -HALF - 0.004)}"/>`).join('')
  const ribbons = RIBBONS.map(([k, color]) => `<path d="${line(0, TAU, racing(k), true)}" stroke="${color}"/>`).join('')
  const cars = RIBBONS.map(([k, color, secs], i) => `<path d="${line(0, TAU, racing(k), true)}" pathLength="1000" stroke="${color}" stroke-dasharray="${i % 2 ? '46 454' : '60 940'}" style="animation:nr-run ${onTick(secs)}s steps(${Math.round(secs * 10)},end) -${onTick(i * 2.7)}s infinite"/>`).join('')
  const stand = [0.03, 0.04, 0.05, 0.06].map((far, i) => `<path d="${line(START - 0.72, START + 0.2, -HALF - far)}" stroke="${['#8fe3d0', '#f3c97a', '#e98fb0', '#9fc4ff'][i]}" stroke-dasharray="2 ${5 + i}" style="animation:nr-blink ${onTick(1.6 + i * 0.5)}s steps(4,end) -${onTick(i * 0.4)}s infinite"/>`).join('')
  const lamps = LAMPS.map(([x, y], i) => `<g transform="translate(${f(X(x))} ${f(Y(y))})" style="animation:nr-blink ${onTick(2.4 + i * 0.3)}s steps(6,end) -${onTick(i * 0.7)}s infinite"><circle r="5" fill="#fff6dc"/><path d="M-22 0h44M0 -22v44" stroke="#fff6dc" stroke-width="1.6" opacity=".7"/></g>`).join('')
  const pools = LAMPS.map(([x, y]) => `<circle cx="${f(X(x))}" cy="${f(Y(y))}" r="230" fill="url(#nrPool)"/>`).join('')
  const [gx, gy] = beside(START, 0), [tx, ty] = d1(START), turn = f((Math.atan2(-ty, tx) * 180) / Math.PI)
  return svgDoc({
    defs: `<radialGradient id="nrPool"><stop offset="0" stop-color="#1f6a45" stop-opacity=".55"/><stop offset="1" stop-color="#1f6a45" stop-opacity="0"/></radialGradient><filter id="nrGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter><linearGradient id="nrCalm"><stop offset=".26" stop-color="#020403" stop-opacity="0"/><stop offset=".41" stop-color="#020403" stop-opacity=".62"/><stop offset=".76" stop-color="#020403" stop-opacity=".62"/><stop offset=".9" stop-color="#020403" stop-opacity="0"/></linearGradient><radialGradient id="nrEdge" r=".75"><stop offset=".45" stop-color="#020403" stop-opacity="0"/><stop offset="1" stop-color="#020403" stop-opacity=".5"/></radialGradient>`,
    css: '@keyframes nr-run{to{stroke-dashoffset:-1000}}@keyframes nr-blink{0%,100%{opacity:1}50%{opacity:.35}}',
    body: `<rect width="${W}" height="${H}" fill="#030806"/>${pools}<g fill="none" stroke="#3b3120" stroke-width="46" stroke-linecap="round">${gravel}</g><g fill="none" stroke="#b01f1a" stroke-width="9">${kerbs}</g><g fill="none" stroke="#e9e6df" stroke-width="9" stroke-dasharray="9 9">${kerbs}</g><g fill="none" stroke-linejoin="round"><path d="${lap}" stroke="#0c0d11" stroke-width="64"/><path d="${lap}" stroke="#8d8f96" stroke-width="58"/><path d="${lap}" stroke="#0c0d11" stroke-width="55"/></g><path d="${line(START - 0.62, START + 0.12, HALF + 0.021)}" fill="none" stroke="#0e1014" stroke-width="13"/><path d="${line(START - 0.6, START + 0.1, HALF + 0.043)}" fill="none" stroke="#7d7036" stroke-width="18" stroke-dasharray="15 4"/><g transform="translate(${f(gx)} ${f(gy)}) rotate(${turn})"><path d="M-3 -26h3v6.5h-3zM0 -19.5h3v6.5h-3zM-3 -13h3v6.5h-3zM0 -6.5h3v6.5h-3zM-3 0h3v6.5h-3zM0 6.5h3v6.5h-3zM-3 13h3v6.5h-3zM0 19.5h3v6.5h-3z" fill="#e9e6df"/></g><g fill="none" stroke-width="1.6">${stand}</g><g fill="none" stroke-width="9" opacity=".5" filter="url(#nrGlow)">${ribbons}</g><g fill="none" stroke-width="2.6" opacity=".8">${ribbons}</g><g fill="none" stroke-width="4.4" stroke-linecap="round">${cars}</g>${lamps}<rect width="${W}" height="${H}" fill="url(#nrEdge)"/><rect width="${W}" height="${H}" fill="url(#nrCalm)"/>`,
  })
}

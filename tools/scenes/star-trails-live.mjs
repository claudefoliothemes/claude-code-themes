// Star Trails Live's picture for wherever its shader (tools/shaders/star-trails-live.ts) does not
// play: the same long exposure in plain vector. Arcs of starlight round a still point, three ridges
// with the slopes worked out the way the shader does it, a lit tent, and the road written in car
// lights. The tent wavers and some of the car lights brighten, in steps. Every change lands on the
// shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const fract = (v) => v - Math.floor(v)
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const a = fract(x * 0.1031), b = fract(y * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); return fract((a + b + 2 * d) * (a + d)) }
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), m = (a, b, k) => a + (b - a) * k
  return m(m(hash(i, j), hash(i + 1, j), s), m(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}
const crag = (x, k) => 0.52 * (1 - Math.abs(2 * noise(x, k) - 1)) + 0.26 * (1 - Math.abs(2 * noise(x * 2.3 + 5, k + 3) - 1)) + 0.14 * noise(x * 5.3, k + 6) + 0.08 * noise(x * 13, k + 9)
const ridge = (u, k) => 0.53 - 0.1 * k + (0.2 - 0.03 * k) * (crag(u * 1.6 * (1.35 + 0.5 * k) + k * 17.3 + 3.4, k * 5 + 2) - 0.4) * (0.5 + 1.15 * Math.abs(u - 0.6 + 0.07 * k))
const slope = (u) => 0.17 + 0.17 * smooth(0.62, 0.05, u) + 0.1 * smooth(0.88, 1.02, u)
const roadAt = (d) => 0.735 + (0.035 + 0.2 * d) * Math.sin(3.1 + 8.4 * d * (1.25 - 0.45 * d)) + 0.1 * d * d
const roadWide = (d) => 0.0012 + 0.05 * d * d

export default function scene() {
  const rnd = rng(0x57a2)
  const px = W * 0.245, py = H * 0.26
  let arcs = ''
  for (let i = 0; i < 300; i++) {
    const r = 14 + 1460 * Math.pow((i + rnd()) / 300, 0.86), a = rnd() * Math.PI * 2, long = 0.6 + 0.36 * rnd(), own = rnd(), warm = rnd()
    const at = (t) => `${f(px + r * Math.cos(t))} ${f(py + r * Math.sin(t))}`
    // Nothing that would be behind the hills or off the picture from end to end.
    const seen = [0, 0.5, 1].some((k) => { const x = px + r * Math.cos(a + long * k), y = py + r * Math.sin(a + long * k); return x > -40 && x < W + 40 && y > -40 && y < 560 })
    if (seen) arcs += `<path d="M${at(a)}A${f(r)} ${f(r)} 0 0 1 ${at(a + long)}" stroke="${warm > 0.72 ? '#ecc39a' : warm > 0.4 ? '#dfe6f7' : '#9fbdf0'}" stroke-width="${f(1 + 2.6 * own ** 3)}" opacity="${f(0.16 + 0.62 * own * own)}"/>`
  }
  const hills = [0, 1, 2].map((k) => `<path d="M0 ${H}V${f(H - ridge(0, k) * H)}${Array.from({ length: 80 }, (_, i) => `L${(i + 1) * 20} ${f(H - ridge((i + 1) / 80, k) * H)}`).join('')}V${H}Z" fill="url(#st${k})"/>`).join('')
  let firs = `M0 ${H}`
  for (let i = 0; i <= 80; i++) firs += `L${i * 20} ${f(H - slope(i / 80) * H)}`
  firs += `V${H}Z`
  for (let i = 0; i < 46; i++) {
    const u = i < 34 ? rnd() * 0.42 : 0.88 + rnd() * 0.12, tall = (26 + rnd() * 60) * Math.max(smooth(0.5, 0.2, u), smooth(0.86, 0.95, u)), y = H - slope(u) * H + 6
    if (tall > 9) firs += `M${f(u * W)} ${f(y - tall)}l${f(tall * 0.2)} ${f(tall)}h-${f(tall * 0.4)}z`
  }
  // The road, from the pass down to the foot, one line to each strand.
  const strand = (lane) => Array.from({ length: 61 }, (_, i) => { const d = (i / 60) ** 0.8; return `${f((roadAt(d) + (lane - 0.5) * 2 * roadWide(d)) * W)} ${f(H - 0.365 * (1 - d) * H)}` }).join('L')
  const lights = [0.16, 0.24, 0.33, 0.42, 0.58, 0.65, 0.72, 0.79, 0.86].map((lane, i) => `<path d="M${strand(lane)}" stroke="${i < 4 ? '#e2382c' : '#ffd08a'}" stroke-width="${f(1.4 + (i % 3) * 0.8)}" opacity="${f(0.6 + (i % 4) * 0.12)}"${i % 3 === 1 ? ` style="animation:st-pass ${onTick(3.2 + i * 0.5)}s steps(10,end) infinite"` : ''}/>`).join('')
  const tx = 0.232 * W, ty = H * (1 - 0.262)
  return svgDoc({
    defs: `<linearGradient id="stsky" x2="0" y2="1"><stop offset="0" stop-color="#070b1a"/><stop offset=".26" stop-color="#0d1430"/><stop offset=".42" stop-color="#2a1f44"/><stop offset=".52" stop-color="#5a3450"/></linearGradient>${['#1b2036 #262b45', '#141829 #20253d', '#0e111d #1a1f33'].map((c, k) => { const [a, b] = c.split(' '); return `<linearGradient id="st${k}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${430 + k * 90}" y2="${680 + k * 90}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` }).join('')}<radialGradient id="stglow"><stop offset="0" stop-color="#ff9d3c" stop-opacity=".42"/><stop offset="1" stop-color="#ff9d3c" stop-opacity="0"/></radialGradient><linearGradient id="sttent" x2="0" y2="1"><stop offset="0" stop-color="#d9822a"/><stop offset=".7" stop-color="#ffb84d"/><stop offset="1" stop-color="#b5621c"/></linearGradient><linearGradient id="stcalm"><stop offset=".27" stop-color="#05070f" stop-opacity="0"/><stop offset=".42" stop-color="#05070f" stop-opacity=".46"/><stop offset=".74" stop-color="#05070f" stop-opacity=".46"/><stop offset=".88" stop-color="#05070f" stop-opacity="0"/></linearGradient>`,
    css: '@keyframes st-pass{0%,100%{opacity:1}50%{opacity:.45}}@keyframes st-lamp{0%,100%{opacity:1}50%{opacity:.82}}',
    body: `<rect width="${W}" height="${H}" fill="url(#stsky)"/><g fill="none" stroke-linecap="round">${arcs}</g><circle cx="${px}" cy="${py}" r="3" fill="#fff"/>${hills}<path d="${firs}" fill="#07090f"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${strand(0.6)}" stroke="#ff9d50" stroke-width="22" opacity=".1"/>${lights}</g><g style="animation:st-lamp 2.8s steps(7,end) infinite"><ellipse cx="${tx}" cy="${ty - 14}" rx="190" ry="110" fill="url(#stglow)"/><path d="M${tx - 7} ${ty - 57}L${tx + 61} ${ty}H${tx - 60}Z" fill="url(#sttent)"/></g><path d="M${tx - 7} ${ty - 57}L${tx} ${ty}M${tx - 7} ${ty - 57}L${tx + 22} ${ty}" stroke="#6b3a12" stroke-width="2" fill="none"/><rect width="${W}" height="${H}" fill="url(#stcalm)"/>`,
  })
}

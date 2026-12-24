// Botanical Night Live's picture for wherever its shader (tools/shaders/botanical-night-live.ts)
// does not play: the same plate in vector. The same eight fronds on the same curves, each leaflet
// one shape with a rib and a few engraved cuts, fiddleheads, the moon in its ring of rays, and the
// green moth, whose wings open and shut in steps. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
// Foot across and up, length, lean, bend, width, tint, nearness: as in the shader.
const FRONDS = [[0.2, -0.03, 0.95, -0.16, -0.75, 0.115, 1, 0.85], [0.235, -0.04, 0.8, 0.12, 0.95, 0.125, 0, 0.9], [0.17, -0.02, 0.66, -0.5, -0.7, 0.1, 2, 0.8], [0.275, -0.03, 0.5, 0.42, 0.9, 0.085, 0, 1], [0.955, -0.03, 0.92, 0.1, 0.6, 0.12, 1, 0.85], [0.92, -0.04, 0.74, -0.22, -0.95, 0.12, 0, 0.9], [0.99, -0.02, 0.6, 0.34, 0.7, 0.1, 2, 0.75], [0.875, -0.03, 0.44, -0.5, -0.85, 0.08, 0, 1]]
const INKS = ['#5f9f62', '#4f7f82', '#a8733a']
const CURLS = [[0.305, 0.15, 30, 1, 0], [0.335, 0.095, 22, -1, 2], [0.178, 0.2, 26, -1, 0], [0.848, 0.12, 26, -1, 2], [0.985, 0.235, 28, 1, 0]]

export default function scene() {
  const rnd = rng(0xb07a)
  const ferns = FRONDS.map(([u, up, long, lean, bend, width, tint, near], i) => {
    // Where the stem is at a share of its length, and which way it points there (0 is straight up).
    const at = (t) => { const k = bend / long, a = lean + bend * t; return [u * W + ((Math.cos(lean) - Math.cos(a)) / k) * H, H - (up + (Math.sin(a) - Math.sin(lean)) / k) * H, a] }
    let leaves = ''
    for (let n = 2; n < 25; n++) for (const s of [-1, 1]) {
      const t = (n + (s > 0 ? 0 : 0.5)) / 25, reach = width * smooth(0.1, 0.34, t) * (1 - smooth(0.3, 1.04, t) * 0.97)
      if (reach < 0.004 || t > 0.98) continue
      const [x, y, a] = at(t)
      leaves += `<use href="#bl" transform="translate(${f(x)} ${f(y)})rotate(${f((a * 180) / Math.PI - 90 + s * 71)})scale(${f((reach * H) / 100)} ${f((long * H) / 25 / 36 * (s > 0 ? -1 : 1))})"/>`
    }
    const stem = Array.from({ length: 25 }, (_, k) => at(k / 24).slice(0, 2).map(f).join(' ')).join('L')
    return `<g color="${INKS[tint]}" opacity="${near}" style="transform-origin:${f(u * W)}px ${H}px;animation:bn-sway ${onTick(7 + i * 0.7)}s steps(${20 + i * 2},end) -${i}s infinite">${leaves}<path d="M${stem}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></g>`
  }).join('')
  const curls = CURLS.map(([u, up, r, way, tint]) => {
    let d = ''
    for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 5.4, q = r * (1 - k / 66); d += `${k ? 'L' : 'M'}${f(u * W + way * q * Math.cos(a))} ${f(H - up * H - q * Math.sin(a))}` }
    return `<path d="${d}M${f(u * W + way * r)} ${f(H - up * H)}q${way * 4} ${f(up * 500)} ${way * -14} ${f(up * 1000)}" stroke="${tint ? '#b9834a' : '#74c07c'}" stroke-width="4" fill="none" stroke-linecap="round"/>`
  }).join('')
  const mx = 0.262 * W, my = H * 0.265
  let rays = ''
  for (let k = 0; k < 72; k++) { const a = (k / 72) * Math.PI * 2, r = k % 2 ? 126 : 146; rays += `M${f(mx + 96 * Math.cos(a))} ${f(my + 96 * Math.sin(a))}L${f(mx + r * Math.cos(a))} ${f(my + r * Math.sin(a))}` }
  let cuts = ''
  for (let k = 0; k < 24; k++) cuts += `M${f(mx - 100)} ${f(my - 60 + k * 7)}q70 ${f(-6 - k)} ${f(40 + k * 7)} ${f(-22 + k)}`
  // One side of the moth; the other is the same, turned over.
  const wing = '<path d="M0 -14C22 -62 74 -88 128 -80C136 -76 134 -62 126 -52C104 -26 46 -10 4 -6Z" fill="#3f7a55" stroke="#8fd6a0" stroke-width="2"/><path d="M0 -14C22 -62 74 -88 128 -80" fill="none" stroke="#c0486a" stroke-width="6"/><path d="M4 -4C34 -16 74 0 78 34C80 60 58 72 44 74C50 100 62 118 56 140L46 144C36 118 34 96 28 72C10 60 4 30 4 -4Z" fill="#3a7050" stroke="#8fd6a0" stroke-width="2"/><path d="M6 -14L118 -70M6 -12L120 -58M6 -10L100 -40M8 0L70 24M8 4L60 58M8 8L40 68" stroke="#8fd6a0" stroke-width="1" opacity=".6"/><g fill="#c0486a" stroke="#e7f0d2" stroke-width="2"><circle cx="70" cy="-48" r="7"/><circle cx="44" cy="26" r="8"/></g>'
  let spores = ''
  for (let i = 0; i < 70; i++) spores += `<circle cx="${f(rnd() * W)}" cy="${f(rnd() * H)}" r="${f(1 + rnd() * 1.2)}" opacity="${f(0.25 + rnd() * 0.6)}"/>`
  return svgDoc({
    defs: `<g id="bl"><path d="M0 0C14 -17 66 -18 100 0C66 18 14 17 0 0Z" fill="currentColor" fill-opacity=".34" stroke="currentColor" stroke-width="1.6"/><path d="M4 0H94M16 0l12 -11M30 0l12 -13M44 0l12 -12M58 0l11 -10M72 0l9 -7" stroke="currentColor" stroke-width="1.4" fill="none"/></g><clipPath id="bnm"><circle cx="${mx}" cy="${my}" r="86"/></clipPath><linearGradient id="bncalm"><stop offset=".27" stop-color="#070808" stop-opacity="0"/><stop offset=".41" stop-color="#070808" stop-opacity=".55"/><stop offset=".76" stop-color="#070808" stop-opacity=".55"/><stop offset=".89" stop-color="#070808" stop-opacity="0"/></linearGradient>`,
    css: '@keyframes bn-sway{0%,100%{transform:none}50%{transform:rotate(1.4deg)}}@keyframes bn-wing{0%,100%{transform:none}50%{transform:scaleX(.8)}}',
    body: `<rect width="${W}" height="${H}" fill="#0a0b0b"/><g fill="none" stroke="#b7a06c" stroke-width="1.4" opacity=".45"><rect x="14" y="14" width="${W - 28}" height="${H - 28}"/><rect x="19" y="19" width="${W - 38}" height="${H - 38}" stroke-width=".7"/><path d="${rays}"/></g><circle cx="${mx}" cy="${my}" r="86" fill="#b7aa82"/><g clip-path="url(#bnm)"><g fill="#8b8263"><ellipse cx="${mx - 20}" cy="${my - 8}" rx="26" ry="20"/><ellipse cx="${mx + 14}" cy="${my - 46}" rx="22" ry="12"/><ellipse cx="${mx + 46}" cy="${my - 6}" rx="12" ry="10"/><ellipse cx="${mx - 30}" cy="${my + 40}" rx="30" ry="22"/></g><path d="${cuts}" stroke="#0a0b0b" stroke-width="3" fill="none" opacity=".85"/></g>${ferns}${curls}<g fill="#e0cd80">${spores}</g><g transform="translate(${f(0.905 * W)} ${H * 0.3}) rotate(-9)"><g style="animation:bn-wing 6s steps(16,end) infinite">${wing}<g transform="scale(-1 1)">${wing}</g></g><path d="M0 -36Q9 -10 5 26Q0 40 -5 26Q-9 -10 0 -36Z" fill="#d6e6c4"/></g><rect width="${W}" height="${H}" fill="url(#bncalm)"/>`,
  })
}

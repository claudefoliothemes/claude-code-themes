// A botanist's sun print: ferns, leafy sprigs, lacy flower heads, and daisies left white on paper
// brushed with blue, with the paper bare round the edge. This picture is the theme on its own
// wherever shaders do not play; where they do, tools/shaders/cyanotype-live.ts sways the same
// plants and lets the pointer part them. Our own artwork, vector. Every change lands on the
// shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

// The same plants as in the shader, in hundredths: across, up, lean, length, bend, width, leaves
// a side, plumpness. The last three stand at the back.
const FRONDS = [[8, -4, 12, 78, 22, 17, 30, 80], [17, -6, 34, 62, 34, 14, 26, 80], [1, 18, 70, 46, -18, 11, 22, 80], [97, -5, -22, 84, -26, 18, 32, 80], [88, -6, -48, 58, -30, 13, 24, 80], [100, 34, -86, 44, 20, 10, 20, 80], [66, -5, 8, 50, 10, 7, 11, 68], [30, -5, -14, 46, -12, 6, 10, 72], [52, -6, 22, 38, 8, 5, 10, 70], [40, -5, 10, 70, -16, 13, 24, 80], [76, -6, -10, 74, 18, 12, 14, 70], [24, -5, 4, 88, -14, 14, 28, 80]]
const HEADS = [[79, 62, 12, 10], [71, 44, 8, -12], [86, 40, 7, 14], [23, 56, 10, -10], [33, 36, 7, 10], [58, 34, 7, 12]]
const DAISIES = [[92, 60, 7, 13], [14, 34, 6, 12], [47, 24, 5, 11]]
const PALE = '#c2e0ee'

export default function scene() {
  const rnd = rng(0xc7a9)
  // Every plant sways about its own foot, in steps on the tick.
  const swayed = (foot, n, body) => { const secs = onTick(5 + (n % 5) * 0.9); return `<g style="transform-origin:${f(foot[0])}px ${f(foot[1])}px;animation:cy-sway ${secs}s steps(${Math.round(secs * 5)},end) -${f(n * 0.7)}s infinite alternate">${body}</g>` }

  const frond = ([ax, up, lean, long, bend, width, many, plump], n) => {
    const L = long * 10, a = lean / 100, foot = [(ax / 100) * W, H - up * 10]
    // A point s along the stem and m out to one side of it.
    const at = (s, m) => { const t = s / L, l = m + bend * 10 * t * t; return [foot[0] + s * Math.sin(a) + l * Math.cos(a), foot[1] - (s * Math.cos(a) - l * Math.sin(a))] }
    const p = (s, m) => at(s, m).map(f).join(' ')
    const step = L / many, ferny = many > 18
    let d = ''
    for (const side of [1, -1]) for (let i = 2; i < many; i++) {
      const t = i / many, reach = width * 10 * Math.min(t * 5 + 0.25, 1) * Math.sqrt(1 - t) * (1 - 0.35 * t), s = i * step - (side > 0 ? step / 2 : 0)
      const out = (q, off) => p(s + reach * 0.46 * q + off, side * reach * 0.887 * q)
      const fat = ferny ? step * 0.42 : step * 0.36 * plump * 0.0125
      d += ferny
        ? `M${out(0, -fat * 0.8)}L${out(0.5, -fat * 0.66)}L${out(1, 0)}L${out(0.5, fat * 0.66)}L${out(0, fat * 0.8)}z`
        : `M${out(0.06, 0)}Q${out(0.4, -fat * 1.9)} ${out(1, 0)}Q${out(0.4, fat * 1.9)} ${out(0.06, 0)}z`
    }
    const stem = Array.from({ length: 9 }, (_, i) => p((i / 8) * L * 0.97, 0)).join('L')
    const back = n > 8
    return swayed(foot, n, `<g fill="${back ? '#4f86ad' : PALE}" fill-opacity="${back ? 0.4 : 0.74}"><path d="${d}"/><path d="M${stem}" fill="none" stroke="${back ? '#4f86ad' : PALE}" stroke-opacity="${back ? 0.4 : 0.9}" stroke-width="3.6"/></g>`)
  }

  const head = ([ax, up, big, bend], n) => {
    const cx = (ax / 100) * W, cy = H - up * 10, R = big * 10, low = H - cy
    const foot = [cx + bend * 20 * (low / H) ** 2, H]
    let rays = '', dots = ''
    for (let i = -7; i <= 7; i++) {
      const end = R * (0.97 - 0.0046 * i * i + 0.06 * rnd()), x = cx + Math.sin(i * 0.2) * end, y = cy - Math.cos(i * 0.2) * end
      rays += `M${f(cx)} ${f(cy)}L${f(x)} ${f(y)}`
      for (let k = 0; k < 10; k++) { const a = k * 0.6283 + i; dots += `M${f(x + Math.cos(a) * R * 0.125)} ${f(y + Math.sin(a) * R * 0.125)}h0` }
      for (let k = 0; k < 6; k++) { const a = k * 1.0472 + i; dots += `M${f(x + Math.cos(a) * R * 0.0625)} ${f(y + Math.sin(a) * R * 0.0625)}h0` }
    }
    return swayed(foot, n + 3, `<g fill="none" stroke="${PALE}" stroke-linecap="round"><path d="M${f(foot[0])} ${H}Q${f(cx)} ${f((cy + H) / 2)} ${f(cx)} ${f(cy)}" stroke-width="4"/><path d="${rays}" stroke-width="1.8" stroke-opacity=".85"/><path d="${dots}" stroke-width="${f(R * 0.054)}"/></g>`)
  }

  const daisy = ([ax, up, big, petals], n) => {
    const cx = (ax / 100) * W, cy = H - up * 10, R = big * 10
    let d = ''
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2, w = Math.PI / petals, r = R * (0.9 + 0.1 * rnd()), q = (k, t) => `${f(cx + Math.cos(a + w * t) * r * k)} ${f(cy + Math.sin(a + w * t) * r * k)}`
      d += `M${q(0.2, -0.24)}L${q(0.78, -0.72)}Q${q(1.04, -0.5)} ${q(1, 0)}Q${q(1.04, 0.5)} ${q(0.78, 0.72)}L${q(0.2, 0.24)}z`
    }
    return swayed([cx, H], n + 6, `<path d="M${f(cx)} ${H}V${f(cy)}" stroke="${PALE}" stroke-width="4.4"/><path d="${d}" fill="${PALE}" fill-opacity=".95"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.19)}" fill="#7fb0cc"/>`)
  }

  // Brush strokes in the blue, and the ragged edge the brush left.
  let strokes = ''
  for (let i = 0; i < 70; i++) { const y = rnd() * H, x = rnd() * W * 0.7; strokes += `<path d="M${f(x)} ${f(y)}h${f(260 + rnd() * 900)}" stroke="${rnd() > 0.5 ? '#16508a' : '#03122e'}" stroke-opacity="${f(0.12 + rnd() * 0.2)}" stroke-width="${f(3 + rnd() * 14)}"/>` }
  const ragged = []
  for (let x = 40; x <= W - 40; x += 26) ragged.push([x, 24 + rnd() * 16])
  for (let y = 40; y <= H - 40; y += 13) ragged.push([W - 20 - rnd() * 34, y])
  for (let x = W - 40; x >= 40; x -= 26) ragged.push([x, H - 24 - rnd() * 16])
  for (let y = H - 40; y >= 40; y -= 13) ragged.push([20 + rnd() * 34, y])
  const edge = `M0 0V${H}H${W}V0zM${ragged.map((p) => p.map(f).join(' ')).join('L')}z`

  // Seeds on the air, rising a whole window and starting again.
  let seeds = ''
  for (let i = 0; i < 11; i++) { const x = rnd() * W, y = rnd() * H; for (const dy of [0, H]) seeds += `<path d="M${f(x)} ${f(y + dy)}v-13M${f(x)} ${f(y + dy)}l5 -11M${f(x)} ${f(y + dy)}l-5 -11M${f(x)} ${f(y + dy)}l9.500 -7M${f(x)} ${f(y + dy)}l-9.500 -7"/><circle cx="${f(x)}" cy="${f(y + dy)}" r="2.200" fill="${PALE}" stroke="none"/>` }

  const fronds = FRONDS.map(frond)
  return svgDoc({
    defs: '<linearGradient id="cy-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#062048"/><stop offset=".5" stop-color="#0a2c5c"/><stop offset="1" stop-color="#051c40"/></linearGradient>',
    css: '@keyframes cy-sway{from{transform:rotate(-.9deg)}to{transform:rotate(.9deg)}}@keyframes cy-rise{from{transform:translateY(0)}to{transform:translateY(-1000px)}}',
    body:
      `<rect width="${W}" height="${H}" fill="url(#cy-blue)"/><g fill="none" stroke-linecap="round">${strokes}</g>${fronds.slice(9).join('')}${fronds.slice(0, 9).join('')}${HEADS.map(head).join('')}${DAISIES.map(daisy).join('')}` +
      `<g fill="none" stroke="${PALE}" stroke-width="1.2" stroke-opacity=".6" style="animation:cy-rise 60s steps(600,end) infinite">${seeds}</g><path d="${edge}" fill="#989487" fill-rule="evenodd"/>`,
  })
}

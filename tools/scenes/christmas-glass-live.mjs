// A stained glass window at Christmas: a tree hung with round glass ornaments, presents at its
// foot and a star on top whose rays cut the night sky into panes, snowy hills, and a little church
// with its windows lit, inside a border of red, green, and gold squares. This picture is the theme
// on its own wherever shaders do not play; where they do, tools/shaders/christmas-glass-live.ts
// lights the same window from behind, with daylight and snow going by outside.
// Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const LEAD = 'stroke="#07070a" stroke-width="5.5" stroke-linejoin="round"'
const TREE = W / 2 + 0.262 * W, STAR = 200, CHURCH = W / 2 - 0.215 * W
const TIERS = [[0.2, 0.5, 0.27], [0.325, 0.61, 0.222], [0.445, 0.7, 0.174], [0.555, 0.77, 0.126], [0.655, 0.83, 0.08]]
const BALLS = [[-0.17, 0.246, 0.021, 0], [-0.06, 0.262, 0.018, 1], [0.055, 0.238, 0.021, 2], [0.165, 0.254, 0.019, 3], [-0.115, 0.37, 0.018, 1], [0, 0.385, 0.021, 0], [0.115, 0.366, 0.018, 1], [-0.07, 0.488, 0.018, 2], [0.06, 0.496, 0.019, 0], [-0.02, 0.594, 0.016, 1], [0.042, 0.612, 0.014, 3]]
const PAINT = ['#d62430', '#f0ad2c', '#2f78e6', '#a844c8']
const GIFTS = [[-0.2, 0.052, 0.07, 0], [0.12, 0.062, 0.058, 2], [0.215, 0.04, 0.088, 1]]

const mix = (a, b, t) => a + (b - a) * t
const clamp = (n) => Math.max(0, Math.min(1, n))
const rgb = (c) => `rgb(${c.map((n) => Math.round(clamp(n) * 235)).join(',')})`
const Y = (y) => (1 - y) * H

export default function scene() {
  const rnd = rng(0x91a55)
  const poly = (points, fill) => `<path d="M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}z" fill="${fill}"/>`

  // The sky, ring by ring out from the star.
  let sky = ''
  for (let ring = 12; ring >= 0; ring--) {
    const cuts = ring < 1 ? 12 : ring < 3 ? 24 : 36, off = rnd(), r0 = ring * 135, r1 = r0 + 135
    for (let s = 0; s < cuts; s++) {
      const a0 = ((s + off) / cuts) * Math.PI * 2, a1 = ((s + 1 + off) / cuts) * Math.PI * 2
      const at = (r, a) => [TREE + r * Math.cos(a), STAR + r * Math.sin(a)]
      const corners = [at(r0, a0), at(r1, a0), at(r1, a1), at(r0, a1)]
      if (corners.every(([x]) => x < 0) || corners.every(([x]) => x > W) || corners.every(([, y]) => y < 0) || corners.every(([, y]) => y > 820)) continue
      const id = rnd(), out = (r0 + 67) / H, near = clamp(1 - out / 0.3), mid = clamp(1 - Math.abs(out - 0.36) / 0.3), violet = id > 0.86 ? 0.6 : 0
      let c = [mix(0.07 + 0.1 * id, 0.12, mid), mix(0.12 + 0.12 * id, 0.46 + 0.16 * id, mid), mix(0.48 + 0.26 * id, 0.72 + 0.14 * id, mid)]
      c = [mix(mix(c[0], 0.42, violet), 1, near), mix(mix(c[1], 0.16, violet), 0.74 + 0.16 * id, near), mix(mix(c[2], 0.72, violet), 0.28, near)]
      const [p0, p1, p2, p3] = corners.map(([x, y]) => `${f(x)} ${f(y)}`)
      sky += `<path d="M${p0}L${p1}A${r1} ${r1} 0 0 1 ${p2}L${p3}${r0 ? `A${r0} ${r0} 0 0 0 ${p0}` : ''}z" fill="${rgb(c.map((n) => n * 0.86))}"/>`
    }
  }

  // The hills, in slanting panes.
  const tops = [(x) => 0.275 + 0.045 * Math.sin(x * 2.3 + 2.2), (x) => 0.165 + 0.035 * Math.sin(x * 3.1 + 0.6)]
  const hills = tops.map((top, k) => {
    let out = ''
    for (let row = 0; row < 3; row++) for (let x = -1.1; x < 1.1; x += 0.19) {
      const lean = (k ? 0.6 : -0.7) * 0.085, id = rnd(), x0 = x + row * 0.08
      const edge = (from, to, down) => Array.from({ length: 5 }, (_, i) => { const at = from + ((to - from) * i) / 4; return [W / 2 + at * H, Y(top(at) - down * 0.085)] })
      out += poly([...edge(x0, x0 + 0.19, row), ...edge(x0 - lean, x0 + 0.19 - lean, row + 1).reverse()], rgb(k ? [0.6 + 0.14 * id, 0.72 + 0.1 * id, 0.86 + 0.07 * id] : [0.36 + 0.14 * id, 0.52 + 0.1 * id, 0.76 + 0.07 * id]))
    }
    return out
  }).join('')

  // The church, drawn from its own corner with y going up.
  const at = (x, y) => [CHURCH + x * H, Y(0.215 + y)]
  const box = (x0, y0, x1, y1, fill) => poly([at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], fill)
  let church = ''
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const id = rnd(); church += box(-0.045 + i * 0.0475, j * 0.0317, 0.0025 + i * 0.0475, (j + 1) * 0.0317, rgb([0.46 + 0.2 * id, 0.16 + 0.1 * id, 0.14 + 0.08 * id])) }
  for (let j = 0; j < 4; j++) { const id = rnd(); church += box(-0.122, j * 0.044, -0.042, (j + 1) * 0.044, rgb([0.5 + 0.18 * id, 0.22 + 0.1 * id, 0.18 + 0.08 * id])) }
  const ridge = [[-0.062, 0.095], [-0.005, 0.14], [0.05, 0.185], [0.105, 0.14], [0.162, 0.095]].map(([x, y]) => at(x, y))
  church += poly([ridge[0], ridge[1], at(0.005, 0.095)], '#c3d3e4') + poly([ridge[1], ridge[2], at(0.05, 0.095), at(0.005, 0.095)], '#d3dfeb') + poly([ridge[2], ridge[3], at(0.1, 0.095), at(0.05, 0.095)], '#bccde0') + poly([ridge[3], ridge[4], at(0.1, 0.095)], '#cddaea')
  church += poly([at(-0.134, 0.175), at(-0.082, 0.315), at(-0.082, 0.175)], '#1f7288') + poly([at(-0.03, 0.175), at(-0.082, 0.315), at(-0.082, 0.175)], '#155872')
  const arch = (x, y, half, low) => { const [cx, cy] = at(x, y), r = half * H; return `<path d="M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(cy)}V${f(cy + low * H)}H${f(cx - r)}z"` }
  church += `${arch(0.0515, 0.03, 0.015, 0.03)} fill="#8c1a1e"/>`
  const lit = [[0.008, 0.046], [0.095, 0.046], [-0.082, 0.112]].map(([x, y], i) => `${arch(x, y, 0.0125, 0.024)} fill="#ffc648" style="animation:cg-lamp ${onTick(3.1 + i * 0.9)}s steps(1,end) -${i}s infinite"/>`).join('')

  // The tree, lowest tier first, each in seven panes with snow along its hem.
  let tree = `<rect x="${f(TREE - 26)}" y="770" width="52" height="105" fill="#6b3a1e"/>`
  for (const [low, tip, half] of TIERS) {
    const hem = (a, lift) => { let x = a * half, y = low + 0.04 * a * a + lift; for (let i = 0; i < 4; i++) { x = a * half * ((tip - y) / (tip - low)); y = low + 0.04 * a * a + lift } return [TREE + x * H, Y(y)] }
    const top = [TREE, Y(tip)]
    for (let i = 0; i < 7; i++) {
      const a0 = (i / 7) * 2 - 1, a1 = ((i + 1) / 7) * 2 - 1, am = (a0 + a1) / 2, id = rnd()
      tree += poly([top, hem(a1, 0.02), hem(am, 0.02), hem(a0, 0.02)], rgb([0.03 + 0.13 * id, 0.32 + 0.28 * id, 0.14 + 0.13 * id]))
      tree += poly([hem(a0, 0.02), hem(am, 0.02), hem(a1, 0.02), hem(a1, 0), hem(am, 0), hem(a0, 0)], '#c9d6e2')
    }
  }
  const balls = [0, 1, 2].map((g) => `<g style="animation:cg-ball ${onTick(2.6 + g * 0.7)}s steps(1,end) -${g}s infinite">${BALLS.filter((_, i) => i % 3 === g).map(([x, y, r, c]) => { const cx = TREE + x * H, cy = Y(y); return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * H)}" fill="${PAINT[c]}"/><circle cx="${f(cx - r * 320)}" cy="${f(cy - r * 320)}" r="${f(r * 260)}" fill="#fff" fill-opacity=".5" stroke="none"/>` }).join('')}</g>`).join('')
  const gifts = GIFTS.map(([x, half, tall, c]) => { const cx = TREE + x * H, foot = Y(0.085), w = half * H, t = tall * H, band = c === 1 ? '#b8202a' : '#f0c04a'; return `<rect x="${f(cx - w)}" y="${f(foot - t)}" width="${f(w * 2)}" height="${f(t)}" fill="${PAINT[c]}"/><path d="M${f(cx - w)} ${f(foot - t * 0.62 - 7.5)}H${f(cx - 7.5)}V${f(foot - t)}H${f(cx + 7.5)}V${f(foot - t * 0.62 - 7.5)}H${f(cx + w)}V${f(foot - t * 0.62 + 7.5)}H${f(cx + 7.5)}V${f(foot)}H${f(cx - 7.5)}V${f(foot - t * 0.62 + 7.5)}H${f(cx - w)}z" fill="${band}" stroke-width="3.5"/>` }).join('')

  // The star: four long points over four short ones.
  const burst = (r, turn) => { let d = ''; for (let i = 0; i < 4; i++) { const a = turn + (i * Math.PI) / 2, b = a + Math.PI / 2; d += `${i ? '' : `M${f(TREE + r * Math.cos(a))} ${f(STAR + r * Math.sin(a))}`}Q${f(TREE)} ${f(STAR)} ${f(TREE + r * Math.cos(b))} ${f(STAR + r * Math.sin(b))}` } return d + 'z' }
  const star = `<g style="animation:cg-star 4s steps(1,end) infinite"><path d="${burst(68, Math.PI / 4)}" fill="#f6d06a"/><path d="${burst(104, 0)}" fill="#fff0b8"/></g>`

  // The border.
  let border = ''
  const step = 66.67, colors = ['#b01c26', '#d99a2a', '#157a3c', '#d99a2a']
  for (let i = 0; i < 24; i++) for (const y of [0, H - 34]) border += `<rect x="${f(i * step)}" y="${y}" width="${step}" height="34" fill="${colors[i % 4]}"/>`
  for (let i = 0; i < 14; i++) for (const x of [0, W - 34]) border += `<rect x="${x}" y="${f(34 + i * step)}" width="34" height="${step}" fill="${colors[(i + 1) % 4]}"/>`

  // Snow outside, in three sheets that fall a whole window and start again.
  const snow = [0, 1, 2].map((k) => {
    let d = ''
    for (let i = 0; i < 34; i++) { const x = rnd() * W, y = rnd() * H, r = f(5 + k * 2 + rnd() * 4); d += `<circle cx="${f(x)}" cy="${f(y)}" r="${r}"/><circle cx="${f(x)}" cy="${f(y - H)}" r="${r}"/>` }
    const secs = onTick(24 - k * 5)
    return `<g fill="#fff" fill-opacity="${f(0.13 + k * 0.03)}" style="animation:cg-fall ${secs}s steps(${Math.round(secs * 10)},end) infinite">${d}</g>`
  }).join('')

  return svgDoc({
    defs: `<radialGradient id="cg-glow"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".6"/><stop offset=".3" stop-color="#ffcf70" stop-opacity=".2"/><stop offset="1" stop-color="#ffcf70" stop-opacity="0"/></radialGradient>`,
    css: '@keyframes cg-fall{from{transform:translateY(0)}to{transform:translateY(1000px)}}@keyframes cg-lamp{0%,100%{opacity:1}40%{opacity:.84}70%{opacity:.93}}@keyframes cg-ball{0%,100%{opacity:1}50%{opacity:.78}}@keyframes cg-star{0%,100%{opacity:1}50%{opacity:.88}}',
    body: `<rect width="${W}" height="${H}" fill="#0a0c1c"/><g ${LEAD}>${sky}${hills}${church}${lit}${tree}${balls}${gifts}</g>${snow}<circle cx="${f(TREE)}" cy="${STAR}" r="330" fill="url(#cg-glow)"/><g ${LEAD}>${star}${border}</g>`,
  })
}

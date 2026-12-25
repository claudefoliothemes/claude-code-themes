// Contour Map Live's picture for wherever its shader (tools/shaders/contour-map-live.ts) does not
// play: the same land, as it stands 21 seconds in, drawn as real lines. The height of the land is
// worked out on a grid here, each level is followed from square to square into whole lines, and
// the lines are written out as strokes in the ink of their height. The index lines pulse one
// after another from the valleys up, the summit marks blink, and a survey ring opens from the
// tall summit beside the chat, all in steps on the shared 0.1 s tick.
import { H, W, f, onTick, svgDoc } from './_lib.mjs'

const MIDDLE = 0.58, LEVELS = 22, INDEX = 5, TIME = 21
const X = (x) => 928 + x * 1000, Y = (y) => 1000 - y * 1000
const fract = (v) => v - Math.floor(v)
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const hash = (x, y) => { const a = fract(x * 0.1031), b = fract(y * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); return fract((a + b + 2 * d) * (a + d)) }
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
  const s = u * u * u * (u * (u * 6 - 15) + 10), t = v * v * v * (v * (v * 6 - 15) + 10)
  return mix(mix(hash(i, j), hash(i + 1, j), s), mix(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}
// The shader's hills: across, up, how tall, and how broad. The first seven have a summit mark.
const HILLS = [[-0.555, 0.735, 0.52, 0.17], [0.555, 0.61, 0.54, 0.165], [-0.47, 0.315, 0.36, 0.13], [0.5, 0.2, 0.36, 0.13], [-0.83, 0.5, 0.32, 0.16], [0.03, 0.02, 0.3, 0.19], [-0.3, 0.07, 0.2, 0.11], [0.02, 0.63, -0.2, 0.3]]
const hillX = (i) => 0.03 * Math.sin(TIME * 0.05 + i * 1.7), hillY = (i) => 0.025 * Math.cos(TIME * 0.043 + i * 2.9)
const land = (x, y) => {
  const a = noise(x * 1.3 + 3.1 + TIME * 0.006, y * 1.3 + 1.7 - TIME * 0.004)
  const b = noise((x * 0.8 + y * 0.6) * 2.7 + 9.2 - TIME * 0.007, (y * 0.8 - x * 0.6) * 2.7 + TIME * 0.005)
  const c = noise((x * 0.6 - y * 0.8) * 5.6 + 4.4, (y * 0.6 + x * 0.8) * 5.6 + TIME * 0.008)
  let h = 0.2 + 0.26 * a + 0.13 * b + 0.045 * c
  const px = x + 0.15 * (b - 0.5), py = y + 0.2 * (a - 0.5)
  HILLS.forEach((k, i) => { const dx = px - k[0] - hillX(i), dy = py - k[1] - hillY(i); h += k[2] * (1 + 0.1 * Math.sin(TIME * 0.031 + i * 2.3)) * Math.exp(-(dx * dx + dy * dy) / (k[3] * k[3])) })
  return h
}
const rise = (x, y) => [(land(x + 0.002, y) - land(x - 0.002, y)) / 0.004, (land(x, y + 0.002) - land(x, y - 0.002)) / 0.004]
const hex = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')
// The ink a line at this height is drawn in, as the shader mixes it, a little brighter for a still.
const ink = (h, gain = 1) => {
  const a = smooth(0.22, 0.46, h), b = smooth(0.46, 0.66, h), c = smooth(0.66, 0.84, h), d = smooth(0.88, 1.04, h)
  const tone = (v) => hex(Math.pow(1.25 * v * gain / (1 + 0.42 * v * gain), 0.8))
  return '#' + tone(mix(mix(mix(mix(0.03, 0.1, a), 0.3, b), 1, c), 1, d)) + tone(mix(mix(mix(mix(0.52, 0.84, a), 0.54, b), 0.76, c), 0.48, d)) + tone(mix(mix(mix(mix(0.5, 0.9, a), 1, b), 0.3, c), 0.14, d))
}

// The land in levels, on a grid a few points apart, with a rim beyond the window so lines run off it.
const STEP = 6, COLS = Math.ceil(W / STEP) + 2, ROWS = Math.ceil(H / STEP) + 2
const grid = Array.from({ length: ROWS + 1 }, (_, j) => Array.from({ length: COLS + 1 }, (_, i) => land(((i - 1) * STEP - 928) / 1000, (1000 - (j - 1) * STEP) / 1000) * LEVELS))

// One level's lines: every square is asked where the level crosses its sides, and the crossings
// are joined from square to square into whole lines, closed or run off the edge.
const follow = (level) => {
  const ends = new Map(), parts = []
  const cut = (i0, j0, i1, j1) => { const a = grid[j0][i0], b = grid[j1][i1], t = (level - a) / (b - a); return { key: `${i0},${j0},${i1},${j1}`, x: (i0 + (i1 - i0) * t - 1) * STEP, y: (j0 + (j1 - j0) * t - 1) * STEP } }
  const join = (a, b) => { const n = parts.push([a, b]) - 1; for (const e of [a, b]) ends.set(e.key, [...(ends.get(e.key) ?? []), n]) }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const tl = grid[j][i] > level, tr = grid[j][i + 1] > level, br = grid[j + 1][i + 1] > level, bl = grid[j + 1][i] > level
    const kind = (tl ? 1 : 0) | (tr ? 2 : 0) | (br ? 4 : 0) | (bl ? 8 : 0)
    if (kind === 0 || kind === 15) continue
    const top = () => cut(i, j, i + 1, j), right = () => cut(i + 1, j, i + 1, j + 1), bottom = () => cut(i, j + 1, i + 1, j + 1), left = () => cut(i, j, i, j + 1)
    const high = (grid[j][i] + grid[j][i + 1] + grid[j + 1][i + 1] + grid[j + 1][i]) / 4 > level
    if (kind === 1 || kind === 14) join(left(), top())
    else if (kind === 2 || kind === 13) join(top(), right())
    else if (kind === 3 || kind === 12) join(left(), right())
    else if (kind === 4 || kind === 11) join(right(), bottom())
    else if (kind === 6 || kind === 9) join(top(), bottom())
    else if (kind === 7 || kind === 8) join(left(), bottom())
    else if ((kind === 5) === high) { join(top(), right()); join(left(), bottom()) }
    else { join(left(), top()); join(right(), bottom()) }
  }
  const used = new Set(), lines = []
  const walk = (start, from) => {
    const pts = [from]
    let n = start, at = from
    while (n !== undefined && !used.has(n)) {
      used.add(n)
      const [a, b] = parts[n]
      at = a.key === at.key ? b : a
      pts.push(at)
      n = (ends.get(at.key) ?? []).find((m) => !used.has(m))
    }
    return pts
  }
  // Lines that run off the edge first, from their loose ends; what is left is closed rings.
  for (const [key, list] of ends) if (list.length === 1 && !used.has(list[0])) { const [a, b] = parts[list[0]]; lines.push({ pts: walk(list[0], a.key === key ? a : b), ring: false }) }
  parts.forEach((p, n) => { if (!used.has(n)) { const pts = walk(n, p[0]); lines.push({ pts: pts.slice(0, -1), ring: true }) } })
  return lines
}
// Leaves out every point a line can do without, to within `off` points.
const thin = (pts, off) => {
  if (pts.length < 3) return pts
  const a = pts[0], b = pts[pts.length - 1], lx = b.x - a.x, ly = b.y - a.y, l = Math.hypot(lx, ly)
  let best = 0, k = 0
  for (let n = 1; n < pts.length - 1; n++) { const p = pts[n], d = l ? Math.abs((p.x - a.x) * ly - (p.y - a.y) * lx) / l : Math.hypot(p.x - a.x, p.y - a.y); if (d > best) { best = d; k = n } }
  return best < off ? [a, b] : [...thin(pts.slice(0, k + 1), off).slice(0, -1), ...thin(pts.slice(k), off)]
}
const num = (v) => String(+v.toFixed(1)).replace(/^(-?)0\./, '$1.')
const write = ({ pts, ring }, off) => {
  // A ring is cut at its farthest point first, so both halves keep their shape.
  let kept
  if (ring) { let k = 0, far = 0; pts.forEach((p, i) => { const d = Math.hypot(p.x - pts[0].x, p.y - pts[0].y); if (d > far) { far = d; k = i } }); kept = [...thin(pts.slice(0, k + 1), off).slice(0, -1), ...thin([...pts.slice(k), pts[0]], off).slice(0, -1)] } else kept = thin(pts, off)
  if (kept.length < (ring ? 4 : 2)) return ''
  let x = +kept[0].x.toFixed(1), y = +kept[0].y.toFixed(1), d = `M${num(x)} ${num(y)}l`
  d += kept.slice(1).map((p) => { const dx = +(p.x - x).toFixed(1), dy = +(p.y - y).toFixed(1); x = +(x + dx).toFixed(1); y = +(y + dy).toFixed(1); return `${num(dx)} ${num(dy)}` }).join(' ').replace(/ -/g, '-')
  return d + (ring ? 'z' : '')
}

export default function scene() {
  let low = Infinity, high = -Infinity
  for (const row of grid) for (const v of row) { low = Math.min(low, v); high = Math.max(high, v) }
  let plain = '', heavy = '', defs = '', ticks = ''
  for (let level = Math.ceil(low); level <= Math.floor(high); level++) {
    const lines = follow(level + 0.0001), isIndex = level % INDEX === 0
    const d = lines.map((l) => write(l, 0.3)).join('')
    if (!d) continue
    if (!isIndex) { plain += `<path d="${d}" stroke="${ink(level / LEVELS, 0.95)}"/>`; continue }
    // An index line is drawn twice, wide and faint under narrow and bright, and pulses in its turn.
    const secs = onTick(6), late = onTick((level / INDEX) * 0.9)
    defs += `<path id="cm${level}" d="${d}"/>`
    heavy += `<g stroke="${ink(level / LEVELS, 1.5)}" style="animation:cm-i ${secs}s steps(10,end) -${late}s infinite"><use href="#cm${level}" stroke-width="7" stroke-opacity=".16"/><use href="#cm${level}" stroke-width="2.3"/></g>`
    // Short ticks that point downhill, every so often along it.
    let run = 28
    for (const { pts } of lines) for (let n = 1; n < pts.length; n++) {
      run += Math.hypot(pts[n].x - pts[n - 1].x, pts[n].y - pts[n - 1].y)
      if (run < 62) continue
      run = 0
      const [gx, gy] = rise((pts[n].x - 928) / 1000, (1000 - pts[n].y) / 1000), g = Math.hypot(gx, gy) || 1
      ticks += `M${num(pts[n].x)} ${num(pts[n].y)}l${num((-gx / g) * 9.5)} ${num((gy / g) * 9.5)}`
    }
  }

  // The summits: each climbs from the middle of its hill to where the land stops rising.
  const tops = HILLS.slice(0, 7).map((k, i) => {
    let x = k[0] + hillX(i), y = k[1] + hillY(i)
    for (let n = 0; n < 40; n++) { const [gx, gy] = rise(x, y); x += Math.max(-0.02, Math.min(0.02, gx * 0.015)); y += Math.max(-0.02, Math.min(0.02, gy * 0.015)) }
    return { x: X(x), y: Y(y), h: land(x, y) }
  })
  const glows = tops.map((t, i) => `<circle cx="${f(t.x)}" cy="${f(t.y)}" r="${f(120 + 190 * t.h)}" fill="url(#cmG${t.h > 0.8 ? 1 : 0})"/>`).join('')
  const marks = tops.map((t, i) => `<g transform="translate(${f(t.x)} ${f(t.y)})" style="animation:cm-s ${onTick(2.4 + (i % 3) * 0.7)}s steps(4,end) -${onTick(i * 0.5)}s infinite"><circle r="19" fill="none" stroke="#dfe6ea" stroke-width="1.4"/><path d="M0 -8.4L7.3 4.2H-7.3z" fill="#eef1f0"/></g>`).join('')
  // The survey ring opens from the tall summit beside the chat.
  const ping = `<g transform="translate(${f(tops[0].x)} ${f(tops[0].y)})"><circle r="210" fill="none" stroke="#ffd98a" stroke-width="5" style="animation:cm-p 7s steps(35,end) infinite"/></g>`

  // The survey grid and its crosses, an eighth of the height apart from the middle of the chat.
  let lines = '', crosses = ''
  for (let k = -7; k <= 5; k++) lines += `M${928 + k * 125} 0V${H}`
  for (let k = 1; k <= 7; k++) lines += `M0 ${k * 125}H${W}`
  for (let k = -7; k <= 5; k++) for (let j = 1; j <= 7; j++) crosses += `M${921 + k * 125} ${j * 125}h14m-7 -7v14`

  // The scale bar and the north arrow at the lower left, on a patch of clear ground.
  const sign = `<g transform="translate(297.6 938)"><rect x="-20" y="-24" width="240" height="44" rx="16" fill="#03060b" fill-opacity=".84"/><rect x="-6" y="-186" width="44" height="170" rx="16" fill="#03060b" fill-opacity=".84"/><g fill="none" stroke="#b9d2dc" stroke-width="1.4"><path d="M0 -3.4h200v6.8h-200zM0 -3.4v-8M50 -3.4v-8M100 -3.4v-8M150 -3.4v-8M200 -3.4v-8M16 -50v-62M16 -142l12.4 34h-24.8zM9.5 -153v-19l13 19v-19"/><circle cx="16" cy="-44" r="6"/></g><path d="M0 -3.4h50v6.8h-50zM100 -3.4h50v6.8h-50zM16 -142v34h-12.4z" fill="#b9d2dc"/></g>`

  return svgDoc({
    defs: `${defs}<radialGradient id="cmG0"><stop offset="0" stop-color="#3f6cff" stop-opacity=".12"/><stop offset="1" stop-color="#3f6cff" stop-opacity="0"/></radialGradient><radialGradient id="cmG1"><stop offset="0" stop-color="#ffb45a" stop-opacity=".2"/><stop offset=".45" stop-color="#4a6cff" stop-opacity=".08"/><stop offset="1" stop-color="#3f6cff" stop-opacity="0"/></radialGradient><linearGradient id="cmCalm"><stop offset=".26" stop-color="#020408" stop-opacity="0"/><stop offset=".41" stop-color="#020408" stop-opacity=".62"/><stop offset=".76" stop-color="#020408" stop-opacity=".62"/><stop offset=".9" stop-color="#020408" stop-opacity="0"/></linearGradient><radialGradient id="cmEdge" r=".75"><stop offset=".4" stop-color="#010204" stop-opacity="0"/><stop offset="1" stop-color="#010204" stop-opacity=".6"/></radialGradient>`,
    css: '@keyframes cm-i{0%,100%{opacity:1}40%{opacity:.62}}@keyframes cm-s{0%,100%{opacity:1}50%{opacity:.45}}@keyframes cm-p{from{transform:scale(.08);opacity:.85}to{transform:scale(1);opacity:0}}',
    body: `<rect width="${W}" height="${H}" fill="#020408"/>${glows}<path d="${lines}" stroke="#7fb4c8" stroke-opacity=".07" fill="none"/><path d="${crosses}" stroke="#8fc0d0" stroke-opacity=".3" fill="none"/><g fill="none" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">${plain}${heavy}<path d="${ticks}" stroke="#8fb4ff" stroke-opacity=".55"/></g>${sign}${marks}${ping}<rect width="${W}" height="${H}" fill="url(#cmEdge)"/><rect width="${W}" height="${H}" fill="url(#cmCalm)"/>`,
  })
}

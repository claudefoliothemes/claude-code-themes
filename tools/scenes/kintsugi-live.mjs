// A dark glazed bowl that was broken once and mended with gold, seen up close: cracks running out
// from the place it struck, each filled with gold, and a few pieces from other bowls, indigo with
// waves, celadon with linked rings, and gray raku. This picture is the theme on its own wherever
// shaders do not play; where they do, tools/shaders/kintsugi-live.ts lights the same bowl live. The
// cracks are worked out the way the shader does it, so both show the same break. Our own artwork,
// vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, onTick, rng, svgDoc } from './_lib.mjs'

const fract = (v) => v - Math.floor(v)
const hash = (x, y) => {
  const a = fract(x * 0.1031), b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}
const noise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const ex = fx * fx * (3 - 2 * fx), ey = fy * fy * (3 - 2 * fy)
  const mix = (a, b, t) => a + (b - a) * t
  return mix(mix(hash(ix, iy), hash(ix + 1, iy), ex), mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), ex), ey)
}
const HIT_X = 0.85 * (W / H), HIT_Y = 0.4

// One set of pieces: the cells of a Voronoi on rings and spokes, as the shader draws it.
const breakUp = (around, seed) => {
  const k = around / (2 * Math.PI)
  const site = (i, j) => {
    const h = hash(i * 7 + seed, (((j % around) + around) % around) * 13 + 5)
    return { u: i + 0.12 + 0.76 * h, v: j + 0.12 + 0.76 * fract(h * 57.31), id: fract(h * 91.7) }
  }
  // From rings and spokes to the canvas, with the crack's wander taken back out.
  const place = (u, v) => {
    const far = Math.exp((u - seed) / (k * 0.8)), turn = (v / around - 0.5) * 2 * Math.PI
    const tx = HIT_X + far * Math.cos(turn), ty = HIT_Y + far * Math.sin(turn)
    let x = tx, y = ty
    for (let n = 0; n < 3; n++) {
      const wx = 0.075 * (noise(x * 2.7, y * 2.7) - 0.5) + 0.02 * (noise(x * 10, y * 10 + 7) - 0.5) + 0.0045 * (noise(x * 48, y * 48 + 3) - 0.5)
      const wy = 0.075 * (noise(x * 2.7 + 19, y * 2.7 + 5) - 0.5) + 0.02 * (noise(x * 10 + 31, y * 10) - 0.5) + 0.0045 * (noise(x * 48 + 11, y * 48) - 0.5)
      x = tx - wx; y = ty - wy
    }
    return [x * H, (1 - y) * H, far]
  }
  const cells = []
  for (let i = Math.floor(Math.log(0.02) * k * 0.8 + seed); i <= Math.ceil(Math.log(1.7) * k * 0.8 + seed); i++) {
    for (let j = 0; j < around; j++) {
      const c = site(i, j)
      let poly = [[c.u - 2, c.v - 2], [c.u + 2, c.v - 2], [c.u + 2, c.v + 2], [c.u - 2, c.v + 2]].map((p) => ({ p, n: null }))
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        if (!di && !dj) continue
        const o = site(i + di, j + dj), nu = o.u - c.u, nv = o.v - c.v
        const side = ([u, v]) => (u - (c.u + o.u) / 2) * nu + (v - (c.v + o.v) / 2) * nv
        const next = []
        poly.forEach((a, n) => {
          const b = poly[(n + 1) % poly.length], sa = side(a.p), sb = side(b.p)
          const cut = () => { const t = sa / (sa - sb); return [a.p[0] + (b.p[0] - a.p[0]) * t, a.p[1] + (b.p[1] - a.p[1]) * t] }
          if (sa <= 0) { next.push(a); if (sb > 0) next.push({ p: cut(), n: [di, dj] }) } else if (sb <= 0) next.push({ p: cut(), n: a.n })
        })
        poly = next
      }
      cells.push({ i, j, c, poly })
    }
  }
  return { cells, place, site, k }
}
// The points along one edge of a cell, close enough together to show its wander.
const along = (place, a, b, steps) => Array.from({ length: steps }, (_, n) => place(a[0] + ((b[0] - a[0]) * n) / steps, a[1] + ((b[1] - a[1]) * n) / steps))
// A line through points, each as a step from the last, in whole units: short, and close enough.
const path = (pts) => {
  let [px, py] = [Math.round(pts[0][0]), Math.round(pts[0][1])], d = `M${px} ${py}l`
  for (const [x, y] of pts.slice(1)) { const nx = Math.round(x), ny = Math.round(y); d += `${nx - px} ${ny - py} `; px = nx; py = ny }
  return d.trimEnd()
}
const inView = (pts) => pts.some(([x, y]) => x > -40 && x < W + 40 && y > -40 && y < H + 40)

export default function scene() {
  const rnd = rng(0x601d)
  const big = breakUp(10, 108), fine = breakUp(23, 90)
  let pieces = '', shadow = ['', '', ''], gold = ['', '', ''], thin = ''
  for (const { i, j, c, poly } of big.cells) {
    const ring = [], edges = []
    poly.forEach((a, n) => {
      const pts = along(big.place, a.p, poly[(n + 1) % poly.length].p, 7)
      ring.push(...pts)
      edges.push({ pts: [...pts, big.place(...poly[(n + 1) % poly.length].p)], n: a.n })
    })
    if (!inView(ring)) continue
    const kind = fract(c.id * 23.3), d = path(ring) + 'z'
    const base = kind > 0.6 && kind < 0.76 ? '#0c1a44' : kind >= 0.76 && kind < 0.89 ? '#0d2a27' : kind >= 0.89 ? '#25231f' : ['#070a12', '#090d18', '#05070d'][Math.floor(fract(c.id * 9.1) * 3)]
    const over = kind > 0.6 && kind < 0.76 ? 'kg-wave' : kind >= 0.76 && kind < 0.89 ? 'kg-ring' : kind >= 0.89 ? 'kg-raku' : 'kg-glaze'
    pieces += `<path d="${d}" fill="${base}"/><path d="${d}" fill="url(#${over})"/>`
    // Each edge is drawn once, by the cell that comes first.
    for (const e of edges) {
      if (!e.n || !inView(e.pts) || e.n[0] < 0 || (e.n[0] === 0 && e.n[1] < 0)) continue
      const far = e.pts[3][2], size = far < 0.12 ? 2 : far < 0.5 ? 1 : 0
      gold[size] += path(e.pts)
    }
  }
  // Finer cracks, inside the pieces that broke again.
  const owner = (x, y) => {
    let best = 1e9, id = 0
    const qx = x / H, qy = 1 - y / H
    const dx = qx + 0.075 * (noise(qx * 2.7, qy * 2.7) - 0.5) + 0.02 * (noise(qx * 10, qy * 10 + 7) - 0.5) - HIT_X, dy = qy + 0.075 * (noise(qx * 2.7 + 19, qy * 2.7 + 5) - 0.5) + 0.02 * (noise(qx * 10 + 31, qy * 10) - 0.5) - HIT_Y, u = Math.log(Math.max(Math.hypot(dx, dy), 0.004)) * big.k * 0.8 + 108, v = (Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * 10
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const s = big.site(Math.floor(u) + a, Math.floor(v) + b), d = (s.u - u) ** 2 + (s.v - v) ** 2
      if (d < best) { best = d; id = s.id }
    }
    return id
  }
  for (const { poly } of fine.cells) {
    poly.forEach((a, n) => {
      if (!a.n || a.n[0] < 0 || (a.n[0] === 0 && a.n[1] < 0)) return
      const pts = [...along(fine.place, a.p, poly[(n + 1) % poly.length].p, 6), fine.place(...poly[(n + 1) % poly.length].p)]
      if (!inView(pts) || pts[2][2] < 0.05) return
      // Only the stretch that lies in a piece that broke again.
      let run = []
      const flush = () => { if (run.length > 1) thin += path(run); run = [] }
      pts.slice(0, -1).forEach((p, m) => {
        const q = pts[m + 1]
        if (fract(owner((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) * 7.7) <= 0.42) return flush()
        if (!run.length) run.push(p)
        run.push(q)
      })
      flush()
    })
  }
  // Gold dust: most of it still, some of it winking.
  const dust = ['', '', '', '']
  for (let i = 0; i < 640; i++) {
    const x = rnd() * W, y = rnd() * H
    if (noise((x / H) * 6 + 60, (1 - y / H) * 6) < 0.52) continue
    dust[i % 4] += `M${Math.round(x)} ${Math.round(y)}h0`
  }
  const [cx, cy] = big.place(Math.log(0.0005) * big.k * 0.8 + 108, 0)
  const widths = [6.5, 7.5, 7]
  const strokes = (list, scale, color, extra = '') => list.map((d, n) => `<path d="${d}" stroke="${color}" stroke-width="${f(widths[n] * scale)}"${extra}/>`).join('')
  return svgDoc({
    defs:
      `<radialGradient id="kg-glaze" gradientUnits="userSpaceOnUse" cx="${W * 0.62}" cy="${H * 0.28}" r="${H * 0.95}"><stop offset="0" stop-color="#4a5f8c" stop-opacity=".34"/><stop offset=".5" stop-color="#27345a" stop-opacity=".18"/><stop offset="1" stop-color="#0a0f1c" stop-opacity="0"/></radialGradient>` +
      `<pattern id="kg-wave" width="52" height="26" patternUnits="userSpaceOnUse"><g fill="#0f2152" stroke="#3b5aa8" stroke-width="1.6" stroke-opacity=".6">${[[26, 26], [0, 39], [52, 39], [26, 52]].map(([x, y]) => [25, 16, 8].map((r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')).join('')}</g></pattern>` +
      `<pattern id="kg-ring" width="44" height="44" patternUnits="userSpaceOnUse"><g fill="none" stroke="#3d7d72" stroke-width="1.8" stroke-opacity=".55">${[[0, 0], [44, 0], [0, 44], [44, 44], [22, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22"/>`).join('')}</g></pattern>` +
      `<pattern id="kg-raku" width="90" height="80" patternUnits="userSpaceOnUse"><path d="M0 22L24 14L42 30L68 20L90 22M42 30L38 58L12 66L0 52M38 58L64 68L90 52M64 68L60 80M24 14L28 0M12 66L14 80M68 20L60 0" fill="none" stroke="#0b0a09" stroke-width="1.6"/></pattern>` +
      `<radialGradient id="kg-hot"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset=".35" stop-color="#e8a03c" stop-opacity=".25"/><stop offset="1" stop-color="#e8a03c" stop-opacity="0"/></radialGradient>`,
    css: `@keyframes kg-wink{0%,100%{opacity:.25}50%{opacity:1}}@keyframes kg-warm{0%,100%{opacity:.35}50%{opacity:.9}}`,
    body:
      `<rect width="${W}" height="${H}" fill="#05070d"/>${pieces}` +
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="${thin}" stroke="#6b4312" stroke-width="3"/><path d="${thin}" stroke="#d29a3c" stroke-width="1.5"/>` +
      strokes(gold, 1.9, '#000', ' stroke-opacity=".45"') + strokes(gold, 1, '#7a4c14') + strokes(gold, 0.72, '#c98f35') + strokes(gold, 0.26, '#ffe39a') +
      dust.map((d, n) => `<path d="${d}" stroke="#f0c164" stroke-width="${n % 2 ? 2 : 2.8}"${n > 1 ? ` style="animation:kg-wink ${onTick(3 + n)}s steps(14,end) -${n}s infinite"` : ' stroke-opacity=".5"'}/>`).join('') +
      `</g><circle cx="${f(cx)}" cy="${f(cy)}" r="17" fill="#e0a94a"/><circle cx="${f(cx)}" cy="${f(cy)}" r="150" fill="url(#kg-hot)" style="animation:kg-warm 9s steps(30,end) infinite"/>`,
  })
}

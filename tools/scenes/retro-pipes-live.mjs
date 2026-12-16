// Pipes in glossy enamel colors growing through the dark a length at a time and turning at brass
// ball joints, the way an idle computer passed the time in the 1990s. This picture is the theme on
// its own wherever shaders do not play; where they do, tools/shaders/retro-pipes-live.ts grows
// them live in three dimensions. Our own artwork, vector. Every change lands on the shared 0.1 s tick.
import { H, W, f, rng, svgDoc } from './_lib.mjs'

const COATS = [['#127c80', '#1fa9ad', '#a8eef0'], ['#b5402f', '#ee6a54', '#ffd0c4'], ['#b8882c', '#f0bd54', '#fff0c4'], ['#5d45a0', '#9274dc', '#ddd0ff'], ['#3f8048', '#6cbc76', '#d4f5d8'], ['#9d9b90', '#dbd8cc', '#ffffff'], ['#2c50a4', '#4b7ce2', '#ccdcff'], ['#ac4470', '#e678a8', '#ffd4e6']]
const WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
const EYE = 11

export default function scene() {
  const rnd = rng(0x9195)
  const flat = ([x, y, z]) => { const k = H / (EYE + z); return [W / 2 + x * k, H / 2 - y * k, k] }
  const fits = ([x, y, z]) => Math.abs(x) <= 10 && Math.abs(y) <= 6 && z >= 0 && z <= 11
  const parts = []
  const total = 78 // seconds for the whole tangle to come and go
  for (let n = 0; n < 8; n++) {
    let at = [Math.round((rnd() * 2 - 1) * 9), Math.round((rnd() * 2 - 1) * 5), Math.floor(rnd() * 10)], way = Math.floor(rnd() * 6), run = at
    const coat = COATS[n]
    let when = n * 4.7
    parts.push({ ball: at, when })
    for (let turn = 0; turn < 15; turn++) {
      // Straight on for a few lengths, then a turn that stays inside the space.
      let to = at
      for (let k = 0, far = 1 + Math.floor(rnd() * 5); k < far; k++) { const next = to.map((c, i) => c + WAYS[way][i]); if (!fits(next)) break; to = next }
      if (to !== at) { parts.push({ a: at, b: to, coat, when }); when += 0.4 * Math.abs(to[0] + to[1] + to[2] - at[0] - at[1] - at[2]); at = to; parts.push({ ball: at, when }) }
      const turns = [0, 1, 2, 3, 4, 5].filter((w) => w >> 1 !== way >> 1 && fits(at.map((c, i) => c + WAYS[w][i])))
      way = turns[Math.floor(rnd() * turns.length)]
    }
  }
  // The far ones first. A pipe shows for half the time, then goes in the order it came.
  const depth = (p) => (p.ball ? p.ball[2] - 0.2 : Math.max(p.a[2], p.b[2]))
  parts.sort((p, q) => depth(q) - depth(p))
  const body = parts.map((p) => {
    const tick = Math.round(p.when * 10) / 10, dim = f(Math.max(0.35, 1.1 - depth(p) / 16))
    const anim = `style="animation:rp-grow ${total}s steps(1,end) ${f(tick - total / 2 + 4)}s infinite"`
    if (p.ball) { const [x, y, k] = flat(p.ball); return `<g ${anim}><circle cx="${f(x)}" cy="${f(y)}" r="${f(0.43 * k)}" fill="url(#rp-brass)" opacity="${dim}"/></g>` }
    const [x1, y1, k1] = flat(p.a), [x2, y2, k2] = flat(p.b), long = Math.hypot(x2 - x1, y2 - y1)
    if (long < 2) return ''
    // Seen in perspective a pipe is a wedge, so each shade of it is a four-cornered strip.
    const ux = -(y2 - y1) / long, uy = (x2 - x1) / long, flip = uy * 0.8 + ux * 0.5 > 0 ? -1 : 1
    const strip = (from, to) => `M${f(x1 + ux * from * k1 * flip)} ${f(y1 + uy * from * k1 * flip)}L${f(x2 + ux * from * k2 * flip)} ${f(y2 + uy * from * k2 * flip)}L${f(x2 + ux * to * k2 * flip)} ${f(y2 + uy * to * k2 * flip)}L${f(x1 + ux * to * k1 * flip)} ${f(y1 + uy * to * k1 * flip)}z`
    return `<g ${anim}><g opacity="${dim}"><path d="${strip(-0.27, 0.27)}" fill="#10131c"/><path d="${strip(-0.2, 0.27)}" fill="${p.coat[0]}"/><path d="${strip(-0.02, 0.2)}" fill="${p.coat[1]}"/><path d="${strip(0.07, 0.12)}" fill="${p.coat[2]}" fill-opacity=".7"/></g></g>`
  }).join('')
  return svgDoc({
    defs: '<radialGradient id="rp-room" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#080a18"/><stop offset="1" stop-color="#030409"/></radialGradient><radialGradient id="rp-brass" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff0c0"/><stop offset=".25" stop-color="#e2aa4a"/><stop offset="1" stop-color="#3c2a0e"/></radialGradient>',
    css: '@keyframes rp-grow{0%{opacity:1}50%,100%{opacity:0}}',
    body: `<rect width="${W}" height="${H}" fill="url(#rp-room)"/>${body}`,
  })
}
